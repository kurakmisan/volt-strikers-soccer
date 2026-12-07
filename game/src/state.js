// VOLT STRIKERS — game state: squads, match state, season records, meta-progress.
import { PITCH, GOAL_Y, TEAMS, STADIUMS, DIFFICULTIES, MEDALS, ROLES, playerName, teamById } from './config.js';

const META_KEY = 'volt-strikers-meta-v1';

// Build a 5-man squad for a team: GK + DEF + DEF + MID + FWD, with names + numbers.
export function buildSquad(teamIndex) {
  const team = TEAMS[teamIndex];
  return ROLES.map((role, i) => ({
    name: playerName(teamIndex, i),
    number: [1, 4, 5, 8, 9][i],
    role,
    goals: 0,
    x: 0, y: 0, vx: 0, vy: 0,
    stamina: 100,
    speed: role === 'FWD' ? 2.9 : role === 'MID' ? 2.7 : role === 'DEF' ? 2.55 : 2.2,
    homeX: 0, homeY: 0,
    hasBall: false,
    diveT: 0,
  }));
}

// Formation home spots (attacking left->right for the home team).
function formationSpots(attackRight) {
  const { x, y, w, h } = PITCH;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const dir = attackRight ? 1 : -1;
  return [
    { x: cx - dir * w * 0.44, y: cy },            // GK
    { x: cx - dir * w * 0.26, y: cy - h * 0.28 }, // DEF
    { x: cx - dir * w * 0.26, y: cy + h * 0.28 }, // DEF
    { x: cx - dir * w * 0.08, y: cy },            // MID
    { x: cx + dir * w * 0.10, y: cy - h * 0.12 }, // FWD
  ];
}

export function placeSquad(squad, attackRight) {
  const spots = formationSpots(attackRight);
  squad.forEach((p, i) => {
    p.homeX = spots[i].x; p.homeY = spots[i].y;
    p.x = spots[i].x; p.y = spots[i].y; p.vx = 0; p.vy = 0;
  });
}

export function loadMeta() {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (raw) return { ...defaultMeta(), ...JSON.parse(raw) };
  } catch { /* storage unavailable: fresh meta */ }
  return defaultMeta();
}

export function defaultMeta() {
  return {
    plays: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0,
    bestLeague: null, bestCup: null, medals: [], winStreak: 0, bestStreak: 0,
    topScorer: null, topScorerGoals: 0, penaltiesWon: 0,
  };
}

export function saveMeta(meta) {
  try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch { /* ignore */ }
}

export function unlockMedal(meta, id) {
  if (!meta.medals.includes(id)) { meta.medals.push(id); return true; }
  return false;
}

// ---- Fresh match state ----
export function newMatchState(opts) {
  const homeIdx = opts.homeIdx ?? 0;
  const awayIdx = opts.awayIdx ?? 1;
  return {
    screen: 'title',           // title | select | play | pause | penalty | fulltime | table | cup
    mode: opts.mode || 'quick', // quick | league | cup | shootout
    homeIdx, awayIdx,
    home: buildSquad(homeIdx),
    away: buildSquad(awayIdx),
    stadium: STADIUMS[opts.stadiumIdx ?? 0],
    difficulty: DIFFICULTIES[opts.difficultyIdx ?? 1],
    homeTeam: teamById(TEAMS[homeIdx].id),
    awayTeam: teamById(TEAMS[awayIdx].id),
    ball: { x: PITCH.x + PITCH.w / 2, y: GOAL_Y, z: 0, vx: 0, vy: 0, vz: 0, lastTouch: null, owner: null, lastKicker: null, kickLockT: 0 },
    scoreHome: 0, scoreAway: 0,
    clock: 0,                  // real seconds elapsed in the match
    half: 1,
    phase: 'kickoff',          // kickoff | play | goal | fulltime | penalty
    phaseT: 0,
    goalFlash: 0,              // banner timer after a goal
    goalScorer: null,
    slowmo: 0,
    shake: 0,
    crowd: 0.4,                // crowd excitement 0..1
    ballHoldT: 0,             // seconds the current owner has held the ball
    controlled: 4,             // index of the controlled home player
    charge: 0,                 // shot charge 0..1 while Space held
    charging: false,
    passTarget: -1,
    stats: { shotsHome: 0, shotsAway: 0, passesHome: 0, passesAway: 0, tackles: 0, tacklesAway: 0, saves: 0, possHome: 0, possAway: 0 },
    scorers: [],               // {name, team, minute, longRange}
    events: [],                // text feed of match events
    message: '',
    messageT: 0,
    paused: false,
    muted: false,
    // league / cup context (filled by league.js)
    league: null,
    cup: null,
    round: 1,
    // penalty shootout state
    shootout: null,
    winner: null,
    trailedByTwo: false,
    showStats: false,
    selectedTeam: homeIdx,
    selectedDifficulty: opts.difficultyIdx ?? 1,
    selectedStadium: opts.stadiumIdx ?? 0,
    selectedMode: 'quick',
    menuIndex: 0,
    debug: false,
    shotPose: null,
    frozenClock: null,
    particles: [],
    trails: [],
  };
}

export function matchMinute(state) {
  if (state.frozenClock) return state.frozenClock;
  const total = Math.min(90, Math.floor((state.clock / 150) * 90));
  return total;
}

export function clockText(state) {
  if (state.frozenClock) return state.frozenClock;
  const mins = Math.min(90, Math.floor((state.clock / 150) * 90));
  const secs = Math.floor(((state.clock / 150) * 90 - mins) * 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function medalList(meta) {
  return MEDALS.map((m) => ({ ...m, unlocked: meta.medals.includes(m.id) }));
}
