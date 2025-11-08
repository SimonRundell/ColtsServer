/**
 * @fileoverview Authentication Routes
 * @description Handles user registration and login with JWT token generation
 * @author Devon RFC Development Team
 * @version 1.0.0
 */

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { generateToken } = require('../middleware/auth');

/**
 * @typedef {Object} LoginRequest
 * @property {string} login - Username/login identifier
 * @property {string} password - User password (plaintext or pre-hashed)
 * @property {boolean} [preHashed=false] - Whether password is already bcrypt hashed
 * @property {string} [table='tblusers'] - Database table name
 * @property {string} [usernameField='login'] - Username column name
 * @property {string} [passwordField='password'] - Password column name
 */

/**
 * @typedef {Object} RegisterRequest
 * @property {string} login - Username/login identifier
 * @property {string} password - User password (will be hashed)
 * @property {string} [email] - User email address
 * @property {string} [table='tblusers'] - Database table name
 */

/**
 * Login Endpoint
 * Authenticates user credentials and returns JWT token
 * Checks email verification status (validLogin must be 1)
 * 
 * @route POST /api/auth/login
 * @param {LoginRequest} req.body - Login credentials
 * @returns {Object} 200 - Login successful with JWT token
 * @returns {Object} 200.message - Success message
 * @returns {Object} 200.data - Response data
 * @returns {string} 200.data.token - JWT authentication token
 * @returns {Object} 200.data.user - User object (password removed)
 * @returns {number} 200.status_code - HTTP status code
 * 
 * @returns {Object} 400 - Missing login or password
 * @returns {Object} 401 - Invalid credentials
 * @returns {Object} 403 - Email not verified (validLogin = 0)
 * @returns {Object} 500 - Server error
 * 
 * @security None required for this endpoint
 * 
 * @example
 * // Request
 * POST /api/auth/login
 * {
 *   "login": "username",
 *   "password": "password123"
 * }
 * 
 * // Success Response
 * {
 *   "message": "Login successful.",
 *   "data": {
 *     "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
 *     "user": { "id": 1, "login": "username", "validLogin": 1 }
 *   },
 *   "status_code": 200
 * }
 * 
 * @example
 * // Email Not Verified Response (403)
 * {
 *   "message": "Email not verified. Please check your email and verify your account.",
 *   "data": { "emailVerified": false, "login": "username" },
 *   "status_code": 403
 * }
 */
router.post('/login', async (req, res) => {
  try {
    const { login, password, preHashed = false, table = 'tblusers', usernameField = 'login', passwordField = 'password' } = req.body;

    if (!login || !password) {
      return res.status(400).json({
        message: 'Please provide login and password.',
        data: null,
        status_code: 400
      });
    }

    // Query user from database
    const query = `SELECT * FROM ${table} WHERE ${usernameField} = ? LIMIT 1`;
    const [rows] = await db.execute(query, [login]);

    if (rows.length === 0) {
      return res.status(401).json({
        message: 'Invalid credentials.',
        data: null,
        status_code: 401
      });
    }

    const user = rows[0];

    let isPasswordValid = false;

    if (preHashed) {
      // Frontend sent bcrypt hash - direct string comparison
      // WARNING: This is vulnerable to replay attacks
      isPasswordValid = (password === user[passwordField]);
    } else {
      // Frontend sent plaintext - compare using bcrypt (RECOMMENDED)
      isPasswordValid = await bcrypt.compare(password, user[passwordField]);
    }

    if (!isPasswordValid) {
      return res.status(401).json({
        message: 'Invalid credentials.',
        data: null,
        status_code: 401
      });
    }

    // Check if user email is verified (validLogin must be 1)
    if (user.validLogin !== undefined && user.validLogin === 0) {
      return res.status(403).json({
        message: 'Email not verified. Please check your email and verify your account.',
        data: { 
          emailVerified: false,
          login: user[usernameField]
        },
        status_code: 403
      });
    }

    // Generate token
    const token = generateToken({
      id: user.id,
      username: user[usernameField]
    });

    // Remove password from user object
    delete user[passwordField];

    res.status(200).json({
      message: 'Login successful.',
      data: { token, user },
      status_code: 200
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      message: `Error during login: ${error.message}`,
      data: null,
      status_code: 500
    });
  }
});

/**
 * Register Endpoint
 * Creates a new user account with hashed password
 * User is created with validLogin = 0 (requires email verification)
 * 
 * @route POST /api/auth/register
 * @param {RegisterRequest} req.body - Registration data
 * @returns {Object} 201 - User registered successfully
 * @returns {Object} 201.message - Success message
 * @returns {Object} 201.data - Response data
 * @returns {number} 201.data.userId - New user's database ID
 * @returns {string} 201.data.login - User's login/username
 * @returns {boolean} 201.data.emailVerificationRequired - Always true
 * @returns {number} 201.status_code - HTTP status code
 * 
 * @returns {Object} 400 - Missing login or password
 * @returns {Object} 409 - User already exists
 * @returns {Object} 500 - Server error
 * 
 * @security None required for this endpoint
 * 
 * @example
 * // Request
 * POST /api/auth/register
 * {
 *   "login": "newuser",
 *   "password": "password123",
 *   "email": "user@example.com"
 * }
 * 
 * // Success Response
 * {
 *   "message": "User registered successfully. Please verify your email.",
 *   "data": {
 *     "userId": 5,
 *     "login": "newuser",
 *     "emailVerificationRequired": true
 *   },
 *   "status_code": 201
 * }
 */
