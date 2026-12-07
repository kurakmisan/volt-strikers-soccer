// VOLT STRIKERS — deterministic screenshot poses (?shot=cover|title|penalty|results).
// Each pose sets a fixed, repeatable game state so the screenshots are real renders
// of the game's own code, identical every time they are taken. No randomness here.
import { PITCH, GOAL_Y } from './config.js';
import { makeLeague } from './league.js';

function place(state, side, idx, x, y) {
  const p = state[side][idx];
  p.x = x; p.y = y; p.homeX = x; p.homeY = y;
  p.stamina = 60 + ((idx * 13 + (side === 'home' ? 7 : 3)) % 40);
}

export function applyShot(state, meta, pose) {
  state.shotPose = pose;
  state.frozen = true;
  state.showStats = true;
  if (pose === 'cover') {
    // Peak action: a shot is flying at the right goal, the keeper dives,
    // the crowd is on its feet and the GOAL! banner is up — 2–1 at 67:23.
    state.screen = 'play';
    state.mode = 'quick';
    state.phase = 'play';
    state.scoreHome = 2; state.scoreAway = 1;
    state.clock = 111.67; // 67 minutes of 90
    state.frozenClock = '67:23';
    state.half = 2;
    state.crowd = 1;
    state.goalFlash = 2.0;
    state.goalScorer = { name: 'Cole Blaze', side: 'home', minute: 67, longRange: false };
    state.stats = { shotsHome: 9, shotsAway: 5, passesHome: 41, passesAway: 28, tackles: 6, tacklesAway: 4, saves: 2, possHome: 58, possAway: 42 };
    state.scorers = [
      { name: 'Cole Blaze', team: 'home', minute: 12, longRange: false },
      { name: 'Leo Falco', team: 'away', minute: 34, longRange: false },
      { name: 'Cole Blaze', team: 'home', minute: 67, longRange: false },
    ];
    state.home.forEach((p) => { p.goals = p.name === 'Cole Blaze' ? 2 : 0; });
    // Attacking shape: home pushing up the right side, action in the lower half.
    place(state, 'home', 0, 180, 232);   // GK
    place(state, 'home', 1, 560, 130);
    place(state, 'home', 2, 600, 330);
    place(state, 'home', 3, 820, 210);
    place(state, 'home', 4, 980, 265);   // Cole Blaze, just shot
    place(state, 'away', 0, 1200, 290);  // GK diving
    state.away[0].diveT = 0.4; state.away[0].diveX = 1200; state.away[0].diveY = 255;
    place(state, 'away', 1, 1080, 150);
    place(state, 'away', 2, 1050, 350);
    place(state, 'away', 3, 900, 320);
    place(state, 'away', 4, 760, 160);
    state.controlled = 3;
    // Ball mid-flight toward the bottom corner, with a fixed trail.
    state.ball.x = 1105; state.ball.y = 295; state.ball.z = 22;
    state.ball.vx = 520; state.ball.vy = 60; state.ball.vz = 40;
    state.ball.owner = null;
    state.trails = [
      { x: 1010, y: 268, z: 8, t: 0.3 }, { x: 1035, y: 275, z: 12, t: 0.3 },
      { x: 1060, y: 282, z: 16, t: 0.3 }, { x: 1085, y: 289, z: 19, t: 0.3 },
    ];
    // Fixed confetti burst (no randomness in a pose).
    const colors = ['#ffd21f', '#ff6b6b', '#39ff88', '#ffffff', '#39c0ff'];
    state.particles = [];
    for (let i = 0; i < 40; i++) {
      state.particles.push({
        x: 1150 + ((i * 37) % 90) - 45, y: 250 + ((i * 53) % 80),
        vx: 0, vy: 0, life: 1.2, color: colors[i % colors.length], size: 4,
      });
    }
    state.events = ['GOAL! Cole Blaze (67\') — 2–1', 'GOAL! Cole Blaze (12\') — 1–0'];
    return;
  }
  if (pose === 'title') {
    state.screen = 'title';
    state.selectedMode = 'league';
    state.selectedTeam = 0;
    state.selectedDifficulty = 1;
    state.selectedStadium = 0;
    meta.plays = 12; meta.wins = 7; meta.goalsFor = 34; meta.goalsAgainst = 19;
    meta.medals = ['first-goal', 'hat-trick', 'clean-sheet', 'penalty-king'];
    meta.bestLeague = '2nd'; meta.bestCup = 'Winners';
    return;
  }
  if (pose === 'penalty') {
    // Shootout after a 2–2 draw: 3–2 after three rounds, your kick to take.
    state.screen = 'penalty';
    state.mode = 'quick';
    state.phase = 'penalty';
    state.scoreHome = 2; state.scoreAway = 2;
    state.shootout = {
      reason: 'match', round: 4,
      kicksHome: [
        { scored: true, aimX: 0.8, aimY: 0.2, dive: 'left', saved: false, missed: false },
        { scored: true, aimX: 0.2, aimY: 0.3, dive: 'right', saved: false, missed: false },
        { scored: false, aimX: 0.5, aimY: 0.8, dive: 'center', saved: true, missed: false },
      ],
      kicksAway: [
        { scored: true, aimX: 0.85, aimY: 0.25, dive: 'left', saved: false, missed: false },
        { scored: true, aimX: 0.15, aimY: 0.2, dive: 'right', saved: false, missed: false },
      ],
      turn: 'home', aiming: true, aimX: 0.84, aimY: 0.18, keeperDive: null,
      result: null, winner: null, over: false, kickT: 0, aiPending: 0,
    };
    state.stats = { shotsHome: 11, shotsAway: 8, passesHome: 52, passesAway: 44, tackles: 7, tacklesAway: 5, saves: 3, possHome: 54, possAway: 46 };
    state.scorers = [
      { name: 'Cole Blaze', team: 'home', minute: 23, longRange: false },
      { name: 'Leo Falco', team: 'away', minute: 41, longRange: false },
      { name: 'Eli Crane', team: 'home', minute: 58, longRange: true },
      { name: 'Ben Falco', team: 'away', minute: 77, longRange: false },
    ];
    return;
  }
  if (pose === 'results') {
    // Full-time 3–1 in the league, round 8: you sit 2nd, two medals held.
    state.screen = 'fulltime';
    state.mode = 'league';
    state.phase = 'fulltime';
    state.scoreHome = 3; state.scoreAway = 1;
    state.winner = 'home';
    state.clock = 150;
    state.frozenClock = '90:00';
    state.stats = { shotsHome: 14, shotsAway: 6, passesHome: 63, passesAway: 39, tackles: 9, tacklesAway: 6, saves: 3, possHome: 61, possAway: 39 };
    state.scorers = [
      { name: 'Cole Blaze', team: 'home', minute: 12, longRange: false },
      { name: 'Eli Crane', team: 'home', minute: 38, longRange: true },
      { name: 'Leo Falco', team: 'away', minute: 55, longRange: false },
      { name: 'Cole Blaze', team: 'home', minute: 71, longRange: false },
    ];
    state.home.forEach((p) => { p.goals = p.name === 'Cole Blaze' ? 2 : p.name === 'Eli Crane' ? 1 : 0; });
    // Medals earned in THIS match only: First Goal (12') + Thunder Shot (38'
    // long range). No hat-trick (best is 2 goals), no clean sheet (conceded 1).
    state.newMedals = ['First Goal', 'Thunder Shot'];
    const league = makeLeague(0);
    // Scripted table after 8 rounds: user 2nd on 19 points.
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
    state.round = 8;
    meta.medals = ['first-goal', 'hat-trick', 'clean-sheet', 'penalty-king', 'thunder-shot'];
    meta.plays = 12; meta.wins = 8; meta.goalsFor = 34;
    return;
  }
}
