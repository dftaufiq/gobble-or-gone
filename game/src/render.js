// render.js — all drawing for Gobble or Gone: rooms, props, Pippa, the
// hunters and their vision cones, the side panel, HUD, and every screen.

import { ARENA, PANEL, TOP_BAR_H, FEATS } from './config.js';

const CREAM = '#fff3d6', INK = '#3a2410', GOLD = '#ffb703', RUST = '#c1440e';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function label(ctx, text, x, y, size, color, align = 'center', bold = true) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? '800' : '600'} ${size}px Verdana, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}
function pill(ctx, text, x, y, w, bg, fg, size = 13) {
  ctx.fillStyle = bg; rr(ctx, x, y, w, 24, 12); ctx.fill();
  label(ctx, text, x + w / 2, y + 13, size, fg);
}

export class Renderer {
  constructor(ctx) { this.ctx = ctx; }

  drawGame(g) {
    const ctx = this.ctx;
    this.drawTopBar(g);
    this.drawRoom(g);
    this.drawPanel(g);
    for (const f of g.floaters) {
      ctx.globalAlpha = Math.min(1, f.life);
      label(ctx, f.text, ARENA.x + f.x, ARENA.y + f.y - (1.2 - f.life) * 30, f.size || 22, f.color);
      ctx.globalAlpha = 1;
    }
    if (g.banner) {
      const w = 420;
      ctx.fillStyle = g.banner.color; rr(ctx, ARENA.x + ARENA.w / 2 - w / 2, ARENA.y + 14, w, 46, 14); ctx.fill();
      ctx.strokeStyle = CREAM; ctx.lineWidth = 3; rr(ctx, ARENA.x + ARENA.w / 2 - w / 2, ARENA.y + 14, w, 46, 14); ctx.stroke();
      label(ctx, g.banner.text, ARENA.x + ARENA.w / 2, ARENA.y + 38, 24, '#fff');
    }
  }

  drawTopBar(g) {
    const ctx = this.ctx;
    ctx.fillStyle = '#5b2d12'; ctx.fillRect(0, 0, 1280, TOP_BAR_H);
    ctx.fillStyle = GOLD; ctx.fillRect(0, TOP_BAR_H - 4, 1280, 4);
    label(ctx, 'GOBBLE OR GONE!', 16, 20, 21, GOLD, 'left');
    label(ctx, g.room.name, 16, 42, 13, CREAM, 'left', false);
    label(ctx, `SCORE ${g.score}`, 400, 30, 24, '#fff');
    label(ctx, `🌽 CORN ${g.cornGot}/${g.room.corns.length}`, 640, 30, 20, g.cornGot >= 3 ? '#8be04e' : CREAM);
    label(ctx, `⏱ ${g.timeText()}`, 830, 30, 20, CREAM);
    label(ctx, `DIST ${Math.floor(g.distance)}m`, 990, 30, 18, CREAM);
    // lives hearts
    for (let i = 0; i < 3; i++) {
      label(ctx, i < g.lives ? '❤️' : '🖤', 1150 + i * 40, 30, 24, '#fff');
    }
  }

