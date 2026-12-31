/* Tråkk · Planlegg: se over og send. Alt som endres på intervals.icu, vises her først, og svarene kontrolleres etterpå */
(function(root){
'use strict';
const P=root.TraakkPlanDel,{st,K,U,plural}=P,{esc,I,SI}=U,{ark,shut}=P,BATCH=40;
const $=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms));
let S=null,re=()=>{},open={},shown=new Set();          // S = sendingen som pågår: {n, of, bad (sendt, men bør sjekkes), no (avvist), done, err}
/* økter som er endret begge steder, med feltene det gjelder. «shown» er de som står i oversikten nå. Bare det du har sett der, kan sendes */
const clashes=D=>[...Object.entries(D.clash||{}).map(([id,f])=>id+':'+[...f].sort()),...Object.entries(D.plans||{}).flatMap(([k,p])=>p.on?clashes(p.D).map(c=>k+'/'+c):[])];
const dupTxt=n=>plural(n,'økt','økter')+' i planen er alt lagt inn fra en annen enhet';
const noteOf=r=>(r.ny&&!r.dup&&!r.gone.length&&!(r.lost&&r.lost.length)?'Noe er endret i et annet vindu.':r.dup?dupTxt(r.dup)+', så '+(r.dup===1?'den':'de')+' legges ikke inn en gang til.':r.lost&&r.lost.length?'«'+r.lost[0]+'» finnes ikke lenger på intervals.icu. Sender du, lagres det du har, som en ny plan.':r.gone.length?(r.gone.length===1?'«'+r.gone[0]+'» finnes':r.gone.length+' økter finnes')+' ikke lenger på intervals.icu, så endringen er tatt bort.':'Noe er endret på intervals.icu siden sist.')+' Se over en gang til.';

