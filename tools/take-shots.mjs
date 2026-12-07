// VOLT STRIKERS — screenshot tool (development only, not part of the game).
// Serves game/ on a local port, loads each ?shot= pose in headless Chromium
// and saves a real render of the game's own code as a 1280x480 JPEG.
// Usage: PLAYWRIGHT_FROM=/path/to/node_modules node tools/take-shots.mjs
import { createServer } from 'node:http';
import { readFileSync, mkdirSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = fileURLToPath(new URL('../game', import.meta.url));
const shotsDir = fileURLToPath(new URL('../screenshots', import.meta.url));
const pwFrom = process.env.PLAYWRIGHT_FROM || '/home/hatch/.npm/_npx/e41f203b7505f1fb/node_modules';
const require = createRequire(pwFrom + '/');
const { chromium } = require('playwright');

const SHOTS = [
  ['1-cover-match.jpg', 'cover'],
  ['2-title.jpg', 'title'],
  ['3-penalty.jpg', 'penalty'],
  ['4-results.jpg', 'results'],
];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try {
    const body = readFileSync(join(root, normalize(path)));
    res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end('not found');
  }
});
await new Promise((ready) => server.listen(8125, '127.0.0.1', ready));
mkdirSync(shotsDir, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 480 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('request', (r) => {
  if (!r.url().startsWith('http://127.0.0.1:8125')) errors.push('external request: ' + r.url());
});
for (const [file, pose] of SHOTS) {
  await page.goto('http://127.0.0.1:8125/?shot=' + pose + '&debug');
  await page.waitForFunction(() => document.title === 'shot-ready', null, { timeout: 15000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(shotsDir, file), type: 'jpeg', quality: 82 });
  const bytes = statSync(join(shotsDir, file)).size;
  console.log('wrote', file, bytes, 'bytes', bytes > 262144 ? 'OVER 256 KiB!' : 'ok');
}
console.log(errors.length === 0 ? '0 console errors, 0 external requests' : 'ERRORS:\n' + errors.join('\n'));
await browser.close();
server.close();
if (errors.length > 0) process.exitCode = 1;
