const fs = require('fs');
const path = require('path');

const dirs = [
  path.join(__dirname, 'app', 'api', 'lts'),
];

dirs.forEach(dir => {
  fs.mkdirSync(dir, { recursive: true });
  console.log('Created:', dir);
});
