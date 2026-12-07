// VOLT STRIKERS — HUD and screens: the broadcast scoreboard, bottom bar, stats
// panels, title/team-select screen, pause, full-time, penalty shootout, league
// table and cup bracket. All text is English.
import { W, H, TEAMS, STADIUMS, DIFFICULTIES } from './config.js';
import { clockText, medalList } from './state.js';
import { sortedTable, cupStageName } from './league.js';

function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = `rgba(8,12,20,${alpha ?? 0.82})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function button(ctx, r, label, active, sub) {
  ctx.fillStyle = active ? '#ffd21f' : 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, 7);
  ctx.fill();
  ctx.strokeStyle = active ? '#111111' : 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = active ? '#111111' : '#ffffff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 - (sub ? 7 : 0));
  if (sub) {
    ctx.fillStyle = active ? '#333333' : 'rgba(255,255,255,0.65)';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(sub, r.x + r.w / 2, r.y + r.h / 2 + 11);
  }
}

export function drawTopBar(ctx, state) {
  const bw = 620, bx = W / 2 - bw / 2, by = 4;
  panel(ctx, bx, by, bw, 40, 0.88);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // Home short + score.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`${state.homeTeam.short}  ${state.scoreHome} — ${state.scoreAway}  ${state.awayTeam.short}`, W / 2, by + 13);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffd21f';
  ctx.fillText(clockText(state), W / 2, by + 32);
  // Left: mode + stadium. Right: difficulty + half.
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.textAlign = 'left';
  const modeName = state.mode === 'quick' ? 'QUICK MATCH' : state.mode === 'league' ? `VOLT LEAGUE · R${Math.min(state.round + 1, 22)}/22` : state.mode === 'cup' ? `VOLT CUP · ${state.cup ? cupStageName(state.cup.stage) : ''}` : 'PENALTIES';
  ctx.fillText(modeName, bx + 12, by + 13);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(state.stadium.name.toUpperCase(), bx + 12, by + 31);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(state.difficulty.name.toUpperCase(), bx + bw - 12, by + 13);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(state.half === 1 ? '1ST HALF' : '2ND HALF', bx + bw - 12, by + 31);
  ctx.textAlign = 'left';
}

export function drawBottomBar(ctx, state) {
  const y = 418;
  panel(ctx, 12, y, W - 24, 52, 0.8);
  const me = state.home[state.controlled];
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(me ? `${me.name.toUpperCase()}  #${me.number}` : '', 26, y + 13);
  // Stamina bar.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(26, y + 28, 180, 9);
  ctx.fillStyle = me && me.stamina > 35 ? '#39ff88' : '#ff5a5a';
  ctx.fillRect(26, y + 28, 180 * ((me ? me.stamina : 100) / 100), 9);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('STAMINA', 212, y + 33);
  // Centre hints.
  ctx.fillStyle = '#ffffff';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD / ARROWS move   ·   SPACE hold = shoot, tap X = pass   ·   SHIFT sprint   ·   CLICK teammate = pass   ·   P pause', W / 2, y + 26);
  // Crowd meter (right).
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('CROWD', W - 26, y + 13);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(W - 206, y + 28, 180, 9);
  ctx.fillStyle = state.crowd > 0.7 ? '#ff6b6b' : '#39c0ff';
  ctx.fillRect(W - 206, y + 28, 180 * state.crowd, 9);
  ctx.textAlign = 'left';
}

