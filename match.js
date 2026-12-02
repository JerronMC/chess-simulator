import * as C from './chess.js';
import {icon,piece,coin} from './art.js';
import {item} from './catalog.js';
import {call} from './net.js';
import {sfx} from './sound.js';
import {celebrate} from './fx.js';
import * as voice from './voice.js';
import {S,$,esc,toast,actions,modal,closeModal,ask,avatar,title,boardCols,pieceCols,addMsg,composerHtml,wireComposer,savePrefs} from './ui.js';

let sel=-1,flipped=false,els=[],shown=[],unread=0,ticker,received=0,resultShown='',cheatKey='';
export const myColor=g=>g.white.id===S.me.id?'w':g.black.id===S.me.id?'b':null;
const state=g=>({board:g.board,turn:g.turn,cas:g.cas,ep:g.ep,half:g.half,full:g.full});
const cheatAllowed=g=>S.me.role==='owner'&&myColor(g)&&(g.mode==='bot'||g.mode==='friend'||g.mode==='ranked');
const isFlipped=()=>(myColor(S.game)==='b')!==flipped;
const pos=i=>{const j=isFlipped()?63-i:i;return[j%8,j>>3];};
const place=(el,i)=>{const[x,y]=pos(i);el.style.transform=`translate3d(${x*100}%,${y*100}%,0)`;};

