// VOLT STRIKERS — end-to-end playtest (development only, not part of the game).
// Plays a real quick match in headless Chromium with real keyboard input:
// kick-off, a forced goal via the debug hook, clock running, full-time screen,
// restart; then a penalty shootout to a winner. Fails loudly on any console
// error or external request.
// Usage: PLAYWRIGHT_FROM=/path/to/node_modules node tools/playtest.mjs
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = fileURLToPath(new URL('../game', import.meta.url));
const pwFrom = process.env.PLAYWRIGHT_FROM || '/home/hatch/.npm/_npx/e41f203b7505f1fb/node_modules';
const require = createRequire(pwFrom + '/');
const { chromium } = require('playwright');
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
await new Promise((ready) => server.listen(8126, '127.0.0.1', ready));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 480 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('request', (r) => {
  if (!r.url().startsWith('http://127.0.0.1:8126')) errors.push('external request: ' + r.url());
});
const results = [];
function check(name, ok, detail) {
  results.push(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) process.exitCode = 1;
}
// Click at game coordinates (1280x480 space), mapping through the canvas box.
async function clickGame(gx, gy) {
  const box = await page.evaluate(() => {
    const r = document.getElementById('game').getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  });
  await page.mouse.click(box.left + (gx / 1280) * box.width, box.top + (gy / 480) * box.height);
}

await page.goto('http://127.0.0.1:8126/?debug');
await page.waitForFunction(() => window.__volt !== undefined, null, { timeout: 15000 });
await page.waitForTimeout(500);

// 1. Title screen is up.
check('title screen', await page.evaluate(() => window.__volt.state().screen === 'title'));

// 2. Start a quick match by clicking the QUICK MATCH button (real mouse).
await clickGame(90 + 265 / 2, 128 + 46 / 2);
await page.waitForTimeout(300);
check('quick match starts', await page.evaluate(() => window.__volt.state().screen === 'play'), await page.evaluate(() => window.__volt.state().screen));

// 3. Move the controlled player with real keys (position must change).
// Wait for the kickoff countdown to finish first (players hold still then).
await page.waitForFunction(() => window.__volt.state().phase === 'play', null, { timeout: 8000 });
const before = await page.evaluate(() => { const s = window.__volt.state(); return [s.home[s.controlled].x, s.home[s.controlled].y]; });
await page.keyboard.down('KeyD');
await page.waitForTimeout(700);
await page.keyboard.up('KeyD');
const after = await page.evaluate(() => { const s = window.__volt.state(); return [s.home[s.controlled].x, s.home[s.controlled].y]; });
check('keyboard moves player', after[0] > before[0] + 5, `x ${before[0].toFixed(0)} -> ${after[0].toFixed(0)}`);

// 4. The clock runs.
const clock1 = await page.evaluate(() => window.__volt.state().clock);
await page.waitForTimeout(1500);
const clock2 = await page.evaluate(() => window.__volt.state().clock);
check('match clock runs', clock2 > clock1 + 0.5, `${clock1.toFixed(2)}s -> ${clock2.toFixed(2)}s`);

// 5. A goal changes the score (debug hook puts the ball in the net).
await page.evaluate(() => window.__volt.forceGoal('home'));
await page.waitForTimeout(600);
const score = await page.evaluate(() => { const s = window.__volt.state(); return [s.scoreHome, s.scoreAway, s.phase]; });
check('goal scores', score[0] === 1 && score[1] === 0, `score ${score[0]}-${score[1]} phase ${score[2]}`);

// 6. Pass with X: give the ball to a home player first (away kicks off after
// conceding), then press X — the pass count must rise.
await page.waitForFunction(() => window.__volt.state().phase === 'play', null, { timeout: 8000 });
await page.evaluate(() => window.__volt.giveBall('home'));
await page.waitForTimeout(200);
await page.keyboard.press('KeyX');
await page.waitForTimeout(300);
const passOk = await page.evaluate(() => {
  const s = window.__volt.state();
  return s.stats.passesHome >= 1;
});
check('pass works (X)', passOk);

// 7. Fast-forward to full-time: the full-time screen appears.
await page.evaluate(() => window.__volt.setClock(149.5));
await page.waitForFunction(() => window.__volt.state().screen === 'fulltime', null, { timeout: 8000 });
const ft = await page.evaluate(() => { const s = window.__volt.state(); return [s.scoreHome, s.scoreAway, s.winner]; });
check('full-time screen', true, `final ${ft[0]}-${ft[1]} winner ${ft[2]}`);

// 8. Restart from full-time (REMATCH button, real mouse).
await clickGame(640 - 300 + 90, 420 + 20);
await page.waitForTimeout(400);
check('rematch restarts', await page.evaluate(() => window.__volt.state().screen === 'play' && window.__volt.state().scoreHome === 0));

// 9. Penalty shootout: start one, take 5 home kicks + AI kicks, a winner emerges.
await page.evaluate(() => window.__volt.startShootout());
await page.waitForTimeout(300);
check('shootout starts', await page.evaluate(() => window.__volt.state().screen === 'penalty'));
for (let k = 0; k < 40; k++) {
  const st = await page.evaluate(() => { const s = window.__volt.state().shootout; return s ? { over: s.over, turn: s.turn, result: !!s.result } : null; });
  if (!st || st.over) break;
  if (st.turn === 'home' && !st.result) {
    // Click inside the goal (top corner) to shoot.
    await clickGame(340 + 600 * 0.85, 110 + 210 * 0.2);
  }
  // Wait until the current kick resolves (or the shootout ends).
  try {
    await page.waitForFunction(() => {
      const s = window.__volt.state().shootout;
      return !s || s.over || !s.result;
    }, null, { timeout: 6000 });
  } catch { /* keep looping */ }
  await page.waitForTimeout(200);
}
const shoot = await page.evaluate(() => {
  const s = window.__volt.state().shootout;
  return s ? { over: s.over, winner: s.winner, h: s.kicksHome.filter((x) => x.scored).length, a: s.kicksAway.filter((x) => x.scored).length } : null;
});
check('shootout decides a winner', shoot && shoot.over && shoot.winner, JSON.stringify(shoot));

// 10. Pause works.
await page.evaluate(() => window.__volt.beginMode('quick'));
await page.waitForTimeout(300);
await page.keyboard.press('KeyP');
await page.waitForTimeout(200);
check('pause screen', await page.evaluate(() => window.__volt.state().screen === 'pause'));
await page.keyboard.press('KeyP');
await page.waitForTimeout(200);
check('resume works', await page.evaluate(() => window.__volt.state().screen === 'play'));

// 11. League: start one, check the table is built and the fixture is the user's.
await page.evaluate(() => window.__volt.beginMode('league'));
await page.waitForTimeout(300);
const lg = await page.evaluate(() => {
  const s = window.__volt.state();
  return s.league ? { teams: s.league.table.length, rounds: s.league.rounds.length, round: s.league.round, mode: s.mode } : null;
});
check('league starts (12 teams, 22 rounds)', lg && lg.teams === 12 && lg.rounds === 22 && lg.round === 0, JSON.stringify(lg));

// 12. No console errors, no external requests.
check('0 console errors', errors.length === 0, errors.join(' | ').slice(0, 400));
console.log(results.join('\n'));
await browser.close();
server.close();
