import {icon,piece} from './art.js';
import {item} from './catalog.js';
import {call} from './net.js';
export const $=(s,r=document)=>r.querySelector(s);
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const S={me:null,cfg:{},ann:null,game:null,screen:'',prefs:{music:25,sfx:70,board:'',lang:'en',gfx:'high',notify:false,legal:true,highlight:true,coords:true,autoq:false,confirm:true,anim:'normal',cheat:false}};
try{Object.assign(S.prefs,JSON.parse(localStorage.getItem('cs_prefs')||'{}'));}catch{}
export const savePrefs=()=>{try{localStorage.setItem('cs_prefs',JSON.stringify(S.prefs));}catch{}};
export function toast(t){if(!t||typeof t!=='string')return;const d=document.createElement('div');d.className='toast';d.textContent=t;$('#toasts').append(d);setTimeout(()=>d.remove(),3200);}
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
export function addMsg(box,m){if(!box||box.querySelector(`[data-id="${CSS.escape(m.id)}"]`))return;const d=document.createElement('div');d.className='msg'+(m.from===S.me.id?' mine':'');d.dataset.id=m.id;
  d.innerHTML=`<div class="who" data-a="profile" data-v="${esc(m.username)}">${esc(m.name)}${m.role==='owner'?' (Owner)':''}</div><div>${esc(m.text)}</div>`;
  if(m.file){const f=m.file,img=/^image\/(png|jpeg|gif|webp)$/.test(f.type);const a=document.createElement('a');a.className='btn sm';a.innerHTML=icon('file')+`<span>${esc(f.name)} (${Math.ceil(f.size/1024)} KB)</span>`;a.href='#';
    a.onclick=async e=>{if(a.getAttribute('href')!=='#')return;e.preventDefault();try{a.href=await fileUrl(f);a.download=f.name;a.click();}catch(x){toast(x.message);}};d.append(a);
    if(img)fileUrl(f).then(u=>{const i=document.createElement('img');i.src=u;i.alt=f.name;d.append(i);box.scrollTop=box.scrollHeight;}).catch(()=>{});}
  if(S.me.role==='owner'&&box.dataset.kind==='global')d.insertAdjacentHTML('beforeend',`<button class="mute" data-a="delmsg" data-v="${esc(m.id)}">delete</button>`);
  const near=box.scrollHeight-box.scrollTop-box.clientHeight<120;box.append(d);if(near||m.from===S.me.id)box.scrollTop=box.scrollHeight;}
const readFile=f=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.onerror=rej;r.readAsDataURL(f);});
export const composerHtml=`<form class="composer"><label class="btn" style="margin:0" aria-label="Attach file">${icon('clip')}<input type="file" hidden></label><input class="grow" name="t" maxlength="500" placeholder="Message" autocomplete="off"><button class="btn gold" aria-label="Send">${icon('send')}</button></form><div class="mute att"></div>`;
export function wireComposer(root,sender){const form=$('form.composer',root),inp=form.elements.t,fi=$('input[type=file]',form),note=$('.att',root);
  fi.onchange=()=>{const f=fi.files[0];if(f&&f.size>1048576){toast('File must be 1 MB or smaller');fi.value='';}note.textContent=fi.files[0]?'Attached: '+fi.files[0].name:'';};
  let busy=false;form.onsubmit=async e=>{e.preventDefault();if(busy)return;const f=fi.files[0],text=inp.value.trim();if(!text&&!f)return;busy=true;try{await sender({text,file:f?{name:f.name.slice(-120),type:f.type,data:await readFile(f)}:undefined});inp.value='';fi.value='';note.textContent='';}catch(x){toast(x.message);}busy=false;};}
