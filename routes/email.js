/**
 * @fileoverview Email Sending Routes
 * @description Handles HTML email sending via SMTP (Dreamhost)
 * @author Devon RFC Development Team
 * @version 1.0.0
 * 
 * @warning This endpoint does NOT require authentication - implement rate limiting in production
 */

const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');
const config = require('../config');

/**
 * @typedef {Object} EmailRequest
 * @property {string[]} recipients - Array of email addresses (max 100)
 * @property {string} subject - Email subject line
 * @property {string} htmlBody - HTML formatted email body
 */

/**
 * Nodemailer Transporter Instance
 * Singleton SMTP transporter for sending emails
 * @type {nodemailer.Transporter}
 */
let transporter = null;

/**
 * Get or Create SMTP Transporter
 * Returns singleton nodemailer transporter configured for Dreamhost SMTP
 * 
 * @function getTransporter
 * @returns {nodemailer.Transporter} Configured SMTP transporter
 * 
 * @description SMTP Configuration:
 * - Server: smtp.dreamhost.com
 * - Port: 587 (STARTTLS)
 * - Auth Type: LOGIN
 * - Debug: Enabled for troubleshooting
 */
const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp.server,
      port: config.smtp.port,
      secure: false, // false for STARTTLS (port 587)
      auth: {
        type: 'login', // LOGIN authentication method
        user: config.smtp.user,
        pass: config.smtp.pass
      },
      tls: {
        rejectUnauthorized: false // Allow self-signed certificates
      },
      debug: true, // Enable debug output
      logger: true // Log SMTP communication to console
    });
  }
  return transporter;
};

/**
 * Send Email Endpoint
 * Sends HTML formatted email to multiple recipients via SMTP
 * 
 * @route POST /api/email/send
 * @param {EmailRequest} req.body - Email parameters
 * @returns {Object} 200 - Email sent successfully
 * @returns {Object} 200.message - Success message
 * @returns {Object} 200.data - Response data
 * @returns {string} 200.data.messageId - Unique email message ID from SMTP server
 * @returns {number} 200.data.recipientCount - Number of recipients
 * @returns {string[]} 200.data.recipients - Array of recipient email addresses
 * @returns {string} 200.data.subject - Email subject
 * @returns {string} 200.data.sentAt - ISO timestamp of when email was sent
 * @returns {number} 200.status_code - HTTP status code
 * 
 * @returns {Object} 400 - Invalid request (missing/invalid fields, too many recipients)
 * @returns {Object} 500 - SMTP error (authentication, connection, etc.)
 * 
 * @security None required - Public endpoint (⚠️ Consider rate limiting)
 * 
 * @example
 * // Request
 * POST /api/email/send
 * {
 *   "recipients": ["user@example.com", "admin@example.com"],
 *   "subject": "Match Result Notification",
 *   "htmlBody": "<html><body><h1>Devon RFC Won!</h1></body></html>"
 * }
 * 
 * // Success Response
 * {
 *   "message": "Email sent successfully.",
 *   "data": {
 *     "messageId": "<unique-id@smtp.server>",
 *     "recipientCount": 2,
 *     "recipients": ["user@example.com", "admin@example.com"],
 *     "subject": "Match Result Notification",
 *     "sentAt": "2025-11-07T20:30:00.000Z"
 *   },
 *   "status_code": 200
 * }
 */
