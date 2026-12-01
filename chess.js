// Shared rules engine: used by the browser and by the server (server is authoritative).
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const N=[[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]];
const K=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
const B=[[1,1],[1,-1],[-1,1],[-1,-1]], R=[[1,0],[-1,0],[0,1],[0,-1]];
const on=(f,r)=>f>=0&&f<8&&r>=0&&r<8;
export const colorOf=p=>p?(p===p.toUpperCase()?'w':'b'):null;
const other=c=>c==='w'?'b':'w';
export const sq=i=>'abcdefgh'[i%8]+(8-(i>>3));
export function parse(fen=START){
  const [pl,turn,cas,ep,half,full]=fen.split(' '); const board=[];
  for(const ch of pl){ if(ch==='/')continue; if(+ch) for(let i=0;i<+ch;i++)board.push(''); else board.push(ch); }
  return {board,turn,cas:cas==='-'?'':cas,ep:ep==='-'?-1:(8-+ep[1])*8+'abcdefgh'.indexOf(ep[0]),half:+half||0,full:+full||1};
}
export function key(s){ // position identity for repetition
  let ep=-1; if(s.ep>=0 && legalMoves(s).some(m=>m.ep)) ep=s.ep;
  return s.board.map(p=>p||'.').join('')+s.turn+s.cas+ep;
}
export function attackers(b,i,by){
  const f=i%8,r=i>>3,out=[];
  const at=(df,dr)=>on(f+df,r+dr)?(r+dr)*8+f+df:-1;
  const is=(j,t)=>j>=0&&b[j]&&colorOf(b[j])===by&&t.includes(b[j].toLowerCase());
  const pd=by==='w'?1:-1;
  for(const df of[-1,1]){const j=at(df,pd);if(is(j,'p'))out.push(j);}
  for(const[a,c]of N){const j=at(a,c);if(is(j,'n'))out.push(j);}
  for(const[a,c]of K){const j=at(a,c);if(is(j,'k'))out.push(j);}
  for(const[dirs,t]of[[B,'bq'],[R,'rq']])for(const[a,c]of dirs)for(let k=1;k<8;k++){
    const j=at(a*k,c*k);if(j<0)break;if(b[j]){if(is(j,t))out.push(j);break;}}
  return out;
}
export const kingAt=(b,c)=>b.indexOf(c==='w'?'K':'k');
export const inCheck=(s,c=s.turn)=>attackers(s.board,kingAt(s.board,c),other(c)).length>0;
function pseudo(s){
  const {board:b,turn:c}=s,out=[];
  const add=(from,to,x={})=>out.push({from,to,piece:b[from],cap:b[to]||'',...x});
  for(let i=0;i<64;i++){
    const p=b[i]; if(!p||colorOf(p)!==c)continue; const t=p.toLowerCase(),f=i%8,r=i>>3;
    if(t==='p'){
      const d=c==='w'?-1:1,last=c==='w'?0:7;
      const push=(to,x={})=>{ if((to>>3)===last) for(const q of'qrbn')add(i,to,{...x,promo:q}); else add(i,to,x); };
      if(on(f,r+d)&&!b[i+8*d]){push(i+8*d); if(r===(c==='w'?6:1)&&!b[i+16*d])add(i,i+16*d,{dbl:true});}
      for(const df of[-1,1]){ if(!on(f+df,r+d))continue; const to=i+8*d+df;
        if(b[to]&&colorOf(b[to])!==c)push(to); else if(to===s.ep)add(i,to,{ep:true,cap:c==='w'?'p':'P'}); }
    } else if(t==='n'||t==='k'){
      for(const[a,d]of t==='n'?N:K){ if(!on(f+a,r+d))continue; const to=(r+d)*8+f+a; if(colorOf(b[to])!==c)add(i,to); }
      if(t==='k'){
        const home=c==='w'?60:4,rk=c==='w'?'R':'r',en=other(c);
        const safe=(...l)=>l.every(x=>!attackers(b,x,en).length);
        if(i===home){
          if(s.cas.includes(c==='w'?'K':'k')&&b[home+3]===rk&&!b[home+1]&&!b[home+2]&&safe(home,home+1,home+2))add(i,home+2,{castle:'k'});
          if(s.cas.includes(c==='w'?'Q':'q')&&b[home-4]===rk&&!b[home-1]&&!b[home-2]&&!b[home-3]&&safe(home,home-1,home-2))add(i,home-2,{castle:'q'});
        }
      }
    } else {
      for(const[a,d]of t==='b'?B:t==='r'?R:K)for(let k=1;k<8;k++){
        if(!on(f+a*k,r+d*k))break; const to=(r+d*k)*8+f+a*k;
        if(!b[to]){add(i,to);continue;} if(colorOf(b[to])!==c)add(i,to); break; }
    }
  }
  return out;
}
export function apply(s,m){
  const b=s.board.slice(),c=s.turn;
  b[m.to]=m.promo?(c==='w'?m.promo.toUpperCase():m.promo):b[m.from]; b[m.from]='';
  if(m.ep)b[m.to+(c==='w'?8:-8)]='';
  if(m.castle){const [a,z]=m.castle==='k'?[m.from+3,m.from+1]:[m.from-4,m.from-1];b[z]=b[a];b[a]='';}
  let cas=s.cas; const drop=x=>cas=cas.replace(x,'');
  for(const x of[m.from,m.to]){ if(x===60){drop('K');drop('Q')} if(x===4){drop('k');drop('q')}
    if(x===63)drop('K'); if(x===56)drop('Q'); if(x===7)drop('k'); if(x===0)drop('q'); }
  return {board:b,turn:other(c),cas,ep:m.dbl?(m.from+m.to)/2:-1,half:(m.cap||m.piece.toLowerCase()==='p')?0:s.half+1,full:s.full+(c==='b'?1:0)};
}
export const legalMoves=s=>pseudo(s).filter(m=>!inCheck(apply(s,m),s.turn));
export const findMove=(s,from,to,promo)=>legalMoves(s).find(m=>m.from===from&&m.to===to&&(!m.promo||m.promo===(promo||'q')));
export function san(s,m){
  let t;
  if(m.castle)t=m.castle==='k'?'O-O':'O-O-O';
  else{
    const P=m.piece.toUpperCase(); t=P==='P'?'':P;
    if(P!=='P'){const o=legalMoves(s).filter(x=>x.to===m.to&&x.piece===m.piece&&x.from!==m.from);
      if(o.length)t+=!o.some(x=>x.from%8===m.from%8)?sq(m.from)[0]:!o.some(x=>x.from>>3===m.from>>3)?sq(m.from)[1]:sq(m.from);}
    if(m.cap)t+=(P==='P'?sq(m.from)[0]:'')+'x';
    t+=sq(m.to)+(m.promo?'='+m.promo.toUpperCase():'');
  }
  const n=apply(s,m); if(inCheck(n))t+=legalMoves(n).length?'+':'#';
  return t;
}
// Can this side possibly checkmate? (used for timeout and dead position)
export function canMate(b,c){
  const mine=b.filter(p=>p&&colorOf(p)===c&&p.toLowerCase()!=='k').map(p=>p.toLowerCase());
  if(!mine.length)return false;
  if(mine.length>1||'pqr'.includes(mine[0]))return true;
  return b.some(p=>p&&colorOf(p)!==c&&p.toLowerCase()!=='k'&&p.toLowerCase()!=='q'); // lone minor needs a helper blocker
}
export function deadPosition(b){
  const rest=b.map((p,i)=>({p:p.toLowerCase(),i})).filter(x=>x.p&&x.p!=='k');
  if(!rest.length)return true;
  if(rest.length===1&&'bn'.includes(rest[0].p))return true;
  return rest.every(x=>x.p==='b')&&new Set(rest.map(x=>(x.i%8+(x.i>>3))%2)).size===1;
}
export function matePattern(s,m,ply){ // s = position after the mating move
  const b=s.board,loser=s.turn,k=kingAt(b,loser),f=k%8,r=k>>3;
  const chk=attackers(b,k,other(loser)); const near=K.filter(([a,c])=>on(f+a,r+c)).map(([a,c])=>(r+c)*8+f+a);
  const t=b[m.to].toLowerCase();
  if(ply===4&&t==='q'&&loser==='w')return "Fool's Mate";
  if(ply<=7&&t==='q'&&loser==='b'&&m.to===13)return "Scholar's Mate";
  if(t==='n'&&near.every(j=>b[j]&&colorOf(b[j])===loser))return 'Smothered Mate';
  const corner=[0,7,56,63].includes(k);
  if(t==='r'&&corner&&near.includes(m.to)&&attackers(b,m.to,other(loser)).some(j=>b[j].toLowerCase()==='n'))return 'Arabian Mate';
  if(chk.length===1&&'rq'.includes(t)&&r===(loser==='w'?7:0)&&m.to>>3===r&&near.filter(j=>j>>3!==r).every(j=>b[j]&&colorOf(b[j])===loser))return 'Back-Rank Mate';
  return '';
}
/* ---------- bot (node-limited so it behaves the same on any server) ---------- */
const VAL={p:100,n:320,b:330,r:500,q:900,k:0};
function evaluate(s){
  let v=0; for(let i=0;i<64;i++){const p=s.board[i];if(!p)continue;const t=p.toLowerCase(),w=p!==t;
    const cen=7-Math.abs(i%8-3.5)-Math.abs((i>>3)-3.5);
    let x=VAL[t]+(t==='k'?-cen*4:cen*(t==='n'?8:t==='p'?5:3)); if(t==='p')x+=(w?6-(i>>3):(i>>3)-1)*6;
    v+=w?x:-x;}
  return s.turn==='w'?v:-v;
}
const order=l=>l.sort((a,b)=>score(b)-score(a));
const score=m=>(m.cap?10*VAL[m.cap.toLowerCase()]-VAL[m.piece.toLowerCase()]/10:0)+(m.promo?800:0);
function search(s,d,a,b,ctx,ply){
  if(++ctx.n>ctx.max)throw ctx;
  if(d<=0){ let st=evaluate(s); if(st>=b||d<-3)return st; a=Math.max(a,st);
    for(const m of order(pseudo(s).filter(m=>m.cap))){const n=apply(s,m);if(inCheck(n,s.turn))continue;
      const v=-search(n,d-1,-b,-a,ctx,ply+1); if(v>=b)return v; a=Math.max(a,v);} return a; }
  let any=false;
  for(const m of order(pseudo(s))){const n=apply(s,m);if(inCheck(n,s.turn))continue;any=true;
    const v=-search(n,d-1,-b,-a,ctx,ply+1); if(v>=b)return v; a=Math.max(a,v);}
  if(!any)return inCheck(s)?-100000+ply:0;
  return a;
}
export const LEVELS={beginner:[1,600,1000],easy:[1,300,3000],normal:[2,110,8000],hard:[3,50,20000],expert:[4,20,40000],master:[5,6,80000],grandmaster:[7,0,150000],legend:[8,0,260000],immortal:[9,0,350000]};
export function bestMove(s,level='hard'){
  const [depth,noise,max]=LEVELS[level]||LEVELS.hard; let list=order(legalMoves(s)); if(!list.length)return null;
  const ctx={n:0,max}; let best=list[0];
  for(let d=1;d<=depth;d++){
    const sc=[];
    try{ let top=-1e9; for(const m of list){const v=-search(apply(s,m),d-1,-1e9,-(top-noise-1),ctx,1);top=Math.max(top,v);sc.push([m,v+Math.random()*noise]);} }
    catch(e){ if(e!==ctx)throw e; break; }
    sc.sort((x,y)=>y[1]-x[1]); best=sc[0][0]; list=sc.map(x=>x[0]);
  }
  return best;
}
