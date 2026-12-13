import {E} from '../agents/engine.mjs';
import {createTactics} from '../agents/tactics.mjs';
export const VERSION=1;
export const SKILLS=[
 ['count','Số và chấm','Numbers & dots','Đếm quân từ 0 đến 9.','Recognize values from 0 to 9.'],
 ['move','Di chuyển','Movement','Đi ngang, dọc, chéo; không nhảy quân.','Move in straight lines without jumping.'],
 ['add','Phép cộng','Addition','Cộng, lấy chữ số cuối rồi thêm 1.','Add, take the units digit, then add 1.'],
 ['sub','Phép trừ','Subtraction','Lấy số lớn trừ số nhỏ rồi thêm 1.','Subtract a smaller value, then add 1.'],
 ['mul','Phép nhân','Multiplication','Nhân, lấy chữ số cuối rồi thêm 1.','Multiply, take the units digit, then add 1.'],
 ['div','Phép chia','Division','Lấy thương nguyên rồi thêm 1.','Take the integer quotient, then add 1.'],
 ['mod','Chia dư','Remainder','Lấy số dư rồi thêm 1.','Take the remainder, then add 1.'],
 ['mix','Phối hợp quân','Piece coordination','Tìm phép toán và đường ăn quân.','Find an arithmetic capture.'],
 ['defend','Bảo vệ quân 0','Zero defense','Loại bỏ đe dọa bắt quân 0.','Remove immediate threats to zero.'],
 ['attack','Tấn công quân 0','Zero attack','Tìm nước thắng ngay.','Find an immediate winning move.'],
 ['strategy','Đổi quân và điểm','Material tactics','Tìm nước ăn quân có giá trị cao nhất.','Find the highest-value available capture.'],
 ['expert','Phòng thủ trước bẫy','Trap prevention','Nhìn trước thế thắng cưỡng bức.','Anticipate an unanswerable zero threat.']
];
export const OPS={add:'+',sub:'−',mul:'×',div:'÷',mod:'%'};
const cfg=E.DEFAULT, mask={add:1,sub:2,mul:4,div:8,mod:16};
const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
const sq=(x,y)=>x>=0&&x<9&&y>=0&&y<11?y*9+x:-1;
const base=()=>{const b=Array(99).fill(0);b[13]=1;b[85]=-1;return b};
export function rng(seed){let n=seed>>>0;return max=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return Math.floor(n/4294967296*max)}}
const shuffle=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=r(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=(a,r)=>a[r(a.length)];
const bi=(vi,en)=>[vi,en];
const target=(b,turn)=>b=== (turn===0?-1:1);
function choices(n,r,max=10){let a=new Set([n]);while(a.size<4)a.add(r(max));return shuffle([...a],r)}
function opValue(a,b,op){return op==='add'?a+b:op==='sub'?a-b:op==='mul'?a*b:op==='div'?Math.floor(a/b):a%b}
const pairs={};for(const op of Object.keys(OPS)){pairs[op]=[];for(let a=1;a<=9;a++)for(let b=0;b<=9;b++){if(a===b)continue;for(const [d] of E.arithmetic(a,b,mask[op]))pairs[op].push({a,b,d,op})}}
function formula(x){const {a,b,d,op}=x,v=opValue(a,b,op);return op==='add'||op==='mul'?(v>=10?a+' '+OPS[op]+' '+b+' = '+v+' → '+v%10+' + 1 = '+d:a+' '+OPS[op]+' '+b+' = '+v+'; '+v+' + 1 = '+d):a+' '+OPS[op]+' '+b+' = '+v+'; '+v+' + 1 = '+d}
function transform(board,r){const mirror=r(2),flip=r(2),b=Array(99).fill(0);for(let q=0;q<99;q++){const x=q%9,y=Math.floor(q/9);b[(flip?10-y:y)*9+(mirror?8-x:x)]=board[q]*(flip?-1:1)}return {board:b,turn:flip?1:0,ply:0}}
const moveId=(a,b)=>99*a+b;
function question(p,correct,prompt,hint,explanation,extra={}){return {kind:'board',position:p,config:{...cfg},correct:correct.map(m=>typeof m==='number'?m:m.id),prompt,hint,explanation,...extra}}
function numberQuestion(n,r,prompt,hint,explanation,extra={}){return {kind:'choice',answer:n,options:choices(n,r,extra.max||10),prompt,hint,explanation,...extra}}
function movePuzzle(r,phase){
 for(let i=0;i<250;i++){const b=base(),a=1+r(9),s=sq(1+r(7),2+r(7));if(b[s])continue;b[s]=a+1;
 const z=sq(s%9+1,Math.floor(s/9));if(phase>0&&z>=0&&!b[z])b[z]=-(2+r(9));else b[94]=-4;
 const p=transform(b,r),ms=E.legal(p,cfg).filter(m=>!p.board[m.dst]);if(!ms.length)continue;
 const m=pick(ms,r),v=E.val(p.board[m.src]);return question(p,[m],bi('Đưa quân '+v+' từ '+E.label(m.src)+' đến '+E.label(m.dst)+'.','Move the '+v+' from '+E.label(m.src)+' to '+E.label(m.dst)+'.'),bi('Chọn quân tại '+E.label(m.src)+'. Đường đi phải trống.','Select the piece at '+E.label(m.src)+'. Its path must be empty.'),bi('Quân '+v+' được đi tối đa '+v+' ô theo một đường thẳng trống.','A '+v+' can move up to '+v+' squares along an empty straight line.'),{focus:m.dst});
 }throw Error('Movement generator exhausted');
}
function capturePuzzle(r,op,phase){
 for(let i=0;i<400;i++){
 const x=pick(pairs[op],r),{a,b,d}=x;
 // Value zero is immobile and fixed; ordinary capture examples use nonzero support.
 if(!b)continue;
 const [dx,dy]=pick(dirs,r),sx=r(9),sy=r(11),s=sq(sx,sy),h=sq(sx+dx,sy+dy),z=sq(sx+dx*d,sy+dy*d);
 if(h<0||z<0)continue;const board=base();let blocked=false;for(let j=0;j<=d;j++)if(board[sq(sx+dx*j,sy+dy*j)])blocked=true;if(blocked)continue;
 board[s]=a+1;board[h]=b+1;board[z]=-(2+r(9));
 const p=transform(board,r),ms=E.legal(p,cfg),cs=ms.filter(m=>p.board[m.dst]&&m.w.some(w=>w.op===op));if(!cs.length)continue;
 const correct=cs.map(m=>m.id);return question(p,correct,bi('Ăn quân bằng '+({add:'phép cộng',sub:'phép trừ',mul:'phép nhân',div:'phép chia',mod:'phép chia dư'}[op])+'.','Capture using '+({add:'addition',sub:'subtraction',mul:'multiplication',div:'division',mod:'remainder'}[op])+'.'),bi('Hai quân cùng màu cần đứng sát nhau theo hướng ăn. '+formula(x),'Two friendly pieces must be adjacent along the capture ray. '+formula(x)),bi('Khoảng cách ăn quân: '+formula(x)+'. Quân hỗ trợ giữ nguyên vị trí.','Capture distance: '+formula(x)+'. The supporting piece stays in place.'),{operation:op});
 }throw Error('Capture generator exhausted');
}
function zeroPuzzle(r,defend){
 const turn=defend?1:0;
 for(let i=0;i<600;i++){
 const op=pick(Object.keys(OPS),r),x=pick(pairs[op].filter(z=>z.b!==0),r);
 const board=base(),[dx,dy]=pick(dirs,r),ax=4,ay=9;
 const h=sq(ax+dx*(x.d-1),ay+dy*(x.d-1)),s=sq(ax+dx*x.d,ay+dy*x.d);
 if(h<0||s<0||board[h]||board[s])continue;
 let blocked=false;for(let j=1;j<=x.d;j++)if(board[sq(ax+dx*j,ay+dy*j)])blocked=true;if(blocked)continue;
 board[h]=x.b+1;board[s]=x.a+1;
 for(let v=1;v<=5;v++){const q=sq(r(9),6+r(5));if(q>=0&&!board[q])board[q]=-(v+1)}
 const p={board,turn,ply:0};if(E.terminal(p,cfg))continue;const ms=E.legal(p,cfg);
 const zero=(z,side)=>createTactics(E,cfg).zeroMove(z,side);
 if(zero(p,0)===null)continue;
 let correct=defend?ms.filter(m=>{const n=E.child(p,m),t=E.terminal(n,cfg);return t?t.winner===turn||t.winner===null:zero(n,0)===null}):ms.filter(m=>target(p.board[m.dst],turn));
 if(!correct.length||defend&&correct.length===ms.length)continue;
 // Randomize symmetry with exact mapped state and answers.
 const flip=r(2),mirror=r(2),map=q=>(flip?10-Math.floor(q/9):Math.floor(q/9))*9+(mirror?8-q%9:q%9);
 const newBoard=Array(99).fill(0);for(let q=0;q<99;q++)newBoard[map(q)]=board[q]*(flip?-1:1);
 const pos={board:newBoard,turn:flip?1-turn:turn,ply:0};
 return question(pos,correct.map(m=>moveId(map(m.src),map(m.dst))),defend?bi('Quân 0 của bạn đang bị đe dọa. Hãy cứu nó!','Your zero is threatened. Save it!'):bi('Tìm nước bắt quân 0 và thắng ngay.','Capture zero and win now.'),defend?bi('Chặn đường ăn, lấy quân tấn công hoặc quân hỗ trợ, hoặc thắng trước.','Block the capture ray, remove attacker/support, or win first.'):bi('Tìm cặp quân cùng màu trên đường thẳng tới quân 0. '+formula(x),'Find the friendly pair aligned with zero. '+formula(x)),defend?bi('Nước này loại bỏ đe dọa bắt quân 0 ngay lượt tiếp theo.','This move removes the immediate threat to your zero.'):bi('Bắt quân 0 kết thúc ván ngay. '+formula(x),'Capturing zero ends the game immediately. '+formula(x)),{tactic:defend?'defend':'attack'});
 }throw Error('Zero puzzle generator exhausted');
}
function strategy(r){
 for(let i=0;i<20;i++){let p=E.initial(cfg);for(let j=0;j<100&&!E.terminal(p,cfg);j++){const ms=E.legal(p,cfg),caps=ms.filter(m=>Math.abs(p.board[m.dst])>1);if(caps.length>=2&&!ms.some(m=>Math.abs(p.board[m.dst])===1)){const high=Math.max(...caps.map(m=>E.val(p.board[m.dst])));if(caps.some(m=>E.val(p.board[m.dst])<high))return question(p,caps.filter(m=>E.val(p.board[m.dst])===high),bi('Nước nào ăn được nhiều điểm nhất ngay bây giờ?','Which move captures the most points right now?'),bi('So sánh giá trị các quân địch có thể ăn.','Compare the values of capturable enemy pieces.'),bi('Ăn quân giá trị '+high+' được '+high+' điểm. Đây là bài tính điểm, không khẳng định nước tốt nhất về chiến lược.','Capturing a '+high+' earns '+high+' points. This tests material gain, not overall strategic optimality.'),{tactic:'material'});}
 if(!ms.length)break;p=E.child(p,pick(ms,r));}}
 throw Error('Material generator exhausted');
}
function expert(r){
 let p=[554,9164,663].reduce((s,a)=>E.apply(s,a,cfg),E.initial(cfg));
 const flip=r(2),mirror=r(2),b=Array(99).fill(0);
 for(let q=0;q<99;q++)b[(flip?10-Math.floor(q/9):Math.floor(q/9))*9+(mirror?8-q%9:q%9)]=p.board[q]*(flip?-1:1);
 p={board:b,turn:flip?1-p.turn:p.turn,ply:p.ply};
 const result=createTactics(E,cfg).root(p);
 return question(p,result.moves,bi('Đối thủ đang chuẩn bị một bẫy bắt quân 0. Hãy ngăn thế thắng cưỡng bức.','The opponent is preparing a zero trap. Prevent the forced win.'),bi('Tìm ô hỗ trợ quan trọng sát quân 0. Ngăn đối thủ chiếm ô đó hoặc tạo phản công đủ mạnh.','Find the critical support square next to zero. Deny it or create a sufficient counter-threat.'),bi('Nước này tránh thế bắt quân 0 không thể hóa giải trong chuỗi chiến thuật ngắn đang xét.','This move avoids the unanswerable zero-capture threat in the short tactical sequence.'),{tactic:'trap'});
}
export function makeQuestion(skill,seed,phase=0,mathOnly=false){
 const r=rng(seed);let q;
 if(skill==='count'){const n=r(10);q=numberQuestion(n,r,bi('Quân này có giá trị bao nhiêu?','What is this piece worth?'),bi(n===0?'Dấu tròn lớn là quân 0, không phải một chấm.':'Đếm từng chấm nhỏ.',n===0?'The large center mark denotes zero, not one pip.':'Count the small dots.'),bi('Đây là quân '+n+'.','This is the '+n+' piece.'),{token:n});}
 else if(skill==='move')q=movePuzzle(r,phase);
 else if(OPS[skill]){
  if(phase===0){const x=pick(pairs[skill],r),v=opValue(x.a,x.b,x.op);
   if(mathOnly){q=numberQuestion(v,r,bi('Tính kết quả của phép toán.','Find the arithmetic result.'),bi(skill==='div'?'Chỉ lấy thương nguyên.':skill==='mod'?'Tìm số dư sau khi chia.':'Tính từng bước.',skill==='div'?'Use the integer quotient.':skill==='mod'?'Find the remainder after division.':'Work through the calculation.'),bi(x.a+' '+OPS[skill]+' '+x.b+' = '+v,x.a+' '+OPS[skill]+' '+x.b+' = '+v),{expression:x.a+' '+OPS[skill]+' '+x.b,max:Math.max(10,v+4)});}else q=numberQuestion(x.d,r,bi('Khoảng cách ăn quân là bao nhiêu ô?','What is the capture distance?'),bi((skill==='add'||skill==='mul'?'Lấy chữ số hàng đơn vị của kết quả rồi cộng 1.':skill==='div'?'Lấy thương nguyên rồi cộng 1.':skill==='mod'?'Lấy số dư rồi cộng 1.':'Trừ rồi cộng 1.'),(skill==='add'||skill==='mul'?'Take the units digit, then add 1.':skill==='div'?'Take the integer quotient, then add 1.':skill==='mod'?'Take the remainder, then add 1.':'Subtract, then add 1.')),bi(formula(x),formula(x)),{expression:x.a+' '+OPS[skill]+' '+x.b,max:11});}
  else q=capturePuzzle(r,skill,phase);
 }else if(skill==='mix')q=capturePuzzle(r,pick(Object.keys(OPS),r),phase);
 else if(skill==='defend'||skill==='attack')q=zeroPuzzle(r,skill==='defend');
 else if(skill==='strategy')q=strategy(r);
 else if(skill==='expert')q=expert(r);
 else throw Error('Unknown skill');
 return {...q,skill,seed:seed>>>0,phase};
}
export const DAY=86400000;
export function newProfile(id,track='starter'){return {id,track,skills:{},xp:0,seed:12345,diagnosed:false}}
export function stat(p,skill){return p.skills[skill]||{points:0,attempts:0,first:0,mistakes:0,due:0}}
export function phaseOf(p,skill){return Math.min(2,Math.floor(stat(p,skill).points/2))}
export function record(p,skill,clean,now){
 const old=stat(p,skill),points=Math.max(0,Math.min(6,old.points+(clean?1:-1)));
 p.skills[skill]={points,attempts:old.attempts+1,first:old.first+(clean?1:0),mistakes:old.mistakes+(clean?0:1),due:now+(clean&&points>=6?DAY*(old.points>=6?3:1):0)};
 p.xp+=clean?10:3;return p.skills[skill];
}
export function placement(p,skill,correct){const s=stat(p,skill);if(correct&&s.points<2)p.skills[skill]={...s,points:2};}
export function recommend(p,now,review=false){
 const due=SKILLS.filter(([k])=>{const s=stat(p,k);return s.attempts&&s.mistakes&&s.points<6||s.points===6&&s.due<=now});
 if(review&&due.length)return due.sort((a,b)=>stat(p,a[0]).points-stat(p,b[0]).points)[0][0];
 if(review){const touched=SKILLS.filter(([k])=>stat(p,k).attempts);if(touched.length)return touched.sort((a,b)=>stat(p,a[0]).points-stat(p,b[0]).points)[0][0]}
 const masteredDue=due.find(([k])=>stat(p,k).points===6);if(masteredDue)return masteredDue[0];
 const sequence=p.track==='tactics'?[...SKILLS.slice(8),...SKILLS.slice(0,8)]:p.track==='math'?[SKILLS[1],...SKILLS.slice(7),...SKILLS.slice(2,7),SKILLS[0]]:SKILLS;
 return (sequence.find(([k])=>stat(p,k).points<6)||sequence[0])[0];
}
export function nextSeed(p){p.seed=(Math.imul(p.seed,1664525)+1013904223)>>>0;return p.seed}
export function normalize(data){
 if(!data||data.version!==VERSION||!Array.isArray(data.profiles)||!data.profiles.length||data.profiles.length>12)throw Error('Invalid Academy backup');
 const ids=new Set(),profiles=data.profiles.map(p=>{
 if(!p||typeof p.id!=='string'||!/^p[0-9]{1,15}$/.test(p.id)||ids.has(p.id)||!['starter','math','tactics'].includes(p.track))throw Error('Invalid learner');ids.add(p.id);
 const o=newProfile(p.id,p.track);if(!Number.isInteger(p.seed)||p.seed<0||p.seed>4294967295||!Number.isSafeInteger(p.xp)||p.xp<0)throw Error('Invalid progress');o.seed=p.seed;o.xp=p.xp;o.diagnosed=p.diagnosed===true;
 for(const [k] of SKILLS){const s=p.skills?.[k];if(!s)continue;if(!['points','attempts','first','mistakes','due'].every(x=>Number.isSafeInteger(s[x])&&s[x]>=0)||s.points>6||s.first+s.mistakes!==s.attempts)throw Error('Invalid skill progress');o.skills[k]={points:s.points,attempts:s.attempts,first:s.first,mistakes:s.mistakes,due:s.due};}return o});
 return {version:VERSION,active:ids.has(data.active)?data.active:profiles[0].id,profiles,face:data.face==='dots'?'dots':'numbers',sound:data.sound!==false};
}
