import {down,lean,toScreen,guessAngle,curve} from '../js/tilt.js';
// 端末の姿勢を行列で作り、「画面の右を下げる」「手前を下げる」が、どの持ち方・どの向きでも同じ答えになるか
const D=Math.PI/180;const eul=g=>{ // 重力 → beta,gamma
 const b=Math.asin(Math.max(-1,Math.min(1,-g[1]))),c=Math.cos(b);let ga=Math.atan2(g[0],-g[2]);let be=b;if(Math.abs(ga)>Math.PI/2){be=Math.PI-b;ga=Math.atan2(-g[0],g[2])}return[be/D,ga/D]};
let bad=0,n=0;for(const ang of[0,90,180,270])for(const pitch of[0,20,45,70,89])for(const[name,sx,sy]of[['右',1,0],['左',-1,0],['手前',0,1],['奥',0,-1]]){
 const right=toScreen([1,0],ang),up=[0,0];// 画面座標→端末座標（転置）
 const dev=(x,y)=>{const c=Math.round(Math.cos(ang*D)),s=Math.round(Math.sin(ang*D));return[x*c-y*s,-x*s-y*c]};
 const mk=(ax,ay)=>{const q=Math.tan(ax*D),r=Math.tan(ay*D),m=Math.hypot(q,r,1),v=dev(q/m,r/m);return[v[0],v[1],-1/m]};
 const n0=mk(0,pitch),g=down(...eul(mk(0,pitch)));const n1=down(...eul(n0));
 // n0 から 15度だけその方向へ
 const base=pitch*D,t=15*D;const v=sy?(()=>{const p=base+sy*t;const w=dev(0,Math.sin(p));return[w[0],w[1],-Math.cos(p)]})():(()=>{const w=dev(sx*Math.sin(t),Math.cos(t)*Math.sin(base));return[w[0],w[1],-Math.cos(t)*Math.cos(base)]})();
 const o=toScreen(lean(n1,down(...eul(v))),ang);n++;const good=(sx?o[0]*sx:o[1]*sy);const oth=Math.abs(sx?o[1]:o[0]);if(good<13||good>16||oth>4){bad++;console.log(ang,pitch,name,o.map(x=>x.toFixed(1)))}}
console.log({n,bad});
console.log('iPad横で0と返る',guessAngle(0,true,true,down(0,-30)),guessAngle(0,true,true,down(0,30)),guessAngle(0,true,true,down(0,0)),guessAngle(0,true,true,down(40,0)),guessAngle(90,true,true),guessAngle(-90,true,true),guessAngle(0,true,false));
