// Gjennomgangen før 1.1.10: feilene som ble funnet i hele appen, holdes borte her. Alt innhold er oppdiktet.
const J=JSON.stringify;

/* gjennomføring, opplasting, lagring og bruksmåte */
const okt=({open,ok,txt,settle,waitFor,dbGet})=>{
  const posts=p=>p.icu.filter(x=>x.method==='POST').length,tom=()=>({status:200,body:'[]'}),rides=p=>dbGet(p,'rides',null);
  const kort=async(p,s=8)=>{await p.click('#bStart');await p.clock.runFor(s*1000);await p.click('#bStop');await p.click('#shOk');await settle(p)};
  const gpx=(n,f)=>({name:n+'.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from('<?xml version="1.0"?><gpx xmlns="http://www.topografix.com/GPX/1/1"><trk><name>'+n+'</name><trkseg>'+Array.from({length:61},(_,i)=>`<trkpt lat="${(59.9+i*.0003).toFixed(6)}" lon="10.6"><ele>${f(i).toFixed(1)}</ele></trkpt>`).join('')+'</trkseg></trk></gpx>')});

  return {
  async ettersyn({browser,srv}){
    console.log('Ettersyn: veien inn i økta, bratte ruter, siste steget og flere faner');
    let p=await open(browser,srv.url,{settings:{ftp:250},icu:tom});await p.click('#home [data-s=bike]');
    const v=(await txt(p,'vNext')).replace(/\s+/g,' ');await p.evaluate(()=>scrollTo(0,0));await p.click('.tabs [data-t=innst]');await p.click('#vNext [data-velg]');await p.waitForTimeout(600);
    const s=await p.evaluate(()=>{const r=document.querySelector('.segbar').getBoundingClientRect();return [document.querySelector('.tabs .act').dataset.t,document.querySelector('.tabs [aria-selected=true]').dataset.t,r.top<innerHeight*.5]});
    ok(/velg en økt/.test(v)&&s[0]==='okter'&&s[1]==='okter'&&s[2],'uten valgt økt viser stegpanelet veien til øktene',v+' '+J(s));
    /* en økt som er valgt, men ikke startet, kan tas bort uten spørsmål */
    await p.click('#wlist .card:nth-child(2) [data-go]');await p.click('#bEnd');ok(!(await p.isVisible('#sheet'))&&await p.isVisible('#vNext [data-velg]'),'en økt du ikke har startet, tas bort uten spørsmål');
    await p.click('#bStart');await p.clock.runFor(3000);ok(/^Fart/.test(await txt(p,'vNext')),'og i en fri økt står farten der',await txt(p,'vNext'));
    await p.click('#bStop');await p.click('#shOk');await settle(p);

    /* «Avslutt», «Fortsett» og så mellomrom: økta settes på pause. Fokus skal ikke stå igjen på «Avslutt» */
    await p.click('#bStart');await p.clock.runFor(3000);await p.click('#bStop');await p.click('#shNo');await p.keyboard.press('Space');await p.clock.runFor(300);
    ok(await p.isHidden('#sheet'),'mellomrom etter «Fortsett» åpner ikke spørsmålet om å avslutte igjen');await p.click('#bStop');await p.click('#shOk');await settle(p);

    /* du ser på en rute og trykker ▶ */
    await p.click('.tabs [data-t=ruter]');await p.setInputFiles('#fGpx',gpx('Bakken',i=>100+i*33.4*.2));await p.clock.runFor(1000);await settle(p);
    await p.click('#bStart');const q=[await txt(p,'shT'),await txt(p,'shOk'),await txt(p,'shAlt')];await p.click('#shNo');const st0=await p.isVisible('#bStop:not([disabled])');
    ok(J(q)==='["Sykle ruten?","Sykle ruten","Fri sykling"]'&&!st0,'▶ mens en rute er åpen, spør om det er den du vil sykle',J(q));
    await p.evaluate(()=>{const e=document.getElementById('sFeel');e.value='100';e.dispatchEvent(new Event('change',{bubbles:true}))});await p.click('#cTr');await p.clock.runFor(1500);await p.evaluate(()=>{__bt.dev.tr.bratt=10});
    await p.click('#bStart');await p.click('#shOk');await p.clock.runFor(30000);await settle(p);
    /* 20 prosent i lengste gir med full følelse kan bli mer enn rulla tar imot. Da får den det bratteste den godtar, ikke den forrige motstanden */
    const w=await p.evaluate(()=>{const L=__bt.dev.tr.writes.map(x=>x.b).filter(b=>b[0]===0x11).map(b=>{const g=(b[3]|b[4]<<8);return (g>32767?g-65536:g)/100});return {maks:Math.max(...L),siste:L[L.length-1],n:L.length}});
    ok(await p.isVisible('#rideRoute')&&w.maks>10&&w.siste<=10&&w.siste>9,'sier rulla nei til en bratt stigning, får den den bratteste den tar imot',J(w));
    ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));await p.context().close();

    /* hopper du over siste steget, blir det ikke en ekstra runde på ett sekund */
    p=await open(browser,srv.url,{settings:{ftp:250},icu:tom});await p.click('#home [data-s=bike]');
    await p.setInputFiles('#fZwo',{name:'to.zwo',mimeType:'text/xml',buffer:Buffer.from('<workout_file><name>To steg</name><workout><SteadyState Duration="20" Power="0.6"/><SteadyState Duration="60" Power="0.8"/></workout></workout_file>')});await settle(p);
    await p.click('#wlist [data-go^=zwo]');await p.click('#bStart');await p.clock.runFor(30000);await p.click('#bSkip');await p.clock.runFor(1500);if(await p.isVisible('#sheet'))await p.click('#shOk');await settle(p);
    const laps=await p.$$eval('#doneLaps tr td:first-child',l=>l.map(x=>x.textContent.trim()));ok(laps.length===2&&!laps.some(x=>/Fritt/.test(x)),'hopper du over det siste steget, blir det ikke en ekstra runde etterpå',J(laps));

    /* klokka på maskinen stilles tilbake midt i økta: tida går videre */
    await p.click('.tabs [data-t=okter]');await p.click('#bStart');await p.clock.runFor(10000);const a=await txt(p,'vTime');
    await p.evaluate(()=>{const n=Date.now;Date.now=()=>n()-3600e3});await p.clock.runFor(10000);const b=await txt(p,'vTime'),sek=t=>t.split(':').reduce((x,y)=>x*60+ +y,0);
    ok(sek(b)-sek(a)>=8&&sek(b)-sek(a)<=11,'stilles klokka på maskinen tilbake, går økta videre',a+' → '+b);
    ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));await p.context().close();

    /* to faner: hver skriver bare det som er endret i den */
    const A=await open(browser,srv.url,{settings:{key:'',ftp:200,kg:70},icu:tom}),B=await A.context().newPage();B.errs=[];B.on('pageerror',e=>B.errs.push(e.message));await B.goto(srv.url);await settle(B);
    const set=async(t,id,x)=>{await t.evaluate(([id,x])=>{const e=document.getElementById(id);e.value=x;e.dispatchEvent(new Event('change',{bubbles:true}))},[id,x]);await settle(t)},S=()=>A.evaluate(()=>JSON.parse(localStorage.getItem('trakk.settings')));
    await set(A,'sKg','81');await set(B,'sBike','9');const u=await S(),felt=await B.inputValue('#sKg');
    ok(u.kg===81&&u.bike===9&&felt==='81','to åpne faner skriver ikke over hverandres innstillinger',J([u.kg,u.bike,felt]));
    await set(A,'sKey','nokkelA');await settle(B);await settle(B);await set(B,'sStep','20');const u2=await S();ok(u2.key==='nokkelA'&&u2.step===20,'og en nøkkel lagt inn i den ene, blir stående når du endrer noe i den andre',J([u2.key==='nokkelA',u2.step]));
    const z=n=>({name:n+'.zwo',mimeType:'text/xml',buffer:Buffer.from(`<workout_file><name>${n}</name><workout><SteadyState Duration="60" Power="0.6"/></workout></workout_file>`)});
    await A.setInputFiles('#fZwo',z('FraA'));await settle(A);await B.setInputFiles('#fZwo',z('FraB'));await settle(B);const im=await A.evaluate(()=>JSON.parse(localStorage['trakk.imported']).map(x=>x.name).sort());
    ok(J(im)==='["FraA","FraB"]','økter importert i hver sin fane, er med begge to',J(im));
    ok(!A.errs.length&&!B.errs.length,'ingen feil i nettleseren',[...A.errs,...B.errs].join(' | '));await A.context().close();
  },

  async opplasting({browser,srv}){
    console.log('Opplasting: intervals.icu nede lenge, nøkkel som ikke godtas, og full lagring');
    let svar=503,vis=200,merke=200;const icu=(i,q)=>merke!==200&&/\/activity\//.test(q.url())?{status:merke,body:'{}'}:q.method()==='GET'?{status:vis,body:vis===200?'[]':'{}'}:q.method()==='PUT'?{status:200,body:'{}'}:{status:svar,body:svar===201?'{"id":"i77"}':'{}'};
    const p=await open(browser,srv.url,{settings:{key:'liksom',auto:true},icu});await p.click('#home [data-s=run]');await kort(p);
    for(let i=0;i<24;i++){await p.clock.fastForward(901000);await settle(p)}
    const n1=posts(p),r1=(await rides(p))[0];ok(n1>=22&&r1.up.state==='err'&&!(r1.up.tries>0),'er intervals.icu nede i timevis, gir ikke Tråkk opp',n1+' forsøk, '+J(r1.up));
    svar=201;await p.clock.fastForward(901000);await settle(p);await settle(p);const r2=(await rides(p))[0];ok(r2.up.state==='ok'&&r2.up.icuId==='i77','og økta lastes opp når tjenesten er tilbake',J(r2.up));

    /* nøkkelen godtas ikke, og så virker den igjen */
    svar=401;vis=401;await p.click('.tabs [data-t=okter]');await kort(p);const m=async()=>(await rides(p)).sort((a,b)=>b.start-a.start)[0].up,u1=await m();
    ok(u1.state==='err'&&u1.auth===true&&/Sjekk API-nøkkelen/.test(await txt(p,'upStat')),'en nøkkel som ikke godtas, sies fra om',J(u1));
    svar=201;vis=200;await p.evaluate(()=>{const e=document.getElementById('sKey');e.value='ny';e.dispatchEvent(new Event('change',{bubbles:true}))});for(let i=0;i<20&&(await m()).state!=='ok';i++){await p.clock.runFor(1000);await settle(p)}
    ok((await m()).state==='ok','og økta lastes opp av seg selv når nøkkelen er rettet',J(await m()));

    /* merket «Tråkk» kom ikke fram med den nøkkelen som var der. Med en ny nøkkel prøves det igjen */
    merke=404;await p.click('.tabs [data-t=okter]');await kort(p);for(let i=0;i<30&&((await m()).tagN||0)<8;i++){await p.clock.runFor(5000);await p.evaluate(()=>dispatchEvent(new Event('online')));await settle(p)}
    const g1=await m();merke=200;await p.evaluate(()=>dispatchEvent(new Event('online')));await settle(p);const g2=await m();
    await p.evaluate(()=>{const e=document.getElementById('sKey');e.value='enda-en';e.dispatchEvent(new Event('change',{bubbles:true}))});for(let i=0;i<20&&(await m()).tag!==true;i++){await p.clock.runFor(1000);await settle(p)}
    ok(g1.tag===false&&g1.tagN===8&&g2.tag===false&&(await m()).tag===true,'byttes nøkkelen før merket «Tråkk» er sendt, sendes det med den nye',J([g1,g2,await m()]));

    /* ikke plass i nettleseren: økta blir i lista og lastes opp likevel */
    await p.click('.tabs [data-t=okter]');await p.evaluate(()=>{const f=IDBObjectStore.prototype.put;window.__put=f;IDBObjectStore.prototype.put=function(...a){if(this.name==='streams')throw new DOMException('fullt','QuotaExceededError');return f.apply(this,a)}});
    const n2=posts(p),h0=(await rides(p)).length,[dl]=await Promise.all([p.waitForEvent('download',{timeout:5000}).catch(()=>null),kort(p)]);await settle(p);await settle(p);
    const kort2=await p.evaluate(()=>{document.querySelector('.tabs [data-t=ferdig]').click();return document.getElementById('upStat').textContent});
    ok(dl&&/\.fit$/.test(dl.suggestedFilename())&&posts(p)===n2+1&&/^Lastet opp/.test(kort2),'er lageret fullt, lastes økta ned som fil og opp til intervals.icu',[dl&&dl.suggestedFilename(),posts(p)-n2,kort2].join(' · '));
    await p.evaluate(()=>{IDBObjectStore.prototype.put=window.__put});ok((await rides(p)).length>=h0,'og de andre øktene er urørt',h0+' → '+(await rides(p)).length);
    ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));
  },

  async bruk({browser,srv}){
    console.log('Bruksmåte: navn i Statistikk på telefon, tastatur i ark, styrke mens tida går');
    const dag=n=>{const d=new Date(Date.now()-n*864e5);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
    const p=await open(browser,srv.url,{icu:tom});await p.setViewportSize({width:390,height:844});await p.click('#home [data-s=str]');
    /* importer tre økter, blant dem en med kolon i navnet og en med mange sett */
    const L=[21,14,7].map((n,i)=>`${dag(n)} Styrkeøkt\nKnebøy: ${60+i*5} kg × 8, 8, 8\nRumensk markløft: 50 kg × 10, 10\nKabeldrag: smal: 20 kg × 12, 12`).join('\n\n');
    await p.click('.tabs [data-t=ferdig]');await p.click('#bImp');await p.fill('#imT',L);await settle(p);await p.click('#xs [data-x=save]');await settle(p);if(await p.isVisible('#xs'))await p.click('#xsX');
    await p.click('.tabs [data-t=stat]');await settle(p);
    const N=await p.$$eval('.strow .sn b',l=>l.map(e=>[e.textContent,Math.round(e.getBoundingClientRect().width),e.scrollWidth<=e.clientWidth+1]));
    ok(N.length>=3&&N.every(x=>x[1]>60&&x[2])&&N.some(x=>x[0]==='Kabeldrag: smal'),'øvelsesnavnene i Statistikk vises helt på telefonen',J(N));

    /* fokus: siden bak et ark er sperret, og knappen som åpnet det, får fokus tilbake */
    await p.click('.tabs [data-t=okter]');await p.locator('.strow, #slist [data-st="t1"]').last().focus().catch(()=>{});
    await p.click('#slist [data-st="t1"]');await p.click('#qAdd');await settle(p);
    const f=await p.evaluate(()=>({inne:document.getElementById('xs').contains(document.activeElement),sperret:document.querySelector('main').inert}));for(let i=0;i<30;i++)await p.keyboard.press('Tab');
    const f2=await p.evaluate(()=>{const a=document.activeElement;return a===document.body||document.getElementById('xs').contains(a)});await p.keyboard.press('Escape');await settle(p);
    const f3=await p.evaluate(()=>({id:document.activeElement.id,sperret:document.querySelector('main').inert}));
    ok(f.inne&&f.sperret&&f2&&f3.id==='qAdd'&&!f3.sperret,'med et ark åpent holder tastaturet seg i arket, og kommer tilbake til knappen etterpå',J([f,f2,f3]));

    /* tida på planken går videre selv om du krysser av et annet sett */
    const rad=(i,j)=>`.qrow[data-i="${i}"][data-j="${j}"]`,pl=await p.evaluate(()=>[...document.querySelectorAll('#qList .qx')].findIndex(x=>/Planke/.test(x.textContent)));
    await p.click(rad(pl,0)+' [data-a=go]');await p.clock.runFor(10000);const t1=await p.textContent('#strBar');await p.click(rad(pl,0)+' [data-a=go]').catch(()=>{});await p.fill(rad(0,0)+' [data-f=kg]','60');await p.fill(rad(0,0)+' [data-f=reps]','8');await p.click(rad(0,0)+' [data-a=ok]');await p.clock.runFor(1000);const t2=await p.textContent('#strBar');
    const sek=t=>{const m=t.match(/(\d+):(\d\d)/);return m?m[1]*60+ +m[2]:null};ok(/Planke/.test(t1)&&/Planke/.test(t2)&&sek(t2)<sek(t1)&&sek(t2)>=sek(t1)-3,'tida på en øvelse går videre når du krysser av et annet sett',t1.replace(/\s+/g,' ').trim()+' → '+t2.replace(/\s+/g,' ').trim());
    /* tida går ut mens du skriver i et annet sett: feltet og det du har skrevet, blir stående */
    await p.focus(rad(0,1)+' [data-f=kg]');await p.keyboard.type('6');await p.clock.runFor(50000);await p.keyboard.type('2,5');
    const g=await p.evaluate(()=>[document.activeElement.dataset.f,document.activeElement.value]),gj=await p.$eval(rad(pl,0),e=>e.classList.contains('done'));
    ok(gj&&J(g)==='["kg","62,5"]','og går tida ut mens du skriver, mister du ikke det du skriver',J([gj,...g]));
    /* «8x» i reps er ikke et tall, heller ikke etter at tida på planken gikk ut og kortene ble tegnet på nytt */
    await p.click(rad(pl,1)+' [data-a=go]');await p.fill(rad(0,2)+' [data-f=kg]','60');await p.fill(rad(0,2)+' [data-f=reps]','8x');await p.focus(rad(0,2)+' [data-f=reps]');await p.clock.runFor(60000);await p.click(rad(0,2)+' [data-a=ok]');
    ok(await p.$eval(rad(0,2)+' [data-f=reps]',e=>e.classList.contains('bad'))&&!(await p.$eval(rad(0,2),e=>e.classList.contains('done'))),'og et felt med noe som ikke er et tall, stopper fortsatt avkrysningen');
    ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));
  },
  };
};

