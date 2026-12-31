/* Tråkk · Planlegg: kalender, bibliotek, planer, soner og sending til intervals.icu.
   Alt du endrer, legges i et eget lag (st.D) på enheten og vises med en gang. Ingenting går til intervals.icu før du har sett over og trykket Send. */
(function(root){
'use strict';
const K=root.TraakkKjerne,U=root.TraakkFelles,O=root.TraakkOkt,FG=root.TraakkFigur,{esc,cap,I,SI,tagI,put,uid}=U;
let C=null,S=null,Z=null,el=null,body=null,edBox=null,bar=null;
const st={gen:0,tab:'kal',mon:null,base:[],acts:[],fit:null,D:K.EMPTY(),undo:[],from:null,to:null,at:0,busy:null,err:'',ready:false,ed:null,wz:null,fold:null,fAt:0,fBusy:null,fErr:'',fBad:0,q:'',sp:'',side:false,open:{},note:''};
const BASE='2001-01-01';                               // en mandag. Planer uten datoer legges ut herfra mens de endres
const pad=n=>String(n).padStart(2,'0'),today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const V=()=>st.ed||st,mq=w=>matchMedia('(min-width:'+w+'px)').matches,wide=()=>mq(760);
const hc=s=>{const m=Math.round(s/60),h=Math.floor(m/60);return h?h+' t'+(m%60?' '+pad(m%60):''):m+' min'};     // «8 t 05», til trange steder
const plural=(n,a,b)=>n+' '+(n===1?a:b);
const CS={swim:'svøm',ride:'sykkel',run:'løp',str:'styrke',other:'annet'};

/* ---------- terskler og soner ----------
   FTP, terskelfart, terskelpuls og sonegrensene fra intervals.icu (S.zo, i prosent) er de samme som i resten av Tråkk. Resten av det som trengs til planlegging, ligger i Z */
const zs=(sp,h)=>{const z=S.zo[sp]||{};return {max:z.max||null,pz:z.power||null,sz:z.pace||null,hz:z.hr&&h?z.hr.map(v=>v*h/100):null}};
const th=()=>({ride:{p:S.ftp,h:S.lthrB||null,...zs('bike',S.lthrB)},run:{s:1000/(S.tPace||270),p:S.rFtp,h:S.lthr,...zs('run',S.lthr)},swim:{s:Z.swim.css?100/Z.swim.css:null,h:Z.swim.h||null}});
const cfg=()=>Z.cfg,saveZ=()=>C.store.set('zones',Z);

/* ---------- nett ---------- */
async function req(path,o={}){
  if(!S.key)throw new Error('Legg inn API-nøkkelen først');
  /* et kall som henger, gir seg etter en stund, så «Sender …» ikke blir stående. Sending kan trygt gjentas: øktene har sitt eget merke og legges ikke inn to ganger */
  const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),o.method?60000:30000),lost=()=>Object.assign(new Error(ac.signal.aborted?'intervals.icu svarte ikke i tide':'Fikk ikke kontakt med intervals.icu'),{net:true});
  let r,t;try{r=await fetch('https://intervals.icu/api/v1/athlete/'+encodeURIComponent(S.ath||'0')+path,{method:o.method||'GET',signal:ac.signal,headers:{...C.auth(),...(o.body!==undefined?{'Content-Type':'application/json'}:{})},...(o.body!==undefined?{body:JSON.stringify(o.body)}:{})});t=await r.text()}
  catch{throw lost()}finally{clearTimeout(tm)}
  let j=null;try{j=t?JSON.parse(t):null}catch{}
  if(!r.ok)throw Object.assign(new Error(r.status===401||r.status===403&&!o.method?'intervals.icu godtok ikke API-nøkkelen':r.status===403?'intervals.icu tillater ikke endringen':'intervals.icu svarte '+r.status+(j&&j.error?': '+String(j.error).slice(0,140):'')),{status:r.status});
  return j;
}
/* kalenderen: åtte uker tilbake og ett år fram, eller så langt den lengste planen går */
const span=()=>{let to=K.addDays(K.monday(today()),370);for(const L of Object.values(st.D.links||{})){const e=K.addDays(L.start,7*L.weeks+28);if(e>to)to=e}for(const e of st.base)if(e.date>to)to=e.date;return {from:K.monday(K.addDays(today(),-56)),to}};
const getEvents=async()=>{const {from,to}=span();return (await req('/events?oldest='+from+'&newest='+to)||[]).filter(x=>x&&x.start_date_local).map(K.fromIcu)};
const ACT=x=>({id:x.id,date:String(x.start_date_local||'').slice(0,10),time:String(x.start_date_local||'').slice(11,19),type:x.type,name:x.name||'',sec:x.moving_time||0,dist:x.distance||0,load:x.icu_training_load||0,ev:x.paired_event_id||null});
const getActs=async()=>(await req('/activities?oldest='+span().from+'&newest='+today()+'&fields=id,start_date_local,type,name,moving_time,distance,icu_training_load,paired_event_id')||[]).filter(x=>x&&x.type).map(ACT);
const cache=()=>C.DB.put('kv',{base:st.base,acts:st.acts,fit:st.fit,at:st.at,ath:S.ath},'planCal').catch(()=>{});
function load(){
  const P=root.TraakkPlanDel;if(!S.key||st.busy||P.sending())return st.busy||Promise.resolve();                     // en sending henter kalenderen selv
  const gen=st.gen;
  st.busy=(async()=>{
    try{
      const [ev,ac,ft]=await Promise.all([getEvents(),getActs().catch(e=>{C.log('Aktiviteter: '+e.message);return null}),P.getFit().catch(e=>{C.log('CTL: '+e.message);return null})]);
      if(gen===st.gen){                                                                  // er noe sendt imens, kan svaret være eldre enn det som alt vises
        const før=st.at?st.base:null;st.base=ev;if(ac)st.acts=ac;if(ft)st.fit=ft;st.at=Date.now();st.err='';const r=K.rebase(st.base,st.D,før);if(!P.fetched(r)){told(r);P.arkNew()}cache();keep();
      }
    }catch(e){st.err=e.message;C.log('Planlegg: '+e.message)}
    st.busy=null;paint();
  })();
  paint();return st.busy;
}
const told=r=>{if(r.dup)C.toast(root.TraakkPlanDel.dupTxt(r.dup));else if(r.lost&&r.lost.length)C.toast('«'+r.lost[0]+'» finnes ikke lenger på intervals.icu. Det du har, ligger klart som en ny plan');else if(r.gone.length)C.toast((r.gone.length===1?'«'+r.gone[0]+'» finnes':r.gone.length+' økter du hadde endret, finnes')+' ikke lenger på intervals.icu, så endringen er tatt bort')};
/* mapper, øktbibliotek og planer hentes først når du åpner Bibliotek eller Planer. Bare det som trengs, tas vare på. «own» er det som er ditt; det andre har delt, endres aldri herfra */
const slim=f=>({id:f.id,type:f.type,name:f.name||'Uten navn',description:f.description||'',duration_weeks:f.duration_weeks||0,own:!f.owner,by:f.owner&&f.owner.name||'',children:(f.children||[]).map(c=>({id:c.id,day:c.day,days:c.days,type:c.type,name:c.name,description:c.description,moving_time:c.moving_time,distance:c.distance,icu_training_load:c.icu_training_load,tags:c.tags,indoor:c.indoor,target:c.target,carbs_per_hour:c.carbs_per_hour,color:c.color,for_week:c.for_week,time:c.time}))});
function loadFolders(force,quiet){                      // quiet: den som ber om det, viser selv hva som er blitt annerledes
  /* kalles hver gang skjermen tegnes. Gikk det galt, går det et halvt minutt før den prøver av seg selv */
  const P=root.TraakkPlanDel;if(!S.key||!force&&(st.fBusy||st.fold&&Date.now()-st.fAt<4*60000||Date.now()-st.fBad<30000))return st.fBusy||Promise.resolve();
  if(st.fBusy)return st.fNext=st.fNext||st.fBusy.then(()=>{st.fNext=null;return loadFolders(true,quiet)});      // det som er på vei, kan være eldre enn det som nettopp ble sendt
  st.fBusy=(async()=>{
    let r=null;
    try{const t0=Date.now(),raw=(await req('/folders')||[]).filter(f=>f&&f.id);st.fold=raw.map(slim);C.malInn(raw,t0);st.fAt=Date.now();st.fErr='';st.fBad=0;
      const fn=C.store.get('favNy',[]),hf=fn.length?homes().flatMap(f=>f.children):[];if(hf.length){for(const q of fn){const c=[...hf].reverse().find(c=>c.name===q.name&&(c.type||'Workout')===q.type);if(c)setFav('w'+c.id,true)}C.store.set('favNy',[])}     // stjerna følger økta når den har fått nummer på intervals.icu
     C.DB.put('kv',{fold:st.fold,at:st.fAt,ath:S.ath},'planFold').catch(()=>{});r=P.refold()}
    catch(e){st.fErr=e.message;st.fBad=Date.now()}
    st.fBusy=null;if(r&&!quiet&&!P.fetched(r))told(r);paint();return r;
  })();
  paint();return st.fBusy;
}

