const fs = require('fs');
const path = require('path');

const dirPath = path.join('c:\\Projects\\PM CC\\app\\api\\copilot');

try {
  fs.mkdirSync(dirPath, { recursive: true });
  console.log(`Directory created successfully: ${dirPath}`);
} catch (err) {
  console.error(`Error creating directory: ${err.message}`);
  process.exit(1);
}
