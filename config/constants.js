export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500,
};

export const ERROR_MESSAGES = {
  INVALID_CREDENTIALS: 'Invalid email or password',
  TOKEN_INVALID: 'Invalid or expired token',
  USER_ALREADY_EXISTS: 'User already exists',
  USER_NOT_FOUND: 'User not found',
  VIDEO_NOT_FOUND: 'Video not found',
  INVALID_VIDEO_URL: 'Invalid video URL',
  STREAMING_ERROR: 'Error streaming video',
  AUTHENTICATION_REQUIRED: 'Authentication required',
  SERVER_ERROR: 'Internal server error',
};

export const VIDEO_TYPES = [
  'video/mp4',
  'video/mpeg',
  'video/webm',
  'video/ogg',
  'video/quicktime',
  'video/x-msvideo',
  'video/x-matroska',
  'application/x-matroska',
  'video/x-flv',
  'video/3gpp',
  'video/mp2t',
  'application/x-mpegURL',
  'video/x-m4v',
  'video/moving-picture-experts-group',
  'application/octet-stream', // CDNs often use this for video files
];