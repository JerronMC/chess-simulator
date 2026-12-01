import {createHub} from './hub.js';
export class Hub{
  constructor(state,env){
    const st=state.storage;
    this.env=env;
    this.ready=createHub({get:k=>st.get(k),put:(k,v)=>st.put(k,v),delete:k=>st.delete(k),list:p=>st.list({prefix:p})},env).then(h=>{setInterval(()=>h.tick(),1000);return h;});
  }
  async fetch(req){
    const hub=await this.ready;
    const [client,ws]=Object.values(new WebSocketPair());ws.accept();
    const s={ip:req.headers.get('CF-Connecting-IP')||'?',send:m=>ws.send(m)};
    hub.connect(s);
    ws.addEventListener('message',e=>{if(typeof e.data==='string')hub.message(s,e.data);});
    const end=()=>hub.close(s);ws.addEventListener('close',end);ws.addEventListener('error',end);
    return new Response(null,{status:101,webSocket:client});
  }
}
export default{
  fetch(req,env){
    if(req.headers.get('Upgrade')!=='websocket')return new Response('Chess Simulator server is running.');
    const allow=env.ALLOWED_ORIGIN;
    if(allow&&req.headers.get('Origin')!==allow)return new Response('Forbidden',{status:403});
    return env.HUB.get(env.HUB.idFromName('main')).fetch(req);
  }
};
