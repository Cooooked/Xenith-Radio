'use strict';
// Index hero look, guarded so this shared script is safe on every page.
if(typeof look!=='undefined'){
  const heroEl=document.getElementById('hero'),jamesEl=document.getElementById('james');
  if(heroEl&&jamesEl){heroEl.prepend(look.field());jamesEl.append(look.orb());look.feel('off',false);}
}

// Shared chrome (W49): EN/ES language switch (P108-27) and James & Paul / Jamie & Pauline persona
// toggles (P108-28), persisted in localStorage across pages, plus the discreet cookie-consent
// banner (essential storage only, no ad trackers), re-openable from Cookie Settings in the footer.
const NAMES={male:{engineer:'James',chief:'Paul'},female:{engineer:'Jamie',chief:'Pauline'}};
const I18N={
  navSignIn:{en:'Sign in',es:'Iniciar sesión'},
  navAccount:{en:'My Account',es:'Mi cuenta'},
  navLaps:{en:'Lap analysis',es:'Análisis de vueltas'},
  navApp:{en:'The app',es:'La aplicación'},
  navData:{en:'Your data',es:'Tus datos'},
  navNeed:{en:'What you need',es:'Qué necesitas'},
  heroH1:{en:'A race engineer you can talk to',es:'Un ingeniero de carrera con el que puedes hablar'},
  heroLead:{en:'{chief} (your live Crew Chief & spotter) and full personal lap telemetry are free forever. Add {engineer}, your conversational AI race engineer — who talks fluently in English, Spanish, German, French, Portuguese, Japanese, Korean, Chinese and many more languages — with an instant 7-day card-free trial.',es:'{chief} (tu jefe de equipo en vivo y tu observador) y la telemetría personal completa de tus vueltas son gratis para siempre. Añade a {engineer}, tu ingeniero de carrera conversacional con IA —que habla inglés, español, alemán, francés, portugués, japonés, coreano, chino y muchos idiomas más— con una prueba instantánea de 7 días sin tarjeta.'},
  heroSmall:{en:'For Windows & iRacing. Free {chief} Crew Chief & telemetry need no card. Optional 7-day card-free {engineer} trial starts inside the app. App menus are localized in 11 languages, with recorded live spotter callsets in English and Spanish.',es:'Para Windows e iRacing. El jefe de equipo {chief} y la telemetría gratuitos no necesitan tarjeta. La prueba opcional de 7 días sin tarjeta de {engineer} empieza dentro de la app. Los menús de la app están localizados en 11 idiomas, con alertas de observador en directo grabadas en inglés y español.'},
  ctaAlpha:{en:'Closed Alpha access',es:'Acceso a la alfa cerrada'},
  hearLbl:{en:'Hear {engineer}',es:'Escuchar a {engineer}'},
  stopLbl:{en:'Stop',es:'Detener'},
  meetH:{en:'Meet {chief}',es:'Conoce a {chief}'},
  meetLead:{en:'Your free standalone Crew Chief. {chief} calls traffic, flags, gaps, fuel and the pit lane from live telemetry — car left, car right, clear — in English and Spanish, with no account and no card. {chief} is free forever. {engineer} is the optional conversational extra on top.',es:'Tu jefe de equipo gratuito e independiente. {chief} anuncia tráfico, banderas, diferencias, combustible y el pit lane desde la telemetría en vivo — coche a la izquierda, coche a la derecha, libre — en inglés y español, sin cuenta y sin tarjeta. {chief} es gratis para siempre. {engineer} es el extra conversacional opcional.'},
  meetNote:{en:'Pressed a line? That is your browser’s voice reading the call. In Xenith Radio, {chief}’s calls follow your live session as it happens.',es:'¿Has pulsado una línea? Es la voz de tu navegador leyendo la llamada. En Xenith Radio, las llamadas de {chief} siguen tu sesión en vivo tal como sucede.'},
  frontierH1:{en:'ChatGPT gets smarter?',es:'¿ChatGPT se vuelve más listo?'},
  frontierH2:{en:'So do I.',es:'Yo también.'},
  frontierP:{en:'Xenith Radio is built directly on OpenAI’s frontier language models — and engineered for fast upgrades. As OpenAI releases smarter generations, {engineer} moves up with them: better reasoning over your laps, steadier answers beside you, and the same voice you already talk to. No new app to learn. Your race engineer simply gets better at the job.',es:'Xenith Radio está construido directamente sobre los modelos de lenguaje de frontera de OpenAI —y diseñado para actualizarse rápido. A medida que OpenAI publique generaciones más inteligentes, {engineer} subirá con ellas: mejor razonamiento sobre tus vueltas, respuestas más firmes a tu lado y la misma voz con la que ya hablas. No hay ninguna app nueva que aprender. Tu ingeniero de carrera simplemente mejora en su trabajo.'},
  fp1H:{en:'Frontier first',es:'La frontera, primero'},
  fp1P:{en:'Built on OpenAI’s newest language models and engineered to adopt each new generation as it arrives — that is the architecture, not an afterthought.',es:'Construido sobre los modelos de lenguaje más recientes de OpenAI y diseñado para adoptar cada nueva generación cuando llega: esa es la arquitectura, no una idea tardía.'},
  fp2H:{en:'Your engineer evolves',es:'Tu ingeniero evoluciona'},
  fp2P:{en:'Smarter models mean sharper answers from the same live data {engineer} already reads — your laps, fuel, tyres and traffic. Same co-driver, clearer thinking.',es:'Modelos más inteligentes significan respuestas más claras con los mismos datos en vivo que {engineer} ya lee: tus vueltas, combustible, neumáticos y tráfico. El mismo copiloto, con un pensamiento más claro.'},
  fp3H:{en:'Nothing to relearn',es:'Nada que reaprender'},
  fp3P:{en:'You keep talking exactly as you do now. The upgrade happens on our side, and {engineer} just gets smarter beside you.',es:'Sigues hablando exactamente como ahora. La mejora ocurre de nuestro lado, y {engineer} simplemente se vuelve más listo a tu lado.'},
  reviewsH:{en:'What drivers say',es:'Lo que dicen los conductores'},
  reviewsLead:{en:'Real feedback from real drivers, published with their permission. Nothing here is bought or invented — and if there are no approved reviews yet, this section says so plainly.',es:'Comentarios reales de conductores reales, publicados con su permiso. Nada de esto está comprado ni inventado —y si todavía no hay reseñas aprobadas, esta sección lo dice claramente.'},
  beFirstH:{en:'Be our first review',es:'Sé nuestra primera reseña'},
  beFirstP:{en:'No approved reviews yet. Be the first driver to tell us what Xenith Radio is like on your favourite track — sign in, take thirty seconds, and help the next driver decide.',es:'Aún no hay reseñas aprobadas. Sé el primer conductor en contarnos cómo es Xenith Radio en tu circuito favorito: inicia sesión, dedica treinta segundos y ayuda al siguiente conductor a decidir.'},
  reviewCta:{en:'Sign in and leave a review',es:'Inicia sesión y deja una reseña'},
  footTagline:{en:'Free {chief} Crew Chief and lap telemetry forever — {engineer} joins whenever you are ready.',es:'Jefe de equipo {chief} y telemetría de vueltas gratis para siempre: {engineer} se une cuando estés listo.'},
  footProduct:{en:'Product',es:'Producto'},
  footFeatures:{en:'Features',es:'Funciones'},
  footMeet:{en:'Meet {chief}',es:'Conoce a {chief}'},
  footPricing:{en:'Pricing & Trial',es:'Precios y prueba'},
  footSims:{en:'Supported Sims',es:'Simuladores compatibles'},
  footHelp:{en:'Help',es:'Ayuda'},
  footSignInAccount:{en:'Sign In & Account',es:'Inicio de sesión y cuenta'},
  footPrivacy:{en:'Privacy Policy',es:'Política de privacidad'},
  footTerms:{en:'Terms of Service',es:'Términos de servicio'},
  footCookies:{en:'Cookie Policy',es:'Política de cookies'},
  footSettings:{en:'Cookie Settings',es:'Ajustes de cookies'},
  cookieTitle:{en:'Cookies & this device',es:'Cookies y este dispositivo'},
  cookieText1:{en:'We use essential storage only — your sign-in session, language and persona choices, kept on this device. No ad trackers. Accepting also allows optional first-party measurement. See our ',es:'Usamos solo almacenamiento esencial: tu sesión iniciada y tus elecciones de idioma y personaje, guardadas en este dispositivo. Sin rastreadores publicitarios. Aceptar también permite una medición propia opcional. Consulta nuestra '},
  cookieText2:{en:'Cookie Policy',es:'Política de cookies'},
  cookieAccept:{en:'Accept all',es:'Aceptar todo'},
  cookieReject:{en:'Reject non-essential',es:'Rechazar lo no esencial'},
  googleBtn:{en:'Continue with Google',es:'Continuar con Google'},
  googleNote:{en:'Google sign-in is being connected — use your email code below right now',es:'El inicio de sesión con Google se está conectando: usa tu código por correo abajo ahora mismo'},
  reviewTitle:{en:'Leave a review',es:'Deja una reseña'},
  reviewRatingLbl:{en:'Your rating',es:'Tu valoración'},
  reviewTagLbl:{en:'Sim / car (optional)',es:'Simulador / coche (opcional)'},
  reviewTextLbl:{en:'Your review',es:'Tu reseña'},
  reviewSubmit:{en:'Post review',es:'Publicar reseña'},
  privacyH1:{en:'Privacy & Trial Eligibility',es:'Privacidad y elegibilidad de la prueba'},
  termsH1:{en:'Terms of Service',es:'Términos de servicio'},
  cookiesH1:{en:'Cookies & Local Storage',es:'Cookies y almacenamiento local'},
};
let langPref='en',personaPref='male',reviewsCache=null,cookieBanner=null,cookieEls=null;
try{
  const l=localStorage.getItem('xenith_lang');if(l==='es'||l==='en')langPref=l;
  const p=localStorage.getItem('xenith_persona');if(p==='female'||p==='male')personaPref=p;
}catch{}
const tr=k=>{const d=I18N[k];if(!d)return k;return (d[langPref]||d.en).replaceAll('{engineer}',NAMES[personaPref].engineer).replaceAll('{chief}',NAMES[personaPref].chief);};
function applyPersonaNames(){
  const swap=s=>personaPref==='female'
    ? s.replace(/\bJames\b/g,'Jamie').replace(/\bPaul\b/g,'Pauline')
    : s.replace(/\bJamie\b/g,'James').replace(/\bPauline\b/g,'Paul');
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode(n){
    if(!n.nodeValue.trim())return NodeFilter.FILTER_REJECT;
    const p=n.parentElement;
    if(!p||p.closest('script,style,.top-controls,[data-no-swap]'))return NodeFilter.FILTER_REJECT;
    if(/James|Jamie|Paul/.test(n.nodeValue))return NodeFilter.FILTER_ACCEPT;
    return NodeFilter.FILTER_REJECT;
  }});
  const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  for(const n of nodes){const v=swap(n.nodeValue);if(v!==n.nodeValue)n.nodeValue=v;}
}
function applyPrefs(){
  document.documentElement.lang=langPref==='es'?'es':'en-AU';
  document.querySelectorAll('[data-i18n]').forEach(el=>{el.textContent=tr(el.dataset.i18n);});
  applyPersonaNames();
  document.querySelectorAll('[data-lang-btn]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.langBtn===langPref)));
  document.querySelectorAll('[data-persona-btn]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.personaBtn===personaPref)));
  if(cookieEls){
    cookieEls.title.textContent=tr('cookieTitle');cookieEls.text1.textContent=tr('cookieText1');
    cookieEls.link.textContent=tr('cookieText2');cookieEls.accept.textContent=tr('cookieAccept');cookieEls.reject.textContent=tr('cookieReject');
  }
  if(reviewsCache)renderReviews(reviewsCache);
}
document.querySelectorAll('[data-lang-btn]').forEach(b=>b.onclick=()=>{
  langPref=b.dataset.langBtn==='es'?'es':'en';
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
// Jamie/Pauline persona (and EN/ES labels) also lands on their dynamic strings.
document.addEventListener('xenith:prefs',applyPrefs);

// The app screenshots tabs (index only).
const tabs=[...document.querySelectorAll('[role=tab]')],shotEl=document.getElementById('shot'),picture=shotEl?shotEl.querySelector('img'):null;
if(tabs.length&&shotEl&&picture){
  const show=t=>{
    for(const x of tabs){x.setAttribute('aria-selected',x===t);x.tabIndex=x===t?0:-1;}
    shotEl.setAttribute('aria-labelledby',t.id);picture.src=t.dataset.src;picture.alt=t.dataset.alt;
    document.getElementById('shown').textContent=t.querySelector('span').textContent;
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

// A real answer in James's own voice, with the words on screen.
const hear=document.getElementById('hear'),clip=document.getElementById('clip'),said=document.getElementById('said');
if(hear&&clip&&said){
  const usual=[...said.childNodes];
  const line=(t,c)=>{const p=document.createElement('p');p.textContent=t;if(c)p.className=c;return p;};
  const quiet=()=>{hear.setAttribute('aria-pressed','false');hear.textContent=tr('hearLbl');said.replaceChildren(...usual);if(typeof look!=='undefined')look.feel('off',false);};
  hear.onclick=async()=>{
    if(!clip.paused){clip.pause();clip.currentTime=0;return;}
    hear.setAttribute('aria-pressed','true');hear.textContent=tr('stopLbl');
    if(typeof look!=='undefined')look.feel('talking',false);
    said.replaceChildren(line('How are we looking on fuel?','you'),line('Short answer: tight. You’ve got about ten laps’ worth in the tank and fifteen laps still to run. So unless something changes, you’ll need to save fuel, pit, or both to make it.'),line('Recorded in a test, with a made-up race.','from'));
    try{await clip.play();}catch(e){if(e.name!=='AbortError'){quiet();said.append(line('The recording didn’t load. Try again in a moment.','from'));}}
  };
  clip.addEventListener('pause',quiet);clip.addEventListener('ended',quiet);
}

// Meet Paul / Pauline (P108-26): sample Crew Chief lines, spoken by the browser's own voice.
// assets/ holds only the James fuel clip, so no voice files are invented here — speech synthesis only.
const meetBtns=[...document.querySelectorAll('[data-line]')];
if(meetBtns.length){
  const meetSaid=document.getElementById('meet-said');
  for(const btn of meetBtns)btn.onclick=()=>{
    for(const b of meetBtns)b.setAttribute('aria-pressed',String(b===btn));
    const lineText=btn.dataset.line;
    if('speechSynthesis' in window){
      try{
        speechSynthesis.cancel();
        const u=new SpeechSynthesisUtterance(lineText);
        u.rate=.95;u.pitch=personaPref==='female'?1.08:.88;
        u.onend=()=>btn.setAttribute('aria-pressed','false');
        u.onerror=()=>btn.setAttribute('aria-pressed','false');
        speechSynthesis.speak(u);
      }catch{btn.setAttribute('aria-pressed','false');}
    }else btn.setAttribute('aria-pressed','false');
    if(meetSaid){
      const b=document.createElement('b');b.textContent=NAMES[personaPref].chief;
      meetSaid.replaceChildren(b,document.createTextNode(`: “${lineText}”`));
    }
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
