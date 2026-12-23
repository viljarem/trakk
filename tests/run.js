// Kjører appen i en ekte nettleser med simulerte enheter og kontrollerer hovedflytene.
// Bruk: npm install && npm test            alle delene, flere samtidig (krever Playwright med Chromium)
//       npm test -- sykkel rulle           bare disse delene
const {chromium}=require('playwright');const fs=require('fs'),{spawn}=require('child_process');
const {startServer,mockDevices,dbGet}=require('./helpers');

let fails=0;
const ok=(cond,what,extra='')=>{console.log((cond?'  ✓ ':'  ✗ ')+what+(extra!==''?'  ['+extra+']':''));if(!cond)fails++};
const txt=async(p,id)=>(await p.textContent('#'+id)).trim();
const settle=p=>p.waitForTimeout(250);            // ekte ventetid, så databasen rekker å skrive
const waitFor=async(f,ms=4000)=>{for(let t=0;t<ms&&!f();t+=100)await new Promise(r=>setTimeout(r,100))};

async function open(browser,url,{settings,icu}={}){
  const ctx=await browser.newContext({viewport:{width:1280,height:900},acceptDownloads:true});
  const p=await ctx.newPage();p.errs=[];p.ext=[];p.icu=[];
  p.on('pageerror',e=>p.errs.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))p.errs.push(m.text())});   // svar fra den simulerte tjeneren teller ikke
  p.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:'))p.ext.push(r.url())});
  await ctx.route('https://tile.openstreetmap.org/**',r=>r.fulfill({status:204,body:''}));
  await ctx.route('https://intervals.icu/**',r=>{const q=r.request();p.icu.push({url:q.url(),method:q.method(),body:q.postDataBuffer()});const a=icu?icu(p.icu.length,q):{status:500,body:''};r.fulfill({contentType:'application/json',...a})});
  await p.clock.install();
  await p.addInitScript(mockDevices);
  if(settings)await p.addInitScript(s=>{if(!localStorage.getItem('trakk.settings'))localStorage.setItem('trakk.settings',JSON.stringify(s))},settings);
  await p.goto(url);await settle(p);
  return p;
}
async function decodeFit(file){
  const {Decoder,Stream}=await import('@garmin/fitsdk');
  const d=new Decoder(Stream.fromBuffer(fs.readFileSync(file)));
  const isFit=d.isFIT(),intact=d.checkIntegrity();
  const {messages,errors}=d.read({mergeHeartRates:false});
  return {isFit,intact,messages,errors};
}
const saveDownload=async(p,sel)=>{const [dl]=await Promise.all([p.waitForEvent('download'),p.click(sel)]);return {file:await dl.path(),name:dl.suggestedFilename()}};

