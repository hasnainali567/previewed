import axios from 'axios';
import { Video } from '../models/index.js';
import {
  isValidVideoUrl,
  getVideoHeaders,
  isVideoContentType,
  parseRangeHeader,
  isGoogleDriveUrl,
  getGoogleDriveStreamUrl,
} from '../utils/videoValidator.js';
import { HTTP_STATUS, ERROR_MESSAGES } from '../config/constants.js';
import { logger } from '../utils/logger.js';

export const uploadVideo = async (req, res, next) => {
  try {
    const { title, videoUrl, description, thumbnailUrl } = req.body;
    const userId = req.userId;

    logger.info(`[Video Upload] User ${userId} attempting to add video`);

    // Validation
    if (!title || !videoUrl) {
      logger.warn(`[Video Upload] Missing required fields - User: ${userId}`);
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: 'Title and URL required',
      });
    }

    if (!isValidVideoUrl(videoUrl)) {
      logger.warn(`[Video Upload] Invalid URL format - ${videoUrl}`);
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: 'Invalid video URL',
      });
    }

    // Check if Google Drive URL and convert if needed
    let finalVideoUrl = videoUrl;
    const isGDrive = isGoogleDriveUrl(videoUrl);
    if (isGDrive) {
      const streamUrl = getGoogleDriveStreamUrl(videoUrl);
      if (streamUrl) {
        finalVideoUrl = streamUrl;
        logger.info(`[Video Upload] Converted Google Drive URL to stream URL`);
      }
    }

    // Validate video URL is accessible and is a video
    let videoHeaders;
    try {
      videoHeaders = await getVideoHeaders(finalVideoUrl, isGDrive);
      logger.info(`[Video Upload] Headers fetched for ${finalVideoUrl.substring(0, 50)}...`);
    } catch (error) {
      logger.error(`[Video Upload] Cannot fetch headers - ${finalVideoUrl}`, error.message);
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: error.message.includes('privately shared') 
          ? error.message 
          : 'Cannot access video URL',
      });
    }

    // Check content type
    const contentType = videoHeaders['content-type'] || '';
    
    // If content-type is provided, validate it. If not provided, allow it anyway
    // (some CDNs don't send proper headers)
    if (contentType && !isVideoContentType(contentType, isGDrive)) {
      logger.warn(`[Video Upload] Invalid content type: ${contentType}`);
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: 'Unsupported video format',
      });
    }

    // Create video record (use final URL which may be converted Google Drive stream URL)
    const video = await Video.create(userId, title, finalVideoUrl, description || '', thumbnailUrl);
    
    logger.info(`[Video Upload] Video created successfully - ID: ${video.id}, Title: ${title}`);

    res.status(HTTP_STATUS.CREATED).json({
      success: true,
      message: 'Video added',
      data: { video },
    });
  } catch (error) {
    logger.error('[Video Upload] Server error', error.message);
    next(error);
  }
};

export const getVideo = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Get video record
    const video = await Video.findById(id);
    if (!video) {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: ERROR_MESSAGES.VIDEO_NOT_FOUND,
      });
    }

    // Increment view count
    await Video.incrementViewCount(id);

    // Add to watch history if user is authenticated
    if (req.userId) {
      await Video.addWatchHistory(req.userId, id);
    }

    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: { video },
    });
  } catch (error) {
    next(error);
  }
};

export const streamVideo = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Get video record
    const video = await Video.findById(id);
    if (!video) {
      logger.warn(`[Stream] Video not found - ID: ${id}`);
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: 'Video not found',
      });
    }

    logger.info(`[Stream] Streaming video - ID: ${id}, Title: ${video.title}`);

    // Get video headers
    let videoHeaders;
    try {
      const isGDrive = isGoogleDriveUrl(video.video_url);
      videoHeaders = await getVideoHeaders(video.video_url, isGDrive);
    } catch (error) {
      logger.error(`[Stream] Cannot fetch video headers - ${video.video_url}`, error.message);
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: error.message.includes('privately shared')
          ? error.message
          : 'Cannot stream video',
      });
    }

    const contentLength = parseInt(videoHeaders['content-length'], 10) || 0;
    const contentType = videoHeaders['content-type'] || 'video/mp4';
    const rangeHeader = req.headers.range;

    // Handle range requests for seeking
    if (rangeHeader) {
      const range = parseRangeHeader(rangeHeader, contentLength);

      if (!range) {
        logger.warn(`[Stream] Invalid range request - ${rangeHeader}`);
        return res.status(416).json({
          success: false,
          message: 'Invalid range',
        });
      }

      const { start, end } = range;
      const chunkSize = end - start + 1;

      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Length', chunkSize);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${contentLength}`);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.status(206);

      // Stream the specific range
      const axiosConfig = {
        responseType: 'stream',
        headers: {
          Range: `bytes=${start}-${end}`,
        },
      };

      try {
        const response = await axios.get(video.video_url, axiosConfig);
        response.data.pipe(res);

        response.data.on('error', (error) => {
          logger.error(`[Stream] Range request error - Video ID: ${id}`, error.message);
          if (!res.headersSent) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
              success: false,
              message: 'Stream error',
            });
          }
        });
      } catch (error) {
        logger.error(`[Stream] Range request failed - Video ID: ${id}`, error.message);
        if (!res.headersSent) {
          res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: 'Stream error',
          });
        }
      }
    } else {
      // Stream entire file
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Length', contentLength);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=3600');

      try {
        const response = await axios.get(video.video_url, {
          responseType: 'stream',
        });
        response.data.pipe(res);

        response.data.on('error', (error) => {
          logger.error(`[Stream] Full stream error - Video ID: ${id}`, error.message);
          if (!res.headersSent) {
            res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
              success: false,
              message: 'Stream error',
            });
          }
        });
      } catch (error) {
        logger.error(`[Stream] Full stream failed - Video ID: ${id}`, error.message);
        if (!res.headersSent) {
          res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: 'Stream error',
          });
        }
      }
    }
  } catch (error) {
    logger.error('[Stream] Server error', error.message);
    next(error);
  }
};

export const getUserVideos = async (req, res, next) => {
  try {
    const userId = req.userId;
    const { limit = 10, offset = 0 } = req.query;

    const videos = await Video.findByUser(userId, parseInt(limit), parseInt(offset));

    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: { videos },
    });
  } catch (error) {
    next(error);
  }
};

export const getWatchHistory = async (req, res, next) => {
  try {
    const userId = req.userId;
    const { limit = 20, offset = 0 } = req.query;

    const history = await Video.getWatchHistory(userId, parseInt(limit), parseInt(offset));

    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: { history },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteVideo = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.userId;

    // Verify video exists and belongs to user
    const video = await Video.findById(id);
    if (!video) {
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: ERROR_MESSAGES.VIDEO_NOT_FOUND,
      });
    }

    if (video.user_id !== userId) {
      return res.status(HTTP_STATUS.FORBIDDEN).json({
        success: false,
        message: 'You can only delete your own videos',
      });
    }

    // Delete video
    const deleted = await Video.deleteVideo(id, userId);

    if (!deleted) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: 'Failed to delete video',
      });
    }

    res.status(HTTP_STATUS.OK).json({
      success: true,
      message: 'Video deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
