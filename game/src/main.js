// main.js — Gobble or Gone: game state, the loop, pickups, hazards, feats,
// screens (title / play / caught / escaped), and the ?scene= shot hooks the
// maker uses to photograph the game for its screenshots.

import { ARENA, ROOMS, FEATS } from './config.js';
import { Input } from './input.js';
import { SoundBox } from './audio.js';
import { Turkey, Hunter, dist } from './actors.js';
import { Renderer } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const sound = new SoundBox();
const renderer = new Renderer(ctx);
const statusEl = document.getElementById('status');
const ARENA_BOUNDS = { x: 0, y: 0, w: ARENA.w, h: ARENA.h };

class Game {
  constructor() {
    this.state = 'title'; // title | play | caught | escaped
    this.resetRun();
  }
  resetRun() {
    this.score = 0; this.lives = 3; this.time = 0; this.distance = 0;
    this.caughtCount = 0; this.featsEarned = new Set();
    this.totalCorn = 0; this.totalFeathers = 0;
    this.loadRoom(0);
  }
  loadRoom(index) {
    this.roomIndex = index;
    this.room = ROOMS[index];
    this.turkey = new Turkey(this.room.turkeyStart.x, this.room.turkeyStart.y);
    this.hunters = this.room.hunters.map((d) => new Hunter(d));
    this.corns = this.room.corns.map((c) => ({ ...c, taken: false }));
    this.feathers = this.room.feathers.map((f) => ({ ...f, taken: false }));
    this.hat = this.room.hat ? { ...this.room.hat, taken: false } : null;
    this.hazards = this.room.hazards.map((h) => ({ ...h, dir: 1 }));
    this.cornGot = 0; this.feathersGot = 0; this.roomFeathers = 0;
    this.combo = 1; this.comboTimer = 0; this.hideCount = 0;
    this.seenThisRoom = false; this.hazardHitThisRoom = false;
    this.lurePoint = null; this.lureTimer = 0;
    this.floaters = []; this.banner = null; this.bannerTimer = 0;
    this.leaves = [];
    let seed = 1234567 + index * 99991;
    const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (let i = 0; i < 46; i++) this.leaves.push({ x: rnd() * ARENA.w, y: rnd() * ARENA.h, rot: rnd() * 3 });
    this.noiseShown = true;
  }
  get distanceText() { return `${Math.floor(this.distance)}m`; }
  timeText() {
    const s = Math.floor(this.time);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }
  floater(text, x, y, color = '#fff', size = 22) {
    this.floaters.push({ text, x, y, color, size, life: 1.2 });
  }
  showBanner(text, color) { this.banner = { text, color }; this.bannerTimer = 1.4; }
  earnFeat(id) {
    if (this.featsEarned.has(id)) return;
    this.featsEarned.add(id);
    const f = FEATS.find((x) => x.id === id);
    this.floater(`★ FEAT: ${f.name}`, this.turkey.x, this.turkey.y - 70, '#ffb703', 19);
    sound.pickup();
  }
  startRun() { this.resetRun(); this.state = 'play'; sound.ensure(); }
  loseLife(reason) {
    this.lives -= 1; this.caughtCount += reason === 'caught' ? 1 : 0;
    sound.hurt();
    if (this.lives <= 0) {
      this.state = 'caught';
      sound.sting();
      return;
    }
    this.showBanner(reason === 'caught' ? '😱 CAUGHT! Pippa wriggles free…' : '🔥 SINGED! Back to the start…', '#c1440e');
    this.turkey.x = this.room.turkeyStart.x; this.turkey.y = this.room.turkeyStart.y;
    this.turkey.hidden = false;
    for (const h of this.hunters) { h.detection = 0; h.state = 'PATROL'; }
  }
  update(dt) {
    if (this.bannerTimer > 0) { this.bannerTimer -= dt; if (this.bannerTimer <= 0) this.banner = null; }
    for (const f of this.floaters) f.life -= dt;
    this.floaters = this.floaters.filter((f) => f.life > 0);
    if (this.state !== 'play') return;
    this.time += dt;
    const t = this.turkey;
    const prevX = t.x, prevY = t.y;
    t.update(dt, input, this.room, ARENA_BOUNDS);
    this.distance += Math.hypot(t.x - prevX, t.y - prevY) / 24;
    // hiding: E toggles inside a hay/flour zone
    const inHay = this.room.hays.some((h) => t.x > h.x - 8 && t.x < h.x + h.w + 8 && t.y > h.y - 8 && t.y < h.y + h.h + 8);
    if (input.hit('e') && inHay) {
      t.hidden = !t.hidden;
      if (t.hidden) {
        this.hideCount += 1;
        this.floater('HIDDEN IN THE HAY', t.x, t.y - 60, '#5d7a2a', 18);
        if (this.hideCount >= 3) this.earnFeat('hayfever');
      }
    }
    if (!inHay) t.hidden = false;
    // gobble: a loud lure (and a risk)
    if (input.hit(' ')) {
      sound.ensure(); sound.gobble();
      this.lurePoint = { x: t.x, y: t.y }; this.lureTimer = 2.2;
      this.floater('GOBBLE!!', t.x, t.y - 58, '#c1440e', 24);
      this.earnFeat('bait');
    }
    if (this.lureTimer > 0) { this.lureTimer -= dt; if (this.lureTimer <= 0) this.lurePoint = null; }
    // combo timer
    if (this.comboTimer > 0) { this.comboTimer -= dt; if (this.comboTimer <= 0) this.combo = 1; }
    // pickups
    for (const c of this.corns) {
      if (!c.taken && dist(t, c) < 34) {
        c.taken = true; this.cornGot += 1; this.totalCorn += 1; this.score += 150;
        sound.corn();
        this.floater('+150 GOLDEN CORN!', c.x, c.y - 20, '#ffb703', 20);
        this.earnFeat('firstcorn');
        if (this.cornGot >= 3) { this.showBanner('🚪 THE GATE IS OPEN — RUN, PIPPA!', '#5d7a2a'); sound.gate(); }
        if (this.totalCorn >= 9) this.earnFeat('cornroyalty');
      }
    }
    for (const f of this.feathers) {
      if (!f.taken && dist(t, f) < 28) {
        f.taken = true; this.feathersGot += 1; this.roomFeathers += 1; this.totalFeathers += 1;
        this.score += 25 * this.combo;
        this.floater(`+${25 * this.combo} FEATHER`, f.x, f.y - 16, '#fff3d6', 15);
        this.combo = Math.min(3, this.combo + 1); this.comboTimer = 3;
        sound.pickup();
        if (this.roomFeathers >= 8) this.earnFeat('featherstorm');
      }
    }
    if (this.hat && !this.hat.taken && dist(t, this.hat) < 30) {
      this.hat.taken = true; t.disguise = 6;
      this.floater('STRAW HAT DISGUISE!', t.x, t.y - 58, '#e9c46a', 18);
      sound.pickup(); this.earnFeat('hattrick');
    }
    // hazards
    for (const hz of this.hazards) {
      if (hz.kind === 'pumpkinroll') {
        hz.x += hz.speed * hz.dir * dt * 60;
        if (hz.x > hz.max) hz.dir = -1; if (hz.x < hz.min) hz.dir = 1;
        if (dist(t, hz) < hz.r + t.r - 4 && !t.hidden) { this.hazardHitThisRoom = true; this.loseLife('hazard'); return; }
      } else if (hz.kind === 'knife') {
        const tipX = hz.x + Math.sin(this.time * hz.speed + hz.phase) * hz.len * 0.85;
        const tipY = hz.y + Math.cos(Math.sin(this.time * hz.speed + hz.phase)) * hz.len * 0.4 + 52;
        if (Math.hypot(t.x - tipX, t.y - tipY) < 34 && !t.hidden) { this.hazardHitThisRoom = true; this.loseLife('hazard'); return; }
      } else if (hz.kind === 'ovenzone') {
        if (t.x > hz.x && t.x < hz.x + hz.w && t.y > hz.y && t.y < hz.y + hz.h && !t.hidden) { this.hazardHitThisRoom = true; this.loseLife('hazard'); return; }
      }
    }
    // hunters
    let anyChase = false;
    for (const h of this.hunters) {
      const events = h.update(dt, t, this.room, ARENA_BOUNDS, this.lurePoint);
      if (h.state === 'CHASE') { anyChase = true; this.seenThisRoom = true; }
      for (const ev of events) {
        if (ev === 'spotted') { sound.spotted(); this.showBanner('👀 SPOTTED! RUN!', '#d92b2b'); }
        if (ev === 'bark') { sound.bark(); for (const o of this.hunters) if (o !== h && o.state === 'PATROL') { o.state = 'LURED'; } }
        if (ev === 'caught') { this.loseLife('caught'); return; }
      }
      // near miss: a chasing hunter close but not touching
      if (h.state === 'CHASE' && dist(h, t) < 52 && dist(h, t) > 34) this.earnFeat('nearmiss');
    }
    if (!anyChase && this.banner && this.banner.text.includes('SPOTTED')) this.banner = null;
    // gate
    const gate = this.room.gate;
    if (this.cornGot >= 3 && t.x > gate.x - 6 && t.y > gate.y && t.y < gate.y + gate.h) {
      this.score += 500;
      if (!this.seenThisRoom) this.earnFeat('ghost');
      if (this.roomIndex === 2 && !this.hazardHitThisRoom) this.earnFeat('unsinged');
      if (this.roomIndex >= 2) {
        this.state = 'escaped';
        this.score += Math.max(0, 900 - Math.floor(this.time) * 3);
        if (this.time < 150) this.earnFeat('speedy');
        sound.fanfare();
      } else {
        sound.gate();
        this.loadRoom(this.roomIndex + 1);
        this.showBanner(`➡ ${this.room.name}`, '#5d7a2a');
      }
    }
  }
  draw() {
    renderer.ctxTime = this.time;
    if (this.state === 'title') { this.drawBackdrop(); drawTitle(this); return; }
    renderer.drawGame(this);
    if (this.state === 'caught') drawEnd(this, false);
    if (this.state === 'escaped') drawEnd(this, true);
  }
  drawBackdrop() {
    // A dusk farmyard backdrop behind the title / end overlays.
    this.state = this.state; // backdrop reuses room 1 rendering state
    const savedState = this.state;
    renderer.drawGame(this);
    this.state = savedState;
  }
}