/* hver del er uavhengig av de andre og har sin egen nettleser */
const PARTS={
  async sykkel({browser,srv}){
    console.log('1. Sykkeløkt: klokke, autolagring, gjenoppta, historikk, FIT, opplasting');
    let n=0;
    // Planhenting (GET) gir tom kalender. Opplasting: 1. forsøk: FIT avvises (422) → appen prøver TCX. 2.: tjenerfeil. 3. (nytt forsøk): vellykket.
    let posts=0;
    const icu=(i,q)=>q.method()==='GET'?{status:200,body:'[]'}:++posts===1?{status:422,body:''}:posts===2?{status:500,body:''}:{status:201,body:JSON.stringify({id:'i123',activities:[{id:'i123'}]})};
    let p=await open(browser,srv.url,{settings:{key:'testkey',veE:20,ve1:28,ve2:40,veT:55},icu});
    await waitFor(()=>p.icu.length>0);
    ok(p.ext.length===1&&p.icu[0].method==='GET'&&/^https:\/\/intervals\.icu\/api\/v1\/athlete\/0\/events\?oldest=\d{4}-\d\d-\d\d&newest=\d{4}-\d\d-\d\d&category=WORKOUT$/.test(p.ext[0]),'ved oppstart hentes bare planlagte økter fra intervals.icu',p.ext.join(' '));
    ok(await p.isVisible('#home')&&(await p.$$('#home .hc')).length===4&&!(await p.isVisible('.dock'))&&!(await p.isVisible('#cHr')),'forsiden med fire valg vises ved oppstart');
    await p.click('#home [data-s=bike]');
    ok(!(await p.isVisible('#home'))&&await p.isVisible('.dock')&&await txt(p,'okH')==='Sykkel','sykkel åpnes fra forsiden');
    await p.click('#cTr');await p.click('#cHr');await p.click('#cVp');
    await p.click('#wlist .card:nth-child(2) [data-go]');          // 4 × 8 min terskel
    await p.click('#bStart');await p.clock.runFor(125000);
    ok(await txt(p,'vTime')==='2:05','klokka følger ekte tid',await txt(p,'vTime'));
    ok(await p.evaluate(()=>window.__wake)>=1,'skjermen holdes våken');
    ok(await txt(p,'vStep')==='Oppvarming'&&/^7:5\d$/.test(await txt(p,'vLeft')),'stegpanelet viser steget og tida som er igjen',await txt(p,'vStep')+' · '+await txt(p,'vLeft'));
    ok(await txt(p,'vNext')==='Neste: Terskel 1 av 4 · 8:00 243 W','neste steg med navn, varighet og mål',await txt(p,'vNext'));
    // øktvisning: åpnes ved Start, alt på én skjerm, avvik fra mål, snitt i flisene og graf med peker
    const inRide=()=>p.evaluate(()=>document.body.classList.contains('ride'));
    ok(await inRide(),'øktvisningen åpnes ved Start');
    ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight&&!document.querySelector('.segbar').offsetParent&&document.querySelector('.dock').getBoundingClientRect().bottom<=innerHeight),'alt får plass på én skjerm uten rulling');
    ok(/W over mål/.test(await txt(p,'vDelta'))&&await p.evaluate(()=>document.getElementById('ring').classList.contains('high')),'avvik fra målet vises i ringen',await txt(p,'vDelta'));
    ok(await txt(p,'cS')==='snitt 90'&&await txt(p,'hS')==='snitt 142 · maks 142','snitt og maks i flisene',await txt(p,'cS')+' | '+await txt(p,'hS'));
    const cb=await p.locator('#chart').boundingBox(),flat=t=>t.replace(/\s+/g,' ').trim();
    await p.mouse.move(cb.x+cb.width*.05,cb.y+cb.height*.3);
    let tip=flat(await p.innerText('#tip'));
    ok(await p.isVisible('#tip')&&/Effekt, \d+ s 210 W/.test(tip)&&/Puls 142 bpm/.test(tip)&&/VE 30 L\/min/.test(tip),'pekeren over grafen viser alle verdiene samlet',tip);
    await p.mouse.move(cb.x+cb.width*.9,cb.y+cb.height*.3);tip=flat(await p.innerText('#tip'));
    ok(/Plan \d+ W i /.test(tip),'pekeren over resten av økta viser planen',tip);
    await p.mouse.move(2,2);ok(!(await p.isVisible('#tip')),'ruta forsvinner når pekeren forlater grafen');
    await p.keyboard.press('Escape');ok(!(await inRide()),'Esc lukker øktvisningen');
    await p.click('#bStart');await p.click('#bStart');ok(!(await inRide()),'lukket visning forblir lukket etter pause og start');
    await p.keyboard.press('v');ok(await inRide(),'V åpner den igjen');
    const secs=async()=>(await txt(p,'vTime')).split(':').reduce((a,x)=>a*60+ +x,0),tA=await secs();   // måler hvor mye klokka går, så ekte tid mellom stegene ikke teller
    await p.clock.fastForward(60000);await p.clock.runFor(1000);  // som en fane i bakgrunnen: tidtakere slipper bare til én gang
    const tB=await secs();
    ok(tB-tA>=61&&tB-tA<=62,'tar igjen tid etter bremsede tidtakere','+'+(tB-tA)+' s');
    await p.clock.fastForward(600000);await p.clock.runFor(1000);
    const tC=await secs();
    ok(tC-tB>=1&&tC-tB<=3,'lang dvale regnes som pause','+'+(tC-tB)+' s');
    await p.click('#bHome');
    ok(!(await p.isVisible('#home'))&&await txt(p,'toast')==='Avslutt økta først','forsiden er sperret mens økta pågår');
    for(let i=0;i<2;i++){await p.click('#bSkip');await p.clock.runFor(20000)}   // hopp til første pause
    const reps=()=>p.$$eval('#vReps i',l=>l.map(i=>i.className||'-').join(' '));
    ok(await txt(p,'vStep')==='Pause · 3 drag igjen'&&await reps()==='d - - -'&&await txt(p,'vNext')==='Neste: Terskel 2 av 4 · 8:00 243 W','i pausen: drag igjen, ett av fire gjort, og neste drag',await txt(p,'vStep')+' · '+await reps());
    await settle(p);
    const cur=await dbGet(p,'kv','current');
    ok(cur&&cur.samples.length>=220,'pågående økt er lagret underveis',cur&&cur.samples.length);
    const elBefore=await txt(p,'vTime');
    await p.reload();await settle(p);p.errs.length=0;
    ok(await p.isVisible('#sheet')&&/Fortsette økta/.test(await txt(p,'shT')),'tilbyr å fortsette etter omlasting');
    await p.click('#shOk');
    const elAfter=await txt(p,'vTime');
    ok(elAfter===elBefore||Math.abs(elAfter.split(':')[1]-elBefore.split(':')[1])<=5,'tid og økt er hentet fram',elBefore+' → '+elAfter);
    ok(/4 × 8 min terskel/.test(await txt(p,'chartH')),'økta fortsetter der den slapp',await txt(p,'chartH'));
    await p.click('#cTr');await p.click('#cHr');await p.click('#cVp');await p.click('#bStart');await p.clock.runFor(30000);
    await p.click('#bStop');await p.click('#shOk');await settle(p);
    ok(await txt(p,'doneTitle')==='4 × 8 min terskel','økta beholder navnet sitt',await txt(p,'doneTitle'));
    ok(!(await p.evaluate(()=>document.body.classList.contains('ride')))&&await p.isVisible('#p-ferdig'),'øktvisningen lukkes når økta er lagret');
    ok((await p.$$('#doneLaps tr')).length>=4,'oppsummering per drag',(await p.$$('#doneLaps tr')).length+' rader');
    ok(/Tid i Tyme-soner/.test(await p.innerText('#doneVe')),'tid i Tyme-soner vises');
    ok((await p.$$('#hist .hrow')).length===1,'økta ligger i historikken');
    ok(await dbGet(p,'kv','current')===null,'pågående økt er ryddet bort');
    ok(/Ikke lastet opp ennå/.test(await txt(p,'upStat')),'feilet opplasting vises tydelig',await txt(p,'upStat'));
    const ups=()=>p.icu.filter(x=>x.method!=='GET');
    ok(ups().length===2&&ups().every(x=>x.method==='POST'&&/external_id=trakk-\d+/.test(x.url))&&ups()[1].body.includes(Buffer.from('TrainingCenterDatabase')),'avvist FIT gir nytt forsøk med TCX',ups().length+' opplastinger');
    await p.clock.runFor(16000);await settle(p);
    ok(ups().length===3,'prøver opplasting igjen automatisk',ups().length+' opplastinger');
    ok(/Lastet opp til intervals.icu/.test(await txt(p,'upStat')),'lykkes på nytt forsøk',await txt(p,'upStat'));
    ok(await p.getAttribute('#upStat a','href')==='https://intervals.icu/activities/i123','lenke til økta på intervals.icu');
    const last=ups().at(-1);
    ok(last.body&&last.body.includes(Buffer.from('.FIT')),'laster opp FIT-fil');

    const dl=await saveDownload(p,'#bFit');
    const f=await decodeFit(dl.file),m=f.messages;
    const ride=(await dbGet(p,'streams',null))[0];
    ok(f.isFit&&f.intact&&!f.errors.length,'FIT-filen er gyldig (Garmins leser)',f.errors.join(';'));
    ok(m.recordMesgs.length===ride.samples.length,'ett datapunkt per sekund',m.recordMesgs.length+' / '+ride.samples.length);
    const rec=m.recordMesgs[m.recordMesgs.length-1];
    ok(rec.power===210&&rec.heartRate===142&&rec.cadence===90,'watt, puls og kadens er med',JSON.stringify({w:rec.power,h:rec.heartRate,c:rec.cadence}));
    ok(Math.abs(rec.enhancedRespirationRate-20)<.5&&Math.abs(rec.developerFields[0]-30)<.5,'pustefrekvens og VE er med',JSON.stringify({rf:rec.enhancedRespirationRate,dev:rec.developerFields}));
    ok(m.fieldDescriptionMesgs.map(x=>x.fieldName).join()==='VE,TidalVolume','VE er beskrevet som eget felt',m.fieldDescriptionMesgs.map(x=>x.fieldName+' '+x.units).join(', '));
    ok(m.sessionMesgs[0].sport==='cycling'&&m.sessionMesgs[0].subSport==='indoorCycling','merket som innendørs sykling',m.sessionMesgs[0].sport+'/'+m.sessionMesgs[0].subSport);
    ok(m.lapMesgs.length>=3&&m.lapMesgs.length===m.sessionMesgs[0].numLaps,'runder per drag',m.lapMesgs.length+' runder');
    ok(Math.round(m.sessionMesgs[0].totalTimerTime)===ride.samples.length,'riktig treningstid',m.sessionMesgs[0].totalTimerTime);
    ok(m.eventMesgs.some(e=>e.eventType==='stopAll')&&m.eventMesgs.filter(e=>e.eventType==='start').length>=2,'pauser er markert');
    const tcx=await saveDownload(p,'#bTcx');
    ok(/Sport="Biking"/.test(fs.readFileSync(tcx.file,'utf8')),'TCX finnes som reserve',tcx.name);
    await p.click('#bHome');
    ok(await p.isVisible('#home')&&/^Sist .+ · 4 × 8 min terskel$/.test(await p.textContent('#home [data-last=bike]'))&&!(await p.isVisible('#home [data-last=run]')),'forsiden viser siste økt per sport',await p.textContent('#home [data-last=bike]'));
    await p.click('#home [data-s=bike]');
    ok(p.errs.length===0,'ingen feil i nettleseren',p.errs.join(' | '));
  },

  async ruter({browser,srv}){
    console.log('2. Ruter: kart, tegning, høyder, lagring og sykling');
    const p=await open(browser,srv.url,{settings:{key:'testkey'},icu:()=>({status:200,body:'[]'})}),own=new URL(srv.url).origin+'/';
    const seen=[];p.on('request',r=>{const h=new URL(r.url()).host;if(!r.url().startsWith(srv.url)&&/^http/.test(r.url()))seen.push({h,ref:r.headers().referer||''})});
    // liksom-BRouter: rett strek med en bakke på midten. Svarene kan holdes igjen, og tjenesten kan være full, nede eller mangle vei
    const asked=[],sick=[],cors={'access-control-allow-origin':'*'};let hold=false,off=false,elev=0,high=true,busy=0,most=0;
    await p.context().route('https://brouter.de/**',async r=>{
      const q=new URL(r.request().url()).searchParams,pts=q.get('lonlats').split('|').map(x=>x.split(',').map(Number)),a={n:pts.length,q};asked.push(a);most=Math.max(most,++busy);
      if(hold)await new Promise(go=>a.go=go);busy--;if(off)return r.abort('internetdisconnected').catch(()=>{});const x=sick.shift();
      if(x)return r.fulfill({status:x[0],headers:x[0]===403?{}:cors,body:x[1]}).catch(()=>{});   // 403 kommer uten CORS, som hos BRouter
     
      const dx=pts[1][0]-pts[0][0],dy=pts[1][1]-pts[0][1],hill=Math.hypot(dx/2,dy)*2000;                   // 18 m opp per km
      const co=Array.from({length:21},(_,k)=>{const f=k/20;return [pts[0][0]+dx*f,pts[0][1]+dy*f,100+Math.sin(f*Math.PI)*hill]});
      r.fulfill({contentType:'application/json',headers:cors,body:JSON.stringify({type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:co}}]})}).catch(()=>{})});
    await p.context().route('https://api.open-meteo.com/**',r=>{const n=new URL(r.request().url()).searchParams.get('latitude').split(',').length;elev+=n;
      if(!high)return r.fulfill({status:429,headers:cors,body:'{"error":true}'});r.fulfill({contentType:'application/json',headers:cors,body:JSON.stringify({elevation:Array(n).fill(100)})})});
    await p.click('#home [data-s=bike]');await p.evaluate(()=>localStorage.setItem('trakk.mapView','[59.9,10.7,12]'));
    await p.click('.tabs [data-t=ruter]');await settle(p);await p.clock.runFor(300);await settle(p);
    ok(await p.isVisible('#map.leaflet-container'),'kartet starter fra lokal kopi av Leaflet');
    const tiles=()=>seen.filter(x=>x.h==='tile.openstreetmap.org');
    ok(tiles().length>3&&tiles().every(x=>x.ref===own),'kartbildene sier hvilket nettsted de hentes fra, som OpenStreetMap krever, og ikke mer enn det',tiles().length+' bilder · '+[...new Set(tiles().map(x=>x.ref||'uten avsender'))].join(' '));
    ok(await p.evaluate(()=>{const a=document.querySelector('#map .leaflet-control-attribution'),l=[...a.querySelectorAll('a')];return a.textContent.trim()==='© OpenStreetMap'&&l.length===1&&l[0].href==='https://www.openstreetmap.org/copyright'&&l[0].target==='_blank'}),'kartet krediterer OpenStreetMap med lenke, som åpnes ved siden av Tråkk');

    const at=async(x,y=.5,o)=>{const b=await p.locator('#map').boundingBox();await p.mouse.click(b.x+b.width*x,b.y+b.height*y,o)},calc=async(ms=200)=>{await p.clock.runFor(ms);await settle(p)};
    const stat=async re=>parseFloat((await p.textContent('#rStats')).match(re)?.[1]||0),km=()=>stat(/Distanse([\d.]+) km/),hint=()=>txt(p,'rHint'),says=async()=>(await p.textContent('#toast')).trim(),shut=()=>p.evaluate(()=>['rRide','rSave'].every(i=>document.getElementById(i).disabled));
    const lines=()=>p.evaluate(()=>['#map path[stroke="#0a84ff"][fill="none"]:not([stroke-dasharray])','#map path[stroke-dasharray]'].map(q=>document.querySelectorAll(q).length).join('+')),dots=()=>p.evaluate(()=>document.querySelectorAll('#map path[fill-opacity="1"]').length);   // streker: ferdig + på vei
    await p.locator('#map').scrollIntoViewIfNeeded();
    await at(.3);await calc();
    ok(asked.length===0&&await hint()==='Klikk der ruten skal gå videre.'&&await shut(),'ett punkt er ingen rute, og du får vite hva som er neste');
    hold=true;await at(.45);await calc();const w0=[await hint(),await lines(),await shut()].join();hold=false;asked[0].go();await settle(p);const k2=await km();
    ok(w0==='Beregner rute … Du kan tegne videre.,0+1,true'&&asked[0].q.get('profile')==='fastbike'&&k2>1&&await lines()==='1+0'&&!(await shut())&&elev===0,'to klikk gir en rute langs vei, med distanse, høydemeter og stigning. Den er prikket til den er klar',(await p.textContent('#rStats')).replace(/([a-z])(?=\d)/g,'$1 ').replace(/(?<=[m%])(?=[A-Z])/g,' · '));
    hold=true;await at(.55);await calc();await at(.65);await calc();await at(.75);await calc();
    const n1=asked.length;asked[1].go();await settle(p);const part=await lines();asked[2].go();await settle(p);asked[3].go();await settle(p);hold=false;const k5=await km();
    ok(n1===2&&part==='1+1'&&asked.length===4&&asked.every(x=>x.n===2)&&most===1&&k5>k2*2.7&&await lines()==='1+0'&&await hint()==='Klikk for å forlenge ruten.','klikker du fort, hentes bare de nye strekningene, én om gangen, og ruten vokser etter hvert',k2+' → '+k5+' km, '+asked.length+' kall');
    await p.click('#rUndo');await p.click('#rUndo');await calc();const k3=await km();await at(.65);await calc();
    ok(k3<k5&&await km()>k3&&await dots()===4&&asked.length===4,'«Angre», og det samme punktet på nytt, trenger ingen nye kall',k3+' km');
    await at(.8,.5,{clickCount:2});await calc();ok(await dots()===5&&asked.length===5,'et dobbeltklikk er ett punkt');
    sick.push([400,'operation killed by thread-priority-watchdog after 0 seconds'],[403,'Forbidden']);const k7=await km();await at(.85);await calc();const w1=await hint(),s1=await shut();await calc(1600);await calc(8100);
    ok(/opptatt/.test(w1)&&s1&&asked.length===8&&await km()>k7&&await lines()==='1+0'&&elev===0&&!(await shut()),'er rutetjenesten full, prøver Tråkk igjen i stedet for å tegne en rett linje',w1);
    hold=true;await at(.9);await calc();await at(.95);await calc();await p.click('#rClear');await calc();const c0=[await km(),await lines(),await hint()].join();hold=false;
    await at(.3,.4);await at(.5,.4);await calc();const c1=[await km()>1,await lines(),asked.length].join();asked[8].go();await calc();
    ok(c0==='0,0+0,Klikk i kartet for å legge til punkter.'&&c1==='true,1+0,10'&&await dots()===2&&asked.length===10,'«Tøm» er tomt, også om svar var på vei, og neste rute trenger ikke vente på dem',c1);
    for(let i=0;i<3;i++)sick.push([503,'Service Unavailable']);await at(.55,.4);await calc();await at(.6,.4);await calc(4100);await calc(8100);const w2=[await hint(),await lines(),await shut()].join(),n2=asked.length;await p.click('#rAgain');await calc();
    ok(w2==='Rutetjenesten svarer ikke. Prøv igjen,1+1,true'&&n2===13&&asked.length===15&&await lines()==='1+0'&&!(await shut()),'svarer den ikke, får du vite det og kan prøve igjen, og køen maser ikke',w2);
    hold=true;await at(.62,.4);await calc();await calc(7000);const w4=await hint(),n3=asked.length;await calc(24000);const w5=await hint();asked.at(-1).go();hold=false;await p.click('#rAgain');await calc();
    ok(/^Rutetjenesten er treg/.test(w4)&&w5==='Rutetjenesten svarer ikke. Prøv igjen'&&asked.length===n3+1&&await lines()==='1+0','er den treg, står det der, og etter et halvt minutt gir Tråkk seg',w4);
    sick.push([403,'Forbidden']);await at(.64,.4);await calc();const n4=asked.length;await p.click('#rUndo');await at(.63,.4);await calc();
    ok(asked.length===n4+1&&await lines()==='1+0','«Angre» mens den venter, slipper neste punkt til med en gang');
    await p.context().setOffline(off=true);await at(.65,.4);await calc();const w3=await hint();await p.context().setOffline(off=false);await p.click('#rAgain');await calc();
    ok(w3==='Rutetjenesten svarer ikke. Er du på nett? Prøv igjen'&&await lines()==='1+0','uten nett får du vite det med en gang',w3);
    const k6=await km();sick.push([400,'to-position not mapped in existing datafile']);await at(.7,.4);await calc();const e1=elev;
    ok(await km()>k6&&e1>5&&/Fant ingen vei dit/.test(await says())&&await lines()==='1+0','går det ingen vei dit, blir det en rett linje med høyder fra Open-Meteo',await says());
    await at(.75,.4);await calc();const e2=elev;high=false;sick.push([400,'no track found at pass=0']);await at(.8,.4);await calc();
    ok(e2===e1&&/anslått/.test(await says())&&!(await shut())&&await stat(/Bratteste([\d.]+)/)<10,'høydene hentes bare én gang, og svarer ikke tjenesten, anslås de',await says());
    high=true;await p.click('#rUndo');await calc();const k1=await km();
    await p.fill('#rName','Kveldsrunden');await p.click('#rSave');
    ok(k1>1&&(await p.$$('#rlist .card')).length===1&&/Kveldsrunden/.test(await p.textContent('#rlist')),'ruten lagres med navn');
    await p.click('#rClear');await p.click('#rlist [data-rv]');await calc();await p.click('#rUndo');await calc();
    ok(Math.abs(await km()-k1)<.15&&await txt(p,'rHint')==='Klikk i kartet for å tegne en ny rute.','en lagret rute vises igjen, og blir stående selv om du trykker Angre',await km()+' km');
    await p.click('#cTr');await settle(p);const t0=tiles().length;await p.click('#rlist [data-rr]');await settle(p);
    ok(await p.isVisible('#rideMap.leaflet-container')&&tiles().length>t0&&tiles().every(x=>x.ref===own)&&(await p.textContent('#rideMap .leaflet-control-attribution')).trim()==='© OpenStreetMap','kartet er med når du sykler ruten');
    await p.click('#bStart');await p.clock.runFor(61000);const info=await txt(p,'rideInfo');
    ok(parseFloat(info)>.15&&/ km · \d+ moh$/.test(info),'du flytter deg langs ruten når du tråkker',info);
    const inv=()=>p.evaluate(()=>['map','rideMap'].map(i=>getComputedStyle(document.querySelector('#'+i+' .leaflet-tile-pane')).filter.includes('invert')).join());
    await p.emulateMedia({colorScheme:'light'});const lys=await inv();await p.emulateMedia({colorScheme:'dark'});
    ok(lys==='false,false'&&await inv()==='true,true','kartet blir mørkt i mørk modus',await inv());
    ok(seen.filter(x=>x.h!=='tile.openstreetmap.org').length>2&&seen.every(x=>x.h==='tile.openstreetmap.org'||!x.ref),'ingen andre får vite hvilken side du er på',[...new Set(seen.map(x=>x.h))].join(', '));
    ok(p.ext.every(u=>/^https:\/\/(tile\.openstreetmap\.org|intervals\.icu|brouter\.de|api\.open-meteo\.com)\//.test(u)),'bare karttjenestene og intervals.icu kontaktes');
    ok(p.errs.length===0,'ingen feil i nettleseren',p.errs.join(' | '));
  },

  async lop({browser,srv}){
    console.log('3. Løp: Stryd, km-runder, FIT som tredemølle');
    const p=await open(browser,srv.url);
    ok(p.ext.length===0,'uten API-nøkkel kontaktes ingen nettsteder ved oppstart',p.ext.join(' '));
    await p.click('#home [data-s=run]');await p.click('#cSt');await p.click('#cHr');
    await p.click('#bStart');await p.clock.runFor(605000);
    ok(await txt(p,'vW')==='5:00','tempo fra Stryd',await txt(p,'vW'));
    await p.click('#bStop');await p.click('#shOk');await settle(p);
    ok(await txt(p,'doneTitle')==='Løping (mølle)','lagret som løping');
    ok((await p.$$('#doneLaps tr')).length>=3,'runde per km');
    ok((await p.$$('#hist .hrow')).length===1,'økta ligger i historikken');
    const rf=await decodeFit((await saveDownload(p,'#bFit')).file),rs=rf.messages.sessionMesgs[0],rr=rf.messages.recordMesgs[100];
    ok(rf.intact&&!rf.errors.length&&rs.sport==='running'&&rs.subSport==='treadmill','gyldig FIT merket som tredemølle',rs.sport+'/'+rs.subSport);
    ok(rr.cadence===88&&rr.power===270&&Math.abs(rr.enhancedSpeed-3.333)<.02,'kadens, watt og fart er med',JSON.stringify({c:rr.cadence,w:rr.power,s:rr.enhancedSpeed}));
    ok(Math.abs(rs.totalDistance-2017)<15,'distanse',rs.totalDistance);
    ok(/Legg inn API-nøkkel/.test(await txt(p,'upStat'))&&p.icu.length===0,'ingen opplasting uten nøkkel');

    console.log('4. Slett alle data');
    await p.click('.tabs [data-t=innst]');await p.click('#bWipe');await p.click('#shOk');
    await p.waitForLoadState('load');await settle(p);
    ok((await p.$$('#hist .hrow')).length===0&&(await dbGet(p,'rides',null)||[]).length===0,'historikken er tom');
    ok(await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('trakk.')).length)===0,'innstillingene er fjernet');
    ok(p.errs.length===0,'ingen feil i nettleseren',p.errs.join(' | '));
  },

  async styrke({browser,srv}){
    console.log('5. Styrke og kjerne: sett, pause, tidssett, gjenoppta, opplasting, FIT og forslag');
    const day=(n,h)=>{const d=new Date();d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}T${h}:00:00`};
    const evs=[{id:55,type:'WeightTraining',name:'Styrke A',description:'Knebøy 3x5 @ 70 kg\nPlanke 2x40s',start_date_local:day(0,17)},
      {id:56,type:'Ride',name:'Terskel',start_date_local:day(1,18),workout_doc:{steps:[{duration:600,power:{value:80,units:'%ftp'}}]}}];
    let icuDown=false;
    const p=await open(browser,srv.url,{settings:{key:'testkey'},icu:(i,q)=>q.method()==='GET'?(icuDown?{status:503,body:''}:{status:200,body:JSON.stringify(evs)}):q.method()==='PUT'?{status:200,body:'{}'}:{status:201,body:JSON.stringify({id:'i900',activities:[{id:'i900'}]})}});
    const row=(i,j)=>`.qrow[data-i="${i}"][data-j="${j}"]`,tx=async s=>(await p.textContent(s)).trim(),isLive=()=>p.evaluate(()=>document.body.classList.contains('live'));
    const until=async f=>{for(let k=0;k<40&&!f();k++)await p.waitForTimeout(100)};
    await waitFor(()=>p.icu.some(x=>x.method==='GET'));await settle(p);
    const plan=async sp=>await p.isVisible(`#home [data-plan=${sp}]`)?await tx(`#home [data-plan=${sp}]`):'';
    ok(await plan('str')==='I dag · Styrke A'&&await plan('bike')==='I morgen · Terskel'&&await plan('run')==='','planlagte økter hentes av seg selv, og forsiden viser neste per sport',[await plan('str'),await plan('bike')].join(' | '));
    await p.click('#home [data-s=str]');
    ok((await p.$$('#slist [data-st]')).length===3&&!(await p.isVisible('.dock'))&&!(await p.isVisible('#wlist')),'styrkemodus viser maler og ikke sykkelpanelet');
    ok((await p.$$('#slist [data-sp]')).length===1&&await tx('#slist .card:first-child .src')==='intervals.icu · i dag','dagens planlagte styrkeøkt ligger øverst',await tx('#slist .card:first-child .src'));
    await p.click('#cHr');await p.click('#slist [data-st="t1"]');
    ok(await isLive()&&(await p.$$('#qList .qx')).length===5,'malen starter økta med fem øvelser');
    await p.click('#bHome');
    ok(await isLive()&&!(await p.isVisible('#home'))&&await txt(p,'toast')==='Avslutt økta først','forsiden er sperret mens styrkeøkta pågår');
    ok(await p.evaluate(()=>window.__wake)>=1&&(await p.evaluate(()=>window.__said)).some(t=>/Først: Knebøy/.test(t)),'skjermen holdes våken, og første øvelse leses opp');
    await p.fill(row(0,0)+' [data-f=kg]','60');await p.click(row(0,0)+' [data-a=ok]');
    ok(await txt(p,'sbBig')==='2:00'&&/neste: Knebøy, sett 2/.test(await txt(p,'sbTxt')),'pausen starter når settet krysses av',await txt(p,'sbBig'));
    await p.clock.runFor(30500);
    const rest1=await txt(p,'sbBig');await p.click('[data-b=p15]');
    ok(rest1==='1:30'&&await txt(p,'sbBig')==='1:45','pausen teller ned, og +15 gir lengre pause',rest1+' → '+await txt(p,'sbBig'));
    await p.click('[data-b=skip]');
    ok(/Neste: Knebøy · sett 2 av 3 · 60 kg × 8 reps/.test(await txt(p,'sbTxt')),'vekta følger med til neste sett',await txt(p,'sbTxt'));
    await p.click('[data-b=done]');await p.click(row(0,2)+' [data-a=ok]');await p.click('[data-b=skip]');
    ok(await txt(p,'qSets')==='3/15'&&/^1\s440\s*kg$/.test(await txt(p,'qVol')),'sett og volum telles',await txt(p,'qSets')+' · '+await txt(p,'qVol'));
    await p.click(row(1,0)+' [data-a=ok]');
    ok(await txt(p,'toast')==='Skriv inn vekta'&&!(await p.$(row(1,0)+'.done')),'sett uten vekt blir ikke krysset av');
    await p.click(row(4,0)+' [data-a=go]');
    const lead=await p.getAttribute('#strBar','class');await p.clock.runFor(5500);
    const work=await p.getAttribute('#strBar','class');await p.clock.runFor(45000);
    ok(lead==='lead'&&work==='work'&&await p.inputValue(row(4,0)+' [data-f=secs]')==='45'&&!!(await p.$(row(4,0)+'.done')),'tidssett: nedtelling, tid, og settet krysses av når tida er ute',lead+' → '+work);
    await settle(p);
    const sq=await dbGet(p,'kv','strCurrent');
    ok(sq&&sq.items.length===5&&sq.items[0].sets.filter(s=>s.t1).length===3,'styrkeøkta lagres underveis');
    icuDown=true;                                       // uten nett: planen må komme fra lageret på enheten
    await p.reload();await settle(p);
    ok(await isLive()&&await txt(p,'qSets')==='4/15'&&await p.inputValue(row(4,0)+' [data-f=secs]')==='45','hentes fram etter omlasting med settene som var gjort',await txt(p,'qSets'));
    await waitFor(()=>p.icu.filter(x=>x.method==='GET').length>=2);await settle(p);
    ok((await p.$$('#slist [data-sp]')).length===1,'planen finnes uten nett, fra lageret på enheten');
    icuDown=false;
    await p.click('#qEnd');await p.click('[data-x="rpe:7"]');
    ok(await txt(p,'rpeL')==='Svært hard','RPE velges når økta avsluttes');
    await p.click('[data-x=save]');await settle(p);
    await until(()=>p.icu.some(x=>x.method==='PUT'));
    ok(await txt(p,'doneTitle')==='Helkropp styrke'&&/RPE\s*7/.test(await p.innerText('#doneGrid')),'oppsummering med RPE',(await p.innerText('#doneGrid')).replace(/\s+/g,' '));
    const laps=(await p.innerText('#doneLaps')).replace(/\s+/g,' ');
    ok(/Knebøy 60 kg × 8, 8, 8 1\s440 kg/.test(laps)&&/Planke 45 s/.test(laps),'settene per øvelse i oppsummeringen',laps);
    ok((await p.$$('#hist .hrow')).length===1&&/4 sett/.test(await p.innerText('#hist')),'økta ligger i historikken');
    ok(await dbGet(p,'kv','strCurrent')===null,'pågående styrkeøkt er ryddet bort');
    const post=p.icu.find(x=>x.method==='POST'),put=p.icu.find(x=>x.method==='PUT'),desc=post?new URL(post.url).searchParams.get('description')||'':'';
    ok(post&&post.body.includes(Buffer.from('.FIT'))&&/Knebøy: 60 kg × 8, 8, 8/.test(desc)&&/Planke: 45 s/.test(desc)&&/RPE 7/.test(desc),'lastes opp som FIT, med settene i beskrivelsen',desc.replace(/\n+/g,' | '));
    ok(put&&/\/activity\/i900$/.test(put.url)&&JSON.parse(put.body.toString()).icu_rpe===7,'RPE legges inn på økta på intervals.icu',put&&put.url);
    ok(/Lastet opp til intervals.icu/.test(await txt(p,'upStat')),'opplastingen er bekreftet',await txt(p,'upStat'));
    const sf=await decodeFit((await saveDownload(p,'#bFit')).file),sm=sf.messages,ss=sm.sessionMesgs[0],act=(sm.setMesgs||[]).filter(s=>s.setType==='active'),cat=s=>[].concat(s.category)[0];
    ok(sf.isFit&&sf.intact&&!sf.errors.length&&ss.sport==='training'&&ss.subSport==='strengthTraining','gyldig FIT merket som styrketrening',ss.sport+'/'+ss.subSport);
    ok(act.length===4&&act.slice(0,3).every(s=>s.repetitions===8&&s.weight===60&&cat(s)==='squat')&&cat(act[3])==='plank'&&Math.abs(act[3].duration-45)<1,'ett sett per sett, med reps, vekt og øvelse',JSON.stringify(act.map(s=>[s.repetitions,s.weight,cat(s),Math.round(s.duration)])));
    ok(ss.workoutRpe===70&&sm.recordMesgs.some(r=>r.heartRate===142),'RPE og puls er med i FIT-fila',ss.workoutRpe);
    ok(Math.abs(sm.recordMesgs.length-Math.round(ss.totalElapsedTime))<=1&&sm.recordMesgs.every((r,i,a)=>!i||r.timestamp-a[i-1].timestamp===1000),'ett datapunkt per sekund i FIT-fila',sm.recordMesgs.length+' punkter, '+Math.round(ss.totalElapsedTime)+' s');
    await p.click('#bMkTpl');
    ok(/Lagret som mal/.test(await txt(p,'toast'))&&(await p.$$('#slist [data-st]')).length===4,'økta kan lagres som mal');
    await p.click('#bRepeat');
    ok(/Prøv 62,5 kg/.test(await tx('.qx[data-i="0"] .qsub'))&&await tx(row(0,0)+' .qp')==='60 × 8'&&await p.getAttribute(row(0,0)+' [data-f=kg]','placeholder')==='62,5','neste gang vises forrige økt, og vekta foreslås ett steg opp',await tx('.qx[data-i="0"] .qsub'));
    ok(/Prøv 50 s/.test(await tx('.qx[data-i="1"] .qsub')),'tidsøvelser foreslås fem sekunder lengre',await tx('.qx[data-i="1"] .qsub'));
    await p.click('#qAdd');await p.click('#xs [data-x=new]');await p.fill('#neN','Kabelroing');await p.click('#xs [data-x=save]');
    ok((await p.$$('#qList .qx')).length===3&&/Kabelroing/.test(await p.innerText('#qList')),'egen øvelse kan lages og legges til');
    await p.click('#qEnd');await p.click('[data-x=drop]');await settle(p);
    ok(!(await isLive())&&await dbGet(p,'kv','strCurrent')===null&&(await p.$$('#hist .hrow')).length===1,'økt uten sett forkastes');
    await p.click('.tabs [data-t=okter]');await p.click('#bFetch');await waitFor(()=>p.icu.filter(x=>x.method==='GET').length>=3);await settle(p);
    const gets=p.icu.filter(x=>x.method==='GET');
    ok(gets.length===3&&gets.every(x=>/\/athlete\/0\/events\?oldest=.+&category=WORKOUT$/.test(x.url))&&await txt(p,'toast')==='1 styrkeøkt planlagt neste 7 dager'&&(await p.$$('#slist [data-sp]')).length===1&&/Styrke A/.test(await p.innerText('#slist')),'«Hent» oppdaterer planen, og i styrkemodus vises bare styrkeøkter',gets.length+' hentinger · '+await txt(p,'toast'));
    await p.click('#slist [data-sp]');
    ok((await p.$$('#qList .qx')).length===2&&(await p.$$('.qx[data-i="0"] .qrow:not(.hd)')).length===3&&await p.getAttribute(row(0,0)+' [data-f=kg]','placeholder')==='70'&&await p.getAttribute(row(0,0)+' [data-f=reps]','placeholder')==='5'&&await p.getAttribute(row(1,0)+' [data-f=secs]','placeholder')==='40'&&/Plan 70 kg/.test(await tx('.qx[data-i="0"] .qsub')),'planen leses: øvelser, sett, reps, sekunder og vekt');
    await p.click(row(0,0)+' [data-a=ok]');await p.click(row(1,0)+' [data-a=ok]');await p.click(row(1,1)+' [data-a=ok]');   // to planker krysset av med en gang, som når settene legges inn etterpå
    await p.click('#qEnd');await p.click('[data-x=save]');await settle(p);
    await until(()=>p.icu.filter(x=>x.method==='POST').length>=2);
    const post2=p.icu.filter(x=>x.method==='POST')[1];
    ok(post2&&/paired_event_id=55/.test(post2.url)&&p.icu.filter(x=>x.method==='PUT').length===1,'planlagt økt kobles til planen, og uten RPE sendes ingen RPE',post2&&post2.url.split('?')[1].split('&').filter(x=>/paired|name/.test(x)).join('&'));
    const pm=(await decodeFit((await saveDownload(p,'#bFit')).file)).messages,pa=(pm.setMesgs||[]).filter(s=>s.setType==='active'),pt=pm.sessionMesgs[0].totalElapsedTime;
    const inOrder=pa.every((s,i)=>!i||s.startTime.getTime()>=pa[i-1].startTime.getTime()+pa[i-1].duration*1000-1000);
    ok(pa.length===3&&pa.slice(1).every(s=>Math.round(s.duration)===40)&&inOrder&&pt>=81&&Math.abs(pm.recordMesgs.length-Math.round(pt))<=1,'tidssett beholder tida som er loggført, også når de krysses av fort, og settene overlapper ikke',JSON.stringify(pa.map(s=>Math.round(s.duration)))+' · '+Math.round(pt)+' s');
    await p.click('.tabs [data-t=okter]');
    ok(await tx('#slist .card:first-child .src')==='intervals.icu · i dag · gjort','gjennomført plan merkes «gjort»',await tx('#slist .card:first-child .src'));
    await p.click('#bNewTpl');await p.fill('#edN','Bein');await p.click('#xs [data-x=add]');await p.click('#xs [data-x="ex:squat"]');await p.click('#xs [data-x=save]');
    ok(/Bein/.test(await p.innerText('#slist'))&&(await p.$$('#slist [data-st]')).length===5,'ny mal lages i malredigereren');
    await p.setViewportSize({width:390,height:844});
    await p.click('#slist [data-st="t2"]');await p.click(row(0,0)+' [data-a=ok]');
    ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)&&await p.getAttribute('#strBar','class')==='rest'&&(await p.locator('#sbTxt').boundingBox()).height<24,'mobil: ingenting stikker ut, og pauselinja får plass');
    await p.click('#qEnd');await p.click('[data-x=drop]');await p.click('[data-x=drop]');await settle(p);
    ok(!(await isLive())&&(await p.$$('#hist .hrow')).length===2,'økt med sett forkastes først etter bekreftelse');
    await p.setViewportSize({width:1280,height:900});
    await p.click('#bHome');
    ok(/^Sist .+ · Styrke A$/.test(await p.textContent('#home [data-last=str]')),'forsiden viser siste styrkeøkt',await p.textContent('#home [data-last=str]'));
    ok(await plan('str')===''&&await plan('bike')==='I morgen · Terskel','gjort økt forsvinner fra forsiden, neste plan står igjen',[await plan('str'),await plan('bike')].join(' | '));
    await p.click('#home [data-s=bike]');
    ok(await p.isVisible('.dock')&&await p.isVisible('#wlist')&&!(await p.isVisible('#slist')),'tilbake til sykkel gir vanlig visning');
    ok(p.ext.every(u=>u.startsWith('https://intervals.icu/')),'bare intervals.icu kontaktes',[...new Set(p.ext.map(u=>new URL(u).host))].join(', '));
    await p.click('.tabs [data-t=innst]');await p.fill('#sKey','');await p.dispatchEvent('#sKey','change');
    ok(await p.evaluate(()=>localStorage.getItem('trakk.plans'))===null&&!(await p.$('#wlist .src.icu')),'fjernes nøkkelen, fjernes også planen fra enheten');
    icuDown=true;                                       // testoppsettet legger nøkkelen inn igjen ved omlasting; da skal ingen plan lagres
    await p.click('#bWipe');await p.click('#shOk');
    await p.waitForLoadState('load');await settle(p);await waitFor(()=>p.icu.filter(x=>x.method==='GET').length>=4);await settle(p);
    const left=await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('trakk.')&&k!=='trakk.settings'));   // innstillingene legges inn på nytt av testoppsettet ved omlasting
    ok(!left.length&&(await dbGet(p,'rides',null)||[]).length===0&&await dbGet(p,'kv','strCurrent')===null,'sletting fjerner også styrkeøkter, maler og egne øvelser',left.join(', '));
    ok(p.errs.length===0,'ingen feil i nettleseren',p.errs.join(' | '));
  },

  async iphone({browser,srv}){
    console.log('6. iPhone uten Bluetooth: forside og styrke');
    const ctx6=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const q=await ctx6.newPage(),qerr=[];q.on('pageerror',e=>qerr.push(e.message));
    await q.addInitScript(()=>{delete Navigator.prototype.bluetooth});
    await q.goto(srv.url);await settle(q);
    const fits=()=>q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
    ok(await q.isVisible('#hBt')&&await fits(),'forsiden forklarer at sykkel og løp trenger Bluetooth');
    await q.tap('#home [data-s=str]');
    ok(!(await q.isVisible('#warn'))&&!(await q.isVisible('#cHr'))&&(await q.$$('#slist [data-st]')).length===3,'styrke virker uten Bluetooth og uten varsel');
    await q.tap('#slist [data-st="t2"]');await q.tap('.qrow[data-i="0"][data-j="0"] [data-a=ok]');
    ok(await q.getAttribute('#strBar','class')==='rest'&&await fits(),'på telefonen krysses settet av, og pausen starter');
    ok(!qerr.length,'ingen feil i nettleseren',qerr.join(' | '));
  },

  async nettbrett({browser,srv}){
    console.log('7. Nettbrett: mølleøkt med steg, drag og tekst fra økta');
    const tab=async vp=>{const c=await browser.newContext({viewport:vp,isMobile:true,hasTouch:true});const t=await c.newPage();t.errs=[];t.on('pageerror',e=>t.errs.push(e.message));
      await t.clock.install();await t.addInitScript(mockDevices);await t.goto(srv.url);await settle(t);
      await t.tap('#home [data-s=run]');for(const d of ['#cSt','#cHr','#cVp'])await t.tap(d);return {c,t}};
    /* alt på én skjerm: ingen rulling, kontrollene synlige, ingenting stikker ut av flisene, og grafen har plass */
    const fit=t=>t.evaluate(()=>{const de=document.documentElement,out=[...document.querySelectorAll('.hero .tile *,.hero .ringcard *')].filter(e=>{const r=e.getBoundingClientRect();if(!r.width)return false;const c=e.closest('.tile,.ringcard').getBoundingClientRect();return r.right>c.right+1||r.left<c.left-1||r.bottom>c.bottom+1||r.top<c.top-1}).map(e=>e.id||e.tagName);
      return {ok:de.scrollHeight<=innerHeight&&de.scrollWidth<=innerWidth&&document.querySelector('.dock').getBoundingClientRect().bottom<=innerHeight&&!out.length,chart:Math.round(document.getElementById('chartWrap').getBoundingClientRect().height),out}});
    let {c:c7,t}=await tab({width:800,height:1170});
    await t.tap('#wlist [data-go=rx2]');await t.tap('#bStart');await t.clock.runFor(2000);
    for(let i=0;i<3;i++){await t.tap('#bSkip');await t.clock.runFor(1000)}   // oppvarming, drag 1 og pause hoppes over
    await t.clock.runFor(60000);
    let v=await fit(t);
    ok(v.ok&&v.chart>=200,'stående: alt får plass uten rulling',JSON.stringify(v));
    const treps=()=>t.$$eval('#vReps i',l=>l.map(i=>i.className||'-').join(' '));
    ok(await txt(t,'vStep')==='Terskel 2 av 5'&&await treps()==='d c - - -','drag 2 av 5, med ett gjort og ett i gang',await txt(t,'vStep')+' · '+await treps());
    ok(await txt(t,'vNext')==='Neste: Pause · 1:30 6:55 /km · 8.7 km/t','neste steg viser tempo og fart på mølla',await txt(t,'vNext'));
    ok(/mølla 13\.3 km\/t/.test(await txt(t,'vTsub')),'målet viser farten mølla skal stå på',await txt(t,'vTsub'));
    for(const vp of [{width:1280,height:690},{width:1000,height:428}]){
      await t.setViewportSize(vp);await t.waitForTimeout(150);v=await fit(t);
      ok(v.ok&&v.chart>=(vp.height<500?70:150),'liggende '+vp.width+' × '+vp.height+': alt får plass uten rulling',JSON.stringify(v));
    }
    ok(!t.errs.length,'ingen feil i nettleseren',t.errs.join(' | '));
    await c7.close();
    ({c:c7,t}=await tab({width:1280,height:690}));
    const zwo='<workout_file><name>Mølle med tekst</name><description>Rolig start. Hold kontrollert terskelfart i dragene.\nAvslutt med 5 min rolig.</description><sportType>run</sportType><workout>'+
      '<Warmup Duration="600" PowerLow="0.6" PowerHigh="0.8"><textevent timeoffset="0" message="Start rolig"/></Warmup>'+
      '<IntervalsT Repeat="4" OnDuration="240" OffDuration="90" OnPower="1.0" OffPower="0.65"><textevent timeoffset="10" message="Kort steg, høy frekvens"/></IntervalsT>'+
      '<Cooldown Duration="300" PowerLow="0.7" PowerHigh="0.55"/></workout></workout_file>';
    await t.setInputFiles('#fZwo',{name:'molle.zwo',mimeType:'application/xml',buffer:Buffer.from(zwo)});await settle(t);
    ok(/^Rolig start\. Hold kontrollert/.test((await t.textContent('#wlist .card:first-child .wd'))||''),'beskrivelsen fra .zwo vises på økta i lista',await t.textContent('#wlist .card:first-child .wd'));
    await t.tap('#wlist [data-go^=zwo]');
    ok(await t.isVisible('#woDesc')&&await txt(t,'woDesc')==='Rolig start. Hold kontrollert terskelfart i dragene. · Avslutt med 5 min rolig.','beskrivelsen vises over grafen',await txt(t,'woDesc'));
    await t.tap('#bStart');await t.clock.runFor(2000);
    const said=()=>t.evaluate(()=>window.__said.join(' | '));
    ok(await txt(t,'vCue')==='Start rolig'&&/^Oppvarming\. .+\. Start rolig$/.test(await said()),'tekst på steget vises og leses opp',await said());
    await t.tap('#bSkip');await t.clock.runFor(5000);
    ok(await txt(t,'vStep')==='Drag 1 av 4'&&!(await t.isVisible('#vCue'))&&/^Neste: Pause · 1:30 /.test(await txt(t,'vNext')),'På og Av fra .zwo heter drag og pause',await txt(t,'vStep')+' · '+await txt(t,'vNext'));
    ok(/\| Drag 1 av 4\. 4 minutter /.test(await said()),'steget du hopper til, leses opp',await said());
    await t.clock.runFor(8000);
    ok(await txt(t,'vCue')==='Kort steg, høy frekvens'&&/\| Kort steg, høy frekvens$/.test(await said()),'tekstmelding midt i draget kommer når tida er inne',await said());
    v=await fit(t);ok(v.ok,'teksten får plass i stegpanelet',JSON.stringify(v));
    await t.click('#woDesc');
    ok(await t.isVisible('#sheet')&&await txt(t,'shT')==='Mølle med tekst'&&await t.textContent('#shP')==='Rolig start. Hold kontrollert terskelfart i dragene.\nAvslutt med 5 min rolig.','hele beskrivelsen kan leses',await t.textContent('#shP'));
    await t.click('#shOk');ok(!(await t.isVisible('#sheet')),'og lukkes igjen');
    ok(!t.errs.length,'ingen feil i nettleseren',t.errs.join(' | '));
  },

  ...require('./bluetooth')({open,ok,txt,settle}),
  ...require('./importer')({open,ok,txt,settle,waitFor,decodeFit,saveDownload}),
  ...require('./kjerne')({ok}),
  ...require('./planlegg')({ok}),
};

