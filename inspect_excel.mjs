// Run with: node inspect_excel.mjs
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import XLSX from 'xlsx';

const __dirname = dirname(fileURLToPath(import.meta.url));
const filePath = join(__dirname, 'March Estimate.xlsx');

const wb = XLSX.readFile(filePath, { cellDates: true, cellNF: true, cellText: true });

const output = {};
wb.SheetNames.forEach(name => {
  const ws = wb.Sheets[name];
  const range = ws['!ref'];
  const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null, raw: false });
  output[name] = {
    range,
    totalRows: rows.length,
    first20: rows.slice(0, 20),
    colCount: rows[0] ? rows[0].length : 0,
  };
});

writeFileSync(join(__dirname, 'excel_structure.json'), JSON.stringify(output, null, 2));
console.log('Done. Sheets:', wb.SheetNames);
wb.SheetNames.forEach(n => {
  const s = output[n];
  console.log(`\n=== ${n} === rows:${s.totalRows} cols:${s.colCount}`);
  s.first20.forEach((r, i) => {
    const preview = JSON.stringify(r).substring(0, 300);
    console.log(`  [${i}] ${preview}`);
  });
});
