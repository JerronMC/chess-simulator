import {icon,coin,gem,piece} from './art.js';
import {ITEMS,item,RANKS,DAILY_M,WEEKLY_M,ACH,levelOf,levelTitle,BOOK,PUZZLES,COACHES} from './catalog.js';
import * as CH from './chess.js';
import * as net from './net.js';
import {sfx,music,vol} from './sound.js';
import {celebrate} from './fx.js';
import * as match from './match.js';
import * as voice from './voice.js';
import * as adminUI from './admin.js';
import {S,$,esc,toast,actions,modal,closeModal,ask,avatar,title,who,addMsg,composerHtml,wireComposer,savePrefs} from './ui.js';
const call=net.call;
let token=null,config={server:''},arg='',shopTab='board',boardTab='rank',dmWith=null,renderId=0,searching=false;
try{token=localStorage.getItem('cs_token');}catch{}
const store=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v);}catch{}};
const fil={'Play':'Maglaro','Ranked':'Ranggo','Play vs Bot':'Laban sa Bot','Shop':'Tindahan','Inventory':'Imbentaryo','Profile':'Profile','Leaderboards':'Talaan','Friends':'Kaibigan','Settings':'Ayos','Global Chat':'Pandaigdigang Chat','Missions':'Misyon','Rewards':'Gantimpala','Admin Panel':'Admin Panel','Logout':'Mag-logout'};
const t=s=>S.prefs.lang==='fil'?fil[s]||s:s;

