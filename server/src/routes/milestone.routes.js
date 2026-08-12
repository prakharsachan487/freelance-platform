import { Router } from 'express';
import {
  getMilestoneById,
  updateMilestone,
  deleteMilestone,
} from '../controllers/milestone.controller.js';
import {
  createTask,
  getMilestoneTasks,
} from '../controllers/task.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/role.middleware.js';

const router = Router();

// Milestone operations
router.get('/:id', authenticateUser, getMilestoneById);
router.patch('/:id', authenticateUser, authorizeRoles('CLIENT'), updateMilestone);
router.delete('/:id', authenticateUser, authorizeRoles('CLIENT'), deleteMilestone);

// Milestone tasks sub-routes
router.post('/:milestoneId/tasks', authenticateUser, createTask);
router.get('/:milestoneId/tasks', authenticateUser, getMilestoneTasks);

export default router;