/* ---------- endringer ---------- */
/* står Planlegg åpen i flere vinduer, får de andre vite at noe er lagret, og leser det på nytt (start.js) */
const tell=()=>C.store.set('planV',Date.now().toString(36)+Math.random().toString(36).slice(2,6));
/* kjent er utkastet slik dette vinduet sist leste eller skrev det. Har et annet vindu skrevet noe siden, flettes det inn: det som er endret der og ikke her, blir med. Er det samme endret begge steder, gjelder det som er gjort her. Er det borte her fordi det er sendt, og endret der, blir endringen med */
let kjent=null;const P0=()=>root.TraakkPlanDel,lest=d=>{kjent=JSON.stringify(d||K.EMPTY())};
function flett(D,old,ny){
  const J=x=>JSON.stringify(x),map=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};let n=0;
  for(const k of new Set([...Object.keys(old),...Object.keys(ny)])){
    if(k==='libTry'){if(J(old[k])!==J(ny[k])&&J(D[k])===J(old[k])){if(ny[k]===undefined)delete D[k];else D[k]=ny[k]}continue}
    const a=map(old[k]),b=map(ny[k]);
    for(const i of Object.keys(a))if(b[i]!==undefined&&map(D[k])[i]===undefined&&J(a[i])!==J(b[i])){
      if(k==='add'||k==='mod'||k==='plans'&&b[i].on){D[k][i]=b[i];n++}else if(k==='plans'){D[k][i+'x']={...b[i],fid:undefined,sent:undefined,tried:undefined,tn:undefined,name:P0().copyName(b[i].name)};n++}}
    for(const i of new Set([...Object.keys(a),...Object.keys(b)]))if(J(a[i])!==J(b[i])&&J(map(D[k])[i])===J(a[i])){if(b[i]===undefined)delete D[k][i];else(D[k]=D[k]||{})[i]=b[i];n++}}
  return n;
}
/* forsiden sier fra om det som ikke er sendt. planU er [planer som bare er her, endringer], og en plan som står åpen uten å være lagret, er med */
function teller(){
  const n=K.count(st.D),L=st.D.plans||{},d=Object.values(L).filter(p=>!p.on).length,e=st.ed,o=e&&!L[e.draft]&&(!(e.src||e.on||e.g||e.draft)||P0().edChg(e))?1:0;
  C.store.set('planN',n);const ny=o&&!(e.on||e.g);C.store.set('planU',ny?[d+1,n-d]:[d,n-d+o]);
}
function keep(){
  st.rev=(st.rev||0)+1;teller();let n=0;
  return C.DB.upd('kv','planD',l=>{if(kjent!=null&&l&&JSON.stringify(l)!==kjent)n=flett(st.D,JSON.parse(kjent),l);kjent=JSON.stringify(st.D);return st.D})
    .then(()=>{if(n){if(!P0().sending())K.rebase(st.base,st.D);st.undo=[];st.back=null;st.rev++;teller();paint();P0().arkNew(true)}tell();return n}).catch(e=>C.log('Utkast: '+e.message));
}
const fit=e=>{e.p.weeks=Math.max(e.p.weeks,K.planWeeks(K.view(e.base,e.D),BASE));e.D.weeks=e.p.weeks};   // planen vokser når noe legges etter siste uke
const saved=v=>v===st?keep():root.TraakkPlanDel.keepEd();
/* nye økter som tas bort igjen, kan være på vei til intervals.icu fra et annet vindu, eller ha kommet fram uten svar: da skal de bort der også (rebase i kjerne.js) */
const bort=(D,ny)=>{for(const k in D.add)if(!ny.add[k])(ny.bort=ny.bort||{})[k.slice(1)]=Date.now()};
function edit(fn,msg,v=V()){st.ut=st.tab;v.undo.push(JSON.stringify(v.D));if(v.undo.length>50){v.undo.shift();if(v===st&&st.back&&--st.back.n<1)st.back=null}const had={add:{...v.D.add}};fn(v.D,v.base||[]);if(v===st)bort(had,v.D);else fit(v);saved(v);paint();if(msg)C.toast(msg)}
/* st.back = {n, u, e}: steget som la planen e i kalenderen eller blant utkastene, er nummer n i angrelista u */
function undo(){
  const v=V(),s=v.undo.pop();if(!s)return;const had=v.D;v.D=JSON.parse(s);if(v===st)bort(had,v.D);if(v===st)K.rebase(st.base,st.D);       // kalenderen kan være hentet på nytt siden steget ble gjort
  if(v!==st){if(v.D.weeks)v.p.weeks=v.D.weeks;if(v.p.race&&v.D.raceDay!=null)v.p.race.day=v.D.raceDay}
  else if(st.back&&st.back.u===st.undo&&st.undo.length<st.back.n){const e=st.back.e;st.back=null;st.ed=e;root.TraakkPlanDel.memoBack(e);keep();root.TraakkPlanDel.keepEd();paint();C.toast('Angret. Planen er åpnet igjen');return}   // planen åpnes igjen, så den ikke blir borte
  saved(v);paint()}