  drawRoom(g) {
    const ctx = this.ctx, room = g.room;
    ctx.save();
    ctx.translate(ARENA.x, ARENA.y);
    // ground with checker mow stripes + scattered leaves
    ctx.fillStyle = room.ground; ctx.fillRect(0, 0, ARENA.w, ARENA.h);
    ctx.fillStyle = room.groundDark;
    for (let i = 0; i < 8; i++) if (i % 2 === 0) ctx.fillRect(i * 114, 0, 57, ARENA.h);
    ctx.fillStyle = room.path;
    ctx.fillRect(0, 286, ARENA.w, 60);
    ctx.fillRect(420, 0, 60, ARENA.h);
    g.leaves.forEach((l, i) => {
      ctx.fillStyle = ['#d96f26', '#b3402a', '#e9c46a'][i % 3];
      ctx.beginPath(); ctx.ellipse(l.x, l.y, 7, 4, l.rot, 0, Math.PI * 2); ctx.fill();
    });
    // hay / flour hiding spots
    for (const h of room.hays) {
      ctx.fillStyle = '#e9c46a'; rr(ctx, h.x, h.y, h.w, h.h, 12); ctx.fill();
      ctx.strokeStyle = '#b98a2e'; ctx.lineWidth = 3;
      for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(h.x + 6, h.y + i * 14); ctx.lineTo(h.x + h.w - 6, h.y + i * 14); ctx.stroke(); }
      label(ctx, h.label, h.x + h.w / 2, h.y + h.h + 12, 11, INK);
    }
    // walls & props
    for (const w of room.walls) this.drawWall(w);
    for (const p of room.props) this.drawProp(p);
    // gate
    const gate = room.gate, open = g.cornGot >= room.corns.length;
    ctx.fillStyle = open ? '#8be04e' : '#7a4c2a'; rr(ctx, gate.x, gate.y, gate.w, gate.h, 8); ctx.fill();
    ctx.strokeStyle = open ? '#eaffea' : GOLD; ctx.lineWidth = 4; rr(ctx, gate.x, gate.y, gate.w, gate.h, 8); ctx.stroke();
    label(ctx, open ? 'OPEN!' : '🔒', gate.x + gate.w / 2, gate.y + gate.h / 2, open ? 13 : 20, '#fff');
    label(ctx, 'EXIT', gate.x + gate.w / 2, gate.y - 14, 12, INK);
    // hazards
    for (const hz of g.hazards) this.drawHazard(hz, g.time);
    // pickups
    for (const c of g.corns) if (!c.taken) this.drawCorn(c.x, c.y, g.time);
    for (const f of g.feathers) if (!f.taken) this.drawFeather(f.x, f.y, g.time);
    if (g.hat && !g.hat.taken) this.drawHat(g.hat.x, g.hat.y);
    // vision cones under the actors
    for (const h of g.hunters) this.drawCone(h);
    for (const h of g.hunters) this.drawHunter(h, g.time);
    this.drawTurkey(g.turkey, g.time, g);
    ctx.restore();
    ctx.strokeStyle = '#5b2d12'; ctx.lineWidth = 4; ctx.strokeRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  }

  drawWall(w) {
    const ctx = this.ctx;
    if (w.kind === 'counter') {
      ctx.fillStyle = '#6d4c2f'; rr(ctx, w.x, w.y, w.w, w.h, 6); ctx.fill();
      ctx.fillStyle = '#96684a'; ctx.fillRect(w.x, w.y, w.w, 12);
      ctx.fillStyle = '#e8dcc8'; ctx.fillRect(w.x + 6, w.y + 18, w.w - 12, 4);
    } else if (w.kind === 'crate') {
      ctx.fillStyle = '#a9713a'; rr(ctx, w.x, w.y, w.w, w.h, 6); ctx.fill();
      ctx.strokeStyle = '#7a4c2a'; ctx.lineWidth = 4; rr(ctx, w.x + 4, w.y + 4, w.w - 8, w.h - 8, 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w.x, w.y); ctx.lineTo(w.x + w.w, w.y + w.h); ctx.moveTo(w.x + w.w, w.y); ctx.lineTo(w.x, w.y + w.h); ctx.stroke();
    } else {
      ctx.fillStyle = '#8a5a2a'; rr(ctx, w.x, w.y, w.w, w.h, 6); ctx.fill();
      ctx.fillStyle = '#a9713a';
      const n = Math.max(2, Math.floor(Math.max(w.w, w.h) / 26));
      for (let i = 0; i < n; i++) {
        if (w.w >= w.h) ctx.fillRect(w.x + 6 + i * (w.w - 12) / n, w.y - 6, 8, w.h + 12);
        else ctx.fillRect(w.x - 6, w.y + 6 + i * (w.h - 12) / n, w.w + 12, 8);
      }
    }
  }

  drawProp(p) {
    const ctx = this.ctx;
    if (p.kind === 'pumpkin') {
      ctx.fillStyle = '#e07b24'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 22, 17, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#b85c14'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 10, 16, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#5d7a2a'; ctx.fillRect(p.x - 3, p.y - 24, 6, 9);
    } else if (p.kind === 'tree') {
      ctx.fillStyle = '#7a4c2a'; ctx.fillRect(p.x - 6, p.y + 8, 12, 26);
      ctx.fillStyle = '#c1440e'; ctx.beginPath(); ctx.arc(p.x, p.y, 30, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e07b24'; ctx.beginPath(); ctx.arc(p.x - 12, p.y - 10, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(p.x + 14, p.y + 4, 13, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'cart') {
      ctx.fillStyle = '#8a5a2a'; rr(ctx, p.x - 34, p.y - 16, 68, 32, 6); ctx.fill();
      ctx.fillStyle = '#e9c46a'; ctx.fillRect(p.x - 28, p.y - 26, 56, 14);
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(p.x - 20, p.y + 20, 9, 0, Math.PI * 2); ctx.arc(p.x + 20, p.y + 20, 9, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'barrel') {
      ctx.fillStyle = '#96684a'; rr(ctx, p.x - 18, p.y - 22, 36, 44, 8); ctx.fill();
      ctx.strokeStyle = '#5b2d12'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(p.x - 18, p.y - 8); ctx.lineTo(p.x + 18, p.y - 8); ctx.moveTo(p.x - 18, p.y + 8); ctx.lineTo(p.x + 18, p.y + 8); ctx.stroke();
    } else if (p.kind === 'pitchfork') {
      ctx.strokeStyle = '#7a4c2a'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 26); ctx.lineTo(p.x, p.y + 26); ctx.stroke();
      ctx.strokeStyle = '#c9ced6'; ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(p.x + i * 8, p.y - 26); ctx.lineTo(p.x + i * 8, p.y - 40); ctx.stroke(); }
    } else if (p.kind === 'oven') {
      ctx.fillStyle = '#4a4a52'; rr(ctx, p.x, p.y, p.w, p.h, 8); ctx.fill();
      const glow = 0.65 + Math.sin(this.ctxTime * 5) * 0.2;
      ctx.fillStyle = `rgba(255,110,30,${glow})`; rr(ctx, p.x + 16, p.y + 16, p.w - 32, p.h - 32, 6); ctx.fill();
      label(ctx, '🔥 OVEN 🔥', p.x + p.w / 2, p.y + p.h / 2, 18, '#fff');
    } else if (p.kind === 'table') {
      ctx.fillStyle = '#f3e5cf'; rr(ctx, p.x - 62, p.y - 50, 124, 100, 10); ctx.fill();
      ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3; rr(ctx, p.x - 62, p.y - 50, 124, 100, 10); ctx.stroke();
      ctx.fillStyle = '#e07b24'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 20, 15, 0, 0, Math.PI * 2); ctx.fill();
      label(ctx, '🍽', p.x - 34, p.y - 22, 20, INK); label(ctx, '🥧', p.x + 36, p.y + 24, 20, INK);
    } else if (p.kind === 'pot') {
      ctx.fillStyle = '#5a5a64'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 20, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d96f26'; ctx.beginPath(); ctx.ellipse(p.x, p.y - 3, 15, 9, 0, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'sign') {
      ctx.fillStyle = '#7a4c2a'; rr(ctx, p.x - 58, p.y - 14, 116, 28, 6); ctx.fill();
      label(ctx, p.text, p.x, p.y + 1, 12, CREAM);
    }
  }

  drawHazard(hz, t) {
    const ctx = this.ctx;
    if (hz.kind === 'pumpkinroll') {
      ctx.fillStyle = '#e07b24'; ctx.beginPath(); ctx.arc(hz.x, hz.y, hz.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#b85c14'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(hz.x - hz.r, hz.y); ctx.lineTo(hz.x + hz.r, hz.y); ctx.stroke();
      label(ctx, '!', hz.x, hz.y - hz.r - 12, 15, RUST);
    } else if (hz.kind === 'knife') {
      const ang = Math.sin(t * hz.speed + hz.phase) * 0.85;
      ctx.save(); ctx.translate(hz.x, hz.y); ctx.rotate(ang);
      ctx.fillStyle = '#3a2410'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8ecf2'; ctx.beginPath();
      ctx.moveTo(-6, 8); ctx.lineTo(6, 8); ctx.lineTo(3, hz.len); ctx.lineTo(-3, hz.len); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a5a2a'; ctx.fillRect(-4, hz.len - 2, 8, 20);
      ctx.restore();
      ctx.fillStyle = CREAM; rr(ctx, hz.x - 62, hz.y - 34, 124, 22, 11); ctx.fill();
      label(ctx, 'CARVING KNIFE!', hz.x, hz.y - 22, 12, RUST);
    } else if (hz.kind === 'ovenzone') {
      const glow = 0.35 + Math.sin(t * 5) * 0.12;
      ctx.fillStyle = `rgba(255,80,20,${glow})`; rr(ctx, hz.x, hz.y, hz.w, hz.h, 6); ctx.fill();
      label(ctx, 'HOT! HOT!', hz.x + hz.w / 2, hz.y + hz.h / 2, 13, '#fff');
    }
  }

  drawCorn(x, y, t) {
    const ctx = this.ctx, bob = Math.sin(t * 3 + x) * 3;
    ctx.save(); ctx.translate(x, y + bob); ctx.rotate(0.5);
    ctx.fillStyle = GOLD; rr(ctx, -8, -16, 16, 32, 8); ctx.fill();
    ctx.strokeStyle = '#d9940d'; ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 5, -15); ctx.lineTo(i * 5, 15); ctx.stroke(); }
    ctx.fillStyle = '#5d7a2a'; ctx.beginPath(); ctx.ellipse(0, 18, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    label(ctx, 'GOLDEN CORN', x, y - 30 + bob, 10, INK);
  }
  drawFeather(x, y, t) {
    const ctx = this.ctx, bob = Math.sin(t * 4 + y) * 2;
    ctx.save(); ctx.translate(x, y + bob); ctx.rotate(-0.6);
    ctx.fillStyle = '#fff8ea'; ctx.beginPath(); ctx.ellipse(0, 0, 6, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c1440e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 13); ctx.stroke();
    ctx.restore();
  }
  drawHat(x, y) {
    const ctx = this.ctx;
    ctx.fillStyle = '#e9c46a'; ctx.beginPath(); ctx.ellipse(x, y, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9a441'; rr(ctx, x - 11, y - 14, 22, 14, 5); ctx.fill();
    label(ctx, 'STRAW HAT', x, y - 28, 10, INK);
  }

  drawCone(h) {
    const ctx = this.ctx;
    const color = h.state === 'CHASE' ? 'rgba(255,40,20,0.30)' : h.state === 'SUSPICIOUS' || h.state === 'SEARCH' ? 'rgba(255,170,30,0.26)' : 'rgba(255,230,150,0.20)';
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(h.x, h.y);
    ctx.arc(h.x, h.y, h.range, h.dir - h.fov, h.dir + h.fov);
    ctx.closePath(); ctx.fill();
    if (h.detection > 0.03 && h.state !== 'CHASE') {
      ctx.fillStyle = '#3a2410'; rr(ctx, h.x - 24, h.y - h.r - 30, 48, 9, 4); ctx.fill();
      ctx.fillStyle = '#ffb703'; rr(ctx, h.x - 24, h.y - h.r - 30, 48 * h.detection, 9, 4); ctx.fill();
    }
  }

  drawTurkey(t, time, g) {
    const ctx = this.ctx;
    if (t.hidden) {
      label(ctx, 'HIDDEN!', t.x, t.y - 44, 15, '#5d7a2a');
      ctx.fillStyle = '#e9c46a'; ctx.beginPath(); ctx.ellipse(t.x, t.y + 6, 30, 16, 0, 0, Math.PI * 2); ctx.fill();
      label(ctx, '👀?', t.x, t.y + 4, 16, INK);
      return;
    }
    const bob = t.moving ? Math.sin(t.stepPhase) * 3 : Math.sin(time * 2) * 1.5;
    ctx.save(); ctx.translate(t.x, t.y + bob);
    // tail fan
    ctx.fillStyle = '#8a4b21';
    for (let i = -2; i <= 2; i++) {
      ctx.save(); ctx.rotate(-t.dir + Math.PI + i * 0.3);
      ctx.beginPath(); ctx.ellipse(-26, 0, 16, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    // body
    ctx.fillStyle = '#a05c2c'; ctx.beginPath(); ctx.ellipse(0, 0, 27, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c47a3d'; ctx.beginPath(); ctx.ellipse(4, -3, 19, 15, 0, 0, Math.PI * 2); ctx.fill();
    // head on a neck toward facing
    const hx = Math.cos(t.dir) * 22, hy = Math.sin(t.dir) * 22;
    ctx.strokeStyle = '#7a7f8a'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(6, -4); ctx.lineTo(hx, hy - 6); ctx.stroke();
    ctx.fillStyle = '#9aa0ab'; ctx.beginPath(); ctx.arc(hx, hy - 8, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = GOLD; ctx.beginPath();
    ctx.moveTo(hx + Math.cos(t.dir) * 10, hy - 8); ctx.lineTo(hx + Math.cos(t.dir) * 22, hy - 5); ctx.lineTo(hx + Math.cos(t.dir) * 10, hy - 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d92b2b'; ctx.beginPath(); ctx.ellipse(hx + 3, hy + 3, 4, 7, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx + 3, hy - 11, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(hx + 4, hy - 11, 1.8, 0, Math.PI * 2); ctx.fill();
    if (t.disguise > 0) {
      ctx.fillStyle = '#e9c46a'; ctx.beginPath(); ctx.ellipse(hx, hy - 16, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d9a441'; rr(ctx, hx - 8, hy - 24, 16, 9, 4); ctx.fill();
    }
    ctx.restore();
    label(ctx, 'PIPPA', t.x, t.y - 46 + bob, 13, INK);
    if (g && g.noiseShown) {
      ctx.strokeStyle = 'rgba(58,36,16,0.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(t.x, t.y, 30 + t.noise * 130, 0, Math.PI * 2); ctx.stroke();
    }
  }

  drawHunter(h, time) {
    const ctx = this.ctx;
    const bob = Math.sin(time * 6 + h.x) * 1.5;
    if (h.kind === 'hound') {
      ctx.save(); ctx.translate(h.x, h.y + bob * 0.5);
      ctx.fillStyle = '#8a5a34'; ctx.beginPath(); ctx.ellipse(0, 0, 27, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a9713a'; ctx.beginPath(); ctx.ellipse(-4, 2, 16, 10, 0, 0, Math.PI * 2); ctx.fill();
      const hx = Math.cos(h.dir) * 22, hy = Math.sin(h.dir) * 12;
      ctx.fillStyle = '#8a5a34'; ctx.beginPath(); ctx.arc(hx, hy - 5, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5d3a1a'; ctx.beginPath(); ctx.ellipse(hx - 5, hy - 14, 6, 11, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2a1608'; ctx.beginPath(); ctx.arc(hx + Math.cos(h.dir) * 10, hy - 3, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d92b2b'; ctx.fillRect(hx - 9, hy + 3, 14, 5);
      ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-24, -5); ctx.quadraticCurveTo(-36, -16, -31, -27); ctx.stroke();
      ctx.restore();
    } else {
      ctx.save(); ctx.translate(h.x, h.y + bob);
      ctx.fillStyle = '#33526e'; rr(ctx, -13, 2, 26, 26, 6); ctx.fill(); // overalls legs
      ctx.fillStyle = h.shirt; rr(ctx, -16, -20, 32, 26, 8); ctx.fill(); // shirt torso
      ctx.fillStyle = '#f2c894'; ctx.beginPath(); ctx.arc(0, -30, 12, 0, Math.PI * 2); ctx.fill(); // head
      ctx.fillStyle = '#e9c46a'; ctx.beginPath(); ctx.ellipse(0, -38, 17, 6, 0, 0, Math.PI * 2); ctx.fill(); // straw hat brim
      ctx.fillStyle = '#d9a441'; rr(ctx, -9, -48, 18, 10, 4); ctx.fill();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-4, -30, 1.8, 0, Math.PI * 2); ctx.arc(5, -30, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    const stateColor = { PATROL: '#7a7f8a', SUSPICIOUS: '#e08a00', CHASE: '#d92b2b', SEARCH: '#e08a00', LURED: '#2a6db3' }[h.state];
    label(ctx, h.name, h.x, h.y - h.r - 34, 13, INK);
    pill(ctx, h.state === 'CHASE' ? 'CHASE!' : h.state, h.x - 38, h.y + h.r + 6, 76, stateColor, '#fff', 11);
    if (h.state === 'CHASE') label(ctx, '!', h.x, h.y - h.r - 56, 30, '#d92b2b');
    if (h.state === 'SUSPICIOUS' || h.state === 'SEARCH') label(ctx, '?', h.x, h.y - h.r - 54, 26, '#e08a00');
  }

  drawPanel(g) {
    const ctx = this.ctx, P = PANEL;
    ctx.fillStyle = '#fff6e0'; rr(ctx, P.x, P.y, P.w, P.h, 12); ctx.fill();
    ctx.strokeStyle = '#5b2d12'; ctx.lineWidth = 3; rr(ctx, P.x, P.y, P.w, P.h, 12); ctx.stroke();
    let y = P.y + 16;
    label(ctx, '🧭 ESCAPE PLAN', P.x + 16, y + 8, 17, RUST, 'left'); y += 30;
    const plan = [
      [`Gobble golden corn  ${g.cornGot}/3`, g.cornGot >= 3],
      [g.cornGot >= 3 ? 'Gate is OPEN — RUN!' : 'Gate opens at 3 corn', g.cornGot >= 3],
      [`Reach the exit gate`, g.roomIndex >= 2 && g.cornGot >= 3],
      [`Feathers found  ${g.feathersGot}`, g.feathersGot >= 8],
    ];
    for (const [text, done] of plan) {
      label(ctx, done ? '✅' : '⬜', P.x + 26, y + 8, 14, INK, 'left');
      label(ctx, text, P.x + 50, y + 8, 14, done ? '#5d7a2a' : INK, 'left', false);
      y += 20;
    }
    y += 8;
    label(ctx, '👀 HUNTER WATCH', P.x + 16, y + 8, 17, RUST, 'left'); y += 30;
    for (const h of g.hunters) {
      const sc = { PATROL: '#7a7f8a', SUSPICIOUS: '#e08a00', CHASE: '#d92b2b', SEARCH: '#e08a00', LURED: '#2a6db3' }[h.state];
      ctx.fillStyle = '#f7e8c8'; rr(ctx, P.x + 12, y, P.w - 24, 30, 8); ctx.fill();
      label(ctx, h.kind === 'hound' ? `🐕 ${h.name}` : `🧑‍🌾 ${h.name}`, P.x + 22, y + 16, 14, INK, 'left');
      pill(ctx, h.state, P.x + P.w - 118, y + 3, 94, sc, '#fff', 11);
      y += 36;
    }
    y += 2;
    label(ctx, '🔊 NOISE', P.x + 16, y + 8, 15, RUST, 'left');
    ctx.fillStyle = '#e5d3ac'; rr(ctx, P.x + 110, y, 200, 16, 8); ctx.fill();
    ctx.fillStyle = g.turkey.noise > 0.5 ? '#d92b2b' : '#5d7a2a';
    rr(ctx, P.x + 110, y, 200 * g.turkey.noise, 16, 8); ctx.fill();
    label(ctx, g.turkey.hidden ? 'HIDDEN — silent' : g.turkey.sneaking ? 'sneaking…' : g.turkey.moving ? 'STOMP STOMP' : 'still', P.x + 110, y + 26, 11, INK, 'left', false);
    y += 40;
    label(ctx, '🏆 FEATS', P.x + 16, y + 8, 15, RUST, 'left');
    label(ctx, `${g.featsEarned.size}/10`, P.x + P.w - 16, y + 8, 15, INK, 'right');
    y += 26;
    FEATS.forEach((f, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const fx = P.x + 16 + col * 156, fy = y + row * 19;
      const got = g.featsEarned.has(f.id);
      label(ctx, `${got ? '★' : '☆'} ${f.name}`, fx, fy + 6, 10.5, got ? '#b8860b' : '#9a8a70', 'left', got);
    });
    y += 100;
    // minimap
    label(ctx, '🗺 FARM MAP', P.x + 16, y + 6, 15, RUST, 'left'); y += 20;
    const mw = P.w - 32, mh = 88;
    ctx.fillStyle = g.room.groundDark; rr(ctx, P.x + 16, y, mw, mh, 8); ctx.fill();
    const sx = (lx) => P.x + 16 + (lx / ARENA.w) * mw, sy = (ly) => y + (ly / ARENA.h) * mh;
    ctx.fillStyle = '#8be04e'; ctx.fillRect(sx(g.room.gate.x), sy(g.room.gate.y), 8, 14);
    ctx.fillStyle = GOLD;
    for (const c of g.corns) if (!c.taken) ctx.fillRect(sx(c.x) - 3, sy(c.y) - 3, 6, 6);
    for (const h of g.hunters) {
      ctx.fillStyle = h.state === 'CHASE' ? '#ff2b1e' : '#fff';
      ctx.beginPath(); ctx.arc(sx(h.x), sy(h.y), 4.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff'; ctx.strokeStyle = RUST; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx(g.turkey.x), sy(g.turkey.y), 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    y += mh + 14;
    ctx.fillStyle = '#5b2d12'; rr(ctx, P.x + 12, y, P.w - 24, 62, 8); ctx.fill();
    label(ctx, 'WASD move · SHIFT sneak · SPACE gobble', P.x + P.w / 2, y + 18, 12.5, CREAM);
    label(ctx, 'E hide in hay · M mute · R restart', P.x + P.w / 2, y + 40, 12.5, CREAM);
  }
}
