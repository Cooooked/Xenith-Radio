'use strict';
// The menu on a phone. Without this script the links in the page still work, and every page is linked from the footer or the header.
document.documentElement.classList.add('js');
const menu=document.getElementById('menu'),nav=document.getElementById('nav');
const open=on=>{nav.classList.toggle('open',on);menu.setAttribute('aria-expanded',on);};
menu.onclick=()=>open(!nav.classList.contains('open'));
nav.addEventListener('click',e=>{if(e.target.closest('a'))open(false);});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('header'))open(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){open(false);menu.focus();}});