const evs=()=>{const v=V(),ok=st.ed&&root.TraakkPlanDel.doneIn(st.ed);return st.ed?K.view(v.base,v.D).map(e=>({...e,isNew:!!v.on&&e.isNew,done:null,ok:!!ok&&ok.has(K.diffDays(e.date,BASE)+'|'+e.type+'|'+e.name)})):K.pair(K.view(st.base,st.D),st.acts)};      // i en plan er bare det som skiller seg fra intervals.icu, nytt
const now=k=>{const v=V();return K.nowKey(v.D,v.base||[],k)},find=k=>{k=now(k);return evs().find(e=>e.key===k)};
const put1=(D,x)=>{const u=uid(),e={cat:'WORKOUT',type:'',name:'',desc:'',sec:0,dist:0,load:null,tags:[],indoor:false,target:'AUTO',carbs:null,time:'00:00:00',end:x.date,...x,uid:u,key:'n'+u};delete e.id;delete e.doc;delete e.upd;delete e.err;delete e.done;delete e.ok;delete e.mod;delete e.isNew;delete e.pa;delete e.pn;delete e.cal;D.add[e.key]=e;return e};
const pn=d=>'uke '+(Math.floor(K.diffDays(d,BASE)/7)+1)+', '+K.DAGER[K.wday(d)],real=d=>st.ed&&st.ed.start?root.TraakkPlanDel.dayAt(st.ed,K.diffDays(d,BASE)):'',nm=d=>st.ed?pn(d)+(real(d)?' '+K.dShort(real(d)).replace(/^\S+ /,''):''):K.dLong(d);
/* det som alt ligger i kalenderen i ukene planen dekker: jobb og andre kalendere, ferie, sykdom, konkurranser og korte notater. Vises på dagene mens planen bygges */
const around=()=>{const e=st.ed;if(!e||!e.start)return [];const z=root.TraakkPlanDel.dayAt(e,7*e.p.weeks-1);return K.view(st.base,st.D).filter(x=>x.date<=z&&x.end>=e.start&&!K.gid(x)&&!x.pa&&(x.cal||K.isRace(x)||K.isOff(x)||x.cat==='NOTE'&&!x.week&&K.diffDays(x.end,x.date)<6))};
const aCard=x=>`<div class="cx${K.isRace(x)?' race':''}" title="${esc(x.name)}"><span class="ei">${K.isRace(x)?I.race:x.cal?I.cal:x.cat==='HOLIDAY'?I.off:K.isOff(x)?I.sick:I.note}</span><span>${esc(x.name||(x.cat==='HOLIDAY'?'Ferie':K.isOff(x)?'Syk':'Notat'))}${clk(x)}</span></div>`;
const clk=x=>x.cal&&x.time!=='00:00:00'?` <small>${x.time.slice(0,5)}${x.er&&x.end===x.date&&!/T00:00/.test(x.er)?'–'+x.er.slice(11,16):''}</small>`:'';
/* de to delene av en brick flyttes sammen */
const mates=(E,e)=>(e.tags||[]).includes('brick')?E.filter(x=>x!==e&&x.date===e.date&&(x.tags||[]).includes('brick')&&!x.done&&!x.lock):[];
function move(key,date){
  key=now(key);const E=evs(),e=E.find(x=>x.key===key);if(!e||e.date===date)return;const L=[e,...mates(E,e)];
  edit((D,b)=>{for(const x of L)K.change(D,b,x.key,K.moveTo(x,date))},'Flyttet til '+nm(date));
}
const bare=e=>({cat:e.cat,type:e.type,name:e.name,desc:e.desc,sec:e.sec,dist:e.dist,load:e.load,tags:e.tags,indoor:e.indoor,target:e.target,carbs:e.carbs,time:e.time});
function copy(key,date){key=now(key);const E=evs(),e=E.find(x=>x.key===key);if(e)edit(D=>{for(const x of [e,...mates(E,e)])put1(D,{...bare(x),date})},'Kopiert til '+nm(date))}
function del(key){key=now(key);const E=evs(),e=E.find(x=>x.key===key);if(e)edit((D,b)=>K.remove(D,key,b),'«'+(e.name||'Økta')+'» er fjernet')}
const canMove=e=>!e.lock&&!e.done;

