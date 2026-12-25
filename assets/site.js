'use strict';
// Index hero look, guarded so this shared script is safe on every page.
if(typeof look!=='undefined'){
  const heroEl=document.getElementById('hero'),jamesEl=document.getElementById('james');
  if(heroEl&&jamesEl){heroEl.prepend(look.field());jamesEl.append(look.orb());look.feel('off',false);}
}

// Shared chrome (W60): 11-language selector and James & Paul / Jamie & Pauline persona toggles,
// persisted in localStorage across pages, plus the discreet cookie-consent banner (essential
// storage only, no ad trackers), re-openable from Cookie Settings in the footer.
// Female mode switches EVERY engineer/crew-chief name and pronoun (him/his/he/himself -> her/her/she/herself)
// in text nodes and attributes; male mode restores the canonical text exactly (snapshot-based, below).
const LANGS=['en','es','pt','fr','de','ja','ko','zh','ar','hi','tr'];
const NAMES={male:{engineer:'James',chief:'Paul'},female:{engineer:'Jamie',chief:'Pauline'}};
// Full 11-language dictionary lives in assets/i18n.js, loaded before this script
// on every page that uses it. Fall back to an empty map so this file stays safe alone.
const I18N=(typeof window!=='undefined'&&window.I18N)||globalThis.I18N||{};
let langPref='en',personaPref='male',reviewsCache=null,cookieBanner=null,cookieEls=null,lastMeetClip=null;
try{
  const l=localStorage.getItem('xenith_lang');if(LANGS.includes(l))langPref=l;
  const p=localStorage.getItem('xenith_persona');if(p==='female'||p==='male')personaPref=p;
}catch{}

