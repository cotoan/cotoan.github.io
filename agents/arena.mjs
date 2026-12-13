import {E} from './engine.mjs';
export const BASELINE=Object.freeze({material:100,capture:25,danger:28,zeroThreat:2200,zeroDanger:2400,captureCount:8,dangerCount:9,mobility:.65,advance:2,center:1.4});
export const PROFILES=Object.freeze({
 smoke:Object.freeze({id:'cotoan-eval-smoke-v1',maxPlies:16,nodes:128,seeds:Object.freeze([11]),openingPlies:2,maxDepth:4}),
 standard:Object.freeze({id:'cotoan-eval-standard-v1',maxPlies:300,nodes:1024,seeds:Object.freeze([11,29,47,83]),openingPlies:4,maxDepth:6})
});
export function weights(w){
 if(!w||Object.keys(w).sort().join()!==Object.keys(BASELINE).sort().join()||Object.values(w).some(x=>typeof x!=='number'||!Number.isFinite(x)||Math.abs(x)>5000))throw Error('Invalid evaluation weights: supply all ten finite numbers, each in [-5000,5000]');
 return Object.fromEntries(Object.keys(BASELINE).map(k=>[k,w[k]]));
}
export function evaluate(s,c,ms,w){
 const [r,b]=E.scores(s),sign=s.turn===0?1:-1;
 let v=(r-b)*w.material*sign;
 const mine=ms.filter(m=>s.board[m.dst]),other=E.moves({...s,turn:1-s.turn},c,true);
 let best=0,worst=0;
 for(const m of mine){const n=E.val(s.board[m.dst]);best=Math.max(best,n===0?w.zeroThreat:w.capture*n)}
 for(const m of other){const n=E.val(s.board[m.dst]);worst=Math.max(worst,n===0?w.zeroDanger:w.danger*n)}
 v+=best-worst+mine.length*w.captureCount-other.length*w.dangerCount+Math.min(ms.length,100)*w.mobility;
 for(let q=0;q<99;q++){const x=s.board[q];if(Math.abs(x)<=1)continue;const own=(x>0?1:-1)*sign,rank=Math.floor(q/9),file=q%9;v+=own*((x>0?rank:10-rank)*w.advance+(4-Math.abs(file-4))*w.center)}
 return v;
}
export function search(p,c,w=BASELINE,nodeBudget=1024,maxDepth=6){
 w=weights(w);if(!Number.isInteger(nodeBudget)||nodeBudget<1||nodeBudget>1000000||!Number.isInteger(maxDepth)||maxDepth<1||maxDepth>12)throw Error('Invalid search budget');
 const root=E.legal(p,c),STOP=Symbol(),WIN=1e9;let nodes=0,depth=0,score=0;
 if(!root.length)return {id:null,nodes,depth,score};
 function ordered(s,ms,preferred){const b=s.board;function pr(m){if(m.id===preferred)return 1e7;const x=b[m.dst];return x?(E.val(x)===0?1e6:1000+E.val(x)*120-E.val(b[m.src])*2):5-Math.abs(m.dst%9-4)+Math.abs(Math.floor(m.dst/9)-Math.floor(m.src/9))*.4}return ms.slice().sort((a,z)=>pr(z)-pr(a)||a.id-z.id)}
 function neg(s,d,a,b,dist){
  if(nodes>=nodeBudget)throw STOP;nodes++;
  const ms=E.moves(s,c),t=E.terminal(s,c,ms);if(t)return t.winner===null?0:t.winner===s.turn?WIN-dist:-WIN+dist;
  if(!d)return evaluate(s,c,ms,w);
  let best=-Infinity;for(const m of ordered(s,ms)){const x=-neg(E.child(s,m),d-1,-b,-a,dist+1);if(x>best)best=x;if(x>a)a=x;if(a>=b)break}return best;
 }
 let best=ordered(p,root)[0];
 for(let d=1;d<=maxDepth;d++){try{let a=-Infinity,choice=best;for(const m of ordered(p,root,best.id)){const x=-neg(E.child(p,m),d-1,-Infinity,-a,1);if(x>a){a=x;choice=m}}best=choice;score=a;depth=d;if(Math.abs(score)>WIN-1000)break}catch(e){if(e!==STOP)throw e;break}}
 return {id:best.id,nodes,depth,score};
}
function opening(c,seed,n){
 let p=E.initial(c),actions=[],r=seed>>>0;
 for(let i=0;i<n;i++){const legal=E.legal(p,c).filter(m=>!p.board[m.dst]);if(!legal.length)break;r=(Math.imul(r,1664525)+1013904223)>>>0;const m=legal[r%legal.length];actions.push(m.id);p=E.child(p,m)}
 return {p,actions};
}
export function benchmark(candidate,profile='standard'){
 const w=weights(candidate),pr=PROFILES[profile];if(!pr)throw Error('Unknown benchmark profile');
 const c=E.config({...E.DEFAULT,max_plies:pr.maxPlies}),games=[];let wins=0,draws=0,losses=0;
 for(const seed of pr.seeds){const op=opening(c,seed,pr.openingPlies);for(const candidateSide of [0,1]){
  let p={...op.p,board:op.p.board.slice()},actions=op.actions.slice(),nodes=[0,0];
  while(!E.terminal(p,c)){const s=search(p,c,p.turn===candidateSide?w:BASELINE,pr.nodes,pr.maxDepth);if(s.id===null)throw Error('Search returned no move');nodes[p.turn]+=s.nodes;p=E.apply(p,s.id,c);actions.push(s.id)}
  const t=E.terminal(p,c),outcome=t.winner===null?'draw':t.winner===candidateSide?'win':'loss';
  if(outcome==='win')wins++;else if(outcome==='draw')draws++;else losses++;
  games.push({seed,candidateSide,opening:op.actions,actions,nodes,outcome,terminal:t,scores:E.scores(p),plies:p.ply});
 }}
 return {format:'cotoan-eval-result-v1',profile:pr,config:c,configId:E.identifier(c),candidate:w,baseline:BASELINE,wins,draws,losses,scoreFraction:(wins+.5*draws)/games.length,games};
}
