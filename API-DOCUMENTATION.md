# Devon RFC Colts Server - Complete API Documentation

**Version:** 1.0.0  
**Last Updated:** November 8, 2025  
**Server:** Node.js + Express + MySQL  
**Port:** 3000  

Code by Simon Rundell, Dept of Cybersecurity and Digital Technologies, Exeter College, November 2025
Documentation generated using Claude Sonnet 4.5
simonrundell@exe-coll.ac.uk 

---

## Table of Contents

1. [Overview](#overview)
2. [Quick Start](#quick-start)
3. [Database Setup](#database-setup)
4. [Authentication System](#authentication-system)
5. [Email Verification System](#email-verification-system)
6. [CRUD Operations](#crud-operations)
7. [Public Endpoints](#public-endpoints)
8. [Email System](#email-system)
9. [Security](#security)
10. [Frontend Integration](#frontend-integration)
11. [Testing Guide](#testing-guide)
12. [Error Handling](#error-handling)

---

## Overview

The Devon RFC Colts Server is a RESTful API backend for managing the Devon Rugby Football Club Colts League. It provides:

- ✅ User authentication with JWT tokens
- ✅ Email verification for new registrations
- ✅ Password reset functionality with secure tokens
- ✅ CRUD operations on MySQL database
- ✅ Public read-only access for fixtures and standings
- ✅ Email sending via SMTP (Dreamhost)
- ✅ Secure password hashing with bcrypt
- ✅ SQL injection protection with parameterized queries

### Technology Stack

- **Runtime:** Node.js
- **Framework:** Express.js v4.18.2
- **Database:** MySQL 8.0 (devonrfccolts)
- **Authentication:** JWT (jsonwebtoken v9.0.2)
- **Password Hashing:** bcrypt.js v2.4.3
- **Email:** Nodemailer v6.9.7
- **Environment:** dotenv v16.3.1

### Database Tables

- `tblusers` - User accounts with authentication
- `tblfixtures` - Match fixtures
- `tblteams` - Team information
- `tblleagues` - League data
- `tblresults` - Match results
- `tblstandings` - League standings

---

## Quick Start

### Installation

```bash
# Install dependencies
npm install

# Create .env file (see Database Setup section)
# Run database migrations (see Database Setup section)

# Start server
npm start

# Development mode with auto-restart
npm run dev
```

### Test Server

```bash
# Health check
curl http://localhost:3000/health

# Expected response:
{
  "message": "Server is running",
  "data": { "status": "healthy", "timestamp": "2025-11-07T..." },
  "status_code": 200
}
```

---

## Database Setup

### Environment Variables

Create a `.env` file in the project root:

```env
# Database Configuration
DB_HOST=localhost
DB_USER=developer
DB_PASSWORD=your_password_here
DB_NAME=devonrfccolts

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here_change_this_in_production

# SMTP Configuration
SMTP_SERVER=smtp.dreamhost.com
SMTP_PORT=587
SMTP_USER=server@aibot.examrevision.online
SMTP_PASS=your_smtp_password
SMTP_FROM_NAME=Devon RFU Colts League
SMTP_FROM_EMAIL=server@aibot.examrevision.online

# Server Configuration
PORT=3000
```

### Database Migration (Required)

Run this SQL to add email verification columns to `tblusers`:

```sql
-- Add email verification columns
ALTER TABLE tblusers 
ADD COLUMN validLogin TINYINT(1) DEFAULT 0 COMMENT 'Email verification status: 0=not verified, 1=verified';

ALTER TABLE tblusers 
ADD COLUMN verificationToken VARCHAR(255) DEFAULT NULL COMMENT 'Email verification token';

ALTER TABLE tblusers 
ADD COLUMN tokenExpiresAt DATETIME DEFAULT NULL COMMENT 'Verification token expiration time';

-- Optional: Add index for faster lookups
CREATE INDEX idx_verification_token ON tblusers(verificationToken);

-- Optional: Set existing users as verified
UPDATE tblusers SET validLogin = 1 WHERE id > 0;
```

### Database Schema Notes

- **User table:** `tblusers` (not `tblUser`)
- **Username field:** `login` (not `username`)
- **Password field:** `password` (bcrypt hashed)
- **Email verification:** `validLogin` (0 = not verified, 1 = verified)

---

## Authentication System

### Overview

The API uses JWT (JSON Web Tokens) for authentication. Users must register, verify their email, and then log in to receive a token.

### Authentication Flow

```
1. Register → validLogin = 0
2. Verify Email → validLogin = 1
3. Login → Receive JWT token
4. Use token in Authorization header for protected endpoints
```

### Register New User

**Endpoint:** `POST /api/auth/register`  
**Authentication:** NOT Required  

**Request:**
```json
{
  "login": "username",
  "password": "password123",
  "email": "user@example.com"
}
```

**Success Response (201):**
```json
{
  "message": "User registered successfully. Please verify your email.",
  "data": {
    "userId": 5,
    "login": "username",
    "emailVerificationRequired": true
  },
  "status_code": 201
}
```

**Error Responses:**
- `400` - Missing login or password
- `409` - User already exists

**Notes:**
- Password is automatically hashed with bcrypt (10 salt rounds)
- User is created with `validLogin = 0` (cannot log in until email verified)
- Registration endpoint does NOT require JWT authentication

### Login

**Endpoint:** `POST /api/auth/login`  
**Authentication:** NOT Required  

**Request:**
```json
{
  "login": "username",
  "password": "password123"
}
```

**Success Response (200):**
```json
{
  "message": "Login successful.",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "login": "username",
      "email": "user@example.com",
      "validLogin": 1
    }
  },
  "status_code": 200
}
```

**Error Responses:**
- `400` - Missing credentials
- `401` - Invalid credentials
- `403` - Email not verified (see below)

**Email Not Verified Response (403):**
```json
{
  "message": "Email not verified. Please check your email and verify your account.",
  "data": {
    "emailVerified": false,
    "login": "username"
  },
  "status_code": 403
}
```

**Token Usage:**

Store the token in localStorage and include it in subsequent requests:

```javascript
// Store token
localStorage.setItem('token', result.data.token);

// Use in requests
fetch('http://localhost:3000/api/crud/read', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${localStorage.getItem('token')}`
  },
  body: JSON.stringify({ table: 'tblfixtures' })
});
```

### Password Reset

**Endpoint:** `POST /api/auth/reset-password`  
**Authentication:** NOT Required  

**Description:** Allows users to reset their password using a verification token. This endpoint reuses the verification token system - users must first generate a token using `/api/verification/generate`, then use that token to reset their password.

**Request:**
```json
{
  "token": "a1b2c3d4e5f6789...64-character-hex-string",
  "newPassword": "newSecurePassword123"
}
```

**Success Response (200):**
```json
{
  "message": "Password reset successfully.",
  "data": {
    "login": "username",
    "passwordUpdated": true
  },
  "status_code": 200
}
```

**Error Responses:**
- `400` - Missing token or password, invalid/expired token, or password too weak
- `500` - Server error during password reset

**Password Requirements:**
- Minimum length: 4 characters
- Recommended: Use strong passwords with mixed case, numbers, and symbols

**Security Notes:**
- Token is **single-use** - automatically cleared after successful password reset
- Token must not be expired (24-hour validity from generation)
- New password is automatically hashed with bcrypt (10 salt rounds)
- No authentication required (users can't log in to reset password)

**Complete Password Reset Flow:**

```javascript
// Step 1: Generate verification token
const generateResponse = await fetch('http://localhost:3000/api/verification/generate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ login: 'username' })
});
const { data } = await generateResponse.json();
const token = data.token;

// Step 2: Reset password with token
const resetResponse = await fetch('http://localhost:3000/api/auth/reset-password', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ 
    token: token,
    newPassword: 'newSecurePassword123' 
  })
});

// Step 3: Login with new password
const loginResponse = await fetch('http://localhost:3000/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ 
    login: 'username',
    password: 'newSecurePassword123' 
  })
});
```

**Integration with Email Verification:**

The password reset system shares the same token infrastructure as email verification:
- Both use `verificationToken` and `tokenExpiresAt` columns in `tblusers`
- Token generation is handled by `/api/verification/generate`
- Email sending can be done via `/api/email/send` endpoint
- Tokens expire after 24 hours
- One token active per user at a time

**Testing:**

```bash
# 1. Generate token for existing user
curl -X POST http://localhost:3000/api/verification/generate \
  -H "Content-Type: application/json" \
  -d '{"login":"testuser"}'

# 2. Reset password (use token from step 1)
curl -X POST http://localhost:3000/api/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{"token":"abc123...","newPassword":"newPassword123"}'

# 3. Verify new password works
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"login":"testuser","password":"newPassword123"}'
```

---

## Email Verification System

### Overview

New users must verify their email address before they can log in. The system generates secure tokens, sends verification emails, and activates accounts upon verification.

### Verification Flow

```
Registration → Generate Token → Send Email → User Clicks Link → Account Activated
```

### Security Features

- ✅ Cryptographically secure tokens (32 bytes = 64 hex characters)
- ✅ Token expiration (24 hours)
- ✅ One-time use (cleared after verification)
- ✅ Login blocked until verified
- ✅ Cannot regenerate token if already verified

### Generate Verification Token

**Endpoint:** `POST /api/verification/generate`  
**Authentication:** NOT Required  

**Request:**
```json
{
  "login": "username"
}
```

**Success Response (200):**
```json
{
  "message": "Verification token generated successfully.",
  "data": {
    "token": "a1b2c3d4e5f6789...64-character-hex-string",
    "login": "username",
    "expiresAt": "2025-11-08T20:00:00.000Z",
    "verificationLink": "http://localhost:3000/verify?token=a1b2c3d4e5f6..."
  },
  "status_code": 200
}
```

**Error Responses:**
- `400` - Invalid request or user already verified
- `404` - User not found

### Verify Email Token

**Endpoint:** `POST /api/verification/verify`  
**Authentication:** NOT Required  

**Request:**
```json
{
  "token": "a1b2c3d4e5f6789...token-from-email"
}
```

**Success Response (200):**
```json
{
  "message": "Email verified successfully. Your account is now active.",
  "data": {
    "login": "username",
    "validLogin": 1,
    "verifiedAt": "2025-11-07T20:00:00.000Z"
  },
  "status_code": 200
}
```

**Error Responses:**
- `400` - Invalid request, already verified, or token expired
- `404` - Invalid token

### Check Verification Status

**Endpoint:** `GET /api/verification/status/:login`  
**Authentication:** NOT Required  

**Example:** `GET /api/verification/status/username`

**Success Response (200):**
```json
{
  "message": "Verification status retrieved.",
  "data": {
    "login": "username",
    "validLogin": 1,
    "isVerified": true
  },
  "status_code": 200
}
```

---

## CRUD Operations

### Overview

CRUD endpoints allow full database operations (Create, Read, Update, Delete) on any table. **All CRUD endpoints require JWT authentication.**

### Authentication Required

All CRUD endpoints require a valid JWT token in the Authorization header:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Create Record

**Endpoint:** `POST /api/crud/create`  
**Authentication:** Required (JWT)  

**Request:**
```json
{
  "table": "tblfixtures",
  "data": {
    "homeTeam": "Devon RFC",
    "awayTeam": "Exeter Chiefs",
    "matchDate": "2025-11-15",
    "venue": "Devon Stadium"
  }
}
```

**Success Response (201):**
```json
{
  "message": "Record created successfully.",
  "data": {
    "insertId": 42,
    "affectedRows": 1
  },
  "status_code": 201
}
```

### Read Records

**Endpoint:** `POST /api/crud/read`  
**Authentication:** Required (JWT)  

**Request:**
```json
{
  "table": "tblfixtures",
  "conditions": {
    "homeTeam": "Devon RFC"
  },
  "limit": 10,
  "offset": 0
}
```

**Request Fields:**
- `table` (required) - Table name
- `conditions` (optional) - WHERE clause conditions (object)
- `limit` (optional) - Maximum records to return
- `offset` (optional) - Number of records to skip

**Success Response (200):**
```json
{
  "message": "Records retrieved successfully.",
  "data": {
    "records": [
      {
        "id": 1,
        "homeTeam": "Devon RFC",
        "awayTeam": "Exeter Chiefs",
        "matchDate": "2025-11-15"
      }
    ],
    "count": 1
  },
  "status_code": 200
}
```

### Update Record

**Endpoint:** `POST /api/crud/update`  
**Authentication:** Required (JWT)  

**Request:**
```json
{
  "table": "tblfixtures",
  "data": {
    "venue": "Updated Stadium"
  },
  "conditions": {
    "id": 42
  }
}
```

**Success Response (200):**
```json
{
  "message": "Record updated successfully.",
  "data": {
    "affectedRows": 1,
    "changedRows": 1
  },
  "status_code": 200
}
```

### Delete Record

**Endpoint:** `POST /api/crud/delete`  
**Authentication:** Required (JWT)  

**Request:**
```json
{
  "table": "tblfixtures",
  "conditions": {
    "id": 42
  }
}
```

**Success Response (200):**
```json
{
  "message": "Record deleted successfully.",
  "data": {
    "affectedRows": 1
  },
  "status_code": 200
}
```

**⚠️ WARNING:** Delete operations are permanent. Always use specific conditions.

---

## Public Endpoints

### Overview

Public endpoints provide read-only access to specific tables **without authentication**. These are designed for public-facing pages showing fixtures, results, and standings.

### Whitelisted Tables

Only these tables are accessible via public endpoint:
- ✅ `tblfixtures`
- ✅ `tblteams`
- ✅ `tblleagues`
- ✅ `tblresults`
- ✅ `tblstandings`
- ❌ `tblusers` (blocked for security)

### Public Read

**Endpoint:** `POST /api/public/read`  
**Authentication:** NOT Required  

**Request:**
```json
{
  "table": "tblfixtures",
  "conditions": {
    "leagueId": 1
  },
  "limit": 50,
  "offset": 0
}
```

**Success Response (200):**
```json
{
  "message": "Records retrieved successfully.",
  "data": {
    "records": [
      {
        "id": 1,
        "homeTeam": "Devon RFC",
        "awayTeam": "Exeter Chiefs",
        "matchDate": "2025-11-15"
      }
    ],
    "count": 1
  },
  "status_code": 200
}
```

**Error Response (403 - Blocked Table):**
```json
{
  "message": "Access denied. This table is not publicly accessible.",
  "data": {
    "allowedTables": ["tblfixtures", "tblteams", "tblleagues", "tblresults", "tblstandings"]
  },
  "status_code": 403
}
```

**Limitations:**
- Read-only (no create/update/delete)
- Maximum 1000 records per request
- User table (`tblusers`) is blocked

---

## Email System

### Overview

The email system sends HTML-formatted emails via SMTP (Dreamhost). **No authentication required** - accessible to all users.

### ⚠️ Security Warning

Since email endpoints do NOT require authentication, consider implementing rate limiting in production to prevent abuse.

### SMTP Configuration

Configured in `.env`:
- **Server:** smtp.dreamhost.com:587
- **From:** Devon RFU Colts League <server@aibot.examrevision.online>
- **Authentication:** TLS/STARTTLS

### Send Email

**Endpoint:** `POST /api/email/send`  
**Authentication:** NOT Required  

**Request:**
```json
{
  "recipients": [
    "user1@example.com",
    "user2@example.com"
  ],
  "subject": "Match Result Notification",
  "htmlBody": "<html><body><h1>Devon RFC Won!</h1><p>Final score: 24-17</p></body></html>"
}
```

**Request Fields:**
- `recipients` (required) - Array of email addresses (max 100)
- `subject` (required) - Email subject line
- `htmlBody` (required) - HTML email content

**Success Response (200):**
```json
{
  "message": "Email sent successfully.",
  "data": {
    "messageId": "<unique-id@smtp.server>",
    "recipientCount": 2,
    "recipients": ["user1@example.com", "user2@example.com"],
    "subject": "Match Result Notification",
    "sentAt": "2025-11-07T20:30:00.000Z"
  },
  "status_code": 200
}
```

**Error Responses:**
- `400` - Invalid email addresses or too many recipients
- `500` - SMTP authentication or connection error

**Validation:**
- Email addresses validated with regex
- Maximum 100 recipients per request
- All fields required

### Test Email Connection

**Endpoint:** `GET /api/email/test`  
**Authentication:** NOT Required  

**Success Response (200):**
```json
{
  "message": "Email service is configured and connection successful.",
  "data": {
    "smtpServer": "smtp.dreamhost.com",
    "smtpPort": 587,
    "smtpUser": "server@aibot.examrevision.online",
    "fromName": "Devon RFU Colts League",
    "fromEmail": "server@aibot.examrevision.online",
    "connectionVerified": true
  },
  "status_code": 200
}
```

### Verification Email Template

Example HTML for verification emails:

```html
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; background-color: #f5f5f5; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background-color: white; border-radius: 10px; }
    .header { background-color: #003366; color: white; padding: 30px; text-align: center; }
    .content { padding: 40px 30px; }
    .button { background-color: #28a745; color: white; padding: 15px 40px; 
              text-decoration: none; border-radius: 5px; font-weight: bold; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Devon RFU Colts League</h1>
    </div>
    <div class="content">
      <h2>Verify Your Email</h2>
      <p>Click below to verify your account:</p>
      <a href="http://yoursite.com/verify?token=TOKEN_HERE" class="button">Verify Email</a>
      <p style="color: #666; margin-top: 20px;">This link expires in 24 hours.</p>
    </div>
  </div>
</body>
</html>
```

---

## Security

### Security Features Implemented

✅ **Environment Variables** - Sensitive data in `.env` (not committed to git)  
✅ **Password Hashing** - bcrypt with 10 salt rounds  
✅ **JWT Authentication** - 24-hour token expiration  
✅ **SQL Injection Protection** - Parameterized queries only  
✅ **Email Verification** - Users must verify email before login  
✅ **Password Reset** - Secure single-use tokens with 24-hour expiration  
✅ **Secure Tokens** - Cryptographically random verification tokens  
✅ **Public Endpoint Whitelist** - Only specific tables accessible publicly  
✅ **CORS Enabled** - Cross-origin resource sharing configured  

### Password Hashing

Passwords are hashed using bcrypt with 10 salt rounds:

```javascript
const hashedPassword = await bcrypt.hash(password, 10);
```

**Manual hash generation:**
```bash
node -e "const bcrypt = require('bcryptjs'); bcrypt.hash('yourpassword', 10).then(hash => console.log(hash));"
```

### JWT Token

Tokens expire after 24 hours and are stored in localStorage on the frontend:

```javascript
// Store token
localStorage.setItem('token', token);

// Use token
headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }

// Remove token on logout
localStorage.removeItem('token');
```

### Best Practices

1. **Always use HTTPS in production** - Protects tokens and passwords in transit
2. **Implement rate limiting** - Especially for email endpoints
3. **Monitor email usage** - Watch for abuse of public email endpoint
4. **Regular backups** - Database backups with encrypted passwords
5. **Update dependencies** - Keep npm packages up to date
6. **Change default secrets** - Update JWT_SECRET in production

### Security Recommendations

**For Production:**
- Add rate limiting middleware (express-rate-limit)
  - Especially important for `/api/auth/reset-password` (5 attempts per 15 minutes recommended)
  - Protect `/api/verification/generate` to prevent token spam
- Implement CAPTCHA on registration, email, and password reset endpoints
- Add IP logging for email sends and password resets
- Set up monitoring/alerts for unusual activity
- Use stronger JWT secrets (64+ characters)
- Enable HTTPS/SSL certificates
- Add request size limits
- Implement email sending quotas per IP
- Consider adding password reset confirmation emails
- Log all password reset attempts for security auditing

---

## Frontend Integration

### Complete Registration + Verification Flow

```javascript
// Step 1: Register user
async function registerUser(login, password, email) {
  const response = await fetch('http://localhost:3000/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ login, password, email })
  });
  
  const result = await response.json();
  
  if (result.status_code === 201) {
    // Step 2: Generate verification token
    const tokenResponse = await fetch('http://localhost:3000/api/verification/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login })
    });
    
    const tokenResult = await tokenResponse.json();
    const token = tokenResult.data.token;
    const verificationLink = `http://yourfrontend.com/verify?token=${token}`;
    
    // Step 3: Send verification email
    const emailHTML = `
      <html>
        <body style="font-family: Arial;">
          <h2>Welcome ${login}!</h2>
          <p>Click to verify your email:</p>
          <a href="${verificationLink}" style="background: #28a745; color: white; 
             padding: 15px 30px; text-decoration: none; border-radius: 5px;">
            Verify Email
          </a>
          <p style="color: #666; margin-top: 20px;">Link expires in 24 hours.</p>
        </body>
      </html>
    `;
    
    await fetch('http://localhost:3000/api/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipients: [email],
        subject: 'Verify Your Email - Devon RFU Colts League',
        htmlBody: emailHTML
      })
    });
    
    return { success: true, message: 'Please check your email to verify your account.' };
  } else {
    return { success: false, message: result.message };
  }
}

