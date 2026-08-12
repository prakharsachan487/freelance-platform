import { Router } from 'express';
import {
  getUserProfile,
  updateUserProfile,
  getFreelancers,
} from '../controllers/user.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/role.middleware.js';

const router = Router();

// Profile endpoints (Authenticated users)
router.get('/profile', authenticateUser, getUserProfile);
router.patch('/profile', authenticateUser, updateUserProfile);

// Freelancers directory search (Authenticated users / Clients)
router.get('/freelancers', authenticateUser, getFreelancers);

export default router;
