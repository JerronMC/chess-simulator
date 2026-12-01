// Optional local server for testing on your PC: OWNER_KEY=yourkey node local.js
// Serves the game at http://localhost:8080 and saves data to save.db. No installs needed.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';import {createHub} from './hub.js';
const root=path.dirname(fileURLToPath(import.meta.url)),file=path.join(root,'save.db');
let db={};try{db=JSON.parse(fs.readFileSync(file,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
let timer;const flush=()=>{timer??=setTimeout(()=>{timer=null;const c=JSON.stringify(db,(k,v)=>k==='_r'?undefined:v);fs.writeFileSync(file+'.tmp',c);fs.renameSync(file+'.tmp',file);},300);};
const hub=await createHub({get:async k=>structuredClone(db[k]),put:async(k,v)=>{db[k]=structuredClone(v);flush();},delete:async k=>{delete db[k];flush();},list:async p=>Object.entries(structuredClone(db)).filter(([k])=>k.startsWith(p))},process.env);
setInterval(()=>hub.tick(),1000);
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png'};
const server=http.createServer((req,res)=>{
  let p=req.url.split('?')[0];if(p==='/')p='/index.html';
  const ok=/^\/[\w-]+\.(html|json|js|css|jpg|png)$/.test(p)&&!['/hub.js','/local.js','/worker.js'].includes(p);
  if(!ok){res.writeHead(404).end();return;}
  fs.readFile(path.join(root,p),(e,b)=>{if(e){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':TYPES[path.extname(p)]||'application/octet-stream'}).end(b);});
});
server.on('upgrade',(req,sock)=>{
  const key=req.headers['sec-websocket-key'];if(!key){sock.destroy();return;}
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')+'\r\n\r\n');
  const frame=(op,data)=>{const n=data.length;let h;if(n<126)h=Buffer.from([128|op,n]);else if(n<65536){h=Buffer.alloc(4);h[0]=128|op;h[1]=126;h.writeUInt16BE(n,2);}else{h=Buffer.alloc(10);h[0]=128|op;h[1]=127;h.writeBigUInt64BE(BigInt(n),2);}sock.write(Buffer.concat([h,data]));};
  const s={ip:req.socket.remoteAddress,send:m=>frame(1,Buffer.from(m))};hub.connect(s);
  let buf=Buffer.alloc(0),parts=[];
  sock.on('data',d=>{buf=Buffer.concat([buf,d]);if(buf.length>2e6){sock.destroy();return;}
    for(;;){if(buf.length<2)return;const fin=buf[0]&128,op=buf[0]&15;let n=buf[1]&127,o=2;
      if(n===126){if(buf.length<4)return;n=buf.readUInt16BE(2);o=4;}else if(n===127){if(buf.length<10)return;n=Number(buf.readBigUInt64BE(2));o=10;}
      if(n>2e6){sock.destroy();return;}if(buf.length<o+4+n)return;
      const mask=buf.subarray(o,o+4),pl=Buffer.from(buf.subarray(o+4,o+4+n));for(let i=0;i<n;i++)pl[i]^=mask[i%4];buf=buf.subarray(o+4+n);
      if(op===8){sock.end();return;}if(op===9){frame(10,pl);continue;}
      if(op<3){parts.push(pl);if(parts.reduce((a,b)=>a+b.length,0)>2e6){sock.destroy();return;}if(fin){hub.message(s,Buffer.concat(parts).toString());parts=[];}}}});
  sock.on('close',()=>hub.close(s));sock.on('error',()=>sock.destroy());
});
server.listen(process.env.PORT||8080,()=>console.log('Chess Simulator on http://localhost:'+(process.env.PORT||8080)));