// Step 4: Verify email (on verification page)
async function verifyEmail(token) {
  const response = await fetch('http://localhost:3000/api/verification/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token })
  });
  
  const result = await response.json();
  
  if (result.status_code === 200) {
    alert('Email verified! You can now log in.');
    window.location.href = '/login';
  } else {
    alert(result.message);
  }
}

// Step 5: Login
async function login(login, password) {
  const response = await fetch('http://localhost:3000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ login, password })
  });
  
  const result = await response.json();
  
  if (result.status_code === 200) {
    localStorage.setItem('token', result.data.token);
    localStorage.setItem('user', JSON.stringify(result.data.user));
    window.location.href = '/dashboard';
  } else if (result.status_code === 403) {
    alert('Please verify your email before logging in.');
  } else {
    alert('Invalid credentials.');
  }
}

// Step 6: Use authenticated endpoints
async function getFixtures() {
  const token = localStorage.getItem('token');
  
  const response = await fetch('http://localhost:3000/api/crud/read', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      table: 'tblfixtures',
      limit: 20
    })
  });
  
  const result = await response.json();
  return result.data.records;
}
```

### Verification Page HTML

```html
<!DOCTYPE html>
<html>
<head>
  <title>Email Verification</title>
</head>
<body>
  <div id="message">Verifying your email...</div>
  
  <script>
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    
    if (token) {
      fetch('http://localhost:3000/api/verification/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token })
      })
      .then(res => res.json())
      .then(result => {
        if (result.status_code === 200) {
          document.getElementById('message').innerHTML = 
            '<h2>✅ Email Verified!</h2><a href="/login">Go to Login</a>';
        } else {
          document.getElementById('message').innerHTML = 
            '<h2>❌ Verification Failed</h2><p>' + result.message + '</p>';
        }
      });
    } else {
      document.getElementById('message').innerHTML = '❌ Invalid verification link.';
    }
  </script>
