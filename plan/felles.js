/* Tråkk · Planlegg: det skjermene har felles. Ikoner, tegning av økter, økta med ord, og en enkel måte å oppdatere skjermen på */
(function(root){
'use strict';
const K=root.TraakkKjerne;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const cap=t=>t?t.charAt(0).toUpperCase()+t.slice(1):'';

/* ---------- ikoner ---------- */
const ic=(d,w=2)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
const I={
  swim:ic('<path d="M2.5 18.5c1.6 1.4 3.2 1.4 4.8 0s3.1-1.4 4.7 0 3.1 1.4 4.7 0 3.2-1.4 4.8 0M3 14.6l6.2-5.2 5.3 4.8M9.2 9.4l4.2-2.8"/><circle cx="18" cy="9.6" r="2.1"/>'),
  ride:ic('<circle cx="5.5" cy="17" r="3.5"/><circle cx="18.5" cy="17" r="3.5"/><path d="M15 6h2l1.5 11M5.5 17 9 9h7l-4.5 8H5.5M9 9 8 6.5"/>'),
  run:ic('<circle cx="14.5" cy="4" r="2"/><path d="M13 7.5 11 13M8 10.5l3-2.5 2-.5 2.5 3 3-.5M11 13l3 3-1 5M11 13l-2 4-4 1"/>'),
  str:ic('<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',2.2),
  other:ic('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  brick:ic('<path d="M9.5 14.5l5-5M8 11l-2.2 2.2a3.5 3.5 0 0 0 5 5L13 16M16 13l2.2-2.2a3.5 3.5 0 0 0-5-5L11 8"/>'),
  race:ic('<path d="M5 21V4M5 4.5c4-2.4 7 2 14 0v9c-7 2-10-2.4-14 0"/>'),
  note:ic('<path d="M6 3.5h8.5L19 8v12.5H6zM14 3.5V8.5h5M9 13h7M9 16.5h5"/>'),
  off:ic('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>'),
  sick:ic('<path d="M10 4.5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0zM12 9v8"/>'),
  rest:ic('<path d="M19.5 14.5A8 8 0 0 1 9.5 4.500a8 8 0 1 0 10 10z"/>'),
  plus:ic('<path d="M12 5v14M5 12h14"/>',2.4),
  minus:ic('<path d="M5 12h14"/>',2.4),
  more:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  left:ic('<path d="M15 5l-7 7 7 7"/>',2.4),right:ic('<path d="M9 5l7 7-7 7"/>',2.4),up:ic('<path d="M6 14.500l6-6 6 6"/>',2.4),down:ic('<path d="M6 9.500l6 6 6-6"/>',2.4),
  undo:ic('<path d="M8.500 5 4 9.500 8.500 14M4.500 9.500H14a5.500 5.500 0 0 1 0 11H9"/>',2.2),
  sync:ic('<path d="M20 11a8 8 0 0 0-14.300-4M4 4v4h4M4 13a8 8 0 0 0 14.300 4M20 20v-4h-4"/>'),
  star:ic('<path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/>'),
  starOn:'<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/></svg>',
  ok:ic('<path d="M5 12.500l4.500 4.500L19 7.500"/>',3),
  cal:ic('<rect x="4" y="5.500" width="16" height="14.500" rx="3"/><path d="M4 10.500h16M8.500 3v4M15.500 3v4"/>'),
  lock:ic('<rect x="5.500" y="10.500" width="13" height="9.500" rx="2.500"/><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500"/>'),
  grip:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.700"/><circle cx="15" cy="6" r="1.700"/><circle cx="9" cy="12" r="1.700"/><circle cx="15" cy="12" r="1.700"/><circle cx="9" cy="18" r="1.700"/><circle cx="15" cy="18" r="1.700"/></svg>',
  x:ic('<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>',2.4),
  warn:ic('<path d="M12 4 2.800 19.500h18.400zM12 10v4.500M12 17.200v.1"/>'),
  chat:ic('<path d="M5.500 4.500h13A2.500 2.500 0 0 1 21 7v7.500a2.500 2.500 0 0 1-2.500 2.500H12l-4.500 3.500V17h-2A2.500 2.500 0 0 1 3 14.500V7a2.500 2.500 0 0 1 2.500-2.500z"/>'),
  book:ic('<path d="M5 4.500h4.500v15H5zM9.500 4.500H14v15H9.500zM14.500 5.500l4-1 3 14.500-4 1z"/>'),
  play:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.500v15a1 1 0 0 0 1.500.86l12.500-7.500a1 1 0 0 0 0-1.720L8.500 3.640A1 1 0 0 0 7 4.500z"/></svg>'
};
const SI=s=>I[s]||I.other;

/* ---------- lett, moderat, hard ----------
   tre små søyler, så merket kan leses uten farger */
const tagI=(t,txt)=>t?'<span class="tgi t'+(K.TAGS.indexOf(t)+1)+'"'+(txt?'':' role="img" aria-label="'+cap(t)+'"')+'><i></i><i></i><i></i>'+(txt?'<b>'+cap(t)+'</b>':'')+'</span>':'';

/* ---------- økta som graf ----------
   Bredden er tid, høyden er innsats i prosent av terskelen og fargen er sonen. 0 = helt stille (hvile i svømming) */
const RNG={ride:[35,125],run:[46,118],swim:[60,112]};
const yOf=(sport,p)=>{const r=RNG[sport]||RNG.ride;return K.clamp((p-r[0])/(r[1]-r[0]),.08,1)};
const secOf=(s,sport,th,cfg)=>{if(s.sec!=null)return s.sec+(s.ar||0);const v=K.speed(s,sport,th,cfg);return (v>0?s.m/v:0)+(s.ar||0)};
function shape(items,sport,th,cfg){
  const L=[];let T=0;
  for(const {s,i,j,rep} of K.flat(items)){
    const sec=secOf(s,sport,th,cfg),[a,b]=K.effort(s,sport,th,cfg),still=!a&&!b,m=(a+b)/2;
    L.push({s,i,j,rep:rep||0,sec,x:T,a:still?.05:yOf(sport,s.ramp?a:m),b:still?.05:yOf(sport,s.ramp?b:m),z:still?0:K.zoneOf(sport,K.MAIN[sport]||'p',m,cfg)});T+=sec;
  }
  for(const q of L){q.w=T?q.sec/T:0;q.x=T?q.x/T:0}
  return {L,T};
}
const poly=(q,h,gap)=>{const x0=q.x*1000,x1=(q.x+q.w)*1000,g=Math.min(gap,(x1-x0)*.15),f=v=>v.toFixed(1);return f(x0)+','+h+' '+f(x0)+','+f(h-q.a*h)+' '+f(x1-g)+','+f(h-q.b*h)+' '+f(x1-g)+','+h};
/* liten graf til kort og lister */
function mini(items,sport,th,cfg,h=30){
  const {L}=shape(items,sport,th,cfg);if(!L.length)return '';
  return '<svg class="prof" viewBox="0 0 1000 '+h+'" preserveAspectRatio="none" aria-hidden="true">'+L.map(q=>'<polygon class="z'+q.z+'" points="'+poly(q,h,5)+'"/>').join('')+'</svg>';
}

/* ---------- økta med ord ---------- */
const len=(s,sport)=>s.m!=null?K.kmTxt(s.m,sport):K.hx(s.sec);
const zone=(s,sport,th,cfg)=>{const [a,b]=K.effort(s,sport,th,cfg);return a||b?K.zoneOf(sport,K.MAIN[sport]||'p',(a+b)/2,cfg):0};
/* «I3 · 220–240 W» */
function aimTxt(s,sport,th,cfg){
  if(!s.t)return s.kind==='r'?'':s.free||sport==='ride'?'uten mål':'';
  const l=K.live({...s.t,ramp:s.ramp},sport,th),z=s.t.m==='s'&&s.t.u==='abs'&&!((th&&th[sport])||{}).s?0:zone(s,sport,th,cfg);return [s.ramp?'rampe':z?'I'+z:'',l].filter(Boolean).join(' · ');
}
const KIND={w:{ride:'oppvarming',run:'oppvarming',swim:'innsvømming'},c:{ride:'nedtrapping',run:'nedjogg',swim:'utsvømming'},r:{ride:'pause',run:'pause',swim:'hvile'}};
const kindTxt=(k,sport)=>k?(KIND[k][sport]||KIND[k].ride):'';
/* én rad: [hovedtekst, detaljer] */
function rowTxt(x,sport,th,cfg){
  if(x.k==='t')return [x.txt.split('\n')[0],''];
  if(x.k==='r'){
    const w=x.steps.filter(s=>s.kind!=='r'),r=x.steps.filter(s=>s.kind==='r'),m=w.length?w:x.steps;
    return [(x.name?x.name+': ':'')+x.n+' × '+(m.length>1?'('+m.map(s=>len(s,sport)).join(' + ')+')':m[0]?len(m[0],sport):''),
      [m.map(s=>[s.txt,aimTxt(s,sport,th,cfg)].filter(Boolean).join(', ')).filter(Boolean).join(' + '),w.length&&r.length?kindTxt('r',sport)+' '+r.map(s=>len(s,sport)).join(' + '):''].filter(Boolean).join(' · ')];
  }
  return [len(x,sport)+(x.kind?' '+kindTxt(x.kind,sport):''),[x.kind==='r'&&/^(hvile|pause)$/i.test(x.txt)?'':x.txt,aimTxt(x,sport,th,cfg),x.cad?x.cad.join('–').replace(/^(\d+)–\1$/,'$1')+(x.spm?' steg/min':' rpm'):''].filter(Boolean).join(' · ')];
}
const wordList=(items,sport,th,cfg)=>(items||[]).filter(x=>!(x.k==='t'&&/^hoveddel$/i.test(x.txt))).map(x=>rowTxt(x,sport,th,cfg));

/* ---------- oppdatere skjermen ----------
   put(el, html) endrer bare det som er forskjellig. Da beholdes fokus, markør, rulling og fingeren på en knapp, også når alt regnes ut på nytt. */
function morph(a,b){
  for(const {name,value} of [...b.attributes])if(a.getAttribute(name)!==value)a.setAttribute(name,value);
  for(const {name} of [...a.attributes])if(!b.hasAttribute(name))a.removeAttribute(name);
  /* data-keyed: barna har data-k og beholder sin egen node selv om noe kommer til eller blir borte foran dem. Da mister ikke feltet du skriver i, tastaturet */
  if(a.dataset&&a.dataset.keyed!=null){
    const N=[...b.childNodes].filter(y=>y.nodeType===1),want=new Set(N.map(y=>y.dataset.k));
    for(const x of [...a.childNodes])if(x.nodeType!==1||!want.has(x.dataset.k))x.remove();
    N.forEach((y,i)=>{
      const f=[...a.children].find(c=>c.dataset.k===y.dataset.k),at=a.children[i]||null;
      if(!f){a.insertBefore(y,at);return}
      if(f!==at){
        /* flytt det som står foran, bak, i stedet for å flytte noden som kan ha fokus */
        while(a.children[i]&&a.children[i]!==f)a.append(a.children[i]);
      }
      if(!f.isEqualNode(y))morph(f,y);
    });
    return;
  }
  const A=[...a.childNodes],B=[...b.childNodes];
  B.forEach((y,i)=>{
    const x=A[i];
    if(!x)a.append(y);
    else if(x.nodeName!==y.nodeName||x.nodeType===1&&x.id!==y.id)x.replaceWith(y);
    else if(x.nodeType===3){if(x.data!==y.data)x.data=y.data}
    else if(x.nodeType===1&&!x.isEqualNode(y))morph(x,y);
  });
  for(let i=B.length;i<A.length;i++)A[i].remove();
}
function put(el,html){
  const t=el.cloneNode(false);t.innerHTML=html;morph(el,t);
  /* feltene viser det som gjelder nå, bortsett fra det du skriver i */
  for(const f of el.querySelectorAll('input,textarea,select')){
    if(f===document.activeElement&&f.type!=='checkbox')continue;
    if(f.type==='checkbox'){if(f.checked!==f.defaultChecked)f.checked=f.defaultChecked}
    else if(f.tagName==='SELECT'){const o=[...f.options].find(q=>q.defaultSelected);if(o&&!o.selected)o.selected=true}
    else if(f.type!=='file'&&f.value!==f.defaultValue)f.value=f.defaultValue;
  }
}
/* knapper med data-rep gjentas når de holdes inne */
function hold(el){
  let t=null,on=false;const stop=()=>{clearTimeout(t);t=null};
  el.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-rep]');if(!b||e.button)return;on=false;stop();
    const tick=n=>{if(!b.isConnected||b.disabled)return stop();on=true;b.click();t=setTimeout(()=>tick(n+1),n>10?55:120)};t=setTimeout(()=>tick(0),430)});
  for(const n of ['pointerup','pointercancel','blur','touchend'])addEventListener(n,stop);
  el.addEventListener('click',e=>{if(on&&e.isTrusted&&e.target.closest('[data-rep]')){on=false;e.stopImmediatePropagation();e.preventDefault()}},true);
}
/* valg ved siden av hverandre */
const seg=(act,opts,cur,label)=>'<div class="segc" role="group"'+(label?' aria-label="'+esc(label)+'"':'')+'>'+opts.map(([v,t])=>'<button data-a="'+act+':'+v+'"'+(String(v)===String(cur)?' class="act" aria-pressed="true"':' aria-pressed="false"')+'>'+t+'</button>').join('')+'</div>';
const uid=()=>root.crypto&&crypto.randomUUID?crypto.randomUUID():'t'+Date.now().toString(36)+Math.random().toString(36).slice(2,10)+Math.random().toString(36).slice(2,10);

root.TraakkFelles={esc,cap,I,SI,tagI,RNG,yOf,secOf,shape,poly,mini,len,zone,aimTxt,kindTxt,rowTxt,wordList,put,hold,seg,uid};
})(self);
