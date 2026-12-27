'use strict';
// The home page: the circuit and the corner James is talking about, the radio recordings, the film, the crew chief and the reviews.
// Shared chrome, language and persona live in site.js, which runs first and fires xenith:applied whenever either changes.
const $id=id=>document.getElementById(id),ERR='wrong-note';
const small=matchMedia('(max-width:680px)'),still=matchMedia('(prefers-reduced-motion:reduce)');
// The app's own pictures and films were taken in both themes; the page shows the ones that match it.
const night=()=>document.documentElement.dataset.theme==='dark';

// ---- the circuits, and the corner each answer is about. `at` is the corner's place in the survey, 0 to 1. ----
const PLACES={
  monza:{name:'Monza',at:836/1200},spa:{name:'Spa-Francorchamps',at:645/1200},suzuka:{name:'Suzuka',at:805/1200},
  laguna_seca:{name:'Laguna Seca',at:24/1200},bathurst:{name:'Mount Panorama, Bathurst',at:730/1200},nordschleife:{name:'Nürburgring Nordschleife',at:1394/2400},
  silverstone:{name:'Silverstone',at:251/1200},road_america:{name:'Road America',at:775/1200},interlagos:{name:'Interlagos',at:828/1200},
  red_bull_ring:{name:'Red Bull Ring',at:1192/1200},imola:{name:'Imola',at:421/1200},brands_hatch:{name:'Brands Hatch',at:244/1200},
};
// The surveys of these two run against the direction of travel, the same as in look.js.
const BACKWARDS={bathurst:1,laguna_seca:1};