</body>
</html>
```

### Password Reset Flow

```javascript
// Step 1: Request password reset (forgot password page)
async function requestPasswordReset(login) {
  // Generate verification token
  const tokenResponse = await fetch('http://localhost:3000/api/verification/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ login })
  });
  
  const tokenResult = await tokenResponse.json();
  
  if (tokenResult.status_code === 200) {
    const token = tokenResult.data.token;
    const resetLink = `http://yourfrontend.com/reset-password?token=${token}`;
    
    // Send password reset email
    const emailHTML = `
      <html>
        <body style="font-family: Arial, sans-serif; line-height: 1.6;">
          <h2>Password Reset Request</h2>
          <p>Click the link below to reset your password:</p>
          <a href="${resetLink}" style="display: inline-block; padding: 10px 20px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px;">
            Reset Password
          </a>
          <p>This link will expire in 24 hours.</p>
          <p>If you didn't request this, please ignore this email.</p>
        </body>
      </html>
    `;
    
    await fetch('http://localhost:3000/api/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipients: [login], // Assuming login is email
        subject: 'Password Reset - Devon RFU Colts League',
        htmlBody: emailHTML
      })
    });
    
    return { success: true, message: 'Password reset email sent. Please check your inbox.' };
  } else {
    return { success: false, message: tokenResult.message };
  }
}