export function drawStatsPanels(ctx, state) {
  const s = state.stats;
  const possTotal = Math.max(1, s.possHome + s.possAway);
  const possH = Math.round((s.possHome / possTotal) * 100);
  panel(ctx, 56, 74, 252, 148, 0.78);
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('MATCH STATS', 70, 92);
  ctx.fillStyle = '#ffffff';
  ctx.font = '13px system-ui, sans-serif';
  const rows = [
    ['Shots', s.shotsHome, s.shotsAway],
    ['Passes', s.passesHome, s.passesAway],
    ['Tackles', s.tackles, s.tacklesAway ?? '—'],
    ['Possession', possH + '%', (100 - possH) + '%'],
  ];
  rows.forEach(([label, a, b], i) => {
    ctx.fillText(label, 70, 118 + i * 22);
    ctx.textAlign = 'right';
    ctx.fillText(String(a), 240, 118 + i * 22);
    ctx.fillText(String(b), 296, 118 + i * 22);
    ctx.textAlign = 'left';
  });
  // Right panel: scorers + next fixture / table snippet.
  panel(ctx, 972, 74, 252, 148, 0.78);
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(state.mode === 'league' ? 'LEAGUE TOP 5' : 'SCORERS', 986, 92);
  ctx.fillStyle = '#ffffff';
  ctx.font = '13px system-ui, sans-serif';
  if (state.mode === 'league' && state.league) {
    sortedTable(state.league.table).slice(0, 5).forEach((t, i) => {
      const you = t.idx === state.league.userTeamIdx ? ' ★' : '';
      ctx.fillText(`${i + 1}. ${t.short}  ${t.pts} pts`, 986, 118 + i * 22);
      if (you) { ctx.fillStyle = '#ffd21f'; ctx.fillText('YOU', 1150, 118 + i * 22); ctx.fillStyle = '#ffffff'; }
    });
  } else {
    if (state.scorers.length === 0) ctx.fillText('No goals yet —', 986, 118);
    state.scorers.slice(0, 5).forEach((g, i) => {
      ctx.fillText(`${g.minute}'  ${g.name}${g.longRange ? ' (LONG RANGE!)' : ''}`, 986, 118 + i * 22);
    });
  }
}

// ---- Title screen layout (shared with input hit-testing) ----
export function titleLayout(state) {
  const modes = [
    { id: 'quick', label: 'QUICK MATCH', sub: 'One match · penalties if drawn' },
    { id: 'shootout', label: 'PENALTY SHOOTOUT', sub: '5 kicks each · beat the keeper' },
    { id: 'league', label: 'VOLT LEAGUE', sub: '12 teams · 22 rounds' },
    { id: 'cup', label: 'VOLT CUP', sub: '8 teams · knockout' },
  ];
  const modeRects = modes.map((m, i) => ({ ...m, x: 90 + i * 285, y: 128, w: 265, h: 46 }));
  const teamRects = TEAMS.map((t, i) => ({
    id: t.id, label: t.name, sub: `★ ${t.rating} · ${t.style}`,
    x: 90 + (i % 6) * 190, y: 190 + Math.floor(i / 6) * 58, w: 180, h: 50,
  }));
  const diffRects = DIFFICULTIES.map((d, i) => ({
    id: d.id, label: d.name, sub: d.label, x: 90 + i * 190, y: 322, w: 180, h: 44,
  }));
  const stadRects = STADIUMS.map((s, i) => ({
    id: s.id, label: s.name, sub: s.desc, x: 660 + i * 150, y: 322, w: 140, h: 44,
  }));
  return { modeRects, teamRects, diffRects, stadRects };
}