router.post('/send', async (req, res) => {
  try {
    const { recipients, subject, htmlBody } = req.body;

    // Validation
    if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
      return res.status(400).json({
        message: 'Invalid request. Please provide recipients as an array of email addresses.',
        data: null,
        status_code: 400
      });
    }

    if (!subject || typeof subject !== 'string' || subject.trim() === '') {
      return res.status(400).json({
        message: 'Invalid request. Please provide a subject.',
        data: null,
        status_code: 400
      });
    }

    if (!htmlBody || typeof htmlBody !== 'string' || htmlBody.trim() === '') {
      return res.status(400).json({
        message: 'Invalid request. Please provide htmlBody.',
        data: null,
        status_code: 400
      });
    }

    // Validate email addresses
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const invalidEmails = recipients.filter(email => !emailRegex.test(email));
    
    if (invalidEmails.length > 0) {
      return res.status(400).json({
        message: `Invalid email addresses: ${invalidEmails.join(', ')}`,
        data: { invalidEmails },
        status_code: 400
      });
    }

    // Limit recipients to prevent abuse
    const MAX_RECIPIENTS = 100;
    if (recipients.length > MAX_RECIPIENTS) {
      return res.status(400).json({
        message: `Too many recipients. Maximum allowed: ${MAX_RECIPIENTS}`,
        data: { recipientCount: recipients.length, maxAllowed: MAX_RECIPIENTS },
        status_code: 400
      });
    }

    // Check SMTP configuration
    if (!config.smtp.server || !config.smtp.user || !config.smtp.pass) {
      return res.status(500).json({
        message: 'Email service is not configured. Please contact administrator.',
        data: null,
        status_code: 500
      });
    }

    // Prepare email options
    const mailOptions = {
      from: `"${config.smtp.fromName}" <${config.smtp.fromEmail}>`,
      to: recipients.join(', '),
      subject: subject,
      html: htmlBody
    };

    // Send email
    const transport = getTransporter();
    const info = await transport.sendMail(mailOptions);

    // Log success
    console.log(`Email sent successfully to ${recipients.length} recipient(s)`);
    console.log('Message ID:', info.messageId);

    res.status(200).json({
      message: 'Email sent successfully.',
      data: {
        messageId: info.messageId,
        recipientCount: recipients.length,
        recipients: recipients,
        subject: subject,
        sentAt: new Date().toISOString()
      },
      status_code: 200
    });

  } catch (error) {
    console.error('Email send error:', error);
    
    // Determine error type and provide helpful message
    let errorMessage = 'Failed to send email.';
    let errorDetails = {};

    if (error.code === 'EAUTH') {
      errorMessage = 'Email authentication failed. Please check SMTP credentials.';
      errorDetails = { errorCode: 'EAUTH', hint: 'Invalid SMTP username or password' };
    } else if (error.code === 'ESOCKET') {
      errorMessage = 'Cannot connect to email server. Please check SMTP server and port.';
      errorDetails = { errorCode: 'ESOCKET', hint: 'Network or server connection issue' };
    } else if (error.code === 'EENVELOPE') {
      errorMessage = 'Invalid email addresses provided.';
      errorDetails = { errorCode: 'EENVELOPE', hint: 'Check recipient email format' };
    } else {
      errorMessage = `Email error: ${error.message}`;
      errorDetails = { error: error.message, code: error.code };
    }

    res.status(500).json({
      message: errorMessage,
      data: errorDetails,
      status_code: 500
    });
  }
});

/**
 * Test Email Connection Endpoint
 * Verifies SMTP configuration and connection without sending email
 * 
 * @route GET /api/email/test
 * @returns {Object} 200 - SMTP connection successful
 * @returns {Object} 200.message - Success message
 * @returns {Object} 200.data - SMTP configuration details
 * @returns {string} 200.data.smtpServer - SMTP server hostname
 * @returns {number} 200.data.smtpPort - SMTP server port
 * @returns {string} 200.data.smtpUser - SMTP username
 * @returns {string} 200.data.fromName - Default sender name
 * @returns {string} 200.data.fromEmail - Default sender email
 * @returns {boolean} 200.data.connectionVerified - Connection test result
 * @returns {number} 200.status_code - HTTP status code
 * 
 * @returns {Object} 500 - SMTP not configured or connection failed
 * 
 * @security None required - Public endpoint
 * 
 * @example
 * // Request
 * GET /api/email/test
 * 
 * // Success Response
 * {
 *   "message": "Email service is configured and connection successful.",
 *   "data": {
 *     "smtpServer": "smtp.dreamhost.com",
 *     "smtpPort": 587,
 *     "smtpUser": "server@aibot.examrevision.online",
 *     "fromName": "Devon RFU Colts League",
 *     "fromEmail": "server@aibot.examrevision.online",
 *     "connectionVerified": true
 *   },
 *   "status_code": 200
 * }
 */
router.get('/test', async (req, res) => {
  try {
    if (!config.smtp.server || !config.smtp.user || !config.smtp.pass) {
      return res.status(500).json({
        message: 'Email service is not configured.',
        data: {
          configured: false,
          missing: []
            .concat(!config.smtp.server ? ['SMTP_SERVER'] : [])
            .concat(!config.smtp.user ? ['SMTP_USER'] : [])
            .concat(!config.smtp.pass ? ['SMTP_PASS'] : [])
        },
        status_code: 500
      });
    }

    const transport = getTransporter();
    await transport.verify();

    res.status(200).json({
      message: 'Email service is configured and connection successful.',
      data: {
        smtpServer: config.smtp.server,
        smtpPort: config.smtp.port,
        smtpUser: config.smtp.user,
        fromName: config.smtp.fromName,
        fromEmail: config.smtp.fromEmail,
        connectionVerified: true
      },
      status_code: 200
    });

  } catch (error) {
    console.error('SMTP test error:', error);
    res.status(500).json({
      message: 'Email service connection failed.',
      data: {
        error: error.message,
        code: error.code,
        smtpServer: config.smtp.server,
        smtpPort: config.smtp.port
      },
      status_code: 500
    });
  }
});

/**
 * Exported Email Router
 * @module routes/email
 * @type {express.Router}
 */
module.exports = router;
