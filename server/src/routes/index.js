import { Router } from 'express';
import authRoutes from './auth.routes.js';
import projectRoutes from './project.routes.js';
import proposalRoutes from './proposal.routes.js';
import milestoneRoutes from './milestone.routes.js';
import taskRoutes from './task.routes.js';
import deliverableRoutes from './deliverable.routes.js';
import reviewRoutes from './review.routes.js';
import userRoutes from './user.routes.js';
import { getUserReviews } from '../controllers/review.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/role.middleware.js';

const router = Router();

// Base API route GET /api
router.get('/', (_req, res) => {
  res.json({
    message: 'Freelance Platform API is running',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// Authentication routes
router.use('/auth', authRoutes);

// User Profile & Directory routes
router.use('/users', userRoutes);

// Project & Proposal routes
router.use('/projects', projectRoutes);
router.use('/proposals', proposalRoutes);

// Milestone, Task & Deliverable routes
router.use('/milestones', milestoneRoutes);
router.use('/tasks', taskRoutes);
router.use('/deliverables', deliverableRoutes);

// Review routes
router.use('/reviews', reviewRoutes);
router.get('/users/:userId/reviews', authenticateUser, getUserReviews);

// Role authorization test routes
router.get(
  '/test/client-only',
  authenticateUser,
  authorizeRoles('CLIENT'),
  (req, res) => {
    res.json({ success: true, message: 'Welcome Client', user: req.user });
  }
);

router.get(
  '/test/freelancer-only',
  authenticateUser,
  authorizeRoles('FREELANCER'),
  (req, res) => {
    res.json({ success: true, message: 'Welcome Freelancer', user: req.user });
  }
);

router.get(
  '/test/admin-only',
  authenticateUser,
  authorizeRoles('ADMIN'),
  (req, res) => {
    res.json({ success: true, message: 'Welcome Admin', user: req.user });
  }
);

export default router;
