import { Router } from 'express';
import { getMyReviews } from '../controllers/review.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';

const router = Router();

// My reviews (given & received)
router.get('/my', authenticateUser, getMyReviews);

export default router;
