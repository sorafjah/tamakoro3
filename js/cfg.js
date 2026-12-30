// 調整値はここにまとめる（長さの単位は「マス」、時間は秒）
export const VERSION = '2026-12-30b';
export const CFG = {
  ball: { r: 0.26 },
  // 傾きの効き具合。acc=いちばん傾けたときの加速、max=最高の速さ、full=何度で最大になるか
  speed: {
    slow: { acc: 3.6, max: 2.4, full: 22 },
    mid:  { acc: 6.0, max: 3.9, full: 20 },
    fast: { acc: 9.5, max: 6.0, full: 17 },
  },
  tilt: { dead: 1.2, smooth: 0.07 },   // dead=この角度までは動かない、smooth=手ぶれをならす時間
  drag: 1.0,                           // 自然に止まる強さ
  brake: 1.7,                          // 逆に傾けたときは強めに止まる（遊びやすさのため）
  bounce: 0.32,
  wall: 0.09,                          // 壁の太さの半分
  hole: { r: 0.34, fall: 0.24, pull: 1.2 },  // fall=玉の中心がここまで入ると落ちる（見た目より甘い）
  goal: { r: 0.40, get: 0.42 },
  star: { get: 0.52 },
  enemy: { r: 0.29, hit: 0.50, base: 1.4, per: 2.3 }, // 往復の時間 = base + きょり*per
  sub: 1 / 240,
  time: { def: 2, list: [1, 2, 3, 5, 0], more: 60 },  // 分。0=なし。more=「つづける」で足す秒
  view: { lean: 0.16 },                // 台が傾いて見える大きさ（ラジアン）
};
