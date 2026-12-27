'use strict';
// Shared chrome (W60): 11-language selector and James & Paul / Jamie & Pauline persona toggles,
// persisted in localStorage across pages, plus the storage choice (essential
// storage only, no ad trackers), which Cookie Settings in the footer reopens.
// Female mode switches EVERY engineer/crew-chief name and pronoun (him/his/he/himself -> her/her/she/herself)
// in text nodes and attributes; male mode restores the canonical text exactly (snapshot-based, below).
// Pages in a folder (docs) sit one level down.
const BASE=document.documentElement.dataset.base||'';
const LANGS=['en','es','pt','fr','de','ja','ko','zh','ar','hi','tr'];
const NAMES={male:{engineer:'James',chief:'Paul'},female:{engineer:'Jamie',chief:'Pauline'}};
// Full 11-language dictionary lives in assets/i18n.js, loaded before this script
// on every page that uses it. Fall back to an empty map so this file stays safe alone.
const I18N=(typeof window!=='undefined'&&window.I18N)||globalThis.I18N||{};
let langPref='en',personaPref='male',noteBox=null,noteEls=null,noteFrom=null;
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
// What James costs and when, in the reader's own language: shown on the account and free-week pages before any card is asked for.
const trFill=(k,vars)=>Object.entries(vars).reduce((s,[n,v])=>s.split('{'+n+'}').join(String(v??'')),tr(k));
const offerMoney=(cents,currency)=>{
  const n=(cents/100).toLocaleString(langPref==='ar'?'ar-u-nu-latn':langPref,{minimumFractionDigits:2,maximumFractionDigits:2});
  return currency==='usd'?'US$'+n:n+' '+currency.toUpperCase();
};
const offerPrice=o=>offerMoney(o.amount,o.currency);
// A test price that isn't the real one is never shown on its own.
const offerLine=o=>o.placeholder&&!(o.currency==='usd'&&o.amount===o.targetUsdCents)
  ?trFill('acctOfferBadgePlaceholder',{price:offerPrice(o),target:offerMoney(o.targetUsdCents||1499,'usd')})
  :o.firstCharge>Date.now()+3600000?trFill('acctPriceAfter',{price:offerPrice(o)})
  :trFill('acctOfferBadgePrice',{price:offerPrice(o),unit:tr(o.every==='year'?'acctYearWord':'acctMonthWord')});
