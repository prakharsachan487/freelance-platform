import prisma from '../config/prisma.js';

// Sanitize user object helper
const sanitizeUser = (user) => {
  if (!user) return null;
  const { password_hash, ...safe } = user;
  return safe;
};

// POST /api/projects/:projectId/reviews - Submit review (Client or Freelancer participant only)
export const createProjectReview = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const { rating, comment } = req.body;

    // 1. Rating validation
    if (rating === undefined || rating === null) {
      return res.status(400).json({ success: false, error: 'Rating is required' });
    }

    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({
        success: false,
        error: 'Rating must be an integer between 1 and 5',
      });
    }

    if (comment && typeof comment === 'string' && comment.length > 2000) {
      return res.status(400).json({
        success: false,
        error: 'Comment cannot exceed 2000 characters',
      });
    }

    // 2. Project check
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: { project_assignment: true },
    });

    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    if (project.status !== 'COMPLETED') {
      return res.status(400).json({
        success: false,
        error: `Reviews can only be submitted for COMPLETED projects. Current status is '${project.status}'`,
      });
    }

    if (!project.project_assignment) {
      return res.status(400).json({
        success: false,
        error: 'Project does not have an assignment history',
      });
    }

    // 3. Determine Reviewer & Reviewee
    const reviewerId = req.user.id;
    let revieweeId = null;

    if (reviewerId === project.client_id) {
      revieweeId = project.project_assignment.freelancer_id;
    } else if (reviewerId === project.project_assignment.freelancer_id) {
      revieweeId = project.client_id;
    } else {
      return res.status(403).json({
        success: false,
        error: 'Only project participants (Client or assigned Freelancer) can submit reviews',
      });
    }

    // 4. Self-review check
    if (reviewerId === revieweeId) {
      return res.status(400).json({
        success: false,
        error: 'Self-reviews are not allowed',
      });
    }

    // 5. Duplicate review check
    const existingReview = await prisma.review.findFirst({
      where: {
        project_id: projectId,
        reviewer_id: reviewerId,
        reviewee_id: revieweeId,
      },
    });

    if (existingReview) {
      return res.status(409).json({
        success: false,
        error: 'You have already submitted a review for this project participant',
      });
    }

    // 6. Create review
    const review = await prisma.review.create({
      data: {
        project_id: projectId,
        reviewer_id: reviewerId,
        reviewee_id: revieweeId,
        rating: numericRating,
        comment: comment && typeof comment === 'string' ? comment.trim() : null,
      },
      include: {
        reviewer: {
          select: { id: true, name: true, role: true },
        },
        reviewee: {
          select: { id: true, name: true, role: true },
        },
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      review,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/projects/:projectId/reviews - List reviews for a project
export const getProjectReviews = async (req, res, next) => {
  try {
    const { projectId } = req.params;

    const project = await prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    const reviews = await prisma.review.findMany({
      where: { project_id: projectId },
      include: {
        reviewer: {
          select: { id: true, name: true, role: true },
        },
        reviewee: {
          select: { id: true, name: true, role: true },
        },
      },
      orderBy: { created_at: 'desc' },
    });

    return res.status(200).json({
      success: true,
      count: reviews.length,
      reviews,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/users/:userId/reviews - List reviews received by a user
export const getUserReviews = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const reviews = await prisma.review.findMany({
      where: { reviewee_id: userId },
      include: {
        reviewer: {
          select: { id: true, name: true, role: true },
        },
        project: {
          select: { id: true, title: true },
        },
      },
      orderBy: { created_at: 'desc' },
    });

    // Calculate average rating
    const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0);
    const averageRating = reviews.length > 0 ? parseFloat((totalRating / reviews.length).toFixed(2)) : 0;

    return res.status(200).json({
      success: true,
      user: sanitizeUser(user),
      count: reviews.length,
      averageRating,
      reviews,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/reviews/my - List reviews given & received by current authenticated user
export const getMyReviews = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [given, received] = await Promise.all([
      prisma.review.findMany({
        where: { reviewer_id: userId },
        include: {
          reviewee: {
            select: { id: true, name: true, role: true },
          },
          project: {
            select: { id: true, title: true },
          },
        },
        orderBy: { created_at: 'desc' },
      }),
      prisma.review.findMany({
        where: { reviewee_id: userId },
        include: {
          reviewer: {
            select: { id: true, name: true, role: true },
          },
          project: {
            select: { id: true, title: true },
          },
        },
        orderBy: { created_at: 'desc' },
      }),
    ]);

    return res.status(200).json({
      success: true,
      givenCount: given.length,
      receivedCount: received.length,
      given,
      received,
    });
  } catch (error) {
    next(error);
  }
};
