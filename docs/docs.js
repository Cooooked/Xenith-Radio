'use strict';
// The guide. The English page is written into index.html, so it reads without this script. Here it is searched, and drawn again
// when the language or the voices change. The same drawing code builds the page (see the app repository, tools/site-guide).
const guide=(()=>{
  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const yes='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9"/></svg>',no='<svg class="no" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 10h8"/></svg>';
  function draw(d,names){
    // **bold**, `code`, [words](link) and [[a name on the screen]]
    const say=s=>esc(s).replace(/\{(engineer|chief)\}/g,(m,k)=>names[k])
      .replace(/\[\[(.+?)\]\]/g,'<b class="ui">$1</b>').replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/`(.+?)`/g,'<code dir="ltr">$1</code>')
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,'<a href="$2">$1</a>');
    const list=(tag,cls,items)=>`<${tag} class="${cls}">${items.map(i=>`<li>${say(i)}</li>`).join('')}</${tag}>`;
    const table=rows=>{
      const [head,...body]=rows;
      return `<table class="facts${head.length>2?' pairs':''}"><thead><tr>${head.map(h=>`<th scope="col">${say(h)}</th>`).join('')}</tr></thead><tbody>${body.map(r=>`<tr>${r.map((c,i)=>i?`<td data-th="${say(head[i]).replace(/<[^>]+>/g,'')}">${say(c)}</td>`:`<th scope="row">${say(c)}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
    };
    const ticks=rows=>{
      const [head,...body]=rows,mark=v=>v?`${yes}<span class="visually-hidden">${esc(d.yes)}</span>`:`${no}<span class="visually-hidden">${esc(d.no)}</span>`;
      return `<table class="ticks"><thead><tr>${head.map((h,i)=>i?`<th scope="col">${say(h)}</th>`:'<td></td>').join('')}</tr></thead><tbody>${body.map(([t,...v])=>`<tr><th scope="row">${say(t)}</th>${v.map(x=>`<td>${mark(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    };
    const block=([kind,v])=>kind==='p'?`<p>${say(v)}</p>`:kind==='note'?`<p class="note">${say(v)}</p>`:kind==='steps'?list('ol','do',v):kind==='list'?list('ul','points',v):kind==='table'?table(v):ticks(v);
    const of=g=>d.topics.filter(t=>t.g===g);
    return {
      contents:d.groups.map((g,i)=>`<div><h2>${say(g)}</h2><ul>${of(i).map(t=>`<li><a href="#${t.id}">${say(t.t)}</a></li>`).join('')}</ul></div>`).join(''),
      topics:d.groups.map((g,i)=>`<section class="part"><h2>${say(g)}</h2>${of(i).map(t=>`<article id="${t.id}"><h3>${say(t.t)}</h3>${t.b.map(block).join('')}</article>`).join('')}</section>`).join(''),
      say
    };
  }
  return {draw};
})();
if(typeof module!=='undefined')module.exports=guide;
else(()=>{
  const $=id=>document.getElementById(id),find=$('guide-find'),none=$('guide-none'),topics=$('guide-topics'),list=$('guide-list'),fold=$('guide-fold'),page=$('main');
  const version=document.currentScript?.src.split('?')[1]||'',books=window.DOCS=window.DOCS||{};
  let shown='en|male',turn=0;
  const load=lang=>new Promise((done,fail)=>{
    if(books[lang])return done(books[lang]);
    const s=document.createElement('script');s.src=`content/${lang}.js${version&&'?'+version}`;s.onload=()=>books[lang]?done(books[lang]):fail();s.onerror=fail;document.head.append(s);
  });

  // On a phone the list is folded away until it's wanted, and folds again once a topic is chosen.
  const wide=matchMedia('(min-width:1001px)'),fit=()=>{fold.open=wide.matches;};
  wide.addEventListener('change',fit);fit();
  list.addEventListener('click',e=>{if(e.target.closest('a')&&!wide.matches)fold.open=false;});

  // ---- another language or the other voices
  async function change(){
    const want=langPref+'|'+personaPref,mine=++turn;if(want===shown)return page.classList.remove('waiting');
    let d;try{d=await load(langPref);}catch{return page.classList.remove('waiting');}
    if(mine!==turn)return;
    const out=guide.draw(d,NAMES[personaPref]),at=location.hash.slice(1),here=at?$(at)?.getBoundingClientRect().top:null;
    $('guide-title').innerHTML=out.say(d.title);$('guide-lead').innerHTML=out.say(d.lead);
    find.placeholder=d.search;$('guide-find-name').textContent=d.search;none.textContent=d.none;$('guide-contents').textContent=d.contents;list.setAttribute('aria-label',d.contents);
    list.innerHTML=out.contents;topics.innerHTML=out.topics;document.title=`${d.title} | Xenith Radio`;
    shown=want;page.classList.remove('waiting');filter();watch();
    // Translations differ in length: whoever came for one answer keeps it where it was.
    if(here!=null&&$(at))scrollBy({top:$(at).getBoundingClientRect().top-here,behavior:'instant'});
  }

  // ---- search: every word has to be there, in any order
  const flat=s=>s.toLocaleLowerCase(langPref).normalize('NFKD').replace(/\p{M}/gu,'').replace(/[’‘]/g,"'");
  function filter(){
    const words=flat(find.value).split(/\s+/).filter(Boolean);let any=false;
    for(const part of topics.children){
      let some=false;
      for(const t of part.querySelectorAll('article')){
        const text=flat(t.textContent),hit=words.every(w=>text.includes(w));
        t.hidden=!hit;list.querySelector(`a[href="#${t.id}"]`).parentElement.hidden=!hit;some||=hit;
      }
      part.hidden=!some;any||=some;
    }
    for(const g of list.children)g.hidden=![...g.querySelectorAll('li')].some(l=>!l.hidden);
    none.hidden=any;
  }
  find.addEventListener('input',filter);
  $('guide-search').addEventListener('submit',e=>{e.preventDefault();const first=[...topics.querySelectorAll('article')].find(t=>!t.hidden&&!t.parentElement.hidden);if(find.value.trim()&&first){find.blur();first.scrollIntoView();}});
  // A link to a topic the search has put away brings everything back first.
  const reveal=()=>{const t=$(location.hash.slice(1));if(t?.hidden||t?.parentElement.hidden){find.value='';filter();t.scrollIntoView();}};
  addEventListener('hashchange',reveal);

  // ---- where you are in the list
  let seen=null;
  function watch(){
    seen?.disconnect();if(!('IntersectionObserver' in window))return;
    const mark=id=>list.querySelectorAll('a').forEach(a=>{
      if(a.hash!=='#'+id)return a.removeAttribute('aria-current');
      a.setAttribute('aria-current','true');
      // The list is longer than most windows. It follows along by itself, and only it moves.
      const box=fold.parentElement,b=box.getBoundingClientRect(),r=a.getBoundingClientRect();
      if(wide.matches&&(r.top<b.top+20||r.bottom>b.bottom-70))box.scrollTop+=r.top-b.top-b.height*.4;
    });
    seen=new IntersectionObserver(all=>{for(const e of all)if(e.isIntersecting)mark(e.target.id);},{rootMargin:'-12% 0px -76% 0px'});
    topics.querySelectorAll('article').forEach(t=>seen.observe(t));
  }
  document.addEventListener('xenith:applied',change);change();watch();
})();