function offerTerms(o){
  const later=o.firstCharge>Date.now()+3600000,date=new Date(o.firstCharge).toLocaleDateString(langPref==='en'?'en-AU':langPref,{day:'numeric',month:'long',year:'numeric'});
  return [...(later?['termFree','termCharge','termCancel','tpT2']:['termNow','termAny']),...(o.placeholder?['termTest']:[])].map(k=>trFill(k,{price:offerPrice(o),date}));
}
// Stripe sends the browser back with ?checkout=. It is read once and taken out of the address, so a reload can't repeat it.
function backFromStripe(){
  const u=new URL(location.href),how=u.searchParams.get('checkout');if(!how)return null;
  u.searchParams.delete('checkout');history.replaceState(null,'',u.pathname+u.search+u.hash);return how;
}
// An access word lasts 15 minutes, shorter than some people take on Stripe's page. The refresh word gets the next pair and works once,
// so calls that run out together share one renewal. Null means our server has ended the session; a server that can't answer throws instead.
let renewing=null;
const renewSession=(API,refresh)=>renewing??=(async()=>{
  const r=await fetch(API+'/v1/auth/refresh',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({refresh})}).catch(()=>{throw new Error(tr('acctErrNetwork'));});
  if(r.status===401)return null;
  if(!r.ok)throw new Error(trFill('acctErrRequest',{status:r.status}));
  return r.json();
})().finally(()=>{renewing=null;});
// One call to our server. session() is whoever is signed in now, or left out for calls that need nobody.
async function callServer(API,path,body,session,save){
  const send=access=>fetch(API+path,{method:body!==undefined?'POST':'GET',headers:{...(body!==undefined&&{'Content-Type':'application/json'}),...(access&&{Authorization:'Bearer '+access})},
    body:body!==undefined?JSON.stringify(body):undefined}).catch(()=>{throw new Error(tr('acctErrNetwork'));});
  const used=session?.()?.access;let r=await send(used);
  if(r.status===401&&used){
    if(session()?.access===used&&session().refresh){const t=await renewSession(API,session().refresh);if(t&&session()?.access===used)save({...session(),access:t.access,refresh:t.refresh});}
    const now=session()?.access;if(now&&now!==used)r=await send(now);
  }
  let data=null;try{data=await r.json();}catch{}
  if(!r.ok)throw Object.assign(new Error(data?.error?.message||trFill('acctErrRequest',{status:r.status})),{status:r.status});
  return data;
}
// Continue with Google: shown only when our server offers it. It comes back to the same page with its answer after '#',
// which no server sees. The answer is read once and taken out of the address.
async function offerGoogle(API,row){
  const on=await callServer(API,'/v1/auth/providers').then(d=>d?.google===true,()=>false);row.hidden=!on;if(!on)return;
  const title=row.parentElement.querySelector('h2');title.dataset.i18n='navSignIn';title.textContent=tr('navSignIn');
  row.querySelector('button').onclick=()=>{location.href=API+'/signin/web/begin?return='+encodeURIComponent(location.origin+location.pathname);};
}
// The Discord card. The counts are Discord's own, asked for once the card is nearly on screen, with no cookies and no word of where from.
// If Discord doesn't answer, the card is just the invitation.
for(const card of document.querySelectorAll('.discord,[data-discord]')){
  const line=card.querySelector('.discord-count'),[on,all]=line.children;let seen=null;
  const write=()=>{if(!seen)return;const n=x=>x.toLocaleString(langPref==='en'?'en-AU':langPref);on.textContent=trFill('dcOnline',{n:n(seen[0])});all.textContent=trFill('dcMembers',{n:n(seen[1])});line.hidden=false;};
  document.addEventListener('xenith:applied',write);
  new IntersectionObserver((hits,eye)=>{
    if(!hits.some(h=>h.isIntersecting))return;eye.disconnect();
    fetch('https://discord.com/api/v10/invites/'+new URL(card.querySelector('a').href).pathname.slice(1)+'?with_counts=true',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)})
      .then(r=>r.ok?r.json():null).then(d=>{const v=[d?.approximate_presence_count,d?.approximate_member_count];if(v.every(Number.isInteger)){seen=v;write();}}).catch(()=>{});
  },{rootMargin:'200px'}).observe(card);
}
// The installer our server is offering, the same answer the app gets, or null while there is none. No address is ever made up here,
// and one that isn't https on a host the server named is refused, like the app does.
async function offeredInstaller(API){
  const r=await fetch(API+'/v1/app',{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(8000)});if(!r.ok)throw new Error();
  const a=await r.json();if(typeof a?.preview!=='string'||!a.preview.trim())throw new Error();
  if(!a.download&&a.size==null&&a.sha256==null)return null;
  const u=new URL(a.download),hosts=[new URL(API).hostname,...a.hosts].map(h=>h.toLowerCase());
  if(u.protocol!=='https:'||u.username||u.password||u.hash||!hosts.includes(u.hostname)||!Number.isInteger(a.size)||a.size<1||a.size>2e9||!/^[a-f0-9]{64}$/i.test(a.sha256))throw new Error();
  return {href:u.href,preview:a.preview,size:a.size};
}
// Without an installer it stays a button that is switched off: no address, nothing to press.
function linkInstaller(link,app){
  if(app)link.removeAttribute('role');else link.setAttribute('role','link');
  link.setAttribute('aria-disabled',String(!app));
  if(app){link.href=app.href;link.download='';link.dataset.release=app.preview;return;}
  link.removeAttribute('href');link.removeAttribute('download');delete link.dataset.release;
}
const installerSize=app=>app?new Intl.NumberFormat(langPref==='en'?'en-AU':langPref,{style:'unit',unit:'megabyte',maximumFractionDigits:0}).format(Math.max(1,app.size/1e6)):'';
function backFromGoogle(says){
  const h=new URLSearchParams(location.hash.slice(1)),code=h.get('web_code'),error=h.get('signin_error');if(!code&&!error)return null;
  history.replaceState(null,'',location.pathname+location.search);
  if(error){
    // Follows a change of language for as long as it is the message on show.
    const key=error==='private_sign_in'?'googlePrivate':'googleStopped';let shown=says.textContent=tr(key);
    document.addEventListener('xenith:applied',()=>{if(says.textContent===shown)shown=says.textContent=tr(key);});
  }
  return code;
}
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
    if(!p||p.closest('script,style,.top-controls,[data-no-swap],[data-name],select,textarea,option'))return NodeFilter.FILTER_REJECT;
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
function applyPrefs(){
  document.documentElement.lang=langPref==='en'?'en-AU':langPref;
  document.documentElement.dir=langPref==='ar'?'rtl':'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el=>{if(I18N[el.dataset.i18n])el.textContent=tr(el.dataset.i18n);});
  if(noteEls){
    noteEls.title.textContent=tr('cookieTitle');noteEls.text1.textContent=tr('cookieText1');
    noteEls.link.textContent=tr('cookieText2');noteEls.accept.textContent=tr('cookieAccept');noteEls.reject.textContent=tr('cookieReject');
  }
  applyPersonaNames();
  const sel=document.getElementById('lang-select');if(sel&&sel.value!==langPref)sel.value=langPref;
  document.querySelectorAll('[data-persona-btn]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.personaBtn===personaPref)));
  document.querySelectorAll('[data-i18n-alt]').forEach(t=>{if(I18N[t.dataset.i18nAlt])t.dataset.alt=tr(t.dataset.i18nAlt);});
  document.querySelectorAll('[data-i18n-attr]').forEach(el=>{
    el.dataset.i18nAttr.split(',').forEach(pair=>{
      const bits=pair.split(':');const attr=bits[0]&&bits[0].trim(),key=bits[1]&&bits[1].trim();
      if(attr&&key&&I18N[key])el.setAttribute(attr,tr(key));
    });
  });
  const titleEl=document.querySelector('[data-i18n-title]');
  if(titleEl&&I18N[titleEl.dataset.i18nTitle])document.title=tr(titleEl.dataset.i18nTitle);
  document.querySelectorAll('[data-name]').forEach(el=>{el.textContent=NAMES[personaPref][el.dataset.name];});
  document.dispatchEvent(new CustomEvent('xenith:applied'));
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
// Reconfirm old choices made before visit measurement was offered.
const preference='xenith_cookie_consent',acceptValue='accepted-counts-v1';
function readChoice(){try{return localStorage.getItem(preference);}catch{return null;}}
let storageChoice=readChoice();
const measure=(()=>{
  const API='https://xenith-radio-beta.azurewebsites.net',KEY='xenith_dl_vid',QA='xenith_qa_test',qs=new URLSearchParams(location.search);
  const allowed=()=>storageChoice===acceptValue&&readChoice()===acceptValue;
  // Preserve an explicit QA visit through internal navigation before a
  // storage decision. Carry only the flag, never the incoming query.
  if(qs.get('qa')==='1')document.addEventListener('click',e=>{
    const a=e.target.closest?.('a[href]');
    if(!a||a.hasAttribute('download')||allowed()||a.getAttribute('href').startsWith('#'))return;
    let u;try{u=new URL(a.href);}catch{return;}
    if(u.origin!==location.origin||!/(?:\/|\.html)$/.test(u.pathname)||u.searchParams.has('qa'))return;
    u.searchParams.set('qa','1');a.href=u.href;
  },true);
  const ours=()=>{
    try{
      if(qs.get('qa')==='1')localStorage.setItem(QA,'1');
      else if(qs.get('qa')==='0')localStorage.removeItem(QA);
      if(localStorage.getItem(QA)==='1')return true;
    }catch{}
    return qs.get('qa')==='1'||!!navigator.webdriver||!/^(www\.)?xenithradio\.com$/.test(location.hostname);
  };
  const visitor=()=>{try{
    let id=localStorage.getItem(KEY);
    if(!/^[0-9a-f-]{36}$/i.test(id||'')){id=crypto.randomUUID();localStorage.setItem(KEY,id);}
    return id;
  }catch{return '';}}
  // The host answers with and without .html.
  const page=()=>({'/':'home','/try':'try','/account':'account','/privacy':'privacy','/terms':'terms','/docs/':'support'})[location.pathname.replace(/index(\.html)?$|\.html$/,'')]||'other';
  function source(){
    if(!document.referrer)return 'direct';
    try{
      const h=new URL(document.referrer).hostname;
      // Back from signing in with Google or paying with Stripe is the same visit, not a new arrival.
      if(h===location.hostname||h===new URL(API).hostname||h==='accounts.google.com'||/(^|\.)stripe\.com$/.test(h))return 'internal';
      if(/^(www\.)?google\.[a-z.]+$|(^|\.)(bing|duckduckgo|baidu|naver)\.com$|(^|\.)ecosia\.org$|(^|\.)search\.yahoo\./.test(h))return 'search';
      if(/(^|\.)(reddit\.com|facebook\.com|instagram\.com|youtube\.com|x\.com|discord\.com|tiktok\.com|twitch\.tv)$|^(t\.co|youtu\.be)$/.test(h))return 'social';
      return 'referral';
    }catch{return 'other';}
  }
  function send(what,more){
    if(!allowed())return;
    try{fetch(API+'/v1/events/'+what,{method:'POST',headers:{'Content-Type':'application/json'},keepalive:true,
      referrerPolicy:'no-referrer',credentials:'omit',
      body:JSON.stringify({consent:true,visitorId:visitor(),page:page(),qaTest:ours(),...more})}).catch(()=>{});}catch{}
  }
  let seen=false,lastAt=0;
  const visit=()=>{if(seen||!allowed())return;seen=true;send('pageview',{source:source()});};
  document.addEventListener('click',e=>{
    const a=e.target.closest?.('a[download],a[href*="Xenith-Radio-Setup.exe"]');
    if(!a||!allowed()||Date.now()-lastAt<1500)return;
    const v=a.dataset.release||'';
    lastAt=Date.now();send('download',{release:/^(P\d{1,5}|\d+(\.\d+){1,3}(-preview\.\d+)?)$/.test(v)?v:'other'});
  });
  function changed(){
    if(allowed())visit();
    else try{localStorage.removeItem(KEY);localStorage.removeItem(QA);}catch{}
  }
  window.addEventListener('storage',e=>{
    if(e.key===preference||e.key===null){storageChoice=readChoice();if(!allowed())changed();}
  });
  return {changed};
})();
// The storage choice. It stays until someone chooses, and Cookie Settings in the footer opens it again.
// Content blockers hide elements called "cookie banner" on sight, which made this one flash and vanish before anyone could answer it.
// It carries no tracker, so it is named for what it is.
function setStorageChoice(v){
  storageChoice=v;
  try{localStorage.setItem('xenith_cookie_consent',v);}catch{}
  measure.changed();
  if(noteBox)noteBox.hidden=true;
  noteFrom?.focus({preventScroll:true});noteFrom=null;
}
function ensureNote(){
  if(noteBox)return noteBox;
  const el=(t,c)=>{const n=document.createElement(t);if(c)n.className=c;return n;};
  const box=el('div','device-note');box.id='device-note';box.setAttribute('role','region');box.setAttribute('aria-labelledby','device-note-title');
  const title=el('h2');title.id='device-note-title';title.tabIndex=-1;
  const p=el('p'),text1=document.createTextNode(''),link=el('a');link.href=BASE+'cookies.html';
  p.append(text1,link,document.createTextNode('.'));
  const actions=el('div','device-actions'),reject=el('button','pill quiet'),accept=el('button','pill');
  reject.type=accept.type='button';reject.onclick=()=>setStorageChoice('rejected');accept.onclick=()=>setStorageChoice(acceptValue);
  actions.append(reject,accept);box.append(title,p,actions);box.hidden=true;document.body.append(box);
  noteBox=box;noteEls={title,text1,link,accept,reject};
  return box;
}
document.querySelectorAll('[data-cookie-settings]').forEach(btn=>btn.addEventListener('click',()=>{ensureNote();applyPrefs();noteFrom=btn;noteBox.hidden=false;noteEls.title.focus();}));
if(storageChoice!==acceptValue&&storageChoice!=='rejected')ensureNote().hidden=false;
applyPrefs();
measure.changed();
// Page scripts that render account text asynchronously re-dispatch this so a stored
// Jamie/Pauline persona (and language labels) also lands on their dynamic strings.
document.addEventListener('xenith:prefs',applyPrefs);
// Someone who is signed in isn't asked to sign in again.
const accountLink=document.querySelector('header .pill[href$="account.html"]');
function nameAccountLink(){
  let inside=false;try{inside=!!JSON.parse(sessionStorage.getItem('xenith-web-session-v1')||'null')?.access;}catch{}
  if(accountLink){accountLink.dataset.i18n=inside?'navAccount':'navSignIn';accountLink.textContent=tr(accountLink.dataset.i18n);}
}
document.addEventListener('xenith:session',nameAccountLink);nameAccountLink();
