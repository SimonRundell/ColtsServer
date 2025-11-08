/**
 * @fileoverview MySQL Database Connection Pool
 * @description Creates and manages MySQL connection pool using mysql2 with Promise support
 * @author Devon RFC Development Team
 * @version 1.0.0
 */

const mysql = require('mysql2');
const config = require('./config');

/**
 * MySQL Connection Pool
 * Creates a connection pool for efficient database connection management
 * @type {mysql.Pool}
 * @property {string} host - Database host from config
 * @property {number} port - Database port from config
 * @property {string} user - Database username from config
 * @property {string} password - Database password from config
 * @property {string} database - Database name from config
 * @property {number} connectionLimit - Maximum concurrent connections
 * @property {boolean} waitForConnections - Queue requests when limit reached
 * @property {number} queueLimit - Maximum queued connection requests (0 = unlimited)
 */
const pool = mysql.createPool({
  host: config.database.host,
  port: config.database.port,
  user: config.database.user,
  password: config.database.password,
  database: config.database.database,
  connectionLimit: config.database.connectionLimit,
  waitForConnections: true,
  queueLimit: 0
});

/**
 * Promise-based Connection Pool
 * Provides async/await support for database operations
 * @type {mysql.PromisePool}
 * @example
 * const [rows] = await db.execute('SELECT * FROM users WHERE id = ?', [userId]);
 */
const promisePool = pool.promise();

/**
 * Test Database Connection
 * Verifies connection on startup and logs result
 * @fires pool#connection - Emits connection event
 * @returns {void}
 */
pool.getConnection((err, connection) => {
  if (err) {
    console.error('Error connecting to MySQL database:', err.message);
    return;
  }
  console.log('Successfully connected to MySQL database');
  connection.release();
});

/**
 * Exported Promise Pool
 * Use this for all database queries throughout the application
 * @module db
 * @type {mysql.PromisePool}
 */
module.exports = promisePool;
