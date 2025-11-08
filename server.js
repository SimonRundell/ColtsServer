/**
 * @fileoverview Devon RFC Colts Server - Main Express Application
 * @description RESTful API server for managing Devon Rugby Football Club Colts League
 * @author Devon RFC Development Team
 * @version 1.0.0
 */

const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const config = require('./config');

// Import routes
const crudRoutes = require('./routes/crud');
const authRoutes = require('./routes/auth');
const publicRoutes = require('./routes/public');
const emailRoutes = require('./routes/email');
const verificationRoutes = require('./routes/verification');

// Initialize Express app
const app = express();

/**
 * Middleware Configuration
 * - CORS: Enable Cross-Origin Resource Sharing
 * - Body Parser: Parse JSON and URL-encoded request bodies
 */
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

/**
 * Request Logging Middleware
 * Logs all incoming requests with timestamp, method, and path
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

/**
 * Health Check Endpoint
 * Returns server status and current timestamp
 * @route GET /health
 * @returns {Object} 200 - Server status
 * @returns {Object} 200.message - Status message
 * @returns {Object} 200.data - Health check data
 * @returns {string} 200.data.status - Server status (healthy)
 * @returns {string} 200.data.timestamp - Current ISO timestamp
 * @returns {number} 200.status_code - HTTP status code
 */
app.get('/health', (req, res) => {
  res.status(200).json({
    message: 'Server is running',
    data: { status: 'healthy', timestamp: new Date().toISOString() },
    status_code: 200
  });
});

/**
 * API Routes Registration
 * @namespace Routes
 * @property {Router} /api/auth - Authentication endpoints (login, register)
 * @property {Router} /api/crud - CRUD operations (requires JWT)
 * @property {Router} /api/public - Public read-only endpoints
 * @property {Router} /api/email - Email sending endpoints
 * @property {Router} /api/verification - Email verification endpoints
 */
app.use('/api/auth', authRoutes);
app.use('/api/crud', crudRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/email', emailRoutes);
app.use('/api/verification', verificationRoutes);

/**
 * 404 Error Handler
 * Handles requests to non-existent endpoints
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @returns {Object} 404 - Not found error
 */
app.use((req, res) => {
  res.status(404).json({
    message: 'Endpoint not found',
    data: null,
    status_code: 404
  });
});

/**
 * Global Error Handler
 * Catches and handles all unhandled errors
 * @param {Error} err - Error object
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {Object} 500 - Internal server error
 */
app.use((err, req, res, next) => {
  console.error('Global error handler:', err);
  res.status(500).json({
    message: 'Internal server error',
    data: { error: err.message },
    status_code: 500
  });
});

/**
 * Start Express Server
 * Listens on configured port (default: 3000)
 */
const PORT = config.server.port || 3000;
app.listen(PORT, () => {
  console.log(`DevonRFCColtsServer is running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
});

module.exports = app;
