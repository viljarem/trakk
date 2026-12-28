// Det som bare skjer når noe går på tvers: to enheter, to vinduer, svar som blir borte, og trykk midt i noe. Alle navn, økter og tall er oppdiktet.
const icu=require('./icu');const {mockDevices,dbGet}=require('./helpers');
const J=JSON.stringify,flat=t=>String(t).replace(/\s+/g,' ').trim(),NOW='2027-01-13';

/* deler mot Planlegg */
exports.plan=({ok,start})=>{
  const clean=h=>[...h.s.bad,...h.p.errs].join(' | ');
  /* en server uten økter framover, så det bare er planens egne som ligger der */
  const tom=()=>{const s=icu.make(NOW);s.ev=s.ev.filter(e=>e.category!=='WORKOUT'||e.start_date_local<NOW);return s};
  const tools=h=>{const {p,s,w}=h,T={
    srv:()=>s.ev.filter(e=>e.category==='WORKOUT'&&/^trakk-/.test(e.uid||'')).map(e=>e.start_date_local.slice(0,10)+' '+e.name).sort(),
    dbl:()=>{const l=T.srv();return l.filter((x,i)=>l.indexOf(x)!==i)},
    xs:async()=>flat(await p.innerText('#xs')),to:n=>p.selectOption('#xs [data-f="to"]',String(n)).then(()=>w(80)),
    ny:async n=>{await h.a('tab:plan');await p.waitForSelector('.pr');await h.a('popen:2');await w(80);await h.a('pplace');await T.to(n);await h.x('ok');await w(100)},
    send:async()=>{await h.a('review');await h.x('send');await h.sent();await h.x('ok');await w(250)},
    run:async()=>{await h.a('tab:plan');await p.waitForSelector('.prw.run');await p.locator('.prw.run .pr').first().click();await p.waitForSelector('[data-a="psync"]');await w(80)},
    last:async()=>{await p.reload();await w(300);await h.open();await w(200)},
    uker:()=>{const u={};for(const x of T.srv())(u[s.mon(x.slice(0,10))]??=[]).push(x.slice(11));return u}};return T};

  return {
  async toenheter({browser,srv}){
    console.log('To enheter og svar som blir borte: ingenting dobles, og ingenting blir borte');
    const s=tom(),h=await start(browser,srv.url,{s}),{p,w}=h,T=tools(h);
    /* svaret på sendingen kommer aldri fram, selv om øktene ble lagret */
    await T.ny(2);s.fail.push({m:'POST',path:/^\/events\/bulk$/,n:1,how:'after'});await h.a('review');await h.x('send');await p.locator('#xs button',{hasText:'Prøv igjen'}).waitFor();const n1=T.srv().length;
    await h.close();await w(150);const undo=await p.$$eval('#plan [data-a="undo"]',l=>l.filter(b=>b.offsetParent&&!b.disabled).length);
    ok(n1===6&&!undo,'blir svaret borte, kan ikke det som kanskje er sendt, angres',n1+' på serveren, '+undo+' «Angre»');
    await T.last();const d19=await h.names('2027-01-19');ok(J(d19)==='["Rolig"]','og etter omlasting vises økta én gang, ikke to',J(d19));
    if(await h.count())await T.send();ok(T.srv().length===6&&!T.dbl().length,'sendes det igjen, ligger alt der én gang',T.srv().length+' '+T.dbl());
    /* telefonen legger inn uke 3 og 4 mens Planlegg står åpen på Mac-en. Så vil Mac-en ha inn hele planen */
    const g=await start(browser,srv.url,{s,vp:{width:390,height:844},touch:true}),G=tools(g),legg=async(x,X,n)=>{await X.run();await x.a('psync');await X.to(n);await x.x('ok');await x.w(100)};
    await legg(g,G,4);await G.send();await legg(h,T,0);await h.a('review');await h.x('send');await w(400);const t0=await T.xs(),n2=T.srv().length;await h.x('send');await h.sent();await h.x('ok');await w(250);
    ok(n2===12&&/6 økter i planen er alt lagt inn fra en annen enhet, så de legges ikke inn en gang til\. Se over en gang til\./.test(t0)&&/12 nye økter/.test(t0)&&T.srv().length===24&&!T.dbl().length,'uker som er lagt inn fra telefonen imens, blir ikke doble når Mac-en legger inn resten',n2+' → '+T.srv().length+' · '+t0.slice(0,150));
    /* du kommer tilbake til telefonen etter en stund: kalenderen hentes av seg selv */
    await G.run();const t1=flat(await g.p.innerText('.ped ~ .hint'));await g.p.clock.setSystemTime(new Date(NOW+'T11:00:00+01:00'));await g.p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await g.w(400);const t2=flat(await g.p.innerText('.ped ~ .hint'));
    ok(/til og med uke 4\. Kalenderen er lik planen/.test(t1)&&/fra 18\. januar\. Kalenderen er lik planen/.test(t2),'og telefonen henter kalenderen på nytt når du kommer tilbake til den',t1.slice(-60)+' → '+t2.slice(-60));
    /* notatet hører til planen, også når planen er funnet ut fra kalenderen */
    await g.a('memo');await w(80);await g.p.locator('[data-f="memo"]:visible').first().fill('Husk ny gelsort');await w(150);await g.close();await G.last();
    if(!(await g.p.isVisible('[data-a="psync"]')))await G.run();await g.a('memo');await g.w(80);if(!(await g.p.locator('[data-f="memo"]:visible').count()))await g.p.locator('#xs [data-x="ed"]').first().click();const m=await g.p.evaluate(()=>TraakkPlanDel.st.memo),v=await g.p.locator('[data-f="memo"]:visible').first().inputValue();
    ok(v==='Husk ny gelsort'&&!m.cal,'et notat skrevet på den andre enheten hører til planen, og finnes igjen etter omlasting',J([v,Object.keys(m)]));
    ok(!clean(h)&&!clean(g),'ingen feil',clean(h)+clean(g));await g.c.close();await h.c.close();
  },

  /* en plan begynt på Mac-en skal kunne fortsettes på telefonen */
  async flyttplan({browser,srv}){
    console.log('En plan begynt på én enhet fortsettes på en annen');
    const s=tom(),h=await start(browser,srv.url,{s}),g=await start(browser,srv.url,{s,vp:{width:390,height:844},touch:true}),NAVN='Vårplanen';
    let n=0,sperr=null;await g.p.route(/\/folders$/,async r=>{n++;if(sperr)await sperr;return r.fallback()});
    const hint=x=>x.p.innerText('.ped ~ .hint').then(flat),liste=x=>x.p.innerText('#plB').then(flat),forside=x=>x.p.textContent('#hPlanN'),mine=()=>s.fold.filter(f=>f.type==='PLAN'&&!f.owner),
      inn=async x=>{await x.p.click('#bPlan');await x.p.waitForSelector('#plB .pr');await x.w(150)},fram=async(x,sek)=>{await x.p.clock.fastForward(sek*1000)},tilbake=async x=>{await x.p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await x.w(350)},send=async x=>{await x.a('review');await x.x('send');await x.sent();await x.x('ok');await x.w(250)};
    /* telefonen har sett lista før Mac-en begynner */
    await g.a('tab:plan');await g.p.waitForSelector('.pr');await g.w(100);const n0=n;await g.a('tab:kal');await g.a('tab:plan');await g.a('tab:bib');await g.a('tab:plan');await g.w(150);
    ok(n===n0,'blar du mellom fanene, hentes ikke planene om og om igjen',n0+' → '+n);
    await h.a('tab:plan');await h.p.waitForSelector('.pr');await h.a('popen:3');await h.w(80);await h.a('pdup');await h.w(80);await h.p.fill('[data-f="pname"]',NAVN);await h.w(150);const h1=await hint(h);
    ok(/Planen finnes bare på denne enheten til du sender\.$/.test(h1),'mens du bygger, står det at planen bare finnes her',h1);
    await h.a('psave');await h.w(120);const t1=await h.toast(),l1=await liste(h),f1=await forside(h);
    ok(/lagret på denne enheten\. Send den for å fortsette på en annen/.test(t1)&&l1.includes('Ikke sendt, bare på denne enheten '+NAVN),'når den er lagret, vet du hva som skal til for å fortsette et annet sted',t1+' · '+l1.slice(0,120));
    await fram(g,20);await g.a('tab:kal');await g.a('tab:plan');await g.w(300);ok(!(await liste(g)).includes(NAVN)&&!mine().some(f=>f.name===NAVN),'det som ikke er sendt, finnes ikke på telefonen');
    await h.p.click('#bHome');await h.w(80);const f2=await forside(h);ok(f2==='1 plan er ikke sendt, og finnes bare på denne enheten'&&await h.p.isVisible('#hPlanN'),'forsiden sier det også',f2);await inn(h);
    await send(h);const l2=await liste(h),ut=mine().find(f=>f.name===NAVN);ok(ut&&!/bare på denne enheten/.test(l2),'når planen er sendt, er beskjeden borte',l2.slice(0,120));
    await h.p.click('#bHome');await h.w(80);ok(!(await h.p.isVisible('#hPlanN')),'og fra forsiden');await inn(h);
    /* et halvt minutt etter: telefonen står på lista, og du kommer tilbake til den */
    await fram(g,20);const n1=n;await tilbake(g);ok(n===n1+1&&(await liste(g)).includes(NAVN),'kommer du tilbake til Planer på telefonen, ligger planen der',(n-n1)+' henting · '+(await liste(g)).slice(0,160));
    /* fortsetter på telefonen, og Mac-en får det med seg når planen åpnes der */
    await g.p.locator('.pr',{hasText:NAVN}).first().click();await g.w(200);await g.a('addwk');await g.w(80);const h2=await hint(g);ok(/Til da finnes de bare på denne enheten\.$/.test(h2)&&!/Planen finnes bare/.test(h2),'endrer du en plan som er sendt, gjelder beskjeden endringene',h2);
    const uker=ut.duration_weeks;await g.a('psave');await g.w(100);const f3=await g.p.evaluate(()=>localStorage['trakk.planU']);await send(g);ok(f3==='[0,1]'&&ut.duration_weeks===uker+1&&mine().filter(f=>f.name===NAVN).length===1,'det du gjør på telefonen, havner i den samme planen',uker+' → '+ut.duration_weeks);
    await fram(h,20);await h.p.locator('.pr',{hasText:NAVN}).first().click();await h.w(450);const h3=await hint(h);ok(h3.startsWith((uker+1)+' uker'),'og åpner du den på Mac-en etterpå, er den ny med en gang',h3);
    /* siden lastes på nytt med en liste som er noen minutter gammel */
    ut.name='Vårplanen 2';await fram(g,60);await g.p.reload();await g.w(300);await g.open();await g.a('tab:plan');await g.w(300);ok((await liste(g)).includes('Vårplanen 2'),'det gjelder også når siden åpnes på nytt');
    /* mens lista hentes, står den gamle. Går det galt, også */
    await fram(g,20);let slipp;sperr=new Promise(r=>slipp=r);await g.a('tab:bib');await g.a('tab:plan');await g.w(120);const l3=await liste(g);sperr=null;slipp();await g.w(200);
    s.fail.push({m:'GET',path:/^\/folders$/,n:1,how:500});await fram(g,20);await g.a('tab:kal');await g.a('tab:plan');await g.w(300);const l4=await liste(g);ok(l3.includes('Vårplanen 2')&&l4.includes('Vårplanen 2'),'lista blir stående mens den hentes, og når det ikke går',l4.slice(0,160));
    ok(!clean(h)&&!/pageerror/.test(clean(g)),'ingen feil',clean(h)+clean(g));await g.c.close();await h.c.close();
  },

  /* en ny plan som bare er lagt delvis i kalenderen, og aldri lagret */
  async halvplan({browser,srv}){
    console.log('Uker som ikke er lagt i kalenderen, og en plan som aldri er lagret');
    const s=tom(),h=await start(browser,srv.url,{s}),{p,w}=h,T=tools(h),hint=()=>p.innerText('.ped ~ .hint').then(flat);
    await h.a('tab:plan');await h.a('wiz');await h.a('wzok');await w(100);const h0=await hint(),u0=await p.evaluate(()=>JSON.parse(localStorage['trakk.planU']));
    ok(/Planen finnes bare på denne enheten til du sender\.$/.test(h0)&&J(u0)==='[1,0]','en plan fra veiviseren er bare her til den er sendt',h0+' '+J(u0));
    await h.a('pplace');await T.to(2);const lagre=p.locator('#xs [data-f="save"]');if(await lagre.count()&&await lagre.isChecked())await lagre.uncheck();await h.x('ok');await w(100);await T.send();await T.run();const h1=await hint();
    ok(/Ukene som ikke er lagt inn, finnes bare på denne enheten til du lagrer planen og sender\.$/.test(h1),'er bare noen uker lagt inn, gjelder det resten',h1);
    await h.a('psync');await T.to(0);await h.x('ok');await w(100);await T.send();await T.run();const h2=await hint();ok(/Kalenderen er lik planen\.$/.test(h2),'når hele planen er i kalenderen, er det ikke noe å si fra om',h2);
    ok(!clean(h),'ingen feil',clean(h));await h.c.close();
    /* uten nøkkel er alt bare her, og da er det ikke noe å sende */
    const q=await start(browser,srv.url,{key:false});await q.a('tab:plan');await q.a('wiz');await q.p.fill('[data-f="w:race"]','2027-04-10');await q.p.keyboard.press('Tab');await q.w(80);await q.a('wzok');await q.w(100);const h3=flat(await q.p.innerText('.ped ~ .hint'));await q.a('psave');await q.w(100);const l=flat(await q.p.innerText('#plB'));
    ok(!/til du sender/.test(h3)&&/Lagret på denne enheten/.test(l)&&!/Ikke sendt/.test(l),'uten nøkkel nevnes ikke sending',h3+' · '+l.slice(0,80));await q.c.close();
  },

  async ferieplan({browser,srv}){
    console.log('Ferie midt i en plan som er lagt inn delvis, og en konkurranse planen går forbi');
    const s=tom(),h=await start(browser,srv.url,{s}),{p,w}=h,T=tools(h);
    await T.ny(4);await T.send();await h.a('tab:kal');await h.a('go:2027-02-08');await h.a('wm:2027-02-08');await p.locator('#xs button',{hasText:'Ferie eller syk'}).click();await w(80);
    await p.locator('#xs button,#xs label',{hasText:'Skyv alt'}).first().click();await w(60);await h.x('ok');await w(100);await T.send();
    await T.run();await h.a('psync');await T.to(0);await h.x('ok');await w(100);await T.send();const u=T.uker(),k=Object.keys(u).sort();
    ok(T.srv().length===24&&!T.dbl().length&&!u['2027-02-08']&&k.length===8&&k[7]==='2027-03-15'&&k.every(x=>u[x].length===3),'er den siste uka skjøvet av ferien, kommer resten av planen rett etter',k.map(x=>x.slice(5)+': '+u[x].length).join(', '));
    ok(!clean(h),'ingen feil',clean(h));await h.c.close();
    /* veiviseren mot en konkurranse, og så en uke ferie */
    const s2=tom();s2.ev=s2.ev.filter(e=>!/^RACE/.test(e.category));const q=await start(browser,srv.url,{s:s2}),Q=tools(q);
    await q.a('tab:plan');await q.a('wiz');await q.p.fill('[data-f="w:race"]','2027-04-10');await q.p.keyboard.press('Tab');await q.w(80);await q.a('wzok');await q.w(100);await q.a('pplace');await Q.to(4);await q.x('ok');await q.w(100);await Q.send();
    await q.a('tab:kal');await q.a('go:2027-01-25');await q.a('wm:2027-01-25');await q.p.locator('#xs button',{hasText:'Ferie eller syk'}).click();await q.w(80);await q.p.locator('#xs button,#xs label',{hasText:'Skyv alt'}).first().click();await q.w(60);await q.x('ok');await q.w(100);await Q.send();
    await Q.run();await q.a('psync');await Q.to(0);const t=await Q.xs();
    ok(/Konkurransen er .*10\. april.*men planen går til .*15\. april.*Ta bort en uke i planen, så treffer nedtrappingen/.test(t),'går planen forbi konkurransen, får du vite det og hva du kan gjøre',(t.match(/Konkurransen er.{0,140}/)||[t.slice(0,200)])[0]);
    ok(!clean(q),'ingen feil der heller',clean(q));await q.c.close();
  },

  async tovinduer({browser,srv}){
    console.log('To vinduer, og ting du har skrevet, men ikke lagret');
    const h=await start(browser,srv.url),{p,s,w,c}=h,q=await c.newPage();
    await q.clock.install({time:new Date(NOW+'T09:01:00+01:00')});await icu.mount(q,s);await q.goto(srv.url);await q.waitForTimeout(250);await q.click('#bPlan');await q.waitForSelector('#plB .ev');await q.waitForTimeout(200);
    const names=(x,d)=>x.$$eval('[data-d="'+d+'"] .ev .et b',l=>l.map(e=>e.textContent)),add=async(x,d,t)=>{await x.locator('[data-a="plus:'+d+'"]').first().click();await x.locator('#xs [data-x="w:run"]').click();await x.waitForSelector('#plan .ob');await x.fill('#obQ',t);await x.locator('[data-a="quick"]').click();await x.waitForTimeout(60);await x.locator('[data-a="save"]').first().click();await x.waitForTimeout(250)};
    await add(p,'2027-01-15','41 min rolig');await q.waitForTimeout(250);const b1=await names(q,'2027-01-15');await add(q,'2027-01-22','43 min rolig');await w(250);const a1=await names(p,'2027-01-22');const D=Object.values((await h.draft()).add).length;
    ok(b1.length===1&&a1.length===1&&D===2,'det du legger til i ett vindu, vises i det andre, og ingen av dem skriver over',J([b1,a1,D]));await q.close();
    /* teksten i «Skriv økta kjapt» er med selv om du trykker rett på «Legg til» */
    await h.plus('2027-01-16');await h.x('w:run');await p.waitForSelector('#plan .ob');await p.fill('#obQ','40 min I2');await h.save();await w(80);const e=Object.values((await h.draft()).add).find(e=>e.date==='2027-01-16');
    ok(e&&e.sec===2400&&!(await p.isVisible('#plan .ob')),'«Legg til» tar med det som står i feltet',J(e&&[e.name,e.sec]));
    await h.plus('2027-01-17');await h.x('w:run');await p.waitForSelector('#plan .ob');await p.fill('#obQ','40 min I2');await h.a('cancel');await w(60);ok(await p.isVisible('#sheet'),'«Avbryt» spør når noe står i feltet',flat(await p.innerText('#sheet')));await p.click('#shOk');await w(60);if(await p.isVisible('#plan .ob')){await h.a('cancel');await p.click('#shNo');await w(60)}
    /* skjemaene spør før det du har fylt ut, forsvinner */
    await h.plus('2027-01-15');await h.x('note');await p.keyboard.press('Escape');await w(60);const tomt=await p.isVisible('#sheet');await h.close();
    await h.plus('2027-01-15');await h.x('note');await p.fill('#xs [data-f="name"]','Leir');await p.mouse.click(15,450);await w(60);const uten=await p.isVisible('#xs [data-f="name"]')&&!(await p.isVisible('#sheet'));await p.keyboard.press('Escape');await w(60);const q1=flat(await p.innerText('#sheet'));await p.click('#shOk');await w(60);const igjen=await p.inputValue('#xs [data-f="name"]');await p.keyboard.press('Escape');await w(60);await p.click('#shNo');await w(60);
    ok(!tomt&&uten&&/^Forkaste det du har fylt ut\? .*Fortsett å endre Forkast/.test(q1)&&igjen==='Leir'&&!(await p.isVisible('#xs [data-f="name"]')),'et utfylt skjema spør før det lukkes, et tomt gjør ikke',J([tomt,uten,q1,igjen]));
    ok(!clean(h),'ingen feil',clean(h));await c.close();
  },

  async vinduplan({browser,srv}){
    console.log('Noe endres et annet sted mens du holder på: ingenting du skriver, blir borte');
    const h=await start(browser,srv.url),{p,s,w,c}=h,names=(x,d)=>x.$$eval('[data-d="'+d+'"] .ev .et b',l=>l.map(e=>e.textContent)),xs=async x=>flat(await x.innerText('#xs'));
    const add=async(x,d,sp,t)=>{await x.locator('[data-a="plus:'+d+'"]').first().click();await x.locator('#xs [data-x="w:'+sp+'"]').click();await x.waitForSelector('#plan .ob');await x.fill('#obQ',t);await x.locator('[data-a="save"]').first().click();await x.waitForTimeout(250)};
    const vindu=async()=>{const q=await c.newPage();await q.clock.install({time:new Date(NOW+'T09:01:00+01:00')});await icu.mount(q,s);await q.goto(srv.url);await q.waitForTimeout(250);await q.click('#bPlan');await q.waitForSelector('#plB .ev');await q.waitForTimeout(200);return q};
    /* svaret ble borte, og økta endres før kalenderen er hentet på nytt */
    await add(p,'2027-01-15','ride','2 t I2');s.fail.push({m:'POST',path:/^\/events\/bulk$/,n:1,how:'after'});await h.a('review');await h.x('send');await p.locator('#xs button',{hasText:'Prøv igjen'}).waitFor();await h.close();await w(100);
    await p.locator('[data-d="2027-01-15"] .ev').filter({hasText:'2 t'}).first().click();await h.x('edit');await p.waitForSelector('#plan .ob');await p.fill('.obn input','Tur med venner');await p.locator('[data-f="indoor"]').first().check();await p.locator('[data-a="tag:hard"]').first().click();
    await p.clock.setSystemTime(new Date(NOW+'T09:40:00+01:00'));await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await w(400);await h.save();await w(200);const n1=await names(p,'2027-01-15');await h.a('review');await h.x('send');await h.sent();await h.x('ok');await w(200);
    const e1=s.ev.filter(e=>e.start_date_local.startsWith('2027-01-15')&&e.category==='WORKOUT');
    ok(n1.filter(n=>n==='Tur med venner').length===1&&e1.length===1&&e1[0].name==='Tur med venner'&&e1[0].indoor&&e1[0].tags.includes('hard'),'økta du endrer mens kalenderen hentes på nytt, beholder navn, merke og inne',J([n1,e1.map(e=>[e.name,e.indoor,e.tags])]));
    /* to vinduer: det ene sender mens du legger til i det andre */
    const q=await vindu();await add(p,'2027-01-16','run','41 min rolig');await q.waitForTimeout(250);let slipp;const hold=new Promise(r=>slipp=r);await p.route(/\/events\/bulk/,async r=>{await hold;await r.fallback()});
    await h.a('review');await h.x('send');await w(200);await add(q,'2027-01-22','run','43 min rolig');slipp();await h.sent();await h.x('ok');await w(300);await q.waitForTimeout(900);
    const d2=Object.values((await h.draft()).add).map(e=>e.date),a2=await names(p,'2027-01-22'),b2=await names(q,'2027-01-22');ok(J(d2)==='["2027-01-22"]'&&a2.some(n=>/43 min/.test(n))&&b2.some(n=>/43 min/.test(n))&&!!h.srv('2027-01-16','Rolig 41 min'),'det du legger til i ett vindu mens det andre sender, er der etterpå',J([d2,a2,b2]));
    /* «Se over» står åpent mens noe endres i det andre vinduet */
    await h.a('review');const s0=await xs(p);await add(q,'2027-01-23','run','44 min rolig');await w(400);const s1=await xs(p);
    ok(!/44 min/.test(s0)&&/Noe er endret i et annet vindu\. Se over en gang til\./.test(s1)&&/44 min/.test(s1),'«Se over» viser alltid det som faktisk sendes',s1.slice(0,160));await h.x('send');await h.sent();await h.x('ok');await w(200);await q.close();
    /* brick spør før det du har skrevet, forsvinner */
    await h.plus('2027-01-21');await h.x('brick');await p.fill('#xs [data-f="ride"]','70 min I2');await p.keyboard.press('Escape');await w(80);ok(await p.isVisible('#sheet'),'«Brick» spør før det du har skrevet, forsvinner');await p.click('#shNo');await w(60);await h.close();
    /* biblioteket får også det som står i feltet */
    await h.plus('2027-01-21');await h.x('w:run');await p.waitForSelector('#plan .ob');await p.fill('#obQ','5x3 min I4 p 1 min');await h.a('quick');await p.fill('#obQ','13 min rolig');await h.a('lib');await w(100);const lb=J(Object.values((await h.draft()).lib||{}));
    ok(/5x/.test(lb)&&/13m/.test(lb),'«Lagre i biblioteket» tar med det som står i feltet',lb.slice(0,300));
    ok(!clean(h),'ingen feil',clean(h));await c.close();
    /* det andre vinduet flytter og sletter noe som er med i sendingen, mens den går */
    const h2=await start(browser,srv.url),P2=h2.p,q2=await (async()=>{const q=await h2.c.newPage();await q.clock.install({time:new Date(NOW+'T09:01:00+01:00')});await icu.mount(q,h2.s);await q.goto(srv.url);await q.waitForTimeout(250);await q.click('#bPlan');await q.waitForSelector('#plB .ev');await q.waitForTimeout(200);return q})();
    await add(P2,'2027-01-15','run','41 min rolig');await add(P2,'2027-01-16','run','43 min rolig');await q2.waitForTimeout(300);let slipp2;const hold2=new Promise(r=>slipp2=r);await P2.route(/\/events\/bulk/,async r=>{await hold2;await r.fallback()});await h2.a('review');await h2.x('send');await h2.w(300);
    await q2.locator('[data-d="2027-01-15"] .ev').filter({hasText:'41 min'}).first().click();await q2.locator('#xs [data-x="move"]').click();await q2.locator('#xs [data-x="d:2027-01-14"]').click();await q2.waitForTimeout(150);await q2.locator('[data-d="2027-01-16"] .ev').filter({hasText:'43 min'}).first().click();await q2.locator('#xs [data-x="del"]').click();await q2.waitForTimeout(150);
    await q2.locator('[data-a="review"]:visible').first().click();await q2.locator('#xs [data-x="send"]').click();await q2.waitForTimeout(100);const t9=flat(await q2.textContent('#toast'));await q2.locator('#xs [data-x="close"]').click();
    slipp2();await h2.sent();await h2.x('ok');await h2.w(900);const D9=await h2.draft(),b9=[await names(q2,'2027-01-14'),await names(q2,'2027-01-15'),await names(q2,'2027-01-16')];
    ok(t9==='Det sendes alt fra et annet vindu','bare ett vindu sender om gangen',t9);
    ok(!Object.keys(D9.add).length&&Object.values(D9.mod).map(m=>m.date).join()==='2027-01-14'&&Object.keys(D9.del).length===1&&b9[0].includes('Rolig 41 min')&&!b9[1].includes('Rolig 41 min')&&!b9[2].includes('Rolig 43 min'),'og det du flytter og sletter i det andre vinduet imens, står klart til å sendes etterpå',J([D9.add,D9.mod,D9.del,b9]));
    await h2.a('review');await h2.x('send');await h2.sent();ok(!!h2.srv('2027-01-14','Rolig 41 min')&&!h2.srv('2027-01-15','Rolig 41 min')&&!h2.srv('2027-01-16','Rolig 43 min'),'så serveren ender med det du gjorde sist');ok(!clean(h2),'ingen feil',clean(h2));await h2.c.close();
    /* oppdater kalenderen fra to vinduer, og en egen økt som tas med i planen */
    const s3=tom(),g=await start(browser,srv.url,{s:s3}),G=tools(g),k=await g.c.newPage();await G.ny(2);await G.send();
    await k.clock.install({time:new Date(NOW+'T09:01:00+01:00')});await icu.mount(k,s3);await k.goto(srv.url);await k.waitForTimeout(250);await k.click('#bPlan');await k.waitForSelector('#plB .ev');const kx=async a=>{await k.locator('#plan [data-a="'+a+'"]').first().click();await k.waitForTimeout(80)};await kx('tab:plan');await k.locator('.prw.run .pr').first().click();await k.waitForSelector('[data-a="psync"]');await kx('psync');await k.selectOption('#xs [data-f="to"]','0');await k.waitForTimeout(80);const k0=await xs(k);
    await G.run();await g.a('psync');await G.to(0);await g.x('ok');await g.w(100);await k.waitForTimeout(400);const k1=await xs(k),nD=Object.keys((await g.draft()).add).length;await k.close();await G.send();
    ok(/18 nye/.test(k0)&&/Kalenderen er lik planen/.test(k1)&&nD===18&&G.srv().length===24&&!G.dbl().length,'«Oppdater kalenderen» i to vinduer legger ikke inn det samme to ganger',[k0.slice(0,60),k1.slice(0,70),nD,G.srv().length].join(' · '));
    ok(!clean(g),'ingen feil der heller',clean(g));await g.c.close();
    /* samme uker lagt inn på to enheter, og «Angre» på den ene etter at øktene er kjent igjen */
    const s4=tom(),x1=await start(browser,srv.url,{s:s4}),X1=tools(x1);await X1.ny(2);await X1.send();const x2=await start(browser,srv.url,{s:s4}),X2=tools(x2);await x2.w(200);await X2.run();await x2.a('psync');await X2.to(4);await x2.x('ok');await x2.w(200);
    await X1.run();await x1.a('psync');await X1.to(4);await x1.x('ok');await x1.w(100);await x1.p.evaluate(()=>{const P=TraakkPlanDel,e=P.K.view(P.st.base,P.st.D).filter(e=>e.isNew&&e.name==='Terskel').pop();P.move(e.key,P.K.addDays(e.date,1))});await x1.w(150);await X1.send();const n4=X1.srv().join('|');
    await x2.p.evaluate(()=>{const P=TraakkPlanDel,e=P.st.base.find(e=>e.name==='Rolig'&&e.date>='2027-01-18');P.move(e.key,P.K.addDays(e.date,1))});await x2.w(150);await x2.p.evaluate(()=>TraakkPlanDel.load());await x2.w(600);const t4=flat(await x2.p.textContent('#toast'));await x2.p.evaluate(()=>TraakkPlanDel.undo());await x2.w(300);const c4=await x2.count();
    ok(/6 økter i planen er alt lagt inn fra en annen enhet/.test(t4)&&!c4&&X1.srv().join('|')===n4&&!X1.dbl().length,'«Angre» etter at øktene er kjent igjen, legger dem ikke inn en gang til',[t4,c4,X1.srv().length].join(' · '));ok(!clean(x1)&&!clean(x2),'ingen feil på noen av dem',clean(x1)+clean(x2));await x1.c.close();await x2.c.close();
    /* utkastet til en plan er åpent her, og sendes fra det andre vinduet. Det du lagrer etterpå, blir en egen plan */
    const f=await start(browser,srv.url),pl=()=>f.s.fold.filter(y=>y.type==='PLAN').map(y=>y.name);await f.a('tab:plan');await f.p.waitForSelector('.pr');await f.p.locator('.pr').filter({hasText:'Klubbens vinterplan'}).first().click();await f.w(200);await f.a('pdup');await f.w(400);
    const f2=await f.c.newPage();await f2.clock.install({time:new Date(NOW+'T09:01:00+01:00')});await icu.mount(f2,f.s);await f2.goto(srv.url);await f2.waitForTimeout(250);await f2.click('#bPlan');await f2.waitForTimeout(500);if(await f2.locator('[data-a="pclose"]:visible').count()){await f2.locator('[data-a="pclose"]').click();await f2.waitForTimeout(200);if(await f2.isVisible('#sheet'))await f2.click('#shAlt')}
    await f2.locator('[data-a="review"]:visible').first().click();await f2.locator('#xs [data-x="send"]').click();await f2.locator('#xs [data-x="ok"]').waitFor();await f2.locator('#xs [data-x="ok"]').click();await f.w(600);const p1=pl();
    await f.plus('2001-01-03');await f.x('w:run');await f.p.waitForSelector('#plan .ob');await f.p.fill('#obQ','30 min rolig');await f.save();await f.w(200);await f.a('psave');await f.w(300);const t5=flat(await f.p.textContent('#toast'));await f.a('review');await f.x('send');await f.sent();const p5=pl();
    ok(p1.filter(n=>/Klubbens/.test(n)).join()==='Klubbens vinterplan,Klubbens vinterplan (kopi)'&&/sendt fra et annet vindu/.test(t5)&&/kopi 2/.test(t5)&&p5.filter(n=>/Klubbens/.test(n)).join()==='Klubbens vinterplan,Klubbens vinterplan (kopi),Klubbens vinterplan (kopi 2)','en plan som er sendt fra et annet vindu mens du redigerte den, lagres som en kopi med eget navn',J([t5,p5]));
    ok(!clean(f),'ingen feil',clean(f));await f.c.close();
  }};
};

