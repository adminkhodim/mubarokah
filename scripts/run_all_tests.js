/**
 * scripts/run_all_tests.js
 * Menjalankan seluruh test suite di direktori tests/*.js.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const TESTS_DIR = path.resolve(__dirname, '..', 'tests');
const testFiles = fs.readdirSync(TESTS_DIR).filter(f => f.endsWith('.js')).sort();

let passed = 0;
let failed = 0;

console.log(`🧪 Menjalankan ${testFiles.length} test suite...\n`);

for (const file of testFiles) {
  const fullPath = path.join(TESTS_DIR, file);
  try {
    execFileSync(process.execPath, [fullPath], { stdio: 'inherit' });
    passed++;
  } catch (err) {
    failed++;
    console.error(`❌ Test gagal: ${file}`);
  }
}

console.log(`\n========================================`);
console.log(`Hasil: ${passed} lulus, ${failed} gagal (total ${testFiles.length})`);
console.log(`========================================`);

if (failed > 0) process.exit(1);