/* ---------- screens ---------- */
const head=(name,extra='')=>`<div class="top"><button class="btn sm" data-a="go" data-v="home" aria-label="Back">${icon('back')}</button><h1 class="grow">${t(name)}</h1>${extra}</div>`;
const wallet=()=>`<span class="pill">${coin}${S.me.coin.toLocaleString()}</span><span class="pill">${gem}${S.me.gem}</span>`;
const SCREENS={
  auth(el){
    const needServer=!serverUrl(true);
    el.innerHTML=`<img class="hero" src="logo.jpg" alt="Chess Simulator"><div class="tabs" style="justify-content:center"><button class="${arg!=='register'?'on':''}" data-a="authtab" data-v="login">Log in</button><button class="${arg==='register'?'on':''}" data-a="authtab" data-v="register">Create account</button></div>
    <form class="card" id="auth"><label>Username</label><input name="username" required maxlength="16" autocomplete="username" autocapitalize="off">${arg==='register'?'<label>Display name</label><input name="name" maxlength="24">':''}<label>Password (8+ characters)</label><input name="password" type="password" required minlength="8" autocomplete="${arg==='register'?'new-password':'current-password'}">
    ${needServer?`<label>Server address (see README)</label><input name="server" placeholder="wss://chess-simulator.yourname.workers.dev" value="${esc(readServer())}" autocapitalize="off">`:''}
    <button class="btn gold wide gap">${arg==='register'?'Create account':'Log in'}</button></form><p class="center mute">Chess Simulator by Ron</p>`;
    const f=$('#auth');
    f.onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f)),btn=f.querySelector('button');btn.disabled=true;
      try{if(needServer){const s=(d.server||'').trim();if(!/^wss?:\/\//.test(s))throw new Error('Enter your server address starting with wss://');store('cs_server',s);}delete d.server;await ensure();const r=await call(arg==='register'?'register':'login',d);signedIn(r);}catch(x){if(x.message!=='banned')toast(x.message);}btn.disabled=false;};
  },
  home(el){
    const m=S.me,L=m.lv,req=m.requests.length,dms=Object.values(m.unread).reduce((a,b)=>a+b,0),canDaily=m.lastDaily!==new Date(Date.now()+288e5).toISOString().slice(0,10);
    const tile=(label,i,v,a='go',badge='')=>`<button class="tile" data-a="${a}" data-v="${v}">${icon(i)}<span>${t(label)}</span>${badge?`<span class="badge">${badge}</span>`:''}</button>`;
    el.innerHTML=`<div class="row"><button class="row grow" data-a="go" data-v="profile" style="text-align:left">${avatar(m)}<span class="grow"><b>${esc(m.name)}</b><div class="mute">Lv ${L.level} ${esc(m.lvTitle)}</div></span></button>${wallet()}</div>
    <div class="gap bar"><i style="width:${L.into/L.need*100}%"></i></div><div class="mute">${L.into} / ${L.need} XP, ${esc(m.rank)} (${m.rp} RP)</div>
    <img class="hero gap" src="logo.jpg" alt="Chess Simulator">
    ${S.ann?`<div class="banner row gap" style="margin-bottom:10px">${icon('horn')}<span class="grow">${esc(S.ann.text)}</span></div>`:''}
    <div class="menu"><div class="grid">${tile('Play','play','play')}${tile('Ranked','trophy','ranked')}</div><div class="grid three gap">${tile('Play vs Bot','bot','bots')}${tile('Shop','shop','shop')}${tile('Inventory','bag','inventory')}${tile('Profile','user','profile')}${tile('Leaderboards','chart','leaders')}${tile('Friends','users','friends','go',req+dms||'')}${tile('Global Chat','globe','global')}${tile('Missions','list','missions')}${tile('Chess Book','book','book')}${tile('Puzzles','puzzle','puzzles')}${tile('Coaches','user','coaches')}${tile('Community','users','community')}${tile('Add Friends','plus','people')}${tile('Notifications','bell','','notes',S.notes.length||'')}${tile('Invite','gift','','invite')}${tile('Fix','wrench','fix')}${tile('Redeem Code','gift','rewards')}${tile('Tutorials','book','tutorials')}${m.role==='owner'?tile('Cheat','shield','cheat'):''}${tile('Rewards','gift','rewards','go',canDaily||m.offline?'!':'')}${tile('Settings','gear','settings')}${m.role==='owner'||m.role==='admin'?tile('Admin Panel','shield','admin'):''}${tile('Logout','logout','','logout')}</div></div>
    ${S.game&&!S.game.over&&match.myColor(S.game)?'<button class="btn gold wide gap" data-a="go" data-v="match">Return to match</button>':''}`;
  },
  play(el){el.innerHTML=head('Play')+`<div class="card"><h2>Online 1v1</h2><p class="mute">Automatic matchmaking against a real player.</p><button class="btn gold wide gap" data-a="queue" data-v="">${icon('play')}Find match</button></div>
    <div class="card"><h2>Host Friend 1v1</h2><label>Minutes per player</label><select id="mins">${[1,3,5,10,15,30,60].map(n=>`<option ${n===S.cfg.startMinutes?'selected':''}>${n}</option>`).join('')}</select><button class="btn wide gap" data-a="host">${icon('plus')}Generate code</button></div>
    <div class="card"><h2>Gamemodes</h2><p class="mute">Host a friend room with a preset clock.</p><div class="grid">${[['Bullet',1],['Blitz',3],['Rapid',10],['Classical',30]].map(([n,mn])=>`<button class="btn" data-a="hostmode" data-v="${mn}">${n} ${mn}m</button>`).join('')}</div></div>
    <div class="card"><h2>Join with code</h2><div class="row"><input id="jcode" maxlength="6" placeholder="6-letter code" autocapitalize="characters" autocomplete="off"><button class="btn green" data-a="join">Join</button></div></div>
    <button class="btn wide" data-a="go" data-v="friends">${icon('sword')}Duel a friend</button>`;},
  ranked(el){const m=S.me;el.innerHTML=head('Ranked',wallet())+`<div class="card center">${icon('trophy')}<h1>${esc(m.rank)}</h1><p>${m.rp} RP</p><div class="bar gap"><i style="width:${m.rp>=1900?100:m.rp%100}%"></i></div><p class="mute">Season ${m.season}</p><button class="btn gold wide gap" data-a="queue" data-v="1">Find ranked match</button></div><div class="card mute">A new rank pays Diamond once. At season end the owner pays rewards by leaderboard place, and rank points are halved.</div><button class="btn wide" data-a="board" data-v="rank">Season leaderboard</button>`;},
  bots(el){el.innerHTML=head('Play vs Bot')+`<label>Your color</label><select id="bcolor"><option value="">Random</option><option value="w">White</option><option value="b">Black</option></select><label>Minutes per player</label><select id="bmins">${[3,5,10,15,30,60].map(n=>`<option ${n===10?'selected':''}>${n}</option>`).join('')}</select><div class="gap">${['Beginner','Easy','Normal','Hard','Expert','Master','Grandmaster','Legend','Immortal'].map((n,i)=>`<button class="card row wide" style="width:100%" data-a="bot" data-v="${n.toLowerCase()}">${icon('bot')}<b class="grow" style="text-align:left">${n}</b><span style="color:var(--gold)">${'<i class="dot" style="background:currentColor;margin-left:2px"></i>'.repeat(i+1)}</span></button>`).join('')}</div>`;},
  shop(el){catalogue(el,'Shop',false);},
  inventory(el){catalogue(el,'Inventory',true);},
  missions(el){const m=S.me;const list=(arr,o,w)=>arr.map(([id,n,goal,c,x,g])=>{const p=Math.min(goal,o.p[id]||0),done=o.claimed.includes(id);return`<div class="card"><div class="row"><span class="grow"><b>${n}</b><div class="mute">${coin} ${c}, ${x} XP${g?`, ${gem} ${g}`:''}</div></span><button class="btn sm gold" data-a="mission" data-v="${id}|${w}" ${done||p<goal?'disabled':''}>${done?'Claimed':'Claim'}</button></div><div class="bar gap"><i style="width:${p/goal*100}%"></i></div><div class="mute">${p}/${goal}</div></div>`;}).join('');
    el.innerHTML=head('Missions',wallet())+'<h2>Daily</h2>'+list(DAILY_M,m.daily,'')+'<h2>Weekly challenges</h2>'+list(WEEKLY_M,m.weekly,'1')+'<h2>Achievements</h2>'+ACH.map(([id,n,,c,g])=>`<div class="card row">${icon(m.ach.includes(id)?'check':'star')}<span class="grow"><b>${n}</b><div class="mute">${coin} ${c}, ${gem} ${g}</div></span></div>`).join('');},
  rewards(el){const m=S.me;el.innerHTML=head('Rewards',wallet())+`<div class="card center"><h2>Daily reward</h2><p class="mute">Current streak: ${m.streak}. Day 4 and day 7 add Diamond, day 7 adds a frame.</p><button class="btn gold wide gap" data-a="daily">${icon('gift')}Claim today</button></div>
    <div class="card center"><h2>${icon('moon')} Offline earnings</h2><p>${coin} <b>${m.offline}</b> / ${S.cfg.offlineCap}</p><p class="mute">Earns ${S.cfg.offlinePerHour} per hour while away. Gives no rank points or wins.</p><button class="btn wide gap" data-a="offline" ${m.offline?'':'disabled'}>Collect</button></div>
    <div class="card"><h2>Redeem code</h2><div class="row"><input id="rcode" maxlength="24" autocapitalize="characters"><button class="btn green" data-a="redeem">Redeem</button></div></div>`;},
  async profile(el){const m=S.me,s=m.stats,L=m.lv;el.innerHTML=head('Profile',wallet())+`<div class="card center"><div style="display:grid;place-items:center">${avatar(m,true)}</div><h1>${esc(m.name)}</h1><div class="mute">@${esc(m.username)}${title(m)?', '+esc(title(m)):''}</div><p style="white-space:pre-wrap">${esc(m.bio)}</p>${socialHtml(m.social)}<p>Lv ${L.level} ${esc(m.lvTitle)}, ${esc(m.rank)}</p><button class="btn gold wide gap" data-a="go" data-v="edit">Edit account</button></div>
    ${statsHtml(s)}<div class="row"><h2 class="grow">Match history</h2>${m.history.length?`<button class="btn sm red" data-a="clearHist">${icon('x')}Remove</button>`:''}</div>${m.history.map((h,i)=>`<button class="card row" style="width:100%;text-align:left" data-a="history" data-v="${i}"><span class="grow"><b style="color:var(--${h.result==='win'?'green':h.result==='loss'?'red':'mute'})">${h.result.toUpperCase()}</b> vs ${esc(h.opp)}<div class="mute">${esc(h.mode)}, ${esc(h.reason)}, ${new Date(h.t).toLocaleDateString()}</div></span>${h.rp?`<b>${h.rp>0?'+':''}${h.rp}</b>`:''}</button>`).join('')||'<p class="mute">No matches yet</p>'}`;},
  edit(el){const m=S.me;el.innerHTML=head('Edit account')+`<form class="card" id="eform"><label>Display name</label><input name="name" maxlength="24" value="${esc(m.name)}"><label>Username</label><input name="username" maxlength="16" value="${esc(m.username)}" ${m.role==='owner'?'readonly':''}><label>Bio</label><textarea name="bio" maxlength="300" rows="4">${esc(m.bio)}</textarea><label>Avatar color</label><input type="color" name="color" value="${esc(m.color)}"><label>Profile photo (optional)</label><input type="file" id="photo" accept="image/*"><button class="btn gold wide gap">Save</button></form>
    <button class="btn wide" data-a="removePhoto">Use chess piece avatar</button><button class="btn wide gap" data-a="go" data-v="inventory">Avatars, frames and titles</button>
    <form class="card gap" id="pform"><h2>Change password</h2><input name="old" type="password" placeholder="Current password" required><input class="gap" name="next" type="password" placeholder="New password (8+)" minlength="8" required><button class="btn wide gap">Update password</button></form>
    ${m.role==='owner'?'':'<button class="btn red wide" data-a="delAccount">Delete account</button>'}`;
    $('#eform').onsubmit=async e=>{e.preventDefault();try{const fd=Object.fromEntries(new FormData(e.target));await call('editProfile',fd);S.me.bio=fd.bio;S.me.name=fd.name;S.me.social=Object.fromEntries(Object.entries(fd).filter(([k])=>k.startsWith('soc_')).map(([k,v])=>[k.slice(4),v]));toast('Profile saved');}catch(x){toast(x.message);}};
    $('#pform').onsubmit=async e=>{e.preventDefault();try{await call('password',Object.fromEntries(new FormData(e.target)));e.target.reset();toast('Password updated');}catch(x){toast(x.message);}};
    $('#photo').onchange=e=>{const f=e.target.files[0];if(!f)return;const img=new Image(),u=URL.createObjectURL(f);img.onload=async()=>{const c=document.createElement('canvas');c.width=c.height=160;const s=Math.min(img.width,img.height);c.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,160,160);URL.revokeObjectURL(u);try{await call('editProfile',{photo:c.toDataURL('image/jpeg',.8)});toast('Photo updated');}catch(x){toast(x.message);}};img.onerror=()=>toast('Could not read that image');img.src=u;};},
  async leaders(el,live){const cats=[['rank','Highest rank'],['level','Level'],['wins','Wins'],['mates','Checkmates'],['coin','Checoin'],['champions','Champions']];
    el.innerHTML=head('Leaderboards',`<button class="btn sm" data-a="refresh">${icon('refresh')}Refresh</button>`)+`<div class="tabs">${cats.map(([k,n])=>`<button class="${k===boardTab?'on':''}" data-a="board" data-v="${k}">${n}</button>`).join('')}</div><div id="lb"><div class="spin"></div></div>`;
    const r=await call('leaderboard',{cat:boardTab});if(!live())return;$('#lb').innerHTML=r.map((u,i)=>`<div class="row"><b style="width:28px;text-align:center;color:var(--gold)">${i+1}</b><div class="grow">${who(u,String(u.value))}</div></div>`).join('')||'<p class="mute center">No entries yet</p>';},
  async friends(el,live){el.innerHTML=head('Friends',`<button class="btn sm" data-a="refresh">${icon('refresh')}</button>`)+`<div class="card"><div class="row"><input id="fsearch" placeholder="Search username or name" autocapitalize="off"><button class="btn gold" data-a="search">Find</button></div><div id="found" class="gap"></div></div><div id="flist"><div class="spin"></div></div>`;await friendList(live);},
  async global(el,live){chatScreen(el,'Global Chat','global');wireComposer(el,d=>call('global',d));const h=await call('globalHistory');if(live())h.forEach(m=>addMsg($('#msgs'),m));},
  async dm(el,live){chatScreen(el,'Chat with '+esc(dmWith.name),'dm','friends');const id=dmWith.id;wireComposer(el,d=>call('dm',{id,...d}));const h=await call('dmHistory',{id});delete S.me.unread[id];if(live())h.forEach(m=>addMsg($('#msgs'),m));},
  settings(el){const P=S.prefs,m=S.me;const range=(k,n)=>`<label>${n}</label><input type="range" min="0" max="100" data-pref="${k}" value="${P[k]}">`,chk=(k,n,v=P[k],kind='pref')=>`<label class="row"><span class="grow">${n}</span><input type="checkbox" data-${kind}="${k}" ${v?'checked':''}></label>`,sel=(k,n,o)=>`<label>${n}</label><select data-pref="${k}">${o.map(([v,x])=>`<option value="${v}" ${P[k]===v?'selected':''}>${x}</option>`).join('')}</select>`;
    const owned=type=>m.inv.map(item).filter(i=>i?.type===type);
    el.innerHTML=head('Settings')+`<div class="card"><h2>Audio</h2>${range('music','Music volume')}${range('sfx','Sound effects volume')}</div><div class="card"><h2>Look</h2>${sel('board','Board theme',[['','Equipped board'],...owned('board').map(i=>[i.id,i.name])])}<label>Piece theme</label><select id="ptheme">${owned('piece').map(i=>`<option value="${i.id}" ${m.equip.piece===i.id?'selected':''}>${i.name}</option>`).join('')}</select>${sel('lang','Language',[['en','English'],['fil','Filipino (menus)']])}${sel('gfx','Graphics',[['high','High (animations and effects)'],['low','Low (battery saver)']])}</div>
    <div class="card"><h2>Gameplay</h2>${chk('legal','Show legal moves')}${chk('highlight','Last move highlight')}${chk('coords','Board coordinates')}${chk('autoq','Always promote to queen')}${chk('confirm','Confirm before resign')}${chk('glass','Liquid glass effect (beta, may lag weak devices)')}${chk('blur','Blur effect (beta, may lag weak devices)')}${sel('anim','Piece animation',[['fast','Fast'],['normal','Normal'],['slow','Slow'],['off','Off']])}</div>
    <div class="card"><h2>Notifications</h2>${chk('notify','Alert me when the game is in the background')}</div><div class="card"><h2>Privacy</h2>${chk('showOnline','Show my online status',m.privacy.showOnline,'priv')}${chk('allowRequests','Allow friend requests',m.privacy.allowRequests,'priv')}${chk('allowSpectate','Allow spectators',m.privacy.allowSpectate,'priv')}</div>
    <div class="card"><h2>Account</h2><button class="btn wide" data-a="go" data-v="edit">Account settings</button><button class="btn wide gap" data-a="fullscreen">${icon('expand')}Enter fullscreen</button><button class="btn red wide gap" data-a="logout">${icon('logout')}Logout</button></div>`;
    el.onchange=async e=>{const d=e.target.dataset;try{if(d.pref){S.prefs[d.pref]=e.target.type==='checkbox'?e.target.checked:e.target.type==='range'?Number(e.target.value):e.target.value;if(d.pref==='notify'&&e.target.checked&&'Notification'in window)await Notification.requestPermission();savePrefs();applyPrefs();if(d.pref==='lang')render();}else if(d.priv)await call('editProfile',{privacy:{[d.priv]:e.target.checked}});else if(e.target.id==='ptheme')await call('equip',{id:e.target.value});}catch(x){toast(x.message);}};},
  async admin(el,live){if(S.me.role!=='owner'&&S.me.role!=='admin'){go('home');return;}el.innerHTML=head('Admin Panel')+'<div id="adminroot"></div>';await adminUI.render($('#adminroot'));},
  match(){if(!S.game){go('home');return;}match.mount();},
};
const statsHtml=s=>`<div class="grid three">${[['Games',s.games],['Wins',s.wins],['Draws',s.draws],['Losses',s.losses],['Mates',s.mates],['Win rate',(s.games?Math.round(s.wins/s.games*100):0)+'%']].map(([k,v])=>`<div class="card center" style="margin:0"><b>${v}</b><div class="mute">${k}</div></div>`).join('')}</div>`;
function chatScreen(el,name,kind,back='home'){el.innerHTML=`<div class="chatpage"><div class="row" style="margin-bottom:9px"><button class="btn sm" data-a="go" data-v="${back}">${icon('back')}</button><h1>${t(name)}</h1></div><div class="msgs" id="msgs" data-kind="${kind}"></div>${composerHtml}</div>`;}
function catalogue(el,name,ownedOnly){
  const m=S.me,types=[['board','Boards'],['piece','Pieces'],['avatar','Avatars'],['frame','Frames'],['fx','Victory FX'],['title','Titles'],['emote','Emotes']];
  const prev=i=>i.type==='board'?`<span class="sw">${[0,1,1,0].map(x=>`<i style="background:${i.val[x]}"></i>`).join('')}</span>`:i.type==='piece'?`<span class="row">${piece('N',i.val)}${piece('n',i.val)}</span>`:i.type==='avatar'?avatar({avatar:i.id,color:m.color}):i.type==='frame'?avatar({avatar:m.avatar,color:m.color,frame:i.id}):i.type==='fx'?`<button class="btn sm" data-a="preview" data-v="${i.id}">${icon('star')}Preview</button>`:`<span class="mute">${esc([].concat(i.val).join(' / '))||'None'}</span>`;
  el.innerHTML=head(name,wallet())+`<div class="tabs">${types.map(([k,n])=>`<button class="${k===shopTab?'on':''}" data-a="shoptab" data-v="${k}">${n}</button>`).join('')}</div><div class="grid">${ITEMS.filter(i=>i.type===shopTab&&(!ownedOnly||m.inv.includes(i.id))).map(i=>{const has=m.inv.includes(i.id),eq=i.type==='avatar'?m.avatar===i.id&&!m.photo:m.equip[i.type]===i.id;
    return`<div class="card item" style="margin:0"><div class="prev">${prev(i)}</div><b>${i.name}</b>${has?`<button class="btn sm ${eq?'':'green'}" data-a="equip" data-v="${i.id}" ${eq?'disabled':''}>${eq?'Equipped':'Equip'}</button>`:`<button class="btn sm gold" data-a="buy" data-v="${i.id}">${i.gem?gem+' '+i.gem:coin+' '+i.coin}</button>`}</div>`;}).join('')}</div>`;
}
async function friendList(live=()=>S.screen==='friends'){
  const r=await call('friends');if(!live()||!$('#flist'))return;
  const btn=(a,v,i,l,cls='')=>`<button class="btn sm ${cls}" data-a="${a}" data-v="${esc(v)}" aria-label="${l}" title="${l}">${icon(i)}</button>`;
  $('#flist').innerHTML=(r.requests.length?'<h2>Friend requests</h2>'+r.requests.map(u=>who(u,undefined,btn('accept',u.id,'check','Accept','green')+btn('decline',u.id,'x','Decline'))).join(''):'')+`<h2>My friends: <span style="color:var(--green)">${r.friends.filter(f=>f.online).length} online</span>, ${r.friends.filter(f=>!f.online).length} offline</h2>`+(r.friends.sort((a,b)=>b.online-a.online).map(u=>`<div class="card"><div class="row">${avatar(u)}<button class="grow" style="text-align:left" data-a="profile" data-v="${esc(u.username)}"><b>${esc(u.name)}</b> <i class="dot ${u.online?'on':''}"></i><div class="mute"><span style="color:var(--${u.online?'green':'mute'})">${u.playing?'In a match':u.online?'Online':'Offline'}</span>, ${esc(u.rank)}</div></button></div><div class="row gap wrap">${btn('openDm',u.id+'|'+u.name,'chat','Chat')}${u.unread?`<span class="badge">${u.unread}</span>`:''}${btn('duel',u.id,'sword','1v1 duel','gold')}${btn('giftBox',u.id,'gift','Give')}${u.gameId?btn('spectate',u.gameId,'eye','Spectate'):''}${btn('unfriend',u.id,'x','Remove friend','red')}</div></div>`).join('')||'<p class="mute">Search above to add your first friend.</p>');
}

