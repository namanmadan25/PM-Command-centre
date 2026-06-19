const fs = require('fs');
const path = require('path');

const directories = [
    'c:\\Projects\\PM CC\\app',
    'c:\\Projects\\PM CC\\app\\(dashboard)',
    'c:\\Projects\\PM CC\\app\\(dashboard)\\forecast',
    'c:\\Projects\\PM CC\\app\\(dashboard)\\community',
    'c:\\Projects\\PM CC\\app\\(dashboard)\\dashboards',
    'c:\\Projects\\PM CC\\app\\(dashboard)\\queries',
    'c:\\Projects\\PM CC\\app\\(dashboard)\\external',
    'c:\\Projects\\PM CC\\app\\(dashboard)\\settings',
    'c:\\Projects\\PM CC\\app\\(dashboard)\\metrics',
    'c:\\Projects\\PM CC\\app\\api\\snowflake',
    'c:\\Projects\\PM CC\\app\\api\\redash',
    'c:\\Projects\\PM CC\\components\\layout',
    'c:\\Projects\\PM CC\\components\\widgets',
    'c:\\Projects\\PM CC\\components\\modules\\dashboard',
    'c:\\Projects\\PM CC\\components\\modules\\forecast',
    'c:\\Projects\\PM CC\\components\\modules\\community',
    'c:\\Projects\\PM CC\\components\\modules\\snowflake',
    'c:\\Projects\\PM CC\\components\\modules\\external',
    'c:\\Projects\\PM CC\\components\\ui',
    'c:\\Projects\\PM CC\\lib\\types',
    'c:\\Projects\\PM CC\\lib\\services\\mock',
    'c:\\Projects\\PM CC\\hooks',
    'c:\\Projects\\PM CC\\store',
    'c:\\Projects\\PM CC\\public',
];

let created = 0;
let failed = 0;
const failedDirs = [];

directories.forEach(dir => {
    try {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
            console.log(`✓ ${dir}`);
        } else {
            console.log(`✓ ${dir} (already exists)`);
        }
        created++;
    } catch (e) {
        console.log(`✗ ERROR creating ${dir}: ${e.message}`);
        failedDirs.push(dir);
        failed++;
    }
});

console.log('\n' + '='.repeat(60));
console.log(`Successfully created/verified: ${created} directories`);
if (failed > 0) {
    console.log(`Failed: ${failed} directories`);
    console.log('Failed directories:', failedDirs);
    process.exit(1);
} else {
    console.log('All directories created successfully!');
    process.exit(0);
}
