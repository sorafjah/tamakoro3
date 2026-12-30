import { CFG, VERSION } from './cfg.js?v=20261230b';
import { LEVELS, GROUPS } from './levels.js?v=20261230b';
import { Sim } from './sim.js?v=20261230b';
import { View } from './view.js?v=20261230b';
import { Audio2 } from './audio.js?v=20261230b';
import { down, lean, toScreen, guessAngle, curve } from './tilt.js?v=20261230b';
const $ = (s) => document.querySelector(s), root = $('#root'), sim = new Sim(), view = new View($('#gl')), au = new Audio2();
const TOUCH = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const star = (on) => `<svg class="st${on ? ' on' : ''}" viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z"/></svg>`;
const G = window.__game = { state: 'help', sim, view, frames: 0, ready: false, best: {}, mode: 'tilt', fix: 0 };

/* ---- 画面の配置。lockA=遊び始めたときの画面の向き。遊んでいる間は、画面が回っても中身を回し返す ---- */
let lockA = 0, curA = 0, seen = '', W = 0, H = 0, freeze = 0;
const locked = () => ['ready', 'play', 'clear', 'timeup'].includes(G.state);
const reported = () => (typeof window.orientation === 'number' ? window.orientation : screen.orientation?.angle || 0);
function readAngle(force) {
  const f = $('#full'), land = f.clientWidth > f.clientHeight, key = reported() + '/' + land; if (key === seen && !force) return false;
  const was = curA, first = !seen; seen = key; curA = guessAngle(reported(), land, IOS, G.now); return !first && was !== curA;
}
function layout() {
  if (readAngle(false) && locked()) freeze = 0.6; if (!locked()) lockA = curA;
  const f = $('#full'), sw = f.clientWidth, sh = f.clientHeight, turn = ((lockA - curA) % 360 + 360) % 360, sideways = turn % 180 !== 0;
  W = sideways ? sh : sw; H = sideways ? sw : sh; Object.assign(root.style, { width: W + 'px', height: H + 'px', transform: `translate(${(sw - W) / 2}px,${(sh - H) / 2}px) rotate(${turn}deg)` });
  const c = getComputedStyle($('#insets')), e = [c.paddingTop, c.paddingRight, c.paddingBottom, c.paddingLeft].map(parseFloat), I = e.map((_, i) => Math.max(8, e[(i + turn / 90) % 4] + (e[(i + turn / 90) % 4] ? 2 : 0)));
  const port = W < H, fs = Math.max(13, Math.min(24, Math.min(W / (port ? 25 : 42), H / (port ? 38 : 22)))), side = Math.max(98, Math.min(170, W * 0.135));
  const tb = port || W / H < 1.55; root.className = (port ? 'port ' : 'land ') + (tb ? 'tb' : 'lr'); // iPad の横向きは、台を大きくするためボタンを上下に置く
  const S = root.style; S.setProperty('--f', fs + 'px'); S.setProperty('--side', side + 'px'); const ic = Math.max(44, Math.min(58, fs * 2.4)); S.setProperty('--ic', ic + 'px'); ['t', 'r', 'b', 'l'].forEach((k, i) => S.setProperty('--' + k, I[i] + 'px')); S.setProperty('--tt', tb ? '56px' : '4px');
  view.port = port; const top = I[0] + Math.max(52, fs * 2.9), bot = I[2] + Math.max(66, ic + 18);
  view.size(W, H, tb ? { x: I[3], y: top, w: W - I[1] - I[3], h: H - top - bot } : { x: I[3] + side + 4, y: I[0], w: W - I[1] - I[3] - side * 2 - 8, h: H - I[0] - I[2] }); G.turn = turn;
}
const relayout = () => { layout(); setTimeout(layout, 120); setTimeout(layout, 500); };
addEventListener('resize', layout); addEventListener('orientationchange', relayout); screen.orientation?.addEventListener?.('change', relayout);