/* ---------- navigation ---------- */
function render(animate){const el=$('#screen'),id=++renderId;el.onchange=null;if(S.screen!=='match')match.unmount();el.className=S.screen==='match'?'match':S.screen;if(animate&&S.screen!=='match'){void el.offsetWidth;el.classList.add('in');}
  toggleDrawer(false);syncHandle();const top=el.scrollTop;const live=()=>id===renderId;Promise.resolve(SCREENS[S.screen](el,live)).catch(e=>toast(e.message));el.scrollTop=animate?0:top;}
const DRAWER=[['Play','play','play'],['Ranked','trophy','ranked'],['Play vs Bot','bot','bots'],['Global Chat','globe','global'],['Chess Book','book','book'],['Friends','users','friends'],['Leaderboards','chart','leaders'],['Puzzles','puzzle','puzzles'],['Missions','list','missions'],['Shop','shop','shop'],['Inventory','bag','inventory'],['Profile','user','profile']];
function toggleDrawer(force){let d=$('#drawer');if(!d){d=document.createElement('div');d.id='drawer';$('#app').append(d);d.addEventListener('pointerdown',e=>{if(e.target===d)toggleDrawer(false);});}
  const open=force??!d.classList.contains('open');if(open){const staff=S.me&&(S.me.role==='owner'||S.me.role==='admin'),own=S.me?.role==='owner';
    const items=[...DRAWER,...(staff?[['Admin Panel','shield','admin']]:[]),...(own?[['Cheat','shield','cheat']]:[])];
    d.innerHTML=`<nav><div class="row"><img src="icon-192.png" alt=""><b class="grow">${own?'Owner Window':'Menu'}</b><button class="btn sm" data-a="drawer" aria-label="Close">${icon('x')}</button></div><button class="dtab ${S.prefs.floatmode?'on':''}" data-a="fwmode">${icon('globe')}<span>Open tabs in small window: <b>${S.prefs.floatmode?'ON':'OFF'}</b></span></button>${items.map(([l,i,v])=>`<button class="dtab ${S.screen===v?'on':''}" data-a="dgo" data-v="${v}">${icon(i)}<span>${l}</span></button>`).join('')}</nav>`;}
  d.classList.toggle('open',open);}
