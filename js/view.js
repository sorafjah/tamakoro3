// 見た目（three.js）。絵もようは Canvas で作る
import * as T from './three.js?v=20261230b';
import { CFG } from './cfg.js?v=20261230b';
const LOOK = {
  open: { bg: ['#dff3e3', '#9fd0b4'], floor: '#8fcf86', floor2: '#84c67c', wall: '#fff6e0', rim: '#b9824f', kind: 'felt' },
  maze: { bg: ['#fdeed6', '#e2b98a'], floor: '#edc890', floor2: '#dfb477', wall: '#8f5630', rim: '#6f4024', kind: 'wood' },
  hole: { bg: ['#dcebfb', '#8fb4dc'], floor: '#8cbbe6', floor2: '#80b0de', wall: '#fdfdff', rim: '#35608f', kind: 'felt' },
  foe: { bg: ['#ece4fb', '#ab98d8'], floor: '#c6b6ee', floor2: '#bbaae6', wall: '#5b4799', rim: '#443379', kind: 'felt' },
};
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
function floorTex(L, w, h) {
  const p = 72; return cv(w * p, h * p, (g, W, H) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { g.fillStyle = (x + y) % 2 ? L.floor : L.floor2; g.fillRect(x * p, y * p, p, p); }
    if (L.kind === 'wood') { g.lineWidth = 1.5; for (let i = 0; i < H / 5; i++) { g.strokeStyle = `rgba(120,70,20,${0.04 + Math.random() * 0.08})`; const y = Math.random() * H; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 40) g.lineTo(x, y + Math.sin(x / 130 + i) * 4); g.stroke(); } }
    else for (let i = 0; i < W * H / 60; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.035)'; g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
  });
}
const ballTex = () => cv(512, 256, (g, W, H) => { // もようで転がりが見えるようにする
  g.fillStyle = '#ff7a2f'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fffaf0'; for (let k = 0; k < 4; k++) { g.beginPath(); for (let y = 0; y <= H; y += 8) g.lineTo(k * 128 + Math.sin(y / H * 6.28) * 26, y); for (let y = H; y >= 0; y -= 8) g.lineTo(k * 128 + 50 + Math.sin(y / H * 6.28) * 26, y); g.fill(); }
});
export class View {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.05;
    const s = this.s = new T.Scene(); this.cam = new T.PerspectiveCamera(28, 1, 1, 200);
    const e = new T.Scene(); e.background = new T.Color('#8d99a8'); const lamp = (x, y, z, w, h, c) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(4), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); }; lamp(-4, 7, -3, 5, 5, '#fff'); lamp(6, 4, 3, 3, 4, '#ffe2bd'); lamp(0, 5, 7, 6, 2, '#cfe4ff');
    const pm = new T.PMREMGenerator(r); s.environment = pm.fromScene(e, 0.035).texture; s.environmentIntensity = 0.55;
    s.add(new T.HemisphereLight('#ffffff', '#c9b9a8', 0.9)); const d = this.sun = new T.DirectionalLight('#fff3df', 2.1); d.castShadow = true; d.shadow.mapSize.set(1024, 1024); d.shadow.radius = 4; d.shadow.bias = -0.0006; d.shadow.normalBias = 0.02; s.add(d, d.target);
    this.table = new T.Mesh(new T.PlaneGeometry(90, 90), new T.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.2 })); this.table.rotation.x = -Math.PI / 2; this.table.position.y = -2.8; this.table.receiveShadow = true; s.add(this.table);
    this.lean = new T.Group(); this.turn = new T.Group(); this.lean.add(this.turn); s.add(this.lean);
    this.ball = new T.Mesh(new T.SphereGeometry(CFG.ball.r, 40, 28), new T.MeshPhysicalMaterial({ map: ballTex(), roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 })); this.ball.castShadow = true;
    const n = 90, q = this.conf = new T.InstancedMesh(new T.PlaneGeometry(0.16, 0.1), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }), n); q.frustumCulled = false; q.visible = false; const cs = ['#ff5d5d', '#ffc531', '#3ecf7a', '#4aa8ff', '#c07bff']; this.cp = []; for (let i = 0; i < n; i++) { q.setColorAt(i, new T.Color(cs[i % 5])); this.cp.push({ p: new T.Vector3(), v: new T.Vector3(), a: 0, w: 0 }); } this.lean.add(q);
    this.lx = this.ly = 0; this.t = 0; this.port = false; this.dpr = Math.min(2, window.devicePixelRatio || 1); this.last = null; this.m = new T.Matrix4(); this.o = new T.Object3D();
  }
  load(lv) {
    if (this.lvl) { this.turn.remove(this.lvl); this.lvl.traverse((o) => { o.geometry?.dispose(); if (o !== this.ball && o.material) { o.material.map?.dispose(); o.material.dispose(); } }); this.lvl.remove(this.ball); }
    // 玉の形は使い回すので、作り直しておく
    this.ball.geometry = new T.SphereGeometry(CFG.ball.r, 40, 28);
    const L = LOOK[lv.group], g = this.lvl = new T.Group(); this.lv = lv; g.position.set(-lv.w / 2, 0, -lv.h / 2); this.turn.add(g);
    this.table.material.map?.dispose(); this.table.material.map = cv(512, 512, (c) => { const k = c.createRadialGradient(256, 256, 10, 256, 256, 150); k.addColorStop(0, L.bg[0]); k.addColorStop(1, L.bg[1]); c.fillStyle = k; c.fillRect(0, 0, 512, 512); }); this.table.material.needsUpdate = true;
    const M = (o) => new T.MeshStandardMaterial({ roughness: 0.65, ...o }), add = (geo, mat, cast, recv) => { const m = new T.Mesh(geo, mat); m.castShadow = !!cast; m.receiveShadow = !!recv; g.add(m); return m; };
    // ゆか：あなは本当にくりぬく
    const fs = new T.Shape([[0, 0], [lv.w, 0], [lv.w, lv.h], [0, lv.h]].map((p) => new T.Vector2(...p))); const cut = (p, r) => { const h = new T.Path(); h.absarc(p[0], p[1], r, 0, Math.PI * 2, true); fs.holes.push(h); };
    lv.holes.forEach((p) => cut(p, CFG.hole.r)); cut(lv.goal, CFG.goal.r);
    const flat = (geo) => { geo.rotateX(Math.PI / 2); return geo; };
    const fg = new T.ShapeGeometry(fs, 28), uv = fg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / lv.w, 1 - uv.getY(i) / lv.h);
    const fm = add(flat(fg), M({ map: floorTex(L, lv.w, lv.h), roughness: 0.85, side: T.BackSide }), 0, 1); { const nn = fm.geometry.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, -1, 0); }
    // あな：ななめのふち → 深くなるほど暗い筒 → 底。まわりに立体の輪っか
    const pit = (p, r, c) => {
      const lip = add(new T.CylinderGeometry(r, r * 0.8, 0.2, 40, 1, true), M({ color: c.lip, roughness: 0.45, side: T.BackSide }), 0, 1); lip.position.set(p[0], -0.1, p[1]);
      const t = cv(4, 128, (g2) => { const k = g2.createLinearGradient(0, 0, 0, 128); k.addColorStop(0, c.top); k.addColorStop(1, c.deep); g2.fillStyle = k; g2.fillRect(0, 0, 4, 128); g2.fillStyle = c.line; for (let i = 0; i < 4; i++) { g2.globalAlpha = 0.5 - i * 0.11; g2.fillRect(0, 14 + i * 28, 4, 7); } });
      const tube = add(new T.CylinderGeometry(r * 0.8, r * 0.62, 1.1, 40, 1, true), new T.MeshBasicMaterial({ map: t, side: T.BackSide })); tube.position.set(p[0], -0.75, p[1]);
      const u = add(new T.CircleGeometry(r * 0.64, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: c.deep })); u.position.set(p[0], -1.29, p[1]);
      const o = add(new T.TorusGeometry(r + 0.035, c.w, 14, 48).rotateX(Math.PI / 2), M({ color: c.ring, roughness: 0.3, emissive: c.ring, emissiveIntensity: 0.12 }), 1, 1); o.position.set(p[0], 0.03, p[1]);
    };
    const ring = (p, r, w, mat, y = 0.012) => { const m = add(new T.RingGeometry(r, r + w, 40).rotateX(-Math.PI / 2), mat, 0, 1); m.position.set(p[0], y, p[1]); return m; };
    lv.holes.forEach((p) => pit(p, CFG.hole.r, { lip: '#8a4a3c', top: '#6b3a35', deep: '#0a0508', line: '#d98a6a', ring: '#ff6b45', w: 0.06 }));
    // ゴール：緑に光る輪と旗
    pit(lv.goal, CFG.goal.r, { lip: '#35d684', top: '#22b56c', deep: '#065a34', line: '#b6ffd8', ring: '#12b76a', w: 0.065 });
    this.halo = ring(lv.goal, CFG.goal.r + 0.06, 0.13, new T.MeshBasicMaterial({ color: '#2ee58b', transparent: true, opacity: 0.5, depthWrite: false }), 0.016);
    // わく と かべ
    const rim = new T.Shape(), a = 0.3, rr = 0.28, W = lv.w, H = lv.h; rim.moveTo(-a + rr, -a); rim.lineTo(W + a - rr, -a); rim.quadraticCurveTo(W + a, -a, W + a, -a + rr); rim.lineTo(W + a, H + a - rr); rim.quadraticCurveTo(W + a, H + a, W + a - rr, H + a); rim.lineTo(-a + rr, H + a); rim.quadraticCurveTo(-a, H + a, -a, H + a - rr); rim.lineTo(-a, -a + rr); rim.quadraticCurveTo(-a, -a, -a + rr, -a);
    const inn = new T.Path(); inn.moveTo(0, 0); inn.lineTo(0, H); inn.lineTo(W, H); inn.lineTo(W, 0); inn.lineTo(0, 0); rim.holes.push(inn);
    const ex = (sh, h, y0, b, mat) => { const q = new T.ExtrudeGeometry(sh, { depth: h - b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 6 }); flat(q); const m = add(q, mat, 1, 1); m.position.y = y0 + h - b; return m; };
    ex(rim, 1.0, -0.62, 0.05, M({ color: L.rim, roughness: 0.5 }));
    // 台の影だけを落とす板（見えない）
    { const m = add(new T.BoxGeometry(W + a * 1.6, 0.1, H + a * 1.6), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), 1); m.position.set(W / 2, -0.55, H / 2); }
    const wh = 0.4, wr = CFG.wall, sh = lv.walls.map(([x0, y0, x1, y1]) => { const s = new T.Shape(); if (y0 === y1) { s.absarc(x1, y0, wr, -Math.PI / 2, Math.PI / 2); s.absarc(x0, y0, wr, Math.PI / 2, Math.PI * 1.5); } else { s.absarc(x0, y1, wr, 0, Math.PI); s.absarc(x0, y0, wr, Math.PI, Math.PI * 2); } return s; });
    if (sh.length) ex(sh, wh, 0, 0.03, M({ color: L.wall, roughness: 0.5 }));
    // 旗（ゴール=緑、中間=青）
    const flag = (x, z, c) => { const o = new T.Group(), p = new T.Mesh(new T.CylinderGeometry(0.028, 0.028, 1, 10), M({ color: '#ffffff' })); p.position.y = 0.5; p.castShadow = true; const s = new T.Shape([[0, 0], [0.5, 0.17], [0, 0.34]].map((q) => new T.Vector2(...q))), f = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), M({ color: c })); f.position.set(0.02, 0.64, 0); f.castShadow = true; o.add(p, f); o.position.set(x, 0, z); o.scale.setScalar(1.15); o.userData.f = f; g.add(o); return o; };
    this.gf = flag(lv.goal[0] + 0.33, lv.goal[1] - 0.33, '#12b76a');
    this.flags = lv.flags.map((p) => { const mat = new T.MeshBasicMaterial({ color: '#8db8f5' }); ring(p, 0.3, 0.09, mat); const f = flag(p[0] + 0.3, p[1] - 0.3, '#8db8f5'); f.userData.ring = mat; return f; });
    // 星
    const ss = new T.Shape(); for (let i = 0; i < 10; i++) { const an = i * Math.PI / 5 + Math.PI / 2, rd = i % 2 ? 0.12 : 0.27; ss[i ? 'lineTo' : 'moveTo'](Math.cos(an) * rd, Math.sin(an) * rd); }
    this.stars = lv.stars.map((p) => { const m = add(new T.ExtrudeGeometry(ss, { depth: 0.06, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 }), M({ color: '#ffc91f', emissive: '#c98a00', emissiveIntensity: 0.55, metalness: 0.2, roughness: 0.3 }), 1); m.position.set(p[0], 0.4, p[1]); m.userData.k = 1; return m; });
    // てき：道すじの点線も描く
    this.foes = lv.foes.map((f) => {
      const d = Math.hypot(f[2] - f[0], f[3] - f[1]), n = Math.round(d * 4), dm = new T.MeshBasicMaterial({ color: '#d6336c', transparent: true, opacity: 0.55 }); for (let i = 0; i <= n; i++) { const c = add(new T.CircleGeometry(i % n ? 0.04 : 0.08, 14).rotateX(-Math.PI / 2), dm); c.position.set(f[0] + (f[2] - f[0]) * i / n, 0.014, f[1] + (f[3] - f[1]) * i / n); }
      const o = new T.Group(), body = new T.Mesh(new T.SphereGeometry(0.27, 26, 18), M({ color: '#e0245e', roughness: 0.35 })); body.castShadow = true; o.add(body);
      const sp = new T.ConeGeometry(0.06, 0.15, 8), sm = M({ color: '#7d1038' }); for (let i = 0; i < 9; i++) { const an = i / 9 * 6.283, c = new T.Mesh(sp, sm), v = new T.Vector3(Math.cos(an), 0.1, Math.sin(an)); c.position.copy(v).multiplyScalar(0.31); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()); o.add(c); }
      const face = new T.Group(); for (const s of [-1, 1]) { const w = new T.Mesh(new T.SphereGeometry(0.085, 14, 10), M({ color: '#fff', roughness: 0.3 })), b = new T.Mesh(new T.SphereGeometry(0.045, 12, 8), M({ color: '#221' })); w.position.set(s * 0.1, 0.2, 0.13); b.position.set(s * 0.1, 0.255, 0.175); face.add(w, b); } o.add(face); o.userData.face = face; o.position.y = 0.28; g.add(o); return o;
    });
    g.add(this.ball); this.ball.quaternion.identity(); this.last = null; this.conf.visible = false;
    const R = Math.hypot(W, H) / 2 + 1, c = this.sun.shadow.camera; Object.assign(c, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 40 }); c.updateProjectionMatrix(); this.sun.position.set(-5, 14, -6);
    this.fit();
  }
  // box：玉の台を入れてよい場所（画面の点）
  size(w, h, box) { this.W = w; this.H = h; this.box = box; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.fit(); }
  fit() {
    if (!this.lv || !this.W) return; const { W, H, box: b, cam: c, lv } = this; this.turn.rotation.y = this.port ? -Math.PI / 2 : 0; c.aspect = W / H;
    const [w, h] = this.port ? [lv.h, lv.w] : [lv.w, lv.h], dir = new T.Vector3(0, Math.sin(1.27), Math.cos(1.27)), v = new T.Vector3(); let lo = 4, hi = 120, bb;
    const test = (d) => { c.position.copy(dir).multiplyScalar(d); c.lookAt(0, 0, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(); bb = [9, 9, -9, -9]; for (const x of [-w / 2 - 0.45, w / 2 + 0.45]) for (const z of [-h / 2 - 0.45, h / 2 + 0.45]) for (const y of [-0.6, 0.45]) { v.set(x, y, z).project(c); bb = [Math.min(bb[0], v.x), Math.min(bb[1], v.y), Math.max(bb[2], v.x), Math.max(bb[3], v.y)]; } return (bb[2] - bb[0]) * W / 2 < b.w && (bb[3] - bb[1]) * H / 2 < b.h; };
    for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (test(m)) hi = m; else lo = m; } test(hi);
    const e = c.projectionMatrix.elements; e[8] -= (b.x + b.w / 2) / W * 2 - 1 - (bb[0] + bb[2]) / 2; e[9] -= 1 - (b.y + b.h / 2) / H * 2 - (bb[1] + bb[3]) / 2; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); this.sun.shadow.needsUpdate = true;
  }
  party() { const g = this.lv.goal, x = g[0] - this.lv.w / 2, z = g[1] - this.lv.h / 2, p = this.port ? [-z, x] : [x, z]; this.conf.visible = true; this.ct = 0; for (const c of this.cp) { c.p.set(p[0], 0.3, p[1]); const a = Math.random() * 6.283, s = 1 + Math.random() * 3.5; c.v.set(Math.cos(a) * s, 4 + Math.random() * 4, Math.sin(a) * s); c.a = Math.random() * 6; c.w = (Math.random() - 0.5) * 14; } }
  draw(sim, dt, tx, ty) {
    this.t += dt; const k = 1 - Math.exp(-dt * 9), t = this.t, b = sim.ball; this.lx += (tx - this.lx) * k; this.ly += (ty - this.ly) * k; this.lean.rotation.set(this.ly * CFG.view.lean, 0, -this.lx * CFG.view.lean);
    const R = CFG.ball.r, m = sim.mode; let y = R, sc = 1;
    if (m === 'goal' || m === 'fall') { const u = 1 - sim.wait / (m === 'goal' ? 0.9 : 0.75); y = R - Math.min(1, u * 1.6) ** 2 * 1.3; sc = 1 - 0.3 * Math.min(1, u * 1.6); } else if (m === 'done') y = -9; else if (m === 'foe') { const u = 1 - sim.wait / 0.75; y = R + Math.sin(Math.min(1, u) * Math.PI) * 1.1; sc = 1 - u * u * 0.9; }
    if (sim.mode === 'roll' && sim.wait > 0 && sim.tries) sc = Math.min(1, 1.2 - sim.wait * 2);
    if (this.last && m === 'roll') { const dx = b.x - this.last[0], dz = b.y - this.last[1], d = Math.hypot(dx, dz); if (d > 1e-5 && d < 0.8) this.ball.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(dz / d, 0, -dx / d), d / R)); } this.last = [b.x, b.y];
    this.ball.position.set(b.x, y, b.y); this.ball.scale.setScalar(Math.max(0.05, sc)); this.ball.visible = m !== 'done';
    this.halo.scale.setScalar(1); this.halo.material.opacity = 0.35 + 0.3 * Math.sin(t * 3.5); const back = this.port ? Math.PI / 2 : 0;
    for (const f of [this.gf, ...this.flags]) { f.rotation.order = 'YXZ'; f.rotation.set(-0.95, back, Math.sin(t * 2.4) * 0.07); }
    this.flags.forEach((f, i) => { const on = sim.flag === i; f.userData.f.material.color.set(on ? '#2f80ff' : '#8db8f5'); f.userData.ring.color.set(on ? '#2f80ff' : '#8db8f5'); });
    this.stars.forEach((s, i) => { s.userData.k = Math.max(0, Math.min(1, s.userData.k + (sim.got[i] ? -dt * 4 : dt * 6))); const q = s.userData.k; s.visible = q > 0; s.rotation.set(-0.9, 0, 0); s.rotation.order = 'YXZ'; s.rotation.y = back + Math.sin(t * 1.8 + i) * 0.5; s.position.y = 0.42 + Math.sin(t * 2.6 + i) * 0.05 + (1 - q) * 1.2; s.scale.setScalar(0.4 + 0.6 * q); });
    this.foes.forEach((o, i) => { const p = sim.foe(i), n = sim.foe(i, sim.t + 0.1), dx = n[0] - p[0], dy = n[1] - p[1]; o.position.set(p[0], 0.28, p[1]); o.rotation.y = 0; if (Math.hypot(dx, dy) > 0.004) { const w = Math.atan2(dx, dy), c = o.userData.face.rotation.y; o.userData.face.rotation.y = c + Math.atan2(Math.sin(w - c), Math.cos(w - c)) * k; } });
    if (this.conf.visible) { this.ct += dt; this.cp.forEach((c, i) => { c.v.y -= 7 * dt; c.v.multiplyScalar(1 - dt * 0.7); c.p.addScaledVector(c.v, dt); c.a += c.w * dt; this.o.position.copy(c.p); this.o.rotation.set(c.a, c.a * 0.7, i); this.o.updateMatrix(); this.conf.setMatrixAt(i, this.o.matrix); }); this.conf.instanceMatrix.needsUpdate = true; if (this.ct > 3) this.conf.visible = false; }
    this.r.render(this.s, this.cam);
  }
  lower() { if (this.dpr > 1.3) this.dpr = 1.3; else if (this.dpr > 1) this.dpr = 1; else if (this.r.shadowMap.type !== T.BasicShadowMap && this.sun.shadow.mapSize.x > 512) { this.sun.shadow.mapSize.set(512, 512); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; } else return; this.size(this.W, this.H, this.box); }
}
