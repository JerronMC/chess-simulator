// Game server logic. Platform independent: used by worker.js (Cloudflare) and local.js (Node).
import * as C from './chess.js';
import {ITEMS,item,FREE,DAILY_M,WEEKLY_M,ACH,levelOf,levelTitle,rankOf} from './catalog.js';

const DEF={startMinutes:10,increment:0,winCoin:60,drawCoin:25,winXp:80,drawXp:35,multiplier:1,rankedK:30,offlinePerHour:12,offlineCap:150,giftDailyLimit:500,maintenance:false,registration:true,buyUrl:'',chat:true,ownerOnlyChat:false,slowSeconds:0};
const enc=new TextEncoder();
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const rand=(n=16)=>hex(crypto.getRandomValues(new Uint8Array(n)));
const code6=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%32]).join('');
async function hashPw(pw,salt){const k=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:100000},k,256));}
const sha=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
const day=()=>new Date(Date.now()+8*36e5).toISOString().slice(0,10); // Asia/Manila reset
const week=()=>{const d=new Date(Date.now()+8*36e5);d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10);};
class E extends Error{}
const need=(c,m)=>{if(!c)throw new E(m);};
const str=(v,max,min=0)=>{need(typeof v==='string','Invalid input');v=v.trim();need(v.length>=min&&v.length<=max,`Text must be ${min}-${max} characters`);return v;};
const int=(v,min,max)=>{v=Number(v);need(Number.isInteger(v)&&v>=min&&v<=max,`Number must be ${min} to ${max}`);return v;};
const PHOTO=/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

