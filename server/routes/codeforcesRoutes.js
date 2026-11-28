import express from 'express';
import {
  connectHandle,
  getProfile,
  syncSubmissions,
  getSubmissions,
} from '../controllers/codeforcesController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// All Codeforces routes require authentication
router.use(protect);

router.post('/connect', connectHandle);
router.get('/profile', getProfile);
router.post('/sync', syncSubmissions);
router.get('/submissions', getSubmissions);

export default router;
