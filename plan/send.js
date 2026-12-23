/* Tråkk · Planlegg: se over og send. Alt som endres på intervals.icu, vises her først, og svarene kontrolleres etterpå */
(function(root){
'use strict';
const P=root.TraakkPlanDel,{st,K,U,plural}=P,{esc,I,SI}=U,{ark,shut}=P,BATCH=40;
const $=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms));
let S=null,re=()=>{},open={},shown=new Set();          // S = sendingen som pågår: {n, of, bad (sendt, men bør sjekkes), no (avvist), done, err}
/* økter som er endret begge steder, med feltene det gjelder. «shown» er de som står i oversikten nå. Bare det du har sett der, kan sendes */
const clashes=D=>Object.entries(D.clash||{}).map(([id,f])=>id+':'+[...f].sort());
const noteOf=r=>(r.gone.length?(r.gone.length===1?'«'+r.gone[0]+'» finnes':r.gone.length+' økter finnes')+' ikke lenger på intervals.icu, så endringen er tatt bort.':'Noe er endret på intervals.icu siden sist.')+' Se over en gang til.';

/* ---------- oversikten ---------- */
const T={add:['Ny',I.plus],mod:['Endret',I.sync],del:['Fjernes',I.x]};
const row=(k,name,sub,key,i,warn)=>`<li class="rv ${k}"><span class="rk" title="${T[k][0]}">${T[k][1]}</span><span class="et"><b>${esc(name)}</b><small>${T[k][0]}${sub?' · '+sub:''}</small>${warn?`<small class="cl">${I.warn}${esc(warn)}</small>`:''}</span><button class="rb" data-x="drop:${key}" aria-label="Angre: ${esc(name)}">${I.undo}</button></li>`;
const span=e=>K.dShort(e.date)+(e.end&&e.end>e.date?'–'+K.dShort(e.end):'');
function listHtml(){
  shown=new Set(clashes(st.D));
  const R=K.review(st.base,st.D),D=st.D,g={},one=[];for(const r of R)if(r.k==='add'&&r.grp)(g[r.grp]=g[r.grp]||[]).push(r);else one.push(r);
  const ev=r=>row(r.k,r.name||(K.isW(r)?K.SPORT[K.sportOf(r.type)].n:'Notat'),[r.k==='mod'&&r.what.some(t=>/^Flyttes/.test(t))?'':span(r),...r.what.map(esc)].filter(Boolean).join(' · '),'e|'+r.key,'',r.clash);
  const lib=Object.entries(D.lib||{}).map(([k,x])=>row(x.del?'del':x.wid?'mod':'add',x.name,'biblioteket','l|'+k)),pl=Object.entries(D.plans||{}).map(([k,p])=>row('add',p.name,'treningsplan, '+plural(p.weeks,'uke','uker'),'p|'+k));
  return `${Object.entries(g).map(([n,L])=>{const o=open[n],w=L.filter(K.isW).length;return `<div class="rg"><div class="rgh"><button data-x="grp:${esc(n)}" aria-expanded="${!!o}">${I.right}<span class="et"><b>${esc(n)}</b><small>${plural(w,'ny økt','nye økter')}${L.length>w?' og '+plural(L.length-w,'oppføring','oppføringer'):''}, ${K.dShort(L[0].date)}–${K.dShort(L[L.length-1].date)}</small></span></button><button class="rb" data-x="dropg:${esc(n)}" aria-label="Angre hele: ${esc(n)}">${I.undo}</button></div>${o?`<ul class="rvl">${L.map(ev).join('')}</ul>`:''}</div>`}).join('')}
  ${one.length?`<ul class="rvl">${one.map(ev).join('')}</ul>`:''}${lib.length||pl.length?`<h4 class="lbh3">Bibliotek og planer</h4><ul class="rvl">${lib.join('')}${pl.join('')}</ul>`:''}`;
}
function html(){
  const n=K.count(st.D);
  if(S&&S.done)return `<div class="sent${S.bad.length?' w':''}"><span>${S.bad.length?I.warn:I.ok}</span><h4>${S.bad.length?'Sendt, men sjekk dette':plural(S.of,'endring er','endringer er')+' sendt'}</h4><p>${S.ev?'Øktene ligger på intervals.icu, som sender dem videre til klokka hvis du har koblet til Garmin der. Det kan ta noen minutter.':'Biblioteket på intervals.icu er oppdatert.'}</p></div>${S.bad.length?`<ul class="rvl">${S.bad.map(b=>`<li class="rv"><span class="et"><b>${esc(b.n)}</b>${b.t.map(t=>`<small class="cl">${I.warn}${esc(t)}</small>`).join('')}</span></li>`).join('')}</ul>`:''}`;
  if(S&&!S.err)return `<div class="sent"><h4>Sender …</h4><div class="pb"><i style="width:${Math.round(S.n/Math.max(1,S.of)*100)}%"></i></div><p>${S.n} av ${S.of}. La Tråkk være åpen til det er ferdig.</p></div>`;
  if(!n)return '<p class="xsum">Det er ingen endringer.</p>';
  return `${S&&S.err?`<div class="tip in w"><p><b>${esc(S.err)}</b>${S.n?` ${S.n} av ${S.of} ble sendt.`:''} ${S.no.length?'Rett opp eller ta bort det som er avvist, og prøv igjen.':'Resten ligger klart her, og sendes ikke dobbelt når du prøver igjen.'}</p>${S.no.length?`<ul class="rvl">${S.no.map(b=>`<li class="rv"><span class="et"><b>${esc(b.n)}</b><small class="cl">${I.warn}${esc(b.t)}</small></span></li>`).join('')}</ul>`:''}</div>`:''}${st.note?`<div class="tip in w"><p>${esc(st.note)}</p></div>`:''}
  <p class="xsum">${P.S.key?'Dette endres på intervals.icu når du sender. Alt annet i kalenderen din blir som det er.':'Endringene ligger bare på denne enheten. Legg inn API-nøkkelen, så kan de sendes til intervals.icu og videre til klokka.'}</p>${listHtml()}`;
}
const foot=()=>S&&S.done?'<button class="btn" data-x="ok">Ferdig</button>':S&&!S.err?'':!K.count(st.D)?'<button class="btn sec" data-x="ok">Lukk</button>':P.S.key?`<button class="btn" data-x="send">${S&&S.err?'Prøv igjen':'Send til intervals.icu'}</button>`:'<button class="btn" data-x="key">Legg inn nøkkel</button>';
function review(){
  if(S&&(S.done||S.err))S=null;
  const busy=()=>S&&!S.done&&!S.err;
  re=ark({id:'rev',title:'Se over',html,foot,end:()=>{if(busy())return P.C.toast('Vent til alt er sendt');S=null;st.note='';shut();P.paint()},
    on:{ok:()=>{S=null;st.note='';shut();P.paint()},send:()=>{st.note='';send()},key:()=>keySheet(review),grp:n=>{open[n]=!open[n];re()},
      drop:k=>{const [t,id]=k.split('|');P.edit(D=>{if(t==='e')K.drop(D,id);else if(t==='l')delete D.lib[id];else delete D.plans[id]},'',st);re()},
      dropg:n=>{P.edit(D=>{for(const k in D.add)if(D.add[k].grp===n)delete D.add[k]},'',st);re()}}});
}
/* kalenderen er hentet på nytt. Står oversikten åpen, skal den vise det som gjelder nå */
function fetched(r){
  if(P.arkId()!=='rev')return false;
  if(r.gone.length||clashes(st.D).some(c=>!shown.has(c)))st.note=noteOf(r);
  re();return true;
}
/* API-nøkkelen kan legges inn her også, uten å gå ut av planleggeren */
function keySheet(back){
  let v='';const r=ark({id:'key',title:'Koble til intervals.icu',html:()=>`<p class="xsum">Nøkkelen finner du på intervals.icu under Settings, nederst ved Developer Settings. Den lagres bare i denne nettleseren.</p><label class="fl"><span>API-nøkkel</span><input data-f="k" value="" type="password" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`,
    foot:()=>`<button class="btn" data-x="ok"${v.trim()?'':' disabled'}>Koble til</button>`,input:el=>{v=el.value;r()},back:back||undefined,
    on:{ok:()=>{P.C.setKey(v.trim());shut();P.fresh();P.load().then(()=>{if(!st.err)P.icuZones().then(P.paint,()=>{})})}}});
}