/* ---------- økter fra tekst ---------- */
const pc=new Map();                                    // teksten tolkes én gang, også når skjermen tegnes på nytt
function parsed(e){const s=K.sportOf(e.type),k=s+'|'+e.desc;let P=pc.get(k);if(!P){if(pc.size>900)pc.clear();P=K.parse(e.desc);pc.set(k,P)}return P}
const stepsOf=e=>{const s=K.sportOf(e.type);return K.isW(e)&&s!=='str'?parsed(e).items:[]};
/* merket en økt uten merke ville fått, ut fra stegene. null når den er merket, eller ikke har steg */
const tagFor=e=>{if(!K.isW(e)||K.evTag(e))return null;const s=K.sportOf(e.type),L=stepsOf(e);return K.hasSteps(L)?K.tagOf(K.measure(L,s,th(),cfg()).z):null};
const stdLib=()=>K.standard(cfg()).map(x=>({id:x.id,src:'std',name:x.name,sport:x.sport,...K.session(x.items,x.sport,{th:th(),cfg:cfg(),pool:Z.pool},{name:x.name,carbs:x.carbs||null})}));
const tplEv=t=>({cat:'WORKOUT',type:'WeightTraining',name:t.name,desc:C.malTxt(t,true),sec:t.sec||C.malSek(t),dist:0,load:null,tags:t.tags||[]});
const favs=()=>C.store.get('fav',[]),isFav=id=>favs().includes(id);
function setFav(id,on){const L=favs().filter(x=>x!==id);if(on)L.push(id);C.store.set('fav',L)}
/* mappa på intervals.icu der egne økter lagres, så de finnes på alle enhetene dine. Har du en egen mappe for idretten, brukes den */
const HOME='Tråkk',HOMES={ride:'Tråkk sykkel',run:'Tråkk løping',str:'Tråkk styrke'};
const homes=()=>{const N=[...Object.values(HOMES),HOME];return (st.fold||[]).filter(f=>f.type==='FOLDER'&&f.own&&N.includes(f.name))};
const homeF=sport=>{const L=homes();return L.find(f=>f.name===HOMES[sport])||L.find(f=>f.name===HOME)};
/* øktene er nummerert per person på intervals.icu, så en delt økt kan ha samme nummer som en av dine */
const wId=(c,f)=>f.own?'w'+c.id:'w'+f.id+'-'+c.id;
const fromW=(c,f)=>({cat:'WORKOUT',type:c.type||'Workout',name:c.name||'Økt',desc:c.description||'',sec:c.moving_time||0,dist:c.distance||0,load:c.icu_training_load??null,tags:c.tags||[],indoor:!!c.indoor,target:c.target||'AUTO',carbs:c.carbs_per_hour||null,id:wId(c,f),wid:c.id,src:homes().includes(f)?'mine':'icu',folder:f.name,sport:K.sportOf(c.type)});
function library(){
  /* styrkemalene kommer fra Styrke, også de som ligger i mappa vår. Er en av dem endret her før og ikke sendt, vises den slik den ble */
  const D=st.D.lib||{},o=[],mal=C.tpls().filter(t=>!(t.wid&&D['w'+t.wid])),nr=new Set(mal.map(t=>t.wid).filter(Boolean));
  for(const k in D)if(!D[k].del&&!D[k].wid)o.push({...D[k],id:k,src:'mine',fresh:true,sport:K.sportOf(D[k].type)});
  for(const f of st.fold||[])if(f.type==='FOLDER')for(const c of f.children)if(!K.isNote(c)&&!(f.own&&(nr.has(String(c.id))||C.malVekk(String(c.id))))){const x=fromW(c,f),d=D[x.id];if(d&&d.del)continue;
    o.push(d?{...x,...d,id:x.id,wid:x.wid,src:x.src,folder:x.folder,sport:K.sportOf(d.type||x.type),fresh:true}:x)}        // det du har endret, men ikke sendt, vises som det er nå
  for(const t of mal)o.push({...tplEv(t),id:t.wid?'w'+t.wid:'m-'+t.id,src:'mal',mal:t.id,wid:t.wid,sport:'str'});
  return [...o,...stdLib()].map(x=>({...x,fav:isFav(x.id)}));
}
const pickLib=x=>({cat:'WORKOUT',type:x.type,name:x.name,desc:x.desc,sec:x.sec,dist:x.dist,load:x.load,tags:x.tags||[],indoor:!!x.indoor,target:x.target||'AUTO',carbs:x.carbs||null});
/* biblioteket er felles, også når økta lagres fra en plan du holder på med */
function addLib(p){
  if(K.sportOf(p.type)==='str'&&C.malAv(p))return;
  const k='l'+uid();edit(D=>{D.lib[k]={type:p.type,name:p.name,desc:p.desc,sec:p.sec,dist:p.dist,load:p.load,tags:p.tags,indoor:p.indoor,target:p.target,carbs:p.carbs}},'',st);setFav(k,true);C.toast(S.key?'Lagret i biblioteket. Den sendes til intervals.icu sammen med resten.':'Lagret i biblioteket')}

