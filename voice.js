// Peer-to-peer voice chat (WebRTC). The game server only relays the connection setup.
import {call} from './net.js';
import {toast,ask,S} from './ui.js';
const baseIce=[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}];
export const iceConf=()=>{let t=null;try{t=JSON.parse(localStorage.getItem('cs_turn')||'null');}catch{}return{iceServers:t&&t.urls?[...baseIce,t]:baseIce};};
let pc,stream,gid,state='off',pending=[],change=()=>{},asking=false;
export const onChange=f=>change=f;export const status=()=>state;
const set=s=>{state=s;change();};
const sig=data=>call('rtc',{id:gid,data}).catch(e=>toast(e.message));
async function mic(){if(!navigator.mediaDevices?.getUserMedia)throw new Error('Voice needs HTTPS and a microphone');try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});}catch{throw new Error('Microphone permission was not granted');}}
function peer(){pc=new RTCPeerConnection(iceConf());stream.getTracks().forEach(t=>pc.addTrack(t,stream));
  pc.onicecandidate=e=>e.candidate&&sig({type:'ice',c:e.candidate});
  pc.ontrack=e=>{const a=document.getElementById('voice');a.srcObject=e.streams[0];a.play().catch(()=>{});};
  pc.onconnectionstatechange=()=>{if(pc?.connectionState==='connected')set('on');if(pc?.connectionState==='failed'){toast('Voice could not connect on this network');stop(true);}};}
export async function start(id){if(state!=='off')return;gid=id;await mic();set('calling');await call('rtc',{id,data:{type:'ask'}}).catch(e=>{stop();throw e;});}
export function toggle(){if(!stream||state==='calling'||state==='connecting')return;const t=stream.getAudioTracks()[0];t.enabled=!t.enabled;set(t.enabled?'on':'muted');}
export function stop(tell){if(tell&&gid&&state!=='off')sig({type:'bye'});pc?.close();pc=null;stream?.getTracks().forEach(t=>t.stop());stream=null;pending=[];const was=state;state='off';if(was!=='off')change();}
export async function signal({gid:id,data}){
  if(!S.game||S.game.id!==id)return;
  try{
    if(data.type==='ask'){
      if(state==='calling'){if(S.game.white.id===S.me.id){gid=id;peer();set('connecting');await offer();}return;} // both tapped Voice: white makes the offer
      if(state!=='off'||asking)return;asking=true;const ok=await ask('Your opponent wants to voice chat. Join with your microphone?','Join voice');asking=false;gid=id;
      if(!ok){sig({type:'bye'});return;}await mic();set('connecting');sig({type:'ready'});
    }else if(data.type==='ready'&&state==='calling'){peer();set('connecting');await offer();}
    else if(data.type==='offer'&&stream){if(!pc)peer();set('connecting');await pc.setRemoteDescription(data.sdp);await pc.setLocalDescription(await pc.createAnswer());sig({type:'answer',sdp:pc.localDescription});await flush();}
    else if(data.type==='answer'&&pc){await pc.setRemoteDescription(data.sdp);await flush();}
    else if(data.type==='ice'){if(pc?.remoteDescription)await pc.addIceCandidate(data.c);else pending.push(data.c);}
    else if(data.type==='bye'&&state!=='off'){toast('Voice chat ended');stop();}
  }catch(e){toast(e.message);stop(true);}
}
async function offer(){await pc.setLocalDescription(await pc.createOffer());sig({type:'offer',sdp:pc.localDescription});}
async function flush(){for(const c of pending.splice(0))await pc.addIceCandidate(c);}