// ---- the wheel's display. Speed and braking are the survey's own figures for the place the car has reached; while James talks it shows how loud his recording is at that moment. ----
const dash=(()=>{
  const c=$id('dash');if(!c)return null;
  const g=c.getContext('2d'),N=1200,laps={};
  let id='monza',from=0,voice=null;
  const lap=k=>laps[k]??=(()=>{
    const q=circuit.points(N,k),dir=BACKWARDS[k]?-1:1,t=[0],at=i=>((i%N)+N)%N;
    for(let i=0;i<N;i++){const a=at(dir*i),b=at(dir*(i+1));t.push(t[i]+Math.hypot(q.x[b]-q.x[a],q.z[b]-q.z[a])/Math.max(45,q.s[a]));}
    return {q,dir,t,top:Math.max(...q.s),low:Math.min(...q.s)};
  })();
  // Eleven seconds that arrive at the corner two thirds of the way through.
  const place=now=>{
    const L=lap(id),n=L.dir>0?PLACES[id].at*N:(1-PLACES[id].at)*N,step=L.t[N]/30,mid=L.t[Math.floor(((n%N)+N)%N)];
    let want=mid+((now-from)/1000-7)*step;want=((want%L.t[N])+L.t[N])%L.t[N];
    let a=0,b=N;while(b-a>1){const m=a+b>>1;if(L.t[m]<=want)a=m;else b=m;}
    return {L,i:L.dir>0?a%N:(N-a)%N};
  };
  function size(){const r=Math.min(3,devicePixelRatio||1),w=Math.round(c.clientWidth*r),h=Math.round(c.clientHeight*r);if(w&&(c.width!==w||c.height!==h)){c.width=w;c.height=h;}return w>0;}
  const text=(t,x,y,px,color,align='left')=>{g.font=`600 ${px}px Inter,"Segoe UI",sans-serif`;g.fillStyle=color;g.textAlign=align;g.textBaseline='alphabetic';g.fillText(t,x,y);};
  const bar=(x,y,w,h,f,color)=>{g.fillStyle='#ffffff1f';g.beginPath();g.roundRect(x,y,w,h,h/2);g.fill();if(f>.02){g.fillStyle=color;g.beginPath();g.roundRect(x,y,Math.max(h,w*f),h,h/2);g.fill();}};
  function draw(now){
    if(!size())return null;
    const W=c.width,H=c.height,led=(f,color)=>{for(let i=0;i<12;i++){if(i>=f*12)break;const x=W*(.0502+i*.0818);g.fillStyle=color(i);g.shadowColor=color(i);g.shadowBlur=W*.03;g.beginPath();g.roundRect(x-W*.029,H*.059,W*.058,H*.046,W*.008);g.fill();}g.shadowBlur=0;};
    g.clearRect(0,0,W,H);const top=H*.195,h=H-top,pad=W*.06;
    if(voice){
      const {levels,clip}=voice,n=Math.floor(clip.currentTime*12),bars=21,w=(W-pad*2)/bars;
      text(NAMES[personaPref].engineer.toUpperCase(),pad,top+h*.27,h*.155,'#ffffff');g.fillStyle='#ffb38a';g.beginPath();g.arc(W-pad-h*.05,top+h*.215,h*.05,0,7);g.fill();
      for(let i=0;i<bars;i++){const v=parseInt(levels[n-(bars-1-i)]||'0',36)/35,b=Math.max(h*.035,v*h*.5);g.fillStyle=i>bars-4?'#ffb38a':'#a98bf5';g.beginPath();g.roundRect(pad+i*w+w*.2,top+h*.62-b/2,w*.6,b,w*.3);g.fill();}
      led(parseInt(levels[n]||'0',36)/35,()=>'#a98bf5');return null;
    }
    const {L,i}=place(now),v=L.q.s[i],b=Math.min(1,L.q.b[i]),f=(v-L.low)/(L.top-L.low),gear=Math.max(1,Math.min(6,Math.ceil(.35+f*5.65))),rev=Math.min(1,.35+.65*((.35+f*5.65)%1||1));
    text(String(gear),W*.5,top+h*.62,h*.6,'#ffffff','center');
    text(String(Math.round(v)),pad,top+h*.4,h*.25,'#ffffff');text('km/h',pad,top+h*.58,h*.12,'#ffffffa6');
    bar(pad,top+h*.79,W*.5-pad*1.5,h*.085,b,'#ff9d6c');bar(W*.5+pad*.5,top+h*.79,W*.5-pad*1.5,h*.085,b>.03?0:Math.min(1,.35+f),'#8f63f4');
    // Where on the lap it is, as the circuit itself.
    const P=L.map??=(()=>{let {x,z}=L.q;const wide=a=>Math.max(...a)-Math.min(...a);if(wide(z)>wide(x))[x,z]=[z,x.map(v=>-v)];return {x,z,x0:Math.min(...x),z0:Math.min(...z),w:wide(x),h:wide(z)};})(),k=Math.min(W*.27/P.w,h*.52/P.h),ox=W-pad-W*.135-P.w*k/2,oy=top+h*.38-P.h*k/2,X=j=>ox+(P.x[j]-P.x0)*k,Y=j=>oy+(P.z[j]-P.z0)*k;
    g.strokeStyle='#ffffff8c';g.lineWidth=Math.max(1,W*.008);g.lineJoin='round';g.beginPath();for(let j=0;j<N;j+=6)g.lineTo(X(j),Y(j));g.closePath();g.stroke();
    g.fillStyle='#ffb38a';g.beginPath();g.arc(X(i),Y(i),W*.017,0,7);g.fill();
    led(b>.03?.2:rev,j=>j<6?'#8f63f4':j<10?'#ffb38a':'#ffffff');
    return i/N;
  }
  document.fonts?.ready.then(()=>draw(performance.now()));
  return {draw,go(k){id=k;from=performance.now();},speak(v){voice=v;draw(performance.now());}};
})();
const hero=(()=>{
  const said=$id('said'),where=$id('where'),pin=$id('pin'),car=$id('car'),stage=$id('james');
  if(!said||!stage)return null;
  let shown='monza',talking=false,swap=0,frameAt=0;
  const line=(key,cls)=>{const p=document.createElement('p');p.textContent=tr(key);p.dataset.i18n=key;if(cls)p.className=cls;return p;};
  function write(){
    if(talking)said.replaceChildren(line('heroYouFuel','you'),line('heroSaidFuel'));
    else said.replaceChildren(line('heroYouIdle','you'),line('adv_'+shown));
    where.textContent=talking?'':PLACES[shown].name;pin.querySelector('b').textContent=tr('pin_'+shown);
  }
  const turn=()=>{said.classList.add('turning');clearTimeout(swap);swap=setTimeout(()=>{write();said.classList.remove('turning');},360);};
  // The words change while the next circuit is forming, so the answer on screen always belongs to the circuit beside it.
  function watch(f){
    const at=dash?.draw(performance.now());
    if(talking||!PLACES[f.id]){pin.classList.remove('on');car?.classList.remove('on');return;}
    if(f.forming&&f.id!==shown&&f.form>.2){shown=f.id;dash?.go(shown);turn();}
    const on=f.forming&&f.form>.96&&f.id===shown;
    if(car&&at!=null&&!still.matches){car.hidden=false;car.classList.toggle('on',on);if(on){const p=f.spot(at);if(p)car.style.transform=`translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`;}}
    pin.hidden=false;pin.classList.toggle('on',on);
    if(on||f.form>.8){const p=f.spot(PLACES[f.id].at);if(p)pin.style.transform=`translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`;}
  }
  if(typeof look!=='undefined'){
    $id('hero').prepend(look.field());
    stage.prepend(look.orb(null,{ids:Object.keys(PLACES),plan:[[0,4.4],[1,12]],soon:2.6,hold:()=>talking,watch}));
    look.feel('off',false);
    // Nothing is drawn while the hero is off the screen.
    let near=true;new IntersectionObserver(e=>{near=e.at(-1).isIntersecting;look.rest(!near||document.hidden);}).observe($id('hero'));
    document.addEventListener('visibilitychange',()=>look.rest(!near||document.hidden));
  }
  document.addEventListener('xenith:applied',write);write();
  return {talk(on){if(on===talking)return;talking=on;pin.classList.remove('on');car?.classList.remove('on');if(typeof look!=='undefined')look.feel(on?'talking':'off',false);turn();}};
})();

