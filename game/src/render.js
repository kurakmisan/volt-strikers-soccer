// VOLT STRIKERS — canvas painting: sky, crowd, striped pitch with marked areas,
// goals with nets, players with readable kits and numbers, the ball with a motion
// trail and shadow, confetti, screen shake and the GOAL! banner.
import { W, H, PITCH, GOAL, GOAL_Y, TEAMS } from './config.js';
import { clockText } from './state.js';

export function drawSky(ctx, stadium) {
  const g = ctx.createLinearGradient(0, 0, 0, 62);
  g.addColorStop(0, stadium.sky);
  g.addColorStop(1, '#1c2b1a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 62);
  // Floodlight glow at night.
  if (stadium.night) {
    ctx.fillStyle = 'rgba(255,244,180,0.10)';
    ctx.beginPath(); ctx.ellipse(180, 20, 260, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(1100, 20, 260, 34, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(stadium.name.toUpperCase() + '  ·  ' + stadium.desc.toUpperCase(), 16, 16);
}

export function drawCrowd(ctx, state, t) {
  const { stadium } = state;
  const bounce = state.crowd;
  const rows = [
    { y: 34, n: 96 }, { y: 46, n: 110 },
  ];
  ctx.save();
  for (const row of rows) {
    for (let i = 0; i < row.n; i++) {
      const x = 14 + (i / row.n) * (W - 28);
      // Deterministic pseudo-random per seat (no Math.random in render).
      const seed = (i * 2654435761 + row.y * 97) % 1000 / 1000;
      const jump = bounce > 0.55 ? Math.abs(Math.sin(t * 9 + i * 0.7)) * 7 * bounce : 0;
      const color = stadium.crowd[i % stadium.crowd.length];
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, row.y - jump, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(x - 3.4, row.y - jump + 3, 6.8, 4);
    }
  }
  // Bottom stand strip, just below the pitch.
  for (let i = 0; i < 120; i++) {
    const x = 10 + (i / 120) * (W - 20);
    const jump = bounce > 0.55 ? Math.abs(Math.sin(t * 9 + i * 0.9)) * 6 * bounce : 0;
    ctx.fillStyle = stadium.crowd[(i + 1) % stadium.crowd.length];
    ctx.beginPath();
    ctx.arc(x, 410 - jump, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawPitch(ctx, state) {
  const { stadium } = state;
  const { x, y, w, h } = PITCH;
  // Mowing stripes.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? stadium.grassA : stadium.grassB;
    ctx.fillRect(x + (w / stripes) * i, y, w / stripes + 1, h);
  }
  // Border.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // Halfway line + centre circle + spot.
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 52, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2); ctx.fill();
  // Penalty boxes, six-yard boxes, penalty spots, corner arcs.
  const boxW = 150, boxH = 190, sixW = 62, sixH = 110;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x, y + (h - boxH) / 2, boxW, boxH);
  ctx.strokeRect(x + w - boxW, y + (h - boxH) / 2, boxW, boxH);
  ctx.strokeRect(x, y + (h - sixH) / 2, sixW, sixH);
  ctx.strokeRect(x + w - sixW, y + (h - sixH) / 2, sixW, sixH);
  ctx.beginPath(); ctx.arc(x + 104, GOAL_Y, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + w - 104, GOAL_Y, 4, 0, Math.PI * 2); ctx.fill();
  // Penalty arcs.
  ctx.beginPath(); ctx.arc(x + 104, GOAL_Y, 44, -0.9, 0.9); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w - 104, GOAL_Y, 44, Math.PI - 0.9, Math.PI + 0.9); ctx.stroke();
  // Corner arcs.
  for (const [cx, cy, a0] of [[x, y, 0], [x + w, y, Math.PI / 2], [x, y + h, -Math.PI / 2], [x + w, y + h, Math.PI]]) {
    ctx.beginPath(); ctx.arc(cx, cy, 14, a0, a0 + Math.PI / 2); ctx.stroke();
  }
  drawGoal(ctx, x - GOAL.depth, GOAL_Y, -1);
  drawGoal(ctx, x + w + GOAL.depth, GOAL_Y, 1);
}

function drawGoal(ctx, gx, cy, dir) {
  // dir -1: goal on the left (net extends left), +1: right.
  const x0 = dir === -1 ? gx : gx - GOAL.depth;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillRect(x0, cy - GOAL.half, GOAL.depth, GOAL.half * 2);
  // Net mesh.
  ctx.strokeStyle = 'rgba(30,30,30,0.5)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(x0 + (GOAL.depth / 5) * i, cy - GOAL.half); ctx.lineTo(x0 + (GOAL.depth / 5) * i, cy + GOAL.half); ctx.stroke();
  }
  for (let i = 1; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(x0, cy - GOAL.half + (GOAL.half * 2 / 6) * i); ctx.lineTo(x0 + GOAL.depth, cy - GOAL.half + (GOAL.half * 2 / 6) * i); ctx.stroke();
  }
  // Posts: thick white, plus a crossbar line on the goal line.
  ctx.fillStyle = '#ffffff';
  const px = dir === -1 ? gx + GOAL.depth - 3 : gx - GOAL.depth;
  ctx.fillRect(px, cy - GOAL.half - 4, 6, 8);
  ctx.fillRect(px, cy + GOAL.half - 4, 6, 8);
  ctx.fillRect(px, cy - GOAL.half - 4, 6, GOAL.half * 2 + 8);
}

export function drawPlayers(ctx, state) {
  drawSquad(ctx, state, state.home, state.homeTeam, true);
  drawSquad(ctx, state, state.away, state.awayTeam, false);
}

function drawSquad(ctx, state, squad, team, isHome) {
  for (let i = 0; i < squad.length; i++) {
    const p = squad[i];
    const isControlled = isHome && i === state.controlled && state.screen === 'play';
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 11, 11, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    // Controlled-player ring + name tag.
    if (isControlled) {
      ctx.strokeStyle = '#ffd21f';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, 17, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffd21f';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.name.toUpperCase(), p.x, p.y - 24);
      // Stamina arc under the player.
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(p.x, p.y, 20, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
      ctx.strokeStyle = p.stamina > 35 ? '#39ff88' : '#ff5a5a';
      ctx.beginPath(); ctx.arc(p.x, p.y, 20, Math.PI * 0.15, Math.PI * (0.15 + 0.7 * (p.stamina / 100))); ctx.stroke();
    }
    // Body: shirt circle with trim ring and number.
    ctx.fillStyle = team.shirt;
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Direction tick.
    const owner = state.ball.owner;
    const hasBall = owner && ((isHome && owner.side === 'home') || (!isHome && owner.side === 'away')) && owner.index === i;
    if (hasBall) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, 15.5, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = readableText(team.shirt);
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), p.x, p.y + 0.5);
    // Dive pose for the goalkeeper.
    if (p.role === 'GK' && p.diveT > 0) {
      ctx.strokeStyle = team.trim;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - 14); ctx.stroke();
    }
  }
}