export function drawTitle(ctx, state, meta) {
  ctx.fillStyle = 'rgba(5,8,16,0.88)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText('VOLT STRIKERS', W / 2, 62);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('12 TEAMS  ·  4 STADIUMS  ·  3 DIFFICULTIES  ·  22-ROUND LEAGUE  ·  9 MEDALS  ·  60 NAMED PLAYERS', W / 2, 100);
  const lay = titleLayout(state);
  for (const r of lay.modeRects) button(ctx, r, r.label, state.selectedMode === r.id, r.sub);
  // button() leaves textAlign at 'center'; reset for left-aligned labels.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('PICK YOUR TEAM — CLICK A CLUB', 90, 184);
  for (const r of lay.teamRects) {
    const team = TEAMS.find((t) => t.id === r.id);
    const sel = state.selectedTeam === TEAMS.indexOf(team);
    ctx.fillStyle = sel ? '#ffd21f' : 'rgba(255,255,255,0.10)';
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 7); ctx.fill();
    ctx.strokeStyle = team.shirt; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = sel ? '#111111' : '#ffffff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(team.name, r.x + 10, r.y + 16);
    ctx.fillStyle = sel ? '#333333' : 'rgba(255,255,255,0.65)';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(r.sub, r.x + 10, r.y + 34);
    // Shirt swatch.
    ctx.fillStyle = team.shirt;
    ctx.beginPath(); ctx.arc(r.x + r.w - 18, r.y + 16, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = team.trim; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('DIFFICULTY', 90, 316);
  ctx.fillText('STADIUM', 660, 316);
  for (const r of lay.diffRects) button(ctx, r, r.label, state.selectedDifficulty === DIFFICULTIES.findIndex((d) => d.id === r.id), r.sub);
  for (const r of lay.stadRects) button(ctx, r, r.label, state.selectedStadium === STADIUMS.findIndex((s) => s.id === r.id), r.sub);
  // Records row.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const medals = medalList(meta).filter((m) => m.unlocked).length;
  ctx.fillText(`RECORDS — Played ${meta.plays} · Won ${meta.wins} · Goals ${meta.goalsFor} · Medals ${medals}/9 · Best league ${meta.bestLeague || '—'} · Best cup ${meta.bestCup || '—'}`, W / 2, 392);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Click a mode above to kick off  ·  WASD/Arrows move · SPACE shoot · X pass · SHIFT sprint · P pause · M mute', W / 2, 416);
  ctx.fillText('An original game — no real clubs, no real players, all art and sound made in code.', W / 2, 440);
  ctx.textAlign = 'left';
}

export function drawPause(ctx, state) {
  ctx.fillStyle = 'rgba(5,8,16,0.78)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText('PAUSED', W / 2, 90);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(`${state.homeTeam.name}  ${state.scoreHome} — ${state.scoreAway}  ${state.awayTeam.name}   ·   ${clockText(state)}`, W / 2, 132);
  // Lineups.
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#ffd21f';
  ctx.fillText('LINEUPS', W / 2, 168);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  state.home.forEach((p, i) => {
    ctx.textAlign = 'right';
    ctx.fillText(`#${p.number} ${p.name} (${p.role})${p.goals ? ` — ${p.goals} goal${p.goals > 1 ? 's' : ''}` : ''}`, W / 2 - 30, 192 + i * 22);
    const q = state.away[i];
    ctx.textAlign = 'left';
    ctx.fillText(`#${q.number} ${q.name} (${q.role})`, W / 2 + 30, 192 + i * 22);
  });
  ctx.textAlign = 'center';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('P / ESC resume  ·  R restart match  ·  Q quit to title', W / 2, 330);
  ctx.textAlign = 'left';
}

export function fulltimeButtons(state) {
  const btns = [{ id: 'rematch', label: 'REMATCH', x: W / 2 - 300, y: 420, w: 180, h: 40 }];
  if (state.mode === 'league' && state.league && !state.league.done) btns.push({ id: 'next', label: 'NEXT ROUND', x: W / 2 - 90, y: 420, w: 180, h: 40 });
  if (state.mode === 'cup' && state.cup && !state.cup.done) btns.push({ id: 'next', label: 'NEXT TIE', x: W / 2 - 90, y: 420, w: 180, h: 40 });
  btns.push({ id: 'title', label: 'TITLE SCREEN', x: W / 2 + 120, y: 420, w: 180, h: 40 });
  return btns;
}

export function drawFullTime(ctx, state, meta) {
  ctx.fillStyle = 'rgba(5,8,16,0.82)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 44px system-ui, sans-serif';
  const headline = state.winner === 'home' ? 'FULL TIME — YOU WIN!' : state.winner === 'away' ? 'FULL TIME — YOU LOSE' : 'FULL TIME — DRAW';
  ctx.fillText(headline, W / 2, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`${state.homeTeam.name}  ${state.scoreHome} — ${state.scoreAway}  ${state.awayTeam.name}`, W / 2, 104);
  if (state.shootout && state.shootout.over) {
    const h = state.shootout.kicksHome.filter((k) => k.scored).length;
    const a = state.shootout.kicksAway.filter((k) => k.scored).length;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = '#ffd21f';
    ctx.fillText(`PENALTIES ${h} — ${a}  ·  ${state.shootout.winner === 'home' ? 'YOU WIN THE SHOOTOUT' : 'SHOOTOUT LOST'}`, W / 2, 134);
  }
  // Scorers + stats columns.
  ctx.textAlign = 'left';
  panel(ctx, 90, 158, 380, 200, 0.8);
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('GOALS', 106, 180);
  ctx.fillStyle = '#ffffff';
  ctx.font = '13px system-ui, sans-serif';
  if (state.scorers.length === 0) ctx.fillText('No goals in this match.', 106, 206);
  state.scorers.slice(0, 7).forEach((g, i) => {
    ctx.fillText(`${g.minute}'  ${g.name} (${g.team === 'home' ? state.homeTeam.short : state.awayTeam.short})${g.longRange ? ' — LONG RANGE!' : ''}`, 106, 206 + i * 22);
  });
  panel(ctx, 490, 158, 380, 200, 0.8);
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText('MATCH STATS', 506, 180);
  ctx.fillStyle = '#ffffff';
  ctx.font = '13px system-ui, sans-serif';
  const s = state.stats;
  const possTotal = Math.max(1, s.possHome + s.possAway);
  const possH = Math.round((s.possHome / possTotal) * 100);
  const statRows = [
    ['Shots', s.shotsHome, s.shotsAway],
    ['Passes', s.passesHome, s.passesAway],
    ['Tackles won', s.tackles, s.tacklesAway ?? '—'],
    ['Possession', possH + '%', (100 - possH) + '%'],
  ];
  statRows.forEach(([label, a, b], i) => {
    ctx.fillText(label, 506, 206 + i * 24);
    ctx.textAlign = 'right';
    ctx.fillText(String(a), 760, 206 + i * 24);
    ctx.fillText(String(b), 850, 206 + i * 24);
    ctx.textAlign = 'left';
  });
  // Medals earned in THIS match (set by applyMatchToMeta; staged poses set
  // state.newMedals directly). Career medals would contradict the match
  // scoreline, so they are never shown here.
  const matchMedals = state.newMedals;
  const careerMedals = medalList(meta).filter((m) => m.unlocked);
  panel(ctx, 890, 158, 300, 200, 0.8);
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(matchMedals ? 'MEDALS THIS MATCH  ' + matchMedals.length : 'MEDALS  ' + careerMedals.length + '/9', 906, 180);
  ctx.fillStyle = '#ffffff';
  ctx.font = '13px system-ui, sans-serif';
  const shown = matchMedals ?? careerMedals.map((m) => m.name);
  if (shown.length === 0) ctx.fillText(matchMedals ? 'No medals this match.' : 'No medals yet.', 906, 206);
  shown.slice(0, 7).forEach((name, i) => ctx.fillText('★ ' + name, 906, 206 + i * 22));
  // League position line.
  if (state.mode === 'league' && state.league) {
    const pos = sortedTable(state.league.table).findIndex((t) => t.idx === state.league.userTeamIdx) + 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd21f';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`You sit ${pos}${pos === 1 ? 'st' : pos === 2 ? 'nd' : pos === 3 ? 'rd' : 'th'} in the Volt League after round ${state.league.round} of 22`, W / 2, 388);
  }
  if (state.mode === 'cup' && state.cup) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd21f';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(state.cup.done ? (state.cup.champion === state.cup.userTeamIdx ? 'YOU LIFT THE VOLT CUP!' : `${TEAMS[state.cup.champion].name} win the Volt Cup`) : `Volt Cup — ${cupStageName(state.cup.stage)} next`, W / 2, 388);
  }
  for (const b of fulltimeButtons(state)) button(ctx, b, b.label, false);
  ctx.textAlign = 'left';
}

