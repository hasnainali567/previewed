import express from 'express';
import {
  uploadVideo,
  getVideo,
  streamVideo,
  getUserVideos,
  getWatchHistory,
  deleteVideo,
} from '../controllers/videoController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Public route - get video info
router.get('/:id', getVideo);

// Stream route (public)
router.get('/:id/stream', streamVideo);

// Protected routes
router.post('/', authenticate, uploadVideo);
router.get('/user/videos', authenticate, getUserVideos);
router.get('/user/history', authenticate, getWatchHistory);
router.delete('/:id', authenticate, deleteVideo);

export default router;
