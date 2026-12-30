/* Tråkk · Planlegg: øktbyggeren. Lager og endrer én økt om gangen: sykkel, løp, svøm eller styrke.
   Økta holdes som rader (se kjerne.js), og teksten som går til intervals.icu skrives av radene. Er bare teksten endret, brukes den som den er. */
(function(root){
'use strict';
const K=root.TraakkKjerne,U=root.TraakkFelles,FG=root.TraakkFigur,{esc,cap,I,SI,put,seg}=U;
const NAVN={ride:'sykkeløkt',run:'løpeøkt',swim:'svømmeøkt',str:'styrkeøkt',other:'økt'};
let B=null,C=null,H=null;                             // økta som bygges, koblingen til appen, og elementet den vises i
const bound=new WeakSet();

/* ---------- åpne og lukke ----------
   o: {ctx, host, ev (oppføringen), sport, th, cfg, pool, fresh (ny økt), title, ideas (forslag til en tom økt), save(patch), lib(patch), cancel()} */
function open(o){
  C=o.ctx;H=o.host;const e=o.ev,txt=e.desc||'';
  B={o,e,sport:o.sport,type:e.type||K.SPORT[o.sport].type,date:o.noDate?null:e.date,name:e.name||'',named:false,items:[],rows:[],note:'',odd:[],pool:o.pool||25,poolY:false,txt,
    tag:null,tagOwn:false,carbs:e.carbs||null,indoor:!!e.indoor,sec:e.sec||0,dist:e.dist||0,secOwn:!!e.sec&&!o.fresh,sel:null,more:false,asText:false,q:'',undo:[],last:'',lastT:0,warn:''};
  if(o.sport==='str'){B.rows=K.strParse(txt,readEx);if(B.secOwn&&[strLen(),K.strSec(B.rows)].includes(B.sec))B.secOwn=false}        // en varighet som er regnet ut av øvelsene, følger dem
  else{read(txt);if(!K.hasSteps(B.items)&&txt.trim()&&!o.fresh)B.asText=true}
  if(!o.fresh){
    if(e.doc&&o.sport!=='str'&&K.hasSteps(B.items)){const d=K.docDiff(B.items,e.doc);
      if(d.length){B.asText=true;B.warn='intervals.icu leser denne økta litt annerledes enn Tråkk ('+d[0]+'). Derfor vises den som tekst. Bruker du teksten, beholdes alt du ikke endrer.'}}
    B.named=!!B.name&&B.name!==autoN();
    const t=K.evTag(e);B.tag=t;B.tagOwn=!!t&&t!==autoT();if(!t)B.tagOwn=true;     // et merke som mangler, legges ikke inn av seg selv i en økt som finnes
  }else if(B.name)B.named=B.name!==autoN();
  B.start=state();
  if(!bound.has(H)){bound.add(H);U.hold(H);H.addEventListener('click',onClick);H.addEventListener('input',onInput);H.addEventListener('change',onChange);H.addEventListener('pointerdown',onDown);H.addEventListener('keydown',onKey)}
  H.innerHTML='';paint();
}
function read(txt){const P=K.parse(txt);B.items=P.items;B.note=P.note;B.odd=P.odd;if(P.pool){B.pool=P.pool;B.poolY=P.poolY}}
function readEx(l){const x=C.planLine(l);if(!x)return null;const e=x.e;return {ex:e.id,n:e.n,sets:x.sets||3,v:x.v||C.tgV(C.defTg(e)),time:e.k==='t',sd:e.sd,kg:x.kg==null?null:Math.abs(x.kg),rest:x.rest,g:e.g,...(x.tail?{tail:x.tail}:{})}}
const isDirty=()=>!!B&&(state()!==B.start||B.sport!=='str'&&!B.asText&&!!(B.q||'').trim());      // tekst i «Skriv økta kjapt» teller også
function close(){B=null;if(H)H.innerHTML=''}
/* forlate byggeren: spør hvis noe er endret */
function leave(go){
  if(!isDirty()){close();go();return}
  C.sheet({title:'Forkaste endringene?',text:'Du har endret økta uten å lagre den.',ok:'Fortsett å endre',no:'Forkast',onNo:()=>{close();go()}});
}

/* ---------- tilstand og angre ---------- */
const KEEP=['items','rows','note','odd','pool','poolY','name','named','txt','tag','tagOwn','carbs','indoor','date','sec','dist','secOwn'];
const state=()=>JSON.stringify(KEEP.map(k=>B[k]));
/* kalles før en endring. Flere trykk på samme knapp blir ett steg å angre */
function mark(key=''){
  const t=Date.now();if(key&&key===B.last&&t-B.lastT<1200){B.lastT=t;return}
  B.undo.push(state());if(B.undo.length>60)B.undo.shift();B.last=key;B.lastT=t;
}
function undo(){const s=B.undo.pop();if(!s)return;JSON.parse(s).forEach((v,i)=>B[KEEP[i]]=v);B.last='';if(B.sel&&!at(B.sel))B.sel=null;paint()}

/* ---------- økta slik den er nå ---------- */
const th=()=>B.o.th,cfg=()=>B.o.cfg,css=()=>{const s=th().swim;return s&&s.s?100/s.s:0};
const text=()=>K.write({pool:B.sport==='swim'?B.pool:null,poolY:B.poolY,note:B.note,items:B.items},{sport:B.sport,css:css()});
const desc=()=>B.sport==='str'?K.strWrite(B.rows):B.txt!=null?B.txt:text();
const meas=()=>K.measure(B.items,B.sport,th(),cfg());
const exs=()=>B.rows.filter(r=>r.txt==null),strLen=()=>K.strSec(B.rows,r=>C.defRest(C.exById(r.ex)||{g:'s'}));
const autoN=()=>B.sport==='str'?'Styrke':K.hasSteps(B.items)?K.autoName(B.items,B.sport,th(),cfg()):K.SPORT[B.sport].n;
const autoT=()=>B.sport!=='str'&&K.hasSteps(B.items)?K.tagOf(meas().z):null;
const tagNow=()=>B.tagOwn?B.tag:autoT();
const nameNow=()=>B.named&&B.name.trim()?K.tidy(B.name,B.e.name):autoN();
const lenNow=()=>B.sport==='str'?(B.secOwn?B.sec:strLen()):K.hasSteps(B.items)?meas().sec:B.sec;
/* steget på en plass: 'i' er rad i, 'i.j' er steg j i en gjentakelse */
const at=p=>{const [i,j]=String(p).split('.').map(Number),x=B.items[i];return x&&!isNaN(j)?x.steps&&x.steps[j]:x};
const edited=()=>{B.txt=null;B.odd=[]};                // radene er endret, så teksten skrives på nytt
const poke=s=>{K.touch(s);edited()};
/* oppføringen som skal lagres. Tid, distanse og belastning røres ikke når innholdet er det samme */
function result(){
  const e=B.e,d=desc(),same=d===(e.desc||'')&&!B.o.fresh,o={type:B.type,name:nameNow(),desc:d,tags:tagNow()===K.evTag(e)?e.tags||[]:K.withTag(e.tags,tagNow()),indoor:B.indoor,carbs:B.carbs||null,...(B.date&&(B.o.fresh||B.date!==e.date)?K.moveTo(e,B.date):{})};
  if(B.sport==='str'||!K.hasSteps(B.items))return {...o,sec:same&&!B.secOwn&&B.sec===(e.sec||0)?B.sec:lenNow(),dist:B.sport==='str'?0:B.dist,load:same||B.sport==='str'||!K.hasSteps(K.parse(e.desc||'').items)?e.load??null:null};     // belastning satt for hånd blir stående
  if(same)return {...o,sec:e.sec,dist:e.dist,load:e.load,target:e.target};
  const s=K.session(B.items,B.sport,{th:th(),cfg:cfg(),pool:B.pool},{type:B.type}),main={p:'POWER',h:'HR',s:'PACE'}[K.MAIN[B.sport]];
  return {...o,sec:s.sec,dist:s.dist,load:s.load,target:!B.o.fresh&&(e.target||'AUTO')==='AUTO'&&s.target===main?'AUTO':s.target};
}

/* ---------- skjermen ---------- */
const PAL={ride:[['w','Oppvarming'],['i','Intervaller'],['e','Jevn'],['d','Drag'],['r','Pause'],['c','Nedkjøling']],run:[['w','Oppvarming'],['i','Intervaller'],['e','Jevn'],['d','Drag'],['r','Pause'],['c','Nedjogg']],
  swim:[['w','Innsvømming'],['i','Serie'],['e','Sammenhengende'],['r','Hvile'],['c','Utsvømming']],other:[['e','Jevn'],['r','Pause']]};
const EKS={ride:'15 min I1, 4 x 8 min I3 p 2 min, 10 min I1',run:'15 min rolig, 6 x 1000 m 4:20 p 1 min, 10 min rolig',swim:'400 m rolig, 10 x 100 m I3 p 20 s, 200 m rolig',other:'30 min I2'};
const paint=()=>{if(!B)return;put(H,html());grips()};
function html(){
  const str=B.sport==='str',e=B.e,has=K.hasSteps(B.items);
  return `<div class="ob"><div class="obhd"><button class="lnk" data-a="cancel">Avbryt</button><span class="obt">${esc(B.o.title||(B.o.fresh?'Ny ':'Endre ')+NAVN[B.sport])}</span><button class="lnk obu" data-a="undo" aria-label="Angre"${B.undo.length?'':' disabled'}>${I.undo}</button><button class="btn" data-a="save">${B.o.fresh?'Legg til':'Ferdig'}</button></div>
  <div class="obn s-${B.sport}"><span class="sp">${SI(B.sport)}</span><input data-f="name" value="${esc(B.named?B.name:nameNow())}" aria-label="Navn på økta" autocomplete="off" enterkeyhint="done"></div>
  <div class="obgrid"><div class="obm" data-keyed>${[['sum',sums()],...(str?[['str',strHtml()]]:[['g',has?graph():''],['q',has&&B.asText?'':quickHtml(has)],[B.asText?'x':'l',B.asText?textHtml():stepList()]])].filter(x=>x[1]).map(([k,h])=>`<div class="obk" data-k="${k}">${h}</div>`).join('')}</div><div class="obs">${side()}</div></div></div>`;
}
function sums(){
  const str=B.sport==='str',has=K.hasSteps(B.items),M=has?meas():null,tl=(v,t)=>`<div><b>${v}</b><span>${t}</span></div>`,sec=lenNow();
  if(str){const X=exs();return !X.length?'':`<div class="sums">${tl(X.length,X.length===1?'øvelse':'øvelser')}${tl(X.reduce((a,x)=>a+(+x.sets||0),0),'sett')}${tl('≈ '+K.hm(sec),'varighet')}</div>`}
  if(!has)return B.o.fresh&&!B.items.length&&!B.asText&&!(B.txt||'').trim()?'':`<div class="card2 obfree"><div class="fr"><span>Varighet</span>${stp('sec',K.hm(B.sec),'Varighet')}</div>${B.sport==='ride'?'':`<div class="fr"><span>Distanse</span>${stp('dist',B.dist?K.kmTxt(B.dist,B.sport):'–','Distanse')}</div>`}</div>`;
  const dist=B.sport==='swim'||B.sport==='run';
  return `<div class="sums">${B.sport==='swim'?tl(K.kmTxt(K.round(M.m,25),'swim'),'distanse')+tl('≈ '+K.hm(K.round(sec,60)),'tid'):tl((M.est?'≈ ':'')+K.hm(sec),'tid')+(dist?tl('≈ '+K.nf(M.m/1000,1)+' km','distanse'):'')}${tl('≈ '+M.load,'belastning')}${tagNow()?tl(U.tagI(tagNow()),tagNow()):''}</div>`;
}
/* grafen: trykk på en blokk for å velge den. Den valgte kan dras i kanten (tid) og i toppen (innsats) */
function graph(){
  const {L,T}=U.shape(B.items,B.sport,th(),cfg()),M=meas(),R=U.RNG[B.sport]||U.RNG.ride,line=p=>(1-U.yOf(B.sport,p))*100,Z=M.z,tot=Z.reduce((a,b)=>a+b,0)||1;
  const gap=[300,600,900,1800,3600,7200].find(g=>T/g<=6.5)||14400,tk=[];for(let t=gap;t<T*(innerWidth<560?.84:.94);t+=gap)tk.push(`<span style="left:${(t/T*100).toFixed(2)}%">${Math.round(t/60)}</span>`);
  const on=q=>B.sel!=null&&(String(q.i)===String(B.sel)||q.i+'.'+q.j===String(B.sel));
  return `<div class="card2 obg"><div class="gr"><svg viewBox="0 0 1000 200" preserveAspectRatio="none" role="img" aria-label="Økta som graf, ${K.hm(T)}">${L.map(q=>`<polygon class="z${q.z}${B.sel!=null&&!on(q)?' dim':''}" data-p="${q.i}${q.j>=0?'.'+q.j:''}" points="${U.poly(q,200,4)}"><title>${esc(U.rowTxt(q.s,B.sport,th(),cfg()).filter(Boolean).join(', '))}</title></polygon>`).join('')}</svg>
  <i class="thr" style="top:${line(100).toFixed(1)}%"><em>${B.sport==='ride'?'FTP':B.sport==='swim'?'CSS':'terskel'}</em></i><button class="gx" tabindex="-1" aria-hidden="true" hidden></button><button class="gy" tabindex="-1" aria-hidden="true" hidden></button></div>
  <div class="gt"><span style="left:0">0</span>${tk.join('')}<span class="e">${Math.round(T/60)} min</span></div>
  <div class="zb">${Z.map((s,i)=>s?`<i class="z${i+1}" style="flex:${(s/tot).toFixed(4)}"></i>`:'').join('')}</div><div class="zl">${Z.map((s,i)=>s?`<span><i class="z${i+1}"></i>I${i+1} <b>${K.hm(K.round(s,s<600?10:60))}</b></span>`:'').join('')}</div></div>`;
}
/* håndtakene plasseres etter at grafen er tegnet */
function grips(){
  const g=H.querySelector('.gr');if(!g)return;const gx=g.querySelector('.gx'),gy=g.querySelector('.gy'),s=B.sel!=null&&stepOf(B.sel);gx.hidden=gy.hidden=true;if(!s||B.asText)return;
  const {L}=U.shape(B.items,B.sport,th(),cfg()),p=pathOf(B.sel),q=L.find(q=>q.i+(q.j>=0?'.'+q.j:'')===p);if(!q)return;
  gx.hidden=false;gx.dataset.g=p;gx.style.left=((q.x+q.w)*100).toFixed(2)+'%';gx.style.top=((1-q.b/2)*100).toFixed(1)+'%';
  if(s.t&&s.t.u!=='z'&&s.t.u!=='mmp'){gy.hidden=false;gy.dataset.g=p;gy.style.left=((q.x+q.w/2)*100).toFixed(2)+'%';gy.style.top=((1-Math.max(q.a,q.b))*100).toFixed(1)+'%'}
}
/* valget peker på en rad. For en gjentakelse er det draget som kan dras i grafen */
const pathOf=p=>{const x=B.items[+String(p).split('.')[0]];if(!x)return null;if(x.k!=='r'||String(p).includes('.'))return String(p);const j=x.steps.findIndex(s=>s.kind!=='r');return p+'.'+Math.max(0,j)};
const stepOf=p=>{const s=at(pathOf(p));return s&&s.k==='s'?s:null};

function quickHtml(has){
  const q=B.q.trim(),r=q?K.quick(q,B.sport,th(),cfg()):null,ok=r&&r.items.length;
  return `<div class="card2 obq"><label for="obQ">Skriv økta kjapt</label><div class="qi"><input id="obQ" data-f="q" value="${esc(B.q)}" placeholder="${EKS[B.sport]||EKS.other}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"><button class="btn sec" data-a="quick"${ok?'':' disabled'}>${has?'Legg til':'Bruk'}</button></div>
  ${r?`<p class="hint">${ok?esc(U.wordList(r.items,B.sport,th(),cfg()).map(x=>x[0]+(x[1]?' ('+x[1]+')':'')).join(', ')):''}${r.bad.length?` <em>Forstår ikke: ${esc(r.bad.join(', '))}</em>`:''}</p>`:''}
  ${!has&&!q&&(B.o.ideas||[]).length?`<div class="idea"><span>Eller start med</span>${B.o.ideas.map((x,i)=>`<button data-a="idea:${i}">${x.fav?I.starOn:''}${esc(x.name)}</button>`).join('')}</div>`:''}</div>`;
}
function stepList(){
  const rows=B.items.map((x,i)=>row(x,i)).join('');
  return `<div class="stl">${rows}</div><div class="pal" role="group" aria-label="Legg til">${(PAL[B.sport]||PAL.other).map(([k,t])=>`<button data-a="add:${k}">${I.plus}${t}</button>`).join('')}</div>${css()||B.sport!=='swim'?'':`<p class="hint warn">${I.warn}Legg inn CSS under Soner, så får du farten med på klokka.</p>`}`;
}
const isSel=i=>B.sel!=null&&+String(B.sel).split('.')[0]===i;
function row(x,i){
  const on=isSel(i),n=B.items.length;
  if(x.k==='t'){
    if(/^hoveddel$/i.test(x.txt))return `<div class="st lbl" data-i="${i}"><span>Hoveddel</span></div>`;
    return `<div class="st tx" data-i="${i}"><textarea data-f="t:${i}" rows="${Math.min(6,x.txt.split('\n').length)}" aria-label="Tekst i økta">${esc(x.txt)}</textarea><button class="rb" data-a="del:${i}" aria-label="Fjern teksten">${I.x}</button></div>`;
  }
  const [a,b]=U.rowTxt(x,B.sport,th(),cfg()),z=x.k==='r'?Math.max(...x.steps.map(s=>U.zone(s,B.sport,th(),cfg()))):U.zone(x,B.sport,th(),cfg());
  const sum=x.k==='r'?x.steps.reduce((t,s)=>t+U.secOf(s,B.sport,th(),cfg()),0)*x.n:U.secOf(x,B.sport,th(),cfg()),m=x.k==='r'&&x.steps.some(s=>s.m)?x.steps.reduce((t,s)=>t+(s.m||0),0)*x.n:0;
  return `<div class="st${on?' on':''}" data-i="${i}"><div class="sth"><button class="grip" data-grip="${i}" tabindex="-1" aria-hidden="true">${I.grip}</button><button class="stb" data-a="sel:${i}" aria-expanded="${on}"><i class="z${z}"></i><span><b>${esc(cap(a))}</b>${b?`<small>${esc(b)}</small>`:''}</span><em>${m?K.kmTxt(m,B.sport):x.k==='r'?K.hm(K.round(sum,sum<600?5:60)):''}</em></button></div>
  ${on?`<div class="ste">${x.k==='r'?repEd(x,i):stepEd(x,String(i))}<div class="stf"><button data-a="up:${i}"${i?'':' disabled'} aria-label="Flytt opp">${I.up}</button><button data-a="down:${i}"${i<n-1?'':' disabled'} aria-label="Flytt ned">${I.down}</button><button data-a="dup:${i}">Dupliser</button><button class="red" data-a="del:${i}">Fjern</button></div></div>`:''}</div>`;
}
/* tallfelt med minus og pluss. Tallet kan også skrives rett inn */
const stp=(f,v,label,o={})=>`<div class="stp3${o.w?' '+o.w:''}"><button data-a="dec:${f}" data-rep aria-label="${label}: ${o.less||'mindre'}">${I.minus}</button><input data-f="${f}" value="${esc(v)}" aria-label="${label}" autocomplete="off" inputmode="${o.im||'text'}" enterkeyhint="done"><button data-a="inc:${f}" data-rep aria-label="${label}: ${o.more||'mer'}">${I.plus}</button></div>`;
const lenTxt=s=>s.m!=null?(s.m>=1000&&B.sport!=='swim'?K.nf(s.m/1000,2)+' km':K.nf(s.m)+' m'):s.sec<60?s.sec+' s':K.mmss(s.sec);
const TG={ride:[['p%','% av FTP'],['pabs','Watt'],['h%','% av terskelpuls'],['habs','Puls']],run:[['s%','% av terskelfart'],['sabs','Fart per km'],['h%','% av terskelpuls'],['habs','Puls'],['p%','% av løps-FTP'],['pabs','Watt']],swim:[['s%','% av CSS'],['sabs','Fart per 100 m'],['h%','% av terskelpuls']]};
const OTHER={'hmax':'% av makspuls','pz':'Sone (watt) på intervals.icu','hz':'Sone (puls) på intervals.icu','sz':'Sone (fart) på intervals.icu','pmmp':'% av beste innsats'};
const vTxt=(t,v)=>t.u==='abs'&&t.m==='s'?K.mmss(v):K.nf(v);
function stepEd(s,p,inRep){
  const sw=B.sport==='swim',run=B.sport==='run',t=s.t,z=U.zone(s,B.sport,th(),cfg()),rest=s.kind==='r'&&!t,key=t?t.m+(t.u):'',opts=[...(TG[B.sport]||TG.ride)];if(key&&!opts.some(o=>o[0]===key))opts.unshift([key,OTHER[key]||'Annet mål']);
  const live=t?K.live({...t,ramp:s.ramp},B.sport,th()):'',brief=s.kind==='r'&&!B.more,lv=[z?`I${z} ${K.INAME[z-1].toLowerCase()}`:'',live&&t.u!=='abs'?`<b>${live}</b>`:''].filter(Boolean).join(' · ');
  return `<div class="se"><div class="fr"><span>${sw&&s.kind!=='r'||run||s.m!=null?seg('dist:'+p,[['0','Tid'],['1','Distanse']],s.m!=null?1:0,'Tid eller distanse'):rest&&!inRep?(sw?'Hvile':'Pause'):'Lengde'}</span>${stp('len:'+p,lenTxt(s),'Lengde')}</div>
 ${rest?'':brief?`<p class="live">${lv}</p>`:`<div class="fr zc" role="group" aria-label="Sone">${[1,2,3,4,5].map(k=>`<button data-a="z:${p}:${k}" class="z${k}${t&&k===z?' act':''}" aria-pressed="${!!t&&k===z}" title="${K.INAME[k-1]}">I${k}</button>`).join('')}</div>
  <div class="fr"><span>${s.ramp?'Fra–til':'Mål'}</span>${t?`<div class="stp3 rng"><button data-a="aim:${p}:-1" data-rep aria-label="Lettere">${I.minus}</button><input data-f="a:${p}" value="${vTxt(t,t.a)}" inputmode="${t.u==='abs'&&t.m==='s'?'text':'numeric'}" aria-label="Mål fra" autocomplete="off"><u>–</u><input data-f="b:${p}" value="${vTxt(t,t.b)}" inputmode="${t.u==='abs'&&t.m==='s'?'text':'numeric'}" aria-label="Mål til" autocomplete="off"><button data-a="aim:${p}:1" data-rep aria-label="Hardere">${I.plus}</button></div>`:'<em class="nog">Uten mål</em>'}</div>
  <div class="fr lv"><p class="live">${lv}</p><select data-f="tg:${p}" aria-label="Måltype">${opts.map(([k,n])=>`<option value="${k}"${k===key?' selected':''}>${n}</option>`).join('')}<option value=""${t?'':' selected'}>Uten mål</option></select></div>`}
  ${brief&&(!s.txt||/^(hvile|pause)$/i.test(s.txt))&&!(document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.f==='cue:'+p)?'':`<div class="fr cue"><span>Tekst</span><input data-f="cue:${p}" value="${esc(s.txt)}" placeholder="Vises på klokka" autocomplete="off" aria-label="Tekst på klokka" enterkeyhint="done"></div>`}
  ${sw&&s.kind!=='r'?`<div class="chips">${['Crawl','Rygg','Bryst','Bein','Pull','Padler','Teknikk'].map(c=>`<button data-a="cue:${p}:${c}"${new RegExp('(^| )'+c+'( |$)','i').test(s.txt)?' class="act"':''}>${c}</button>`).join('')}</div>`:''}
  ${B.more?`<div class="fr"><span>Slag</span>${seg('kind:'+p,[['','Vanlig'],['w',cap(U.kindTxt('w',B.sport))],['r',cap(U.kindTxt('r',B.sport))],['c',cap(U.kindTxt('c',B.sport))]],s.kind||'','Slag')}</div>
  ${sw?'':`<div class="fr"><span>${run?'Stegfrekvens':'Kadens'}</span><input class="cad" data-f="cad:${p}" value="${s.cad?s.cad[0]===s.cad[1]?s.cad[0]:s.cad.join('–'):''}" placeholder="${run?'170–180':'85–95'}" autocomplete="off" aria-label="${run?'Steg i minuttet':'Kadens, omdreininger i minuttet'}"><small>${run?'steg/min':'rpm'}</small></div>${t&&t.u!=='mmp'?`<label class="fr chk"><span>Rampe: øk eller senk jevnt gjennom steget</span><input type="checkbox" class="sw" data-f="ramp:${p}"${s.ramp?' checked':''}></label>`:''}`}`:''}
  ${inRep?'':`<button class="lnk mr" data-a="more">${B.more?'Færre valg':'Flere valg'}</button>`}</div>`;
}
function repEd(x,i){
  return `<div class="fr"><span>Antall</span>${stp('n:'+i,x.n,'Antall ganger',{im:'numeric'})}</div>
  ${x.steps.map((s,j)=>`<div class="sub"><div class="subh"><i class="z${U.zone(s,B.sport,th(),cfg())}"></i><b>${s.kind==='r'?cap(U.kindTxt('r',B.sport)):x.steps.filter(q=>q.kind!=='r').length>1?'Drag '+(x.steps.slice(0,j+1).filter(q=>q.kind!=='r').length):'Drag'}</b>${x.steps.length>1?`<button data-a="del:${i}.${j}" aria-label="Fjern steget">${I.x}</button>`:''}</div>${stepEd(s,i+'.'+j,true)}</div>`).join('')}
  <div class="pal sm"><button data-a="sub:${i}:d">${I.plus}Drag</button><button data-a="sub:${i}:r">${I.plus}${cap(U.kindTxt('r',B.sport))}</button><button data-a="more">${B.more?'Færre valg':'Flere valg'}</button></div>`;
}
function textHtml(){
  return `<div class="card2 obx"><p class="hint warn"${B.warn?'':' hidden'}>${I.warn}${esc(B.warn||'')}</p><textarea data-f="text" rows="14" spellcheck="false" autocapitalize="off" aria-label="Økta som tekst">${esc(desc())}</textarea>
  ${B.odd.length?`<p class="hint warn">${I.warn}Leses ikke som steg: ${esc(B.odd.slice(0,3).join(' / '))}</p>`:''}<p class="hint">Ett steg per linje: <code>- 8m 95%</code>${B.sport==='swim'?', <code>- 100mtr 97% Pace</code>':B.sport==='run'?', <code>- 1km 4:20/km Pace</code>':''}. <code>4x</code> på linja over gjentar stegene.</p></div>`;
}
function side(){
  const str=B.sport==='str',has=K.hasSteps(B.items),sec=lenNow(),t=tagNow(),long=!str&&B.sport!=='swim'&&(sec>=5400||B.carbs);
  return `<div class="card2">
  ${B.date?`<label class="fr"><span>Dato</span><input type="date" data-f="date" value="${B.date}"></label>`:''}
  ${B.sport==='swim'?`<div class="fr"><span>Basseng</span>${seg('pool',[['25','25 m'],['50','50 m'],...(B.pool!==25&&B.pool!==50?[[B.pool,B.pool+(B.poolY?' y':' m')]]:[])],B.pool,'Bassenglengde')}</div>`:''}
  ${B.sport==='ride'||B.sport==='run'?`<label class="fr chk"><span>${B.sport==='ride'?'Inne på rulla':'Inne på mølla'}</span><input type="checkbox" class="sw" data-f="indoor"${B.indoor?' checked':''}></label>`:''}
  <div class="fr"><span>Merke</span>${seg('tag',K.TAGS.map(x=>[x,cap(x)]),t||'','Merke')}</div>
  <p class="hint">${B.tagOwn?(t?'Du har valgt merket selv.'+(autoT()&&autoT()!==t?` <button class="lnk" data-a="tag:auto">Bruk forslaget: ${autoT()}</button>`:''):'Ikke merket.'+(autoT()?` <button class="lnk" data-a="tag:auto">Bruk forslaget: ${autoT()}</button>`:'')):has?'Foreslått ut fra tiden i hver sone.':str?'Merk økta, så kommer den med i statistikken. Styrke er ikke med i belastningen.':'Merket foreslås når økta har steg.'}</p>
  ${str?`<div class="fr"><span>Varighet</span>${stp('sec',sec?K.hm(sec):'–','Varighet')}</div>${B.secOwn&&exs().length&&B.sec!==strLen()?`<p class="hint">Du har satt varigheten selv. <button class="lnk" data-a="sec:auto">Bruk forslaget: ${K.hm(strLen())}</button></p>`:''}`:''}
  ${long?`<div class="fr"><span>Karbohydrat</span>${stp('carbs',(B.carbs||0)+' g/t','Karbohydrat i timen')}</div><p class="hint">Over 90 minutter: 30–60 g i timen. Over to og en halv time: opp mot 90 g.</p>`:''}
  </div>
  ${str||B.asText?'':`<div class="card2"><label class="nt"><span>Notat</span><textarea data-f="note" rows="3" placeholder="Hva er målet med økta?">${esc(B.note)}</textarea></label></div>`}
  <div class="obx2">${str?B.o.lib?`<button class="lnk" data-a="lib"${exs().length?'':' disabled'}>Lagre som mal</button>`:'':`<button class="lnk" data-a="astext">${B.asText?'Vis som steg':'Vis som tekst'}</button>${B.o.lib?`<button class="lnk" data-a="lib"${has?'':' disabled'}>Lagre i biblioteket</button>`:''}`}</div>`;
}

/* ---------- styrke ---------- */
function strHtml(){
  const X=exs(),load=FG.cover(X.map(x=>({e:C.exById(x.ex)||{id:x.ex},sets:+x.sets||0})),C.muOf),miss=['rygg','bryst','skulder','forlar','baklar','sete','legg','mage'].filter(k=>!(load[k]>=1)),T=C.tpls();
  return `<div class="card2 obf">${FG.html({load})}<p class="fgt"><span><i class="l3"></i>2 sett eller mer</span><span><i class="l2"></i>1 sett</span><span><i class="l1"></i>Hjelper til</span></p>
  <p class="hint c">${X.length?(miss.length?'Ikke trent direkte: '+miss.map(k=>FG.MUS[k].toLowerCase()).join(', ')+'. Trykk på figuren for øvelser.':'Hele kroppen er med.'):'Trykk på en muskel, så får du øvelsene som trener den.'}</p></div>
  <div class="stl">${B.rows.map((r,i)=>r.txt!=null?`<div class="st tx" data-i="${i}"><textarea data-f="rt:${i}" rows="1" aria-label="Tekst i økta">${esc(r.txt)}</textarea><button class="rb" data-a="rdel:${i}" aria-label="Fjern teksten">${I.x}</button></div>${likn(r.txt)?`<p class="hint warn">${I.warn}Tråkk kjenner ikke øvelsen, så linja blir stående som tekst. Bruk «+ Øvelse» for å legge den til.</p>`:''}`:exRow(r,i)).join('')}</div>
  ${X.some(r=>r.kg==null&&(C.exById(r.ex)||{}).k==='w')?'<p class="hint">Lar du kg stå tomt, foreslår Tråkk vekta ut fra forrige gang.</p>':''}
  <div class="pal"><button data-a="exadd">${I.plus}Øvelse</button><button data-a="rtxt">${I.plus}Tekst</button>${T.map((t,i)=>`<button data-a="tpl:${i}">${I.plus}${esc(t.name)}</button>`).join('')}</div>`;
}
/* en linje med sett og reps, der øvelsen ikke finnes */
const likn=t=>/[a-zæøå]{3}/i.test(t)&&/\d\s*(?:[x×*]\s*\d|sett\b)/i.test(t)&&!t.split('\n').some(l=>readEx(l));
function exRow(r,i){
  const e=C.exById(r.ex)||{},L=C.lastFor(r.ex),n=B.rows.length,f=(k,t,v,ph,im='numeric')=>`<label>${t}<input data-f="x:${i}:${k}" value="${v??''}" placeholder="${ph??''}" inputmode="${im}" autocomplete="off"></label>`,tip=r.tail?r.tail.replace(/^\(([^()]*)\)$/,'$1'):'';
  return `<div class="st exr" data-i="${i}"><div class="exh"><button class="grip" data-grip="${i}" tabindex="-1" aria-hidden="true">${I.grip}</button><span><b>${esc(r.n)}${r.sd?' <small class="ps">per side</small>':''}</b>${L&&L.sets?`<small>Sist ${esc(C.setsTxt(L,L.sets.filter(s=>!s.w)))}</small>`:''}</span><button class="rb" data-a="rup:${i}"${i?'':' disabled'} aria-label="Flytt opp">${I.up}</button><button class="rb" data-a="rdown:${i}"${i<n-1?'':' disabled'} aria-label="Flytt ned">${I.down}</button><button class="rb" data-a="rdel:${i}" aria-label="Fjern ${esc(r.n)}">${I.x}</button></div>
  <div class="exv">${f('sets','Sett',r.sets)}${f('v',r.time?'Sekunder':'Reps',r.v)}${f('kg',e.as?'Avlastning':'Kg',r.kg!=null?K.nf(r.kg,2):'','–','decimal')}${f('rest','Pause (s)',r.rest,C.defRest(e.g?e:{g:'s'}))}${tip?`<label class="tpl">Merknad<input data-f="x:${i}:tail" value="${esc(tip)}" autocomplete="off"></label>`:''}</div></div>`;
}

/* ---------- endringer ---------- */
const lenStep=(s,d)=>{const v=s-(d<0?1:0);return v<60?5:v<180?15:v<600?30:v<1800?60:300};
const mStep=(m,d)=>{const v=m-(d<0?1:0);return B.sport==='swim'?(v<200?B.pool:v<1000?Math.max(50,B.pool):100):v<1000?100:v<5000?500:1000};
/* «8», «8:30», «90 s», «1 t 20 min», «400 m», «2 km» */
function readLen(t,dist){
  t=String(t).trim().toLowerCase().replace(/[\u00a0\s]+/g,' ').replace(',','.');let m;
  if(m=t.match(/^(\d+(?:\.\d+)?|\d{1,3}(?: \d{3})+) ?(km|m|meter)$/))return {m:Math.round(+m[1].replace(/ /g,'')*(m[2]==='km'?1000:1))};
  if(dist&&(m=t.match(/^\d+(?:\.\d+)?$/)))return {m:Math.round(+t*(B.sport==='run'&&+t<50?1000:1))};
  if(m=t.match(/^(\d+):(\d\d):(\d\d)$/))return {sec:+m[1]*3600+ +m[2]*60+ +m[3]};
  if(m=t.match(/^(\d+)[:.](\d\d)$/))return {sec:+m[1]*60+ +m[2]};
  if(/^\d+(?:\.\d+)?$/.test(t))return {sec:Math.round(+t*60)};
  m=t.match(/^(?:(\d+(?:\.\d+)?) ?(?:t|h|time|timer))? ?(?:(\d+(?:\.\d+)?) ?(?:m|min|minutter))? ?(?:(\d+) ?(?:s|sek|sekunder))?$/);
  return m&&(m[1]||m[2]||m[3])?{sec:Math.round((+m[1]||0)*3600+(+m[2]||0)*60+(+m[3]||0))}:null;
}
const setLen=(s,v)=>{if(v.m!=null){s.m=K.clamp(v.m,10,400000);s.sec=null}else{s.sec=K.clamp(v.sec,5,86400);s.m=null}poke(s)};
/* samme innsats i en annen måleenhet. null når terskelen mangler */
function convert(t,key){
  const m=key[0],u=key.slice(1),T=th()[B.sport]||{},z=t?K.zoneOf(B.sport,t.m,avg(K.pct(t,B.sport,th())||[70,70]),cfg()):2;
  const p=t&&t.m===m&&K.pct(t,B.sport,th())||K.aim(B.sport,m,z,cfg());
  if(u==='%')return {m,u,a:Math.round(p[0]),b:Math.round(p[1])};
  if(m==='s'){if(!T.s)return null;const d=B.sport==='swim'?100:1000,f=x=>Math.round(d/(T.s*x/100));return {m,u:'abs',a:f(p[0]),b:f(p[1]),per:B.sport==='swim'?'100m':'km'}}
  const r=m==='p'?T.p:T.h;return r?{m,u:'abs',a:Math.round(p[0]*r/100),b:Math.round(p[1]*r/100)}:null;
}
const avg=p=>(p[0]+p[1])/2;
function shiftAim(s,d){
  const t=s.t;if(!t)return;
  if(t.u==='abs'&&t.m==='s'){const k=B.sport==='swim'?1:5;t.a=K.clamp(t.a-d*k,30,1200);t.b=K.clamp(t.b-d*k,30,1200)}
  else if(t.u==='z'){t.a=K.clamp(t.a+d,1,7);t.b=K.clamp(t.b+d,1,7)}
  else{const k=t.u==='abs'&&t.m==='p'?5:1,lo=t.u==='abs'?30:20,hi=t.u==='abs'?2000:300;if(t.a+d*k<lo||t.b+d*k<lo||t.a+d*k>hi||t.b+d*k>hi)return;t.a+=d*k;t.b+=d*k}
  poke(s);
}
function make(k){
  const f=K.mk(B.sport,cfg()),sw=B.sport==='swim',run=B.sport==='run';
  return k==='w'?(sw?f.swim(400,1,{kind:'w'}):f.warm(900)):k==='c'?(sw?f.swim(200,1,{kind:'c'}):f.cool(600)):k==='i'?(sw?f.laps(8,100,20,3):run?f.rep(5,240,90,3):f.rep(4,480,120,3)):k==='e'?(sw?f.swim(400,2):f.even(1200,2)):k==='d'?f.even(300,4):f.rest(sw?60:180);
}
/* nytt steg havner etter det valgte, ellers sist, men før nedtrappingen */
function place(x,k){
  const L=B.items;let i;
  if(k==='w')i=0;else if(k==='c')i=L.length;else if(B.sel!=null)i=+String(B.sel).split('.')[0]+1;else{i=L.length;while(i>0&&L[i-1].k==='s'&&L[i-1].kind==='c')i--}
  L.splice(i,0,...[].concat(x));B.sel=String(i);edited();
}
const swap=(L,i,d)=>{const j=i+d;if(j<0||j>=L.length)return i;[L[i],L[j]]=[L[j],L[i]];return j};
/* «Hoveddel» i teksten kommer av seg selv. Når radene flyttes, tas den bort, så den ikke havner feil */
const noMain=()=>{const s=B.sel!=null&&B.items[+String(B.sel).split('.')[0]];B.items=B.items.filter(x=>!(x.k==='t'&&/^hoveddel$/i.test(x.txt)));if(s)B.sel=String(B.items.indexOf(s))};
function moveRow(i,d){const x=B.items[i];noMain();const at=B.items.indexOf(x),j=swap(B.items,at,d);B.sel=String(j);edited()}
function pick(mu){
  C.pickEx(e=>{mark();B.rows.push({ex:e.id,n:e.n,sets:3,v:C.tgV(C.defTg(e)),time:e.k==='t',sd:e.sd,kg:null,rest:null,g:e.g});C.xsClose();paint();
    const r=H.querySelector('.exr:last-child')||[...H.querySelectorAll('.exr')].pop();if(r)r.scrollIntoView({block:'center',behavior:'smooth'})},'Legg til øvelse',null,exs().map(x=>({e:C.exById(x.ex)||{id:x.ex},sets:+x.sets||0})),mu||null);
}

/* ---------- hendelser ---------- */
function onClick(e){
  if(!B)return;
  if(B.sport==='str'&&e.target.closest('.figs')){const k=FG.hit(e);if(k)pick(k);return}
  const g=e.target.closest('[data-p]');if(g){B.sel=String(B.sel)===g.dataset.p.split('.')[0]?null:g.dataset.p.split('.')[0];paint();return}
  const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const [a,p,v]=b.dataset.a.split(':');
  if(a==='cancel')return leave(B.o.cancel);
  if(a==='undo')return undo();
  if(a==='save')return save();
  if(a==='more'){B.more=!B.more;return paint()}
  if(a==='sel'){B.sel=isSel(+p)?null:p;return paint()}
  if(a==='astext'){B.asText=!B.asText;B.warn='';B.sel=null;return paint()}
  if(a==='lib')return quickIn()&&B.o.lib(result());
  if(a==='exadd')return pick(null);
  if(a==='quick')return useQuick();
  mark(['inc','dec','aim'].includes(a)?b.dataset.a:'');
  if(a==='sec'){B.secOwn=false;B.sec=strLen();return paint()}
  if(a==='idea'){const x=B.o.ideas[+p];read(x.desc);B.txt=x.desc;B.sel=null;if(x.name!==autoN()){B.name=x.name;B.named=true}
    if(x.carbs)B.carbs=x.carbs;if(x.indoor)B.indoor=true;const tg=(x.tags||[]).find(t=>K.TAGS.includes(t));if(tg&&tg!==tagNow()){B.tag=tg;B.tagOwn=true}}
  else if(a==='add'){noMain();place(make(p),p)}
  else if(a==='sub'){const x=B.items[+p],w=[...x.steps].reverse().find(s=>s.kind!=='r');x.steps.push(v==='r'?K.mk(B.sport,cfg()).rest(B.sport==='swim'?20:60):w?K.touch({...JSON.parse(JSON.stringify(w)),txt:''}):B.sport==='swim'?K.mk(B.sport,cfg()).swim(100,3):make('d'));edited()}
  else if(a==='del'){const [i,j]=p.split('.').map(Number);if(isNaN(j)){B.items.splice(i,1);B.sel=null}else{const x=B.items[i];x.steps.splice(j,1);if(!x.steps.length){B.items.splice(i,1);B.sel=null}}edited()}
  else if(a==='dup'){const x=JSON.parse(JSON.stringify(B.items[+p]));B.items.splice(+p+1,0,x);B.sel=String(+p+1);edited()}
  else if(a==='up'||a==='down')moveRow(+p,a==='up'?-1:1);
  else if(a==='z'){const s=at(p),m=s.t&&s.t.m!=='z'?s.t.m:K.MAIN[B.sport]||'p',[x,y]=K.aim(B.sport,m,+v,cfg());s.t={m,u:'%',a:x,b:y};delete s.free;delete s.ramp;if(s.kind==='r'&&+v>1)s.kind='';poke(s)}
  else if(a==='aim')shiftAim(at(p),+v);
  else if(a==='dist'){const s=at(p),sp=K.speed(s,B.sport,th(),cfg());if(v==='1'&&s.m==null)setLen(s,{m:Math.max(B.sport==='swim'?B.pool:100,K.round(s.sec*sp,B.sport==='swim'?B.pool:100))});else if(v==='0'&&s.m!=null)setLen(s,{sec:Math.max(15,K.round(s.m/sp,s.m/sp<300?5:60))})}
  else if(a==='kind'){const s=at(p);s.kind=v;delete s.int;if(v!=='r'&&!s.t&&B.sport==='swim'){const [x,y]=K.aim('swim','s',2,cfg());s.t={m:'s',u:'%',a:x,b:y};s.txt=/^hvile$/i.test(s.txt)?'':s.txt}poke(s)}
  else if(a==='cue'){const s=at(p),L=s.txt.split(' ').filter(Boolean),i=L.findIndex(w=>w.toLowerCase()===v.toLowerCase());if(i>=0)L.splice(i,1);else L.push(v);s.txt=L.join(' ');poke(s)}
  else if(a==='pool'){B.pool=+p;B.poolY=false;if(B.asText&&B.txt!=null){const l='Pool length: '+p+'m',r=/^[ \t]*pool length:.*$/im;read(B.txt=r.test(B.txt)?B.txt.replace(r,l):l+'\n'+B.txt)}else edited()}
  else if(a==='tag'){if(p==='auto')B.tagOwn=false;else if(tagNow()===p&&B.tagOwn)B.tag=null;else{B.tag=p;B.tagOwn=p!==autoT()}}
  else if(a==='inc'||a==='dec')nudge(p,v,a==='inc'?1:-1);
  else if(a==='rup'||a==='rdown')swap(B.rows,+p,a==='rup'?-1:1);
  else if(a==='rdel')B.rows.splice(+p,1);
  else if(a==='rtxt')B.rows.push({txt:''});
  else if(a==='tpl'){const t=C.tpls()[+p];if(t.note)B.rows.push({txt:t.note});for(const x of t.items){const e=C.exOfItem(x),s=!e.sd&&C.perSide(x);if(x.over)B.rows.push({txt:x.over});B.rows.push({ex:e.id,n:e.n,sets:x.sets,v:x.v,time:e.k==='t',sd:e.sd||s,kg:x.kg?Math.abs(x.kg):null,rest:x.rest===C.defRest(e)?null:x.rest,g:e.g,...(x.tip?{tail:s?x.tip:'('+x.tip+')'}:{})})}if(t.etter)B.rows.push({txt:t.etter});if(!B.named&&B.o.fresh){B.name=t.name;B.named=true}}
  paint();
  if(a==='add'){const r=H.querySelector('.st.on');if(r)r.scrollIntoView({block:'nearest',behavior:'smooth'})}
  if(a==='rtxt'){const r=[...H.querySelectorAll('.st.tx textarea')].pop();if(r)r.focus()}
}
function nudge(f,p,d){
  if(f==='len'){const s=at(p);if(s.m!=null)setLen(s,{m:Math.max(B.sport==='swim'?B.pool:100,s.m+d*mStep(s.m,d))});else setLen(s,{sec:Math.max(5,s.sec+d*lenStep(s.sec,d))})}
  else if(f==='n'){const x=B.items[+p];x.n=K.clamp(x.n+d,1,99);edited()}
  else if(f==='sec'){const k=B.sec-(d<0?1:0)<3600?300:600;B.sec=K.clamp(K.round(lenNow(),60)+d*k,300,86400);B.secOwn=true}
  else if(f==='dist')B.dist=Math.max(0,B.dist+d*(B.sport==='swim'?100:1000));
  else if(f==='carbs')B.carbs=K.clamp((B.carbs||0)+d*5,0,120);
}
function useQuick(){
  const r=K.quick(B.q,B.sport,th(),cfg());if(!r.items.length)return;mark();
  if(K.hasSteps(B.items)){const x=r.items;noMain();place(x,'x');B.sel=null}else{B.items=[...B.items,...r.items];edited()}
  B.q=r.bad.join(', ');B.asText=false;if(document.activeElement&&document.activeElement.id==='obQ')document.activeElement.blur();paint();
}
/* felt som følger med mens du skriver */
function onInput(e){
  if(!B)return;const f=e.target.dataset.f;if(!f)return;const [a,p]=f.split(':'),v=e.target.value;
  if(a==='q')B.q=v;
  else if(a==='name'){mark('name');B.name=v;B.named=!!v.trim()}
  else if(a==='note'){mark('note');B.note=v;edited()}
  else if(a==='text'){mark('text');read(v);B.txt=v;B.warn=''}
  else if(a==='t'){mark(f);B.items[+p].txt=v;edited()}
  else if(a==='rt'){mark(f);B.rows[+p].txt=v}
  else if(a==='cue'){mark(f);const s=at(p);s.txt=v;poke(s)}
  else return;
  paint();
}
/* tall og valg brukes når du er ferdig med feltet */
function onChange(e){
  if(!B)return;const el=e.target,f=el.dataset.f;if(!f)return;const [a,p,k]=f.split(':'),v=el.value;let bad='';
  if(['q','name','note','text','t','rt','cue'].includes(a)){
    /* linjer med øvelser, skrevet eller limt inn som tekst, blir øvelser når du går ut av feltet */
    if(a==='rt'&&B.rows[+p]){const R=K.strParse(v,readEx);if(R.some(r=>r.txt==null)){for(const r of R)delete r.raw;B.rows.splice(+p,1,...R);paint()}}
    if(a==='name')paint();return}
  mark();
  if(a==='len'){const s=at(p),r=readLen(v,s.m!=null);if(r&&(r.sec>0||r.m>0))setLen(s,r);else bad='Skriv lengden som 8:00, 90 s eller 400 m'}
  else if(a==='n'){const n=parseInt(v,10);if(n>0&&n<100){B.items[+p].n=n;edited()}else bad='Skriv et tall fra 1 til 99'}
  else if(a==='sec'){const r=readLen(v);if(r&&r.sec>=60){B.sec=r.sec;B.secOwn=true}else bad='Skriv varigheten som 45 min eller 1:15:00'}
  else if(a==='dist'){const r=readLen(v,true);if(r&&r.m)B.dist=r.m;else bad='Skriv distansen som 2000 m eller 10 km'}
  else if(a==='carbs'){const n=parseInt(v,10);B.carbs=n>0?K.clamp(n,0,120):null}
  else if(a==='a'||a==='b'){const s=at(p),t=s.t,pace=t.u==='abs'&&t.m==='s',r=pace?readLen(v):{sec:parseFloat(v.replace(',','.'))},n=r&&r.sec;
    if(n>0&&n<=(t.u==='z'?7:2000)){const inv=()=>pace?t.a<t.b:t.a>t.b,was=inv(),v2=t.u==='z'||t.u==='abs'&&!pace?Math.max(1,Math.round(n)):n;t[a]=v2;
      /* et spenn som sto motsatt vei fra før (fart skrevet raskest først), snus i stedet for å bli ett tall */
      if(!s.ramp){if(was)[t.a,t.b]=[t.b,t.a];if(inv())t.a=t.b=v2}poke(s)}else bad=pace?'Skriv farten som 4:30':'Skriv et tall'}
  else if(a==='tg'){const s=at(p);if(!v){s.t=null;delete s.ramp;if(B.sport==='ride')s.free=true;poke(s)}else{const t=convert(s.t,v);if(t){s.t=t;delete s.free;poke(s)}else bad='Terskelen mangler. Legg den inn under Soner'}}
  else if(a==='ramp'){const s=at(p);s.ramp=el.checked;if(s.ramp&&s.t&&Math.abs(s.t.a-s.t.b)<10&&s.t.u==='%'){s.t.a=Math.max(20,s.t.a-10);s.t.b+=10}if(!s.ramp){delete s.ramp;if(s.t&&s.t.a>s.t.b)[s.t.a,s.t.b]=[s.t.b,s.t.a]}poke(s)}
  else if(a==='cad'){const s=at(p),m=v.match(/^\s*(\d{2,3})(?:\s*[-–]\s*(\d{2,3}))?\s*$/);if(!v.trim())s.cad=null;else if(m){s.cad=[+m[1],+(m[2]||m[1])].sort((x,y)=>x-y);if(B.sport==='run')s.spm=true}else bad='Skriv kadensen som 90 eller 85–95';if(!bad)poke(s)}
  else if(a==='indoor')B.indoor=el.checked;
  else if(a==='date'){if(K.isDate(v))B.date=v;else bad='Velg en dato'}
  else if(a==='x'&&k==='tail'){const r=B.rows[+p],t=v.replace(/[()]/g,'').trim();if(t)r.tail='('+t+')';else delete r.tail;delete r.raw}
  else if(a==='x'){const r=B.rows[+p],s=k==='rest'||k==='v'&&r.time,n=v.trim()===''?null:(s?C.ps:C.pn)(v)??NaN;
    if(n==null&&(k==='kg'||k==='rest'))r[k]=null;else if(n>=0&&n<1000&&(k!=='sets'||n>=1)&&(k!=='v'||n>=1))r[k]=k==='kg'?Math.round(n*100)/100:Math.round(n);else bad=s?'Skriv tida som 45 eller 1:30':'Skriv ett tall, som 8';if(!bad)delete r.raw}
  /* en verdi som ikke godtas, endrer ingenting: økta settes tilbake, og feltet viser det som gjaldt */
  if(bad){const s=B.undo.pop();if(s)JSON.parse(s).forEach((v,i)=>B[KEEP[i]]=v);B.last='';B.bad=Date.now();C.toast(bad);if(el.tagName==='SELECT'){const o=[...el.options].find(q=>q.defaultSelected);if(o)o.selected=true}else el.value=el.defaultValue}
  else B.bad=0;                       // en endring som ble godtatt: da er det ikke noe å se over
  paint();
}
function onKey(e){
  if(!B)return;
  if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();if(e.target.id==='obQ')useQuick();else e.target.blur()}
  else if((e.key==='Enter'||e.key===' ')&&e.target.closest&&e.target.closest('[data-mu]')){e.preventDefault();e.target.closest('[data-mu]').dispatchEvent(new MouseEvent('click',{bubbles:true}))}
  else if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&!e.target.matches('input,textarea')){e.preventDefault();undo()}
}
/* dra: rekkefølgen i lista, lengden i kanten av blokka og innsatsen i toppen */
function onDown(e){
  if(!B||e.button)return;
  const gr=e.target.closest('[data-grip]'),hd=e.target.closest('.gx,.gy');if(!gr&&!hd)return;e.preventDefault();
  const str=B.sport==='str',L=()=>str?B.rows:B.items;let move,done=false;
  const first=()=>{if(!done){done=true;mark()}};
  if(gr){
    /* «Hoveddel» er ikke en rad som kan flyttes, så plassen telles uten den */
    const rows=()=>[...H.querySelectorAll('.stl>.st:not(.lbl)')];let i=rows().indexOf(gr.closest('.st')),shut=false;H.classList.add('drag');
    move=y=>{
      if(!shut){if(Math.abs(y-e.clientY)<4)return;shut=true;if(!str&&B.sel!=null){B.sel=null;paint()}}
      const R=rows(),mid=q=>{const b=q.getBoundingClientRect();return b.top+b.height/2},d=i>0&&y<mid(R[i-1])?-1:i<R.length-1&&y>mid(R[i+1])?1:0;if(!d)return;
      first();if(!str)noMain();swap(L(),i,d);i+=d;if(!str)edited();paint();rows().forEach((q,k)=>q.classList.toggle('lift',k===i))};
  }else{
    const p=hd.dataset.g,s=at(p),w=H.querySelector('.gr').getBoundingClientRect(),{T}=U.shape(B.items,B.sport,th(),cfg()),x0=e.clientX,y0=e.clientY,isX=hd.classList.contains('gx'),v0=s.m!=null?s.m:s.sec,t0=s.t&&{...s.t},sp=K.speed(s,B.sport,th(),cfg()),R=U.RNG[B.sport]||U.RNG.ride;
    move=(y,x)=>{
      if(isX){const d=(x-x0)/w.width*T;
        if(s.m!=null){const q=B.sport==='swim'?B.pool:100,m=Math.max(q,K.round(v0+d*sp,q));if(m!==s.m){first();setLen(s,{m})}}
        else{const st=T<900?5:T<2700?15:T<7200?30:60,sec=Math.max(5,K.round(v0+d,st));if(sec!==s.sec){first();setLen(s,{sec})}}}
      else{const d=Math.round((y0-y)/w.height*(R[1]-R[0])*(s.t.m==='h'?.4:1)),T0=th()[B.sport]||{},k=t0.u==='abs'?(t0.m==='p'?(T0.p||250)/100:t0.m==='h'?(T0.h||170)/100:-(t0.a/100)):1,a=Math.round(t0.a+d*k),b=Math.round(t0.b+d*k);if(a!==s.t.a&&Math.min(a,b)>20){first();s.t.a=a;s.t.b=b;poke(s)}}
      paint()};
  }
  const mv=q=>move(q.clientY,q.clientX),up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);H.classList.remove('drag');for(const q of H.querySelectorAll('.lift'))q.classList.remove('lift')};
  addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);
}
function quickIn(){
  if(B.sport==='str'||B.asText||!B.q.trim())return true;const q=K.quick(B.q,B.sport,th(),cfg());if(q.bad.length){C.toast('Forstår ikke: '+q.bad.join(', '));return false}
  useQuick();return true;
}
function save(){
  if(document.activeElement&&H.contains(document.activeElement))document.activeElement.blur();
  /* feltet du sto i da du trykket, hadde en verdi som ikke kan brukes: dette trykket lagrer ikke, så du får sett over. Neste trykk lagrer */
  if(B.bad&&Date.now()-B.bad<1500){B.bad=0;return}
  /* tekst i «Skriv økta kjapt» som ikke er lagt til ennå, blir med. Er noe ikke forstått, stopper lagringen så du ser det */
  if(!quickIn())return;
  /* en ny økt må ha innhold eller varighet. En som finnes fra før, kan alltid lagres, også når den bare har et navn */
  const r=result(),str=B.sport==='str';if(B.o.fresh&&!r.desc.trim()&&!(str?B.secOwn&&B.sec:B.sec))return C.toast(str?'Legg til minst én øvelse':'Legg til minst ett steg');
  const o=B.o,same=!o.fresh&&!isDirty(),ut=()=>{close();o.cancel()};if(same)return ut();
  /* en mal: finnes navnet fra før, spørres det først. «Avbryt» går tilbake hit med alt på plass */
  if(str&&o.mal&&C.malAv(r,o.mal===true?null:o.mal,ut))return;
  close();o.save(r);
}

root.TraakkOkt={open,leave,isOpen:()=>!!B,isDirty,repaint:paint};
})(self);
