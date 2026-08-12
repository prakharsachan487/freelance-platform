import prisma from '../config/prisma.js';

// POST /api/projects - Create a new project (CLIENT only)
export const createProject = async (req, res, next) => {
  try {
    const { title, description, budget, deadline } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, error: 'Project title is required' });
    }
    if (!description || !description.trim()) {
      return res.status(400).json({ success: false, error: 'Project description is required' });
    }

    const numericBudget = parseFloat(budget);
    if (isNaN(numericBudget) || numericBudget <= 0) {
      return res
        .status(400)
        .json({ success: false, error: 'Budget must be a positive number' });
    }

    let parsedDeadline = null;
    if (deadline) {
      parsedDeadline = new Date(deadline);
      if (isNaN(parsedDeadline.getTime())) {
        return res
          .status(400)
          .json({ success: false, error: 'Invalid deadline date format' });
      }
    }

    const newProject = await prisma.project.create({
      data: {
        client_id: req.user.id,
        title: title.trim(),
        description: description.trim(),
        budget: numericBudget,
        deadline: parsedDeadline,
        status: 'OPEN',
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Project created successfully',
      project: newProject,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/projects/my - Return projects belonging to authenticated client (CLIENT only)
export const getMyProjects = async (req, res, next) => {
  try {
    const projects = await prisma.project.findMany({
      where: { client_id: req.user.id },
      include: {
        _count: {
          select: { proposals: true },
        },
        project_assignment: {
          include: {
            freelancer: {
              select: { id: true, name: true, email: true },
            },
          },
        },
      },
      orderBy: { created_at: 'desc' },
    });

    return res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/projects - Return open/available projects (Freelancer discovery)
export const getOpenProjects = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const [projects, total] = await Promise.all([
      prisma.project.findMany({
        where: { status: 'OPEN' },
        skip,
        take: limit,
        include: {
          client: {
            select: {
              id: true,
              name: true,
              client_profile: {
                select: { company_name: true, location: true },
              },
            },
          },
          _count: {
            select: { proposals: true },
          },
        },
        orderBy: { created_at: 'desc' },
      }),
      prisma.project.count({ where: { status: 'OPEN' } }),
    ]);

    return res.status(200).json({
      success: true,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      projects,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/projects/history - Get completed/cancelled project history for participant
export const getProjectHistory = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;

    let projects = [];

    if (role === 'CLIENT') {
      projects = await prisma.project.findMany({
        where: {
          client_id: userId,
          status: { in: ['COMPLETED', 'CANCELLED'] },
        },
        include: {
          project_assignment: {
            include: {
              freelancer: {
                select: { id: true, name: true, email: true },
              },
            },
          },
          reviews: true,
        },
        orderBy: { updated_at: 'desc' },
      });
    } else if (role === 'FREELANCER') {
      projects = await prisma.project.findMany({
        where: {
          project_assignment: {
            freelancer_id: userId,
          },
          status: { in: ['COMPLETED', 'CANCELLED'] },
        },
        include: {
          client: {
            select: { id: true, name: true, email: true },
          },
          reviews: true,
        },
        orderBy: { updated_at: 'desc' },
      });
    } else {
      projects = await prisma.project.findMany({
        where: { status: { in: ['COMPLETED', 'CANCELLED'] } },
        orderBy: { updated_at: 'desc' },
      });
    }

    return res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/projects/:id - Return details for a single project
export const getProjectById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            email: true,
            client_profile: true,
          },
        },
        project_assignment: {
          include: {
            freelancer: {
              select: { id: true, name: true, email: true },
            },
          },
        },
        _count: {
          select: { proposals: true },
        },
      },
    });

    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    const isOwner = project.client_id === req.user.id;
    const isAssignedFreelancer =
      project.project_assignment?.freelancer_id === req.user.id;
    const isOpen = project.status === 'OPEN';

    if (!isOpen && !isOwner && !isAssignedFreelancer && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        error: 'You are not authorized to view this project',
      });
    }

    return res.status(200).json({
      success: true,
      project,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/projects/:id - Update project (CLIENT owner only)
export const updateProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, budget, deadline, status } = req.body;

    const project = await prisma.project.findUnique({
      where: { id },
    });

    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    if (project.client_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'You can only update your own projects',
      });
    }

    if (project.status !== 'OPEN' && status !== 'CANCELLED') {
      return res.status(400).json({
        success: false,
        error: `Cannot update project details while status is '${project.status}'`,
      });
    }

    const updateData = {};
    if (title && title.trim()) updateData.title = title.trim();
    if (description && description.trim()) updateData.description = description.trim();

    if (budget !== undefined) {
      const numericBudget = parseFloat(budget);
      if (isNaN(numericBudget) || numericBudget <= 0) {
        return res
          .status(400)
          .json({ success: false, error: 'Budget must be a positive number' });
      }
      updateData.budget = numericBudget;
    }

    if (deadline !== undefined) {
      if (deadline === null) {
        updateData.deadline = null;
      } else {
        const parsedDeadline = new Date(deadline);
        if (isNaN(parsedDeadline.getTime())) {
          return res
            .status(400)
            .json({ success: false, error: 'Invalid deadline date format' });
        }
        updateData.deadline = parsedDeadline;
      }
    }

    if (status === 'CANCELLED') {
      updateData.status = 'CANCELLED';
    }

    const updatedProject = await prisma.project.update({
      where: { id },
      data: updateData,
    });

    return res.status(200).json({
      success: true,
      message: 'Project updated successfully',
      project: updatedProject,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/projects/:id - Soft cancel project (CLIENT owner only)
export const cancelProject = async (req, res, next) => {
  try {
    const { id } = req.params;

    const project = await prisma.project.findUnique({
      where: { id },
    });

    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    if (project.client_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'You can only cancel your own projects',
      });
    }

    if (project.status === 'CANCELLED') {
      return res
        .status(400)
        .json({ success: false, error: 'Project is already cancelled' });
    }

    const cancelledProject = await prisma.project.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });

    return res.status(200).json({
      success: true,
      message: 'Project cancelled successfully',
      project: cancelledProject,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/projects/:projectId/assign - Assign selected proposal to project (CLIENT owner only)
export const assignProject = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const { proposalId } = req.body;

    if (!proposalId) {
      return res
        .status(400)
        .json({ success: false, error: 'proposalId is required' });
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    if (project.client_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'You are not authorized to assign freelancers to this project',
      });
    }

    if (project.status !== 'OPEN') {
      return res.status(400).json({
        success: false,
        error: `Cannot assign project because its current status is '${project.status}'`,
      });
    }

    const proposal = await prisma.proposal.findUnique({
      where: { id: proposalId },
    });

    if (!proposal) {
      return res.status(404).json({ success: false, error: 'Proposal not found' });
    }

    if (proposal.project_id !== projectId) {
      return res.status(400).json({
        success: false,
        error: 'Proposal does not belong to this project',
      });
    }

    if (proposal.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        error: `Proposal cannot be accepted because its status is '${proposal.status}'`,
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const assignment = await tx.projectAssignment.create({
        data: {
          project_id: projectId,
          freelancer_id: proposal.freelancer_id,
          proposal_id: proposalId,
          status: 'ACTIVE',
        },
      });

      await tx.proposal.update({
        where: { id: proposalId },
        data: { status: 'ACCEPTED' },
      });

      await tx.proposal.updateMany({
        where: {
          project_id: projectId,
          id: { not: proposalId },
          status: 'PENDING',
        },
        data: { status: 'REJECTED' },
      });

      const updatedProject = await tx.project.update({
        where: { id: projectId },
        data: { status: 'IN_PROGRESS' },
      });

      return { assignment, project: updatedProject };
    });

    return res.status(200).json({
      success: true,
      message: 'Freelancer assigned successfully',
      assignment: result.assignment,
      project: result.project,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/projects/:projectId/complete - Complete project (CLIENT owner only)
export const completeProject = async (req, res, next) => {
  try {
    const { projectId } = req.params;

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: { project_assignment: true },
    });

    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    if (project.client_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Only the project owner client can complete this project',
      });
    }

    if (!project.project_assignment) {
      return res.status(400).json({
        success: false,
        error: 'Project cannot be completed because no freelancer was assigned',
      });
    }

    if (project.status === 'COMPLETED') {
      return res.status(400).json({
        success: false,
        error: 'Project is already completed',
      });
    }

    if (project.status === 'CANCELLED') {
      return res.status(400).json({
        success: false,
        error: 'Cancelled projects cannot be completed',
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const updatedProject = await tx.project.update({
        where: { id: projectId },
        data: { status: 'COMPLETED' },
      });

      await tx.projectAssignment.update({
        where: { project_id: projectId },
        data: { status: 'COMPLETED' },
      });

      return updatedProject;
    });

    return res.status(200).json({
      success: true,
      message: 'Project completed successfully',
      project: result,
    });
  } catch (error) {
    next(error);
  }
};
