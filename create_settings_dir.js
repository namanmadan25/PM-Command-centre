const fs = require('fs');
const path = require('path');

const dirPath = 'c:\\Projects\\PM CC\\app\\api\\settings';
fs.mkdirSync(dirPath, { recursive: true });
console.log('Directory created:', dirPath);
