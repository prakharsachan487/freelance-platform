import prisma from '../config/prisma.js';

// POST /api/projects/:projectId/messages - Send a message (Client owner or assigned Freelancer only)
export const sendMessage = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res
        .status(400)
        .json({ success: false, error: 'Message content is required' });
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: { project_assignment: true },
    });

    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    const isOwner = project.client_id === req.user.id;
    const isAssigned =
      project.project_assignment?.freelancer_id === req.user.id;

    if (!isOwner && !isAssigned && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        error: 'You are not authorized to send messages for this project',
      });
    }

    const message = await prisma.message.create({
      data: {
        project_id: projectId,
        sender_id: req.user.id,
        content: content.trim(),
      },
      include: {
        sender: {
          select: { id: true, name: true, role: true, email: true },
        },
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: message,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/projects/:projectId/messages - Get project messages (Client owner or assigned Freelancer only)
export const getProjectMessages = async (req, res, next) => {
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
    const isAssigned =
      project.project_assignment?.freelancer_id === req.user.id;

    if (!isOwner && !isAssigned && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        error: 'You are not authorized to view messages for this project',
      });
    }

    const messages = await prisma.message.findMany({
      where: { project_id: projectId },
      include: {
        sender: {
          select: { id: true, name: true, role: true, email: true },
        },
      },
      orderBy: { created_at: 'asc' },
    });

    return res.status(200).json({
      success: true,
      count: messages.length,
      messages,
    });
  } catch (error) {
    next(error);
  }
};
