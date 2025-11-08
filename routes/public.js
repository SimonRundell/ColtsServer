const express = require('express');
const router = express.Router();
const db = require('../db');

/**
 * PUBLIC READ ENDPOINT - No authentication required
 * Allows public access to specific tables only
 * POST /api/public/read
 * Body: { table: "table_name", conditions: { column: "value" }, orderBy: "column ASC", limit: 100 }
 */

// Whitelist of tables allowed for public access
const ALLOWED_TABLES = [
  'tblfixtures',
  'tblteams',
  'tblleagues',
  'tblresults',
  'tblstandings'
];

// Maximum records per request
const MAX_LIMIT = 1000;

router.post('/read', async (req, res) => {
  try {
    const { table, conditions, limit, offset, orderBy } = req.body;

    // Validate table name is provided
    if (!table) {
      return res.status(400).json({
        message: 'Invalid request. Please provide table name.',
        data: null,
        status_code: 400
      });
    }

    // Security: Check if table is in whitelist
    if (!ALLOWED_TABLES.includes(table.toLowerCase())) {
      return res.status(403).json({
        message: `Access denied. Table '${table}' is not available for public access.`,
        data: null,
        status_code: 403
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

    // Add LIMIT and OFFSET only if provided
    // Note: MySQL requires LIMIT when using OFFSET
    if (limit !== undefined && limit !== null) {
      const limitValue = Math.min(parseInt(limit), MAX_LIMIT);
      query += ` LIMIT ?`;
      values.push(limitValue);
      
      // Only add OFFSET if it's provided along with LIMIT
      if (offset !== undefined && offset !== null) {
        const offsetValue = parseInt(offset);
        query += ` OFFSET ?`;
        values.push(offsetValue);
      }
    } else if (offset !== undefined && offset !== null) {
      // If offset is provided without limit, add a large limit
      query += ` LIMIT ? OFFSET ?`;
      values.push(MAX_LIMIT, parseInt(offset));
    }
    // If neither limit nor offset is provided, no LIMIT clause is added

    const [rows] = await db.execute(query, values);

    res.status(200).json({
      message: 'Records retrieved successfully.',
      data: { records: rows, count: rows.length },
      status_code: 200
    });
  } catch (error) {
    console.error('Public read error:', error);
    res.status(500).json({
      message: `Error reading records: ${error.message}`,
      data: null,
      status_code: 500
    });
  }
});

module.exports = router;