/* ---- 傾き ---- */
G.now = null; let flatG = null, needFlat = true, seenTilt = 0, listening = false, lastE = 0;
function onTilt(e) {
  if (e.beta === null || e.gamma === null || e.beta === undefined) return; const g = down(e.beta, e.gamma), t = performance.now(), k = G.now ? 1 - Math.exp(-Math.min(0.1, (t - lastE) / 1000) / CFG.tilt.smooth) : 1; lastE = t; seenTilt++;
  const p = G.now || g, m = p.map((v, i) => v + (g[i] - v) * k), n = Math.hypot(...m) || 1; G.now = m.map((v) => v / n);
}
const listen = () => { if (!listening) { listening = true; addEventListener('deviceorientation', onTilt); } };
// 許可は、ボタンを押したその場で聞かないと iPad では出ない
async function askTilt() { const D = window.DeviceOrientationEvent; if (!D) return 'none'; if (typeof D.requestPermission === 'function') { let r; try { r = await D.requestPermission(); } catch { r = 'denied'; } if (r !== 'granted') return 'denied'; } listen(); if (!TOUCH) return seenTilt ? 'ok' : 'none'; for (let i = 0; i < 15 && !seenTilt; i++) await new Promise((r) => setTimeout(r, 100)); return seenTilt ? 'ok' : 'none'; }
function setFlat() { if (!G.now) return false; flatG = G.now.slice(); needFlat = false; return true; }
const keys = {}; let drag = null;
function tiltNow() { // 画面の 右・手前 に 0〜1
  const kx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), ky = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0); if (kx || ky) { const m = Math.hypot(kx, ky); return [kx / m, ky / m]; }
  if (G.force) return G.force; if (drag) return drag.v; if (G.mode !== 'tilt' || !G.now || !flatG) return [0, 0];
  return curve(toScreen(lean(flatG, G.now), (lockA + G.fix) % 360), CFG.tilt.dead, CFG.speed[sim.speed].full);
}

/* ---- 進行 ---- */
let stT = 0, wakeL = null, bigT = 0, toastT = 0; const ovs = [...document.querySelectorAll('.ov')];
const toast = (h, s = 2.2) => { $('#toast').innerHTML = h; $('#toast').classList.add('show'); toastT = s; };
const big = (h, s) => { $('#big').innerHTML = h; $('#big').classList.add('show'); bigT = s; };
function show(st) { G.state = st; ovs.forEach((o) => o.classList.toggle('show', o.id === st)); if (st !== 'play' && st !== 'ready') au.roll(0); layout(); }
async function awake() { try { if (!wakeL) { wakeL = await navigator.wakeLock?.request('screen'); wakeL?.addEventListener('release', () => { wakeL = null; }); } } catch { wakeL = null; } } // 触らずに遊ぶので、画面が消えないようにする
function start(i) {
  readAngle(true); lockA = curA; sim.load(i); view.load(sim.lv); show('ready'); stT = 0.9; big(`レベル ${i + 1}`, 0.8); hud(true); awake(); screen.orientation?.lock?.(screen.orientation.type)?.catch?.(() => {});
  if (i === 7) setTimeout(() => toast('<ruby>赤<rt>あか</rt></ruby>い あなに おちないでね'), 900); if (i === 11) setTimeout(() => toast('<ruby>赤<rt>あか</rt></ruby>い てきに さわらないでね'), 900);
}
let back = null; // 説明や設定を開いたとき、もどる先
function open(id) { if (G.state === id) return; if (locked()) back = G.state; show(id); if (id === 'levels') grid(); if (id === 'set') setUI(); }
function close() { if (!back) return start(sim.i); const b = back; back = null; if (b === 'play' || b === 'ready') { readAngle(true); lockA = curA; stT = 0.5; show('ready'); } else show(b); }
let begun = false;
async function begin() {
  au.start(); awake(); if (begun) return close(); const r = await askTilt(); if (begun) return;
  if (r === 'denied') return show('ask'); begun = true; if (r === 'none') G.mode = 'drag'; start(0); if (r === 'none') hint();
}
const hint = () => toast(TOUCH ? '<ruby>指<rt>ゆび</rt></ruby>で なぞると <ruby>転<rt>ころ</rt></ruby>がるよ' : '← ↑ ↓ → キーで <ruby>転<rt>ころ</rt></ruby>がるよ', 4);
let hs = '', ht = '';
function hud(all) {
  const s = sim.lv.stars.map((_, i) => star(i < sim.stars)).join(''); if (all || s !== hs) { $('#stars').innerHTML = hs = s; if (!all && sim.stars) $('#stars').children[sim.stars - 1].classList.add('pop'); }
  if (all) $('#lvN').textContent = sim.i + 1; const q = Math.ceil(sim.left - 1e-6), t = `${q / 60 | 0}:${String(q % 60).padStart(2, '0')}`; if (all || t !== ht) { $('#tm').textContent = ht = t; $('#time').className = sim.limit ? (q <= 15 ? 'few' : '') : 'no'; }
}
function grid() {
  $('#grid').innerHTML = LEVELS.map((l, i) => { const b = G.best[i], n = (l.text.match(/\*/g) || []).length; return `<button class="${l.group}${i === sim.i ? ' now' : ''}" data-i="${i}" aria-label="レベル${i + 1}"><b>${i + 1}</b><div class="ck">${n ? [0, 1, 2].map((k) => star(b > k)).join('') : b === undefined ? '' : 'クリア'}</div></button>`; }).join('');
  if (!$('.lg')) $('#grid').insertAdjacentHTML('afterend', `<div class="lg">${GROUPS.map((g) => `<span><i style="background:${{ open: '#a9dc9f', maze: '#e5bd7c', hole: '#93bfec', foe: '#b9a4ee' }[g.key]}"></i>${g.name}</span>`).join('')}</div>`);
}
function setUI() { const on = (id, v) => document.querySelectorAll(id + ' button').forEach((b) => b.classList.toggle('on', b.dataset.v === String(v))); on('#sSpeed', sim.speed); on('#sTime', sim.limit / 60); on('#sIn', G.mode); $('#fixRow').style.display = G.mode === 'tilt' ? '' : 'none'; $('#fixN').textContent = G.fix + '°'; }
$('#sTime').innerHTML = CFG.time.list.map((m) => `<button data-v="${m}">${m ? m + '<ruby>分<rt>' + ({ 2: 'ふん', 5: 'ふん' }[m] || 'ぷん') + '</rt></ruby>' : 'なし'}</button>`).join('');
const seg = (id, f) => $(id).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { f(b.dataset.v); au.tap(); setUI(); } });
seg('#sSpeed', (v) => { sim.speed = v; }); seg('#sTime', (v) => { sim.setLimit(v * 60); if (back === 'timeup') back = 'play'; hud(true); });
seg('#sIn', async (v) => { if (v === 'drag') { G.mode = 'drag'; return; } const r = await askTilt(); if (r === 'ok') { G.mode = 'tilt'; needFlat = true; } else toast('この きかいでは <ruby>傾<rt>かたむ</rt></ruby>きが <ruby>使<rt>つか</rt></ruby>えません'); setUI(); });
const on = (id, f) => $(id).addEventListener('click', () => { au.start(); au.tap(); f(); });
on('#go', begin); on('#askRe', begin); on('#askFin', () => { begun = true; G.mode = 'drag'; start(0); hint(); });
on('#bHelp', () => open('help')); on('#bSet', () => open('set')); on('#bLv', () => open('levels')); on('#bRe', () => start(sim.i));
on('#bSnd', () => { au.mute(!au.on); $('#bSnd').classList.toggle('mute', !au.on); });
on('#bFlat', () => { if (G.mode !== 'tilt') return hint(); readAngle(true); lockA = curA; if (setFlat()) { sim.ball.vx = sim.ball.vy = 0; au.flat(); toast('<ruby>今<rt>いま</rt></ruby>の <ruby>持<rt>も</rt></ruby>ち<ruby>方<rt>かた</rt></ruby>が <ruby>平<rt>たい</rt></ruby>らです', 1.5); } layout(); });
on('#bFix', () => { G.fix = (G.fix + 90) % 360; setUI(); });
on('#next', () => (sim.i + 1 < LEVELS.length ? start(sim.i + 1) : open('levels'))); on('#again', () => start(sim.i)); on('#toLv', () => open('levels')); on('#tuLv', () => open('levels')); on('#tuRe', () => start(sim.i)); on('#more', () => { sim.more(); stT = 0.5; show('ready'); });
document.querySelectorAll('.x').forEach((b) => b.addEventListener('click', () => { au.tap(); close(); }));
$('#grid').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { au.start(); au.tap(); back = null; start(+b.dataset.i); } });