export async function createHub(store,env={}){
  const users=new Map(),names=new Map();
  for(const [,u] of await store.list('u:')){users.set(u.id,u);names.set(u.username.toLowerCase(),u.id);}
  const load=async(k,d)=>(await store.get(k))??d;
  const cfg={...DEF,...await load('cfg',{})},codes=await load('codes',{}),gchat=await load('gchat',[]),groups=await load('groups',{}),log=await load('log',[]);
  const ai=await load('ai',{});
  const BOTN=['Magnus_AI','Nova','Kasparov_Jr','Pawnstorm','Queenie','Rook_Rolla','Bishop_B','Knight_Rider','Zugzwang','Gambit_King','Checkmate_Cat','Endgame_Ed'].map((n,i)=>({id:'bot_'+i,username:'bot_'+n.toLowerCase(),name:n,level:8+i*3,rp:380+i*140,role:'bot',online:true,wins:20+i*14,mates:8+i*6}));
  const botCard=b=>({id:b.id,username:b.username,name:b.name,level:b.level,rank:rankOf(b.rp),rp:b.rp,role:'bot',online:true});
  let ann=await load('ann',null),season=await load('season',{n:1,champions:[]});
  const socks=new Set(),games=new Map(),rooms=new Map(),invites=new Map(),fails=new Map(),pairs=new Map();
  let queue=[];
  const save=u=>store.put('u:'+u.id,u);
  const socksOf=id=>[...socks].filter(s=>s.uid===id);
  const online=id=>socksOf(id).length>0;
  const send=(s,ev,d)=>{try{s.send(JSON.stringify({ev,d}));}catch{}};
  const push=(id,ev,d)=>socksOf(id).forEach(s=>send(s,ev,d));
  const broadcast=(ev,d)=>socks.forEach(s=>s.uid&&send(s,ev,d));
  const isOwner=u=>u&&u.role==='owner';
  const isStaff=u=>u&&(u.role==='owner'||u.role==='admin');
  const STAFF_CMDS=new Set(['stats','users','user','ban','unban','kick','mute','unmute','announce','games','delmsg','clearchat','ownerchat','slow','log']);
  const byName=n=>users.get(names.get(String(n||'').trim().toLowerCase()));
  const target=n=>{const u=byName(n)||users.get(n);need(u,'Player not found');return u;};
  const audit=(who,what)=>{log.unshift({t:Date.now(),who:who.username,what});log.length=Math.min(log.length,300);store.put('log',log);};
  const card=u=>({id:u.id,username:u.username,name:u.name,avatar:u.avatar,photo:u.photo,frame:u.equip.frame,title:u.equip.title,level:levelOf(u.xp).level,rank:rankOf(u.rp),rp:u.rp,role:u.role,
    online:u.privacy.showOnline?online(u.id):false});
  const me=u=>{const {pw,salt,sessions,...r}=u;return{...r,lv:levelOf(u.xp),lvTitle:levelTitle(levelOf(u.xp).level),rank:rankOf(u.rp),season:season.n};};
  const sync=u=>push(u.id,'me',me(u));
  function roll(u){
    if(u.daily.day!==day())u.daily={day:day(),p:{},claimed:[],gifted:0,upload:0};
    if(u.weekly.week!==week())u.weekly={week:week(),p:{},claimed:[]};
  }
  function achievements(u){for(const[id,name,test,c,g]of ACH)if(!u.ach.includes(id)&&test(u)){u.ach.push(id);u.coin+=c;u.gem+=g;push(u.id,'toast',`Achievement: ${name} (+${c} Checoin, +${g} Diamond)`);}}
  function addXp(u,x){const a=levelOf(u.xp).level;u.xp+=x;const b=levelOf(u.xp).level;
    for(let l=a+1;l<=b;l++){u.coin+=50;if(l%5===0){u.coin+=200;u.gem+=3;}}
    if(b>a)push(u.id,'levelup',{level:b,title:levelTitle(b)});}

  /* ---------------- games ---------------- */
  const gameOf=id=>[...games.values()].find(g=>!g.over&&(g.w===id||g.b===id));
  const sideOf=(g,id)=>g.w===id?'w':g.b===id?'b':null;
  const seat=(g,c)=>{const id=g[c];return id.startsWith('bot:')?{id,username:'bot',name:g.bot[0].toUpperCase()+g.bot.slice(1)+' Bot',avatar:'av_king',frame:'frame_none',title:'title_none',level:'AI',rank:'Computer',online:true}:card(users.get(id));};
  function clocks(g){const c={...g.clock};if(!g.over)c[g.s.turn]-=Date.now()-g.turnAt;return c;}
  const view=g=>({id:g.id,mode:g.mode,bot:g.bot,white:seat(g,'w'),black:seat(g,'b'),board:g.s.board,turn:g.s.turn,cas:g.s.cas,ep:g.s.ep,half:g.s.half,full:g.s.full,
    moves:g.moves,last:g.last,check:C.inCheck(g.s),clock:clocks(g),drawOffer:g.drawOffer,claim:claimable(g),captured:g.captured,over:g.over,chat:g.chat,spectators:g.spec.size});
  const watchers=g=>[g.w,g.b,...g.spec].filter(x=>!x.startsWith('bot:'));
  const emit=g=>{const v=view(g);watchers(g).forEach(id=>push(id,'game',v));};
  const claimable=g=>g.s.half>=100?'50-move rule':(g.reps.get(C.key(g.s))||0)>=3?'threefold repetition':null;
  function newGame(mode,a,b,{bot,minutes,color}={}){
    for(const[id,g]of games)if(g.over&&Date.now()-g.endedAt>6e5)games.delete(id);
    const aw=color?color==='w':Math.random()<.5,s=C.parse(),ms=(minutes||cfg.startMinutes)*60000;
    const g={id:rand(6),mode,bot,w:aw?a:b,b:aw?b:a,s,moves:[],last:null,clock:{w:ms,b:ms},inc:cfg.increment*1000,minutes:ms/60000,turnAt:Date.now(),reps:new Map([[C.key(s),1]]),
      captured:{w:[],b:[]},caps:{w:0,b:0},chat:[],spec:new Set(),over:null,drawOffer:null,gone:{},rematch:new Set()};
    games.set(g.id,g);
    queue=queue.filter(q=>q.id!==a&&q.id!==b);
    for(const[k,r]of rooms)if(r.host===a||r.host===b)rooms.delete(k);
    emit(g); botTurn(g); return g;
  }
  function finish(g,winner,reason,pattern=''){
    if(g.over)return; if(reason==='aborted by admin')winner=null; g.clock=clocks(g); if(g.clock.w<0)g.clock.w=0; if(g.clock.b<0)g.clock.b=0;
    g.over={winner,reason,pattern,rewards:{}}; g.endedAt=Date.now(); g.drawOffer=null;
    const ply=g.moves.length, humans=['w','b'].filter(c=>users.has(g[c]));
    const pk=[g.w,g.b].sort().join()+day(); let counted=ply>=10||reason==='checkmate';
    if(humans.length===2){const n=pairs.get(pk)||0; if(n>=5)counted=false; if(counted)pairs.set(pk,n+1);}
    const aborted=reason==='aborted by admin';
    const before={w:users.get(g.w)?.rp||0,b:users.get(g.b)?.rp||0};
    for(const c of humans){
      const u=users.get(g[c]);roll(u);
      const res=!winner?'draw':winner===c?'win':'loss', r={result:res,coin:0,xp:0,rp:0,counted:counted&&!aborted};
      if(r.counted){
        const botMul=g.bot?({beginner:.2,easy:.35,normal:.5,hard:.7,expert:.85,master:1,grandmaster:1.2})[g.bot]:1;
        if(res!=='loss'){r.coin=Math.round((res==='win'?cfg.winCoin:cfg.drawCoin)*botMul*cfg.multiplier);r.xp=Math.round((res==='win'?cfg.winXp:cfg.drawXp)*botMul*cfg.multiplier);}
        u.stats.games++;u.stats[res==='win'?'wins':res==='draw'?'draws':'losses']++;
        if(res==='win'&&reason==='checkmate')u.stats.mates++;
        const inc=(o,k,n=1)=>o.p[k]=(o.p[k]||0)+n;
        inc(u.daily,'play');inc(u.weekly,'games');inc(u.daily,'cap',g.caps[c]);inc(u.daily,'cap2',g.caps[c]);
        if(g.bot)inc(u.daily,'bot');if(g.mode==='ranked')inc(u.daily,'ranked');if(g.mode==='online')inc(u.daily,'online');
        if(res==='win'){inc(u.daily,'win');inc(u.daily,'win3');inc(u.weekly,'wins');if(g.bot)inc(u.weekly,'botwins');if(reason==='checkmate'){inc(u.daily,'mate');inc(u.weekly,'mates');}if(g.mode==='ranked')inc(u.weekly,'rwin');}
      }
      if(g.mode==='ranked'&&!aborted&&(counted||res==='loss')){
        const exp=1/(1+10**((before[c==='w'?'b':'w']-before[c])/400));
        let d=Math.round(cfg.rankedK*((res==='win'?1:res==='draw'?.5:0)-exp));
        if(res==='win')d=counted?Math.max(5,d):0;
        r.rp=Math.max(0,u.rp+d)-u.rp;u.rp+=r.rp;
        const tier=Math.min(19,Math.floor(u.rp/100));
        if(tier>u.bestTier){const gems=(tier-u.bestTier)*3;u.bestTier=tier;u.gem+=gems;push(u.id,'toast',`Rank milestone: ${rankOf(u.rp)} (+${gems} Diamond)`);}
      }
      u.coin+=r.coin;addXp(u,r.xp);
      u.history.unshift({t:Date.now(),mode:g.mode,opp:seat(g,c==='w'?'b':'w').name,color:c,result:res,reason,pattern,plies:ply,rp:r.rp,pgn:g.moves.join(' ')});u.history.length=Math.min(u.history.length,40);
      g.over.rewards[c]=r; achievements(u);save(u);sync(u);
    }
    emit(g);
  }
  function doMove(g,m){
    const c=g.s.turn;
    g.clock[c]-=Date.now()-g.turnAt;
    if(g.clock[c]<=0){timeout(g);return;}
    g.clock[c]+=g.inc;g.turnAt=Date.now();
    const notation=C.san(g.s,m);
    if(m.cap){g.captured[c].push(m.cap);g.caps[c]++;}
    g.s=C.apply(g.s,m);g.moves.push(notation);g.last={from:m.from,to:m.to};
    if(g.drawOffer&&g.drawOffer!==c)g.drawOffer=null;
    const k=C.key(g.s);g.reps.set(k,(g.reps.get(k)||0)+1);
    if(!C.legalMoves(g.s).length){
      if(C.inCheck(g.s))finish(g,c,'checkmate',C.matePattern(g.s,m,g.moves.length));else finish(g,null,'stalemate');
    }else if(C.deadPosition(g.s.board))finish(g,null,'dead position');
    else if(g.reps.get(k)>=5)finish(g,null,'fivefold repetition');
    else if(g.s.half>=150)finish(g,null,'75-move rule');
    else{emit(g);botTurn(g);}
  }
  function botTurn(g){
    if(g.over||!g.bot||!g[g.s.turn].startsWith('bot:'))return;
    setTimeout(()=>{if(g.over)return;const m=C.bestMove(g.s,g.bot);if(m)doMove(g,m);},450);
  }
  function timeout(g){const c=g.s.turn,o=c==='w'?'b':'w';g.clock[c]=0;g.turnAt=Date.now();finish(g,C.canMate(g.s.board,o)?o:null,C.canMate(g.s.board,o)?'timeout':'timeout vs insufficient material');}
  function tick(){
    for(const g of games.values()){
      if(g.over)continue;
      if(clocks(g)[g.s.turn]<=0){timeout(g);continue;}
      for(const c of['w','b'])if(users.has(g[c])){
        if(online(g[c]))delete g.gone[c];
        else{g.gone[c]??=Date.now();if(Date.now()-g.gone[c]>60000){const u=users.get(g[c]);u.flags.disconnects++;finish(g,c==='w'?'b':'w','abandonment');break;}}
      }
    }
    for(const[k,i]of invites)if(Date.now()-i.t>12e4)invites.delete(k);
  }
  const free=id=>{need(!gameOf(id),'Finish your current match first');};

  function kick(id,ev,d){for(const s of socksOf(id)){send(s,ev,d);s.uid=null;}}
  function forfeit(id,reason){const g=gameOf(id);if(g)finish(g,sideOf(g,id)==='w'?'b':'w',reason);queue=queue.filter(q=>q.id!==id);for(const[k,r]of rooms)if(r.host===id)rooms.delete(k);}
  const banInfo=u=>{if(u.ban&&u.ban.until&&Date.now()>u.ban.until){u.ban=null;save(u);}return u.ban;};

  /* ---------------- admin ---------------- */
  const admin={
    ban(a,{user,reason='Rule violation',hours=0}){const u=target(user);need(!isOwner(u),'The owner cannot be banned');u.ban={reason:str(String(reason),200),until:Number(hours)>0?Date.now()+hours*36e5:0};forfeit(u.id,'ban');u.sessions=[];save(u);kick(u.id,'banned',u.ban);return`Banned ${u.username}`;},
    unban(a,{user}){const u=target(user);u.ban=null;save(u);return`Unbanned ${u.username}`;},
    kick(a,{user}){const u=target(user);need(!isOwner(u),'Cannot kick the owner');forfeit(u.id,'kick');u.sessions=[];save(u);kick(u.id,'kicked','You were kicked by the admin');return`Kicked ${u.username}`;},
    mute(a,{user,minutes=60}){const u=target(user);need(!isOwner(u),'Cannot mute the owner');u.mutedUntil=Date.now()+int(minutes,1,525600)*6e4;save(u);sync(u);return`Muted ${u.username}`;},
    unmute(a,{user}){const u=target(user);u.mutedUntil=0;save(u);sync(u);return`Unmuted ${u.username}`;},
    give(a,{user,currency,amount}){const u=target(user),k=currency==='diamond'?'gem':'coin';u[k]=Math.max(0,u[k]+int(amount,-1e15,1e15));save(u);sync(u);return`${u.username}: ${u[k]} ${k==='gem'?'Diamond':'Checoin'}`;},
    giveitem(a,{user,item:id}){const u=target(user);need(item(id),'Unknown item id');if(!u.inv.includes(id))u.inv.push(id);save(u);sync(u);return`Gave ${id} to ${u.username}`;},
    setlevel(a,{user,level}){const u=target(user);level=int(level,1,1e9);let x=0;for(let l=1;l<level;l++)x+=100+(l===1?0:Math.min(l,100)*20);u.xp=x;save(u);sync(u);return`${u.username} is level ${level}`;},
    setrp(a,{user,rp}){const u=target(user);u.rp=int(rp,0,1e12);save(u);sync(u);return`${u.username}: ${u.rp} RP (${rankOf(u.rp)})`;},
    setai(a,{apikey,model}){if(apikey)ai.key=String(apikey).trim().slice(0,200);if(model)ai.model=String(model).trim().slice(0,80);store.put('ai',ai);return`AI cheat: key ${ai.key?'saved':'missing'}, model ${ai.model||'llama-3.3-70b-versatile'}`;},
    aiinfo:()=>({hasKey:!!ai.key,model:ai.model||'llama-3.3-70b-versatile'}),
    setstats(a,{user,games,wins,losses,draws,mates}){const u=target(user),s=u.stats,set=(k,v)=>{if(v!==undefined&&v!=='')s[k]=int(v,0,1e9);};set('wins',wins);set('losses',losses);set('draws',draws);set('mates',mates);set('games',games);if(games===undefined||games==='')s.games=s.wins+s.losses+s.draws;save(u);sync(u);return`${u.username}: ${s.games} games, ${s.wins}W ${s.losses}L ${s.draws}D, ${s.mates} mates`;},
    clearhistory(a,{user}){const u=target(user);u.history=[];save(u);sync(u);return`Match history removed for ${u.username}`;},
    resetstats(a,{user}){const u=target(user);u.stats={games:0,wins:0,losses:0,draws:0,mates:0};u.rp=0;u.history=[];save(u);sync(u);return`Stats reset for ${u.username}`;},
    async resetpw(a,{user,password}){const u=target(user);need(!isOwner(u),'Change the owner password in Edit Account');str(password,100,8);u.salt=rand();u.pw=await hashPw(password,u.salt);u.sessions=[];await save(u);kick(u.id,'kicked','Your password was reset. Log in again.');return`Password reset for ${u.username}`;},
    deluser(a,{user,confirm}){const u=target(user);need(!isOwner(u),'Cannot delete the owner');need(confirm===u.username,'Type the exact username to confirm');wipe(u);return`Deleted ${confirm}`;},
    announce(a,{text}){ann=text?{text:str(String(text),500),t:Date.now()}:null;store.put('ann',ann);broadcast('announce',ann);return ann?'Announcement sent':'Announcement cleared';},
    code(a,{code,coin=0,diamond=0,uses=1,item:it='',hours=0}){code=(code||code6()).toUpperCase();need(/^[A-Z0-9_-]{3,24}$/.test(code),'Code: 3-24 letters or numbers');need(!it||item(it),'Unknown item id');
      codes[code]={coin:int(coin,0,1e15),gem:int(diamond,0,1e12),item:it,uses:int(uses,1,1e9),used:[],until:Number(hours)>0?Date.now()+hours*36e5:0};store.put('codes',codes);return`Code created: ${code}`;},
    delcode(a,{code}){delete codes[String(code).toUpperCase()];store.put('codes',codes);return'Code deleted';},
    codes:()=>codes,
    users:()=>[...users.values()].map(u=>({...card(u),online:online(u.id),coin:u.coin,gem:u.gem,stats:u.stats,created:u.created,lastSeen:u.lastSeen,ban:banInfo(u),mutedUntil:u.mutedUntil,flags:u.flags})),
    user:(a,{user})=>{const u=target(user);return{...me(u),online:online(u.id)};},
    games:()=>[...games.values()].filter(g=>!g.over).map(g=>({id:g.id,mode:g.mode,white:seat(g,'w').name,black:seat(g,'b').name,plies:g.moves.length})),
    endgame(a,{id}){const g=games.get(id);need(g&&!g.over,'No live game with that id');finish(g,null,'aborted by admin');return'Game ended';},
    delmsg(a,{id}){const i=gchat.findIndex(m=>m.id===id);need(i>=0,'Message not found');const[m]=gchat.splice(i,1);if(m.file)store.delete('f:'+m.file.id);store.put('gchat',gchat);broadcast('gdel',id);return'Message deleted';},
    ownerchat(a,{on}){cfg.ownerOnlyChat=on==='on'||on===true||on==='true';store.put('cfg',cfg);return 'Members chat is '+(cfg.ownerOnlyChat?'disabled (owner only)':'enabled');},
    slow(a,{seconds}){cfg.slowSeconds=int(seconds,0,3600);store.put('cfg',cfg);return cfg.slowSeconds?`Slow mode ${cfg.slowSeconds}s`:'Slow mode off';},
    addadmin(a,{user}){const u=target(user);need(!isOwner(u),'Already the owner');u.role='admin';save(u);sync(u);push(u.id,'toast','You are now an admin');return`${u.username} is now an admin`;},
    deladmin(a,{user}){const u=target(user);need(u.role==='admin','Not an admin');u.role='user';save(u);sync(u);return`${u.username} is no longer an admin`;},
    admins:()=>[...users.values()].filter(x=>isStaff(x)).map(x=>x.username+' ('+x.role+')').join(', '),
    setbuy(a,{url}){url=String(url||'').trim();need(!url||/^https:\/\/[^\s]+$/.test(url),'Use an https:// link');cfg.buyUrl=url.slice(0,300);store.put('cfg',cfg);return url?'Store link saved':'Store link removed';},
    clearchat(){for(const m of gchat)if(m.file)store.delete('f:'+m.file.id);gchat.length=0;store.put('gchat',gchat);broadcast('gclear',1);return'Global chat cleared';},
    config(a,{key,value}){if(!key)return cfg;need(Object.hasOwn(DEF,key),'Unknown key. Keys: '+Object.keys(DEF).join(', '));
      if(typeof DEF[key]==='boolean')cfg[key]=value===true||value==='true'||value==='on';else{const n=Number(value);need(Number.isFinite(n)&&n>=0&&n<=1e12,'Invalid number');if(key==='startMinutes')need(n>=1&&n<=180,'1-180 minutes');cfg[key]=n;}
      store.put('cfg',cfg);if(key==='maintenance'&&cfg.maintenance)for(const u of users.values())if(!isOwner(u)&&online(u.id)){forfeit(u.id,'aborted by admin');kick(u.id,'kicked','Server is under maintenance');}return`${key} = ${cfg[key]}`;},
    endseason(){const top=[...users.values()].filter(u=>!u.ban&&u.rp>0).sort((x,y)=>y.rp-x.rp);
      top.forEach((u,i)=>{const gem=i===0?100:i<3?60:i<10?30:5,coin=Math.min(5000,u.rp*2);u.gem+=gem;u.coin+=coin;if(i===0)season.champions.unshift({season:season.n,id:u.id,rp:u.rp});u.rp=Math.floor(u.rp/2);save(u);sync(u);push(u.id,'toast',`Season ${season.n} reward: ${coin} Checoin, ${gem} Diamond`);});
      season.n++;store.put('season',season);return`Season ended. Season ${season.n} started.`;},
    log:()=>log,
    stats:()=>({accounts:users.size,online:[...users.keys()].filter(online).length,liveGames:admin.games().length,banned:[...users.values()].filter(u=>u.ban).length,season:season.n}),
  };
  const READ=new Set(['users','user','games','codes','log','stats','admins','aiinfo']);
  function wipe(u){forfeit(u.id,'account deleted');kick(u.id,'kicked','Account deleted');for(const o of users.values()){const n=o.friends.length+o.requests.length;o.friends=o.friends.filter(x=>x!==u.id);o.requests=o.requests.filter(x=>x!==u.id);if(n!==o.friends.length+o.requests.length)save(o);}users.delete(u.id);names.delete(u.username.toLowerCase());store.delete('u:'+u.id);}

  /* ---------------- chat & files ---------------- */
  function canSpeak(u){need(cfg.chat||isOwner(u),'Chat is turned off');need(!cfg.ownerOnlyChat||isOwner(u),'Only the owner can chat right now');need(!(u.mutedUntil>Date.now()),'You are muted');}
  async function makeMsg(u,d,scope){
    canSpeak(u);const now=Date.now();u._r=(u._r||[]).filter(t=>now-t<10000);need(u._r.length<8,'Slow down');u._r.push(now);
    const text=str(String(d.text||''),500);let file=null;
    if(scope==='global'&&cfg.slowSeconds>0&&!isOwner(u)){need(now-(u._gl||0)>=cfg.slowSeconds*1000,`Slow mode: wait ${Math.ceil((cfg.slowSeconds*1000-(now-(u._gl||0)))/1000)}s`);u._gl=now;}
    if(d.file){const{name,type,data}=d.file;need(typeof data==='string'&&data.length<=1400000&&/^[A-Za-z0-9+/=]*$/.test(data),'File must be 1 MB or smaller');
      roll(u);need(u.daily.upload+data.length<=14e6,'Daily upload limit reached');u.daily.upload+=data.length;
      file={id:rand(12),name:str(String(name||'file'),120,1),type:String(type||'').slice(0,100),size:Math.floor(data.length*.75)};
      await store.put('f:'+file.id,{scope,data,type:file.type,name:file.name});save(u);}
    need(text||file||d.poll,'Empty message');
    let poll=null;
    if(d.poll&&scope==='global'){const q=str(String(d.poll.q||''),120,1),o=(Array.isArray(d.poll.o)?d.poll.o:[]).slice(0,6).map(x=>str(String(x),40,1));need(o.length>=2,'A poll needs 2 to 6 options');poll={q,o,votes:{}};}
    const ment=[...new Set((text.match(/@([A-Za-z0-9_]{3,16})/g)||[]).map(x=>x.slice(1).toLowerCase()))].slice(0,5);
    return{id:rand(8),t:now,from:u.id,name:u.name,username:u.username,role:u.role,text,file,poll,react:{},ment,voice:!!(file&&/^audio\//.test(file.type))};
  }
  const dmKey=(a,b)=>'dm:'+[a,b].sort().join('|');

  /* ---------------- player operations ---------------- */
  async function session(s,u){const token=rand(32);u.sessions=[...u.sessions,{h:await sha(token),t:Date.now()}].slice(-5);return{token,...await enter(s,u)};}
  async function enter(s,u){
    const b=banInfo(u);if(b){const e=new E('banned');e.ban=b;throw e;}
    need(!cfg.maintenance||isOwner(u),'Server is under maintenance');
    s.uid=u.id;roll(u);
    if(!u.offlineSince&&socksOf(u.id).length<2){const hrs=(Date.now()-u.lastSeen)/36e5;u.offline=Math.min(cfg.offlineCap,u.offline+Math.floor(Math.max(0,hrs)*cfg.offlinePerHour));}
    u.lastSeen=Date.now();await save(u);
    const g=gameOf(u.id);if(g)setTimeout(()=>push(u.id,'game',view(g)),50);
    return{me:me(u),ann,cfg};
  }
  async function aiPick(u){need(isOwner(u),'Owner only');need(ai.key,'Set the Groq API key in Admin Panel > Cheat');const g=gameOf(u.id);need(g&&g.s,'No active match');const s=g.s,me_=s.turn,opp=me_==='w'?'b':'w',legal=C.legalMoves(s);need(legal.length,'No legal moves');
    const V={p:1,n:3,b:3,r:5,q:9,k:0},nm=m=>C.sq(m.from)+C.sq(m.to)+(m.promo||'');
    const info=legal.map(m=>{const s2=C.apply(s,m),mate=C.inCheck(s2)&&!C.legalMoves(s2).length,tags=[];
      if(mate)tags.push('CHECKMATE');else if(C.inCheck(s2))tags.push('check');
      if(m.cap)tags.push('captures '+m.cap.toLowerCase());if(m.promo)tags.push('promotes');
      const att=C.attackers(s2.board,m.to,opp).length>0,def=C.attackers(s2.board,m.to,me_).length>0;
      if(att&&!def)tags.push('LOSES PIECE (attacked, undefended)');else if(att)tags.push('attacked but defended');
      return{m,n:nm(m),mate,tags};});
    const mates=info.filter(x=>x.mate);
    let pick='',src='Groq';
    if(mates.length){pick=mates[0].n;src='checkmate finder';}
    else{
      const eng=C.bestMove(s,'expert'),engN=eng?nm(eng):'';
      const rows=[];for(let r=0;r<8;r++)rows.push((8-r)+' '+s.board.slice(r*8,r*8+8).map(x=>x||'.').join(' '));rows.push('  a b c d e f g h');
      const prompt=`Board (uppercase = white, lowercase = black):\n${rows.join('\n')}\nSide to move: ${me_==='w'?'white':'black'}${C.inCheck(s)?' (KING IN CHECK, you must defend)':''}\nMoves so far: ${g.moves.join(' ')||'(start)'}\nLegal moves with tags:\n${info.map(x=>x.n+(x.tags.length?' ['+x.tags.join(', ')+']':'')).join('\n')}\nStrong engine suggestion: ${engN}\nPriorities: 1) checkmate 2) escape check 3) never move to LOSES PIECE squares unless winning more 4) defend attacked pieces 5) win material 6) deliver safe checks 7) develop pieces, castle, protect the king.\nReply with exactly one move from the list.`;
      try{const r=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+ai.key},body:JSON.stringify({model:ai.model||'llama-3.3-70b-versatile',temperature:0,max_tokens:12,messages:[{role:'system',content:'You are a grandmaster chess engine. Reply with exactly one move from the legal list and nothing else.'},{role:'user',content:prompt}]})});const j=await r.json();if(!r.ok)throw new E(j.error?.message||'Groq error');pick=((j.choices?.[0]?.message?.content)||'').toLowerCase().match(/[a-h][1-8][a-h][1-8][qrbn]?/)?.[0]||'';}catch(e){if(e instanceof E)throw e;}
      const ch=info.find(x=>x.n===pick);
      if(!ch||ch.tags.some(t=>t.startsWith('LOSES PIECE'))&&!ch.m.cap&&info.some(x=>!x.tags.some(t=>t.startsWith('LOSES PIECE')))&&engN&&!(info.find(x=>x.n===engN)?.tags.some(t=>t.startsWith('LOSES')))){pick=engN;src='built-in engine (safer move)';}
    }
    return{pick,src,g,legal};}
  const pub={
    async register(s,{username,password,name,ownerKey}){
      need(cfg.registration,'Registration is closed');
      username=str(username,16,3);need(/^[A-Za-z0-9_]+$/.test(username),'Username: letters, numbers, underscore');str(password,100,8);
      const low=username.toLowerCase();need(!names.has(low)&&low!=='bot','Username is taken');
      let role='player';
      if(low==='jerron'){need(![...users.values()].some(x=>x.role==='owner'),'The owner account already exists');role='owner';}
      const k='reg:'+s.ip+day(),n=fails.get(k)||0;need(n<8,'Too many new accounts today');fails.set(k,n+1);
      const id=rand(8),salt=rand();names.set(low,id);
      const u={id,username:role==='owner'?'Jerron':username,name:str(name||username,24,1),bio:'',role,salt,pw:await hashPw(password,salt),sessions:[],created:Date.now(),lastSeen:Date.now(),
        coin:200,gem:5,xp:0,rp:0,bestTier:0,offline:0,mutedUntil:0,ban:null,avatar:'av_pawn',color:'#ffc933',photo:'',
        equip:{board:'board_classic',piece:'piece_classic',frame:'frame_none',fx:'fx_none',title:'title_none',emote:'emote_basic'},inv:[...FREE],
        stats:{games:0,wins:0,losses:0,draws:0,mates:0},history:[],friends:[],requests:[],ach:[],flags:{illegal:0,disconnects:0},unread:{},
        privacy:{showOnline:true,allowRequests:true,allowSpectate:true},daily:{day:'',p:{},claimed:[],gifted:0,upload:0},weekly:{week:'',p:{},claimed:[]},streak:0,lastDaily:''};
      users.set(id,u);return session(s,u);
    },
    async login(s,{username,password}){
      const k=s.ip+'|'+String(username).toLowerCase(),f=fails.get(k);need(!f||f.n<6||Date.now()-f.t>3e5,'Too many attempts. Wait 5 minutes.');
      const u=byName(username),ok=u&&await hashPw(String(password).slice(0,100),u.salt)===u.pw;
      if(!ok){fails.set(k,{n:(f&&Date.now()-f.t<3e5?f.n:0)+1,t:Date.now()});throw new E('Wrong username or password');}
      fails.delete(k);return session(s,u);
    },
    async resume(s,{token}){const h=await sha(String(token));const u=[...users.values()].find(u=>u.sessions.some(x=>x.h===h&&Date.now()-x.t<30*864e5));need(u,'Session expired');s.token=token;return enter(s,u);},
  };
  const ops={
    async logout(u,{token},s){const h=await sha(String(token));u.sessions=u.sessions.filter(x=>x.h!==h);forfeit(u.id,'resignation');u.lastSeen=Date.now();await save(u);s.uid=null;return 1;},
    ping:u=>{u.lastSeen=Date.now();return 1;},
    editProfile(u,d){
      if(d.name!==undefined)u.name=str(d.name,24,1);
      if(d.bio!==undefined)u.bio=str(d.bio,300);
      for(const k of['tiktok','youtube','twitter','x','facebook','instagram','discord'])if(d['soc_'+k]!==undefined){const v=str(String(d['soc_'+k]),80);need(!/^\s*(javascript|data|vbscript):/i.test(v),'Invalid link');(u.social??={})[k]=v;}
      if(d.color!==undefined){need(/^#[0-9a-f]{6}$/i.test(d.color),'Bad color');u.color=d.color;}
      if(d.photo!==undefined){need(d.photo===''||(d.photo.length<60000&&PHOTO.test(d.photo)),'Invalid photo');u.photo=d.photo;}
      if(d.username!==undefined&&d.username!==u.username){need(!isOwner(u),'The owner username is fixed');const n=str(d.username,16,3),l=n.toLowerCase();need(/^[A-Za-z0-9_]+$/.test(n)&&l!=='jerron'&&l!=='bot','Username not allowed');need(!names.has(l)||names.get(l)===u.id,'Username is taken');names.delete(u.username.toLowerCase());u.username=n;names.set(l,u.id);}
      if(d.privacy)for(const k in u.privacy)if(typeof d.privacy[k]==='boolean')u.privacy[k]=d.privacy[k];
      save(u);sync(u);return 1;},
    async password(u,{old,next},s){need(await hashPw(String(old),u.salt)===u.pw,'Current password is wrong');str(next,100,8);u.salt=rand();u.pw=await hashPw(next,u.salt);const h=await sha(String(s.token||''));u.sessions=u.sessions.filter(x=>x.h===h);await save(u);return 1;},
    async aiHint(u){const{pick,src}=await aiPick(u);return`Best move: ${pick.slice(0,2)} to ${pick.slice(2,4)}${pick[4]?' ='+pick[4]:''} (${src})`;},
    async aiPlay(u,{id}){const{pick,g,legal}=await aiPick(u);need(g.id===id&&!g.over,'Match changed');need(g.s.turn===sideOf(g,u.id),'Not your turn');const m=legal.find(x=>C.sq(x.from)+C.sq(x.to)+(x.promo||'')===pick);need(m,'No move');doMove(g,m);return 1;},
    clearHistory(u){u.history=[];save(u);sync(u);return 'Match history removed';},
    async deleteAccount(u,{password}){need(!isOwner(u),'The owner account cannot be deleted');need(await hashPw(String(password),u.salt)===u.pw,'Wrong password');wipe(u);return 1;},
    profile(u,{user}){const t=target(user);return{...card(t),bio:t.bio,social:t.social||{},color:t.color,stats:t.stats,created:t.created,history:t.history.slice(0,10).map(({pgn,...h})=>h),friend:u.friends.includes(t.id)};},
    search(u,{q}){q=String(q||'').toLowerCase();return[...users.values()].filter(x=>x.id!==u.id&&(x.username.toLowerCase().includes(q)||x.name.toLowerCase().includes(q))).slice(0,20).map(card);},
    buy(u,{id}){const it=item(id);need(it,'Unknown item');need(!u.inv.includes(id),'Already owned');need(u.coin>=it.coin&&u.gem>=it.gem,'Not enough currency');u.coin-=it.coin;u.gem-=it.gem;u.inv.push(id);save(u);sync(u);return 1;},
    equip(u,{id}){const it=item(id);need(it&&u.inv.includes(id),'Not owned');if(it.type==='avatar'){u.avatar=id;u.photo='';}else u.equip[it.type]=id;save(u);sync(u);return 1;},
    redeem(u,{code}){const k=String(code||'').trim().toUpperCase(),c=Object.hasOwn(codes,k)?codes[k]:null;need(c,'Invalid code');need(!c.until||Date.now()<c.until,'Code expired');need(!c.used.includes(u.id),'Already redeemed');need(c.used.length<c.uses,'Code fully used');c.used.push(u.id);u.coin+=c.coin;u.gem+=c.gem;if(c.item&&!u.inv.includes(c.item))u.inv.push(c.item);store.put('codes',codes);save(u);sync(u);return`+${c.coin} Checoin, +${c.gem} Diamond${c.item?', '+item(c.item).name:''}`;},
    daily(u){need(u.lastDaily!==day(),'Come back tomorrow');const y=new Date(Date.now()+8*36e5-864e5).toISOString().slice(0,10);u.streak=u.lastDaily===y?u.streak+1:1;u.lastDaily=day();
      const d=(u.streak-1)%7+1,coin=50+d*20,xp=30+d*5,gem=d===7?5:d===4?2:0;let extra='';
      if(d===7&&!u.inv.includes('frame_bronze')){u.inv.push('frame_bronze');extra=', Bronze Ring frame';}
      u.coin+=coin;u.gem+=gem;addXp(u,xp);save(u);sync(u);return`Day ${d}: +${coin} Checoin, +${xp} XP${gem?`, +${gem} Diamond`:''}${extra}`;},
    mission(u,{id,weekly}){const o=weekly?u.weekly:u.daily,m=(weekly?WEEKLY_M:DAILY_M).find(m=>m[0]===id);need(m&&(o.p[id]||0)>=m[2],'Not complete');need(!o.claimed.includes(id),'Already claimed');o.claimed.push(id);u.coin+=m[3];u.gem+=m[5]||0;addXp(u,m[4]);achievements(u);save(u);sync(u);return`+${m[3]} Checoin, +${m[4]} XP${m[5]?`, +${m[5]} Diamond`:''}`;},
    collectOffline(u){const n=u.offline;need(n>0,'Nothing to collect yet');u.coin+=n;u.offline=0;save(u);sync(u);return`+${n} Checoin`;},
    leaderboard(u,{cat}){
      const f={rank:x=>x.rp,level:x=>x.xp,wins:x=>x.stats.wins,mates:x=>x.stats.mates,coin:x=>x.coin}[cat];
      if(cat==='champions')return season.champions.filter(c=>users.has(c.id)).map(c=>({...card(users.get(c.id)),value:`Season ${c.season}, ${c.rp} RP`}));
      need(f,'Unknown board');const real=[...users.values()].filter(x=>!x.ban).map(x=>({s:f(x),c:{...card(x),value:cat==='level'?'Lv '+levelOf(x.xp).level:cat==='rank'?`${rankOf(x.rp)}, ${x.rp} RP`:f(x)}}));
      const bf={rank:b=>b.rp,level:b=>b.level*500,wins:b=>b.wins,mates:b=>b.mates}[cat];const bots=bf?BOTN.map(b=>({s:bf(b),c:{...botCard(b),value:cat==='level'?'Lv '+b.level:cat==='rank'?`${rankOf(b.rp)}, ${b.rp} RP`:cat==='wins'?b.wins:b.mates}})):[];
      return[...real,...bots].sort((a,b)=>b.s-a.s).slice(0,50).map(x=>x.c);},
    friends(u){const f=id=>users.get(id)&&{...card(users.get(id)),playing:!!gameOf(id)&&users.get(id).privacy.showOnline,gameId:users.get(id).privacy.allowSpectate?gameOf(id)?.id:null,unread:u.unread[id]||0};return{friends:u.friends.map(f).filter(Boolean),requests:u.requests.map(f).filter(Boolean)};},
    addFriend(u,{user}){const t=target(user);need(t!==u,'That is you');need(!u.friends.includes(t.id),'Already friends');
      if(u.requests.includes(t.id))return ops.answerFriend(u,{id:t.id,accept:true});
      need(t.privacy.allowRequests,'This player does not accept requests');need(!t.requests.includes(u.id),'Request already sent');need(t.requests.length<100,'Their request list is full');t.requests.push(u.id);save(t);push(t.id,'social',`${u.name} sent you a friend request`);return'Request sent';},
    answerFriend(u,{id,accept}){need(u.requests.includes(id),'No such request');u.requests=u.requests.filter(x=>x!==id);const t=users.get(id);if(accept&&t){u.friends.push(id);t.friends.push(u.id);t.requests=t.requests.filter(x=>x!==u.id);achievements(t);achievements(u);save(t);push(id,'social',`${u.name} is now your friend`);sync(t);}save(u);sync(u);return accept?'Friend added':'Request declined';},
    removeFriend(u,{id}){const t=users.get(id);u.friends=u.friends.filter(x=>x!==id);if(t){t.friends=t.friends.filter(x=>x!==u.id);save(t);push(id,'social','');}save(u);return'Removed';},
    gift(u,{id,amount}){need(u.friends.includes(id),'Friends only');const t=users.get(id);amount=int(amount,1,1e6);need(isOwner(u)||levelOf(u.xp).level>=3,'Reach level 3 to send gifts');roll(u);need(isOwner(u)||u.daily.gifted+amount<=cfg.giftDailyLimit,`Daily gift limit is ${cfg.giftDailyLimit}`);need(u.coin>=amount,'Not enough Checoin');u.coin-=amount;t.coin+=amount;u.daily.gifted+=amount;save(u);save(t);sync(u);sync(t);push(id,'toast',`${u.name} gave you ${amount} Checoin`);return'Gift sent';},
    async dmHistory(u,{id}){need(u.friends.includes(id),'Friends only');delete u.unread[id];save(u);return load(dmKey(u.id,id),[]);},
    async dm(u,d){need(u.friends.includes(d.id),'Friends only');const t=users.get(d.id),k=dmKey(u.id,d.id),m=await makeMsg(u,d,k),l=await load(k,[]);l.push(m);while(l.length>100){const o=l.shift();if(o.file)store.delete('f:'+o.file.id);}await store.put(k,l);t.unread[u.id]=(t.unread[u.id]||0)+1;save(t);push(t.id,'dm',{with:u.id,m});push(u.id,'dm',{with:t.id,m});return 1;},
    gReact(u,{id,e}){canSpeak(u);need(['👍','❤️','😂','😮','😢','🔥','♟️'].includes(e),'Bad reaction');const m=gchat.find(x=>x.id===id);need(m,'Message not found');m.react??={};const l=m.react[e]||[];m.react[e]=l.includes(u.id)?l.filter(x=>x!==u.id):[...l,u.id];if(!m.react[e].length)delete m.react[e];store.put('gchat',gchat);broadcast('gedit',m);return 1;},
    gVote(u,{id,i}){canSpeak(u);const m=gchat.find(x=>x.id===id);need(m?.poll,'Poll not found');i=int(i,0,m.poll.o.length-1);m.poll.votes[u.id]=i;store.put('gchat',gchat);broadcast('gedit',m);return 1;},
    gEdit(u,{id,text}){const m=gchat.find(x=>x.id===id);need(m,'Message not found');need(isOwner(u)||m.from===u.id,'You can only edit your own message');canSpeak(u);m.text=str(String(text||''),500,1);m.edited=Date.now();store.put('gchat',gchat);broadcast('gedit',m);return 1;},
    gDelete(u,{id}){const i=gchat.findIndex(x=>x.id===id);need(i>=0,'Message not found');need(isOwner(u)||gchat[i].from===u.id,'You can only delete your own message');const[m]=gchat.splice(i,1);if(m.file)store.delete('f:'+m.file.id);store.put('gchat',gchat);broadcast('gdel',id);return 1;},
    gPin(u,{id}){need(isOwner(u),'Owner only');gchat.forEach(x=>{if(x.id!==id)delete x.pin;});const m=gchat.find(x=>x.id===id);need(m,'Message not found');m.pin=!m.pin;store.put('gchat',gchat);broadcast('gedit',m);return m.pin?'Pinned':'Unpinned';},
    people(u){return[...users.values()].filter(x=>x.id!==u.id&&!x.ban&&!u.friends.includes(x.id)&&x.privacy.allowRequests).sort((a,b)=>online(b.id)-online(a.id)||b.lastSeen-a.lastSeen).slice(0,100).map(x=>({...card(x),online:online(x.id)})).concat(BOTN.map(botCard));},
    groupList(u){return Object.values(groups).map(g=>({id:g.id,name:g.name,desc:g.desc,members:g.members.length,joined:g.members.includes(u.id),mine:g.owner===u.id}));},
    groupCreate(u,{name,desc}){need(Object.keys(groups).length<500,'Too many communities');name=str(String(name||''),30,3);const id=rand(6);groups[id]={id,name,desc:str(String(desc||''),120),owner:u.id,members:[u.id],chat:[]};store.put('groups',groups);return id;},
    groupJoin(u,{id}){const g=groups[id];need(g,'Community not found');need(g.members.length<1000,'Community is full');if(!g.members.includes(u.id))g.members.push(u.id);store.put('groups',groups);return'Joined';},
    groupLeave(u,{id}){const g=groups[id];need(g,'Community not found');g.members=g.members.filter(x=>x!==u.id);if(!g.members.length||g.owner===u.id&&!g.members.length)delete groups[id];else if(g.owner===u.id)g.owner=g.members[0];store.put('groups',groups);return'Left';},
    groupHistory(u,{id}){const g=groups[id];need(g&&g.members.includes(u.id),'Join this community first');return g.chat;},
    async groupSend(u,d){const g=groups[d.id];need(g&&g.members.includes(u.id),'Join this community first');const m=await makeMsg(u,d,'group:'+g.id);g.chat.push(m);while(g.chat.length>80){const o=g.chat.shift();if(o.file)store.delete('f:'+o.file.id);}store.put('groups',groups);for(const x of g.members)push(x,'gpmsg',{gid:g.id,m});return 1;},
    groupDelete(u,{id}){const g=groups[id];need(g&&(g.owner===u.id||isStaff(u)),'Only the community owner can delete it');for(const m of g.chat)if(m.file)store.delete('f:'+m.file.id);delete groups[id];store.put('groups',groups);return'Community deleted';},
    globalHistory:()=>gchat,
    async global(u,d){const m=await makeMsg(u,d,'global');gchat.push(m);while(gchat.length>100){const o=gchat.shift();if(o.file)store.delete('f:'+o.file.id);}await store.put('gchat',gchat);broadcast('gmsg',m);return 1;},
    async file(u,{id}){const f=await store.get('f:'+String(id));need(f,'File no longer available');
      if(f.scope.startsWith('dm:'))need(f.scope.slice(3).split('|').includes(u.id),'No access');
      if(f.scope.startsWith('group:'))need(groups[f.scope.slice(6)]?.members.includes(u.id),'No access');
      if(f.scope.startsWith('game:')){const g=games.get(f.scope.slice(5));need(g&&watchers(g).includes(u.id),'No access');}
      return{name:f.name,type:f.type,data:f.data};},
    bot(u,{level,minutes,color}){free(u.id);need(Object.hasOwn(C.LEVELS,level),'Unknown level');return newGame('bot',u.id,'bot:'+level,{bot:level,minutes:minutes?int(minutes,1,180):0,color:['w','b'].includes(color)?color:null}).id;},
    queue(u,{ranked}){free(u.id);queue=queue.filter(q=>q.id!==u.id&&online(q.id)&&!gameOf(q.id));const mode=ranked?'ranked':'online';
      const i=queue.findIndex(q=>q.mode===mode);if(i>=0){const[q]=queue.splice(i,1);return newGame(mode,u.id,q.id).id;}queue.push({id:u.id,mode});return null;},
    cancelQueue(u){queue=queue.filter(q=>q.id!==u.id);for(const[k,r]of rooms)if(r.host===u.id)rooms.delete(k);return 1;},
    host(u,{minutes}){free(u.id);ops.cancelQueue(u);let k=code6();rooms.set(k,{host:u.id,minutes:int(minutes||cfg.startMinutes,1,180)});return k;},
    join(u,{code}){free(u.id);const k=String(code).trim().toUpperCase(),r=rooms.get(k);need(r&&online(r.host),'Room code not found');need(r.host!==u.id,'Share this code with a friend');need(!gameOf(r.host),'Host is busy');rooms.delete(k);return newGame('friend',r.host,u.id,{minutes:r.minutes}).id;},
    invite(u,{id,minutes}){free(u.id);need(u.friends.includes(id),'Friends only');need(online(id),'Friend is offline');need(!gameOf(id),'Friend is in a match');const k=rand(6);invites.set(k,{from:u.id,to:id,minutes:int(minutes||cfg.startMinutes,1,180),t:Date.now()});push(id,'invite',{id:k,from:card(u)});return'Duel invite sent';},
    answerInvite(u,{id,accept}){const i=invites.get(id);need(i&&i.to===u.id,'Invite expired');invites.delete(id);if(!accept){push(i.from,'toast',`${u.name} declined your duel`);return 1;}free(u.id);need(online(i.from)&&!gameOf(i.from),'Host is no longer available');newGame('friend',i.from,u.id,{minutes:i.minutes});return 1;},
    spectate(u,{id}){const g=games.get(id);need(g&&!g.over,'Match not available');need(!sideOf(g,u.id),'You are playing');need(isOwner(u)||['w','b'].every(c=>!users.has(g[c])||users.get(g[c]).privacy.allowSpectate),'Spectating is disabled for this match');g.spec.add(u.id);emit(g);return 1;},
    leaveGame(u,{id}){const g=games.get(id);if(g&&g.spec.delete(u.id))emit(g);return 1;},
    move(u,{id,from,to,promo}){const g=games.get(id);need(g&&!g.over,'Match is over');const c=sideOf(g,u.id);need(c&&g.s.turn===c,'Not your turn');const m=C.findMove(g.s,from,to,promo);if(!m){u.flags.illegal++;save(u);throw new E('Illegal move');}doMove(g,m);return 1;},
    action(u,{id,type}){const g=games.get(id);need(g,'Match not found');const c=sideOf(g,u.id);need(c,'You are not playing');const o=c==='w'?'b':'w';
      if(type==='rematch'){need(g.over,'Match still running');if(g.bot){free(u.id);newGame('bot',u.id,'bot:'+g.bot,{bot:g.bot,minutes:g.minutes,color:o});return 1;}
        g.rematch.add(c);if(g.rematch.size===2){free(g.w);free(g.b);g.rematch.clear();newGame(g.mode==='ranked'?'ranked':g.mode,g[o],g[c],{minutes:g.minutes,color:'w'});}else{push(g[o],'rematch',g.id);return'Rematch requested';}return 1;}
      need(!g.over,'Match is over');
      if(type==='resign')finish(g,o,'resignation');
      else if(type==='draw'){need(!g.bot,'The bot never agrees to draws');if(g.drawOffer===o)finish(g,null,'agreement');else{need(g.drawOffer!==c,'Draw already offered');g.drawOffer=c;emit(g);}}
      else if(type==='decline'){if(g.drawOffer===o){g.drawOffer=null;emit(g);}}
      else if(type==='claim'){const r=claimable(g);need(r&&g.s.turn===c,'No draw to claim');finish(g,null,r);}
      return 1;},
    async gameChat(u,d){const g=games.get(d.id);need(g&&sideOf(g,u.id),'Only players can chat in a match');const m=await makeMsg(u,d,'game:'+g.id);g.chat.push(m);if(g.chat.length>60){const o=g.chat.shift();if(o.file)store.delete('f:'+o.file.id);}watchers(g).forEach(i=>push(i,'chat',{gid:g.id,m}));return 1;},
    rtc(u,{id,data}){const g=games.get(id),c=g&&sideOf(g,u.id);need(c&&!g.bot,'Voice chat needs a human opponent');if(data?.type==='ask'||data?.type==='offer')canSpeak(u);need(JSON.stringify(data).length<20000,'Too large');push(g[c==='w'?'b':'w'],'rtc',{gid:id,data});return 1;},
    admin(u,{cmd,args={}}){need(isStaff(u),'Admins only');need(Object.hasOwn(admin,cmd),'Unknown command');need(isOwner(u)||STAFF_CMDS.has(cmd),'Owner only command');if(!isOwner(u)&&args.user){const t=byName(args.user);need(!t||!isStaff(t),'You cannot act on the owner or another admin');}const r=admin[cmd](u,args);return Promise.resolve(r).then(r=>{if(!READ.has(cmd)&&!(cmd==='config'&&!args.key))audit(u,cmd+' '+JSON.stringify({...args,password:undefined,apikey:undefined}).slice(0,150));return r;});},
  };

  let chain=Promise.resolve();
  async function handle(s,raw){
    let id;
    try{
      need(raw.length<=1500000,'Message too large');
      const now=Date.now();if(now-(s.win||0)>10000){s.win=now;s.count=0;}need(++s.count<=150,'Too many requests');
      const msg=JSON.parse(raw);id=msg.id;const d=msg.d||{};let r;
      if(Object.hasOwn(pub,msg.op)){r=await pub[msg.op](s,d);if(r.token)s.token=r.token;}
      else{const u=users.get(s.uid);need(u,'Please log in');need(Object.hasOwn(ops,msg.op),'Unknown request');roll(u);r=await ops[msg.op](u,d,s);}
      s.send(JSON.stringify({id,ok:true,d:r}));
    }catch(e){
      if(!(e instanceof E))console.error(e);
      try{s.send(JSON.stringify({id,ok:false,err:e instanceof E?e.message:'Server error',ban:e.ban}));}catch{}
    }
  }
  return{
    connect(s){socks.add(s);},
    message(s,raw){chain=chain.then(()=>handle(s,raw));return chain;}, // serialised: no race exploits
    close(s){socks.delete(s);const u=users.get(s.uid);if(u&&!online(u.id)){u.lastSeen=Date.now();save(u);queue=queue.filter(q=>q.id!==u.id);for(const[k,r]of rooms)if(r.host===u.id)rooms.delete(k);}},
    tick,
  };
}
