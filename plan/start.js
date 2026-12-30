/* Tråkk · Planlegg: trykk, dra og slipp, tastatur og oppstart */
(function(root){
'use strict';
const P=root.TraakkPlanDel,{st,K,U,O,BASE}=P;
let inited=false,seen='';
const isShown=()=>!!P.el&&!P.el.hidden;
/* hvem kalenderen hører til, uten å lagre nøkkelen en gang til */
const who=()=>{let h=2166136261;for(const c of (P.S.key||'')+'|'+(P.S.ath||'0'))h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0).toString(36)};
/* ny nøkkel eller annen utøver: det som er hentet, og endringer på økter som ligger der, gjelder ikke lenger. Nye økter beholdes, og en plan du har endret, blir en ny plan */
function fresh(){st.gen++;st.back=null;for(const k of ['planCal','planFold'])P.C.DB.put('kv',null,k).catch(()=>{});st.base=[];st.fit=null;st.acts=P.S.key?[]:local();st.fold=null;st.fAt=st.fBad=0;st.at=0;st.err='';st.undo=[];Object.assign(st.D,{mod:{},del:{},was:{},clash:{}});delete st.D.bort;for(const k in st.D.lib)if(st.D.lib[k].wid)delete st.D.lib[k];for(const k in st.D.plans){const p=st.D.plans[k]=P.whole(st.D.plans[k]);for(const q of ['fid','sent','tried','tn'])delete p[q]}if(st.ed&&st.ed.on){P.loose(st.ed);P.keepEd()}P.dropLinks();P.keep();seen=who();P.C.DB.put('kv',seen,'planWho').catch(()=>{});delete P.Z.icu;P.saveZ()}
/* uten nøkkel er det øktene på enheten som teller som gjort */
const local=()=>P.C.hist().map(m=>{const d=new Date(m.start),p=n=>String(n).padStart(2,'0');return {id:m.id,date:d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()),time:p(d.getHours())+':'+p(d.getMinutes())+':00',type:m.sport==='run'?'Run':m.sport==='str'?'WeightTraining':'VirtualRide',name:m.name||'',sec:m.dur||0,dist:m.dist||0,load:0,ev:null}});

/* ---------- trykk ---------- */
/* planene og biblioteket hentes på nytt når du går inn på dem, åpner en plan eller kommer tilbake til Tråkk, så det du har laget på en annen enhet, er med */
const plans=()=>{if(P.S.key&&!st.fBusy&&!P.sending()&&(st.ed||st.tab==='plan'||st.tab==='bib')&&Date.now()-st.fAt>15000)P.loadFolders(true)};
const tab=t=>{st.tab=t;st.wz=null;st.q='';P.paint();scrollTo(0,0);plans()};
const go=m=>{const v=P.V();v.mon=m;P.paint()};
const step=d=>{const v=P.V(),M=P.mondays(P.evs());let i=M.indexOf(v.mon);if(i<0){i=M.findIndex(m=>m>v.mon);i=i<0?M.length:i;if(d>0)i--}i+=d;if(M[i])go(M[i]);
  else if(d>0&&!st.ed&&K.diffDays(v.mon,K.monday(P.today()))<7*109)go(K.addDays(v.mon,7))};      // står du utenfor det som vises, går du til nærmeste uke. Framover kan du alltid gå, to år fram