// ---- James's own recorded voice. One player, three places to press it: the button on the wheel, "Hear James" and the race card. Real recordings only. ----
(()=>{
  const clip=$id('clip'),hear=$id('hear'),ptt=$id('ptt'),listen=$id('listen'),brief=$id('fuel-short'),whole=$id('fuel-full');if(!clip||!hear)return;
  const src=()=>{
    const f=personaPref==='female'?'jamie':'james';
    if(f==='james'&&langPref==='en')return 'assets/james-fuel.wav?v=ripple1';
    return langPref==='en'?`assets/${f}-fuel.mp3`:langPref==='es'?`assets/${f}-es.mp3`:`assets/hero/${f}-${langPref}.mp3`;
  };
  let from=null,take=0;
  const paint=()=>{
    const on=!!from;hear.setAttribute('aria-pressed',on);hear.textContent=tr(on?'stopLbl':'hearLbl');
    if(ptt){ptt.setAttribute('aria-pressed',on);ptt.title=tr(on?'stopLbl':'hearLbl');ptt.setAttribute('aria-label',ptt.title);}
    // The card carries the short of it, and every word while he is saying them.
    if(brief&&whole){brief.hidden=from===listen&&on;whole.hidden=!brief.hidden;}
    if(listen){listen.setAttribute('aria-pressed',on);listen.querySelector('span').textContent=tr(on?'stopLbl':'wkPlay');listen.closest('.call').classList.toggle('playing',on);}
  };
  const fail=btn=>{let n=btn.parentElement.querySelector('.'+ERR);if(!n){n=document.createElement('p');n.className=ERR;n.setAttribute('role','alert');btn.after(n);}n.textContent=tr('heroErrLoad');};
  const quiet=()=>{take++;from=null;paint();dash?.speak(null);hero?.talk(false);};
  async function press(btn){
    if(from){clip.pause();clip.currentTime=0;quiet();return;}
    document.querySelectorAll('.'+ERR).forEach(n=>n.remove());
    document.dispatchEvent(new Event('xenith:engineer-play'));
    const id=++take;
    from=btn;clip.src=src();paint();dash?.speak({clip,levels:typeof LEVELS==='undefined'?'':LEVELS[`${personaPref==='female'?'jamie':'james'}-${langPref}`]||''});if(btn!==listen)hero?.talk(true);
    try{await clip.play();}catch(e){if(id!==take||e.name==='AbortError')return;quiet();fail(btn===ptt?hear:btn);}
  }
  hear.onclick=()=>press(hear);if(ptt)ptt.onclick=()=>press(ptt);if(listen)listen.onclick=()=>press(listen);
  clip.addEventListener('ended',quiet);
  document.addEventListener('xenith:spotter-play',()=>{if(from){clip.pause();quiet();}});
  document.addEventListener('xenith:applied',()=>{if(from){clip.pause();quiet();}else paint();});paint();
})();

