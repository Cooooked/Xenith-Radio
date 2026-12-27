'use strict';
// The moving parts of the look: a field of dots behind the page, and James himself as a body of particles.
// James rests as a sphere. The main orb also becomes a circuit: every particle travels out to the track and every one of them travels
// back, so no outline is ever left behind. Voice orbs stay spheres. One file serves the app and the website; keep the copies identical.
// Circuits turn about their own centre at one common scale. Height is the surveyed height at one factor for every circuit (RELIEF).
// While a circuit is up, its particles lap it slowly in driving order, bunching where the car is slow. The shape itself never waves.
// GPU contexts stop and release memory while driving or hidden. A lost WebGL2 context is replaced; without WebGL2 a 2D canvas draws the same thing.
const look=(()=>{
  const still=matchMedia('(prefers-reduced-motion:reduce)'),things=new Set();
  // Track morphs (W38): circuit.js (loaded before look.js) owns the lanes; a legacy CIRCUIT-only page still morphs to the Nordschleife.
  const capi=typeof circuit!=='undefined'&&circuit&&typeof circuit.points==='function'?circuit:null;
  const legacyLane=typeof CIRCUIT!=='undefined'&&CIRCUIT&&CIRCUIT.x?CIRCUIT:null;
  const laneIds=()=>{if(capi&&typeof capi.list==='function'){try{const l=capi.list();if(l&&l.length)return l;}catch(_){}}return legacyLane?['nordschleife']:[];};
  const laneFor=(id,n)=>{if(capi){try{return capi.points(n,id);}catch(_){}}return legacyLane;};
  // ---- the stage every circuit stands on ----
  const RELIEF=2,ROAD=1024,LAPS=1200;
  // The survey of these two was stored against the driving direction.
  const REVERSED={bathurst:1,laguna_seca:1};
  // Suzuka passes over itself. The real gap is a few metres in a 2 km circuit, so only the bridge is lifted enough to read as one.
  const BRIDGE={suzuka:{over:1018/1200,under:527/1200,gap:.085}};
  const stages=new Map(),wrap=d=>d-Math.round(d);
  function stageOf(id){
    if(stages.has(id))return stages.get(id);
    const src=laneFor(id,LAPS);if(!src||!src.x)return null;
    const n=src.x.length,lift=i=>(src.y?src.y[i]:0)*RELIEF;
    // Smallest circle round the circuit. Its centre is the axis it turns on; its radius is the common size.
    let cx=0,cz=0,far=0;
    for(let i=0;i<n;i++){cx+=src.x[i]/n;cz+=src.z[i]/n;}
    for(let k=1;k<=600;k++){let m=-1,at=0;for(let i=0;i<n;i++){const d=(src.x[i]-cx)**2+(src.z[i]-cz)**2;if(d>m){m=d;at=i;}}cx+=(src.x[at]-cx)/(k+1);cz+=(src.z[at]-cz)/(k+1);}
    for(let i=0;i<n;i++)far=Math.max(far,Math.hypot(src.x[i]-cx,src.z[i]-cz));
    const x=[],y=[],z=[],lit=[],wall=[],bridge=BRIDGE[id];
    for(let i=0;i<n;i++){x.push((src.x[i]-cx)/far);y.push(lift(i)/far);z.push((src.z[i]-cz)/far);lit.push(1);wall.push(1);}
    if(bridge){
      const need=bridge.gap-(y[Math.round(bridge.over*n)%n]-y[Math.round(bridge.under*n)%n]);
      for(let i=0;i<n;i++){
        const o=Math.abs(wrap(i/n-bridge.over)),b=Math.abs(wrap(i/n-bridge.under));
        if(o<.05)y[i]+=need*Math.cos(o/.05*Math.PI/2)**2;
        if(o<.016)wall[i]=0;
        if(b<.018){const k=Math.min(1,Math.max(0,(b-.007)/.011));lit[i]=k;wall[i]=k;} // the road below breaks where the bridge covers it
      }
    }
    const low=Math.min(...y),high=Math.max(...y),mid=(low+high)/2;
    for(let i=0;i<n;i++)y[i]-=mid;
    const b=i=>src.b?src.b[i]:0,v=i=>Math.max(40,src.s?src.s[i]:150),order=i=>REVERSED[id]?(n-i)%n:i;
    // The road, resampled so equal steps are half distance and half time: particles bunch in slow corners and still cover the straights.
    const run=[0];
    for(let k=0;k<n;k++){const i=order(k),j=order((k+1)%n);run.push(run[k]+Math.hypot(x[j]-x[i],z[j]-z[i])*(.5+.5*150/v(i)));}
    const road=new Float32Array(ROAD*8);let k=0;
    for(let q=0;q<ROAD;q++){
      const want=q/ROAD*run[n];while(k<n-1&&run[k+1]<=want)k++;
      const f=(want-run[k])/Math.max(1e-9,run[k+1]-run[k]),i=order(k),j=order((k+1)%n),m=(a,c)=>a+(c-a)*f;
      road.set([m(x[i],x[j]),m(y[i],y[j]),m(z[i],z[j]),m(b(i),b(j))],q*4);
      road.set([m(lit[i],lit[j]),m(wall[i],wall[j]),0,0],(ROAD+q)*4);
    }
    const made={id,road,floor:low-mid-.10,
      // A named place on the circuit, by its position in the survey (0 to 1).
      spot:f=>{const i=Math.round(f*n)%n;return [x[i],y[i],z[i]];}};
    stages.set(id,made);return made;
  }
  const resolveTrack=name=>{if(name==null||name==='')return null;if(capi&&typeof capi.resolve==='function'){try{return capi.resolve(name);}catch(_){return null;}}const s=String(name).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();return /nordschleife|nurburgring/.test(s)?'nordschleife':null;};
  const hasLane=()=>laneIds().length>0;
  let activeTrack=null,cycleIdx=0;
  // No active track: cycle the supported circuits, Nordschleife first. Active track: repeat that one.
  const nextMorphTrack=()=>{if(activeTrack)return activeTrack;const ids=laneIds();if(!ids.length)return null;const id=ids[cycleIdx%ids.length];cycleIdx=(cycleIdx+1)%ids.length;return id;};
  const MORPH=[[0,6.5],[1,7],[0,8],[1,7],[0,7.5],[1,6]];
  let mood='off',driving=false,hidden=false,looping=false,raf=0,last=0;
  // On track the graphics rest. In the app James first finishes becoming the circuit the car is on, a few seconds at most, and rests on that picture.
  let droveAt=-1e9;
  const settling=()=>{
    if(!live||clock()-droveAt>8000)return false;
    if(waiting()||clock()-droveAt<600)return true; // always long enough to draw him once
    const p=pose();return p.out?p.form<1||p.age<2.7:p.form>0||!!live.track;
  };
  const idle=()=>hidden||driving&&!settling();
  const fit=c=>{
    const d=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;
    if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d);c.fresh=true;}
    const g=c.getContext('2d');if(!g)return [null,w,h];g.setTransform(d,0,0,d,0,0);
    return [g,w,h];
  };

  // 18 pixels apart. A few patches warm to violet, hold and fade.
  const GAP=18;
  function field(c){
    const patches=Array.from({length:7},()=>({at:-Math.random()*9}));
    const move=(p,cols,rows)=>{p.at=0;p.x=Math.floor(Math.random()*cols);p.y=Math.floor(Math.random()*rows);p.life=5+Math.random()*6;
      p.dots=Array.from({length:4+Math.floor(Math.random()*7)},()=>[Math.round((Math.random()-.5)*6),Math.round((Math.random()-.5)*5),.35+Math.random()*.65]);};
    return {every:90,draw(dt){
      const [g,w,h]=fit(c);if(!g||!w||!h)return false;
      const cols=Math.ceil(w/GAP),rows=Math.ceil(h/GAP),fade=y=>Math.min(1,Math.max(0,(h-y)/(h*.45)));
      const night=document.documentElement.dataset?.theme==='dark',dot=night?'168,168,184':'97,97,97',warm=night?'155,123,242':'100,63,178';
      g.clearRect(0,0,w,h);
      for(let y=0;y<rows;y++){g.fillStyle=`rgba(${dot},${(.2*fade(y*GAP)).toFixed(3)})`;for(let x=0;x<cols;x++)g.fillRect(x*GAP+8.25,y*GAP+8.25,1.5,1.5);}
      for(const p of patches){
        p.at+=dt/1000;
        if(p.at<0)continue;
        if(!p.dots||p.at>p.life)move(p,cols,rows);
        const a=Math.sin(Math.PI*p.at/p.life);
        for(const [x,y,s] of p.dots){g.fillStyle=`rgba(${warm},${(a*s*.75*fade((p.y+y)*GAP)).toFixed(3)})`;g.beginPath();g.arc((p.x+x)*GAP+9,(p.y+y)*GAP+9,1.35,0,7);g.fill();}
      }
      return true;
    }};
  }

  const N=900,points=Array.from({length:N},(_,i)=>{const y=1-2*(i+.5)/N,r=Math.sqrt(1-y*y),a=i*2.399963;return [Math.cos(a)*r,y,Math.sin(a)*r];});
  // Calm idle (W38): off/muted turn slower with roughly half the wave energy; talking keeps the full live level.
  const moods={off:[.11,.013,.82],starting:[.7,.055,.85],listening:[.34,.045,1],talking:[.55,.12,1],muted:[.05,.007,.66],failed:[.04,.006,.6]};

  // ---- one James, more than one view ----
  // In the app the program keeps James's state, because he also floats on the desktop (Host/App/JamesLive.cs). join() says where to ask for
  // it; follow() takes a shot of it. Between shots beat() does the same sums in the same fixed steps, so both arrive at the same numbers.
  // Nobody joins on the website: there each orb keeps its own time, as before.
  const BEAT=1/60,TOUR=[[6.5,7],[8,7],[7.5,6]],CHECK=4000;
  const clock=()=>typeof performance!=='undefined'&&performance.now?performance.now():Date.now();
  let live=null,source=null,askedAt=0,held=0;
  function beat(l,p,s){
    const want=moods[l.mood]||moods.off,ease=Math.min(1,s*4),plan=()=>l.track?[l.every*.6,l.every*.4]:TOUR[p.lap%TOUR.length];
    p.spin+=(want[0]-p.spin)*ease;p.loud+=(want[1]-p.loud)*ease;p.glow+=(want[2]-p.glow)*ease;
    p.grey+=((l.mood==='muted'||l.mood==='failed'?1:0)-p.grey)*ease;
    p.age+=s;
    if(p.out){
      const wrong=p.real?p.id!==l.track:!!l.track||l.desk;
      if(wrong||p.age>=plan()[1]&&!(l.driving&&p.real)){p.out=false;p.lap++;p.age=wrong&&l.track?plan()[0]-3.2:0;}
    }else if(p.form<=0&&p.age>=plan()[0]&&(l.track||!l.desk)){
      const ids=laneIds();
      p.real=!!l.track;p.id=l.track||(ids.length?ids[p.toured++%ids.length]:null);
      if(p.id){p.out=true;p.kick=0;p.run=0;}
      p.age=0;
    }
    if(p.form<=0)p.back=0;else if(p.form>=1)p.back=1;
    const gap=(p.out?1:0)-p.form;
    p.form=Math.min(1,Math.max(0,p.form+Math.sign(gap)*Math.min(s/(p.out?2.2:2.6),Math.abs(gap))));
    const e=p.form*p.form*(3-2*p.form);
    p.turn+=s*Math.max(p.spin-e*.08,.16*e);
    if(p.form>0)p.run+=s*.011;
    p.t+=s;p.kick+=s;
  }
  function follow(shot){
    if(!shot?.s||live&&shot.n<live.n)return;
    // How old the shot is comes from the wall clock both sides share; from there on a clock that can't be set back takes over.
    live={n:shot.n||0,mood:shot.mood,track:shot.track||null,desk:!!shot.desk,driving:!!shot.driving,every:shot.every||45,s:{...shot.s},at:clock()-Math.max(0,Math.min(2000,Date.now()-shot.at))};
    held=0;
  }
  function pose(){
    const l=live,n=Math.min(3600,Math.max(0,Math.floor((clock()-l.at)/1000/BEAT)));
    for(let i=0;i<n;i++)beat(l,l.s,BEAT);
    l.at+=n*BEAT*1000;
    const p={...l.s};beat(l,p,Math.min(BEAT,Math.max(0,(clock()-l.at)/1000)));
    return p;
  }
  function askNow(){askedAt=clock();try{Promise.resolve(source()).then(follow,()=>{held=0;});}catch(_){held=0;}}
  // Coming back after a rest, James waits a moment for word of where he is, so he never jumps.
  const waiting=()=>held>0&&clock()-held<400;
  function join(ask){source=ask;held=clock();askNow();}
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),stops=[[250,185,154],[214,140,214],[168,124,242],[96,120,255]];
  const wear={cool:[[128,222,214],[96,170,240],[110,120,250],[150,96,240]],warm:stops};
  const rgb01=s=>s.map(p=>p.map(v=>v/255));
  function orb2d(getCanvas,own,opts={}){
    const paint=t=>{const s=own?wear[own]:stops,x=Math.min(.999,Math.max(0,t))*3,i=Math.floor(x);return mix(s[i],s[i+1],x-i);};
    let turn=.6,t=0,now=[...moods.off],grey=0,form2=0,phase2=0,age2=0,lanePts=null,laneId2=null,tour2=0;
    const lay=id=>{const st=stageOf(id);if(st){lanePts=points.map((_,i)=>{const q=Math.floor(i/points.length*ROAD)*4;return [st.road[q],st.road[q+1],st.road[q+2]];});laneId2=id;}};
    return {draw(dt){
      const c=getCanvas();
      const [g,w,h]=fit(c);if(!g||!w||!h)return false;
      if(!own&&waiting())return false;
      const one=!own&&live?pose():null;
      const feel=own?c.dataset.on?'talking':'listening':mood,s=Math.min(1,dt/1000),want=moods[feel]||moods.off,ease=Math.min(1,s*4);
      now=mix(now,want,ease);grey+=((feel==='muted'||feel==='failed'?1:0)-grey)*ease;
      if(one){
        now=[one.spin,one.loud,one.glow];grey=one.grey;
        if(one.id&&one.id!==laneId2)lay(one.id);
      }
      // The no-WebGL2 fallback morphs on the same schedule, swapping lanes at the sphere; voice orbs (!own) never morph.
      else if(!own&&hasLane()){
        age2+=s;if(opts.hold?.()&&MORPH[phase2][0]===0)age2=Math.min(age2,MORPH[0][1]-1.2);
        if(age2>=MORPH[phase2][1]){age2=0;phase2=(phase2+1)%MORPH.length;
          if(MORPH[phase2][0]===1){const id=activeTrack||!opts.ids?nextMorphTrack():opts.ids[tour2++%opts.ids.length];if(id&&id!==laneId2)lay(id);}}
      }
      const target2=!own&&lanePts?MORPH[phase2][0]:0;
      form2+=Math.sign(target2-form2)*Math.min(s/2.2,Math.abs(target2-form2));
      if(one)form2=laneId2===one.id?one.form:0;
      const e2=form2*form2*(3-2*form2),calm=1-e2*(1-.28); // track displacement damped to a living 28% shimmer, matching the shader (W50)
      turn+=s*Math.max(now[0]*(1-e2*.65),.16*e2);t+=s*(1.4+now[1]*34); // turntable floor ~0.16 rad/s while morphed, so the track never looks frozen
      if(one)turn=one.turn;
      const R=Math.min(w,h)*.4,cx=w/2,cy=h/2,ct=Math.cos(turn),st=Math.sin(turn),lean=.68*e2,cl=Math.cos(lean),sl=Math.sin(lean);
      // Seen from above by the same angle as the full version. Without it the circuit is edge-on and reads as a line.
      const seen=(X,Y,Z)=>[cx+X*R,cy-(cl*Y-sl*Z)*R,sl*Y+cl*Z];
      g.clearRect(0,0,w,h);
      const glow=g.createRadialGradient(cx,cy,R*.1,cx,cy,Math.min(w,h)/2);
      glow.addColorStop(0,`rgba(130,81,238,${.34*now[2]*(1-grey*.7)})`);glow.addColorStop(1,'rgba(130,81,238,0)');
      g.fillStyle=glow;g.fillRect(0,0,w,h);
      for(let i=0;i<points.length;i++){
        const [x,y,z]=points[i];
        const wave=1+now[1]*(Math.sin(y*5+t*2.1)+Math.sin(x*4-t*1.7)+Math.sin(z*6+t*1.3))/1.6;
        let X=(x*ct+z*st)*wave,Z=(z*ct-x*st)*wave,Y=y*wave;
        if(lanePts&&e2>0){
          const lp=lanePts[i],tw=1+(wave-1)*calm;
          const TX=(lp[0]*ct+lp[2]*st)*tw,TZ=(lp[2]*ct-lp[0]*st)*tw,TY=lp[1]*tw;
          X+=(TX-X)*e2;Y+=(TY-Y)*e2;Z+=(TZ-Z)*e2;
        }
        const [px,py,depth]=seen(X,Y,Z),near=(depth+1.3)/2.6,p=mix(paint((X-Y+1.5)/3),[150,150,170],grey*.85);
        g.fillStyle=`rgba(${p.map(Math.round)},${((.2+.8*near*near)*now[2]).toFixed(3)})`;
        g.beginPath();g.arc(px,py,(.5+near*1.35)*Math.max(.8,R/110),0,7);g.fill();
      }
      if(opts.watch)opts.watch({id:laneId2,form:form2,forming:target2===1,size:[w,h],spot:f=>{const q=laneId2&&stageOf(laneId2)?.spot(f);return q?seen(q[0]*ct+q[2]*st,q[1],q[2]*ct-q[0]*st):null;}});
      return true;
    }};
  }

  const VS=`#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec3 home; layout(location=1) in vec4 seed; layout(location=2) in vec2 lap;
uniform float t,form,back,run,level,kick,turn,tilt,dist,focus,blur,px,aspect,lens,grey,grain,deck,rise,strong; uniform vec3 hues[4]; uniform sampler2D road;
out vec4 ink; out float soft;
vec3 hue(float v){v=clamp(v,0.,1.)*3.;return v<1.?mix(hues[0],hues[1],v):v<2.?mix(hues[1],hues[2],v-1.):mix(hues[2],hues[3],v-2.);}
mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
vec4 along(float u,int row){u=fract(u)*1024.;int a=int(u)&1023;return mix(texelFetch(road,ivec2(a,row),0),texelFetch(road,ivec2((a+1)&1023,row),0),fract(u));}
void main(){
  vec3 w=vec3(sin(t*(.31+seed.x*.5)+seed.y*40.),sin(t*(.27+seed.y*.6)+seed.z*40.),sin(t*(.35+seed.z*.4)+seed.x*40.));
  float mass=.6+seed.w*1.6, k=6.+20.*seed.x, spring=exp(-kick*1.9/mass)*sin(kick*k/mass)/mass;
  vec3 s=home;
  float voice=level*(sin(s.y*5.+t*5.1)+sin(s.x*4.-t*4.3)+sin(s.z*6.+t*3.7))/3.;
  s=s*(1.+voice*.17+spring*.30+w.x*.022*grain)+w*.020*grain;
  float stray=smoothstep(.93,1.,seed.w)*(.5+.5*sin(t*(.2+seed.x*.3)+seed.z*30.));
  s*=1.+stray*.34;
  // Out: particles peel off the sphere one after another. Back: they all lift off the track together, so nothing stays behind to fade.
  float each=clamp(mix(form*1.7-seed.x*.7,form*1.22-seed.x*.22,back),0.,1.); each=each*each*(3.-2.*each);
  float calm=mix(1.,.28,each); // shimmer settles as the track forms, and never bends its shape
  // lap.y 1: a car-like particle running the lap. lap.y 0: ground under the road, standing still, so height reads as height.
  float u=lap.x+run*lap.y; vec4 here=along(u,0),look=along(u,1);
  float drop=(1.-lap.y)*pow(seed.z,1.5);
  vec3 c=here.xyz; c.y=mix(c.y,deck,drop)+(sin(lap.x*60.-t*6.)*level*.014+spring*.02)*calm; c+=w*.0032*grain*calm;
  vec3 p=mix(s,c,each); float arc=sin(each*3.1416);
  p+=vec3(w.y,abs(w.z),w.x)*arc*mix(.35,.16,back)*(.3+seed.w); p=ry(arc*.55*back)*p;
  p=rx(tilt)*ry(turn)*p;
  float z=dist-p.z; vec2 q=p.xy*lens/z; gl_Position=vec4(q.x/aspect,q.y+rise,0.,1.);
  float off=abs(z-focus)*blur*mix(1.,.3,each), body=mix(.0135,.0112-.0016*drop,each)*mix(.6+.8*seed.y*seed.y,.92+.3*seed.y,each*lap.y)*lens/z;
  float size=body+off*.035; soft=clamp(off*1.6,.14,1.); gl_PointSize=max(2.,size*px);
  float near=clamp((dist+1.-z)/2.,0.,1.);
  vec3 col=hue((home.x-home.y+1.5)/3.); col=mix(col,mix(vec3(.60,.47,.99),vec3(1.,.56,.24),smoothstep(.04,.40,here.w)),each);
  float ground=.26*(1.-drop*.75)*look.y, paved=(.62+.38*near)*look.x;
  float alpha=(mix(.10+.90*near*near,mix(ground,paved,lap.y),each)+arc*.30*back)*pow(body/size,1.35)*strong; alpha=min(1.,alpha);
  ink=vec4(mix(col,vec3(.55,.55,.62),grey),alpha);
}`,FS=`#version 300 es
precision mediump float; in vec4 ink; in float soft; out vec4 o;
void main(){float r=length(gl_PointCoord-.5)*2.; float a=ink.a*(1.-smoothstep(1.-soft,1.,r)); o=vec4(ink.rgb*a,a);}`;
  const GLATTR={alpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power',preserveDrawingBuffer:true};
  function James(canvas,{count=2400,stage=null,hues=rgb01(stops),dpr=Math.min(2,devicePixelRatio||1)}={}){
    let gl,prog,u,vao,buf,tex,restoring=false,on=stage||null;
    const at={form:0,back:0,run:0,level:0,kick:99,turn:.6,tilt:.28,dist:3.5,focus:2.65,blur:.30,lens:2.35,grey:0,grain:1,deck:-.2,rise:0,strong:1.35,t:0};
    const hueFlat=new Float32Array(hues.flat()),blank=new Float32Array(ROAD*8);
    function onLost(e){e.preventDefault();gl=null;}
    // The sphere is rebuilt from the same seed every time. Only each particle's place on the lap changes with the circuit, and it is the
    // place nearest its own bearing, so the sphere opens into the track and closes from it instead of scrambling.
    function build(){
      let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647,d=new Float32Array(count*9),ring=[[],[]];
      for(let i=0;i<count;i++){
        const y=1-2*(i+.5)/count,q=Math.sqrt(1-y*y),a=i*2.399963,run=i%6<1?1:0;
        d.set([Math.cos(a)*q,y,Math.sin(a)*q,rnd(),rnd(),rnd(),rnd(),i/count,run],i*9);
        ring[run].push([i,Math.atan2(Math.sin(a),Math.cos(a))]);
      }
      if(on)for(const g of ring){
        const places=g.map((_,k)=>{const q=Math.floor(k/g.length*ROAD)*4;return [k/g.length,Math.atan2(on.road[q+2],on.road[q])];}).sort((a,b)=>a[1]-b[1]);
        g.sort((a,b)=>a[1]-b[1]).forEach(([i],k)=>{d[i*9+7]=places[k][0];});
      }
      return d;
    }
    function upload(){
      gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,build(),gl.STATIC_DRAW);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,ROAD,2,0,gl.RGBA,gl.FLOAT,on?on.road:blank);
      for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
      at.deck=on?on.floor:-.2;
    }
    const NAMES='t form back run level kick turn tilt dist focus blur px aspect lens grey grain deck rise strong'.split(' ');
    function compile(){
      const sh=(k,s)=>{const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x;};
      prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
      if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
      vao=gl.createVertexArray();gl.bindVertexArray(vao);buf=gl.createBuffer();tex=gl.createTexture();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
      [[0,3,0],[1,4,12],[2,2,28]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,36,o);});
      upload();
      gl.useProgram(prog);u=Object.fromEntries(NAMES.map(n=>[n,gl.getUniformLocation(prog,n)]));
      u.hues=gl.getUniformLocation(prog,'hues');u.road=gl.getUniformLocation(prog,'road');
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    }
    function start(){
      if(gl&&!gl.isContextLost())return true;
      try{
        const ctx=canvas.getContext('webgl2',GLATTR);
        if(!ctx)return false;
        if(ctx.isContextLost()){
          const ext=ctx.getExtension('WEBGL_lose_context');
          if(!ext)return false;
          if(!restoring){restoring=true;canvas.addEventListener('webglcontextrestored',()=>{restoring=false;gl=null;start();},{once:true});ext.restoreContext();}
          return false;
        }
        gl=ctx;canvas.addEventListener('webglcontextlost',onLost);compile();return true;
      }catch(_){stop();return false;}
    }
    function draw(){
      if(!gl||gl.isContextLost())return false;const w=Math.round(canvas.clientWidth*dpr),h=Math.round(canvas.clientHeight*dpr);
      if(!w||!h)return false;
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog);gl.bindVertexArray(vao);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(u.road,0);
      for(const k of NAMES)if(k in at)gl.uniform1f(u[k],at[k]);
      gl.uniform3fv(u.hues,hueFlat);gl.uniform1f(u.px,h/2);gl.uniform1f(u.aspect,w/h);gl.drawArrays(gl.POINTS,0,count);
      return true;
    }
    function stop(){
      if(!gl)return;
      try{gl.deleteBuffer(buf);gl.deleteTexture(tex);gl.deleteVertexArray(vao);gl.deleteProgram(prog);gl.getExtension('WEBGL_lose_context')?.loseContext();}catch(_){}
      gl=null;
    }
    return {at,draw,stop,start,kick(){at.kick=0;},setStage(next){on=next||null;at.run=0;if(gl&&!gl.isContextLost())upload();},
      // Where a point of the stage lands on the canvas, in CSS pixels. The same sums as the shader.
      project([x,y,z]){
        const c=Math.cos(at.turn),s=Math.sin(at.turn),X=c*x+s*z,Z=c*z-s*x,ct=Math.cos(at.tilt),st=Math.sin(at.tilt),Y=ct*y-st*Z,D=at.dist-(st*y+ct*Z),h=canvas.clientHeight/2;
        return [canvas.clientWidth/2+X*at.lens/D*h,h-(Y*at.lens/D+at.rise)*h,D];
      },step(dt){at.t+=dt;at.kick+=dt;},get live(){return!!gl&&!gl.isContextLost();}};
  }

  // own: 'cool' or 'warm' for a voice card, nothing for James. opts (James only): plan, the [form, seconds] beats; ids, the circuits to
  // tour; soon, how long the first sphere waits; hold(), true to stay a sphere for now; watch(frame), called after every drawn frame with the circuit, how formed it is and where its places are on screen.
  function orb(c0,own,opts={}){
    let c=c0;
    const hues=rgb01(own?wear[own]:stops),count=opts.count||(own?900:2400),plan=opts.plan||MORPH,tour=opts.ids||null;
    let tourAt=0;
    const nextId=()=>{if(activeTrack||!tour)return nextMorphTrack();const id=tour[tourAt%tour.length];tourAt++;return id;};
    const first=!own&&hasLane()?stageOf(activeTrack||(tour||laneIds())[0]):null;
    // Main orb morphs automatically and periodically through track shapes with varied timing (P107-04).
    // Voice/personality orbs (!first) remain smoothly rotating spherical orbs and never morph (P105-02/26/27).
    let frozen=false,gpu=null,mode='pending',feelWas='',now=[...moods.off],grey=0,clock=0,waitTries=0,phaseIdx=0,phaseAge=opts.soon?Math.max(0,plan[0][1]-opts.soon):0,stand=first;
    // Swapping in a fresh <canvas> guarantees recovery when Chromium cannot restore a lost WebGL2 context (e.g. after WebView2 Park/Wake)
    // and guarantees a working 2D fallback (a canvas that once owned a webgl2 context can never obtain a 2d context).
    const replaceCanvas=still=>{
      if(!c.parentNode)return false;
      const fresh=document.createElement('canvas');
      fresh.className=c.className;fresh.setAttribute('aria-hidden','true');
      if(c.dataset.on)fresh.dataset.on=c.dataset.on;
      if(still){fresh.width=c.width;fresh.height=c.height;fresh.style.objectFit='contain';fresh.getContext('2d')?.drawImage?.(c,0,0);}
      c.parentNode.replaceChild(fresh,c);
      c=fresh;
      if(item)item.canvas=fresh;
      return true;
    };
    const fallback=orb2d(()=>c,own,opts);
    const item={every:33,orb:true,main:!own,still(){if(!own&&live&&gpu?.live&&!frozen)frozen=replaceCanvas(true);},stop(){gpu?.stop();gpu=null;mode='pending';waitTries=0;},live:()=>!!gpu?.live,draw(dt){
      if(!c.isConnected){gpu?.stop();gpu=null;return false;}
      if(idle()){gpu?.stop();return false;}
      if(!own&&waiting())return false;
      if(frozen){frozen=false;replaceCanvas();}
      if(mode==='pending'){
        try{
          let ctx=null;try{ctx=c.getContext('webgl2',GLATTR);}catch(_){}
          // If the canvas is still holding a lost WebGL2 context from a prior Park/Wake, swap to a clean canvas right away in the real DOM.
          if(ctx&&ctx.isContextLost()&&replaceCanvas()){ctx=null;}
          gpu=James(c,{count,stage:stand,hues});
          mode=gpu.start()?'gpu':'wait';
          waitTries=0;
          if(mode!=='gpu'){
            let probe=null;try{probe=c.getContext('webgl2',GLATTR);}catch(_){}
            if(!probe){gpu=null;replaceCanvas();mode='2d';}
          }
        }catch(_){try{gpu?.stop();}catch(__){}gpu=null;replaceCanvas();mode='2d';}
      }
      if(mode==='wait'){
        if(gpu&&gpu.start()){mode='gpu';waitTries=0;}
        else{
          waitTries++;
          let probe=null;try{probe=c.getContext('webgl2',GLATTR);}catch(_){}
          if(!probe){gpu=null;replaceCanvas();mode='2d';}
          else if(waitTries>=4&&replaceCanvas()){
            try{gpu=James(c,{count,stage:stand,hues});mode=gpu.start()?'gpu':'2d';}
            catch(_){gpu=null;replaceCanvas();mode='2d';}
          }
          else return false;
        }
      }
      if(mode==='2d')return fallback.draw(dt);
      if(!gpu)return false;
      if(!gpu.live&&!gpu.start()){
        if(replaceCanvas()){
          try{gpu=James(c,{count,stage:stand,hues});if(!gpu.start()){gpu=null;replaceCanvas();mode='2d';return fallback.draw(dt);}}
          catch(_){gpu=null;replaceCanvas();mode='2d';return fallback.draw(dt);}
        }else return false;
      }
      const one=!own&&live?pose():null;
      const feel=own?c.dataset.on?'talking':'listening':mood,s=Math.min(1,dt/1000),want=moods[feel]||moods.off,ease=Math.min(1,s*4);
      if(feel!==feelWas){gpu.kick();feelWas=feel;}
      now=mix(now,want,ease);grey+=((feel==='muted'||feel==='failed'?1:0)-grey)*ease;clock+=s;
      if(one){
        now=[one.spin,one.loud,one.glow];grey=one.grey;
        if(one.id&&one.id!==stand?.id){const next=stageOf(one.id);if(next){stand=next;gpu.setStage(stand);}}
      }else if(stand){
        phaseAge+=s;
        if(opts.hold?.()){if(plan[phaseIdx][0]===1){phaseIdx=(phaseIdx+1)%plan.length;phaseAge=0;}else phaseAge=Math.min(phaseAge,plan[phaseIdx][1]-1.2);}
        if(phaseAge>=plan[phaseIdx][1]){
          phaseAge=0;phaseIdx=(phaseIdx+1)%plan.length;
          // Change circuit only while every particle is home on the sphere. Only the way out gets a kick; the track never shakes on the way back.
          if(plan[phaseIdx][0]===1){
            gpu.kick();
            const id=nextId(),next=id&&id!==stand.id?stageOf(id):null;
            if(next)stand=next;
            gpu.setStage(stand);
          }
        }
      }
      // Restore full smooth 3D orb rotation and automatic circuit morph even when Windows desktop animations
      // (prefers-reduced-motion) are toggled off for sim-racing FPS (P105-02, P105-26, P107-04). Voice orbs remain rotating spheres.
      const target=stand?plan[phaseIdx][0]:0;
      if(gpu.at.form<=0)gpu.at.back=0;else if(gpu.at.form>=1)gpu.at.back=1;
      const f=one?stand&&stand.id===one.id?one.form:0:Math.max(0,Math.min(1,gpu.at.form+Math.sign(target-gpu.at.form)*Math.min(s/(target?2.2:2.6),Math.abs(target-gpu.at.form))));
      const e=f*f*(3-2*f),aspect=c.clientWidth/Math.max(1,c.clientHeight);
      // Fit: the sphere fills the short side; a circuit lies flatter, so on a wide stage it may come closer.
      gpu.at.form=f;gpu.at.dist=3.5-e*.7;gpu.at.focus=2.65-e*.15;gpu.at.tilt=.28+e*.40;
      gpu.at.lens=2.35*Math.min(1,aspect)*(1+e*(Math.min(1.42,Math.max(1,aspect))-1));
      // Perspective drops the near edge further than it lifts the far one; raise the view so the circuit sits in the middle.
      const sn=Math.sin(gpu.at.tilt),cs=Math.cos(gpu.at.tilt);
      gpu.at.rise=e*gpu.at.lens*(aspect<1.2?.28:.42)*((sn+.14)/(gpu.at.dist-cs)-sn/(gpu.at.dist+cs));
      gpu.at.turn+=s*Math.max(now[0]-e*.08,.16*e);gpu.at.level=Math.min(1,now[1]/.12);gpu.at.grey=grey;gpu.at.strong=.75+.65*now[2]; // turntable floor ~0.16 rad/s while morphed (W50)
      if(f>0)gpu.at.run+=s*.011; // one lap in about a minute and a half
      gpu.at.grain=.55+.45*Math.min(1,now[1]/.12);gpu.step(s); // calm at idle, full grain only as talking energy rises
      if(one)Object.assign(gpu.at,{t:one.t,turn:one.turn,back:one.back,run:one.run,kick:one.kick});
      const drew=gpu.draw();
      if(drew&&opts.watch)opts.watch({id:stand?.id||null,form:f,forming:one?one.out:target===1,size:[c.clientWidth,c.clientHeight],spot:at=>stand?gpu.project(stand.spot(at)):null});
      return drew;
    }};
    return item;
  }

  function halt(){
    looping=false;
    if(raf){cancelAnimationFrame(raf);raf=0;}
    for(const a of things){if(driving&&!hidden)a.still?.();a.stop?.();}
  }
  function kick(){
    if(idle()||looping)return;
    looping=true;last=0;raf=requestAnimationFrame(frame);
    if(source){held=clock();askNow();}
  }
  function frame(at){
    if(idle()){halt();return;}
    raf=requestAnimationFrame(frame);
    if(at-last<(live?1:16))return;last=at;
    if(source&&clock()-askedAt>CHECK)askNow();
    for(const a of things){
      // Only garbage-collect a canvas after it has mounted at least once (avoids dropping async voice cards built before attachment).
      if(a.canvas.isConnected)a.seen=true;
      else if(a.seen){a.stop?.();things.delete(a);continue;}
      else continue;
      // Keep the 3D orbs fluid even when Windows desktop animations are toggled off; background dot field stays quiet under reduced motion.
      // In the app James is drawn each time the screen is, whatever its rate, as he is on the desktop. Elsewhere thirty a second will do.
      const due=a.orb?(live&&a.main&&a.live?.()?0:a.every):(still.matches?1e9:a.every);
      if(a.at&&at-a.at<due&&!a.stale(a.canvas))continue;
      if(!a.canvas.clientWidth)continue;
      const drew=a.draw(Math.min(200,at-(a.at||at)));
      if(drew!==false){a.at=at;a.mood=mood;a.on=a.canvas.dataset.on;}
    }
  }
  // Looking again while on track, after the window was away or on another page: draw him once more, then rest.
  function glance(){droveAt=clock();if(idle())halt();else kick();}
  function rest(on){if(hidden&&!on)droveAt=clock();hidden=!!on;if(idle())halt();else kick();}
  if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>rest(document.hidden));
  if(typeof document!=='undefined'&&document.hidden)rest(true);else kick();
  const add=(c,made)=>{made.canvas=c;made.seen=!!c.isConnected;made.stale=x=>Math.abs(x.width/Math.min(2,devicePixelRatio||1)-x.clientWidth)>1||made.orb&&(made.mood!==mood||made.on!==x.dataset.on);things.add(made);return c;};
  const canvas=name=>{const c=document.createElement('canvas');c.className=name;c.setAttribute('aria-hidden','true');return c;};
  return {field:()=>{const c=canvas('field');return add(c,field(c));},orb:(own,opts)=>{const c=canvas('orb');return add(c,orb(c,own,opts));},feel:(m,d)=>{mood=m;if(d&&!driving)droveAt=clock();driving=!!d;if(idle())halt();else kick();},
    // Active track morphs repeat that circuit; null (or an unknown name) cycles every supported circuit, Nordschleife first.
    setTrack:name=>{activeTrack=name==null||name===''?null:resolveTrack(name);return activeTrack;},
    track:()=>activeTrack,
    // The app only: where James's shared state is kept, and each new shot of it. pose() is him now, or null while he keeps his own time.
    glance,join,follow,pose:()=>live?pose():null,
    rest,state:()=>({hidden,driving,looping,gpu:[...things].some(a=>a.live?.())})};
})();
