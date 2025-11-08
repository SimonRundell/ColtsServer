// COMPLETE EMAIL VERIFICATION INTEGRATION
// Copy-paste ready code for your frontend

// ========================================
// STEP 1: USER REGISTRATION WITH EMAIL VERIFICATION
// ========================================

async function registerAndSendVerification(username, password, email) {
  try {
    // 1. Register the user
    const registerResponse = await fetch('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: username,
        password: password,
        email: email
      })
    });

    const registerResult = await registerResponse.json();

    if (registerResult.status_code !== 201) {
      throw new Error(registerResult.message);
    }

    console.log('✅ User registered:', registerResult.data);

    // 2. Generate verification token
    const tokenResponse = await fetch('http://localhost:3000/api/verification/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login: username })
    });

    const tokenResult = await tokenResponse.json();

    if (tokenResult.status_code !== 200) {
      throw new Error(tokenResult.message);
    }

    const token = tokenResult.data.token;
    console.log('✅ Verification token generated');

    // 3. Send verification email
    const verificationLink = `http://localhost:3000/verify?token=${token}`;
    
    const emailHTML = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial, sans-serif; background-color: #f5f5f5; margin: 0; padding: 20px; }
          .container { max-width: 600px; margin: 0 auto; background-color: white; border-radius: 10px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
          .header { background-color: #003366; color: white; padding: 30px; text-align: center; }
          .content { padding: 40px 30px; }
          .button { display: inline-block; background-color: #28a745; color: white !important; padding: 15px 40px; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
          .button:hover { background-color: #218838; }
          .footer { background-color: #f8f9fa; padding: 20px; text-align: center; color: #6c757d; font-size: 12px; }
          .link { color: #666; word-break: break-all; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0;">Devon RFU Colts League</h1>
            <p style="margin: 10px 0 0 0; opacity: 0.9;">Email Verification</p>
          </div>
          
          <div class="content">
            <h2>Welcome, ${username}!</h2>
            <p>Thank you for registering with Devon RFU Colts League. To complete your registration and activate your account, please verify your email address.</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${verificationLink}" class="button">Verify Email Address</a>
            </div>
            
            <p style="color: #666; font-size: 14px;">Or copy and paste this link into your browser:</p>
            <p class="link">${verificationLink}</p>
            
            <div style="margin-top: 30px; padding: 15px; background-color: #fff3cd; border-left: 4px solid #ffc107; border-radius: 4px;">
              <p style="margin: 0; color: #856404; font-size: 14px;">
                <strong>⏰ Important:</strong> This verification link will expire in 24 hours.
              </p>
            </div>
          </div>
          
          <div class="footer">
            <p>If you didn't create an account with Devon RFU Colts League, please ignore this email.</p>
            <p style="margin-top: 10px;">© 2025 Devon RFU Colts League. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const emailResponse = await fetch('http://localhost:3000/api/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipients: [email],
        subject: 'Verify Your Email - Devon RFU Colts League',
        htmlBody: emailHTML
      })
    });

    const emailResult = await emailResponse.json();

    if (emailResult.status_code !== 200) {
      throw new Error(emailResult.message);
    }

    console.log('✅ Verification email sent to:', email);

    return {
      success: true,
      message: 'Registration successful! Please check your email to verify your account.'
    };

  } catch (error) {
    console.error('❌ Registration error:', error);
    return {
      success: false,
      message: error.message
    };
  }
}

// ========================================
// STEP 2: EMAIL VERIFICATION PAGE
// ========================================

async function verifyEmailToken(token) {
  try {
    const response = await fetch('http://localhost:3000/api/verification/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: token })
    });

    const result = await response.json();

    if (result.status_code === 200) {
      console.log('✅ Email verified successfully');
      return {
        success: true,
        message: 'Email verified! You can now log in.',
        data: result.data
      };
    } else {
      console.error('❌ Verification failed:', result.message);
      return {
        success: false,
        message: result.message
      };
    }

  } catch (error) {
    console.error('❌ Verification error:', error);
    return {
      success: false,
      message: 'Network error. Please try again.'
    };
  }
}

// ========================================
// STEP 3: LOGIN WITH EMAIL VERIFICATION CHECK
// ========================================

async function loginUser(username, password) {
  try {
    const response = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        login: username,
        password: password
      })
    });

    const result = await response.json();

    if (result.status_code === 200) {
      // Login successful
      console.log('✅ Login successful');
      localStorage.setItem('token', result.data.token);
      localStorage.setItem('user', JSON.stringify(result.data.user));
      return {
        success: true,
        message: 'Login successful',
        token: result.data.token,
        user: result.data.user
      };

    } else if (result.status_code === 403) {
      // Email not verified
      console.warn('⚠️ Email not verified');
      return {
        success: false,
        emailNotVerified: true,
        message: result.message
      };

    } else {
      // Invalid credentials or other error
      console.error('❌ Login failed:', result.message);
      return {
        success: false,
        message: result.message
      };
    }

  } catch (error) {
    console.error('❌ Login error:', error);
    return {
      success: false,
      message: 'Network error. Please try again.'
    };
  }
}

