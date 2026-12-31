// Gjennomgangen før v1: det som ble funnet og rettet, holdes på plass her. Alt innhold er oppdiktet.
module.exports=({open,ok,txt,settle,waitFor,dbGet})=>{
  const day=(n,h)=>{const d=new Date();d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}T${String(h).padStart(2,'0')}:00:00`};
  const P=v=>({value:v,units:'%ftp'}),flat=t=>t.replace(/\s+/g,' ').trim();
  const reply=ev=>(i,q)=>q.method()==='GET'?{status:200,body:/\/events/.test(q.url())?JSON.stringify(typeof ev==='function'?ev():ev):'[]'}:q.method()==='PUT'?{status:200,body:'{}'}:{status:201,body:JSON.stringify({id:'i9',activities:[{id:'i9'}]})};
  const card=(p,n)=>p.locator('#wlist .card',{hasText:n});
  const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('trakk.settings')||'{}'));
  const label=p=>p.getAttribute('#bStart','aria-label');
  const key=(p,k,o={})=>p.evaluate(([k,o])=>{(o.on?document.querySelector(o.on):document.body).dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}))},[k,o]);
  const set=async(p,id,v)=>{await p.locator('#'+id).fill(v);await p.locator('#'+id).blur()};
  const posts=p=>p.icu.filter(x=>x.method==='POST');

  return {
  async tannhjul({browser,srv}){
    console.log('Innstillinger fra forsiden');
    const p=await open(browser,srv.url,{settings:{ftp:250,sport:'bike'}}),vis=s=>p.isVisible(s),u0=p.url();
    await p.click('#bInnst');await settle(p);
    ok(await vis('#p-innst')&&await vis('#sFtp')&&!await vis('#home')&&!await vis('.dock')&&!await vis('.tabs')&&!await vis('#cHr')&&!await vis('#bInnst'),'tannhjulet åpner bare innstillingene');
    await p.keyboard.press('Space');await p.clock.runFor(500);ok(await label(p)==='Start','mellomrom starter ingen økt herfra');
    await set(p,'sFtp','260');await p.click('#inHd [data-s=run]');ok(await vis('#sTp')&&!await vis('#sFtp'),'Løp viser innstillingene for løp');
    await p.click('#inHd [data-s=str]');ok(await vis('#sRestS')&&!await vis('#sTp')&&await vis('#sKey'),'Styrke viser innstillingene for styrke');
    await p.goBack();await settle(p);ok(await vis('#home')&&!await vis('#p-innst')&&p.url()===u0,'Tilbake går til forsiden');
    await p.click('#bInnst');await p.click('#bWipe');await p.goBack();await settle(p);ok(await vis('#p-innst'),'med et spørsmål oppe blir du stående');
    await p.click('#shNo');await p.click('#bHome');await settle(p);ok(await vis('#home')&&!await p.evaluate(()=>history.state),'«‹ Tråkk» går til forsiden og rydder i historikken');
    await p.evaluate(()=>{document.getElementById('bInnst').click();document.getElementById('bHome').click();document.getElementById('bInnst').click()});await settle(p);await p.goBack();await settle(p);ok(await vis('#home')&&p.url()===u0,'også når du går raskt ut og inn');
    await p.click('#home [data-s=bike]');ok(!await vis('#p-innst')&&!await vis('#bInnst')&&await vis('.dock'),'økta åpnes som før');
    await p.click('.tabs [data-t=innst]');ok(await vis('#sFtp')&&await p.inputValue('#sFtp')==='260'&&!await vis('#inHd'),'fanen inne i Sykkel er der fortsatt, med det du endret');
    ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));await p.context().close();
  },
  async nyversjon({browser,srv}){
    console.log('Beskjed på forsiden om ny versjon');
    const p=await open(browser,srv.url,{settings:{ftp:250}}),vis=()=>p.isVisible('#hNy');let ute='9.0.0',side=null,laster=0;
    const har=(await txt(p,'ver')).split(' ')[0];
    ok(!await vis(),'samme versjon: ingen beskjed');
    await p.route('**/versjon.txt',r=>ute===null?r.abort():ute===404?r.fulfill({status:404,body:'9.0.0'}):r.fulfill({body:ute}));
    await p.route(srv.url,r=>{if(r.request().isNavigationRequest())laster++;return side?r.fulfill({contentType:'text/html',body:side}):r.continue()});
    const senere=async()=>{await p.clock.runFor(361000);await settle(p)};
    for(const [v,t] of [['1.0.99','eldre versjon'],['<html>','noe annet enn et versjonsnummer'],[404,'fila mangler'],[null,'uten nett']]){ute=v;await senere();ok(!await vis(),t+': ingen beskjed')}
    ute='9.0.0';await p.click('#home [data-s=run]');await senere();await p.click('#bHome');await settle(p);
    ok(await vis()&&(await txt(p,'hNyV'))==='9.0.0 er klar. Du har '+har+'.','nyere versjon ute: beskjed på forsiden',await txt(p,'hNyV'));
    await p.click('#home [data-s=run]');ok(!await vis(),'og bare der');await p.click('#bHome');
    await p.click('#bNy');await settle(p);ok(laster===0&&/ikke helt klar/.test(await txt(p,'toast')),'er siden selv ikke kommet ut ennå, lastes ingenting på nytt',await txt(p,'toast'));
    await p.evaluate(()=>localStorage.setItem('prove','1'));side="<!doctype html><script>const VER='9.0.0'</script><p id=ny>ny</p>";
    await p.click('#bNy');await p.waitForSelector('#ny');ok(laster===1&&await p.evaluate(()=>localStorage.getItem('prove')==='1'&&!!localStorage.getItem('trakk.settings')),'«Oppdater» laster den nye, og det som er lagret, blir liggende');
    ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));await p.context().close();
  },
  async ramme({browser,srv}){
    console.log('Rammen: økt uten data, forkast ved oppstart, tallfelt, nøkkelsjekk, snarveier, Planlegg på tregt nett og opplasting som ble avbrutt');
    let p=await open(browser,srv.url,{settings:{ftp:250}});
    await p.click('#home [data-s=bike]');
    /* start og pause før første sekund: før ble appen stående låst, uten data og uten vei ut */
    await p.click('#bStart');await p.click('#bStart');await p.click('#bStop');
    ok(await txt(p,'toast')==='Ingen data å lagre'&&await label(p)==='Start'&&await p.evaluate(()=>document.getElementById('bStop').disabled),'en økt uten ett sekund med data nullstilles når du trykker Avslutt',await txt(p,'toast')+' / '+await label(p));
    await p.keyboard.press('Escape');await p.click('#bHome');
    ok(await p.isVisible('#home'),'og du kommer tilbake til forsiden');

    /* tastatur: mellomrom trykker knappen som har fokus, og starter ikke økta bak den */
    await p.click('#home [data-s=bike]');await p.click('#cTr');await p.clock.runFor(1500);
    await p.focus('#up');await p.keyboard.press('Space');await p.clock.runFor(500);
    ok(await label(p)==='Start'&&/^135 ?W$/.test(await txt(p,'vT')),'mellomrom på en knapp trykker knappen (125 → 135 W), og starter ikke økta',await label(p)+' '+await txt(p,'vT'));
    await p.evaluate(()=>document.activeElement.blur());
    await p.click('#bStart');await p.clock.runFor(4000);await p.click('#bStop');
    const erg=await txt(p,'vT');
    await key(p,' ');await key(p,'ArrowUp');await key(p,'ArrowUp');await p.clock.runFor(500);
    ok(await p.isVisible('#sheet')&&await label(p)==='Pause'&&await txt(p,'vT')===erg,'snarveiene virker ikke på økta mens et spørsmål står oppe',await label(p)+' '+await txt(p,'vT'));
    await p.click('#shNo');await p.clock.runFor(8000);

    /* lukker du fanen midt i økta, spør Tråkk neste gang. Escape skal hente økta fram, ikke lagre og laste opp */
    await p.evaluate(()=>{window.onbeforeunload=null});await p.reload({waitUntil:'load'}).catch(()=>{});await settle(p);
    const sh=async()=>await p.isVisible('#sheet')?await txt(p,'shT')+' | '+await txt(p,'shOk')+' / '+(await p.isVisible('#shAlt')?await txt(p,'shAlt')+' / ':'')+await txt(p,'shNo'):'';
    ok(await sh()==='Fortsette økta? | Fortsett økta / Forkast økta / Lagre og avslutt','etter omlasting kan økta fortsettes, forkastes eller lagres',await sh());
    await p.keyboard.press('Escape');await settle(p);
    ok(!(await p.isVisible('#sheet'))&&/^0:1[0-2]$/.test(await txt(p,'vTime'))&&(await dbGet(p,'rides',null)).length===0,'Escape henter økta fram igjen, uten å lagre den',await txt(p,'vTime'));
    await p.evaluate(()=>{window.onbeforeunload=null});await p.reload({waitUntil:'load'}).catch(()=>{});await settle(p);
    await p.click('#shAlt');
    ok(/^Forkaste økta\? \| Forkast \/ Tilbake$/.test(await sh()),'forkasting ved oppstart må bekreftes',await sh());
    await p.click('#shOk');await settle(p);
    ok(await dbGet(p,'kv','current')===null&&(await dbGet(p,'rides',null)).length===0&&await p.isVisible('#home'),'forkastet økt er borte, og ingenting er lagret');

    /* tallfeltene: det som ikke er et tall innenfor grensene, blir ikke lagret */
    await p.click('#home [data-s=bike]');await p.click('.tabs [data-t=innst]');
    await set(p,'sFtp','');
    ok(await p.inputValue('#sFtp')==='250'&&(await S(p)).ftp===250&&/Skriv et tall fra 50 til 600/.test(await txt(p,'toast')),'tom FTP blir ikke stille til 250: den forrige står, og Tråkk sier fra',await txt(p,'toast'));
    await set(p,'sFtp','99999');
    ok(await p.inputValue('#sFtp')==='250'&&(await S(p)).ftp===250,'et tall utenfor grensene lagres ikke',await p.inputValue('#sFtp'));
    await set(p,'sFtp','265');
    ok((await S(p)).ftp===265,'et gyldig tall lagres',String((await S(p)).ftp));
    await p.click('#bHome');await p.click('#home [data-s=run]');await p.click('.tabs [data-t=innst]');
    await set(p,'sSCal','1015');
    ok((await S(p)).sCal===100&&await p.inputValue('#sSCal')==='100','«101,5» skrevet uten komma (1015) blir ikke en kalibrering på 1015 %',String((await S(p)).sCal));
    await set(p,'sSCal','101.5');
    ok((await S(p)).sCal===101.5,'desimaler er lov der feltet har dem',String((await S(p)).sCal));
    ok(p.errs.length===0,'ingen feil i nettleseren',p.errs.join(' | '));
    await p.context().close();

    /* API-nøkkelen: svaret står ved feltet */
    const good='Basic '+Buffer.from('API_KEY:god').toString('base64');
    p=await open(browser,srv.url,{icu:(i,q)=>q.headers().authorization===good?reply([])(i,q):{status:401,body:'{}'}});
    await p.click('#home [data-s=bike]');await p.click('.tabs [data-t=innst]');
    await set(p,'sKey','feil');await waitFor(()=>p.icu.length>0);await settle(p);
    ok(/godtok ikke nøkkelen/.test(await txt(p,'keyStat'))&&await p.evaluate(()=>document.getElementById('keyStat').classList.contains('bad')),'feil nøkkel: det står ved feltet at intervals.icu ikke godtok den',await txt(p,'keyStat'));
    await set(p,'sKey','go\u200bd ');await waitFor(()=>p.icu.some(x=>/\/events/.test(x.url)&&p.icu.indexOf(x)>0));await settle(p);
    ok(await p.inputValue('#sKey')==='god'&&/Nøkkelen virker/.test(await txt(p,'keyStat')),'usynlige tegn fra utklippstavla fjernes, og nøkkelen som virker, får det bekreftet',await p.inputValue('#sKey')+' / '+await txt(p,'keyStat'));
    await set(p,'sKey','');
    ok(!(await p.isVisible('#keyStat')),'uten nøkkel står det ingenting');
    ok(p.errs.length===0,'ingen feil i nettleseren',p.errs.join(' | '));
    await p.context().close();

    /* Planlegg: én fil som ikke kom, skal ikke ødelegge resten av økta med appen */
    p=await open(browser,srv.url,{settings:{ftp:250}});
    let n=0;await p.context().route('**/plan/okt.js*',r=>n++?r.fallback():r.abort());
    await p.click('#bPlan');await waitFor(()=>n>0);await settle(p);
    ok(/Fikk ikke hentet plan\/okt\.js/.test(await txt(p,'toast'))&&!(await p.evaluate(()=>document.body.classList.contains('plan'))),'kommer ikke en av filene til Planlegg, sier Tråkk fra',await txt(p,'toast'));
    await p.click('#bPlan');await p.waitForFunction(()=>document.body.classList.contains('plan'),null,{timeout:5000}).catch(()=>{});
    ok(await p.evaluate(()=>document.body.classList.contains('plan'))&&p.errs.length===0,'og neste trykk åpner Planlegg som om ingenting var skjedd',p.errs.join(' | '));
    await p.context().close();

    /* tregt nett: du trykker Planlegg, gir opp og starter en økt. Da skal ikke planleggeren legge seg over økta */
    p=await open(browser,srv.url,{settings:{ftp:250}});
    let gate;const held=new Promise(r=>{gate=r});
    await p.context().route('**/plan/*.js*',async r=>{await held;r.fallback()});
    await p.click('#bPlan');
    ok(await p.evaluate(()=>document.getElementById('bPlan').classList.contains('wait')),'mens filene hentes, viser kortet at det venter');
    await p.click('#home [data-s=bike]');await p.click('#bStart');await p.clock.runFor(3000);
    gate();await settle(p);await p.clock.runFor(2000);await settle(p);
    ok(!(await p.evaluate(()=>document.body.classList.contains('plan')))&&await label(p)==='Pause','Planlegg åpner ikke oppå en økt som er startet imens',await label(p));
    await p.context().close();

    /* opplasting som ble avbrutt (fanen lukket mens den gikk), prøves igjen neste gang appen åpnes */
    p=await open(browser,srv.url,{settings:{key:'testkey',ftp:250},icu:reply([])});
    let hang=true;await p.context().route('https://intervals.icu/**',r=>hang&&r.request().method()==='POST'?null:r.fallback());
    await p.click('#home [data-s=bike]');await p.click('#cTr');await p.clock.runFor(1500);
    await p.click('#bStart');await p.clock.runFor(20000);await p.click('#bStop');await p.click('#shOk');await settle(p);await p.clock.runFor(1000);await settle(p);
    const r1=(await dbGet(p,'rides',null))[0];
    ok(r1&&r1.up.state==='wait'&&posts(p).length===0&&/Laster opp|Ikke lastet opp ennå/.test(await txt(p,'upStat')),'økta er lagret som «venter» før opplastingen er ferdig',JSON.stringify(r1&&r1.up)+' / '+await txt(p,'upStat'));
    hang=false;await p.reload();await settle(p);await p.clock.runFor(2000);await waitFor(()=>posts(p).length>0);await settle(p);
    const r2=(await dbGet(p,'rides',null))[0];
    ok(posts(p).length===1&&r2.up.state==='ok','og lastes opp neste gang Tråkk åpnes',posts(p).length+' / '+JSON.stringify(r2.up));
    ok(p.errs.length===0,'ingen feil i nettleseren',p.errs.join(' | '));
    await p.context().close();

    /* tilbakeknappen i nettleseren, versjonen, og filer som er nyere enn siden som står åpen */
    p=await open(browser,srv.url,{settings:{ftp:250}});
    const u0=p.url();await p.click('#home [data-s=run]');const in1=!(await p.isVisible('#home'));await p.goBack();await settle(p);
    ok(in1&&await p.isVisible('#home')&&p.url()===u0,'Tilbake i nettleseren går til forsiden, ikke ut av Tråkk',p.url());
    await p.click('#home [data-s=bike]');await p.click('#bHome');await settle(p);const hs=await p.evaluate(()=>history.state);
    ok(await p.isVisible('#home')&&!hs,'og forsideknappen rydder etter seg i historikken',JSON.stringify(hs));
    ok(/^1\.1\.17( · |$)/.test(await txt(p,'ver')),'versjonen står under Innstillinger',await txt(p,'ver'));
    /* forsideknappen og rett inn igjen, uten å vente: du blir der du gikk inn, og Tilbake virker fortsatt */
    await p.evaluate(()=>{document.querySelector('#home [data-s=run]').click();document.getElementById('bHome').click();document.querySelector('#home [data-s=bike]').click()});await settle(p);await p.clock.runFor(300);await settle(p);
    const in2=!(await p.isVisible('#home')),st2=await p.evaluate(()=>history.state);await p.goBack();await settle(p);
    ok(in2&&st2&&st2.trakk===1&&await p.isVisible('#home')&&p.url()===u0,'går du rett inn igjen etter forsideknappen, blir du der, og Tilbake går til forsiden',JSON.stringify(st2)+' '+in2);
    await p.click('#home [data-s=bike]');await p.click('#bStart');await p.clock.runFor(3000);await p.goBack();await settle(p);
    ok(!(await p.isVisible('#home'))&&await txt(p,'toast')==='Avslutt økta først'&&(await p.evaluate(()=>history.state)||{}).trakk===1,'mens en økt går, blir du stående i den når du trykker Tilbake',await txt(p,'toast'));
    await p.context().close();
    p=await open(browser,srv.url,{settings:{ftp:250}});
    await p.context().route('**/plan/kjerne.js*',r=>r.fulfill({contentType:'text/javascript',body:'/* en nyere utgave enn siden som står åpen */'}));
    await p.click('#bPlan');for(let i=0;i<50&&!/oppdatert/.test(await txt(p,'toast'));i++)await new Promise(r=>setTimeout(r,100));
    ok(/Tråkk er oppdatert\. Last siden på nytt/.test(await txt(p,'toast'))&&await p.isVisible('#home')&&!(await p.evaluate(()=>!!window.TraakkPlan&&document.body.classList.contains('plan'))),'er filene til Planlegg nyere enn siden som står åpen, kjøres de ikke, og du får beskjed om å laste på nytt',await txt(p,'toast'));
    await p.context().close();
  },

  async motor({browser,srv}){
    console.log('Øktmotoren: plan som bare ble lastet, endret plan, terskelbytte midt i økta, frie steg med gir, fart per km, distansesteg, gjentak og opplesing');
    const rep=(n,a,b)=>({reps:n,steps:[a,b]});
    let ev=[
      {id:81,type:'Ride',name:'Terskel 3 x 5',start_date_local:day(0,7),workout_doc:{steps:[{duration:300,power:P(55),warmup:true},rep(3,{duration:300,power:P(100)},{duration:120,power:P(50)}),{duration:300,power:P(50),cooldown:true}]}},
      {id:82,type:'Ride',name:'Med fritt steg',start_date_local:day(0,8),workout_doc:{steps:[{duration:60,power:P(84)},{duration:300,freeride:true,text:'Spinn fritt'},{duration:120,power:P(60)}]}},
      {id:83,type:'Ride',name:'Fem kilometer',start_date_local:day(0,9),workout_doc:{steps:[{distance:5000,power:P(80)},{until_lap_press:true,power:P(60)},{duration:300,power:P(50)}]}},
      {id:84,type:'Ride',name:'Rolig hardt rolig',start_date_local:day(0,10),workout_doc:{steps:[{duration:600,power:P(60)},{duration:3600,power:P(70)},{duration:600,power:P(60)}]}},
      {id:85,type:'Ride',name:'To lange drag',start_date_local:day(0,11),workout_doc:{steps:[{duration:1200,power:P(95)},{duration:300,power:P(50)},{duration:1200,power:P(95)}]}},
      {id:86,type:'Ride',name:'Ett steg',start_date_local:day(0,12),workout_doc:{steps:[{duration:3600,power:P(65)}]}},
      {id:87,type:'Ride',name:'Tretti tretti',start_date_local:day(0,13),workout_doc:{steps:[{duration:60,power:P(55),warmup:true},rep(4,{duration:30,power:P(120)},{duration:30,power:P(50)}),{duration:120,power:P(50),cooldown:true}]}},
      {id:88,type:'Ride',name:'Etter puls',start_date_local:day(0,14),workout_doc:{steps:[{duration:600,hr:{start:130,end:140,units:'bpm'}}]}},
      {id:89,type:'Run',name:'Fart per km',start_date_local:day(0,15),workout_doc:{steps:[{duration:600,pace:{value:5,units:'mins_km'}},{duration:300,pace:{value:3.7037,units:'m/s'}},{distance:1000,power:{value:100,units:'%ftp'}}]}}];
    const p=await open(browser,srv.url,{settings:{key:'testkey',ftp:250},icu:reply(()=>ev)});
    await waitFor(()=>p.icu.some(x=>/\/events/.test(x.url)));await settle(p);
    const said=()=>p.evaluate(()=>window.__said.join(' | ')),meta=async n=>flat(await card(p,n).locator('.meta').innerText());
    const go=async n=>{await p.click('.tabs [data-t=okter]');await card(p,n).locator('[data-go]').click()};
    const quit=async()=>{await p.click('#bStop');await p.click('#shAlt');await p.click('#shOk');await settle(p);await p.clock.runFor(500)};      // forkast, så neste økt starter rent
    const lastOp=()=>p.evaluate(()=>__bt.dev.tr.writes.at(-1).b[0]);

    /* en plan som bare ble lastet, skal ikke gi navn og kobling til en helt annen økt */
    await p.click('#home [data-s=bike]');await go('Terskel 3 x 5');
    await p.click('#bHome');await p.click('#home [data-s=run]');
    await p.click('#bStart');await p.clock.runFor(12000);await p.click('#bStop');await p.click('#shOk');await settle(p);await p.clock.runFor(1000);await waitFor(()=>posts(p).length>0);await settle(p);
    const r=(await dbGet(p,'rides',null))[0];
    ok(r.sport==='run'&&r.name==='Løping (mølle)'&&r.eventId==null&&!/paired_event_id/.test(posts(p)[0].url),'en sykkelplan som bare ble lastet, følger ikke med til løpeturen etterpå',r.name+' / '+r.eventId+' / '+posts(p)[0].url.replace(/^.*\?/,''));
    await p.click('#bHome');await p.click('#home [data-s=bike]');
    ok(!/gjort/.test(await card(p,'Terskel 3 x 5').locator('.src').innerText()),'og sykkeløkta står ikke som gjort',await card(p,'Terskel 3 x 5').locator('.src').innerText());

    /* økta du har valgt, følger med når den endres på intervals.icu */
    await p.click('#cTr');await p.clock.runFor(1500);await go('Terskel 3 x 5');
    ev=ev.map(e=>e.id===81?{...e,name:'Terskel 3 x 6',workout_doc:{steps:[{duration:300,power:P(55),warmup:true},rep(3,{duration:360,power:P(100)},{duration:120,power:P(50)}),{duration:300,power:P(50),cooldown:true}]}}:e);
    const n0=p.icu.length;await p.clock.runFor(16000);await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await waitFor(()=>p.icu.slice(n0).some(x=>/\/events/.test(x.url)));await settle(p);
    ok(await txt(p,'chartH')==='Terskel 3 x 6'&&/oppdatert fra intervals\.icu/.test(await txt(p,'toast')),'endres den valgte økta på intervals.icu før du starter, lastes den på nytt',await txt(p,'chartH')+' / '+await txt(p,'toast'));

    /* terskelbytte midt i økta: stegene skal ikke miste gjentakene */
    await p.click('#bStart');await p.clock.runFor(2000);await p.click('#bSkip');await p.clock.runFor(3000);await p.keyboard.press('Escape');await p.clock.runFor(500);
    const before=await txt(p,'vStep')+' '+await txt(p,'vLeft');
    await p.click('.tabs [data-t=innst]');await set(p,'sFtp','300');await p.clock.runFor(1000);
    const after=await txt(p,'vStep');
    ok(/^Drag 1 av 3 5:5\d$/.test(before)&&after==='Drag 1 av 3'&&await txt(p,'vT')==='300W','FTP byttet midt i økta: stegene står som før, og watten følger den nye terskelen',before+' → '+after+' '+await txt(p,'vT'));
    await set(p,'sFtp','250');await quit();

    /* et fritt steg: flat vei med gir, og + / − girer i stedet for å skalere resten av økta */
    await go('Med fritt steg');await p.click('#bStart');await p.clock.runFor(58000);
    ok(await lastOp()===5&&await txt(p,'vT')==='210W','før det frie steget holder rulla watten',await lastOp()+' '+await txt(p,'vT'));
    await p.clock.runFor(6000);
    const gear=+(await txt(p,'gearN'));
    ok(await txt(p,'vT')==='Fritt'&&/gir \d+/.test(await txt(p,'vTsub'))&&await p.isVisible('#gearBox')&&await lastOp()===0x11,'i det frie steget er det flat vei med gir',await txt(p,'vT')+' / '+await txt(p,'vTsub')+' / op '+await lastOp());
    ok(gear>=15&&gear<=20,'og giret er valgt så motstanden ikke gjør et hopp fra ERG',String(gear));
    await p.click('#up');await p.click('#up');await p.clock.runFor(1000);
    ok(+(await txt(p,'gearN'))===gear+2&&await txt(p,'adjVal')==='Gir '+(gear+2),'+ girer opp',await txt(p,'gearN')+' / '+await txt(p,'adjVal'));
    await p.clock.runFor(300000);
    ok(await txt(p,'vT')==='150W'&&await lastOp()===5&&!(await p.isVisible('#gearBox')),'og neste steg er ikke skalert: 60 % er fortsatt 150 W',await txt(p,'vT'));
    await quit();

    /* distansesteg på sykkel blir til tid, og et steg uten varighet er nevnt på kortet */
    const m=await meta('Fem kilometer'),tot=m.match(/^(\d+):(\d\d)/);
    ok(/2 steg 1 steg uten varighet er utelatt/.test(m)&&tot&&+tot[1]>=12&&+tot[1]<=16,'et sykkelsteg i kilometer blir med (5 km på 200 W er rundt åtte og et halvt minutt), og steget uten varighet er nevnt',m);

    /* gjentak: «rolig, hardt, rolig» er ikke intervaller, men «20 min, pause, 20 min» er det */
    await go('Rolig hardt rolig');await p.click('#bStart');await p.clock.runFor(2000);
    const a1=await txt(p,'vStep');await p.click('#bSkip');await p.clock.runFor(2000);const a2=await txt(p,'vStep');
    ok(a1==='Oppvarming'&&a2==='Del 2 av 3','rolig – hardt – rolig vises ikke som drag',a1+' | '+a2);
    await quit();await go('To lange drag');await p.click('#bStart');await p.clock.runFor(2000);
    ok(await txt(p,'vStep')==='Drag 1 av 2','to like drag med pause mellom er fortsatt gjentak',await txt(p,'vStep'));
    await quit();await go('Ett steg');await p.click('#bStart');await p.clock.runFor(2000);
    ok(await txt(p,'vStep')==='Hele økta','en økt med ett steg kalles ikke oppvarming',await txt(p,'vStep'));
    await quit();

    /* opplesing: det første korte draget varsles */
    await go('Tretti tretti');await p.evaluate(()=>{window.__said.length=0});await p.click('#bStart');await p.clock.runFor(52000);
    ok(/Om ti sekunder\. Drag 1 av 4\. 30 sekunder på 300 watt/.test(await said()),'det første draget i 30/30 varsles ti sekunder før',await said());
    await quit();

    /* puls som mål på sykkel: rulla er fri, og målet står */
    await go('Etter puls');await p.click('#bStart');await p.clock.runFor(3000);
    ok(await txt(p,'vT')==='Fritt'&&/puls 130–140/.test(await txt(p,'vTsub')),'et pulsmål på sykkel står under «Fritt»',await txt(p,'vTsub'));
    await quit();

    /* løp: fart skrevet per kilometer */
    await p.click('#bHome');await p.click('#home [data-s=run]');
    const rm=await meta('Fart per km');
    await go('Fart per km');await p.click('#bStart');await p.clock.runFor(3000);
    const t1=flat(await txt(p,'vT'));await p.click('#bSkip');await p.clock.runFor(2000);const t2=flat(await txt(p,'vT'));
    ok(t1==='5:00/km'&&t2==='4:30/km','fart skrevet som tid per km (eller m/s) blir et fartsmål, ikke «Fritt»',t1+' | '+t2);
    ok(/^19:30 3 steg/.test(rm),'1 km på 100 % av løpswatten regnes med terskelfart (4:30), ikke med rolig fart',rm);
    ok(p.errs.length===0,'ingen feil i nettleseren',p.errs.join(' | '));
    await p.context().close();
  },

  async maskin({browser,srv}){
    console.log('Rute, fysikk og sensorer: bratt bakke, målstreken, lagrede ruter, rulle som faller ut og Stryd');
    const gpx=(name,n,ele)=>({name:name+'.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from('<?xml version="1.0"?><gpx xmlns="http://www.topografix.com/GPX/1/1"><trk><name>'+name+'</name><trkseg>'+Array.from({length:n},(_,i)=>`<trkpt lat="59.9" lon="${(10.6+i*.00018).toFixed(5)}"><ele>${ele(i).toFixed(1)}</ele></trkpt>`).join('')+'</trkseg></trk></gpx>')});
    const cur=p=>dbGet(p,'kv','current'),con=async(p,...ids)=>{for(const id of ids){await p.click('#'+id);await p.waitForFunction(id=>document.getElementById(id).classList.contains('on'),id)}};
    let p=await open(browser,srv.url,{settings:{ftp:250,kg:75,bike:8}});
    await p.click('#home [data-s=bike]');await con(p,'cTr');await p.evaluate(()=>{__bt.dev.tr.w=180});
    /* 12 % stigning: 10 meter mellom punktene, 1,2 m opp for hvert */
    await p.click('.tabs [data-t=ruter]');await p.setInputFiles('#fGpx',gpx('Bratt bakke',120,i=>100+i*1.2));await p.clock.runFor(500);await settle(p);
    const st=flat(await p.innerText('#rStats'));
    await p.click('#rRide');await p.click('#bStart');await p.clock.runFor(90000);
    const v=+(await txt(p,'vNext')).match(/Fart ([\d,]+)/)[1].replace(',','.');
    ok(/Bratteste1[12],\d %/.test(st.replace(/ /g,' ').replace(/Bratteste /,'Bratteste'))||/1[12],\d %/.test(st),'ruta er 12 % bratt',st);
    ok(v>5&&v<8,'med 180 W i 12 % stigning går det sakte, men det går (før sto rytteren stille)',v+' km/t');
    await p.click('#bStop');await p.click('#shAlt');await p.click('#shOk');await settle(p);await p.clock.runFor(500);

    /* målstreken: klokka stopper, og turen er så lang som ruta */
    await p.evaluate(()=>{__bt.dev.tr.w=210});
    await p.click('.tabs [data-t=ruter]');await p.setInputFiles('#fGpx',gpx('Kort og flat',32,()=>50));await p.clock.runFor(500);await settle(p);
    await p.click('#rRide');await p.click('#bStart');for(let i=0;i<60&&!(await p.isVisible('#sheet'));i++)await p.clock.runFor(2000);await settle(p);
    const c=await cur(p),tot=+flat(await p.innerText('#rStats')).match(/Distanse ?([\d,]+)/)[1].replace(',','.')*1000;
    ok(await p.isVisible('#sheet')&&await txt(p,'shT')==='Bra jobba!'&&await label(p)==='Start','når ruta er syklet, kommer «Bra jobba!», og klokka står',await txt(p,'shT')+' / '+await label(p));
    ok(c&&Math.abs(c.dist-tot)<25&&c.samples.length<100,'turen er så lang som ruta, ikke lenger',Math.round(c.dist)+' m av '+tot+' m på '+c.samples.length+' s');
    await p.click('#shNo');await p.clock.runFor(3000);
    ok(await label(p)==='Pause'&&await p.isVisible('#modeSeg'),'«Sykle videre» fortsetter økta fritt',await label(p));
    await p.click('#bStop');await p.click('#shAlt');await p.click('#shOk');await settle(p);await p.clock.runFor(500);

    /* lagrede ruter: «Vis» og «Lagre» en gang til gir ikke en kopi, og høydene driver ikke */
    await p.click('.tabs [data-t=ruter]');await p.setInputFiles('#fGpx',gpx('Kupert',200,i=>100+30*Math.sin(i/9)));await p.clock.runFor(500);await settle(p);
    await p.click('#rSave');await settle(p);
    const m1=flat(await p.locator('#rlist .card .meta').first().innerText());
    await p.click('#rlist [data-rv]');await p.click('#rSave');await settle(p);await p.click('#rlist [data-rv]');await p.click('#rSave');await settle(p);
    const m2=flat(await p.locator('#rlist .card .meta').first().innerText());
    ok(await p.locator('#rlist .card').count()===1&&m1===m2&&await txt(p,'toast')==='Ruta er oppdatert','å vise og lagre en rute på nytt gir verken kopi eller nye høyder',m1+' → '+m2+' ('+await p.locator('#rlist .card').count()+' kort)');
    await p.click('#rlist [data-rd]');
    ok(await p.isVisible('#sheet')&&await txt(p,'shT')==='Fjerne ruta?'&&await p.locator('#rlist .card').count()===1,'«Fjern» spør først',await txt(p,'shT'));
    await p.click('#shOk');
    ok(await p.locator('#rlist .card').count()===0,'og fjerner ruta når du sier ja');

    /* rulla faller ut midt i økta: sekundene uten watt trekker ikke snittet ned */
    await p.click('.tabs [data-t=okter]');await p.click('#bStart');await p.clock.runFor(20000);
    await p.evaluate(()=>__bt.drop('tr'));await p.clock.runFor(20000);await p.evaluate(()=>__bt.back('tr'));await p.clock.runFor(25000);
    await p.click('#bStop');await p.click('#shOk');await settle(p);await p.clock.runFor(500);await settle(p);
    const ride=(await dbGet(p,'rides',null))[0],smp=(await dbGet(p,'streams',ride.id)).samples;
    ok(ride.avgW>=205&&ride.avgW<=215&&smp.filter(x=>x.nw).length>=10&&smp.filter(x=>x.nw).every(x=>x.w===0),'faller rulla ut, er snittwatten den du tråkket mens den var der',ride.avgW+' W, '+smp.filter(x=>x.nw).length+' s uten watt av '+smp.length);
    ok(p.errs.length===0,'ingen feil i nettleseren',p.errs.join(' | '));
    await p.context().close();

    /* Stryd: et blaff skal ikke skrive over møllefarten du har satt selv */
    const slow=()=>{const d=new DataView(new ArrayBuffer(6));d.setUint8(0,1);d.setUint16(1,Math.round(10.6/3.6*256),true);d.setUint8(3,88);d.setUint16(4,113,true);return d};
    p=await open(browser,srv.url,{settings:{sport:'run',spdSrc:'manual',tmSpd:12}});
    await p.click('#home [data-s=run]');await p.evaluate(f=>{__bt.dev.st.def.svc['1814']['2a53'].data=new Function('return ('+f+')()')},slow.toString());
    await con(p,'cSt');await p.click('#bStart');await p.clock.runFor(10000);
    await p.evaluate(()=>__bt.blip('st'));await p.clock.runFor(20000);await settle(p);
    const c2=await cur(p);
    ok((await S(p)).tmSpd===12&&c2.samples.slice(-15).every(x=>Math.abs(x.s-12)<.01),'med «Møllefart» som kilde blir farten din stående når Stryd blafrer',(await S(p)).tmSpd+' / '+c2.samples.at(-1).s);
    await p.context().close();

    /* kadens: avgjort i løpsfart, og ikke halvert når du går etterpå */
    const walk=()=>{const d=new DataView(new ArrayBuffer(6));d.setUint8(0,1);d.setUint16(1,Math.round(5/3.6*256),true);d.setUint8(3,55);d.setUint16(4,70,true);return d};
    p=await open(browser,srv.url,{settings:{sport:'run'}});
    await p.click('#home [data-s=run]');await con(p,'cSt');await p.clock.runFor(3000);
    const run=await txt(p,'vC');
    await p.evaluate(f=>{__bt.dev.st.def.svc['1814']['2a53'].data=new Function('return ('+f+')()')},walk.toString());await p.clock.runFor(3000);
    ok(run==='176'&&await txt(p,'vC')==='110','går du etter å ha løpt, vises 110 steg i minuttet, ikke 55',run+' → '+await txt(p,'vC'));
    ok(p.errs.length===0,'ingen feil i nettleseren',p.errs.join(' | '));
    await p.context().close();
  },

  async logg({browser,srv}){
    console.log('Styrke: plantekst, forslag, pauseknappen, neste sett, retting av et sett, per side, maler og import');
    const dm=n=>{const d=new Date();d.setDate(d.getDate()-n);return d.getDate()+'.'+(d.getMonth()+1)+'.'+d.getFullYear()};
    const HIST=[dm(10)+' Styrke V','Knebøy: oppv. 40 kg x 8; 70 kg x 5, 5','Benkpress: 62,5 kg × 8, 8, 8','Pull-ups: +10 kg × 6, 6','Roing med stang: 60 kg × 10','',
      dm(100)+' Kjerne','Planke 1:20','Sideplanke: 40 s'].join('\n');
    const PLAN=['– Knebøy 3x5 @ 70 kg pause 2 min','Planke 3x1 min','Sideplanke 2x1:30','Squat jumps 3x10','Benkpress 60x8x3','Curl-ups 2x15','Pull-ups 2x6 (rolig ned, stopp to før du må)'].join('\n');
    const p=await open(browser,srv.url,{settings:{key:'testkey'},icu:reply([{id:71,type:'WeightTraining',name:'Styrke V',description:PLAN,start_date_local:day(0,17)}])});
    const row=(i,j)=>`.qrow[data-i="${i}"][data-j="${j}"]`,ph=(i,j,f)=>p.getAttribute(row(i,j)+` [data-f=${f}]`,'placeholder'),val=(i,j,f)=>p.inputValue(row(i,j)+` [data-f=${f}]`);
    const sub=async i=>flat(await p.innerText(`.qx[data-i="${i}"] .qsub`)),prev=async(i,j)=>flat(await p.innerText(row(i,j)+' .qp')),bar=async()=>flat(await p.innerText('#sbTxt')),done=(i,j)=>p.$(row(i,j)+'.done').then(x=>!!x);
    const menu=async(i,x)=>{await p.click(`.qx[data-i="${i}"] .qxm`);await p.click(`#xs [data-x=${x}]`)};
    await waitFor(()=>p.icu.some(x=>x.method==='GET'));await settle(p);
    await p.click('#home [data-s=str]');

    /* tidligere økter legges inn som tekst. «Planke 1:20» mangler kolonet mellom øvelsen og tida */
    await p.click('.tabs [data-t=ferdig]');await p.click('#bImp');await p.fill('#imT',HIST);
    const pv=flat(await p.innerText('#imP'));
    ok(/^2 økter/.test(pv)&&!/Nye øvelser/.test(pv)&&!/forstår ikke|mangler/.test(pv),'import: «Planke 1:20» leses som Planke i 1:20, ikke som en ny øvelse',pv);
    await p.click('#xs [data-x=save]');await settle(p);
    const old=(await dbGet(p,'rides',null)).find(r=>r.name==='Kjerne');
    ok(old&&old.items[0].n==='Planke'&&old.items[0].sets[0].secs===80,'og tida er 80 sekunder',old&&JSON.stringify(old.items[0].sets));

    /* forslagene i en mal: alle de planlagte settene må ha nådd målet før vekta går opp */
    await p.click('.tabs [data-t=okter]');
    await p.click('#slist [data-st="t1"]');
    ok(/Prøv 65 kg/.test(await sub(1))&&/Hold 60 kg/.test(await sub(2))&&/Prøv 62,5 kg/.test(await sub(0)),'vekta går opp når alle settene nådde målet sist, ikke etter ett sett av tre, og regnes om når malen har flere reps enn sist',[await sub(0),await sub(1),await sub(2)].join(' | '));
    ok(await ph(4,0,'secs')==='80','over åtte uker siden: tidsøvelsen foreslår det samme som sist',await ph(4,0,'secs'));
    await p.click('#qEnd');await p.click('#xs [data-x=drop]');await settle(p);
    ok(!(await p.evaluate(()=>document.body.classList.contains('live'))),'en økt uten sett kan forkastes med ett trykk');
    await p.click('#slist [data-se="t2"]');await p.fill('.ted[data-k="0"] [data-t=v]','');await p.click('#xs [data-x=save]');await settle(p);
    const t2=(await dbGet(p,'kv','strTpl')||JSON.parse(await p.evaluate(()=>localStorage.getItem('trakk.strTpl')||'null'))||[]).find(t=>t.id==='t2');
    ok(t2&&t2.items[0].v===30,'mal: tomt felt for sekunder gir standarden for øvelsen, ikke 8 sekunder',t2&&JSON.stringify(t2.items[0]));

    /* den ferdige beinøkta: øvelser, reps, pause, tekst, muskler og plan */
    await p.click('#slist [data-st="t3"]');
    const pn=await p.$$eval('#qList .qxn',a=>a.map(e=>e.textContent.trim())),pr=await Promise.all([0,1].map(i=>p.$$(`.qrow[data-i="${i}"]`).then(l=>l.length)));
    ok(pn.length===2&&/^Pistol squat/.test(pn[0])&&/^Ettbeins tåhev/.test(pn[1])&&pr.join()==='4,4'&&await ph(0,0,'reps')==='15'&&/nær utmattelse, ofte 10–40 reps/.test(await sub(0)),'Ettbeins beinstyrke: to øvelser med fire sett, og hvor langt settene skal tas',pn.join()+' · '+await sub(0));
    ok(/^Varm opp med 10 min/.test(flat(await p.innerText('#qNote'))),'oppvarmingen og rekkefølgen står øverst i økta');
    await p.click(row(0,0)+' [data-a=ok]');await settle(p);const nx=await bar();
    ok(/^Pause · neste: Pistol squat, sett 2/.test(nx),'pausen starter etter settet',nx);
    await p.click('#qEnd');await p.click('#xs [data-x=drop]');if(await p.isVisible('#xs [data-x=drop]'))await p.click('#xs [data-x=drop]');await settle(p);
    await p.click('#slist [data-se="t3"]');await p.fill('.ted[data-k="0"] [data-t=v]','20');await p.click('#xs [data-x=save]');await settle(p);
    const T=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('trakk.strTpl')||'null')),t3=((await T())||[]).find(t=>t.id==='t3');
    ok(t3&&t3.items[0].v===20&&t3.note&&t3.items[0].tip&&t3.opt,'endrer du malen, følger teksten med',JSON.stringify(t3&&t3.items[0]));

    /* har du egne maler fra før, kommer den nye én gang. Slettes den, kommer den ikke tilbake */
    const m=await open(browser,srv.url),ids=()=>m.$$eval('#slist [data-st]',a=>a.map(b=>b.dataset.st).filter(Boolean).join());
    await m.evaluate(()=>{localStorage.setItem('trakk.strTpl',JSON.stringify([{id:'min',name:'Min',items:[{ex:'squat',sets:3,v:5,rest:90}]}]));localStorage.removeItem('trakk.strTpl3')});
    await m.reload();await settle(m);await m.click('#home [data-s=str]');const i1=await ids();
    await m.click('#slist [data-se="t3"]');await m.click('#xs [data-x=del]');await m.click('#shOk');await m.reload();await settle(m);
    if(await m.isVisible('#home'))await m.click('#home [data-s=str]');const i2=await ids();
    ok(i1==='min,t3'&&i2==='min','egne maler beholdes, den nye legges til én gang, og en slettet mal blir borte',i1+' → '+i2);
    await m.context().close();

    /* i Planlegg: figuren viser riktige muskler, teksten leses tilbake, og økta teller som tung beinstyrke */
    const q=await open(browser,srv.url);await q.click('#bPlan');await q.waitForFunction(()=>document.body.classList.contains('plan'));
    const g=await q.evaluate(()=>{const P=TraakkPlanDel,K=TraakkKjerne,x=P.library().find(l=>l.id==='m-t3'),load=P.FG.cover([['pistol',4],['calf1',4]].map(([id,sets])=>({e:P.C.exById(id),sets})));
      return {desc:x.desc,load,rows:K.strParse(x.desc,l=>{const r=P.C.planLine(l);return r?{ex:r.e.id,sets:r.sets,v:r.v,rest:r.rest}:null}).filter(r=>r.ex).map(r=>[r.ex,r.sets,r.v,r.rest??P.C.defRest(P.C.exById(r.ex))]),
        tung:K.heavyLegs({type:'WeightTraining',desc:x.desc}),lett:K.heavyLegs({type:'WeightTraining',desc:'- Knebøy 3x8'})}});
    ok(g.load.forlar===4&&g.load.sete===4&&g.load.legg===4&&g.load.baklar===.5&&g.load.innlar===.5&&!g.load.bryst,'musklene: forside lår, sete og legger trenes direkte, bakside og innside lår hjelper til',JSON.stringify(g.load));
    ok(JSON.stringify(g.rows)===JSON.stringify([['pistol',4,15,120],['calf1',4,15,120]])&&/^Varm opp/.test(g.desc),'planteksten leses tilbake med samme øvelser, sett, reps og pause',JSON.stringify(g.rows)+' '+JSON.stringify(g.desc));
    ok(g.tung===true&&g.lett===false,'en beinøvelse til utmattelse teller som tung beinstyrke, en vanlig gjør det ikke');
    ok(!q.errs.length,'ingen feil i Planlegg',q.errs.join(' | '));await q.context().close();

    /* planlagt økt fra intervals.icu */
    await p.click('#slist [data-sp]');
    const names=await p.$$eval('#qList .qxn',a=>a.map(e=>e.textContent.replace(/per side/,'').trim()));
    ok(names.join()==='Knebøy,Planke,Sideplanke,Benkpress,Pull-ups','planteksten: tankestrek godtas, og «Squat jumps» og «Curl-ups» blir ikke til Knebøy og Bicepscurl',names.join());
    const note=flat(await p.innerText('#qNote'));
    ok(/Squat jumps 3x10/.test(note)&&/Curl-ups 2x15/.test(note),'det Tråkk ikke kjenner, står som merknad på økta',note);
    const tips=await p.$$eval('#qList .qx',a=>a.map(e=>(e.querySelector('.qtip')||{}).textContent||''));
    ok(tips[4]==='rolig ned, stopp to før du må'&&tips.slice(0,4).every(t=>!t),'det planen sier om en øvelse, står under navnet i økta',JSON.stringify(tips));
    ok((await p.$$(row(0,0).replace('[data-j="0"]',''))).length===3&&await ph(0,0,'kg')==='70'&&await ph(0,0,'reps')==='5'&&/Pause 2:00/.test(await p.innerText('.qx[data-i="0"] .qft')),'«3x5 @ 70 kg pause 2 min» gir tre sett, 70 kg og to minutter pause',await p.innerText('.qx[data-i="0"] .qft'));
    ok(await ph(1,0,'secs')==='60'&&(await p.$$('.qx[data-i="1"] .qrow:not(.hd)')).length===3&&await ph(2,0,'secs')==='90','«3x1 min» er 60 sekunder og «2x1:30» er 90',await ph(1,0,'secs')+' · '+await ph(2,0,'secs'));
    ok((await p.$$('.qx[data-i="3"] .qrow:not(.hd)')).length===3&&await ph(3,0,'kg')==='60'&&await ph(3,0,'reps')==='8','«60x8x3» er 60 kg, 8 reps og tre sett',await ph(3,0,'kg')+' × '+await ph(3,0,'reps'));

    /* «Forrige» er arbeidssett mot arbeidssett */
    const f0=await prev(0,0);await p.click(row(0,0)+' [data-a=wu]');
    ok(f0==='70 × 5'&&await prev(0,0)==='40 × 8'&&await prev(0,1)==='70 × 5','«Forrige» viser arbeidssett mot arbeidssett og oppvarming mot oppvarming',f0+' → '+await prev(0,0)+' | '+await prev(0,1));
    await p.fill(row(0,0)+' [data-f=kg]','40');await p.click(row(0,0)+' [data-a=ok]');
    ok(await ph(0,1,'kg')==='70','vekta på oppvarmingssettet erstatter ikke planvekta',await ph(0,1,'kg'));

    /* pauseknappen heter «Hopp over», og et dobbelttrykk logger ikke neste sett */
    ok(flat(await p.innerText('#sbBtns'))==='−15 +15 Hopp over','knappen i pausen heter «Hopp over»',flat(await p.innerText('#sbBtns')));
    await p.click('[data-b=skip]');await p.click('[data-b=done]');
    ok(await txt(p,'qSets')==='1/13','dobbelttrykk på «Hopp over» logger ikke neste sett',await txt(p,'qSets'));
    await p.clock.runFor(800);await p.click('[data-b=done]');
    ok(await txt(p,'qSets')==='2/13'&&await done(0,1),'etter et øyeblikk logger «Ferdig» settet');
    await p.clock.runFor(120300);await p.click('[data-b=done]');
    ok(await txt(p,'qSets')==='2/13'&&/^Neste: Knebøy · sett 3 av 3/.test(await bar()),'går pausen ut av seg selv, logger ikke et trykk i samme øyeblikk neste sett',await bar());
    await p.clock.runFor(800);

    /* feil vekt rettes: rekorden og vekta som fulgte med, rettes også */
    await p.fill(row(3,0)+' [data-f=kg]','600');await p.click(row(3,0)+' [data-a=ok]');
    const pr1=!!(await p.$(row(3,0)+' .prb')),w1=await ph(3,1,'kg');
    await p.fill(row(3,0)+' [data-f=kg]','60');await p.clock.runFor(600);await settle(p);
    ok(pr1&&w1==='600'&&!(await p.$(row(3,0)+' .prb'))&&await ph(3,1,'kg')==='60'&&await ph(3,2,'kg')==='60','600 rettet til 60: rekorden tas bort, og de neste settene foreslår 60',w1+' → '+await ph(3,1,'kg'));
    const q1=await dbGet(p,'kv','strCurrent');
    ok(q1&&q1.items[3].sets[0].kg===60&&!q1.items[3].sets[0].pr,'og økta som lagres, har ingen rekord på settet',q1&&JSON.stringify(q1.items[3].sets[0]));

    /* neste sett følger øvelsen du holder på med */
    ok(/neste: Benkpress, sett 2/.test(await bar()),'krysser du av i en annen øvelse, er neste sett i den øvelsen',await bar());
    await p.click('[data-b=skip]');await p.clock.runFor(800);await p.click('[data-b=done]');
    ok(await done(3,1)&&!(await done(0,2))&&await txt(p,'qSets')==='4/13','og «Ferdig» logger det settet, ikke et sett i øvelsen du hoppet over');

    /* dobbelttrykk på haken, og «Fjern siste sett» når alle er gjort */
    await p.click(row(3,2)+' [data-a=ok]');await p.click(row(3,2)+' [data-a=ok]');
    const dbl=await done(3,2);await p.clock.runFor(800);await p.click(row(3,2)+' [data-a=ok]');const undo=!(await done(3,2));await p.click(row(3,2)+' [data-a=ok]');
    ok(dbl&&undo&&await done(3,2),'dobbelttrykk på haken angrer ikke settet, et nytt trykk etterpå gjør det');
    await menu(3,'pop');const ask=flat(await p.innerText('#xs [data-x=pop]'));
    ok(ask==='Settet er gjort. Trykk igjen for å fjerne det'&&(await p.$$('.qx[data-i="3"] .qrow:not(.hd)')).length===3,'«Fjern siste sett» spør før et sett som er gjort, fjernes',ask);
    await p.click('#xs [data-x=pop]');
    ok((await p.$$('.qx[data-i="3"] .qrow:not(.hd)')).length===2&&await txt(p,'qSets')==='4/12','og fjerner det ved neste trykk',await txt(p,'qSets'));

    /* 0 kg over et forslag */
    const sg=await ph(4,0,'kg');await p.fill(row(4,0)+' [data-f=kg]','0');await p.click(row(4,0)+' [data-a=ok]');
    ok(sg==='12,5'&&await val(4,0,'kg')==='0','0 kg skrevet over forslaget vises som 0, ikke som forslaget',sg+' → «'+await val(4,0,'kg')+'»');
    await p.click('[data-b=skip]');await p.clock.runFor(800);

    /* per side: arbeid, bytt side, arbeid */
    await p.click(row(2,0)+' [data-a=go]');await p.clock.runFor(5300);
    const s1=await bar();await p.clock.runFor(90000);const sw=await bar(),c1=await done(2,0);await p.clock.runFor(5300);const s2=await bar();await p.clock.runFor(90300);
    ok(/side 1 av 2/.test(s1)&&/^Bytt side/.test(sw)&&!c1&&/side 2 av 2/.test(s2)&&await done(2,0)&&await val(2,0,'secs')==='90','per side: 90 s, bytt side, 90 s til, og så krysses settet av',[s1,sw,s2].join(' | '));
    ok((await p.evaluate(()=>window.__said)).includes('Bytt side'),'«Bytt side» leses opp');
    const q2=await dbGet(p,'kv','strCurrent'),ss=q2.items[2].sets[0];
    ok(ss.secs===90&&Math.abs((ss.t1-ss.t0)/1000-185)<3,'settet varer fra første side startet til andre side var ferdig',Math.round((ss.t1-ss.t0)/1000)+' s');
    await p.click('[data-b=skip]');await p.clock.runFor(800);

    /* klokka for et tidssett følger settet når øvelsen flyttes */
    await p.click(row(1,0)+' [data-a=go]');await p.clock.runFor(5300);await menu(1,'up');
    const mv=await bar();await p.clock.runFor(60300);
    const n2=await p.$$eval('#qList .qxn',a=>a.map(e=>e.textContent.replace(/per side/,'').trim()));
    ok(n2[0]==='Planke'&&/^Planke · sett 1 av 3/.test(mv)&&await done(0,0)&&await val(0,0,'secs')==='60','«Flytt opp» mens planken går: klokka fortsetter, og settet krysses av på Planke',mv);
    ok(p.errs.length===0,'ingen feil i nettleseren',p.errs.join(' | '));
    await p.context().close();
  }};
};
