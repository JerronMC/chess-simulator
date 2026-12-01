import {call} from './net.js';
import {icon} from './art.js';
import {S,$,esc,toast,actions,ask,who} from './ui.js';
let tab='dash',lines=['Chess Simulator terminal. Type help'];
const run=(cmd,args={})=>call('admin',{cmd,args});
// command name, argument names (last one takes the rest of the line)
const CMDS={stats:[],users:[],user:['user'],ban:['user','hours','reason'],unban:['user'],kick:['user'],mute:['user','minutes'],unmute:['user'],give:['user','currency','amount'],giveitem:['user','item'],setlevel:['user','level'],setrp:['user','rp'],resetstats:['user'],resetpw:['user','password'],deluser:['user','confirm'],announce:['text'],code:['code','coin','diamond','uses','item'],codes:[],delcode:['code'],games:[],endgame:['id'],delmsg:['id'],clearchat:[],config:['key','value'],endseason:[],log:[]};
const form=(cmd,label,fields,cls='')=>`<form class="card adm" data-cmd="${cmd}"><b>${label}</b>${fields.map(([n,p,v=''])=>`<input class="gap" name="${n}" placeholder="${p}" value="${v}" autocomplete="off">`).join('')}<button class="btn wide gap ${cls}">Run</button></form>`;
export async function render(el){
  if(S.me.role!=='owner')return;
  const tabs=[['dash','Dashboard'],['players','Players'],['mod','Moderate'],['eco','Economy'],['live','Live'],['game','Gameplay'],['term','Terminal'],['log','Audit log']];
  el.innerHTML=`<div class="tabs">${tabs.map(([k,t])=>`<button class="${tab===k?'on':''}" data-a="admtab" data-v="${k}">${t}</button>`).join('')}</div><div id="abody"></div>`;
  const b=$('#abody',el);
  if(tab==='dash'){const s=await run('stats');b.innerHTML=`<div class="grid">${Object.entries(s).map(([k,v])=>`<div class="card center"><h1>${v}</h1><div class="mute">${esc(k)}</div></div>`).join('')}</div>${form('announce','Announcement (leave empty to clear)',[['text','Message to everyone']],'gold')}`;}
  if(tab==='players'){const u=await run('users');b.innerHTML=`<input id="afind" placeholder="Search accounts"><div id="alist" class="gap"></div>`;const draw=q=>$('#alist').innerHTML=u.filter(x=>(x.username+x.name).toLowerCase().includes(q)).slice(0,100).map(x=>who(x,`@${x.username}, Lv ${x.level}, ${x.coin} CC, ${x.gem} D${x.ban?', BANNED':''}${x.mutedUntil>Date.now()?', muted':''}`,`<button class="btn sm" data-a="inspect" data-v="${esc(x.username)}">${icon('eye')}</button>`)).join('');draw('');$('#afind').oninput=e=>draw(e.target.value.toLowerCase());}
  if(tab==='mod')b.innerHTML=form('ban','Ban (hours 0 = permanent)',[['user','Username'],['hours','Hours','0'],['reason','Reason']],'red')+form('unban','Unban',[['user','Username']],'green')+form('kick','Kick',[['user','Username']])+form('mute','Mute chat and voice requests',[['user','Username'],['minutes','Minutes','60']])+form('unmute','Unmute',[['user','Username']])+form('resetpw','Reset password',[['user','Username'],['password','New password, 8+ characters']])+form('resetstats','Reset stats and rank',[['user','Username']])+form('deluser','Delete account',[['user','Username'],['confirm','Type username again']],'red')+form('clearchat','Clear global chat',[],'red');
  if(tab==='eco'){const c=await run('codes');b.innerHTML=form('code','Create Code',[['code','Code (empty = random)'],['coin','Checoin','500'],['diamond','Diamond','0'],['uses','Max uses','10'],['item','Item id (optional)'],['hours','Expires in hours (0 = never)','0']],'gold')+`<div class="card"><b>Active codes</b>${Object.entries(c).map(([k,v])=>`<div class="row gap"><span class="grow"><b>${esc(k)}</b> <span class="mute">${v.coin} CC, ${v.gem} D, ${v.used.length}/${v.uses}</span></span><button class="btn sm red" data-a="delcode" data-v="${esc(k)}">Delete</button></div>`).join('')||'<div class="mute">None</div>'}</div>`+form('give','Give or remove currency',[['user','Username'],['currency','checoin or diamond','checoin'],['amount','Amount (negative removes)']])+form('giveitem','Give item',[['user','Username'],['item','Item id, e.g. board_void']])+form('setlevel','Set level',[['user','Username'],['level','Level']])+form('setrp','Set rank points',[['user','Username'],['rp','Points']]);}
  if(tab==='live'){const g=await run('games');b.innerHTML=`<button class="btn wide" data-a="admtab" data-v="live">${icon('refresh')}Refresh</button><div class="gap">${g.map(x=>`<div class="card row"><span class="grow"><b>${esc(x.white)}</b> vs <b>${esc(x.black)}</b><div class="mute">${esc(x.mode)}, ${x.plies} plies, id ${x.id}</div></span><button class="btn sm" data-a="spectate" data-v="${x.id}">${icon('eye')}</button><button class="btn sm red" data-a="endgame" data-v="${x.id}">End</button></div>`).join('')||'<p class="mute center">No live matches</p>'}</div>`;}
  if(tab==='game'){const c=await run('config');b.innerHTML=`<p class="mute">Edit Gameplay: changes apply to new matches and rewards.</p><form class="card" id="cfgform">${Object.entries(c).map(([k,v])=>`<label>${k}</label>${typeof v==='boolean'?`<select name="${k}"><option ${v?'selected':''}>true</option><option ${v?'':'selected'}>false</option></select>`:`<input name="${k}" type="number" step="any" value="${v}">`}`).join('')}<button class="btn gold wide gap">Save gameplay</button></form>${form('endseason','End season: pay rewards, crown champion, halve rank points',[],'red')}`;
    $('#cfgform').onsubmit=async e=>{e.preventDefault();try{for(const[k,v]of new FormData(e.target))if(String(c[k])!==v){await run('config',{key:k,value:v});c[k]=v;}toast('Gameplay saved');}catch(x){toast(x.message);}};}
  if(tab==='term'){b.innerHTML=`<div class="term" id="term"></div><form class="composer" id="tform"><input name="c" placeholder="command" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn gold">Run</button></form>`;
    const out=()=>{const t=$('#term');t.textContent=lines.join('\n');t.scrollTop=t.scrollHeight;};out();
    $('#tform').onsubmit=async e=>{e.preventDefault();const inp=e.target.elements.c,raw=inp.value.trim();if(!raw)return;inp.value='';
      const[name,...rest]=raw.split(/\s+/);lines.push('> '+(name==='resetpw'?`resetpw ${rest[0]||''} ********`:raw));
      if(name==='help')lines.push(...Object.entries(CMDS).map(([k,a])=>k+' '+a.map(x=>`<${x}>`).join(' ')),'clear');
      else if(name==='clear')lines=[];
      else if(!Object.hasOwn(CMDS,name))lines.push('Unknown command');
      else{const keys=CMDS[name],args={};keys.forEach((k,i)=>{const v=i===keys.length-1?rest.slice(i).join(' '):rest[i];if(v!==undefined&&v!=='')args[k]=v;});try{const r=await run(name,args);lines.push(typeof r==='string'?r:JSON.stringify(r,(k,v)=>k==='photo'?undefined:v,1).slice(0,6000));}catch(x){lines.push('error: '+x.message);}}
      out();};}
  if(tab==='log'){const l=await run('log');b.innerHTML=l.map(x=>`<div class="card"><div class="mute">${new Date(x.t).toLocaleString()} by ${esc(x.who)}</div>${esc(x.what)}</div>`).join('')||'<p class="mute center">Empty</p>';}
  el.querySelectorAll('form.adm').forEach(f=>f.onsubmit=async e=>{e.preventDefault();const cmd=f.dataset.cmd,args={};for(const[k,v]of new FormData(f))if(v!==''||cmd==='announce')args[k]=v;
    if(['ban','deluser','clearchat','endseason','resetstats'].includes(cmd)&&!await ask(`Run "${cmd}"?`))return;try{toast(await run(cmd,args));if(cmd==='code')render(el);}catch(x){toast(x.message);}});
}
Object.assign(actions,{
  admtab(v){tab=v;return render($('#adminroot'));},
  async delcode(code){await run('delcode',{code});await render($('#adminroot'));},
  async endgame(id){await run('endgame',{id});await render($('#adminroot'));},
  async delmsg(id){await run('delmsg',{id});},
  async inspect(user){const{modal}=await import('./ui.js');const u=await run('user',{user});const{photo,...rest}=u;modal(`<h2>@${esc(u.username)} (full account view)</h2><div class="term">${esc(JSON.stringify(rest,null,1))}</div><p class="mute">Passwords are stored only as salted hashes and are never shown.</p>`,{tall:true});},
});
