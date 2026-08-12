import prisma from '../config/prisma.js';

// GET /api/users/profile - Get profile for authenticated user
export const getUserProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        client_profile: true,
        freelancer_profile: {
          include: {
            freelancer_skills: {
              include: { skill: true },
            },
          },
        },
        reviews_received: {
          include: {
            reviewer: { select: { id: true, name: true, role: true } },
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const { password_hash, ...safeUser } = user;

    // Calculate rating summary
    const ratingCount = user.reviews_received.length;
    const avgRating =
      ratingCount > 0
        ? (
            user.reviews_received.reduce((acc, r) => acc + r.rating, 0) /
            ratingCount
          ).toFixed(1)
        : null;

    return res.status(200).json({
      success: true,
      user: {
        ...safeUser,
        ratingSummary: {
          average: avgRating ? parseFloat(avgRating) : 0,
          count: ratingCount,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/users/profile - Update profile for authenticated user
export const updateUserProfile = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;
    const { name, company_name, bio, location, website, headline, experience, hourly_rate, portfolio_url } = req.body;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { client_profile: true, freelancer_profile: true },
    });

    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const updateData = {};
    if (name && name.trim()) {
      updateData.name = name.trim();
    }

    await prisma.$transaction(async (tx) => {
      if (Object.keys(updateData).length > 0) {
        await tx.user.update({
          where: { id: userId },
          data: updateData,
        });
      }

      if (role === 'CLIENT') {
        const clientData = {};
        if (company_name !== undefined) clientData.company_name = company_name ? company_name.trim() : null;
        if (bio !== undefined) clientData.bio = bio ? bio.trim() : null;
        if (location !== undefined) clientData.location = location ? location.trim() : null;
        if (website !== undefined) clientData.website = website ? website.trim() : null;

        if (user.client_profile) {
          await tx.clientProfile.update({
            where: { user_id: userId },
            data: clientData,
          });
        } else {
          await tx.clientProfile.create({
            data: { user_id: userId, ...clientData },
          });
        }
      } else if (role === 'FREELANCER') {
        const freelancerData = {};
        if (headline !== undefined) freelancerData.headline = headline ? headline.trim() : null;
        if (bio !== undefined) freelancerData.bio = bio ? bio.trim() : null;
        if (experience !== undefined) freelancerData.experience = experience ? experience.trim() : null;
        if (location !== undefined) freelancerData.location = location ? location.trim() : null;
        if (portfolio_url !== undefined) freelancerData.portfolio_url = portfolio_url ? portfolio_url.trim() : null;

        if (hourly_rate !== undefined) {
          if (hourly_rate === null || hourly_rate === '') {
            freelancerData.hourly_rate = null;
          } else {
            const numRate = parseFloat(hourly_rate);
            if (!isNaN(numRate) && numRate >= 0) {
              freelancerData.hourly_rate = numRate;
            }
          }
        }

        if (user.freelancer_profile) {
          await tx.freelancerProfile.update({
            where: { user_id: userId },
            data: freelancerData,
          });
        } else {
          await tx.freelancerProfile.create({
            data: { user_id: userId, ...freelancerData },
          });
        }
      }
    });

    const updatedUser = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        client_profile: true,
        freelancer_profile: true,
      },
    });

    const { password_hash, ...safeUser } = updatedUser;

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: safeUser,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/users/freelancers - Browse active freelancers (For Clients / Talent search)
export const getFreelancers = async (req, res, next) => {
  try {
    const { query, maxRate, skill } = req.query;

    const whereClause = {
      role: 'FREELANCER',
      status: 'ACTIVE',
    };

    if (query && query.trim()) {
      const q = query.trim().toLowerCase();
      whereClause.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        {
          freelancer_profile: {
            headline: { contains: q, mode: 'insensitive' },
          },
        },
        {
          freelancer_profile: {
            bio: { contains: q, mode: 'insensitive' },
          },
        },
      ];
    }

    if (maxRate) {
      const rateNum = parseFloat(maxRate);
      if (!isNaN(rateNum) && rateNum > 0) {
        whereClause.freelancer_profile = {
          ...whereClause.freelancer_profile,
          hourly_rate: { lte: rateNum },
        };
      }
    }

    const freelancers = await prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        email: true,
        created_at: true,
        freelancer_profile: {
          include: {
            freelancer_skills: {
              include: { skill: true },
            },
          },
        },
        reviews_received: {
          select: { rating: true },
        },
        _count: {
          select: { project_assignments: true },
        },
      },
      orderBy: { created_at: 'desc' },
    });

    const formatted = freelancers.map((f) => {
      const ratingCount = f.reviews_received.length;
      const avgRating =
        ratingCount > 0
          ? (
              f.reviews_received.reduce((acc, r) => acc + r.rating, 0) /
              ratingCount
            ).toFixed(1)
          : null;

      return {
        id: f.id,
        name: f.name,
        email: f.email,
        profile: f.freelancer_profile,
        completedProjectsCount: f._count.project_assignments,
        ratingSummary: {
          average: avgRating ? parseFloat(avgRating) : 0,
          count: ratingCount,
        },
      };
    });

    return res.status(200).json({
      success: true,
      count: formatted.length,
      freelancers: formatted,
    });
  } catch (error) {
    next(error);
  }
};
