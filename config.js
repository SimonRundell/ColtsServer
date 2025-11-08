/**
 * @fileoverview Configuration Management
 * @description Loads and validates environment variables from .env file
 * @author Devon RFC Development Team
 * @version 1.0.0
 */

require('dotenv').config();

/**
 * Application Configuration Object
 * @typedef {Object} Config
 * @property {DatabaseConfig} database - Database connection configuration
 * @property {JWTConfig} jwt - JWT authentication configuration
 * @property {SMTPConfig} smtp - Email SMTP server configuration
 * @property {ServerConfig} server - Express server configuration
 */

/**
 * Database Configuration
 * @typedef {Object} DatabaseConfig
 * @property {string} host - Database host address
 * @property {number} port - Database port number
 * @property {string} user - Database username
 * @property {string} password - Database password
 * @property {string} database - Database name
 * @property {number} connectionLimit - Maximum connection pool size
 */

/**
 * JWT Configuration
 * @typedef {Object} JWTConfig
 * @property {string} secret - Secret key for JWT signing
 * @property {string} expiresIn - Token expiration time (e.g., '24h')
 */

/**
 * SMTP Configuration
 * @typedef {Object} SMTPConfig
 * @property {string} server - SMTP server hostname
 * @property {number} port - SMTP server port (587 for STARTTLS)
 * @property {string} user - SMTP authentication username
 * @property {string} pass - SMTP authentication password
 * @property {string} fromName - Default sender name
 * @property {string} fromEmail - Default sender email address
 */

/**
 * Server Configuration
 * @typedef {Object} ServerConfig
 * @property {number} port - Express server port number
 */

/**
 * Main Configuration Object
 * Loaded from environment variables with fallback defaults
 * @type {Config}
 */
const config = {
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT) || 10
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'fallback-secret-change-this',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h'
  },
  smtp: {
    server: process.env.SMTP_SERVER,
    port: parseInt(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    fromName: process.env.SMTP_FROM_NAME || 'System',
    fromEmail: process.env.SMTP_FROM_EMAIL
  },
  server: {
    port: parseInt(process.env.PORT) || 3000
  }
};

/**
 * Validate Required Environment Variables
 * Checks that all critical environment variables are set
 * Exits process with error code 1 if any are missing
 * @throws {Error} Process exit if required variables missing
 */
const requiredEnvVars = ['DB_USER', 'DB_PASSWORD', 'DB_NAME', 'JWT_SECRET'];
const missingEnvVars = requiredEnvVars.filter(varName => !process.env[varName]);

if (missingEnvVars.length > 0) {
  console.error('ERROR: Missing required environment variables:', missingEnvVars.join(', '));
  console.error('Please create a .env file based on .env.example');
  process.exit(1);
}

module.exports = config;
