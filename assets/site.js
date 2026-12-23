'use strict';
document.getElementById('hero').prepend(look.field());
document.getElementById('james').append(look.orb());
look.feel('talking',false);

const tabs=[...document.querySelectorAll('[role=tab]')],shot=document.getElementById('shot'),picture=shot.querySelector('img');
const show=t=>{
  for(const x of tabs){x.setAttribute('aria-selected',x===t);x.tabIndex=x===t?0:-1;}
  shot.setAttribute('aria-labelledby',t.id);picture.src=t.dataset.src;picture.alt=t.dataset.alt;
};
tabs.forEach((t,i)=>{
  t.onclick=()=>show(t);
  t.onkeydown=e=>{const by={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(!by)return;e.preventDefault();const to=tabs[(i+by+tabs.length)%tabs.length];show(to);to.focus();};
});
addEventListener('load',()=>tabs.forEach(t=>{new Image().src=t.dataset.src;}));
