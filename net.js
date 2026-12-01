// WebSocket connection with automatic reconnect.
let ws,url,n=0,timer,wanted=false;const waiting=new Map(),subs={};
export const on=(ev,f)=>subs[ev]=f;
export function connect(u){url=u;wanted=true;clearTimeout(timer);if(ws){ws.onclose=null;ws.close();}
  return new Promise((res,rej)=>{
    try{ws=new WebSocket(url);}catch(e){rej(new Error('Invalid server address'));return;}
    ws.onopen=()=>{res();subs.open?.();};
    ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.ev){subs[m.ev]?.(m.d);return;}const w=waiting.get(m.id);if(!w)return;waiting.delete(m.id);if(m.ok)w.res(m.d);else{if(m.ban)subs.banned?.(m.ban);w.rej(new Error(m.err));}};
    ws.onclose=()=>{for(const w of waiting.values())w.rej(new Error('Connection lost'));waiting.clear();rej(new Error('Cannot reach the game server'));subs.down?.();if(wanted)timer=setTimeout(()=>connect(url).catch(()=>{}),2500);};
  });
}
export function call(op,d={}){return new Promise((res,rej)=>{if(ws?.readyState!==1){rej(new Error('Not connected'));return;}const id=++n;waiting.set(id,{res,rej});ws.send(JSON.stringify({id,op,d}));});}