function syncHandle(){let h=$('#dhandle');const show=S.me&&S.screen!=='auth';if(!h){h=document.createElement('button');h.id='dhandle';h.dataset.a='drawer';h.setAttribute('aria-label','Open menu');h.innerHTML=icon('list');$('#app').append(h);}h.style.display=show?'grid':'none';}
const FW=DRAWER.map(([l,i,v])=>[v,l]);let fwTab='global';
async function fwRender(){const w=$('#fwin');if(!w)return;const b=$('.fwb',w),tab=fwTab;$('.fwtabs',w).innerHTML=FW.map(([k,t])=>`<button class="${k===tab?'on':''}" data-a="fwtab" data-v="${k}">${t}</button>`).join('');
  try{if(tab==='global'){b.innerHTML='<div class="msgs" id="fmsgs" data-kind="global"></div>'+composerHtml;wireComposer(b,d=>call('global',d));const h=await call('globalHistory');if(fwTab===tab)h.forEach(m=>addMsg($('#fmsgs'),m));}
  else{b.innerHTML='';await SCREENS[tab](b,()=>fwTab===tab);b.querySelector('.top')?.remove();}}catch(e){toast(e.message);}}
function fwDrag(w){const h=$('.fwh',w);let d=null;h.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;const r=w.getBoundingClientRect();d={x:e.clientX-r.left,y:e.clientY-r.top,id:e.pointerId};h.setPointerCapture(e.pointerId);});
  h.addEventListener('pointermove',e=>{if(!d||e.pointerId!==d.id)return;const a=$('#app').getBoundingClientRect(),r=w.getBoundingClientRect();w.style.left=Math.max(0,Math.min(a.width-r.width,e.clientX-a.left-d.x))+'px';w.style.top=Math.max(0,Math.min(a.height-40,e.clientY-a.top-d.y))+'px';});
  ['pointerup','pointercancel'].forEach(t=>h.addEventListener(t,()=>d=null));}
function fwOpen(tab){if(tab)fwTab=tab;let w=$('#fwin');if(!w){w=document.createElement('div');w.id='fwin';w.innerHTML='<div class="fwh"><b class="grow">Window</b><button data-a="fwmin" aria-label="Minimize">&#8211;</button><button data-a="fwclose" aria-label="Close">&#10005;</button></div><div class="fwtabs"></div><div class="fwb"></div>';$('#app').append(w);fwDrag(w);}w.style.display='flex';w.classList.remove('min');fwRender();}
Object.assign(actions,{fwmode(){S.prefs.floatmode=!S.prefs.floatmode;savePrefs();toggleDrawer(true);},dgo(v){if(S.prefs.floatmode&&!['admin','cheat'].includes(v)){toggleDrawer(false);fwOpen(v);}else go(v);},fwopen(){closeModal();toggleDrawer(false);fwOpen();},fwtab(v){fwTab=v;return fwRender();},fwmin(){$('#fwin').classList.toggle('min');},fwclose(){const w=$('#fwin');if(w)w.style.display='none';}});
function go(s){S.screen=s;closeModal();render(true);}