router.post('/register', async (req, res) => {
  try {
    const { login, password, email, table = 'tblusers', ...additionalData } = req.body;

    if (!login || !password) {
      return res.status(400).json({
        message: 'Please provide login and password.',
        data: null,
        status_code: 400
      });
    }

    // Check if user already exists
    const checkQuery = `SELECT * FROM ${table} WHERE login = ? LIMIT 1`;
    const [existingUsers] = await db.execute(checkQuery, [login]);

    if (existingUsers.length > 0) {
      return res.status(409).json({
        message: 'User already exists.',
        data: null,
        status_code: 409
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert new user with validLogin = 0 (not verified)
    const userData = { login, password: hashedPassword, validLogin: 0, ...additionalData };
    const columns = Object.keys(userData);
    const values = Object.values(userData);
    const placeholders = columns.map(() => '?').join(', ');

    const insertQuery = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`;
    const [result] = await db.execute(insertQuery, values);

    res.status(201).json({
      message: 'User registered successfully. Please verify your email.',
      data: { 
        userId: result.insertId,
        login: login,
        emailVerificationRequired: true
      },
      status_code: 201
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      message: `Error during registration: ${error.message}`,
      data: null,
      status_code: 500
    });
  }
});

/**
 * @typedef {Object} ResetPasswordRequest
 * @property {string} token - 64-character hex verification token
 * @property {string} newPassword - New password (plaintext, will be hashed)
 */

/**
 * Reset Password Endpoint
 * Allows users to reset their password using a valid verification token
 * Token is cleared after successful password reset (single-use)
 * 
 * @route POST /api/auth/reset-password
 * @param {ResetPasswordRequest} req.body - Reset password data
 * @returns {Object} 200 - Password reset successful
 * @returns {Object} 200.message - Success message
 * @returns {Object} 200.data - Response data
 * @returns {string} 200.data.login - User's login/username
 * @returns {boolean} 200.data.passwordUpdated - Always true
 * @returns {number} 200.status_code - HTTP status code
 * 
 * @returns {Object} 400 - Missing fields or invalid/expired token
 * @returns {Object} 500 - Server error
 * 
 * @security None required for this endpoint
 * 
 * @example
 * // Request
 * POST /api/auth/reset-password
 * {
 *   "token": "a1b2c3d4e5f6...64-character-hex-string",
 *   "newPassword": "newPassword123"
 * }
 * 
 * // Success Response
 * {
 *   "message": "Password reset successfully.",
 *   "data": {
 *     "login": "username",
 *     "passwordUpdated": true
 *   },
 *   "status_code": 200
 * }
 * 
 * @example
 * // Invalid Token Response (400)
 * {
 *   "message": "Invalid or expired verification token.",
 *   "data": { "tokenValid": false },
 *   "status_code": 400
 * }
 */
router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    // Validate input
    if (!token || !newPassword) {
      return res.status(400).json({
        message: 'Token and new password are required.',
        data: null,
        status_code: 400
      });
    }

    // Validate password strength (optional but recommended)
    if (newPassword.length < 4) {
      return res.status(400).json({
        message: 'Password must be at least 4 characters long.',
        data: null,
        status_code: 400
      });
    }

    // Find user with valid token
    const [users] = await db.execute(
      `SELECT id, login 
       FROM tblusers 
       WHERE verificationToken = ? 
         AND tokenExpiresAt > NOW()
       LIMIT 1`,
      [token]
    );

    if (users.length === 0) {
      return res.status(400).json({
        message: 'Invalid or expired verification token.',
        data: { tokenValid: false },
        status_code: 400
      });
    }

    const user = users[0];

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password and clear token (single-use)
    const [result] = await db.execute(
      `UPDATE tblusers 
       SET password = ?, 
           verificationToken = NULL, 
           tokenExpiresAt = NULL
       WHERE id = ?`,
      [hashedPassword, user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(500).json({
        message: 'Failed to update password.',
        data: null,
        status_code: 500
      });
    }

    console.log(`Password reset successfully for user: ${user.login}`);

    res.status(200).json({
      message: 'Password reset successfully.',
      data: {
        login: user.login,
        passwordUpdated: true
      },
      status_code: 200
    });

  } catch (error) {
    console.error('Password reset error:', error);
    res.status(500).json({
      message: 'Failed to update password.',
      data: null,
      status_code: 500
    });
  }
});

/**
 * Exported Authentication Router
 * @module routes/auth
 * @type {express.Router}
 */
module.exports = router;
