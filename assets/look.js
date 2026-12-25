'use strict';
// The moving parts of the look: a field of dots behind the page, and James himself rendered in true-3D WebGL2 particle physics.
// Hero orb smoothly morphs between the sphere (form 0) and a circuit silhouette (form 1, from circuit.js), with damped-spring kicks. Idle stays calm; energy is for talking, and a formed track is damped to a crisp outline (W38).
// Voice cards render lighter 3D spheres in cool/warm ramps. GPU contexts stop and release VRAM while driving or hidden (XR-D028 Q36).
// Recovers cleanly after WebView2 Park/Wake (fresh canvas swap if a lost WebGL2 context cannot restore) and falls back cleanly to 2D on a fresh canvas.
const look=(()=>{
  const still=matchMedia('(prefers-reduced-motion:reduce)'),things=new Set();
  // Track morphs (W38): circuit.js (loaded before look.js) owns the lanes; a legacy CIRCUIT-only page still morphs to the Nordschleife.
  const capi=typeof circuit!=='undefined'&&circuit&&typeof circuit.points==='function'?circuit:null;
  const legacyLane=typeof CIRCUIT!=='undefined'&&CIRCUIT&&CIRCUIT.x?CIRCUIT:null;
  const laneIds=()=>{if(capi&&typeof capi.list==='function'){try{const l=capi.list();if(l&&l.length)return l;}catch(_){}}return legacyLane?['nordschleife']:[];};
  const laneFor=(id,n)=>{if(capi){try{return capi.points(n,id);}catch(_){}}return legacyLane;};
  const resolveTrack=name=>{if(name==null||name==='')return null;if(capi&&typeof capi.resolve==='function'){try{return capi.resolve(name);}catch(_){return null;}}const s=String(name).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();return /nordschleife|nurburgring/.test(s)?'nordschleife':null;};
  const hasLane=()=>laneIds().length>0;
  let activeTrack=null,cycleIdx=0;
  // No active track: cycle the supported circuits, Nordschleife first. Active track: repeat that one.
  const nextMorphTrack=()=>{if(activeTrack)return activeTrack;const ids=laneIds();if(!ids.length)return null;const id=ids[cycleIdx%ids.length];cycleIdx=(cycleIdx+1)%ids.length;return id;};
  const MORPH=[[0,6.5],[1,7],[0,8],[1,7],[0,7.5],[1,6]];
  let mood='off',driving=false,hidden=false,looping=false,raf=0,last=0;
  const idle=()=>hidden||driving;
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
      g.clearRect(0,0,w,h);
      for(let y=0;y<rows;y++){g.fillStyle=`rgba(97,97,97,${(.2*fade(y*GAP)).toFixed(3)})`;for(let x=0;x<cols;x++)g.fillRect(x*GAP+8.25,y*GAP+8.25,1.5,1.5);}
      for(const p of patches){
        p.at+=dt/1000;
        if(p.at<0)continue;
        if(!p.dots||p.at>p.life)move(p,cols,rows);
        const a=Math.sin(Math.PI*p.at/p.life);
        for(const [x,y,s] of p.dots){g.fillStyle=`rgba(100,63,178,${(a*s*.75*fade((p.y+y)*GAP)).toFixed(3)})`;g.beginPath();g.arc((p.x+x)*GAP+9,(p.y+y)*GAP+9,1.35,0,7);g.fill();}
      }
      return true;
    }};
  }

  const N=900,points=Array.from({length:N},(_,i)=>{const y=1-2*(i+.5)/N,r=Math.sqrt(1-y*y),a=i*2.399963;return [Math.cos(a)*r,y,Math.sin(a)*r];});
  // Calm idle (W38): off/muted turn slower with roughly half the wave energy; talking keeps the full live level.
  const moods={off:[.11,.013,.82],starting:[.7,.055,.85],listening:[.34,.045,1],talking:[.55,.12,1],muted:[.05,.007,.66],failed:[.04,.006,.6]};
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),stops=[[250,185,154],[214,140,214],[168,124,242],[96,120,255]];
  const wear={cool:[[128,222,214],[96,170,240],[110,120,250],[150,96,240]],warm:stops};
  const rgb01=s=>s.map(p=>p.map(v=>v/255));
  function orb2d(getCanvas,own){
    const paint=t=>{const s=own?wear[own]:stops,x=Math.min(.999,Math.max(0,t))*3,i=Math.floor(x);return mix(s[i],s[i+1],x-i);};
    let turn=.6,t=0,now=[...moods.off],grey=0,form2=0,phase2=0,age2=0,lanePts=null,laneId2=null;
    return {draw(dt){
      const c=getCanvas();
      const [g,w,h]=fit(c);if(!g||!w||!h)return false;
      const feel=own?c.dataset.on?'talking':'listening':mood,s=Math.min(1,dt/1000),want=moods[feel]||moods.off,ease=Math.min(1,s*4);
      now=mix(now,want,ease);grey+=((feel==='muted'||feel==='failed'?1:0)-grey)*ease;
      // The no-WebGL2 fallback morphs on the same schedule, swapping lanes at the sphere; voice orbs (!own) never morph.
      if(!own&&hasLane()){
        age2+=s;
        if(age2>=MORPH[phase2][1]){age2=0;phase2=(phase2+1)%MORPH.length;
          if(MORPH[phase2][0]===1){const id=nextMorphTrack();if(id&&id!==laneId2){const lane=laneFor(id,points.length);if(lane&&lane.x){lanePts=points.map((_,i)=>[lane.x[i%lane.x.length],(lane.y?lane.y[i%lane.y.length]:0)*2.8,lane.z[i%lane.z.length]]);laneId2=id;}}}}
      }
      const target2=!own&&lanePts?MORPH[phase2][0]:0;
      form2+=Math.sign(target2-form2)*Math.min(s/2.2,Math.abs(target2-form2));
      const e2=form2*form2*(3-2*form2),calm=1-e2*(1-.28); // track displacement damped to 28% (mix(1.0,0.28,each) in the shader): crisp silhouette, gentle living shimmer
      turn+=s*(now[0]+e2*Math.max(0,.16-now[0]));t+=s*(1.4+now[1]*34); // morphed: continuous orbital turn at the 0.16 floor (Math.max(now[0],0.16) at full form), so elevation and braking zones keep rotating slowly in 3D
      const R=Math.min(w,h)*.4,cx=w/2,cy=h/2,ct=Math.cos(turn),st=Math.sin(turn);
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
        const near=(Z+1.3)/2.6,p=mix(paint((X-Y+1.5)/3),[150,150,170],grey*.85);
        g.fillStyle=`rgba(${p.map(Math.round)},${((.2+.8*near*near)*now[2]).toFixed(3)})`;
        g.beginPath();g.arc(cx+X*R,cy+Y*R,(.5+near*1.35)*Math.max(.8,R/110),0,7);g.fill();
      }
      return true;
    }};
  }

  const VS=`#version 300 es
precision highp float;
layout(location=0) in vec3 home; layout(location=1) in vec3 lane; layout(location=2) in vec4 seed; layout(location=3) in vec2 lap;
uniform float t,form,level,kick,turn,tilt,dist,focus,blur,px,aspect,lens,grey,grain,fall,strong; uniform vec3 hues[4];
out vec4 ink; out float soft;
vec3 hue(float v){v=clamp(v,0.,1.)*3.;return v<1.?mix(hues[0],hues[1],v):v<2.?mix(hues[1],hues[2],v-1.):mix(hues[2],hues[3],v-2.);}
mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
void main(){
  vec3 w=vec3(sin(t*(.31+seed.x*.5)+seed.y*40.),sin(t*(.27+seed.y*.6)+seed.z*40.),sin(t*(.35+seed.z*.4)+seed.x*40.));
  float mass=.6+seed.w*1.6, k=6.+20.*seed.x, spring=exp(-kick*1.9/mass)*sin(kick*k/mass)/mass;
  vec3 s=home;
  float voice=level*(sin(s.y*5.+t*5.1)+sin(s.x*4.-t*4.3)+sin(s.z*6.+t*3.7))/3.;
  s=s*(1.+voice*.17+spring*.30+w.x*.022*grain)+w*.020*grain;
  float stray=smoothstep(.93,1.,seed.w)*(.5+.5*sin(t*(.2+seed.x*.3)+seed.z*30.));
  s*=1.+stray*.34;
  float each=clamp(form*1.7-seed.x*.7,0.,1.); each=each*each*(3.-2.*each);
  float calm=mix(1.,.28,each); // as the track forms, turbulence settles to 28% (mix(1.0,0.28,each)): silhouette stays crisp while a subtle living shimmer remains
  vec3 c=lane; float wave=sin(lap.x*60.-t*6.)*level*.022; c.y+=(wave+spring*.05)*calm; c+=w*.0045*grain*calm;
  float drop=seed.z<.45?0.:pow((seed.z-.45)/.55,1.6); c.y=mix(c.y,-fall,drop*calm);
  c+=(seed.xyz-.5)*.012*grain*(1.-drop)*calm;
  vec3 p=mix(s,c,each); p+=vec3(w.y,abs(w.z),w.x)*sin(each*3.1416)*.35*(.3+seed.w);
  p=rx(tilt)*ry(turn)*p;
  float z=dist-p.z; vec2 q=p.xy*lens/z; gl_Position=vec4(q.x/aspect,q.y,0.,1.);
  float off=abs(z-focus)*blur, body=mix(.0135,.0112-.0016*drop,each)*(.6+.8*seed.y*seed.y)*lens/z;
  float size=body+off*.035; soft=clamp(off*1.6,.14,1.); gl_PointSize=max(2.0,size*px);
  float near=clamp((dist+1.-z)/2.,0.,1.);
  vec3 col=hue((home.x-home.y+1.5)/3.); col=mix(col,mix(vec3(.39,.25,.70),vec3(.86,.41,.0),smoothstep(.02,.35,lap.y)),each);
  float alpha=mix(.10+.90*near*near,(.55+.45*near)*mix(1.,.34*(1.-drop*.8),step(.001,drop)),each)*pow(body/size,1.35)*strong; alpha=min(1.,alpha);
  ink=vec4(mix(col,vec3(.55,.55,.62),grey),alpha);
}`,FS=`#version 300 es
precision mediump float; in vec4 ink; in float soft; out vec4 o;
void main(){float r=length(gl_PointCoord-.5)*2.; float a=ink.a*(1.-smoothstep(1.-soft,1.,r)); o=vec4(ink.rgb*a,a);}`;
  const GLATTR={alpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power',preserveDrawingBuffer:true};
  function James(canvas,{count=2400,circuit=null,hues=rgb01(stops),dpr=Math.min(2,devicePixelRatio||1)}={}){
    let gl,prog,u,vao,buf,restoring=false,lane=circuit||null;
    const at={form:0,level:0,kick:99,turn:.6,tilt:.28,dist:3.5,focus:2.65,blur:.30,lens:2.35,grey:0,grain:1,fall:.13,strong:1.35,t:0};
    const hueFlat=new Float32Array(hues.flat());
    function onLost(e){e.preventDefault();gl=null;}
    // Home points and seeds regenerate from the same seed every build, so swapping lanes never reshuffles the sphere.
    function build(){
      let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647,d=new Float32Array(count*12);
      for(let i=0;i<count;i++){
        const y=1-2*(i+.5)/count,q=Math.sqrt(1-y*y),a=i*2.399963;
        d.set([Math.cos(a)*q,y,Math.sin(a)*q],i*12);
        if(lane){
          const f=i/count*lane.x.length,j=Math.floor(f),n=(j+1)%lane.x.length,at2=k=>lane[k][j]+(lane[k][n]-lane[k][j])*(f-j);
          d.set([at2('x'),at2('y')*2.8,at2('z')],i*12+3);
          d.set([i/count,lane.b?lane.b[j]:0],i*12+10);
        }else{
          d.set([Math.cos(a)*q,y,Math.sin(a)*q],i*12+3);
          d.set([i/count,0],i*12+10);
        }
        d.set([rnd(),rnd(),rnd(),rnd()],i*12+6);
      }
      return d;
    }
    function upload(){gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,build(),gl.STATIC_DRAW);}
    function compile(){
      const sh=(k,s)=>{const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x;};
      prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
      if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
      vao=gl.createVertexArray();gl.bindVertexArray(vao);buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
      [[0,3,0],[1,3,12],[2,4,24],[3,2,40]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,48,o);});
      upload();
      gl.useProgram(prog);u=Object.fromEntries('t form level kick turn tilt dist focus blur px aspect lens grey grain fall strong'.split(' ').map(n=>[n,gl.getUniformLocation(prog,n)]));
      u.hues=gl.getUniformLocation(prog,'hues');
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
      gl.useProgram(prog);gl.bindVertexArray(vao);
      for(const k of ['t','form','level','kick','turn','tilt','dist','focus','blur','lens','grey','grain','fall','strong'])gl.uniform1f(u[k],at[k]);
      gl.uniform3fv(u.hues,hueFlat);gl.uniform1f(u.px,h/2);gl.uniform1f(u.aspect,w/h);gl.drawArrays(gl.POINTS,0,count);
      return true;
    }
    function stop(){
      if(!gl)return;
      try{gl.deleteBuffer(buf);gl.deleteVertexArray(vao);gl.deleteProgram(prog);gl.getExtension('WEBGL_lose_context')?.loseContext();}catch(_){}
      gl=null;
    }
    return {at,draw,stop,start,kick(){at.kick=0;},setLane(next){lane=next||null;if(gl&&!gl.isContextLost())upload();},step(dt){at.t+=dt;at.kick+=dt;},get live(){return!!gl&&!gl.isContextLost();}};
  }

  function orb(c0,own){
    let c=c0;
    const hues=rgb01(own?wear[own]:stops),count=own?900:2400;
    // Hero lane starts at the Nordschleife; later morphs swap lanes at the sphere (see below).
    const circuit=!own?(capi?laneFor('nordschleife',count):legacyLane):null;
    // P107-04: Main orb morphs automatically and periodically through track shapes with varied timing (no hover tooltip or click-to-transform).
    // Voice/personality orbs (!circuit) remain smoothly rotating spherical orbs and never morph (P105-02/26/27).
    let gpu=null,mode='pending',feelWas='',now=[...moods.off],grey=0,clock=0,waitTries=0,phaseIdx=0,phaseAge=0,laneId=circuit?'nordschleife':null,laneData=circuit;
    // Swapping in a fresh <canvas> guarantees recovery when Chromium cannot restore a lost WebGL2 context (e.g. after WebView2 Park/Wake)
    // and guarantees a working 2D fallback (a canvas that once owned a webgl2 context can never obtain a 2d context).
    const replaceCanvas=()=>{
      if(!c.parentNode)return false;
      const fresh=document.createElement('canvas');
      fresh.className=c.className;fresh.setAttribute('aria-hidden','true');
      if(c.dataset.on)fresh.dataset.on=c.dataset.on;
      c.parentNode.replaceChild(fresh,c);
      c=fresh;
      if(item)item.canvas=fresh;
      return true;
    };
    const fallback=orb2d(()=>c,own);
    const item={every:33,orb:true,stop(){gpu?.stop();gpu=null;mode='pending';waitTries=0;},live:()=>!!gpu?.live,draw(dt){
      if(!c.isConnected){gpu?.stop();gpu=null;return false;}
      if(idle()){gpu?.stop();return false;}
      if(mode==='pending'){
        try{
          let ctx=null;try{ctx=c.getContext('webgl2',GLATTR);}catch(_){}
          // If the canvas is still holding a lost WebGL2 context from a prior Park/Wake, swap to a clean canvas right away in the real DOM.
          if(ctx&&ctx.isContextLost()&&replaceCanvas()){ctx=null;}
          gpu=James(c,{count,circuit:laneData||circuit,hues});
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
            try{gpu=James(c,{count,circuit:laneData||circuit,hues});mode=gpu.start()?'gpu':'2d';}
            catch(_){gpu=null;replaceCanvas();mode='2d';}
          }
          else return false;
        }
      }
      if(mode==='2d')return fallback.draw(dt);
      if(!gpu)return false;
      if(!gpu.live&&!gpu.start()){
        if(replaceCanvas()){
          try{gpu=James(c,{count,circuit:laneData||circuit,hues});if(!gpu.start()){gpu=null;replaceCanvas();mode='2d';return fallback.draw(dt);}}
          catch(_){gpu=null;replaceCanvas();mode='2d';return fallback.draw(dt);}
        }else return false;
      }
      const feel=own?c.dataset.on?'talking':'listening':mood,s=Math.min(1,dt/1000),want=moods[feel]||moods.off,ease=Math.min(1,s*4);
      if(feel!==feelWas){gpu.kick();feelWas=feel;}
      now=mix(now,want,ease);grey+=((feel==='muted'||feel==='failed'?1:0)-grey)*ease;clock+=s;
      if(circuit){
        phaseAge+=s;
        if(phaseAge>=MORPH[phaseIdx][1]){
          phaseAge=0;phaseIdx=(phaseIdx+1)%MORPH.length;gpu.kick();
          // Swap lanes only while the particles are still on the sphere: the flight to the new track is clean, with no pop.
          if(MORPH[phaseIdx][0]===1){
            const id=nextMorphTrack();
            if(id&&id!==laneId){const data=laneFor(id,count);if(data&&data.x){laneId=id;laneData=data;gpu.setLane?.(data);}}
          }
        }
      }
      // Restore full smooth 3D orb rotation and automatic circuit morph even when Windows desktop animations
      // (prefers-reduced-motion) are toggled off for sim-racing FPS (P105-02, P105-26, P107-04). Voice orbs (!circuit) remain rotating spheres.
      const target=circuit?MORPH[phaseIdx][0]:0;
      const f=Math.max(0,Math.min(1,gpu.at.form+Math.sign(target-gpu.at.form)*Math.min(s/2.2,Math.abs(target-gpu.at.form))));
      const e=f*f*(3-2*f);
      gpu.at.form=f;gpu.at.dist=3.5-e*.95;gpu.at.focus=2.65-e*.45;gpu.at.tilt=.28+e*.2;
      gpu.at.turn+=s*(now[0]+e*Math.max(0,.16-now[0])); // morphed: turn floor of 0.16 rad/s (Math.max(now[0],0.16) at full form) so the track keeps its graceful continuous 3D orbital rotation instead of going static at calm idle
      gpu.at.level=Math.min(1,now[1]/.12);gpu.at.grey=grey;gpu.at.strong=.75+.65*now[2];
      gpu.at.grain=.55+.45*Math.min(1,now[1]/.12);gpu.step(s);return gpu.draw(); // calm at idle, full grain only as talking energy rises
    }};
    return item;
  }

  function halt(){
    looping=false;
    if(raf){cancelAnimationFrame(raf);raf=0;}
    for(const a of things)a.stop?.();
  }
  function kick(){
    if(idle()||looping)return;
    looping=true;last=0;raf=requestAnimationFrame(frame);
  }
  function frame(at){
    if(idle()){halt();return;}
    raf=requestAnimationFrame(frame);
    if(at-last<16)return;last=at;
    for(const a of things){
      // Only garbage-collect a canvas after it has mounted at least once (avoids dropping async voice cards built before attachment).
      if(a.canvas.isConnected)a.seen=true;
      else if(a.seen){a.stop?.();things.delete(a);continue;}
      else continue;
      // Keep the 3D orbs fluid even when Windows desktop animations are toggled off; background dot field stays quiet under reduced motion.
      const due=a.orb?a.every:(still.matches?1e9:a.every);
      if(a.at&&at-a.at<due&&!a.stale(a.canvas))continue;
      if(!a.canvas.clientWidth)continue;
      const drew=a.draw(Math.min(200,at-(a.at||at)));
      if(drew!==false){a.at=at;a.mood=mood;a.on=a.canvas.dataset.on;}
    }
  }
  function rest(on){hidden=!!on;if(idle())halt();else kick();}
  if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>rest(document.hidden));
  if(typeof document!=='undefined'&&document.hidden)rest(true);else kick();
  const add=(c,made)=>{made.canvas=c;made.seen=!!c.isConnected;made.stale=x=>Math.abs(x.width/Math.min(2,devicePixelRatio||1)-x.clientWidth)>1||made.orb&&(made.mood!==mood||made.on!==x.dataset.on);things.add(made);return c;};
  const canvas=name=>{const c=document.createElement('canvas');c.className=name;c.setAttribute('aria-hidden','true');return c;};
  return {field:()=>{const c=canvas('field');return add(c,field(c));},orb:own=>{const c=canvas('orb');return add(c,orb(c,own));},feel:(m,d)=>{mood=m;driving=!!d;if(idle())halt();else kick();},
    // Active track morphs repeat that circuit; null (or an unknown name) cycles every supported circuit, Nordschleife first.
    setTrack:name=>{activeTrack=name==null||name===''?null:resolveTrack(name);return activeTrack;},
    track:()=>activeTrack,
    rest,state:()=>({hidden,driving,looping,gpu:[...things].some(a=>a.live?.())})};
})();