function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.stroke();
}
function text(ctx, s, x, y, size, color, align = 'center', bold = true) {
  ctx.fillStyle = color; ctx.font = `${bold ? '800' : '600'} ${size}px Verdana, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}

function drawTitle(g) {
  ctx.fillStyle = 'rgba(42,22,8,0.55)'; ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 240, 60, 800, 600, 'rgba(59,32,12,0.96)');
  text(ctx, '🦃 GOBBLE OR GONE! 🦃', 640, 128, 54, '#ffb703');
  text(ctx, "PIPPA OUTRUNS THANKSGIVING", 640, 178, 24, '#fff3d6');
  text(ctx, 'Thanksgiving is coming — and Pippa is NOT the main course.', 640, 226, 19, '#f3c96b', 'center', false);
  text(ctx, 'Gobble 3 GOLDEN CORN in every room, slip past Hank, Cleo and', 640, 262, 18, '#fff3d6', 'center', false);
  text(ctx, 'Biscuit the hound, hide in the hay, dodge the oven and the', 640, 288, 18, '#fff3d6', 'center', false);
  text(ctx, 'carving knife — and burst out of the farmhouse gate!', 640, 314, 18, '#fff3d6', 'center', false);
  // menu buttons
  ctx.fillStyle = '#5d7a2a'; ctx.beginPath(); ctx.roundRect(440, 348, 400, 64, 14); ctx.fill();
  text(ctx, '▶  START THE ESCAPE', 640, 382, 26, '#fff');
  ctx.fillStyle = '#7a4c2a'; ctx.beginPath(); ctx.roundRect(440, 428, 400, 52, 14); ctx.fill();
  text(ctx, 'HOW TO PLAY', 640, 455, 20, '#fff3d6');
  text(ctx, 'WASD / arrows — run      SHIFT — sneak (quiet)', 640, 516, 17, '#fff3d6', 'center', false);
  text(ctx, 'SPACE — gobble lure      E — hide in hay & flour', 640, 544, 17, '#fff3d6', 'center', false);
  text(ctx, '3 rooms · 2 farmers · 1 hound · 10 feats · 3 lives', 640, 592, 17, '#ffb703');
  text(ctx, 'Click START or press ENTER', 640, 630, 14, '#cbb590', 'center', false);
}

function drawEnd(g, escaped) {
  ctx.fillStyle = escaped ? 'rgba(24,52,10,0.78)' : 'rgba(66,14,4,0.80)'; ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 300, 84, 680, 552, escaped ? 'rgba(38,66,16,0.97)' : 'rgba(74,22,8,0.97)');
  text(ctx, escaped ? '🎉 ESCAPED! 🎉' : '🍗 CAUGHT! 🍗', 640, 152, 56, escaped ? '#8be04e' : '#ff7b54');
  text(ctx, escaped ? 'Pippa bursts through the gate, feathers flying —' : 'The farmers finally corner Pippa by the pantry…', 640, 204, 19, '#fff3d6', 'center', false);
  text(ctx, escaped ? 'Thanksgiving dinner is CANCELLED.' : 'but a turkey this determined always tries again!', 640, 232, 19, '#fff3d6', 'center', false);
  const rows = [
    ['FINAL SCORE', `${g.score}`],
    ['TIME', g.timeText()],
    ['DISTANCE RUN', `${Math.floor(g.distance)}m`],
    ['GOLDEN CORN', `${g.totalCorn}/9`],
    ['FEATHERS', `${g.totalFeathers}/24`],
    ['FEATS EARNED', `${g.featsEarned.size}/10`],
    ['TIMES CAUGHT', `${g.caughtCount}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 420, 286 + i * 36, 19, '#f3c96b', 'left');
    text(ctx, v, 860, 286 + i * 36, 22, '#fff', 'right');
  });
  ctx.fillStyle = '#ffb703'; ctx.beginPath(); ctx.roundRect(440, 556, 400, 56, 14); ctx.fill();
  text(ctx, '↻  RUN AGAIN  (R)', 640, 585, 24, '#3a2410');
}