/* ---------- connection ---------- */
const readServer=()=>{try{return localStorage.getItem('cs_server')||'';}catch{return'';}};
function serverUrl(fixedOnly){
  if(config.server)return config.server;
  if(['localhost','127.0.0.1'].includes(location.hostname)||/^(192\.168|10)\./.test(location.hostname))return location.origin.replace(/^http/,'ws');
  return fixedOnly?'':readServer();
}
let connected=false,connecting=null;
async function ensure(){if(connected)return;connecting??=net.connect(serverUrl()).finally(()=>connecting=null);await connecting;}
function signedIn(r){token=r.token||token;store('cs_token',token);S.me=r.me;S.cfg=r.cfg;S.ann=r.ann;$('#overlay').innerHTML='';applyPrefs();if(S.screen!=='match')go('home');if(S.ann)toast('Announcement: '+S.ann.text);}
function signedOut(){token=null;store('cs_token',null);S.me=null;S.game=null;voice.stop();arg='login';go('auth');}
net.on('open',async()=>{connected=true;toastOnce=false;if($('#overlay').dataset.kind==='down')overlay('');
  if(token){try{const old=S.me;const r=await call('resume',{token});if(old){S.me=r.me;S.cfg=r.cfg;S.ann=r.ann;}else signedIn(r);}catch(e){if(e.message!=='banned'){if(e.message==='Session expired'){signedOut();toast(e.message);}else toast(e.message);}}}});
let toastOnce=false;net.on('down',()=>{connected=false;voice.stop();if(S.me&&!toastOnce){toastOnce=true;toast('Connection lost. Reconnecting...');}});
function overlay(html,kind=''){const o=$('#overlay');o.innerHTML=html;o.dataset.kind=kind;}
net.on('banned',b=>{signedOut();overlay(`${icon('shield')}<h1>Account banned</h1><p><b>Reason:</b> ${esc(b.reason)}</p><p>${b.until?'Until '+new Date(b.until).toLocaleString():'This ban is permanent.'}</p><button class="btn red" data-a="closeOverlay">${icon('logout')}Logout</button>`,'ban');});
net.on('kicked',msg=>{signedOut();overlay(`${icon('logout')}<h1>Logged out</h1><p>${esc(msg)}</p><button class="btn" data-a="closeOverlay">OK</button>`);});
net.on('me',m=>{S.me=m;if(['home','shop','inventory','missions','rewards','ranked','profile'].includes(S.screen))render();});
function notify(text){if(S.prefs.notify&&document.hidden&&'Notification'in window&&Notification.permission==='granted'){try{new Notification('Chess Simulator',{body:text,icon:'icon-192.png'});}catch{}}}
net.on('toast',x=>{toast(x);notify(x);});
net.on('social',x=>{if(x){toast(x);notify(x);}if(S.screen==='friends')friendList().catch(()=>{});});
net.on('announce',a=>{S.ann=a;if(a){modal(`<div class="center annbox">${icon('horn')}<h1>Announcement</h1><p>${esc(a.text)}</p></div>`,{name:'ann'});notify(a.text);}if(S.screen==='home')render();});
net.on('levelup',l=>{toast(`Level up! Level ${l.level}, ${l.title}`);celebrate(['#ffc933','#fff','#9b7bff'],'fx_gold');sfx('win');});
let aiKey='';function aiAuto(g){if(S.me?.role!=='owner'||!S.prefs.aicheat||!S.prefs.aiauto||g.over)return;const mine=g.white.id===S.me.id?'w':g.black.id===S.me.id?'b':null;if(!mine||g.turn!==mine)return;const k=g.id+':'+g.moves.length;if(k===aiKey)return;aiKey=k;setTimeout(()=>call('aiPlay',{id:g.id}).catch(e=>{aiKey='';toast(e.message);}),900);}
net.on('game',g=>{aiAuto(g);const prev=S.game,mine=g.white.id===S.me?.id||g.black.id===S.me?.id;
  const fresh=!prev||prev.id!==g.id;
  if(fresh&&!mine&&g.over)return;
  if(!mine&&fresh&&prev&&!prev.over&&match.myColor(prev))return;
  match.receive(g);
  if(fresh&&!g.over){searching=false;closeModal();go('match');sfx('check');if(mine)notify('Your match started');}else if(!fresh)match.update(prev);});
net.on('chat',match.chatMsg);
net.on('rtc',voice.signal);
net.on('rematch',id=>{if(S.game?.id===id){toast('Opponent wants a rematch. Tap Rematch to accept.');sfx('msg');}});
net.on('gmsg',m=>{if(S.screen==='global')addMsg($('#msgs'),m);addMsg($('#fmsgs'),m);});
net.on('gdel',id=>document.querySelectorAll(`[data-kind=global] [data-id="${CSS.escape(id)}"]`).forEach(x=>x.remove()));
net.on('gclear',()=>document.querySelectorAll('[data-kind=global]').forEach(b=>b.innerHTML=''));
net.on('dm',({with:id,m})=>{if(S.screen==='dm'&&dmWith.id===id){addMsg($('#msgs'),m);if(m.from!==S.me.id)call('dmHistory',{id}).catch(()=>{});}else if(m.from!==S.me.id){S.me.unread[id]=(S.me.unread[id]||0)+1;toast(`${m.name}: ${m.text||'sent a file'}`);notify('New message from '+m.name);sfx('msg');if(S.screen==='home')render();}});
net.on('invite',i=>{sfx('check');notify(i.from.name+' challenged you');modal(`<div class="center"><h1>Duel challenge</h1>${who(i.from)}<div class="grid"><button class="btn" data-a="invite" data-v="${i.id}|">Decline</button><button class="btn gold" data-a="invite" data-v="${i.id}|1">Accept</button></div></div>`,{lock:true,name:'invite'});setTimeout(()=>closeModal('invite'),12e4);});


