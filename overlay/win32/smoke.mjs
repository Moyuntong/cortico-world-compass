import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve } from 'node:path';

const executable = resolve(process.argv[2]);
for (const url of ['https://127.0.0.1/', 'http://example.com/', 'http://guest@127.0.0.1/']) {
  const invalid = spawn(executable, [url], { windowsHide: true });
  assert.deepEqual(await once(invalid, 'close'), [1, null]);
}

const routes = new Map([
  ['/', ['index.html', 'text/html']],
  ['/client.js', ['client.js', 'text/javascript']],
  ['/style.css', ['style.css', 'text/css']],
  ['/enhanced-catalog.json', ['enhanced-catalog.json', 'application/json']],
  ['/smoke.js', ['<smoke>', 'text/javascript']],
]);
const requested = new Set();
const harness = `
  const timer = setInterval(() => {
    if (!document.querySelector('#fresh .card')) return;
    clearInterval(timer);
    document.querySelector('.native-close').click();
  }, 25);
`;
const server = createServer(async (request, response) => {
  const route = routes.get(request.url);
  if (!route) {
    response.writeHead(404).end();
    return;
  }
  requested.add(request.url);
  const [file, mime] = route;
  let body = file === '<smoke>' ? harness : await readFile(resolve('dist', file), 'utf8');
  if (file === 'index.html') body = body.replace('</body>', '<script src="/smoke.js"></script></body>');
  response.writeHead(200, { 'Content-Type': mime + '; charset=utf-8' }).end(body);
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const child = spawn(executable, [`http://127.0.0.1:${server.address().port}/`]);
let output = '';
child.stdout.setEncoding('utf8').on('data', chunk => { output += chunk; });
child.stderr.pipe(process.stderr);
const timeout = setTimeout(() => child.kill(), 30_000);
try {
  assert.deepEqual(await once(child, 'close'), [0, null]);
  assert.match(output, /^READY\r?\n$/);
  assert.ok(requested.has('/client.js') && requested.has('/enhanced-catalog.json'));
} finally {
  clearTimeout(timeout);
  server.close();
}
