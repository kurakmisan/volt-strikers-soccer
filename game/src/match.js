// VOLT STRIKERS — match engine: kickoff, the live update loop, goals, the clock,
// full-time, the penalty shootout, stats and medals.
import { PITCH, GOAL, GOAL_Y, MATCH_SECONDS, PENALTY_KICKS } from './config.js';
import { placeSquad, matchMinute } from './state.js';
import { stepBall, checkGoal, kickBall, passBall, shootBall, nearestPlayer, tryControl, dribbleBall, separatePlayers, clamp, dist, movePlayerDirect } from './physics.js';
import { updateTeammateAI, updateOpponentAI, tryTackles, penaltyKeeperDive } from './ai.js';
import { applyResult, simulateLeagueRound, sortedTable, advanceCup } from './league.js';

export function startKickoff(state, scorerSide) {
  placeSquad(state.home, true);
  placeSquad(state.away, false);
  const b = state.ball;
  b.x = PITCH.x + PITCH.w / 2; b.y = GOAL_Y; b.z = 0; b.vx = 0; b.vy = 0; b.vz = 0; b.owner = null;
  state.phase = 'kickoff';
  state.phaseT = 1.2;
  state.controlled = 4;
  state.charge = 0; state.charging = false;
  state.trails = [];
  if (scorerSide === 'away') {
    // Away kicks off after conceding: give them the ball at the centre spot.
    b.owner = { side: 'away', index: 4 };
  } else {
    b.owner = { side: 'home', index: 4 };
  }
}

export function startMatch(state) {
  state.screen = 'play';
  state.scoreHome = 0; state.scoreAway = 0;
  state.clock = 0; state.half = 1;
  state.stats = { shotsHome: 0, shotsAway: 0, passesHome: 0, passesAway: 0, tackles: 0, tacklesAway: 0, saves: 0, possHome: 0, possAway: 0 };
  state.scorers = []; state.events = [];
  state.winner = null; state.shootout = null; state.trailedByTwo = false;
  state.particles = []; state.trails = [];
  state.crowd = 0.4;
  startKickoff(state, null);
  state.events.unshift(`Kick-off at ${state.stadium.name}!`);
}

// --- Player actions (called from input) ---
export function doPass(state) {
  const b = state.ball;
  if (!b.owner || b.owner.side !== 'home') return false;
  const me = state.home[b.owner.index];
  const kicker = { side: 'home', index: b.owner.index };
  // Best teammate: most forward, in the direction the player faces (or toward mouse).
  const mates = state.home.map((p, i) => ({ p, i })).filter(({ p }) => p !== me && p.role !== 'GK');
  let best = null, bestScore = -Infinity;
  for (const { p, i } of mates) {
    const forward = p.x - me.x;
    const d = dist(me.x, me.y, p.x, p.y);
    const score = forward * 1.2 - d * 0.5 + (state.passTarget === i ? 400 : 0);
    if (score > bestScore) { bestScore = score; best = p; }
  }
  if (!best) return false;
  passBall(b, me, best, 430, kicker);
  state.stats.passesHome++;
  state.events.unshift(`${me.name} passes to ${best.name}`);
  return true;
}

export function doShoot(state, power) {
  const b = state.ball;
  if (!b.owner || b.owner.side !== 'home') return false;
  const me = state.home[b.owner.index];
  const goalX = PITCH.x + PITCH.w;
  const dGoal = dist(me.x, me.y, goalX, GOAL_Y);
  shootBall(b, me, goalX, 380 + power * 320, 26 - power * 10, { side: 'home', index: b.owner.index });
  state.stats.shotsHome++;
  state.events.unshift(`${me.name} shoots! (${Math.round(dGoal)}m)`);
  return true;
}

export function ownerPlayer(state) {
  const o = state.ball.owner;
  if (!o) return null;
  return o.side === 'home' ? state.home[o.index] : state.away[o.index];
}

