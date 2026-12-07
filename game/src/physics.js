// VOLT STRIKERS — ball and player physics: movement, friction, shots, passes,
// tackles, goal detection. Pure functions over the match state.
import { PITCH, GOAL, GOAL_Y } from './config.js';

export const BALL_R = 8;
export const PLAYER_R = 13;

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
export function angleTo(ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax); }

// Move a player toward a target point, capped at speed, with stamina cost for sprint.
export function movePlayerToward(p, tx, ty, speed, dt, sprint) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) return;
  const sp = speed * (sprint ? 1.55 : 1) * dt;
  const step = Math.min(d, sp);
  p.x += (dx / d) * step;
  p.y += (dy / d) * step;
  if (sprint) p.stamina = Math.max(0, p.stamina - 14 * dt);
  else p.stamina = Math.min(100, p.stamina + 5 * dt);
  p.x = clamp(p.x, PITCH.x + 8, PITCH.x + PITCH.w - 8);
  p.y = clamp(p.y, PITCH.y + 8, PITCH.y + PITCH.h - 8);
}

// Direct velocity movement (controlled player): input vector, sprint drains stamina.
export function movePlayerDirect(p, ix, iy, speed, dt, sprint) {
  const len = Math.hypot(ix, iy);
  if (len < 0.01) { p.stamina = Math.min(100, p.stamina + 6 * dt); return; }
  const sp = speed * (sprint && p.stamina > 1 ? 1.55 : 1) * dt;
  p.x = clamp(p.x + (ix / len) * sp, PITCH.x + 8, PITCH.x + PITCH.w - 8);
  p.y = clamp(p.y + (iy / len) * sp, PITCH.y + 8, PITCH.y + PITCH.h - 8);
  if (sprint && p.stamina > 1) p.stamina = Math.max(0, p.stamina - 14 * dt);
  else p.stamina = Math.min(100, p.stamina + 3 * dt);
}

// Ball step: friction, height (z) gravity, wall bounces, goal-mouth openings.
export function stepBall(ball, dt) {
  if (ball.kickLockT > 0) ball.kickLockT -= dt;
  if (ball.parryCd > 0) ball.parryCd -= dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  if (ball.z > 0) ball.vz -= 900 * dt; else { ball.z = 0; if (ball.vz < 0) ball.vz = 0; }
  const fr = Math.pow(0.35, dt); // rolling friction
  ball.vx *= fr; ball.vy *= fr;
  if (Math.abs(ball.vx) < 4) ball.vx = 0;
  if (Math.abs(ball.vy) < 4) ball.vy = 0;
  const inMouth = Math.abs(ball.y - GOAL_Y) < GOAL.half;
  // Top / bottom walls always bounce.
  if (ball.y < PITCH.y + BALL_R) { ball.y = PITCH.y + BALL_R; ball.vy = Math.abs(ball.vy) * 0.6; }
  if (ball.y > PITCH.y + PITCH.h - BALL_R) { ball.y = PITCH.y + PITCH.h - BALL_R; ball.vy = -Math.abs(ball.vy) * 0.6; }
  // Left / right walls bounce unless inside a goal mouth (ball enters the net).
  if (ball.x < PITCH.x + BALL_R) {
    if (inMouth && ball.vx < 0) { /* into the left net: handled by goal check */ }
    else { ball.x = PITCH.x + BALL_R; ball.vx = Math.abs(ball.vx) * 0.6; }
  }
  if (ball.x > PITCH.x + PITCH.w - BALL_R) {
    if (inMouth && ball.vx > 0) { /* into the right net */ }
    else { ball.x = PITCH.x + PITCH.w - BALL_R; ball.vx = -Math.abs(ball.vx) * 0.6; }
  }
  // Net backstop: stop the ball shortly inside the net.
  if (ball.x < PITCH.x - GOAL.depth) { ball.x = PITCH.x - GOAL.depth; ball.vx = 0; }
  if (ball.x > PITCH.x + PITCH.w + GOAL.depth) { ball.x = PITCH.x + PITCH.w + GOAL.depth; ball.vx = 0; }
}

// Goal check: ball crossed a goal line inside the mouth.
export function checkGoal(ball) {
  if (Math.abs(ball.y - GOAL_Y) >= GOAL.half) return null;
  if (ball.x <= PITCH.x - 2) return 'away'; // home defends left: away scores
  if (ball.x >= PITCH.x + PITCH.w + 2) return 'home';
  return null;
}

// Kick the ball from a player toward a target with speed and optional lift (z).
// The kicker cannot re-trap their own kick for a short grace window (kickLockT):
// without it the ball is caught again on the very next frame and no pass or
// shot ever leaves the kicker's feet.
export function kickBall(ball, fromX, fromY, tx, ty, power, lift, err, kicker) {
  const a = angleTo(fromX, fromY, tx, ty) + (err || 0);
  const sp = power;
  ball.vx = Math.cos(a) * sp;
  ball.vy = Math.sin(a) * sp;
  ball.vz = lift || 0;
  ball.owner = null;
  if (kicker) ball.lastTouch = kicker;
  ball.lastKicker = kicker || null;
  ball.kickLockT = 0.4;
}

// Pass: lead the receiver a little along their movement.
export function passBall(ball, from, target, power, kicker) {
  const leadX = target.x + (target.vx || 0) * 0.12;
  const leadY = target.y + (target.vy || 0) * 0.12;
  kickBall(ball, from.x, from.y, leadX, leadY, power, 0, 0, kicker);
}

// Shoot at the opponent goal: aim at a corner with error, ball rises.
export function shootBall(ball, from, goalX, power, err, kicker) {
  const corner = GOAL_Y + (Math.random() < 0.5 ? -1 : 1) * (GOAL.half - 12);
  kickBall(ball, from.x, from.y, goalX, corner + (err ? (Math.random() - 0.5) * err : 0), power, 140 + power * 0.18, 0, kicker);
}

// Nearest player of a squad to a point.
export function nearestPlayer(squad, x, y) {
  let best = null, bd = Infinity;
  squad.forEach((p, i) => {
    const d = dist(p.x, p.y, x, y);
    if (d < bd) { bd = d; best = i; }
  });
  return { index: best, dist: bd };
}

// Ball control: if the ball is low and close to a player, it sticks to them (dribble).
// Owner is { side: 'home' | 'away', index } or null. The kicker cannot re-trap
// their own kick while the grace window runs; goalkeepers reach a little further.
export function tryControl(ball, player, teamSide, index) {
  if (ball.z > 14) return false;
  if (ball.owner) return false;
  if (ball.kickLockT > 0 && ball.lastKicker && ball.lastKicker.side === teamSide && ball.lastKicker.index === index) return false;
  const reach = PLAYER_R + BALL_R + (player.role === 'GK' ? 10 : 4);
  if (dist(player.x, player.y, ball.x, ball.y) < reach) {
    ball.owner = { side: teamSide, index };
    ball.lastTouch = { side: teamSide, index };
    ball.vx = 0; ball.vy = 0; ball.vz = 0;
    return true;
  }
  return false;
}

// Dribbled ball follows its owner slightly ahead of them.
export function dribbleBall(ball, owner) {
  if (!owner) return;
  ball.x = owner.x + 6;
  ball.y = owner.y + 2;
  ball.z = 0;
}

// Separate overlapping players (soft push-apart).
export function separatePlayers(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const min = PLAYER_R * 2 - 2;
  if (d > 0.01 && d < min) {
    const push = (min - d) / 2;
    const nx = dx / d, ny = dy / d;
    a.x -= nx * push; a.y -= ny * push;
    b.x += nx * push; b.y += ny * push;
  }
}
