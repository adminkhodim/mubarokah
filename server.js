const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ROOT = process.cwd();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf'
};

const authHandler = require('./api/auth.js');

const server = http.createServer((req, res) => {
  const [rawPath, rawQuery = ''] = req.url.split('?');
  let reqPath = decodeURI(rawPath);

  // Mount real serverless /api/auth handler for local dev (no auth bypass)
  if (reqPath === '/api/auth') {
    req.query = Object.fromEntries(new URLSearchParams(rawQuery));
    res.status = (code) => {
      res.statusCode = code;
      return res;
    };
    res.json = (data) => {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(data));
      return res;
    };
    const origEnd = res.end.bind(res);
    res.send = (data) => {
      if (typeof data === 'object' && data !== null) return res.json(data);
      return origEnd(data);
    };

    if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
      let body = '';
      req.on('data', chunk => { body += chunk; });
      req.on('end', () => {
        try {
          req.body = body ? JSON.parse(body) : {};
        } catch {
          req.body = body;
        }
        Promise.resolve(authHandler(req, res)).catch(err => {
          console.error('[DEV SERVER] /api/auth error:', err);
          if (!res.headersSent) res.status(500).json({ status: 'error', message: err.message });
        });
      });
    } else {
      req.body = null;
      Promise.resolve(authHandler(req, res)).catch(err => {
        console.error('[DEV SERVER] /api/auth error:', err);
        if (!res.headersSent) res.status(500).json({ status: 'error', message: err.message });
      });
    }
    return;
  }

  // Routing rules matching vercel.json
  if (reqPath === '/' || reqPath === '') {
    reqPath = '/index.html';
  } else if (reqPath === '/app' || reqPath.startsWith('/app/')) {
    reqPath = '/app/index.html';
  } else if (
    reqPath === '/admin' ||
    reqPath.startsWith('/admin/') ||
    reqPath === '/administrator' ||
    reqPath.startsWith('/administrator/')
  ) {
    reqPath = '/admin/index.html';
  }

  let filePath = path.join(ROOT, reqPath);

  // If path doesn't have extension and file doesn't exist, try index.html for SPA fallback
  if (!fs.existsSync(filePath)) {
    filePath = path.join(ROOT, 'index.html');
  } else if (fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*'
    });
    res.end(content);
  });
});

server.listen(PORT, () => {
  console.log(`\n====================================================`);
  console.log(`🚀 Mubarokah App Dev Server berjalan di:`);
  console.log(`   - Portal Publik: http://localhost:${PORT}/`);
  console.log(`   - SIMTren App:   http://localhost:${PORT}/app`);
  console.log(`   - Portal Admin:  http://localhost:${PORT}/admin`);
  console.log(`====================================================\n`);
});