// The player who last touched the ball (a shot's scorer: the ball is loose when
// it crosses the line, so the owner is null at goal time).
export function lastTouchPlayer(state) {
  const o = state.ball.lastTouch;
  if (!o) return null;
  return o.side === 'home' ? state.home[o.index] : state.away[o.index];
}

// --- Goal handling ---
function onGoal(state, side) {
  const scorer = ownerPlayer(state) || lastTouchPlayer(state);
  const minute = matchMinute(state);
  const longRange = scorer ? dist(scorer.x, scorer.y, side === 'home' ? PITCH.x + PITCH.w : PITCH.x, GOAL_Y) > 300 : false;
  if (side === 'home') state.scoreHome++; else state.scoreAway++;
  const scorerName = scorer ? scorer.name : 'Unknown';
  state.goalScorer = { name: scorerName, side, minute, longRange };
  state.scorers.push({ name: scorerName, team: side, minute, longRange });
  if (scorer && side === 'home') {
    const p = state.home.find((x) => x.name === scorerName);
    if (p) p.goals++;
  }
  state.phase = 'goal';
  state.phaseT = 2.4;
  state.goalFlash = 2.4;
  state.slowmo = 0.9;
  state.shake = 14;
  state.crowd = 1;
  state.events.unshift(`GOAL! ${scorerName} (${minute}') — ${state.scoreHome}–${state.scoreAway}`);
  spawnConfetti(state, side === 'home' ? PITCH.x + PITCH.w - 60 : PITCH.x + 60, GOAL_Y);
  if (state.scoreHome - state.scoreAway <= -2) state.trailedByTwo = true;
  return scorerName;
}

function spawnConfetti(state, x, y) {
  const colors = ['#ffd21f', '#ff6b6b', '#39ff88', '#ffffff', '#39c0ff'];
  for (let i = 0; i < 70; i++) {
    state.particles.push({
      x, y, vx: (Math.random() - 0.5) * 420, vy: -Math.random() * 320 - 40,
      life: 1.4 + Math.random(), color: colors[i % colors.length], size: 3 + Math.random() * 4,
    });
  }
}

// --- Full-time ---
function endMatch(state) {
  state.phase = 'fulltime';
  state.screen = 'fulltime';
  const homeWon = state.scoreHome > state.scoreAway;
  const draw = state.scoreHome === state.scoreAway;
  state.winner = draw ? null : homeWon ? 'home' : 'away';
  // A drawn cup tie or quick match is decided by penalties; a league draw stands.
  if (draw && (state.mode === 'quick' || state.mode === 'cup')) {
    startShootout(state, 'match');
    return;
  }
  finishMatch(state);
}

export function finishMatch(state) {
  // Medals + meta are applied by main.js through applyMatchToMeta; here we just
  // record the result into league/cup tables when in season mode.
  if (state.mode === 'league' && state.league) {
    const fx = state.league.rounds[state.league.round].find(([a, b]) => a === state.league.userTeamIdx || b === state.league.userTeamIdx);
    // The user team is always rendered as the home side; map the score back to
    // the fixture's listed home/away order before writing the table.
    const hg = fx[0] === state.league.userTeamIdx ? state.scoreHome : state.scoreAway;
    const ag = fx[0] === state.league.userTeamIdx ? state.scoreAway : state.scoreHome;
    applyResult(state.league.table, fx[0], fx[1], hg, ag);
    simulateLeagueRound(state.league, fx);
    state.league.round++;
    if (state.league.round >= 22) {
      state.league.done = true;
      state.league.champion = sortedTable(state.league.table)[0].idx;
    }
  }
  if (state.mode === 'cup' && state.cup) {
    const pair = state.cup.pairs.find(([a, b]) => a === state.cup.userTeamIdx || b === state.cup.userTeamIdx);
    const pensWinner = state.shootout && state.shootout.winner ? (state.shootout.winner === 'home' ? pair[0] : pair[1]) : null;
    const hg = pair[0] === state.cup.userTeamIdx ? state.scoreHome : state.scoreAway;
    const ag = pair[0] === state.cup.userTeamIdx ? state.scoreAway : state.scoreHome;
    advanceCup(state.cup, pair, hg, ag, pensWinner);
  }
}

