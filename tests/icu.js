// Et liksom-intervals.icu for testene av Planlegg. Alt innhold er oppdiktet. Det tolker øktteksten med en egen, enkel leser
// (ikke den i plan/kjerne.js), krever de samme parameterne som API-et, husker alt som sendes, og kan feile når testen ber om det.
const DAY=864e5,iso=n=>new Date(n).toISOString().slice(0,10),add=(d,n)=>iso(Date.parse(d+'T00:00:00Z')+n*DAY),mon=d=>add(d,-((new Date(d+'T00:00:00Z').getUTCDay()+6)%7));

/* teksten → workout_doc.steps */
function doc(text){
  const L=String(text||'').split('\n'),out=[];let rep=null,sec='';
  const dur=t=>{let m=t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);if(m&&(m[1]||m[2]||m[3]))return {duration:(+m[1]||0)*3600+(+m[2]||0)*60+(+m[3]||0)};m=t.match(/^(\d+(?:\.\d+)?)(mtr|km)$/);return m?{distance:+m[1]*(m[2]==='km'?1000:1)}:null};
  const step=l=>{
    const w=l.replace(/^\s*-\s*/,'').split(/\s+/),i=w.findIndex(dur);if(i<0)return null;const s={...dur(w[i])};if(i)s.text=w.slice(0,i).join(' ');
    const r=w.slice(i+1),all=r.join(' ');let m;
    if(/\bramp\b/.test(all))s.ramp=true;if(/\bintensity=rest\b/.test(all))s.intensity='rest';if(/\bfree(ride)?\b/.test(all))s.freeride=true;
    const rng=(a,b)=>b!=null?{start:+a,end:+b}:{value:+a};
    if(m=all.match(/(?:^| )(\d+(?:\.\d+)?)%?(?:-(\d+(?:\.\d+)?))?% (Pace|LTHR|HR)\b/))s[m[3]==='Pace'?'pace':'hr']={units:{Pace:'%pace',LTHR:'%lthr',HR:'%hr'}[m[3]],...rng(m[1],m[2])};
    else if(m=all.match(/(?:^| )(\d+(?:\.\d+)?)%?(?:-(\d+(?:\.\d+)?))?%/))s.power={units:'%ftp',...rng(m[1],m[2])};
    else if(m=all.match(/(?:^| )(\d+)(?:-(\d+))?w\b/))s.power={units:'w',...rng(m[1],m[2])};
    else if(m=all.match(/(?:^| )Z(\d)(?:-Z?(\d))?( HR| Pace)?/))s[m[3]===' HR'?'hr':m[3]===' Pace'?'pace':'power']={units:m[3]===' HR'?'hr_zone':m[3]===' Pace'?'pace_zone':'power_zone',...rng(m[1],m[2])};
    if(m=all.match(/(\d+)(?:-(\d+))?rpm/))s.cadence={units:'rpm',...rng(m[1],m[2])};
    return s};
  L.forEach((l,i)=>{
    const t=l.trim();if(!t){rep=null;sec='';return}
    if(/^-/.test(t)){const s=step(t);if(!s)return;if(rep)rep.steps.push(s);else{if(sec==='w')s.warmup=true;if(sec==='c')s.cooldown=true;out.push(s)}return}
    const m=t.match(/(\d+)x$/);if(m&&/^\s*-/.test(L[i+1]||'')){rep={reps:+m[1],steps:[]};out.push(rep);return}
    rep=null;sec=/^warmup$/i.test(t)?'w':/^cooldown$/i.test(t)?'c':'';
  });
  return out;
}
const total=(st,k)=>st.reduce((a,s)=>a+(s.steps?s.reps*total(s.steps,k):s[k]||0),0);

