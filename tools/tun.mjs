import {Sim} from '../js/sim.js';import {LEVELS} from '../js/levels.js';import {CFG} from '../js/cfg.js';
const X=(a,b,c,d)=>{const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0};let bad=0,cross=0,n=0,maxPen=0,nan=0;
for(let i=0;i<LEVELS.length;i++)for(const dt of[1/120,1/60,1/30]){const s=new Sim();s.speed='fast';s.limit=0;s.load(i);s.lv.holes=[];s.lv.foes=[];s.lv.goal=[-9,-9]; // 落ちずに ずっと転がす
 let a=0,p=[s.ball.x,s.ball.y];for(let k=0;k<300/dt;k++){if(k%(20+(k%37))===0)a=Math.random()*6.283;s.step(dt,Math.cos(a)*1.5,Math.sin(a)*1.5);const b=s.ball,q=[b.x,b.y];n++;if(!isFinite(b.x))nan++;
 if(b.x<CFG.ball.r-1e-3||b.y<CFG.ball.r-1e-3||b.x>s.lv.w-CFG.ball.r+1e-3||b.y>s.lv.h-CFG.ball.r+1e-3)bad++;
 for(const w of s.lv.walls){if(X(p,q,[w[0],w[1]],[w[2],w[3]]))cross++;const ex=w[2]-w[0],ey=w[3]-w[1],u=Math.max(0,Math.min(1,((b.x-w[0])*ex+(b.y-w[1])*ey)/(ex*ex+ey*ey)));maxPen=Math.max(maxPen,CFG.ball.r+CFG.wall-Math.hypot(b.x-w[0]-ex*u,b.y-w[1]-ey*u))}p=q}}
console.log({n,cross,外へ:bad,nan,めりこみ最大:maxPen.toFixed(4)});