/* Planlegg */
const plan=({ok,start})=>({
  async ettersynplan({browser,srv}){
    console.log('Ettersyn av Planlegg: økt startet før den er sendt, nøkkel som ikke godtas, og rulling');
    let h=await start(browser,srv.url,{vp:{width:390,height:844},touch:true}),{p,s,w}=h;const T='2027-01-13';
    /* bygg en økt langt nede i kalenderen: etterpå står kalenderen der du var */
    const y=await p.evaluate(()=>{const e=[...document.querySelectorAll('[data-a^="plus:"]')].filter(b=>b.offsetParent).pop();e.scrollIntoView({block:'center'});return [scrollY,e.dataset.a.slice(5)]});await w(100);
    await h.ny(y[1],'ride','30 min I2');const y1=await p.evaluate(()=>scrollY);await h.save();await w(100);const y2=await p.evaluate(()=>scrollY);
    ok(y[0]>300&&y1<50&&Math.abs(y2-y[0])<80,'etter at en økt er bygd, står kalenderen der du var',J([y[0],y1,y2]));await h.c.close();

    /* en økt planlagt i dag og startet før den er sendt, regnes som gjort når planen er sendt */
    h=await start(browser,srv.url,{});({p,s,w}=h);await h.ny(T,'ride','20 min I2');await h.save();const nm=(await h.names(T)).find(n=>/20 min/.test(n));await h.se(T,nm);await h.x('run');await w(200);
    s.fail.push({m:'POST',path:/^\/activities$/,n:1,how:503});
    await p.click('#bStart');await p.clock.runFor(330000);await p.click('#bStop');await p.click('#shOk');await w(400);
    await p.click('#bHome').catch(()=>{});await p.click('#bPlan');await p.waitForSelector('#plB .ev');await h.a('review');await h.x('send');await h.sent();await h.x('ok');await w(300);
    const e=h.srv(T,nm);await p.evaluate(()=>window.dispatchEvent(new Event('online')));for(let i=0;i<40&&!(s.opp||[]).length;i++){await p.clock.runFor(1000);await w(50)}
    const o=(s.opp||[])[0];ok(e&&o&&o.paired_event_id===e.id,'en økt startet før kalenderen var sendt, kobles til den planlagte når den lastes opp etterpå',J([nm,e&&e.id,o]));
    await p.click('#bHome').catch(()=>{});await w(200);const hjem=(await p.innerText('#home')).replace(/\s+/g,' ');await p.click('#home [data-s=bike]');await w(200);const kort=(await p.locator('#wlist .card',{hasText:nm}).first().innerText().catch(()=>'')).replace(/\s+/g,' ');
    ok(/gjort/i.test(kort),'og står som gjort under Økter',kort+' | '+hjem.slice(0,160));
    ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));await h.c.close();

    /* en ny plan der svaret forsvant, endres før den sendes igjen: planen på intervals.icu blir den du ser */
    h=await start(browser,srv.url,{});({p,s,w}=h);
    await p.evaluate(()=>{const P=TraakkPlanDel,o=(name,day)=>({cat:'WORKOUT',type:'Ride',name,desc:'- 30m 60%',sec:1800,day,tags:[]});P.st.D.plans.px={name:'Halvveis',note:'',weeks:1,race:{name:'Løpet',date:'2027-05-01'},items:[o('Mandagsøkt',0),o('Onsdagsøkt',2),o('Lørdagsøkt',5)]};P.keep();P.paint()});await w(80);
    s.fail.push({m:'POST',path:/workouts\/bulk$/,n:1,how:'after'});await h.a('review');await h.x('send');await p.waitForSelector('#xs .tip.w');await h.close();
    const der=()=>s.fold.filter(f=>/Halvveis/.test(f.name)).map(f=>[f.name,f.children.map(c=>c.name+c.day).sort().join()]),d1=J(der());
    await p.evaluate(()=>{const x=TraakkPlanDel.st.D.plans.px;x.name='Halvveis 2';x.items=x.items.filter(i=>i.day!==2);x.items[0].day=1;TraakkPlanDel.keep();TraakkPlanDel.paint()});await h.a('review');await h.x('send');await h.sent();await h.x('ok');await w(150);
    ok(/Onsdagsøkt2/.test(d1)&&J(der())==='[["Halvveis 2","Lørdagsøkt5,Mandagsøkt1"]]'&&!s.bad.length,'en plan som er halvt sendt og så endret, blir på intervals.icu nøyaktig den du ser',d1+' → '+J(der())+s.bad.join());

    /* angrer du en plan som er delvis sendt, sier Tråkk fra om mappa som ligger igjen */
    await p.evaluate(()=>{const P=TraakkPlanDel;P.st.D.plans.py={name:'Avbrutt',note:'',weeks:1,race:null,items:[{cat:'WORKOUT',type:'Ride',name:'Økt',desc:'- 30m 60%',sec:1800,day:0,tags:[]}]};P.st.D.plans.pz={...P.st.D.plans.py,name:'Usendt'};P.keep();P.paint()});await w(80);
    s.fail.push({m:'POST',path:/workouts\/bulk$/,n:1,how:503});await h.a('review');await h.x('drop:p|pz');const us=await p.innerText('#xsB');await h.x('send');await p.waitForSelector('#xs .tip.w');await h.x('drop:p|py');const lg=(await p.innerText('#xsB')).replace(/\s+/g,' ');
    ok(!/igjen på intervals/.test(us)&&/«Avbrutt» ligger igjen på intervals\.icu/.test(lg)&&s.fold.some(f=>f.name==='Avbrutt'),'angres en plan som er delvis sendt, får du vite at mappa ligger igjen',lg);await h.close();

    /* to planer med samme navn i kalenderen står hver for seg i «Se over», og kan angres hver for seg */
    await p.evaluate(()=>{const P=TraakkPlanDel,o=(name,day)=>({cat:'WORKOUT',type:'Ride',name,desc:'- 30m 60%',sec:1800,day,tags:[]});for(const [k,a] of [['q1','Kort'],['q2','Lang']])P.st.D.plans[k]={name:'Vår',note:'',weeks:1,race:null,items:[o(a+' 1',0),o(a+' 2',2)]};P.keep();P.paint()});
    for(const [k,d] of [['q1','2027-04-05'],['q2','2027-05-03']]){await h.a('tab:plan');await h.a('pdraft:'+k);await h.x('open');await h.a('pplace');await p.selectOption('#xs [data-f="start"]',d);await h.x('ok');await w(120)}
    await h.a('review');const rg=await p.$$eval('#xs .rg',l=>l.map(e=>e.innerText.replace(/\s+/g,' ').trim()));await p.locator('#xs .rg [data-x^="dropg:"]').first().click();await w(80);const ig=Object.values((await h.draft()).add).map(e=>e.name).sort().join();
    ok(rg.length===2&&rg.every(t=>/^Vår 2 nye økter/.test(t))&&rg[0]!==rg[1]&&ig==='Lang 1,Lang 2','to planer med samme navn står hver for seg i «Se over», og angres hver for seg',rg.join(' | ')+' → '+ig);await h.close();

    /* konkurransedatoen i en kopi er kopiens egen */
    const r=await p.evaluate(()=>{const P=TraakkPlanDel,a={name:'A',note:'',weeks:1,race:{name:'Løpet',date:'2027-05-01'},items:[]};P.openPlan(a,{});const e=P.st.ed;if(e&&e.p&&e.p.race)e.p.race.date='2027-06-01';return a.race.date});ok(r==='2027-05-01','endres konkurransedatoen i en åpen plan, følger ikke originalen med',r);
    ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));await h.c.close();

    /* «Bruk forslaget» for varigheten på en styrkeøkt blir lagret, også når ikke noe annet er endret */
    h=await start(browser,srv.url,{});({p,s,w}=h);await h.se(T,'Styrke bein');await h.x('edit');await w(150);const v0=await p.inputValue('[data-f="sec"]');if(await p.$('#plan [data-a="sec:auto"]'))await h.a('sec:auto');const v1=await p.inputValue('[data-f="sec"]');await h.save();const md=Object.values((await h.draft()).mod)[0];
    ok(v0==='45 min'&&v1!==v0&&md&&md.sec===parseInt(v1)*60,'«Bruk forslaget» for varigheten på en styrkeøkt blir lagret',[v0,v1,md&&md.sec].join(' → '));await h.c.close();

    /* sonene får plass i kortet på smale telefoner */
    h=await start(browser,srv.url,{vp:{width:375,height:720},touch:true});({p,s,w}=h);await h.a('tab:soner');const ut=[];
    for(const b of [344,360,375]){await p.setViewportSize({width:b,height:720});await w(80);ut.push(...await p.$$eval('.zt',l=>l.map(t=>{const c=t.parentElement;return Math.round(t.getBoundingClientRect().right-c.getBoundingClientRect().right+parseFloat(getComputedStyle(c).paddingRight))})))}
    ok(ut.length===9&&ut.every(x=>x<=0),'sonetabellene får plass på smale telefoner',J(ut));await h.c.close();

    /* nøkkelen godtas ikke: knappen står der feilen står */
    h=await start(browser,srv.url,{open:false});({p,s,w}=h);for(const m of ['GET','POST'])s.fail.push({m,path:/./,n:999,how:401});await p.reload();await w(300);await p.click('#bPlan');await p.waitForSelector('#plB [data-a=key]');await h.a('key');
    ok(await p.isVisible('#xs input'),'godtas ikke nøkkelen, kan du legge inn en ny der du ser feilen',(await p.innerText('#xsT')).trim());
    ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));await h.c.close();
  },
});
module.exports={okt,plan};