/* ---------- skjermen ---------- */
const TABS=[['kal','Kalender'],['bib','Bibliotek'],['plan','Planer'],['soner','Soner']];
function paint(){
  if(!el)return;
  const over=O.isOpen(),bort=body.hidden;edBox.hidden=!over;body.hidden=over;
  if(!over)put(body,st.ed?planEd():st.wz?wizard():`<div class="plh"><div class="plt"><h2>Planlegg</h2>${st.tab==='kal'?root.TraakkPlanDel.memoBtn():''}<button class="tb" data-a="claude">${I.chat}<span>Spør Claude</span></button></div><div class="segc tabs2" role="tablist">${TABS.map(([k,t])=>`<button role="tab" data-a="tab:${k}" aria-selected="${st.tab===k}"${st.tab===k?' class="act"':''}>${t}</button>`).join('')}</div></div>${st.tab==='kal'?calendar():st.tab==='bib'?libTab():st.tab==='plan'?planTab():zoneTab()}`);
  if(!over&&bort&&st.rull!=null){const y=st.rull;st.rull=null;scrollTo(0,y)}      // tilbake fra byggeren: kalenderen står der du var
  const n=st.ed?0:K.count(st.D),v=V(),show=!over&&!st.wz&&(st.ed?v.undo.length>0:n>0||v.undo.length>0&&(st.tab==='kal'||st.tab===st.ut));
  bar.hidden=!show;
  if(show)put(bar,`<button class="ub" data-a="undo" aria-label="Angre"${v.undo.length?'':' disabled'}>${I.undo}<span>Angre</span></button>${st.ed||!n?'':`<span class="bn"><b>${plural(n,'endring','endringer')}</b><small>${S.key?'ikke sendt':'bare på denne enheten'}</small></span><button class="btn" data-a="review">Se over${S.key?'<span> og send</span>':''}</button>`}`);
}

