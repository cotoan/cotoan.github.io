// CoToan v2 browser rules, shared verbatim with the web application.
export function createEngine(){
 const DIR=[[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1]],OPS=['add','sub','mul','div','mod'];
 const DEFAULT={max_plies:300,score_target:0,horizon_rule:'score',ops_mask:31,first_player:0};
 const label=q=>String.fromCharCode(97+q%9)+(Math.floor(q/9)+1),val=c=>Math.abs(c)-1,side=c=>c>0?0:1;
 const rays=Array.from({length:99},(_,q)=>DIR.map(([dx,dy])=>{const a=[];for(let d=1;d<=10;d++){let x=q%9+dx*d,y=Math.floor(q/9)+dy*d;if(x<0||x>=9||y<0||y>=11)break;a.push(y*9+x)}return a}));
 const integer=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
 function config(c){if(!c||Object.keys(c).sort().join()!==Object.keys(DEFAULT).sort().join()||!integer(c.max_plies,1,10000)||!integer(c.score_target,0,45)||!integer(c.ops_mask,0,31)||!integer(c.first_player,0,1)||!['score','draw'].includes(c.horizon_rule))throw Error('Invalid configuration');return {...c}}
 function validate(p,c){if(!p||Object.keys(p).sort().join()!=='board,ply,turn'||!Array.isArray(p.board)||p.board.length!==99||p.board.some(v=>!integer(v,-10,10))||!integer(p.turn,0,1)||!integer(p.ply,0,c.max_plies))throw Error('Invalid position');let pieces=p.board.filter(Boolean);if(new Set(pieces).size!==pieces.length||(pieces.includes(1)&&p.board[13]!==1)||(pieces.includes(-1)&&p.board[85]!==-1)||(!pieces.includes(1)&&!pieces.includes(-1)))throw Error('Invalid piece identities');terminal(p,c);return {board:p.board.slice(),turn:p.turn,ply:p.ply}}
 function initial(c=DEFAULT){let board=Array(99).fill(0);for(let v=1;v<=9;v++){board[v-1]=v+1;board[99-v]=-v-1}board[13]=1;board[85]=-1;return {board,turn:c.first_player,ply:0}}
 function arithmetic(a,b,mask=31){let ds=[];if(mask&1)ds.push([(a+b)%10+1,'add']);if((mask&2)&&a>b)ds.push([a-b+1,'sub']);if(mask&4)ds.push([(a*b)%10+1,'mul']);if((mask&8)&&a>b&&b>0)ds.push([Math.floor(a/b)+1,'div']);if((mask&16)&&a>b&&b>0)ds.push([a%b+1,'mod']);return ds.filter(x=>x[0]>1)}
 const math=Array.from({length:32},(_,m)=>Array.from({length:10},(_,a)=>Array.from({length:10},(_,b)=>arithmetic(a,b,m))));
 function moves(p,c=DEFAULT,onlyCaptures=false){const b=p.board,sign=p.turn===0?1:-1,out=[];for(let src=0;src<99;src++){let code=b[src];if(sign*code<=1)continue;let a=val(code);for(const ray of rays[src]){if(!ray.length)continue;let adj=b[ray[0]];if(!adj){if(!onlyCaptures)for(let i=0;i<Math.min(a,ray.length)&&!b[ray[i]];i++)out.push({src,dst:ray[i],id:99*src+ray[i],w:[]});continue}if(sign*adj<0)continue;let i=1;while(i<ray.length&&!b[ray[i]])i++;if(i>=ray.length||sign*b[ray[i]]>=0)continue;let w=math[c.ops_mask][a][val(adj)].filter(x=>x[0]===i+1).map(x=>({support:ray[0],op:x[1],distance:x[0]}));if(w.length)out.push({src,dst:ray[i],id:99*src+ray[i],w})}}return out}
 function scores(p){let r=45,b=45;for(let x of p.board){if(x>0)b-=x-1;else if(x<0)r+=x+1}return [r,b]}
 function terminal(p,c=DEFAULT,ms){if(p.ply>c.max_plies)throw Error('Ply exceeds horizon');if(!p.board.includes(1))return {winner:1,reason:'zero_capture'};if(!p.board.includes(-1))return {winner:0,reason:'zero_capture'};let [r,b]=scores(p);if(c.score_target){if(r>=c.score_target&&b>=c.score_target)throw Error('Both scores reach target');if(r>=c.score_target||b>=c.score_target)return {winner:r>=c.score_target?0:1,reason:'score_target'}}if(p.ply===c.max_plies)return {winner:c.horizon_rule==='draw'||r===b?null:r>b?0:1,reason:c.horizon_rule==='draw'?'ply_limit_draw':'ply_limit_score'};if(!(ms||moves(p,c)).length)return {winner:1-p.turn,reason:'no_legal_move'};return null}
 function legal(p,c=DEFAULT){let ms=moves(p,c);return terminal(p,c,ms)?[]:ms.sort((a,b)=>a.id-b.id)}
 function child(p,m){let board=p.board.slice();board[m.dst]=board[m.src];board[m.src]=0;return {board,turn:1-p.turn,ply:p.ply+1}}
 function apply(p,id,c=DEFAULT){const m=legal(p,c).find(x=>x.id===id);if(!m)throw Error('Illegal action '+id);return child(p,m)}
 function identifier(c){return `cotoan-v2-h${c.max_plies}-t${c.score_target}-${c.horizon_rule}-o${c.ops_mask}-f${c.first_player}`}
 return {DEFAULT,OPS,label,val,side,config,validate,initial,arithmetic,moves,scores,terminal,legal,child,apply,identifier};
}
export const E=createEngine();
export function snapshot(position,config){const c=E.config(config);return {format:'cotoan-spiel-state-v2',config:c,position:E.validate(position,c)}}
export function unpack(s){if(!s||s.format!=='cotoan-spiel-state-v2'||Object.keys(s).sort().join()!=='config,format,position')throw Error('Expected cotoan-spiel-state-v2 snapshot');const c=E.config(s.config);return {c,p:E.validate(s.position,c)}}