// --- Penalty shootout ---
export function startShootout(state, reason) {
  state.screen = 'penalty';
  state.phase = 'penalty';
  state.shootout = {
    reason, round: 1, kicksHome: [], kicksAway: [],
    turn: 'home', aiming: false, aimX: 0.5, aimY: 0.5, keeperDive: null,
    result: null, winner: null, over: false, kickT: 0,
  };
  state.events.unshift('Full-time — it goes to penalties!');
}

// Resolve one penalty kick: aim (0..1 across the goal mouth, 0..1 height) vs keeper.
export function takePenalty(state, aimX, aimY) {
  const s = state.shootout;
  if (!s || s.over || s.result) return;
  const dive = penaltyKeeperDive(state.difficulty);
  s.keeperDive = dive; // hud.js draws the keeper diving to this side during the kick
  const keeperCovers = Math.abs((dive.side === 'left' ? 0.15 : dive.side === 'right' ? 0.85 : 0.5) - aimX) < 0.22 && dive.saves;
  const offTarget = aimX < 0.06 || aimX > 0.94 || aimY > 0.92;
  const scored = !keeperCovers && !offTarget;
  const kick = { scored, aimX, aimY, dive: dive.side, saved: keeperCovers, missed: offTarget };
  if (s.turn === 'home') s.kicksHome.push(kick); else s.kicksAway.push(kick);
  s.result = kick;
  s.kickT = 1.6;
  if (scored) { state.crowd = 1; state.goalFlash = 1.2; spawnConfetti(state, PITCH.x + PITCH.w - 60, GOAL_Y); }
}

export function advanceShootout(state) {
  const s = state.shootout;
  if (!s) return;
  s.result = null;
  s.keeperDive = null; // keeper back to centre for the next kick
  const h = s.kicksHome.filter((k) => k.scored).length;
  const a = s.kicksAway.filter((k) => k.scored).length;
  const hTaken = s.kicksHome.length, aTaken = s.kicksAway.length;
  // Early decision math.
  const hLeft = PENALTY_KICKS - hTaken, aLeft = PENALTY_KICKS - aTaken;
  if (hTaken === PENALTY_KICKS && aTaken === PENALTY_KICKS) {
    if (h !== a) return endShootout(state, h > a ? 'home' : 'away');
    // Sudden death continues.
  } else if (h > a + aLeft) return endShootout(state, 'home');
  else if (a > h + hLeft) return endShootout(state, 'away');
  else if (hTaken === PENALTY_KICKS && aTaken === PENALTY_KICKS && h === a) { /* sudden death */ }
  s.turn = s.turn === 'home' ? 'away' : 'home';
  if (s.turn === 'away') {
    // AI takes its kick after a beat: aim with difficulty error.
    s.aiPending = 0.7;
  }
}

export function aiPenaltyKick(state) {
  const d = state.difficulty;
  const err = d.error / 100;
  const aimX = 0.5 + (Math.random() - 0.5) * (0.7 + err);
  const aimY = 0.25 + Math.random() * 0.5;
  takePenalty(state, Math.max(0.02, Math.min(0.98, aimX)), aimY);
}

function endShootout(state, winner) {
  const s = state.shootout;
  s.winner = winner;
  s.over = true;
  state.winner = winner;
  state.screen = 'fulltime';
  state.phase = 'fulltime';
  if (winner === 'home') state.events.unshift('Volt Strikers win the shootout!');
  else state.events.unshift('The shootout is lost.');
  finishMatch(state);
}

