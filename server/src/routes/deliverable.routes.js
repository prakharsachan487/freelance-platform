import { Router } from 'express';
import {
  getDeliverableById,
  reviewDeliverable,
} from '../controllers/deliverable.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/role.middleware.js';

const router = Router();

// Deliverable operations
router.get('/:id', authenticateUser, getDeliverableById);
router.patch(
  '/:id/review',
  authenticateUser,
  authorizeRoles('CLIENT'),
  reviewDeliverable
);

export default router;