// ---- The pictures beside the answers start when they are first seen, rest while they are not, and hold a finished frame when animations are off. ----
(()=>{
  const all=[...document.querySelectorAll('.shows')];if(!all.length)return;
  const hold=v=>{v.classList.add('seen');v.pauseAnimations?.();v.setCurrentTime?.(4.2);};
  if(still.matches){all.forEach(hold);return;}
  const io=new IntersectionObserver(e=>{for(const x of e){if(x.isIntersecting){x.target.classList.add('seen');x.target.unpauseAnimations?.();}else x.target.pauseAnimations?.();}},{threshold:.35});
  for(const v of all){v.pauseAnimations?.();io.observe(v);}
})();

// ---- The film, in four parts. Each part has its own picture and its own clip, so a press changes the screen at once. ----
(()=>{
  const film=$id('film'),poster=$id('still'),reel=$id('reel'),run=$id('run'),now=$id('part-now'),note=$id('film-note'),parts=[...document.querySelectorAll('#parts button')];
  if(!film||!parts.length)return;
  const calm=still.matches;
  let part='compare',near=false,chosen=false,stopped=false;
  const file=(p,ext)=>`assets/film/${night()?'dark/':''}${p}${small.matches?'-phone':''}.${ext}`;
  const words=()=>{now.textContent=parts.find(b=>b.dataset.at===part).querySelector('span').textContent;};
  const play=()=>film.play().catch(e=>{if(e.name==='NotAllowedError')stopped=true;});
  function show(p,go){
    part=p;for(const b of parts)b.setAttribute('aria-pressed',b.dataset.at===p);words();
    reel.classList.remove('rolling','cut');void reel.offsetWidth;reel.classList.add('cut');
    poster.src=file(p,'webp');run.style.transform='scaleX(0)';note.textContent=tr('lapsNote');note.classList.remove(ERR);
    film.src=file(p,'mp4');if(go)play();
  }
  film.addEventListener('timeupdate',()=>{if(film.currentTime>.05)reel.classList.add('rolling');run.style.transform=`scaleX(${film.duration?film.currentTime/film.duration:0})`;});
  film.addEventListener('error',()=>{if(!film.getAttribute('src'))return;reel.classList.remove('rolling');note.textContent=tr('filmErr');note.classList.add(ERR);});
  // On its own it plays through all four once. A part someone chose repeats until they choose another.
  film.addEventListener('ended',()=>{
    if(chosen){film.currentTime=0;play();return;}
    const i=parts.findIndex(b=>b.dataset.at===part);if(i<parts.length-1)show(parts[i+1].dataset.at,near);else stopped=true;
  });
  for(const b of parts)b.onclick=()=>{chosen=true;stopped=false;show(b.dataset.at,true);};
  film.onclick=()=>{
    // With animations off in Windows nothing has loaded yet, so the first press has to load the part as well as play it.
    if(!film.getAttribute('src')){chosen=true;show(part,true);return;}
    if(film.paused){stopped=false;play();}else{stopped=true;film.pause();}
  };
  small.addEventListener('change',()=>show(part,near&&!stopped&&!calm));
  // The other theme's film carries on from the same moment.
  document.addEventListener('xenith:theme',()=>{
    if(!film.getAttribute('src')){poster.src=file(part,'webp');return;}
    const at=film.currentTime;show(part,near&&!stopped&&(chosen||!calm));film.addEventListener('loadedmetadata',()=>{film.currentTime=at;},{once:true});
  });
  new IntersectionObserver(e=>{
    near=e.at(-1).isIntersecting;
    if(!near)film.pause();else if(!stopped&&(chosen||!calm)){if(!film.getAttribute('src'))show(part,true);else play();}
  },{threshold:.5}).observe(reel);
  poster.src=file(part,'webp');document.addEventListener('xenith:applied',()=>{words();if(!note.classList.contains(ERR))note.textContent=tr('lapsNote');});words();
})();

