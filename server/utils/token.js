import jwt from 'jsonwebtoken';
import { ENV } from '../config/env.js';

/**
 * Sign JWT token for authenticated user
 * @param {string} userId
 * @returns {string} Signed JWT token
 */
export const generateToken = (userId) => {
  return jwt.sign({ id: userId }, ENV.JWT_SECRET, {
    expiresIn: ENV.JWT_EXPIRES_IN || '7d',
  });
};

/**
 * Verify JWT token
 * @param {string} token
 * @returns {object} Decoded payload
 */
export const verifyToken = (token) => {
  return jwt.verify(token, ENV.JWT_SECRET);
};

export default {
  generateToken,
  verifyToken,
};
