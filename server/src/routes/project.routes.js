import { Router } from 'express';
import {
  createProject,
  getMyProjects,
  getOpenProjects,
  getProjectById,
  updateProject,
  cancelProject,
  assignProject,
  completeProject,
  getProjectHistory,
} from '../controllers/project.controller.js';
import {
  submitProposal,
  getProjectProposals,
} from '../controllers/proposal.controller.js';
import {
  createMilestone,
  getProjectMilestones,
} from '../controllers/milestone.controller.js';
import {
  createProjectReview,
  getProjectReviews,
} from '../controllers/review.controller.js';
import {
  sendMessage,
  getProjectMessages,
} from '../controllers/message.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/role.middleware.js';

const router = Router();

// Public / Authenticated discovery route
router.get('/', authenticateUser, getOpenProjects);

// Client project creation & list
router.post('/', authenticateUser, authorizeRoles('CLIENT'), createProject);
router.get('/my', authenticateUser, authorizeRoles('CLIENT'), getMyProjects);
router.get('/history', authenticateUser, getProjectHistory);

// Single project operations
router.get('/:id', authenticateUser, getProjectById);
router.patch('/:id', authenticateUser, authorizeRoles('CLIENT'), updateProject);
router.delete('/:id', authenticateUser, authorizeRoles('CLIENT'), cancelProject);

// Project completion & assignment (Client only)
router.patch(
  '/:projectId/complete',
  authenticateUser,
  authorizeRoles('CLIENT'),
  completeProject
);
router.post(
  '/:projectId/assign',
  authenticateUser,
  authorizeRoles('CLIENT'),
  assignProject
);

// Proposals related to a project
router.post(
  '/:projectId/proposals',
  authenticateUser,
  authorizeRoles('FREELANCER'),
  submitProposal
);
router.get(
  '/:projectId/proposals',
  authenticateUser,
  authorizeRoles('CLIENT'),
  getProjectProposals
);

// Milestones related to a project
router.post(
  '/:projectId/milestones',
  authenticateUser,
  authorizeRoles('CLIENT'),
  createMilestone
);
router.get(
  '/:projectId/milestones',
  authenticateUser,
  getProjectMilestones
);

// Messages related to a project
router.post(
  '/:projectId/messages',
  authenticateUser,
  sendMessage
);
router.get(
  '/:projectId/messages',
  authenticateUser,
  getProjectMessages
);

// Reviews related to a project
router.post(
  '/:projectId/reviews',
  authenticateUser,
  createProjectReview
);
router.get(
  '/:projectId/reviews',
  authenticateUser,
  getProjectReviews
);

export default router;