/* ---- 指・キー ---- */
const loc = (x, y) => { const f = $('#full'), a = -(G.turn || 0) * Math.PI / 180, dx = x - f.clientWidth / 2, dy = y - f.clientHeight / 2; return [dx * Math.cos(a) - dy * Math.sin(a) + W / 2, dx * Math.sin(a) + dy * Math.cos(a) + H / 2]; };
const gl = $('#gl'), pad = $('#pad'), endDrag = (e) => { if (drag && (!e || e.pointerId === drag.id)) { drag = null; pad.style.display = 'none'; } };
gl.addEventListener('pointerdown', (e) => { if (G.mode !== 'drag' || drag) return; const p = loc(e.clientX, e.clientY); drag = { id: e.pointerId, p, v: [0, 0] }; try { gl.setPointerCapture(e.pointerId); } catch { /* なし */ } Object.assign(pad.style, { display: 'block', left: p[0] + 'px', top: p[1] + 'px' }); pad.firstChild.style.transform = ''; });
gl.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; const p = loc(e.clientX, e.clientY); let x = (p[0] - drag.p[0]) / 55, y = (p[1] - drag.p[1]) / 55; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } drag.v = m < 0.12 ? [0, 0] : [x, y]; pad.firstChild.style.transform = `translate(${x * 40}px,${y * 40}px)`; });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach((k) => gl.addEventListener(k, endDrag));
addEventListener('keydown', (e) => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys[k] = true; if (k.startsWith('Arrow')) e.preventDefault(); if (e.repeat) return; if (k === 'r' && ['play', 'ready'].includes(G.state)) start(sim.i); if ((k === 'Enter' || k === ' ') && document.activeElement?.tagName !== 'BUTTON') { const b = $('.ov.show .go'); if (b) { e.preventDefault(); b.click(); } } if (k === 'Escape' && ['levels', 'set'].includes(G.state)) close(); });
addEventListener('keyup', (e) => { keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; endDrag(); });
document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
for (const k of ['gesturestart', 'gesturechange', 'contextmenu', 'dblclick']) document.addEventListener(k, (e) => e.preventDefault(), { passive: false });
let lt = 0; document.addEventListener('touchend', (e) => { if (e.timeStamp - lt < 300 && !e.target.closest?.('button')) e.preventDefault(); lt = e.timeStamp; }, { passive: false });
document.addEventListener('visibilitychange', () => { if (document.hidden) { au.c?.suspend?.(); if (['play', 'ready'].includes(G.state)) { stT = 0.8; show('ready'); } } else { au.c?.resume?.(); if (begun) awake(); } });