export function drawPenaltyScreen(ctx, state) {
  // Big goal seen from the penalty spot: keeper in the middle, aim with the mouse.
  ctx.fillStyle = 'rgba(5,8,16,0.55)';
  ctx.fillRect(0, 0, W, H);
  const s = state.shootout;
  const gx = 340, gy = 110, gw = 600, gh = 210;
  // Crowd glow behind the goal.
  ctx.fillStyle = '#2f9e44';
  ctx.fillRect(gx - 40, gy - 30, gw + 80, gh + 60);
  // Goal frame + net.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(gx - 8, gy - 8, gw + 16, 10);
  ctx.fillRect(gx - 8, gy - 8, 10, gh + 8);
  ctx.fillRect(gx + gw - 2, gy - 8, 10, gh + 8);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 12; i++) { ctx.beginPath(); ctx.moveTo(gx + (gw / 12) * i, gy); ctx.lineTo(gx + (gw / 12) * i, gy + gh); ctx.stroke(); }
  for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(gx, gy + (gh / 5) * i); ctx.lineTo(gx + gw, gy + (gh / 5) * i); ctx.stroke(); }
  // Keeper.
  const kx = gx + gw / 2 + (s && s.keeperDive ? (s.keeperDive.side === 'left' ? -150 : s.keeperDive.side === 'right' ? 150 : 0) : 0);
  const ky = gy + gh - 60;
  ctx.fillStyle = state.awayTeam.shirt;
  ctx.strokeStyle = state.awayTeam.trim;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(kx, ky, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('1', kx, ky + 1);
  // Aim target (follows the mouse / keyboard aim).
  if (s && !s.result && s.turn === 'home') {
    const ax = gx + s.aimX * gw, ay = gy + s.aimY * gh;
    ctx.strokeStyle = '#ffd21f';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(ax, ay, 16, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax - 22, ay); ctx.lineTo(ax + 22, ay); ctx.moveTo(ax, ay - 22); ctx.lineTo(ax, ay + 22); ctx.stroke();
  }
  // Scoreboard of kicks.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('PENALTY SHOOTOUT', W / 2, 60);
  ctx.font = 'bold 18px system-ui, sans-serif';
  const h = s ? s.kicksHome.filter((k) => k.scored).length : 0;
  const a = s ? s.kicksAway.filter((k) => k.scored).length : 0;
  ctx.fillText(`${state.homeTeam.short}  ${h} — ${a}  ${state.awayTeam.short}`, W / 2, 92);
  // Kick dots.
  for (let i = 0; i < 5; i++) {
    const k = s ? s.kicksHome[i] : null;
    ctx.fillStyle = k ? (k.scored ? '#39ff88' : '#ff5a5a') : 'rgba(255,255,255,0.3)';
    ctx.beginPath(); ctx.arc(560 + i * 26, 400, 8, 0, Math.PI * 2); ctx.fill();
    const k2 = s ? s.kicksAway[i] : null;
    ctx.fillStyle = k2 ? (k2.scored ? '#39ff88' : '#ff5a5a') : 'rgba(255,255,255,0.3)';
    ctx.beginPath(); ctx.arc(560 + i * 26, 428, 8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('YOU', 520, 400);
  ctx.fillText('OPP', 520, 428);
  // Result / prompt line.
  ctx.font = 'bold 20px system-ui, sans-serif';
  if (s && s.result) {
    ctx.fillStyle = s.result.scored ? '#39ff88' : '#ff5a5a';
    ctx.fillText(s.result.scored ? 'GOAL!' : s.result.saved ? 'SAVED!' : 'OFF TARGET!', W / 2, 372);
  } else if (s && s.turn === 'home') {
    ctx.fillStyle = '#ffd21f';
    ctx.fillText('YOUR KICK — move the mouse, click to shoot!', W / 2, 372);
  } else if (s) {
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Opponent steps up…', W / 2, 372);
  }
  ctx.textAlign = 'left';
}

export function drawTableScreen(ctx, state) {
  ctx.fillStyle = 'rgba(5,8,16,0.85)';
  ctx.fillRect(0, 0, W, H);
  const league = state.league;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 36px system-ui, sans-serif';
  ctx.fillText(`VOLT LEAGUE — TABLE AFTER ROUND ${league.round} OF 22`, W / 2, 48);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  const rows = sortedTable(league.table);
  const x0 = 240;
  ctx.textAlign = 'left';
  ctx.fillText('#', x0, 84);
  ctx.fillText('TEAM', x0 + 40, 84);
  for (const [label, cx] of [['P', 640], ['W', 690], ['D', 740], ['L', 790], ['GF', 840], ['GA', 890], ['PTS', 950]]) {
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, 84);
  }
  ctx.textAlign = 'left';
  rows.forEach((t, i) => {
    const y = 102 + i * 25;
    const you = t.idx === league.userTeamIdx;
    if (you) { ctx.fillStyle = 'rgba(255,210,31,0.18)'; ctx.fillRect(x0 - 16, y - 18, 800, 24); }
    ctx.fillStyle = you ? '#ffd21f' : '#ffffff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(String(i + 1), x0, y);
    ctx.fillText(t.name + (you ? '  ★ YOU' : ''), x0 + 40, y);
    ctx.textAlign = 'center';
    ctx.font = '14px system-ui, sans-serif';
    for (const [v, cx] of [[t.p, 640], [t.w, 690], [t.d, 740], [t.l, 790], [t.gf, 840], [t.ga, 890], [t.pts, 950]]) ctx.fillText(String(v), cx, y);
    ctx.textAlign = 'left';
  });
  const fx = league.round < 22 ? league.rounds[league.round].find(([a, b]) => a === league.userTeamIdx || b === league.userTeamIdx) : null;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 16px system-ui, sans-serif';
  if (fx) ctx.fillText(`NEXT: ${TEAMS[fx[0]].name} vs ${TEAMS[fx[1]].name} — click PLAY NEXT ROUND`, W / 2, 404);
  else ctx.fillText('SEASON COMPLETE', W / 2, 404);
  ctx.textAlign = 'left';
}

export function tableButtons(state) {
  const league = state.league;
  const btns = [];
  if (league && league.round < 22) btns.push({ id: 'play-next', label: 'PLAY NEXT ROUND', x: W / 2 - 140, y: 460 - 40, w: 280, h: 36 });
  btns.push({ id: 'title', label: 'TITLE SCREEN', x: W / 2 + 160, y: 420, w: 170, h: 36 });
  return btns;
}

export function drawCupScreen(ctx, state) {
  ctx.fillStyle = 'rgba(5,8,16,0.85)';
  ctx.fillRect(0, 0, W, H);
  const cup = state.cup;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 36px system-ui, sans-serif';
  ctx.fillText('VOLT CUP — KNOCKOUT BRACKET', W / 2, 48);
  const stages = ['QF', 'SF', 'F'];
  stages.forEach((st, si) => {
    const x = 180 + si * 360;
    ctx.fillStyle = '#ffd21f';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(cupStageName(st).toUpperCase(), x + 130, 92);
    const results = cup.results.filter((r) => r.stage === st);
    const pairs = st === cup.stage ? cup.pairs : [];
    const show = results.length > 0 ? results : pairs.map(([a, b]) => ({ home: a, away: b, hg: null, ag: null }));
    show.forEach((r, i) => {
      const y = 120 + i * 70;
      panel(ctx, x, y, 260, 56, 0.8);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(TEAMS[r.home].short + (r.home === cup.userTeamIdx ? ' ★' : '') + (r.pens === r.home ? ' (PENS)' : ''), x + 12, y + 18);
      ctx.fillText(TEAMS[r.away].short + (r.away === cup.userTeamIdx ? ' ★' : '') + (r.pens === r.away ? ' (PENS)' : ''), x + 12, y + 42);
      ctx.textAlign = 'right';
      ctx.fillText(r.hg === null ? '–' : String(r.hg), x + 248, y + 18);
      ctx.fillText(r.ag === null ? '–' : String(r.ag), x + 248, y + 42);
      ctx.textAlign = 'center';
    });
  });
  if (cup.done) {
    ctx.fillStyle = '#ffd21f';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(cup.champion === cup.userTeamIdx ? '🏆 YOU LIFT THE VOLT CUP!' : `${TEAMS[cup.champion].name} win the Volt Cup`, W / 2, 420);
  } else {
    const pair = cup.pairs.find(([a, b]) => a === cup.userTeamIdx || b === cup.userTeamIdx);
    ctx.fillStyle = '#ffd21f';
    ctx.font = 'bold 16px system-ui, sans-serif';
    if (pair) ctx.fillText(`NEXT TIE: ${TEAMS[pair[0]].name} vs ${TEAMS[pair[1]].name} — click PLAY NEXT TIE`, W / 2, 420);
  }
  ctx.textAlign = 'left';
}

export function drawToast(ctx, state) {
  if (state.messageT <= 0 || !state.message) return;
  ctx.fillStyle = 'rgba(8,12,20,0.9)';
  const w = 560;
  ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 60, w, 34, 8); ctx.fill();
  ctx.fillStyle = '#ffd21f';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(state.message, W / 2, 78);
  ctx.textAlign = 'left';
}
