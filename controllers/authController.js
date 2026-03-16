import { User } from '../models/index.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import { generateToken } from '../utils/jwt.js';
import { HTTP_STATUS, ERROR_MESSAGES } from '../config/constants.js';
import { logger } from '../utils/logger.js';

export const register = async (req, res, next) => {
  try {
    const { email, password, username } = req.body;

    logger.info(`[Auth] Register attempt - Email: ${email}`);

    // Validation
    if (!email || !password || !username) {
      logger.warn(`[Auth] Register - Missing fields - Email: ${email}`);
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: 'Email, password, and username required',
      });
    }

    if (password.length < 6) {
      logger.warn(`[Auth] Register - Weak password - Email: ${email}`);
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: 'Password at least 6 characters',
      });
    }

    // Check if user exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      logger.warn(`[Auth] Register - User exists - Email: ${email}`);
      return res.status(HTTP_STATUS.CONFLICT).json({
        success: false,
        message: 'User already exists',
      });
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create user
    const user = await User.create(email, hashedPassword, username);

    // Generate token
    const token = generateToken(user.id);

    logger.info(`[Auth] User registered - ID: ${user.id}, Email: ${email}`);

    res.status(HTTP_STATUS.CREATED).json({
      success: true,
      message: 'Registered',
      data: {
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
        },
        token,
      },
    });
  } catch (error) {
    logger.error('[Auth] Register error', error.message);
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    logger.info(`[Auth] Login attempt - Email: ${email}`);

    // Validation
    if (!email || !password) {
      logger.warn(`[Auth] Login - Missing fields - Email: ${email}`);
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: 'Email and password required',
      });
    }

    // Find user
    const user = await User.findByEmail(email);
    if (!user) {
      logger.warn(`[Auth] Login - User not found - Email: ${email}`);
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    // Compare password
    const isValidPassword = await comparePassword(password, user.password);
    if (!isValidPassword) {
      logger.warn(`[Auth] Login - Invalid password - Email: ${email}`);
      return res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    // Generate token
    const token = generateToken(user.id);

    logger.info(`[Auth] Login successful - ID: ${user.id}, Email: ${email}`);

    res.status(HTTP_STATUS.OK).json({
      success: true,
      message: 'Login OK',
      data: {
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
        },
        token,
      },
    });
  } catch (error) {
    logger.error('[Auth] Login error', error.message);
    next(error);
  }
};

export const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);

    if (!user) {
      logger.warn(`[Auth] Profile - User not found - ID: ${req.userId}`);
      return res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: 'User not found',
      });
    }

    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    logger.error('[Auth] Profile error', error.message);
    next(error);
  }
};
