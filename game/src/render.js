// Harbor League renderer: a rainy dockside night — cranes and container stacks above
// a floodlit, puddle-shined pitch. Everything is drawn with canvas paths; no images.
// Rain gusts slowly bend the streaks, and the quay boards carry the league's sponsors.
import { BALL, GOAL, PITCH, PLAYER, RAIN, PUDDLES, TEAMS, VIEW } from './config.js';
import { PHASE_GOAL, PHASE_OVER, PHASE_TITLE } from './world.js';
import { hash2 } from './rng.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const SKY_TOP = '#0b1526';
const SKY_BOTTOM = '#1c2f4d';
const BOARDS = ['HARBOR LEAGUE', 'TIDE DOCK CO.', 'RAIN OR SHINE', 'CRANE & CO.', 'MAKE.FUN CUP'];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrane(ctx, x, baseY, scale, flip) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(flip ? -scale : scale, scale);
  ctx.strokeStyle = '#0a0f18';
  ctx.lineWidth = 7;
  ctx.fillStyle = '#0a0f18';
  // Legs and tower.
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(-10, -118);
  ctx.moveTo(16, 0);
  ctx.lineTo(10, -118);
  ctx.moveTo(-14, -58);
  ctx.lineTo(14, -58);
  ctx.stroke();
  ctx.fillRect(-13, -126, 26, 12);
  // Jib, counter-jib, cable and hook.
  ctx.beginPath();
  ctx.moveTo(-12, -122);
  ctx.lineTo(108, -138);
  ctx.moveTo(-12, -122);
  ctx.lineTo(-52, -112);
  ctx.moveTo(0, -126);
  ctx.lineTo(0, -152);
  ctx.moveTo(0, -152);
  ctx.lineTo(72, -134);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(72, -134);
  ctx.lineTo(72, -96);
  ctx.stroke();
  ctx.strokeRect(64, -96, 16, 13);
  // Warning light.
  ctx.fillStyle = '#ff5a4e';
  ctx.beginPath();
  ctx.arc(0, -156, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawContainers(ctx, y) {
  const stacks = [
    { x: 84, h: 3, colors: ['#b8442c', '#2e6e8e', '#c98a2b'] },
    { x: 250, h: 2, colors: ['#3f7a4a', '#b8442c'] },
    { x: 880, h: 3, colors: ['#2e6e8e', '#c98a2b', '#7a4a8e'] },
    { x: 1052, h: 2, colors: ['#b8442c', '#3f7a4a'] },
  ];
  for (const stack of stacks) {
    for (let i = 0; i < stack.h; i += 1) {
      const w = 104;
      const h = 34;
      const x = stack.x;
      const top = y - (i + 1) * h;
      ctx.fillStyle = stack.colors[i % stack.colors.length];
      ctx.fillRect(x, top, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x, top, w, 5);
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 2;
      for (let rib = 1; rib < 6; rib += 1) {
        ctx.beginPath();
        ctx.moveTo(x + rib * 17, top + 3);
        ctx.lineTo(x + rib * 17, top + h - 3);
        ctx.stroke();
      }
      ctx.strokeRect(x, top, w, h);
    }
  }
}

function drawQuayBoards(ctx) {
  // Sponsor boards along the quay strip, above the pitch's top line.
  const y = PITCH.y - 13;
  const w = 218;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < BOARDS.length; i += 1) {
    const x = 66 + i * (w + 12);
    ctx.fillStyle = i % 2 === 0 ? '#101820' : '#1b2c44';
    ctx.fillRect(x, y, w, 13);
    ctx.fillStyle = i % 2 === 0 ? '#f5c518' : '#9fc2ff';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.fillText(BOARDS[i], x + w / 2, y + 7);
  }
  ctx.textAlign = 'left';
}

function drawBackdrop(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, PITCH.y);
  g.addColorStop(0, SKY_TOP);
  g.addColorStop(1, SKY_BOTTOM);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, PITCH.y + 2);
  // Distant ship funnel and hull line.
  ctx.fillStyle = '#0a0f18';
  ctx.fillRect(430, 44, 60, 30);
  ctx.fillRect(520, 62, 240, 16);
  ctx.fillStyle = '#e8b23a';
  ctx.fillRect(430, 44, 60, 6);
  drawContainers(ctx, 96);
  drawCrane(ctx, 620, 100, 1, false);
  drawCrane(ctx, 90, 104, 0.72, true);
  // Floodlight masts with cones of light.
  for (const mx of [180, 1100]) {
    ctx.strokeStyle = '#0a0f18';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(mx, 104);
    ctx.lineTo(mx, 18);
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(mx - 22, 12, 44, 10);
    const cone = ctx.createLinearGradient(0, 22, 0, PITCH.y);
    cone.addColorStop(0, 'rgba(255,233,168,0.20)');
    cone.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(mx - 22, 22);
    ctx.lineTo(mx + 22, 22);
    ctx.lineTo(mx + 150, PITCH.y);
    ctx.lineTo(mx - 150, PITCH.y);
    ctx.closePath();
    ctx.fill();
  }
  // Wet quay strip between the backdrop and the pitch.
  ctx.fillStyle = '#232a33';
  ctx.fillRect(0, PITCH.y - 14, VIEW.width, 16);
  ctx.fillStyle = 'rgba(255,233,168,0.10)';
  ctx.fillRect(0, PITCH.y - 14, VIEW.width, 3);
  drawQuayBoards(ctx);
  void time;
}

