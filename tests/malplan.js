// Styrkemalene i Planlegg: biblioteket, øktbyggeren, kalenderen og planbyggeren. Alt innhold er oppdiktet.
module.exports=({ok,start})=>({
  async malplan({browser,srv}){
    console.log('Styrkemaler i Planlegg');
    const h=await start(browser,srv.url),{p,s,w}=h,tr=()=>s.fold.find(f=>f.name==='Tråkk'&&!f.owner),barn=()=>(tr()||{children:[]}).children,tpl=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('trakk.strTpl')||'null')||[]),L=async()=>(await p.innerText('#plB')).replace(/\s*\n\s*/g,' | '),
      finn=n=>p.locator('#plB .lbg .lr',{hasText:n});
    const pick=async(n)=>{await p.click('#plan [data-a="exadd"]');await p.locator('#xs .pk',{hasText:n}).first().click();await w(60)};
    await h.a('tab:bib');await p.waitForSelector('#plB .lbg');await w(300);
    ok(/Styrkemaler \| 3 \|/.test(await L())&&await finn('Helkropp styrke').count()===1&&!tr()&&!s.log.length,'malene som følger med, ligger under Styrkemaler, og ingenting er sendt',(await L()).slice(0,300));

    /* ny styrkeøkt i biblioteket */
    await h.a('newlib');await h.x('s:str');await p.waitForSelector('#plan .ob');await p.fill('#plan [data-f="name"]','Beinøkt');await pick('Knebøy');await pick('Tåhev');await h.save();await w(500);
    ok(barn().length===1&&barn()[0].name==='Beinøkt'&&/^- Knebøy 3x8 pause \d+ s\n- Tåhev/.test(barn()[0].description)&&/Lagret som mal i Styrke og i biblioteket/.test(await h.toast()),'en ny styrkeøkt i biblioteket blir en mal, og ligger på intervals.icu med en gang',JSON.stringify(barn()[0]&&barn()[0].description)+' '+await h.toast());
    ok(await finn('Beinøkt').count()===1&&!/ikke sendt/.test(await L())&&await h.count()===0,'den står én gang i lista, og venter ikke på «Send»');
    await finn('Beinøkt').click();await w(80);const t0=(await p.innerText('#xs')).replace(/\s+/g,' ');ok(/mal i Styrke/.test(t0)&&/Endre malen/.test(t0)&&/Slett malen/.test(t0),'og kan endres og slettes der',t0.slice(0,200));
    await h.x('edit');await p.waitForSelector('#plan .ob');await p.fill('#plan [data-f="name"]','Beinøkt tung');await h.save();await w(500);
    ok(barn().length===1&&barn()[0].name==='Beinøkt tung'&&(await tpl()).filter(t=>/Beinøkt/.test(t.name)).length===1,'en endring oppdaterer den samme malen',barn().map(c=>c.name).join());

    /* favoritt, og rett inn i kalenderen */
    await finn('Beinøkt tung').click();await w(80);await h.x('fav');await w(80);ok(/Favoritter \| 1 \| (| )?/.test(await L())&&await finn('Beinøkt tung').count()===1,'den kan være favoritt',(await L()).slice(0,160));
    await finn('Beinøkt tung').click();await w(80);await h.x('put');await p.locator('#xs [data-x^="d:"]').last().click();await w(120);const add=Object.values((await h.draft()).add)[0];
    ok(add&&add.name==='Beinøkt tung'&&/^- Knebøy 3x8\n- Tåhev/.test(add.desc)&&add.sec>=600,'og legges i kalenderen med ett trykk. Pausen skrives bare når den ikke er den vanlige',add&&add.desc);

    /* fra en økt i kalenderen til mal */
    await h.a('today').catch(()=>{});await p.locator('.ev.s-str:not(.dn)',{hasText:'Styrke bein'}).last().click();await w(80);await h.x('edit');await p.waitForSelector('#plan .ob');
    const kn=await p.$$eval('#plan .obx2 .lnk',a=>a.map(b=>b.textContent));ok(kn.join()==='Lagre som mal','i øktbyggeren er det én knapp for å ta vare på en styrkeøkt',kn.join());
    await p.click('#plan [data-a="lib"]');await w(500);await h.a('cancel');await w(80);ok(barn().length===2&&barn()[1].description.split('\n').every(l=>/^- .+ \dx\d+s?( \d+ kg)? pause \d+ s$/.test(l))&&/Knebøy 3x8 60 kg/.test(barn()[1].description),'økta blir en mal, med vekta',barn()[1]&&barn()[1].description);

    /* planbyggeren bruker dem */
    await h.a('tab:plan');await h.a('wiz');await w(100);const wz=await L();ok(/Beinøkt tung/.test(wz)&&/Styrke bein/.test(wz)&&/Helkropp styrke/.test(wz),'planbyggeren lar deg velge blant alle malene dine');await h.a('wzx');

    /* endret på en annen enhet mens Planlegg er åpen */
    const c0=barn()[0];c0.description='- Knebøy 5x5 100 kg pause 180 s';c0.updated='2027-03-01T00:00:00';await h.a('tab:bib');await p.clock.fastForward(3e5);await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await w(500);
    ok((await tpl()).find(t=>t.name==='Beinøkt tung').items[0].kg===100,'en mal som er endret et annet sted, er med når du kommer tilbake');

    /* sletting */
    await finn('Styrke bein').first().click();await w(80);await h.x('del');const sp=await p.innerText('#sheet');await p.click('#shOk');await w(500);
    ok(/Slette malen overalt/.test(sp)&&barn().length===1&&!await finn('Styrke bein').count(),'sletter du den, spør Tråkk først, og den er borte begge steder',(await L()).slice(0,240));
    await finn('Kjerne').first().click();await w(80);await h.x('del');const sp2=await p.innerText('#sheet');await p.click('#shOk');await w(300);ok(/fjernes fra denne enheten/.test(sp2)&&!await finn('Kjerne').count()&&barn().length===1,'en mal som bare er her, slettes her',sp2.replace(/\s+/g,' '));
    ok(!s.bad.length&&!p.errs.length,'ingen feil, og ingen kall ble avvist',[...s.bad,...p.errs].join(' | '));
  }
});
