'use strict';
// The moving parts of the look, shared with the app: a field of dots behind the page, and James himself.
// Both rest while they're off screen, and stay still for anyone who asks for less motion.
const look=(()=>{
  const still=matchMedia('(prefers-reduced-motion:reduce)'),things=new Set();
  let mood='off',driving=false,last=0;
  const fit=c=>{
    const d=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;
    if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d);c.fresh=true;}
    const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);
    return [g,w,h];
  };

  // 18 pixels apart. A few patches warm to violet, hold and fade.
  const GAP=18;
  function field(c){
    const patches=Array.from({length:7},()=>({at:-Math.random()*9}));
    const move=(p,cols,rows)=>{p.at=0;p.x=Math.floor(Math.random()*cols);p.y=Math.floor(Math.random()*rows);p.life=5+Math.random()*6;
      p.dots=Array.from({length:4+Math.floor(Math.random()*7)},()=>[Math.round((Math.random()-.5)*6),Math.round((Math.random()-.5)*5),.35+Math.random()*.65]);};
    return {every:90,draw(dt){
      const [g,w,h]=fit(c);if(!w||!h)return;
      const cols=Math.ceil(w/GAP),rows=Math.ceil(h/GAP),fade=y=>Math.min(1,Math.max(0,(h-y)/(h*.45)));
      g.clearRect(0,0,w,h);
      for(let y=0;y<rows;y++){g.fillStyle=`rgba(97,97,97,${(.2*fade(y*GAP)).toFixed(3)})`;for(let x=0;x<cols;x++)g.fillRect(x*GAP+8.25,y*GAP+8.25,1.5,1.5);}
      for(const p of patches){
        p.at+=dt/1000;
        if(p.at<0)continue;
        if(!p.dots||p.at>p.life)move(p,cols,rows);
        const a=Math.sin(Math.PI*p.at/p.life);
        for(const [x,y,s] of p.dots){g.fillStyle=`rgba(100,63,178,${(a*s*.75*fade((p.y+y)*GAP)).toFixed(3)})`;g.beginPath();g.arc((p.x+x)*GAP+9,(p.y+y)*GAP+9,1.35,0,7);g.fill();}
      }
    }};
  }

  // James: a sphere of dots. It breathes while he listens, ripples while he talks and goes grey when he's muted.
  const N=900,points=Array.from({length:N},(_,i)=>{const y=1-2*(i+.5)/N,r=Math.sqrt(1-y*y),a=i*2.399963;return [Math.cos(a)*r,y,Math.sin(a)*r];});
  const moods={off:[.12,.02,.86],starting:[.7,.05,.8],listening:[.25,.035,1],talking:[.45,.12,1],muted:[.06,.008,.7],failed:[.04,.006,.6]};
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),stops=[[250,185,154],[214,140,214],[168,124,242],[96,120,255]];
  const hue=t=>{const x=Math.min(.999,Math.max(0,t))*3,i=Math.floor(x);return mix(stops[i],stops[i+1],x-i);};
  function orb(c){
    let turn=.6,t=0,now=[...moods.off],grey=0;
    return {every:33,orb:true,draw(dt){
      const [g,w,h]=fit(c);if(!w||!h)return;
      const s=Math.min(1,dt/1000),want=moods[mood]||moods.off,ease=Math.min(1,s*4);
      now=mix(now,want,ease);grey+=((mood==='muted'||mood==='failed'?1:0)-grey)*ease;
      turn+=s*now[0];t+=s*(1.2+now[1]*34);
      const R=Math.min(w,h)*.4,cx=w/2,cy=h/2,ct=Math.cos(turn),st=Math.sin(turn);
      g.clearRect(0,0,w,h);
      const glow=g.createRadialGradient(cx,cy,R*.1,cx,cy,Math.min(w,h)/2);
      glow.addColorStop(0,`rgba(130,81,238,${.34*now[2]*(1-grey*.7)})`);glow.addColorStop(1,'rgba(130,81,238,0)');
      g.fillStyle=glow;g.fillRect(0,0,w,h);
      for(const [x,y,z] of points){
        const wave=1+now[1]*(Math.sin(y*5+t*2.1)+Math.sin(x*4-t*1.7)+Math.sin(z*6+t*1.3))/1.6;
        const X=(x*ct+z*st)*wave,Z=(z*ct-x*st)*wave,Y=y*wave,near=(Z+1.3)/2.6,p=mix(hue((X-Y+1.5)/3),[150,150,170],grey*.85);
        g.fillStyle=`rgba(${p.map(Math.round)},${((.2+.8*near*near)*now[2]).toFixed(3)})`;
        g.beginPath();g.arc(cx+X*R,cy+Y*R,(.5+near*1.35)*Math.max(.8,R/110),0,7);g.fill();
      }
    }};
  }

  function frame(at){
    requestAnimationFrame(frame);
    if(at-last<16)return;last=at;
    for(const a of things){
      if(!a.canvas.isConnected){things.delete(a);continue;}
      const due=driving?a.orb?160:1e9:still.matches?1e9:a.every;
      if(a.at&&at-a.at<due&&!a.stale(a.canvas))continue;
      if(!a.canvas.clientWidth||a.away)continue;
      a.draw(Math.min(200,at-(a.at||at)));a.at=at;a.mood=mood;
    }
  }
  requestAnimationFrame(frame);
  const add=(c,made)=>{made.canvas=c;made.stale=x=>Math.abs(x.width/Math.min(2,devicePixelRatio||1)-x.clientWidth)>1||made.orb&&still.matches&&made.mood!==mood;things.add(made);new IntersectionObserver(e=>made.away=!e.at(-1).isIntersecting).observe(c);return c;};
  const canvas=name=>{const c=document.createElement('canvas');c.className=name;c.setAttribute('aria-hidden','true');return c;};
  return {field:()=>{const c=canvas('field');return add(c,field(c));},orb:()=>{const c=canvas('orb');return add(c,orb(c));},feel:(m,d)=>{mood=m;driving=!!d;}};
})();
