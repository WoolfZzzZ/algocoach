import express from 'express';
import {
  getCoachingInsights,
  explainProblem,
} from '../controllers/geminiController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/insights', getCoachingInsights);
router.post('/explain-problem', explainProblem);

export default router;
