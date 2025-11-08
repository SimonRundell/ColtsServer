const express = require('express');
const router = express.Router();
const db = require('../db');
const { verifyToken } = require('../middleware/auth');

/**************************************************************************************
Generic CRUD handler
SPR 3/11/25
Designed for flexibility but also to avoid sql injection by binding of objects to query

**************************************************************************************/

/**
 * CREATE - Insert a new record
 * POST /api/crud/create
 * Body: { table: "table_name", data: { column1: "value1", column2: "value2" } }
 */
router.post('/create', verifyToken, async (req, res) => {
  try {
    const { table, data } = req.body;

    if (!table || !data || typeof data !== 'object') {
      return res.status(400).json({
        message: 'Invalid request. Please provide table name and data object.',
        data: null,
        status_code: 400
      });
    }

    const columns = Object.keys(data);
    const values = Object.values(data);
    const placeholders = columns.map(() => '?').join(', ');

    const query = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`;
    const [result] = await db.execute(query, values);

    res.status(201).json({
      message: 'Record created successfully.',
      data: { insertId: result.insertId, affectedRows: result.affectedRows },
      status_code: 201
    });
  } catch (error) {
    console.error('Create error:', error);
    res.status(500).json({
      message: `Error creating record: ${error.message}`,
      data: null,
      status_code: 500
    });
  }
});

/**
 * READ - Get records
 * POST /api/crud/read
 * Body: { table: "table_name", conditions: { column: "value" }, limit: 10, offset: 0 }
 */
router.post('/read', verifyToken, async (req, res) => {
  try {
    const { table, conditions, limit, offset, orderBy } = req.body;

    if (!table) {
      return res.status(400).json({
        message: 'Invalid request. Please provide table name.',
        data: null,
        status_code: 400
      });
    }

    let query = `SELECT * FROM ${table}`;
    const values = [];

    // Add WHERE conditions if provided
    if (conditions && typeof conditions === 'object' && Object.keys(conditions).length > 0) {
      const whereClause = Object.keys(conditions)
        .map(key => `${key} = ?`)
        .join(' AND ');
      query += ` WHERE ${whereClause}`;
      values.push(...Object.values(conditions));
    }

    // Add ORDER BY if provided
    if (orderBy) {
      query += ` ORDER BY ${orderBy}`;
    }

    // Add LIMIT and OFFSET if provided
    // Note: MySQL requires LIMIT when using OFFSET
    if (limit || offset) {
      const limitValue = limit ? parseInt(limit) : 999999; // Large number if no limit specified
      const offsetValue = offset ? parseInt(offset) : 0;
      
      query += ` LIMIT ? OFFSET ?`;
      values.push(limitValue, offsetValue);
    }

    const [rows] = await db.execute(query, values);

    res.status(200).json({
      message: 'Records retrieved successfully.',
      data: { records: rows, count: rows.length },
      status_code: 200
    });
  } catch (error) {
    console.error('Read error:', error);
    res.status(500).json({
      message: `Error reading records: ${error.message}`,
      data: null,
      status_code: 500
    });
  }
});

/**
 * UPDATE - Update existing records
 * POST /api/crud/update
 * Body: { table: "table_name", data: { column: "new_value" }, conditions: { id: 1 } }
 */
router.post('/update', verifyToken, async (req, res) => {
  try {
    const { table, data, conditions } = req.body;

    if (!table || !data || typeof data !== 'object' || !conditions || typeof conditions !== 'object') {
      return res.status(400).json({
        message: 'Invalid request. Please provide table name, data object, and conditions.',
        data: null,
        status_code: 400
      });
    }

    const setClause = Object.keys(data)
      .map(key => `${key} = ?`)
      .join(', ');
    
    const whereClause = Object.keys(conditions)
      .map(key => `${key} = ?`)
      .join(' AND ');

    const query = `UPDATE ${table} SET ${setClause} WHERE ${whereClause}`;
    const values = [...Object.values(data), ...Object.values(conditions)];

    const [result] = await db.execute(query, values);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: 'No records found matching the conditions.',
        data: { affectedRows: 0 },
        status_code: 404
      });
    }

    res.status(200).json({
      message: 'Record(s) updated successfully.',
      data: { affectedRows: result.affectedRows, changedRows: result.changedRows },
      status_code: 200
    });
  } catch (error) {
    console.error('Update error:', error);
    res.status(500).json({
      message: `Error updating record: ${error.message}`,
      data: null,
      status_code: 500
    });
  }
});

/**
 * DELETE - Delete records
 * POST /api/crud/delete
 * Body: { table: "table_name", conditions: { id: 1 } }
 */
router.post('/delete', verifyToken, async (req, res) => {
  try {
    const { table, conditions } = req.body;

    if (!table || !conditions || typeof conditions !== 'object' || Object.keys(conditions).length === 0) {
      return res.status(400).json({
        message: 'Invalid request. Please provide table name and conditions for deletion.',
        data: null,
        status_code: 400
      });
    }

    const whereClause = Object.keys(conditions)
      .map(key => `${key} = ?`)
      .join(' AND ');

    const query = `DELETE FROM ${table} WHERE ${whereClause}`;
    const values = Object.values(conditions);

    const [result] = await db.execute(query, values);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: 'No records found matching the conditions.',
        data: { affectedRows: 0 },
        status_code: 404
      });
    }

    res.status(200).json({
      message: 'Record(s) deleted successfully.',
      data: { affectedRows: result.affectedRows },
      status_code: 200
    });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({
      message: `Error deleting record: ${error.message}`,
      data: null,
      status_code: 500
    });
  }
});

/**************************************************************************
 * CUSTOM QUERY - Execute a custom SQL query (use with caution)
 * DO NOT ENABLE THIS FUNCTION IN PRODUCTION ENVIRONMENT
 * ONLY ADDED FOR DEVELOPMENT MANIPULATION
 * POST /api/crud/query
 * Body: { query: "SELECT * FROM table WHERE condition", params: ["value1"] }
 
router.post('/query', verifyToken, async (req, res) => {
  try {
    const { query, params } = req.body;

    if (!query) {
      return res.status(400).json({
        message: 'Invalid request. Please provide a SQL query.',
        data: null,
        status_code: 400
      });
    }

    const [result] = await db.execute(query, params || []);

    res.status(200).json({
      message: 'Query executed successfully.',
      data: { result },
      status_code: 200
    });
  } catch (error) {
    console.error('Query error:', error);
    res.status(500).json({
      message: `Error executing query: ${error.message}`,
      data: null,
      status_code: 500
    });
  }
});
***********************************************************************/

module.exports = router;
