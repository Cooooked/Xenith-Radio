'use strict';
// Three questions and a straight answer. Nothing leaves the page unless someone asks to join, and only then if the list is open.
const $=id=>document.getElementById(id),fit=$('fit'),LIST=fit.dataset.list,KEY='xenith-trial';
const steps=[...fit.querySelectorAll('.step')];let step=0;
const picked=n=>[...fit.querySelectorAll(`[name=${n}]:checked`)].map(i=>i.value);
const shelf={get(){try{return localStorage.getItem(KEY)||'';}catch{return '';}},set(v){try{v?localStorage.setItem(KEY,v):localStorage.removeItem(KEY);}catch{}}};
const view=id=>{for(const x of ['fit','answer','joined','left'])$(x).hidden=x!==id;if(id!=='fit'){$(id).focus();scrollTo(0,0);}};
const wrong=(id,t='')=>{$(id).textContent=t;};

function turn(to){
  step=to;steps.forEach((s,i)=>s.hidden=i!==to);wrong('wrong');
  $('steps').textContent=`Question ${to+1} of ${steps.length}`;$('back').hidden=!to;$('next').textContent=to===steps.length-1?'See the answer':'Next';
}
const move=to=>{turn(to);steps[to].querySelector('input').focus();};
for(const i of fit.querySelectorAll('[name=sim]'))i.onchange=()=>{$('which').hidden=i.value==='iracing';wrong('wrong');};
$('back').onclick=()=>move(step-1);
fit.onsubmit=e=>{
  e.preventDefault();
  if(step===0&&!picked('sim').length)return wrong('wrong','Pick one to carry on.');
  step<steps.length-1?move(step+1):answer();
};

function answer(){
  const sim=picked('sim')[0],kit=picked('kit'),has=k=>kit.includes(k),other=$('othersim').value.trim();
  const rows=[
    [sim!=='other','iRacing','James reads its live data and its lap recordings.',`He can’t read ${other||'other sims'} yet. iRacing is the only one that works.`],
    [has('windows'),'Windows 10 or 11','The app runs on the PC you race on.','The app only runs on Windows.'],
    [has('microphone'),'A microphone','Talk normally. There are no set phrases.','Without one you can only type to him.'],
    [has('headphones'),'Headphones','He won’t hear himself.','On speakers he can hear his own voice and stop mid-sentence.'],
    [has('internet'),'Internet','His voice runs online.','He goes quiet if the connection drops. Your laps are still recorded.']];
  const must=rows.slice(0,2).every(r=>r[0]),all=rows.every(r=>r[0]);
  $('verdict').textContent=!must?'Not yet, sorry.':all?'Yes. James would suit you.':'Nearly.';
  $('because').textContent=!must?'James isn’t ready for your setup today.':all?'You have everything he needs.':'He’d run on your PC. These would make him better.';
  $('list').replaceChildren(...rows.map(([ok,name,yes,no])=>{const li=document.createElement('li'),b=document.createElement('b');if(!ok)li.className='no';b.textContent=name;li.append(b,ok?yes:no);return li;}));
  $('join').hidden=!LIST;$('closed').hidden=!!LIST;view('answer');
}
$('again').onclick=()=>{fit.reset();$('which').hidden=true;view('fit');move(0);};

async function send(path,body){
  let r;try{r=await fetch(LIST+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});}
  catch{throw Error('It didn’t send, so nothing was saved. Check your connection and try again.');}
  let said;try{said=await r.json();}catch{throw Error('The list isn’t answering. Try again in a few minutes.');}
  if(!said.ok)throw Object.assign(Error(said.why||'It didn’t save. Try again in a minute.'),{field:said.field});
  return said;
}
$('join').onsubmit=async e=>{
  e.preventDefault();const box=$('email'),mail=box.value.trim();wrong('wrong2');box.removeAttribute('aria-invalid');
  const bad=t=>{box.setAttribute('aria-invalid','true');wrong('wrong2',t);box.focus();};
  if(!mail)return bad('Type your email address first.');
  if(!/^\S+@\S+\.\S{2,}$/.test(mail))return bad('That doesn’t look like an email address.');
  $('send').disabled=true;$('send').textContent='Sending…';
  try{
    const sim=picked('sim')[0],other=$('othersim').value.trim();
    const {leave}=await send('/interest',{email:mail,sims:other?`${sim}: ${other}`:sim,setup:picked('kit').join(', '),wants:picked('want').join(', '),drives:$('drives').value,terms:fit.dataset.terms,website:$('website').value});
    shelf.set(leave);$('join').reset();joined();
  }catch(x){x.field==='email'?bad(x.message):wrong('wrong2',x.message);}
  finally{$('send').disabled=false;$('send').textContent='Ask to join';}
};
function joined(){$('link').textContent=`${location.origin}${location.pathname}#leave=${shelf.get()}`;view('joined');}
async function off(key){
  $('leave').disabled=true;wrong('wrong3');
  try{
    const {gone}=await send('/leave',{leave:key});if(shelf.get()===key)shelf.set('');
    $('leftsaid').textContent=gone?'You’re off the list.':'You’re not on the list.';$('leftwhy').textContent=gone?'Your email and answers are deleted.':'This link was already used, or you asked again since and got a newer one.';view('left');
  }catch(x){wrong('wrong3',x.message);}finally{$('leave').disabled=false;}
}
$('leave').onclick=()=>off(shelf.get()||key());
// Opening the link only shows the button. Nothing is removed until it's pressed, so a link scanner can't do it.
const key=()=>/^#leave=([0-9a-f]{40})$/.exec(location.hash)?.[1]||'';
turn(0);
if(LIST&&key()){joined();$('link').textContent=location.href;}else if(LIST&&shelf.get())joined();
