import prisma from '../config/prisma.js';

// POST /api/milestones/:milestoneId/tasks - Create task (Owner Client or Assigned Freelancer)
export const createTask = async (req, res, next) => {
  try {
    const { milestoneId } = req.params;
    const { title, description, due_date } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, error: 'Task title is required' });
    }

    const milestone = await prisma.milestone.findUnique({
      where: { id: milestoneId },
      include: {
        project: {
          include: { project_assignment: true },
        },
      },
    });

    if (!milestone) {
      return res.status(404).json({ success: false, error: 'Milestone not found' });
    }

    const isOwner = milestone.project.client_id === req.user.id;
    const isAssigned = milestone.project.project_assignment?.freelancer_id === req.user.id;

    if (!isOwner && !isAssigned) {
      return res.status(403).json({
        success: false,
        error: 'You are not authorized to create tasks for this project',
      });
    }

    let parsedDueDate = null;
    if (due_date) {
      parsedDueDate = new Date(due_date);
      if (isNaN(parsedDueDate.getTime())) {
        return res.status(400).json({ success: false, error: 'Invalid due_date format' });
      }
    }

    const task = await prisma.task.create({
      data: {
        milestone_id: milestoneId,
        title: title.trim(),
        description: description ? description.trim() : null,
        due_date: parsedDueDate,
        status: 'TODO',
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Task created successfully',
      task,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/milestones/:milestoneId/tasks - Get tasks for a milestone (Owner Client or Assigned Freelancer)
export const getMilestoneTasks = async (req, res, next) => {
  try {
    const { milestoneId } = req.params;

    const milestone = await prisma.milestone.findUnique({
      where: { id: milestoneId },
      include: {
        project: {
          include: { project_assignment: true },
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
        error: 'You are not authorized to view tasks for this milestone',
      });
    }

    const tasks = await prisma.task.findMany({
      where: { milestone_id: milestoneId },
      include: {
        _count: {
          select: { deliverables: true },
        },
      },
      orderBy: { created_at: 'asc' },
    });

    return res.status(200).json({
      success: true,
      count: tasks.length,
      tasks,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/tasks/:id - Update task (Owner Client or Assigned Freelancer)
export const updateTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, due_date, status } = req.body;

    const task = await prisma.task.findUnique({
      where: { id },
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

    if (!isOwner && !isAssigned) {
      return res.status(403).json({
        success: false,
        error: 'You are not authorized to update this task',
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
      if (!['TODO', 'IN_PROGRESS', 'DONE'].includes(status)) {
        return res.status(400).json({ success: false, error: 'Invalid task status' });
      }
      updateData.status = status;
    }

    const updatedTask = await prisma.task.update({
      where: { id },
      data: updateData,
    });

    return res.status(200).json({
      success: true,
      message: 'Task updated successfully',
      task: updatedTask,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/tasks/:id - Safe delete task (Owner Client or Assigned Freelancer)
export const deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;

    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        milestone: {
          include: {
            project: {
              include: { project_assignment: true },
            },
          },
        },
        _count: { select: { deliverables: true } },
      },
    });

    if (!task) {
      return res.status(404).json({ success: false, error: 'Task not found' });
    }

    const isOwner = task.milestone.project.client_id === req.user.id;
    const isAssigned = task.milestone.project.project_assignment?.freelancer_id === req.user.id;

    if (!isOwner && !isAssigned) {
      return res.status(403).json({
        success: false,
        error: 'You are not authorized to delete this task',
      });
    }

    if (task._count.deliverables > 0) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete task that has existing deliverables.',
      });
    }

    await prisma.task.delete({ where: { id } });

    return res.status(200).json({
      success: true,
      message: 'Task deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