const SOC={tiktok:'https://www.tiktok.com/@',youtube:'https://www.youtube.com/@',twitter:'https://twitter.com/',x:'https://x.com/',facebook:'https://facebook.com/',instagram:'https://instagram.com/'};
const socialHtml=s=>{return'';const l=Object.entries(s||{}).filter(([,v])=>v).map(([k,v])=>{const url=/^https:\/\//i.test(v)?v:SOC[k]?SOC[k]+v.replace(/^@/,''):'';return url?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${k}</a>`:`<span>${k}: ${esc(v)}</span>`;});return l.length?`<div class="soc">${l.join('')}</div>`:'';};
let grp=null,pz={i:0,s:null,sel:null};
const UNI={K:'\u2654',Q:'\u2655',R:'\u2656',B:'\u2657',N:'\u2658',P:'\u2659',k:'\u265a',q:'\u265b',r:'\u265c',b:'\u265d',n:'\u265e',p:'\u265f'};
const pzBoard=()=>{const s=pz.s,flip=s.turn==='b',idx=[...Array(64).keys()];if(flip)idx.reverse();const lm=pz.sel!==null?CH.legalMoves(s).filter(m=>m.from===pz.sel).map(m=>m.to):[];return`<div class="pzb">${idx.map(i=>{const p=s.board[i],dark=((i>>3)+(i%8))%2;return`<button class="pzs ${dark?'d':'l'}${pz.sel===i?' sel':''}${lm.includes(i)?' hint':''}" data-a="pzsq" data-v="${i}">${p?UNI[p]||'':''}</button>`;}).join('')}</div>`;};
function pzLoad(){const p=PUZZLES[pz.i];pz.s=CH.parse(p[1]);pz.sel=null;}
Object.assign(SCREENS,{
  book(el){el.innerHTML=head('Chess Book')+'<p class="mute">A beginner guide from the board to your first checkmates. Tap a lesson to open it.</p>'+BOOK.map(([t,x])=>`<details class="card"><summary><b>${esc(t)}</b></summary><p>${esc(x)}</p></details>`).join('')+'<button class="btn gold wide gap" data-a="go" data-v="puzzles">Practice with puzzles</button>';},
  puzzles(el){if(!pz.s)pzLoad();const p=PUZZLES[pz.i];el.innerHTML=head('Puzzles')+`<div class="card center"><h2>${esc(p[0])} (${pz.i+1}/${PUZZLES.length})</h2><p class="mute">${esc(p[2])}</p></div>${pzBoard()}<div class="grid gap"><button class="btn" data-a="pznext" data-v="-1">Previous</button><button class="btn gold" data-a="pznext" data-v="1">Next</button></div>`;},
  coaches(el){el.innerHTML=head('Coaches')+COACHES.map(([n,t,x])=>`<div class="card"><h2>${esc(n)}</h2><b>${esc(t)}</b><p>${esc(x)}</p></div>`).join('')+'<button class="btn gold wide gap" data-a="go" data-v="bots">Practice against a bot</button><button class="btn wide gap" data-a="go" data-v="book">Open Chess Book</button>';},
  async community(el,live){el.innerHTML=head('Community')+'<form class="card" id="gform"><h2>Create a community</h2><input name="name" maxlength="30" placeholder="Name (support group or team)" required><input class="gap" name="desc" maxlength="120" placeholder="What is it about?"><button class="btn gold wide gap">Create</button></form><div id="glist" class="cm"></div>';
    $('#gform').onsubmit=async e=>{e.preventDefault();try{const id=await call('groupCreate',Object.fromEntries(new FormData(e.target)));grp={id,name:e.target.name.value};go('group');}catch(x){toast(x.message);}};
    const l=await call('groupList');if(!live())return;$('#glist').innerHTML=l.length?l.map(g=>`<div class="card row"><span class="grow"><b>${esc(g.name)}</b><div class="mute">${esc(g.desc)} (${g.members} members)</div></span>${g.joined?`<button class="btn sm gold" data-a="gopen" data-v="${g.id}|${esc(g.name)}">Open</button>`:`<button class="btn sm green" data-a="gjoin" data-v="${g.id}|${esc(g.name)}">Join</button>`}</div>`).join(''):'<p class="mute center">No communities yet. Create the first one.</p>';},
  async group(el,live){if(!grp){go('community');return;}el.innerHTML=`<div class="chatpage"><div class="row" style="margin-bottom:9px"><button class="btn sm" data-a="go" data-v="community">${icon('back')}</button><h1 class="grow">${esc(grp.name)}</h1><button class="btn sm red" data-a="gleave">Leave</button></div><div class="msgs" id="msgs" data-kind="group"></div>${composerHtml}</div>`;const id=grp.id;wireComposer(el,d=>call('groupSend',{id,...d}));const h=await call('groupHistory',{id});if(live())h.forEach(m=>addMsg($('#msgs'),m));},
  async people(el,live){el.innerHTML=head('Add Friends')+'<p class="mute">Players you can add. Online players are listed first.</p><div id="plist"></div>';const l=await call('people');if(!live())return;$('#plist').innerHTML=l.length?l.map(u=>who(u,`${u.online?'Online':'Offline'}, Lv ${u.level}, ${u.rank}`,(u.role==='bot'?`<button class="btn sm gold" data-a="go" data-v="bots">Play</button>`:`<button class="btn sm green" data-a="padd" data-v="${esc(u.username)}">Add</button>`))).join(''):'<p class="mute center">No players to add right now.</p>';},
  fix(el){const t=(()=>{try{return JSON.parse(localStorage.getItem('cs_turn')||'null')||{};}catch{return{};}})();el.innerHTML=head('Fix')+`<div class="card"><h2>Voice chat fix</h2><p class="mute">Run the checks below. Voice needs HTTPS, microphone permission, and a network path between both players.</p><div id="fixout" class="mute"></div><button class="btn gold wide gap" data-a="fixrun">Run voice check</button></div>
    <form class="card" id="turnf"><h2>TURN server (fixes most mobile network failures)</h2><p class="mute">Both players need the same TURN settings. Get free or paid TURN credentials from a provider, then enter them here.</p><input name="urls" placeholder="turn:your-server:3478" value="${esc(t.urls||'')}"><input class="gap" name="username" placeholder="Username" value="${esc(t.username||'')}"><input class="gap" name="credential" type="password" placeholder="Credential" value="${esc(t.credential||'')}"><button class="btn wide gap">Save TURN settings</button></form>
    <button class="btn wide gap" data-a="go" data-v="settings">Back to Settings</button>`;
    $('#turnf').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));try{d.urls?localStorage.setItem('cs_turn',JSON.stringify(d)):localStorage.removeItem('cs_turn');toast('Saved');}catch{toast('Could not save');}};},
  tutorials(el){const T=[['Turn on Voice Chat','Open a match, tap the mic button, and allow microphone access in your browser. Voice needs HTTPS. If it fails, open Fix from the menu.'],['Play online','Tap Play, then Find match. You are paired with a player of similar rank.'],['Play a friend','Tap Play, Host Friend 1v1, and share the 6-letter code. Your friend taps Join.'],['Move a piece','Tap a piece, then tap a highlighted square. You can also drag it.'],['Redeem a code','Tap Redeem Code on the home list, paste the code, and tap Redeem.'],['Climb the ranks','Win Ranked matches to earn RP. Check Leaderboards to see where you stand.'],['Install the app','In your browser menu choose Add to Home Screen for a full-screen game.']];el.innerHTML=head('Tutorials')+T.map(([t,x])=>`<div class="card"><h2>${t}</h2><p class="mute">${x}</p></div>`).join('')+'<button class="btn wide" data-a="go" data-v="fix">Open Fix (voice help)</button>';},
  cheat(el){if(S.me.role!=='owner'){go('home');return;}el.innerHTML=head('Cheat')+`<div class="card"><h2>Cheat Mode (Jerron only)</h2><p class="mute">Green = checkmate in one. Red = captures. Blue = suggested move. Works in bot games, friend duels and ranked. Turn it on here, then open the match gear menu.</p><label class="row"><span class="grow">Enable Cheat Mode</span><input type="checkbox" id="chk" ${S.prefs.cheat?'checked':''}></label></div>`;$('#chk').onchange=e=>{S.prefs.cheat=e.target.checked;savePrefs();toast(S.prefs.cheat?'Cheat Mode on':'Cheat Mode off');};},
});
net.on('gpmsg',({gid,m})=>{if(S.screen==='group'&&grp?.id===gid)addMsg($('#msgs'),m);else if(m.from!==S.me?.id)toast('New community message');});
Object.assign(actions,{
  hostmode:async v=>{const k=await call('host',{minutes:+v});modal(`<div class="center"><h1>Room code</h1><h1>${esc(k)}</h1><p class="mute">Share this code with your friend. ${v} minutes each.</p></div>`);},
  pzsq:v=>{const i=+v,s=pz.s;if(pz.sel===null){if(s.board[i]&&CH.colorOf(s.board[i])===s.turn)pz.sel=i;}else{const mv=CH.findMove(s,pz.sel,i,'q');if(!mv){pz.sel=s.board[i]&&CH.colorOf(s.board[i])===s.turn?i:null;}else{const n=CH.apply(s,mv),mate=CH.inCheck(n)&&CH.legalMoves(n).length===0;pz.sel=null;if(mate){toast('Checkmate! Puzzle solved');sfx('win');if(pz.i<PUZZLES.length-1)pz.i++;pzLoad();}else toast('Not mate. Try again');}}render();},
  pznext:v=>{pz.i=(pz.i+ +v+PUZZLES.length)%PUZZLES.length;pzLoad();render();},
  gjoin:async v=>{const[id,name]=v.split('|');await call('groupJoin',{id});grp={id,name};go('group');},
  gopen:v=>{const[id,name]=v.split('|');grp={id,name};go('group');},
  gleave:async()=>{await call('groupLeave',{id:grp.id});grp=null;go('community');},
  padd:async v=>{const r=await call('addFriend',{user:v});return typeof r==='string'?r:'Request sent';},
  invite:async()=>{const d={title:'Chess Simulator',text:'Play chess with me on Chess Simulator!',url:location.href.split('#')[0]};try{if(navigator.share)await navigator.share(d);else{await navigator.clipboard.writeText(d.url);toast('Invite link copied');}}catch{}},
  notes:()=>{modal(`<h2>Notifications</h2><div class="sheetlist">${S.notes.length?S.notes.map(n=>`<div class="card"><div>${esc(n.x)}</div><small class="mute">${new Date(n.t).toLocaleTimeString()}</small></div>`).join(''):'<p class="mute center">Nothing yet.</p>'}</div>`,{tall:true,name:'notes'});},
  fixrun:async()=>{const o=$('#fixout'),L=[];const add=(ok,x)=>{L.push(`${ok?'OK':'Problem'}: ${x}`);o.innerHTML=L.map(esc).join('<br>');};
    add(location.protocol==='https:'||location.hostname==='localhost','HTTPS or localhost '+(location.protocol==='https:'||location.hostname==='localhost'?'is on':'is required for voice'));
    try{const st=await navigator.mediaDevices.getUserMedia({audio:true});st.getTracks().forEach(t=>t.stop());add(true,'Microphone works');}catch{add(false,'Microphone blocked. Allow it in your browser site settings');}
    add(!!window.RTCPeerConnection,'WebRTC '+(window.RTCPeerConnection?'supported':'not supported in this browser'));
    try{const pc=new RTCPeerConnection(voice.iceConf());const found=new Set();pc.createDataChannel('t');pc.onicecandidate=e=>{if(e.candidate)found.add(e.candidate.type);};await pc.setLocalDescription(await pc.createOffer());await new Promise(r=>{pc.onicegatheringstatechange=()=>pc.iceGatheringState==='complete'&&r();setTimeout(r,4000);});pc.close();add(found.has('srflx')||found.has('relay'),found.has('relay')?'TURN relay reachable':found.has('srflx')?'STUN reachable. If voice still fails, add a TURN server below':'No public route found. Add a TURN server below');}catch{add(false,'Network test failed');}},
});


