// VOLT STRIKERS — season engine: the 22-round Volt League (12 teams, home & away)
// and the 8-team Volt Cup (quarter-final, semi-final, final). Other fixtures are
// simulated from team ratings; the user's own fixtures are played for real.
import { TEAMS } from './config.js';

export function makeLeague(userTeamIdx) {
  const table = TEAMS.map((t, i) => ({ idx: i, name: t.name, short: t.short, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }));
  // Round-robin, 22 rounds: standard circle method, 11 rounds then mirrored.
  const ids = TEAMS.map((_, i) => i);
  const rounds = [];
  const arr = ids.slice();
  for (let r = 0; r < 11; r++) {
    const fixtures = [];
    for (let i = 0; i < 6; i++) {
      const a = arr[i], b = arr[11 - i];
      fixtures.push(r % 2 === 0 ? [a, b] : [b, a]);
    }
    rounds.push(fixtures);
    arr.splice(1, 0, arr.pop());
  }
  // Second half: reverse fixtures.
  for (let r = 0; r < 11; r++) {
    rounds.push(rounds[r].map(([a, b]) => [b, a]));
  }
  return { table, rounds, round: 0, userTeamIdx, done: false, champion: null };
}

export function leagueUserFixture(league) {
  if (league.round >= 22) return null;
  return league.rounds[league.round].find(([a, b]) => a === league.userTeamIdx || b === league.userTeamIdx) || null;
}

export function applyResult(table, homeIdx, awayIdx, hg, ag) {
  const h = table[homeIdx], a = table[awayIdx];
  h.p++; a.p++; h.gf += hg; h.ga += ag; a.gf += ag; a.ga += hg;
  if (hg > ag) { h.w++; a.l++; h.pts += 3; }
  else if (hg < ag) { a.w++; h.l++; a.pts += 3; }
  else { h.d++; a.d++; h.pts++; a.pts++; }
}

// Simulate one fixture from ratings: stronger teams score more, with noise.
export function simulateFixture(homeIdx, awayIdx) {
  const hr = TEAMS[homeIdx].rating, ar = TEAMS[awayIdx].rating;
  const base = 1.15 + (hr - ar) * 0.35;
  const hg = Math.max(0, Math.round(base + (Math.random() * 2 - 0.7)));
  const ag = Math.max(0, Math.round(1.0 + (ar - hr) * 0.35 + (Math.random() * 2 - 0.7)));
  return [hg, ag];
}

// Play a full league round: simulate every fixture except the user's, which is
// played live and applied by the caller through applyUserLeagueResult.
export function simulateLeagueRound(league, userFixture) {
  for (const [a, b] of league.rounds[league.round]) {
    if (userFixture && ((a === userFixture[0] && b === userFixture[1]) || (a === userFixture[1] && b === userFixture[0]))) continue;
    const [hg, ag] = simulateFixture(a, b);
    applyResult(league.table, a, b, hg, ag);
  }
}

export function sortedTable(table) {
  return [...table].sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || a.name.localeCompare(b.name));
}

// ---- Cup: 8 teams, single-leg knockouts, draw goes to penalties. ----
export function makeCup(userTeamIdx) {
  const entrants = [userTeamIdx, ...shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter((i) => i !== userTeamIdx)).slice(0, 7)];
  const pairs = [];
  for (let i = 0; i < 8; i += 2) pairs.push([entrants[i], entrants[i + 1]]);
  return {
    stage: 'QF', pairs, winners: [], userTeamIdx, done: false, champion: null,
    results: [], // {stage, home, away, hg, ag, pens}
  };
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function cupStageName(stage) {
  return stage === 'QF' ? 'Quarter-Final' : stage === 'SF' ? 'Semi-Final' : 'Final';
}

// Advance the cup with a played result for the user's tie; simulate the rest.
export function advanceCup(cup, userPair, hg, ag, pensWinner) {
  const winners = [];
  for (const [a, b] of cup.pairs) {
    if (userPair && a === userPair[0] && b === userPair[1]) {
      const winner = hg > ag ? a : hg < ag ? b : pensWinner;
      winners.push(winner);
      cup.results.push({ stage: cup.stage, home: a, away: b, hg, ag, pens: hg === ag ? pensWinner : null });
    } else {
      const [sh, sa] = simulateFixture(a, b);
      const winner = sh > sa ? a : sh < sa ? b : (Math.random() < 0.5 ? a : b);
      winners.push(winner);
      cup.results.push({ stage: cup.stage, home: a, away: b, hg: sh, ag: sa, pens: sh === sa ? winner : null });
    }
  }
  if (cup.stage === 'QF') {
    cup.stage = 'SF';
    cup.pairs = [[winners[0], winners[1]], [winners[2], winners[3]]];
  } else if (cup.stage === 'SF') {
    cup.stage = 'F';
    cup.pairs = [[winners[0], winners[1]]];
  } else {
    cup.done = true;
    cup.champion = winners[0];
  }
  cup.winners = winners;
  return winners;
}

export function cupUserPair(cup) {
  if (cup.done) return null;
  return cup.pairs.find(([a, b]) => a === cup.userTeamIdx || b === cup.userTeamIdx) || null;
}