// --- The live update loop ---
export function updateMatch(state, dt, input) {
  // Timers that run in every play phase.
  if (state.goalFlash > 0) state.goalFlash -= dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
  if (state.crowd > 0.4) state.crowd = Math.max(0.4, state.crowd - dt * 0.08);
  if (state.messageT > 0) state.messageT -= dt;
  // Particles.
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  // Ball trail.
  const b = state.ball;
  state.trails.push({ x: b.x, y: b.y, z: b.z, t: 0.35 });
  if (state.trails.length > 14) state.trails.shift();
  for (const t of state.trails) t.t -= dt;
  state.trails = state.trails.filter((t) => t.t > 0);

  if (state.phase === 'kickoff') {
    state.phaseT -= dt;
    if (state.phaseT <= 0) { state.phase = 'play'; }
    return;
  }
  if (state.phase === 'goal') {
    state.phaseT -= dt;
    stepBall(b, dt);
    if (state.phaseT <= 0) startKickoff(state, state.goalScorer && state.goalScorer.side === 'home' ? 'away' : 'home');
    return;
  }
  if (state.phase !== 'play') return;

  // Clock runs only while the ball is live.
  const timeScale = state.slowmo > 0 ? 0.35 : 1;
  if (state.slowmo > 0) state.slowmo -= dt;
  const sdt = dt * timeScale;
  state.clock += sdt;
  if (state.clock >= MATCH_SECONDS) { endMatch(state); return; }
  state.half = state.clock < MATCH_SECONDS / 2 ? 1 : 2;

  // Controlled player movement.
  const me = state.home[state.controlled];
  const sprint = input.sprint && me.stamina > 1;
  movePlayerDirect(me, input.mx, input.my, me.speed * 100, sdt, sprint);

  // Ball ownership / control.
  if (!b.owner) {
    stepBall(b, sdt);
    // Nearest players try to trap the loose ball.
    const nh = nearestPlayer(state.home, b.x, b.y);
    const na = nearestPlayer(state.away, b.x, b.y);
    if (nh.dist < na.dist) tryControl(b, state.home[nh.index], 'home', nh.index);
    else tryControl(b, state.away[na.index], 'away', na.index);
  } else {
    const owner = ownerPlayer(state);
    if (owner) dribbleBall(b, owner);
  }

  // Possession clock + hold time (tackles need the carrier to have held it a moment).
  const ownerKey = b.owner ? `${b.owner.side}:${b.owner.index}` : '';
  if (ownerKey !== state._ownerKey) { state._ownerKey = ownerKey; state.ballHoldT = 0; }
  if (b.owner) state.ballHoldT += sdt;
  if (b.owner && b.owner.side === 'home') state.stats.possHome += sdt;
  else if (b.owner && b.owner.side === 'away') state.stats.possAway += sdt;

  // Auto-switch control to the home player nearest the ball when we gain it.
  if (b.owner && b.owner.side === 'home' && state.controlled !== b.owner.index) {
    // Only switch when the ball changed hands (not while dribbling).
    if (state._lastOwnerSide !== 'home') state.controlled = b.owner.index;
  }
  state._lastOwnerSide = b.owner ? b.owner.side : null;

  // Charging a shot.
  if (input.shootHeld && b.owner && b.owner.side === 'home') {
    state.charging = true;
    state.charge = Math.min(1, state.charge + sdt * 1.4);
  } else if (state.charging) {
    doShoot(state, state.charge);
    state.charging = false; state.charge = 0;
  }

  // AI + tackles.
  updateTeammateAI(state, sdt);
  updateOpponentAI(state, sdt);
  tryTackles(state, sdt);

  // Separate overlapping players.
  const all = [...state.home, ...state.away];
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) separatePlayers(all[i], all[j]);

  // Goal?
  const goal = checkGoal(b);
  if (goal) onGoal(state, goal);
}

// Penalty screen update (timers + AI kicks).
export function updatePenalty(state, dt) {
  const s = state.shootout;
  if (!s) return;
  if (state.goalFlash > 0) state.goalFlash -= dt;
  for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; p.life -= dt; }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (s.result) {
    s.kickT -= dt;
    if (s.kickT <= 0) advanceShootout(state);
    return;
  }
  if (s.aiPending) {
    s.aiPending -= dt;
    if (s.aiPending <= 0) { s.aiPending = 0; aiPenaltyKick(state); }
  }
}