/* ---------- Season 2 part 2 ---------- */
const BUNDLES=[['Starter Pack','500 Checoin'],['Warrior Pack','2,500 Checoin'],['Champion Pack','10,000 Checoin'],['Gem Pouch','50 Diamond'],['Gem Chest','250 Diamond'],['Royal Vault','1,000 Diamond']];
Object.assign(SCREENS,{
  buy(el){el.innerHTML=head('Buy Coins and Diamonds',wallet())+`<div class="card"><p class="mute">Choose a pack to open the store. After you pay, you receive a redeem code. Paste it below to add the coins or diamonds.</p></div><div class="grid">${BUNDLES.map(([n,x])=>`<button class="card center" data-a="buyopen" data-v="${esc(n)}">${icon('cart')}<b>${esc(n)}</b><div class="mute">${esc(x)}</div></button>`).join('')}</div><div class="card gap"><h2>Redeem code</h2><div class="row"><input id="rcode" maxlength="24" autocapitalize="characters"><button class="btn green" data-a="redeem">Redeem</button></div></div>${S.me.role==='owner'?'<p class="mute center">Owner: set the store link in Admin Panel, Economy, then create codes for each sale.</p>':''}`;},
});
actions.clearHist=async()=>{if(!await ask('Remove your whole match history?'))return;await call('clearHistory');toast('Match history removed');render();};
actions.aimove=async()=>{closeModal();return await call('aiHint');};
actions.drawer=()=>toggleDrawer();
actions.buyopen=v=>{const u=S.cfg.buyUrl;if(!u)return'The store link is not set yet. Ask the owner.';window.open(u,'_blank','noopener');return`Opening store for ${v}`;};
{const home=SCREENS.home;SCREENS.home=(el,live)=>{home(el,live);const mn=$('.menu',el);if(!mn||$('#tabq',el))return;mn.insertAdjacentHTML('beforebegin','<input id="tabq" class="gap" placeholder="Search tabs" autocomplete="off" style="margin-bottom:8px">');$('#tabq',el).oninput=e=>{const q=e.target.value.trim().toLowerCase();el.querySelectorAll('.tile').forEach(t=>t.style.display=!q||t.textContent.toLowerCase().includes(q)?'':'none');};};}
{const ranked=SCREENS.ranked;SCREENS.ranked=(el,live)=>{ranked(el,live);const rp=S.me.rp,cur=Math.floor(rp/100);el.insertAdjacentHTML('beforeend','<h2>Rank ladder</h2>'+RANKS.map((r,i)=>`<div class="card row" style="${i===Math.min(cur,19)?'border-color:var(--gold)':''}"><span class="grow"><b>${esc(r)}</b></span><span class="mute">${i*100}+ RP</span>${i===Math.min(cur,19)?'<span class="badge">You</span>':''}</div>`).join('')+(cur>=20?'<p class="mute center">Past Chess Champion: ranks keep climbing with no limit.</p>':''));};}
{const play=SCREENS.play;SCREENS.play=(el,live)=>{play(el,live);const t=$('.top',el)||el.firstElementChild;t?.insertAdjacentHTML('afterend','<div class="grid gap"><button class="btn gold" data-a="queue" data-v="">Quick match</button><button class="btn" data-a="queue" data-v="1">Ranked</button></div><div class="grid"><button class="btn" data-a="go" data-v="bots">Vs Bot</button><button class="btn" data-a="go" data-v="puzzles">Puzzles</button></div>');};}

