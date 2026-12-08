// Local server: serves the site and the /api/analyze function. Usage:
//   GEMINI_API_KEY=your_key node dev-server.mjs        (then open http://localhost:3000)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import handler from './api/analyze.js';

const root = dirname(fileURLToPath(import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8',
};
const blocked = /^\/(api\/|test\/|submission\/|node_modules\/|\.|package|vercel|README|dev-server)/;

export function start(port = Number(process.env.PORT) || 3000) {
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/api/analyze') {
      let raw = '';
      for await (const c of req) raw += c;
      req.body = raw ? (() => { try { return JSON.parse(raw); } catch { return null; } })() : undefined;
      res.status = (c) => { res.statusCode = c; return res; };
      res.json = (o) => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(o)); };
      return handler(req, res);
    }
    let p = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
    if (blocked.test(p) || p.includes('..')) { res.statusCode = 404; return res.end('Not found'); }
    try {
      const file = await readFile(join(root, normalize(p)));
      res.setHeader('content-type', types[extname(p)] || 'application/octet-stream');
      res.end(file);
    } catch {
      res.statusCode = 404; res.end('Not found');
    }
  });
  return new Promise((ok) => server.listen(port, () => ok(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const s = await start();
  console.log(`Hisaab Saathi running at http://localhost:${s.address().port}`);
  if (!process.env.GEMINI_API_KEY) console.log('Note: GEMINI_API_KEY is not set. The page will ask you to paste a key.');
}