/* oppdiktede økter */
const T={
  z2:'- 1h 65-75%',vo:'Warmup\n- 15m ramp 50-72%\n\n5x\n- 5m 102-107%\n- 3m 45-60% intensity=rest\n\nCooldown\n- 10m ramp 58-45%',
  th:'Terskel, jevn tråkkfrekvens\n\nWarmup\n- 15m ramp 50-72%\n\n4x\n- 8m 88-96% 85-95rpm\n- 2m 45-60% intensity=rest\n\nCooldown\n- 10m ramp 58-45%',
  long:'- 2h30m 65-75%',easy:'- 45m 65-73% Pace',rl:'- 1h20m 78-86% Pace',
  ri:'Warmup\n- 15m 65-73% Pace\n\n6x\n- 6m 93-98% Pace\n- 1m 50-73% Pace intensity=rest\n\nCooldown\n- 10m 65-73% Pace',
  sw:'Pool length: 25m\n\nWarmup\n- 400mtr 78-83% Pace\n\nHoveddel\n\n10x\n- Crawl 100mtr 96-99% Pace\n- Hvile 20s intensity=rest\n\nCooldown\n- 200mtr 78-83% Pace',
  kl:'Start rolig, og hold igjen på det første draget.\n30S hardt, så 4M rolig\n`- - - -\nLaget av klubben (https://example.com/klubb)\n\n- - - -\n- Warm up 15m 55-70%  \n\n3x\n- Raskt 30s 115-130%  \n- Rolig 4m 50-60%  90-100rpm\n\n- Ut 10m 50-55%  \n\n//////////\nklubbId=1001',
  se:'Pool length: 25m\n\n- 1500mtr 80-88% Pace',st:'- Knebøy 3x8 60 kg\n- Rumensk markløft 3x10 40 kg\n- Planke 3x40s'
};
const WK=[[0,'Swim','Rolig svøm','se'],[1,'Ride','5 × 5 min I4','vo'],[2,'Run','Rolig 45 min','easy'],[2,'WeightTraining','Styrke bein','st'],[3,'Swim','10 × 100 m I3','sw'],[5,'Ride','Langtur 2 t 30 min','long'],[6,'Run','Langtur 1 t 20 min','rl']];

