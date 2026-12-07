// VOLT STRIKERS — game constants: pitch, teams, stadiums, difficulties, medals.
// All names, teams, stadiums and players are original fiction.
export const W = 1280;
export const H = 480;

// Pitch rectangle (inside the HUD bars).
export const PITCH = { x: 44, y: 62, w: 1192, h: 340 };
export const GOAL = { half: 52, depth: 26 }; // goal mouth half-height, net depth
export const GOAL_Y = PITCH.y + PITCH.h / 2;

export const MATCH_SECONDS = 150; // one full match = 150 real seconds = 90 game minutes
export const PENALTY_KICKS = 5;

// ---- Teams: 12 original clubs. rating drives AI strength (1..5). ----
export const TEAMS = [
  { id: 'volt',   name: 'Volt Strikers',  short: 'VOL', shirt: '#ffd21f', trim: '#111111', shorts: '#111111', rating: 5, style: 'Electric yellow' },
  { id: 'wolves', name: 'Iron Wolves',    short: 'IRW', shirt: '#8a8f98', trim: '#c8102e', shorts: '#2b2f36', rating: 4, style: 'Steel grey pack' },
  { id: 'sharks', name: 'Coral Sharks',   short: 'CRS', shirt: '#ff6b6b', trim: '#ffffff', shorts: '#0e4d64', rating: 4, style: 'Coral red hunters' },
  { id: 'falcons',name: 'Ember Falcons',  short: 'EMB', shirt: '#ff7a1a', trim: '#3b1d00', shorts: '#3b1d00', rating: 4, style: 'Burning orange' },
  { id: 'comets', name: 'Neon Comets',    short: 'NEO', shirt: '#39ff88', trim: '#0a0a2e', shorts: '#0a0a2e', rating: 3, style: 'Neon green streaks' },
  { id: 'rhinos', name: 'Thunder Rhinos', short: 'THR', shirt: '#b388eb', trim: '#ffffff', shorts: '#3d2b63', rating: 3, style: 'Purple storm charge' },
  { id: 'lynx',   name: 'Frost Lynx',     short: 'FRO', shirt: '#bfe9ff', trim: '#0b3d66', shorts: '#0b3d66', rating: 3, style: 'Ice blue prowlers' },
  { id: 'foxes',  name: 'Solar Foxes',    short: 'SOL', shirt: '#ffb703', trim: '#7a2e0e', shorts: '#7a2e0e', rating: 3, style: 'Golden desert foxes' },
  { id: 'kings',  name: 'Marble Kings',   short: 'MRB', shirt: '#f5f0e6', trim: '#1d3557', shorts: '#1d3557', rating: 2, style: 'Classic white marble' },
  { id: 'owls',   name: 'Storm Owls',     short: 'STO', shirt: '#457b9d', trim: '#e63946', shorts: '#1d3557', rating: 2, style: 'Midnight blue owls' },
  { id: 'scorpions', name: 'Blaze Scorpions', short: 'BLZ', shirt: '#e63946', trim: '#ffd21f', shorts: '#111111', rating: 2, style: 'Red desert sting' },
  { id: 'pirates', name: 'Pixel Pirates', short: 'PXP', shirt: '#22223b', trim: '#ffd21f', shorts: '#22223b', rating: 1, style: 'Retro navy raiders' },
];

// ---- Stadiums: 4 original arenas. Visual theme only. ----
export const STADIUMS = [
  { id: 'volt-arena', name: 'Volt Arena',     night: true,  grassA: '#2f9e44', grassB: '#2b8a3e', crowd: ['#ffd21f', '#ffffff', '#111111'], sky: '#0b1026', desc: 'Night under floodlights' },
  { id: 'ember-park', name: 'Ember Park',     night: false, grassA: '#37b24d', grassB: '#2f9e44', crowd: ['#ff7a1a', '#ffffff', '#3b1d00'], sky: '#7ec8e3', desc: 'Sunday afternoon sun' },
  { id: 'iron-dome',  name: 'Iron Dome',      night: true,  grassA: '#2b8a3e', grassB: '#277a36', crowd: ['#8a8f98', '#c8102e', '#ffffff'], sky: '#101418', desc: 'Indoor steel cauldron' },
  { id: 'coral-coast',name: 'Coral Coast',    night: false, grassA: '#40c057', grassB: '#37b24d', crowd: ['#ff6b6b', '#0e4d64', '#ffffff'], sky: '#ffb703', desc: 'Sunset by the sea' },
];

