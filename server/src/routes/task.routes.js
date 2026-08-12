import { Router } from 'express';
import {
  updateTask,
  deleteTask,
} from '../controllers/task.controller.js';
import {
  submitDeliverable,
  getTaskDeliverables,
} from '../controllers/deliverable.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/role.middleware.js';

const router = Router();

// Task operations
router.patch('/:id', authenticateUser, updateTask);
router.delete('/:id', authenticateUser, deleteTask);

// Task deliverables sub-routes
router.post(
  '/:taskId/deliverables',
  authenticateUser,
  authorizeRoles('FREELANCER'),
  submitDeliverable
);
router.get('/:taskId/deliverables', authenticateUser, getTaskDeliverables);

export default router;
