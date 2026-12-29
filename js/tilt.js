// かたむきの計算（画面なしで動く）。
// 端末の向きの角度をそのまま使うと、立てて持ったときに値がとぶので、「重力の向き」に直してから比べる。
const D = Math.PI / 180;
export const down = (beta, gamma) => [Math.cos(beta * D) * Math.sin(gamma * D), -Math.sin(beta * D), -Math.cos(beta * D) * Math.cos(gamma * D)];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// 「平ら」と決めた重力 n が真下 [0,0,-1] に来るように回し、いまの重力 g がどれだけずれたかを角度（度）で返す（端末の x,y）
export function lean(n, g) {
  const z = [0, 0, -1], c = dot(n, z); let r;
  if (c < -0.999) r = [g[0], -g[1], -g[2]];
  else { const v = cross(n, z), k = 1 / (1 + c), a = cross(v, g), e = cross(v, a); r = [0, 1, 2].map((i) => g[i] + a[i] + e[i] * k); }
  const s = Math.hypot(r[0], r[1]), ang = Math.atan2(s, -r[2]) / D;
  return s < 1e-6 ? [0, 0] : [r[0] / s * ang, r[1] / s * ang];
}
// 端末の x,y を、画面の右・手前に直す（angle=画面の向き 0/90/180/270）
export function toScreen(v, angle) { const c = Math.round(Math.cos(angle * D)), s = Math.round(Math.sin(angle * D)); return [v[0] * c - v[1] * s, -(v[0] * s + v[1] * c)]; }
// 画面の向き。iPad では横向きでも 0 と返ることがあるため、重力（手前が低い）で見分ける
export function guessAngle(reported, landscape, ios, g) {
  const a = ((Math.round(reported / 90) * 90) % 360 + 360) % 360; if (!(ios && landscape && a === 0)) return a;
  if (!g || Math.hypot(g[0], g[1]) < 0.15) return 90;
  return [90, 270, 0].map((q) => [toScreen(g, q)[1], q]).sort((p, q) => q[0] - p[0])[0][1];
}
// 角度の大きさ → 0〜1 の傾き
export function curve(v, dead, full) { const m = Math.hypot(v[0], v[1]); if (m <= dead) return [0, 0]; const k = Math.min(1, (m - dead) / (full - dead)) / m; return [v[0] * k, v[1] * k]; }
