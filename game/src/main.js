// VOLT STRIKERS — entry point: the game loop, screen wiring, mouse/keyboard
// handling, season flow, medals and records. No network, no external files.
import { W, H, TEAMS, STADIUMS, DIFFICULTIES } from './config.js';
import { newMatchState, loadMeta, saveMeta, unlockMedal, medalList } from './state.js';
import { startMatch, startKickoff, startShootout, takePenalty, updateMatch, updatePenalty, doPass } from './match.js';
import { makeLeague, makeCup, leagueUserFixture, cupUserPair, sortedTable } from './league.js';
import { drawSky, drawCrowd, drawPitch, drawPlayers, drawBall, drawParticles, drawGoalBanner, drawChargeMeter } from './render.js';
import { drawTopBar, drawBottomBar, drawStatsPanels, drawTitle, drawPause, drawFullTime, drawPenaltyScreen, drawTableScreen, drawCupScreen, drawToast, titleLayout, fulltimeButtons, tableButtons } from './hud.js';
import { createInput, keyDown, keyUp, mouseMove, mouseClick } from './input.js';
import { applyShot } from './shots.js';
import { sfx, setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const DEBUG = params.has('debug');
const SHOT = params.get('shot');

const meta = loadMeta();
let state = newMatchState({ homeIdx: 0, awayIdx: 1, mode: 'quick' });
state.debug = DEBUG;
const input = createInput();
let t = 0;
let last = performance.now();

// ---- Meta + medals: applied once when a match reaches full-time. ----
function applyMatchToMeta() {
  if (state._metaApplied) return;
  state._metaApplied = true;
  meta.plays++;
  const won = state.winner === 'home';
  const draw = state.winner === null && state.scoreHome === state.scoreAway;
  if (won) { meta.wins++; meta.winStreak++; meta.bestStreak = Math.max(meta.bestStreak, meta.winStreak); }
  else if (draw) { meta.draws++; meta.winStreak = 0; }
  else { meta.losses++; meta.winStreak = 0; }
  meta.goalsFor += state.scoreHome;
  meta.goalsAgainst += state.scoreAway;
  const newly = [];
  if (state.scoreHome > 0 && unlockMedal(meta, 'first-goal')) newly.push('First Goal');
  if (state.home.some((p) => p.goals >= 3) && unlockMedal(meta, 'hat-trick')) newly.push('Hat-Trick Hero');
  if (won && state.scoreAway === 0 && unlockMedal(meta, 'clean-sheet')) newly.push('Clean Sheet');
  if (state.trailedByTwo && won && unlockMedal(meta, 'comeback')) newly.push('Comeback King');
  if (state.scorers.some((g) => g.team === 'home' && g.longRange) && unlockMedal(meta, 'thunder-shot')) newly.push('Thunder Shot');
  if (state.shootout && state.shootout.winner === 'home' && unlockMedal(meta, 'penalty-king')) newly.push('Penalty King');
  if (meta.winStreak >= 5 && unlockMedal(meta, 'unbeaten')) newly.push('Unbeaten Run');
  if (state.mode === 'league' && state.league && state.league.done) {
    const pos = sortedTable(state.league.table).findIndex((x) => x.idx === state.league.userTeamIdx) + 1;
    meta.bestLeague = meta.bestLeague === null ? `${pos}` : String(Math.min(parseInt(meta.bestLeague, 10) || 99, pos));
    if (state.league.champion === state.league.userTeamIdx && unlockMedal(meta, 'league-champ')) newly.push('League Champion');
  }
  if (state.mode === 'cup' && state.cup && state.cup.done) {
    meta.bestCup = state.cup.champion === state.cup.userTeamIdx ? 'Winners' : 'Final';
    if (state.cup.champion === state.cup.userTeamIdx && unlockMedal(meta, 'cup-winner')) newly.push('Cup Winner');
  }
  // Medals earned in THIS match only (drawFullTime shows this list, never the
  // career list, so the panel cannot contradict the scoreline).
  state.newMedals = newly;
  const best = state.home.reduce((b, p) => (p.goals > b.goals ? p : b), { goals: 0, name: '' });
  if (best.goals > meta.topScorerGoals) { meta.topScorer = best.name; meta.topScorerGoals = best.goals; }
  saveMeta(meta);
  if (newly.length > 0) {
    state.message = `MEDAL UNLOCKED: ${newly.join(' · ')}`;
    state.messageT = 5;
    sfx.medal();
  }
}

// ---- Starting modes ----
function opponentFor(userIdx) {
  let idx = (userIdx + 3 + Math.floor(Math.random() * 8)) % 12;
  if (idx === userIdx) idx = (idx + 1) % 12;
  return idx;
}

function beginMode(mode) {
  const userIdx = state.selectedTeam;
  const diffIdx = state.selectedDifficulty;
  const stadIdx = state.selectedStadium;
  if (mode === 'shootout') {
    state = newMatchState({ homeIdx: userIdx, awayIdx: opponentFor(userIdx), mode: 'shootout', difficultyIdx: diffIdx, stadiumIdx: stadIdx });
    state.debug = DEBUG;
    startShootout(state, 'standalone');
    sfx.whistle(1);
    return;
  }
  if (mode === 'league') {
    const league = makeLeague(userIdx);
    state = newMatchState({ homeIdx: userIdx, awayIdx: leagueUserFixture(league)[1] === userIdx ? leagueUserFixture(league)[0] : leagueUserFixture(league)[1], mode: 'league', difficultyIdx: diffIdx, stadiumIdx: stadIdx });
    state.debug = DEBUG;
    state.league = league;
    state.round = 0;
    startMatch(state);
    state.screen = 'play';
    sfx.whistle(1);
    return;
  }
  if (mode === 'cup') {
    const cup = makeCup(userIdx);
    const pair = cupUserPair(cup);
    const opp = pair[0] === userIdx ? pair[1] : pair[0];
    state = newMatchState({ homeIdx: userIdx, awayIdx: opp, mode: 'cup', difficultyIdx: diffIdx, stadiumIdx: stadIdx });
    state.debug = DEBUG;
    state.cup = cup;
    startMatch(state);
    sfx.whistle(1);
    return;
  }
  // quick
  state = newMatchState({ homeIdx: userIdx, awayIdx: opponentFor(userIdx), mode: 'quick', difficultyIdx: diffIdx, stadiumIdx: stadIdx });
  state.debug = DEBUG;
  startMatch(state);
  sfx.whistle(1);
}

function replayFixture() {
  // Replay the same season fixture without advancing the table (rematch).
  const userIdx = state.league ? state.league.userTeamIdx : state.cup.userTeamIdx;
  const diffIdx = state.selectedDifficulty;
  const stadIdx = state.selectedStadium;
  if (state.mode === 'league') {
    const league = state.league;
    const fx = league.rounds[league.round].find(([a, b]) => a === userIdx || b === userIdx);
    const opp = fx[0] === userIdx ? fx[1] : fx[0];
    state = newMatchState({ homeIdx: userIdx, awayIdx: opp, mode: 'league', difficultyIdx: diffIdx, stadiumIdx: stadIdx });
    state.debug = DEBUG;
    state.league = league;
    state.round = league.round;
    startMatch(state);
    sfx.whistle(1);
  } else if (state.mode === 'cup') {
    const cup = state.cup;
    const pair = cup.pairs.find(([a, b]) => a === userIdx || b === userIdx);
    const opp = pair[0] === userIdx ? pair[1] : pair[0];
    state = newMatchState({ homeIdx: userIdx, awayIdx: opp, mode: 'cup', difficultyIdx: diffIdx, stadiumIdx: stadIdx });
    state.debug = DEBUG;
    state.cup = cup;
    startMatch(state);
    sfx.whistle(1);
  }
}

function playNextSeasonFixture() {
  const userIdx = state.league ? state.league.userTeamIdx : state.cup.userTeamIdx;
  const diffIdx = state.selectedDifficulty;
  const stadIdx = state.selectedStadium;
  if (state.mode === 'league') {
    const league = state.league;
    const fx = leagueUserFixture(league);
    const opp = fx[0] === userIdx ? fx[1] : fx[0];
    state = newMatchState({ homeIdx: userIdx, awayIdx: opp, mode: 'league', difficultyIdx: diffIdx, stadiumIdx: stadIdx });
    state.debug = DEBUG;
    state.league = league;
    state.round = league.round;
    startMatch(state);
    sfx.whistle(1);
  } else if (state.mode === 'cup') {
    const cup = state.cup;
    const pair = cupUserPair(cup);
    const opp = pair[0] === userIdx ? pair[1] : pair[0];
    state = newMatchState({ homeIdx: userIdx, awayIdx: opp, mode: 'cup', difficultyIdx: diffIdx, stadiumIdx: stadIdx });
    state.debug = DEBUG;
    state.cup = cup;
    startMatch(state);
    sfx.whistle(1);
  }
}

function quitToTitle() {
  const keep = { selectedTeam: state.selectedTeam, selectedDifficulty: state.selectedDifficulty, selectedStadium: state.selectedStadium, selectedMode: state.selectedMode };
  state = newMatchState({ homeIdx: keep.selectedTeam, awayIdx: 1, mode: 'quick' });
  Object.assign(state, keep);
  state.screen = 'title';
  state.debug = DEBUG;
}

// ---- Click handling ----
function inRect(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

function handleClick(x, y) {
  if (state.screen === 'title') {
    const lay = titleLayout(state);
    for (const r of lay.modeRects) if (inRect(x, y, r)) { state.selectedMode = r.id; sfx.click(); beginMode(r.id); return; }
    for (const r of lay.teamRects) if (inRect(x, y, r)) { state.selectedTeam = TEAMS.findIndex((t) => t.id === r.id); sfx.click(); return; }
    for (const r of lay.diffRects) if (inRect(x, y, r)) { state.selectedDifficulty = DIFFICULTIES.findIndex((d) => d.id === r.id); sfx.click(); return; }
    for (const r of lay.stadRects) if (inRect(x, y, r)) { state.selectedStadium = STADIUMS.findIndex((s) => s.id === r.id); sfx.click(); return; }
    return;
  }
  if (state.screen === 'play') {
    // Click a teammate to pass to them.
    if (state.ball.owner && state.ball.owner.side === 'home') {
      let best = -1, bd = 26;
      state.home.forEach((p, i) => {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bd) { bd = d; best = i; }
      });
      if (best >= 0 && best !== state.ball.owner.index) {
        state.passTarget = best;
        if (doPass(state)) sfx.pass();
        return;
      }
    }
    return;
  }
  if (state.screen === 'penalty') {
    const s = state.shootout;
    if (s && !s.result && !s.over && s.turn === 'home') {
      const gx = 340, gy = 110, gw = 600, gh = 210;
      const ax = Math.max(0.02, Math.min(0.98, (x - gx) / gw));
      const ay = Math.max(0.05, Math.min(0.95, (y - gy) / gh));
      s.aimX = ax; s.aimY = ay;
      takePenalty(state, ax, ay);
      const last = s.kicksHome[s.kicksHome.length - 1];
      if (last && last.scored) sfx.goal(); else if (last && last.saved) sfx.save(); else sfx.kick(0);
    }
    return;
  }
  if (state.screen === 'fulltime') {
    for (const b of fulltimeButtons(state)) {
      if (inRect(x, y, b)) {
        sfx.click();
        if (b.id === 'rematch') {
          if (state.mode === 'league' || state.mode === 'cup') replayFixture();
          else beginMode(state.mode === 'shootout' ? 'shootout' : state.mode);
        }
        else if (b.id === 'next') {
          if (state.mode === 'league' || state.mode === 'cup') {
            if ((state.mode === 'league' && state.league.done) || (state.mode === 'cup' && state.cup.done)) { state.screen = state.mode === 'league' ? 'table' : 'cup'; }
            else playNextSeasonFixture();
          }
        }
        else if (b.id === 'title') quitToTitle();
        return;
      }
    }
    return;
  }
  if (state.screen === 'table') {
    for (const b of tableButtons(state)) {
      if (inRect(x, y, b)) {
        sfx.click();
        if (b.id === 'play-next') playNextSeasonFixture();
        else if (b.id === 'title') quitToTitle();
        return;
      }
    }
    return;
  }
  if (state.screen === 'cup') {
    if (state.cup && !state.cup.done) {
      const r = { x: W / 2 - 140, y: 430, w: 280, h: 36 };
      if (inRect(x, y, r)) { sfx.click(); playNextSeasonFixture(); return; }
    }
    const r2 = { x: W / 2 + 160, y: 420, w: 170, h: 36 };
    if (inRect(x, y, r2)) { sfx.click(); quitToTitle(); }
    return;
  }
}

// ---- Keyboard ----
function handleKey(code) {
  if (code === 'KeyM') { state.muted = !state.muted; setMuted(state.muted); return; }
  if (state.screen === 'title') {
    if (code === 'Enter') { beginMode(state.selectedMode); sfx.click(); }
    return;
  }
  if (code === 'KeyP' || code === 'Escape') {
    if (state.screen === 'play') { state.screen = 'pause'; sfx.click(); }
    else if (state.screen === 'pause') { state.screen = 'play'; sfx.click(); }
    return;
  }
  if (state.screen === 'pause') {
    if (code === 'KeyR') { beginMode(state.mode); }
    if (code === 'KeyQ') quitToTitle();
    return;
  }
  if (state.screen === 'play') {
    if (code === 'KeyX') { if (doPass(state)) sfx.pass(); }
    if (code === 'Tab') { state.showStats = !state.showStats; }
    if (code === 'KeyR') beginMode(state.mode);
    return;
  }
  if (state.screen === 'fulltime' && code === 'Enter') { beginMode(state.mode); }
}

// ---- Wiring ----
canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * (W / r.width);
  const y = (e.clientY - r.top) * (H / r.height);
  mouseMove(input, x, y);
  if (state.screen === 'penalty' && state.shootout && state.shootout.turn === 'home' && !state.shootout.result) {
    const gx = 340, gy = 110, gw = 600, gh = 210;
    state.shootout.aimX = Math.max(0.02, Math.min(0.98, (x - gx) / gw));
    state.shootout.aimY = Math.max(0.05, Math.min(0.95, (y - gy) / gh));
  }
});
canvas.addEventListener('click', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * (W / r.width);
  const y = (e.clientY - r.top) * (H / r.height);
  mouseClick(input, x, y);
});
window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
  const action = keyDown(input, e.code);
  if (!action || action === e.code) handleKey(e.code);
});
window.addEventListener('keyup', (e) => keyUp(input, e.code));

