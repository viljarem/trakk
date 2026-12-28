// Pågående planer: en plan som ligger i kalenderen, endres videre og oppdateres der. Notatet mens du planlegger, og CTL framover. Alt innhold er oppdiktet.
const K=require('../plan/kjerne.js');const {dbGet}=require('./helpers');
const J=JSON.stringify;

/* Tilfeldige planer som legges i kalenderen, endres begge steder og oppdateres. Reglene som alltid skal gjelde:
   – kalenderen blir lik planen fra i dag av, bortsett fra det du selv har endret der og ikke valgte å bytte
   – det som er gjort eller passert, og det som ikke hører til planen, er helt urørt
   – en ny oppdatering rett etterpå har ingenting å gjøre */
function anySync(rounds,seed){
  const R=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff,pick=a=>a[Math.floor(R()*a.length)],int=(a,b)=>a+Math.floor(R()*(b-a+1)),T='2027-01-13',M=K.monday(T);
  const TXT=['- 1h 65-75%','- 30m Z2 Pace','Tekst\n\n- 15m 60%\n\n3x\n- 8m 90%\n- 2m 50%','','Bare tekst'];let u=0,asks=0,mods=0,found=0,other=0,twins=0;
  const S0=seed,uid=()=>'trakk-abcdefgh-'+S0+'x'+(++u),item=d=>{const n=R()<.12;return {day:d,days:n?pick([1,7,14]):1,cat:n?'NOTE':'WORKOUT',type:n?'':pick(['Ride','Run','WeightTraining']),name:pick(['Rolig','Terskel','Lang','Styrke']),desc:pick(TXT),sec:n?0:pick([0,1800,3600]),dist:0,load:null,tags:pick([[],['lett'],['hard','x']]),indoor:R()<.2,target:'AUTO',carbs:pick([null,60]),color:null}};
  const main=x=>J([x.cat,x.type,x.name,x.desc.trim(),(x.tags||[]).slice().sort(),!!x.indoor,x.carbs||null]),evL=e=>J([e.date,K.diffDays(e.end,e.date)+1])+main(e),itL=(s,x)=>J([K.addDays(s,x.day+(x.off||0)),x.days])+main(x);
  for(let t=0;t<rounds;t++)try{
    const W=int(1,6),start=K.addDays(M,7*int(-3,2)),p={name:'Plan',note:'',weeks:W,race:null,items:Array.from({length:int(1,18)},()=>item(int(0,7*W-1))).sort((a,b)=>a.day-b.day)},to=R()<.3?int(1,W):0;
    let base=[],D=K.EMPTY(),id=100;const cal=()=>K.view(base,D).map(e=>({...e,done:e.fin||null})),put=e=>base.push({...e,id:++id,key:'e'+id});
    for(let i=int(0,4);i--;)put({uid:'annet-'+i,cat:'WORKOUT',type:'Ride',name:'Egen økt',desc:'',sec:3600,dist:0,load:null,tags:[],indoor:false,target:'AUTO',carbs:null,time:'00:00:00',date:K.addDays(M,int(-10,30)),end:''});for(const e of base)e.end=e.date;
    const own=J(base),opt=(s,n)=>({g:'abcdefgh',start:s,to:n,today:T,uid,tag:null}),keep=(r,p,s,n)=>({name:p.name,start:s,weeks:p.weeks,to:n,items:r.items});
    const r0=K.planSync({start,items:[]},p,cal(),opt(start,to));if(r0.mod.length||r0.del.length||r0.ask.length)return 'runde '+t+': en ny plan endrer noe som ligger der';
    for(const a of r0.add)put({...a.ev});let L=keep(r0,p,start,to);
    /* alt fram til i går lå der alt fra før. Noe av det er gjort */
    for(const x of L.items)if(!x.u&&(!to||Math.floor(x.day/7)<to)&&R()<.8){const e=K.placePlan({name:'Plan',items:[x]},start,uid)[0];put(e);x.u=e.uid}
    for(const e of base)if(/^trakk/.test(e.uid)&&e.date<=T&&K.isW(e)&&R()<.6)e.fin={sec:1};
    const again=K.planSync(L,p,cal(),opt(start,to));if(again.add.length+again.mod.length+again.del.length+again.ask.length)return 'runde '+t+': noe å gjøre rett etter at planen er lagt inn: '+J(again);
    /* du endrer noe i kalenderen */
    const touched=new Set();for(let i=int(0,3);i--;){const e=pick(cal().filter(e=>/^trakk/.test(e.uid)&&!e.done&&e.end>=T));if(!e)break;touched.add(e.uid);const op=int(0,2);if(op===0)K.remove(D,e.key,base);else if(op===1)K.change(D,base,e.key,K.moveTo(e,K.addDays(T,int(0,20))));else K.change(D,base,e.key,{name:'Mitt navn '+i})}
    /* og noe i planen */
    const q={...p,items:p.items.map(x=>({...x}))};for(let i=int(0,6);i--;){const x=pick(q.items),op=int(0,5);
      if(op===0||!x)q.items.push(item(int(0,7*q.weeks-1)));else if(op===1)q.items.splice(q.items.indexOf(x),1);else if(op===2)x.day=int(0,7*q.weeks-1);else if(op===3)Object.assign(x,{desc:pick(TXT),carbs:pick([null,45])});else if(op===4)x.name='Nytt '+i;
      else{const w=int(0,q.weeks-1);for(const y of q.items)if(y.day>=7*w)y.day+=7;q.weeks++}}
    q.items.sort((a,b)=>a.day-b.day);const s2=R()<.2?K.addDays(start,7*int(1,2)):start,to2=R()<.3?0:to,use=R()<.5,before=cal(),r=K.planSync(L,q,before,opt(s2,to2));asks+=r.ask.length;mods+=r.mod.length;
    /* det du har endret i kalenderen selv, tas bare med når du velger det */
    const was0=new Map(base.map(e=>[e.key,e])),mineF=e=>['name','date'].filter(k=>was0.get(e.key)&&was0.get(e.key)[k]!==e[k]),bef=new Map(before.map(e=>[e.key,e]));
    for(const a of r.mod){const f=mineF(bef.get(a.key)).find(k=>k in a.patch);if(f)return 'runde '+t+': bytter '+f+' som du har endret i kalenderen, uten å spørre'}
    for(const a of r.del)if(mineF(bef.get(a.key)).length)return 'runde '+t+': tar ut en økt du har endret i kalenderen, uten å spørre';
    for(const a of r.add){const x=L.items.find(x=>x.u&&!bef.has('n'+x.u)&&!before.some(e=>e.uid===x.u)&&K.addDays(L.start,x.day+(x.off||0))===a.date&&x.name===a.name&&x.desc===a.ev.desc&&x.type===a.ev.type);if(x&&s2===start&&!q.items.some(y=>y!==x&&y.day===x.day&&y.name===x.name&&y.desc===x.desc))return 'runde '+t+': legger inn igjen en økt du har tatt ut av kalenderen'}
    for(const l of [r.add,r.mod,r.del,...(use?[r.ask]:[])])for(const a of l){if(a.k==='add')D.add[a.ev.key]=a.ev;else if(a.k==='mod')K.change(D,base,a.key,a.patch);else K.remove(D,a.key,base)}
    const now=cal(),fixed=e=>e.done||e.end<T||!/^trakk/.test(e.uid),old=l=>l.filter(e=>fixed(e)).map(e=>e.uid+evL(e)).sort().join('\n');
    const cut=new Set([...r.del,...r.ask].filter(a=>a.patch&&a.patch.end&&!a.patch.date).map(a=>a.key));      // perioder som er avsluttet i går, er nå passert
    if(old(before)!==now.filter(e=>fixed(e)&&!cut.has(e.key)).map(e=>e.uid+evL(e)).sort().join('\n'))return 'runde '+t+': noe som er gjort, passert eller ditt eget, er endret';
    if(J(now.filter(e=>/^annet/.test(e.uid)).map(({done,...e})=>e))!==J(JSON.parse(own).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.id-b.id)))return 'runde '+t+': en økt utenom planen er endret';
    const L2=keep(r,q,s2,to2),live=new Map(now.map(e=>[e.uid,e]));
    for(const x of L2.items){const d=K.addDays(s2,x.day+(x.off||0)),z=K.isW(x)?d:K.addDays(d,x.days-1),e=x.u&&live.get(x.u);if(to2&&Math.floor(x.day/7)>=to2){if(x.u)return 'runde '+t+': en økt etter siste uke som skulle inn';continue}if(z<T)continue;
      if(e&&fixed(e))continue;const was=[...touched].some(k=>k===x.u);
      if(!e){if(was)continue;if(use||!r.ask.some(a=>a.k==='add'&&a.ev.uid===x.u))return 'runde '+t+': mangler '+itL(s2,x)}
      else if(evL(e)!==itL(s2,x)&&(use?!was:!was))return 'runde '+t+': ulik\n'+evL(e)+'\n'+itL(s2,x)}
    const mine=new Set(L2.items.map(x=>x.u)),extra=now.filter(e=>/^trakk/.test(e.uid)&&!fixed(e)&&!mine.has(e.uid)&&!r.ask.some(a=>a.key===e.key));if(extra.length)return 'runde '+t+': noe som er tatt ut av planen, ligger igjen: '+extra.map(evL).join();
    const r2=K.planSync(L2,q,now,opt(s2,to2));if(r2.add.length+r2.mod.length+r2.del.length+r2.ask.length)return 'runde '+t+': noe igjen å gjøre etterpå: '+J({add:r2.add,mod:r2.mod,del:r2.del,ask:r2.ask});
    /* hentes kalenderen på nytt, er utkastet som før. Har en annen enhet lagt inn det samme imens, blir ingenting dobbelt, og planen kjenner øktene igjen */
    {const cl=x=>JSON.parse(J(x)),all=(b,D)=>K.view(b,D).map(e=>evL(e)).sort().join('\n'),b8=cl(base),D8={...cl(D),links:{abcdefgh:cl(L2)}},a8=all(b8,D8),n8=Object.keys(D8.add).length;if(K.rebase(b8,D8).dup||all(b8,D8)!==a8)return 'runde '+t+': utkastet endres når kalenderen hentes på nytt';
      const b9=[...cl(base),...Object.values(cl(D.add)).map((e,i)=>({...e,uid:'trakk-abcdefgh-o'+i,id:5000+i,key:'e'+(5000+i),isNew:undefined}))],D9={...cl(D),links:{abcdefgh:cl(L2)}},d9=K.rebase(b9,D9).dup,u9=new Set(K.view(b9,D9).map(e=>e.uid));
      if(d9!==n8||all(b9,D9)!==a8||L2.items.some((x,i)=>x.u&&live.has(x.u)&&!u9.has(D9.links.abcdefgh.items[i].u)))return 'runde '+t+': økter fra en annen enhet blir doble eller mister koblingen til planen: '+[d9,n8];if(d9)twins++}
    /* du kan alltid få kalenderen helt lik planen igjen */
    const r4=K.planSync({...L2,items:L2.items.map(x=>({...x,q:1}))},q,now,opt(s2,to2));if(r4.add.length||r4.mod.length||r4.del.length)return 'runde '+t+': retter kalenderen uten å spørre';
    const b5=base.map(e=>({...e})),D5=JSON.parse(J(D));for(const a of r4.ask){if(a.k==='add')D5.add[a.ev.key]=a.ev;else if(a.k==='mod')K.change(D5,b5,a.key,a.patch);else K.remove(D5,a.key,b5)}
    const l5=new Map(K.view(b5,D5).map(e=>[e.uid,e]));for(const x of r4.items){const d=K.addDays(s2,x.day+(x.off||0)),z=K.isW(x)?d:K.addDays(d,x.days-1);if(z<T||to2&&Math.floor(x.day/7)>=to2)continue;const c=x.u&&live.get(x.u);if(c&&fixed(c))continue;const e=l5.get(x.u);if(!e||evL(e)!==itL(s2,x))return 'runde '+t+': kalenderen blir ikke lik planen: '+itL(s2,x)+' / '+(e&&evL(e))}
    /* en annen enhet legger inn resten av ukene, og en økt til. Denne enheten skal finne dem igjen, ikke legge dem inn en gang til */
    if(to2){const g6=now.filter(e=>/^trakk/.test(e.uid)),A6=K.planLink(q,s2,g6),q6={...q,items:[...q.items,{...item(int(0,7*q.weeks-1)),name:'Ny der'}]},r6=K.planSync(A6,q6,now,opt(s2,0)),D6=K.EMPTY(),b6=now.map(e=>({...e}));for(const a of [...r6.add,...r6.ask])if(a.k==='add')D6.add[a.ev.key]=a.ev;
      const n6=K.view(b6,D6),r7=K.planSync(L2,q6,n6,opt(s2,0)),cnt=l=>{const m={};for(const e of l)if(/^trakk/.test(e.uid)){const k=e.date+e.type+e.name;m[k]=(m[k]||0)+1}return m},was6=cnt(n6),twin=r7.add.find(a=>(was6[a.ev.date+a.ev.type+a.ev.name]||0)>=q6.items.filter(x=>x.name===a.ev.name&&x.type===a.ev.type&&K.addDays(s2,x.day)===a.ev.date).length);
      if(twin&&s2===L2.start&&!L2.items.some(x=>x.off)&&!K.weekOff(L2,n6).some(d=>d))return 'runde '+t+': legger inn en økt som en annen enhet alt har lagt inn: '+J(twin.ev);if(r7.add.length<r6.add.length)other++}
    /* en annen enhet, som ikke husker noe, finner fram til den samme planen, og endrer ingenting uten å spørre */
    const g=now.filter(e=>/^trakk/.test(e.uid)),A=K.planLink(q,s2,g),r3=K.planSync(A,q,now,opt(s2,A.to)),fit=g.filter(e=>K.isW(e)&&L2.items.some(x=>x.u===e.uid&&evL(e)===itL(s2,x)));
    if(r3.add.length||r3.mod.length||r3.del.length)return 'runde '+t+': en annen enhet endrer kalenderen uten å spørre: '+J(r3);
    if(fit.length>=8&&fit.length>g.filter(K.isW).length*.8){found++;const m=K.planOf(g,[{name:'Noe annet',items:[item(0),item(1)]},q],'');if(!m||m.p!==q||m.start!==s2)return 'runde '+t+': en annen enhet finner ikke planen'}
  }catch(e){return 'runde '+t+': '+(e.stack||e)}
  return asks>rounds/10&&mods>rounds/10&&found>rounds/50&&other>rounds/50&&twins>rounds/10?'':'for få endringer: '+[asks,mods,found,other,twins];
}
module.exports=({ok,start})=>{
  const clean=h=>[...h.s.bad,...h.p.errs].join(' | ');
  const tools=h=>{const {p,s,w}=h;return {
    hint:async()=>(await p.innerText('.ped ~ .hint')).trim(),head:()=>p.$$eval('.ped button',l=>l.map(b=>b.getAttribute('aria-label')||b.textContent).join(' · ')),
    rows:()=>p.$$eval('.prw.run',l=>l.map(x=>x.innerText.replace(/\s*\n\s*/g,' | '))),xs:async()=>(await p.innerText('#xs')).replace(/\s+/g,' '),
    send:async()=>{await h.a('review');await h.x('send');await h.sent();await h.x('ok');await w(250)},
    run:async(n=0)=>{await h.a('tab:plan');await p.waitForSelector('.prw.run');await p.locator('.prw.run .pr').nth(n).click();await p.waitForSelector('[data-a="psync"]');await w(80)},
    ed:async f=>{await p.evaluate(f=>{const P=TraakkPlanDel,K=P.K,E=P.evs();P.edit((D,b)=>new Function('D','b','K','P','E',f)(D,b,K,P,E),'')},f);await w(80)},
    srv:()=>s.ev.filter(e=>/^trakk-/.test(e.uid||'')),day:()=>s.ev.filter(e=>/^trakk-/.test(e.uid||'')&&e.category==='WORKOUT').map(e=>e.start_date_local.slice(5,10)+' '+e.name).sort()}};

  return {
  async pagaende({browser,srv}){
    console.log('Pågående planer: legg inn noen uker, fortsett senere, og oppdater kalenderen');
    for(const [n,seed] of [[1500,7919],[1500,104729]]){const e=anySync(n,seed);ok(!e,n+' tilfeldige planer oppdateres i kalenderen: bare det som er endret, og aldri det som er gjort, passert eller endret av deg',e)}
    const Lk={start:'2027-01-18',items:[1,3,6,8,10,13].map((day,i)=>({day,u:'u'+i}))},ev=(m,o={})=>Lk.items.map((x,i)=>({uid:x.u,cat:'WORKOUT',type:'Run',date:K.addDays(Lk.start,x.day+m(i)),done:o.done&&i<o.done?{}:null})),sft=(m,o)=>K.planShift(Lk,ev(m,o),'2027-01-13').start;
    ok(sft(()=>0)===Lk.start&&sft(()=>7)==='2027-01-25'&&sft(i=>i<3?0:7,{done:3})==='2027-01-25'&&sft(i=>i===2?7:0)===Lk.start&&sft(()=>1)===Lk.start&&sft(i=>i%2?14:14)==='2027-02-01','er planen skjøvet hele uker i kalenderen, følger starten etter. Én flyttet økt endrer ingenting');
    const h=await start(browser,srv.url),{p,s,w}=h,T=tools(h),free=()=>J(s.ev.filter(e=>!/^trakk-/.test(e.uid||''))),o0=free();
    /* uke 1 og 2 av åtte legges inn og sendes */
    await h.a('tab:plan');await p.waitForSelector('.pr');await h.a('popen:2');await w(80);await h.a('pplace');await p.selectOption('#xs [data-f="to"]','2');await w(80);const t1=await T.xs();await h.x('ok');await w(100);await T.send();
    ok(/2 uker, til søndag 31\. januar\. Resten legger du inn når du vil/.test(t1)&&J(T.day())===J(['01-19 Rolig','01-21 Terskel','01-24 Langtur','01-26 Rolig','01-28 Terskel','01-31 Langtur']),'bare ukene du velger, legges inn',T.day().join());
    const uid=()=>new Map(T.srv().map(e=>[e.uid,J([e.id,e.updated,e.name,e.start_date_local])])),u1=uid();
    /* appen lukkes. Senere fortsetter du på planen */
    await p.reload();await w(300);await h.open();await h.a('tab:plan');await p.waitForSelector('.prw.run');const r1=await T.rows();await T.run();const t2=await T.hint();
    ok(/^Åtte uker mot halvmaraton \| Starter ma 18\.1\. · 6 økter · lagt inn til og med uke 2 \| Ta ut$/.test(r1.join()),'planen står under «Pågående planer», med hvor langt du er kommet',r1.join());
    ok(await T.head()==='Planer · Dupliser · Oppdater kalenderen'&&/I kalenderen fra 18\. januar, til og med uke 2\. Kalenderen er lik planen\.$/.test(t2)&&await p.inputValue('[data-f="pstart"]')==='2027-01-18','den åpnes med datoene fra kalenderen, og sier at kalenderen er lik planen',t2);
    await h.a('psync');const same=await T.xs();await h.close();ok(/Kalenderen er lik planen til og med uke 2\. Resten av ukene ligger bare i planen\./.test(same)&&/Lukk$/.test(same.trim()),'er ingenting endret, er det ingenting å oppdatere',same);
    /* én økt endres, én tas ut, og uke 3 og 4 gjøres ferdig */
    await T.ed("const at=(d,n)=>E.find(e=>e.date===d&&e.name===n);K.change(D,b,at('2001-01-04','Terskel').key,{desc:'- 40m 70% Pace',sec:2400});K.remove(D,at('2001-01-09','Rolig').key,b);P.put1(D,{type:'Ride',name:'Lang sykkeltur',desc:'- 2h 65%',sec:7200,load:90,date:'2001-01-27'})");
    const t3=await T.hint();await h.a('psync');const to=await p.inputValue('#xs [data-f="to"]'),t4=await T.xs();ok(/2 endringer er ikke lagt inn der ennå/.test(t3)&&to==='4'&&/7 nye, 1 endres og 1 tas ut/.test(t4),'«Oppdater kalenderen» foreslår ukene du har jobbet med, og teller nytt, endret og tatt ut',to+' · '+t4);
    await h.x('ok');await w(100);await h.a('review');const rv=await T.xs();
    ok(/7 nye økter/.test(rv)&&/Endres i kalenderen · 1 økt/.test(rv)&&/Tas ut av kalenderen · 1 økt/.test(rv),'oversikten samler det for planen',rv.slice(0,420));await h.x('send');await h.sent();await h.x('ok');await w(250);
    const d2=T.day(),u2=uid(),kept=[...u1].filter(([k,v])=>u2.get(k)===v).length;
    ok(d2.length===12&&new Set(d2).size===12&&d2.includes('02-13 Lang sykkeltur')&&!d2.includes('01-26 Rolig')&&kept===u1.size-2&&free()===o0,'etter sending ligger alt der én gang, og bare det som er endret, er rørt',d2.join()+' · urørt '+kept);
    ok(s.fold.find(f=>f.id===2).children.some(c=>c.name==='Lang sykkeltur'),'endringene er også lagret i planen');
    /* gjort, passert og endret i kalenderen */
    await p.clock.setSystemTime(new Date('2027-01-22T09:00:00+01:00'));const E=n=>T.srv().find(e=>e.start_date_local.slice(5,10)+' '+e.name===n);
    s.act.push({id:'i500',start_date_local:'2027-01-19T17:00:00',type:'Run',name:'Rolig',moving_time:3000,distance:9000,icu_training_load:40,paired_event_id:E('01-19 Rolig').id});s.today='2027-01-22';
    await p.evaluate(()=>TraakkPlanDel.load());await w(200);await h.a('tab:kal');await h.a('go:2027-02-01');await h.se('2027-02-02','Rolig');await h.x('move');await h.x('d:2027-02-05');await w(80);await T.send();
    await T.run();const r2=await T.hint(),marks=await p.$$eval('.ev .dk',l=>l.length);await T.ed("for(const e of E)if(e.name==='Rolig'&&e.date<'2001-01-20')K.change(D,b,e.key,{name:'Rolig, jevn'});K.change(D,b,E.find(e=>e.date==='2001-01-16').key,{date:'2001-01-17',end:'2001-01-17'});K.change(D,b,E.find(e=>e.date==='2001-01-04'&&e.type==='Run').key,{name:'Terskel, kort'})");
    await h.a('psync');const t5=await T.xs();
    ok(marks===1&&/1 endres/.test(t5)===false&&/Det som er gjort eller passert, blir stående/.test(t5)&&/Endret i kalenderen siden sist/.test(t5)&&/Rolig, jevn I kalenderen fr 5\.2\., i planen on 3\.2\./.test(t5),'det du har flyttet i kalenderen, og det som er gjort, blir stående. Du får velge',marks+' · '+t5);
    const keepB=(await p.innerText('#xs .btn')).trim();await p.locator('#xs [data-f^="use:"]').first().click();await w(80);const t6=(await p.innerText('#xs .btn')).trim();ok(keepB==='Behold kalenderen'&&t6==='Oppdater','bryteren «Bruk planen» gjør det klart hva som skjer',keepB+' → '+t6);
    await h.x('ok');await w(100);await T.send();const d3=T.day();ok(d3.includes('02-03 Rolig, jevn')&&!d3.some(x=>x.startsWith('02-05'))&&d3.includes('01-19 Rolig')&&d3.includes('01-21 Terskel')&&d3.length===12,'velger du planen, flyttes økta dit planen har den, og det som er gjort, er som før',d3.join());
    await T.run();const t11=await T.hint();ok(/Kalenderen er lik planen\.$/.test(t11),'og det spørres ikke om igjen',t11);await h.a('pclose');await w(60);
    /* en økt du selv tar ut av kalenderen, legges ikke inn igjen av seg selv, men du kan be om det */
    await p.evaluate(()=>{const P=TraakkPlanDel;P.del(P.evs().find(e=>e.date==='2027-02-04'&&/^trakk/.test(e.uid||'')).key)});await T.run();const t12=await T.hint();await h.a('psync');const t13=await T.xs();await h.x('odd');const t14=await T.xs();await h.x('all').catch(()=>{});await p.locator('#xs [data-f^="use:"]').first().check({force:true});await w(60);await h.x('ok');await w(100);const back=Object.values((await h.draft()).add).map(e=>e.date+' '+e.name);
    ok(/Alt er lagt inn, men 1 økt er annerledes i kalenderen/.test(t12)&&/1 økt er annerledes i kalenderen/.test(t13)&&/i planen, men ikke i kalenderen/.test(t14)&&back.join()==='2027-02-04 Terskel','en økt du har tatt ut av kalenderen, kommer bare tilbake når du ber om det',J([t12.slice(-60),back]));await T.send();const d3b=T.day();
    /* en annen enhet husker ingenting, men finner planen ut fra øktene */
    const g=await start(browser,srv.url,{s,open:false}),G=tools(g);await g.p.clock.setSystemTime(new Date('2027-01-22T09:00:00+01:00'));await g.open();await G.run();const t7=await G.hint(),n0=s.log.length;
    ok(/I kalenderen fra 18\. januar, til og med uke 4\./.test(t7)&&/lik planen|2 endringer/.test(t7),'på en annen enhet finnes planen igjen ut fra øktene som ligger der',t7);
    await G.ed("P.put1(D,{type:'Run',name:'Bakkedrag',desc:'- 45m 80% Pace',sec:2700,load:50,date:'2001-01-31'})");await g.a('psync');await g.x('ok');await g.w(100);await G.send();const d4=G.day();
    ok(d4.length===16&&d4.includes('02-17 Bakkedrag')&&new Set(d4).size===16&&d4.filter(x=>!d3b.includes(x)).every(x=>x>'02-14')&&s.log.length>n0,'og derfra legges uke 5 til uten at noe annet endres eller dobles',d4.join());ok(!clean(g),'ingen feil på den andre enheten',clean(g));await g.c.close();
    /* syk en uke: alt skyves i kalenderen. Ukene som legges til etterpå, kommer rett etter */
    const q=await start(browser,srv.url,{s,open:false}),Q=tools(q);await q.p.clock.setSystemTime(new Date('2027-01-22T09:00:00+01:00'));await q.open();await Q.run();await q.a('pclose');await q.w(80);
    const sh=await q.p.evaluate(()=>{const P=TraakkPlanDel,K=P.K;P.edit((D,b)=>{for(const e of K.view(b,D))if(/^trakk-/.test(e.uid||'')&&e.date>='2027-01-25')K.change(D,b,e.key,K.moveTo(e,K.addDays(e.date,7)))},'',P.st);const q=P.groups()[0];return (q.L||q.m).start});
    await Q.run();const t10=await Q.hint();await Q.ed("P.put1(D,{type:'Run',name:'Uke seks',desc:'- 45m 80% Pace',sec:2700,load:50,date:'2001-02-07'})");await q.a('psync');const to6=await q.p.inputValue('#xs [data-f="to"]');await q.x('ok');await q.w(80);const u6=Object.values((await q.draft()).add).find(e=>e.name==='Uke seks');
    ok(sh==='2027-01-25'&&/I kalenderen fra 25\. januar/.test(t10)&&to6==='6'&&u6&&u6.date==='2027-03-03','er planen skjøvet en uke i kalenderen, kommer ukene du legger til etterpå, rett etter',J([sh,to6,u6&&u6.date]));ok(!clean(q),'ingen feil der heller',clean(q));await q.c.close();
    /* tilbake på den første: en økt du legger til selv, tas med i planen, og «Ta ut» gjelder den også */
    await p.evaluate(()=>TraakkPlanDel.load());await w(200);await h.a('tab:kal');await h.a('go:2027-02-01');await h.ny('2027-02-03','ride','30 min I1');await h.save();await h.se('2027-02-03','Rolig 30 min');const t8=await T.xs();await h.x('join');await w(80);await h.se('2027-02-03','Rolig 30 min');const t9=await T.xs();await h.close();
    ok(/Ta med i «Åtte uker mot halvmaraton»/.test(t8)&&/Åpne planen/.test(t9)&&/Ta ut hele planen/.test(t9),'en økt du legger til underveis, kan høre til planen');
    await h.a('tab:plan');await p.locator('[data-a^="pout:"]').first().click();await w(60);await h.x('ok');await w(80);await T.send();ok(T.day().every(x=>x<='01-22')&&T.day().length===2&&!s.ev.some(e=>e.name==='Rolig 30 min')&&free()===o0&&!(await p.$('.prw.run')),'«Ta ut» tar med alt som ikke er gjort, også den',T.day().join());
    ok(!clean(h),'ingen feil',clean(h));await h.c.close();
  },

  async utkastplan({browser,srv}){
    console.log('Pågående planer: utkast og planer fra veiviseren, angre, og ta ut uten å miste planen');
    const h=await start(browser,srv.url),{p,s,w}=h,T=tools(h),D=()=>h.draft(),links=async()=>Object.values((await D()).links||{});
    /* en plan fra veiviseren, som ikke er lagret under Planer */
    await h.a('tab:plan');await h.a('wiz');await h.a('wzok');await w(100);const nm=await p.inputValue('[data-f="pname"]');await h.a('pplace');await p.selectOption('#xs [data-f="to"]','3');await w(60);await h.x('ok');await w(100);const L1=await links();
    ok(L1.length===1&&L1[0].ref===''&&L1[0].to===3&&L1[0].items.some(x=>!x.u),'kalenderen husker hele planen, også ukene som ikke er lagt inn',L1.map(l=>[l.name,l.to,l.items.length]).join());
    await h.a('undo');await w(100);ok(!(await links()).length&&await p.inputValue('[data-f="pname"]')===nm&&await T.head()==='Planer · Lagre · Legg i kalenderen','angre tar den ut igjen og åpner planen');
    await h.a('pplace');await p.selectOption('#xs [data-f="to"]','3');await w(60);await h.x('ok');await w(100);await T.run();ok(await p.inputValue('[data-f="pname"]')===nm&&await T.head()==='Planer · Dupliser · Oppdater kalenderen'||await T.head()==='Planer · Lagre · Oppdater kalenderen','planen kan åpnes igjen fra kalenderen selv om den ikke er lagret',await T.head());
    const wk=await p.evaluate(()=>TraakkPlanDel.st.ed.p.weeks);await h.a('psync');await p.selectOption('#xs [data-f="to"]','0');await w(60);await h.x('ok');await w(100);const L2=(await links())[0];ok(L2.to===0&&L2.items.filter(x=>x.type).every(x=>x.u)&&L2.weeks===wk,'resten av ukene legges inn etterpå',L2.items.filter(x=>x.type&&!x.u).length+' mangler');
    /* tas den ut, beholdes planen som et utkast */
    await h.a('tab:plan');await p.locator('[data-a^="pout:"]').first().click();await w(60);const q=await T.xs();await h.x('ok');await w(100);const D1=await D(),dr=Object.values(D1.plans);ok(/Behold planen under Planer/.test(q)&&dr.length===1&&dr[0].name===nm&&dr[0].items.length===L2.items.length&&!dr[0].items.some(x=>x.u||x.t)&&!Object.keys(D1.add).length,'når planen tas ut, blir den liggende under Planer',dr.map(d=>d.name+' '+d.items.length).join());
    /* utkastet legges i kalenderen og sendes. Koblingen følger med når planen får nummer på intervals.icu */
    await p.locator('[data-a^="pdraft:"]').first().click();await h.x('open');await w(80);await h.a('pplace');await p.selectOption('#xs [data-f="to"]','1');await w(60);await h.x('ok');await w(100);const r0=(await links())[0].ref;
    /* skyves utkastet i kalenderen, åpnes det med den nye datoen, så ingenting flyttes tilbake */
    const st0=(await links())[0].start,nx=K.addDays(st0,7);await p.evaluate(()=>{const P=TraakkPlanDel,K=P.K;P.edit((D,b)=>{for(const e of K.view(b,D))if(/^trakk-/.test(e.uid||''))K.change(D,b,e.key,K.moveTo(e,K.addDays(e.date,7)))},'',P.st)});await T.run();const s1=await p.inputValue('[data-f="pstart"]'),h1=await T.hint();
    ok(s1===nx&&/Kalenderen er lik planen\. Planen finnes bare på denne enheten til du sender\.$/.test(h1),'er utkastet skjøvet i kalenderen, åpnes det med den nye datoen',st0+' → '+s1+' · '+h1);await h.a('pclose');await h.a('tab:kal');await h.a('undo');await w(80);
    await T.send();const f=s.fold.find(f=>f.name===nm),r1=(await links())[0].ref;
    ok(/^d:/.test(r0)&&f&&r1==='o:'+f.id,'utkastet blir en plan på intervals.icu, og kalenderen vet hvilken',r0+' → '+r1);
    await T.run();await T.ed("P.put1(D,{type:'Run',name:'Lagt til etterpå',desc:'- 30m 70% Pace',sec:1800,load:20,date:'2001-01-04'})");await h.a('psave');await w(100);await T.run();ok(/1 endring er ikke lagt inn der ennå|1 endring/.test(await T.hint()),'lagres planen uten å oppdatere, sier den at kalenderen mangler endringen',await T.hint());
    /* en tom uke settes inn foran: de neste ukene foreslås ikke bare fordi de er flyttet */
    const top=await p.evaluate(()=>TraakkPlanDel.st.ed.p.weeks);await p.locator('#plan [data-a^="wm:"]').first().click();await w(60);await h.x('ins');await w(80);await h.a('psync');const to2=await p.inputValue('#xs [data-f="to"]');await h.close();await h.a('undo');await w(80);
    ok(to2==='2'&&await p.evaluate(()=>TraakkPlanDel.st.ed.p.weeks)===top,'settes en uke inn foran, foreslås uka som ligger i kalenderen, ikke hele planen',to2);
    await h.a('psync');await h.x('ok');await w(80);await T.send();ok(T.day().filter(x=>/Lagt til etterpå/.test(x)).length===1&&f.children.filter(c=>c.name==='Lagt til etterpå').length===1,'og begge deler sendes én gang');
    /* legges planen inn en gang til, sies det fra */
    await h.a('tab:plan');await p.waitForSelector('[data-a="pcopy:'+f.id+'"]');await h.a('pcopy:'+f.id);await p.fill('[data-f="pname"]',nm);await h.a('pplace');const t=await T.xs();ok(/ligger alt i kalenderen/.test(t),'ligger en plan med samme navn der, sier arket fra',t.slice(0,140));await h.close();
    ok(!clean(h),'ingen feil',clean(h));await h.c.close();
  },

  async notatctl({browser,srv}){
    console.log('Notatet mens du planlegger, og CTL framover');
    const F=K.fitness({d:'2027-01-01',c:0,a:0},()=>100,'2027-12-31'),r1=x=>Math.round(x*10)/10;
    ok(r1(F[0].c)===2.4&&r1(F[0].a)===13.3&&Math.round(F[41].c)===63&&Math.round(F.at(-1).c)===100&&Math.round(F[29].a)===99&&F[0].d==='2027-01-02','CTL og ATL følger formelen fra intervals.icu: snitt over 42 og 7 dager',[F[0].c,F[0].a,F[41].c].map(r1).join(' '));
    const h=await start(browser,srv.url),{p,s,w}=h,T=tools(h),ctl=n=>p.locator('.cgw:nth-child('+(n+1)+') .cs small',{hasText:'CTL'}).innerText(),num=async n=>+(await ctl(n)).replace(/\D/g,'');
    /* samme utregning en gang til, fra tallene i går */
    const calc=(z,skip)=>{const d0=s.add(s.today,-1),q=s.well(d0),load=d=>(d===s.today?s.act.filter(a=>a.start_date_local.slice(0,10)===d).reduce((a,x)=>a+(x.icu_training_load||0),0):0)+s.ev.filter(e=>e.start_date_local.slice(0,10)===d&&/^(WORKOUT|RACE)/.test(e.category)&&e.id!==skip).reduce((a,e)=>a+(e.icu_training_load||0),0);return Math.round(K.fitness({d:d0,c:q.ctl,a:q.atl},load,z).at(-1).c)};
    ok(await num(1)===calc('2027-01-17')&&await num(4)===calc('2027-02-07'),'CTL ved slutten av hver uke, regnet fra tallene på intervals.icu i går',[await ctl(1),calc('2027-01-17'),await ctl(4),calc('2027-02-07')].join(' · '));
    ok(/^CTL \d+ ATL \d+ etter uke 5$/.test((await p.innerText('.fkr')).replace(/\s+/g,' '))&&(await p.$$('.fit path')).length===4&&/CTL dag for dag/.test(await p.getAttribute('.fit','aria-label')),'grafen viser CTL og ATL, med det som er gjort og det som er planlagt',(await p.innerText('.fkr')).replace(/\s+/g,' '));
    const b=await p.locator('.fit').boundingBox();await p.mouse.move(b.x+b.width*.5,b.y+30);const hv=(await p.innerText('.fkr')).replace(/\s+/g,' '),cr=await p.locator('.fit s').count();await p.mouse.move(b.x,b.y-120);await w(50);ok(/^CTL \d+ ATL \d+ \S+ \d+\.\d+\.$/.test(hv)&&cr===1&&!await p.locator('.fit s').count(),'peker du på grafen, leses én dag av',hv);
    const long=h.srv('2027-01-30','Langtur 2 t 30 min')||s.ev.find(e=>e.start_date_local.startsWith('2027-01-30')),c0=await num(4);await p.evaluate(k=>TraakkPlanDel.del(k),'e'+long.id);await w(100);ok(await num(4)===calc('2027-02-07',long.id)&&await num(4)<c0,'tas en økt bort, regnes tallene på nytt med en gang',c0+' → '+await num(4));await h.a('undo');
    /* i en plan: resten av kalenderen teller også, og planen selv telles ikke to ganger når den ligger der */
    await h.a('tab:plan');await p.waitForSelector('.pr');await h.a('popen:2');await w(80);const n1=await num(4);await h.a('pplace');await h.x('ok');await w(100);await h.a('tab:kal');await h.a('go:2027-01-18');const n2=await num(4);await T.run();const n3=await num(4);
    ok(n1>c0&&n1===n2&&n2===n3,'CTL er den samme i planen, i kalenderen og når planen åpnes igjen',[c0,n1,n2,n3].join(' '));
    await h.a('pclose');await p.evaluate(()=>{TraakkPlanDel.st.fit=null;TraakkPlanDel.paint()});await h.a('tab:kal');ok(!await p.$('.fit')&&!/CTL/.test(await p.innerText('.cg')),'uten tall fra intervals.icu vises ingen CTL');

    /* notatet */
    const HEM='Hemmelig tanke om konkurranseuka',n0=s.log.length;await h.a('tab:kal');await h.a('memo');await p.fill('.mmo textarea','Kalendernotat');await h.a('memo');
    await T.run();await h.a('memo');ok(await p.isVisible('.mmo textarea')&&/Bare på denne enheten\. Sendes ikke til intervals\.icu, og slettes med dataene i Tråkk\./.test(await p.innerText('.mmo'))&&!await p.inputValue('.mmo textarea'),'planen har sitt eget notat, og det står at det ikke sendes');
    await p.fill('.mmo textarea','# Uke 3\n'+HEM+'\n\n- [ ] Vurder konkurranseuke\n- [x] Ferdig til uke 2\n1. en\n<img src=x onerror=alert(1)> [x](javascript:alert(1)) [side](https://example.com/a?b=1)');await h.a('medit');
    const md=await p.innerHTML('.mmo .md');ok(/<h4 class="h1">Uke 3<\/h4>/.test(md)&&(await p.$$('.mmo .ck')).length===2&&!await p.$('.mmo img')&&(await p.$$('.mmo .md a')).length===1&&/&lt;img/.test(md)&&/rel="noopener noreferrer"/.test(md),'overskrifter, lister, huskeliste og lenker vises, og annen kode blir bare tekst',md.slice(0,200));
    await p.locator('.mmo .ck button').first().click();await w(60);ok(await p.locator('.mmo .ck button[aria-checked="true"]').count()===2,'huskelista krysses av med ett trykk');
    await p.reload();await w(300);await h.open();await h.a('memo');ok(/Hemmelig tanke/.test(await p.innerText('.mmo'))&&await p.locator('.mmo .ck button[aria-checked="true"]').count()===2&&await p.locator('.rb.mm i').count()===1,'notatet er der etter omlasting, og knappen viser at det finnes');
    await h.a('pdup');await w(80);await h.a('psave').catch(()=>{});await w(80);const M=await dbGet(p,'kv','planNote');ok(Object.keys(M).length===3&&Object.values(M).filter(x=>x.includes(HEM)).length===2&&M.cal==='Kalendernotat','dupliseres planen, følger notatet med',Object.keys(M).join());
    await T.send();const F2=s.fold.filter(f=>/kopi/.test(f.name)).at(-1),M2=await dbGet(p,'kv','planNote');ok(F2&&M2['o:'+F2.id]&&M2['o:'+F2.id].includes(HEM)&&!Object.keys(M2).some(k=>/^d:/.test(k)),'og det følger planen når den sendes',Object.keys(M2).join());
    ok(s.log.length>n0&&!J(s.log).includes('Hemmelig')&&!J(s.log).includes('Kalendernotat')&&!J(s.ev).includes('Hemmelig'),'ingenting av notatet er sendt',s.log.length-n0+' kall');
    ok(!clean(h),'ingen feil',clean(h));await h.c.close();
  }};
};
module.exports.anySync=anySync;
if(require.main===module){for(const s of [1,2,3,4,5,6,7,8]){const t=Date.now(),e=anySync(4000,s*7919);console.log(s,e||'ok',Date.now()-t+' ms');if(e)break}}
