/* Tråkk · Planlegg: planene som ligger i kalenderen. Legg inn, fortsett der du slapp, oppdater og ta ut.
   st.D.links = {g: L}. g er de åtte tegnene øktene i planen har i merket sitt, og L er planen slik den ble lagt inn («pågående planer» i kjerne.js).
   L.ref sier hvor planen ligger under Planer: 'o:' og nummeret på intervals.icu, 'd:' og nøkkelen til utkastet, eller '' når den bare ligger i kalenderen */
(function(root){
'use strict';
const P=root.TraakkPlanDel,{st,K,U,plural}=P,{esc,uid}=U,{ark,shut,mi,xseg,fld}=P;
const links=()=>st.D.links||{},cal=()=>K.pair(K.view(st.base,st.D),st.acts),dayTxt=d=>+d.slice(8)+'. '+K.MND[+d.slice(5,7)-1],own8=/^[0-9a-z]{8}$/;
const tok=()=>uid().replace(/[^0-9a-z]/g,''),mark=g=>()=>'trakk-'+g+'-'+tok().slice(-12),clean=({u,t,q,off,...x})=>x;
const name=(g,n)=>P.C.store.set('planNavn',Object.fromEntries([...Object.entries(P.C.store.get('planNavn',{})).filter(([k])=>k!==g),[g,n]].slice(-40)));

/* planene slik kalenderen har dem nå: er alt skjøvet der, er starten det også */
let lm={};
/* ligger det flere uker der enn det som ble lagt inn herfra, er de lagt inn fra en annen enhet. En økt du selv har tatt med i planen, står ikke i den, og teller ikke */
const seen=(L,g)=>{if(!L.to)return L;const kn=new Set([...L.items.map(x=>x.u),...(L.x||[])]),uke=e=>Math.floor(K.diffDays(e.date,L.start)/7),w=Math.max(0,...cal().filter(e=>K.gid(e)===g&&K.isW(e)&&!kn.has(K.eRef(e))&&L.items.some(x=>x.type===e.type&&x.name===e.name&&Math.floor(x.day/7)===uke(e))).map(e=>uke(e)+1));return w>L.to?{...L,to:w>=L.weeks?0:w}:L};
const link=g=>{const T=P.today();if(lm.b!==st.base||lm.r!==st.rev||lm.a!==st.acts||lm.t!==T)lm={b:st.base,r:st.rev,a:st.acts,t:T,m:new Map()};if(!lm.m.has(g)){const L=links()[g];const q=L&&seen(K.planShift(L,cal(),T),g);lm.m.set(g,q?{...q,off:K.weekOff(q,cal())}:null)}return lm.m.get(g)};

/* planene som ligger i kalenderen: {id, name, list, rest (kan tas ut), cut (perioder du er midt i), L eller m (planen øktene ser ut til å komme fra)}. Regnes ut på nytt bare når noe er endret */
let gm={};
function groups(){
  const T=P.today();if(gm.b===st.base&&gm.f===st.fold&&gm.r===st.rev&&gm.a===st.acts&&gm.t===T)return gm.g;
  const F=(st.fold||[]).filter(f=>f.type==='PLAN'),at=(own,ref)=>F.filter(f=>f.own===own).map(f=>({...K.planFromIcu(f),ref:ref(f)}));
  const all=[...at(true,f=>'o:'+f.id),...Object.entries(st.D.plans||{}).map(([k,p])=>({...P.whole(p),ref:p.on?'o:'+p.on:'d:'+k})),...at(false,()=>'')];
  const X=links(),own=new Map(),names={...P.C.store.get('planNavn',{})};for(const g in X){names[g]=X[g].name;for(const u of [...X[g].items.map(x=>x.u),...(X[g].x||[])])if(u)own.set(u,g)}
  const G=K.planGroups(cal(),all,names,own);for(const g in X)if(!G.some(q=>q.id===g))G.push({id:g,name:X[g].name,list:[]});
  const g=G.map(q=>{const L=link(q.id),m=L?null:K.planOf(q.list,all,q.name);return {...q,name:q.name==='Plan'&&m?m.p.name:q.name,L,m,rest:q.list.filter(e=>!e.done&&e.date>=T&&!K.isRace(e)),cut:q.list.filter(e=>e.cat==='NOTE'&&e.date<T&&e.end>=T)}})
    .filter(q=>q.rest.length||(q.L||!(st.D.ute||{})[q.id])&&(q.list.length||P.S.key&&!st.at)&&from(q)&&K.addDays(from(q).s,7*from(q).n-1)>=T&&(q.L||(l=>l.items.every(x=>x.u||!K.isW(x)||l.to&&x.day>=7*l.to))(K.planLink(q.m.p,q.m.start,q.list))));
  gm={b:st.base,f:st.fold,a:st.acts,r:st.rev,t:T,g};return g;
}
/* datoen en dag i planen har i kalenderen, når planen starter s, og tilbake. Er noen av ukene skjøvet, følger datoene med */
const offOf=(e,k)=>{const L=e&&e.start&&linked(e);return L&&L.start===e.start&&L.off?(L.off[Math.min(k,L.off.length-1)]||0):0};
const dayAt=(e,n)=>K.addDays(e.start,n+offOf(e,Math.floor(n/7)));
function dayOf(e,d){for(let k=0;k<e.p.weeks;k++){const m=K.addDays(e.start,7*k+offOf(e,k)),n=K.diffDays(d,m);if(n>=0&&n<7)return 7*k+n}return null}
const from=q=>q.L?{s:q.L.start,n:q.L.weeks}:q.m?{s:q.m.start,n:q.m.p.weeks}:null;
const restTxt=g=>{const w=g.rest.filter(K.isW).length;return plural(w,'økt','økter')+(g.rest.length?', '+K.dShort(g.rest[0].date)+'–'+K.dShort(g.rest[g.rest.length-1].date):'')};
/* hvor langt du er kommet */
function goTxt(q){
  const r=from(q),W=q.list.filter(K.isW),dn=W.filter(e=>e.done).length;if(!r)return restTxt(q);const w=Math.floor(K.diffDays(P.today(),r.s)/7)+1;
  return [w<1?'Starter '+K.dShort(r.s):'Uke '+Math.min(w,r.n)+' av '+r.n,dn?dn+' av '+W.length+' økter gjort':plural(W.length,'økt','økter'),q.L&&q.L.to?'lagt inn til og med uke '+q.L.to:''].filter(Boolean).join(' · ');
}
function runRow(q){
  const W=q.list.filter(K.isW),dn=W.filter(e=>e.done).length;
  return `<div class="prw run"><button class="pr" data-a="prun:${esc(q.id)}" aria-label="Åpne ${esc(q.name)}"><span class="et"><b>${esc(q.name)}</b><small>${goTxt(q)}</small>${dn?`<span class="pg"><i style="width:${Math.round(dn/W.length*100)}%"></i></span>`:''}</span></button><button class="prd" data-a="pout:${esc(q.id)}" aria-label="Ta ut ${esc(q.name)} av kalenderen">Ta ut</button></div>`;
}

/* ---------- fortsett på en plan ---------- */
/* merket til en plan som ble lagt inn på intervals.icu: det samme hver gang, så notatet finner den igjen */
const hash8=t=>{let a=2166136261,b=5381;for(const c of String(t)){a=Math.imul(a^c.charCodeAt(0),16777619);b=Math.imul(b,33)^c.charCodeAt(0)}return ((a>>>0).toString(36)+(b>>>0).toString(36)+'00000000').slice(0,8)};
/* planen som {g, L}. Er den lagt inn på en annen enhet, eller før Tråkk husket slikt, kobles øktene i kalenderen til planen de kommer fra. Finnes ikke den lenger, lages planen av øktene som ligger der */
function linkOf(q){
  if(q.L)return {g:q.id,L:q.L};const g=own8.test(q.id)?q.id:hash8(q.id);let p,s;
  if(q.m){p=q.m.p;s=q.m.start}
  else{s=K.monday(q.list[0].date);p=K.toPlan(q.list.filter(e=>!K.isRace(e)).map(e=>({...P.bare(e),color:e.color||null,date:e.date,end:e.end})),s,{name:q.name,note:'',weeks:1,race:null})}
  return {g,L:{...K.planLink(p,s,q.list),name:q.name,ref:q.m?p.ref||'':''}};
}
/* planen som ligger i kalenderen, når den åpnes fra lista over planer eller utkast */
function runOf(e){const r=e.on?'o:'+e.on:e.draft?'d:'+e.draft:'',q=r&&groups().find(q=>(q.L||q.m&&q.m.p||{}).ref===r);return q?linkOf(q):null}
const linked=e=>e&&e.g?link(e.g)||e.L||null:null;
async function openRun(id){
  const get=()=>groups().find(x=>x.id===id);let q=get();if(!q)return;
  if(P.S.key&&!st.fold&&(!q.L||/^o/.test(q.L.ref))){P.C.toast('Henter planen …');await P.loadFolders();q=get();if(!q)return;if(!st.fold)return P.C.toast('Fikk ikke hentet planen. Prøv igjen')}
  const run=linkOf(q),{g,L}=run,r=L.ref.slice(2),d=L.ref[0]==='d'&&st.D.plans[r],f=L.ref[0]==='o'&&(st.fold||[]).find(f=>f.own&&f.type==='PLAN'&&String(f.id)===r);
  if(d&&d.on)P.openOwn(d,r,{run});else if(d)P.openPlan(d,{draft:r,start:d.start,run});else if(f)P.openIcu(f,{run});
  else P.openPlan({id:'r'+g,name:L.name,note:L.note,weeks:L.weeks,race:L.race,items:L.items.map(clean)},{run:{g,L:{...L,ref:''}}});
}
/* øktene i planen som er åpen, og som er gjort: dag, idrett og navn */
let dm={};
function doneIn(e){
  const L=linked(e);if(!L)return null;if(dm.L===L&&dm.b===st.base&&dm.a===st.acts&&dm.r===st.rev)return dm.s;
  const C=new Map(cal().map(x=>[K.eRef(x),x])),s=new Set(L.items.filter(x=>x.u&&(C.get(x.u)||{}).done).map(x=>x.day+'|'+x.type+'|'+x.name));dm={L,b:st.base,a:st.acts,r:st.rev,s};return s;
}
const syncOpt=(e,L,to,u)=>({g:e.g,start:e.start||L.start,to,today:P.today(),uid:u,tag:e.on?P.tagFor:null});
/* det som er ulikt uansett hvem som endret det: økter du selv har flyttet, endret eller tatt ut i kalenderen */
const oddS=(L,g)=>new Set(K.planSync({...L,items:L.items.map(x=>({...x,q:1}))},{name:L.name,weeks:L.weeks,items:L.items.map(({t,...x})=>t?{...x,tags:K.withTag(x.tags,t)}:x)},cal(),{g,start:L.start,to:L.to,today:P.today(),uid:()=>'x'}).ask.filter(a=>a.id[0]==='j').map(a=>+a.id.slice(1))),odd=(L,g)=>{const S=oddS(L,g);return {...L,items:L.items.map((x,i)=>S.has(i)?{...x,q:1}:x)}},oddN=(e,L)=>oddS(L,e.g).size;
/* linja øverst i planen: hva som ligger i kalenderen, og om noe gjenstår */
function runTxt(e){
  const L=linked(e);if(!L)return '';const at='I kalenderen fra '+dayTxt(L.start)+(L.to?', til og med uke '+L.to:'');if(P.S.key&&!st.at)return at+'.';
  const r=K.planSync(L,P.outPlan(),cal(),syncOpt(e,L,L.to,()=>'x')),n=r.add.length+r.mod.length+r.del.length+r.ask.length;
  return at+'. '+(n?plural(n,'endring er','endringer er')+' ikke lagt inn der ennå.':(d=>d?'Alt er lagt inn, men '+plural(d,'økt','økter')+' er annerledes i kalenderen.':'Kalenderen er lik planen.')(oddN(e,L)));
}
const ready=()=>{if(!P.S.key||st.at)return true;P.C.toast(st.err||'Kalenderen er ikke hentet ennå. Vent litt og prøv igjen');P.load();return false};
/* legger det som skal gjøres, i laget med endringer. Merkene _g (navnet) og _gi (planen) samler det til én linje i oversikten */
function apply(D,b,L,n,g){for(const a of L){if(a.k==='add')D.add[a.ev.key]=a.ev;else{if(a.k==='mod')K.change(D,b,a.key,a.patch);else K.remove(D,a.key,b);const w=!D.add[a.key]&&D.was[a.key.slice(1)];if(w){w._g=n;w._gi=g}}}}
/* husker planen slik den nå ligger i kalenderen. Planer som var ferdige for et halvt år siden, glemmes */
function remember(D,g,p,r,o){
  const X=D.links=D.links||{},T=P.today();for(const k in X)if(K.addDays(X[k].start,7*X[k].weeks+180)<T)delete X[k];for(const k in D.ute||{})if(K.addDays(D.ute[k],400)<T)delete D.ute[k];
  X[g]={name:p.name,note:p.note||'',start:o.start,weeks:p.weeks,to:o.to&&o.to<p.weeks?o.to:0,race:p.race?{...p.race}:null,ref:o.ref,items:r.items,x:o.x||[]};
}
/* hvor planen ligger etterpå. Er den endret uten at endringene lagres, har kalenderen sin egen utgave */
const refOf=(e,un,put)=>e.on?un&&!put?'':'o:'+e.on:put?'d:'+put.k:e.draft&&!un?'d:'+e.draft:'';
const toSel=(v,n,s)=>`<select data-f="to"><option value="0">Hele planen, ${plural(n,'uke','uker')}</option>${Array.from({length:n-1},(_,i)=>`<option value="${i+1}"${v===i+1?' selected':''}>Til og med uke ${i+1} (${K.dShort(s(i)).replace(/^\S+ /,'')})</option>`).join('')}</select>`;
const saveRow=q=>`<label class="mrow"><span>Lagre endringene i planen også</span><input type="checkbox" class="sw" data-f="save"${q.save?' checked':''}></label>`;

/* ---------- oppdater kalenderen ---------- */
const WHAT={date:'dagen',name:'navnet',desc:'innholdet',tags:'merket',days:'varigheten',indoor:'inne eller ute',target:'målet',carbs:'karbohydratet',time:'klokkeslettet',color:'fargen'};
const list=a=>a.length>1?a.slice(0,-1).join(', ')+' og '+a[a.length-1]:a.join('');
const askTxt=a=>a.k==='mod'&&a.f.includes('date')?'I kalenderen '+K.dShort(a.from)+', i planen '+K.dShort(a.date):K.dShort(a.date)+' · '+(a.k==='add'?'i planen, men ikke i kalenderen':a.k==='del'?'tatt ut av planen, men endret i kalenderen':a.q?'ulikt: '+list(a.f.map(k=>WHAT[k]||k)):list(a.f.map(k=>WHAT[k]||k))+' er endret i kalenderen');
/* den siste uka etter det som er lagt inn, som du har jobbet med siden sist. Det er den du trolig vil ha med nå. Uker som bare er flyttet fordi en uke er satt inn eller tatt ut foran, teller ikke */
function newTo(L,p){
  if(!L.to||L.to>=p.weeks)return 0;const w=X=>{const o={};for(const x of X){const k=Math.floor(x.day/7);(o[k]=o[k]||[]).push([x.day%7,x.type,x.name,x.desc,x.sec].join('|'))}return k=>(o[k]||[]).sort().join()},a=w(L.items),b=w(p.items),n=p.weeks-L.weeks;let to=L.to;
  for(let k=L.to;k<p.weeks;k++){const s=b(k);if(s!==a(k)&&!(n&&k-n>=L.to&&s===a(k-n)))to=k+1}return to>=p.weeks?0:to;
}
function syncSheet(){
  const e=st.ed;let L=linked(e);if(!L)return placeSheet();if(!ready())return;
  const p=P.outPlan(),un=!!(e.on||e.draft)&&P.edChg(e),s=e.start||L.start,q={to:newTo(L,p),save:un,use:new Set(),all:false};let d=oddN(e,L),r;const calc=()=>{r=K.planSync(q.all?odd(L,e.g):L,p,cal(),syncOpt(e,L,q.to,mark(e.g)))};calc();
  /* er kalenderen eller planen endret siden dette ble regnet ut, også i et annet vindu, vises det på nytt før noe gjøres */
  const sig=()=>JSON.stringify([r.add.map(a=>a.name+a.date),r.mod.map(a=>[a.key,a.patch]),r.del.map(a=>a.key),r.ask.map(a=>[a.id,a.key,a.f])]),fersk=()=>{const a=sig();L=linked(e)||L;d=oddN(e,L);calc();if(sig()===a)return true;q.use.clear();re();return false};
  /* konkurransen i kalenderen, når planen nå går forbi den: etter at planen er skjøvet, for eksempel */
  const late=()=>{const W=s===L.start&&L.off||[],D=p.items.filter(x=>K.isW(x)&&(!q.to||x.day<7*q.to)).map(x=>K.addDays(s,x.day+(W[Math.min(Math.floor(x.day/7),W.length-1)]||0))).sort(),z=D[D.length-1],c=z&&cal().filter(x=>x.cat==='RACE_A'&&x.date>=s&&x.date<z&&K.diffDays(z,x.date)<28).pop();
    if(!c)return '';const n=Math.ceil(K.diffDays(z,c.date)/7);return `<p class="hint warn">Konkurransen er ${dayTxt(c.date)}, men planen går til ${dayTxt(z)}. Ta bort ${n===1?'en uke':n+' uker'} i planen, så treffer nedtrappingen.</p>`};
  const todo=()=>[...r.add,...r.mod,...r.del,...r.ask.filter(a=>q.use.has(a.id))],shift=s!==L.start,news=()=>un&&q.save||shift||(q.to||p.weeks)!==(L.to||p.weeks);
  const sum=()=>{const t=[r.add.length?plural(r.add.length,'ny','nye'):'',r.mod.length?r.mod.length+' endres':'',r.del.length?r.del.length+' tas ut':''].filter(Boolean);return t.length?`<p class="xsum"><b>${list(t)}</b></p>`:r.ask.length?'':`<p class="xsum">${d?'Alt i planen er lagt inn':'Kalenderen er lik planen'}${q.to?' til og med uke '+q.to+'. Resten av ukene ligger bare i planen':''}.</p>`};
  const re=ark({id:'sync',ny:()=>{if(!fersk())P.C.toast('Kalenderen er endret. Se over en gang til');else re()},title:'Oppdater kalenderen',html:()=>`${shift?`<p class="xsum">Planen flyttes fra ${dayTxt(L.start)} til ${dayTxt(s)}.</p>`:''}${p.weeks>1?fld('I kalenderen',toSel(q.to,p.weeks,k=>P.dayAt({...e,start:s},7*k+6))):''}${late()}${sum()}${r.old?`<p class="hint">Det som er gjort eller passert, blir stående som det er.</p>`:''}
    ${r.ask.length?`<div class="ask1"><p class="hint">${r.ask.every(a=>a.q)?'Planen og kalenderen er ulike her. Kalenderen blir stående hvis du ikke bytter':'Endret i kalenderen siden sist. Blir stående hvis du ikke bytter'}</p>${r.ask.map(a=>`<label class="mrow"><span><b>${esc(a.name)}</b><small>${esc(askTxt(a))}</small></span><input type="checkbox" class="sw" data-f="use:${a.id}" aria-label="Bruk planen: ${esc(a.name)}"${q.use.has(a.id)?' checked':''}></label>`).join('')}${r.ask.length>2?`<button class="lnk" data-x="all">${q.use.size<r.ask.length?'Bruk planen for alle':'Behold alle som de er'}</button>`:''}</div>`:''}
    ${un?saveRow(q):''}<div class="mis">${d&&!q.all&&!r.ask.length?mi('odd',plural(d,'økt','økter')+' er annerledes i kalenderen'):''}${mi('ny','Legg inn planen en gang til')}</div>`,
    foot:()=>`<button class="btn" data-x="ok">${todo().length?'Oppdater':r.ask.length?'Behold kalenderen':news()?'Lagre':'Lukk'}</button>`,
    input:el=>{const f=el.dataset.f;if(f==='to'){q.to=+el.value;q.use.clear();calc()}else if(f==='save')q.save=el.checked;else if(f.startsWith('use:'))q.use[el.checked?'add':'delete'](f.slice(4));re()},
    on:{odd:()=>{q.all=true;calc();re()},all:()=>{if(q.use.size<r.ask.length)for(const a of r.ask)q.use.add(a.id);else q.use.clear();re()},ny:()=>{shut();placeSheet()},ok:()=>{
      if(!fersk())return P.C.toast('Kalenderen er endret. Se over en gang til');const A=todo();shut();if(!A.length&&!r.ask.length&&!news())return;
      const put=un&&q.save&&P.toDraft(e),key=P.memoKey(e),ref=refOf(e,un,put),first=A.map(a=>a.date).filter(d=>d>=P.today()).sort()[0]||P.today();P.closeEd();st.tab='kal';st.mon=K.monday(first);name(e.g,p.name);
      P.edit((D,b)=>{apply(D,b,A,p.name,e.g);if(put)put(D);remember(D,e.g,p,r,{start:s,to:q.to,ref,x:L.x})},A.length?plural(A.length,'endring','endringer')+' i kalenderen'+(P.S.key?'. Se over og send når du er klar':''):'Kalenderen er som den var',st);
      P.memoMove(key,ref||'g:'+e.g,e);st.back={n:st.undo.length,u:st.undo,e}}}});
}

/* ---------- legg i kalenderen: når planen starter, hvor mange uker, og hva som skjer med det som ligger der ---------- */
function placeSheet(){
  const e=st.ed,race=e.p.race,un=(e.src||e.on||e.draft)&&P.edChg(e),q={start:e.start||P.nextMon(),race:!!race,name:'',old:'keep',end:'',save:!!un,to:0},N=e.p.weeks,n=()=>q.to||N,again=linked(e);if(again&&q.start<=again.start)q.start=[K.addDays(again.start,7*again.weeks),P.nextMon()].sort()[1];
  const busy=()=>{const z=K.addDays(q.start,7*n()-1);return cal().filter(x=>!x.lock&&!x.done&&x.date>=q.start&&x.date>=P.today()&&(K.isW(x)?x.date<=z:x.cat==='NOTE'&&x.end<=z&&K.diffDays(x.end,x.date)>=6))},rd=()=>race?K.addDays(q.start,race.day):'',has=()=>race?cal().find(x=>K.isRace(x)&&x.date===rd()):null;        // ligger konkurransen der alt, legges den ikke inn en gang til
  /* starter planen i uka du er i, hoppes øktene på dagene som er passert, over: de skal ikke stå i kalenderen som økter du ikke tok */
  const calc=g=>K.planSync({start:q.start,items:[]},{...P.outPlan(),name:e.p.name.trim()||'Plan'},[],syncOpt({...e,start:q.start},null,q.to,mark(g))),past=()=>q.start<P.today()?P.outPlan().items.filter(x=>K.isW(x)&&Math.floor(x.day/7)<n()&&K.addDays(q.start,x.day)<P.today()).length:0;
  const alt=()=>again?null:groups().find(g=>g.name===P.outPlan().name||g.name===e.p.name)||null;let run=alt();
  const nyRun=()=>{const had=run;run=alt();return !had&&!!run};      // lagt inn fra et annet vindu mens arket sto åpent
  const re=ark({id:'place',ny:()=>{nyRun();re()},title:'Legg i kalenderen',html:()=>{const b=busy(),nw=b.filter(K.isW).length,np=b.length-nw,end=K.addDays(q.start,7*n()-1);return `${run?`<div class="nbx"><p>«${esc(run.name)}» ligger alt i kalenderen.</p>${un?'':'<button class="lnk" data-x="run">Fortsett på den</button>'}</div>`:''}${fld('Planen starter',`<select data-f="start">${P.mons(q.start).map(m=>`<option value="${m}"${m===q.start?' selected':''}>${P.monTxt(m)}</option>`).join('')}</select>`)}
    ${fld(race?'eller velg datoen for konkurransen':'eller velg datoen den skal være ferdig',`<input type="date" data-f="end" value="${race?rd():K.addDays(q.start,7*N-1)}">`)}${race&&q.pick&&q.pick!==rd()?`<p class="hint">I planen ligger konkurransen på en ${K.DAGER[K.wday(rd())]}, så den havner ${K.dLong(rd())}. Går løpet en annen dag, flytter du det i kalenderen etterpå.</p>`:''}${N>1?fld('Legg inn',toSel(q.to,N,k=>K.addDays(q.start,7*k+6))):''}<p class="xsum">${plural(n(),'uke','uker')}, til ${K.dLong(end)}.${q.to?' Resten legger du inn når du vil, fra «Pågående planer».':''}${past()?' '+plural(past(),'økt','økter')+' ligger på dager som er passert, og legges ikke inn.':''}</p>
    ${b.length?`<div class="fl"><span>I disse ukene ligger ${[nw?plural(nw,'planlagt økt','planlagte økter'):'',np?plural(np,'periode','perioder'):''].filter(Boolean).join(' og ')} fra før</span>${xseg('old',[['keep','Behold'],['drop','Ta ut']],q.old,'Øktene som ligger der fra før')}</div>`:''}
    ${race&&has()?`<p class="xsum">${esc('«'+(has().name||'Konkurransen')+'»')} ligger alt i kalenderen ${K.dLong(rd())}.</p>`:race?`<label class="mrow"><span>Legg inn konkurransen, ${K.dLong(rd())}</span><input type="checkbox" class="sw" data-f="race"${q.race?' checked':''}></label>${q.race?fld('Navn på konkurransen',`<input data-f="name" value="${esc(q.name)}" placeholder="${esc(K.GOAL[race.goal]?K.GOAL[race.goal].n:'Konkurranse')}" autocomplete="off">`):''}`:''}${un?saveRow(q):''}`},
    foot:()=>'<button class="btn" data-x="ok">Legg inn</button>',
    input:el=>{const f=el.dataset.f;if(f==='end'){if(K.isDate(el.value)){const d=race?K.addDays(el.value,-race.day):K.addDays(el.value,-(7*N-1));q.start=K.monday(d);q.pick=el.value}}else if(f==='race'||f==='save')q[f]=el.checked;else if(f==='to')q.to=+el.value;else{q[f]=el.value;if(f==='start')q.pick=''}re()},
    on:{old:v=>{q.old=v;re()},run:()=>{shut();openRun(run.id)},ok:()=>{
      if(nyRun())return re();
      const g=tok().slice(0,8),p={...P.outPlan(),name:e.p.name.trim()||'Plan'},drop=q.old==='drop'?busy():[],r=calc(g),G=race&&K.GOAL[race.goal],key=P.memoKey(e),dbl=has(),put=q.save&&P.toDraft({...e,start:q.start}),ref=refOf(e,un,put);shut();name(g,p.name);
      P.closeEd();st.tab='kal';st.mon=q.start;
      P.edit((D,b)=>{for(const x of drop)K.remove(D,x.key,b);apply(D,b,r.add,p.name,g);if(put)put(D);else if(e.draft&&D.plans[e.draft])D.plans[e.draft].start=q.start;remember(D,g,p,r,{start:q.start,to:q.to,ref});
        if(race&&q.race&&G&&!dbl){const L=G.legs,r={legs:L.map(([sport,m])=>({sport,m,goal:P.goalOf(sport,m,L.length>1)})),t:L.length>1?[180,120]:[]},R=K.race(r),h=R.rows.filter(x=>x.k==='leg'&&x.sport!=='swim').reduce((a,x)=>a+x.sec,0)/3600;
          P.put1(D,{cat:'RACE_A',type:L.length>1?'Other':K.SPORT[L[0][0]].type,name:q.name.trim()||G.n,desc:K.raceText(r,h>=1.25?{carbs:K.carbAim(h),fluid:.6,gel:25,bottle:500,drink:30}:null,''),sec:R.sec,dist:L.reduce((a,l)=>a+l[1],0),date:rd(),grp:p.name,gi:g})}},
        plural(r.add.filter(a=>a.w).length,'økt','økter')+' er lagt inn'+(P.S.key?'. Se over og send når du er klar':''),st);P.memoMove(key,ref||'g:'+g,e);st.back={n:st.undo.length,u:st.undo,e}}}});      // angrer du, åpnes planen igjen
}

/* ---------- ta ut ---------- */
/* tar en hel plan ut av kalenderen. Det som er gjort, og det som ligger før i dag, blir stående */
function outSheet(id){
  const g=groups().find(x=>x.id===id);if(!g)return;const old=g.list.some(e=>!K.isRace(e)&&!g.rest.includes(e)),sent=g.rest.some(e=>!e.isNew),L=g.L,r=L&&L.ref.slice(2);
  /* ligger planen bare i kalenderen, ville den blitt helt borte. Derfor kan den beholdes under Planer */
  const lone=!!L&&!(L.ref[0]==='d'?st.D.plans[r]:L.ref[0]==='o'&&(!st.fold||st.fold.some(f=>String(f.id)===r))),q={keep:true},n=g.rest.filter(K.isW).length;
  ark({id:'out',title:'Ta ut av kalenderen?',html:()=>`<p class="xsum"><b>${esc(g.name)}</b><br>${restTxt(g)}</p><p class="hint">${old?'Det som er gjort, eller ligger før i dag, blir stående. ':''}${lone?'':'Planen din under Planer blir ikke rørt.'}${sent&&P.S.key?' Kalenderen på intervals.icu endres først når du har sett over og sendt.':''}</p>${lone?`<label class="mrow"><span>Behold planen under Planer</span><input type="checkbox" class="sw" data-f="keep"${q.keep?' checked':''}></label>`:''}`,
    foot:()=>'<button class="btn red" data-x="ok">Ta ut planen</button>',input:el=>{if(el.dataset.f==='keep')q.keep=el.checked},
    on:{ok:()=>{shut();const k='p'+uid();P.edit((D,b)=>{for(const e of g.cut)K.change(D,b,e.key,{end:K.addDays(P.today(),-1)});for(const e of g.rest){K.remove(D,e.key,b);if(e.id&&D.was[e.id])Object.assign(D.was[e.id],{_g:g.name,_gi:g.id})}
      if(D.links)delete D.links[id];(D.ute=D.ute||{})[id]=P.today();if(lone&&q.keep)D.plans[k]={name:L.name,note:L.note,weeks:L.weeks,race:L.race,items:L.items.map(clean),start:null}},plural(n,'økt','økter')+' er tatt ut'+(sent&&P.S.key?'. Se over og send når du er klar':''),st);if(lone&&q.keep)P.memoMove('g:'+id,'d:'+k)}}});
}

/* ---------- økter du legger til underveis ---------- */
/* den pågående planen som dekker dagen */
const runAt=d=>groups().find(q=>{const r=from(q);return r&&d>=r.s&&d<K.addDays(r.s,7*r.n)});
/* tar med en økt du har lagt til i kalenderen, så «Ta ut» gjelder den også. En ny økt får samme merke som planen, så andre enheter ser det. Ellers huskes det her */
function joinRun(key,id){
  const q=groups().find(x=>x.id===id),e=P.find(key);if(!q||!e)return;const {g,L}=linkOf(q);
  key=e.key;P.edit(D=>{const X=D.links=D.links||{},l=X[g]=X[g]||{...L};if(D.add[key]){const u=mark(g)();D.add['n'+u]={...D.add[key],uid:u,key:'n'+u};delete D.add[key];l.x=[...(l.x||[]),u]}else l.x=[...(l.x||[]),K.eRef(e)]},'Hører nå til «'+q.name+'»',st);
}
/* planen er sendt og har fått nummer på intervals.icu, eller den er borte der og er blitt et utkast: koblingen og notatet følger med */
function moveRef(a,b){for(const L of Object.values(links()))if(L.ref===a)L.ref=b;P.memoMove(a,b)}
/* ny nøkkel: bare planer som ennå ikke er sendt, ligger fortsatt i kalenderen */
function dropLinks(){const X=links(),left=new Set(Object.values(st.D.add).map(e=>e.uid));for(const g in X)if(!X[g].items.some(x=>left.has(x.u)))delete X[g];if(st.ed&&st.ed.g&&!X[st.ed.g]){delete st.ed.g;delete st.ed.L}}

Object.assign(P,{hash8,dayAt,dayOf,links,groups,runRow,runOf,linked,openRun,doneIn,runTxt,syncSheet,placeSheet,outSheet,runAt,joinRun,moveRef,dropLinks,calE:cal});
})(self);