function readableText(shirt) {
  // Dark text on light shirts, white on dark shirts.
  const light = ['#ffd21f', '#39ff88', '#bfe9ff', '#f5f0e6', '#ffb703'];
  return light.includes(shirt.toLowerCase()) ? '#111111' : '#ffffff';
}

export function drawBall(ctx, state) {
  const b = state.ball;
  // Motion trail (fading white ghosts).
  for (const t of state.trails) {
    ctx.fillStyle = `rgba(255,255,255,${(t.t / 0.35) * 0.35})`;
    ctx.beginPath(); ctx.arc(t.x, t.y - t.z * 0.4, 5, 0, Math.PI * 2); ctx.fill();
  }
  const speed = Math.hypot(b.vx, b.vy);
  const drawX = b.x, drawY = b.y - b.z * 0.4;
  // Shadow shrinks as the ball rises.
  const shScale = Math.max(0.4, 1 - b.z / 160);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 7, 7 * shScale, 3 * shScale, 0, 0, Math.PI * 2); ctx.fill();
  // Ball: white with black patches, reads at speed.
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(drawX, drawY, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#111111';
  ctx.beginPath(); ctx.arc(drawX, drawY, 2.6, 0, Math.PI * 2); ctx.fill();
  if (speed > 200) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(drawX - b.vx * 0.02, drawY - b.vy * 0.02); ctx.lineTo(drawX - b.vx * 0.05, drawY - b.vy * 0.05); ctx.stroke();
  }
}

export function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

export function drawGoalBanner(ctx, state) {
  if (state.goalFlash <= 0 || !state.goalScorer) return;
  // Compact band just under the scoreboard so the pitch action stays visible.
  const alpha = Math.min(1, state.goalFlash);
  ctx.save();
  ctx.globalAlpha = alpha * 0.92;
  ctx.fillStyle = 'rgba(0,0,0,0.62)';
  ctx.fillRect(0, 50, W, 52);
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`GOAL!   ${state.goalScorer.name}  ·  ${state.goalScorer.minute}'  ·  ${state.scoreHome}–${state.scoreAway}`, W / 2, 77);
  ctx.restore();
}

export function drawChargeMeter(ctx, state) {
  if (!state.charging) return;
  const w = 220, h = 12;
  const x = W / 2 - w / 2, y = H - 64;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - 6, y - 20, w + 12, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SHOT POWER — release SPACE to shoot', W / 2, y - 8);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = state.charge > 0.75 ? '#ff5a5a' : state.charge > 0.45 ? '#ffd21f' : '#39ff88';
  ctx.fillRect(x, y, w * state.charge, h);
}