// ---- Crew chief: real recorded calls in the chosen language. ----
(()=>{
  const said=$id('meet-said'),clip=$id('meet-clip'),btns=[...document.querySelectorAll('[data-line]')];if(!btns.length||!clip)return;
  const WORDS={left:'meetLblLeft',clear:'meetLblClear',green:'meetLblGreen',radio:'meetQuoteRadio'};
  let last=null,failed=false,take=0;
  // The picture beside the lines: a pressed call plays out in it. Left alone it shows a car coming alongside and dropping back, without a sound.
  const scene=$id('spotter'),heard=$id('heard');let act='',next=0,seen=false,ours=0;
  const put=k=>{if(!scene)return;act=k;scene.dataset.now=k;heard.textContent=k?tr(WORDS[k]):'';};
  const idle=()=>{clearTimeout(next);if(!scene||still.matches||!seen||document.hidden)return;next=setTimeout(()=>{put(act==='left'?'clear':act?'':'left');idle();},act==='left'?3400:act?2600:1500);};
  if(scene){
    new IntersectionObserver(e=>{seen=e.at(-1).isIntersecting;scene.classList.toggle('still',!seen);if(!ours)idle();},{threshold:.3}).observe(scene);
    document.addEventListener('visibilitychange',()=>{if(!ours)idle();});if(still.matches)put('left');
  }
  const play=k=>{clearTimeout(next);clearTimeout(ours);ours=1;put(k);};
  const settle=()=>{if(!scene)return;clearTimeout(ours);ours=setTimeout(()=>{ours=0;idle();},2600);};
  const release=()=>{take++;for(const b of btns)b.setAttribute('aria-pressed','false');settle();};
  const write=()=>{
    if(!last)return;said.classList.toggle('bad',failed);
    if(failed){said.textContent=tr('meetErr');return;}
    const b=document.createElement('b');b.textContent=NAMES[personaPref].chief;said.replaceChildren(b,document.createTextNode(`: “${tr(WORDS[last])}”`));
  };
  const fail=()=>{failed=true;release();write();};
  for(const b of btns)b.onclick=()=>{
    document.dispatchEvent(new Event('xenith:spotter-play'));
    const id=++take;
    failed=false;last=b.dataset.clip;for(const x of btns)x.setAttribute('aria-pressed',x===b);
    write();play(last);
    const suffix=personaPref==='male'&&langPref==='en'?'?v=ripple1':'';
    clip.src=`assets/spotter/${personaPref==='female'?'pauline':'paul'}-${langPref}-${last}.wav${suffix}`;
    clip.play().catch(e=>{if(id===take&&e.name!=='AbortError')fail();});
  };
  clip.addEventListener('ended',release);
  document.addEventListener('xenith:engineer-play',()=>{if(last){clip.pause();release();}});
  document.addEventListener('xenith:applied',()=>{if(act)put(act);if(last){clip.pause();release();write();}});
})();

