import {icon,piece} from './art.js';
import {item} from './catalog.js';
import {call} from './net.js';
export const $=(s,r=document)=>r.querySelector(s);
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const S={me:null,cfg:{},ann:null,game:null,screen:'',prefs:{music:25,sfx:70,board:'',lang:'en',gfx:'high',notify:false,legal:true,highlight:true,coords:true,autoq:false,confirm:true,anim:'normal',cheat:false,glass:false,blur:false}};
try{Object.assign(S.prefs,JSON.parse(localStorage.getItem('cs_prefs')||'{}'));}catch{}
export const savePrefs=()=>{try{localStorage.setItem('cs_prefs',JSON.stringify(S.prefs));}catch{}};
S.notes=[];
export function toast(t){if(!t||typeof t!=='string')return;S.notes.unshift({t:Date.now(),x:t});S.notes.length=Math.min(S.notes.length,50);const d=document.createElement('div');d.className='toast';d.textContent=t;$('#toasts').append(d);setTimeout(()=>d.remove(),3200);}
// Delegated actions: <button data-a="name" data-v="value">
export const actions={};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const f=actions[b.dataset.a];if(!f)return;b.disabled=true;try{const r=await f(b.dataset.v,b);if(typeof r==='string')toast(r);}catch(x){if(x.message!=='banned')toast(x.message);}finally{b.disabled=false;}});
export function modal(html,{tall=false,lock=false,name=''}={}){if(name)closeModal(name);const v=document.createElement('div');v.className='veil';v.dataset.name=name;v.innerHTML=`<div class="sheet ${tall?'tall':''}">${lock?'':`<div class="row" style="justify-content:flex-end"><button class="btn sm" data-a="close" aria-label="Close">${icon('x')}</button></div>`}${html}</div>`;if(!lock)v.addEventListener('pointerdown',e=>{if(e.target===v)v.remove();});$('#modals').append(v);return v.firstChild;}
export const closeModal=name=>[...$('#modals').children].forEach(v=>{if(!name||v.dataset.name===name)v.remove();});
actions.close=(v,b)=>b.closest('.veil').remove();
export function ask(text,yes='Confirm'){return new Promise(res=>{const m=modal(`<h2>${esc(text)}</h2><div class="grid gap"><button class="btn" id="no">Cancel</button><button class="btn gold" id="yes">${esc(yes)}</button></div>`,{lock:true});const done=v=>{m.parentNode.remove();res(v);};$('#no',m).onclick=()=>done(false);$('#yes',m).onclick=()=>done(true);});}
export const boardCols=()=>item(S.prefs.board||S.me?.equip.board)?.val||['#f0d9b5','#b58863'];
export const pieceCols=()=>item(S.me?.equip.piece)?.val;
export function avatar(u,big){const fr=item(u.frame||u.equip?.frame)?.val||'#6b6485';const col=/^#[0-9a-f]{6}$/i.test(u.color)?u.color:'#ffc933';
  const inner=u.photo&&u.photo.startsWith('data:image/')?`<img src="${esc(u.photo)}" alt="">`:piece((item(u.avatar)?.val||'p').toUpperCase(),[col,col]);
  return`<span class="av ${big?'big':''}" style="--fr:${fr};background:#ffffff14">${inner}</span>`;}
