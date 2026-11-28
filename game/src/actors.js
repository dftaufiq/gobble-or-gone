// actors.js — Pippa the turkey and her hunters: movement, wall collision,
// vision cones, the patrol → suspicious → chase → search brain, and the
// hound's nose for noise.

export function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

export function moveWithWalls(ent, dx, dy, walls, bounds, radius) {
  ent.x += dx;
  for (const w of walls) {
    if (ent.x + radius > w.x && ent.x - radius < w.x + w.w && ent.y + radius > w.y && ent.y - radius < w.y + w.h) {
      ent.x = dx > 0 ? w.x - radius : w.x + w.w + radius;
    }
  }
  ent.y += dy;
  for (const w of walls) {
    if (ent.x + radius > w.x && ent.x - radius < w.x + w.w && ent.y + radius > w.y && ent.y - radius < w.y + w.h) {
      ent.y = dy > 0 ? w.y - radius : w.y + w.h + radius;
    }
  }
  ent.x = Math.max(bounds.x + radius, Math.min(bounds.x + bounds.w - radius, ent.x));
  ent.y = Math.max(bounds.y + radius, Math.min(bounds.y + bounds.h - radius, ent.y));
}

// Does segment a→b cross any wall rect? Used to block vision through walls.
export function sightBlocked(a, b, walls) {
  for (const w of walls) {
    if (segmentHitsRect(a, b, w)) return true;
  }
  return false;
}
function segmentHitsRect(a, b, r) {
  // Sample the segment; rooms are chunky so 14 samples are plenty.
  for (let i = 1; i < 14; i++) {
    const t = i / 14;
    const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
    if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) return true;
  }
  return false;
}

export class Turkey {
  constructor(x, y) {
    this.x = x; this.y = y; this.r = 20;
    this.dir = -Math.PI / 2; this.moving = false; this.sneaking = false;
    this.hidden = false; this.disguise = 0; this.noise = 0; this.stepPhase = 0;
  }
  update(dt, input, room, bounds) {
    const ax = input.axis();
    this.sneaking = input.down('shift');
    const len = Math.hypot(ax.x, ax.y);
    this.moving = len > 0;
    if (this.moving) {
      const speed = this.sneaking ? 105 : 200;
      const nx = (ax.x / len) * speed * dt, ny = (ax.y / len) * speed * dt;
      this.dir = Math.atan2(ny, nx);
      moveWithWalls(this, nx, ny, room.walls, bounds, this.r);
      this.stepPhase += dt * (this.sneaking ? 6 : 11);
    }
    this.noise = this.hidden ? 0 : this.moving ? (this.sneaking ? 0.12 : 0.72) : 0.05;
    if (this.disguise > 0) this.disguise -= dt;
  }
}

