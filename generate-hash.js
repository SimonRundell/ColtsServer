const bcrypt = require('bcryptjs');

// Generate hash for password "1234"
const password = '1234';
const saltRounds = 10;

bcrypt.hash(password, saltRounds, (err, hash) => {
  if (err) {
    console.error('Error generating hash:', err);
    return;
  }
  
  console.log('\n==============================================');
  console.log('Password:', password);
  console.log('==============================================');
  console.log('Bcrypt Hash:');
  console.log(hash);
  console.log('==============================================');
  console.log('\nSQL INSERT example for tblUser:');
  console.log(`INSERT INTO tblUser (username, password, email) VALUES ('admin', '${hash}', 'admin@example.com');`);
  console.log('==============================================\n');
});
