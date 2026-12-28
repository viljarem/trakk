// Planer: duplisere en delt plan og bygge videre på kopien, og endre en plan som alt ligger på intervals.icu. Alt innhold er oppdiktet.
const K=require('../plan/kjerne.js');const {dbGet}=require('./helpers');
const J=JSON.stringify,S0='2001-01-01';

/* Tilfeldige endringer i en plan, sendt til en enkel tjener. Planen der skal bli nøyaktig den som ble vist, også når forbindelsen ryker underveis,
   og når noe annet i planen er endret der i mellomtiden. Gir en forklaring hvis noe er galt */
function anyPlan(rounds,seed){
  const R=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff,pick=a=>a[Math.floor(R()*a.length)],int=(a,b)=>a+Math.floor(R()*(b-a+1)),day=(a,b)=>K.addDays(S0,int(a,b));
  const TXT=['- 1h 65-75%','- 30m Z2 Pace','Tekst\n\n- 15m 60%\n\n3x\n- 8m 90%\n- 2m 50%','','Bare tekst'];let id=100,u=0,cuts=0;
  const mk=d=>{const n=R()<.2;return {id:++id,day:d,type:n?'NOTE':pick(['Ride','Run','WeightTraining']),name:n&&R()<.3?'':'Økt '+id%5,description:pick(TXT),moving_time:n?null:pick([0,1800,3600]),tags:pick([null,['lett'],['hard','x']]),indoor:R()<.2,target:'AUTO',carbs_per_hour:pick([null,60]),color:pick([null,'red']),days:n?pick([null,1,7,14]):null,for_week:n&&R()<.2,time:pick([null,'07:30'])}};
  const put=(o,b)=>{for(const k in b)if(b[k]!==null)o[k]=k==='carbs_per_hour'&&b[k]<0?null:b[k]};                       // null = uendret, -1 = ta bort
  const line=x=>J(['day','days','cat','type','desc','sec','tags','indoor','carbs','color','week','time'].map(k=>k==='desc'?x.desc.trim():k==='tags'?x.tags||[]:x[k]||0).concat(x.name||'Notat')),lines=(E)=>K.toPlan(E,S0,{}).items.map(line).sort().join('\n');
  const here=p=>lines(K.view(p.base,p.D)),there=f=>lines(K.placePlan(K.planFromIcu(f),S0,()=>'u'));
  const add=(D,x)=>{const k='n'+(++u);D.add[k]={cat:'WORKOUT',type:'Ride',name:'Ny '+u,desc:'',sec:0,dist:0,load:null,tags:[],indoor:false,target:'AUTO',carbs:null,time:'00:00:00',end:x.date,...x,uid:k,key:k}};
  const edit=p=>{
    const D=p.D,b=p.base,e=pick(K.view(b,D)),op=int(0,8);
    if(op<2)add(D,{date:day(0,7*p.weeks-1),desc:pick(TXT),sec:pick([0,1800])});else if(op===8)p.name='Navn '+(++u);
    else if(op===6){const m=K.addDays(S0,7*int(0,p.weeks-1));for(const x of K.view(b,D))if(x.date>=m)K.change(D,b,x.key,K.moveTo(x,K.addDays(x.date,7)));p.weeks++}
    else if(!e)return;else if(op===2)K.remove(D,e.key,b);else if(op===3)K.change(D,b,e.key,K.moveTo(e,day(0,7*p.weeks-1)));else if(op===4)K.change(D,b,e.key,e.cat==='NOTE'?{end:K.addDays(e.date,int(0,20))}:{name:'Endret '+(++u)});
    else if(op===5)K.change(D,b,e.key,{desc:pick(TXT),tags:pick([[],['moderat']]),carbs:pick([null,45]),indoor:R()<.5});else{const {id,isNew,mod,...x}=e;add(D,x)}
    p.weeks=Math.max(p.weeks,K.planWeeks(K.view(b,D),S0));
  };
  /* de samme kallene som send.js gjør. Etter «stop» kall forsvinner svaret, men det som ble sendt, kom fram */
  const send=(p,f,stop)=>{
    let n=0;const hit=()=>{if(++n===stop){cuts++;throw 'brudd'}},by=new Map(p.base.map(e=>[String(e.id),e])),D=p.D;
    if(p.name!==p.was.name||p.weeks!==p.was.weeks){put(f,{name:p.name,duration_weeks:p.weeks});hit();p.was={name:p.name,weeks:p.weeks}}
    const A=K.sortEv(Object.values(D.add));for(let i=0;i<A.length;i+=3){const L=A.slice(i,i+3);for(const e of L)f.children.push({...K.toWorkout(K.toPlan([e],S0,{}).items[0],7),id:++id});hit();for(const e of L)delete D.add[e.key]}
    for(const k of Object.keys(D.mod)){const b=K.workoutMod(by.get(k),D.mod[k],S0);if(Object.values(b).some(v=>v===undefined||v!==v))throw 'tomt felt: '+J(b);if(Object.keys(b).length){put(f.children.find(c=>String(c.id)===k),b);hit()}delete D.mod[k];delete D.was[k]}
    for(const k of Object.keys(D.del)){f.children=f.children.filter(c=>String(c.id)!==k);hit();delete D.del[k];delete D.was[k]}
  };
  for(let t=0;t<rounds;t++)try{
    const wk=int(1,5),f={id:7,type:'PLAN',name:'Plan',duration_weeks:wk,children:Array.from({length:int(0,14)},()=>mk(int(0,7*wk-1)))},q=K.planFromIcu(f),p={on:7,name:q.name,weeks:q.weeks,was:{name:q.name,weeks:q.weeks},base:K.planBase(f,S0),D:K.EMPTY()};
    if(K.planN(p))return 'en plan som bare er åpnet, har endringer';
    for(let i=int(0,9);i--;)edit(p);
    if(t%3===1){                                                                // noe annet i planen er endret der i mellomtiden
      const free=f.children.filter(c=>!p.D.mod[c.id]&&!p.D.del[c.id]),x=pick(free);if(x)Object.assign(x,{name:'Der '+t,carbs_per_hour:33});if(free.length>2)f.children=f.children.filter(c=>c!==free.find(c=>c!==x));f.children.push({...mk(0),name:'Lagt til der '+t});
      const r=K.rebasePlan(p,f,S0);if(r.clash.length||r.gone.length)return 'konflikt uten grunn: '+J(r);if(!here(p).includes('Lagt til der '+t))return 'det nye derfra vises ikke';
    }
    const want=here(p),name=p.name,weeks=p.weeks;
    if(t%3===2)for(let left=6;left--&&K.planN(p);)try{send(p,f,int(1,4))}catch(e){if(e!=='brudd')throw e;K.rebasePlan(p,f,S0)}
    send(p,f,0);if(there(f)!==want)return 'runde '+t+': planen ble en annen. Ønsket\n'+want+'\nble\n'+there(f);
    if(f.name!==name||K.planFromIcu(f).weeks!==weeks||K.planN(p))return 'runde '+t+': navn, uker eller noe som ikke ble sendt';
  }catch(e){return 'runde '+t+': '+(e.stack||e)}
  return cuts>rounds/5?'':'for få brudd: '+cuts;
}

