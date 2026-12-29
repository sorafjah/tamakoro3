import{open}from'./lib.mjs';import{play}from'./rec.mjs';
const P=process.argv[2]==='port';const g=await open(P?768:1024,P?1024:768);await g.ev(()=>{const G=__game;G.mode='drag';G.view.draw=()=>{};G.api.start(0)});const out=[];
for(let i=0;i<15;i++){let rec,r;for(let seed=1;seed<6;seed++){rec=[];r=play(i,{seed,rec});if(r.ok&&!r.deaths)break}
 out.push(await g.ev(([i,rec,P])=>{const G=__game,a=G.api;a.start(i);let n=0;while(G.state==='ready'&&n++<200)a.tick(1);
  // ready→play に変わったコマは動かないので、ここから記録どおりに入れる
  for(const[x,y]of rec){a.tilt(...(P?[-y,x]:[x,y]));a.tick(1);if(G.state!=='play')break}a.tilt();a.tick(3);const q=a.get();return`${i+1}:${q.state}★${q.stars}/${G.sim.lv.stars.length}`},[i,rec,P]))}
console.log(P?'縦':'横',out.join(' '),g.err);await g.close();
