/**
 * scripts/split_admin.js
 *
 * Memecah monolit js/admin.js menjadi 6 modul domain di direktori js/admin/:
 *   - 01_core.js   : Core, navigasi, quick search, analitik biometrik
 *   - 02_cms.js    : PPDB, Profil, Berita, Banner, Galeri, UKS, Jadwal, Program, Notifikasi
 *   - 03_santri.js : Manajemen Data Santri
 *   - 04_users.js  : Manajemen Pengguna & Roles
 *   - 05_wali.js   : Manajemen Wali Santri
 *   - 06_alumni.js : Rekapitulasi Data Alumni
 */

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const ADMIN_JS_PATH = path.join(ROOT_DIR, 'js', 'admin.js');
const ADMIN_DIR = path.join(ROOT_DIR, 'js', 'admin');

if (!fs.existsSync(ADMIN_JS_PATH)) {
  console.error('❌ js/admin.js tidak ditemukan di:', ADMIN_JS_PATH);
  process.exit(1);
}

if (!fs.existsSync(ADMIN_DIR)) {
  fs.mkdirSync(ADMIN_DIR, { recursive: true });
}

const rawCode = fs.readFileSync(ADMIN_JS_PATH, 'utf8');
const lines = rawCode.split(/\r?\n/);

function sliceLines(startLine, endLine) {
  return lines.slice(startLine - 1, endLine).join('\n');
}

const parts = [
  { file: '01_core.js', start: 1, end: 1022 },
  { file: '02_cms.js', start: 1023, end: 5254 },
  { file: '03_santri.js', start: 5255, end: 6055 },
  { file: '04_users.js', start: 6056, end: 6630 },
  { file: '05_wali.js', start: 6631, end: 6771 },
  { file: '06_alumni.js', start: 6772, end: lines.length }
];

for (const part of parts) {
  const content = sliceLines(part.start, part.end).trimEnd() + '\n';
  fs.writeFileSync(path.join(ADMIN_DIR, part.file), content, 'utf8');
  console.log(`  ✅ Dibuat: js/admin/${part.file} (baris ${part.start}-${part.end})`);
}

console.log('✅ Split js/admin.js selesai.');