function make(today){
  const s={today,ev:[],act:[],fold:[],sport:[],items:[],log:[],bad:[],fail:[],id:9000,t:0};
  const put=x=>{const st=s.blind?[]:doc(x.description);const e={id:++s.id,uid:null,category:'WORKOUT',end_date_local:null,description:null,tags:null,indoor:false,target:'AUTO',color:null,push_errors:null,updated:'2027-01-01T00:00:'+String(s.t++).padStart(2,'0'),...x};
    if(e.category==='WORKOUT'&&st.length){e.workout_doc={steps:st};const d=total(st,'duration')+total(st,'distance')*(/Swim/.test(e.type)?1.35:.3);e.moving_time=Math.round(d);e.icu_training_load=Math.round(d/60*.9);const m=total(st,'distance');if(m)e.distance=m}
    else if(e.category==='WORKOUT')e.icu_training_load=e.icu_training_load??null;s.ev.push(e);return e};
  s.well=d=>d>=add(today,-40)?{id:d,ctl:40+Date.parse(d)/DAY%7/2,atl:d===today?999:50+Date.parse(d)/DAY%5}:{id:d};
  s.put=put;s.doc=doc;s.add=add;s.mon=mon;const m0=mon(today);
  for(let w=-8;w<=15;w++)for(const [d,type,name,k] of WK){const date=add(m0,7*w+d),e=put({start_date_local:date+'T00:00:00',type,name,description:T[k],...(type==='WeightTraining'?{moving_time:2700}:{}),...(k==='vo'?{tags:['hard']}:k==='sw'?{tags:['moderat','annet']}:{})});
    if(date<today&&!(w===-1&&d===3))s.act.push({id:'i'+(++s.id),start_date_local:date+'T17:10:00',type:type==='Ride'?'VirtualRide':type,name,moving_time:Math.round(e.moving_time*(w%3?.96:1.04)),distance:e.distance||8000,icu_training_load:e.icu_training_load||35,paired_event_id:d===1?e.id:null})}
  s.act.push({id:'i1',start_date_local:add(m0,-3)+'T12:00:00',type:'Run',name:'Kveldstur',moving_time:1900,distance:5200,icu_training_load:28,paired_event_id:null},{id:'i2',start_date_local:add(m0,-2)+'T12:00:00'});   // den siste er en tom Strava-rad
  put({start_date_local:add(m0,28)+'T00:00:00',end_date_local:add(m0,56)+'T00:00:00',category:'NOTE',name:'Grunntrening',type:null});
  put({start_date_local:add(m0,7*13+5)+'T00:00:00',category:'RACE_A',name:'Fjordtriatlon',type:'Other',moving_time:9000,description:'Svømming, sykkel og løp'});
  put({start_date_local:add(m0,7*14+6)+'T00:00:00',category:'RACE_B',name:'Skogsløpet',type:'Run',moving_time:3000,distance:10000,description:'Flatt og fint'});
  put({start_date_local:add(m0,35)+'T00:00:00',category:'TARGET',name:null,type:'Ride',for_week:true,time_target:18000,load_target:250});
  put({start_date_local:add(m0,35)+'T00:00:00',category:'NOTE',name:'Rolig uke',type:null,for_week:true,description:'Sov godt'});
  put({start_date_local:add(m0,16)+'T00:00:00',category:'NOTE',name:'Husk ny kjede',type:null,description:'Før helga'});
  put({start_date_local:add(m0,22)+'T00:00:00',type:'Ride',name:'Låst økt',description:T.z2,athlete_cannot_edit:true});
  /* øktene i mapper og planer er nummerert per person, så de delte har samme numre som noen av dine. Notater har typen NOTE. Bare delte mapper har «owner» */
  let own=700,cl=700;const wo=(day,type,name,k,x={})=>{const d=T[k]||k||'',e={id:++own,athlete_id:'i1',day,days:null,type,name,description:d,moving_time:3600,icu_training_load:50,tags:null,indoor:false,target:'AUTO',color:null,time:null,for_week:false,carbs_per_hour:null,...x};if(type!=='NOTE')e.workout_doc={steps:doc(d)};return e};
  const no=(day,name,x={})=>wo(day,'NOTE',name,'',{moving_time:null,icu_training_load:null,...x}),sh=e=>{own--;return {...e,id:++cl,athlete_id:'i99'}},K={athlete_id:'i99',canEdit:false,owner:{id:'i99',name:'Klubben'}},M={athlete_id:'i1',canEdit:true,owner:null};
  s.fold=[{id:1,...M,type:'FOLDER',name:'Mine rulleøkter',children:[wo(null,'Ride','Sweetspot 3 × 12','- 15m 60%\n\n3x\n- 12m 90%\n- 4m 50%\n\n- 10m 55%'),wo(null,'Swim','Teknikk med fri tekst','300 rolig, 6x50 teknikk, 4x200 jevnt'),no(null,'Husk håndkle')]},
    {id:2,...M,type:'PLAN',name:'Åtte uker mot halvmaraton',description:'Egen plan',duration_weeks:8,children:Array.from({length:8},(_,w)=>[wo(7*w+1,'Run','Rolig','easy'),wo(7*w+3,'Run','Terskel','ri'),wo(7*w+6,'Run','Langtur','rl')]).flat().concat([no(0,'Husk å sove')])},
    {id:3,...K,type:'PLAN',name:'Klubbens vinterplan',description:'',duration_weeks:4,children:Array.from({length:4},(_,w)=>[sh(wo(7*w+1,'Ride','FTP-bygger','th')),sh(wo(7*w+5,'Ride','Lang',w?'long':'kl'))]).flat().concat([sh(no(0,'Byggeperiode',{days:28})),sh(no(3,'Hviledag')),sh(no(7,'Mål for uka',{for_week:true}))])},
    {id:4,...K,type:'FOLDER',name:'Klubbens økter',children:Array.from({length:3},(_,i)=>{cl=[700,701,790][i];return sh(wo(null,'Ride',['Klubbens bakkedrag','Klubbens langtur','Klubbens spurter'][i],['vo','long','kl'][i]))})}];
  s.sport=[{id:11,types:['Ride','VirtualRide'],ftp:260,lthr:168,max_hr:190,power_zones:[55,75,90,105,120,150,999],hr_zones:[136,150,156,166,171,178,190],warmup_time:600},{id:12,types:['Run'],ftp:300,lthr:172,max_hr:192,threshold_pace:3.846,pace_zones:[77.5,87.7,94.3,100,103.4,111.5,999],hr_zones:[139,153,160,170,175,183,192]},{id:13,types:['Swim'],threshold_pace:null,lthr:null,custom_field:{a:1}}];
  return s;
}
/* reglene nettsiden deres har for soneprofiler. Gir hva som er galt */
const STREAMS=['watts','heartrate','velocity_smooth','cadence','respiration','tidal_volume','tidal_volume_min'];
function itemErr(s,b){
  const c=b.content||{},z=c.zones,num=v=>typeof v==='number';
  if(!b.name||!b.type)return 'mangler navn eller type';if(!['PRIVATE','FOLLOWERS','PUBLIC'].includes(b.visibility))return 'ukjent synlighet';if(b.type!=='ZONES')return '';
  if(!/^[A-Z][A-Za-z0-9]*$/.test(c.code||''))return 'koden må være CamelCase';if(s.items.some(o=>o.type===b.type&&o.content.code===c.code&&o.id!==b.id))return 'koden finnes fra før';
  if(!STREAMS.includes(c.stream_type))return 'ukjent datastrøm';if(!Array.isArray(z)||!z.length||new Set(z.map(q=>q.id)).size!==z.length)return 'soner mangler eller har lik id';
  return z.some(q=>!/^\w+$/.test(q.id)||!q.name||!num(q.start)&&!num(q.end)||q.start!=null&&!num(q.start)||q.end!=null&&!num(q.end)||num(q.start)&&num(q.end)&&q.end<q.start)?'ugyldig sone':'';
}
/* p = side eller kontekst i Playwright */
async function mount(p,s){
  await p.route('https://intervals.icu/**',async r=>{
    const q=r.request(),u=new URL(q.url()),m=q.method(),path=u.pathname.replace(/^\/api\/v1\/athlete\/[^/]+/,''),fil=m==='POST'&&path==='/activities',B=!fil&&q.postData()?JSON.parse(q.postData()):null;
    const ok=(b,st=200)=>r.fulfill({status:st,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:b===undefined?'':JSON.stringify(b)}),no=(st,error)=>{s.bad.push(m+' '+path+': '+error);return ok({error},st)};
    if(m!=='GET')s.log.push({m,path,q:u.search,b:B});
    if(!q.headers().authorization)return no(401,'mangler nøkkel');if(B&&!/json/.test(q.headers()['content-type']||''))return no(415,'feil innholdstype');
    const f=s.fail.find(f=>f.m===m&&f.path.test(path)&&f.n>0);if(f){f.n--;if(f.how==='net')return r.abort();if(f.how!=='after')return ok({error:f.error||'feil'},f.how)}
    const end=async(b,st)=>f&&f.how==='after'?r.abort():ok(b,st);                                                 // kom fram, men svaret forsvant
    const cut=['workout_doc','id','icu_training_load'];if(B)for(const x of [].concat(B))for(const k of cut)if(!/bulk-delete|sport-settings/.test(path)&&k in x&&!(k==='icu_training_load'&&x.type!=='NOTE'&&!doc(x.description).length))s.bad.push('sendte '+k);   // belastning skal bare med når teksten ikke har steg
    if(m==='GET'&&path==='/events'){const a=u.searchParams.get('oldest'),b=u.searchParams.get('newest');return ok(s.ev.filter(e=>(e.end_date_local||e.start_date_local).slice(0,10)>=a&&e.start_date_local.slice(0,10)<=b))}
    if(m==='GET'&&path==='/activities')return ok(s.act);
    if(fil){const g=k=>u.searchParams.get(k),e=s.ev.find(e=>String(e.id)===g('paired_event_id')),a={id:'i'+(++s.id),name:g('name'),paired_event_id:e?e.id:null};if(g('paired_event_id')&&!e)return no(422,'ukjent planlagt økt');(s.opp=s.opp||[]).push(a);return end(a,201)}
    if(/^\/api\/v1\/activity\//.test(path))return ok({tags:[]});
    if(m==='GET'&&path==='/wellness'){const a=u.searchParams.get('oldest'),b=u.searchParams.get('newest'),o=[];if(u.searchParams.get('fields')!=='id,ctl,atl')return no(400,'ber om for mye');for(let d=a;d<=b&&d<=s.today;d=add(d,1))o.push(s.well(d));return ok(o.filter(Boolean))}
    if(m==='GET'&&path==='/folders')return ok(s.fold);
    if(m==='GET'&&path==='/sport-settings'){if(s.hold)await s.hold;return ok(s.sport)}                              // s.hold: svaret kommer når testen vil
    if(m==='GET'&&path==='')return ok({id:'i1',sportSettings:s.sport});
    let x;
    if(path==='/custom-item'){if(m==='GET')return ok(s.items);const e=itemErr(s,B);if(e)return no(422,e);const o={...B,id:++s.id,usage_count:0};s.items.push(o);if(s.onItem)s.onItem(o);return end(o)}
    if((x=path.match(/^\/custom-item\/(\d+)$/))&&m==='PUT'){const o=s.items.find(z=>z.id===+x[1]);if(!o)return no(404,'finnes ikke');const e=itemErr(s,{...o,...B});if(e)return no(422,e);Object.assign(o,B);return end(o)}
    if(x=path.match(/^\/sport-settings\/(\w+)$/)){const o=s.sport.find(z=>String(z.id)===x[1]);if(!o)return no(404,'finnes ikke');if(m==='GET')return ok(o);if(!u.searchParams.has('recalcHrZones'))return no(400,'recalcHrZones mangler');
      if((B.custom_zones_ids||[]).some(i=>!s.items.some(z=>z.id===i&&z.type==='ZONES')))return no(422,'ukjent soneprofil');Object.assign(o,B);if(s.onSport)s.onSport(o);return ok(o)}
    if(m==='POST'&&path==='/events/bulk'){
      if(!u.searchParams.has('upsertOnUid')||!u.searchParams.has('updatePlanApplied'))return no(400,'parameter mangler');if(!Array.isArray(B))return no(400,'ikke en liste');
      const o=B.map(b=>{if(!b.start_date_local||!b.category)s.bad.push('mangler dato eller slag');const old=u.searchParams.get('upsertOnUid')==='true'&&b.uid&&s.ev.find(e=>e.uid===b.uid);if(old)s.ev.splice(s.ev.indexOf(old),1);const e=put1(s,b);if(old)e.id=old.id;return e});return end(o);
    }
    if(m==='PUT'&&path==='/events/bulk-delete'){const ids=B.map(b=>b.id);s.ev=s.ev.filter(e=>!ids.includes(e.id));return end({eventsDeleted:ids.length})}
    if(x=path.match(/^\/events\/(\d+)$/)){const o=s.ev.find(e=>e.id===+x[1]);if(!o)return no(404,'finnes ikke');if(m==='PUT'){if(o.athlete_cannot_edit)return no(403,'låst');const n={...patch({...o},B),updated:'2027-02-01T00:00:00'};if('description' in B||'moving_time' in B){s.ev.splice(s.ev.indexOf(o),1);const e=put1(s,{...n,workout_doc:undefined});e.id=o.id;return end(e)}Object.assign(o,n);return end(o)}}
    if(m==='POST'&&path==='/folders'){const o={id:++s.id,athlete_id:'i1',canEdit:true,owner:null,children:[],...B};s.fold.push(o);return end(o)}
    const mine=F=>F&&!F.owner,odd=b=>{const k=Object.keys(b).find(k=>!WF.includes(k));if(k)s.bad.push('ukjent felt på økta: '+k);if(b.type==='Note')s.bad.push('et notat har typen NOTE')};
    if(x=path.match(/^\/folders\/(\d+)$/)){const o=s.fold.find(z=>z.id===+x[1]);if(!o)return no(404,'finnes ikke');if(!mine(o))return no(403,'planen er delt');if(m==='PUT'){patch(o,B);return end({...o,children:undefined})}}
    if(x=path.match(/^\/folders\/(\d+)\/workouts$/)){const o=s.fold.find(z=>z.id===+x[1]);return o?ok(o.children):no(404,'finnes ikke')}
    if(m==='POST'&&path==='/workouts/bulk'){if(B.some(b=>!mine(s.fold.find(z=>z.id===b.folder_id))))return no(403,'ukjent eller delt mappe');const o=B.map(b=>{odd(b);const w={days:null,tags:null,indoor:false,target:'AUTO',color:null,time:null,for_week:false,carbs_per_hour:null,moving_time:null,...b,athlete_id:'i1',id:++s.id};read(w);s.fold.find(z=>z.id===b.folder_id).children.push(w);return w});return end(o)}
    if(x=path.match(/^\/workouts\/(\d+)$/)){                                                                  // finner bare dine egne, som på intervals.icu
      const F=s.fold.find(F=>mine(F)&&F.children.some(c=>c.id===+x[1])),c=F&&F.children.find(c=>c.id===+x[1]);if(!c)return no(404,'finnes ikke');
      if(m==='DELETE'){F.children.splice(F.children.indexOf(c),1);return end([c.id])}odd(B);patch(c,B);if('description' in B&&!s.stale)read(c);return end(c)}
    return no(404,'ukjent adresse');
  });
}
const put1=(s,b)=>s.put({...b,tags:b.tags||null});
/* null betyr «uendret», og -1 tar bort karbohydrat */
const patch=(o,B)=>{for(const k in B)if(B[k]!==null)o[k]=k==='carbs_per_hour'&&B[k]<0?null:B[k];return o};
/* feltene en økt i en mappe eller plan kan ha */
const WF=['folder_id','name','description','type','day','days','moving_time','distance','tags','indoor','target','carbs_per_hour','time','color','for_week','icu_training_load'];
/* teksten bestemmer steg, tid og belastning */
const read=w=>{if(w.type==='NOTE')return;const st=doc(w.description);w.workout_doc={steps:st};if(st.length&&!total(st,'distance')){w.moving_time=total(st,'duration');w.icu_training_load=Math.round(w.moving_time/60*.9)}};
module.exports={make,mount,doc,add,mon};
