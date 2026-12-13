import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {E,createEngine} from './engine.mjs';
import {createTactics} from './tactics.mjs';
import {searchAI} from './browser-ai.mjs';
const readPage=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const cfg=E.DEFAULT,levels=['easy','fast','strong','expert'];
const sq=s=>9*(Number(s.slice(1))-1)+s.charCodeAt(0)-97,move=(a,b)=>99*sq(a)+sq(b);
const opening=[move('f1','f7'),move('c11','c7'),move('g1','g8')];
const defense=[move('c7','f10'),move('f11','f8'),move('f11','f9'),move('f11','g10'),move('g11','f10'),move('h11','f9')].sort((a,b)=>a-b);
const p=opening.reduce((s,m)=>E.apply(s,m,cfg),E.initial(cfg)),trap=move('b11','e8'),setup=move('f7','f9');
const direct=(p,c,side=p.turn)=>E.moves({...p,turn:side},c,true).filter(m=>p.board[m.dst]===(side===0?-1:1)).map(m=>m.id);
const ids=ms=>ms.map(m=>m.id).sort((a,b)=>a-b);
let assertions=0;
function same(a,b,msg){assert.deepEqual(a,b,msg);assertions++}
function check(x,msg){assert.ok(x,msg);assertions++}
function forced(p,c){if(p.ply+2>=c.max_plies)return false;return E.legal(p,c).some(m=>{const q=E.apply(p,m.id,c);if(!direct(q,c,p.turn).length)return false;const t=E.terminal(q,c);if(t)return t.winner===p.turn;return E.legal(q,c).every(r=>{const x=E.apply(q,r.id,c),t=E.terminal(x,c);return t?t.winner===p.turn:direct(x,c,p.turn).length>0})})}
const g=createTactics(E,cfg).root(p);same(g.entries.length,93);same(ids(g.moves),defense);same(g.entries.find(x=>x.m.id===trap).risk,1);
for(const e of g.entries){const q=E.apply(p,e.m.id,cfg);same(e.risk,direct(q,cfg).length?2:forced(q,cfg)?1:0,'Independent oracle')}
const lost=E.apply(E.apply(p,trap,cfg),setup,cfg);same(E.legal(lost,cfg).length,106);same(createTactics(E,cfg).root(lost).risk,2);
for(const m of E.legal(lost,cfg))check(direct(E.apply(lost,m.id,cfg),cfg).length>0);
const mirror={board:p.board.slice().reverse().map(x=>-x),turn:1-p.turn,ply:p.ply};
same(ids(createTactics(E,{...cfg,first_player:1}).root(mirror).moves),defense.map(m=>99*(98-Math.floor(m/99))+98-m%99).sort((a,b)=>a-b));
for(const c of [{...cfg,max_plies:6},{...cfg,max_plies:6,horizon_rule:'draw'},{...cfg,ops_mask:0}])same(createTactics(E,c).root(p).entries.find(x=>x.m.id===trap).risk,0);
for(const c of [cfg,{...cfg,score_target:21},{...cfg,max_plies:7,horizon_rule:'draw'}])same(searchAI(E,E.apply(lost,move('c7','e9'),c),c,'easy').id,move('g8','e10'));
const observed=[];
for(const level of levels){let ticks=0;check(defense.includes(searchAI(E,p,cfg,level,()=>{ticks+=10000;return ticks}).id),'Expired budget '+level);const a=searchAI(E,p,cfg,level);check(defense.includes(a.id),'Actual search '+level);observed.push({level,move:E.label(Math.floor(a.id/99))+'-'+E.label(a.id%99),ms:a.ms})}
let seed=98123,positions=0,rayChecks=0;
for(let mask=0;mask<32;mask++){const c={...cfg,ops_mask:mask,max_plies:100};let q=E.initial(c),T=createTactics(E,c);for(let j=0;j<24;j++){if(E.terminal(q,c))q=E.initial(c);positions++;for(const side of [0,1]){const a=T.zeroMove(q,side),actual=direct(q,c,side);same(a===null,actual.length===0);if(a!==null)check(actual.includes(a));rayChecks++}const ms=E.legal(q,c);seed=(Math.imul(seed,1664525)+1013904223)>>>0;q=E.apply(q,ms[seed%ms.length].id,c)}}
let positive=0;
for(const side of [0,1])for(let mask=0;mask<32;mask++){const c={...cfg,ops_mask:mask},sign=side===0?1:-1,anchor=side===0?85:13,T=createTactics(E,c);for(let a=1;a<=9;a++)for(let v=1;v<=9;v++){if(v===a)continue;const board=Array(99).fill(0);board[13]=1;board[85]=-1;const s=anchor+(side===0?-18:18),h=anchor+(side===0?-9:9);board[s]=sign*(a+1);board[h]=sign*(v+1);const q={board,turn:side,ply:0};const actual=direct(q,c,side),z=T.zeroMove(q);same(z===null,actual.length===0);if(z!==null){positive++;check(actual.includes(z));const blocked={...q,board:board.slice()};blocked.board[h]=-sign*2;same(T.zeroMove(blocked),null)}}}
check(positive>100);
const tc={...cfg,score_target:1};let tp=E.initial(tc),seed3=441,found=false;
for(let i=0;i<150&&!E.terminal(tp,tc);i++){let ms=E.legal(tp,tc);if(ms.some(m=>tp.board[m.dst])){same(E.terminal(E.apply(tp,searchAI(E,tp,tc,'easy').id,tc),tc)?.winner,tp.turn);found=true;break}seed3=(Math.imul(seed3,1664525)+1013904223)>>>0;tp=E.apply(tp,ms[seed3%ms.length].id,tc)}check(found);
for(const f of ['../index.html','../en/index.html']){const s=readPage(f);for(const fn of [createEngine,createTactics,searchAI])check(s.includes(fn.toString()),'Source parity '+f+' '+fn.name);check(s.includes('createTactics=${createTactics.toString()}'),'Worker parity '+f)}
console.log(JSON.stringify({ok:true,assertions,positions,rayChecks,positiveSynthetic:positive,safeDefenses:defense.length,unavoidableResponses:106,observed}));
