import{open}from'./lib.mjs';
const g=await open(1024,768,{dpr:1});const p=g.p,ok=[];p.setDefaultTimeout(8000);const T=(n,v)=>console.log((v?'○':'✗ ')+n);const get=()=>g.ev(()=>__game.api.get()),tick=n=>g.ev(n=>__game.api.tick(n),n);
const say=(b,ga)=>g.ev(([b,ga])=>{for(let i=0;i<30;i++){const e=new Event('deviceorientation');e.beta=b;e.gamma=ga;__now+=20;dispatchEvent(e)}},[b,ga]);
await g.ev(()=>{window.__now=1e6;performance.now=()=>__now;window.__ans='denied';window.DeviceOrientationEvent=class{static async requestPermission(){return __ans}};window.__or=90;Object.defineProperty(window,'orientation',{get:()=>__or,configurable:true})});
await p.tap('#go');await p.waitForTimeout(200);T('許可しない→案内',(await get()).state==='ask');await g.shot('/tmp/t/f-ask.jpg');
await g.ev(()=>{__ans='granted'});await p.tap('#askRe');await p.waitForTimeout(50);await say(0,-40);await p.waitForTimeout(400);let q=await get();T('許可→レベル1',q.state==='ready'&&q.input==='tilt');await tick(70);T('開始',(await get()).state==='play');
// 横向き(90)で手前に40度おこして持つ。いまの持ち方が平ら→動かない
await tick(60);q=await get();T('持った形のままなら動かない',Math.hypot(q.ball.vx,q.ball.vy)<.01);
const st=()=>g.ev(()=>{const G=__game;G.api.tick(20);const b=G.sim.ball;return[b.vx,b.vy,G.t2]});
// θ=90：画面の右 = 端末の -y、手前 = 端末の -x
await say(15,-40);let v=await st();T('右を下げる→右へ '+v.slice(0,2).map(x=>x.toFixed(2)),v[0]>.5&&Math.abs(v[1])<.3*v[0]);
await say(0,-55);await g.ev(()=>{__game.sim.ball.vx=__game.sim.ball.vy=0});v=await st();T('手前を下げる→手前へ '+v.slice(0,2).map(x=>x.toFixed(2)),v[1]>.5&&Math.abs(v[0])<.3*v[1]);
await say(0,-70);await p.tap('#bFlat');await g.ev(()=>{const b=__game.sim.ball;b.vx=b.vy=0});await tick(30);q=await get();T('平らにする→止まる',Math.hypot(q.ball.vx,q.ball.vy)<.01);
// 遊んでいる間に画面が回る（90→0、縦長に）
const a=await p.evaluate(()=>{const r=document.querySelector('#bFlat').getBoundingClientRect();return[r.x,r.y]});
await g.ev(()=>{__or=0});await p.setViewportSize({width:768,height:1024});await g.ev(()=>dispatchEvent(new Event('orientationchange')));await p.waitForTimeout(700);q=await get();T('回っても中身は端末に対して同じ turn='+q.turn,q.turn===90&&q.lockA===90&&!q.port);
await g.shot('/tmp/t/f-rot.jpg');await tick(60);await say(15,-70);await g.ev(()=>{const b=__game.sim.ball;b.vx=b.vy=0});v=await st();T('回ったあとも同じ傾きで右へ',v[0]>.4&&Math.abs(v[1])<.5*v[0]);
// 回った状態で画面のボタンが押せる → 平らにする で今の向きにそろう
await p.tap('#bFlat');await p.waitForTimeout(100);q=await get();T('平らにする→縦向きになおる',q.turn===0&&q.port);
await g.ev(()=>{const G=__game;G.api.start(1);G.api.tick(80)});await say(0,-70);await p.tap('#bFlat');await say(-15,-70);await g.ev(()=>{const b=__game.sim.ball;b.vx=b.vy=0});
// 縦(0)：beta 小さく＝上（奥）を下げる
v=await g.ev(()=>{const G=__game;G.sim.ball.x=4;G.sim.ball.y=2;G.api.tick(5);return G.t2});T('縦向き 奥を下げる '+v.map(x=>x.toFixed(2)),v[1]<-.3);
// 一時停止・設定・時間
await p.tap('#bSet');const l0=(await get()).left;await tick(60);T('設定中は時計が止まる',(await get()).left===l0);
await p.tap('#sTime button:nth-child(1)');T('1分',Math.abs((await get()).left-60)<3);await p.tap('#sSpeed button:nth-child(1)');T('ゆっくり',await g.ev(()=>__game.sim.speed==='slow'));await g.shot('/tmp/t/f-set.jpg');await p.tap('#set .x');
await tick(40);T('もどる',(await get()).state==='play');await g.ev(()=>{__game.sim.left=.05});await tick(6);T('時間切れ',(await get()).state==='timeup');await g.shot('/tmp/t/f-time.jpg');await p.tap('#more');await tick(40);q=await get();T('つづける',q.state==='play'&&q.left>59);
await p.tap('#bSet');await p.tap('#sTime button:nth-child(5)');await p.tap('#set .x');await tick(40);T('時間なし',await g.ev(()=>getComputedStyle(document.querySelector('#time')).display==='none'));
await p.tap('#bHelp');T('？で説明',(await get()).state==='help');await p.tap('#go');await tick(40);T('もどる2',(await get()).state==='play'&&(await get()).level===1);
await g.ev(()=>{const s=__game.sim;s.got=[true,true,false];s.ball.x=s.lv.goal[0]-.5;s.ball.y=s.lv.goal[1]});await say(0,-70);await g.ev(()=>{__game.sim.ball.vx=2});await tick(90);T('クリア',(await get()).state==='clear');await g.shot('/tmp/t/f-clear.jpg');
await p.tap('#toLv');await g.shot('/tmp/t/f-lv.jpg');await p.tap('#grid button:nth-child(12)');await tick(80);T('レベル12をえらぶ',(await get()).level===11);await g.shot('/tmp/t/f-12.jpg');
await p.tap('#bSnd');T('消音',await g.ev(()=>document.querySelector('#bSnd').classList.contains('mute')));await p.tap('#bRe');T('やりなおし',(await get()).state==='ready');
console.log(ok.join('\n'),g.err);await g.close();
