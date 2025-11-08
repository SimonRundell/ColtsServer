# Devon RFC Colts Server

A secure Node.js backend API for managing the Devon Rugby Football Club Colts League with JWT authentication, email verification, and CRUD operations.

## 📚 Documentation

**👉 [Complete API Documentation](API-DOCUMENTATION.md) 👈**

The complete documentation includes:
- Quick Start Guide
- Database Setup & Migrations
- Authentication System
- Email Verification System
- CRUD Operations
- Public Endpoints
- Email System (SMTP)
- Security Best Practices
- Frontend Integration Examples
- Testing Guide
- Error Handling

## ⚡ Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Create .env file with your configuration
# See API-DOCUMENTATION.md for required environment variables

# 3. Run database migration (see migrations/add_email_verification.sql)

# 4. Start server
npm start

# 5. Test server
curl http://localhost:3000/health
```

## ✨ Features

- ✅ JWT authentication with 24-hour expiration
- ✅ Email verification for new registrations
- ✅ Secure password hashing (bcrypt)
- ✅ Full CRUD operations on MySQL database
- ✅ Public read-only endpoints (no auth required)
- ✅ Email sending via SMTP (Dreamhost)
- ✅ SQL injection protection
- ✅ CORS enabled
- ✅ Environment-based configuration
   ```

## � API Endpoints

### Authentication (No Auth Required)
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login and get JWT token

### Email Verification (No Auth Required)
- `POST /api/verification/generate` - Generate verification token
- `POST /api/verification/verify` - Verify email with token
- `GET /api/verification/status/:login` - Check verification status

### CRUD Operations (JWT Required)
- `POST /api/crud/create` - Create record
- `POST /api/crud/read` - Read records
- `POST /api/crud/update` - Update record
- `POST /api/crud/delete` - Delete record

### Public Access (No Auth Required)
- `POST /api/public/read` - Read public tables (fixtures, teams, results, standings)

### Email (No Auth Required)
- `POST /api/email/send` - Send HTML email
- `GET /api/email/test` - Test SMTP connection

### System
- `GET /health` - Server health check

## 🗄️ Database Setup

Run the migration script to add email verification columns:

```sql
ALTER TABLE tblusers 
ADD COLUMN validLogin TINYINT(1) DEFAULT 0,
ADD COLUMN verificationToken VARCHAR(255) DEFAULT NULL,
ADD COLUMN tokenExpiresAt DATETIME DEFAULT NULL;
```

See `migrations/add_email_verification.sql` for the complete script.

## 🧪 Testing

```bash
# Health check
curl http://localhost:3000/health

# Register user
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"login":"testuser","password":"pass123","email":"test@example.com"}'
```

See [API-DOCUMENTATION.md](API-DOCUMENTATION.md) for complete Postman collection and testing guide.

## 📁 Project Structure

```
ColtsServer/
├── config.js              # Environment configuration
├── db.js                  # MySQL connection pool
├── server.js              # Express app entry point
├── middleware/
│   └── auth.js           # JWT verification
├── routes/
│   ├── auth.js           # Login/register endpoints
│   ├── verification.js   # Email verification
│   ├── crud.js           # CRUD operations
│   ├── public.js         # Public read-only access
│   └── email.js          # Email sending
├── migrations/
│   └── add_email_verification.sql
└── API-DOCUMENTATION.md  # Complete documentation
```

## 🔒 Security

- Passwords hashed with bcrypt (10 salt rounds)
- JWT tokens expire after 24 hours
- SQL injection protection via parameterized queries
- Email verification required before login
- Environment variables for sensitive data
- Public endpoint table whitelist

See [API-DOCUMENTATION.md](API-DOCUMENTATION.md) for security best practices.

## 📚 Additional Documentation Files

The following files contain legacy/specific documentation (consolidated in API-DOCUMENTATION.md):

- `VERIFICATION-INTEGRATION.js` - Copy-paste frontend code for email verification
- `migrations/add_email_verification.sql` - Database migration script

## 📝 License

This project is for Devon RFC Colts League management.

## 🆘 Support

1. Check [API-DOCUMENTATION.md](API-DOCUMENTATION.md)
2. Review server console for error messages
3. Verify `.env` configuration
4. Ensure database migration completed

---

**Server Running:** Port 3000  
**Documentation:** [API-DOCUMENTATION.md](API-DOCUMENTATION.md)  
**Last Updated:** November 7, 2025
- `409` - Conflict (duplicate entry)
- `500` - Internal Server Error

## Testing with cURL

### Register:
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"test","password":"test123","email":"test@example.com"}'
```

### Login:
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"test","password":"test123"}'
```

### Create (with JWT):
```bash
curl -X POST http://localhost:3000/api/crud/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{"table":"products","data":{"name":"Test Product","price":19.99}}'
```

## Testing with Postman

1. Set request method to POST
2. Enter the endpoint URL
3. Go to "Headers" tab, add:
   - `Content-Type: application/json`
   - `Authorization: Bearer YOUR_TOKEN` (for protected routes)
4. Go to "Body" tab, select "raw" and "JSON", paste your JSON data
5. Click "Send"

## Security

See [SECURITY.md](SECURITY.md) for comprehensive security guidelines including:
- Environment variable best practices
- JWT secret generation
- Production deployment security
- Additional security measures (rate limiting, Helmet.js, etc.)
- Security checklist

## License

ISC

## Support

For issues or questions, please open an issue in the repository.