const ACT={
  tab,go,wk:d=>step(+d),now:()=>go(K.monday(P.today())),side:()=>{st.side=!st.side;st.pad=false;P.C.store.set('planSide',st.side);if(st.side)P.loadFolders();P.paint()},load:()=>P.load(),folders:()=>P.loadFolders(true),wm:m=>P.weekSheet(m),key:()=>P.keySheet(),claude:()=>P.claudeSheet(),
  plus:d=>P.plusSheet(d),ev:k=>P.evSheet(k),lib:id=>P.libItem(id),sp:k=>{st.sp=k;P.paint()},undo:()=>P.undo(),review:()=>P.review(),newlib:()=>P.newLib(),
  open:k=>{const d=k.startsWith('b:')&&/^b:(Favoritter|Mine økter|Styrkemaler|Standardøkter)$/.test(k);st.open[k]=!(st.open[k]??d);P.paint()},
  popen:id=>{const f=(st.fold||[]).find(x=>String(x.id)===id);if(f){P.openIcu(f);plans()}},pdup:()=>P.dupPlan(P.outPlan(),P.memoKey()),pcopy:id=>{const f=(st.fold||[]).find(x=>String(x.id)===id);if(f)P.dupPlan(K.planFromIcu(f),f.own?'o:'+f.id:'s:k'+f.id)},pdraft:k=>{const p=st.D.plans[k];if(p)draftSheet(k,p)},
  wiz:()=>{st.wz=P.wzNew();P.paint();scrollTo(0,0)},wzx:()=>{st.wz=null;P.paint()},wzok:()=>{const w=st.wz,p=P.wzPlan(w);if(p){P.C.store.set('mal',w.goal);P.openPlan(p,{start:w.start})}},wzstd:()=>{st.wz.week=null;P.paint()},wztom:()=>{st.wz.week=K.DAGER.map(()=>[]);P.paint()},
  wn:v=>{const [f,d]=v.split(':'),w=st.wz;if(f==='weeks')w.weeks=K.clamp(w.weeks+ +d,2,52);else{w[f]=K.clamp(w[f]+d*.5,1,30);w.set=true;if(w.h1<w.h0)w[f==='h0'?'h1':'h0']=w[f]}P.paint()},
  wv:m=>{st.wz.view=Math.max(0,Math.round(K.diffDays(m,st.wz.start)/7));P.paint()},
  prun:id=>P.openRun(id).then(plans),pout:id=>P.outSheet(id),psync:()=>P.syncSheet(),memo:()=>P.memoOpen(),medit:()=>P.memoEdit(),mck:i=>P.memoTick(i),pclose:()=>P.closeSheet(),psave:()=>P.savePlan(),pplace:()=>P.placeSheet(),addwk:()=>P.edit(D=>{st.ed.p.weeks++},'La til en uke på slutten'),
  zuse:k=>P.zUse(k),zstd:s=>{delete P.Z.cfg[s];P.saveZ();P.paint()},cssuse:()=>{const c=P.cssNow();if(c){P.Z.swim.css=Math.round(c);st.t400=st.t200='';P.saveZ();P.paint()}},csssend:()=>P.cssSend()
};
function draftSheet(k,p){
  P.ark({id:'dr',title:p.name,html:()=>`<p class="xsum">${p.on?'Endret, men ikke sendt: '+P.chgTxt(p):P.draftTxt(p)}.</p><div class="mis">${P.mi('dup','Dupliser')}${P.mi('del',p.on?'Forkast endringene':'Fjern planen','red')}</div>`,foot:()=>'<button class="btn" data-x="open">Åpne</button>',
    on:{open:()=>{P.shut();if(p.on)P.openOwn(p,k);else P.openPlan(p,{draft:k,start:p.start})},dup:()=>{P.shut();P.dupPlan(P.whole(p),p.on?'o:'+p.on:'d:'+k)},del:()=>{P.shut();P.edit(D=>{delete D.plans[k]},p.on?'Planen er som før':P.halv(p)||'Planen er fjernet',st)}}});
}
let mute=false;
function onClick(e){
  if(mute){mute=false;e.stopPropagation();e.preventDefault();return}
  const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const s=b.dataset.a,i=s.indexOf(':'),f=ACT[i<0?s:s.slice(0,i)];if(f)f(i<0?'':s.slice(i+1));
}
function onInput(e){const f=e.target.dataset.f;if(f==='memo')P.memoSet(e.target.value);else if(f==='q'){st.q=e.target.value;P.paint()}else if(f==='pstart')P.setStart(e.target.value);else if(f==='pname'){st.ed.p.name=e.target.value;st.ed.named=true;P.keepEd();P.paint()}}
function onChange(e){
  const el=e.target,f=el.dataset.f||'',[a,b,c,d]=f.split(':'),w=st.wz;let bad='';
  if(a==='w'){if(b==='brick')w.brick=el.checked;else{w[b]=el.value;if(b==='goal'){w.week=null;w.view=0;if(!w.set)P.wzHours(w)}}P.paint()}   // nytt mål: timene regnes på nytt, hvis du ikke har satt dem selv
  else if(a==='wd'){const W=JSON.parse(JSON.stringify(P.wzWeek(w))),L=W[+b];if(el.value)L[+c]=el.value.split(':');else L.splice(+c,1);w.week=W;P.paint()}
  else if(a==='wt'){const cur=P.wzIds(w),x=f.slice(3);w.tpl=el.checked?[...cur,x]:cur.filter(t=>t!==x);P.paint()}
  else if(a==='z')bad=P.zSet(b,el.value);
  else if(a==='b')bad=P.zBound(b,c,d,el.value);
  if(bad){P.C.toast(bad);el.value=el.defaultValue}
}