// Canonical stored copy is masculine (James/Paul/him/his/he/himself, as in the HTML).
// Female rendering is derived from that canonical copy; male rendering restores it verbatim,
// so toggling back is exact. Externally rewritten nodes (account/try renders, tab copies) are
// re-canonicalised through maleText() when their content no longer matches either rendering.
function femText(s){
  return s
    .replace(/\bJames\b(['’]s)?/g,(m,p)=>'Jamie'+(p||''))
    .replace(/\bPaul\b(['’]s)?/g,(m,p)=>'Pauline'+(p||''))
    .replace(/\bHimself\b/g,'Herself')
    .replace(/\bhimself\b/g,'herself')
    .replace(/\bHis\b/g,'Her')
    .replace(/\bhis\b/g,'her')
    .replace(/\bHim\b/g,'Her')
    .replace(/\bhim\b/g,'her')
    .replace(/\bHe\b/g,'She')
    .replace(/\bhe\b/g,'she');
}
const HER_FOLLOW_OBJ=new Set(['why','now','then','when','where','how','what','there','here','again','away','back','up','down','home','still','too','about','for','with','from','at','on','to','over','under','before','after','while','as','like','into','through','against','beside','near']);
function herWord(full,off,word){
  const rest=full.slice(off+word.length);
  const m=rest.match(/^[\s ]+([\p{L}]+)/u);
  const next=m?m[1].toLowerCase():'';
  const cap=word[0]==='H';
  if(!next||HER_FOLLOW_OBJ.has(next))return cap?'Him':'him';
  return cap?'His':'his';
}
function maleText(s){
  return s
    .replace(/\bJamie\b(['’]s)?/g,(m,p)=>'James'+(p||''))
    .replace(/\bPauline\b(['’]s)?/g,(m,p)=>'Paul'+(p||''))
    .replace(/\bHerself\b/g,'Himself')
    .replace(/\bherself\b/g,'himself')
    .replace(/\bHers\b/g,'His')
    .replace(/\bhers\b/g,'his')
    .replace(/\bShe\b/g,'He')
    .replace(/\bshe\b/g,'he')
    .replace(/\bHer\b/g,(m,off,full)=>herWord(full,off,m))
    .replace(/\bher\b/g,(m,off,full)=>herWord(full,off,m));
}
// Persona- and language-aware lookup. Female mode first tries a "<lang>F" override entry
// (hand-written where a language needs gendered grammar); otherwise the language entry (or
// English) is used with {engineer}/{chief} filled from the active persona. English pronoun
// placeholders {he}/{him}/{his}/{himself} (and capitalised forms) resolve per persona;
// non-English entries avoid them (gender-neutral or name-based phrasing, or an F override).
function i18nRaw(k,female){
  const d=I18N[k];if(!d)return null;
  if(female&&d[langPref+'F'])return d[langPref+'F'];
  return d[langPref]||d.en||null;
}
function fillI18n(s,female,isEn){
  const n=NAMES[female?'female':'male'];
  let out=s.split('{engineer}').join(n.engineer).split('{chief}').join(n.chief);
  if(isEn){
    const pro={he:female?'she':'he',He:female?'She':'He',him:female?'her':'him',Him:female?'Her':'Him',his:female?'her':'his',His:female?'Her':'His',himself:female?'herself':'himself',Himself:female?'Herself':'Himself'};
    out=out.replace(/\{(he|He|him|Him|his|His|himself|Himself)\}/g,(m,p)=>pro[p]);
  }
  return out;
}
const trCanon=k=>{const d=I18N[k];if(!d)return k;const raw=i18nRaw(k,false);if(raw==null)return k;return fillI18n(raw,false,langPref==='en'||!d[langPref]);};
const tr=k=>{const d=I18N[k];if(!d)return k;const female=personaPref==='female';const raw=i18nRaw(k,female);if(raw==null)return k;return fillI18n(raw,female,langPref==='en'||(!d[langPref]&&!(female&&d[langPref+'F'])));};
const textCanon=new WeakMap(),attrCanon=new WeakMap();
function canonFor(current,snap){
  if(snap!=null&&(current===snap||current===femText(snap)))return snap;
  return maleText(current);
}
function applyPersonaNames(){
  const female=personaPref==='female';
  const hasMark=s=>/James|Jamie|Pauline|Paul|\b[Hh]imself\b|\b[Hh]im\b|\b[Hh]is\b|\b[Hh]e\b|\b[Ss]he\b|\b[Hh]er\b|\b[Hh]ers\b/.test(s);
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode(n){
    if(!n.nodeValue.trim())return NodeFilter.FILTER_REJECT;
    const p=n.parentElement;
    if(!p||p.closest('script,style,.top-controls,[data-no-swap],select,textarea,option'))return NodeFilter.FILTER_REJECT;
    if(hasMark(n.nodeValue)||p.closest('[data-i18n]'))return NodeFilter.FILTER_ACCEPT;
    return NodeFilter.FILTER_REJECT;
  }});
  const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  for(const n of nodes){
    const host=n.parentElement&&n.parentElement.closest?n.parentElement.closest('[data-i18n]'):null;
    let next;
    if(host&&host.dataset.i18n&&host.childNodes.length===1){
      // Dictionary-hosted copy is already persona- and language-aware via tr()
      // (including female grammar overrides); never run legacy English pronoun
      // rewriting over it, which would corrupt non-English sentences.
      next=tr(host.dataset.i18n);
    }else{
      const canon=canonFor(n.nodeValue,textCanon.get(n));
      textCanon.set(n,canon);
      next=female?femText(canon):canon;
    }
    if(next!==n.nodeValue)n.nodeValue=next;
  }
  const ATTRS=['alt','title','aria-label','aria-description','placeholder','data-alt'];
  for(const el of document.querySelectorAll('*')){
    if(!el.closest||el.closest('script,style,.top-controls,[data-no-swap],select,textarea'))continue;
    const names=ATTRS.filter(a=>el.hasAttribute(a));
    if(el.tagName==='META'&&el.hasAttribute('content'))names.push('content');
    for(const a of names){
      const cur=el.getAttribute(a);
      if(!cur||!hasMark(cur))continue;
      let perEl=attrCanon.get(el);
      if(!perEl){perEl=new Map();attrCanon.set(el,perEl);}
      const canon=canonFor(cur,perEl.get(a));
      perEl.set(a,canon);
      const next=female?femText(canon):canon;
      if(next!==cur)el.setAttribute(a,next);
    }
  }
}
function heroClipFor(){
  const f=personaPref==='female';
  if(langPref==='en')return f?'assets/jamie-fuel.mp3':'assets/james-fuel.mp3';
  if(langPref==='es')return f?'assets/jamie-es.mp3':'assets/james-es.mp3';
  return `assets/hero/${f?'jamie':'james'}-${langPref}.mp3`;
}
const MEET_QUOTE_KEYS={left:'meetLblLeft',clear:'meetLblClear',green:'meetLblGreen',radio:'meetQuoteRadio'};
function heroLine(key,cls){
  const p=document.createElement('p');p.textContent=tr(key);p.dataset.i18n=key;if(cls)p.className=cls;return p;
}
function renderHeroIdle(){
  const saidEl=document.getElementById('said');if(!saidEl)return;
  saidEl.replaceChildren(heroLine('heroYouIdle','you'),heroLine('heroSaidIdle'));
}
function renderHeroFuel(){
  const saidEl=document.getElementById('said');if(!saidEl)return;
  saidEl.replaceChildren(heroLine('heroYouFuel','you'),heroLine('heroSaidFuel'),heroLine('heroSaidNote','from'));
}
function meetClipFor(kind){
  const base=personaPref==='female'?'pauline':'paul';
  const lg=LANGS.includes(langPref)?langPref:'en';
  return `assets/spotter/${base}-${lg}-${kind||'left'}.wav`;
}
function applyPrefs(){
  document.documentElement.lang=langPref==='en'?'en-AU':langPref;
  document.documentElement.dir=langPref==='ar'?'rtl':'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el=>{if(I18N[el.dataset.i18n])el.textContent=tr(el.dataset.i18n);});
  if(cookieEls){
    cookieEls.title.textContent=tr('cookieTitle');cookieEls.text1.textContent=tr('cookieText1');
    cookieEls.link.textContent=tr('cookieText2');cookieEls.accept.textContent=tr('cookieAccept');cookieEls.reject.textContent=tr('cookieReject');
  }
  applyPersonaNames();
  const sel=document.getElementById('lang-select');if(sel&&sel.value!==langPref)sel.value=langPref;
  document.querySelectorAll('[data-persona-btn]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.personaBtn===personaPref)));
  const clipEl=document.getElementById('clip'),hearBtn=document.getElementById('hear');
  if(clipEl){const want=heroClipFor();if(clipEl.getAttribute('src')!==want)clipEl.src=want;}
  if(hearBtn&&hearBtn.getAttribute('aria-pressed')!=='true')hearBtn.textContent=tr('hearLbl');
  const meetClipEl=document.getElementById('meet-clip');
  if(meetClipEl){if(!meetClipEl.paused)meetClipEl.pause();document.querySelectorAll('[data-line]').forEach(b=>b.setAttribute('aria-pressed','false'));}
  // Post-walker refreshes, applied after the legacy persona rewriting above so the
  // dictionary-driven copy (hero transcript, meet quote, tab caption/alts, translated
  // attributes and the document title) always lands in the active language/persona.
  if(hearBtn&&hearBtn.getAttribute('aria-pressed')==='true')renderHeroFuel();else renderHeroIdle();
  if(lastMeetClip){
    const ms=document.getElementById('meet-said'),qk=MEET_QUOTE_KEYS[lastMeetClip];
    if(ms&&qk&&I18N[qk]){const b=document.createElement('b');b.textContent=NAMES[personaPref].chief;ms.replaceChildren(b,document.createTextNode(`: “${tr(qk)}”`));}
  }
  const shownEl=document.getElementById('shown'),selTab=document.querySelector('[role=tab][aria-selected="true"]');
  if(shownEl&&selTab){const sp=selTab.querySelector('span');if(sp)shownEl.textContent=sp.textContent;}
  document.querySelectorAll('[data-i18n-alt]').forEach(t=>{if(I18N[t.dataset.i18nAlt])t.dataset.alt=tr(t.dataset.i18nAlt);});
  const shotImg=document.querySelector('#shot img');
  if(shotImg&&selTab&&selTab.dataset.alt)shotImg.alt=selTab.dataset.alt;
  document.querySelectorAll('[data-i18n-attr]').forEach(el=>{
    el.dataset.i18nAttr.split(',').forEach(pair=>{
      const bits=pair.split(':');const attr=bits[0]&&bits[0].trim(),key=bits[1]&&bits[1].trim();
      if(attr&&key&&I18N[key])el.setAttribute(attr,tr(key));
    });
  });
  const titleEl=document.querySelector('[data-i18n-title]');
  if(titleEl&&I18N[titleEl.dataset.i18nTitle])document.title=tr(titleEl.dataset.i18nTitle);
  if(reviewsCache)renderReviews(reviewsCache);
}
const langSelect=document.getElementById('lang-select');
if(langSelect)langSelect.addEventListener('change',()=>{
  if(LANGS.includes(langSelect.value))langPref=langSelect.value;
  try{localStorage.setItem('xenith_lang',langPref);}catch{}
  applyPrefs();
});
document.querySelectorAll('[data-lang-btn]').forEach(b=>b.onclick=()=>{
  if(LANGS.includes(b.dataset.langBtn))langPref=b.dataset.langBtn;
  try{localStorage.setItem('xenith_lang',langPref);}catch{}
  applyPrefs();
});
document.querySelectorAll('[data-persona-btn]').forEach(b=>b.onclick=()=>{
  personaPref=b.dataset.personaBtn==='female'?'female':'male';
  try{localStorage.setItem('xenith_persona',personaPref);}catch{}
  applyPrefs();
});
function setCookieConsent(v){
  try{localStorage.setItem('xenith_cookie_consent',v);}catch{}
  if(cookieBanner)cookieBanner.hidden=true;
}
function ensureCookieBanner(){
  if(cookieBanner)return cookieBanner;
  const box=document.createElement('div');
  box.className='cookie-banner';box.id='cookie-banner';box.setAttribute('role','region');box.setAttribute('aria-label','Cookie consent');
  const title=document.createElement('h2');title.tabIndex=-1;
  const p=document.createElement('p');
  const text1=document.createTextNode('');
  const link=document.createElement('a');link.href='cookies.html';
  p.append(text1,link,document.createTextNode('.'));
  const actions=document.createElement('div');actions.className='cookie-actions';
  const reject=document.createElement('button');reject.type='button';reject.className='pill quiet';reject.onclick=()=>setCookieConsent('rejected');
  const accept=document.createElement('button');accept.type='button';accept.className='pill';accept.onclick=()=>setCookieConsent('accepted');
  actions.append(reject,accept);
  box.append(title,p,actions);box.hidden=true;document.body.append(box);
  cookieBanner=box;cookieEls={title,text1,link,accept,reject};
  return box;
}
function openCookieSettings(){
  const b=ensureCookieBanner();applyPrefs();b.hidden=false;cookieEls.title.focus();
}
document.querySelectorAll('[data-cookie-settings]').forEach(btn=>btn.addEventListener('click',openCookieSettings));
let cookieChoice=null;
try{cookieChoice=localStorage.getItem('xenith_cookie_consent');}catch{}
if(!cookieChoice)ensureCookieBanner().hidden=false;
applyPrefs();
// Page scripts that render account text asynchronously re-dispatch this so a stored
// Jamie/Pauline persona (and language labels) also lands on their dynamic strings.
document.addEventListener('xenith:prefs',applyPrefs);

// The app screenshots tabs (index only).
const tabs=[...document.querySelectorAll('[role=tab]')],shotEl=document.getElementById('shot'),picture=shotEl?shotEl.querySelector('img'):null;
if(tabs.length&&shotEl&&picture){
  const show=t=>{
    for(const x of tabs){x.setAttribute('aria-selected',x===t);x.tabIndex=x===t?0:-1;}
    shotEl.setAttribute('aria-labelledby',t.id);picture.src=t.dataset.src;picture.alt=t.dataset.alt;
    document.getElementById('shown').textContent=t.querySelector('span').textContent;
    applyPersonaNames();
  };
  tabs.forEach((t,i)=>{
    t.onclick=()=>show(t);
    t.onkeydown=e=>{const by={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(!by)return;e.preventDefault();const to=tabs[(i+by+tabs.length)%tabs.length];show(to);to.focus();};
  });
  addEventListener('load',()=>tabs.forEach(t=>{new Image().src=t.dataset.src;}));
}

// A picture on its own. It opens at real size on a phone, where the whole window would be too small to read.
const viewer=document.getElementById('viewer'),pan=document.getElementById('pan'),big=document.getElementById('vimg'),realSize=document.getElementById('vsize'),openBtn=document.getElementById('open');
if(viewer&&pan&&big&&realSize&&openBtn){
  const sized=(on,x=.5,y=.5)=>{pan.classList.toggle('real',on);realSize.setAttribute('aria-pressed',on);pan.scrollLeft=pan.scrollWidth*x-pan.clientWidth/2;pan.scrollTop=pan.scrollHeight*y-pan.clientHeight/2;};
  openBtn.onclick=()=>{
    const t=tabs.find(x=>x.getAttribute('aria-selected')==='true');if(!t)return;big.src=t.dataset.src;big.alt=t.dataset.alt;document.getElementById('vname').textContent=t.querySelector('b').textContent;
    applyPersonaNames();
    document.body.style.overflow='hidden';viewer.showModal();sized(innerWidth<900,.25,.6);
  };
  realSize.onclick=()=>sized(!pan.classList.contains('real'));
  big.onclick=e=>{const r=big.getBoundingClientRect();sized(!pan.classList.contains('real'),(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);};
  const vclose=document.getElementById('vclose');
  if(vclose)vclose.onclick=()=>viewer.close();
  viewer.addEventListener('close',()=>{document.body.style.overflow='';openBtn.focus();});
}

// The film. It has no sound and starts by itself when it comes into view. The four buttons jump to a part of it.
const film=document.getElementById('film'),parts=[...document.querySelectorAll('#parts button')];
if(film&&parts.length){
  const times={compare:0,zoom:6.13,ask:12.13,keep:21.13};
  // A phone gets the same film cut upright, so the words in it can be read. Both have the same timing.
  if(matchMedia('(max-width:680px)').matches){film.removeAttribute('width');film.removeAttribute('height');film.poster='assets/film-phone.webp';film.querySelector('source').src='assets/analysis-phone.mp4';film.load();}
  const at=()=>{const now=parts.filter(b=>film.currentTime>=times[b.dataset.at]-.05).at(-1);for(const b of parts)b.setAttribute('aria-pressed',b===now&&(film.currentTime>0||!film.paused));};
  film.addEventListener('timeupdate',at);film.addEventListener('play',at);
  for(const b of parts)b.onclick=()=>{
    const go=()=>{film.currentTime=times[b.dataset.at];film.play().catch(()=>{});at();};
    if(film.readyState>0)go();else{film.addEventListener('loadedmetadata',go,{once:true});film.preload='auto';film.load();}
    film.scrollIntoView({block:'nearest'});
  };
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
    // It runs only while most of it is on the screen, and leaves off for good once someone pauses it or it has ended.
    let mine=false,done=false;
    new IntersectionObserver(e=>{
      const near=e.at(-1).isIntersecting;
      if(near&&film.paused&&!done){mine=true;film.play().catch(()=>{});}
      else if(!near&&!film.paused){mine=true;film.pause();}
    },{threshold:.6}).observe(film);
    film.addEventListener('pause',()=>{if(!mine)done=true;mine=false;});film.addEventListener('playing',()=>mine=false);film.addEventListener('ended',()=>done=true);
  }
}

// A real answer in the engineer's own recorded voice, with the words on screen.
// Real human recordings only — no browser speech synthesis anywhere on this site.
const hear=document.getElementById('hear'),clip=document.getElementById('clip'),said=document.getElementById('said');
if(hear&&clip&&said){
  const line=(t,c)=>{const p=document.createElement('p');p.textContent=t;if(c)p.className=c;return p;};
  const quiet=()=>{
    hear.setAttribute('aria-pressed','false');hear.textContent=tr('hearLbl');
    renderHeroIdle();applyPersonaNames();
    if(typeof look!=='undefined')look.feel('off',false);
  };
  hear.onclick=async()=>{
    if(!clip.paused){clip.pause();clip.currentTime=0;return;}
    clip.src=heroClipFor();
    try{clip.currentTime=0;}catch{}
    hear.setAttribute('aria-pressed','true');hear.textContent=tr('stopLbl');
    if(typeof look!=='undefined')look.feel('talking',false);
    renderHeroFuel();
    applyPersonaNames();
    try{await clip.play();}catch(e){if(e.name!=='AbortError'){quiet();said.append(line(tr('heroErrLoad'),'from'));}}
  };
  clip.addEventListener('pause',quiet);clip.addEventListener('ended',quiet);
}

// Meet Paul / Pauline (W60): real recorded human spotter calls (GPT Live packs in assets/spotter/).
// Native recordings play in the selected language and persona (assets/spotter/); the on-screen
// quote is the localized line for the pressed clip. Never robotic browser speech.
const meetBtns=[...document.querySelectorAll('[data-line]')];
if(meetBtns.length){
  const meetSaid=document.getElementById('meet-said'),meetClip=document.getElementById('meet-clip');
  const renderMeetSaid=lineText=>{
    if(!meetSaid)return;
    const b=document.createElement('b');b.textContent=NAMES[personaPref].chief;
    meetSaid.replaceChildren(b,document.createTextNode(`: “${lineText}”`));
  };
  const resetMeet=()=>{for(const b of meetBtns)b.setAttribute('aria-pressed','false');};
  if(meetClip){meetClip.addEventListener('ended',resetMeet);meetClip.addEventListener('error',resetMeet);}
  for(const btn of meetBtns)btn.onclick=()=>{
    for(const b of meetBtns)b.setAttribute('aria-pressed',String(b===btn));
    lastMeetClip=btn.dataset.clip;
    const qk=MEET_QUOTE_KEYS[btn.dataset.clip];
    const lineText=(qk&&I18N[qk])?tr(qk):btn.dataset.line;
    applyPersonaNames();
    renderMeetSaid(lineText);
    if(meetClip){
      meetClip.src=meetClipFor(btn.dataset.clip);
      try{meetClip.currentTime=0;}catch{}
      meetClip.play().catch(()=>btn.setAttribute('aria-pressed','false'));
    }else btn.setAttribute('aria-pressed','false');
  };
}

// Genuine customer reviews: fetched live. Zero approved reviews (or offline) renders the honest
// "Be our first review" empty state — never invented stars, counts or reviewers.
const REVIEWS_API='https://xenith-radio-beta.azurewebsites.net/v1/reviews';
function starString(r){const n=Math.max(0,Math.min(5,Math.round(Number(r)||0)));return '★'.repeat(n)+'☆'.repeat(5-n);}
function normalizeReviews(data){
  const list=Array.isArray(data)?data:(Array.isArray(data?.reviews)?data.reviews:(Array.isArray(data?.items)?data.items:[]));
  return list.filter(r=>r&&(r.text||r.body||r.comment)).map(r=>({
    rating:r.rating??r.stars??r.score??null,
    author:String(r.author||r.name||r.driver||'Xenith Radio driver'),
    tag:[r.sim,r.car].filter(Boolean).join(' · ')||String(r.tag||''),
    text:String(r.text||r.body||r.comment),
  }));
}
function renderReviews(list){
  const wrap=document.getElementById('reviews-list');if(!wrap)return;
  wrap.replaceChildren();
  if(!list||!list.length){
    const card=document.createElement('div');card.className='review-empty';
    const h=document.createElement('h3');h.textContent=tr('beFirstH');
    const p=document.createElement('p');p.textContent=tr('beFirstP');
    const go=document.createElement('p');go.className='go';
    const a=document.createElement('a');a.className='pill';a.href='account.html#review';a.textContent=tr('reviewCta');
    go.append(a);card.append(h,p,go);wrap.append(card);return;
  }
  const row=document.createElement('div');row.className='reviews-row';
  for(const r of list){
    const card=document.createElement('article');card.className='review-card';
    if(r.rating!=null&&r.rating!==''){
      const s=document.createElement('p');s.className='review-stars';s.textContent=starString(r.rating);
      s.setAttribute('aria-label',`Rated ${Math.round(Number(r.rating)||0)} out of 5 stars`);
      card.append(s);
    }
    const t=document.createElement('p');t.className='review-text';t.textContent=r.text;card.append(t);
    const meta=document.createElement('p');meta.className='review-meta';
    const b=document.createElement('b');b.textContent=r.author;meta.append(b);
    if(r.tag){const tag=document.createElement('span');tag.className='review-tag';tag.textContent=r.tag;meta.append(tag);}
    card.append(meta);row.append(card);
  }
  wrap.append(row);
}
if(document.getElementById('reviews-list')){
  fetch(REVIEWS_API,{headers:{Accept:'application/json'}})
    .then(r=>{if(!r.ok)throw new Error('reviews unavailable');return r.json();})
    .then(d=>{reviewsCache=normalizeReviews(d);renderReviews(reviewsCache);})
    .catch(()=>{reviewsCache=[];renderReviews(reviewsCache);});
}

// Privacy-preserving download CTA click tracking (P107-05): non-blocking, anonymous first-party browser ID, isolated QA path (?qa=1).
// Honours a rejected cookie choice, and no download links ship while the public download hold is active (DOWNLOAD_LINKS = 0).
(()=>{
  const API='https://xenith-radio-beta.azurewebsites.net';
  const RELEASE='0.8.0-preview.109';
  const qs=new URLSearchParams(location.search);
  if(qs.get('qa')==='1')try{localStorage.setItem('xenith_qa_test','1');}catch{}
  else if(qs.get('qa')==='0')try{localStorage.removeItem('xenith_qa_test');}catch{}
  const isQa=()=>{try{return qs.get('qa')==='1'||localStorage.getItem('xenith_qa_test')==='1';}catch{return qs.get('qa')==='1';}};
  const optedOut=()=>{try{return localStorage.getItem('xenith_cookie_consent')==='rejected';}catch{return false;}};
  const visitor=()=>{
    if(optedOut())return '';
    try{
      let id=localStorage.getItem('xenith_dl_vid');
      if(!id){id=(crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+Date.now().toString(36));localStorage.setItem('xenith_dl_vid',id);}
      return id;
    }catch{return '';}
  };
  let lastAt=0;
  for(const a of document.querySelectorAll('a[download],a[href*="Xenith-Radio-Setup.exe"]')){
    a.addEventListener('click',()=>{
      if(optedOut())return;
      const now=Date.now();
      if(now-lastAt<1500)return;
      lastAt=now;
      const body=JSON.stringify({visitorId:visitor(),release:RELEASE,page:location.pathname||'/',qaTest:isQa()});
      try{fetch(API+'/v1/events/download',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true}).catch(()=>{});}catch{}
    });
  }
})();
