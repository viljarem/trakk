/* Tråkk · Planlegg: arkene som åpnes fra kalenderen. Legg til, se økta, flytt og kopier, hviledag, ferie, notat, brick og konkurranse */
(function(root){
'use strict';
const P=root.TraakkPlanDel,{st,K,U,O,find,edit,evs,put1,nm,hc,plural,BASE}=P,{esc,cap,I,SI,tagI,put,seg}=U;
const $=id=>document.getElementById(id);

/* ett ark: {title, html(), foot(), on:{navn:(arg)=>…}, input(felt), back() til arket før, end() når det lukkes}. Gir en funksjon som tegner arket på nytt uten å miste fokus */
let cur=null;
function ark(o){
  const same=cur&&cur.id&&cur.id===o.id&&!$('xs').hidden;cur=o;
  P.C.xsOpen(o.title,o.html(),o.foot?o.foot():'',x=>{const i=x.indexOf(':'),a=i<0?x:x.slice(0,i),f=o.on&&o.on[a];if(f)f(i<0?'':x.slice(i+1))},o.back||o.end,el=>{if(o.input)o.input(el)},!!o.back,o.ask);
  if(!same)P.C.xsBody.scrollTop=0;
  return ()=>{if(cur!==o||$('xs').hidden)return;put(P.C.xsBody,o.html());const f=o.foot?o.foot():'';$('xsF').hidden=!f;put($('xsF'),f)};
}
const shut=()=>{cur=null;P.C.xsClose()};
/* kalenderen eller utkastet er endret mens et ark er åpent: ark som har regnet ut noe, regner på nytt */
const arkNew=chg=>{if(cur&&cur.ny&&!$('xs').hidden)cur.ny(!!chg)};
const arkId=()=>cur&&!$('xs').hidden?cur.id||'':'';
const mi=(x,t,c='')=>`<button class="mi${c?' '+c:''}" data-x="${x}">${t}</button>`;
const xseg=(act,opts,v,label)=>seg(act,opts,v,label).replace(/data-a=/g,'data-x=');
const step=(x,v,label)=>`<div class="stp3"><button data-x="${x}:-1" data-rep aria-label="${label}: mindre">${I.minus}</button><output>${v}</output><button data-x="${x}:1" data-rep aria-label="${label}: mer">${I.plus}</button></div>`;
const inPlan=()=>!!st.ed;
const lastDay=()=>K.addDays(BASE,st.ed.p.weeks*7-1);
/* hopper til uka der noe skjedde, hvis den ikke vises */
function show(d){const v=P.V(),m=K.monday(d),n=P.wide()?4:1;if(m<v.mon||m>K.addDays(v.mon,7*(n-1)))v.mon=m}

/* ---------- bygg og endre økter ---------- */
const ideasFor=sport=>{const L=P.library().filter(x=>x.sport===sport&&x.desc&&K.hasSteps(P.parsed(x).items));return [...L.filter(x=>x.fav),...L.filter(x=>!x.fav&&x.src==='std')].slice(0,6)};
function openB(o){O.open({ctx:P.C,host:P.edBox,th:P.th(),cfg:P.cfg(),pool:P.Z.pool,lib:p=>P.addLib(p),cancel:()=>{P.paint();if(o.back)o.back()},...o});P.st.rull=scrollY;P.paint();scrollTo(0,0)}
function newW(sport,date,src,o={}){
  shut();const Z=P.Z,ev={cat:'WORKOUT',type:K.SPORT[sport].type,name:'',desc:'',sec:0,dist:0,load:null,tags:[],indoor:!!(Z.indoor&&Z.indoor[sport]),target:'AUTO',carbs:null,time:'00:00:00',date,end:date,...(src||{})};
  openB({ev,sport,fresh:true,...(o.lib&&sport==='str'?{mal:true}:{}),noDate:inPlan()||!date,ideas:sport==='str'?[]:ideasFor(sport),save:p=>{
    if(sport==='ride'||sport==='run'){Z.indoor={...(Z.indoor||{}),[sport]:!!p.indoor};P.saveZ()}
    if(sport==='swim'){const m=p.desc.match(/^Pool length: (\d+)m/);if(m&&+m[1]!==Z.pool){Z.pool=+m[1];P.saveZ()}}
    if(o.lib)return P.addLib(p);
    const d=p.date||date;show(d);edit(D=>put1(D,{...p,cat:'WORKOUT',date:d,end:d}),'Lagt til '+nm(d))}});
}
/* like styrkeøkter senere: når du endrer den ene, kan de andre følge med */
const twins=e=>K.sportOf(e.type)!=='str'?[]:evs().filter(x=>x.key!==e.key&&K.isW(x)&&!x.done&&!x.lock&&x.date>e.date&&x.type===e.type&&x.name===e.name&&(x.desc||'').trim()===(e.desc||'').trim());
function editW(key){
  shut();const e=find(key);if(!e)return;const sport=K.sportOf(e.type);
  openB({ev:e,sport,fresh:false,noDate:inPlan(),save:p=>{if(p.date)show(p.date);
    if(!find(key)){const d=p.date||e.date;return edit(D=>put1(D,{...P.bare(e),...p,date:d,end:d}),'Økta var tatt bort i mellomtiden, så den er lagt inn på nytt')}
    /* den andre halvdelen av en koblingsøkt følger med når dagen endres, som når du flytter den i kalenderen */
    const T=twins(e),M=p.date&&p.date!==e.date&&(!p.tags||p.tags.includes('brick'))?P.mates(evs(),e):[];
    edit((D,b)=>{K.change(D,b,key,p);for(const x of M)K.change(D,b,x.key,K.moveTo(x,p.date))},M.length?'«'+M[0].name+'» er flyttet med':undefined);
    const same={},q=v=>JSON.stringify(v&&v.length!==0?v:null);for(const k of ['name','desc','sec','tags'])if(q(p[k])!==q(e[k]))same[k]=p[k];
    if(T.length&&Object.keys(same).length)P.C.sheet({title:'Endre de neste også?',text:'«'+e.name+'» ligger likt '+plural(T.length,'gang','ganger')+' til etter denne.',ok:'Alle framover',no:'Bare denne',
      onOk:()=>edit((D,b)=>{for(const x of T)if(find(x.key))K.change(D,b,x.key,same)},'Endret '+plural(T.length+1,'økt','økter'))})}});
}
/* starter økta i Tråkk. Er teksten den samme som på intervals.icu, brukes stegene derfra */
function run(e){
  const sport=K.sportOf(e.type),D=st.D.mod[e.id],steps=e.doc&&!(D&&'desc' in D)?e.doc.steps:K.toDoc(P.stepsOf(e),sport,P.th());shut();P.C.run({id:e.id||null,uid:e.uid||null,name:e.name,type:e.type,desc:e.desc,date:e.date,steps,sec:e.sec||0});
}

/* ---------- se økta ---------- */
const strL=e=>K.strParse(e.desc,P.C.planLine),strOk=e=>strL(e).some(r=>r.txt==null);
/* styrkeøvelsen slik den er lest: «3 × 8 · 60 kg · pause 90 s» */
const strRow=r=>r.txt!=null?[r.txt.replace(/^\s*-\s*/,''),'']:[r.e.n,[r.sets&&r.v?r.sets+' × '+r.v+(r.e.k==='t'?' s':'')+(r.e.sd?' per side':''):r.sets?r.sets+' sett':'',r.kg?(r.kg<0?'avlastning ':'')+K.nf(Math.abs(r.kg),2)+' kg':'',r.rest!=null?'pause '+r.rest+' s':'',r.tail.replace(/^\(([^()]*)\)$/,'$1').replace(/^per side ?/,'')].filter(Boolean).join(' · ')];
const listHtml=L=>`<ol class="wl">${L.map(([a,b])=>`<li><b>${esc(cap(a))}</b>${b?`<span>${esc(b)}</span>`:''}</li>`).join('')}</ol>`;
function details(e){
  const s=K.sportOf(e.type),items=P.stepsOf(e),has=K.hasSteps(items),t=K.evTag(e),tl=(v,n)=>`<div><b>${v}</b><span>${n}</span></div>`;
  const note=s==='str'?'':has?P.parsed(e).note:e.desc;
  return `${has?`<div class="evp">${U.mini(items,s,P.th(),P.cfg(),70)}</div>`:''}<div class="sums">${e.sec?tl(K.hm(K.round(e.sec,60)),'tid'):''}${e.dist?tl(K.kmTxt(K.round(e.dist,s==='swim'?25:100),s),'distanse'):''}${e.load?tl(e.load,'belastning'):''}${t?tl(tagI(t),t):''}</div>
  ${note?`<p class="ntx">${esc(note)}</p>`:''}${has?listHtml(U.wordList(items,s,P.th(),P.cfg())):s==='str'&&e.desc?listHtml(strL(e).filter(r=>r.txt==null||r.txt.trim()).map(strRow)):''}${e.carbs?`<p class="xsum">Karbohydrat: ${e.carbs} g i timen</p>`:''}`;
}
function raceHtml(r,f){
  const R=K.race(r),F=f?K.fuel(r,f):null,LN={swim:'Svøm',ride:'Sykkel',run:'Løp'};
  return `<table class="rt"><tbody>${R.rows.map(x=>x.k==='t'?`<tr class="tr"><td>${x.n}</td><td></td><td></td><td>${K.mmss(x.sec)}</td></tr>`:`<tr><td>${LN[x.sport]}</td><td>${K.kmTxt(x.m)}</td><td>${K.goalTxt(x)}</td><td>${K.mmss(x.sec)}</td></tr>`).join('')}<tr class="tot"><td>Målgang</td><td></td><td></td><td>${K.mmss(R.sec)}</td></tr></tbody></table>
  ${F?`<p class="xsum"><b>${F.total} g karbohydrat</b> og <b>${K.nf(F.ml/1000,1)} l væske</b> fordelt på ${F.rows.map(x=>LN[x.sport].toLowerCase()).join(' og ')||'løpet'}.</p><ul class="fu">${F.rows.map(x=>`<li><b>${LN[x.sport]}</b> ${[x.bottles?plural(x.bottles,'flaske','flasker'):'',x.gels?plural(x.gels,'gel','gels')+` <small>ved ${x.at.map(K.mmss).join(', ').replace(/, ([^,]+)$/,' og $1')} fra start</small>`:'',x.sport==='run'&&x.ml?'drikke på stasjonene, ca. '+K.nf(x.ml/1000,1)+' l':''].filter(Boolean).join(', ')||'ikke noe nødvendig'}</li>`).join('')}</ul>`:''}`;
}
function evSheet(key){
  const e=find(key);if(!e)return;const s=K.sportOf(e.type),w=K.isW(e),race=K.isRace(e),off=K.isOff(e),dn=e.done,mv=!e.lock,items=P.stepsOf(e),can=w&&!inPlan()&&!dn&&(s==='str'&&strOk(e)||(s==='ride'||s==='run')&&(K.hasSteps(items)||e.sec>=60));
  const R=race?K.raceRead(e.desc):null,grp=inPlan()||e.cal?null:P.groups().find(g=>g.list.some(x=>x.key===key)),D=!e.isNew&&P.V().D.mod[e.id],near=!grp&&!inPlan()&&!e.lock&&!race&&!off&&!dn&&e.date>=P.today()&&P.runAt(e.date);
  const pd=dn?`<table class="rt pd"><thead><tr><th></th><th>Planlagt</th><th>Gjort</th></tr></thead><tbody><tr><td>Tid</td><td>${e.sec?K.hm(K.round(e.sec,60)):'–'}</td><td>${dn.sec?K.hm(K.round(dn.sec,60)):'–'}</td></tr>${e.dist||dn.dist?`<tr><td>Distanse</td><td>${e.dist?K.kmTxt(K.round(e.dist,s==='swim'?25:100),s):'–'}</td><td>${dn.dist?K.kmTxt(K.round(dn.dist,s==='swim'?25:100),s):'–'}</td></tr>`:''}<tr><td>Belastning</td><td>${e.load||'–'}</td><td>${dn.load||'–'}</td></tr></tbody></table>`:'';
  ark({id:'ev',title:e.name||(w?K.SPORT[s].n:'Notat'),html:()=>`<p class="xsum">${e.week?P.wkLbl(K.monday(e.date))+', hele uka':inPlan()?cap(nm(e.date)):cap(K.dLong(e.date))+(e.end>e.date?' til '+K.dLong(e.end):'')}${w&&!race?' · '+K.SPORT[s].n.toLowerCase():''}${e.indoor?' · inne':''}${race?' · konkurranse '+(e.cat.slice(-1)):''}</p>
    ${e.isNew||e.mod?`<p class="hint">${P.S.key?'Ikke sendt til intervals.icu ennå.':''}${D?' Endret: '+Object.keys(D).filter(k=>k!=='end').map(k=>({date:'dato',name:'navn',desc:'innhold',sec:'varighet',dist:'distanse',tags:'merke',load:'belastning'}[k]||'')).filter(Boolean).join(', ')+'.':''}</p>`:''}
    ${(e.err||[]).map(x=>`<p class="hint warn">${I.warn}${esc((x.s?x.s.charAt(0)+x.s.slice(1).toLowerCase().replace(/_/g,' ')+': ':'')+x.m)}</p>`).join('')}
    ${pd}${race&&R?(R.note?`<p class="ntx">${esc(R.note)}</p>`:'')+raceHtml(R.r,R.f):w?details(e):e.desc?`<p class="ntx">${esc(e.desc)}</p>`:''}
    ${e.lock?`<p class="hint">${I.lock}${e.fix?'Dette endrer du på intervals.icu.':e.cal?'Fra en kalender du abonnerer på. Den endres der den kommer fra.':'Låst på intervals.icu, så den kan ikke endres herfra.'}</p>`:`<div class="mis">${mi('move',dn?'Flytt den planlagte økta til …':'Flytt til …')}${w||race?mi('copy','Kopier til …'):''}${w?mi('lib',s==='str'&&strOk(e)?'Lagre som mal':'Lagre i biblioteket'):''}${grp?mi('plan','Åpne planen'):near?mi('join','Ta med i «'+esc(near.name)+'»'):''}${mi('del',off||!w&&!race?'Fjern':race?'Fjern konkurransen':dn?'Fjern den planlagte økta':'Fjern økta','red')}${grp?mi('out','Ta ut hele planen','red'):''}</div>`}`,
    foot:()=>`${can?`<button class="btn" data-x="run">${s==='str'?'Start nå':'Åpne økta'}</button>`:''}${mv?`<button class="btn sec" data-x="edit">Rediger</button>`:''}`,
    on:{run:()=>run(e),edit:()=>race?raceForm(e.date,e):off?offForm(e.date,e):w?editW(key):noteForm(e.date,e),move:()=>moveSheet(key,'move'),copy:()=>moveSheet(key,'copy'),lib:()=>{P.addLib(e);shut()},
      del:()=>{shut();P.del(key)},out:()=>P.outSheet(grp.id),plan:()=>{shut();P.openRun(grp.id)},join:()=>{shut();P.joinRun(key,near.id)}}});
}

/* ---------- velg dag ---------- */
function dayGrid(from,weeks,sel){
  const E=evs();
  return `<div class="dg">${K.DAG2.map(d=>`<b>${d}</b>`).join('')}${Array.from({length:weeks*7},(_,i)=>{const d=K.addDays(from,i),L=E.filter(e=>e.date===d&&(K.isW(e)||K.isRace(e)));
    return `<button data-x="d:${d}"${d===sel?' class="act" aria-current="date"':''} aria-label="${nm(d)}${L.length?', '+plural(L.length,'økt','økter'):''}"><span>${inPlan()?(P.real(d)?+P.real(d).slice(8):K.DAG2[K.wday(d)]):+d.slice(8)}</span><i>${L.slice(0,3).map(e=>`<u class="c-${K.isRace(e)?'race':K.sportOf(e.type)}"></u>`).join('')}</i></button>`}).join('')}</div>`;
}
/* start: første uke som vises. pick(dato) */
function pickDay(title,sub,date,pick,back){
  const n=5;let from=K.monday(date<P.today()&&!inPlan()?P.today():date);if(!inPlan()&&K.monday(date)<from&&K.diffDays(from,date)<=7)from=K.monday(date);
  const cl=()=>{if(inPlan()){const max=K.addDays(BASE,7*Math.max(0,st.ed.p.weeks-n));from=from<BASE?BASE:from>max?max:from}};cl();
  const re=ark({id:'day',title,html:()=>`${sub?`<p class="xsum">${sub}</p>`:''}<div class="wn sm"><button class="rb" data-x="w:-1" aria-label="Tidligere">${I.left}</button><div class="wt"><b>${inPlan()?P.wkLbl(from)+'–'+(K.diffDays(from,BASE)/7+Math.min(n,st.ed.p.weeks)):cap(K.MND[+from.slice(5,7)-1])+' '+from.slice(0,4)}</b></div><button class="rb" data-x="w:1" aria-label="Senere">${I.right}</button></div>${dayGrid(from,inPlan()?Math.min(n,st.ed.p.weeks):n,date)}`,
    on:{w:v=>{from=K.addDays(from,28*v);cl();re()},d:d=>{shut();pick(d)}},back});
}
function moveSheet(key,how){const e=find(key);if(!e)return;const m=P.mates(evs(),e);pickDay(how==='copy'?'Kopier til':'Flytt til',esc('«'+(e.name||K.SPORT[K.sportOf(e.type)].n)+'»')+(m.length?' og '+esc('«'+m[0].name+'»'):'')+', '+nm(e.date),e.date,d=>{show(d);if(how==='copy')P.copy(key,d);else P.move(key,d)},()=>evSheet(key))}

/* ---------- legg til ---------- */
function plusSheet(d){
  const b=(x,i,t,c)=>`<button class="ad ${c||''}" data-x="${x}"><span>${i}</span>${t}</button>`,has=evs().some(e=>e.date===d&&K.isW(e)&&!e.done&&!e.lock);
  ark({id:'plus',title:cap(nm(d)),html:()=>`<div class="adg">${b('w:ride',I.ride,'Sykkel','s-ride')}${b('w:run',I.run,'Løp','s-run')}${b('w:swim',I.swim,'Svøm','s-swim')}${b('w:str',I.str,'Styrke','s-str')}</div>
    <div class="mis">${mi('lib','Fra biblioteket')}${mi('brick','Brick: sykkel og løp rett etter')}${inPlan()?mi('note','Notat eller periode'):`${has?mi('rest','Gjør til hviledag'):''}${mi('race','Konkurranse')}${mi('off','Ferie eller syk')}${mi('note','Notat eller periode')}`}</div>`,
    on:{w:s=>newW(s,d),lib:()=>libSheet(d),brick:()=>brickForm(d),race:()=>raceForm(d),off:()=>offForm(d),note:()=>noteForm(d),rest:()=>restSheet(d)}});
}
function libSheet(d){
  const list=()=>{const L=P.flt(P.library()).sort((a,b)=>b.fav-a.fav);return L.slice(0,120).map(x=>P.libRow(x,'pick','x')).join('')||'<p class="xsum">Fant ingen økter.</p>'};
  P.loadFolders();const re=ark({id:'lib',title:'Fra biblioteket',html:()=>`<input class="srch" type="search" data-f="q" value="${esc(st.q)}" placeholder="Søk" aria-label="Søk i biblioteket" autocomplete="off">${P.spChips('x')}<div class="lrs">${list()}</div>`,
    on:{sp:k=>{st.sp=k;re()},pick:id=>{const x=P.library().find(q=>q.id===id);if(x){shut();show(d);edit(D=>put1(D,{...P.pickLib(x),date:d}),'Lagt til '+nm(d))}}},input:el=>{st.q=el.value;re()},back:()=>plusSheet(d)});
}
function brickForm(d){
  const q={ride:'60 min I2',run:'20 min I2'},q0=JSON.stringify(q),rd=s=>K.quick(q[s],s,P.th(),P.cfg());
  const line=s=>{const r=rd(s),M=r.items.length?K.measure(r.items,s,P.th(),P.cfg()):null;return `<label class="fl"><span>${s==='ride'?'Sykkel':'Løp rett etter'}</span><input data-f="${s}" value="${esc(q[s])}" autocomplete="off" autocapitalize="off"></label><p class="hint">${M?(r.items.length>1?K.hm(K.round(M.sec,60))+': ':'')+esc(U.wordList(r.items,s,P.th(),P.cfg()).map(x=>x[0]+(x[1]?' ('+x[1]+')':'')).join(', ')):''}${r.bad.length?` <em>Forstår ikke: ${esc(r.bad.join(', '))}</em>`:''}</p>`};
  const re=ark({id:'brick',ask:()=>JSON.stringify(q)!==q0,title:'Brick',html:()=>`<p class="xsum">To økter samme dag, der løpet starter rett etter sykkelen. De flyttes sammen.</p>${line('ride')}${line('run')}`,
    foot:()=>`<button class="btn" data-x="ok"${rd('ride').items.length&&rd('run').items.length?'':' disabled'}>Legg til</button>`,input:el=>{q[el.dataset.f]=el.value;re()},back:()=>plusSheet(d),
    on:{ok:()=>{const mk=(s,i)=>{const e=K.session(rd(s).items,s,{th:P.th(),cfg:P.cfg()});return {...e,name:s==='run'?'Brick: løp '+K.hm(K.round(e.sec,60)):e.name,tags:[...e.tags,'brick'],date:d,seq:i}};shut();edit(D=>{put1(D,mk('ride',0));put1(D,mk('run',1))},'Brick lagt til '+nm(d))}}});
}
/* hviledag: viser hva som flyttes før det skjer */
const nameOf=(E,k)=>{const e=E.find(x=>x.key===k);return e?esc(e.name||K.SPORT[K.sportOf(e.type)].n):''};
function shiftHtml(E,r){return `${r.moves.length?`<ul class="mvl">${r.moves.slice().sort((a,b)=>a.from<b.from?-1:1).slice(0,12).map(m=>`<li><b>${nameOf(E,m.key)}</b><span>${K.dShort(m.from)} → ${K.dShort(m.to)}</span></li>`).join('')}${r.moves.length>12?`<li><span>og ${r.moves.length-12} til</span></li>`:''}</ul>`:''}${r.drops.length?`<p class="xsum">Disse tas ut:</p><ul class="mvl">${r.drops.slice(0,8).map(m=>`<li><b>${nameOf(E,m.key)}</b><span>${K.dShort(m.from)}</span></li>`).join('')}${r.drops.length>8?`<li><span>og ${r.drops.length-8} til</span></li>`:''}</ul>`:''}`}
const apply=(E,r)=>(D,b)=>{for(const m of r.moves){const e=E.find(x=>x.key===m.key);if(e)K.change(D,b,m.key,K.moveTo(e,m.to))}for(const m of r.drops)K.remove(D,m.key,b)};
function restSheet(d){
  const E=evs(),r=K.restDay(E,d);if(!r.moves.length&&!r.drops.length){shut();return P.C.toast('Dagen er alt fri')}
  ark({id:'rest',title:'Hviledag '+K.dLong(d),html:()=>`<p class="xsum">${r.moves.length?(r.drops.length?'Det er ingen ledig dag i nærheten. Disse flyttes én dag fram:':'Disse flyttes én dag fram, til første ledige dag:'):'Det er ingen ledig dag i nærheten.'}</p>${shiftHtml(E,r)}`,
    foot:()=>`<button class="btn" data-x="ok">Gjør til hviledag</button><button class="btn sec" data-x="only">Bare ta bort dagens økter</button>`,back:()=>plusSheet(d),
    on:{ok:()=>{shut();edit(apply(E,r),cap(K.DAGER[K.wday(d)])+' er hviledag')},only:()=>{shut();edit((D,b)=>{for(const e of E)if(e.date===d&&K.isW(e)&&!e.lock&&!e.done)K.remove(D,e.key,b)},cap(K.DAGER[K.wday(d)])+' er hviledag')}}});
}

/* ---------- ferie, syk og skade ---------- */
const OFF={HOLIDAY:'Ferie',SICK:'Syk',INJURED:'Skade'};
const fld=(t,inner)=>`<label class="fl"><span>${t}</span>${inner}</label>`,dIn=(f,v)=>`<input type="date" data-f="${f}" value="${v}">`;
function offForm(d,e){
  const q={cat:e?e.cat:'HOLIDAY',from:e?e.date:d,to:e?e.end:K.addDays(d,6),name:e?e.name:'',how:'drop'},E=evs(),ok=()=>K.isDate(q.from)&&K.isDate(q.to)&&q.to>=q.from,r=()=>ok()&&q.how!=='keep'?K.timeOff(E,q.from,q.to,q.how):{moves:[],drops:[]};
  const txt=()=>{const x=r(),n=K.diffDays(q.to,q.from)+1;return !ok()?'Siste dag må være etter første dag.':q.how==='keep'?'Øktene blir stående.':q.how==='drop'?(x.drops.length?plural(x.drops.length,'økt','økter')+' i perioden tas ut.':'Det er ingen økter i perioden.'):x.moves.length||x.drops.length?[x.moves.length?plural(x.moves.length,'økt','økter')+(n%7===0?' skyves '+plural(n/7,'uke','uker'):n<7?' flyttes til samme ukedag uka etter':' skyves fram og beholder ukedagen')+'.':'',x.drops.length?plural(x.drops.length,'økt','økter')+' tas ut fordi konkurransen står fast.':'',x.zone?'Øktene fra '+K.dShort(x.zone)+' står som de er, så nedtrappingen holder.':''].filter(Boolean).join(' '):'Det er ingen økter å skyve.'};
  const q0=JSON.stringify(q),re=ark({id:'off',ask:()=>JSON.stringify(q)!==q0,title:e?'Endre '+OFF[q.cat].toLowerCase():'Ferie eller syk',html:()=>`${xseg('cat',Object.entries(OFF),q.cat,'Slag')}<div class="two">${fld('Første dag',dIn('from',q.from))}${fld('Siste dag',dIn('to',q.to))}</div>${fld('Navn',`<input data-f="name" value="${esc(q.name)}" placeholder="${OFF[q.cat]}" autocomplete="off">`)}
    ${e?'':`<div class="fl"><span>Øktene i perioden</span>${xseg('how',[['drop','Ta ut'],['push','Skyv alt'],['keep','La stå']],q.how,'Øktene i perioden')}</div><p class="hint">${txt()}</p>`}`,
    foot:()=>`<button class="btn" data-x="ok"${ok()?'':' disabled'}>${e?'Lagre':'Legg inn'}</button>`,back:e?()=>evSheet(e.key):()=>plusSheet(d),input:el=>{q[el.dataset.f]=el.value;re()},
    on:{cat:v=>{q.cat=v;re()},how:v=>{q.how=v;re()},ok:()=>{shut();const x=r(),f={cat:q.cat,name:K.tidy(q.name,e&&e.name)||(e&&!e.name?'':OFF[q.cat]),date:q.from,end:q.to,...(e?{}:{avail:q.how==='keep'?'NORMAL':'UNAVAILABLE'})};edit((D,b)=>{if(e)K.change(D,b,e.key,f);else{apply(E,x)(D,b);put1(D,f)}},e?'':OFF[q.cat]+' er lagt inn')}}});
}

/* ---------- notat og periode ---------- */
const BLK=['Grunntrening','Bygging','Nedtrapping','Restitusjon'];
function noteForm(d,e){
  const pl=inPlan(),wk=x=>Math.floor(K.diffDays(x,BASE)/7),q={name:e?e.name:'',desc:e?e.desc:'',from:e?e.date:d,to:e?e.end:d},blk=()=>K.diffDays(q.to,q.from)>=6,ok=()=>K.isDate(q.from)&&K.isDate(q.to)&&q.to>=q.from&&(q.name.trim()||q.desc.trim());
  const opt=(f,v)=>`<select data-f="${f}">${Array.from({length:st.ed.p.weeks},(_,i)=>`<option value="${i}"${i===v?' selected':''}>Uke ${i+1}</option>`).join('')}</select>`;
  const q0=JSON.stringify(q),re=ark({id:'note',ask:()=>JSON.stringify(q)!==q0,title:e?'Endre notatet':'Notat eller periode',html:()=>`${fld('Navn',`<input data-f="name" value="${esc(q.name)}" placeholder="Notat" autocomplete="off">`)}<div class="chips">${BLK.map(b=>`<button data-x="blk:${b}"${q.name===b?' class="act"':''}>${b}</button>`).join('')}</div>
    <div class="two">${pl&&blk()?fld('Fra',opt('w0',wk(q.from)))+fld('Til og med',opt('w1',wk(q.to))):pl?'':fld('Første dag',dIn('from',q.from))+fld('Siste dag',dIn('to',q.to))}</div>${fld('Tekst',`<textarea data-f="desc" rows="4">${esc(q.desc)}</textarea>`)}<p class="hint">Et notat på minst en uke vises som en periode over årshjulet.</p>`,
    foot:()=>`<button class="btn" data-x="ok"${ok()?'':' disabled'}>${e?'Lagre':'Legg til'}</button>`,back:e?()=>evSheet(e.key):()=>plusSheet(d),
    input:el=>{const f=el.dataset.f;if(f==='w0'){q.from=K.addDays(BASE,7*el.value);if(q.to<q.from)q.to=K.addDays(q.from,6)}else if(f==='w1'){q.to=K.addDays(BASE,7*el.value+6);if(q.to<q.from)q.from=K.addDays(q.to,-6)}else q[f]=el.value;re()},
    on:{blk:b=>{q.name=b;if(!blk()){q.from=K.monday(q.from);q.to=K.addDays(q.from,27);if(pl&&q.to>lastDay())q.to=lastDay()}re()},ok:()=>{shut();const f={cat:e?e.cat:'NOTE',type:e?e.type:'',name:K.tidy(q.name,e&&e.name)||(e&&!e.name?'':'Notat'),desc:K.tidy(q.desc,e&&e.desc),date:q.from,end:q.to};edit((D,b)=>{if(e)K.change(D,b,e.key,f);else put1(D,f)})}}});
}

/* ---------- konkurranse ---------- */
/* forslag til fart fra tersklene. Bare et sted å begynne */
const PF={5000:.97,10000:1.01,21097:1.06,42195:1.13};
/* foreslått sykkelfart: farten på flat vei med effekten du kan holde så langt (en andel av FTP), med samme vekt og motstand som rulla regner med, og litt fratrekk for svinger og bakker.
   Det er et utgangspunkt du retter selv: løypa og været avgjør */
function bikeV(m,ftp){
  const W=ftp*(m>=150000?.7:m>=80000?.78:m>=35000?.87:.93);if(!(W>0))return m>=150000?31:m>=80000?32:33;
  const a=.5*1.2*.32,b=((+P.S.kg||75)+(+P.S.bike||8))*9.81*.004;let v=8;for(let i=0;i<25;i++)v-=(a*v*v*v+b*v-W)/(3*a*v*v+b);
  return Math.min(45,Math.max(20,K.round(v*3.6*.97,.5)));
}
function goalOf(sport,m,multi){
  const t=P.th();if(sport==='ride')return bikeV(m,t.ride.p);
  if(sport==='swim')return Math.round((t.swim.s?100/t.swim.s:120)*(m>3000?1.09:m>1000?1.05:1.02));
  const k=Object.keys(PF).reduce((a,b)=>Math.abs(b-m)<Math.abs(a-m)?b:a);return K.round(1000/t.run.s*(PF[k]+(multi?m>15000?.05:.03:0)),5);
}
const legsOf=g=>K.GOAL[g].legs.map(([sport,m],i,L)=>({sport,m,goal:goalOf(sport,m,L.length>1)}));
const fuelStd=h=>({carbs:K.carbAim(h),fluid:.6,gel:25,bottle:500,drink:30});
const secIn=t=>{const m=String(t).trim().match(/^(?:(\d+):)?(\d{1,2})[:.,](\d\d)$/);if(m)return (+m[1]||0)*3600+ +m[2]*60+ +m[3];const n=String(t).trim().match(/^\d{1,2}$/);if(n)return +n[0]*60;const k=String(t).trim().match(/^(\d{1,2})([0-5]\d)$/);return k?+k[1]*60+ +k[2]:null};
const numIn=t=>{const v=parseFloat(String(t).replace(/[\s\u00a0]/g,'').replace(',','.'));return v>0?v:null};
/* en konkurranse som er lagt inn på intervals.icu, uten plan i teksten: idrett, distanse og tid brukes hvis de finnes. Ellers velges typen først */
function legsFrom(e){
  const s=K.sportOf(e.type),m=Math.round(e.dist||0),ok=(v,a,b)=>v>=a&&v<=b?v:0;if(!/^(swim|ride|run)$/.test(s)||m<100)return [];
  const g=e.sec?s==='ride'?ok(K.round(m/1000/(e.sec/3600),.1),8,75):ok(Math.round(e.sec/(m/(s==='run'?1000:100))),40,900):0;return [{sport:s,m,goal:g||goalOf(s,m,false)}];
}
function raceForm(d,e){
  const old=e?K.raceRead(e.desc):null,g0=(P.C.store.get('mal','oly')),q=old?{goal:'',r:old.r,f:old.f,note:old.note}:e?{goal:'',r:{legs:legsFrom(e),t:[]},f:null,note:e.desc}:{goal:K.GOAL[g0]&&K.GOAL[g0].legs.length?g0:'oly',r:null,f:null,note:''};let touched=!e,før=[];
  Object.assign(q,{name:e?e.name:'',date:e?e.date:d,pri:e?e.cat.slice(-1):'A'});if(!q.r)q.r={legs:legsOf(q.goal),t:legsOf(q.goal).length>1?[180,120]:[]};
  const eatH=()=>K.race(q.r).rows.filter(x=>x.k==='leg'&&x.sport!=='swim').reduce((a,x)=>a+x.sec,0)/3600;if(!e&&eatH()>=1.25)q.f=fuelStd(eatH());
  const LN={swim:'Svøm',ride:'Sykkel',run:'Løp'},un={swim:'per 100 m',ride:'km/t',run:'per km'},gv=l=>l.sport==='ride'?K.nf(l.goal,1):K.mmss(l.goal);
  const q0=JSON.stringify(q),re=ark({id:'race',ask:()=>JSON.stringify(q)!==q0,title:e?'Endre konkurransen':'Konkurranse',html:()=>{const R=K.race(q.r),L=R.rows.filter(x=>x.k==='leg'),h=eatH(),sug=K.carbAim(h);return `${fld('Navn',`<input data-f="name" value="${esc(q.name)}" placeholder="Navn på konkurransen" autocomplete="off">`)}
    <div class="two">${fld('Dato',dIn('date',q.date))}${fld('Type',`<select data-f="goal">${q.goal?'':'<option value="" selected>'+(q.r.legs.length?'Som før':'Velg type')+'</option>'}${Object.entries(K.GOAL).filter(([k,x])=>x.legs.length).map(([k,x])=>`<option value="${k}"${k===q.goal?' selected':''}>${x.n}</option>`).join('')}</select>`)}</div>
    <div class="fl"><span>Betydning</span>${xseg('pri',[['A','A, hovedmål'],['B','B'],['C','C, trening']],q.pri,'Betydning')}</div>
    ${!q.r.legs.length?'<p class="hint">Velg type, så kan du legge inn mål per etappe, bytter og ernæring.</p>':`<div class="legs">${q.r.legs.map((l,i)=>`<div class="leg s-${l.sport}"><span class="ei">${SI(l.sport)}</span><b>${LN[l.sport]}</b><label><input data-f="m:${i}" value="${l.sport==='swim'?K.nf(l.m):K.nf(l.m/1000,2)}" inputmode="decimal" aria-label="${LN[l.sport]}, distanse">${l.sport==='swim'?'m':'km'}</label><label><input data-f="g:${i}" value="${gv(l)}" aria-label="${LN[l.sport]}, mål">${un[l.sport]}</label><em>${K.mmss(L[i].sec)}</em></div>${i<q.r.legs.length-1?`<div class="leg tr"><b>T${i+1}</b><label><input data-f="t:${i}" value="${K.mmss(q.r.t[i]||0)}" aria-label="Bytte ${i+1}">bytte</label></div>`:''}`).join('')}<div class="leg tot"><b>Målgang</b><em>${K.mmss(R.sec)}</em></div></div>
    <label class="mrow"><span>Ernæringsplan</span><input type="checkbox" class="sw" data-f="fu"${q.f?' checked':''}></label>`}
    ${q.f?`<div class="mrow"><span>Karbohydrat i timen${sug&&sug!==q.f.carbs?`<small>Forslag: ${sug} g</small>`:''}</span>${step('carbs',q.f.carbs+' g','Karbohydrat')}</div><div class="mrow"><span>Væske i timen</span>${step('fluid',K.nf(q.f.fluid,1)+' l','Væske')}</div>
    <div class="three">${fld('Gram i en gel',`<input data-f="f:gel" value="${q.f.gel}" inputmode="numeric">`)}${fld('Flaske (ml)',`<input data-f="f:bottle" value="${q.f.bottle}" inputmode="numeric">`)}${fld('Gram i flaska',`<input data-f="f:drink" value="${q.f.drink}" inputmode="numeric">`)}</div>${raceHtml(q.r,q.f).replace(/^<table[\s\S]*?<\/table>/,'')}
    <p class="hint">${h>=2.5?'Over 60 g i timen krever en blanding av glukose og fruktose, og bør øves på i trening.':'30–60 g i timen er vanlig når det varer over halvannen time.'} Drikk mer når det er varmt, 0,5–1 liter i timen.</p>`:''}
    ${fld('Notat',`<textarea data-f="note" rows="3" placeholder="Løype, utstyr, avtaler">${esc(q.note||'')}</textarea>`)}`},
    foot:()=>`<button class="btn" data-x="ok"${q.name.trim()&&K.isDate(q.date)?'':' disabled'}>${e?'Lagre':'Legg inn'}</button>`,back:e?()=>evSheet(e.key):()=>plusSheet(d),
    input:el=>{const [f,k]=el.dataset.f.split(':'),v=el.value;if(/^(goal|m|g|t|fu|f)$/.test(f))touched=true;
      if(f==='goal'){if(!v)return;const h0=eatH();q.goal=v;q.r={legs:legsOf(v),t:legsOf(v).length>1?[180,120]:[]};if(q.f||h0<1.25)q.f=eatH()>=1.25?{...fuelStd(eatH()),...(q.f?{gel:q.f.gel,bottle:q.f.bottle,drink:q.f.drink}:{})}:null}
      else if(f==='m'){const n=numIn(v);if(n)q.r.legs[k].m=Math.round(q.r.legs[k].sport==='swim'?n:n*1000)}
      else if(f==='g'){const l=q.r.legs[k],n=l.sport==='ride'?numIn(v):secIn(v);if(før[0]!==el.dataset.f)før=[el.dataset.f,l.goal];l.goal=n&&(l.sport!=='ride'||n<80)&&(l.sport==='ride'||n>=40&&n<900)?n:før[1]}
      else if(f==='t'){const n=secIn(v);if(før[0]!==el.dataset.f)før=[el.dataset.f,q.r.t[k]];q.r.t[k]=n!=null&&n<3600?n:før[1]}
      else if(f==='fu')q.f=el.checked?fuelStd(eatH()):null;
      else if(f==='f'){const n=numIn(v);if(n)q.f[k]=Math.max(1,Math.round(n))}
      else q[f]=v;re()},
    on:{pri:v=>{q.pri=v;re()},carbs:v=>{touched=true;q.f.carbs=K.clamp(q.f.carbs+5*v,0,120);re()},fluid:v=>{touched=true;q.f.fluid=K.clamp(Math.round((q.f.fluid+.1*v)*10)/10,0,1.5);re()},
      ok:()=>{shut();if(q.goal)P.C.store.set('mal',q.goal);const L=q.r.legs,R=K.race(q.r),plan=L.length&&(touched||old),f={cat:'RACE_'+q.pri,name:K.tidy(q.name,e&&e.name),desc:plan?K.raceText(q.r,q.f,q.note):q.note,...(L.length&&touched?{type:L.length>1?'Other':e&&K.sportOf(e.type)===L[0].sport?e.type:K.SPORT[L[0].sport].type,sec:R.sec,dist:L.reduce((a,l)=>a+l.m,0)}:{}),...(e?K.moveTo(e,q.date):{date:q.date,end:q.date})};show(q.date);edit((D,b)=>{if(e)K.change(D,b,e.key,f);else put1(D,f)},e?'':'Konkurransen er lagt inn')}}});
}

/* ---------- valg for uka ---------- */
function weekSheet(m){
  const E=evs(),L=E.filter(e=>K.isW(e)&&e.date>=m&&e.date<=K.addDays(m,6)),own=L.filter(e=>!e.lock&&!e.done),bare=own.filter(P.tagFor),pl=inPlan(),n=pl?K.diffDays(m,BASE)/7:0;
  const cp=to=>{shut();show(to);edit(D=>{for(const e of L)put1(D,{...P.bare(e),seq:e.seq,date:K.addDays(e.date,K.diffDays(to,m))})},plural(L.length,'økt','økter')+' kopiert til '+P.wkLbl(to).toLowerCase())};
  /* i en plan kan hele uker settes inn og tas ut. Det som ligger etter, følger med */
  const shift=(from,d)=>(D,b)=>{for(const e of K.view(b,D))if(e.date>=from)K.change(D,b,e.key,K.moveTo(e,K.addDays(e.date,d)));else if(e.end>=from)K.change(D,b,e.key,{end:K.addDays(e.end,d)})};
  ark({id:'week',title:P.wkLbl(m)+(pl?'':', '+P.rng(m)),html:()=>`<div class="mis">${L.length?mi('copy','Kopier uka til neste uke')+(pl?'':mi('to','Kopier uka til …')):''}${pl?mi('ins','Sett inn en tom uke før denne')+mi('end','Legg til en uke på slutten')+(st.ed.p.weeks>1?mi('cut','Ta bort uka','red'):''):mi('off','Ferie eller syk')}${bare.length?mi('tag','Merk '+plural(bare.length,'økt','økter')+' lett, moderat eller hard'):''}${own.length?mi('clr','Tøm uka for økter','red'):''}</div>`,
    on:{copy:()=>cp(K.addDays(m,7)),to:()=>pickDay('Kopier uka til','Velg en dag i uka den skal til.',K.addDays(m,7),d=>cp(K.monday(d)),()=>weekSheet(m)),off:()=>offForm(m<P.today()?P.today():m),
      tag:()=>{shut();edit((D,b)=>{for(const e of bare)K.change(D,b,e.key,{tags:K.withTag(e.tags,P.tagFor(e))})},plural(bare.length,'økt','økter')+' merket ut fra tiden i sonene')},
      clr:()=>{shut();edit((D,b)=>{for(const e of own)K.remove(D,e.key,b)},plural(own.length,'økt','økter')+' tatt ut')},
      ins:()=>{shut();weeks(1,shift(m,7),n*7)},end:()=>{shut();weeks(1,()=>{});st.ed.mon=K.addDays(BASE,7*Math.max(0,st.ed.p.weeks-(P.wide()?4:1)));P.paint()},
      cut:()=>{shut();weeks(-1,n*7,(D,b)=>{const z=K.addDays(m,6);
        for(const e of K.view(b,D))if(e.date>=m&&e.end<=z)K.remove(D,e.key,b);else if(e.date>=m&&e.date<=z)K.change(D,b,e.key,{date:m});else if(e.date<m&&e.end>=m&&e.end<=z)K.change(D,b,e.key,{end:K.addDays(m,-1)});
        shift(K.addDays(m,7),-7)(D,b);for(const e of K.view(b,D))if(e.end<e.date)K.remove(D,e.key,b)})}}});
}
/* antall uker følger med når du angrer, og det gjør konkurransedagen også: den flytter seg med ukene som settes inn eller tas ut foran den.
   from = første dag i uka som settes inn eller tas ut, regnet fra planens start */
function weeks(d,a,b){
  const fn=typeof a==='function'?a:b,from=typeof a==='number'?a:typeof b==='number'?b:null;
  edit((D,B)=>{fn(D,B);st.ed.p.weeks=Math.max(1,st.ed.p.weeks+d);D.weeks=st.ed.p.weeks;
    const r=st.ed.p.race;if(r&&from!=null&&r.day>=from){r.day=Math.max(0,Math.min(r.day+7*d,7*st.ed.p.weeks-1))}if(r)D.raceDay=r.day})}

Object.assign(P,{ark,shut,arkNew,arkId,mi,xseg,step,fld,dIn,show,openB,newW,editW,run,listHtml,details,evSheet,pickDay,moveSheet,plusSheet,libSheet,restSheet,offForm,noteForm,raceForm,weekSheet,secIn,numIn,goalOf});
})(self);