/* ---------- dra og slipp ----------
   Mus: dra. Fingeren: hold inne litt først, så siden fortsatt kan rulles. «Flytt til …» i arket gjør det samme uten å dra.
   En finger som settes ned mens siden ennå glir etter et sveip, stopper bare glidet: nettleseren lar oss ikke ta over den berøringen. */
let g=null,rolled=-1e9;
const edge=()=>{if(!g||!g.on)return;const h=innerHeight,y=g.y,v=y<90&&y<g.y0-12?-Math.min(14,(90-y)/6):y>h-110&&y>g.y0+12?Math.min(14,(y-h+110)/6):0;     // siden ruller først når du drar mot kanten, ikke når økta bare ligger der
  if(v)scrollBy(0,v);g.raf=requestAnimationFrame(edge);if(v)over()};
function lift(){
  const r=g.el.getBoundingClientRect(),c=g.el.cloneNode(true);g.on=true;c.className+=' ghost';c.removeAttribute('data-a');c.removeAttribute('data-k');c.style.cssText=`width:${Math.min(r.width,260)}px`;
  g.gx=Math.min(g.x-r.left,130);g.gy=Math.min(g.y-r.top,30);g.ghost=c;document.body.append(c);g.el.classList.add('lifted');document.body.classList.add('dragging');if(g.touch&&navigator.vibrate)try{navigator.vibrate(12)}catch{}
  place();edge();
}
const place=()=>{g.ghost.style.transform=`translate(${g.x-g.gx}px,${g.y-g.gy}px) rotate(1.5deg)`};
function over(){
  const t=document.elementFromPoint(g.x,g.y),d=t&&t.closest('[data-d]'),n=t&&t.closest('[data-nav]');
  for(const x of P.body.querySelectorAll('.over'))if(x!==d)x.classList.remove('over');if(d)d.classList.add('over');g.day=d?d.dataset.d:null;
  if(!n){clearInterval(g.nt);g.nt=null}else if(!g.nt)g.nt=setInterval(()=>{step(+n.dataset.nav)},650);
}
function drop(ok){
  const q=g;g=null;if(!q)return;clearTimeout(q.t);clearInterval(q.nt);cancelAnimationFrame(q.raf);if(!q.on)return;
  q.ghost.remove();document.body.classList.remove('dragging');for(const x of P.body.querySelectorAll('.over,.lifted'))x.classList.remove('over','lifted');
  mute=true;setTimeout(()=>{mute=false},60);
  if(!ok||!q.day)return;
  if(q.k)P.move(q.k,q.day);else{const x=P.library().find(l=>l.id===q.lib);if(x)P.edit(D=>P.put1(D,{...P.pickLib(x),date:q.day}),'Lagt til '+P.nm(q.day))}
}
function down(e){
  if(e.button||g||!isShown()||O.isOpen())return;const c=e.target.closest('[data-k],[data-lib]');
  if(c&&P.body.contains(c)&&(c.dataset.k||P.body.querySelector('[data-d]'))){const touch=e.pointerType!=='mouse';if(touch&&performance.now()-rolled<120)return;
    g={el:c,k:c.dataset.k,lib:c.dataset.lib,id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,touch,on:false};if(touch)g.t=setTimeout(()=>{if(g)lift()},320);return}
  /* årshjulet: dra bortover for å bla */
  const s=e.target.closest('[data-strip]');if(!s||!P.body.contains(s))return;const n=s.querySelectorAll('button').length;let last=null;
  const at=x=>{const r=P.body.querySelector('[data-strip]').getBoundingClientRect(),i=K.clamp(Math.floor((x-r.left)/r.width*n),0,n-1),b=P.body.querySelectorAll('[data-strip] button')[i];if(b&&b.dataset.a!==last){last=b.dataset.a;b.click()}};
  const mv=q=>{if(Math.abs(q.clientX-e.clientX)>4||last)at(q.clientX)},up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);if(last){mute=true;setTimeout(()=>{mute=false},60)}};
  addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);
}
function moveP(e){
  if(!g||e.pointerId!==g.id)return;g.x=e.clientX;g.y=e.clientY;const d=Math.hypot(g.x-g.x0,g.y-g.y0);
  if(!g.on){if(g.touch){if(d>9)drop(false);return}if(d<5)return;lift()}
  place();over();
}

