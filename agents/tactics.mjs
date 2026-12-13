// Rule-derived zero tactics; shared verbatim with the browser.
export function createTactics(E,c){
 const dirs=[[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1]];
 const ray=(q,dx,dy)=>{const out=[];for(let x=q%9+dx,y=Math.floor(q/9)+dy;x>=0&&x<9&&y>=0&&y<11;x+=dx,y+=dy)out.push(y*9+x);return out};
 const rays=[13,85].map(q=>dirs.map(([dx,dy])=>ray(q,dx,dy)));
 const math=Array.from({length:10},(_,a)=>Array.from({length:10},(_,b)=>E.arithmetic(a,b,c.ops_mask).reduce((mask,[d])=>mask|(1<<d),0)));
 let probes=0;
 // The first occupied square seen from the target must be friendly support;
 // immediately behind it must be a nonzero attacker at an arithmetic distance.
 function zeroMove(p,attacker=p.turn){
  probes++;const b=p.board,sign=attacker===0?1:-1,target=attacker===0?85:13;
  if(b[target]!==-sign)return null;
  for(const r of rays[1-attacker]){let i=0;while(i<r.length&&!b[r[i]])i++;
   if(i+1>=r.length||sign*b[r[i]]<=0||sign*b[r[i+1]]<=1)continue;
   if(math[E.val(b[r[i+1]])][E.val(b[r[i]])]&(1<<(i+2)))return 99*r[i+1]+target;
  }return null;
 }
 function immediateWin(p,ms){
  const z=zeroMove(p);if(z!==null)return z;
  if(c.score_target){const score=E.scores(p)[p.turn];for(const m of ms||E.moves(p,c,true)){const target=p.board[m.dst];if(target&&score+E.val(target)>=c.score_target)return m.id}}
  return null;
 }
 // Called only on a position with a geometrical zero threat. A defense may
 // break the ray, remove either attacking piece, win first, or reach a draw.
 function canDefend(p,attacker){
  const ms=E.moves(p,c),t=E.terminal(p,c,ms);if(t)return t.winner!==attacker;
  for(const m of ms){const q=E.child(p,m);
   if(q.ply===c.max_plies||p.board[m.dst]&&((E.val(p.board[m.dst])===0)||c.score_target)){
    const t=E.terminal(q,c);if(t){if(t.winner!==attacker)return true;continue}
   }
   if(zeroMove(q,attacker)===null)return true;
  }return false;
 }
 // Exact existence test for a move that creates an unanswerable zero threat.
 // Capturing zero requires a third ply (attacker, defense, attacker).
 function forcedSetup(p){
  if(p.ply+2>=c.max_plies)return null;
  for(const m of E.moves(p,c)){
   const q=E.child(p,m);
   if(zeroMove(q,p.turn)!==null&&!canDefend(q,p.turn))return m.id;
  }return null;
 }
 function root(p,ms=E.legal(p,c)){
  const entries=[];
  for(const m of ms){const q=E.child(p,m),t=E.terminal(q,c);
   if(t){if(t.winner===p.turn)return {moves:[m],win:m.id,risk:0,entries,probes};entries.push({m,risk:t.winner===null?0:2,reply:null});continue}
   const immediate=immediateWin(q);if(immediate!==null){entries.push({m,risk:2,reply:immediate});continue}
   const setup=forcedSetup(q);entries.push({m,risk:setup===null?0:1,reply:setup});
  }
  const risk=entries.length?Math.min(...entries.map(x=>x.risk)):null;
  return {moves:entries.filter(x=>x.risk===risk).map(x=>x.m),win:null,risk,entries,probes};
 }
 return {zeroMove,immediateWin,canDefend,forcedSetup,root,probes:()=>probes};
}