/* ---------- oversikten ---------- */
const T={add:['Ny',I.plus],mod:['Endret',I.sync],del:['Fjernes',I.x]};
const row=(k,name,sub,key,warn)=>`<li class="rv ${k}"><span class="rk" title="${T[k][0]}">${T[k][1]}</span><span class="et"><b>${esc(name)}</b><small>${T[k][0]}${sub?' · '+sub:''}</small>${warn?`<small class="cl">${I.warn}${esc(warn)}</small>`:''}</span><button class="rb" data-x="drop:${key}" aria-label="Angre: ${esc(name)}">${I.undo}</button></li>`;
/* en plan som er delvis sendt, har alt en mappe på intervals.icu. Den kan du ha lagt noe i selv, så Tråkk sletter den ikke, men sier fra */
const halv=p=>p&&!p.on&&(p.fid||p.sent)?'Planen er tatt bort her, men «'+(p.tn||p.name)+'» '+(p.fid?'ligger':'kan ligge')+' igjen på intervals.icu, fordi noe alt var sendt. Vil du ikke ha den, sletter du den der.':'';
const span=e=>K.dShort(e.date)+(e.end&&e.end>e.date?'–'+K.dShort(e.end):'');
function listHtml(){
  /* er noe nytt endret begge steder, åpnes planen det gjelder, så du ser hva det er */
  const now=clashes(st.D);for(const c of now)if(!shown.has(c)&&c.includes('/'))open['p|'+c.split('/')[0]]=true;shown=new Set(now);
  const R=K.review(st.base,st.D),D=st.D,G=K.reviewGroups(R),one=R.filter(r=>!r.grp);
  const ev=r=>row(r.k,r.name||(K.isW(r)?K.SPORT[K.sportOf(r.type)].n:'Notat'),[r.k==='mod'&&r.what.some(t=>/^Flyttes/.test(t))?'':span(r),...r.what.map(esc)].filter(Boolean).join(' · '),'e|'+r.key,r.clash);
  const lib=Object.entries(D.lib||{}).map(([k,x])=>row(x.del?'del':x.wid?'mod':'add',x.name,'biblioteket','l|'+k)),pl=Object.entries(D.plans||{}),nw=pl.filter(([,p])=>!p.on).map(([k,p])=>row('add',p.name,'treningsplan, '+plural(p.weeks,'uke','uker'),'p|'+k));
  /* en plan som ligger der fra før: det som er endret i den, uke for uke */
  const own=pl.filter(([,p])=>p.on).map(([k,p])=>{const L=K.review(p.base,p.D,P.pn),o=!!open['p|'+k];
    return `<div class="rg"><div class="rgh"><button data-x="grp:p|${k}" aria-expanded="${o}">${I.right}<span class="et"><b>${esc(p.name)}</b><small>Endret treningsplan · ${P.chgTxt(p)}</small>${!o&&L.some(r=>r.clash)?`<small class="cl">${I.warn}Noe av dette er også endret på intervals.icu</small>`:''}</span></button><button class="rb" data-x="drop:p|${k}" aria-label="Angre hele: ${esc(p.name)}">${I.undo}</button></div>${o?`<ul class="rvl">${L.map(r=>row(r.k,r.name||'Notat',[r.k==='mod'&&r.what.some(t=>/^Flyttes/.test(t))?'':P.pn(r.date),...r.what.map(esc)].filter(Boolean).join(' · '),'q|'+k+'|'+r.key,r.clash)).join('')||`<li class="rv"><span class="et"><small>${P.chgTxt(p)}</small></span></li>`}</ul>`:''}</div>`});
  return `${G.map(({id:n,k,name,list:L})=>{const o=open[n],w=L.filter(K.isW).length;return `<div class="rg"><div class="rgh"><button data-x="grp:${esc(n)}" aria-expanded="${!!o}">${I.right}<span class="et"><b>${esc(name)}</b><small>${k==='del'?'Tas ut av kalenderen · '+plural(w,'økt','økter'):k==='mod'?'Endres i kalenderen · '+plural(w,'økt','økter'):plural(w,'ny økt','nye økter')}${L.length>w?' og '+plural(L.length-w,'oppføring','oppføringer'):''}, ${span({date:L[0].date,end:L[L.length-1].date})}</small>${!o&&L.some(r=>r.clash)?`<small class="cl">${I.warn}Noe av dette er også endret på intervals.icu</small>`:''}</span></button><button class="rb" data-x="dropg:${esc(n)}" aria-label="Angre hele: ${esc(name)}">${I.undo}</button></div>${o?`<ul class="rvl">${L.map(ev).join('')}</ul>`:''}</div>`}).join('')}
  ${one.length?`<ul class="rvl">${one.map(ev).join('')}</ul>`:''}${lib.length||pl.length?`<h4 class="lbh3">Bibliotek og planer</h4>${own.join('')}${lib.length||nw.length?`<ul class="rvl">${lib.join('')}${nw.join('')}</ul>`:''}`:''}`;
}
const done=()=>Math.floor(S.n+1e-6);                                 // en endret plan kan være mange kall, og teller når alt er framme
function html(){
  const n=K.count(st.D);
  if(S&&S.done)return `<div class="sent${S.bad.length?' w':''}"><span>${S.bad.length?I.warn:I.ok}</span><h4>${S.bad.length?'Sendt, men sjekk dette':S.of?plural(S.of,'endring er','endringer er')+' sendt':'Alt er sendt'}</h4><p>${S.ev?'Øktene ligger på intervals.icu, som sender dem videre til klokka hvis du har koblet til Garmin der. Det kan ta noen minutter.':(S.pl>1?'Planene ligger':S.pl?'Planen ligger':'Biblioteket ligger')+' oppdatert på intervals.icu.'}</p></div>${S.bad.length?`<ul class="rvl">${S.bad.map(b=>`<li class="rv"><span class="et"><b>${esc(b.n)}</b>${b.t.map(t=>`<small class="cl">${I.warn}${esc(t)}</small>`).join('')}</span></li>`).join('')}</ul>`:''}`;
  if(S&&!S.err)return `<div class="sent"><h4>Sender …</h4><div class="pb"><i style="width:${Math.round(S.n/Math.max(1,S.of)*100)}%"></i></div><p>${done()} av ${S.of}. La Tråkk være åpen til det er ferdig.</p></div>`;
  if(!n)return (st.note?`<div class="tip in w"><p>${esc(st.note.replace(/ Se over en gang til\.$/,''))}</p></div>`:'')+'<p class="xsum">Det er ingen endringer.</p>';
  return `${S&&S.err?`<div class="tip in w"><p><b>${esc(S.err)}</b>${done()?` ${done()} av ${S.of} ble sendt.`:''} ${S.no.length?'Rett opp eller ta bort det som er avvist, og prøv igjen.':'Resten ligger klart her, og sendes ikke dobbelt når du prøver igjen.'}</p>${S.no.length?`<ul class="rvl">${S.no.map(b=>`<li class="rv"><span class="et"><b>${esc(b.n)}</b><small class="cl">${I.warn}${esc(b.t)}</small></span></li>`).join('')}</ul>`:''}</div>`:''}${st.note?`<div class="tip in w"><p>${esc(st.note)}</p></div>`:''}
  <p class="xsum">${P.S.key?'Dette endres på intervals.icu når du sender. Alt annet i kalenderen din blir som det er.':'Endringene ligger bare på denne enheten. Legg inn API-nøkkelen, så kan de sendes til intervals.icu og videre til klokka.'}</p>${listHtml()}`;
}
const foot=()=>S&&S.done?'<button class="btn" data-x="ok">Ferdig</button>':S&&!S.err?'':!K.count(st.D)?'<button class="btn sec" data-x="ok">Lukk</button>':P.S.key?(S&&/API-nøkkelen/.test(S.err||'')?'<button class="btn sec" data-x="key">Legg inn nøkkel</button>':'')+`<button class="btn" data-x="send">${S&&S.err?'Prøv igjen':'Send til intervals.icu'}</button>`:'<button class="btn" data-x="key">Legg inn nøkkel</button>';
function review(){
  if(S&&(S.done||S.err))S=null;
  const busy=()=>S&&!S.done&&!S.err;
  re=ark({id:'rev',title:'Se over',html,foot,ny:chg=>{if(S)return;if(chg)st.note='Noe er endret i et annet vindu. Se over en gang til.';re()},end:()=>{if(busy())return P.C.toast('Vent til alt er sendt');S=null;st.note='';shut();P.paint()},
    on:{ok:()=>{S=null;st.note='';shut();P.paint()},send:()=>{st.note='';send()},key:()=>keySheet(review),grp:n=>{open[n]=!open[n];re()},
      drop:k=>{const [t,id,key]=k.split('|'),rest=t==='p'&&halv(st.D.plans[id]);if(rest)st.note=rest;P.edit(D=>{if(t==='e')K.drop(D,id);else if(t==='l')delete D.lib[id];else if(t==='q'){const p=D.plans[id];K.drop(p.D,key);if(!K.planN(p))delete D.plans[id]}else delete D.plans[id]},'',st);re()},
      dropg:n=>{P.edit(D=>{const g=K.reviewGroups(K.review(st.base,D)).find(g=>g.id===n);if(g)for(const r of g.list)K.drop(D,r.key)},'',st);re()}}});
}
/* kalenderen er hentet på nytt. Står oversikten åpen, skal den vise det som gjelder nå */
function fetched(r){
  if(P.arkId()!=='rev')return false;
  if(r.dup||r.gone.length||r.lost&&r.lost.length||clashes(st.D).some(c=>!shown.has(c)))st.note=noteOf(r);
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
/* mappene og planene, slik de er nå. Hentes én gang per sending */
const folders=async()=>{if(S.fold)return S.fold;const r=await P.loadFolders(true,true);if(st.fErr)throw new Error(st.fErr);return S.fold=r||{gone:[],lost:[]}};
async function sendEvents(){
  /* det som sendes, er det som ble vist. Endres noe i et annet vindu imens, blir det liggende i utkastet */
  const J=x=>JSON.stringify(x),D=st.D,M=Object.entries(JSON.parse(J(D.mod))),X=Object.keys(D.del),A=Object.values(D.add).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:(a.seq||0)-(b.seq||0));
  /* uid gjør at en økt som alt er kommet fram, oppdateres i stedet for å bli lagt inn to ganger */
  const sendt=new Map(A.map(e=>[e.key,J(e)]));
  for(const Q=chunks(A,BATCH);Q.length;){
    const L=Q.shift().filter(e=>J(D.add[e.key])===sendt.get(e.key));let got;if(!L.length)continue;
    try{got=await req('/events/bulk?upsertOnUid=true&updatePlanApplied=false',{method:'POST',body:L.map(e=>K.toIcu(e))})||[]}
    catch(x){if(!refused(x))throw x;if(L.length>1)Q.unshift(...L.map(e=>[e]));else no(L[0].name,x);continue}
    const by=new Map(got.map(x=>[x.uid,x]));
    L.forEach((e,i)=>{const x=by.get(e.uid)||(got.length===L.length&&got[i].name===e.name?got[i]:null);bad(e.name,K.check(e,x));if(x){setBase(K.fromIcu(x));if(J(D.add[e.key])===sendt.get(e.key))delete D.add[e.key]}});P.cache();P.keep();tick(L.length);
  }
  const by=new Map(st.base.map(e=>[String(e.id),e]));
  for(const [id,only] of M){
    if(J(D.mod[id])!==J(only))continue;
    const e={...by.get(id),...only},b=K.toIcu(e,only);
    if(Object.keys(b).length){let x;try{x=await req('/events/'+id,{method:'PUT',body:b})}catch(q){if(!refused(q))throw q;no(e.name,q);continue}bad(e.name,K.check(e,x,{only}));if(x&&x.id)setBase(K.fromIcu(x))}
    if(J(D.mod[id])===J(only)){delete D.mod[id];delete D.clash[id]}if(!(id in D.del))delete D.was[id];P.cache();P.keep();tick(1);
  }
  for(const Q=chunks(X,100);Q.length;){
    const L=Q.shift().filter(id=>id in D.del);if(!L.length)continue;
    try{await req('/events/bulk-delete',{method:'PUT',body:L.map(id=>({id:+id}))})}
    catch(x){if(!refused(x))throw x;if(L.length>1){Q.unshift(...L.map(id=>[id]));continue}if(x.status!==404){no((by.get(L[0])||{}).name,x);continue}}
    for(const id of L){st.base=st.base.filter(e=>String(e.id)!==id);delete D.del[id];delete D.was[id];delete D.clash[id]}P.cache();P.keep();tick(L.length);
  }
}
const wkey=x=>[x.day??'',x.name||'',(x.description||'').trim()].join('|'),wsum=x=>P.hash8(wkey(x));
/* legger økter i en mappe. Etter et brudd sjekkes det først hva som alt ligger der, for her finnes det ingen uid. Gir tilbake de som ble avvist */
async function addTo(fid,L,again){
  const out=[];if(again){const had=(await req('/folders/'+fid+'/workouts')||[]).map(wkey);L=L.filter(x=>{const i=had.indexOf(wkey(x));if(i>=0)had.splice(i,1);return i<0})}
  for(const Q=chunks(L,BATCH);Q.length;){const c=Q.shift();try{await req('/workouts/bulk',{method:'POST',body:c})}catch(x){if(!refused(x))throw x;if(c.length>1)Q.unshift(...c.map(w=>[w]));else{no(c[0].name,x);out.push(c[0])}}}
  return out;
}
async function sendLib(){
  const D=st.D;
  /* kom en ny økt fram uten svar, og er den endret siden, er det den som ligger der, som skal endres */
  if(D.libTry&&Object.values(D.lib||{}).some(x=>x.prv&&!x.wid)){
    await folders();const had=[];for(const f of P.homes())had.push(...await req('/folders/'+f.id+'/workouts')||[]);
    for(const x of Object.values(D.lib))if(x.prv&&!x.wid&&wsum(K.toWorkout({cat:'WORKOUT',...x}))!==x.prv){const i=had.findIndex(w=>wsum(w)===x.prv);if(i>=0)x.wid=had.splice(i,1)[0].id}P.keep();
  }
  const E=Object.entries(D.lib||{}),add=E.filter(([,x])=>!x.wid&&!x.del);
  for(const [k,x] of E)if(x.wid){
    const b=x.del?undefined:K.workoutMod({cat:'WORKOUT'},x);
    try{await req('/workouts/'+x.wid,{method:b?'PUT':'DELETE',body:b})}catch(e){if(!refused(e))throw e;if(b||e.status!==404){no(x.name,e);continue}}
    if(b&&P.isFav(k)){P.setFav(k,false);P.setFav('w'+x.wid,true)}delete D.lib[k];P.keep();tick(1);
  }
  if(add.length){
    await folders();
    /* hver idrett for seg, for de kan ha hver sin mappe */
    const again=D.libTry,by=new Map();let ny=null;
    for(const a of add){let f=P.homeF(K.sportOf(a[1].type))||ny;if(!f)f=ny=await req('/folders',{method:'POST',body:{type:'FOLDER',name:P.HOME,description:'Økter lagret fra Tråkk'}});
      if(!f||!f.id)throw new Error('intervals.icu lagde ikke mappa til øktene');by.set(f.id,[...(by.get(f.id)||[]),a])}
    for(const [fid,L] of by){
    const W=L.map(([,x])=>K.toWorkout({cat:'WORKOUT',...x},fid));D.libTry=true;L.forEach(([,x],i)=>{x.prv=wsum(W[i])});P.keep();const out=await addTo(fid,W,again),ok=L.filter((x,i)=>!out.includes(W[i]));
    const stars=ok.filter(([k])=>P.isFav(k)).map(([,x])=>({name:x.name,type:x.type||'Workout'}));if(stars.length)P.C.store.set('favNy',[...P.C.store.get('favNy',[]),...stars].slice(-40));
    for(const [k] of ok){P.setFav(k,false);delete D.lib[k]}P.keep();tick(ok.length);
    }
    delete D.libTry;P.keep();
  }else delete D.libTry;
}
/* en plan du har på intervals.icu: bare det som er endret i den, sendes. Det som er framme, tas ut av utkastet underveis */
async function sendOwn(k){
  const p=st.D.plans[k],D=p.D,by=new Map(p.base.map(e=>[String(e.id),e])),n=K.planN(p),t=c=>{P.keep();tick(c/n)},m={};
  if(p.name!==p.was.name)m.name=p.name;if(p.weeks!==p.was.weeks)m.duration_weeks=p.weeks;
  if(Object.keys(m).length){await req('/folders/'+p.on,{method:'PUT',body:m});p.was={name:p.name,weeks:p.weeks};t(Object.keys(m).length)}
  for(const Q=chunks(K.sortEv(Object.values(D.add)),BATCH);Q.length;){
    const L=Q.shift();let got;try{got=await req('/workouts/bulk',{method:'POST',body:L.map(e=>K.toWorkout(K.toPlan([e],P.BASE,{}).items[0],p.on))})||[]}catch(x){if(!refused(x))throw x;if(L.length>1)Q.unshift(...L.map(e=>[e]));else no(L[0].name,x);continue}
    L.forEach((e,i)=>{const x=got.length===L.length&&got[i];if(x&&x.id&&x.name===e.name)p.base.push({...e,uid:null,id:x.id,key:'e'+x.id});delete D.add[e.key]});t(L.length);
  }
  for(const id of Object.keys(D.mod)){
    const o=by.get(id),e={...o,...D.mod[id]},b=K.workoutMod(o,D.mod[id],P.BASE);
    if(Object.keys(b).length){let x;try{x=await req('/workouts/'+id,{method:'PUT',body:b})}catch(q){if(!refused(q))throw q;no(e.name,q);continue}if(b.description!=null&&x&&x.workout_doc)bad(e.name,K.readBack(e,x.workout_doc))}
    Object.assign(o,D.mod[id]);delete D.mod[id];delete D.was[id];delete D.clash[id];t(1);
  }
  for(const id of Object.keys(D.del)){
    try{await req('/workouts/'+id,{method:'DELETE'})}catch(x){if(!refused(x))throw x;if(x.status!==404){no((by.get(id)||{}).name,x);continue}}
    p.base=p.base.filter(e=>String(e.id)!==id);delete D.del[id];delete D.was[id];delete D.clash[id];t(1);
  }
  if(!K.planN(p)){delete st.D.plans[k];P.keep()}
}
/* en plan som ble avbrutt i sendingen, kan være endret siden. Mappa får det navnet og de ukene planen har nå, og økter Tråkk la der sist, og som ikke er i planen lenger, tas ut. Det du selv har lagt i mappa, blir stående */
async function tidy(fid,p,W){
  await req('/folders/'+fid,{method:'PUT',body:{name:p.name,description:p.note||'',duration_weeks:p.weeks}});const old=new Set(p.tried||[]),want=W.map(wkey);
  for(const x of await req('/folders/'+fid+'/workouts')||[]){const i=want.indexOf(wkey(x));if(i>=0)want.splice(i,1);else if(old.has(wsum(x)))try{await req('/workouts/'+x.id,{method:'DELETE'})}catch(e){if(!refused(e)||e.status!==404)throw e}}
}
async function sendPlans(){
  const D=st.D;
  for(const k of Object.keys(D.plans||{}))try{
    const p=D.plans[k],again=!!p.sent;let fid=p.fid;if(p.on){await sendOwn(k);continue}
    if(!fid&&again){await folders();const f=(st.fold||[]).find(f=>f.type==='PLAN'&&f.own&&(f.name===p.name||f.name===p.tn)&&!f.children.length);if(f)fid=f.id}
    if(!fid){p.sent=true;p.tn=p.name;P.keep();const f=await req('/folders',{method:'POST',body:{type:'PLAN',name:p.name,description:p.note||'',duration_weeks:p.weeks}});if(!f||!f.id)throw new Error('intervals.icu lagde ikke planen');fid=f.id}
    const W=p.items.map(x=>K.toWorkout(x,fid));p.fid=fid;P.keep();if(again)await tidy(fid,p,W);p.tried=[...new Set([...(p.tried||[]),...W.map(wsum)])];P.keep();if((await addTo(fid,W,again)).length)continue;delete D.plans[k];P.moveRef('d:'+k,'o:'+fid);P.keep();tick(1);
  }catch(e){if(!refused(e))throw e;no(D.plans[k].name,e)}
}
async function send(){
  if(S&&!S.err)return;const slipp=await P.C.laas('trakk-send');if(!slipp)return P.C.toast('Det sendes alt fra et annet vindu');if(S&&!S.err)return slipp();
  try{await send1()}finally{slipp()}
}
async function send1(){
  const D=st.D,seen=shown,hasEv=()=>Object.keys(D.add).length+Object.keys(D.mod).length+Object.keys(D.del).length;
  S={n:0,of:K.count(D),bad:[],no:[],ev:hasEv()>0,pl:Object.keys(D.plans).length};st.gen++;re();
  try{
    /* hent kalenderen, og planer som er endret, på nytt rett før sending. Er noe endret der i mellomtiden, stopper vi og viser det */
    const r={gone:[],lost:[]};
    if(S.ev){const før=st.at?st.base:null;st.base=await P.getEvents();st.at=Date.now();const q=K.rebase(st.base,D,før);r.gone=q.gone;r.dup=q.dup;P.cache();if(await P.keep())r.ny=true}
    if(Object.values(D.plans).some(p=>p.on)){const q=await folders();r.gone.push(...q.gone);r.lost=q.lost}
    if(r.ny||r.dup||r.gone.length||r.lost.length||clashes(D).some(c=>!seen.has(c))){S=null;st.note=noteOf(r);re();P.paint();return}
    S.of=K.count(D);S.go=true;if(S.ev)await sendEvents();
    await sendLib();await sendPlans();
    if(S.no.length)throw new Error(plural(S.no.length,'endring','endringer')+' ble ikke godtatt av intervals.icu.');
    if(S.ev)K.rebase(st.base,D);S.done=true;st.undo=[];P.cache();P.keep();P.C.log('Planlegg: '+S.of+' endringer sendt'+(S.bad.length?', '+S.bad.length+' med merknad':''));
    P.C.refresh();P.loadFolders(true);setTimeout(()=>{if(P.isShown())P.load()},6000);              // feil fra klokka kommer litt etterpå
  }catch(e){S.err=e.message;if(S.n||S.go&&(e.net||e.status>=500))st.undo=[];P.cache();P.keep();P.C.log('Sending: '+e.message)}
  re();P.paint();
}

Object.assign(P,{review,send,halv,fetched,dupTxt,keySheet,sending:()=>!!S&&!S.done&&!S.err});
})(self);