export class Hunter {
  constructor(def) {
    this.kind = def.kind; this.name = def.name;
    this.x = def.x; this.y = def.y;
    this.r = def.kind === 'hound' ? 16 : 22;
    this.speed = def.speed * 60; this.range = def.range; this.fov = def.fov;
    this.shirt = def.shirt || '#8a5a34';
    this.waypoints = def.waypoints.map(([x, y]) => ({ x, y }));
    this.wpIndex = 0;
    this.dir = Math.PI / 2;
    this.state = 'PATROL'; // PATROL | SUSPICIOUS | CHASE | SEARCH | LURED
    this.detection = 0;
    this.lastSeen = null; this.stateTime = 0; this.searchPoints = [];
    this.barkCooldown = 0;
  }
  canSee(turkey, walls) {
    if (turkey.hidden || turkey.disguise > 0) {
      return dist(this, turkey) < 42; // point-blank: the game is up
    }
    const d = dist(this, turkey);
    if (d > this.range) return false;
    const ang = Math.atan2(turkey.y - this.y, turkey.x - this.x);
    let diff = Math.abs(((ang - this.dir) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
    if (diff > this.fov) return false;
    return !sightBlocked(this, turkey, walls);
  }
  hearNoise(turkey) {
    // The hound hears a running turkey far away; farmers only hear a gobble.
    const radius = this.kind === 'hound' ? 300 * turkey.noise : 0;
    return radius > 0 && dist(this, turkey) < radius;
  }
  stepToward(dt, target, speedMul, room, bounds) {
    const d = dist(this, target);
    if (d < 4) return true;
    const sp = this.speed * speedMul * dt;
    const dx = ((target.x - this.x) / d) * Math.min(sp, d);
    const dy = ((target.y - this.y) / d) * Math.min(sp, d);
    this.dir = Math.atan2(dy, dx);
    moveWithWalls(this, dx, dy, room.walls, bounds, this.r);
    return d - sp <= 6;
  }
  // Returns events: 'spotted' (first chase frame), 'bark', 'caught'.
  update(dt, turkey, room, bounds, lurePoint) {
    const events = [];
    this.stateTime += dt;
    if (this.barkCooldown > 0) this.barkCooldown -= dt;
    const sees = this.canSee(turkey, room.walls);
    if (sees) {
      const d = dist(this, turkey);
      const rate = (turkey.sneaking ? 1.1 : 2.1) * (1.25 - d / (this.range * 1.6));
      this.detection = Math.min(1, this.detection + rate * dt);
      this.lastSeen = { x: turkey.x, y: turkey.y };
    } else {
      this.detection = Math.max(0, this.detection - dt * 0.4);
    }
    const wasChasing = this.state === 'CHASE';
    if (this.detection >= 1) {
      if (!wasChasing) events.push('spotted');
      this.state = 'CHASE';
    } else if (this.state === 'CHASE' && !sees && this.stateTime > 0.1) {
      // Lost the trail: go search the last-seen spot.
      this.state = 'SEARCH'; this.stateTime = 0;
      this.searchPoints = [0, 1, 2, 3].map((i) => ({
        x: this.lastSeen.x + Math.cos(i * 1.7 + this.x) * 70,
        y: this.lastSeen.y + Math.sin(i * 1.7 + this.y) * 70,
      }));
    }
    if (this.state !== 'CHASE') {
      if (lurePoint && dist(this, lurePoint) > 30) this.state = 'LURED';
      else if (this.hearNoise(turkey) && this.kind === 'hound') this.state = 'LURED';
      else if (this.detection > 0.35 && this.state !== 'SEARCH') this.state = 'SUSPICIOUS';
      else if (this.state === 'SUSPICIOUS' && this.detection <= 0.05) this.state = 'PATROL';
      else if (this.state === 'LURED' && (!lurePoint && !this.hearNoise(turkey))) this.state = 'PATROL';
    }
    switch (this.state) {
      case 'PATROL': {
        const wp = this.waypoints[this.wpIndex];
        if (this.stepToward(dt, wp, 0.55, room, bounds)) {
          this.wpIndex = (this.wpIndex + 1) % this.waypoints.length;
        }
        break;
      }
      case 'SUSPICIOUS': {
        if (this.lastSeen) this.stepToward(dt, this.lastSeen, 0.4, room, bounds);
        break;
      }
      case 'LURED': {
        const target = lurePoint || turkey;
        if (this.stepToward(dt, target, 0.8, room, bounds) && !lurePoint) this.state = 'PATROL';
        break;
      }
      case 'CHASE': {
        this.stateTime = sees ? 0 : this.stateTime;
        this.stepToward(dt, turkey, this.kind === 'hound' ? 1.12 : 1.0, room, bounds);
        if (this.kind === 'hound' && this.barkCooldown <= 0) { events.push('bark'); this.barkCooldown = 1.6; }
        if (dist(this, turkey) < this.r + turkey.r - 6 && !turkey.hidden) events.push('caught');
        break;
      }
      case 'SEARCH': {
        const p = this.searchPoints[0];
        if (!p || this.stateTime > 4.5) { this.state = 'PATROL'; this.detection = 0; }
        else if (this.stepToward(dt, p, 0.7, room, bounds)) this.searchPoints.shift();
        break;
      }
    }
    return events;
  }
}
