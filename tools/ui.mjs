import{open}from'./lib.mjs';const[w,h,n]=[+process.argv[2],+process.argv[3],process.argv[4]];const g=await open(w,h,{dpr:w<700?2:1}),bad=[];
const chk=async t=>{const r=await g.ev(()=>{const R=document.getElementById('root'),o=[];const W=R.clientWidth,H=R.clientHeight;for(const e of document.querySelectorAll('.ov.show .card,.ov.show button,.bar button,#time,#stars')){const q=e.getBoundingClientRect();if(!q.width)continue;if(q.left<-1||q.top<-1||q.right>W+1||q.bottom>H+1)o.push((e.id||e.className||e.textContent)+[q.left|0,q.top|0,q.right|0,q.bottom|0]);if(e.tagName==='BUTTON'&&Math.min(q.width,q.height)<36)o.push('小'+e.id+e.textContent+q.height);if(e.scrollWidth>e.clientWidth+1)o.push('横はみ '+e.id+e.textContent)}
 const a=document.querySelector('#barA').lastElementChild.getBoundingClientRect();const ic=document.querySelector('#ic').getBoundingClientRect(),f=document.querySelector('#bFlat').getBoundingClientRect();if(!(ic.right<=f.left||f.right<=ic.left||ic.bottom<=f.top+1))o.push('重なり flat/ic');return o});if(r.length)bad.push(t+': '+r)};
await chk('help');await g.shot(`/tmp/t/u-${n}-0.jpg`);
await g.ev(()=>{__game.api.start(10);__game.api.tick(80);__game.sim.flag=0});await chk('play');await g.shot(`/tmp/t/u-${n}-1.jpg`);
await g.ev(()=>__game.api.open('set'));await chk('set');await g.shot(`/tmp/t/u-${n}-2.jpg`);
await g.ev(()=>__game.api.open('levels'));await chk('levels');await g.shot(`/tmp/t/u-${n}-3.jpg`);
await g.ev(()=>{document.querySelectorAll('.ov').forEach(o=>o.classList.toggle('show',o.id==='ask'))});await chk('ask');
await g.ev(()=>{document.querySelectorAll('.ov').forEach(o=>o.classList.toggle('show',o.id==='timeup'))});await chk('timeup');
await g.ev(()=>{__game.api.start(3);const s=__game.sim;__game.api.tick(80);s.got=[true,true,true];s.ball.x=s.lv.goal[0]-.3;s.ball.y=s.lv.goal[1];__game.api.tick(80)});await chk('clear');await g.shot(`/tmp/t/u-${n}-4.jpg`);
// 指でなぞる（本物のタッチ）
await g.ev(()=>{__game.mode='drag';__game.api.start(0);__game.api.tick(90)});const c=await g.c.newCDPSession(g.p),t=(k,x,y)=>c.send('Input.dispatchTouchEvent',{type:k,touchPoints:x===undefined?[]:[{x,y}]});await t('touchStart',w/2,h/2);await t('touchMove',w/2+50,h/2);await g.ev(()=>__game.api.tick(30));const b=await g.ev(()=>[__game.sim.ball.vx.toFixed(2),__game.sim.ball.vy.toFixed(2),__game.view.port]);await g.shot(`/tmp/t/u-${n}-5.jpg`);await t('touchEnd');
await g.p.keyboard.down('ArrowDown');await g.ev(()=>{__game.sim.ball.vx=__game.sim.ball.vy=0;__game.api.tick(30)});const k=await g.ev(()=>[__game.sim.ball.vx.toFixed(2),__game.sim.ball.vy.toFixed(2)]);
console.log(n,'指→右',b,'キー↓',k,bad,g.err);await g.close();
