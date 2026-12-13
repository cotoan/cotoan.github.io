import {readFileSync} from 'node:fs';
import {E,createEngine,snapshot,unpack} from './engine.mjs';
import {BASELINE,search,benchmark} from './arena.mjs';
const [cmd,arg,profile]=process.argv.slice(2);
const json=()=>JSON.parse(readFileSync(0,'utf8'));
const out=x=>console.log(JSON.stringify(x,null,2));
try {
 if(cmd==='state'){const c=E.config(arg?JSON.parse(readFileSync(arg,'utf8')):E.DEFAULT);out(snapshot(E.initial(c),c))}
 else if(cmd==='legal'){const {p,c}=unpack(json());out({actions:E.legal(p,c).map(m=>({...m,from:E.label(m.src),to:E.label(m.dst)})),result:E.terminal(p,c),scores:E.scores(p)})}
 else if(cmd==='apply'){const {p,c}=unpack(json());if(arg===undefined||!/^\d+$/.test(arg))throw Error('Supply an integer action ID');out(snapshot(E.apply(p,Number(arg),c),c))}
 else if(cmd==='move'){const {p,c}=unpack(json());out(search(p,c,arg?JSON.parse(readFileSync(arg,'utf8')):BASELINE))}
 else if(cmd==='benchmark'){if(!arg)throw Error('Supply a candidate JSON file');out(benchmark(JSON.parse(readFileSync(arg,'utf8')),profile||'standard'))}
 else if(cmd==='verify'){const p=E.initial();if(E.legal(p).length!==87)throw Error('Opening failed');for(const f of ['../index.html','../en/index.html']){const s=readFileSync(new URL(f,import.meta.url),'utf8');if(s.slice(s.indexOf('function createEngine(){'),s.indexOf('function searchAI(')).trim()!==createEngine.toString().trim())throw Error('Rules copy mismatch: '+f)}const a=benchmark(BASELINE,'smoke'),b=benchmark(BASELINE,'smoke');if(JSON.stringify(a)!==JSON.stringify(b)||a.scoreFraction!==.5)throw Error('Smoke failed');out({ok:true,opening:87,profile:a.profile.id,pairedGames:a.games.length,scoreFraction:a.scoreFraction})}
 else throw Error('Commands: state [config.json], legal, apply ID, move [weights.json], benchmark weights.json [smoke|standard], verify');
} catch(e){console.error(e.message);process.exitCode=1}
