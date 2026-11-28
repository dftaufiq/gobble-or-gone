// config.js — Gobble or Gone: canvas layout, the three rooms, and the feat list.
// Every room is one screen: walls block movement and sight, hay (or flour
// sacks in the kitchen) hides the turkey, corn opens the gate.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TOP_BAR_H = 56;
export const ARENA = { x: 16, y: 72, w: 900, h: 632 };
export const PANEL = { x: 932, y: 72, w: 332, h: 632 };

export const FEATS = [
  { id: 'firstcorn', name: 'FIRST CORN' },
  { id: 'ghost', name: 'GHOST GOBBLER' },
  { id: 'nearmiss', name: 'NEAR MISS' },
  { id: 'hayfever', name: 'HAY FEVER x3' },
  { id: 'bait', name: 'GOBBLE BAIT' },
  { id: 'hattrick', name: 'HAT TRICK' },
  { id: 'featherstorm', name: 'FEATHER STORM' },
  { id: 'cornroyalty', name: 'CORN ROYALTY' },
  { id: 'unsinged', name: 'UNSINGED' },
  { id: 'speedy', name: 'SPEED GOBBLER' },
];

// Wall helper: rects are [x, y, w, h] in arena-local coordinates.
function fence(x, y, w, h) { return { x, y, w, h, kind: 'fence' }; }
function crate(x, y, w, h) { return { x, y, w, h, kind: 'crate' }; }
function counter(x, y, w, h) { return { x, y, w, h, kind: 'counter' }; }

