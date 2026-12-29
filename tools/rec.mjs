import {Sim} from '../js/sim.js';import {CFG} from '../js/cfg.js';import {LEVELS} from '../js/levels.js';
// 時間つきの道さがし → 人のようなおくれとぶれのある操作でたどる
const N=4; // 1マスを4つに分ける
function plan(sim,from,goal,t0,v){const lv=sim.lv,W=lv.w*N,H=lv.h*N,dtc=1/N/v,R=CFG.ball.r;
 const ok=new Uint8Array((W+1)*(H+1));for(let y=0;y<=H;y++)for(let x=0;x<=W;x++){const px=x/N,py=y/N;let g=px>=R&&py>=R&&px<=lv.w-R&&py<=lv.h-R;
  for(const w of lv.walls){const ex=w[2]-w[0],ey=w[3]-w[1],u=Math.max(0,Math.min(1,((px-w[0])*ex+(py-w[1])*ey)/(ex*ex+ey*ey)));if(Math.hypot(px-w[0]-ex*u,py-w[1]-ey*u)<R+CFG.wall)g=false}
  for(const h of lv.holes)if(Math.hypot(px-h[0],py-h[1])<.62)g=false;if(goal!==lv.goal&&Math.hypot(px-lv.goal[0],py-lv.goal[1])<.6)g=false;ok[y*(W+1)+x]=g}
 const sx=Math.round(from[0]*N),sy=Math.round(from[1]*N),T=700,seen=new Map(),q=[[sx,sy,0,null]];const foeHit=(x,y,k)=>{const t=t0+k*dtc;for(let i=0;i<lv.foes.length;i++)for(const e of[-.3,0,.3]){const f=sim.foe(i,t+e);if(Math.hypot(f[0]-x/N,f[1]-y/N)<.72)return true}return false};
 const D=[[1,0],[-1,0],[0,1],[0,-1],[0,0]];for(const c of q){const[x,y,k]=c;if(Math.hypot(x/N-goal[0],y/N-goal[1])<.2){const p=[];for(let n=c;n;n=n[3])p.push([n[0]/N,n[1]/N]);return{p:p.reverse(),dtc}}
  if(k>T)continue;for(const[a,b]of D){if(!a&&!b&&!lv.foes.length)continue;const X=x+a,Y=y+b;if(X<0||Y<0||X>W||Y>H||!ok[Y*(W+1)+X])continue;const key=lv.foes.length?(k+1)*100000+Y*(W+1)+X:Y*(W+1)+X;if(seen.has(key)||foeHit(X,Y,k+1))continue;seen.set(key,1);q.push([X,Y,k+1,c])}}return null}
export function play(i,{speed='mid',stars=true,delay=.18,noise=.12,v=1.3,seed=1,limit=0,rec=null}={}){const s=new Sim();s.speed=speed;s.limit=limit;s.load(i);let r=seed*7919;const rnd=()=>(r=(r*16807)%2147483647)/2147483647-.5;
 const buf=[],dt=1/60;let P=null,t0=0,deaths=0,nx=0,ny=0,why='';
 while(s.t<200&&s.mode!=='done'&&!s.over){if(s.mode==='roll'&&s.wait<=0){
   if(!P){const tg=stars?s.lv.stars.filter((_,k)=>!s.got[k]).concat(s.lv.flags.filter((_,k)=>s.flag<k)):[];let best=null;for(const g of(tg.length?tg:[s.lv.goal])){const p=plan(s,[s.ball.x,s.ball.y],g,s.t,v);if(p&&(!best||p.p.length<best.p.length))best=p}if(!best){why='noplan';P={p:[[s.ball.x,s.ball.y]],dtc:.3}}else P=best;t0=s.t}
   const u=(s.t-t0)/P.dtc,k=Math.min(P.p.length-1,u|0),a=P.p[k],b=P.p[Math.min(P.p.length-1,k+1)],f=u-(u|0);const tx=a[0]+(b[0]-a[0])*(k<P.p.length-1?f:0),ty=a[1]+(b[1]-a[1])*(k<P.p.length-1?f:0);
   if(u>P.p.length+4/P.dtc*.25||Math.hypot(tx-s.ball.x,ty-s.ball.y)>1.0){P=null;continue}
   const S=CFG.speed[speed];nx+=(rnd()*noise*4-nx)*.1;ny+=(rnd()*noise*4-ny)*.1;const vx=(b[0]-a[0])/P.dtc,vy=(b[1]-a[1])/P.dtc;
   buf.push([(5*(tx-s.ball.x)+2.4*(vx-s.ball.vx)+vx)/S.acc+nx,(5*(ty-s.ball.y)+2.4*(vy-s.ball.vy)+vy)/S.acc+ny]);
  }else buf.push([0,0]);
  const g=buf.length>delay/dt?buf.shift():[0,0];const n0=s.stars;if(rec)rec.push([+g[0].toFixed(4),+g[1].toFixed(4)]);s.step(dt,...(rec?rec.at(-1):g));for(const e of s.ev){if(e.k==='fall'||e.k==='foe'){deaths++;P=null}if(e.k==='star'||e.k==='flag')P=null}s.ev.length=0}
 return{ok:s.mode==='done',t:+s.t.toFixed(1),deaths,stars:s.stars+'/'+s.lv.stars.length,why}}
if(process.argv[1].endsWith('bal.mjs')){for(const [sp,name,o]of[['slow','ていねい',{v:.9}],['mid','ていねい',{v:1.2}],['fast','ていねい',{v:1.4}],['mid','ざつ',{v:1.1,delay:.3,noise:.9}],['fast','ざつ',{v:1.2,delay:.28,noise:.7}]]){const L=[];for(let i=0;i<LEVELS.length;i++){const r=[1,2,3,4].map(seed=>play(i,{speed:sp,seed,...o}));const a=k=>(r.reduce((s,x)=>s+x[k],0)/4).toFixed(1);L.push(`${i+1}:${r.filter(x=>x.ok).length}/4 ${a('t')}s 失敗${a('deaths')} ★${r.map(x=>x.stars[0]).join('')} ${r.find(x=>x.why)?.why||''}`)}console.log(sp,name+'\n '+L.join('\n '))}}