// ========================================
// STEP 4: CHECK VERIFICATION STATUS
// ========================================

async function checkVerificationStatus(username) {
  try {
    const response = await fetch(`http://localhost:3000/api/verification/status/${username}`, {
      method: 'GET'
    });

    const result = await response.json();

    if (result.status_code === 200) {
      return {
        success: true,
        isVerified: result.data.isVerified,
        data: result.data
      };
    } else {
      return {
        success: false,
        message: result.message
      };
    }

  } catch (error) {
    console.error('Status check error:', error);
    return {
      success: false,
      message: 'Network error'
    };
  }
}

// ========================================
// STEP 5: RESEND VERIFICATION EMAIL
// ========================================

async function resendVerificationEmail(username, email) {
  try {
    // Generate new token
    const tokenResponse = await fetch('http://localhost:3000/api/verification/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login: username })
    });

    const tokenResult = await tokenResponse.json();

    if (tokenResult.status_code !== 200) {
      throw new Error(tokenResult.message);
    }

    const token = tokenResult.data.token;
    const verificationLink = `http://localhost:3000/verify?token=${token}`;

    // Send email (using same HTML template as registration)
    const emailHTML = `
      <!DOCTYPE html>
      <html>
      <body style="font-family: Arial; padding: 20px;">
        <h2>Email Verification</h2>
        <p>Hello ${username},</p>
        <p>You requested a new verification link. Click below to verify your email:</p>
        <a href="${verificationLink}" style="background: #28a745; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; display: inline-block; margin: 20px 0;">
          Verify Email
        </a>
        <p style="color: #666;">This link expires in 24 hours.</p>
      </body>
      </html>
    `;

    const emailResponse = await fetch('http://localhost:3000/api/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipients: [email],
        subject: 'Verify Your Email - Devon RFU Colts League',
        htmlBody: emailHTML
      })
    });

    const emailResult = await emailResponse.json();

    if (emailResult.status_code === 200) {
      return {
        success: true,
        message: 'Verification email sent! Please check your inbox.'
      };
    } else {
      throw new Error(emailResult.message);
    }

  } catch (error) {
    return {
      success: false,
      message: error.message
    };
  }
}

// ========================================
// USAGE EXAMPLES
// ========================================

// Example 1: Registration page
async function handleRegistration() {
  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;
  const email = document.getElementById('email').value;

  const result = await registerAndSendVerification(username, password, email);

  if (result.success) {
    alert('Registration successful! Please check your email to verify your account.');
    window.location.href = '/check-email';
  } else {
    alert('Registration failed: ' + result.message);
  }
}

// Example 2: Verification page (verify.html?token=...)
async function handleVerification() {
  const urlParams = new URLSearchParams(window.location.search);
  const token = urlParams.get('token');

  if (!token) {
    document.getElementById('message').innerHTML = '❌ Invalid verification link.';
    return;
  }

  document.getElementById('message').innerHTML = '⏳ Verifying your email...';

  const result = await verifyEmailToken(token);

  if (result.success) {
    document.getElementById('message').innerHTML = `
      <h2>✅ Email Verified!</h2>
      <p>Your account is now active. You can log in.</p>
      <a href="/login">Go to Login</a>
    `;
  } else {
    document.getElementById('message').innerHTML = `
      <h2>❌ Verification Failed</h2>
      <p>${result.message}</p>
      <a href="/resend-verification">Resend Verification Email</a>
    `;
  }
}

// Example 3: Login page
async function handleLogin() {
  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;

  const result = await loginUser(username, password);

  if (result.success) {
    window.location.href = '/dashboard';
  } else if (result.emailNotVerified) {
    alert('Please verify your email before logging in. Check your inbox.');
    window.location.href = '/resend-verification';
  } else {
    alert('Login failed: ' + result.message);
  }
}

// Example 4: Check if user needs verification reminder
async function checkUserStatus(username) {
  const status = await checkVerificationStatus(username);
  
  if (status.success && !status.isVerified) {
    document.getElementById('reminder').innerHTML = `
      <div style="background: #fff3cd; padding: 15px; border-radius: 5px;">
        ⚠️ Your email is not verified. 
        <a href="/resend-verification">Resend verification email</a>
      </div>
    `;
  }
}
