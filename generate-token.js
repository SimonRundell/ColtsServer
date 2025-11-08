require('dotenv').config();
const jwt = require('jsonwebtoken');
const config = require('./config');

// Generate a test token
const payload = {
  id: 1,
  username: 'admin'
};

const token = jwt.sign(payload, config.jwt.secret, {
  expiresIn: config.jwt.expiresIn
});

console.log('\n==============================================');
console.log('JWT Token Generated');
console.log('==============================================');
console.log('Token:');
console.log(token);
console.log('==============================================');
console.log('\nUse this in Postman Authorization header:');
console.log(`Bearer ${token}`);
console.log('==============================================');
console.log('\nToken expires in:', config.jwt.expiresIn);
console.log('==============================================\n');
