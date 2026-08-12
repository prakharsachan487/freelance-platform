import prisma from '../config/prisma.js';

// POST /api/projects/:projectId/proposals - Submit proposal for a project (FREELANCER only)
export const submitProposal = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const { cover_letter, bid_amount, estimated_days } = req.body;

    if (!cover_letter || !cover_letter.trim()) {
      return res.status(400).json({ success: false, error: 'Cover letter is required' });
    }

    const numericBid = parseFloat(bid_amount);
    if (isNaN(numericBid) || numericBid <= 0) {
      return res
        .status(400)
        .json({ success: false, error: 'Bid amount must be a positive number' });
    }

    const numericDays = parseInt(estimated_days);
    if (isNaN(numericDays) || numericDays <= 0) {
      return res
        .status(400)
        .json({ success: false, error: 'Estimated days must be a positive integer' });
    }

    // Verify project exists
    const project = await prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    if (project.status !== 'OPEN') {
      return res.status(400).json({
        success: false,
        error: `Cannot submit proposal. Project status is '${project.status}'`,
      });
    }

    if (project.client_id === req.user.id) {
      return res.status(400).json({
        success: false,
        error: 'You cannot submit a proposal for your own project',
      });
    }

    // Check duplicate proposal
    const existingProposal = await prisma.proposal.findUnique({
      where: {
        project_id_freelancer_id: {
          project_id: projectId,
          freelancer_id: req.user.id,
        },
      },
    });

    if (existingProposal) {
      return res.status(409).json({
        success: false,
        error: 'You have already submitted a proposal for this project',
      });
    }

    const proposal = await prisma.proposal.create({
      data: {
        project_id: projectId,
        freelancer_id: req.user.id,
        cover_letter: cover_letter.trim(),
        bid_amount: numericBid,
        estimated_days: numericDays,
        status: 'PENDING',
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Proposal submitted successfully',
      proposal,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/proposals/my - Get proposals submitted by authenticated freelancer (FREELANCER only)
export const getMyProposals = async (req, res, next) => {
  try {
    const proposals = await prisma.proposal.findMany({
      where: { freelancer_id: req.user.id },
      include: {
        project: {
          select: {
            id: true,
            title: true,
            budget: true,
            status: true,
            client: {
              select: { id: true, name: true },
            },
          },
        },
      },
      orderBy: { created_at: 'desc' },
    });

    return res.status(200).json({
      success: true,
      count: proposals.length,
      proposals,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/projects/:projectId/proposals - Get proposals for a project (CLIENT owner only)
export const getProjectProposals = async (req, res, next) => {
  try {
    const { projectId } = req.params;

    const project = await prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    if (project.client_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'You can only view proposals submitted to your own projects',
      });
    }

    const proposals = await prisma.proposal.findMany({
      where: { project_id: projectId },
      include: {
        freelancer: {
          select: {
            id: true,
            name: true,
            email: true,
            freelancer_profile: true,
          },
        },
      },
      orderBy: { created_at: 'desc' },
    });

    return res.status(200).json({
      success: true,
      count: proposals.length,
      proposals,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/proposals/:id - Update pending proposal (FREELANCER owner only)
export const updateProposal = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { cover_letter, bid_amount, estimated_days, status } = req.body;

    const proposal = await prisma.proposal.findUnique({
      where: { id },
    });

    if (!proposal) {
      return res.status(404).json({ success: false, error: 'Proposal not found' });
    }

    if (proposal.freelancer_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'You can only modify your own proposals',
      });
    }

    if (proposal.status !== 'PENDING' && status !== 'WITHDRAWN') {
      return res.status(400).json({
        success: false,
        error: `Cannot update proposal while status is '${proposal.status}'`,
      });
    }

    const updateData = {};
    if (cover_letter && cover_letter.trim()) updateData.cover_letter = cover_letter.trim();

    if (bid_amount !== undefined) {
      const numericBid = parseFloat(bid_amount);
      if (isNaN(numericBid) || numericBid <= 0) {
        return res
          .status(400)
          .json({ success: false, error: 'Bid amount must be a positive number' });
      }
      updateData.bid_amount = numericBid;
    }

    if (estimated_days !== undefined) {
      const numericDays = parseInt(estimated_days);
      if (isNaN(numericDays) || numericDays <= 0) {
        return res
          .status(400)
          .json({ success: false, error: 'Estimated days must be a positive integer' });
      }
      updateData.estimated_days = numericDays;
    }

    if (status === 'WITHDRAWN') {
      updateData.status = 'WITHDRAWN';
    }

    const updatedProposal = await prisma.proposal.update({
      where: { id },
      data: updateData,
    });

    return res.status(200).json({
      success: true,
      message: 'Proposal updated successfully',
      proposal: updatedProposal,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/proposals/:id - Soft withdraw proposal (FREELANCER owner only)
export const withdrawProposal = async (req, res, next) => {
  try {
    const { id } = req.params;

    const proposal = await prisma.proposal.findUnique({
      where: { id },
    });

    if (!proposal) {
      return res.status(404).json({ success: false, error: 'Proposal not found' });
    }

    if (proposal.freelancer_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        error: 'You can only withdraw your own proposals',
      });
    }

    if (proposal.status === 'WITHDRAWN') {
      return res
        .status(400)
        .json({ success: false, error: 'Proposal is already withdrawn' });
    }

    const withdrawnProposal = await prisma.proposal.update({
      where: { id },
      data: { status: 'WITHDRAWN' },
    });

    return res.status(200).json({
      success: true,
      message: 'Proposal withdrawn successfully',
      proposal: withdrawnProposal,
    });
  } catch (error) {
    next(error);
  }
};
