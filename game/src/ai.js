// VOLT STRIKERS — AI: teammates hold shape and support, opponents press and
// attack, goalkeepers guard the line and dive. Difficulty scales speed, error,
// reaction and pressing through the difficulty table.
import { PITCH, GOAL, GOAL_Y } from './config.js';
import { clamp, dist, movePlayerToward, nearestPlayer, passBall, shootBall, PLAYER_R } from './physics.js';

const HOME_GOAL_X = PITCH.x;
const AWAY_GOAL_X = PITCH.x + PITCH.w;

// Where a squad member should stand when their team does NOT have the ball.
function defensiveSpot(p, ball, attackRight) {
  const dir = attackRight ? 1 : -1;
  const shift = clamp((ball.x - (PITCH.x + PITCH.w / 2)) / (PITCH.w / 2), -1, 1) * 90;
  return { x: clamp(p.homeX + shift * 0.7, PITCH.x + 16, PITCH.x + PITCH.w - 16), y: p.homeY };
}

// Where a squad member should stand when their team HAS the ball (support runs).
function attackingSpot(p, ball, attackRight) {
  const dir = attackRight ? 1 : -1;
  const shift = clamp((ball.x - (PITCH.x + PITCH.w / 2)) / (PITCH.x / 2), -1, 1);
  return {
    x: clamp(p.homeX + dir * 60 + shift * 40, PITCH.x + 16, PITCH.x + PITCH.w - 16),
    y: clamp(p.homeY + (ball.y - p.homeY) * 0.15, PITCH.y + 16, PITCH.y + PITCH.h - 16),
  };
}

// Goalkeeper: hug the goal line, track the ball's y, dive at close shots.
export function updateGoalkeeper(state, gk, ownGoalX, dt) {
  const ball = state.ball;
  const gx = ownGoalX === HOME_GOAL_X ? HOME_GOAL_X + 14 : AWAY_GOAL_X - 14;
  const ballThreat = dist(ball.x, ball.y, ownGoalX, GOAL_Y);
  const speed = Math.hypot(ball.vx, ball.vy);
  if (gk.diveT > 0) {
    gk.diveT -= dt;
    movePlayerToward(gk, gk.diveX, gk.diveY, 520, dt, false);
    return;
  }
  if (speed > 420 && ballThreat < 320 && ball.z < 30) {
    // A hard shot is coming: dive toward where the ball will cross the line.
    const t = Math.abs((ownGoalX - ball.x) / (ball.vx || 1));
    const crossY = clamp(ball.y + ball.vy * t, GOAL_Y - GOAL.half + 8, GOAL_Y + GOAL.half - 8);
    gk.diveX = gx; gk.diveY = crossY;
    gk.diveT = 0.45;
    return;
  }
  const targetY = clamp(ball.y, GOAL_Y - GOAL.half + 10, GOAL_Y + GOAL.half - 10);
  movePlayerToward(gk, gx, targetY, 200, dt, false);
}

// Teammate AI (home squad, not the controlled player): support, chase loose balls.
export function updateTeammateAI(state, dt) {
  const { home, ball } = state;
  const owner = ball.owner;
  const weHaveIt = owner && owner.side === 'home';
  const loose = !owner && ball.z < 14;
  home.forEach((p, i) => {
    if (i === state.controlled) return;
    if (p.role === 'GK') { updateGoalkeeper(state, p, HOME_GOAL_X, dt); return; }
    if (weHaveIt && owner.index === i) return; // dribbling handled by owner movement
    if (loose) {
      const n = nearestPlayer(home, ball.x, ball.y);
      if (n.index === i && n.dist < 260) { movePlayerToward(p, ball.x, ball.y, p.speed * 100, dt, false); return; }
    }
    const spot = weHaveIt ? attackingSpot(p, ball, true) : defensiveSpot(p, ball, true);
    movePlayerToward(p, spot.x, spot.y, p.speed * 78, dt, false);
  });
}