const game = new Game();
window.__game = game; // maker's playtest hook: lets a headless browser drive and inspect a run

// --- screenshot scenes (maker tooling, like the starter's shots) ---
const scene = new URLSearchParams(location.search).get('scene');
if (scene) setupScene(scene);
function setupScene(name) {
  if (name === 'title') { game.state = 'title'; return; }
  game.state = 'play';
  if (name === 'cover') {
    // Farmyard mid-chase: Hank has spotted Pippa near the middle fence.
    game.score = 425; game.cornGot = 1; game.corns[0].taken = true; game.totalCorn = 1;
    game.feathersGot = 3; game.totalFeathers = 3;
    game.feathers.forEach((f, i) => { if (i < 3) f.taken = true; });
    game.time = 47; game.distance = 132;
    game.turkey.x = 520; game.turkey.y = 430; game.turkey.dir = 0.3; game.turkey.moving = true; game.turkey.noise = 0.72;
    const hank = game.hunters[0];
    hank.x = 355; hank.y = 325; hank.dir = 0.55; hank.state = 'CHASE'; hank.detection = 1;
    const cleo = game.hunters[1];
    cleo.x = 640; cleo.y = 560; cleo.dir = -2.2; cleo.state = 'SUSPICIOUS'; cleo.detection = 0.55;
    const dog = game.hunters[2];
    dog.x = 700; dog.y = 180; dog.dir = 2.6; dog.state = 'PATROL';
    game.featsEarned.add('firstcorn'); game.featsEarned.add('nearmiss');
    game.showBanner('👀 SPOTTED! RUN!', '#d92b2b');
    game.floater('NEAR MISS!', 610, 345, '#c1440e', 22);
  } else if (name === 'kitchen') {
    game.loadRoom(2);
    game.state = 'play';
    game.score = 1875; game.cornGot = 2; game.totalCorn = 8;
    game.corns[0].taken = true; game.corns[1].taken = true;
    game.feathersGot = 5; game.totalFeathers = 13;
    game.feathers.forEach((f, i) => { if (i < 5) f.taken = true; });
    game.time = 121; game.distance = 486; game.lives = 2;
    // Pippa hidden in the flour sacks, Cleo searching, Hank patrolling.
    game.turkey.x = 138; game.turkey.y = 378; game.turkey.hidden = true; game.turkey.noise = 0;
    const hank = game.hunters[0];
    hank.x = 620; hank.y = 150; hank.dir = 2.8; hank.state = 'PATROL';
    const cleo = game.hunters[1];
    cleo.x = 330; cleo.y = 330; cleo.dir = -0.5; cleo.state = 'SEARCH'; cleo.detection = 0.3;
    const dog = game.hunters[2];
    dog.x = 615; dog.y = 598; dog.dir = -2.4; dog.state = 'SUSPICIOUS'; dog.detection = 0.5;
    game.featsEarned.add('firstcorn'); game.featsEarned.add('hayfever'); game.featsEarned.add('bait'); game.featsEarned.add('hattrick');
    game.floater('SO QUIET…', 180, 245, '#5d7a2a', 18);
  } else if (name === 'escaped') {
    game.loadRoom(2);
    game.score = 6410; game.totalCorn = 9; game.totalFeathers = 17;
    game.time = 164; game.distance = 812; game.caughtCount = 1; game.lives = 2;
    ['firstcorn', 'ghost', 'nearmiss', 'hayfever', 'bait', 'cornroyalty'].forEach((f) => game.featsEarned.add(f));
    game.state = 'escaped';
  } else if (name === 'caught') {
    game.score = 2210; game.totalCorn = 5; game.totalFeathers = 9;
    game.time = 98; game.distance = 402; game.caughtCount = 3; game.lives = 0;
    game.state = 'caught';
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (game.state === 'title') {
    if (input.hit('enter') || (input.click && input.click.x > 440 && input.click.x < 840 && input.click.y > 348 && input.click.y < 412)) game.startRun();
  } else if (game.state === 'play') {
    if (input.hit('m')) { sound.ensure(); sound.muted = !sound.muted; }
    if (input.hit('r')) game.startRun();
    if (!scene) game.update(dt); // ?scene= stills stay exactly as staged
  } else {
    if (input.hit('r') || input.hit('enter') || input.hit(' ')) game.startRun();
  }
  game.draw();
  statusEl.textContent = `Gobble or Gone — state ${game.state}, score ${game.score}, lives ${game.lives}`;
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