/* ---------- kalenderen ---------- */
const mondays=E=>{
  if(st.ed)return Array.from({length:st.ed.p.weeks},(_,i)=>K.addDays(BASE,7*i));
  /* fra åtte uker tilbake til det siste som ligger i kalenderen, også det du har lagt inn selv lenger fram enn det som hentes. Uka du står i, er alltid med */
  const cap=K.addDays(K.monday(today()),7*110),loc=E.reduce((m,e)=>(e.isNew||e.id==null)&&e.end>m?e.end:m,''),srv=E.reduce((m,e)=>e.end>m?e.end:m,K.addDays(today(),105));
  let a=span().from,b=K.monday(srv<span().to?srv:span().to);if(loc&&K.monday(loc)>b)b=K.monday(loc);if(st.mon&&st.mon>b)b=st.mon;if(st.mon&&st.mon<a&&K.diffDays(a,st.mon)<7*60)a=K.monday(st.mon);if(b>cap)b=cap;
  const o=[];for(let m=a;m<=b;m=K.addDays(m,7))o.push(m);return o;
};
const rows=()=>wide()?4:1;
const wkLbl=m=>st.ed?'Uke '+(K.diffDays(m,BASE)/7+1):'Uke '+K.isoWeek(m);
const rng=m=>{const b=K.addDays(m,6),mo=x=>K.MND[+x.slice(5,7)-1].slice(0,3);return +m.slice(8)+'.'+(mo(m)===mo(b)?'':' '+mo(m))+'–'+ +b.slice(8)+'. '+mo(b)};
/* årshjulet: én søyle per uke, delt på idrett. Fylt = gjort, lys = planlagt. Trykk eller dra for å gå til uka */
let FX=null;                                           // CTL og ATL dag for dag, regnet ut når kalenderen tegnes
const ctlOf=m=>{const r=FX&&FX.get(K.addDays(m,6));return r?Math.round(r.c):null};
function strip(E,M,o={}){
  const rc=o.plan?[]:around().filter(K.isRace).map(x=>root.TraakkPlanDel.dayOf(st.ed,x.date)).filter(n=>n!=null).map(n=>K.monday(K.addDays(BASE,n))),pl=!!(o.plan||st.ed),cur=o.cur||V().mon,sums=M.map(m=>K.weekSum(E,pl?[]:st.acts,m)),now=K.monday(today()),val=s=>pl||s.mon>=now?s.plan:s.done,max=Math.max(5*3600,...sums.map(s=>Math.max(s.sec,s.doneSec)))*1.04,n=M.length,pct=i=>(i/n*100).toFixed(3)+'%';
  const mo=[];M.forEach((m,i)=>{if(!pl){const end=K.addDays(m,6);if(i===0||end.slice(0,7)!==M[i-1].slice(0,7)&&+end.slice(8)<=7)mo.push([i,K.MND[+end.slice(5,7)-1].slice(0,3)])}else if(i%4===0)mo.push([i,String(i+1)])});
  const bl=K.blocksOf(E).map(b=>{const a=Math.max(0,Math.floor(K.diffDays(K.monday(b.from),M[0])/7)),z=Math.min(n-1,Math.floor(K.diffDays(K.monday(b.to),M[0])/7));return z>=0&&a<n&&z>=a?`<button data-a="ev:${esc(b.key)}" style="left:${pct(a)};width:${pct(z-a+1)}" title="${esc(b.name)}" aria-label="Perioden ${esc(b.name)}"><span>${esc(b.name)}</span></button>`:''}).join('');
  const i0=M.indexOf(cur),lb=m=>pl?'Uke '+(M.indexOf(m)+1):wkLbl(m);
  return `<div class="card2 ssn"><div class="blks">${bl}</div><div class="bars" data-strip>${i0>=0?`<i class="cur" style="left:${pct(i0)};width:${pct(Math.min(o.n||rows(),n-i0))}"></i>`:''}${sums.map((s,i)=>{const v=val(s),done=!pl&&s.mon<now;
    return `<button data-a="${o.act||'go'}:${s.mon}" tabindex="${s.mon===cur?0:-1}" class="${done||pl?'done':''}${s.mon===now&&!pl?' now':''}" aria-label="${lb(s.mon)}: ${hc(done?s.doneSec:s.sec)} ${done?'gjort av '+hc(s.sec)+' planlagt':'planlagt'}" title="${lb(s.mon)}: ${hc(done?s.doneSec:s.sec)}${done&&s.sec?' av '+hc(s.sec):''}">${done&&s.sec?`<u style="bottom:${(s.sec/max*100).toFixed(1)}%"></u>`:''}${s.race.length||rc.includes(s.mon)?`<b>${I.race}</b>`:''}${[...K.SPORTS,'other'].map(k=>v[k]?`<i class="c-${k}" style="height:${(v[k]/max*100).toFixed(1)}%"></i>`:'').join('')}</button>`}).join('')}</div>${root.TraakkPlanDel.fitChart(o.fit||FX,M,cur,o.n||rows(),lb)}<div class="mos">${mo.map(([i,t])=>`<span style="left:${pct(i)}">${t}</span>`).join('')}</div>${pl?'':'<p class="key"><i class="f"></i>gjort<i></i>planlagt<u></u>planen for uka</p>'}</div>`;
}
/* tid per idrett i uka, planlagt og gjort */
function spLine(s,cls=''){
  const now=!st.ed&&s.mon<=today();
  return `<div class="spl ${cls}">${K.SPORTS.concat('other').map(k=>s.plan[k]||now&&s.done[k]?`<span><i class="c-${k}"></i>${cap(CS[k])} <b>${now&&s.done[k]?hc(s.done[k])+(s.plan[k]?'<small> '+(cls==='v'?'/':'av')+' '+hc(s.plan[k])+'</small>':''):hc(s.plan[k])}</b></span>`:'').join('')}</div>`;
}
const stack=(o,cls='')=>{const t=Object.values(o).reduce((a,b)=>a+b,0);return t?`<div class="stk ${cls}">${K.SPORTS.concat('other').map(k=>o[k]?`<i class="c-${k}" style="flex:${(o[k]/t).toFixed(4)}"></i>`:'').join('')}</div>`:''};
const tagLine=(s,short)=>{const n={lett:0,moderat:0,hard:0};for(const e of s.list)if(K.isW(e)){const t=K.evTag(e);if(t)n[t]++}const L=K.TAGS.filter(t=>n[t]);return L.length?`<div class="tgl">${L.map(t=>'<span'+(short?' title="'+n[t]+' '+t+'"':'')+'>'+tagI(t)+n[t]+(short?'':' '+t)+'</span>').join('')}</div>`:''};
function sumOf(E,m){const s=K.weekSum(E,st.ed?[]:st.acts,m),z=K.addDays(m,6);s.list=E.filter(e=>e.date>=m&&e.date<=z);s.block=(K.blocksOf(E).filter(b=>b.from<=z&&b.to>=m).pop()||{});return s}
const blkTxt=(s)=>{if(!s.block.name)return '';const n=Math.round((K.diffDays(K.monday(s.block.to),K.monday(s.block.from)))/7)+1,i=Math.round(K.diffDays(s.mon,K.monday(s.block.from))/7)+1;return `${esc(s.block.name)}, uke ${i} av ${n}`};
function calendar(){
  const E=evs(),M=mondays(E),W=wide(),v=V(),now=K.monday(today());if(!v.mon)v.mon=now;
  if(st.ed&&!M.includes(v.mon))v.mon=M[M.length-1];
  FX=root.TraakkPlanDel.fitDays(E,M,st.ed?{base:BASE,start:st.ed.start,at:st.ed.start&&(d=>root.TraakkPlanDel.dayAt(st.ed,K.diffDays(d,BASE))),link:root.TraakkPlanDel.linked(st.ed)}:null);
  const weeks=Array.from({length:rows()},(_,i)=>K.addDays(v.mon,7*i)).filter(m=>!st.ed||M.includes(m)),last=K.addDays(weeks[weeks.length-1],6);
  const from=st.ed?v.mon:v.mon<today()?today():v.mon,warn=from<=last?K.warnings(E,from,last,st.ed?[]:st.acts):[],used=new Set(E.map(e=>e.done).filter(Boolean)),free=st.ed?[]:st.acts.filter(a=>!used.has(a));
  const s0=sumOf(E,v.mon),nav=`<div class="wn"><button class="rb" data-a="wk:-1" data-nav="-1" aria-label="Uka før">${I.left}</button><div class="wt"><b>${W?(st.ed?wkLbl(v.mon)+(weeks.length>1?'–'+(K.diffDays(weeks[weeks.length-1],BASE)/7+1):''):cap(K.MND[+K.addDays(v.mon,3).slice(5,7)-1])+' '+K.addDays(v.mon,3).slice(0,4)):wkLbl(v.mon)}</b><small>${st.ed?'av '+st.ed.p.weeks+(!W&&real(v.mon)?' · '+rng(real(v.mon)):''):W?'':rng(v.mon)}</small></div><button class="rb" data-a="wk:1" data-nav="1" aria-label="Uka etter">${I.right}</button>
    ${!st.ed&&v.mon!==now?'<button class="lnk" data-a="now">I dag</button>':''}<span class="sp1"></span>${W&&mq(1080)?`<button class="tb${st.side?' on':''}" data-a="side" aria-pressed="${st.side}">${I.book}<span>Bibliotek</span></button>`:''}${st.ed||!S.key?'':`<button class="rb${st.busy?' spin':''}" data-a="load" aria-label="Hent på nytt fra intervals.icu">${I.sync}</button>`}${W?'':`<button class="rb" data-a="wm:${v.mon}" aria-label="Valg for uka">${I.more}</button>`}</div>`;
  const info=st.ed?'':!S.key?`<div class="card2 tip"><p><b>Kalenderen ligger bare på denne enheten.</b> Legg inn API-nøkkelen fra intervals.icu, så hentes planen din, og øktene du lager, kan sendes videre til klokka.</p><button class="btn sec" data-a="key">Legg inn nøkkel</button></div>`:st.err?`<p class="hint warn">${I.warn}${esc(st.err)}.${st.at?' Viser kalenderen fra '+new Date(st.at).toLocaleString('no',{weekday:'short',hour:'2-digit',minute:'2-digit'})+'.':''}</p>${/API-nøkkelen/.test(st.err)?'<button class="btn sec" data-a="key" style="justify-self:start;margin:2px 0 12px;background:var(--card)">Legg inn nøkkel</button>':''}`:st.busy&&!st.at?'<p class="hint">Henter kalenderen …</p>':'';
  const main=W?grid(E,weeks,warn,free):week(E,s0,warn,free);
  const by=W&&mq(1080)&&!O.isOpen()?st.pad?root.TraakkPlanDel.memoPane():st.side?sidePane():'':'';
  return info+strip(E,M)+nav+(by?`<div class="cal2"><div>${main}</div>${by}</div>`:main);
}
const at=(E,d)=>E.filter(e=>e.date<=d&&e.end>=d&&!(e.cat==='NOTE'&&!e.cal&&K.diffDays(e.end,e.date)>=6)&&!e.week);       // egne perioder står i årshjulet. Ferie og annet fra kalenderne du abonnerer på, står på dagene
const HID=/^(PLAN|SET_FITNESS|FITNESS_DAYS)$/;
/* oppføringer som gjelder hele uka, ikke én dag */
const wkCards=(E,m)=>E.filter(e=>e.week&&!HID.test(e.cat)&&e.date>=m&&e.date<=K.addDays(m,6)).map(e=>card(e,e.date,true)).join('');
function dayCards(E,d,free,warn,cx=[]){
  const r=real(d);return (r?cx.filter(x=>x.date<=r&&x.end>=r).map(aCard).join(''):'')+at(E,d).filter(e=>!HID.test(e.cat)).map(e=>card(e,d)).join('')+free.filter(a=>a.date===d).map(actCard).join('')+warn.filter(w=>w.date===d&&!w.week).map(w=>`<p class="wrn">${I.warn}${esc(w.t)}</p>`).join('');
}
/* ett kort. Brukes både i lista på telefon og i rutenettet */
function card(e,d,fast){
  const s=K.sportOf(e.type),w=K.isW(e),race=K.isRace(e),off=K.isOff(e),past=!st.ed&&e.date<today()&&!fast,k=esc(e.key),chg=e.isNew||e.mod,lock=fast||!canMove(e);
  if(off||!w&&!race)return `<button class="ev ${off?'off':'note'}${d!==e.date?' cont':''}${chg?' chg':''}" data-a="ev:${k}"${d===e.date&&!lock?` data-k="${k}"`:''}><span class="ei">${off?(e.cat==='HOLIDAY'?I.off:I.sick):e.cal?I.cal:I.note}</span><span class="et"><b>${esc(e.name||(e.cat==='HOLIDAY'?'Ferie':e.cat==='SICK'?'Syk':e.cat==='INJURED'?'Skade':'Notat'))}${clk(e)}</b></span></button>`;
  const items=stepsOf(e),t=K.evTag(e),dn=e.done,dist=s==='swim'&&e.dist?K.kmTxt(e.dist,'swim'):'',sec=dn?dn.sec:e.sec;
  return `<button class="ev s-${s}${race?' race':''}${dn?' done':past&&w?' miss':''}${chg?' chg':''}" data-a="ev:${k}"${lock?'':` data-k="${k}"`}><span class="ei">${race?I.race:SI(s)}</span><span class="et"><b>${esc(e.name||K.SPORT[s].n)}</b><small>${[dist,sec&&!(dist&&wide())?K.hm(K.round(sec,60)):'',past&&w&&!dn?'ikke gjort':''].filter(Boolean).join(' · ')}${(e.tags||[]).includes('brick')?` <span class="bk">${I.brick}</span>`:''}${e.lock?` <span class="bk">${I.lock}</span>`:''}${(e.err||[]).length?` <span class="bk er">${I.warn}</span>`:''}</small></span>${dn||e.ok?`<span class="dk">${I.ok}</span>`:t?tagI(t):''}${items.length?U.mini(items,s,th(),cfg(),26):''}</button>`;
}
const dT=d=>st.ed?real(d):d;                            // datoen dagen har i kalenderen
const actCard=a=>{const s=K.sportOf(a.type);return `<div class="ev s-${s} done act"><span class="ei">${SI(s)}</span><span class="et"><b>${esc(a.name||K.SPORT[s].n)}</b><small>${K.hm(K.round(a.sec,60))} · utenom planen</small></span><span class="dk">${I.ok}</span></div>`};
/* telefon: én uke som liste */
function week(E,s,warn,free){
  const cx=around();
  const now=!st.ed&&s.mon<=today()&&s.doneSec;
  return `<div class="card2 ws"><div class="wsh"><strong>${hc(s.sec)}</strong><span>planlagt${now?`, ${hc(s.doneSec)} gjort`:''}</span>${(c=>s.load||c!=null?`<em>${[s.load?`≈ ${s.load} belastning`:'',c!=null?'CTL '+c:''].filter(Boolean).join(' · ')}</em>`:'')(ctlOf(s.mon))}</div>${stack(s.plan)}${spLine(s)}${tagLine(s)}${s.block.name?`<p class="blk">${blkTxt(s)}</p>`:''}${warn.filter(w=>w.week).map(w=>`<p class="wrn">${I.warn}${esc(w.t)}</p>`).join('')}${wkCards(E,s.mon)}</div>
  <div class="dl">${[0,1,2,3,4,5,6].map(i=>{const d=K.addDays(s.mon,i),L=dayCards(E,d,free,warn,cx);return `<section class="dy${dT(d)===today()?' today':''}" data-d="${d}" aria-label="${st.ed?nm(d):K.dLong(d)}"><div class="dh"><b>${K.DAG2[i]}</b>${st.ed&&!real(d)?'':`<span>${+(real(d)||d).slice(8)}</span>`}</div><div class="dc">${L}</div><button class="da" data-a="plus:${d}" aria-label="Legg til ${nm(d)}">${I.plus}</button></section>`}).join('')}</div>`;
}
/* større skjerm: fire uker med en sum for hver */
function grid(E,weeks,warn,free){
  const cx=around();
  return `<div class="cg"><div class="cgh">${K.DAGER.map(d=>`<span>${cap(d.slice(0,3))}</span>`).join('')}<span>Uka</span></div>${weeks.map(m=>{const s=sumOf(E,m),now=!st.ed&&m<=today()&&s.doneSec;
    return `<div class="cgw">${[0,1,2,3,4,5,6].map(i=>{const d=K.addDays(m,i);return `<section class="cd${dT(d)===today()?' today':''}${dT(d)&&dT(d)<today()?' past':''}" data-d="${d}" aria-label="${st.ed?nm(d):K.dLong(d)}"><div class="cdh"><b>${(r=>r?+r.slice(8)+(+r.slice(8)===1||!i&&m===weeks[0]?'. '+K.MND[+r.slice(5,7)-1].slice(0,3):''):'')(st.ed?real(d):d)}</b><button data-a="plus:${d}" aria-label="Legg til ${nm(d)}">${I.plus}</button></div>${dayCards(E,d,free,warn,cx)}</section>`}).join('')}
    <div class="cs"><button class="csm" data-a="wm:${m}" aria-label="Valg for uka"><b>${wkLbl(m)}</b>${I.more}</button>${s.block.name?`<p class="blk">${blkTxt(s)}</p>`:''}<strong>${hc(s.sec)}</strong><small>planlagt${now?', '+hc(s.doneSec)+' gjort':''}</small>${stack(s.plan)}${spLine(s,'v')}${tagLine(s,true)}${s.load?`<small>Belastning ≈ ${s.load}</small>`:''}${(c=>c!=null?`<small title="CTL ved slutten av uka">CTL ${c}</small>`:'')(ctlOf(m))}${warn.filter(w=>w.week&&w.date===m).map(w=>`<p class="wrn">${I.warn}${esc(w.t)}</p>`).join('')}${wkCards(E,m)}</div></div>`}).join('')}</div>`;
}
const libRow=(x,act,at='a')=>`<button class="lr s-${x.sport}" data-${at}="${act}:${esc(x.id)}" data-lib="${esc(x.id)}"><span class="ei">${SI(x.sport)}</span><span class="et"><b>${esc(x.name)}</b><small>${[x.sport==='swim'&&x.dist?K.kmTxt(x.dist,'swim'):'',x.sec?K.hm(K.round(x.sec,60)):''].filter(Boolean).join(' · ')}</small></span>${x.fav?`<span class="fv">${I.starOn}</span>`:''}${K.evTag(x)?tagI(K.evTag(x)):''}</button>`;
const flt=L=>{const q=st.q.trim().toLowerCase();return L.filter(x=>(!st.sp||x.sport===st.sp)&&(!q||(x.name+' '+(x.folder||'')+' '+(x.tags||[]).join(' ')).toLowerCase().includes(q)))};
const spChips=(a='a')=>`<div class="chips spc" role="group" aria-label="Idrett">${[['','Alle'],...K.SPORTS.map(k=>[k,cap(CS[k])])].map(([k,t])=>`<button data-${a}="sp:${k}"${st.sp===k?' class="act" aria-pressed="true"':' aria-pressed="false"'}>${t}</button>`).join('')}</div>`;
/* biblioteket ved siden av kalenderen på stor skjerm. Øktene dras rett inn på en dag */
function sidePane(){const L=flt(library()).sort((a,b)=>b.fav-a.fav);return `<aside class="card2 sidep" aria-label="Bibliotek"><p class="hint">Dra en økt til en dag.</p>${spChips('a')}<div class="lrs">${L.slice(0,80).map(x=>libRow(x,'lib')).join('')||'<p class="hint">Ingen økter.</p>'}</div></aside>`}

