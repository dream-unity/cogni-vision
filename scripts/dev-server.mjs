import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const MOUNT_PREFIX = '/cognivision';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.cjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] || 'application/octet-stream';
}

function sendText(res, statusCode, message, method) {
  const body = Buffer.from(message, 'utf8');
  res.writeHead(statusCode, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
  });
  if (method === 'HEAD') {
    res.end();
  } else {
    res.end(body);
  }
}

async function handleRequest(req, res) {
  const method = req.method || 'GET';
  if (method !== 'GET' && method !== 'HEAD') {
    sendText(res, 405, 'Method Not Allowed', method);
    return;
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(req.url || '/', 'http://localhost');
  } catch {
    sendText(res, 400, 'Bad Request', method);
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(parsedUrl.pathname);
  } catch {
    sendText(res, 400, 'Bad Request', method);
    return;
  }

  if (pathname === MOUNT_PREFIX) {
    res.writeHead(302, {
      Location: `${MOUNT_PREFIX}/${parsedUrl.search}`,
      'Cache-Control': 'no-store',
    });
    res.end();
    return;
  }

  let relativePath = pathname;
  if (relativePath.startsWith(`${MOUNT_PREFIX}/`)) {
    relativePath = relativePath.slice(MOUNT_PREFIX.length);
  }

  const candidatePath = path.resolve(ROOT_DIR, `.${relativePath}`);
  if (candidatePath !== ROOT_DIR && !candidatePath.startsWith(`${ROOT_DIR}${path.sep}`)) {
    sendText(res, 403, 'Forbidden', method);
    return;
  }

  let filePath = candidatePath;
  let stat;
  try {
    stat = await fs.stat(filePath);
  } catch {
    sendText(res, 404, 'Not Found', method);
    return;
  }

  if (stat.isDirectory()) {
    if (!pathname.endsWith('/')) {
      res.writeHead(302, {
        Location: `${pathname}/${parsedUrl.search}`,
        'Cache-Control': 'no-store',
      });
      res.end();
      return;
    }

    filePath = path.join(filePath, 'index.html');
    try {
      stat = await fs.stat(filePath);
      if (!stat.isFile()) {
        sendText(res, 404, 'Not Found', method);
        return;
      }
    } catch {
      sendText(res, 404, 'Not Found', method);
      return;
    }
  } else if (!stat.isFile()) {
    sendText(res, 404, 'Not Found', method);
    return;
  }

  const data = await fs.readFile(filePath);
  res.writeHead(200, {
    'Content-Type': getMimeType(filePath),
    'Content-Length': data.length,
    'Cache-Control': 'no-store',
  });
  if (method === 'HEAD') {
    res.end();
  } else {
    res.end(data);
  }
}

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((err) => {
    console.error('Dev server request error:', err);
    if (!res.headersSent) {
      sendText(res, 500, 'Internal Server Error', req.method || 'GET');
    } else {
      res.end();
    }
  });
});

server.listen(PORT, HOST, () => {
  console.log(`CogniVision dev server listening on http://${HOST}:${PORT}`);
});

function shutdown() {
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