/* ---------- oppstart ---------- */
async function restore(){
  const DB=P.C.DB,get=k=>DB.get('kv',k).catch(()=>null),[c,d,f,e,w,m]=await Promise.all(['planCal','planD','planFold','planE','planWho','planNote'].map(get)),me=who();st.memo=m||{};
  /* notater fra planer på intervals.icu ble tidligere tatt for å være økter */
  const fix=L=>{for(const x of L)if(x.cat==='WORKOUT'&&K.isNote(x)){x.cat='NOTE';x.type=''}};
  P.lest(d);if(d){st.D=Object.assign(K.EMPTY(),d);fix(Object.values(st.D.add));for(const p of Object.values(st.D.plans))if(p.items)fix(p.items)}
  const other=!!(w&&w!==me);            // ny nøkkel siden sist: det som var hentet, gjelder ikke. Planen du holdt på med, åpnes likevel
  if(!other){seen=me;if(w!==me)DB.put('kv',me,'planWho').catch(()=>{});
    if(P.S.key&&c&&c.base){st.base=c.base;st.acts=c.acts||[];st.fit=c.fit||null;st.at=c.at||0}
    if(P.S.key&&f&&f.fold){st.fold=f.fold;st.fAt=f.at||0}}
  /* en plan som sto åpen fra før «Dupliser» fantes, og som ikke er endret, åpnes heller på nytt fra lista */
  const old=e&&e.p&&e.src&&!('by' in e)&&P.sig(e)===e.sig;if(old){st.tab='plan';DB.put('kv',null,'planE').catch(()=>{})}
  if(e&&e.p&&!old){st.ed={base:[],...e,undo:[]};st.edId=e.p.id;fix(Object.values(e.D.add));st.tab='plan';
    if(Object.keys(e.D.lib||{}).length){st.D.lib={...e.D.lib,...st.D.lib};e.D.lib={};P.keep();P.keepEd()}}                                             // før havnet økter til biblioteket i planen, og ble aldri sendt
  P.memoTidy();if(other)fresh();
  P.teller();
}
/* et annet vindu har lagret noe: utkastet, notatene og kalenderen leses på nytt, så det ene vinduet ikke skriver over det andre */
let again=0;
async function reread(){
  clearTimeout(again);if(!inited)return;if(P.sending()||g){again=setTimeout(reread,800);return}
  const r0=st.rev,get=k=>P.C.DB.get('kv',k).catch(()=>null),[c,d,m]=await Promise.all(['planCal','planD','planNote'].map(get));if(P.sending()||g||st.rev!==r0){again=setTimeout(reread,st.rev!==r0?60:800);return}      // noe er gjort her imens: det skal ikke skrives over
  const før=st.at?st.base:null,old=st.D,D=d?Object.assign(K.EMPTY(),d):old,lik=JSON.stringify(D)===JSON.stringify(old);
  st.memo=m||{};if(P.S.key&&c&&c.base){st.base=c.base;st.acts=c.acts||[];st.fit=c.fit||null;st.at=c.at||0}
  if(d)P.lest(d);if(!lik){st.D=D;K.follow(old,D,st.base,før);K.rebase(st.base,D);st.undo=[];st.back=null}
  st.gen++;st.rev=(st.rev||0)+1;if(isShown()){P.paint();P.arkNew(!lik)}
}
async function show(){
  P.paint();
  if(!inited){inited=true;await restore()}else if(seen!==who())fresh();
  if(!P.S.key)st.acts=local();
  P.paint();
  if(P.S.key){if(Date.now()-st.at>4*60000)P.load();if(!P.Z.icu||Date.now()-P.Z.icu.at>4*60000)zones();plans()}
}
/* tersklene på intervals.icu hentes på nytt. Siden tegnes bare om når noe er endret (now: når de er byttet i Tråkk) */
function zones(now){
  const k=()=>JSON.stringify({...P.Z.icu,at:0})+P.Z.swim.css,a=k();
  return P.icuZones().then(()=>{if((now||k()!==a)&&isShown()&&!O.isOpen())P.paint()},()=>{});
}
root.TraakkPlan={start(ctx){
  P.init(ctx);Object.assign(P,{isShown,fresh});st.side=ctx.store.get('planSide',false);
  for(const el of [P.body,P.bar]){el.addEventListener('click',onClick);el.addEventListener('input',onInput);el.addEventListener('change',onChange);U.hold(el)}
  U.hold(ctx.xsBody);
  for(const t of ['pointerdown','pointermove','pointerleave'])P.body.addEventListener(t,P.fitHover);
  P.body.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();e.target.blur()}});
  document.addEventListener('pointerdown',down);addEventListener('pointermove',moveP);addEventListener('pointerup',e=>{if(g&&e.pointerId===g.id)drop(true)});addEventListener('pointercancel',e=>{if(g&&e.pointerId===g.id)drop(false)});
  addEventListener('scroll',()=>{rolled=performance.now()},{passive:true,capture:true});
  document.addEventListener('touchmove',e=>{if(g&&g.on){if(e.cancelable)e.preventDefault();else drop(false)}},{passive:false});document.addEventListener('contextmenu',e=>{if(g)e.preventDefault()});
  document.addEventListener('keydown',e=>{
    if(!isShown()||O.isOpen()||!document.getElementById('xs').hidden||!document.getElementById('sheet').hidden)return;
    if(e.key==='Escape'&&g){drop(false);return}if(e.target.matches('input,textarea,select'))return;
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){if(e.shiftKey||!(st.ed||st.tab==='kal'))return;e.preventDefault();P.undo()}            // bare der du ser hva som angres
    else if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&(st.ed||st.tab==='kal')){e.preventDefault();const f=document.activeElement&&document.activeElement.closest('[data-strip]');step(e.key==='ArrowLeft'?-1:1);if(f){const b=P.body.querySelector('[data-strip] [tabindex="0"]');if(b)b.focus()}}
  });
  addEventListener('storage',e=>{if(e.key==='trakk.planV'&&e.newValue){clearTimeout(again);again=setTimeout(reread,60)}});
  /* du kommer tilbake til Tråkk: er kalenderen mer enn noen minutter gammel, hentes den på nytt, og planene med, så det du har gjort på en annen enhet, er med */
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&inited&&isShown()&&P.S.key&&!st.busy&&!g&&!O.isOpen()&&document.getElementById('xs').hidden){if(Date.now()-st.at>4*60000)P.load();plans()}});
  let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(isShown()&&!O.isOpen())P.paint()},120)});
  /* malene i Styrke er hentet eller endret */
  const mal=()=>{if(inited&&isShown()&&!O.isOpen()&&!g&&(st.tab==='bib'||st.wz))P.paint()};
  return {show,mal,zones:()=>zones(true),leave(cb){if(P.sending()){ctx.toast('Vent til alt er sendt');return false}if(O.isOpen()){if(O.isDirty()){O.leave(cb);return false}O.leave(()=>{})}return true}};
}};
})(self);
