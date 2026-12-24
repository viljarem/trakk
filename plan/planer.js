/* Tråkk · Planlegg: biblioteket, planer (veiviser, egne planer, kopier av delte planer) og sonene */
(function(root){
'use strict';
const P=root.TraakkPlanDel,{st,K,U,O,FG,hc,plural,BASE,CS}=P,{esc,cap,I,SI,tagI,seg,uid}=U,{ark,shut,mi,xseg,fld,dIn}=P;
const parseW=x=>K.sportOf(x.type)==='str'?[]:P.parsed(x).items;

const fErr=()=>`<p class="hint warn">${I.warn}${esc(st.fErr)}. <button class="lnk" data-a="folders">Prøv igjen</button></p>`;

/* ---------- bibliotek ---------- */
function libTab(){
  P.loadFolders();const L=P.flt(P.library()),g=[],add=(t,l,open)=>{if(l.length)g.push([t,l,open])};
  add('Favoritter',L.filter(x=>x.fav),1);add('Mine økter',L.filter(x=>x.src==='mine'&&!x.fav),1);add('Styrkemaler',L.filter(x=>x.src==='mal'&&!x.fav),1);add('Standardøkter',L.filter(x=>x.src==='std'&&!x.fav),1);
  const by={};for(const x of L)if(x.src==='icu'&&!x.fav)(by[x.folder]=by[x.folder]||[]).push(x);for(const k of Object.keys(by).sort((a,b)=>a.localeCompare(b,'no')))add(k,by[k],0);
  const srch=!!st.q.trim();
  return `<div class="lbh"><input class="srch" type="search" data-f="q" value="${esc(st.q)}" placeholder="Søk i øktene" aria-label="Søk i øktene" autocomplete="off"><button class="btn" data-a="newlib">Ny økt</button></div>${P.spChips('a')}
  ${st.fBusy&&!st.fold?'<p class="hint">Henter øktene dine fra intervals.icu …</p>':st.fErr?fErr():''}
  ${g.map(([t,l,open])=>{const o=srch||(st.open['b:'+t]??!!open);return `<section class="lbg"><button class="lbt" data-a="open:b:${esc(t)}" aria-expanded="${o}">${I.right}<b>${esc(t)}</b><span>${l.length}</span></button>${o?`<div class="lrs">${l.slice(0,200).map(x=>P.libRow(x,'lib')).join('')}</div>`:''}</section>`}).join('')||'<p class="hint">Fant ingen økter.</p>'}`;
}
function libItem(id){
  const x=P.library().find(q=>q.id===id);if(!x)return;
  ark({id:'libi',title:x.name,html:()=>`<p class="xsum">${K.SPORT[x.sport].n}${x.folder?' · '+esc(x.folder):x.src==='std'?' · standardøkt':x.src==='mal'?' · mal fra Styrke':''}${x.fresh&&P.S.key?' · ikke sendt':''}</p>${P.details(x)}<div class="mis">${mi('fav',P.isFav(id)?'Ta bort som favoritt':'Gjør til favoritt')}${mi('copy','Lag en ny økt av denne')}${x.src==='mine'?mi('edit','Endre økta')+mi('del','Fjern fra biblioteket','red'):''}</div>`,
    foot:()=>`<button class="btn" data-x="put">${st.ed?'Legg i planen':'Legg i kalenderen'}</button>`,
    /* er en plan åpen, havner økta i planen, på dagen du velger der. Ellers i kalenderen */
    on:{put:()=>P.pickDay(st.ed?'Legg i planen':'Legg i kalenderen',esc('«'+x.name+'»'),st.ed?st.ed.mon:P.today(),d=>{if(!st.ed)st.tab='kal';P.show(d);P.edit(D=>P.put1(D,{...P.pickLib(x),date:d}),'Lagt til '+P.nm(d))},()=>libItem(id)),
      fav:()=>{P.setFav(id,!P.isFav(id));shut();P.paint()},copy:()=>P.newW(x.sport,null,P.pickLib(x),{lib:true}),
      edit:()=>{shut();P.openB({ev:{...P.pickLib(x),date:null},sport:x.sport,fresh:false,noDate:true,lib:null,save:p=>{P.edit(D=>{D.lib[id]={...(x.wid?{wid:x.wid}:{}),type:p.type,name:p.name,desc:p.desc,sec:p.sec,dist:p.dist,load:p.load,tags:p.tags,indoor:p.indoor,target:p.target,carbs:p.carbs}},'',st)}})},
      del:()=>{shut();P.edit(D=>{if(x.wid)D.lib[id]={del:true,wid:x.wid,name:x.name,type:x.type};else delete D.lib[id]},'Fjernet fra biblioteket',st)}}});
}
const newLib=()=>ark({id:'nl',title:'Ny økt i biblioteket',html:()=>`<div class="adg">${K.SPORTS.map(s=>`<button class="ad s-${s}" data-x="s:${s}"><span>${SI(s)}</span>${K.SPORT[s].n}</button>`).join('')}</div>`,on:{s:s=>P.newW(s,null,null,{lib:true})}});

/* ---------- planer ---------- */
const place0=p=>K.placePlan(p,BASE,uid);
function sums(p){const E=place0(p),o=Array.from({length:p.weeks},(_,i)=>K.weekSum(E,[],K.addDays(BASE,7*i)));return {E,W:o,sec:o.reduce((a,w)=>a+w.sec,0),n:o.reduce((a,w)=>a+w.n,0),plan:K.SPORTS.concat('other').reduce((r,k)=>(r[k]=o.reduce((a,w)=>a+w.plan[k],0),r),{})}}
const memo=new WeakMap(),psum=f=>{let r=memo.get(f);if(!r){r=sums(K.planFromIcu(f));memo.set(f,r)}return r};
function planRow(f,k){const s=psum(f),w=K.planFromIcu(f).weeks;return `<div class="prw"><button class="pr" data-a="popen:${k}"><span class="et"><b>${esc(f.name)}</b><small>${[plural(w,'uke','uker'),s.sec?K.nf(s.sec/w/3600,1)+' t i uka':plural(s.n,'økt','økter'),f.by?'av '+esc(f.by):''].filter(Boolean).join(' · ')}</small>${P.stack(s.plan)}</span></button><button class="prd" data-a="pcopy:${k}" aria-label="Dupliser ${esc(f.name)}">Dupliser</button></div>`}
/* planene som ligger i kalenderen. Regnes ut på nytt bare når noe er endret */
let gm={};
function groups(){
  const n=K.count(st.D)+'|'+Object.keys(st.D.add).length+'|'+st.gen;if(gm.b===st.base&&gm.f===st.fold&&gm.n===n&&gm.a===st.acts)return gm.g;
  const F=(st.fold||[]).filter(f=>f.type==='PLAN').sort((a,b)=>b.own-a.own),L=[...Object.values(st.D.plans||{}).map(P.whole),...F.map(K.planFromIcu)].map(p=>({name:p.name,items:p.items}));
  const g=K.planGroups(K.pair(K.view(st.base,st.D),st.acts),L,P.C.store.get('planNavn',{})).map(q=>({...q,rest:q.list.filter(e=>!e.done&&e.date>=P.today()&&!K.isRace(e)),cut:q.list.filter(e=>e.cat==='NOTE'&&e.date<P.today()&&e.end>=P.today())})).filter(q=>q.rest.length);
  gm={b:st.base,f:st.fold,a:st.acts,n,g};return g;
}
const gTxt=g=>{const w=g.rest.filter(K.isW).length;return plural(w,'økt','økter')+', '+K.dShort(g.rest[0].date)+'–'+K.dShort(g.rest[g.rest.length-1].date)};
/* tar en hel plan ut av kalenderen. Det som er gjort, og det som ligger før i dag, blir stående */
function outSheet(id){
  const g=groups().find(x=>x.id===id);if(!g)return;const old=g.list.some(e=>!K.isRace(e)&&!g.rest.includes(e)),sent=g.rest.some(e=>!e.isNew);
  ark({id:'out',title:'Ta ut av kalenderen?',html:()=>`<p class="xsum"><b>${esc(g.name)}</b><br>${gTxt(g)}</p><p class="hint">${old?'Det som er gjort, eller ligger før i dag, blir stående. ':''}Planen din under Planer blir ikke rørt.${sent&&P.S.key?' Kalenderen på intervals.icu endres først når du har sett over og sendt.':''}</p>`,
    foot:()=>'<button class="btn red" data-x="ok">Ta ut planen</button>',
    on:{ok:()=>{shut();P.edit((D,b)=>{for(const e of g.cut)K.change(D,b,e.key,{end:K.addDays(P.today(),-1)});for(const e of g.rest){K.remove(D,e.key,b);if(e.id&&D.was[e.id])D.was[e.id]._g=g.name}},plural(g.rest.filter(K.isW).length,'økt','økter')+' er tatt ut'+(sent&&P.S.key?'. Se over og send når du er klar':''),st)}}});
}
function planTab(){
  P.loadFolders();const F=(st.fold||[]).filter(f=>f.type==='PLAN'&&f.children.length),q=st.q.trim().toLowerCase(),hit=f=>!q||f.name.toLowerCase().includes(q),own=F.filter(f=>f.own&&hit(f)&&!draftOn(f.id)),sh=F.filter(f=>!f.own&&hit(f)),D=st.D.plans||{};
  return `<div class="card2 pnew"><div><h3>Lag en plan</h3><p>Fra målet og bakover, med svøm, sykkel, løp og styrke. Du ser hver uke før noe legges i kalenderen.</p></div><button class="btn" data-a="wiz">Start</button></div>
  ${Object.keys(D).length?`<h3 class="lbh3">${P.S.key?'Ikke sendt ennå':'Lagret på denne enheten'}</h3>${Object.entries(D).map(([k,p])=>`<button class="pr" data-a="pdraft:${k}"><span class="et"><b>${esc(p.name)}</b><small>${draftTxt(p)}</small></span>${I.right}</button>`).join('')}`:''}
  ${(G=>G.length?`<h3 class="lbh3">I kalenderen</h3>${G.map(g=>`<div class="prw"><div class="prc"><span class="et"><b>${esc(g.name)}</b><small>${gTxt(g)}</small></span></div><button class="prd" data-a="pout:${esc(g.id)}" aria-label="Ta ut ${esc(g.name)} av kalenderen">Ta ut</button></div>`).join('')}`:'')(groups())}
  ${F.length>8?`<input class="srch" type="search" data-f="q" value="${esc(st.q)}" placeholder="Søk i planene" aria-label="Søk i planene" autocomplete="off">`:''}
  ${st.fBusy&&!st.fold?'<p class="hint">Henter planene dine fra intervals.icu …</p>':st.fErr?fErr():!P.S.key?'<p class="hint">Legg inn API-nøkkelen, så hentes planene du har på intervals.icu.</p>':!F.length&&st.fold?'<p class="hint">Du har ingen planer på intervals.icu.</p>':''}
  ${own.length?`<h3 class="lbh3">Mine planer på intervals.icu</h3>${own.map(f=>planRow(f,f.id)).join('')}`:''}
  ${sh.length?`<h3 class="lbh3">Delt med meg</h3>${sh.map(f=>planRow(f,f.id)).join('')}`:''}`;
}
/* ---------- en plan som endres ----------
   En delt plan (src er navnet, by er eieren) åpnes som en kopi, så den aldri endres. En av dine egne på intervals.icu (on er nummeret) endres på stedet, med endringene i et lag over.
   draft er utkastet på enheten, der planen ligger til den er sendt */
const draftOn=id=>Object.keys(st.D.plans||{}).find(k=>st.D.plans[k].on===id);
const whole=p=>p.on?K.toPlan(K.view(p.base,p.D),BASE,{name:p.name,note:p.note,weeks:p.weeks,race:null}):p;              // hele planen, også når utkastet bare er endringer
const chgTxt=p=>[p.name!==p.was.name?'nytt navn':'',p.weeks!==p.was.weeks?'nå '+plural(p.weeks,'uke','uker'):'',...[['add','ny','nye'],['mod','endret','endret'],['del','fjernet','fjernet']].map(([k,a,b])=>{const n=Object.keys(p.D[k]).length;return n?plural(n,a,b):''})].filter(Boolean).join(', ');
const draftTxt=p=>p.on?chgTxt(p):plural(p.weeks,'uke','uker')+' · '+plural(p.items.filter(K.isW).length,'økt','økter');
/* «X (kopi)», «X (kopi 2)» …, det første som er ledig */
function copyName(n){
  const b=n.replace(/ \(kopi(?: \d+)?\)$/,''),used=new Set([...(st.fold||[]).filter(f=>f.own).map(f=>f.name),...Object.values(st.D.plans||{}).map(p=>p.name)]);
  for(let i=1;;i++){const x=b+(i>1?' (kopi '+i+')':' (kopi)');if(!used.has(x))return x}
}
const nextMon=()=>{const m=K.monday(P.today());return P.today()===m?m:K.addDays(m,7)};
function begin(e){st.back=null;st.ed={base:[],undo:[],mon:BASE,start:null,src:'',draft:null,...e};if(st.ed.p.race)st.ed.D.raceDay=st.ed.p.race.day;if(st.ed.start==null||st.ed.start&&st.ed.start<K.monday(P.today()))st.ed.start=nextMon();st.ed.D.weeks=st.ed.p.weeks;st.ed.sig=sig(st.ed);st.wz=null;keepEd();P.paint();scrollTo(0,0)}
/* o.tag: øktene merkes ut fra tiden i sonene, når de ikke har et merke */
function openPlan(p,{tag,...o}={}){
  const D=K.EMPTY();for(const e of place0(p)){delete e.grp;const t=tag&&P.tagFor(e);if(t)e.tags=K.withTag(e.tags,t);D.add[e.key]=e}
  begin({p:{id:p.id,name:p.name,note:p.note||'',weeks:p.weeks,race:p.race||null},D,...o});
}
const openOwn=(p,draft)=>begin({start:p.start,p:{id:'k'+p.on,name:p.name,note:p.note,weeks:p.weeks,race:null},on:p.on,was:p.was,base:p.base,D:{...K.EMPTY(),...JSON.parse(JSON.stringify(p.D))},draft:draft||null});
function openIcu(f){
  const p=K.planFromIcu(f),k=draftOn(f.id);if(!f.own)return openPlan(p,{tag:true,src:f.name,by:f.by||''});if(k)return openOwn(st.D.plans[k],k);
  openOwn({on:f.id,name:p.name,note:p.note,weeks:p.weeks,was:{name:p.name,weeks:p.weeks},base:K.planBase(f,BASE),D:K.EMPTY()});
}
const keepEd=()=>{const e=st.ed;let o=null;if(e){o={...e};delete o.undo;if(!e.on)delete o.base}P.C.DB.put('kv',o,'planE').catch(()=>{})};
/* avtrykk av planen, så vi vet om noe er endret siden den ble åpnet, også etter omlasting */
const sig=e=>{let h=5381;for(const c of JSON.stringify([e.p.name,e.p.weeks,e.D.add,...(e.on?[e.D.mod,e.D.del]:[])]))h=(Math.imul(h,33)^c.charCodeAt(0))>>>0;return h},chg=e=>sig(e)!==e.sig;
/* endrer du en delt plan uten å duplisere den først, blir den en kopi av seg selv, med sitt eget navn */
const edName=e=>e.src&&e.by!=null&&!e.named&&chg(e)?copyName(e.src):e.p.name;
const outPlan=()=>{const e=st.ed;return K.toPlan(K.view(e.base,e.D),BASE,{name:edName(e).trim()||'Plan',note:e.p.note,weeks:e.p.weeks,race:e.p.race})};
const closeEd=()=>{st.ed=null;keepEd()};
/* egen kopi, som ligger blant planene dine med en gang. Du fortsetter i den */
function dupPlan(p){const k='p'+uid();openPlan({...p,id:k,name:copyName(p.name)},{tag:true,draft:k});P.edit(D=>{D.plans[k]=outPlan()},'Kopien er din. Bygg videre på den',st)}
const mons=s=>{const now=K.monday(P.today()),a=Array.from({length:52},(_,i)=>K.addDays(now,7*i));if(s&&!a.includes(s))a.push(s);return a.sort()},monTxt=m=>`Mandag ${+m.slice(8)}. ${K.MND[+m.slice(5,7)-1]} (uke ${K.isoWeek(m)})`;
/* datoen følger utkastet, men er ikke en endring i planen */
function setStart(v){const e=st.ed;e.start=v;if(e.draft&&st.D.plans[e.draft]){st.D.plans[e.draft].start=v;P.keep()}keepEd();P.paint()}
function planEd(){
  const e=st.ed,E=P.evs(),s=E.reduce((a,x)=>a+(K.isW(x)?x.sec||0:0),0),n=E.filter(K.isW).length,c=chg(e),dup=(e.on||e.src)&&!e.draft&&!c;
  const t=e.on?(dup?'Endre den her, eller dupliser den og bygg videre på kopien.':'Endringene lagres i planen på intervals.icu når du sender.'):dup&&e.by!=null?'Delt '+(e.by?'av '+esc(e.by):'med deg')+'. Dupliser den, så kan du bygge videre på din egen.':e.src?'Dette er din egen kopi. Originalen endres ikke.':e.draft&&P.S.key?'Ikke sendt til intervals.icu ennå.':'';
  return `<div class="obhd ped"><button class="lnk" data-a="pclose">Planer</button><span class="sp1"></span><button class="btn sec" data-a="${dup?'pdup':'psave'}">${dup?'Dupliser':'Lagre'}</button><button class="btn" data-a="pplace" aria-label="Legg i kalenderen">Legg <span class="pw">i kalenderen</span><span class="pn">inn</span></button></div>
  <div class="obn"><input data-f="pname" value="${esc(edName(e))}" aria-label="Navn på planen" autocomplete="off"></div>
  <p class="hint">${plural(e.p.weeks,'uke','uker')} · ${plural(n,'økt','økter')}${s?' · '+K.nf(s/e.p.weeks/3600,1)+' t i uka':''}${t?'. '+t:''}</p>
  <label class="pst"><span>Starter</span><select data-f="pstart" aria-label="Når planen starter"><option value="">Uten dato</option>${mons(e.start).map(m=>`<option value="${m}"${m===e.start?' selected':''}>${monTxt(m)}</option>`).join('')}</select></label>
  ${P.calendar()}<button class="lnk" data-a="addwk">Legg til en uke på slutten</button>`;
}
function closeSheet(){
  const e=st.ed;if((e.src||e.on||e.draft)&&!chg(e)){closeEd();return P.paint()}                 // ligger på intervals.icu eller som utkast fra før, og er ikke endret
  const had=e.on||e.draft;P.C.sheet({title:had?'Lagre endringene?':'Lagre planen?',text:e.on?'Planen på intervals.icu endres først når du sender.':e.draft?'Planen er ikke sendt til intervals.icu ennå.':'Den er ikke lagt i kalenderen.',ok:had?'Lagre':'Lagre planen',alt:'Forkast endringene',no:'Fortsett å endre',onOk:savePlan,onAlt:()=>{closeEd();P.paint()}});
}
/* legger planen blant utkastene. Er ingenting endret i en plan som ligger på intervals.icu, er det ikke noe å lagre */
function toDraft(e){
  const k=e.draft||'p'+uid(),p=e.on?{on:e.on,was:e.was,name:e.p.name.trim()||e.was.name,note:e.p.note,weeks:e.p.weeks,base:e.base,D:e.D}:outPlan();p.start=e.start;
  return D=>{if(p.on&&!K.planN(p))delete D.plans[k];else{const o=D.plans[k];if(o&&!p.on){if(o.fid)p.fid=o.fid;if(o.sent)p.sent=o.sent}D.plans[k]=p}};   // en plan som er delvis sendt, husker mappa si, så den ikke lages to ganger
}
function savePlan(){
  const e=st.ed,put=toDraft(e);closeEd();st.tab='plan';P.edit(put,P.S.key?'Planen er lagret. Se over og send når du er klar':'Planen er lagret på denne enheten',st);st.back={n:st.undo.length,u:st.undo,e};
}
/* planene er hentet på nytt: endringene dine legges oppå det som ligger der nå. Er en plan borte, blir det du har, en ny plan */
function refold(){
  const r={gone:[],lost:[]},D=st.D.plans||{},e=st.ed,at=id=>st.fold.find(f=>f.id===id&&f.own&&f.type==='PLAN');
  for(const k in D){const p=D[k],f=p.on&&at(p.on);if(!p.on)continue;if(!f){D[k]=whole(p);r.lost.push(p.name)}else{r.gone.push(...K.rebasePlan(p,f,BASE).gone);if(!K.planN(p))delete D[k]}}
  if(e&&e.on){
    const f=at(e.on),c=chg(e);
    if(!f){loose(e);r.lost.push(e.p.name)}
    else{const p={name:e.p.name,weeks:e.p.weeks,was:e.was,base:e.base,D:e.D};r.gone.push(...K.rebasePlan(p,f,BASE).gone);Object.assign(e.p,{name:p.name,weeks:p.weeks});Object.assign(e,{was:p.was,base:p.base});e.D.weeks=p.weeks;if(!c)e.sig=sig(e)}
    keepEd();
  }
  moveFav();P.keep();return r;
}
/* planen som er åpen, har ikke lenger noe på intervals.icu å endre. Alt i den blir nytt */
function loose(e){const p=outPlan(),D=K.EMPTY();for(const x of place0(p)){delete x.grp;D.add[x.key]=x}D.weeks=p.weeks;Object.assign(e,{on:null,was:null,base:[],D,undo:[]})}
/* favoritter blant delte økter ble før husket med et nummer som en av dine egne økter også kan ha */
function moveFav(){
  const F=P.favs(),mine=new Set(),sh=new Map();for(const f of st.fold)if(f.type==='FOLDER')for(const c of f.children)if(f.own)mine.add('w'+c.id);else sh.set('w'+c.id,P.wId(c,f));
  if(F.some(x=>!mine.has(x)&&sh.has(x)))P.C.store.set('fav',F.map(x=>!mine.has(x)&&sh.get(x)||x));
}
/* ukene i kalenderen: når planen starter, og hva som skjer med det som ligger der */
function placeSheet(){
  const e=st.ed,race=e.p.race,now=K.monday(P.today()),un=(e.src||e.on||e.draft)&&chg(e),q={start:e.start||nextMon(),race:!!race,name:'',old:'keep',end:'',save:!!un},N=e.p.weeks;
  const cal=()=>K.pair(K.view(st.base,st.D),st.acts),busy=()=>{const z=K.addDays(q.start,7*N-1);return cal().filter(x=>!x.lock&&!x.done&&x.date>=q.start&&(K.isW(x)?x.date<=z:x.cat==='NOTE'&&x.end<=z&&K.diffDays(x.end,x.date)>=6))},rd=()=>race?K.addDays(q.start,race.day):'',has=()=>race?cal().find(x=>K.isRace(x)&&x.date===rd()):null;        // ligger konkurransen der alt, legges den ikke inn en gang til
  /* starter planen i uka du er i, hoppes øktene på dagene som er passert, over: de skal ikke stå i kalenderen som økter du ikke tok */
  const gone=x=>K.isW(x)&&x.date<P.today(),past=()=>q.start<P.today()?K.placePlan(outPlan(),q.start,uid).filter(gone).length:0;
  const re=ark({id:'place',title:'Legg i kalenderen',html:()=>{const b=busy(),nw=b.filter(K.isW).length,np=b.length-nw,end=K.addDays(q.start,7*N-1);return `${fld('Planen starter',`<select data-f="start">${mons(q.start).map(m=>`<option value="${m}"${m===q.start?' selected':''}>${monTxt(m)}</option>`).join('')}</select>`)}
    ${fld(race?'eller velg datoen for konkurransen':'eller velg datoen den skal være ferdig',`<input type="date" data-f="end" value="${race?rd():end}">`)}${race&&q.pick&&q.pick!==rd()?`<p class="hint">I planen ligger konkurransen på en ${K.DAGER[K.wday(rd())]}, så den havner ${K.dLong(rd())}. Går løpet en annen dag, flytter du det i kalenderen etterpå.</p>`:''}<p class="xsum">${plural(N,'uke','uker')}, til ${K.dLong(end)}.${past()?' '+plural(past(),'økt','økter')+' ligger på dager som er passert, og legges ikke inn.':''}</p>
    ${b.length?`<div class="fl"><span>I disse ukene ligger ${[nw?plural(nw,'planlagt økt','planlagte økter'):'',np?plural(np,'periode','perioder'):''].filter(Boolean).join(' og ')} fra før</span>${xseg('old',[['keep','Behold'],['drop','Ta ut']],q.old,'Øktene som ligger der fra før')}</div>`:''}
    ${race&&has()?`<p class="xsum">${esc('«'+(has().name||'Konkurransen')+'»')} ligger alt i kalenderen ${K.dLong(rd())}.</p>`:race?`<label class="mrow"><span>Legg inn konkurransen, ${K.dLong(rd())}</span><input type="checkbox" class="sw" data-f="race"${q.race?' checked':''}></label>${q.race?fld('Navn på konkurransen',`<input data-f="name" value="${esc(q.name)}" placeholder="${esc(K.GOAL[race.goal]?K.GOAL[race.goal].n:'Konkurranse')}" autocomplete="off">`):''}`:''}${un?`<label class="mrow"><span>Lagre endringene i planen også</span><input type="checkbox" class="sw" data-f="save"${q.save?' checked':''}></label>`:''}`},
    foot:()=>'<button class="btn" data-x="ok">Legg inn</button>',
    input:el=>{const f=el.dataset.f;if(f==='end'){if(K.isDate(el.value)){const d=race?K.addDays(el.value,-race.day):K.addDays(el.value,-(7*N-1));q.start=K.monday(d);q.pick=el.value}}else if(f==='race'||f==='save')q[f]=el.checked;else{q[f]=el.value;if(f==='start')q.pick=''}re()},
    on:{old:v=>{q.old=v;re()},ok:()=>{
      const p={...outPlan(),name:e.p.name.trim()||'Plan'},drop=q.old==='drop'?busy():[],tok=()=>uid().replace(/[^0-9a-z]/g,''),g=tok().slice(0,8),add=K.placePlan(p,q.start,()=>'trakk-'+g+'-'+tok().slice(-12)).filter(x=>!gone(x)),G=race&&K.GOAL[race.goal],put=q.save&&toDraft(e);shut();P.C.store.set('planNavn',Object.fromEntries([...Object.entries(P.C.store.get('planNavn',{})),[g,p.name]].slice(-40)));
      if(e.on)for(const x of add){const t=P.tagFor(x);if(t)x.tags=K.withTag(x.tags,t)}
      const dbl=has();closeEd();st.tab='kal';st.mon=q.start;
      P.edit((D,b)=>{for(const x of drop)K.remove(D,x.key,b);for(const x of add)D.add[x.key]={load:null,indoor:false,target:'AUTO',carbs:null,dist:0,...x};if(put)put(D);
        if(race&&q.race&&G&&!dbl){const L=G.legs,r={legs:L.map(([sport,m],i)=>({sport,m,goal:P.goalOf(sport,m,L.length>1)})),t:L.length>1?[180,120]:[]},R=K.race(r),h=R.rows.filter(x=>x.k==='leg'&&x.sport!=='swim').reduce((a,x)=>a+x.sec,0)/3600;
          P.put1(D,{cat:'RACE_A',type:L.length>1?'Other':K.SPORT[L[0][0]].type,name:q.name.trim()||G.n,desc:K.raceText(r,h>=1.25?{carbs:K.carbAim(h),fluid:.6,gel:25,bottle:500,drink:30}:null,''),sec:R.sec,dist:L.reduce((a,l)=>a+l[1],0),date:rd(),grp:p.name})}},
        plural(add.filter(K.isW).length,'økt','økter')+' er lagt inn'+(P.S.key?'. Se over og send når du er klar':''),st);st.back={n:st.undo.length,u:st.undo,e}}}});      // angrer du, åpnes planen igjen
}

/* ---------- veiviser: én side med planen under ---------- */
const ROLE={lett:'rolig',hard:'hard',lang:'lang'},OPTS=[['','–'],...['swim','ride','run'].flatMap(s=>Object.keys(ROLE).map(r=>[s+':'+r,K.SPORT[s].n+', '+ROLE[r]])),['str:lett','Styrke']];
function wzNew(){
  const now=P.today(),m=K.monday(now),hist=[1,2,3,4].map(i=>K.weekSum([],st.acts,K.addDays(m,-7*i)).done),goal=P.C.store.get('mal','oly');
  const race=st.base.filter(e=>K.isRace(e)&&e.date>now).sort((a,b)=>a.cat<b.cat?-1:a.cat>b.cat?1:a.date<b.date?-1:1)[0];     // hovedmålet (A) først
  return wzHours({goal:K.GOAL[goal]?goal:'oly',race:race?race.date:'',weeks:12,start:m===now?m:K.addDays(m,7),brick:true,tpl:null,week:null,view:0,hist});
}
/* timene planen går ut fra. For et mål i én idrett er det timene i den idretten, og styrken, som teller: åtte timer i uka med mest sykling er ikke åtte timer løping */
function wzHours(w){
  const sp=K.GOAL[w.goal].sp,sum=d=>Object.values(d).reduce((a,b)=>a+b,0),L=(w.hist||[]).filter(d=>sum(d)>0),mean=f=>L.length?L.reduce((a,d)=>a+f(d),0)/L.length/3600:0;
  const all=mean(sum),own=sp==='tri'?all:mean(d=>d[sp]+d.str);
  w.avg=all;w.own=all-own>=.25?own:null;w.h0=L.length?K.clamp(K.round(own,.5),1.5,20):5;w.h1=K.round(w.h0*1.5,.5);return w;
}
const wzWeek=w=>w.week||K.WEEK[K.GOAL[w.goal].sp];
const wzTpl=w=>P.C.tpls().filter(t=>w.tpl?w.tpl.includes(t.id):!t.opt).map(t=>{const e=P.tplEv(t);return {name:e.name,desc:e.desc,sec:e.sec}});
function wzPlan(w){
  const tri=K.GOAL[w.goal].sp==='tri',race=w.goal!=='none'&&K.isDate(w.race)?w.race:null;if(race&&race<w.start)return null;if(w.goal!=='none'&&!race)return null;
  if(race&&K.diffDays(race,w.start)>7*60)return null;
  return K.buildPlan({goal:w.goal,start:w.start,...(race?{race}:{weeks:w.weeks}),h0:w.h0,h1:w.h1,week:wzWeek(w),keep:!!w.week,str:wzTpl(w),th:P.th(),cfg:P.cfg(),pool:P.Z.pool,brick:tri&&w.brick,id:uid(),name:K.GOAL[w.goal].n});
}
const num=(f,v,label)=>`<div class="stp3"><button data-a="wn:${f}:-1" data-rep aria-label="${label}: mindre">${I.minus}</button><output>${v}</output><button data-a="wn:${f}:1" data-rep aria-label="${label}: mer">${I.plus}</button></div>`;
function wizard(){
  const w=st.wz,G=K.GOAL[w.goal],wk=wzWeek(w),p=wzPlan(w),T=P.C.tpls(),str=wk.some(d=>d.some(x=>x[0]==='str')),tri=G.sp==='tri',mons=Array.from({length:30},(_,i)=>K.addDays(K.monday(P.today()),7*i));
  let prev='';
  if(p){
    const E=K.placePlan(p,w.start,uid),W=Array.from({length:p.weeks},(_,i)=>K.weekSum(E,[],K.addDays(w.start,7*i))),v=Math.min(w.view,p.weeks-1),m=K.addDays(w.start,7*v),h=p.hours[v],L=E.filter(e=>K.isW(e)&&e.date>=m&&e.date<=K.addDays(m,6)),n=E.filter(K.isW).length,all=W.map(x=>x.sec/3600),hs=all.filter((_,i)=>!p.hours[i].easy&&p.hours[i].ph!=='taper'),top=Math.max(...(hs.length?hs:all)),lo=Math.min(...(hs.length?hs:all));
    /* høyst ett hint: for kort tid til å øke, øktene har nådd taket sitt, eller langturen er langt unna det målet trenger */
    const slow=p.slow&&w.h1-p.peak>=.5,few=!slow&&hs.length&&w.h1-top>=.75,mx=s=>Math.max(0,...E.filter(e=>K.isW(e)&&K.sportOf(e.type)===s).map(e=>e.sec/60)),short=Object.entries(G.long).find(([s,m])=>mx(s)&&mx(s)<m*.6);
    const hint=slow?(hs.length>1?`Fra ${K.nf(w.h0,1)} til ${K.nf(w.h1,1)} timer på ${plural(hs.length,'uke','uker')} er mer enn ti prosent opp i uka. Planen stopper på ${K.nf(p.peak,1)} timer.`:`Det er for kort tid til å trappe opp. Planen går ut fra ${K.nf(w.h0,1)} timer i uka, og trapper ned mot konkurransen.`)
      :few?`Øktene blir ikke lengre enn det som er nyttig for målet. Vil du opp i ${K.nf(w.h1,1)} timer, legger du til en økt under «En vanlig uke».`
      :p.cut?`Timene rekker ikke til alle øktene. I ${p.cut===p.weeks?'ukene':plural(p.cut,'uke','uker')} er de rolige tatt ut, så langturen og intervallene får plass. Setter du uka sammen selv, blir alle med.`
      :short&&hs.length>=4?`Den lengste ${short[0]==='ride'?'sykkelturen':short[0]==='run'?'løpeturen':'økta'} blir ${K.hm(mx(short[0])*60)}. Til ${G.n.toLowerCase()} er ${K.hm(short[1]*60)} vanlig. Øk timene, eller ta bort en rolig økt under «En vanlig uke».`:'';
    prev=`<p class="xsum"><b>${plural(p.weeks,'uke','uker')}, ${plural(n,'økt','økter')}</b>, ${hs.length?(top-lo<.05?K.nf(top,1):'fra '+K.nf(lo,1)+' til '+K.nf(top,1)):'ned fra '+K.nf(top,1)+' til '+K.nf(lo,1)} timer i uka. ${p.blocks.map(b=>b.name+' '+plural(b.to-b.from+1,'uke','uker')).join(', ')}.</p>${hint?`<p class="hint">${hint}</p>`:''}
      ${P.strip(E,W.map(x=>x.mon),{plan:true,cur:m,n:1,act:'wv'})}<div class="wn sm"><button class="rb" data-a="wv:${K.addDays(m,-7)}"${v?'':' disabled'} aria-label="Uka før">${I.left}</button><div class="wt"><b>Uke ${v+1}</b><small>${p.blocks.find(b=>v+1>=b.from&&v+1<=b.to).name}${h.easy?', lett uke':''} · ${hc(W[v].sec)}</small></div><button class="rb" data-a="wv:${K.addDays(m,7)}"${v<p.weeks-1?'':' disabled'} aria-label="Uka etter">${I.right}</button></div>
      <ul class="wzl">${K.DAG2.map((d,i)=>{const x=L.filter(e=>K.wday(e.date)===i);return `<li><b>${d}</b><span>${x.map(e=>`<span class="s-${K.sportOf(e.type)}"><i class="ei">${SI(K.sportOf(e.type))}</i>${esc(e.name)}</span>`).join('')||'<em>fri</em>'}</span></li>`}).join('')}</ul>`;
  }else prev=`<p class="hint">${w.goal==='none'?'':!w.race?'Velg datoen for konkurransen, så ser du planen her.':w.race<w.start?'Datoen er før planen starter.':'Datoen er mer enn 60 uker fram. Velg en senere start.'}</p>`;
  return `<div class="obhd ped"><button class="lnk" data-a="wzx">Avbryt</button><span class="obt">Ny plan</span><button class="btn" data-a="wzok"${p?'':' disabled'}>Åpne planen</button></div><div class="obgrid wz"><div class="obs"><div class="card2">
    <label class="fr"><span>Mål</span><select data-f="w:goal">${Object.entries(K.GOAL).map(([k,x])=>`<option value="${k}"${k===w.goal?' selected':''}>${x.n}</option>`).join('')}</select></label>
    ${w.goal==='none'?`<div class="fr"><span>Varer</span>${num('weeks',plural(w.weeks,'uke','uker'),'Antall uker')}</div>`:`<label class="fr"><span>Konkurransen er</span><input type="date" data-f="w:race" value="${w.race}" min="${w.start}"></label>`}
    <label class="fr"><span>Starter</span><select data-f="w:start">${mons.map(m=>`<option value="${m}"${m===w.start?' selected':''}>${m===K.monday(P.today())?'Denne uka':'Mandag '+(+m.slice(8))+'. '+K.MND[+m.slice(5,7)-1]}</option>`).join('')}</select></label>
    <div class="fr"><span>Timer i uka nå</span>${num('h0',K.nf(w.h0,1)+' t','Timer nå')}</div><div class="fr"><span>På det meste</span>${num('h1',K.nf(w.h1,1)+' t','Timer på det meste')}</div>
    ${w.avg?`<p class="hint">${w.own!=null?`De siste ukene har du ${G.sp==='run'?'løpt':G.sp==='ride'?'syklet':'svømt'} ${K.nf(w.own,1)} timer i uka, styrke medregnet, og trent ${K.nf(w.avg,1)} timer i alt. Planen går ut fra de ${K.nf(w.own,1)}.`:`De siste ukene har du trent ${K.nf(w.avg,1)} timer i snitt.`}</p>`:''}${tri?`<label class="fr chk"><span>Brick: kort løp rett etter langturen på sykkel</span><input type="checkbox" class="sw" data-f="w:brick"${w.brick?' checked':''}></label>`:''}</div>
    <div class="card2"><h3>En vanlig uke</h3>${K.DAGER.map((d,i)=>{const L=wk[i],s=j=>{const v=L[j]?L[j].join(':'):'';return `<select data-f="wd:${i}:${j}" aria-label="${cap(d)}, økt ${j+1}">${OPTS.map(([k,t])=>`<option value="${k}"${k===v?' selected':''}>${t}</option>`).join('')}</select>`};return `<div class="wd"><b data-s="${K.DAG2[i]}">${cap(d)}</b><span>${s(0)}${L.length?s(1):''}</span></div>`}).join('')}${w.week?'<button class="lnk" data-a="wzstd">Bruk forslaget igjen</button>':''}</div>
    ${str&&T.length?`<div class="card2"><h3>Styrkeøkter</h3>${T.map(t=>`<label class="fr chk"><span>${esc(t.name)}</span><input type="checkbox" class="sw" data-f="wt:${esc(t.id)}"${(w.tpl?w.tpl.includes(t.id):!t.opt)?' checked':''}></label>`).join('')}<p class="hint">Malene du har laget under Styrke, brukes på omgang.</p></div>`:str?'<p class="hint">Lag gjerne en mal under Styrke først, så fylles styrkeøktene med øvelser.</p>':''}
  </div><div class="obm"><div class="card2 wzp">${prev}</div></div></div>`;
}

/* ---------- soner ---------- */
const pz=t=>P.secIn(t);
function zoneTab(){
  const T=P.th(),Z=P.Z,c=P.cfg(),A=Z.icu||{};
  const live=(sp,m,i)=>{const b=K.bounds(sp,m,c),lo=i?b[i-1]:null,hi=i<4?b[i]:null,X=T[sp],f=v=>m==='p'?Math.round(X.p*v/100):m==='h'?Math.round(X.h*v/100):K.mmss((sp==='swim'?100:1000)/(X.s*v/100));
    if(m==='p'&&!X.p||m==='h'&&!X.h||m==='s'&&!X.s)return '–';return lo==null?(m==='s'?'&gt;':'&lt;')+f(hi):hi==null?(m==='s'?'&lt;':'&gt;')+f(lo):f(lo)+'–'+f(hi)};
  const pct=(sp,m,i)=>{const b=K.bounds(sp,m,c);return i===0?'&lt;'+b[0]:i===4?'&gt;'+b[3]:b[i-1]+'–'+b[i]};
  const use=(k,now,v,t)=>v&&Math.abs(v-(now||0))>(k.endsWith('.s')?.004:0)?`<button class="lnk us" data-a="zuse:${k}">intervals.icu: ${t(v)} · bruk</button>`:'';
  const inp=(f,v,u,l,k,icu,t)=>`<div class="fr zi"><label for="z-${f}">${l}</label><span><input id="z-${f}" data-f="z:${f}" value="${v||''}" placeholder="–" autocomplete="off"${/:/.test(v)||f==='css'||f==='tp'?'':' inputmode="numeric"'}><small>${u}</small></span>${use(k,...icu,t)}</div>`;
  const tab=(sp,cols)=>{const on=st.open['z:'+sp];return `<table class="zt"><thead><tr><th>Sone</th><th>${{ride:'% FTP',run:'% terskel',swim:'% CSS'}[sp]}</th>${cols.map(x=>`<th>${x[1]}</th>`).join('')}</tr></thead><tbody>${[0,1,2,3,4].map(i=>`<tr><td><i class="z${i+1}"></i>I${i+1}<small>${K.INAME[i]}</small></td><td>${on&&i<4?`<label><span>til </span><input data-f="b:${sp}:${K.MAIN[sp]}:${i}" value="${K.bounds(sp,K.MAIN[sp],c)[i]}" inputmode="numeric" aria-label="I${i+1}, øvre grense i prosent"></label>`:pct(sp,K.MAIN[sp],i)}</td>${cols.map(x=>`<td>${live(sp,x[0],i)}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <p class="zf"><button class="lnk" data-a="open:z:${sp}">${on?'Ferdig':'Endre grensene'}</button>${c[sp]?`<button class="lnk" data-a="zstd:${sp}">Bruk standard</button>`:''}</p>`};
  const pace=v=>K.mmss(v)+' /km',n=v=>v+'';
  return `<div class="znt"><p>I1–I5 er skalaen til Olympiatoppen, lik i alle idretter, med terskelen øverst i I3. Økter merkes ut fra tiden i sonene: <b>lett</b> (I1–I2), <b>moderat</b> (I3) eller <b>hard</b> (I4–I5).</p></div><div class="zg">
  <section class="card2 s-ride"><h3><span class="ei">${I.ride}</span>Sykkel</h3>${inp('ftp',P.S.ftp,'W','FTP','ride.p',[P.S.ftp,A.ride&&A.ride.p],v=>v+' W')}${inp('rh',P.S.lthrB,'slag/min','Terskelpuls','ride.h',[P.S.lthrB,A.ride&&A.ride.h],n)}${tab('ride',[['p','Watt'],['h','Puls']])}</section>
  <section class="card2 s-run"><h3><span class="ei">${I.run}</span>Løp</h3>${inp('tp',K.mmss(P.S.tPace),'per km','Terskelfart','run.s',[1000/P.S.tPace,A.run&&A.run.s],v=>pace(1000/v))}${inp('lh',P.S.lthr,'slag/min','Terskelpuls','run.h',[P.S.lthr,A.run&&A.run.h],n)}${inp('rp',P.S.rFtp,'W','Terskelwatt (Stryd)','run.p',[P.S.rFtp,A.run&&A.run.p],v=>v+' W')}${tab('run',[['s','Fart'],['h','Puls'],['p','Watt']])}</section>
  <section class="card2 s-swim"><h3><span class="ei">${I.swim}</span>Svøm</h3>${inp('css',Z.swim.css?K.mmss(Z.swim.css):'','per 100 m','CSS (terskelfart)','swim.s',[T.swim.s,A.swim&&A.swim.s],v=>K.mmss(100/v)+' /100 m')}
    <div class="css"><p class="hint">Har du ikke CSS? Svøm 400 m og 200 m så fort du klarer, med god pause mellom, og skriv inn tidene:</p><div class="two"><label class="fl"><span>400 m</span><input data-f="z:t400" value="${st.t400||''}" placeholder="7:20" autocomplete="off"></label><label class="fl"><span>200 m</span><input data-f="z:t200" value="${st.t200||''}" placeholder="3:30" autocomplete="off"></label></div>${cssTxt()}</div>
    ${tab('swim',[['s','Fart']])}${P.S.key&&Z.swim.css&&A.at&&(!A.swim||!A.swim.s||Math.abs(100/A.swim.s-Z.swim.css)>=.5)?`<div class="tip in"><p>${A.swim&&A.swim.s?'intervals.icu har en annen CSS.':'intervals.icu har ingen CSS. Uten den kan ikke klokka få målfart i svømmeøktene.'}</p><button class="btn sec" data-a="csssend">Lagre CSS på intervals.icu</button></div>`:''}</section></div>
  <p class="hint">${P.S.key?'Tersklene følger intervals.icu. Skriver du inn et annet tall, gjelder det bare på denne enheten, og bare i nye økter.':'Endrer du en terskel, gjelder den nye økter.'} Øktene som ligger i kalenderen, har mål i prosent og følger terskelen på intervals.icu.</p>`;
}
const cssNow=()=>{const a=pz(st.t400||''),b=pz(st.t200||'');return a&&b?K.cssOf(a,b):null};
const cssTxt=()=>{const c=cssNow();return st.t400&&st.t200?c&&c>=50&&c<300?`<p class="xsum">CSS: <b>${K.mmss(c)} per 100 m</b> <button class="lnk" data-a="cssuse">Bruk</button></p>`:'<p class="hint warn">Sjekk tidene. 400 m skal ta mer enn dobbelt så lang tid som 200 m.</p>':''};
/* tersklene på intervals.icu. Tallene og sonene for sykkel og løp byttes i index.html når de er endret der (pullTh). CSS for svøm følger samme regel her.
   Har du et annet tall selv, vises begge, med «bruk» */
async function icuZones(){
  const L=await P.req('/sport-settings')||[],Z=P.Z,A={at:Date.now()},get=s=>L.find(x=>(x.types||[]).some(t=>K.sportOf(t)===s&&/^(Ride|Run|Swim)$/.test(t)))||L.find(x=>(x.types||[]).some(t=>K.sportOf(t)===s));
  const r=get('ride'),l=get('run'),s=get('swim');
  if(r)A.ride={p:r.indoor_ftp||r.ftp||null,h:r.lthr||null};
  if(l)A.run={s:l.threshold_pace||null,h:l.lthr||null,p:l.indoor_ftp||l.ftp||null};
  if(s){A.swim={id:s.id,s:s.threshold_pace||null};if(A.swim.s&&A.swim.s!==((Z.icu||{}).swim||{}).s)Z.swim.css=Math.round(1000/A.swim.s)/10}
  Z.icu=A;P.saveZ();return A;
}
function zUse(k){const A=P.Z.icu||{},[s,m]=k.split('.'),v=A[s]&&A[s][m];if(!v)return;
  if(k==='ride.p')P.S.ftp=v;else if(k==='ride.h')P.S.lthrB=v;else if(k==='run.s')P.S.tPace=Math.round(1000/v);else if(k==='run.h')P.S.lthr=v;else if(k==='run.p')P.S.rFtp=v;else if(k==='swim.s')P.Z.swim.css=Math.round(1000/v)/10;zSaved()}
const zSaved=()=>{P.C.saveS();P.saveZ();P.C.synced();P.paint()};
/* felt i sonefanen. Gir en melding når verdien ikke går */
function zSet(f,v){
  const S=P.S,Z=P.Z,n=P.numIn(v),in2=(a,b)=>n&&n>=a&&n<=b;
  if(f==='t400'||f==='t200'){st[f]=v.trim();P.paint();return}
  if(f==='ftp'){if(!in2(50,700))return 'Skriv FTP i watt';S.ftp=Math.round(n)}
  else if(f==='rp'){if(!in2(50,700))return 'Skriv terskelwatt';S.rFtp=Math.round(n)}
  else if(f==='lh'){if(!in2(90,220))return 'Skriv terskelpulsen';S.lthr=Math.round(n)}
  else if(f==='rh'){if(!v.trim())S.lthrB=0;else if(!in2(90,220))return 'Skriv terskelpulsen';else S.lthrB=Math.round(n)}
  else if(f==='tp'){const s=pz(v);if(!s||s<140||s>720)return 'Skriv farten som 4:30';S.tPace=s}
  else if(f==='css'){if(!v.trim())Z.swim.css=null;else{const s=pz(v);if(!s||s<50||s>300)return 'Skriv farten per 100 m som 1:50';Z.swim.css=s}}
  zSaved();
}
function zBound(sp,m,i,v){const n=P.numIn(v),b=[...K.bounds(sp,m,P.cfg())];b[+i]=Math.round(n||0);if(!K.okBnd(b))return 'Grensene må øke nedover, og ligge mellom 30 og 200 %';P.Z.cfg[sp]={...(P.Z.cfg[sp]||{}),[m]:b};
  if(sp==='run')P.Z.cfg.run.p=b;zSaved()}
/* CSS sendes bare når du ber om det. Hele oppsettet for svømming hentes, ett felt byttes, og resten sendes tilbake som det var */
function cssSend(){
  const A=P.Z.icu||{},id=A.swim&&A.swim.id;if(!id)return P.C.toast('Svømming er ikke satt opp på intervals.icu. Legg det til under Settings der først.');
  P.C.sheet({title:'Lagre CSS på intervals.icu?',text:'Terskelfarten for svømming settes til '+K.mmss(P.Z.swim.css)+' per 100 m. Resten av oppsettet ditt røres ikke.',ok:'Lagre',no:'Avbryt',onOk:async()=>{
    try{const o=await P.req('/sport-settings/'+id),v=100/P.Z.swim.css;await P.req('/sport-settings/'+id+'?recalcHrZones=false',{method:'PUT',body:{...o,threshold_pace:v}});await icuZones();P.C.toast('CSS er lagret på intervals.icu')}catch(e){P.C.toast(e.message)}P.paint()}});
}

P.tabs({libTab,planTab,wizard,planEd,zoneTab});
Object.assign(P,{groups,outSheet,setStart,libItem,newLib,openPlan,openOwn,openIcu,dupPlan,whole,chgTxt,draftTxt,outPlan,refold,loose,keepEd,closeSheet,savePlan,sig,placeSheet,wzNew,wzHours,wzPlan,wzWeek,icuZones,zUse,zSet,zBound,cssSend,cssNow});
})(self);
