// All audio is synthesised, so there are no sound files.
let ctx,musicTimer,step=0;export const vol={music:.25,sfx:.7};
const ac=()=>{ctx??=new(window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume();return ctx;};
function tone(f,t,v,type='sine',when=0){if(v<=0)return;const a=ac(),o=a.createOscillator(),g=a.createGain(),s=a.currentTime+when;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v*.25,s);g.gain.exponentialRampToValueAtTime(.001,s+t);o.connect(g).connect(a.destination);o.start(s);o.stop(s+t);}
export function sfx(k){const v=vol.sfx;try{
  if(k==='move')tone(260,.09,v,'triangle');if(k==='capture'){tone(160,.14,v,'square');tone(90,.18,v,'triangle',.03);}
  if(k==='check'){tone(740,.14,v);tone(988,.2,v,'sine',.1);}if(k==='win')[523,659,784,1047].forEach((f,i)=>tone(f,.3,v,'triangle',i*.12));
  if(k==='loss')[392,330,262].forEach((f,i)=>tone(f,.35,v,'triangle',i*.17));if(k==='tap')tone(520,.05,v*.4);if(k==='msg')tone(880,.1,v*.6);}catch{}}
export function music(){clearInterval(musicTimer);if(!vol.music)return;const N=[220,262,330,392,330,262,196,247,294,370,294,247];
  musicTimer=setInterval(()=>{if(document.hidden||!ctx)return;tone(N[step%12],1.1,vol.music*.35);if(step%6===0)tone(N[step%12]/2,2.6,vol.music*.4);step++;},520);}