export const title=u=>item(u.title||u.equip?.title)?.val||'';
export const who=(u,sub,extra='')=>`<div class="row card">${avatar(u)}<button class="grow" style="text-align:left" data-a="profile" data-v="${esc(u.username)}"><b>${esc(u.name)}</b> ${u.role==='owner'?'<span class="badge" style="background:#8a5a00">OWNER</span>':''} ${u.online?'<i class="dot on"></i>':'<i class="dot"></i>'}<div class="mute">${esc(sub??`@${u.username}, Lv ${u.level}, ${u.rank}`)}</div></button>${extra}</div>`;
/* ---- chat shared by global, DM and match ---- */
const urls=new Map();
export async function fileUrl(f){if(!urls.has(f.id)){const d=await call('file',{id:f.id});const bytes=Uint8Array.from(atob(d.data),c=>c.charCodeAt(0));const safe=/^(image\/(png|jpeg|gif|webp)|audio\/[\w.-]+|video\/(mp4|webm))$/.test(d.type)?d.type:'application/octet-stream';urls.set(f.id,URL.createObjectURL(new Blob([bytes],{type:safe})));}return urls.get(f.id);}
const fmt=t=>esc(t).replace(/```([\s\S]+?)```/g,(_,c)=>`<pre class="code">${c.trim()}<button class="btn sm" data-a="copy">Copy</button></pre>`).replace(/``([^`\n]+?)``/g,'<code class="copy" data-a="copy">$1</code>').replace(/(^|\s)@([A-Za-z0-9_]{3,16})/g,(_,a,n)=>`${a}<span class="ment${S.me&&n.toLowerCase()===S.me.username.toLowerCase()?' me':''}">@${n}</span>`);
actions.copy=async(v,b)=>{const t=b.classList.contains('copy')?b.textContent:b.parentNode.firstChild.textContent;try{await navigator.clipboard.writeText(t);return'Copied';}catch{return'Copy failed';}};
function build(m,box){const d=document.createElement('div'),g=box.dataset.kind==='global';d.className='msg'+(m.from===S.me.id?' mine':'')+(m.pin?' pin':'')+(S.me&&m.ment?.includes(S.me.username.toLowerCase())?' tagged':'');d.dataset.id=m.id;
  d.innerHTML=`<div class="who" data-a="profile" data-v="${esc(m.username)}">${m.pin?'📌 ':''}${esc(m.name)}${m.role==='owner'?' (Owner)':''}</div>${m.text?`<div>${fmt(m.text)}${m.edited?' <small class="mute">(edited)</small>':''}</div>`:''}`;
  if(m.poll){const tot=Object.keys(m.poll.votes).length,mine=m.poll.votes[S.me.id];d.insertAdjacentHTML('beforeend',`<div class="poll"><b>${esc(m.poll.q)}</b>${m.poll.o.map((o,i)=>{const n=Object.values(m.poll.votes).filter(x=>x===i).length,pc=tot?Math.round(n/tot*100):0;return`<button class="opt${mine===i?' on':''}" data-a="vote" data-v="${esc(m.id)}|${i}"><i style="width:${pc}%"></i><span>${esc(o)}</span><em>${pc}%</em></button>`;}).join('')}<small class="mute">${tot} vote${tot===1?'':'s'}</small></div>`);}
  if(m.file){const f=m.file,img=/^image\/(png|jpeg|gif|webp)$/.test(f.type),au=/^audio\//.test(f.type);
    if(au){const a=document.createElement('audio');a.controls=true;a.preload='none';d.append(a);fileUrl(f).then(u=>a.src=u).catch(()=>{});}
    else{const a=document.createElement('a');a.className='btn sm';a.innerHTML=icon('file')+`<span>${esc(f.name)} (${Math.ceil(f.size/1024)} KB)</span>`;a.href='#';
    a.onclick=async e=>{if(a.getAttribute('href')!=='#')return;e.preventDefault();try{a.href=await fileUrl(f);a.download=f.name;a.click();}catch(x){toast(x.message);}};d.append(a);
    if(img)fileUrl(f).then(u=>{const i=document.createElement('img');i.src=u;i.alt=f.name;d.append(i);box.scrollTop=box.scrollHeight;}).catch(()=>{});}}
  if(g){const r=Object.entries(m.react||{});if(r.length)d.insertAdjacentHTML('beforeend',`<div class="reacts">${r.map(([e,l])=>`<button class="rx${l.includes(S.me.id)?' on':''}" data-a="react" data-v="${esc(m.id)}|${e}">${e} ${l.length}</button>`).join('')}</div>`);
    let tm;const start=()=>{tm=setTimeout(()=>msgMenu(m),480);},stop=()=>clearTimeout(tm);d.addEventListener('pointerdown',e=>{if(!e.target.closest('button,a,audio,code'))start();});['pointerup','pointerleave','pointercancel','pointermove'].forEach(ev=>d.addEventListener(ev,stop));d.addEventListener('contextmenu',e=>{e.preventDefault();msgMenu(m);});}
  return d;}
function msgMenu(m){const own=m.from===S.me.id,ow=S.me.role==='owner';modal(`<div class="reacts big">${['👍','❤️','😂','😮','😢','🔥','♟️'].map(e=>`<button class="rx" data-a="react" data-v="${esc(m.id)}|${e}">${e}</button>`).join('')}</div>${own||ow?`<button class="btn wide gap" data-a="medit" data-v="${esc(m.id)}">Edit message</button><button class="btn red wide gap" data-a="mdel" data-v="${esc(m.id)}">Delete message</button>`:''}${ow?`<button class="btn wide gap" data-a="mpin" data-v="${esc(m.id)}">Pin / unpin</button>`:''}`,{name:'mm'});}
const G={};
actions.react=async v=>{const[id,e]=v.split('|');closeModal('mm');await call('gReact',{id,e});};
actions.vote=async v=>{const[id,i]=v.split('|');await call('gVote',{id,i:+i});};
actions.mdel=async v=>{closeModal('mm');await call('gDelete',{id:v});};
actions.mpin=async v=>{closeModal('mm');return call('gPin',{id:v});};
actions.medit=v=>{closeModal('mm');const m=modal(`<h2>Edit message</h2><textarea id="etx" maxlength="500" rows="4">${esc(G[v]||'')}</textarea><button class="btn gold wide gap" id="esv">Save</button>`,{name:'me'});$('#esv',m).onclick=async()=>{try{await call('gEdit',{id:v,text:$('#etx',m).value});closeModal('me');}catch(x){toast(x.message);}};};
export function addMsg(box,m){if(!box)return;G[m.id]=m.text;if(box.querySelector(`[data-id="${CSS.escape(m.id)}"]`))return;const d=build(m,box);
  if(S.me.role==='owner'&&box.dataset.kind==='global')d.insertAdjacentHTML('beforeend',`<button class="mute" data-a="delmsg" data-v="${esc(m.id)}">delete</button>`);
  const near=box.scrollHeight-box.scrollTop-box.clientHeight<120;box.append(d);if(near||m.from===S.me.id)box.scrollTop=box.scrollHeight;}
export function updMsg(box,m){if(!box)return;G[m.id]=m.text;const o=box.querySelector(`[data-id="${CSS.escape(m.id)}"]`);if(!o)return addMsg(box,m);const d=build(m,box);if(S.me.role==='owner')d.insertAdjacentHTML('beforeend',`<button class="mute" data-a="delmsg" data-v="${esc(m.id)}">delete</button>`);o.replaceWith(d);}
const readFile=f=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.onerror=rej;r.readAsDataURL(f);});
export const composerHtml=`<form class="composer"><label class="btn" style="margin:0" aria-label="Attach file">${icon('clip')}<input type="file" hidden></label><input class="grow" name="t" maxlength="500" placeholder="Message" autocomplete="off"><button class="btn gold" aria-label="Send">${icon('send')}</button></form><div class="mute att"></div>`;
export function wireComposer(root,sender){const form=$('form.composer',root),inp=form.elements.t,fi=$('input[type=file]',form),note=$('.att',root);
  if($('#msgs[data-kind=global]',root)){
    const mk=(h,cls)=>{const b=document.createElement('button');b.type='button';b.className='btn';b.innerHTML=h;b.setAttribute('aria-label',cls);form.insertBefore(b,inp);return b;};
    const poll=mk('📊','Poll'),mic=mk('🎤','Voice message');
    poll.onclick=()=>{const m=modal(`<h2>New poll</h2><input id="pq" maxlength="120" placeholder="Question"><textarea id="po" rows="4" class="gap" placeholder="One option per line (2 to 6)"></textarea><button class="btn gold wide gap" id="pgo">Post poll</button>`,{name:'poll'});$('#pgo',m).onclick=async()=>{try{await sender({poll:{q:$('#pq',m).value,o:$('#po',m).value.split('\n').map(x=>x.trim()).filter(Boolean)}});closeModal('poll');}catch(x){toast(x.message);}};};
    let rec=null,chunks=[],timer;
    mic.onclick=async()=>{if(rec){clearTimeout(timer);rec.stop();return;}
      try{const st=await navigator.mediaDevices.getUserMedia({audio:true});rec=new MediaRecorder(st);chunks=[];rec.ondataavailable=e=>chunks.push(e.data);mic.textContent='⏹';mic.classList.add('red');
        rec.onstop=async()=>{st.getTracks().forEach(t=>t.stop());const type=(rec.mimeType||'audio/webm').split(';')[0],blob=new Blob(chunks,{type});rec=null;mic.textContent='🎤';mic.classList.remove('red');
          if(blob.size>1048576)return toast('Voice message too long');try{await sender({voice:true,file:{name:'voice.'+(type.split('/')[1]||'webm'),type,data:await readFile(blob)}});}catch(x){toast(x.message);}};
        rec.start();timer=setTimeout(()=>rec?.stop(),45000);toast('Recording... tap again to send');}catch{toast('Microphone not available');}};
  }
  fi.onchange=()=>{const f=fi.files[0];if(f&&f.size>1048576){toast('File must be 1 MB or smaller');fi.value='';}note.textContent=fi.files[0]?'Attached: '+fi.files[0].name:'';};
  let busy=false;form.onsubmit=async e=>{e.preventDefault();if(busy)return;const f=fi.files[0],text=inp.value.trim();if(!text&&!f)return;busy=true;try{await sender({text,file:f?{name:f.name.slice(-120),type:f.type,data:await readFile(f)}:undefined});inp.value='';fi.value='';note.textContent='';}catch(x){toast(x.message);}busy=false;};}
