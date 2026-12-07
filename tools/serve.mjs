#!/usr/bin/env node
// Zero-dependency static server for dist/ (Node built-ins only). Mimics the production .htaccess:
// index.html for directories, UTF-8 content types, the security headers and 404.html with status 404.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(join(dirname(fileURLToPath(import.meta.url)), '..', 'dist'));
const PORT = Number(process.env.PORT) || 8080;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

// Same policy as the .htaccess written by src/build.mjs (HSTS is omitted on plain-HTTP localhost).
const HEADERS = {
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'; form-action 'self' mailto:; frame-ancestors 'none'; base-uri 'self'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'accelerometer=(), camera=(), geolocation=(), gyroscope=(), microphone=(), payment=(), usb=()',
  'X-Frame-Options': 'DENY',
  'Cache-Control': 'no-cache',
};

async function fileInfo(path) {
  try {
    return await stat(path);
  } catch {
    return null;
  }
}

function send(res, status, body, type, method) {
  res.writeHead(status, { ...HEADERS, 'Content-Type': type, 'Content-Length': body.length });
  res.end(method === 'HEAD' ? undefined : body);
}

async function notFound(res, method) {
  try {
    const body = await readFile(join(ROOT, '404.html'));
    send(res, 404, body, TYPES['.html'], method);
  } catch {
    send(res, 404, Buffer.from('404 Not Found\n'), TYPES['.txt'], method);
  }
}

const server = createServer(async (req, res) => {
  const method = req.method || 'GET';
  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405, { ...HEADERS, Allow: 'GET, HEAD', 'Content-Type': TYPES['.txt'] });
    res.end('405 Method Not Allowed\n');
    return;
  }

  let pathname;
  let rawPath;
  try {
    rawPath = new URL(req.url, 'http://localhost').pathname;
    pathname = decodeURIComponent(rawPath);
  } catch {
    send(res, 400, Buffer.from('400 Bad Request\n'), TYPES['.txt'], method);
    return;
  }
  // Apache never serves .htaccess / .htpasswd; neither do we.
  if (pathname.includes('\0') || /(^|\/)\.ht/i.test(pathname)) return notFound(res, method);

  // Resolve inside dist/ only (no path traversal).
  const target = resolve(ROOT, `.${normalize(`/${pathname}`)}`);
  if (target !== ROOT && !target.startsWith(ROOT + sep)) return notFound(res, method);

  let file = target;
  let info = await fileInfo(file);
  if (info?.isDirectory()) {
    if (!pathname.endsWith('/')) {
      // Like Apache's mod_dir: /kk → /kk/ so relative links resolve correctly.
      res.writeHead(301, { ...HEADERS, Location: `${rawPath}/` });
      res.end();
      return;
    }
    file = join(file, 'index.html');
    info = await fileInfo(file);
  }
  if (!info?.isFile()) return notFound(res, method);

  const type = TYPES[extname(file).toLowerCase()] || 'application/octet-stream';
  send(res, 200, await readFile(file), type, method);
});

server.listen(PORT, () => {
  console.log(`Serving ${ROOT} at http://localhost:${PORT}/ (Ctrl+C to stop)`);
});