// ---- Difficulties: 3 AI levels. ----
export const DIFFICULTIES = [
  { id: 'rookie', name: 'Rookie',  speed: 0.86, error: 26, shotPower: 0.8,  reaction: 0.55, press: 0.5,  label: 'Relaxed — learn the ropes' },
  { id: 'pro',    name: 'Pro',     speed: 1.0,  error: 14, shotPower: 1.0,  reaction: 0.8,  press: 0.8,  label: 'A real contest' },
  { id: 'legend', name: 'Legend',  speed: 1.12, error: 6,  shotPower: 1.15, reaction: 1.0,  press: 1.0,  label: 'No mercy' },
];

// ---- Medals: 9 achievements. ----
export const MEDALS = [
  { id: 'first-goal',   name: 'First Goal',      desc: 'Score your first goal' },
  { id: 'hat-trick',    name: 'Hat-Trick Hero',  desc: 'One player scores 3 in a match' },
  { id: 'clean-sheet',  name: 'Clean Sheet',     desc: 'Win a match 0 conceded' },
  { id: 'comeback',     name: 'Comeback King',   desc: 'Win after trailing by 2' },
  { id: 'league-champ', name: 'League Champion', desc: 'Win the Volt League' },
  { id: 'cup-winner',   name: 'Cup Winner',      desc: 'Lift the Volt Cup' },
  { id: 'penalty-king', name: 'Penalty King',    desc: 'Win a shootout' },
  { id: 'thunder-shot', name: 'Thunder Shot',    desc: 'Score from outside the box' },
  { id: 'unbeaten',     name: 'Unbeaten Run',    desc: 'Win 5 matches in a row' },
];

// Player first/last names (original, generated lists) for 5-man squads.
export const FIRST_NAMES = ['Kai', 'Rex', 'Milo', 'Zed', 'Ash', 'Leo', 'Finn', 'Jax', 'Noah', 'Eli', 'Max', 'Owen', 'Cole', 'Hugo', 'Ivan', 'Theo', 'Sam', 'Ben', 'Ari', 'Dan'];
export const LAST_NAMES = ['Volt', 'Storm', 'Blaze', 'Frost', 'Iron', 'Ember', 'Swift', 'Stone', 'Ridge', 'Falco', 'Marsh', 'Quill', 'Drake', 'Holt', 'Vane', 'Slater', 'Boone', 'Crane', 'Pike', 'Wren'];

export const ROLES = ['GK', 'DEF', 'DEF', 'MID', 'FWD'];
export const ROLE_NAMES = { GK: 'Goalkeeper', DEF: 'Defender', MID: 'Midfielder', FWD: 'Forward' };

export function teamById(id) { return TEAMS.find((t) => t.id === id) || TEAMS[0]; }
export function stadiumById(id) { return STADIUMS.find((s) => s.id === id) || STADIUMS[0]; }
export function difficultyById(id) { return DIFFICULTIES.find((d) => d.id === id) || DIFFICULTIES[1]; }
export function medalById(id) { return MEDALS.find((m) => m.id === id); }

// Deterministic name for a squad member: team index + slot.
export function playerName(teamIndex, slot) {
  const f = FIRST_NAMES[(teamIndex * 5 + slot * 3) % FIRST_NAMES.length];
  const l = LAST_NAMES[(teamIndex * 7 + slot * 5 + 2) % LAST_NAMES.length];
  return `${f} ${l}`;
}
