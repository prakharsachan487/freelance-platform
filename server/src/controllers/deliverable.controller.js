import prisma from '../config/prisma.js';

// POST /api/tasks/:taskId/deliverables - Submit deliverable (Assigned FREELANCER only)
export const submitDeliverable = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const { title, description, file_url } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, error: 'Deliverable title is required' });
    }

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        milestone: {
          include: {
            project: {
              include: { project_assignment: true },
            },
          },
        },
      },
    });

    if (!task) {
      return res.status(404).json({ success: false, error: 'Task not found' });
    }

    const assignment = task.milestone.project.project_assignment;

    if (!assignment || assignment.freelancer_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Only the freelancer assigned to this project can submit deliverables',
      });
    }

    const deliverable = await prisma.deliverable.create({
      data: {
        task_id: taskId,
        submitted_by: req.user.id,
        title: title.trim(),
        description: description ? description.trim() : null,
        file_url: file_url ? file_url.trim() : null,
        status: 'SUBMITTED',
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Deliverable submitted successfully',
      deliverable,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/tasks/:taskId/deliverables - Get deliverables for task (Owner Client or Assigned Freelancer)
export const getTaskDeliverables = async (req, res, next) => {
  try {
    const { taskId } = req.params;

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        milestone: {
          include: {
            project: {
              include: { project_assignment: true },
            },
          },
        },
      },
    });

    if (!task) {
      return res.status(404).json({ success: false, error: 'Task not found' });
    }

    const isOwner = task.milestone.project.client_id === req.user.id;
    const isAssigned = task.milestone.project.project_assignment?.freelancer_id === req.user.id;

    if (!isOwner && !isAssigned && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        error: 'You are not authorized to view deliverables for this task',
      });
    }

    const deliverables = await prisma.deliverable.findMany({
      where: { task_id: taskId },
      include: {
        submitter: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { submitted_at: 'desc' },
    });

    return res.status(200).json({
      success: true,
      count: deliverables.length,
      deliverables,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/deliverables/:id - Get single deliverable details (Owner Client or Assigned Freelancer)
export const getDeliverableById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const deliverable = await prisma.deliverable.findUnique({
      where: { id },
      include: {
        submitter: {
          select: { id: true, name: true, email: true },
        },
        task: {
          include: {
            milestone: {
              include: {
                project: {
                  include: { project_assignment: true },
                },
              },
            },
          },
        },
      },
    });

    if (!deliverable) {
      return res.status(404).json({ success: false, error: 'Deliverable not found' });
    }

    const project = deliverable.task.milestone.project;
    const isOwner = project.client_id === req.user.id;
    const isAssigned = project.project_assignment?.freelancer_id === req.user.id;

    if (!isOwner && !isAssigned && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        error: 'You are not authorized to view this deliverable',
      });
    }

    return res.status(200).json({
      success: true,
      deliverable,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/deliverables/:id/review - Review deliverable (CLIENT project owner only)
export const reviewDeliverable = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { action, description } = req.body;

    if (!action || !['APPROVE', 'REQUEST_REVISION', 'REJECT'].includes(action.toUpperCase())) {
      return res.status(400).json({
        success: false,
        error: "Invalid review action. Allowed actions: 'APPROVE', 'REQUEST_REVISION', 'REJECT'",
      });
    }

    const deliverable = await prisma.deliverable.findUnique({
      where: { id },
      include: {
        task: {
          include: {
            milestone: {
              include: { project: true },
            },
          },
        },
      },
    });

    if (!deliverable) {
      return res.status(404).json({ success: false, error: 'Deliverable not found' });
    }

    const project = deliverable.task.milestone.project;

    if (project.client_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'Only the project owner client can review deliverables',
      });
    }

    const normalizedAction = action.toUpperCase();
    const newStatus = normalizedAction === 'APPROVE' ? 'APPROVED' : 'REJECTED';

    const updateData = {
      status: newStatus,
      reviewed_at: new Date(),
    };

    if (description && description.trim()) {
      updateData.description = description.trim();
    }

    const updatedDeliverable = await prisma.deliverable.update({
      where: { id },
      data: updateData,
    });

    return res.status(200).json({
      success: true,
      message: `Deliverable ${newStatus.toLowerCase()} successfully`,
      deliverable: updatedDeliverable,
    });
  } catch (error) {
    next(error);
  }
};