/* ---- 毎フレーム ---- */
function frame(dt) {
  G.frames++; if (bigT > 0 && (bigT -= dt) <= 0) $('#big').classList.remove('show'); if (toastT > 0 && (toastT -= dt) <= 0) $('#toast').classList.remove('show');
  let t = tiltNow(); if (freeze > 0) freeze -= dt; const lively = G.state === 'play' && freeze <= 0;
  if (G.state === 'ready') { t = [0, 0]; stT -= dt; if (stT <= 0) { if (needFlat) setFlat(); G.state = 'play'; } }
  if (lively) {
    sim.step(dt, view.port ? t[1] : t[0], view.port ? -t[0] : t[1]);
    for (const e of sim.ev.splice(0)) { if (e.k === 'bump') au.bump(e.v); else if (e.k === 'star') au.star(e.n); else if (e.k === 'flag') au.flag(); else if (e.k === 'fall') au.fall(); else if (e.k === 'foe') au.foe(); else if (e.k === 'goal') { au.goal(); view.party(); } else if (e.k === 'time') { au.time(); show('timeup'); } else if (e.k === 'done') done(); }
    au.roll(sim.mode === 'roll' ? Math.hypot(sim.ball.vx, sim.ball.vy) : 0); hud();
  } else if (G.state === 'play') au.roll(0);
  const show_ = ['play', 'ready'].includes(G.state) ? t : [0, 0]; $('#bub i').style.transform = `translate(${(show_[0] * 0.85).toFixed(2)}em,${(show_[1] * 0.85).toFixed(2)}em)`; view.draw(sim, dt, show_[0], show_[1]); G.t2 = t;
}
function done() { G.best[sim.i] = Math.max(G.best[sim.i] || 0, sim.stars); const last = sim.i === LEVELS.length - 1, all = LEVELS.every((_, i) => G.best[i] !== undefined); $('#clT').textContent = all ? 'ぜんぶ クリア！ すごい！' : 'クリア！'; $('#clS').innerHTML = sim.lv.stars.map((_, i) => star(i < sim.stars)).join(''); $('#next').textContent = last ? 'レベルへ' : 'つぎへ'; $('#toLv').style.display = last ? 'none' : ''; show('clear'); }
let run = true, prev = 0, slow = 0, cnt = 0; function loop(t) { if (!run) return; requestAnimationFrame(loop); const raw = (t - prev) / 1000; prev = t; const dt = Math.min(1 / 30, Math.max(0, raw)); frame(dt); if (raw < 0.2) { cnt++; slow += raw; if (cnt >= 90) { if (slow / cnt > 1 / 38) view.lower(); cnt = slow = 0; } } }
G.api = { tick(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) frame(dt); }, get: () => ({ state: G.state, level: sim.i, ball: { ...sim.ball }, mode: sim.mode, stars: sim.stars, left: sim.left, turn: G.turn, lockA, curA, port: view.port, input: G.mode }), tilt: (x, y) => { G.force = x === undefined ? null : [x, y]; }, start, render: () => view.draw(sim, 0, 0, 0), stop: () => { run = false; }, play: () => { if (!run) { run = true; prev = performance.now(); requestAnimationFrame(loop); } }, open };
$('#ver').textContent = 'v' + VERSION; view.load(sim.lv); hud(true); layout(); document.fonts?.ready.then(layout); requestAnimationFrame((t) => { prev = t; loop(t); }); G.ready = true;
