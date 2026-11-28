import express from 'express';
import {
  getAnalytics,
  getTagAnalytics,
  recomputeAnalytics,
} from '../controllers/analyticsController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getAnalytics);
router.get('/tags', getTagAnalytics);
router.post('/compute', recomputeAnalytics);

export default router;
