// Sett fra setet: det uttøveren ser og hører i økta, og at alt som er planlagt, kan kjøres. Alt innhold er oppdiktet.
module.exports=({open,ok,txt,settle,waitFor,dbGet})=>{
  const day=(n,h)=>{const d=new Date();d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}T${String(h).padStart(2,'0')}:00:00`};
  const P=v=>({value:v,units:'%ftp'}),flat=t=>t.replace(/\s+/g,' ').trim();
  const EV=()=>[
    {id:71,type:'Ride',name:'Terskel med tekst',start_date_local:day(0,17),description:'Drikk i pausene.\n\n3x\n- Jevnt og kontrollert trykk 5m 88-96% 85-95rpm\n- 2m 50%',workout_doc:{steps:[{duration:600,power:P(60),warmup:true},
      {reps:3,steps:[{duration:300,text:'Jevnt og kontrollert trykk',power:{start:88,end:96,units:'%ftp'},cadence:{start:85,end:95,units:'rpm'}},{duration:120,power:P(50)}]},{duration:300,power:P(50),cooldown:true}]}},
    {id:72,type:'Ride',name:'Rolig tur uten steg',start_date_local:day(0,18),description:'Bare rolig, og se på film.',moving_time:3600},
    {id:73,type:'Run',name:'Rolig jogg uten steg',start_date_local:day(1,7),moving_time:1800},
    {id:74,type:'Ride',name:'Uten noe',start_date_local:day(1,8)},
    {id:75,type:'WeightTraining',name:'Styrke med merknad',start_date_local:day(0,19),description:'Rolig oppvarming først.\n- Knebøy 3x8 60 kg\n- Slede 4x20 m\n- Planke 3x40s'}];
  const icu=ev=>(i,q)=>q.method()==='GET'?{status:200,body:/\/events/.test(q.url())?JSON.stringify(ev):'[]'}:q.method()==='PUT'?{status:200,body:'{}'}:{status:201,body:JSON.stringify({id:'i5',activities:[{id:'i5'}]})};
  const fits=(p,id)=>p.evaluate(id=>{const e=document.getElementById(id);return e.scrollWidth<=e.clientWidth+1},id);
  const card=(p,n)=>p.locator('#wlist .card',{hasText:n});

  return {
  async uttover({browser,srv}){
    console.log('Sett fra setet: stegnavn, tråkkfrekvens, økter uten steg og oppsummeringen');
    const p=await open(browser,srv.url,{settings:{key:'testkey',ftp:250},icu:icu(EV())});
    await waitFor(()=>p.icu.some(x=>/\/events/.test(x.url)));await settle(p);
    const said=()=>p.evaluate(()=>window.__said.join(' | ')),inRide=()=>p.evaluate(()=>document.body.classList.contains('ride'));
    await p.click('#home [data-s=bike]');
    /* alt som er planlagt på sykkel, står i lista: også økta som bare har navn og varighet */
    const names=await p.$$eval('#wlist .card h3',l=>l.map(e=>e.textContent).slice(0,2).join(' | '));
    ok(names==='Terskel med tekst | Rolig tur uten steg'&&!(await card(p,'Uten noe').count()),'en planlagt økt uten steg står i lista når den har en varighet',names);
    ok(flat(await card(p,'Rolig tur uten steg').locator('.meta').innerText())==='1:00:00 1 steg'&&/Bare rolig/.test(await card(p,'Rolig tur uten steg').innerText()),'med tida som er planlagt, og beskrivelsen',flat(await card(p,'Rolig tur uten steg').locator('.meta').innerText()));

    await p.click('#cTr');await p.click('#cHr');await card(p,'Terskel med tekst').locator('[data-go]').click();
    await p.click('#bStart');await p.clock.runFor(3000);await p.click('#bSkip');await p.clock.runFor(8000);
    /* i øktvisningen er flisa smal: da står «Drag 1 av 3», og teksten fra økta under */
    ok(await inRide()&&await txt(p,'vStep')==='Drag 1 av 3'&&await txt(p,'vCue')==='Jevnt og kontrollert trykk'&&await fits(p,'vStep'),'får ikke stegnavnet plass, står draget og nummeret, og teksten kommer under',await txt(p,'vStep')+' / '+await txt(p,'vCue'));
    ok(await txt(p,'cS')==='mål 85–95 · snitt 90','tråkkfrekvensen økta ber om, står i kadensflisa',await txt(p,'cS'));
    ok(/\| Jevnt og kontrollert trykk 1 av 3\. 5 minutter på 230 watt, tråkkfrekvens 85 til 95$/.test(await said()),'og leses opp med steget',await said());
    ok(await fits(p,'vStats')&&/^snitt \d+ W · \d+ kJ/.test(await txt(p,'vStats')),'snittet i tidsflisa er ikke kuttet',await txt(p,'vStats'));
    await p.keyboard.press('Escape');await p.clock.runFor(1000);
    ok(!(await inRide())&&await txt(p,'vStep')==='Jevnt og kontrollert trykk 1 av 3'&&!(await p.isVisible('#vCue'))&&await fits(p,'vStep'),'utenfor øktvisningen er det plass til hele navnet',await txt(p,'vStep'));
    await p.keyboard.press('v');await p.click('#bSkip');await p.clock.runFor(6000);
    ok(await txt(p,'vStep')==='Pause · 2 drag igjen'&&flat(await txt(p,'vNext'))==='Neste: Drag 2 av 3 · 5:00 230 W · 85–95 rpm'&&await txt(p,'cS')==='snitt 90','i pausen: neste drag med tid, watt og tråkkfrekvens',flat(await txt(p,'vNext'))+' | '+await txt(p,'cS'));
    ok(await p.evaluate(()=>{const s=document.querySelector('#vNext span');return s.scrollWidth<=s.clientWidth+1}),'og linja er ikke kuttet');
    /* oppsummeringen er det du ser når økta er lagret, og rundene heter det samme som stegene */
    await p.click('#bStop');await p.click('#shOk');await settle(p);await p.waitForTimeout(700);
    const innerHeightHalf=450,view=await p.evaluate(()=>{const b=document.querySelector('.segbar').getBoundingClientRect(),n=document.querySelector('nav.top').getBoundingClientRect(),t=document.getElementById('doneTitle').getBoundingClientRect();return {tabs:Math.round(b.top-n.bottom),title:t.top>n.bottom&&t.bottom<innerHeight,end:scrollY+innerHeight>=document.documentElement.scrollHeight-2,y:Math.round(scrollY)}});
    ok(view.title&&view.y>100&&view.tabs>=0&&view.tabs<innerHeightHalf,'når økta er lagret, rulles oppsummeringen fram',JSON.stringify(view));
    const laps=flat(await p.innerText('#doneLaps'));
    ok(/Oppvarming · 150 W/.test(laps)&&/Jevnt og kontrollert trykk 1 av 3 · 230 W/.test(laps)&&/Pause · 125 W/.test(laps),'rundene heter det samme som stegene het i økta',laps);
    const up=p.icu.filter(x=>x.method==='POST');
    ok(up.length===1&&/paired_event_id=71/.test(up[0].url),'og økta kobles til den planlagte',up.map(x=>x.url.replace(/^.*\?/,'')).join());

    /* økta uten steg: kjøres fritt, med tida som er igjen, og kobles til planen */
    await p.click('.tabs [data-t=okter]');await card(p,'Rolig tur uten steg').locator('[data-go]').click();
    ok(await txt(p,'woDesc')==='Bare rolig, og se på film.','beskrivelsen følger med',await txt(p,'woDesc'));
    await p.click('#bStart');await p.clock.runFor(61000);
    ok(await txt(p,'vStep')==='Fritt'&&/^58:5\d$/.test(await txt(p,'vLeft'))&&await txt(p,'vT')==='Fritt'&&await txt(p,'vNext')==='Siste del av økta','uten steg sykler du fritt, og ser tida som er igjen',await txt(p,'vStep')+' '+await txt(p,'vLeft')+' '+await txt(p,'vT'));
    const op=await p.evaluate(()=>__bt.dev.tr.writes.at(-1).b[0]);
    ok(op!==5,'rulla holder ikke en fast watt når økta er fri',String(op));
    await p.click('#bStop');await p.click('#shOk');await settle(p);
    ok(p.icu.filter(x=>x.method==='POST').some(x=>/paired_event_id=72/.test(x.url))&&await txt(p,'doneTitle')==='Rolig tur uten steg','den lagres med navnet fra planen og kobles til den');

    /* «Avbryt» spør først: ett feiltrykk midt i et drag skal ikke koste deg planen */
    const sheet=async()=>await p.isVisible('#sheet')?await txt(p,'shT')+' | '+flat(await txt(p,'shP'))+' | '+await txt(p,'shOk')+' / '+(await p.isVisible('#shAlt')?await txt(p,'shAlt')+' / ':'')+await txt(p,'shNo'):'';
    await p.click('.tabs [data-t=okter]');await card(p,'Terskel med tekst').locator('[data-go]').click();await p.click('#bStart');await p.clock.runFor(4000);
    await p.click('#bEnd');
    ok(await sheet()==='Avbryte planen? | Du sykler videre fritt, og det du har gjort, blir med i økta. | Avbryt planen / Fortsett som før','«Avbryt» spør før planen slippes',await sheet());
    await p.click('#shNo');await p.clock.runFor(2000);
    ok(await txt(p,'vStep')==='Oppvarming'&&await p.isVisible('#bSkip'),'«Fortsett som før» lar økta gå videre',await txt(p,'vStep'));
    await p.click('#bEnd');await p.click('#shOk');await p.clock.runFor(2000);
    ok(!(await p.isVisible('#bSkip'))&&await p.isVisible('#modeSeg')&&/^\d+ ?W$/.test(await txt(p,'vT')),'«Avbryt planen» gir fri sykling, og økta går videre',await txt(p,'vT'));
    /* en økt som ble startet ved en feil, kan forkastes: da lagres og lastes ingenting opp */
    const before={rides:(await dbGet(p,'rides',null)).length,posts:p.icu.filter(x=>x.method==='POST').length};
    await p.click('#bStop');
    ok(/^Avslutte økta\? \| .* \| Avslutt og lagre \/ Forkast økta \/ Fortsett å sykle$/.test(await sheet()),'«Avslutt» lar deg lagre, forkaste eller fortsette',await sheet());
    await p.click('#shAlt');
    ok(/^Forkaste økta\? \| De 0:\d\d du har gjort, blir verken lagret eller lastet opp\. \| Forkast \/ Behold økta$/.test(await sheet()),'forkasting må bekreftes',await sheet());
    await p.click('#shNo');await p.clock.runFor(2000);
    ok(await p.evaluate(()=>!document.getElementById('bStop').disabled)&&await p.getAttribute('#bStart','aria-label')==='Pause','«Behold økta» lar den gå videre',await p.getAttribute('#bStart','aria-label'));
    await p.click('#bStop');await p.click('#shAlt');await p.click('#shOk');await settle(p);await p.clock.runFor(3000);await settle(p);
    ok((await dbGet(p,'rides',null)).length===before.rides&&p.icu.filter(x=>x.method==='POST').length===before.posts&&await dbGet(p,'kv','current')===null,'forkastet økt er verken lagret, lastet opp eller liggende igjen');
    ok(await txt(p,'vTime')==='0:00'&&await p.getAttribute('#bStart','aria-label')==='Start'&&await p.evaluate(()=>document.getElementById('bStop').disabled),'og Tråkk er klar for en ny økt',await txt(p,'vTime')+' '+await p.getAttribute('#bStart','aria-label'));
    await p.reload();await settle(p);
    ok(!(await p.isVisible('#sheet')),'etter omlasting spør ikke Tråkk om å hente den fram igjen',await sheet());
    await p.click('#home [data-s=bike]');
    await p.click('#bHome');
    ok(await p.textContent('#home [data-plan=run]')==='I morgen · Rolig jogg uten steg','forsiden viser også løpeøkta uten steg',await p.textContent('#home [data-plan=run]'));
    await p.click('#home [data-s=run]');
    ok(flat(await card(p,'Rolig jogg uten steg').locator('.meta').innerText()).startsWith('30:00 1 steg'),'og den står i løpelista',flat(await card(p,'Rolig jogg uten steg').locator('.meta').innerText()));

    /* styrke: planteksten uten streker i lista, og i økta bare det som ikke ble til øvelser */
    await p.click('#bHome');await p.click('#home [data-s=str]');
    const ex=flat(await p.locator('#slist .card',{hasText:'Styrke med merknad'}).locator('.exl').innerText());
    ok(ex==='Rolig oppvarming først. · Knebøy 3x8 60 kg · Slede 4x20 m · Planke 3x40s','styrkeplanen står uten streker i lista',ex);
    await p.locator('#slist .card',{hasText:'Styrke med merknad'}).locator('[data-sp]').click();
    ok((await p.$$('#qList .qx')).length===2&&await p.textContent('#qNote')==='Rolig oppvarming først.\n- Slede 4x20 m','i økta står bare merknaden og øvelsen Tråkk ikke kjenner, over øvelsene',await p.textContent('#qNote'));
    ok(p.errs.length===0,'ingen feil i nettleseren',p.errs.join(' | '));
    await p.context().close();
  }};
};
