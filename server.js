const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 8080;
const HOST = '0.0.0.0';
const ROOT = path.resolve(__dirname);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

const BLOCKED_ROOT_FILES = new Set([
  'server.js',
  'package.json',
  'package-lock.json',
  'render.yaml',
  'database.rules.json',
  'README.md',
]);

function getEnvFirebaseConfig() {
  if (process.env.FIREBASE_CONFIG_JSON) {
    try {
      const parsed = JSON.parse(process.env.FIREBASE_CONFIG_JSON);
      if (parsed && parsed.apiKey && parsed.databaseURL && parsed.projectId) {
        return parsed;
      }
    } catch {
      // Fall through to individual env vars
    }
  }

  const apiKey = process.env.FIREBASE_API_KEY;
  const databaseURL = process.env.FIREBASE_DATABASE_URL;
  const projectId = process.env.FIREBASE_PROJECT_ID;

  if (apiKey && databaseURL && projectId) {
    return {
      apiKey: apiKey.trim(),
      authDomain: (process.env.FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`).trim(),
      databaseURL: databaseURL.trim().replace(/\/+$/, ''),
      projectId: projectId.trim(),
      storageBucket: (process.env.FIREBASE_STORAGE_BUCKET || '').trim(),
      messagingSenderId: (process.env.FIREBASE_MESSAGING_SENDER_ID || '').trim(),
      appId: (process.env.FIREBASE_APP_ID || '').trim(),
    };
  }

  return null;
}

function handleRequest(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  let urlPath;
  try {
    urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  if (urlPath === '/favicon.ico') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (urlPath === '/healthz') {
    const body = JSON.stringify({ status: 'ok' });
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(req.method === 'HEAD' ? undefined : body);
    return;
  }

  if (urlPath === '/api/firebase-config') {
    const cfg = getEnvFirebaseConfig();
    const body = JSON.stringify({ config: cfg });
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(req.method === 'HEAD' ? undefined : body);
    return;
  }

  const relPath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const segments = relPath.split('/').filter(Boolean);

  // Block dotfiles (.git, .env, etc.) and server/config files from public HTTP download
  if (
    segments.some((seg) => seg.startsWith('.')) ||
    (segments.length === 1 && BLOCKED_ROOT_FILES.has(segments[0]))
  ) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  const filePath = path.resolve(ROOT, relPath);
  if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath).pipe(res);
  });
}

const server = http.createServer(handleRequest);

server.listen(PORT, HOST, () => {
  console.log(`QuizZone listening on http://${HOST}:${PORT}`);
});

// Optional IPv6 loopback listener for local development (disabled in cloud environments like Render)
if (!process.env.PORT) {
  const serverV6 = http.createServer(handleRequest);
  serverV6.on('error', () => {});
  serverV6.listen(PORT, '::1', () => {
    console.log(`QuizZone local IPv6 listening on http://[::1]:${PORT}`);
  });
}
