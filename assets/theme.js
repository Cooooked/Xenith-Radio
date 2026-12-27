'use strict';
// Dark or light. Loaded in the head, before anything is painted, so a page never flashes the other one. Until someone presses the
// button the site follows what their own computer is set to; after that it remembers the choice on this device.
(()=>{
  const root=document.documentElement,KEY='xenith_theme',system=matchMedia('(prefers-color-scheme:dark)');
  const picked=()=>{try{const v=localStorage.getItem(KEY);return v==='dark'||v==='light'?v:null;}catch{return null;}};
  let now=picked()||(system.matches?'dark':'light');
  function label(){
    const key=now==='dark'?'themeToLight':'themeToDark',words=window.I18N?.[key]?.[root.lang.split('-')[0]]||(now==='dark'?'Switch to the light theme':'Switch to the dark theme');
    for(const b of document.querySelectorAll('.theme-switch')){b.dataset.i18nAttr=`aria-label:${key},title:${key}`;b.title=words;b.setAttribute('aria-label',words);}
  }
  function wear(v){
    const changed=v!==now;now=v;root.dataset.theme=v;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content',v==='dark'?'#111114':'#f0f0f0');
    label();if(changed)document.dispatchEvent(new Event('xenith:theme'));
  }
  wear(now);
  document.addEventListener('DOMContentLoaded',()=>{
    label();
    for(const b of document.querySelectorAll('.theme-switch'))b.onclick=()=>{const v=now==='dark'?'light':'dark';try{localStorage.setItem(KEY,v);}catch{}wear(v);};
  });
  system.addEventListener('change',()=>{if(!picked())wear(system.matches?'dark':'light');});
  // Another tab changed it.
  addEventListener('storage',e=>{if(e.key===KEY)wear(picked()||(system.matches?'dark':'light'));});
})();
