/* Terskler: med API-nøkkel følger de intervals.icu av seg selv, så de er like på alle enhetene.
   Sonene i øktene er også de samme som der.
   Alt går mot et liksom-intervals.icu (icu.js), og alle tall er oppdiktet. */
const {mockDevices,dbGet}=require('./helpers'),icu=require('./icu');
const DAG='2027-03-01';

module.exports=({ok,txt,settle})=>{
  const verktoy=({browser,srv})=>{
    const open=async(s,set={})=>{
      const c=await browser.newContext({viewport:{width:1000,height:900},timezoneId:'Europe/Oslo'}),p=await c.newPage();p.errs=[];p.gets=0;p.setDefaultTimeout(8000);
      p.on('pageerror',e=>p.errs.push(e.message));p.on('request',r=>{if(/sport-settings$/.test(r.url())&&r.method()==='GET')p.gets++});
      await p.clock.install({time:new Date(DAG+'T09:00:00+01:00')});await icu.mount(c,s);await p.addInitScript(mockDevices);
      await p.addInitScript(x=>{if(!localStorage.getItem('trakk.settings'))localStorage.setItem('trakk.settings',JSON.stringify(x))},{v:2,key:'testkey',speak:false,auto:false,...set});
      await p.goto(srv.url);await inne(p);return p};
    const make=()=>{const s=icu.make(DAG);s.sport[1].threshold_pace=1000/280;return s};
    /* venter til tersklene er hentet og behandlet */
    const inne=async p=>{await settle(p);await p.waitForTimeout(250)};
    /* svaret fra intervals.icu holdes igjen til testen slipper det */
    const hold=s=>{let go;s.hold=new Promise(r=>go=r);return async p=>{s.hold=null;go();await inne(p)}};
    const T=p=>p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('trakk.settings'));return [s.ftp,s.lthrB,s.tPace,s.rFtp,s.lthr,[s.veEr,s.ve1r,s.ve2r,s.veTr].join('/')].join(' ')});
    const toast=async p=>await p.evaluate(()=>document.getElementById('toast').classList.contains('show'))?(await txt(p,'toast')).trim():'';
    const rest=p=>p.clock.runFor(12000),again=async p=>{await rest(p);await p.reload();await inne(p)};
    const hjem=async p=>{if(await p.isHidden('#home'))await p.click('#bHome')},velg=async(p,sp)=>{await hjem(p);await p.click('#home [data-s='+sp+']')},inn=async(p,sp)=>{await velg(p,sp);await p.click('.tabs [data-t=innst]')};
    const skriv=async(p,id,v)=>{await p.fill('#'+id,v);await p.press('#'+id,'Tab')},felt=async(p,...ids)=>(await Promise.all(ids.map(i=>p.inputValue('#'+i)))).join();
    const back=async(p,min)=>{await p.clock.fastForward(min*60000);await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await inne(p)};
    const shut=async(...P)=>{const e=P.flatMap(p=>p.errs);ok(!e.length,'ingen feil i nettleseren',e.join(' | '));for(const p of P)await p.context().close()};
    const prof=(id,code,stream_type,...b)=>({id,type:'ZONES',name:code,visibility:'PRIVATE',index:id,content:{code,stream_type,anchor:'none',zones:[0,1,2,3,4].map(i=>({id:String(i+1),name:'Z'+(i+1),start:i?b[i-1]:0,end:i<4?b[i]:null}))}}),ve=(...b)=>prof(701,'TymeRunVE','tidal_volume_min',...b);
    return {open,make,inne,hold,T,toast,rest,again,hjem,velg,inn,skriv,felt,back,shut,prof,ve};
  };
  const run=s=>s.sport[1],ride=s=>s.sport[0],dag={start_date_local:DAG+'T00:00:00'};
  return {
  async terskler(x0){
    console.log('Terskler: hentes av seg selv og er like på alle enhetene');
    const {open,make,inne,hold,T,toast,rest,again,hjem,velg,inn,skriv,felt,back,shut,prof,ve}=verktoy(x0),NY='Nye terskler fra intervals.icu. ';

    /* ny enhet: alt hentes når nøkkelen er på plass */
    const s=make();s.items=[ve(58,84,110,130)];
    let p=await open(s),t0=await toast(p);
    ok(await T(p)==='260 168 280 300 172 58/84/110/130'&&t0===NY+'Løp: tempo 4:40, 300 W, puls 172, VE 58/84/110/130. Sykkel: FTP 260 W, puls 168','en ny enhet får alle tersklene av seg selv',t0);
    await inn(p,'run');const f1=await felt(p,'sTp','sRftp','sLthr','sVe2');await inn(p,'bike');const f2=await felt(p,'sFtp','sLthrB','sVe2');
    ok(f1==='4:40,300,172,110'&&f2==='260,168,','feltene i Innstillinger viser dem',f1+' · '+f2);
    await again(p);ok(!(await toast(p))&&await T(p)==='260 168 280 300 172 58/84/110/130','er ingenting endret, sier Tråkk ingenting',await toast(p));

    /* egne tall blir stående til tallet endres der */
    await inn(p,'run');await skriv(p,'sLthr','176');await skriv(p,'sVe2','115');await inn(p,'bike');await skriv(p,'sFtp','245');await again(p);
    ok(await T(p)==='245 168 280 300 176 58/84/115/130'&&!(await toast(p)),'tall du skriver inn selv, blir stående',await T(p));
    run(s).lthr=178;s.items=[ve(60,86,112,132)];await again(p);const t1=await toast(p);
    ok(await T(p)==='245 168 280 300 178 60/86/112/132'&&t1===NY+'Løp: puls 178, VE 60/86/112/132','endres et tall på intervals.icu, følger enheten med, og resten er urørt',t1+' · '+await T(p));

    ride(s).ftp=245;s.items.push(prof(702,'TymeRunHR','heartrate',121,141,166,173));await again(p);const h1=await p.evaluate(()=>JSON.parse(localStorage.getItem('trakk.settings')).ty.run.h.join('/'));
    ok(!(await toast(p))&&await T(p)==='245 168 280 300 178 60/86/112/132'&&h1==='121/141/166/173','blir tallet der likt ditt eget, eller endres bare pulsen fra testen, sies ingenting',await toast(p));ride(s).ftp=260;await again(p);

    /* en enhet til med samme nøkkel, som har helt andre tall fra før */
    const q=await open(s,{ftp:330,lthrB:150,tPace:300,rFtp:250,lthr:163,veEr:40,ve1r:60,ve2r:80,veTr:100});
    ok(await T(q)==='260 168 280 300 178 60/86/112/132','en annen enhet med samme nøkkel får de samme tallene',await T(q));

    /* appen står åpen: hentes på nytt når du kommer tilbake, men ikke flere ganger på rad, og aldri mens en økt pågår */
    await back(q,1);ride(s).ftp=270;const g0=q.gets;await back(q,.1);const g1=q.gets;await back(q,.2);
    ok(g1===g0&&q.gets===g0+1&&(await T(q)).startsWith('270 ')&&await toast(q)===NY+'Sykkel: FTP 270 W','endrer du et tall på intervals.icu og går tilbake til Tråkk, er det der med en gang',g0+' → '+g1+' → '+q.gets+' · '+await toast(q));
    ride(s).ftp=280;let slipp=hold(s);await back(q,31);await velg(q,'bike');await q.click('#bStart');await q.clock.runFor(4000);await slipp(q);const m1=await T(q),g2=q.gets;await back(q,40);
    ok(m1.startsWith('270 ')&&(await T(q)).startsWith('270 ')&&q.gets===g2&&await felt(q,'sFtp')==='270','har du startet en økt når svaret kommer, står tersklene i ro',m1);
    await q.click('#bStop');await q.click('#shOk');await inne(q);await hjem(q);await inne(q);ok((await T(q)).startsWith('280 '),'og byttes når økta er ferdig og du går til forsiden',await T(q));

    /* «Hent terskler» tar tallene derfra, også der du har egne, og bare for idretten du er i */
    await rest(p);await inn(p,'bike');await p.click('#bFtp');await inne(p);
    ok(await toast(p)==='Hentet FTP 280 W, puls 168'&&await T(p)==='280 168 280 300 178 60/86/112/132','«Hent terskler» erstatter egne tall med dem på intervals.icu',await toast(p));
    await inn(p,'run');await skriv(p,'sLthr','150');await inn(p,'bike');await rest(p);await p.click('#bFtp');await inne(p);ok((await T(p)).includes(' 150 '),'og rører ikke den andre idretten',await T(p));

    /* Planlegg er åpent: sonene der følger med */
    await rest(p);await hjem(p);await p.click('#bPlan');await p.waitForSelector('#plB .bars');await p.locator('#plan [data-a="tab:soner"]').first().click();await inne(p);
    const own=await p.inputValue('[data-f="z:lh"]'),hint=await p.isVisible('[data-a="zuse:run.h"]');run(s).lthr=171;s.sport[2].threshold_pace=1;await back(p,31);
    const z=async()=>[await p.inputValue('[data-f="z:lh"]'),await p.isVisible('[data-a="zuse:run.h"]'),await p.inputValue('[data-f="z:css"]')].join();
    ok(own==='150'&&hint&&await z()==='171,false,1:40','sonene i Planlegg følger med mens de er åpne',[own,hint].join()+' → '+await z());
    await p.fill('[data-f="z:css"]','1:35');await p.keyboard.press('Tab');const omatt=async()=>{await p.click('#bHome');await p.clock.fastForward(5*60000);await p.click('#bPlan');await inne(p);return p.inputValue('[data-f="z:css"]')};
    const c1=await omatt();s.sport[2].threshold_pace=1.04167;const c2=await omatt();ok(c1==='1:35'&&c2==='1:36','CSS for svøm følger samme regel',c1+' → '+c2);
    await shut(p,q);

    /* tallene kommer mens du skriver, og mens en økt er valgt */
    const u=make();u.put({...dag,type:'Ride',name:'Faste watt',description:'3x\n- 5m 200w\n- 5m 90%'});u.put({...dag,type:'Run',name:'Kilometer',description:'- 1km 100% Pace'});
    slipp=hold(u);p=await open(u,{ftp:200,tPace:300});await inn(p,'bike');await p.fill('#sFtp','24');await slipp(p);const w1=await felt(p,'sFtp','sLthrB');await p.keyboard.type('5');await p.keyboard.press('Tab');
    ok(w1==='24,168'&&(await T(p)).startsWith('245 168 '),'feltet du skriver i, får stå i fred, og ditt tall gjelder',w1+' → '+await T(p));
    ride(u).lthr=166;await p.focus('#sLthrB');await back(p,31);const w2=await felt(p,'sLthrB');await p.keyboard.press('Tab');ok(w2==='168'&&await felt(p,'sLthrB')==='166'&&(await T(p)).startsWith('245 166 '),'har du bare trykket i feltet, kommer det nye tallet når du går ut av det',w2+' → '+await felt(p,'sLthrB'));
    await p.context().close();
    slipp=hold(u);p=await open(u,{ftp:200,tPace:300});await velg(p,'run');const kort=()=>p.locator('#wlist .card',{hasText:'Kilometer'}).locator('.meta span').first().innerText(),k1=await kort();
    const last=()=>p.locator('#wlist .card',{hasText:'Faste watt'}).locator('[data-go]').click(),rep=()=>p.$$eval('#vReps:not([hidden]) i',l=>l.length);
    await velg(p,'bike');await last();const v1=await txt(p,'vT');await slipp(p);const v2=await txt(p,'vT')+' '+await rep();
    ok(v1==='200W'&&v2==='200W 3'&&/234 W/.test(await txt(p,'vNext')),'faste watt i en valgt økt står der de sto, og prosent følger ny FTP',v1+' → '+v2+' · '+await txt(p,'vNext'));
    ride(u).ftp=300;slipp=hold(u);await back(p,31);await slipp(p);const v3=await txt(p,'vT')+' '+await rep()+' '+(await txt(p,'vNext')).match(/\d+ W/);await p.click('#bStart');await p.clock.runFor(7000);await settle(p);
    const mal=Object.values((await dbGet(p,'kv','current')).segMap).map(x=>x.t).join();ok(v3==='200W 3 270 W'&&mal==='200 W,270 W,200 W,270 W,200 W,270 W','også når lista er hentet på nytt i mellomtiden, og målene i historikken blir riktige',v3+' · '+mal);
    await p.click('#bStop');await p.click('#shOk');await inne(p);await velg(p,'run');ok(k1==='5:00'&&await kort()==='4:40','tiden på et kilometerdrag følger nytt terskeltempo',k1+' → '+await kort());
    await inn(p,'bike');await skriv(p,'sFtp','400');await p.click('.tabs [data-t=okter]');await last();ok(await txt(p,'vT')==='200W','det samme gjelder når du endrer FTP selv',await txt(p,'vT'));
    ride(u).ftp=290;await rest(p);await p.click('#bFetch');await inne(p);ok((await T(p)).startsWith('290 '),'«Hent» i øktlista tar med tersklene',await T(p));
    await shut(p);

    /* feil, og bytte og fjerning av nøkkel */
    const r=make();r.fail.push({m:'GET',path:/sport-settings$/,n:1,how:500});p=await open(r,{lthr:163});const e1=await felt(p,'sFtp','sLthrB','sTp','sRftp','sLthr'),e2=await toast(p);
    ok(e1==='250,,4:30,280,163'&&!e2,'svarer ikke intervals.icu, står tallene som før',e1);
    r.fail.push({m:'GET',path:/custom-item$/,n:1,how:500});r.items=[ve(58,84,110,130)];await velg(p,'run');await hjem(p);await inne(p);const e3=await T(p);await velg(p,'run');await hjem(p);await inne(p);
    ok(e3==='260 168 280 300 172 0/0/0/0'&&await T(p)==='260 168 280 300 172 58/84/110/130','det som feilet, hentes neste gang du er på forsiden',e3+' → '+await T(p));
    const g3=p.gets;await velg(p,'run');await hjem(p);await inne(p);ok(p.gets===g3,'og så ikke igjen med en gang',g3+' → '+p.gets);
    await inn(p,'run');await skriv(p,'sLthr','176');await rest(p);await skriv(p,'sKey','en-annen-nokkel');await inne(p);
    ok((await T(p)).includes(' 172 '),'med ny nøkkel gjelder tallene derfra',await T(p));
    run(r).lthr=180;slipp=hold(r);await skriv(p,'sKey','tredje-nokkel');await skriv(p,'sKey','');await slipp(p);const g4=p.gets;await again(p);
    ok(p.gets===g4&&(await T(p)).includes(' 172 '),'uten nøkkel hentes ingenting, og et svar som er på vei, kastes',await T(p));
    /* sletting: et svar som kommer etterpå, må ikke lagre innstillingene på nytt */
    await inn(p,'run');await skriv(p,'sKey','testkey');await inne(p);slipp=hold(r);await back(p,31);
    await p.evaluate(()=>{const o=indexedDB.deleteDatabase.bind(indexedDB);IDBFactory.prototype.deleteDatabase=n=>{window.__slettet=()=>o(n);return {set onsuccess(f){window.__ferdig=f}}}});
    await p.click('#bWipe');await p.click('#shOk');await p.waitForFunction(()=>window.__slettet);await slipp(p);
    ok(await p.evaluate(()=>!Object.keys(localStorage).some(k=>k.startsWith('trakk.'))),'«Slett alle data» stopper også en henting som er i gang',await p.evaluate(()=>Object.keys(localStorage).join()));
    await shut(p);
    /* rare svar, et oppsett som bare har en variant av idretten, og egen FTP inne */
    const x=make();x.sport=[{id:1,types:['EBikeRide'],ftp:111},{id:2,types:['VirtualRide','Ride'],ftp:222,indoor_ftp:212,lthr:0},{id:3,types:['TrailRun'],lthr:169,threshold_pace:null},{id:4}];x.items=[ve(58,40,110,130),null,{id:5,type:'ZONES'}];p=await open(x,{lthrB:140,ve2r:77});
    ok(await T(p)==='212 140 270 280 169 0/0/77/0','tomme og umulige tall hoppes over, riktig oppsett velges, og innendørs-FTP går foran',await T(p));await shut(p);
  },
  /* «Z2» i en økt er den samme sonen som på intervals.icu, i lista, i økta og i Planlegg */
  async oktsoner(x0){
    console.log('Soner i øktene: de samme som på intervals.icu');
    const {open,make,inne,toast,rest,hjem,velg,inn,skriv,back,shut}=verktoy(x0);
    const y=make(),L='Løp i soner',B='Rulle i soner';Object.assign(run(y),{ftp:320,power_zones:[76,86,98,112,999],pace_zones:[75,86,94.3,100,103.4,111.5,999]});ride(y).power_zones=[50,72,90,105,120,150,999];
    y.put({...dag,type:'Run',name:L,description:'- 10m ramp Z1-Z2\n- 5m Z2\n- 5m Z4\n- 5m Z5\n- 5m Z2 Pace\n- 5m Z1-Z2 Pace\n- 5m Z2 HR\n- 5m 80% HR\n- 5m ramp Z2-Z1\n- 5m 240w'});
    y.put({...dag,type:'Ride',name:B,description:'- 10m Z2\n- 5m Z4\n- 5m Z7\n- 5m ramp Z1-Z3'});const p=await open(y);
    const kortet=n=>p.locator('#wlist .card',{hasText:n}),lastInn=async(sp,n)=>{await velg(p,sp);await kortet(n).locator('[data-go]').click()};
    /* fra–til i prosent av terskelen og farge for hvert steg i profilen, målene i økta, og områdene i Planlegg */
    const stolper=async(sp,n)=>{await velg(p,sp);return (await kortet(n).locator('svg polygon').evaluateAll(l=>l.map(e=>{const q=e.getAttribute('points').split(' ').map(x=>Math.round((52-x.split(',')[1])/48*1600)/10);return q[1]+'–'+q[2]+' '+e.getAttribute('fill')}))).join()};
    const kjør=async()=>{await p.click('#bStart');await p.clock.runFor(7000);await settle(p);const m=Object.values((await dbGet(p,'kv','current')).segMap).map(x=>x.t);await p.click('#bStop');await p.click('#shOk');await inne(p);return m},maal=async(sp,n)=>{await lastInn(sp,n);return kjør()};
    const plan=async n=>{await hjem(p);await p.click('#bPlan');await p.waitForSelector('#plB .bars');await inne(p);await p.locator('.ev',{hasText:n}).first().click();await p.waitForSelector('#xs:not([hidden])');const r=[...(await p.innerText('#xsB')).matchAll(/(?:rampe|I\d) · (.+)/g)].map(x=>x[1]);await p.keyboard.press('Escape');await inne(p);return r};
    /* målet i økta skal være midt i området Planlegg viser. Tempo sammenlignes som fart */
    const tall=t=>/km\/t/.test(t)?+t.match(/([\d,]+) km\/t/)[1].replace(',','.'):parseFloat(t),midt=t=>{const v=t.split('–').map(x=>{const m=x.match(/^(\d+):(\d+)/);return m?3600/(m[1]*60+ +m[2]):parseFloat(x)});return (v[0]+v[v.length-1])/2};
    const like=(m,r)=>m.length===r.length&&m.every((t,i)=>Math.abs(tall(t)-midt(r[i]))<=(/km/.test(t)?.1:1));
    const nede={m:'GET',path:/./,n:99,how:500};y.fail.push(nede);await p.reload();await inne(p);const p0=await stolper('run',L);nede.n=0;await back(p,1);
    const p1=await stolper('run',L),p2=await stolper('bike',B);
    ok(p1==='60.8–86 #8e8e93,81–81 #0a84ff,105–105 #ff9f0a,118.7–118.7 #ff453a,80.5–80.5 #0a84ff,73–73 #8e8e93,54.7–54.7 #0a84ff,67.9–67.9 #0a84ff,86–60.8 #8e8e93,75–75 #8e8e93','løp: sonene i en økt har grensene fra intervals.icu, og fargene til I1–I5',p1);
    ok(p2==='61–61 #8e8e93,97.5–97.5 #30d158,159–159 #ff453a,40–90 #8e8e93','sykkel har sine egne grenser',p2);
    /* de samme fargene i økta og i Planlegg, også når du har endret grensene for I1–I5 */
    const rgb=l=>l.split(',').map(t=>'rgb('+t.match(/#(..)(..)(..)/).slice(1).map(h=>parseInt(h,16)).join(', ')+')').join(' '),farge=async n=>{await hjem(p);await p.click('#bPlan');await p.click('#plan [data-a="tab:kal"]');await p.waitForSelector('#plB .bars');await inne(p);await p.locator('.ev',{hasText:n}).first().click();await p.waitForSelector('#xs .evp polygon');const c=await p.locator('#xs .evp polygon').evaluateAll(l=>l.map(e=>getComputedStyle(e).fill).join(' '));await p.keyboard.press('Escape');await inne(p);return c};
    const c1=await farge(L),c2=await farge(B);ok(c1===rgb(p1)&&c2===rgb(p2),'hvert steg har samme farge i økta som i Planlegg',c1+' · '+c2);
    await p.click('#plan [data-a="tab:soner"]');for(const [sp,i,v] of [['run:s',3,'120'],['ride:p',0,'58']]){await p.click('#plan [data-a="open:z:'+sp.split(':')[0]+'"]');const f='#plan [data-f="b:'+sp+':'+i+'"]';await p.fill(f,v);await p.press(f,'Tab');await inne(p)}
    const c3=await farge(L),c4=await farge(B);await hjem(p);const p3=await stolper('run',L),p4=await stolper('bike',B);ok(p3!==p1&&p4!==p2&&c3===rgb(p3)&&c4===rgb(p4),'også når du endrer grensene under Soner',p3+' · '+p4);
    /* alle slags mål: fargen regnes ut to steder, og skal alltid bli den samme */
    const ulik=await p.evaluate(()=>{const K=TraakkKjerne,bad=[];let x=7;const R=()=>(x=(x*1103515245+12345)&0x7fffffff)/0x7fffffff;
      for(let i=0;i<4000;i++){const run=R()<.6,sp=run?'run':'ride',m=run?['s','p','h'][Math.floor(R()*3)]:'p',a=Math.round(400+R()*900)/10,b=R()<.4?a:Math.round((a+R()*20)*10)/10,c=R()<.5?[...K.BND[sp][K.MAIN[sp]]]:[60+Math.floor(R()*10),76+Math.floor(R()*8),92+Math.floor(R()*10),104+Math.floor(R()*10)],cfg={[sp]:{[K.MAIN[sp]]:c}};
        const e=K.effort({k:'s',sec:300,t:{m,u:'%',a,b}},sp,{},cfg),z=K.zoneOf(sp,K.MAIN[sp],(e[0]+e[1])/2,cfg),f=segColor({lo:(a+b)/200,hi:(a+b)/200,...(run?{kind:{s:'pace',p:'power',h:'hr'}[m]}:{}),...(m==='h'?{hr:[a/100,b/100]}:{})},c);if(f!==['#8e8e93','#0a84ff','#30d158','#ff9f0a','#ff453a'][z-1])bad.push([sp,m,a,b,c.join('/'),z,f].join(' '))}
      return [bad.length,bad.slice(0,3).join(' ; '),'IB={ride:['+K.BND.ride.p.join()+'],run:['+K.BND.run.s.join()+']}']});
    ok(!ulik[0]&&require('fs').readFileSync(__dirname+'/../index.html','utf8').includes('const '+ulik[2]+';'),'4000 tilfeldige mål får samme farge begge steder, med de samme standardgrensene',ulik.join(' · '));
    await p.evaluate(()=>{const z=JSON.parse(localStorage.getItem('trakk.zones'));z.cfg={};localStorage.setItem('trakk.zones',JSON.stringify(z))});await p.reload();await inne(p);
    const m2=await maal('run',L),r2=await plan(L),m3=await maal('bike',B),r3=await plan(B);
    ok(m2.join()==='235 W,259 W,336 W,380 W,5:48 /km (10,4 km/t),6:24 /km (9,4 km/t),146 bpm,154 bpm,235 W,240 W'&&like(m2,r2),'målet er midt i området Planlegg viser, også for puls i prosent av makspulsen',m2.join()+' · '+r2.join());
    ok(m3.join()==='159 W,254 W,413 W,169 W'&&like(m3,r3)&&r2[0]==='195–275 W'&&r2[8]==='275–195 W','det samme på sykkel, og en rampe går fra bunn til topp eller motsatt vei',m3.join()+' · '+r3.join());
    ok(p0===p1,'grensene huskes på enheten, så de gjelder også uten nett',p0);
    /* bare sonene endres. Økta som er valgt, følger med, og Tråkk sier ingenting om terskler */
    await lastInn('run',L);await rest(p);run(y).power_zones=[74,84,98,112,999];run(y).hr_zones=[137,151,160,170,175,183,192];await back(p,1);const t4=await toast(p),m4=await kjør();
    ok(!t4&&m4[1]==='253 W'&&m4[6]==='144 bpm'&&m4[4]===m2[4]&&like(m4,await plan(L)),'endres bare sonene der, følger økta du har valgt med',m4.join());
    /* egen terskelpuls: sonene flytter seg like mye */
    await inn(p,'run');await skriv(p,'sLthr','182');const m5=await maal('run',L);ok(m5[6]==='152 bpm'&&m5[7]==='154 bpm'&&m5[1]==='253 W'&&like(m5,await plan(L)),'pulssonene følger terskelpulsen du skriver inn, og makspulsen står',m5.join());
    for(const o of y.sport.slice(0,2))o.power_zones=o.pace_zones=o.hr_zones=o.max_hr=null;await back(p,1);const m6=await maal('run',L);
    ok(m6[1]==='208 W'&&m6[4]==='5:39 /km (10,6 km/t)'&&m6[6]==='155 bpm'&&m6[7]==='160 bpm'&&like(m6,await plan(L))&&(await stolper('bike',B)).startsWith('65–65 '),'uten soner der gjelder standarden, den samme i økta og i Planlegg',m6.join());
    await shut(p);
  }
};
};
