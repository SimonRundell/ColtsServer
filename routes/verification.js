/**
 * @fileoverview Email Verification Routes
 * @description Handles email verification token generation, verification, and status checks
 * @author Devon RFC Development Team
 * @version 1.0.0
 * 
 * @description Email Verification System Flow:
 * 1. User registers (validLogin = 0)
 * 2. Frontend calls POST /api/verification/generate
 * 3. Backend generates secure token, stores in DB with 24h expiration
 * 4. Frontend sends email with verification link containing token
 * 5. User clicks link in email
 * 6. Frontend calls POST /api/verification/verify with token
 * 7. Backend validates token, sets validLogin = 1
 * 8. User can now log in
 */

const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const db = require('../db');

/**
 * @typedef {Object} GenerateTokenRequest
 * @property {string} login - Username/login identifier
 */

/**
 * @typedef {Object} VerifyTokenRequest
 * @property {string} token - 64-character hex verification token
 */

/**
 * Generate Verification Token Endpoint
 * Creates a cryptographically secure verification token for email verification
 * Token expires after 24 hours
 * 
 * @route POST /api/verification/generate
 * @param {GenerateTokenRequest} req.body - Login identifier
 * @returns {Object} 200 - Token generated successfully
 * @returns {Object} 200.message - Success message
 * @returns {Object} 200.data - Response data
 * @returns {string} 200.data.token - 64-character hex verification token
 * @returns {string} 200.data.login - User's login/username
 * @returns {string} 200.data.expiresAt - ISO timestamp of token expiration
 * @returns {string} 200.data.verificationLink - Full verification URL with token
 * @returns {number} 200.status_code - HTTP status code
 * 
 * @returns {Object} 400 - Invalid request or user already verified
 * @returns {Object} 404 - User not found
 * @returns {Object} 500 - Server error
 * 
 * @security None required for this endpoint
 * 
 * @example
 * // Request
 * POST /api/verification/generate
 * {
 *   "login": "username"
 * }
 * 
 * // Success Response
 * {
 *   "message": "Verification token generated successfully.",
 *   "data": {
 *     "token": "a1b2c3d4e5f6...64-character-hex-string",
 *     "login": "username",
 *     "expiresAt": "2025-11-08T20:00:00.000Z",
 *     "verificationLink": "http://localhost:3000/verify?token=a1b2c3d4e5f6..."
 *   },
 *   "status_code": 200
 * }
 */
router.post('/generate', async (req, res) => {
  try {
    const { login } = req.body;

    if (!login || typeof login !== 'string' || login.trim() === '') {
      return res.status(400).json({
        message: 'Invalid request. Please provide login.',
        data: null,
        status_code: 400
      });
    }

    // Check if user exists
    const [users] = await db.execute(
      'SELECT id, login, validLogin FROM tblusers WHERE login = ? LIMIT 1',
      [login]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: 'User not found.',
        data: null,
        status_code: 404
      });
    }

    const user = users[0];

    // Check if already validated
    if (user.validLogin === 1) {
      return res.status(400).json({
        message: 'User is already validated.',
        data: { login: user.login, validLogin: 1 },
        status_code: 400
      });
    }

    // Generate secure random token (32 bytes = 64 hex characters)
    const verificationToken = crypto.randomBytes(32).toString('hex');
    
    // Token expires in 24 hours
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    // Store token in database
    // Note: You'll need to add these columns to tblusers table:
    // - verificationToken VARCHAR(255)
    // - tokenExpiresAt DATETIME
    await db.execute(
      'UPDATE tblusers SET verificationToken = ?, tokenExpiresAt = ? WHERE id = ?',
      [verificationToken, expiresAt, user.id]
    );

    console.log(`Verification token generated for user: ${login}`);

    res.status(200).json({
      message: 'Verification token generated successfully.',
      data: {
        token: verificationToken,
        login: user.login,
        expiresAt: expiresAt.toISOString(),
        verificationLink: `http://localhost:3000/verify?token=${verificationToken}`
      },
      status_code: 200
    });

  } catch (error) {
    console.error('Generate token error:', error);
    res.status(500).json({
      message: `Error generating verification token: ${error.message}`,
      data: null,
      status_code: 500
    });
  }
});

