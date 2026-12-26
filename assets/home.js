'use strict';
// The home page: the circuit and the corner James is talking about, the radio recordings, the film, the crew chief and the reviews.
// Shared chrome, language and persona live in site.js, which runs first and fires xenith:applied whenever either changes.
const $id=id=>document.getElementById(id),ERR='wrong-note';
const small=matchMedia('(max-width:680px)');

// ---- the circuits, and the corner each answer is about. `at` is the corner's place in the survey, 0 to 1. ----
const PLACES={
  monza:{name:'Monza',at:836/1200},spa:{name:'Spa-Francorchamps',at:645/1200},suzuka:{name:'Suzuka',at:805/1200},
  laguna_seca:{name:'Laguna Seca',at:24/1200},bathurst:{name:'Mount Panorama, Bathurst',at:730/1200},nordschleife:{name:'Nürburgring Nordschleife',at:1394/2400},
  silverstone:{name:'Silverstone',at:251/1200},road_america:{name:'Road America',at:775/1200},interlagos:{name:'Interlagos',at:828/1200},
  red_bull_ring:{name:'Red Bull Ring',at:1192/1200},imola:{name:'Imola',at:421/1200},brands_hatch:{name:'Brands Hatch',at:244/1200},
};
const hero=(()=>{
  const said=$id('said'),where=$id('where'),pin=$id('pin'),stage=$id('james');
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
    if(talking||!PLACES[f.id]){pin.classList.remove('on');return;}
    if(f.forming&&f.id!==shown&&f.form>.2){shown=f.id;turn();}
    const on=f.forming&&f.form>.96&&f.id===shown;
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
  return {talk(on){if(on===talking)return;talking=on;pin.classList.remove('on');if(typeof look!=='undefined')look.feel(on?'talking':'off',false);turn();}};
})();

// ---- James's own recorded voice. One player, two places to press it. Real recordings only. ----
(()=>{
  const clip=$id('clip'),hear=$id('hear'),listen=$id('listen');if(!clip||!hear)return;
  const src=()=>{
    const f=personaPref==='female'?'jamie':'james';
    return langPref==='en'?`assets/${f}-fuel.mp3`:langPref==='es'?`assets/${f}-es.mp3`:`assets/hero/${f}-${langPref}.mp3`;
  };
  let from=null;
  const paint=()=>{
    const on=!!from;hear.setAttribute('aria-pressed',on);hear.textContent=tr(on?'stopLbl':'hearLbl');
    if(listen){listen.setAttribute('aria-pressed',on);listen.querySelector('span').textContent=tr(on?'stopLbl':'wkPlay');listen.closest('.call').classList.toggle('playing',on);}
  };
  const fail=btn=>{let n=btn.parentElement.querySelector('.'+ERR);if(!n){n=document.createElement('p');n.className=ERR;n.setAttribute('role','alert');btn.after(n);}n.textContent=tr('heroErrLoad');};
  const quiet=()=>{from=null;paint();hero?.talk(false);};
  async function press(btn){
    if(from){clip.pause();clip.currentTime=0;quiet();return;}
    document.querySelectorAll('.'+ERR).forEach(n=>n.remove());
    from=btn;clip.src=src();paint();if(btn===hear)hero?.talk(true);
    try{await clip.play();}catch(e){if(e.name==='AbortError')return;quiet();fail(btn);}
  }
  hear.onclick=()=>press(hear);if(listen)listen.onclick=()=>press(listen);
  clip.addEventListener('ended',quiet);
  document.addEventListener('xenith:applied',()=>{if(from){clip.pause();quiet();}else paint();});paint();
})();

