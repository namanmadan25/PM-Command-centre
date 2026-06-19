const fs = require('fs');
const path = require('path');

const dirPath = 'c:/Projects/PM CC/app/api/redash';

try {
  fs.mkdirSync(dirPath, { recursive: true });
  console.log('SUCCESS: Directory created at ' + dirPath);
} catch (err) {
  console.error('FAILURE: ' + err.message);
  process.exit(1);
}