function drawPitch(ctx, world) {
  const { x, y, width, height } = PITCH;
  // Wet grass: alternating mow stripes with a glossy sheen.
  const stripes = 10;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#2c6b34' : '#2a6131';
    ctx.fillRect(x + (width / stripes) * i, y, width / stripes + 1, height);
  }
  const sheen = ctx.createLinearGradient(0, y, 0, y + height);
  sheen.addColorStop(0, 'rgba(255,255,255,0.10)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.02)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, width, height);
  // Puddles with sky reflections.
  for (const p of PUDDLES) {
    const px = x + p.x * width;
    const py = y + p.y * height;
    ctx.fillStyle = 'rgba(160,190,230,0.30)';
    ctx.beginPath();
    ctx.ellipse(px, py, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(px - p.rx * 0.3, py - 3, p.rx * 0.4, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Line markings.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, width, height);
  ctx.beginPath();
  ctx.moveTo(x + width / 2, y);
  ctx.lineTo(x + width / 2, y + height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + width / 2, y + height / 2, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(x + width / 2, y + height / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  // Boxes and penalty spots.
  for (const side of [0, 1]) {
    const bx = side === 0 ? x : x + width - 168;
    ctx.strokeRect(bx, y + height / 2 - 118, 168, 236);
    ctx.strokeRect(side === 0 ? x : x + width - 62, y + height / 2 - 62, 62, 124);
    ctx.beginPath();
    ctx.arc(side === 0 ? x + 112 : x + width - 112, y + height / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  void world;
}

function drawGoals(ctx) {
  const cy = PITCH.y + PITCH.height / 2;
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x - GOAL.depth : PITCH.x + PITCH.width;
    const gy = cy - GOAL.mouth / 2;
    ctx.fillStyle = 'rgba(230,238,248,0.16)';
    ctx.fillRect(gx, gy, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = '#f2f5fa';
    ctx.lineWidth = 4;
    ctx.strokeRect(gx, gy, GOAL.depth, GOAL.mouth);
    // Net mesh.
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(gx, gy + (GOAL.mouth / 5) * i);
      ctx.lineTo(gx + GOAL.depth, gy + (GOAL.mouth / 5) * i);
      ctx.stroke();
    }
    for (let i = 1; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(gx + (GOAL.depth / 3) * i, gy);
      ctx.lineTo(gx + (GOAL.depth / 3) * i, gy + GOAL.mouth);
      ctx.stroke();
    }
    // Posts.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(side === 0 ? PITCH.x - 4 : PITCH.x + PITCH.width, gy - 4, 5, 8);
    ctx.fillRect(side === 0 ? PITCH.x - 4 : PITCH.x + PITCH.width, gy + GOAL.mouth - 4, 5, 8);
  }
}

function drawPlayer(ctx, p, isActive, time) {
  const team = TEAMS[p.team];
  // Wet shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER.radius * 0.9, PLAYER.radius * 1.05, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  if (isActive) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - PLAYER.radius - 16);
    ctx.lineTo(p.x - 6, p.y - PLAYER.radius - 26);
    ctx.lineTo(p.x + 6, p.y - PLAYER.radius - 26);
    ctx.closePath();
    ctx.fill();
  }
  // Legs: a small run bob.
  const bob = Math.sin(time * 10 + p.index * 1.7) * (Math.hypot(p.vx, p.vy) > 20 ? 2.5 : 0);
  ctx.strokeStyle = '#101318';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(p.x - 6, p.y + 10);
  ctx.lineTo(p.x - 7, p.y + 20 + bob);
  ctx.moveTo(p.x + 6, p.y + 10);
  ctx.lineTo(p.x + 7, p.y + 20 - bob);
  ctx.stroke();
  // Body: striped for HARBOR, solid for TIDE.
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = team.primary;
  ctx.fillRect(p.x - PLAYER.radius, p.y - PLAYER.radius, PLAYER.radius * 2, PLAYER.radius * 2);
  if (team.stripe) {
    ctx.fillStyle = team.secondary;
    for (let i = -2; i <= 2; i += 1) {
      if (i % 2 === 0) ctx.fillRect(p.x + i * 8 - 4, p.y - PLAYER.radius, 8, PLAYER.radius * 2);
    }
  } else {
    ctx.fillStyle = team.secondary;
    ctx.fillRect(p.x - PLAYER.radius, p.y + 4, PLAYER.radius * 2, 6);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.stroke();
  // Head and number.
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath();
  ctx.arc(p.x, p.y - PLAYER.radius - 7, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#20242b';
  ctx.beginPath();
  ctx.arc(p.x, p.y - PLAYER.radius - 9, 8, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 1);
  if (p.keeper) {
    ctx.fillStyle = '#7dff9a';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillText('GK', p.x, p.y - PLAYER.radius - 24);
  }
  // Diving keeper leans with stretched arms.
  if (p.diveT > 0) {
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 6);
    ctx.lineTo(p.x + p.diveDx * 26, p.y - 6 + p.diveDy * 26);
    ctx.stroke();
  }
}

function drawBall(ctx, world) {
  const b = world.ball;
  // Skid trail.
  for (const t of world.trail) {
    const a = Math.max(0, 0.35 * (1 - t.t / 0.3));
    ctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, BALL.radius * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + BALL.radius * 0.85, BALL.radius, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f7f7f2';
  ctx.beginPath();
  ctx.arc(b.x, b.y, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#20242b';
  ctx.beginPath();
  ctx.arc(b.x - 3, b.y - 2, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(b.x + 5, b.y + 4, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(32,36,43,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(b.x, b.y, BALL.radius - 1, 0, Math.PI * 2);
  ctx.stroke();
  if (world.shotFlash > 0) {
    ctx.strokeStyle = `rgba(255,240,170,${(world.shotFlash / 0.18).toFixed(3)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(b.x, b.y, BALL.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawRain(ctx, time) {
  // Gusts slowly bend the streaks back and forth; the pattern stays a pure
  // function of time, so staged frames are reproducible.
  const gust = 0.16 + 0.08 * Math.sin(time * 0.35);
  ctx.strokeStyle = 'rgba(200,215,240,0.5)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < RAIN.drops; i += 1) {
    const rx = hash2(i, 7, 3) * VIEW.width;
    const speed = RAIN.fallSpeed * (0.7 + hash2(i, 11, 5) * 0.6);
    const fall = (hash2(i, 13, 9) * VIEW.height + time * speed) % (VIEW.height + 40) - 20;
    const x = rx + fall * gust * 0.12;
    ctx.beginPath();
    ctx.moveTo(x, fall);
    ctx.lineTo(x - 4, fall + 13);
    ctx.stroke();
  }
  // Splash rings where drops land on the pitch.
  ctx.strokeStyle = 'rgba(210,225,245,0.35)';
  for (let i = 0; i < 46; i += 1) {
    const sx = PITCH.x + hash2(i, 29, 2) * PITCH.width;
    const sy = PITCH.y + hash2(i, 31, 4) * PITCH.height;
    const phase = (time * 2.2 + hash2(i, 37, 6) * 6) % 1;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 3 + phase * 9, 1.6 + phase * 3.4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawSplashes(ctx, world) {
  for (const s of world.splashes) {
    const a = 1 - s.t / s.life;
    ctx.strokeStyle = `rgba(220,232,248,${(a * 0.6).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.r * (0.4 + s.t / s.life), s.r * 0.32 * (0.4 + s.t / s.life), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawScoreboard(ctx, world) {
  const w = 430;
  const h = 52;
  const x = (VIEW.width - w) / 2;
  const y = 14;
  ctx.fillStyle = 'rgba(8,12,20,0.82)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  // Team chips and names.
  for (const side of [0, 1]) {
    const team = TEAMS[side];
    const cx = side === 0 ? x + 26 : x + w - 26;
    ctx.fillStyle = team.primary;
    roundRect(ctx, cx - 20, y + 15, 40, 22, 5);
    ctx.fill();
    ctx.fillStyle = team.secondary === '#15181d' ? '#ffffff' : '#0c1220';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(team.short, cx, y + 27);
    ctx.fillStyle = '#f2f5fa';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = side === 0 ? 'left' : 'right';
    ctx.fillText(team.name, side === 0 ? x + 56 : x + w - 56, y + 27);
  }
  // Score in the middle.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${world.score[0]} – ${world.score[1]}`, VIEW.width / 2, y + 21);
  // Clock under the score.
  ctx.fillStyle = world.clock <= 15 && world.phase !== PHASE_OVER ? '#ffcf5a' : '#c8d5e8';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`⏱ ${world.clockText()}`, VIEW.width / 2, y + 42);
  ctx.textAlign = 'left';
}

function drawHintBar(ctx) {
  ctx.fillStyle = 'rgba(8,12,20,0.55)';
  roundRect(ctx, 330, VIEW.height - 34, 620, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#dbe4f0';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD / arrows move   •   Space or click shoot   •   F / E pass   •   Shift sprint   •   Enter start', 640, VIEW.height - 20);
  ctx.textAlign = 'left';
}

function drawTouchControls(ctx) {
  // D-pad, bottom left; SHOOT / PASS, bottom right. Hit-tested in input.js.
  const cy = VIEW.height - 96;
  const buttons = [
    { x: 96, y: cy - 44, label: '▲' },
    { x: 96, y: cy + 44, label: '▼' },
    { x: 52, y: cy, label: '◀' },
    { x: 140, y: cy, label: '▶' },
  ];
  for (const b of buttons) {
    ctx.fillStyle = 'rgba(8,12,20,0.5)';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.label, b.x, b.y);
  }
  for (const [i, label] of ['SHOOT', 'PASS'].entries()) {
    const bx = VIEW.width - 190 + i * 96;
    ctx.fillStyle = i === 0 ? 'rgba(245,197,24,0.85)' : 'rgba(8,12,20,0.55)';
    roundRect(ctx, bx - 42, cy - 26, 84, 52, 12);
    ctx.fill();
    ctx.fillStyle = i === 0 ? '#15181d' : '#ffffff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, bx, cy);
  }
  ctx.textAlign = 'left';
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(5,9,16,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5c518';
  ctx.font = 'bold 74px system-ui, sans-serif';
  ctx.fillText('HARBOR LEAGUE', VIEW.width / 2, 268);
  ctx.fillStyle = '#f2f5fa';
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText('4-a-side soccer on a rainy dockside pitch — first to the final whistle wins', VIEW.width / 2, 312);
  ctx.fillStyle = '#c8d5e8';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('HARBOR (yellow) vs TIDE (navy)  •  2:00 match  •  wet ball skids, rain never stops', VIEW.width / 2, 346);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO KICK OFF', VIEW.width / 2, 412);
  ctx.fillStyle = '#c8d5e8';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('WASD / arrows move  •  Space or click shoot  •  F / E pass  •  Shift sprint', VIEW.width / 2, 448);
  ctx.textAlign = 'left';
  void world;
}

function drawGoalBanner(ctx, world) {
  ctx.fillStyle = 'rgba(5,9,16,0.45)';
  ctx.fillRect(0, 250, VIEW.width, 120);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5c518';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('GOAL!', VIEW.width / 2, 318);
  const team = TEAMS[world.scorer];
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`${team.name} scores — ${world.score[0]} : ${world.score[1]}`, VIEW.width / 2, 352);
  ctx.textAlign = 'left';
}

function drawFullTime(ctx, world) {
  ctx.fillStyle = 'rgba(5,9,16,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2f5fa';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('FULL TIME', VIEW.width / 2, 252);
  const leader = world.leader();
  ctx.font = 'bold 30px system-ui, sans-serif';
  if (leader === -1) {
    ctx.fillStyle = '#ffcf5a';
    ctx.fillText(`DRAW — ${world.score[0]} : ${world.score[1]}`, VIEW.width / 2, 312);
  } else {
    ctx.fillStyle = TEAMS[leader].primary;
    ctx.fillText(`${TEAMS[leader].name} WIN — ${world.score[0]} : ${world.score[1]}`, VIEW.width / 2, 312);
  }
  ctx.fillStyle = '#c8d5e8';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('HARBOR vs TIDE  •  rainy dockside, 2:00 match', VIEW.width / 2, 350);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO PLAY AGAIN', VIEW.width / 2, 412);
  ctx.textAlign = 'left';
}

export function drawWorld(ctx, world, screen) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawBackdrop(ctx, world.time);
  drawPitch(ctx, world);
  drawGoals(ctx);
  drawSplashes(ctx, world);
  // Players, sorted so lower ones overlap higher ones.
  const players = [...world.players].sort((a, b) => a.y - b.y);
  for (const p of players) {
    drawPlayer(ctx, p, world.phase === 'play' && world.players[world.active] === p, world.time);
  }
  drawBall(ctx, world);
  drawRain(ctx, world.time);
  drawScoreboard(ctx, world);
  if (screen === SCREEN_TITLE || world.phase === PHASE_TITLE) {
    drawTitle(ctx, world);
  } else if (world.phase === PHASE_GOAL) {
    drawGoalBanner(ctx, world);
  } else if (screen === SCREEN_OVER || world.phase === PHASE_OVER) {
    drawFullTime(ctx, world);
  } else {
    drawHintBar(ctx);
    drawTouchControls(ctx);
  }
}
