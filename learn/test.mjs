import assert from 'node:assert/strict';
import {E} from '../agents/engine.mjs';
import {SKILLS,makeQuestion,newProfile,record,stat,placement,recommend,normalize} from './core.mjs';
let count=0,board=0,choice=0;
for(const [k] of SKILLS)for(let i=0;i<(k==='expert'?4:k==='strategy'?12:30);i++){
 const seed=i*1234567+91,phase=i%3,q=makeQuestion(k,seed,phase);
 assert.deepEqual(q,makeQuestion(k,seed,phase));
 if(q.kind==='board'){board++;E.validate(q.position,q.config);const ms=E.legal(q.position,q.config);assert.ok(q.correct.length&&q.correct.every(id=>ms.some(m=>m.id===id)));
 if(k==='defend')for(const m of ms){const p=E.child(q.position,m),t=E.terminal(p,q.config),safe=t?t.winner===q.position.turn||t.winner===null:!E.moves(p,q.config,true).some(z=>Math.abs(p.board[z.dst])===1);assert.equal(q.correct.includes(m.id),safe)}
 if(k==='attack')for(const id of q.correct)assert.equal(E.terminal(E.apply(q.position,id,q.config),q.config)?.winner,q.position.turn);
 if(q.operation)for(const id of q.correct)assert.ok(ms.find(m=>m.id===id).w.some(w=>w.op===q.operation));
 }else{choice++;assert.equal(new Set(q.options).size,4);assert.ok(q.options.includes(q.answer))}
 count++;
}
for(const op of ['add','sub','mul','div','mod'])for(let i=0;i<20;i++){const q=makeQuestion(op,98765+i*987,0,true);assert.ok(q.options.includes(q.answer));assert.equal(new Set(q.options).size,4);count++;choice++}
const p=newProfile('p1');for(let i=0;i<6;i++)record(p,'count',true,1000);assert.equal(stat(p,'count').points,6);assert.equal(recommend(p,1000),'move');record(p,'count',false,2000);assert.equal(stat(p,'count').points,5);assert.equal(recommend(p,2000,true),'count');placement(p,'add',true);assert.equal(stat(p,'add').points,2);
assert.deepEqual(normalize({version:1,active:p.id,profiles:[p]}).profiles[0],p);assert.throws(()=>normalize({version:1,profiles:[]}));
console.log(JSON.stringify({ok:true,count,board,choice}));
