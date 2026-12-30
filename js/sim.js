// 玉の動きとルール（画面なしで動く。x=右、y=手前。横長の台が基準）
import { CFG } from './cfg.js?v=20261230b';
import { parse } from './levels.js?v=20261230b';
export class Sim {
  constructor() { this.speed = 'mid'; this.limit = CFG.time.def * 60; this.load(0); }
  load(i) {
    this.lv = parse(i); this.i = i; this.t = 0; this.left = this.limit; this.tries = 0;
    this.got = this.lv.stars.map(() => false); this.flag = -1; this.over = false; this.ev = [];
    this.ball = { x: 0, y: 0, vx: 0, vy: 0 }; this.place();
  }
  place() { const p = this.flag < 0 ? this.lv.start : this.lv.flags[this.flag]; Object.assign(this.ball, { x: p[0], y: p[1], vx: 0, vy: 0 }); this.mode = 'roll'; this.wait = 0.35; }
  setLimit(sec) { this.limit = sec; this.left = sec ? Math.max(1, sec - this.t) : 0; this.over = false; }
  more() { this.left = CFG.time.more; this.over = false; }
  foe(k, t = this.t) { // てきは決まった道を時計どおりに往復する（ぶつかっても動きは変わらない）
    const f = this.lv.foes[k], d = Math.hypot(f[2] - f[0], f[3] - f[1]), T = CFG.enemy.base + d * CFG.enemy.per, s = 0.5 - 0.5 * Math.cos(2 * Math.PI * t / T);
    return [f[0] + (f[2] - f[0]) * s, f[1] + (f[3] - f[1]) * s];
  }
  // gx,gy：傾き（長さ1まで）
  step(dt, gx, gy) {
    if (this.over || this.mode === 'done') return;
    this.t += dt;
    if (this.mode !== 'roll') { // 落ちた・当たった・ゴールの短い演出
      this.wait -= dt; const b = this.ball, h = this.sink; if (h) { const k = Math.min(1, dt * 14); b.x += (h[0] - b.x) * k; b.y += (h[1] - b.y) * k; }
      if (this.wait <= 0) { if (this.mode === 'goal') { this.mode = 'done'; this.ev.push({ k: 'done' }); } else { this.place(); this.ev.push({ k: 'back' }); } }
      return;
    }
    if (this.limit) { this.left -= dt; if (this.left <= 0) { this.left = 0; this.over = true; this.ev.push({ k: 'time' }); return; } }
    if (this.wait > 0) { this.wait -= dt; return; }
    const n = Math.max(1, Math.ceil(dt / CFG.sub - 1e-6)); for (let k = 0; k < n && this.mode === 'roll'; k++) this.sub(dt / n, gx, gy);
  }
  sub(dt, gx, gy) {
    const b = this.ball, S = CFG.speed[this.speed], lv = this.lv, R = CFG.ball.r;
    const m = Math.hypot(gx, gy); if (m > 1) { gx /= m; gy /= m; }
    const ax = gx * S.acc * (gx * b.vx < 0 ? CFG.brake : 1), ay = gy * S.acc * (gy * b.vy < 0 ? CFG.brake : 1);
    b.vx += (ax - b.vx * CFG.drag) * dt; b.vy += (ay - b.vy * CFG.drag) * dt;
    for (const h of lv.holes) { const dx = h[0] - b.x, dy = h[1] - b.y, d = Math.hypot(dx, dy); if (d < CFG.hole.r && d > 1e-4) { b.vx += dx / d * CFG.hole.pull * dt; b.vy += dy / d * CFG.hole.pull * dt; } }
    const v = Math.hypot(b.vx, b.vy); if (v > S.max) { b.vx *= S.max / v; b.vy *= S.max / v; }
    b.x += b.vx * dt; b.y += b.vy * dt;
    for (let it = 0; it < 3; it++) {
      if (b.x < R) this.hit(R - b.x, 1, 0); if (b.x > lv.w - R) this.hit(b.x - lv.w + R, -1, 0);
      if (b.y < R) this.hit(R - b.y, 0, 1); if (b.y > lv.h - R) this.hit(b.y - lv.h + R, 0, -1);
      for (const w of lv.walls) {
        const ex = w[2] - w[0], ey = w[3] - w[1], u = Math.max(0, Math.min(1, ((b.x - w[0]) * ex + (b.y - w[1]) * ey) / (ex * ex + ey * ey)));
        const dx = b.x - w[0] - ex * u, dy = b.y - w[1] - ey * u, d = Math.hypot(dx, dy), q = R + CFG.wall;
        if (d < q && d > 1e-6) this.hit(q - d, dx / d, dy / d);
      }
    }
    lv.stars.forEach((s, k) => { if (!this.got[k] && Math.hypot(s[0] - b.x, s[1] - b.y) < CFG.star.get) { this.got[k] = true; this.ev.push({ k: 'star', n: this.stars, i: k }); } });
    lv.flags.forEach((s, k) => { if (this.flag !== k && Math.hypot(s[0] - b.x, s[1] - b.y) < 0.55) { this.flag = k; this.ev.push({ k: 'flag', i: k }); } });
    if (Math.hypot(lv.goal[0] - b.x, lv.goal[1] - b.y) < CFG.goal.get) return this.end('goal', 0.9, lv.goal);
    for (const h of lv.holes) if (Math.hypot(h[0] - b.x, h[1] - b.y) < CFG.hole.fall) return this.end('fall', 0.75, h);
    for (let k = 0; k < lv.foes.length; k++) { const f = this.foe(k); if (Math.hypot(f[0] - b.x, f[1] - b.y) < CFG.enemy.hit) return this.end('foe', 0.75, null); }
  }
  hit(d, nx, ny) {
    const b = this.ball; b.x += nx * d; b.y += ny * d; const vn = b.vx * nx + b.vy * ny;
    if (vn < 0) { const e = -vn > 0.5 ? CFG.bounce : 0; b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; if (-vn > 0.45) this.ev.push({ k: 'bump', v: -vn }); }
  }
  end(mode, wait, sink) { this.mode = mode; this.wait = wait; this.sink = sink; if (mode !== 'goal') this.tries++; this.ev.push({ k: mode }); }
  get stars() { return this.got.filter(Boolean).length; }
}
