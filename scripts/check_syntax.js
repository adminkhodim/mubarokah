/**
 * scripts/check_syntax.js
 * Memeriksa sintaks seluruh file JavaScript di Mubarokah_App.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const TARGET_DIRS = ['js', 'api', 'api/lib', 'tests', 'scripts'];
const ROOT_FILES = ['sw.js', 'server.js', 'tailwind.config.js'];

let totalChecked = 0;
let errors = 0;

function checkFile(filePath) {
  totalChecked++;
  try {
    execFileSync(process.execPath, ['--check', filePath], { stdio: 'pipe' });
  } catch (err) {
    errors++;
    console.error(`❌ [FAIL] ${path.relative(ROOT_DIR, filePath)}`);
    if (err.stderr) console.error(err.stderr.toString());
  }
}

for (const file of ROOT_FILES) {
  const fullPath = path.join(ROOT_DIR, file);
  if (fs.existsSync(fullPath)) checkFile(fullPath);
}

for (const dir of TARGET_DIRS) {
  const fullDir = path.join(ROOT_DIR, dir);
  if (!fs.existsSync(fullDir)) continue;
  for (const entry of fs.readdirSync(fullDir)) {
    if (entry.endsWith('.js')) {
      checkFile(path.join(fullDir, entry));
    }
  }
}

if (errors > 0) {
  console.error(`\n❌ Ditemukan ${errors} error sintaks dari ${totalChecked} file.`);
  process.exit(1);
}

console.log(`✅ Semua ${totalChecked} file JavaScript valid tanpa error sintaks.`);