export const ROOMS = [
  {
    name: 'ROOM 1 · GOLDEN FARMYARD',
    sky: '#f7b733', ground: '#e8a33d', groundDark: '#d98e2b', path: '#f3c96b',
    turkeyStart: { x: 90, y: 520 },
    gate: { x: 852, y: 268, w: 44, h: 92 },
    walls: [
      fence(0, 150, 300, 18), fence(360, 150, 240, 18), fence(660, 150, 236, 18),
      fence(0, 452, 240, 18), fence(300, 452, 200, 18), fence(560, 452, 336, 18),
      crate(150, 250, 64, 64), crate(214, 250, 64, 64), crate(620, 330, 64, 64),
      crate(430, 540, 64, 64), fence(700, 40, 18, 110), fence(60, 330, 18, 120),
    ],
    props: [
      { kind: 'pumpkin', x: 330, y: 90 }, { kind: 'pumpkin', x: 760, y: 540 },
      { kind: 'pumpkin', x: 540, y: 230 }, { kind: 'tree', x: 40, y: 40 },
      { kind: 'tree', x: 830, y: 60 }, { kind: 'cart', x: 240, y: 560 },
      { kind: 'sign', x: 800, y: 210, text: 'TO KITCHEN →' },
      { kind: 'pumpkin', x: 120, y: 380 }, { kind: 'tree', x: 480, y: 60 },
    ],
    hays: [
      { x: 96, y: 180, w: 84, h: 56, label: 'HAY' },
      { x: 700, y: 470, w: 84, h: 56, label: 'HAY' },
      { x: 380, y: 330, w: 84, h: 56, label: 'HAY' },
    ],
    corns: [ { x: 200, y: 90 }, { x: 480, y: 390 }, { x: 770, y: 110 } ],
    feathers: [
      { x: 320, y: 210 }, { x: 560, y: 90 }, { x: 120, y: 470 }, { x: 660, y: 250 },
      { x: 420, y: 500 }, { x: 250, y: 330 }, { x: 800, y: 420 }, { x: 60, y: 250 },
    ],
    hat: { x: 520, y: 560 },
    hunters: [
      { kind: 'farmer', name: 'HANK', x: 700, y: 200, speed: 1.55, range: 215, fov: 0.62, shirt: '#b3402a', waypoints: [[700, 200], [420, 200], [420, 80], [760, 80]] },
      { kind: 'farmer', name: 'CLEO', x: 300, y: 560, speed: 1.95, range: 175, fov: 0.46, shirt: '#2a6db3', waypoints: [[300, 560], [620, 560], [620, 380], [180, 380]] },
      { kind: 'hound', name: 'BISCUIT', x: 520, y: 300, speed: 2.3, range: 120, fov: 0.8, waypoints: [[520, 300], [200, 300], [200, 120], [640, 120]] },
    ],
    hazards: [ { kind: 'pumpkinroll', x: 120, y: 415, min: 90, max: 810, speed: 2.1, r: 20 } ],
  },
  {
    name: 'ROOM 2 · THE OLD BARN',
    sky: '#c94f30', ground: '#a85832', groundDark: '#93482a', path: '#c07a4a',
    turkeyStart: { x: 80, y: 90 },
    gate: { x: 852, y: 60, w: 44, h: 92 },
    walls: [
      fence(120, 180, 260, 18), fence(460, 180, 260, 18),
      fence(120, 420, 260, 18), fence(460, 420, 260, 18),
      crate(400, 270, 70, 70), crate(470, 270, 70, 70),
      crate(120, 540, 64, 64), crate(716, 540, 64, 64),
      fence(300, 40, 18, 120), fence(600, 470, 18, 130),
    ],
    props: [
      { kind: 'barrel', x: 220, y: 90 }, { kind: 'barrel', x: 660, y: 90 },
      { kind: 'pitchfork', x: 420, y: 120 }, { kind: 'barrel', x: 80, y: 300 },
      { kind: 'pitchfork', x: 780, y: 330 }, { kind: 'sign', x: 780, y: 170, text: 'KITCHEN ↑' },
      { kind: 'barrel', x: 520, y: 560 }, { kind: 'pumpkin', x: 330, y: 480 },
    ],
    hays: [
      { x: 420, y: 480, w: 84, h: 56, label: 'HAY' },
      { x: 96, y: 250, w: 84, h: 56, label: 'HAY' },
      { x: 730, y: 220, w: 84, h: 56, label: 'HAY' },
    ],
    corns: [ { x: 830, y: 560 }, { x: 450, y: 90 }, { x: 130, y: 350 } ],
    feathers: [
      { x: 250, y: 130 }, { x: 560, y: 230 }, { x: 340, y: 350 }, { x: 700, y: 470 },
      { x: 160, y: 480 }, { x: 620, y: 350 }, { x: 480, y: 580 }, { x: 80, y: 180 },
    ],
    hat: { x: 640, y: 580 },
    hunters: [
      { kind: 'farmer', name: 'HANK', x: 760, y: 480, speed: 1.7, range: 225, fov: 0.62, shirt: '#b3402a', waypoints: [[760, 480], [420, 480], [420, 240], [760, 240]] },
      { kind: 'farmer', name: 'CLEO', x: 200, y: 240, speed: 2.1, range: 185, fov: 0.46, shirt: '#2a6db3', waypoints: [[200, 240], [200, 560], [560, 560], [560, 300]] },
      { kind: 'hound', name: 'BISCUIT', x: 620, y: 120, speed: 2.5, range: 125, fov: 0.8, waypoints: [[620, 120], [300, 120], [300, 380], [680, 380]] },
    ],
    hazards: [ { kind: 'pumpkinroll', x: 200, y: 300, min: 90, max: 810, speed: 2.6, r: 20 } ],
  },
  {
    name: 'ROOM 3 · FARMHOUSE KITCHEN',
    sky: '#7a3b1e', ground: '#8a5a34', groundDark: '#7a4c2a', path: '#a97a4c',
    turkeyStart: { x: 90, y: 540 },
    gate: { x: 852, y: 268, w: 44, h: 92 },
    walls: [
      counter(0, 120, 280, 54), counter(340, 120, 280, 54), counter(680, 120, 216, 54),
      counter(120, 470, 240, 54), counter(560, 470, 240, 54),
      counter(400, 270, 130, 110),
      crate(60, 270, 60, 60), crate(770, 400, 60, 60),
    ],
    props: [
      { kind: 'oven', x: 380, y: 30, w: 160, h: 74 },
      { kind: 'sign', x: 700, y: 210, text: 'BACK DOOR →' },
      { kind: 'pot', x: 120, y: 60 }, { kind: 'pot', x: 720, y: 60 },
      { kind: 'pot', x: 200, y: 560 }, { kind: 'pot', x: 640, y: 560 },
    ],
    hays: [
      { x: 96, y: 350, w: 84, h: 56, label: 'FLOUR' },
      { x: 700, y: 520, w: 84, h: 56, label: 'FLOUR' },
      { x: 420, y: 540, w: 84, h: 56, label: 'FLOUR' },
    ],
    corns: [ { x: 460, y: 200 }, { x: 820, y: 90 }, { x: 235, y: 448 } ],
    feathers: [
      { x: 300, y: 230 }, { x: 600, y: 230 }, { x: 240, y: 350 }, { x: 660, y: 350 },
      { x: 120, y: 580 }, { x: 560, y: 580 }, { x: 780, y: 260 }, { x: 340, y: 440 },
    ],
    hat: { x: 250, y: 90 },
    hunters: [
      { kind: 'farmer', name: 'HANK', x: 660, y: 300, speed: 1.8, range: 230, fov: 0.62, shirt: '#b3402a', waypoints: [[660, 300], [660, 90], [300, 90], [300, 300]] },
      { kind: 'farmer', name: 'CLEO', x: 250, y: 300, speed: 2.2, range: 190, fov: 0.46, shirt: '#2a6db3', waypoints: [[250, 300], [250, 560], [640, 560], [640, 380]] },
      { kind: 'hound', name: 'BISCUIT', x: 480, y: 450, speed: 2.6, range: 130, fov: 0.8, waypoints: [[480, 450], [160, 450], [160, 220], [720, 220]] },
    ],
    hazards: [
      { kind: 'knife', x: 465, y: 380, len: 92, speed: 1.6, phase: 0 },
      { kind: 'ovenzone', x: 380, y: 104, w: 160, h: 34 },
    ],
  },
];
