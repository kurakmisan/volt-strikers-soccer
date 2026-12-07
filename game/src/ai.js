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
// A keeper who catches the ball distributes it upfield after a beat.
export function updateGoalkeeper(state, gk, ownGoalX, dt, side, index) {
  const ball = state.ball;
  const gx = ownGoalX === HOME_GOAL_X ? HOME_GOAL_X + 14 : AWAY_GOAL_X - 14;
  const ballThreat = dist(ball.x, ball.y, ownGoalX, GOAL_Y);
  const speed = Math.hypot(ball.vx, ball.vy);
  // Distribution: never hold the ball forever.
  if (ball.owner && ball.owner.side === side && ball.owner.index === index && state.ballHoldT > 1.2) {
    const squad = side === 'home' ? state.home : state.away;
    const mates = squad.filter((m, i) => i !== index && m.role !== 'GK');
    const target = mates[Math.floor(Math.random() * mates.length)];
    passBall(ball, gk, target, 430, { side, index });
    state.events.unshift(`${gk.name} distributes the ball`);
    return;
  }
  if (gk.diveT > 0) {
    gk.diveT -= dt;
    movePlayerToward(gk, gk.diveX, gk.diveY, 440, dt, false);
    return;
  }
  gk.diveCd = Math.max(0, (gk.diveCd || 0) - dt);
  if (speed > 420 && ballThreat < 320 && ball.z < 30 && gk.diveCd <= 0 && Math.random() < 0.92) {
    // A hard shot is coming: dive toward where the ball will cross the line —
    // but the read is imperfect, so some shots beat the keeper.
    const t = Math.abs((ownGoalX - ball.x) / (ball.vx || 1));
    const crossY = clamp(ball.y + ball.vy * t + (Math.random() - 0.5) * 90, GOAL_Y - GOAL.half + 8, GOAL_Y + GOAL.half - 8);
    gk.diveX = gx; gk.diveY = crossY;
    gk.diveT = 0.45;
    gk.diveCd = 0.9;
    return;
  }
  const targetY = clamp(ball.y, GOAL_Y - GOAL.half + 10, GOAL_Y + GOAL.half - 10);
  movePlayerToward(gk, gx, targetY, 200, dt, false);
  // Parry: a hard, rising shot can only be stopped by a deflection, not a catch.
  // If the keeper is on the ball's line when it arrives, they get a chance to palm it away.
  if (speed > 300 && ballThreat < 220 && ball.z < 45 && (ball.parryCd || 0) <= 0 && dist(gk.x, gk.y, ball.x, ball.y) < 30) {
    if (Math.random() < 0.65) {
      ball.vx = -ball.vx * 0.45;
      ball.vy = (Math.random() - 0.5) * 180;
      ball.vz = 140;
      ball.parryCd = 1.0;
      gk.diveT = 0;
      state.stats.saves++;
      state.events.unshift(`${gk.name} saves it!`);
    }
  }
}

// Teammate AI (home squad, not the controlled player): support, chase loose balls.
export function updateTeammateAI(state, dt) {
  const { home, ball } = state;
  const owner = ball.owner;
  const weHaveIt = owner && owner.side === 'home';
  const loose = !owner && ball.z < 14;
  // Goal-line cover: when the opponents carry the ball into our box, the nearest
  // defender (not the controlled player) rushes back to guard the line.
  let coverIndex = -1;
  if (owner && owner.side === 'away' && ball.x < PITCH.x + 200) {
    let bd = Infinity;
    home.forEach((p, i) => {
      if (i === state.controlled || p.role === 'GK') return;
      const d = dist(p.x, p.y, PITCH.x + 34, ball.y);
      if (d < bd) { bd = d; coverIndex = i; }
    });
  }
  home.forEach((p, i) => {
    if (i === state.controlled) return;
    if (p.role === 'GK') { updateGoalkeeper(state, p, HOME_GOAL_X, dt, 'home', i); return; }
    if (i === coverIndex) { movePlayerToward(p, PITCH.x + 34, clamp(ball.y, PITCH.y + 16, PITCH.y + PITCH.h - 16), p.speed * 105, dt, true); return; }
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
    if (p.role === 'GK') { updateGoalkeeper(state, p, AWAY_GOAL_X, dt, 'away', i); return; }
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
  const myIndex = state.away.indexOf(p);
  p.shotCd = Math.max(0, (p.shotCd || 0) - dt);
  // Shoot when close enough (range grows with difficulty), then wait before the next.
  const shootRange = 240 * difficulty.shotPower;
  if (dGoal < shootRange && p.shotCd <= 0 && Math.random() < dt * difficulty.reaction * 1.1) {
    shootBall(ball, p, goalX, 560 * difficulty.shotPower, difficulty.error * 2.4, { side: 'away', index: myIndex });
    p.shotCd = 3.5;
    state.stats.shotsAway++;
    state.events.unshift(`${p.name} shoots!`);
    return;
  }
  // Pass when a defender is breathing down their neck.
  if (pressDist < 46 && Math.random() < dt * difficulty.reaction * 3) {
    const mates = state.away.filter((m, i) => i !== myIndex && m.role !== 'GK');
    const target = mates[Math.floor(Math.random() * mates.length)];
    passBall(ball, p, target, 460, { side: 'away', index: myIndex });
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

// Tackle: a defender close to the carrier can win the ball (chance scales with
// difficulty), and the controlled player can win it back the same way. A carrier
// who just received the ball cannot be tackled for half a second, so the ball
// does not ping-pong between the same two players.
export function tryTackles(state, dt) {
  const { ball } = state;
  if (!ball.owner || state.ballHoldT < 0.5) return;
  if (ball.owner.side === 'home') {
    const carrier = state.home[ball.owner.index];
    for (let i = 0; i < state.away.length; i++) {
      const def = state.away[i];
      if (def.role === 'GK') continue;
      if (dist(def.x, def.y, carrier.x, carrier.y) < PLAYER_R * 2 + 2) {
        const chance = state.difficulty.press * 0.9 * dt;
        if (Math.random() < chance) {
          ball.owner = { side: 'away', index: i };
          state.stats.tacklesAway++;
          state.events.unshift(`${def.name} wins the ball!`);
          const n = nearestPlayer(state.home, ball.x, ball.y);
          state.controlled = n.index;
          return;
        }
      }
    }
    return;
  }
  // Away carrier: the controlled home player tackles.
  const carrier = state.away[ball.owner.index];
  const me = state.home[state.controlled];
  if (me && dist(me.x, me.y, carrier.x, carrier.y) < PLAYER_R * 2 + 2) {
    if (Math.random() < 1.1 * dt) {
      ball.owner = { side: 'home', index: state.controlled };
      state.stats.tackles++;
      state.events.unshift(`${me.name} wins it back!`);
    }
  }
}

// Penalty shootout keeper dive: picks a side with a difficulty-based save chance.
export function penaltyKeeperDive(difficulty) {
  const saveChance = difficulty.id === 'rookie' ? 0.22 : difficulty.id === 'pro' ? 0.34 : 0.48;
  const dives = ['left', 'center', 'right'];
  return { side: dives[Math.floor(Math.random() * 3)], saves: Math.random() < saveChance };
}
