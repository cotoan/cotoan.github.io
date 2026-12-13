import {createTactics} from './tactics.mjs';
export function searchAI(E,p,c,level,clock=()=>performance.now()){
 const settings={easy:{ms:100,depth:1},fast:{ms:350,depth:3},strong:{ms:1300,depth:5},expert:{ms:4000,depth:7}},opt=settings[level]||settings.fast,start=clock(),WIN=1000000,STOP=Symbol(),tt=new Map();let nodes=0;
 const legal=E.legal(p,c);if(!legal.length)return {id:null,depth:0,nodes:0,ms:0};
 const T=createTactics(E,c),guard=T.root(p,legal),tacticalMs=Math.round(clock()-start);
 // The mandatory root screen finishes even on Easy. Its cost is separate
 // from the discretionary strategic search budget; fallback is always screened.
 const deadline=clock()+opt.ms,root=guard.moves;
 const info=()=>({tacticalMs,tacticalProbes:T.probes(),safeMoves:guard.entries.filter(x=>x.risk===0).length,rootRisk:guard.risk});
 if(guard.win!==null)return {id:guard.win,depth:1,nodes:0,ms:Math.round(clock()-start),score:WIN-1,...info()};
 function order(s,ms,best){const b=s.board;return ms.sort((a,z)=>priority(z)-priority(a)||a.id-z.id);function priority(m){if(m.id===best)return 1e7;let x=b[m.dst];return x?(E.val(x)===0?1e6:1000+E.val(x)*120-E.val(b[m.src])*2):5-Math.abs(m.dst%9-4)+Math.abs(Math.floor(m.dst/9)-Math.floor(m.src/9))*.4}}
 function evaluate(s,ms){let [r,b]=E.scores(s),sign=s.turn===0?1:-1,v=(r-b)*100*sign;let mine=ms.filter(m=>s.board[m.dst]),other=E.moves({...s,turn:1-s.turn},c,true);let best=0,worst=0;for(let m of mine){let n=E.val(s.board[m.dst]);best=Math.max(best,n===0?2200:25*n)}for(let m of other){let n=E.val(s.board[m.dst]);worst=Math.max(worst,n===0?2400:28*n)}v+=best-worst+mine.length*8-other.length*9+Math.min(ms.length,100)*.65;for(let q=0;q<99;q++){let x=s.board[q];if(Math.abs(x)<=1)continue;let own=(x>0?1:-1)*sign,rank=Math.floor(q/9),file=q%9;v+=own*((x>0?rank:10-rank)*2+(4-Math.abs(file-4))*1.4)}return v}
 function key(s,ext){return s.turn+':'+s.ply+':'+ext+':'+String.fromCharCode(...s.board.map(x=>x+65))}
 function neg(s,d,alpha,beta,dist,ext){
  nodes++;if((nodes&15)===0&&clock()>=deadline)throw STOP;
  let ms=E.moves(s,c),t=E.terminal(s,c,ms);if(t)return t.winner===null?0:t.winner===s.turn?WIN-dist:-WIN+dist;
  if(T.immediateWin(s,ms)!==null)return WIN-dist-1;
  if(d===0){if(ext&&T.zeroMove(s,1-s.turn)!==null){d=1;ext--}else return evaluate(s,ms)}
  let k=key(s,ext),old=tt.get(k),oa=alpha,ob=beta;if(old&&old.d>=d){if(old.flag===0)return old.v;if(old.flag===1)alpha=Math.max(alpha,old.v);else beta=Math.min(beta,old.v);if(alpha>=beta)return old.v}
  let best=-Infinity,id=null;for(let m of order(s,ms,old?.id)){let v=-neg(E.child(s,m),d-1,-beta,-alpha,dist+1,ext);if(v>best){best=v;id=m.id}alpha=Math.max(alpha,v);if(alpha>=beta)break}
  if(tt.size<100000)tt.set(k,{d,v:best,id,flag:best<=oa?2:best>=ob?1:0});return best;
 }
 let best=order(p,root)[0],depth=0,score=0;for(let d=1;d<=opt.depth;d++){try{let a=-Infinity,candidate=best;for(let m of order(p,root,best.id)){if(clock()>=deadline)throw STOP;let v=-neg(E.child(p,m),d-1,-Infinity,-a,1,1);if(v>a){a=v;candidate=m}}best=candidate;score=a;depth=d;if(Math.abs(a)>WIN-1000)break}catch(e){if(e!==STOP)throw e;break}}
 return {id:best.id,depth,nodes,ms:Math.round(clock()-start),score,...info()};
}
