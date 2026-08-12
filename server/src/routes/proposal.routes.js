import { Router } from 'express';
import {
  getMyProposals,
  updateProposal,
  withdrawProposal,
} from '../controllers/proposal.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/role.middleware.js';

const router = Router();

// Freelancer proposal routes
router.get('/my', authenticateUser, authorizeRoles('FREELANCER'), getMyProposals);
router.patch('/:id', authenticateUser, authorizeRoles('FREELANCER'), updateProposal);
router.delete('/:id', authenticateUser, authorizeRoles('FREELANCER'), withdrawProposal);

export default router;
