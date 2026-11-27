// Serve the game for local play: `node serve.ts` then open http://localhost:8080.
// Node 22, standard library only, no build step. Every request is answered from the
// game/ folder beside this file; a path that tries to leave that folder gets a 403.
import { readFileSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const gameDir = resolve(fileURLToPath(new URL('./game', import.meta.url)));
const port = Number(process.argv[2] ?? 8080) || 8080;

function contentType(path: string): string {
  if (path.endsWith('.html')) return 'text/html; charset=utf-8';
  if (path.endsWith('.js') || path.endsWith('.mjs')) return 'text/javascript; charset=utf-8';
  if (path.endsWith('.css')) return 'text/css; charset=utf-8';
  if (path.endsWith('.json')) return 'application/json; charset=utf-8';
  if (path.endsWith('.png')) return 'image/png';
  if (path.endsWith('.jpg') || path.endsWith('.jpeg')) return 'image/jpeg';
  return 'application/octet-stream';
}

createServer((req, res) => {
  const rawPath = new URL(req.url ?? '/', 'http://localhost').pathname;
  let rel = decodeURIComponent(rawPath);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = resolve(join(gameDir, rel));
  if (file !== gameDir && !file.startsWith(gameDir + sep)) {
    res.writeHead(403).end('forbidden');
    return;
  }
  if (!existsSync(file)) {
    res.writeHead(404).end('not found');
    return;
  }
  res.writeHead(200, { 'content-type': contentType(file), 'cache-control': 'no-store' });
  res.end(readFileSync(file));
}).listen(port, '127.0.0.1', () => {
  console.log(`Cranberry Hollow is on http://localhost:${port}`);
});