/**
 * Verify Token and Activate User Endpoint
 * Validates verification token and activates user account
 * Sets validLogin = 1, allowing user to log in
 * Token is cleared after successful verification (one-time use)
 * 
 * @route POST /api/verification/verify
 * @param {VerifyTokenRequest} req.body - Verification token
 * @returns {Object} 200 - Email verified successfully
 * @returns {Object} 200.message - Success message
 * @returns {Object} 200.data - Response data
 * @returns {string} 200.data.login - User's login/username
 * @returns {number} 200.data.validLogin - Verification status (1 = verified)
 * @returns {string} 200.data.verifiedAt - ISO timestamp of verification
 * @returns {number} 200.status_code - HTTP status code
 * 
 * @returns {Object} 400 - Invalid request, already verified, or token expired
 * @returns {Object} 404 - Invalid token (not found in database)
 * @returns {Object} 500 - Server error
 * 
 * @security None required for this endpoint
 * 
 * @example
 * // Request
 * POST /api/verification/verify
 * {
 *   "token": "a1b2c3d4e5f6...64-character-hex-string"
 * }
 * 
 * // Success Response
 * {
 *   "message": "Email verified successfully. Your account is now active.",
 *   "data": {
 *     "login": "username",
 *     "validLogin": 1,
 *     "verifiedAt": "2025-11-07T20:00:00.000Z"
 *   },
 *   "status_code": 200
 * }
 * 
 * @example
 * // Token Expired Response (400)
 * {
 *   "message": "Verification token has expired. Please request a new one.",
 *   "data": { "expired": true, "expiredAt": "2025-11-06T20:00:00.000Z" },
 *   "status_code": 400
 * }
 */
router.post('/verify', async (req, res) => {
  try {
    const { token } = req.body;

    if (!token || typeof token !== 'string' || token.trim() === '') {
      return res.status(400).json({
        message: 'Invalid request. Please provide verification token.',
        data: null,
        status_code: 400
      });
    }

    // Find user with this token
    const [users] = await db.execute(
      'SELECT id, login, validLogin, tokenExpiresAt FROM tblusers WHERE verificationToken = ? LIMIT 1',
      [token]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: 'Invalid verification token.',
        data: null,
        status_code: 404
      });
    }

    const user = users[0];

    // Check if already validated
    if (user.validLogin === 1) {
      return res.status(400).json({
        message: 'User is already validated.',
        data: { login: user.login, validLogin: 1 },
        status_code: 400
      });
    }

    // Check if token has expired
    const now = new Date();
    const expiresAt = new Date(user.tokenExpiresAt);

    if (now > expiresAt) {
      return res.status(400).json({
        message: 'Verification token has expired. Please request a new one.',
        data: { expired: true, expiredAt: expiresAt.toISOString() },
        status_code: 400
      });
    }

    // Validate the user
    await db.execute(
      'UPDATE tblusers SET validLogin = 1, verificationToken = NULL, tokenExpiresAt = NULL WHERE id = ?',
      [user.id]
    );

    console.log(`User validated successfully: ${user.login}`);

    res.status(200).json({
      message: 'Email verified successfully. Your account is now active.',
      data: {
        login: user.login,
        validLogin: 1,
        verifiedAt: new Date().toISOString()
      },
      status_code: 200
    });

  } catch (error) {
    console.error('Verify token error:', error);
    res.status(500).json({
      message: `Error verifying token: ${error.message}`,
      data: null,
      status_code: 500
    });
  }
});

/**
 * Check Verification Status Endpoint
 * Returns current email verification status for a user
 * 
 * @route GET /api/verification/status/:login
 * @param {string} req.params.login - Username/login identifier
 * @returns {Object} 200 - Status retrieved successfully
 * @returns {Object} 200.message - Success message
 * @returns {Object} 200.data - Response data
 * @returns {string} 200.data.login - User's login/username
 * @returns {number} 200.data.validLogin - Verification status (0 or 1)
 * @returns {boolean} 200.data.isVerified - Boolean verification status
 * @returns {number} 200.status_code - HTTP status code
 * 
 * @returns {Object} 404 - User not found
 * @returns {Object} 500 - Server error
 * 
 * @security None required for this endpoint
 * 
 * @example
 * // Request
 * GET /api/verification/status/username
 * 
 * // Success Response
 * {
 *   "message": "Verification status retrieved.",
 *   "data": {
 *     "login": "username",
 *     "validLogin": 1,
 *     "isVerified": true
 *   },
 *   "status_code": 200
 * }
 */
router.get('/status/:login', async (req, res) => {
  try {
    const { login } = req.params;

    const [users] = await db.execute(
      'SELECT login, validLogin FROM tblusers WHERE login = ? LIMIT 1',
      [login]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: 'User not found.',
        data: null,
        status_code: 404
      });
    }

    const user = users[0];

    res.status(200).json({
      message: 'Verification status retrieved.',
      data: {
        login: user.login,
        validLogin: user.validLogin,
        isVerified: user.validLogin === 1
      },
      status_code: 200
    });

  } catch (error) {
    console.error('Status check error:', error);
    res.status(500).json({
      message: `Error checking status: ${error.message}`,
      data: null,
      status_code: 500
    });
  }
});

/**
 * Exported Verification Router
 * @module routes/verification
 * @type {express.Router}
 */
module.exports = router;
