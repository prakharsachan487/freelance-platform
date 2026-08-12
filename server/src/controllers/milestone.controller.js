import prisma from '../config/prisma.js';

// POST /api/projects/:projectId/milestones - Create milestone (CLIENT owner only)
export const createMilestone = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const { title, description, due_date } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, error: 'Milestone title is required' });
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
        error: 'You can only add milestones to your own projects',
      });
    }

    let parsedDueDate = null;
    if (due_date) {
      parsedDueDate = new Date(due_date);
      if (isNaN(parsedDueDate.getTime())) {
        return res.status(400).json({ success: false, error: 'Invalid due_date format' });
      }
    }

    const milestone = await prisma.milestone.create({
      data: {
        project_id: projectId,
        title: title.trim(),
        description: description ? description.trim() : null,
        due_date: parsedDueDate,
        status: 'PENDING',
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Milestone created successfully',
      milestone,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/projects/:projectId/milestones - Get milestones for project (Owner Client or Assigned Freelancer)
export const getProjectMilestones = async (req, res, next) => {
  try {
    const { projectId } = req.params;

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: { project_assignment: true },
    });

    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    const isOwner = project.client_id === req.user.id;
    const isAssigned = project.project_assignment?.freelancer_id === req.user.id;

    if (!isOwner && !isAssigned && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        error: 'You are not authorized to view milestones for this project',
      });
    }

    const milestones = await prisma.milestone.findMany({
      where: { project_id: projectId },
      include: {
        _count: {
          select: { tasks: true },
        },
      },
      orderBy: { created_at: 'asc' },
    });

    return res.status(200).json({
      success: true,
      count: milestones.length,
      milestones,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/milestones/:id - Get milestone details with tasks (Owner Client or Assigned Freelancer)
export const getMilestoneById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const milestone = await prisma.milestone.findUnique({
      where: { id },
      include: {
        project: {
          include: { project_assignment: true },
        },
        tasks: {
          include: {
            _count: {
              select: { deliverables: true },
            },
          },
          orderBy: { created_at: 'asc' },
        },
      },
    });

    if (!milestone) {
      return res.status(404).json({ success: false, error: 'Milestone not found' });
    }

    const isOwner = milestone.project.client_id === req.user.id;
    const isAssigned = milestone.project.project_assignment?.freelancer_id === req.user.id;

    if (!isOwner && !isAssigned && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        error: 'You are not authorized to view this milestone',
      });
    }

    return res.status(200).json({
      success: true,
      milestone,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/milestones/:id - Update milestone (CLIENT owner only)
export const updateMilestone = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, due_date, status } = req.body;

    const milestone = await prisma.milestone.findUnique({
      where: { id },
      include: { project: true },
    });

    if (!milestone) {
      return res.status(404).json({ success: false, error: 'Milestone not found' });
    }

    if (milestone.project.client_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'You can only update milestones for your own projects',
      });
    }

    const updateData = {};
    if (title && title.trim()) updateData.title = title.trim();
    if (description !== undefined) updateData.description = description ? description.trim() : null;

    if (due_date !== undefined) {
      if (due_date === null) {
        updateData.due_date = null;
      } else {
        const parsedDate = new Date(due_date);
        if (isNaN(parsedDate.getTime())) {
          return res.status(400).json({ success: false, error: 'Invalid due_date format' });
        }
        updateData.due_date = parsedDate;
      }
    }

    if (status) {
      if (!['PENDING', 'IN_PROGRESS', 'COMPLETED'].includes(status)) {
        return res.status(400).json({ success: false, error: 'Invalid milestone status' });
      }
      updateData.status = status;
    }

    const updatedMilestone = await prisma.milestone.update({
      where: { id },
      data: updateData,
    });

    return res.status(200).json({
      success: true,
      message: 'Milestone updated successfully',
      milestone: updatedMilestone,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/milestones/:id - Safe delete milestone (CLIENT owner only)
export const deleteMilestone = async (req, res, next) => {
  try {
    const { id } = req.params;

    const milestone = await prisma.milestone.findUnique({
      where: { id },
      include: {
        project: true,
        _count: { select: { tasks: true } },
      },
    });

    if (!milestone) {
      return res.status(404).json({ success: false, error: 'Milestone not found' });
    }

    if (milestone.project.client_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'You can only delete milestones for your own projects',
      });
    }

    if (milestone._count.tasks > 0) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete milestone that has existing tasks. Delete tasks first.',
      });
    }

    await prisma.milestone.delete({ where: { id } });

    return res.status(200).json({
      success: true,
      message: 'Milestone deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
