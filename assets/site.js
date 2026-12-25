'use strict';
document.getElementById('hero').prepend(look.field());
document.getElementById('james').append(look.orb());
look.feel('off',false);

const tabs=[...document.querySelectorAll('[role=tab]')],shot=document.getElementById('shot'),picture=shot.querySelector('img');
const show=t=>{
  for(const x of tabs){x.setAttribute('aria-selected',x===t);x.tabIndex=x===t?0:-1;}
  shot.setAttribute('aria-labelledby',t.id);picture.src=t.dataset.src;picture.alt=t.dataset.alt;
  document.getElementById('shown').textContent=t.querySelector('span').textContent;
};
tabs.forEach((t,i)=>{
  t.onclick=()=>show(t);
  t.onkeydown=e=>{const by={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(!by)return;e.preventDefault();const to=tabs[(i+by+tabs.length)%tabs.length];show(to);to.focus();};
});
addEventListener('load',()=>tabs.forEach(t=>{new Image().src=t.dataset.src;}));

// A picture on its own. It opens at real size on a phone, where the whole window would be too small to read.
const viewer=document.getElementById('viewer'),pan=document.getElementById('pan'),big=document.getElementById('vimg'),real=document.getElementById('vsize');
const sized=(on,x=.5,y=.5)=>{pan.classList.toggle('real',on);real.setAttribute('aria-pressed',on);pan.scrollLeft=pan.scrollWidth*x-pan.clientWidth/2;pan.scrollTop=pan.scrollHeight*y-pan.clientHeight/2;};
document.getElementById('open').onclick=()=>{
  const t=tabs.find(x=>x.getAttribute('aria-selected')==='true');big.src=t.dataset.src;big.alt=t.dataset.alt;document.getElementById('vname').textContent=t.querySelector('b').textContent;
  document.body.style.overflow='hidden';viewer.showModal();sized(innerWidth<900,.25,.6);
};
real.onclick=()=>sized(!pan.classList.contains('real'));
big.onclick=e=>{const r=big.getBoundingClientRect();sized(!pan.classList.contains('real'),(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);};
document.getElementById('vclose').onclick=()=>viewer.close();
viewer.addEventListener('close',()=>{document.body.style.overflow='';document.getElementById('open').focus();});

// The film. It has no sound and starts by itself when it comes into view. The four buttons jump to a part of it.
const film=document.getElementById('film'),parts=[...document.querySelectorAll('#parts button')],times={compare:0,zoom:6.13,ask:12.13,keep:21.13};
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

// A real answer in James's own voice, with the words on screen.
const hear=document.getElementById('hear'),clip=document.getElementById('clip'),said=document.getElementById('said'),usual=[...said.childNodes];
const line=(t,c)=>{const p=document.createElement('p');p.textContent=t;if(c)p.className=c;return p;};
const quiet=()=>{hear.setAttribute('aria-pressed','false');hear.textContent='Hear James';said.replaceChildren(...usual);look.feel('off',false);};
hear.onclick=async()=>{
  if(!clip.paused){clip.pause();clip.currentTime=0;return;}
  hear.setAttribute('aria-pressed','true');hear.textContent='Stop';
  look.feel('talking',false);
  said.replaceChildren(line('How are we looking on fuel?','you'),line('Short answer: tight. You’ve got about ten laps’ worth in the tank and fifteen laps still to run. So unless something changes, you’ll need to save fuel, pit, or both to make it.'),line('Recorded in a test, with a made-up race.','from'));
  try{await clip.play();}catch(e){if(e.name!=='AbortError'){quiet();said.append(line('The recording didn’t load. Try again in a moment.','from'));}}
};
clip.addEventListener('pause',quiet);clip.addEventListener('ended',quiet);

// Privacy-preserving download CTA click tracking (P107-05): non-blocking, anonymous first-party browser ID, isolated QA path (?qa=1).
(()=>{
  const API='https://xenith-radio-beta.azurewebsites.net';
  const RELEASE='0.8.0-preview.109';
  const qs=new URLSearchParams(location.search);
  if(qs.get('qa')==='1')try{localStorage.setItem('xenith_qa_test','1');}catch{}
  else if(qs.get('qa')==='0')try{localStorage.removeItem('xenith_qa_test');}catch{}
  const isQa=()=>{try{return qs.get('qa')==='1'||localStorage.getItem('xenith_qa_test')==='1';}catch{return qs.get('qa')==='1';}};
  const visitor=()=>{
    try{
      let id=localStorage.getItem('xenith_dl_vid');
      if(!id){id=(crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+Date.now().toString(36));localStorage.setItem('xenith_dl_vid',id);}
      return id;
    }catch{return '';}
  };
  let lastAt=0;
  for(const a of document.querySelectorAll('a[download],a[href*="Xenith-Radio-Setup.exe"]')){
    a.addEventListener('click',()=>{
      const now=Date.now();
      if(now-lastAt<1500)return;
      lastAt=now;
      const body=JSON.stringify({visitorId:visitor(),release:RELEASE,page:location.pathname||'/',qaTest:isQa()});
      try{fetch(API+'/v1/events/download',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true}).catch(()=>{});}catch{}
    });
  }
})();