// ---- The film, in four parts. Each part has its own picture and its own clip, so a press changes the screen at once. ----
(()=>{
  const film=$id('film'),still=$id('still'),reel=$id('reel'),run=$id('run'),now=$id('part-now'),note=$id('film-note'),parts=[...document.querySelectorAll('#parts button')];
  if(!film||!parts.length)return;
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let part='compare',near=false,chosen=false,stopped=false;
  const file=(p,ext)=>`assets/film/${p}${small.matches?'-phone':''}.${ext}`;
  const words=()=>{now.textContent=parts.find(b=>b.dataset.at===part).querySelector('span').textContent;};
  const play=()=>film.play().catch(e=>{if(e.name==='NotAllowedError')stopped=true;});
  function show(p,go){
    part=p;for(const b of parts)b.setAttribute('aria-pressed',b.dataset.at===p);words();
    reel.classList.remove('rolling','cut');void reel.offsetWidth;reel.classList.add('cut');
    still.src=file(p,'webp');run.style.transform='scaleX(0)';note.textContent=tr('lapsNote');note.classList.remove(ERR);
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
  new IntersectionObserver(e=>{
    near=e.at(-1).isIntersecting;
    if(!near)film.pause();else if(!stopped&&(chosen||!calm)){if(!film.getAttribute('src'))show(part,true);else play();}
  },{threshold:.5}).observe(reel);
  still.src=file(part,'webp');document.addEventListener('xenith:applied',()=>{words();if(!note.classList.contains(ERR))note.textContent=tr('lapsNote');});words();
})();

// ---- Crew chief: real recorded calls in the chosen language, with the road showing what each one means. ----
(()=>{
  const said=$id('meet-said'),clip=$id('meet-clip'),road=$id('road'),btns=[...document.querySelectorAll('[data-line]')];if(!btns.length||!clip)return;
  const WORDS={left:'meetLblLeft',clear:'meetLblClear',green:'meetLblGreen',radio:'meetQuoteRadio'};
  let last=null,failed=false;
  const release=()=>{for(const b of btns)b.setAttribute('aria-pressed','false');if(road.dataset.call==='radio'||road.dataset.call==='green')delete road.dataset.call;};
  const write=()=>{
    if(!last)return;said.classList.toggle('bad',failed);
    if(failed){said.textContent=tr('meetErr');return;}
    const b=document.createElement('b');b.textContent=NAMES[personaPref].chief;said.replaceChildren(b,document.createTextNode(`: “${tr(WORDS[last])}”`));
  };
  const fail=()=>{failed=true;release();write();};
  for(const b of btns)b.onclick=()=>{
    failed=false;last=b.dataset.clip;for(const x of btns)x.setAttribute('aria-pressed',x===b);
    delete road.dataset.call;void road.getBoundingClientRect();road.dataset.call=last;write();
    clip.src=`assets/spotter/${personaPref==='female'?'pauline':'paul'}-${langPref}-${last}.wav`;
    clip.play().catch(e=>{if(e.name!=='AbortError')fail();});
  };
  clip.addEventListener('ended',release);
  document.addEventListener('xenith:applied',()=>{if(last){clip.pause();release();write();}});
})();

// ---- The three screens of the app, and a picture on its own. It opens at real size on a phone, where the whole window would be too small to read. ----
(()=>{
  const tabs=[...document.querySelectorAll('[role=tab]')],shot=$id('shot'),shown=$id('shown');if(!tabs.length||!shot)return;
  const picture=shot.querySelector('img'),active=()=>tabs.find(t=>t.getAttribute('aria-selected')==='true');
  const show=t=>{
    for(const x of tabs){x.setAttribute('aria-selected',x===t);x.tabIndex=x===t?0:-1;}
    shot.setAttribute('aria-labelledby',t.id);if(!picture.src.endsWith(t.dataset.src))picture.src=t.dataset.src;picture.alt=t.dataset.alt;shown.textContent=t.querySelector('span').textContent;
  };
  tabs.forEach((t,i)=>{
    t.onclick=()=>show(t);
    t.onkeydown=e=>{const side=document.documentElement.dir==='rtl'?-1:1,by={ArrowDown:1,ArrowRight:side,ArrowUp:-1,ArrowLeft:-side}[e.key];if(!by)return;e.preventDefault();const to=tabs[(i+by+tabs.length)%tabs.length];show(to);to.focus();};
  });
  document.addEventListener('xenith:applied',()=>show(active()));show(active());
  addEventListener('load',()=>tabs.forEach(t=>{new Image().src=t.dataset.src;}));
  const viewer=$id('viewer'),pan=$id('pan'),big=$id('vimg'),real=$id('vsize'),open=$id('open');if(!viewer)return;
  const sized=(on,x=.5,y=.5)=>{pan.classList.toggle('real',on);real.setAttribute('aria-pressed',on);pan.scrollLeft=pan.scrollWidth*x-pan.clientWidth/2;pan.scrollTop=pan.scrollHeight*y-pan.clientHeight/2;};
  open.onclick=()=>{const t=active();big.src=t.dataset.src;big.alt=t.dataset.alt;$id('vname').textContent=t.querySelector('b').textContent;document.body.style.overflow='hidden';viewer.showModal();sized(innerWidth<900,.25,.6);};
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