/* ---------- actions ---------- */
const val=s=>$(s)?.value;
Object.assign(actions,{
  go(v){sfx('tap');go(v);},authtab(v){arg=v;render();},closeOverlay(){overlay('');},
  async logout(){if(!await ask('Log out of your account?','Logout'))return;try{await call('logout',{token});}catch{}signedOut();},
  settingsPage(){go('settings');},refresh(){render();return'Refreshed';},
  board(v){boardTab=v;if(S.screen==='leaders')render();else go('leaders');},
  shoptab(v){shopTab=v;render();},
  async buy(id){const i=item(id);if(!await ask(`Buy ${i.name} for ${i.gem?i.gem+' Diamond':i.coin+' Checoin'}?`,'Buy'))return;await call('buy',{id});sfx('win');return'Purchased '+i.name;},
  async equip(id){await call('equip',{id});return'Equipped';},
  preview(id){celebrate(item(id).val,id);},
  async queue(r){const id=await call('queue',{ranked:!!r});if(!id){searching=true;const m=modal(`<div class="center"><div class="spin"></div><h2>Searching for ${r?'a ranked':'an'} opponent</h2><p class="mute">The match starts when another player joins the queue.</p><button class="btn red wide gap" data-a="cancelWait">Cancel</button></div>`,{lock:true,name:'wait'});}},
  async host(){const code=await call('host',{minutes:Number(val('#mins'))});modal(`<div class="center"><h2>Your room code</h2><div class="result win">${esc(code)}</div><p class="mute">Send this code to a friend. Keep this screen open.</p><div class="spin"></div><button class="btn wide" data-a="copy" data-v="${esc(code)}">Copy code</button><button class="btn red wide gap" data-a="cancelWait">Cancel</button></div>`,{lock:true,name:'wait'});},
  async copy(v){await navigator.clipboard.writeText(v);return'Copied';},
  async cancelWait(){searching=false;closeModal('wait');await call('cancelQueue');},
  async join(){await call('join',{code:val('#jcode')||''});},
  async bot(level){await call('bot',{level,color:val('#bcolor'),minutes:Number(val('#bmins'))});},
  async exitMatch(){const g=S.game;if(g&&!match.myColor(g)){await call('leaveGame',{id:g.id});S.game=null;}else if(g?.over){voice.stop();S.game=null;}go('home');},
  daily:()=>call('daily'),offline:()=>call('collectOffline'),
  redeem:()=>call('redeem',{code:val('#rcode')||''}),
  async mission(v){const[id,w]=v.split('|');return call('mission',{id,weekly:!!w});},
  history(i){const h=S.me.history[i];modal(`<h2>vs ${esc(h.opp)}</h2><p>${h.result.toUpperCase()} by ${esc(h.reason)} ${h.pattern?'('+esc(h.pattern)+')':''}</p><p class="mute">You played ${h.color==='w'?'White':'Black'}, ${h.plies} plies</p><div class="card">${h.pgn.split(' ').map((m,j)=>(j%2?'':`<b>${j/2+1}.</b> `)+esc(m)).join(' ')}</div>`);},
  async removePhoto(){await call('editProfile',{photo:''});return'Using piece avatar';},
  async delAccount(){const m=modal('<h2>Delete account</h2><p class="mute">This cannot be undone.</p><input id="delpw" type="password" placeholder="Password"><button class="btn red wide gap" data-a="delConfirm">Delete forever</button>');},
  async delConfirm(){await call('deleteAccount',{password:val('#delpw')});signedOut();},
  async profile(user){if(user==='bot'||String(user).startsWith('bot_'))return'AI player';const u=await call('profile',{user});modal(`<div class="center"><div style="display:grid;place-items:center">${avatar(u,true)}</div><h1>${esc(u.name)}</h1><div class="mute">@${esc(u.username)}${title(u)?', '+esc(title(u)):''}</div><p style="white-space:pre-wrap">${esc(u.bio)||'<span class="mute">No bio yet</span>'}</p>${socialHtml(u.social)}<p>Lv ${u.level}, ${esc(u.rank)} <i class="dot ${u.online?'on':''}"></i></p></div>${statsHtml(u.stats)}<h2>Recent matches</h2>${u.history.map(h=>`<div class="mute">${h.result.toUpperCase()} vs ${esc(h.opp)} (${esc(h.reason)})</div>`).join('')||'<div class="mute">None</div>'}${u.id!==S.me.id&&!u.friend?`<button class="btn gold wide gap" data-a="addFriend" data-v="${esc(u.username)}">${icon('plus')}Add friend</button>`:''}`,{name:'profile'});},
  async search(){const r=await call('search',{q:val('#fsearch')||''});$('#found').innerHTML=r.map(u=>who(u,undefined,`<button class="btn sm gold" data-a="addFriend" data-v="${esc(u.username)}" aria-label="Add friend">${icon('plus')}</button>`)).join('')||'<p class="mute">No players found</p>';},
  async addFriend(user){const r=await call('addFriend',{user});if(S.screen==='friends')friendList();return typeof r==='string'?r:undefined;},
  async accept(id){await call('answerFriend',{id,accept:true});await friendList();},
  async decline(id){await call('answerFriend',{id,accept:false});await friendList();},
  async unfriend(id){if(!await ask('Remove this friend?','Remove'))return;await call('removeFriend',{id});await friendList();},
  openDm(v){const i=v.indexOf('|');dmWith={id:v.slice(0,i),name:v.slice(i+1)};go('dm');},
  duel:id=>call('invite',{id}),
  giftBox(id){modal(`<h2>Give Checoin</h2><input id="gamt" type="number" min="1" placeholder="Amount"><p class="mute">Level 3 or higher, ${S.cfg.giftDailyLimit} per day.</p><button class="btn gold wide gap" data-a="gift" data-v="${esc(id)}">${icon('gift')}Send gift</button>`,{name:'gift'});},
  async gift(id){const r=await call('gift',{id,amount:Number(val('#gamt'))});closeModal('gift');return r;},
  async invite(v){const[id,a]=v.split('|');closeModal('invite');await call('answerInvite',{id,accept:!!a});},
  async spectate(id){await call('spectate',{id});},
  fullscreen:()=>goFull(),
});

/* ---------- fullscreen, prefs, boot ---------- */
const root=document.documentElement,canFull=!!(root.requestFullscreen||root.webkitRequestFullscreen),standalone=matchMedia('(display-mode: fullscreen),(display-mode: standalone)').matches||navigator.standalone;
const isFull=()=>document.fullscreenElement||document.webkitFullscreenElement;
async function goFull(){try{await(root.requestFullscreen?root.requestFullscreen({navigationUI:'hide'}):root.webkitRequestFullscreen?.());await screen.orientation?.lock?.('portrait').catch(()=>{});}catch{}}
if(!canFull&&!standalone)$('#gatenote').textContent='This browser has no fullscreen button. On iPhone, use Share, then Add to Home Screen.';
if(!canFull)$('#enter').textContent='Tap to play';
if(standalone)$('#enter').textContent='Tap to play';
let entered=false;
$('#enter').onclick=async()=>{if(canFull&&!standalone){await goFull();if(!isFull()){$('#gatenote').textContent='Fullscreen was blocked. Open the game in Chrome or Safari, not inside another app, then tap again.';return;}}entered=true;$('#gate').classList.add('hide');music();};
for(const ev of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(ev,()=>{if(entered&&canFull&&!standalone){$('#gate').classList.toggle('hide',!!isFull());$('#enter').textContent='Return to fullscreen';}});
function applyPrefs(){const P=S.prefs;vol.music=P.music/100;vol.sfx=P.sfx/100;if(entered)music();document.body.classList.toggle('low',P.gfx==='low');document.body.classList.toggle('glass',!!P.glass);document.body.classList.toggle('blurfx',!!P.blur);root.style.setProperty('--mv',{fast:'.1s',normal:'.2s',slow:'.4s',off:'0s'}[P.anim]);}
setInterval(()=>{if(connected&&S.me)call('ping').catch(()=>{});},25000);
(async()=>{applyPrefs();try{config=await(await fetch('config.json',{cache:'no-store'})).json();}catch{}
  arg='login';S.screen='auth';render(true);
  if(serverUrl())ensure().catch(e=>toast(e.message));})();
