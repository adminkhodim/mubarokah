/**
 * scripts/build_portals.js
 *
 * Menghasilkan portal terpisah app/index.html (tanpa #page-admin, lebih ringan untuk santri/wali)
 * dan admin/index.html dari template tunggal app.html.
 */

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const ADMIN_DIR = path.join(ROOT_DIR, 'admin');
const APP_DIR = path.join(ROOT_DIR, 'app');
const SOURCE_HTML = path.join(ADMIN_DIR, 'index.html');

if (!fs.existsSync(SOURCE_HTML)) {
  console.error('❌ admin/index.html tidak ditemukan.');
  process.exit(1);
}

const raw = fs.readFileSync(SOURCE_HTML, 'utf8');
const lines = raw.split(/\r?\n/);

const adminStartIdx = lines.findIndex(l => l.includes('TABS KHUSUS: DASHBOARD ADMIN'));
const authModalIdx = lines.findIndex(l => l.includes('MODAL AUTHENTICATION: ADMIN & PENGELOLA'));

if (adminStartIdx === -1 || authModalIdx === -1 || authModalIdx <= adminStartIdx) {
  console.error('❌ Penanda blok #page-admin tidak ditemukan di app.html.');
  process.exit(1);
}

const appLines = [
  ...lines.slice(0, adminStartIdx),
  ...lines.slice(authModalIdx)
];

if (!fs.existsSync(APP_DIR)) fs.mkdirSync(APP_DIR, { recursive: true });
if (!fs.existsSync(ADMIN_DIR)) fs.mkdirSync(ADMIN_DIR, { recursive: true });

fs.writeFileSync(path.join(APP_DIR, 'index.html'), appLines.join('\n'), 'utf8');
fs.writeFileSync(path.join(ADMIN_DIR, 'index.html'), raw, 'utf8');

console.log(`✅ Dibuat: app/index.html (${appLines.length} baris, dipangkas ${lines.length - appLines.length} baris admin)`);
console.log(`✅ Dibuat: admin/index.html (${lines.length} baris)`);