root.TraakkPlanDel={teller,tell,lest,st,V,K,U,O,FG,th,cfg,saveZ,req,getEvents,load,loadFolders,keep,edit,undo,evs,find,put1,nm,pn,real,around,wId,mates,move,copy,del,bare,canMove,parsed,stepsOf,tagFor,tplEv,library,pickLib,addLib,setFav,isFav,favs,homes,homeF,HOME,paint,mondays,wkLbl,rng,strip,stack,spLine,tagLine,sumOf,calendar,card,libRow,flt,spChips,cache,told,span,today,hc,plural,wide,CS,BASE,HID,stdLib,
  get C(){return C},get S(){return S},get Z(){return Z},get el(){return el},get body(){return body},get edBox(){return edBox},get bar(){return bar},
  init(ctx){C=ctx;S=ctx.S;el=ctx.root;Z=Object.assign({swim:{},cfg:{},pool:25,at:0},C.store.get('zones',{}));
    el.innerHTML='<div id="plB"></div><div id="plO" hidden></div><div id="plBar" role="region" aria-label="Endringer" hidden></div>';body=el.children[0];edBox=el.children[1];bar=el.children[2];st.mon=K.monday(today())}};
/* resten av skjermene ligger i ark.js og bruker disse */
let libTab,planTab,wizard,planEd,zoneTab;
root.TraakkPlanDel.tabs=o=>{({libTab,planTab,wizard,planEd,zoneTab}=o)};
})(self);