/* ---------- sending ---------- */
/* for mange kall på rad: vent litt og prøv igjen */
async function req(path,o){for(let i=0;;i++)try{return await P.req(path,o)}catch(e){if(e.status!==429||i>3)throw e;await wait(1500*(i+1))}}
const tick=n=>{S.n+=n;re()};
const bad=(n,t)=>{if(t.length)S.bad.push({n:n||'Økt',t})};
/* godtar ikke intervals.icu akkurat denne, skal de andre fram likevel. Den avviste blir liggende i utkastet, med forklaring */
const refused=e=>e.status>=400&&e.status<500&&![401,408,429].includes(e.status),no=(n,e)=>S.no.push({n:n||'Økt',t:e.message});
const chunks=(a,n)=>Array.from({length:Math.ceil(a.length/n)},(_,i)=>a.slice(i*n,i*n+n));
const setBase=e=>{const i=st.base.findIndex(x=>x.id===e.id);if(i>=0)st.base[i]=e;else st.base.push(e)};
async function sendEvents(){
  const D=st.D,A=Object.values(D.add).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:(a.seq||0)-(b.seq||0));
  /* uid gjør at en økt som alt er kommet fram, oppdateres i stedet for å bli lagt inn to ganger */
  for(const Q=chunks(A,BATCH);Q.length;){
    const L=Q.shift();let got;
    try{got=await req('/events/bulk?upsertOnUid=true&updatePlanApplied=false',{method:'POST',body:L.map(e=>K.toIcu(e))})||[]}
    catch(x){if(!refused(x))throw x;if(L.length>1)Q.unshift(...L.map(e=>[e]));else no(L[0].name,x);continue}
    const by=new Map(got.map(x=>[x.uid,x]));
    L.forEach((e,i)=>{const x=by.get(e.uid)||(got.length===L.length&&got[i].name===e.name?got[i]:null);bad(e.name,K.check(e,x));if(x){setBase(K.fromIcu(x));delete D.add[e.key]}});P.keep();tick(L.length);
  }
  const by=new Map(st.base.map(e=>[String(e.id),e]));
  for(const id of Object.keys(D.mod)){
    const only=D.mod[id],e={...by.get(id),...only},b=K.toIcu(e,only);
    if(Object.keys(b).length){let x;try{x=await req('/events/'+id,{method:'PUT',body:b})}catch(q){if(!refused(q))throw q;no(e.name,q);continue}bad(e.name,K.check(e,x,{only}));if(x&&x.id)setBase(K.fromIcu(x))}
    delete D.mod[id];delete D.was[id];delete D.clash[id];P.keep();tick(1);
  }
  for(const Q=chunks(Object.keys(D.del),100);Q.length;){
    const L=Q.shift();
    try{await req('/events/bulk-delete',{method:'PUT',body:L.map(id=>({id:+id}))})}
    catch(x){if(!refused(x))throw x;if(L.length>1){Q.unshift(...L.map(id=>[id]));continue}if(x.status!==404){no((by.get(L[0])||{}).name,x);continue}}
    for(const id of L){st.base=st.base.filter(e=>String(e.id)!==id);delete D.del[id];delete D.was[id];delete D.clash[id]}P.keep();tick(L.length);
  }
}
const wkey=x=>[x.day??'',x.name||'',(x.description||'').trim()].join('|');
/* legger økter i en mappe. Etter et brudd sjekkes det først hva som alt ligger der, for her finnes det ingen uid. Gir tilbake de som ble avvist */
async function addTo(fid,L,again){
  const out=[];if(again){const had=(await req('/folders/'+fid+'/workouts')||[]).map(wkey);L=L.filter(x=>{const i=had.indexOf(wkey(x));if(i>=0)had.splice(i,1);return i<0})}
  for(const Q=chunks(L,BATCH);Q.length;){const c=Q.shift();try{await req('/workouts/bulk',{method:'POST',body:c})}catch(x){if(!refused(x))throw x;if(c.length>1)Q.unshift(...c.map(w=>[w]));else{no(c[0].name,x);out.push(c[0])}}}
  return out;
}
async function sendLib(){
  const D=st.D,E=Object.entries(D.lib||{}),add=E.filter(([,x])=>!x.wid&&!x.del);
  for(const [k,x] of E)if(x.wid){
    const b=x.del?undefined:K.toWorkout(x);if(b)delete b.folder_id;
    try{await req('/workouts/'+x.wid,{method:b?'PUT':'DELETE',body:b})}catch(e){if(!refused(e))throw e;if(b||e.status!==404){no(x.name,e);continue}}
    delete D.lib[k];P.keep();tick(1);
  }
  if(add.length){
    await P.loadFolders(true);if(st.fErr)throw new Error(st.fErr);
    let f=P.homeF();if(!f)f=await req('/folders',{method:'POST',body:{type:'FOLDER',name:P.HOME,description:'Økter lagret fra Tråkk'}});
    if(!f||!f.id)throw new Error('intervals.icu lagde ikke mappa til øktene');
    const again=D.libTry,W=add.map(([,x])=>K.toWorkout({cat:'WORKOUT',...x},f.id));D.libTry=true;P.keep();const out=await addTo(f.id,W,again),ok=add.filter((x,i)=>!out.includes(W[i]));
    for(const [k] of ok){P.setFav(k,false);delete D.lib[k]}delete D.libTry;P.keep();tick(ok.length);
  }
}
async function sendPlans(){
  const D=st.D;
  for(const k of Object.keys(D.plans||{}))try{
    const p=D.plans[k],again=!!p.sent;let fid=p.fid;
    if(!fid&&again){await P.loadFolders(true);const f=(st.fold||[]).find(f=>f.type==='PLAN'&&f.own&&f.name===p.name&&!f.children.length);if(f)fid=f.id}
    if(!fid){p.sent=true;P.keep();const f=await req('/folders',{method:'POST',body:{type:'PLAN',name:p.name,description:p.note||'',duration_weeks:p.weeks}});if(!f||!f.id)throw new Error('intervals.icu lagde ikke planen');fid=f.id}
    p.fid=fid;P.keep();if((await addTo(fid,p.items.map(x=>K.toWorkout(x,fid)),again)).length)continue;delete D.plans[k];P.keep();tick(1);
  }catch(e){if(!refused(e))throw e;no(D.plans[k].name,e)}
}
async function send(){
  if(S&&!S.err)return;const D=st.D,seen=shown,hasEv=()=>Object.keys(D.add).length+Object.keys(D.mod).length+Object.keys(D.del).length;
  S={n:0,of:K.count(D),bad:[],no:[],ev:hasEv()>0};st.gen++;re();
  try{
    if(S.ev){
      /* hent kalenderen på nytt rett før sending. Er noe endret i mellomtiden, stopper vi og viser det */
      st.base=await P.getEvents();st.at=Date.now();const r=K.rebase(st.base,D);P.cache();P.keep();
      if(r.gone.length||clashes(D).some(c=>!seen.has(c))){S=null;st.note=noteOf(r);re();P.paint();return}
      S.of=K.count(D);await sendEvents();
    }
    await sendLib();await sendPlans();
    if(S.no.length)throw new Error(plural(S.no.length,'endring','endringer')+' ble ikke godtatt av intervals.icu.');
    S.done=true;st.undo=[];P.cache();P.keep();P.C.log('Planlegg: '+S.of+' endringer sendt'+(S.bad.length?', '+S.bad.length+' med merknad':''));
    P.C.refresh();P.loadFolders(true);setTimeout(()=>{if(P.isShown())P.load()},6000);              // feil fra klokka kommer litt etterpå
  }catch(e){S.err=e.message;if(S.n)st.undo=[];P.cache();P.keep();P.C.log('Sending: '+e.message)}
  re();P.paint();
}

Object.assign(P,{review,send,fetched,keySheet,sending:()=>!!S&&!S.done&&!S.err});
})(self);