// ---- Debug hooks (only with ?debug; used by the automated playtest) ----
if (DEBUG) {
  window.__volt = {
    state: () => state,
    meta: () => meta,
    beginMode,
    setClock(seconds) { state.clock = seconds; },
    forceGoal(side) {
      const b = state.ball;
      b.owner = null;
      b.x = side === 'home' ? 1230 : 60;
      b.y = 232; b.vx = side === 'home' ? 600 : -600; b.vy = 0; b.vz = 0;
    },
    giveBall(side) {
      // Put the ball at the feet of a home/away outfield player (test hook).
      const squad = side === 'home' ? state.home : state.away;
      const p = squad[4];
      const b = state.ball;
      b.x = p.x; b.y = p.y; b.z = 0; b.vx = 0; b.vy = 0; b.vz = 0;
      b.owner = { side, index: 4 };
    },
    startShootout: () => startShootout(state, 'match'),
    takePenalty,
    quitToTitle,
    // Jump straight to the season screens with scripted tables (visual check only).
    showTable() {
      const league = makeLeague(state.selectedTeam);
      const scripted = [
        [0, 8, 6, 1, 1, 17, 6, 19], [1, 8, 6, 2, 0, 15, 5, 20], [2, 8, 5, 2, 1, 14, 8, 17],
        [3, 8, 5, 1, 2, 12, 9, 16], [4, 8, 4, 2, 2, 11, 10, 14], [5, 8, 4, 1, 3, 10, 11, 13],
        [6, 8, 3, 2, 3, 9, 10, 11], [7, 8, 3, 1, 4, 8, 12, 10], [8, 8, 2, 2, 4, 7, 11, 8],
        [9, 8, 2, 1, 5, 6, 13, 7], [10, 8, 1, 2, 5, 5, 14, 5], [11, 8, 0, 1, 7, 3, 18, 1],
      ];
      for (const [idx, p, w, d, l, gf, ga, pts] of scripted) {
        const t = league.table[idx];
        t.p = p; t.w = w; t.d = d; t.l = l; t.gf = gf; t.ga = ga; t.pts = pts;
      }
      league.round = 8;
      state.league = league;
      state.mode = 'league';
      state.screen = 'table';
    },
    showCup() {
      const cup = makeCup(state.selectedTeam);
      cup.results = [
        { stage: 'QF', home: 0, away: 3, hg: 2, ag: 1, pens: null },
        { stage: 'QF', home: 1, away: 5, hg: 0, ag: 0, pens: 5 },
        { stage: 'QF', home: 2, away: 7, hg: 3, ag: 2, pens: null },
        { stage: 'QF', home: 4, away: 9, hg: 1, ag: 2, pens: null },
      ];
      cup.stage = 'SF';
      cup.pairs = [[0, 5], [2, 9]];
      state.cup = cup;
      state.mode = 'cup';
      state.screen = 'cup';
    },
  };
}

