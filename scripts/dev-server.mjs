import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('../', import.meta.url)));
const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT || 3000);
const MOUNT_PREFIX = '/cognivision';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.avif': 'image/avif',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.opus': 'audio/opus',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

function stripMountPrefix(pathname) {
  if (pathname === MOUNT_PREFIX) return '/';
  if (pathname.startsWith(`${MOUNT_PREFIX}/`)) {
    return pathname.slice(MOUNT_PREFIX.length);
  }
  return pathname;
}

function safeResolve(urlPathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPathname);
  } catch {
    return null;
  }
  const stripped = stripMountPrefix(decoded);
  const cleaned = stripped.replace(/^\/+/, '');
  const fullPath = resolve(ROOT, cleaned);
  const rel = relative(ROOT, fullPath);
  if (rel === '..' || rel.startsWith(`..${sep}`)) {
    return null;
  }
  return fullPath;
}

const server = createServer((req, res) => {
  const method = req.method || 'GET';
  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const rawPathname = parsedUrl.pathname;
  const resolved = safeResolve(rawPathname);

  if (!resolved || !existsSync(resolved)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  let targetPath = resolved;
  const stats = statSync(targetPath);

  if (stats.isDirectory()) {
    if (!rawPathname.endsWith('/')) {
      const redirectTo = `${rawPathname}/${parsedUrl.search}`;
      res.writeHead(302, { Location: redirectTo });
      res.end();
      return;
    }
    targetPath = join(targetPath, 'index.html');
    if (!existsSync(targetPath) || !statSync(targetPath).isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
  } else if (!stats.isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  const ext = extname(targetPath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const fileStats = statSync(targetPath);

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': fileStats.size,
    'Cache-Control': 'no-store',
  });

  if (method === 'HEAD') {
    res.end();
    return;
  }

  const stream = createReadStream(targetPath);
  stream.on('error', () => {
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    }
    res.end('Internal Server Error');
  });
  stream.pipe(res);
});

server.listen(PORT, HOST, () => {
  console.log(`CogniVision dev server running at http://${HOST}:${PORT}/ (also mounted at /cognivision/)`);
});