// Step 2: Reset password (on reset password page)
async function resetPassword(token, newPassword) {
  const response = await fetch('http://localhost:3000/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, newPassword })
  });
  
  const result = await response.json();
  
  if (result.status_code === 200) {
    alert('Password reset successful! You can now log in with your new password.');
    window.location.href = '/login';
  } else {
    alert(result.message);
  }
}

// Step 3: Auto-login after reset (optional)
async function resetAndLogin(token, newPassword, login) {
  const resetResponse = await fetch('http://localhost:3000/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, newPassword })
  });
  
  const resetResult = await resetResponse.json();
  
  if (resetResult.status_code === 200) {
    // Immediately log in with new password
    const loginResponse = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login, password: newPassword })
    });
    
    const loginResult = await loginResponse.json();
    
    if (loginResult.status_code === 200) {
      localStorage.setItem('token', loginResult.data.token);
      localStorage.setItem('user', JSON.stringify(loginResult.data.user));
      window.location.href = '/dashboard';
    }
  } else {
    alert(resetResult.message);
  }
}
```

### Password Reset Page HTML

```html
<!DOCTYPE html>
<html>
<head>
  <title>Reset Password</title>
  <style>
    body { font-family: Arial; max-width: 400px; margin: 50px auto; padding: 20px; }
    input { width: 100%; padding: 10px; margin: 10px 0; box-sizing: border-box; }
    button { width: 100%; padding: 10px; background-color: #007bff; color: white; border: none; cursor: pointer; }
    button:hover { background-color: #0056b3; }
    .message { padding: 10px; margin: 10px 0; border-radius: 5px; }
    .success { background-color: #d4edda; color: #155724; }
    .error { background-color: #f8d7da; color: #721c24; }
  </style>
</head>
<body>
  <h2>Reset Your Password</h2>
  <div id="message"></div>
  
  <form id="resetForm">
    <input type="password" id="newPassword" placeholder="New Password" required minlength="4">
    <input type="password" id="confirmPassword" placeholder="Confirm Password" required minlength="4">
    <button type="submit">Reset Password</button>
  </form>
  
  <script>
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    
    if (!token) {
      document.getElementById('message').innerHTML = 
        '<div class="message error">Invalid reset link.</div>';
      document.getElementById('resetForm').style.display = 'none';
    }
    
    document.getElementById('resetForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const newPassword = document.getElementById('newPassword').value;
      const confirmPassword = document.getElementById('confirmPassword').value;
      
      if (newPassword !== confirmPassword) {
        document.getElementById('message').innerHTML = 
          '<div class="message error">Passwords do not match.</div>';
        return;
      }
      
      try {
        const response = await fetch('http://localhost:3000/api/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, newPassword })
        });
        
        const result = await response.json();
        
        if (result.status_code === 200) {
          document.getElementById('message').innerHTML = 
            '<div class="message success">✅ Password reset successful! Redirecting to login...</div>';
          setTimeout(() => { window.location.href = '/login'; }, 2000);
        } else {
          document.getElementById('message').innerHTML = 
            '<div class="message error">❌ ' + result.message + '</div>';
        }
      } catch (error) {
        document.getElementById('message').innerHTML = 
          '<div class="message error">❌ An error occurred. Please try again.</div>';
      }
    });
  </script>
</body>
</html>
```

---

## Testing Guide

### Postman Collection

#### 1. Health Check
```
GET http://localhost:3000/health
```

#### 2. Register User
```
POST http://localhost:3000/api/auth/register
Content-Type: application/json

{
  "login": "testuser",
  "password": "password123",
  "email": "test@example.com"
}
```

#### 3. Generate Verification Token
```
POST http://localhost:3000/api/verification/generate
Content-Type: application/json

{
  "login": "testuser"
}
```
*Copy the token from the response*

#### 4. Verify Email
```
POST http://localhost:3000/api/verification/verify
Content-Type: application/json

{
  "token": "paste-token-here"
}
```

#### 5. Login
```
POST http://localhost:3000/api/auth/login
Content-Type: application/json

{
  "login": "testuser",
  "password": "password123"
}
```
*Copy the JWT token from the response*

#### 6. Password Reset (Optional)
```
# 6a. Generate token for password reset
POST http://localhost:3000/api/verification/generate
Content-Type: application/json

{
  "login": "testuser"
}

# 6b. Reset password with token
POST http://localhost:3000/api/auth/reset-password
Content-Type: application/json

{
  "token": "paste-token-here",
  "newPassword": "newPassword123"
}

# 6c. Login with new password
POST http://localhost:3000/api/auth/login
Content-Type: application/json

{
  "login": "testuser",
  "password": "newPassword123"
}
```
*Note: Token can only be used once*

#### 7. Read Records (Authenticated)
```
POST http://localhost:3000/api/crud/read
Content-Type: application/json
Authorization: Bearer paste-jwt-token-here

{
  "table": "tblfixtures",
  "limit": 10
}
```

#### 7. Public Read (No Auth)
```
POST http://localhost:3000/api/public/read
Content-Type: application/json

{
  "table": "tblfixtures",
  "limit": 10
}
```

#### 8. Send Email (No Auth)
```
POST http://localhost:3000/api/email/send
Content-Type: application/json

{
  "recipients": ["test@example.com"],
  "subject": "Test Email",
  "htmlBody": "<html><body><h1>Test</h1></body></html>"
}
```

#### 9. Test Email Connection
```
GET http://localhost:3000/api/email/test
```

### Testing Checklist

- [ ] Server starts without errors
- [ ] Database connection successful
- [ ] Health check returns 200
- [ ] User registration works
- [ ] Token generation works
- [ ] Verification email sends
- [ ] Email verification activates account
- [ ] Login blocked before verification (403)
- [ ] Login allowed after verification (200)
- [ ] Password reset works with valid token
- [ ] Password reset fails with expired/invalid token
- [ ] Token is single-use (second reset fails)
- [ ] New password allows successful login
- [ ] JWT token works for CRUD endpoints
- [ ] Public endpoint works without auth
- [ ] Public endpoint blocks tblusers table
- [ ] Email sending works without auth
- [ ] CRUD create/read/update/delete all work

---

## Error Handling

### Standard Response Format

All endpoints return this format:

```json
{
  "message": "Human-readable message",
  "data": { /* Response data or null */ },
  "status_code": 200
}
```

### HTTP Status Codes

| Code | Meaning | Example |
|------|---------|---------|
| 200 | Success | Login successful, records retrieved |
| 201 | Created | User registered, record created |
| 400 | Bad Request | Missing fields, invalid data |
| 401 | Unauthorized | Invalid credentials |
| 403 | Forbidden | Email not verified, table access denied |
| 404 | Not Found | User not found, endpoint not found |
| 409 | Conflict | User already exists |
| 500 | Server Error | Database error, SMTP error |

### Common Errors

#### Email Not Verified (403)
```json
{
  "message": "Email not verified. Please check your email and verify your account.",
  "data": { "emailVerified": false, "login": "username" },
  "status_code": 403
}
```

**Solution:** User must verify email before logging in.

#### Invalid JWT Token (401)
```json
{
  "message": "Invalid or expired token.",
  "data": null,
  "status_code": 401
}
```

**Solution:** Login again to get a new token.

#### Table Not Allowed (403)
```json
{
  "message": "Access denied. This table is not publicly accessible.",
  "data": { "allowedTables": ["tblfixtures", "tblteams", ...] },
  "status_code": 403
}
```

**Solution:** Use allowed tables or authenticate for CRUD endpoint.

#### SMTP Authentication Error (500)
```json
{
  "message": "Email authentication failed. Please check SMTP credentials.",
  "data": { "errorCode": "EAUTH", "hint": "Invalid SMTP username or password" },
  "status_code": 500
}
```

**Solution:** Check SMTP_USER and SMTP_PASS in `.env`.

#### Token Expired (400)
```json
{
  "message": "Verification token has expired. Please request a new one.",
  "data": { "expired": true, "expiredAt": "2025-11-06T20:00:00.000Z" },
  "status_code": 400
}
```

**Solution:** Call `/api/verification/generate` again.

---

## API Endpoint Summary

### Authentication Endpoints (No Auth Required)
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login and get JWT token |

### Verification Endpoints (No Auth Required)
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | /api/verification/generate | Generate verification token |
| POST | /api/verification/verify | Verify email with token |
| GET | /api/verification/status/:login | Check verification status |

### CRUD Endpoints (JWT Required)
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | /api/crud/create | Create record |
| POST | /api/crud/read | Read records |
| POST | /api/crud/update | Update record |
| POST | /api/crud/delete | Delete record |

### Public Endpoints (No Auth Required)
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | /api/public/read | Read public tables only |

### Email Endpoints (No Auth Required)
| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | /api/email/send | Send HTML email |
| GET | /api/email/test | Test SMTP connection |

### System Endpoints (No Auth Required)
| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | /health | Server health check |

---

## Changelog

### November 7, 2025 - v1.0.0

**Added:**
- ✅ Email verification system with secure tokens
- ✅ Verification endpoints (generate, verify, status)
- ✅ Login protection for unverified users (403 response)
- ✅ Registration endpoint fixed to use `login` field (not `username`)
- ✅ Registration sets `validLogin = 0` by default
- ✅ Comprehensive single documentation file

**Fixed:**
- ✅ Registration endpoint field name mismatch (`username` → `login`)
- ✅ Registration now explicitly sets `validLogin = 0`
- ✅ Registration response includes `emailVerificationRequired: true`

**Security:**
- ✅ Cryptographically secure verification tokens (32 bytes)
- ✅ Token expiration (24 hours)
- ✅ One-time use tokens

---

## Support

For issues or questions:
1. Check this documentation first
2. Review error messages in server console
3. Test with Postman to isolate issues
4. Check `.env` configuration
5. Verify database migration completed

---

**Server Status:** ✅ Running on port 3000  
**Documentation Last Updated:** November 7, 2025
