# Security Guide

## 🔒 Configuration Security

### Why Environment Variables?

1. **Separation of Code and Config**: Credentials aren't hardcoded
2. **Git Safety**: `.env` files are gitignored and never committed
3. **Environment-Specific**: Different settings for dev/staging/production
4. **Industry Standard**: Used by all major platforms (Heroku, AWS, etc.)

### Setup Instructions

1. **Copy the example file:**
   ```powershell
   Copy-Item .env.example .env
   ```

2. **Edit `.env` with your actual credentials:**
   ```env
   DB_USER=your_actual_mysql_username
   DB_PASSWORD=your_actual_secure_password
   JWT_SECRET=use-a-long-random-string-here
   ```

3. **Generate a strong JWT secret:**
   ```powershell
   # PowerShell - generates a random base64 string
   [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes([System.Guid]::NewGuid().ToString() + [System.Guid]::NewGuid().ToString()))
   ```

### ⚠️ What NOT to Do

❌ **NEVER commit these files to Git:**
- `.env`
- `config.json`
- Any file containing passwords or API keys

❌ **NEVER hardcode credentials** in source code

❌ **NEVER share your `.env` file** via email, Slack, or public channels

### ✅ Best Practices

✅ **Use strong, unique passwords** for your database

✅ **Generate random JWT secrets** (minimum 32 characters)

✅ **Use different credentials** for each environment:
   - `.env.development`
   - `.env.staging`
   - `.env.production`

✅ **Share `.env.example`** as a template (without actual secrets)

✅ **Use a password manager** or secrets management service in production

## 🛡️ Additional Security Measures

### 1. SQL Injection Protection
✅ Already implemented - we use parameterized queries (`?` placeholders)

### 2. Rate Limiting
Consider adding `express-rate-limit`:
```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

app.use('/api/', limiter);
```

### 3. Helmet.js (Security Headers)
```bash
npm install helmet
```
```javascript
const helmet = require('helmet');
app.use(helmet());
```

### 4. Input Validation
Consider adding `express-validator`:
```bash
npm install express-validator
```

### 5. HTTPS in Production
Always use HTTPS (TLS/SSL) in production to encrypt data in transit.

### 6. Database User Permissions
- Create a dedicated MySQL user for the application
- Grant ONLY necessary permissions (SELECT, INSERT, UPDATE, DELETE)
- NEVER use root user

### 7. CORS Configuration
Currently allows all origins. Restrict in production:
```javascript
const corsOptions = {
  origin: 'https://yourdomain.com',
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));
```

## 🚀 Production Deployment

### Environment Variables on Hosting Platforms

**Heroku:**
```bash
heroku config:set DB_HOST=your-host
heroku config:set DB_PASSWORD=your-password
```

**AWS / Azure / Digital Ocean:**
Use their environment variable or secrets management services

**Docker:**
```yaml
environment:
  - DB_HOST=mysql
  - DB_PASSWORD=${DB_PASSWORD}
```

### Secrets Management Services

For enterprise applications, use:
- **AWS Secrets Manager**
- **Azure Key Vault**
- **HashiCorp Vault**
- **Google Secret Manager**

## 📝 Security Checklist

Before going to production:

- [ ] `.env` file is NOT committed to Git
- [ ] Strong, random JWT secret is set
- [ ] Database user has minimal permissions
- [ ] HTTPS/TLS is enabled
- [ ] CORS is restricted to your domain
- [ ] Rate limiting is implemented
- [ ] Helmet.js security headers are added
- [ ] Input validation is in place
- [ ] Error messages don't leak sensitive info
- [ ] Database backups are configured
- [ ] Logging and monitoring are set up

## 🔍 Testing Security

1. **Verify .gitignore:**
   ```powershell
   git status
   # .env should NOT appear in untracked files
   ```

2. **Test JWT expiration:**
   Try using an old token after the expiration time

3. **Test without token:**
   Try accessing CRUD endpoints without Authorization header

4. **Test SQL injection:**
   Try malicious input like `' OR '1'='1`
   (Should be blocked by parameterized queries)

## 📚 Further Reading

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
- [Express Security Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)
