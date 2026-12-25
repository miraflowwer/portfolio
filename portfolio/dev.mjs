import { execFile } from 'node:child_process';
import { readFile, watch } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const pages = join(root, 'pages');
const port = Number(process.env.PORT) || 4321;
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.svg':'image/svg+xml', '.png':'image/png',
  '.webp':'image/webp', '.jpeg':'image/jpeg', '.woff2':'font/woff2', '.pdf':'application/pdf', '.mp4':'video/mp4' };
const clients = new Set();

const build = () => new Promise(done => execFile(process.execPath, [join(root, 'build.mjs'), '--portable'], (error, out, err) => {
  console.log(error ? err : out.trim());
  done(!error);
}));

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (pathname === '/__reload') {
    res.writeHead(200, { 'Content-Type':'text/event-stream', 'Cache-Control':'no-store' });
    res.write('\n');
    clients.add(res);
    return req.on('close', () => clients.delete(res));
  }
  if (pathname === '/__reload.js')
    return res.writeHead(200, { 'Content-Type':types['.js'] }).end("new EventSource('/__reload').onmessage = () => location.reload();");
  try {
    const file = join(pages, pathname === '/' ? 'index.html' : pathname);
    if (!file.startsWith(pages + sep)) throw new Error('outside pages');
    let body = await readFile(file);
    if (file.endsWith('.html')) body = Buffer.from(body.toString().replace('</body>', '<script src="/__reload.js"></script></body>'));
    const headers = { 'Content-Type':types[extname(file)] ?? 'application/octet-stream', 'Cache-Control':'no-store', 'Accept-Ranges':'bytes' };
    // Safari only plays video from a server that answers range requests.
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '');
    if (!range) return res.writeHead(200, headers).end(body);
    const start = Number(range[1]), end = Math.min(Number(range[2] || body.length - 1), body.length - 1);
    headers['Content-Range'] = `bytes ${start}-${end}/${body.length}`;
    res.writeHead(206, headers).end(body.subarray(start, end + 1));
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log('Preview at http://localhost:' + port));

await build();
let timer;
for await (const _ of watch(join(root, 'src'), { recursive:true })) {
  clearTimeout(timer);
  timer = setTimeout(async () => { if (await build()) for (const client of clients) client.write('data: reload\n\n'); }, 200);
}