module.exports=({ok,start})=>{
  const tools=h=>{const {p,s}=h;return {
    hint:async()=>(await p.innerText('.ped ~ .hint')).trim(),head:()=>p.$$eval('.ped button',l=>l.map(b=>b.getAttribute('aria-label')||b.textContent).join(' · ')),name:()=>p.inputValue('[data-f="pname"]'),
    list:async()=>(await p.innerText('#plB')).replace(/[ \t]*\n\s*/g,' | '),plans:async()=>Object.values((await h.draft()).plans),of:n=>s.fold.filter(f=>f.type==='PLAN'&&f.name===n),
    send:async()=>{await h.a('review');await h.x('send');await h.sent();await h.x('ok');await h.w(250)},open:async n=>{await p.locator('.pr',{hasText:n}).first().click();await h.w(80)},draft:async n=>{await p.locator('[data-a^="pdraft:"]',{hasText:n}).first().click();await h.w(60);await h.x('open');await h.w(80)}}};
  const line=c=>[c.day,c.type,c.name,(c.description||'').trim(),c.days||1,!!c.for_week].join('|'),lines=L=>L.map(line).sort().join('\n'),clean=h=>[...h.s.bad,...h.p.errs].join(' | ');

  return {
  async dupliser({browser,srv}){
    console.log('20. Planer: duplisere en delt plan og bygge videre');
    const h=await start(browser,srv.url),{p,s,w}=h,T=tools(h),shared=()=>J(s.fold.filter(f=>f.owner)),org=shared(),kids=s.fold.find(f=>f.id===3).children;
    await h.a('tab:plan');await p.waitForSelector('.pr');await T.open('Klubbens vinterplan');
    const t0=await T.hint();ok(/^4 uker · 8 økter · /.test(t0)&&/Delt av Klubben\. Dupliser den/.test(t0)&&await T.head()==='Planer · Dupliser · Legg i kalenderen','en delt plan kan dupliseres med ett trykk',t0);
    ok(await p.locator('[data-d="2001-01-04"] .ev.note',{hasText:'Hviledag'}).count()===1&&/Byggeperiode/.test(await p.innerText('.blks'))&&await p.locator('.cgw:nth-child(3) .cs .ev.note',{hasText:'Mål for uka'}).count()===1,'notatene i planen vises som notater, perioder og ukemål, ikke som økter');
    await h.a('pdup');const n1=await T.name(),D1=await T.plans();
    ok(n1==='Klubbens vinterplan (kopi)'&&/Kopien er din/.test(await h.toast())&&await T.head()==='Planer · Lagre · Legg i kalenderen'&&D1.length===1&&D1[0].name===n1&&D1[0].items.length===11&&!s.log.length,'kopien er din med en gang, og ligger på enheten',n1);
    ok(D1[0].items.filter(x=>x.cat==='WORKOUT').every(x=>x.tags.length===1),'øktene i kopien merkes ut fra tiden i sonene');
    await h.a('pclose');ok(await p.isHidden('#sheet')&&/Ikke sendt, bare på denne enheten \| Klubbens vinterplan \(kopi\) \| 4 uker · 8 økter/.test(await T.list())&&/Delt med meg \| Klubbens vinterplan \| /.test(await T.list()),'den kan forlates uten spørsmål, og den delte ligger der som før',(await T.list()).slice(170,420));

    // bygge videre: ny økt, flytte, ta ut, sette inn en uke, nytt navn
    await T.draft('Klubbens vinterplan (kopi)');await h.ny('2001-01-03','run','15 min I1, 4 x 5 min I4 p 2 min, 10 min I1');await h.save();
    await h.se('2001-01-06','Lang');await h.x('move');await h.x('d:2001-01-07');await h.se('2001-01-09','FTP-bygger');await h.x('del');
    await p.locator('[data-a="wm:2001-01-15"]').click();await w(60);await h.x('ins');await w(80);await p.fill('[data-f="pname"]','Min vinter');await w(60);
    ok(/^5 uker · 8 økter/.test(await T.hint())&&(await h.names('2001-01-23')).join()==='FTP-bygger'&&!(await h.names('2001-01-16')).length&&await T.name()==='Min vinter','kopien kan bygges ut som du vil',await T.hint());
    await p.reload();await w(300);await h.open();ok(await T.name()==='Min vinter'&&/^5 uker · 8 økter/.test(await T.hint()),'og er der etter omlasting');
    await h.a('psave');await h.a('review');const sum=(await p.innerText('#xsB')).replace(/\s+/g,' ');ok(/Min vinter Ny · treningsplan, 5 uker/.test(sum)&&(await p.$$('#xs .rv')).length===1,'den står i oversikten som en ny plan',sum.slice(-90));
    s.log.length=0;await h.x('send');await h.sent();await h.x('ok');await w(250);
    const N=T.of('Min vinter')[0]||{children:[]},want=kids.filter(c=>c.id!==kids.find(x=>x.day===8).id).map(c=>({...c,day:c.day===5?6:c.day>=14?c.day+7:c.day,days:c.days===28?35:c.days})),nw=N.children.filter(c=>c.day===2&&c.type==='Run');
    ok(T.of('Min vinter').length===1&&N.duration_weeks===5&&nw.length===1&&lines(N.children.filter(c=>c!==nw[0]))===lines(want),'planen på intervals.icu har nøyaktig dette innholdet, med teksten og notatene uendret. Perioden følger med uka som er satt inn',N.children.length+' oppføringer');
    ok(shared()===org&&s.log.every(q=>q.m==='POST'&&/^\/(folders|workouts\/bulk)$/.test(q.path)),'den delte planen er ikke rørt',s.log.map(q=>q.m+' '+q.path).join(', '));

    // bygge videre etter at den er sendt: samme plan, ikke en til
    ok(/Mine planer på intervals\.icu \| .*Min vinter \| 5 uker.* \| Delt med meg/.test(await T.list())&&!/Ikke sendt, bare/.test(await T.list()),'etterpå ligger den blant planene dine');
    await T.open('Min vinter');await h.se('2001-01-07','Lang');await h.x('edit');await p.fill('.ob .obn input','Lang med kaffe');await h.save();await h.a('psave');s.log.length=0;await T.send();
    ok(T.of('Min vinter').length===1&&N.children.filter(c=>c.name==='Lang med kaffe').length===1&&N.children.length===11&&s.log.length===1&&s.log[0].m==='PUT'&&J(s.log[0].b)==='{"name":"Lang med kaffe"}','senere endringer går inn i den samme planen, og bare det som er endret, sendes',s.log.map(q=>q.m+' '+q.path+' '+J(q.b)).join(', '));

    // en til: ledig navn, også fra et utkast
    await T.open('Klubbens vinterplan');await h.a('pdup');const a=await T.name();await h.a('pclose');await p.locator('[data-a^="pdraft:"]').first().click();await w(60);await h.x('dup');const b=await T.name();await h.a('pclose');
    ok(a==='Klubbens vinterplan (kopi)'&&b==='Klubbens vinterplan (kopi 2)'&&(await T.plans()).length===2,'flere kopier får hvert sitt navn',a+' · '+b);
    for(let i=0;i<2;i++){await p.locator('[data-a^="pdraft:"]').first().click();await w(60);await h.x('del')}ok(!(await T.plans()).length,'et utkast kan fjernes');

    // en delt plan du bare begynner å endre, blir en kopi av seg selv
    await T.open('Klubbens vinterplan');await h.se('2001-01-02','FTP-bygger');await h.x('del');const c1=[await T.name(),await T.head(),await T.hint()];await p.keyboard.press('Control+z');await w(80);const c2=[await T.name(),await T.head()];
    ok(c1[0]==='Klubbens vinterplan (kopi)'&&/Lagre/.test(c1[1])&&/Dette er din egen kopi\. Originalen endres ikke/.test(c1[2])&&J(c2)===J(['Klubbens vinterplan','Planer · Dupliser · Legg i kalenderen']),'endrer du den delte rett fram, blir den din kopi, og angrer du, er den den delte igjen',J([c1,c2]));
    await h.se('2001-01-02','FTP-bygger');await h.x('del');await h.a('pclose');const ask=await p.isVisible('#sheet');await p.click('#shOk');await w(80);ok(ask&&(await T.plans()).map(x=>x.name).join()==='Klubbens vinterplan (kopi)','da blir du spurt før den forkastes');
    // kopien blir liggende når den er lagt i kalenderen
    await T.draft('Klubbens vinterplan (kopi)');await h.a('pplace');const tog=await p.locator('#xs [data-f="save"]').count();await h.x('ok');await w(120);const D2=await h.draft();
    ok(!tog&&Object.values(D2.plans).length===1&&Object.values(D2.add).length===10&&Object.values(D2.add).filter(x=>x.cat==='NOTE').length===3&&Object.values(D2.add).every(x=>x.type!=='NOTE'&&!('id' in x)),'lagt i kalenderen er notatene notater, og kopien ligger fortsatt blant planene',Object.values(D2.add).length+' oppføringer');
    ok(shared()===org&&!clean(h),'ingen feil, og de delte planene er som de var',clean(h));await h.c.close();

    // biblioteket: en delt økt kan ha samme nummer som en av dine
    const g=await start(browser,srv.url),q=g.p,F=[701,791];await q.evaluate(L=>localStorage.setItem('trakk.fav',JSON.stringify(L.map(n=>'w'+n))),F);
    await g.a('tab:bib');await q.waitForSelector('.lbg');await g.w(150);const fav=(await q.innerText('.lbg')).replace(/\s+/g,' ');await q.fill('[data-f="q"]','klubbens');await g.w(80);const nm=await q.$$eval('.lr .et b',l=>l.map(x=>x.textContent));
    await q.locator('.lr',{hasText:'Klubbens bakkedrag'}).click();await g.w(60);const got=await q.innerText('#xsT');await g.x('put');await g.x('d:2027-01-15');
    ok(got==='Klubbens bakkedrag'&&(await g.names('2027-01-15')).includes('Klubbens bakkedrag'),'en delt økt med samme nummer som en av dine, er den du får',got);
    ok(/^Favoritter 2 /.test(fav)&&/Sweetspot/.test(fav)&&/Klubbens spurter/.test(fav)&&nm.length===3,'favorittene er de samme som før',fav);
    await g.a('tab:bib');await q.fill('[data-f="q"]','håndkle');await g.w(80);ok(!(await q.$$('.lr')).length,'notater i mappene vises ikke som økter');await q.fill('[data-f="q"]','');

    // det en eldre versjon la igjen: notater som var tatt for økter, og en åpen kopi uten eier
    await q.evaluate(()=>new Promise((res,rej)=>{const r=indexedDB.open('trakk');r.onsuccess=()=>{const st=r.result.transaction('kv','readwrite').objectStore('kv'),it=(day,cat,type,name)=>({day,days:1,cat,type,name,desc:'',sec:0,tags:[]});
      st.get('planD').onsuccess=e=>{const D=e.target.result;D.plans={pgml:{name:'Gammel kopi',note:'',weeks:1,race:null,items:[it(0,'WORKOUT','NOTE','Husk'),it(1,'WORKOUT','Ride','Tur')]}};st.put(D,'planD');
        st.put({p:{id:'k3',name:'Klubbens vinterplan',note:'',weeks:1,race:null},D:{add:{na:{key:'na',uid:'a',cat:'WORKOUT',type:'NOTE',name:'Hviledag',desc:'',sec:0,date:'2001-01-02',end:'2001-01-02',time:'00:00:00',tags:[]}},mod:{},del:{},was:{},clash:{},lib:{},plans:{},weeks:1},mon:'2001-01-01',start:null,src:'Klubbens vinterplan',draft:null,sig:1},'planE').onsuccess=res}};r.onerror=rej}));
    await q.reload();await g.w(300);await g.open();const G=tools(g),o1=[await G.name(),await G.hint(),await q.locator('[data-d="2001-01-02"] .ev.note').count()];await g.a('psave');await g.w(80);
    ok(o1[0]==='Klubbens vinterplan'&&/^1 uke · 0 økter\. Dette er din egen kopi/.test(o1[1])&&o1[2]===1&&/Gammel kopi \| 1 uke · 1 økt/.test(await G.list()),'planer fra før oppdateringen virker, og notatene i dem er rettet',J(o1));
    ok(!clean(g),'ingen feil i nettleseren',clean(g));await g.c.close();
  },

  async kalenderplan({browser,srv}){
    console.log('22. Planer i kalenderen: startdato, jobb og ritt mens du planlegger, og ta ut en hel plan');
    const s=require('./icu').make('2027-01-13'),at=(d,x)=>s.put({start_date_local:d+'T00:00:00',type:null,...x}),n0=s.ev.length;
    at('2027-01-20',{category:'NOTE',name:'Jobb kveld',calendar_id:7,start_date_local:'2027-01-20T15:00:00',end_date_local:'2027-01-20T22:30:00'});at('2027-02-02',{category:'NOTE',name:'Jobb reise',calendar_id:7,end_date_local:'2027-02-12T00:00:00'});
    at('2027-01-30',{category:'RACE_B',name:'Vinterrittet',type:'Ride',moving_time:7200});at('2027-02-07',{category:'WORKOUT',name:'Min egen økt',type:'Ride',description:'- 1h 60%'});
    const h=await start(browser,srv.url,{s}),{p,w}=h,T=tools(h),cx=d=>p.$$eval('[data-d="'+d+'"] .cx',l=>l.map(x=>x.innerText.trim())),org=()=>J(s.ev.filter(e=>!/^trakk-/.test(e.uid||'')).map(e=>[e.id,e.name,e.start_date_local,e.end_date_local])),o0=org();
    await h.a('go:2027-01-18');await h.se('2027-01-20','Jobb kveld');const jt=await p.innerText('#xsB');ok(/kalender du abonnerer på/.test(jt)&&!await p.locator('#xs [data-x="del"],#xs [data-x="edit"]').count()&&/15:00–22:30/.test(await p.innerText('[data-d="2027-01-20"]')),'jobbkalenderen vises med klokkeslett, og kan ikke endres herfra',jt.replace(/\s+/g,' '));await h.close();
    await h.a('tab:plan');await p.waitForSelector('.pr');await T.open('Klubbens vinterplan');const sel=()=>p.inputValue('[data-f="pstart"]');
    ok(await sel()==='2027-01-18'&&/Jobb kveld 15:00–22:30/.test((await cx('2001-01-03'))[0])&&(await cx('2001-01-13')).join()==='Vinterrittet'&&(await cx('2001-01-16')).join()==='Jobb reise'&&(await cx('2001-01-25')).join()==='Jobb reise'&&!(await cx('2001-01-26')).length&&/18\. jan/.test(await p.innerText('[data-d="2001-01-01"]')),'planen starter neste mandag, med jobb og ritt fra kalenderen på dagene');
    ok(!/Min egen økt/.test(await p.innerText('.cg'))&&await p.locator('.bars button:nth-of-type(2) b').count()===1&&await T.head()==='Planer · Dupliser · Legg i kalenderen','ritt vises i ukeoversikten, og å se på datoer endrer ikke planen');
    await p.selectOption('[data-f="pstart"]','2027-01-25');await w(80);ok((await cx('2001-01-06')).join()==='Vinterrittet'&&/25\. jan/.test(await p.innerText('[data-d="2001-01-01"]')),'bytter du startdato, følger datoene og hendelsene med');
    await p.selectOption('[data-f="pstart"]','');await w(80);ok(!(await p.$$('.cx')).length,'planen kan også bygges uten dato');await p.selectOption('[data-f="pstart"]','2027-01-25');await w(60);
    await h.a('pdup');await p.selectOption('[data-f="pstart"]','2027-02-01');await h.a('pclose');await p.reload();await w(300);await h.open();await h.a('tab:plan');await p.waitForSelector('.pr');await T.draft('vinterplan (kopi)');ok(await sel()==='2027-02-01','datoen huskes i utkastet');
    // legg inn, send, og ta ut igjen
    await h.a('pplace');ok(await p.inputValue('#xs [data-f="start"]')==='2027-02-01','og brukes når planen legges i kalenderen');await h.x('ok');await w(100);await h.a('review');await h.x('send');await h.sent();await h.x('ok');await w(200);
    const mine=()=>s.ev.filter(e=>/^trakk-[0-9a-z]{8}-/.test(e.uid||''));ok(mine().length===11&&new Set(mine().map(e=>e.uid.slice(0,14))).size===1&&new Set(mine().map(e=>e.uid)).size===11,'alt i planen har samme merke');
    await h.a('go:2027-02-01');await h.se('2027-02-02','FTP-bygger');await h.x('move');await h.x('d:2027-02-03');await h.se('2027-02-03','FTP-bygger');await h.x('out');const q=(await p.innerText('#xs')).replace(/\s+/g,' ');
    ok(/Klubbens vinterplan \(kopi\) 8 økter/.test(q)&&/endres først når du har sett over/.test(q),'fra en økt kan hele planen tas ut, også når økta er flyttet',q);await h.x('ok');
    ok((await h.names('2027-02-07')).includes('Min egen økt')&&!(await h.names('2027-02-06')).includes('Lang'),'det som ikke hører til planen, blir liggende');await p.keyboard.press('Control+z');await w(80);ok((await h.names('2027-02-06')).includes('Lang'),'og det kan angres');
    // annen enhet: ingen navn husket. Fra lista over planer
    await p.evaluate(()=>localStorage.removeItem('trakk.planNavn'));await h.a('tab:plan');ok(/Planer \| Soner \| Pågående planer \| Klubbens vinterplan(?: \(kopi\))? \| Starter .* · 8 økter \| Ta ut/.test(await T.list()),'planen står øverst, under «Pågående planer», med navn også på en annen enhet',(await T.list()).slice(160,420));
    await p.locator('[data-a^="pout:"]').first().click();await w(60);await h.x('ok');await h.a('review');const rv=(await p.innerText('#xsB')).replace(/\s+/g,' ');ok((await p.$$('#xs .rg')).length>=1&&/Tas ut av kalenderen · 8 økter og 3 oppføringer/.test(rv),'oversikten samler det til én linje',rv.slice(100,330));
    await h.x('send');await h.sent();await h.x('ok');await w(200);ok(!mine().length&&org()===o0,'etter sending er planen borte, og alt annet er urørt');
    // sendt før planer ble merket, og noe er alt gjort eller passert
    const kids=s.fold.find(f=>f.id===2).children;for(const c of kids)s.put({start_date_local:K.addDays('2027-01-04',c.day)+'T00:00:00',category:c.type==='NOTE'?'NOTE':'WORKOUT',type:c.type==='NOTE'?null:c.type,name:c.name,description:c.description,moving_time:c.moving_time,uid:'gammel-'+c.id});
    await p.evaluate(()=>TraakkPlanDel.load());await h.a('tab:plan');await w(100);ok(/Planer \| Soner \| Pågående planer \| Åtte uker mot halvmaraton/.test(await T.list()),'en plan som ble lagt inn før denne oppdateringen, kjennes igjen på øktene');
    await p.locator('[data-a^="pout:"]').first().click();await w(60);const old=(await p.innerText('#xsB')).replace(/\s+/g,' ');await h.x('ok');await h.a('review');await h.x('send');await h.sent();await h.x('ok');const left=s.ev.filter(e=>/^gammel/.test(e.uid||'')).map(e=>e.start_date_local.slice(0,10));
    ok(/ligger før i dag, blir stående/.test(old)&&left.length>2&&left.every(d=>d<='2027-01-13'),'det som er gjort eller ligger før i dag, blir stående',left.join());
    // lagt inn av intervals.icu selv
    for(let i=0;i<4;i++)s.put({start_date_local:K.addDays('2027-03-01',i)+'T00:00:00',category:'WORKOUT',type:'Run',name:'Fra siden '+i,description:'- 30m 70% Pace',plan_applied:'2027-01-12T10:00:00',plan_folder_id:2});
    await p.evaluate(()=>TraakkPlanDel.load());await h.a('tab:kal');await h.a('go:2027-03-01');await h.se('2027-03-02','Fra siden');ok(await p.locator('#xs [data-x="out"]').count()===1,'planer lagt inn på intervals.icu kan også tas ut');await h.close();
    ok(!clean(h),'ingen feil',clean(h));await h.c.close();
  },

  async planretting({browser,srv}){
    console.log('Planer: konkurransen legges ikke inn to ganger, angre gir planen tilbake, og uker som settes inn, flytter konkurransedagen');
    const h=await start(browser,srv.url,{vp:{width:1280,height:900}}),{p,s,w}=h,T=tools(h),D=()=>h.draft(),races=async()=>Object.values((await D()).add).filter(x=>/^RACE/.test(x.cat));
    /* veiviseren foreslår løpet som står i kalenderen. Da ligger det der alt */
    await h.a('tab:plan');await p.waitForSelector('.pr');await h.a('wiz');const rd=await p.inputValue('[data-f="w:race"]');await h.a('wzok');await w(100);
    const nm=await T.name();await h.a('pplace');await w(80);const pt=(await p.innerText('#xsB')).replace(/\s+/g,' '),box=await p.$('#xs [data-f="race"]');await h.x('ok');await w(150);
    const n1=Object.keys((await D()).add).length;
    ok(rd==='2027-04-17'&&/«Fjordtriatlon» ligger alt i kalenderen/.test(pt)&&!box&&n1>20&&!(await races()).length,'står konkurransen alt i kalenderen den dagen, legges den ikke inn en gang til',pt.slice(0,160));
    /* angre: øktene går ut av kalenderen, og planen åpnes igjen */
    await p.keyboard.press('Control+z');await w(100);
    ok(await T.name()===nm&&/Planen er åpnet igjen/.test(await h.toast())&&!Object.keys((await D()).add).length,'angre etter «Legg i kalenderen» tar øktene ut og åpner planen igjen',await h.toast());
    /* planen starter i uka du er i: øktene på mandag og tirsdag er passert, og legges ikke inn */
    await h.a('pplace');await w(80);await p.selectOption('#xs [data-f="start"]','2027-01-11');await w(80);const pt2=(await p.innerText('#xsB')).replace(/\s+/g,' ');await h.x('ok');await w(150);
    const W2=Object.values((await D()).add).filter(x=>!x.cat||x.cat==='WORKOUT'),old2=W2.filter(x=>x.date<'2027-01-13'),wk2a=W2.filter(x=>x.date>='2027-01-13'&&x.date<='2027-01-17');
    ok(/\d+ økt(er)? ligger på dager som er passert, og legges ikke inn/.test(pt2)&&!old2.length&&wk2a.length>0&&W2.length>20,'starter planen i uka du er i, legges ikke øktene på dagene som er passert, inn',pt2.slice(0,150)+' · '+old2.length+' / '+wk2a.length);
    await p.keyboard.press('Control+z');await w(100);
    /* en uke settes inn foran: konkurransen kommer en uke senere, og angre flytter den tilbake */
    const day0=await p.evaluate(()=>TraakkPlanDel.st.ed.p.race.day),wk0=await p.evaluate(()=>TraakkPlanDel.st.ed.p.weeks);
    await p.locator('#plan [data-a^="wm:"]').first().click();await w(60);await h.x('ins');await w(80);
    const day1=await p.evaluate(()=>TraakkPlanDel.st.ed.p.race.day),wk1=await p.evaluate(()=>TraakkPlanDel.st.ed.p.weeks);
    await h.a('pplace');await w(80);const end1=await p.inputValue('#xs [data-f="end"]');
    /* løpet går en annen ukedag enn i planen: arket sier hvor konkurransen havner */
    const other=await p.evaluate(d=>{const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+1);return x.toISOString().slice(0,10)},end1);await p.fill('#xs [data-f="end"]',other);await w(100);
    const pk=(await p.innerText('#xsB')).replace(/\s+/g,' ');
    ok(/I planen ligger konkurransen på en (man|tirs|ons|tors|fre|lør|søn)dag, så den havner /.test(pk),'velger du en konkurransedato på en annen ukedag enn planens, sier arket hvor konkurransen havner',pk.slice(pk.indexOf('I planen'),pk.indexOf('I planen')+130));
    await h.close();
    await p.keyboard.press('Control+z');await w(80);const day2=await p.evaluate(()=>TraakkPlanDel.st.ed.p.race.day),wk2=await p.evaluate(()=>TraakkPlanDel.st.ed.p.weeks);
    ok(day1===day0+7&&wk1===wk0+1&&day2===day0&&wk2===wk0&&end1!==rd,'en uke som settes inn foran konkurransen, flytter konkurransedagen med, og angre flytter den tilbake',[day0,day1,day2,end1].join(' · '));
    /* biblioteket ved siden av planen: økta havner i planen, og planen blir stående åpen */
    if(!(await p.$('.sidep')))await h.a('side');await p.waitForSelector('.sidep .lr');
    const libName=(await p.innerText('.sidep .lr b')).trim();await p.locator('.sidep .lr').first().click();await w(80);
    const put=(await p.innerText('#xs [data-x="put"]')).trim();await h.x('put');await w(80);await p.locator('#xs [data-x^="d:2001-01-0"]').nth(2).click();await w(120);
    const inPlan=await p.evaluate(n=>Object.values(TraakkPlanDel.st.ed.D.add).filter(x=>x.name===n).map(x=>x.date),libName),cal=Object.values((await D()).add);
    ok(put==='Legg i planen'&&await T.name()===nm&&inPlan.length>=1&&inPlan.every(d=>d<'2002')&&!cal.length,'en økt fra biblioteket ved siden av planen havner i planen, ikke i kalenderen',put+' · '+J(inPlan));
    await h.a('psave');await w(100);const pl=await T.plans();
    /* «Lagre» og så angre: planen åpnes igjen i stedet for å bli borte */
    await h.a('tab:kal');await p.keyboard.press('Control+z');await w(100);
    ok(pl.length===1&&await T.name()===nm&&!(await T.plans()).length,'angre etter «Lagre» åpner planen igjen i stedet for å la den bli borte',pl.length+' → '+(await T.plans()).length);
    await h.a('pclose');await p.click('#shAlt');await w(80);
    /* et utkast som er delvis sendt, husker mappa si når det endres */
    const two=await p.evaluate(()=>{const P=TraakkPlanDel,st=P.st;st.D.plans.px={name:'Halvveis',note:'',weeks:1,items:[{cat:'WORKOUT',type:'Ride',name:'Rolig',desc:'- 30m 60%',sec:1800,day:0,tags:[]}],fid:4242,sent:true};P.keep();return Object.keys(st.D.plans).length});
    await h.a('tab:plan');await p.locator('[data-a^="pdraft:"]',{hasText:'Halvveis'}).first().click();await w(60);await h.x('open');await w(80);
    await p.fill('[data-f="pname"]','Halvveis 2');await p.keyboard.press('Tab');await w(60);await h.a('psave');await w(100);
    const kept=(await T.plans()).find(x=>/Halvveis/.test(x.name));
    ok(two===1&&kept&&kept.fid===4242&&kept.sent===true&&kept.name==='Halvveis 2','et utkast som er delvis sendt, husker mappa si når du endrer det, så planen ikke lages to ganger',kept&&J([kept.name,kept.fid,kept.sent]));
    await p.evaluate(()=>{const P=TraakkPlanDel;delete P.st.D.plans.px;P.keep();P.paint()});await w(60);
    /* perioden i årshjulet kan åpnes, og lange oppføringer fra kalendere du abonnerer på, står på dagene */
    await h.a('tab:kal');await p.locator('.blks button',{hasText:'Grunntrening'}).first().click();await w(100);
    const per=await p.isVisible('#xs')?(await p.innerText('#xs')).replace(/\s+/g,' '):'';await h.close();
    ok(/Grunntrening/.test(per),'en periode i årshjulet kan åpnes med et trykk',per.slice(0,80));
    const vis=await p.evaluate(()=>{const P=TraakkPlanDel,st=P.st,m=st.mon,K=P.K;st.base.push({key:'cx',id:'cx',cat:'NOTE',type:'',name:'Ferie fra jobbkalenderen',desc:'',date:K.addDays(m,1),end:K.addDays(m,9),time:'00:00:00',tags:[],cal:{name:'Jobb'},lock:true});P.paint();
      return [1,5,9].map(i=>[...document.querySelectorAll('[data-d="'+K.addDays(m,i)+'"] .ev')].some(e=>/Ferie fra jobbkalenderen/.test(e.textContent)))});
    ok(vis.every(Boolean),'en lang oppføring fra en kalender du abonnerer på, står på hver av dagene',J(vis));
    /* Ctrl+Z utenfor kalenderen angrer ikke noe du ikke ser */
    await h.a('go:2027-01-11');await h.plus('2027-01-15');await h.x('note');await p.fill('#xs [data-f="name"]','Husk lykt');await h.x('ok');await w(80);const c1=await h.count();await h.a('tab:bib');await p.keyboard.press('Control+z');await w(80);const c2=await h.count();await h.a('tab:kal');await p.keyboard.press('Control+Shift+z');await w(60);const c3=await h.count();await p.keyboard.press('Control+z');await w(80);
    ok(c1>=1&&c2===c1&&c3===c1&&await h.count()<c1,'Ctrl+Z angrer bare der du ser hva som angres, og ikke med Shift',[c1,c2,c3,await h.count()].join(' · '));
    /* langt fram i kalenderen virker pilene fortsatt */
    const far=await p.evaluate(()=>{const P=TraakkPlanDel,K=P.K;P.st.mon=K.addDays(K.monday(P.today()),7*70);P.paint();return P.st.mon});
    await h.a('wk:-1');const far2=await p.evaluate(()=>TraakkPlanDel.st.mon);await h.a('wk:1');await h.a('wk:1');const far3=await p.evaluate(()=>TraakkPlanDel.st.mon);
    ok(await p.evaluate(([a,b,c])=>{const K=TraakkPlanDel.K;return K.diffDays(a,b)===7&&K.diffDays(c,a)===7},[far,far2,far3]),'langt fram i kalenderen går «Uka før» og «Uka etter» én uke om gangen',[far,far2,far3].join(' · '));
    await h.a('now');
    /* biblioteket: stjerna følger en ny økt når den er sendt, og endringer på en sendt økt vises med en gang */
    await h.a('tab:bib');await h.a('newlib');await h.x('s:ride');await p.waitForSelector('#plan .ob');await p.fill('#obQ','30 min I2');await h.a('quick');await p.fill('[data-f="name"]','Min rulleøkt');await p.keyboard.press('Tab');await h.save();await w(100);
    const star0=await p.evaluate(()=>{const x=TraakkPlanDel.library().find(x=>x.name==='Min rulleøkt');return x&&x.fav});await T.send();
    await p.waitForFunction(()=>{const x=TraakkPlanDel.library().find(x=>x.name==='Min rulleøkt');return x&&x.wid},null,{timeout:8000}).catch(()=>{});
    const L1=await p.evaluate(()=>{const x=TraakkPlanDel.library().find(x=>x.name==='Min rulleøkt');return x&&{wid:!!x.wid,fav:x.fav,src:x.src,id:x.id}});
    ok(star0&&L1&&L1.wid&&L1.fav&&L1.src==='mine','en ny bibliotekøkt er favoritt, og beholder stjerna når den er sendt',J(L1));
    await h.a('tab:bib');await p.locator('.lr',{hasText:'Min rulleøkt'}).first().click();await w(60);await h.x('edit');await p.waitForSelector('#plan .ob');await p.fill('[data-f="name"]','Min rulleøkt 2');await p.keyboard.press('Tab');await h.save();await w(100);
    const L2=await p.evaluate(()=>TraakkPlanDel.library().filter(x=>/^Min rulleøkt/.test(x.name)).map(x=>[x.name,!!x.fresh,x.id]));
    await p.locator('.lr',{hasText:'Min rulleøkt 2'}).first().click();await w(60);await h.x('edit');await p.waitForSelector('#plan .ob');await p.check('[data-f="indoor"]');await h.save();await w(100);
    const L3=Object.values((await D()).lib);
    ok(L2.length===1&&L2[0][0]==='Min rulleøkt 2'&&L2[0][1]&&L2[0][2]===L1.id&&L3.length===1&&L3[0].name==='Min rulleøkt 2'&&L3[0].indoor===true,'en endret bibliotekøkt vises med det nye navnet før den er sendt, og neste endring bygger på den første',J(L2)+' · '+J(L3.map(x=>[x.name,x.indoor])));
    /* farten som foreslås på sykkel i en konkurranse, følger FTP og distansen */
    const V=await p.evaluate(()=>{const P=TraakkPlanDel,f0=P.S.ftp,at=(f,m)=>{P.S.ftp=f;return P.goalOf('ride',m,true)},r=[at(180,40000),at(250,40000),at(320,40000),at(250,90000),at(250,180000),at(0,40000)];P.S.ftp=f0;return r});
    ok(V[0]<V[1]&&V[1]<V[2]&&V[4]<V[3]&&V[3]<V[1]&&V.every(v=>v>=25&&v<=42&&v*2===Math.round(v*2)),'foreslått sykkelfart i en konkurranse øker med FTP og synker med distansen',V.join(' · '));
    ok(!p.errs.length&&!s.bad.length,'ingen feil i nettleseren',[...p.errs,...s.bad].join(' | '));
  },

  async egenplan({browser,srv}){
    console.log('21. Planer: endre en plan som ligger på intervals.icu');
    let e=anyPlan(700,2027);ok(!e,'700 tilfeldige planer blir nøyaktig som vist, også etter brudd og når noe annet er endret der',e.slice(0,900));
    const h=await start(browser,srv.url),{p,s,w}=h,T=tools(h),F=s.fold.find(f=>f.id===2),rest=()=>J(s.fold.filter(f=>f!==F)),r0=rest(),ids=n=>F.children.filter(c=>c.name===n).map(c=>c.id),was=J(F);
    await h.a('tab:plan');await p.waitForSelector('.pr');await T.open('Åtte uker mot halvmaraton');
    ok(/^8 uker · 24 økter · .+\. Endre den her, eller dupliser den/.test(await T.hint())&&await T.head()==='Planer · Dupliser · Legg i kalenderen','din egen plan åpnes slik den er',await T.hint());
    await h.a('pclose');ok(await p.isHidden('#sheet')&&!(await T.plans()).length,'å se på den endrer ingenting');

    // endre på stedet
    await T.open('Åtte uker mot halvmaraton');const [r1]=ids('Rolig'),[t1,t2]=ids('Terskel'),[l1]=ids('Langtur');
    await h.se('2001-01-04','Terskel');await h.x('move');await h.x('d:2001-01-05');await h.se('2001-01-02','Rolig');await h.x('edit');await p.fill('.ob .obn input','Rolig med stigningsløp');await h.save();
    await h.se('2001-01-11','Terskel');await h.x('del');await h.plus('2001-01-08');await h.x('note');await p.fill('#xs [data-f="name"]','Reiseuke');await h.x('ok');await h.a('addwk');await w(60);
    ok(/Endringene lagres i planen på intervals\.icu når du sender/.test(await T.hint())&&/Lagre/.test(await T.head())&&(await p.$$('.cg .ev.chg')).length===3,'endringene markeres, og det står hvor de havner',await T.hint());
    await h.se('2001-01-05','Terskel');const ev=await p.innerText('#xsB');await h.close();ok(/Ikke sendt til intervals\.icu ennå\. Endret: dato\./.test(ev),'økta viser hva som er endret');
    await p.reload();await w(300);await h.open();ok(/^9 uker · 23 økter/.test(await T.hint())&&(await h.names('2001-01-05')).join()==='Terskel','alt er der etter omlasting',await T.hint());
    await h.a('psave');await w(80);const L=await T.list();ok(/Ikke sendt, bare på denne enheten \| Åtte uker mot halvmaraton \| nå 9 uker, 1 ny, 2 endret, 1 fjernet \| /.test(L)&&!/Mine planer/.test(L)&&J(F)===was,'planen står ett sted, med det som er endret',L.slice(170,330));
    await T.draft('Åtte uker');await h.a('pclose');ok(await p.isHidden('#sheet')&&(await T.plans()).length===1,'utkastet kan åpnes og lukkes uten spørsmål');

    // se over: nøyaktig hva som endres, og hver endring kan angres
    await h.a('review');ok(/Åtte uker mot halvmaraton\s+Endret treningsplan · nå 9 uker, 1 ny, 2 endret, 1 fjernet/.test(await p.innerText('#xs .rg')),'oversikten viser planen samlet');
    await p.locator('#xs [data-x^="grp:p|"]').click();await w(60);const rv=(await p.innerText('#xs .rvl')).replace(/\s+/g,' ');
    ok((await p.$$('#xs .rv')).length===4&&/Flyttes fra uke 1, torsdag til uke 1, fredag/.test(rv)&&/Navn: «Rolig» → «Rolig med stigningsløp»/.test(rv)&&/Terskel Fjernes · uke 2, torsdag/.test(rv)&&/Reiseuke Ny · uke 2, mandag/.test(rv),'og hver endring for seg når du åpner den',rv);
    await p.locator('#xs .rv.del [data-x^="drop:q|"]').click();await w(60);ok((await p.$$('#xs .rv')).length===3&&/1 ny, 2 endret$/.test((await p.innerText('#xs .rgh small')).trim()),'én endring kan angres');
    s.log.length=0;await h.x('send');await h.sent();const done=await p.innerText('#xsB');await h.x('ok');await w(250);
    const by=i=>F.children.find(c=>c.id===i),org=JSON.parse(was).children;
    ok(F.duration_weeks===9&&by(t1).day===4&&by(r1).name==='Rolig med stigningsløp'&&by(t2).day===10&&F.children.filter(c=>c.type==='NOTE').map(c=>c.day+c.name).sort().join()==='0Husk å sove,7Reiseuke'&&F.children.length===26,'planen på intervals.icu er oppdatert',F.children.length+' oppføringer');
    ok(J(s.log.map(q=>[q.m,q.path.replace(/\d+$/,'n'),q.path.includes('bulk')?q.b.length:q.b]))===J([['PUT','/folders/n',{duration_weeks:9}],['POST','/workouts/bulk',1],['PUT','/workouts/n',{name:'Rolig med stigningsløp'}],['PUT','/workouts/n',{day:4}]])&&org.filter(c=>![r1,t1].includes(c.id)).every(c=>J(c)===J(by(c.id)))&&rest()===r0,'bare det som er endret, er sendt, og alt annet er urørt',s.log.map(q=>q.m+' '+q.path+' '+J(q.b).slice(0,60)).join(' · '));
    ok(/1 endring er sendt/.test(done)&&/Mine planer på intervals\.icu \| Åtte uker mot halvmaraton \| 9 uker/.test(await T.list())&&!(await T.plans()).length,'og utkastet er borte');

    // endret begge steder: stopper og viser det før noe sendes
    await T.open('Åtte uker');await h.se('2001-01-07','Langtur');await h.x('edit');await p.fill('.ob .obn input','Langtur med venner');await h.save();await h.se('2001-01-09','Rolig');await h.x('del');await h.a('psave');
    by(l1).name='Langtur i skogen';by(l1).tags=['lett'];const add={...by(l1),id:9901,day:20,name:'Lagt til på nettsiden'};F.children.push(add);s.log.length=0;
    await h.a('review');await h.x('send');await p.waitForSelector('#xs .tip.w');const c=(await p.innerText('#xsB')).replace(/\s+/g,' ');
    ok(!s.log.length&&/Noe er endret på intervals\.icu siden sist\. Se over en gang til/.test(c)&&/Langtur med venner Endret · uke 1, søndag · Navn: «Langtur i skogen» → «Langtur med venner» Er også endret på intervals\.icu \(navn\)\. Sender du, er det dette som gjelder/.test(c),'er det samme endret der, stopper sendingen og viser det',c.slice(0,420));
    await h.x('send');await h.sent();await h.x('ok');await w(250);
    ok(by(l1).name==='Langtur med venner'&&by(l1).tags.join()==='lett'&&F.children.includes(add)&&F.children.length===26,'etter et ja gjelder det du ser, og det som ble lagt til der, er der fortsatt');

    // brudd og feil underveis
    await T.open('Åtte uker');for(const d of ['2001-01-03','2001-01-10']){await h.ny(d,'ride','30 min I2');await h.save()}await h.se('2001-01-14','Langtur');await h.x('move');await h.x('d:2001-01-13');await h.se('2001-01-21','Langtur');await h.x('del');
    await h.se('2001-01-16','Rolig');await h.x('edit');await p.fill('.ob .obn input','Rolig tur');await h.save();await h.a('psave');
    for(const [m,path] of [['POST',/workouts\/bulk$/],['PUT',/workouts\/\d+$/],['DELETE',/workouts\/\d+$/]])s.fail.push({m,path,n:1,how:'after'});let tries=0;await h.a('review');
    for(;tries<6&&await p.locator('#xs [data-x="send"]').count();tries++){await h.x('send');await p.waitForFunction(()=>!TraakkPlanDel.sending());await w(80)}
    const txt=await p.innerText('#xsB');await h.x('ok');await w(200);
    ok(tries===4&&/er sendt/.test(txt)&&F.children.filter(c=>c.type==='Ride').length===2&&F.children.length===27&&F.children.filter(c=>c.name==='Langtur'&&c.day===12).length===1&&F.children.filter(c=>c.name==='Rolig tur').length===1,'etter tre brudd er alt framme én gang',tries+' forsøk, '+F.children.length+' oppføringer');
    await T.open('Åtte uker');await h.se('2001-01-03','Rolig 30 min');await h.x('del');await h.se('2001-01-23','Rolig');await h.x('edit');await p.fill('.ob .obn input','Avvist');await h.save();await h.a('psave');
    s.fail.push({m:'PUT',path:/workouts\/\d+$/,n:1,how:422,error:'ugyldig'});await h.a('review');await h.x('send');await p.waitForSelector('#xs .tip.w');const no=(await p.innerText('#xs .tip.w')).replace(/\s+/g,' '),left=(await T.plans())[0];
    ok(/Avvist .*ugyldig/.test(no)&&Object.keys(left.D.mod).length===1&&!Object.keys(left.D.del).length,'blir én økt avvist, går resten fram, og den står igjen med grunnen',no);
    s.stale=true;await h.x('send');await h.sent();await h.x('ok');await T.open('Åtte uker');await h.se('2001-01-25','Terskel');await h.x('edit');await h.a('sel:0');await h.a('inc:len:0');await h.save();await h.a('psave');await h.a('review');await h.x('send');await h.sent();
    const chk=(await p.innerText('#xsB')).replace(/\s+/g,' ');s.stale=false;await h.x('ok');ok(/Sendt, men sjekk dette/.test(chk)&&/Terskel/.test(chk),'leser intervals.icu stegene annerledes, får du vite det',chk.slice(0,220));

    // lagt i kalenderen med endringer: du velger om planen også skal endres
    await T.open('Åtte uker');await h.se('2001-01-05','Terskel');await h.x('del');await h.a('pplace');await p.selectOption('#xs [data-f="start"]','2027-04-19');await w(60);const on=await p.isChecked('#xs [data-f="save"]');await p.uncheck('#xs [data-f="save"]');await h.x('ok');await w(120);
    const A=Object.values((await h.draft()).add);ok(on&&!(await T.plans()).length&&A.length>20&&A.filter(x=>x.cat==='WORKOUT').every(x=>x.tags.length)&&A.every(x=>!('id' in x)),'endringer kan gjelde bare kalenderen, og øktene merkes når de legges inn',A.length+' oppføringer');
    await p.keyboard.press('Control+z');await w(80);
    const bk=await p.inputValue('[data-f="pname"]').catch(()=>''),bkT=await h.toast(),bkN=await h.names('2001-01-05');
    ok(/^Åtte uker/.test(bk)&&/Planen er åpnet igjen/.test(bkT)&&!bkN.includes('Terskel')&&!Object.keys((await h.draft()).add).length,'angrer du innleggingen, åpnes planen igjen med endringene dine, så ingenting er tapt',bk+' · '+bkT);
    await h.a('pplace');await h.x('ok');await w(120);ok((await T.plans()).length===1&&Object.keys((await h.draft()).add).length>20,'eller begge deler');
    await p.keyboard.press('Control+z');await w(80);await h.a('pclose');await p.click('#shAlt');await w(80);

    // en økt lagres i biblioteket mens planen er åpen
    await h.a('tab:plan');await T.open('Åtte uker');await h.se('2001-01-05','Terskel');await h.x('edit');await h.a('lib');await w(80);const B1=await h.draft(),E2=await dbGet(p,'kv','planE');await h.a('cancel');await h.a('pclose');
    ok(Object.values(B1.lib).map(x=>x.name).join()==='Terskel'&&!Object.keys(E2.D.lib).length&&!(await T.plans()).length,'en økt du lagrer i biblioteket fra en plan, havner i biblioteket');await T.send();
    ok(s.fold.some(f=>f.type==='FOLDER'&&f.name!=='Mine rulleøkter'&&!f.owner&&f.children.some(c=>c.name==='Terskel')),'og sendes');

    // planen er borte der, eller nøkkelen er byttet: det du har, blir en ny plan
    await h.a('tab:plan');await T.open('Åtte uker');await h.se('2001-01-05','Terskel');await h.x('del');await h.a('psave');const n0=F.children.length;s.fold.splice(s.fold.indexOf(F),1);s.log.length=0;
    await h.a('review');await h.x('send');await p.waitForSelector('#xs .tip.w');const gone=(await p.innerText('#xsB')).replace(/\s+/g,' ');
    ok(!s.log.length&&/finnes ikke lenger på intervals\.icu\. Sender du, lagres det du har, som en ny plan/.test(gone)&&/Ny · treningsplan/.test(gone),'er planen slettet der, får du velge om den skal lagres som ny',gone.slice(0,240));
    await h.x('send');await h.sent();await h.x('ok');await w(250);const Q=T.of('Åtte uker mot halvmaraton');ok(Q.length===1&&Q[0]!==F&&Q[0].children.length===n0-1,'og ingenting går tapt',Q.length&&Q[0].children.length);
    await T.open('Åtte uker');await h.a('addwk');await h.a('psave');await T.open('Åtte uker');await h.x('open');await h.a('addwk');await p.evaluate(()=>{TraakkPlanDel.S.key='enannen';TraakkPlanDel.fresh();TraakkPlanDel.paint()});await w(100);
    const [P1]=await T.plans(),E1=await dbGet(p,'kv','planE');ok(!P1.on&&P1.items.length===n0-1&&!E1.on&&Object.keys(E1.D.add).length===n0-1&&/^11 uker/.test(await T.hint()),'med en ny nøkkel beholdes planen som din egen',await T.hint());
    ok(!clean(h),'ingen feil, og ingen kall ble avvist',clean(h));await h.c.close();

    // rett fra lista
    const l=await start(browser,srv.url),Y=tools(l);await l.a('tab:plan');await l.p.waitForSelector('.pr');const nb=await l.p.locator('.prd').count(),np=await l.p.locator('.pr').count();await l.a('pcopy:3');
    ok(nb===np&&np===2&&await Y.name()==='Klubbens vinterplan (kopi)'&&(await Y.plans()).length===1&&(await Y.plans())[0].items.filter(x=>x.cat==='WORKOUT').every(x=>x.tags.length===1),'«Dupliser» står ved hver plan i lista også');
    // en plan som sto åpen da appen ble oppdatert, og som ikke er endret, skal ikke se endret ut
    await l.a('pclose');await l.a('popen:3');await l.w(100);await l.p.evaluate(()=>new Promise(r=>{const o=indexedDB.open('trakk',1);o.onsuccess=()=>{const s=o.result.transaction('kv','readwrite').objectStore('kv');s.get('planE').onsuccess=q=>{const e=q.target.result;delete e.by;for(const x of Object.values(e.D.add))if(x.cat==='NOTE'){x.cat='WORKOUT';x.type='NOTE'}
      let h=5381;for(const c of JSON.stringify([e.p.name,e.p.weeks,e.D.add]))h=(Math.imul(h,33)^c.charCodeAt(0))>>>0;e.sig=h;s.put(e,'planE').onsuccess=()=>{o.result.close();r()}}}}));
    await l.p.reload();await l.w(300);await l.p.click('#bPlan');await l.p.waitForSelector('.prd');await l.a('popen:3');ok(/Dupliser/.test(await Y.head()),'en delt plan som sto åpen ved oppdateringen, kan også dupliseres',await Y.head());await l.c.close();

    // smal telefon: knappene øverst står på én linje og innenfor skjermen
    const v=await start(browser,srv.url,{vp:{width:320,height:640},touch:true}),V=tools(v);await v.a('tab:plan');await v.p.waitForSelector('.pr');await V.open('Klubbens vinterplan');
    const hb=await v.p.$$eval('.ped button',l=>l.map(b=>{const r=document.createRange();r.selectNodeContents(b);const q=[...r.getClientRects()].filter(x=>x.width);return {t:b.innerText,one:new Set(q.map(x=>Math.round(x.top))).size===1,in:b.getBoundingClientRect().right<=innerWidth}}));
    ok(hb.every(b=>b.one&&b.in)&&hb.map(b=>b.t).join()==='Planer,Dupliser,Legg inn'&&await v.fits(),'på en smal telefon står knappene på én linje',J(hb));await v.c.close();

    // uten nett: ett forsøk, ikke hundrevis, og «Prøv igjen»
    const k=await start(browser,srv.url),z=k.p;let n=0;await z.route(/\/folders$/,r=>{n++;return n<2?r.abort():r.fallback()});await k.a('tab:plan');await k.w(700);const n1=n,t1b=await z.innerText('#plB .hint.warn');await k.a('folders');await z.waitForSelector('.pr');
    ok(n1===1&&/Fikk ikke kontakt med intervals\.icu\. Prøv igjen/.test(t1b)&&n===2,'uten nett spør planleggeren én gang, og du kan prøve igjen',n1+' kall');await k.c.close();
  }};
};
