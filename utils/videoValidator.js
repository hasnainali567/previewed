import axios from 'axios';
import { VIDEO_TYPES } from '../config/constants';

// Extract Google Drive file ID from various URL formats
export const extractGoogleDriveFileId = (url) => {
  const patterns = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9-_]+)/, // /file/d/FILE_ID/view
    /drive\.google\.com\/open\?id=([a-zA-Z0-9-_]+)/, // /open?id=FILE_ID
    /drive\.google\.com\/uc\?id=([a-zA-Z0-9-_]+)/, // /uc?id=FILE_ID
    /drive\.google\.com\/.*[?&]id=([a-zA-Z0-9-_]+)/, // any param id=FILE_ID
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      return match[1];
    }
  }
  return null;
};

// Convert Google Drive sharing URL to direct stream URL
export const getGoogleDriveStreamUrl = (url) => {
  const fileId = extractGoogleDriveFileId(url);
  if (!fileId) return null;
  return `https://drive.google.com/uc?id=${fileId}`;
};

// Check if URL is a Google Drive link
export const isGoogleDriveUrl = (url) => {
  return url.includes('drive.google.com');
};

// Validate if URL is a valid video URL
export const isValidVideoUrl = (url) => {
  try {
    const urlObj = new URL(url);
    return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
  } catch {
    return false;
  }
};

// Get video headers (content-length, content-type, etc.)
export const getVideoHeaders = async (videoUrl, isGoogleDrive = false) => {
  try {
    // Try HEAD request first (faster)
    try {
      const response = await axios.head(videoUrl, {
        timeout: 5000,
        maxRedirects: 5,
      });
      return response.headers;
    } catch (headError) {
      // Check for private/restricted access errors on Google Drive
      if (isGoogleDrive && (headError.response?.status === 403 || headError.response?.status === 401)) {
        throw new Error('Private Google Drive video. Please make it publicly accessible.');
      }

      // If HEAD fails, try GET with stream (some servers block HEAD)
      try {
        const response = await axios.get(videoUrl, {
          timeout: 5000,
          maxRedirects: 5,
          responseType: 'stream',
        });
        response.data.destroy(); // Destroy stream to avoid hanging
        return response.headers;
      } catch (getError) {
        // Check for private/restricted access errors on Google Drive
        if (isGoogleDrive && (getError.response?.status === 403 || getError.response?.status === 401)) {
          throw new Error('Private Google Drive video. Please make it publicly accessible.');
        }
        throw getError;
      }
    }
  } catch (error) {
    throw new Error(`Unable to fetch video headers: ${error.message}`);
  }
};

// Validate response is a video file
export const isVideoContentType = (contentType, isGoogleDrive = false) => {
  // For Google Drive, we accept text/html since the /uc endpoint serves it that way
  // but still validates as playable video
  if (isGoogleDrive && contentType.includes('text/html')) {
    return true;
  }

  return VIDEO_TYPES.some((type) => contentType.includes(type));
};

// Validate range request
export const parseRangeHeader = (rangeHeader, totalSize) => {
  if (!rangeHeader) return null;

  const rangeParts = rangeHeader.replace(/bytes=/, '').split('-');
  const start = parseInt(rangeParts[0], 10);
  const end = rangeParts[1] ? parseInt(rangeParts[1], 10) : totalSize - 1;

  if (start > end || start < 0 || end >= totalSize) {
    return null;
  }

  return { start, end };
};