async function runHere(names){
  const srv=await startServer(),browser=await chromium.launch();
  for(const n of names)try{await PARTS[n]({browser,srv})}catch(e){console.log('  ✗ '+n+' stoppet: '+e.stack);fails++}
  await browser.close();srv.close();return fails;
}
/* én prosess per del, høyst tre samtidig så maskinen ikke blir så treg at tidene i testene ryker. Skrives ut i rekkefølge. */
async function runAll(names){
  const out={},queue=[...names];let bad=0,next=0;
  const flush=()=>{while(next<names.length&&out[names[next]]!=null)process.stdout.write(out[names[next++]])};
  const worker=async()=>{for(let n;n=queue.shift();)await new Promise(res=>{
    let t='';const c=spawn(process.execPath,[__filename,n],{stdio:['ignore','pipe','pipe']});
    c.stdout.on('data',d=>t+=d);c.stderr.on('data',d=>t+=d);c.on('close',code=>{if(code)bad++;out[n]=t;flush();res()})})};
  await Promise.all([1,2,3].map(worker));return bad;
}
(async()=>{
  const names=process.argv.slice(2),wrong=names.find(n=>!PARTS[n]);
  if(wrong){console.log('Ukjent del: '+wrong+'. Velg blant '+Object.keys(PARTS).join(', '));process.exit(2)}
  const bad=names.length===1?await runHere(names):await runAll(names.length?names:Object.keys(PARTS));
  if(names.length!==1)console.log(bad?'\n'+bad+(bad===1?' del':' deler')+' med feil':'\nAlt i orden');
  process.exit(bad?1:0);
})();