// ---- Poses for screenshots ----
if (SHOT) {
  applyShot(state, meta, SHOT);
  document.title = 'shot-ready';
}

// ---- Main loop ----
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  t += dt;
  if (!state.frozen) {
    if (state.screen === 'play' && !state.paused) {
      updateMatch(state, dt, input);
      if (state.screen === 'fulltime') applyMatchToMeta();
    } else if (state.screen === 'penalty') {
      updatePenalty(state, dt);
      if (state.screen === 'fulltime') applyMatchToMeta();
    }
    if (state.phase === 'goal' && state.goalFlash > 0 && state._goalSfx !== state.goalScorer) {
      state._goalSfx = state.goalScorer;
      sfx.goal(); sfx.whistle(1);
    }
    if (input.clicked) { handleClick(input.clicked.x, input.clicked.y); input.clicked = null; }
  } else {
    input.clicked = null;
  }
  render();
  requestAnimationFrame(frame);
}

function render() {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawSky(ctx, state.stadium);
  drawCrowd(ctx, state, t);
  drawPitch(ctx, state);
  drawPlayers(ctx, state);
  drawBall(ctx, state);
  drawParticles(ctx, state);
  ctx.restore();
  if (state.screen === 'play' || state.screen === 'pause') {
    drawTopBar(ctx, state);
    drawBottomBar(ctx, state);
    if (state.showStats) drawStatsPanels(ctx, state);
    drawChargeMeter(ctx, state);
    drawGoalBanner(ctx, state);
    drawToast(ctx, state);
  }
  if (state.screen === 'title') drawTitle(ctx, state, meta);
  if (state.screen === 'pause') drawPause(ctx, state);
  if (state.screen === 'fulltime') drawFullTime(ctx, state, meta);
  if (state.screen === 'penalty') drawPenaltyScreen(ctx, state);
  if (state.screen === 'table') {
    drawTableScreen(ctx, state);
    for (const b of tableButtons(state)) {
      ctx.fillStyle = b.id === 'play-next' ? '#ffd21f' : 'rgba(255,255,255,0.12)';
      ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 7); ctx.fill();
      ctx.fillStyle = b.id === 'play-next' ? '#111111' : '#ffffff';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2);
      ctx.textAlign = 'left';
    }
  }
  if (state.screen === 'cup') {
    drawCupScreen(ctx, state);
    if (state.cup && !state.cup.done) {
      const r = { x: W / 2 - 140, y: 430, w: 280, h: 36 };
      ctx.fillStyle = '#ffd21f';
      ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 7); ctx.fill();
      ctx.fillStyle = '#111111';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('PLAY NEXT TIE', r.x + r.w / 2, r.y + r.h / 2);
      ctx.textAlign = 'left';
    }
  }
}

requestAnimationFrame(frame);
