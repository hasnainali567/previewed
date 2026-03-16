import { HTTP_STATUS, ERROR_MESSAGES } from '../config/constants.js';
import { logger } from '../utils/logger.js';

export const errorHandler = (err, req, res, next) => {
  logger.error(`[Error Handler] ${req.method} ${req.path}`, err.message);

  const status = err.status || HTTP_STATUS.INTERNAL_SERVER_ERROR;
  const message = err.message || ERROR_MESSAGES.SERVER_ERROR;

  res.status(status).json({
    success: false,
    message: message.length > 100 ? message.substring(0, 100) + '...' : message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

export const notFoundHandler = (req, res) => {
  logger.warn(`[404] Route not found - ${req.method} ${req.path}`);
  res.status(HTTP_STATUS.NOT_FOUND).json({
    success: false,
    message: 'Route not found',
  });
};