// Opponent AI (away squad): press the carrier, chase loose balls, attack with the ball.
export function updateOpponentAI(state, dt) {
  const { away, ball, difficulty } = state;
  const owner = ball.owner;
  const theyHaveIt = owner && owner.side === 'away';
  const weHaveIt = owner && owner.side === 'home';
  const loose = !owner && ball.z < 14;
  const pressCount = difficulty.press > 0.7 ? 2 : 1;
  let pressed = 0;
  away.forEach((p, i) => {
    if (p.role === 'GK') { updateGoalkeeper(state, p, AWAY_GOAL_X, dt); return; }
    if (theyHaveIt && owner.index === i) {
      attackWithBall(state, p, dt);
      return;
    }
    if (weHaveIt && pressed < pressCount) {
      const carrier = state.home[state.controlled];
      if (carrier && dist(p.x, p.y, carrier.x, carrier.y) < 420) {
        pressed++;
        movePlayerToward(p, carrier.x, carrier.y, p.speed * 100 * difficulty.speed, dt, true);
        return;
      }
    }
    if (loose) {
      const n = nearestPlayer(away, ball.x, ball.y);
      if (n.index === i && n.dist < 300) { movePlayerToward(p, ball.x, ball.y, p.speed * 100 * difficulty.speed, dt, false); return; }
    }
    const spot = theyHaveIt ? attackingSpot(p, ball, false) : defensiveSpot(p, ball, false);
    movePlayerToward(p, spot.x, spot.y, p.speed * 78 * difficulty.speed, dt, false);
  });
}

// Away player with the ball: dribble upfield, pass when pressed, shoot in range.
function attackWithBall(state, p, dt) {
  const { ball, difficulty } = state;
  const goalX = HOME_GOAL_X;
  const dGoal = dist(p.x, p.y, goalX, GOAL_Y);
  const presser = nearestPlayer(state.home, p.x, p.y);
  const pressDist = presser.dist;
  // Shoot when close enough (range grows with difficulty).
  const shootRange = 300 * difficulty.shotPower;
  if (dGoal < shootRange && Math.random() < dt * difficulty.reaction * 2.2) {
    shootBall(ball, p, goalX, 520 * difficulty.shotPower, difficulty.error * 2.4);
    state.stats.shotsAway++;
    state.events.unshift(`${p.name} shoots!`);
    return;
  }
  // Pass when a defender is breathing down their neck.
  if (pressDist < 46 && Math.random() < dt * difficulty.reaction * 3) {
    const mates = state.away.filter((m, i) => i !== state.away.indexOf(p) && m.role !== 'GK');
    const target = mates[Math.floor(Math.random() * mates.length)];
    passBall(ball, p, target, 460);
    state.stats.passesAway++;
    return;
  }
  // Dribble toward goal, drifting away from the nearest defender.
  let tx = p.x - 130 * dt * 60 * 0.01 - 40;
  let ty = p.y;
  if (presser.dist < 120) {
    const def = state.home[presser.index];
    ty += (p.y > def.y ? 1 : -1) * 60;
  }
  movePlayerToward(p, clamp(tx, PITCH.x + 20, PITCH.x + PITCH.w - 20), clamp(ty, PITCH.y + 20, PITCH.y + PITCH.h - 20), p.speed * 95 * difficulty.speed, dt, false);
}

// Tackle: an opponent close to the carrier can win the ball (chance scales with difficulty).
export function tryTackles(state, dt) {
  const { ball } = state;
  if (!ball.owner || ball.owner.side !== 'home') return;
  const carrier = state.home[ball.owner.index];
  for (let i = 0; i < state.away.length; i++) {
    const def = state.away[i];
    if (def.role === 'GK') continue;
    if (dist(def.x, def.y, carrier.x, carrier.y) < PLAYER_R * 2 + 2) {
      const chance = state.difficulty.press * 0.9 * dt;
      if (Math.random() < chance) {
        ball.owner = { side: 'away', index: i };
        state.stats.tackles++;
        state.events.unshift(`${def.name} wins the ball!`);
        if (state.controlled === ball.owner.index) { /* control switches below */ }
        // Switch control to the nearest home player to the ball.
        const n = nearestPlayer(state.home, ball.x, ball.y);
        state.controlled = n.index;
        return;
      }
    }
  }
}

// Penalty shootout keeper dive: picks a side with a difficulty-based save chance.
export function penaltyKeeperDive(difficulty) {
  const saveChance = difficulty.id === 'rookie' ? 0.22 : difficulty.id === 'pro' ? 0.34 : 0.48;
  const dives = ['left', 'center', 'right'];
  return { side: dives[Math.floor(Math.random() * 3)], saves: Math.random() < saveChance };
}
