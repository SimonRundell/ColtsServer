/**
 * @fileoverview JWT Authentication Middleware
 * @description Provides JWT token verification and generation for secure authentication
 * @author Devon RFC Development Team
 * @version 1.0.0
 */

const jwt = require('jsonwebtoken');
const config = require('../config');

/**
 * Verify JWT Token Middleware
 * Validates JWT token from Authorization header and attaches decoded user to request
 * 
 * @function verifyToken
 * @middleware
 * @param {Object} req - Express request object
 * @param {Object} req.headers - Request headers
 * @param {string} req.headers.authorization - JWT token (format: "Bearer <token>")
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {void}
 * 
 * @throws {401} No token provided
 * @throws {403} Invalid or expired token
 * 
 * @example
 * // Use as middleware in routes
 * router.post('/protected', verifyToken, (req, res) => {
 *   console.log(req.user); // Decoded JWT payload
 * });
 */
const verifyToken = (req, res, next) => {
  // Get token from header
  const token = req.headers['authorization'];

  if (!token) {
    return res.status(401).json({
      message: 'Access denied. No token provided.',
      data: null,
      status_code: 401
    });
  }

  try {
    // Remove 'Bearer ' prefix if present
    const tokenValue = token.startsWith('Bearer ') ? token.slice(7) : token;
    
    // Verify token
    const decoded = jwt.verify(tokenValue, config.jwt.secret);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({
      message: 'Invalid or expired token.',
      data: null,
      status_code: 403
    });
  }
};

/**
 * Generate JWT Token
 * Creates a signed JWT token with specified payload and configured expiration
 * 
 * @function generateToken
 * @param {Object} payload - Data to encode in the token
 * @param {number} payload.id - User ID
 * @param {string} payload.username - Username
 * @returns {string} Signed JWT token
 * 
 * @example
 * const token = generateToken({ id: 1, username: 'john_doe' });
 * // Returns: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 */
const generateToken = (payload) => {
  return jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn
  });
};

/**
 * Exported Authentication Functions
 * @module middleware/auth
 * @type {Object}
 * @property {Function} verifyToken - Middleware to verify JWT tokens
 * @property {Function} generateToken - Function to generate JWT tokens
 */
module.exports = {
  verifyToken,
  generateToken
};