/* deler mot sykkel, løp og styrke */
exports.okt=({open,ok,txt,settle,waitFor})=>{
  const dag=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}T00:00:00`};
  const P=v=>({value:v,units:'%ftp'}),S=v=>({value:v,units:'%pace'}),set={key:'testkey',ftp:250,tPace:270,rFtp:280,lthr:170};
  const server=ev=>(i,q)=>q.method()==='GET'?{status:200,body:/\/events/.test(q.url())?J(ev):'[]'}:q.method()==='PUT'?{status:200,body:'{}'}:{status:201,body:'{"id":"i9","activities":[{"id":"i9"}]}'};

  return {
  async dagensokt({browser,srv}){
    console.log('Dagens økt med ett trykk, slutten av økta, og to vinduer med samme opplasting');
    const ev=[{id:1,category:'WORKOUT',type:'Ride',name:'Kort sykkel',start_date_local:dag(),workout_doc:{steps:[{duration:60,power:P(100)},{duration:60,power:P(50)}]}},{id:2,category:'WORKOUT',type:'Run',name:'Kort løp',start_date_local:dag(),workout_doc:{steps:[{duration:120,pace:S(80)}]}}];
    let p=await open(browser,srv.url,{settings:set,icu:server(ev)});await settle(p);
    for(const [k,n] of [['run','Kort løp'],['bike','Kort sykkel']]){
      await p.click('#home [data-s='+k+']');await settle(p);const b=p.locator('#vNext .idag'),t=flat(await b.innerText()),bx=await b.boundingBox();await b.click();await settle(p);
      ok(t==='I dag '+n&&bx.y+bx.height<900&&await txt(p,'chartH')===n&&/ er klar\. Trykk ▶ når du vil starte$/.test(await txt(p,'toast'))&&await txt(p,'vTime')==='0:00'&&!(await b.count()),(k==='run'?'Løp':'Sykkel')+': dagens økt velges med ett trykk, uten å starte',t+' · '+await txt(p,'toast'));
      if(k==='run')await p.click('#bHome');await settle(p)}
    /* økta er ferdig: klokka stopper der, også om du venter før du lagrer */
    await p.click('#cTr');await settle(p);await p.evaluate(()=>{__bt.dev.tr.w=200});await p.click('#bStart');await p.clock.runFor(121000);await p.evaluate(()=>{__bt.dev.tr.w=0});await p.clock.runFor(9000);
    ok(/Kort sykkel er fullført/.test(await p.innerText('#sheet')),'når planen er ferdig, spør Tråkk om du vil lagre eller sykle videre');
    await p.click('#shOk');await settle(p);const sum=flat(await p.innerText('.sum'));ok(/Tid 2:00 Snittwatt 200 W/.test(sum),'og tida du ventet, er ikke med i økta',sum.slice(0,120));
    ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));await p.context().close();

    /* nettet er borte når økta lagres. Kommer det tilbake, laster bare ett av vinduene opp */
    let nede=true;const posts=[];p=await open(browser,srv.url,{settings:set,icu:(i,q)=>{if(q.method()==='GET')return {status:200,body:'[]'};if(q.method()==='POST'){posts.push(nede?503:201);if(nede)return {status:503,body:''}}return {status:q.method()==='PUT'?200:201,body:'{"id":"i9","activities":[{"id":"i9"}]}'}}});
    await p.click('#home [data-s=run]');await p.click('#bStart');await p.clock.runFor(20000);await p.click('#bStop');await p.click('#shOk');await waitFor(()=>posts.length);await settle(p);
    const q=await p.context().newPage();await q.addInitScript(mockDevices);await q.goto(srv.url);await settle(q);await settle(q);nede=false;posts.length=0;
    await p.context().setOffline(true);await p.waitForTimeout(80);await p.context().setOffline(false);await waitFor(()=>posts.length);await settle(p);await settle(p);await p.clock.runFor(20000);await settle(p);
    ok(posts.length===1,'er Tråkk åpen i to vinduer, lastes økta opp én gang',posts.join());await p.context().close();
  },

  async styrkekryss({browser,srv}){
    console.log('Styrke: spenn i reps, haken på en planke, og en mal du ikke har lagret');
    const L=['Knebøy 3x8-10 60 kg','Planke 3x30-45 s','Benkpress 3x8 50 kg (tempo 3-1-1)'],ev=[{id:3,category:'WORKOUT',type:'WeightTraining',name:'Spenn',start_date_local:dag(),description:L.map(x=>'- '+x).join('\n')}];
    const p=await open(browser,srv.url,{settings:set,icu:server(ev)});await settle(p);await p.click('#home [data-s=str]');
    /* malen spør før den forkastes */
    await p.click('#bNewTpl');await p.fill('#edN','Styrke torsdag');await p.keyboard.press('Escape');const q=await p.isVisible('#sheet')&&flat(await p.innerText('#sheet'));await p.click('#shOk');const n=await p.inputValue('#edN');await p.keyboard.press('Escape');await p.click('#shNo');await settle(p);
    ok(/^Forkaste det du har fylt ut\?/.test(q)&&n==='Styrke torsdag'&&!(await p.isVisible('#xs')),'en mal med navn forkastes ikke med ett feiltrykk',J([q,n]));
    await p.locator('[data-sp]').first().click();await settle(p);const x=await p.$$eval('#qList .qx',l=>l.map(e=>e.innerText.replace(/\s+/g,' ').slice(0,70)+' | '+[...e.querySelectorAll('.qrow input')].map(i=>i.value||i.placeholder).join()));
    ok(/^Knebøy .*Plan 60 kg 8–10 reps/.test(x[0])&&/60,8,60,8,60,8$/.test(x[0])&&/^Planke .*30–45 s/.test(x[1])&&/30,30,30$/.test(x[1])&&/tempo 3-1-1/.test(x[2]),'spenn i planen vises, og sett for sett starter på det laveste',x.join(' // '));
    /* haken på raden mens tidtakeren går, gir tida du holdt */
    const rad=(i,j)=>p.locator(`.qrow[data-i="${i}"][data-j="${j}"]`);await rad(1,0).locator('[data-a=go]').click();await p.clock.runFor(5300);await p.clock.runFor(12000);await rad(1,0).locator('[data-a=ok]').click();await p.clock.runFor(300);
    const v=+(await rad(1,0).locator('[data-f=secs]').inputValue());ok(v>=11&&v<=14,'haken midt i en planke lagrer tida du holdt, ikke målet',v+' s');
    ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));await p.context().close();
  },

  async knappekryss({browser,srv}){
    console.log('Knapper: Click som ikke svarer, og girskift i loggen');
    let p=await open(browser,srv.url,{settings:set});await p.click('#home [data-s=bike]');
    const logg=()=>p.evaluate(()=>document.getElementById('log').textContent);
    await p.evaluate(()=>{__bt.dev.ck.deaf=true});await p.click('#cCk');await settle(p);await p.clock.runFor(5000);await settle(p);
    ok(/Click er koblet til, men svarte ikke\. Prøv et trykk på en knapp/.test(await txt(p,'toast'))&&/svarte ikke på RideOn/.test(await logg()),'svarer ikke Click, får du vite hva du kan prøve',await txt(p,'toast'));
    await p.click('#cCk');ok(/lukk Zwift og Companion, og koble den til på nytt/.test(await p.innerText('#sheet')),'og arket til Click sier hva som ofte er galt');await p.click('#shNo');
    await p.click('#cTr');await settle(p);await p.click('#modeSeg [data-m=slope]');await p.click('#bStart');await p.clock.runFor(2000);const g0=await txt(p,'gearN');for(let i=0;i<3;i++){await p.evaluate(()=>{__bt.ck(1,0);__bt.ck(0,0)});await p.clock.runFor(400)}await p.clock.runFor(3000);
    const g1=await txt(p,'gearN'),l=(await logg()).match(/Gir \d+, -?\d+,\d %/g)||[];ok(+g1===+g0+3&&l.length===1&&l[0].startsWith('Gir '+g1+','),'tre raske girskift gir ett nytt gir i loggen, med motstanden rulla fikk',g0+' → '+g1+' · '+l.join(' / '));
    ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));await p.context().close();
  },

  async faner({browser,srv}){
    console.log('Økta i to faner, og møllefarten din');
    const ev=[{id:1,category:'WORKOUT',type:'Ride',name:'Kort',start_date_local:dag(),workout_doc:{steps:[{duration:60,power:P(60)},{duration:20,power:P(90)}]}},{id:2,category:'WORKOUT',type:'Run',name:'Fort',start_date_local:dag(),workout_doc:{steps:[{duration:20,pace:S(75)},{duration:40,pace:S(115)}]}}];
    let p=await open(browser,srv.url,{settings:set,icu:server(ev)});const c=p.context();await settle(p);
    const ny=async()=>{const q=await c.newPage();q.errs=[];q.on('pageerror',e=>q.errs.push(e.message));q.on('dialog',d=>d.accept());await q.clock.install();await q.addInitScript(mockDevices);await q.goto(srv.url);await settle(q);await settle(q);return q},vis=(x,s)=>x.isVisible(s);
    /* økta går i den ene fanen, og den lukkes */
    await p.click('#home [data-s=bike]');await p.click('#bStart');await p.clock.runFor(62000);await settle(p);const q=await ny(),v0=await vis(q,'#sheet');await p.close();await q.waitForSelector('#sheet:not([hidden])');const t=flat(await q.innerText('#sheet'));
    ok(!v0&&/1:0\d/.test(t),'lukkes fanen økta går i, spør den andre om du vil fortsette',v0+' · '+t.slice(0,120));
    /* fanen lastes på nytt mens Planlegg er åpen i en annen: den som lastes på nytt, får økta tilbake */
    const u=await ny();await u.click('#bPlan');await settle(u);await q.click('#shOk');await settle(q);await q.clock.runFor(3000);await q.reload();await settle(q);await q.waitForSelector('#sheet:not([hidden])',{timeout:5000}).catch(()=>{});await u.clock.runFor(4000);await settle(u);
    ok(await vis(q,'#sheet')&&/Fortsette økta\?/.test(await q.innerText('#sheet'))&&!(await vis(u,'#sheet')),'lastes fanen på nytt mens Planlegg er åpen i en annen, får den økta tilbake med en gang',await txt(q,'toast'));await u.close();
    /* forkastes den, kan en ny økt startes og lagres i en annen fane */
    await q.click('#shAlt');if(await vis(q,'#sheet'))await q.click('#shOk');await settle(q);const l=await q.evaluate(async()=>(await navigator.locks.query()).held.map(x=>x.name));const r=await ny();
    await r.click('#home [data-s=bike]');await r.click('#bStart');await r.clock.runFor(20000);await settle(r);const cur=await dbGet(r,'kv','current');ok(!l.length&&cur&&cur.el>=15,'og forkaster du den, kan du starte en ny i en annen fane',J([l,cur&&cur.el]));
    /* mens den går, kan ikke en økt startes i den første */
    if(await vis(q,'#home'))await q.click('#home [data-s=bike]');await q.click('#bStart');await settle(q);await settle(q);const s1=await txt(q,'toast');await q.clock.runFor(4000);
    ok(/En økt går alt i en annen fane/.test(s1)&&await txt(q,'vTime')==='0:00','starter du en til mens den går, får du vite det, og ingenting skrives over',s1+' · '+await txt(q,'vTime'));
    ok(!q.errs.length&&!r.errs.length,'ingen feil i fanene',[...q.errs,...r.errs].join(' | '));await c.close();
    /* «Neste steg» i pause på det siste steget */
    p=await open(browser,srv.url,{settings:set,icu:server(ev)});await settle(p);await p.click('#home [data-s=bike]');await p.click('#vNext .idag');await settle(p);await p.click('#bStart');await p.clock.runFor(65000);await p.click('#bStart');await p.clock.runFor(500);await p.click('#bSkip');await settle(p);
    ok(/Kort er fullført/.test(await p.innerText('#sheet')),'hopper du over det siste steget i pause, er økta ferdig med en gang',flat(await p.innerText('#sheet')).slice(0,80));await p.context().close();
    /* møllefarten du har stilt inn selv, er den samme etter en planlagt økt */
    p=await open(browser,srv.url,{settings:{...set,tmSpd:9.5},icu:server(ev)});await settle(p);await p.click('#home [data-s=run]');const m=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('trakk.settings')).tmSpd),m0=await m();await p.click('#vNext .idag');await settle(p);await p.click('#bStart');await p.clock.runFor(61500);await settle(p);await p.click('#shOk');await settle(p);
    ok(m0===9.5&&await m()===9.5,'møllefarten din er den samme etter en planlagt økt',m0+' → '+await m());ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));await p.context().close();
  }};
};
