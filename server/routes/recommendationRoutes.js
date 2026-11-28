import express from 'express';
import {
  getDailyRecommendation,
  getPracticeProblems,
  refreshRecommendations,
} from '../controllers/recommendationController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/daily', getDailyRecommendation);
router.get('/practice', getPracticeProblems);
router.post('/refresh', refreshRecommendations);

export default router;
