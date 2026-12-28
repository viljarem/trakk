/* Tråkk · Tyme-soner: tallene fra terskeltesten i Tyme-appen legges inn i Tråkk, og blir egne soneprofiler på intervals.icu.
   Der er en soneprofil en «custom item» av typen ZONES. Den hører til én datastrøm (pust, puls, fart eller watt) og slås på for én idrett.
   De vanlige sonene og tersklene der røres ikke, og ingenting lagres eller sendes før du trykker. */
(function(root){
'use strict';
const LIM=['Endurance','VT1','VT2','Topp Z4'];
/* radene i tabellen. lo og hi er ytterkantene for det som kan være riktig. on er sidene på intervals.icu der profilen vises på ei økt */
const ROW={
  v:{l:'VE',n:'VE',u:'L/min',q:'ve',c:'VE',lo:5,hi:400,stream:'tidal_volume_min',icon:'mdi-lungs',col:'#5856d6',on:['power','hr','pace']},
  h:{l:'Puls',n:'puls',u:'bpm',q:'puls',c:'HR',lo:60,hi:230,whole:true,stream:'heartrate',icon:'mdi-heart-pulse',col:'#ff2d55',on:['hr']},
  p:{l:'Tempo',n:'tempo',u:'min/km',q:'tempo',c:'Pace',lo:120,hi:1200,pace:true,stream:'velocity_smooth',icon:'mdi-run-fast',col:'#0a84ff',on:['pace']},
  w:{l:'Watt',n:'watt',u:'W',q:'watt',c:'Power',lo:20,hi:900,whole:true,stream:'watts',icon:'mdi-lightning-bolt',col:'#ff9f0a',on:['power']}
};
const SP={run:{t:'løping',n:'løp',type:'Run',rows:['v','h','p']},bike:{t:'sykling',n:'sykkel',type:'Ride',rows:['v','h','w']}};
/* det intervals.icu viser på ei økt når du ikke har valgt selv. Er lista tom der, må den skrives ut før profilen settes inn */
const STD={power:['power-zones','power-histogram','power-curves','power-hr','power-hr-trace','lr-balance'],hr:['hr-zones','hr-histogram','hr-curves','hr-cumulative-time','hr-load-model'],pace:['pace-zones','pace-histogram','pace-curves']};

/* ---------- tallene ----------
   Slik de skrives i rutene: 110,5 · 150 · 5:20 (også 5,20 og 520, siden kolon mangler på talltastaturet) */
const show=(k,v)=>!v?'':ROW[k].pace?Math.floor(v/60)+':'+String(v%60).padStart(2,'0'):String(v).replace('.',',');
const num=(k,t)=>{
  const R=ROW[k],m=t.match(R.pace?/^(\d{1,2})[:.,]?([0-5]\d)$/:/^\d{1,3}(?:[.,]\d{1,2})?$/);if(!m)return NaN;
  const v=R.pace?+m[1]*60+ +m[2]:R.whole?Math.round(+t.replace(',','.')):+t.replace(',','.');return v>=R.lo&&v<=R.hi?v:NaN};
/* en rad: null når den er tom, tallene når den er riktig, ellers {i, e} med ruta og hva som er galt */
function row(k,cells){
  const R=ROW[k],c=cells.map(t=>String(t).trim());if(c.every(t=>!t))return null;
  const b=c.map(t=>num(k,t)),i=b.findIndex(Number.isNaN);
  if(i>=0)return {i,e:!c[i]?'Fyll inn alle fire tallene for '+R.n+', eller la hele raden stå tom.':R.pace?'Skriv tempoet som 5:20.':'Sjekk '+R.n+' ved '+LIM[i]+'.'};
  const j=b.findIndex((v,n)=>n&&(R.pace?v>=b[n-1]:v<=b[n-1]));
  return j>0?{i:j,e:R.pace?'Tempoet må bli raskere mot høyre.':'Tallene for '+R.n+' må stige mot høyre.'}:b;
}

/* ---------- intervals.icu ---------- */
async function api(C,path,method,body){
  let r;try{r=await fetch('https://intervals.icu/api/v1/athlete/'+encodeURIComponent(C.S.ath||'0')+path,{method:method||'GET',headers:{...C.auth(),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})})}
  catch{throw new Error('Fikk ikke kontakt med intervals.icu')}
  const t=await r.text();let j=null;try{j=JSON.parse(t)}catch{}
  if(!r.ok)throw new Error(r.status===401?'intervals.icu godtok ikke API-nøkkelen':'intervals.icu svarte '+r.status+(j&&j.error?': '+String(j.error).slice(0,140):''));
  return j;
}
const code=(sp,k)=>'Tyme'+SP[sp].type+ROW[k].c;
const find=(items,c)=>(items||[]).find(x=>x&&x.type==='ZONES'&&x.content&&x.content.code===c);
/* grensene i enheten intervals.icu regner med. Tempo er fart i meter per sekund */
const unit=(k,b)=>ROW[k].pace?b.map(s=>+(1000/s).toFixed(4)):b;
const free=a=>!a||a==='none',whole=m=>Object.assign(new Error(m),{whole:true});
const same=(it,k,u)=>{
  const c=it.content,z=c.zones||[],eq=(a,b)=>typeof a==='number'&&Math.abs(a-b)<1e-3;
  return c.stream_type===ROW[k].stream&&free(c.anchor)&&z.length===5&&z.every((q,i)=>free(q.start_anchor)&&free(q.end_anchor)&&(i?eq(q.start,u[i-1]):!q.start)&&(i<4?eq(q.end,u[i]):q.end==null))};
/* Starten hører til sonen, og slutten til den neste. Første sone går fra null, og den siste er åpen.
   Finnes profilen fra før, beholdes navn, farger og beskrivelse, og bare grensene byttes. */
function item(C,sp,k,u,old){
  const R=ROW[k],D=SP[sp],o=old?old.content:{code:code(sp,k),color:R.col,icon:R.icon,link:''},z=old&&(o.zones||[]).length===5?o.zones:C.VZ.map((name,i)=>({id:String(i+1),name,color:C.VZC[i]}));
  return {type:'ZONES',name:old?old.name:'Tyme '+D.n+' '+R.n,visibility:old&&old.visibility||'PRIVATE',
    description:old?old.description||'':'Tersklene fra Tymetesten for '+D.t+'. Laget av Tråkk, som bytter grensene når du sender nye tall.',
    content:{...o,stream_type:R.stream,use_pace_units:!!R.pace,round_zones_down:!!R.whole,anchor:'none',
      zones:z.map((q,i)=>({...q,start:i?u[i-1]:0,end:i<4?u[i]:null,start_anchor:'',end_anchor:''}))}};
}
/* Lager eller oppdaterer én profil per rad, og slår dem på for idretten. Ryker det underveis, kan du trykke igjen:
   profilene kjennes igjen på koden, så det blir aldri to like. Gir navnene på profilene. */
async function send(C,sp,v){
  const D=SP[sp],get=p=>api(C,p),[items,sports]=await Promise.all([get('/custom-item'),get('/sport-settings')]);
  const by=f=>(sports||[]).find(s=>(s.types||[]).some(f)),ss=by(t=>t===D.type)||by(t=>t.includes(D.type));
  if(!ss)throw new Error('Fant ikke '+D.t+' under Settings på intervals.icu');
  const P=D.rows.filter(k=>v[k]).map(k=>({k,c:code(sp,k),u:unit(k,v[k])}));
  let n=Math.max(0,...(items||[]).filter(x=>x.type==='ZONES').map(x=>x.index||0));
  for(const p of P){
    const old=find(items,p.c);
    if(!old)await api(C,'/custom-item','POST',{...item(C,sp,p.k,p.u),index:++n});
    else if(!same(old,p.k,p.u))await api(C,'/custom-item/'+old.id,'PUT',item(C,sp,p.k,p.u,old));
  }
  /* det som ligger der nå, leses tilbake før profilene slås på */
  const now=await get('/custom-item');
  for(const p of P){const it=find(now,p.c);if(!it||!same(it,p.k,p.u))throw new Error('Profilen for '+ROW[p.k].n+' kom ikke riktig fram');p.id=it.id;p.n=it.name}
  /* hele oppsettet for idretten hentes, profilene legges til, og resten sendes tilbake som det var */
  const path='/sport-settings/'+ss.id,o=await get(path),on=o.custom_zones_ids||[],add=P.filter(p=>!on.includes(p.id));
  if(add.length){
    const ch=JSON.parse(JSON.stringify(o.activity_charts||{}));
    for(const p of add)for(const l of ROW[p.k].on){const L=ch[l]||(ch[l]=STD[l].map(id=>({id}))),id='cz-'+p.c,i=L.findIndex(x=>x.id===l+'-zones');if(!L.some(x=>x.id===id))L.splice(i<0?L.length:i+1,0,{id})}
    await api(C,path+'?recalcHrZones=false','PUT',{...o,custom_zones_ids:[...on,...add.map(p=>p.id)],activity_charts:ch});
    /* mmp_model regner intervals.icu ut selv, så den kan endre seg uten at noe er galt */
    const q=await get(path),bad=Object.keys(o).filter(k=>!/^(custom_zones_ids|activity_charts|updated|mmp_model)$/.test(k)&&JSON.stringify(o[k])!==JSON.stringify(q[k]));
    if(!P.every(p=>(q.custom_zones_ids||[]).includes(p.id)))throw whole('Soneprofilene er laget, men ble ikke slått på for '+D.t+'. Trykk igjen, eller slå dem på under Settings på intervals.icu.');
    if(bad.length)throw whole('Soneprofilene er på plass, men intervals.icu endret også '+bad.join(', ')+' for '+D.t+'. Se over det under Settings der.');
  }
  return P.map(p=>p.n);
}
/* tallene fra profilene som ligger der, per idrett, så de andre enhetene slipper å skrive dem inn */
async function read(C){
  const items=[].concat(await api(C,'/custom-item')||[]),out={};
  for(const sp in SP){out[sp]={};for(const k of SP[sp].rows){
    const it=find(items,code(sp,k)),z=it&&it.content.zones||[];if(z.length!==5||!z.slice(0,4).every(q=>typeof q.end==='number'&&free(q.end_anchor)))continue;
    const b=row(k,z.slice(0,4).map(q=>show(k,ROW[k].pace?Math.round(1000/q.end):Math.round(q.end*10)/10)));if(Array.isArray(b))out[sp][k]=b;
  }}
  return out;
}

/* ---------- arket ----------
   given: tall fra en lenke. Rader som mangler der, viser det som alt ligger i Tråkk */
function open(C,sp,given){
  const D=SP[sp],now=C.get(sp),val={},key=!!C.S.key;let mine=true,var0;
  for(const k of D.rows){const g=given&&given[k];val[k]=[0,1,2,3].map(i=>g?show(k,num(k,g[i]||''))||g[i]||'':show(k,(now[k]||[])[i]))}
  const slik=()=>JSON.stringify(val);var0=slik();
  const $=s=>C.xsB.querySelector(s),box=(k,i)=>$(`[data-k="${k}${i}"]`),close=()=>{mine=false;C.xsClose()};
  const say=(t,k,i)=>{const e=$('.tye');e.textContent=t;e.hidden=!t;for(const x of C.xsB.querySelectorAll('.tyt input'))x.removeAttribute('aria-invalid');if(k){const b=box(k,i);b.setAttribute('aria-invalid','true');b.focus()}else if(t)e.scrollIntoView({block:'nearest'})};
  async function go(b){
    const v={};for(const k of D.rows){const r=row(k,val[k]);if(r&&r.e)return say(r.e,k,r.i);if(r)v[k]=r;else if(k!=='v')v[k]=undefined}   // en rad du tømmer, skal ikke komme tilbake
    if(!D.rows.some(k=>v[k]))return say('Fyll inn minst én rad.');
    say('');C.put(sp,v);var0=slik();if(!key){close();return C.toast('Tyme-sonene for '+D.t+' er lagret')}
    const t=b.textContent;b.disabled=true;b.textContent='Sender …';
    try{const made=await send(C,sp,v);if(mine)done(made);else C.toast('Soneprofilene ligger på intervals.icu')}
    catch(e){C.log('Tyme-soner: '+e.message);const m=e.whole?e.message:'Soneprofilene ble ikke ferdige: '+e.message.replace(/\.$/,'')+'. Tallene er lagret i Tråkk, så du kan trykke igjen.';if(mine)say(m);else C.toast(m)}
    b.disabled=false;b.textContent=t;
  }
  const done=made=>C.xsOpen('Soneprofilene er klare',`<ul class="tyk">${made.map(n=>'<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>'+C.esc(n)+'</li>').join('')}</ul>
    <p class="xsum">De er slått på for ${D.t} på intervals.icu. Økter du laster opp fra nå av, får tid i sonene der. Eldre økter må analyseres på nytt på intervals.icu.</p>`,'<button class="btn" data-x="close">Ferdig</button>',null,close);
  C.xsOpen('Tyme-soner, '+D.t,`<p class="xsum">Skriv av tallene fra terskeltesten i Tyme-appen. En rad du ikke har, lar du stå tom.</p>
    <table class="tyt"><thead><tr><td></td>${LIM.map(l=>`<th scope="col">${l}</th>`).join('')}</tr></thead><tbody>${D.rows.map(k=>`<tr><th scope="row">${ROW[k].l}<small>${ROW[k].u}</small></th>${LIM.map((l,i)=>`<td><input data-k="${k}${i}" value="${C.esc(val[k][i])}" placeholder="–" autocomplete="off" inputmode="${ROW[k].whole?'numeric':'decimal'}" aria-label="${ROW[k].l}, ${l}"></td>`).join('')}</tr>`).join('')}</tbody></table>
    <p class="tye" role="alert" hidden></p>
    <p class="xsum">${key?'VE gir sonene i Tråkk. På intervals.icu blir hver rad en egen soneprofil som bare du ser. De vanlige sonene og tersklene dine der endres ikke.':'VE gir sonene i Tråkk. Legger du inn API-nøkkelen under Innstillinger først, blir tallene også egne soneprofiler på intervals.icu.'}</p>`,
    `<button class="btn" data-x="go">${key?'Lagre og send til intervals.icu':'Lagre'}</button>`,(x,b)=>{if(x==='go')go(b)},close,el=>{const k=el.dataset.k;if(k)val[k[0]][+k[1]]=el.value},false,()=>slik()!==var0);
  $('.tyt').addEventListener('change',e=>{const [k,i]=e.target.dataset.k,v=num(k,e.target.value.trim());if(v)val[k][+i]=e.target.value=show(k,v)});
}
/* #tyme=run&ve=60,80,100,120&puls=…&tempo=… Tallene kontrolleres som om du hadde skrevet dem selv */
function link(C,hash){
  const q=new URLSearchParams(hash.slice(1)),sp=q.get('tyme'),g={};if(!Object.hasOwn(SP,sp))throw new Error('Tråkk forstår ikke lenken');
  for(const k of SP[sp].rows){const t=q.get(ROW[k].q);if(t)g[k]=t.split(',').slice(0,4).map(x=>x.trim().slice(0,7))}
  open(C,sp,g);
}
root.TraakkTyme={open,read,link};
})(self);