export function mount(){
  const g=S.game,mine=myColor(g),sc=$('#screen');sel=-1;els=[];shown=[];cheatKey='';
  sc.innerHTML=`<div class="row"><button class="btn sm" data-a="exitMatch" aria-label="Menu">${icon('back')}</button><b class="grow">${esc({bot:'Versus Bot',ranked:'Ranked Match',online:'Online 1v1',friend:'Friend Duel'}[g.mode])}${mine?'':' (Spectating)'}</b><button class="btn sm" data-a="flip" aria-label="Flip board">${icon('flip')}</button><button class="btn sm" data-a="matchSettings" aria-label="In-game settings">${icon('gear')}</button></div>
  <div class="seat" id="seatTop"></div><div class="boardwrap"><div class="board" id="board" style="--l:${boardCols()[0]};--d:${boardCols()[1]}"><div class="sqs"></div><svg class="arrows" viewBox="0 0 8 8"></svg></div></div><div class="seat" id="seatBot"></div>
  <div id="status"></div><div class="moves" id="moves"></div><div class="controls" id="controls"></div>`;
  wireBoard();update(null);clearInterval(ticker);ticker=setInterval(clocks,200);
}
export function unmount(){clearInterval(ticker);}
export function receive(g){
  const prev=S.game;S.game=g;received=performance.now();
  if(!prev||prev.id!==g.id){unread=0;flipped=false;resultShown='';voice.stop();closeModal();}
}
function seatHtml(g,c){
  const u=c==='w'?g.white:g.black,caps=g.captured[c];
  return`${avatar(u)}<div class="grow"><b>${esc(u.name)}</b> <span class="mute">${esc(u.rank)}${title(u)?', '+esc(title(u)):''}</span><div class="caps">${caps.map(p=>piece(p,pieceCols())).join('')}</div></div><span class="clock" data-c="${c}"></span>`;
}
function clocks(){const g=S.game;if(!g)return;for(const el of document.querySelectorAll('.clock')){const c=el.dataset.c;let ms=g.clock[c]-(!g.over&&g.turn===c?performance.now()-received:0);ms=Math.max(0,ms);const s=Math.ceil(ms/1000);el.textContent=`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;el.classList.toggle('turn',!g.over&&g.turn===c);el.classList.toggle('low',!g.over&&ms<20000);}}
export function update(prev){
  const g=S.game;if(S.screen!=='match'||!$('#board'))return;
  const bottom=isFlipped()?'b':'w';
  $('#seatTop').innerHTML=seatHtml(g,bottom==='w'?'b':'w');$('#seatBot').innerHTML=seatHtml(g,bottom);
  drawPieces();drawSquares();clocks();drawCheat();
  const mv=$('#moves');mv.innerHTML=g.moves.map((m,i)=>(i%2?'':`<b>${i/2+1}.</b>`)+`<span>${esc(m)}</span>`).join('')||'<span class="mute">Move history</span>';mv.scrollLeft=mv.scrollWidth;
  const mine=myColor(g);let st='';
  if(g.over)st=`<div class="alert">${g.over.reason==='checkmate'?'CHECKMATE':esc(g.over.reason.toUpperCase())}${g.over.pattern?': '+esc(g.over.pattern):''}</div>`;
  else if(g.drawOffer&&mine&&g.drawOffer!==mine)st=`<div class="banner row"><span class="grow">Opponent offers a draw</span><button class="btn sm green" data-a="act" data-v="draw">Accept</button><button class="btn sm" data-a="act" data-v="decline">Decline</button></div>`;
  else if(g.check)st='<div class="alert">CHECK!</div>';
  else st=`<div class="center mute">${mine?(g.turn===mine?'Your turn':"Opponent's turn"):(g.turn==='w'?'White':'Black')+' to move'}</div>`;
  $('#status').innerHTML=st;drawControls();
  if(prev&&prev.id===g.id&&g.moves.length>prev.moves.length)sfx(g.check?'check':g.last&&prev.board[g.last.to]?'capture':'move');
  if(g.over&&resultShown!==g.id){resultShown=g.id;voice.stop();showResult();}
  if(!g.over&&resultShown===g.id){resultShown='';}
}
export function drawControls(){
  const g=S.game,el=$('#controls');if(!el)return;const mine=myColor(g),b=(a,v,i,t,extra='')=>`<button class="btn" data-a="${a}" data-v="${v}">${icon(i)}${t}${extra}</button>`;
  if(!mine){el.innerHTML=b('exitMatch','','logout','Leave');return;}
  let h='';
  if(!g.over){h+=b('act','resign','flag','Resign');if(!g.bot)h+=b('act','draw','hand',g.drawOffer===mine?'Offered':'Draw');if(g.claim&&g.turn===mine)h+=b('act','claim','check','Claim');}
  else h+=b('act','rematch','refresh','Rematch')+b('showResult','','list','Result');
  if(!g.bot){h+=b('gameChat','','chat','Chat',unread?`<span class="badge">${unread}</span>`:'')+b('emotes','','smile','Emote')+b('profile',(mine==='w'?g.black:g.white).username,'user','Opponent');
    if(!g.over){const v=voice.status();h+=b('voice',v==='off'?'start':'mute',v==='muted'?'micoff':'mic',{off:'Voice',calling:'Calling',on:'Mic on',muted:'Muted',connecting:'Joining'}[v]);if(v!=='off')h+=b('voice','stop','x','Hang up');}}
  el.innerHTML=h;
}
voice.onChange(()=>drawControls());
function drawPieces(){
  const g=S.game,board=$('#board');const cols=pieceCols();
  const next=new Array(64).fill(null),old=els.slice();
  for(let i=0;i<64;i++)if(g.board[i]&&old[i]&&shown[i]===g.board[i]){next[i]=old[i];old[i]=null;}
  for(let i=0;i<64;i++){const p=g.board[i];if(!p||next[i])continue;
    let from=old.findIndex((e,j)=>e&&shown[j]===p&&(!g.last||j===g.last.from));
    if(from<0)from=old.findIndex((e,j)=>e&&shown[j]===p);
    if(from>=0){next[i]=old[from];old[from]=null;}
    else if(g.last&&old[g.last.from]){next[i]=old[g.last.from];old[g.last.from]=null;next[i].innerHTML=piece(p,cols);}
    else{const d=document.createElement('div');d.className='pc';d.innerHTML=piece(p,cols);place(d,i);board.append(d);next[i]=d;}}
  old.forEach(e=>e?.remove());els=next;shown=g.board.slice();els.forEach((e,i)=>e&&place(e,i));
}
function drawSquares(){
  const g=S.game,P=S.prefs,box=$('#board .sqs');if(!box)return;
  const targets=sel>=0&&P.legal?C.legalMoves(state(g)).filter(m=>m.from===sel):[];
  const king=g.check?C.kingAt(g.board,g.turn):-1;
  box.innerHTML=Array.from({length:64},(_,j)=>{const i=isFlipped()?63-j:j,f=i%8,r=i>>3;const t=targets.find(m=>m.to===i);
    const cl=[(f+r)%2?'d':'',P.highlight&&g.last&&(g.last.from===i||g.last.to===i)?'last':'',sel===i?'sel':'',king===i?'chk':'',t?'hint':'',t?.cap?'take':''].join(' ');
    return`<div class="${cl}">${P.coords&&j%8===0?`<small class="r">${8-r}</small>`:''}${P.coords&&j>>3===7?`<small class="f">${'abcdefgh'[f]}</small>`:''}</div>`;}).join('');
}
// Owner-only helper (bot and private friend games only).
function drawCheat(){
  const g=S.game,svg=$('#board .arrows');if(!svg)return;
  const onNow=S.prefs.cheat&&cheatAllowed(g)&&!g.over&&g.turn===myColor(g);
  const k=onNow?g.id+g.moves.length+isFlipped():'';if(k===cheatKey)return;cheatKey=k;svg.innerHTML='';if(!onNow)return;
  setTimeout(()=>{if(cheatKey!==k)return;const s=state(g),all=C.legalMoves(s);
    const mates=all.filter(m=>{const n=C.apply(s,m);return C.inCheck(n)&&!C.legalMoves(n).length;});
    const caps=all.filter(m=>m.cap);const best=mates[0]||C.bestMove(s,'expert');
    const line=(m,c,w)=>{const[a,b]=pos(m.from),[x,y]=pos(m.to),len=Math.hypot(x-a,y-b),ex=x+.5-(x-a)/len*.25,ey=y+.5-(y-b)/len*.25,ang=Math.atan2(y-b,x-a)*180/Math.PI;
      return`<g opacity=".8"><path d="M${a+.5} ${b+.5}L${ex} ${ey}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/><path d="M0 -.2L.28 0L0 .2z" fill="${c}" transform="translate(${ex} ${ey}) rotate(${ang})"/></g>`;};
    svg.innerHTML=caps.map(m=>line(m,'#ff3355',.08)).join('')+(best?line(best,'#2f8cff',.17):'')+mates.map(m=>line(m,'#18d36b',.19)).join('');
  },230);
}
async function send(from,to){
  const g=S.game,list=C.legalMoves(state(g)).filter(m=>m.from===from&&m.to===to);if(!list.length)return false;
  if(els[from])place(els[from],to);
  let promo;if(list[0].promo){promo=S.prefs.autoq?'q':await new Promise(res=>{const m=modal(`<h2>Promote pawn</h2><div class="grid">${['q','r','b','n'].map(p=>`<button class="btn" data-p="${p}" style="height:80px">${piece(g.turn==='w'?p.toUpperCase():p,pieceCols()).replace('<svg ','<svg width="62" height="62" ')}</button>`).join('')}</div>`,{lock:true,name:'promo'});m.onclick=e=>{const b=e.target.closest('[data-p]');if(b){closeModal('promo');res(b.dataset.p);}};});}
  sel=-1;drawSquares();try{await call('move',{id:g.id,from,to,promo});}catch(e){toast(e.message);drawPieces();}return true;
}
function wireBoard(){
  const board=$('#board');let drag=null;
  const at=e=>{const r=board.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*8),y=Math.floor((e.clientY-r.top)/r.height*8);if(x<0||y<0||x>7||y>7)return-1;const j=y*8+x;return isFlipped()?63-j:j;};
  board.onpointerdown=e=>{const g=S.game,mine=myColor(g),i=at(e);if(!mine||g.over||g.turn!==mine||i<0||drag||(!els[i]&&sel<0))return;e.preventDefault();
    if(sel>=0&&sel!==i&&C.colorOf(g.board[i])!==mine){const from=sel;send(from,i).then(ok=>{if(!ok){sel=-1;drawSquares();}});return;}
    if(C.colorOf(g.board[i])!==mine){sel=-1;drawSquares();return;}
    const was=sel===i;sel=i;drawSquares();drag={i,was,x:e.clientX,y:e.clientY,moved:false,el:els[i],id:e.pointerId,gid:g.id,ply:g.moves.length};board.setPointerCapture(e.pointerId);};
  board.onpointermove=e=>{if(!drag||e.pointerId!==drag.id)return;if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;drag.moved=true;const r=board.getBoundingClientRect(),w=r.width/8;drag.el.classList.add('drag');drag.el.style.transform=`translate3d(${e.clientX-r.left-w/2}px,${e.clientY-r.top-w*.8}px,0) scale(1.25)`;};
  const end=async e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;d.el.classList.remove('drag');
    if(d.gid!==S.game.id||d.ply!==S.game.moves.length){drawPieces();return;}
    if(d.moved){const to=e.type==='pointercancel'?-1:at({clientX:e.clientX,clientY:e.clientY-board.clientWidth/8*.3});if(to>=0&&to!==d.i){if(!(await send(d.i,to)))place(d.el,d.i);}else place(d.el,d.i);}
    else if(d.was){sel=-1;drawSquares();}};
  board.onpointerup=end;board.onpointercancel=end;
}
function showResult(){
  const g=S.game,mine=myColor(g),o=g.over,r=mine&&o.rewards[mine];
  const res=!o.winner?'DRAW':mine?(o.winner===mine?'WIN':'LOSS'):(o.winner==='w'?'WHITE WINS':'BLACK WINS');
  sfx(res==='LOSS'?'loss':'win');if(res==='WIN')celebrate(item(S.me.equip.fx)?.val,S.me.equip.fx);
  modal(`<div class="center"><div class="result ${res.toLowerCase()}">${res}</div><p>${o.reason==='checkmate'?'Checkmate':'By '+esc(o.reason)}${o.pattern?`: <b>${esc(o.pattern)}</b>`:''}</p>
  <div class="grid three gap"><div class="card"><b>${g.moves.length}</b><div class="mute">Moves (ply)</div></div><div class="card"><b>${g.captured.w.length}</b><div class="mute">White captures</div></div><div class="card"><b>${g.captured.b.length}</b><div class="mute">Black captures</div></div></div>
  ${r?`<div class="card"><div class="row" style="justify-content:space-around"><b>${coin} +${r.coin}</b><b>+${r.xp} XP</b>${g.mode==='ranked'?`<b>${r.rp>=0?'+':''}${r.rp} RP</b>`:''}</div>${r.counted?'':'<div class="mute">No match rewards: the game was too short, repeated too often today, or cancelled.</div>'}</div>`:''}
  <div class="grid gap">${mine?'<button class="btn gold" data-a="act" data-v="rematch">Rematch</button>':''}<button class="btn" data-a="exitMatch">Main menu</button></div></div>`,{name:'result'});
}
export function chatMsg({gid,m}){if(!S.game||S.game.id!==gid)return;if(!S.game.chat.some(x=>x.id===m.id))S.game.chat.push(m);const box=$('#gmsgs');if(box)addMsg(box,m);else if(m.from!==S.me.id){unread++;toast(`${m.name}: ${m.text||'sent a file'}`);sfx('msg');drawControls();}}
Object.assign(actions,{
  flip(){flipped=!flipped;sel=-1;els.forEach(e=>e?.remove());els=[];shown=[];cheatKey='';update(null);},
  async act(type){const g=S.game;if(type==='resign'&&S.prefs.confirm&&!await ask('Resign this match?','Resign'))return;const r=await call('action',{id:g.id,type});if(type==='rematch')closeModal('result');return typeof r==='string'?r:undefined;},
  showResult,
  gameChat(){unread=0;drawControls();const m=modal(`<h2>Match chat</h2><div class="msgs" id="gmsgs"></div>${composerHtml}`,{tall:true,name:'gchat'});S.game.chat.forEach(x=>addMsg($('#gmsgs',m),x));const id=S.game.id;wireComposer(m,d=>call('gameChat',{id,...d}));},
  emotes(){modal(`<h2>Emotes</h2><div class="grid">${(item(S.me.equip.emote)?.val||[]).map(t=>`<button class="btn" data-a="emote" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>`,{name:'emote'});},
  async emote(t){closeModal('emote');await call('gameChat',{id:S.game.id,text:t});},
  async voice(v){if(v==='start')await voice.start(S.game.id);else if(v==='mute')voice.toggle();else voice.stop(true);drawControls();},
  matchSettings(){const g=S.game,chk=(k,t)=>`<label class="row card"><span class="grow">${t}</span><input type="checkbox" data-pref="${k}" ${S.prefs[k]?'checked':''}></label>`;
    const m=modal(`<h2>In-game settings</h2>${chk('legal','Show legal moves')}${chk('highlight','Last move highlight')}${chk('coords','Board coordinates')}${chk('autoq','Always promote to queen')}${chk('confirm','Confirm before resign')}${S.me.role==='owner'?(cheatAllowed(g)?chk('cheat','Cheat Mode: blue best move, green checkmate, red capture'):'<div class="card mute">Cheat Mode works only in your bot games and private friend duels. It stays off in ranked, random matchmaking and spectating.</div>'):''}<button class="btn wide" data-a="settingsPage">All settings</button>`,{name:'msettings'});
    if(S.me.role==='owner'&&cheatAllowed(g)&&S.prefs.aicheat)m.insertAdjacentHTML('beforeend',chk('aiauto','AI plays my moves (Groq)')+'<button class="btn gold wide gap" data-a="aimove">AI best move (Groq)</button>');
    m.insertAdjacentHTML('beforeend','<button class="btn wide gap" data-a="fwopen">Floating window (chat, book, ranks)</button>');
    m.onchange=e=>{const k=e.target.dataset.pref;if(!k)return;S.prefs[k]=e.target.checked;savePrefs();cheatKey='';drawSquares();drawCheat();if(k==='aiauto'&&S.prefs.aiauto&&g.turn===myColor(g)&&!g.over)call('aiPlay',{id:g.id}).catch(x=>toast(x.message));};},
});