// ---- The three screens of the app, and a picture on its own. The whole picture first, then real size where it was touched. On a phone it opens at real size, from its first corner, because the whole window would be too small to read. ----
(()=>{
  const tabs=[...document.querySelectorAll('[role=tab]')],shot=$id('shot'),shown=$id('shown');if(!tabs.length||!shot)return;
  const picture=shot.querySelector('img'),narrow=shot.querySelector('source'),file=t=>night()?t.dataset.src.replace('.webp','-dark.webp'):t.dataset.src,small=t=>file(t).replace('.webp','-phone.webp'),active=()=>tabs.find(t=>t.getAttribute('aria-selected')==='true');
  const show=t=>{
    for(const x of tabs){x.setAttribute('aria-selected',x===t);x.tabIndex=x===t?0:-1;}
    shot.setAttribute('aria-labelledby',t.id);if(!picture.src.endsWith(file(t))){narrow.srcset=small(t);picture.src=file(t);}picture.alt=t.dataset.alt;shown.textContent=t.querySelector('span').textContent;
  };
  tabs.forEach((t,i)=>{
    t.onclick=()=>show(t);
    t.onkeydown=e=>{const side=document.documentElement.dir==='rtl'?-1:1,by={ArrowDown:1,ArrowRight:side,ArrowUp:-1,ArrowLeft:-side}[e.key];if(!by)return;e.preventDefault();const to=tabs[(i+by+tabs.length)%tabs.length];show(to);to.focus();};
  });
  document.addEventListener('xenith:applied',()=>show(active()));document.addEventListener('xenith:theme',()=>show(active()));show(active());
  addEventListener('load',()=>tabs.forEach(t=>{new Image().src=innerWidth>680?file(t):small(t);}));
  const viewer=$id('viewer'),pan=$id('pan'),big=$id('vimg'),real=$id('vsize'),open=$id('open');if(!viewer)return;
  const sized=(on,x=.5,y=.5)=>{pan.classList.toggle('real',on);real.setAttribute('aria-pressed',on);pan.scrollLeft=pan.scrollWidth*x-pan.clientWidth/2;pan.scrollTop=pan.scrollHeight*y-pan.clientHeight/2;};
  open.onclick=()=>{const t=active();big.src=file(t);big.alt=t.dataset.alt;$id('vname').textContent=t.querySelector('b').textContent;document.body.style.overflow='hidden';viewer.showModal();sized(innerWidth<900,0,0);};
  real.onclick=()=>sized(!pan.classList.contains('real'));
  big.onclick=e=>{const r=big.getBoundingClientRect();sized(!pan.classList.contains('real'),(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);};
  $id('vclose').onclick=()=>viewer.close();
  viewer.addEventListener('close',()=>{document.body.style.overflow='';open.focus();});
})();

// ---- Reviews. Only approved ones from real drivers; with none, an invitation. Never invented stars, counts or people. ----
(()=>{
  const wrap=$id('reviews-list'),note=$id('reviews-note');if(!wrap)return;
  let list=[];
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
  function render(){
    wrap.replaceChildren();note.hidden=!list.length;
    if(!list.length){
      const card=el('div','review-empty'),say=el('div'),go=el('p','go'),a=el('a','pill quiet',tr('reviewCta'));a.href='account.html#review';
      say.append(el('h3',null,tr('beFirstH')),el('p',null,tr('beFirstP')));go.append(a);card.append(say,go);wrap.append(card);return;
    }
    const row=el('div','reviews-row');
    for(const r of list){
      const card=el('article','review-card');
      if(r.rating!=null&&r.rating!==''){const n=Math.max(0,Math.min(5,Math.round(Number(r.rating)||0))),s=el('p','review-stars','★'.repeat(n)+'☆'.repeat(5-n));s.setAttribute('role','img');s.setAttribute('aria-label',`${n}/5`);card.append(s);}
      const meta=el('p','review-meta');meta.append(el('b',null,r.author));if(r.tag)meta.append(el('span','review-tag',r.tag));
      card.append(el('p','review-text',r.text),meta);row.append(card);
    }
    wrap.append(row);
  }
  document.addEventListener('xenith:applied',render);render();
  fetch('https://xenith-radio-beta.azurewebsites.net/v1/reviews',{headers:{Accept:'application/json'}}).then(r=>{if(!r.ok)throw new Error();return r.json();}).then(d=>{
    const all=Array.isArray(d)?d:Array.isArray(d?.reviews)?d.reviews:Array.isArray(d?.items)?d.items:[];
    list=all.filter(r=>r&&(r.text||r.body||r.comment)).map(r=>({rating:r.rating??r.stars??r.score??null,author:String(r.author||r.name||r.driver||'Xenith Radio driver'),tag:[r.sim,r.car].filter(Boolean).join(' · ')||String(r.tag||''),text:String(r.text||r.body||r.comment)}));render();
  }).catch(()=>{});
})();
