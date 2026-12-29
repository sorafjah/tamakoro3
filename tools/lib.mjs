import {createRequire} from 'node:module';import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const {chromium}=createRequire('/opt/node-tools/node_modules/')('playwright');const ROOT=new URL('..',import.meta.url).pathname.replace(/\/$/,'');
export async function open(w,h,{touch=true,dpr=1}={}){
  const M={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
  const srv=http.createServer((q,r)=>{const f=ROOT+decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html');fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'content-type':M[path.extname(f)]||'application/octet-stream'});r.end(b)}})}).listen(0);
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
  const c=await b.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,deviceScaleFactor:dpr}),p=await c.newPage(),err=[];
  p.on('pageerror',e=>err.push('PE '+e.message));p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|GL Driver|swiftshader/i.test(m.text()))err.push(m.text().slice(0,900))});
  await p.route('https://cdn.jsdelivr.net/npm/three@0.169.0/**',r=>r.fulfill({path:'/tmp/w/node_modules/three/'+r.request().url().split('three@0.169.0/')[1].split('?')[0],contentType:'text/javascript'}));
  await p.goto(`http://localhost:${srv.address().port}/`,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__game&&window.__game.ready,null,{timeout:60000}).catch(e=>err.push('WAIT '+e.message));
  await p.evaluate(()=>{const G=window.__game;if(!G)return;G.api.stop();/* ためし用：最後の1コマだけ描いて速くする */const t=G.api.tick,d=G.view.draw;G.api.tick=(n=1,dt)=>{if(G.view.draw!==d)return t(n,dt);G.view.draw=()=>{};try{t(n-1,dt)}finally{delete G.view.draw}t(1,dt)}}).catch(()=>{});
  return{p,err,c,ev:(f,a)=>p.evaluate(f,a),shot:async f=>{await p.evaluate(()=>__game.api.render());await p.screenshot({path:f,type:'jpeg',quality:88})},close:async()=>{await b.close();srv.close()}}}
