// Kjører appen i en ekte nettleser med simulerte enheter og kontrollerer hovedflytene.
// Bruk: npm install && npm test   (krever Playwright med Chromium)
const {chromium}=require('playwright');const fs=require('fs');
const {startServer,mockDevices,dbGet}=require('./helpers');

let fails=0;
const ok=(cond,what,extra='')=>{console.log((cond?'  ✓ ':'  ✗ ')+what+(extra!==''?'  ['+extra+']':''));if(!cond)fails++};
const txt=async(p,id)=>(await p.textContent('#'+id)).trim();
const settle=p=>p.waitForTimeout(250);            // ekte ventetid, så databasen rekker å skrive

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

(async()=>{
  const srv=await startServer(),browser=await chromium.launch();
  try{
    console.log('1. Sykkeløkt: klokke, autolagring, gjenoppta, historikk, FIT, opplasting');
    let n=0;
    // 1. kall: FIT avvises (422) → appen prøver TCX. 2. kall: tjenerfeil. 3. kall (nytt forsøk): vellykket.
    const icu=i=>i===1?{status:422,body:''}:i===2?{status:500,body:''}:{status:201,body:JSON.stringify({id:'i123',activities:[{id:'i123'}]})};
    let p=await open(browser,srv.url,{settings:{key:'testkey',veE:20,ve1:28,ve2:40,veT:55},icu});
    ok(p.ext.length===0,'ingen kall til andre nettsteder ved oppstart',p.ext.join(' '));
    await p.click('#cTr');await p.click('#cHr');await p.click('#cVp');
    await p.click('#wlist .card:nth-child(2) [data-go]');          // 4 × 8 min terskel
    await p.click('#bStart');await p.clock.runFor(125000);
    ok(await txt(p,'vTime')==='2:05','klokka følger ekte tid',await txt(p,'vTime'));
    ok(await p.evaluate(()=>window.__wake)>=1,'skjermen holdes våken');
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
    await p.clock.fastForward(60000);await p.clock.runFor(1000);  // som en fane i bakgrunnen: tidtakere slipper bare til én gang
    ok(await txt(p,'vTime')==='3:06','tar igjen tid etter bremsede tidtakere',await txt(p,'vTime'));
    await p.clock.fastForward(600000);await p.clock.runFor(1000);
    ok(await txt(p,'vTime')==='3:08','lang dvale regnes som pause',await txt(p,'vTime'));
    for(let i=0;i<2;i++){await p.click('#bSkip');await p.clock.runFor(20000)}   // hopp til første pause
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
    ok(p.icu.length===2&&p.icu.every(x=>x.method==='POST'&&/external_id=trakk-\d+/.test(x.url))&&p.icu[1].body.includes(Buffer.from('TrainingCenterDatabase')),'avvist FIT gir nytt forsøk med TCX',p.icu.length+' kall');
    await p.clock.runFor(16000);await settle(p);
    ok(p.icu.length===3,'prøver opplasting igjen automatisk',p.icu.length+' kall');
    ok(/Lastet opp til intervals.icu/.test(await txt(p,'upStat')),'lykkes på nytt forsøk',await txt(p,'upStat'));
    ok(await p.getAttribute('#upStat a','href')==='https://intervals.icu/activities/i123','lenke til økta på intervals.icu');
    const last=p.icu[p.icu.length-1];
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
    ok(p.errs.length===0,'ingen feil i nettleseren',p.errs.join(' | '));

    console.log('2. Ruter: kart uten eksterne skript');
    await p.click('.tabs [data-t=ruter]');await settle(p);
    ok(await p.isVisible('#map.leaflet-container'),'kartet starter fra lokal kopi av Leaflet');
    ok(p.ext.every(u=>/^https:\/\/(tile\.openstreetmap\.org|intervals\.icu)\//.test(u)),'bare kartfliser og intervals.icu kontaktes',[...new Set(p.ext.map(u=>new URL(u).host))].join(', '));
    await p.close();

    console.log('3. Løp: Stryd, km-runder, FIT som tredemølle');
    p=await open(browser,srv.url);
    await p.click('#sportSeg [data-s=run]');await p.click('#cSt');await p.click('#cHr');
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
    await p.close();
  }catch(e){console.log('  ✗ testen stoppet: '+e.stack);fails++}
  await browser.close();srv.close();
  console.log(fails?'\n'+fails+' feil':'\nAlt i orden');process.exit(fails?1:0);
})();
