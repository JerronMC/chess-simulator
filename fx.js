let raf;
export function celebrate(colors,mode){if(!colors?.length||document.body.classList.contains('low'))return;const c=document.getElementById('fx'),x=c.getContext('2d');c.width=innerWidth;c.height=innerHeight;cancelAnimationFrame(raf);
  const burst=mode==='fx_gold',P=Array.from({length:130},(_,i)=>{const a=Math.random()*7,s=Math.random()*9+3;return{x:burst?c.width/2:Math.random()*c.width,y:burst?c.height*.4:-Math.random()*c.height*.5,vx:burst?Math.cos(a)*s:Math.random()*2-1,vy:burst?Math.sin(a)*s:Math.random()*3+2,s:Math.random()*6+4,c:colors[i%colors.length],r:Math.random()*6}});
  const t0=performance.now();let last=t0;
  const f=t=>{const k=Math.min(3,(t-last)/16.7);last=t;x.clearRect(0,0,c.width,c.height);for(const p of P){p.x+=p.vx*k;p.y+=p.vy*k;p.vy+=.08*k;p.r+=.1*k;x.save();x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;x.fillRect(-p.s/2,-p.s/4,p.s,mode==='fx_stars'?2:p.s/2);if(mode==='fx_stars')x.fillRect(-1,-p.s/2,2,p.s);x.restore();}
    if(t-t0<2800)raf=requestAnimationFrame(f);else x.clearRect(0,0,c.width,c.height);};raf=requestAnimationFrame(f);}
