import {parse,LEVELS} from '../js/levels.js';
LEVELS.forEach((_,i)=>{const L=parse(i),ck=p=>(p[0]|0)+','+(p[1]|0),bl=new Set([...L.holes,L.goal].map(ck)),W=(x,y,a,b)=>L.walls.some(w=>a?w[0]===w[2]&&w[0]===Math.max(x,x+a)&&w[1]<=y&&w[3]>y:w[1]===w[3]&&w[1]===Math.max(y,y+b)&&w[0]<=x&&w[2]>x);
const s=new Set([ck(L.start)]),q=[L.start.map(v=>v|0)];for(const[x,y]of q)for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Y=y+b,k=X+','+Y;if(X<0||Y<0||X>=L.w||Y>=L.h||s.has(k)||W(x,y,a,b))continue;if(k===ck(L.goal)){s.g=1;continue}if(bl.has(k))continue;s.add(k);q.push([X,Y])}
console.log(i+1,L.w+'x'+L.h,'goal',!!s.g,'星',L.stars.map(p=>ck(p)+(s.has(ck(p))?'':'✗')).join(' '),'旗',L.flags.map(p=>ck(p)+(s.has(ck(p))?'':'✗')).join(),'閉',L.w*L.h-s.size-bl.size)})
