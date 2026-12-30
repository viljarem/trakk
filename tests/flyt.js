// Styrkeøkter på tvers av enheter: to nettlesere med samme nøkkel, og et liksom-intervals.icu mellom dem. Alle tallene er oppdiktet.
const {dbGet}=require('./helpers');

module.exports=({open,ok,txt,settle,waitFor})=>({
  async flyt({browser,srv}){
    console.log('Styrkeøkter på tvers av enheter, og retting av en lagret økt');
    /* det enhetene deler */
    const sky={akt:[],nr:1000,syk:false,put:[],list:[]};
    const legg=o=>{const a={id:'i'+(++sky.nr),type:'WeightTraining',device_name:'Tråkk',elapsed_time:1500,moving_time:1400,average_heartrate:118,max_heartrate:141,...o};sky.akt.unshift(a);return a};
    const icu=(n,q)=>{const u=new URL(q.url()),p=u.pathname,j=(status,b)=>({status,body:JSON.stringify(b)}),en=p.match(/\/activity\/([^/]+)$/);
      if(/\/activities$/.test(p)||en)if(sky.syk)return j(503,{});
      if(/\/activities$/.test(p)&&q.method()==='POST'){const g=k=>u.searchParams.get(k),ext=g('external_id'),t=+ext.split('-')[1];
        return j(201,{id:legg({name:g('name'),description:g('description'),external_id:sky.fil?'trakk-fil.fit':ext,start_date:new Date(t-t%1000).toISOString().replace('.000',''),tags:[]}).id})}
      if(/\/activities$/.test(p)){sky.list.push(u.search);const f=u.searchParams.get('fields').split(',');return j(200,sky.akt.map(a=>Object.fromEntries(f.filter(k=>a[k]!=null).map(k=>[k,a[k]]))))}
      if(en){const a=sky.akt.find(x=>x.id===en[1]);if(!a)return j(404,{});if(q.method()==='PUT'){const b=q.postDataJSON();sky.put.push([a.id,b]);Object.assign(a,b)}return j(200,a)}
      return j(200,[])};
    const dev=async o=>{const p=await open(browser,srv.url,{settings:{key:'liksom',auto:true,...o},icu});await waitFor(()=>p.icu.some(x=>/activities\?/.test(x.url)));await settle(p);return p};
    const row=(i,j)=>`.qrow[data-i="${i}"][data-j="${j}"]`,rides=async p=>(await dbGet(p,'rides',null)).filter(r=>r.sport==='str').sort((a,b)=>b.start-a.start),stat=async p=>(await p.evaluate(()=>document.getElementById('stats').textContent)).replace(/\s+/g,' ');
    const igjen=async p=>{const n=sky.list.length;await p.reload();await waitFor(()=>sky.list.length>n);await settle(p);await settle(p)},inn=async(p,t)=>{if(await p.isVisible('#home [data-s=str]'))await p.click('#home [data-s=str]');await p.click(`.tabs [data-t=${t}]`)};
    const sist=async(p,st)=>{await inn(p,'okter');await p.click(`#slist [data-st="${st}"]`);const t=await p.$$eval('#qList .qsub',a=>a.map(x=>x.textContent));await p.click('#qEnd');await p.click('#xs [data-x=drop]');await settle(p);return t};

    const A=await dev();await inn(A,'okter');
    /* økta: knebøy med rekordmulighet, en egen øvelse og planke */
    const logg=async(kg,reps)=>{await inn(A,'okter');await A.click('#slist [data-st="t1"]');for(let j=0;j<3;j++){await A.fill(row(0,j)+' [data-f=kg]',kg);await A.fill(row(0,j)+' [data-f=reps]',String(reps[j]));await A.click(row(0,j)+' [data-a=ok]')}
      const n=await A.$$eval('#qList .qx',a=>a.length);await A.click('#qAdd');if(await A.locator('#xs .pk',{hasText:'Kabeldrag'}).count())await A.locator('#xs .pk',{hasText:'Kabeldrag'}).click();else{await A.click('#xs [data-x=new]');await A.fill('#neN','Kabeldrag: smal');await A.click('#xs [data-x=save]')}
      await A.fill(row(n,0)+' [data-f=kg]','22,5');await A.fill(row(n,0)+' [data-f=reps]','12');await A.click(row(n,0)+' [data-a=ok]');await A.click(row(4,0)+' [data-a=ok]');
      const k=sky.akt.length;await A.click('#qEnd');await A.click('#xs [data-x="rpe:6"]');await A.click('#xs [data-x=save]');await waitFor(()=>sky.akt.length>k);await settle(A)};
    await logg('60',[8,8,8]);await A.clock.fastForward(3600e3);await settle(A);await logg('62,5',[8,1,7]);
    const d0=sky.akt[0].description;ok(sky.akt.length===2&&/^Knebøy: 62,5 kg × 8, 1, 7\nPlanke: 45 s \(mål 3 × 45 s\)\nKabeldrag: smal: 22,5 kg × 12 \(mål 3 × 8\)\n\nNye rekorder: Knebøy 62,5 × 8\n\n5 sett/.test(d0),'to økter er logget og lastet opp på den første enheten',d0.replace(/\n+/g,' | '));

    /* noe annet som ligger der: fra klokka, en sykkeltur fra Tråkk og en tekst uten sett */
    legg({name:'Klokka',device_name:'Garmin',external_id:'77',description:'Knebøy: 200 kg × 5\n\n1 sett',start_date:'2026-12-20T10:00:00Z'});legg({name:'Tur',type:'VirtualRide',external_id:'trakk-1797760000001',description:'Knebøy: 200 kg × 5\n\n1 sett',start_date:'2026-12-20T11:00:00Z'});legg({name:'Uten sett',external_id:'trakk-1797760000002',description:'Søvn: 7',start_date:'2026-12-20T12:00:00Z'});
    const B=await dev(),ra=await rides(A),rb=await rides(B),kort=r=>r.map(x=>[x.id,x.name,x.rpe,x.nSets,x.vol,x.items.map(it=>[it.n,it.sets.map(s=>[s.kg,s.reps,s.secs,s.pr])])]);
    ok(/^2 styrkeøkter er hentet fra intervals.icu$/.test(await txt(B,'toast')),'den andre enheten henter øktene av seg selv, og sier fra',await txt(B,'toast'));
    ok(rb.length===2&&JSON.stringify(kort(ra))===JSON.stringify(kort(rb))&&rb[0].dur===1500&&rb[0].avgH===118,'med de samme settene, rekordene, RPE og volumet, og bare øktene fra Tråkk',JSON.stringify(kort(rb)[0]));
    ok(/oldest=2026-12-01/.test(sky.list[1]),'første gang hentes alt');
    const sa=await sist(A,'t1'),sb=await sist(B,'t1');ok(sa.join('|')===sb.join('|')&&/^Sist .+: 62,5 kg × 8, 1, 7 · Hold 62,5 kg$/.test(sb[0]),'«Sist» og forslaget er det samme på begge',sb[0]);
    ok(await stat(A)===await stat(B)&&/Kabeldrag: smal.*22,5|Kabeldrag: smal/.test(await stat(B)),'statistikken er den samme, også for en egen øvelse',await stat(B));
    await inn(B,'ferdig');ok(/^Hentet fra intervals.icu · Åpne$/.test(await txt(B,'upStat'))&&await B.locator('#bUp').isHidden()&&await B.locator('#bFit').isHidden()&&await B.isVisible('#bFix'),'en hentet økt kan ikke lastes opp en gang til',await txt(B,'upStat'));
    await igjen(B);await igjen(A);ok((await rides(B)).length===2&&(await rides(A)).length===2&&(await rides(A))[0].up.from===undefined,'ingen økter blir doble når det hentes på nytt');

    /* rette på den andre enheten */
    sky.akt.find(a=>a.description===d0).description=d0+'\n\nSøvn: 7. Tungt i dag';const t1=(await rides(A))[0].items.map(it=>it.sets.map(s=>s.t1)).join();
    await igjen(B);await inn(B,'ferdig');await B.click('#bFix');await B.setViewportSize({width:360,height:740});
    ok(await B.evaluate(()=>[...document.querySelectorAll('#xs .fxr *')].every(e=>e.getBoundingClientRect().right<=innerWidth-8))&&/sendes til intervals.icu/.test(await B.innerText('#xsB')),'rettearket får plass på en smal telefon');
    await B.fill('#xs [data-q="0:1:reps"]','');await B.click('#xs [data-x=save]');ok(await B.isVisible('#xs')&&await txt(B,'toast')==='Skriv inn antall reps','et tomt felt lagres ikke',await txt(B,'toast'));
    await B.fill('#xs [data-q="0:1:reps"]','9');await B.click('#xs [data-x="n:2"]');await B.click('#xs [data-x="rpe:8"]');await B.click('#xs [data-x=save]');await settle(B);await waitFor(()=>sky.put.some(x=>x[1].kg_lifted));await settle(B);
    const a0=sky.akt.find(a=>/62,5/.test(a.description||'')),dB=a0.description;
    ok(/^Knebøy: 62,5 kg × 8, 9, 7 \(mål 3 × 8\)\nPlanke: 45 s \(mål 3 × 45 s\)\nKabeldrag: smal: 22,5 kg × 12, 12 \(mål 3 × 8\)\n\nNye rekorder: Knebøy 62,5 × 8, Knebøy 62,5 × 9\n\n6 sett · 2.040 kg · RPE 8\n\nSøvn: 7\. Tungt i dag$/.test(dB)&&a0.icu_rpe===8&&a0.kg_lifted===2040,'rettelsen skrives på intervals.icu, og det du har skrevet der selv, blir stående',dB.replace(/\n+/g,' | '));
    ok(/^Hentet fra/.test(await txt(B,'upStat'))&&/8, 9, 7/.test(await B.innerText('#doneLaps')),'og vises i oppsummeringen');
    await A.clock.fastForward(61000);const n0=sky.list.length;await A.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await waitFor(()=>sky.list.length>n0);await settle(A);await settle(A);
    const r2=(await rides(A))[0];ok(r2.items[0].sets.map(s=>s.reps).join()==='8,9,7'&&r2.items[0].sets[1].pr===1&&r2.rpe===8&&r2.nSets===6&&!r2.up.from&&r2.items.flatMap(it=>it.sets.map(s=>s.t1)).slice(0,5).join()===t1,'den første enheten får rettelsen når du kommer tilbake til den, og beholder klokkeslettene',JSON.stringify(r2.items[0].sets.map(s=>[s.reps,s.pr])));

    /* uten nett: rettelsen venter, og blir ikke skrevet over av det som står der */
    sky.syk=true;await inn(A,'ferdig');await A.click('#bFix');await A.fill('#fxN','Beinøkt');await A.fill('#xs [data-q="0:0:kg"]','65');await A.click('#xs [data-x=save]');await settle(A);
    ok(/ikke sendt til intervals.icu ennå/.test(await txt(A,'upStat')),'uten kontakt sier Tråkk at rettelsen venter',await txt(A,'upStat'));
    await igjen2(A);ok((await rides(A))[0].items[0].sets[0].kg===65,'og den står etter ny innlasting');
    sky.syk=false;await A.evaluate(()=>dispatchEvent(new Event('online')));await waitFor(()=>/^Knebøy: 65 kg × 8; 62,5 kg × 9, 7/.test(a0.description));await settle(A);await inn(A,'ferdig');
    ok(a0.name==='Beinøkt'&&!(await rides(A))[0].up.ed&&/^Lastet opp/.test(await txt(A,'upStat')),'når nettet er tilbake, blir den sendt',await txt(A,'upStat'));

    /* rettet på intervals.icu */
    a0.description=a0.description.replace('Planke: 45 s','Planke: 1:10');await igjen(B);const r3=(await rides(B))[0];ok(r3.name==='Beinøkt'&&r3.items[0].sets[0].kg===65&&r3.items[1].sets[0].secs===70,'en beskrivelse som er rettet på intervals.icu, gjelder også i Tråkk',r3.name+', '+r3.items[1].sets[0].secs+' s');

    /* sletting: på én enhet, og på intervals.icu */
    await inn(B,'ferdig');await B.locator('#hist .hrow').nth(1).click();await settle(B);await B.click('#bDel');const dt=await B.innerText('#sheet');await B.click('#shOk');await settle(B);await igjen(B);
    ok((await rides(B)).length===1&&(await rides(A)).length===2&&/bare fra denne enheten/.test(dt),'en økt du sletter på én enhet, kommer ikke tilbake dit, og blir på de andre');
    sky.akt=sky.akt.filter(a=>a!==a0);await igjen(B);await igjen(A);const ga=await rides(A);
    ok((await rides(B)).length===0&&ga.length===2&&ga[0].up.gone===1,'slettes økta på intervals.icu, blir den borte der den er hentet, og ligger igjen der den er logget');
    await inn(A,'ferdig');await A.locator('#hist .hrow').first().click();await settle(A);
    ok(/slettet på intervals.icu, og teller ikke/.test(await txt(A,'upStat'))&&!/62,5|65 /.test(await stat(A))&&/^Sist .+: 60 kg × 8, 8, 8/.test((await sist(A,'t1'))[0]),'og den teller ikke med i statistikken eller «Sist»',await txt(A,'upStat'));

    /* en økt fila har fått et annet navn på, og en henting som er treg mens du starter */
    const st='2026-12-29T09:00:00Z';legg({name:'Kjerne',external_id:'trakk-2026-12-29-1000.fit',description:'Planke: 50 s, 50 s, 50 s\nKnebøy: 30 s\nDead bug: 12, 12\n\n5 sett · RPE 3',start_date:st});
    let slipp;const vent=new Promise(r=>slipp=r);let traff=0;await B.context().route(/\/activities\?/,async r=>{traff++;await vent;await r.fallback()});
    await B.reload();await waitFor(()=>traff);await settle(B);await inn(B,'okter');await B.click('#slist [data-st="t2"]');const f0=await B.textContent('#qList .qsub');slipp();for(let k=0;k<20&&!/^Sist/.test(await B.textContent('#qList .qsub'));k++)await settle(B);
    ok(f0==='Første gang'&&/^Sist 29\. des: 50 s, 50 s, 50 s · Prøv 55 s$/.test(await B.textContent('#qList .qsub')),'starter du før øktene er hentet, rettes «Sist» når de kommer',f0+' → '+await B.textContent('#qList .qsub'));
    await B.click('#qEnd');await B.click('#xs [data-x=drop]');await settle(B);
    /* en linje Tråkk ikke kan bruke (knebøy på tid), blir stående når du retter resten */
    await inn(B,'ferdig');await B.click('#bFix');await B.fill('#xs [data-q="1:1:reps"]','15');await B.click('#xs [data-x=save]');await waitFor(()=>/12, 15/.test(sky.akt[0].description));await settle(B);
    ok(sky.akt[0].description==='Planke: 50 s, 50 s, 50 s\nDead bug: 12, 15 (mål 2 × 12)\nKnebøy: 30 s\n\n5 sett · RPE 3'&&(await rides(B))[0].items.length===2,'en linje Tråkk ikke kan bruke, blir ikke borte fra beskrivelsen',sky.akt[0].description.replace(/\n+/g,' | '));
    /* den samme økta limt inn som tekst */
    legg({name:'Kjerne',description:'Planke: 40 s\n\n1 sett',start_date:'2026-12-28T09:00:00Z'});await A.click('.tabs [data-t=ferdig]');await A.click('#bImp');await A.fill('#imT','28.12.2026 Kjerne\nPlanke: 40 s');await A.click('#xs [data-x=save]');await settle(A);const imp=(await rides(A)).filter(r=>r.imp).length;await igjen(A);
    const etter=(await rides(A)).filter(r=>r.items[0].sets[0].secs===40);ok(imp===1&&etter.length===1&&!etter[0].imp,'en økt du har limt inn som tekst før, blir ikke dobbel');
    /* nøkkelen fjernes */
    const egne=(await rides(A)).filter(r=>!r.up.from).length;for(const p of [A,B]){await inn(p,'innst');await p.fill('#sKey','');await p.dispatchEvent('#sKey','change');await settle(p)}
    const e1=await rides(A);ok((await rides(B)).length===0&&e1.length===egne&&egne===2,'fjerner du nøkkelen, forsvinner øktene som er hentet, og de du har logget selv, blir',e1.length+' igjen');
    ok(!A.errs.length&&!B.errs.length,'ingen feil i nettleserne',[...A.errs,...B.errs].join(' | '));
    await rundtur();
    async function igjen2(p){await p.reload();await settle(p);await settle(p)}
    /* 300 tilfeldige økter skrives som beskrivelse og leses tilbake på en enhet som ikke kjenner de egne øvelsene */
    async function rundtur(){
      const p=await open(browser,srv.url,{});
      const r=await p.evaluate(()=>{let n=7;const rnd=k=>{n=(n*1103515245+12345)%2147483648;return Math.floor(n/65536)%k},feil=[],sett={};let antall=0;
        const OV=[['Knebøy','w'],['Hofteløft','b',1],['Pull-ups med avlastning','b',0,1],['Planke','t'],['Sideplanke','t',1],['Pull-ups','b'],['Egen vekt: smal','w'],['Egen (ett bein)','b',1],['Egen 90°/90','t'],['Bæring, tung','t',0,0,1]];
        for(let i=0;i<300;i++){const items=[];
          for(const [n,k,sd,as,wt] of OV.filter(()=>rnd(3)===0)){const tung=k==='w'||wt,sets=Array.from({length:1+rnd(5)},()=>({kg:tung?(1+rnd(500))/4:as?-(1+rnd(12))*2.5:k==='b'&&rnd(4)===0&&!/^Egen/.test(n)?5:0,[k==='t'?'secs':'reps']:1+rnd(k==='t'?200:30),...(rnd(6)===0?{w:1}:{}),t1:1}));if(rnd(5)===0)sets[0].pr=1;if(sets[0].w)delete sets[0].pr;items.push({n,k,sd:!!sd,as:!!as,wt:!!wt,sets,...(rnd(9)===0?{note:'med belte'}:{})})}
          if(!items.length)continue;const r={items,nSets:items.reduce((a,it)=>a+it.sets.length,0),vol:rnd(9999),rpe:rnd(11)||null},d=strDesc(r),x=icuRows(d+'\n\nBeina: tunge\n3 sett igjen neste gang'),b={rows:x?x.rows:[],tapt:[]},s=x&&blkItems([b],[]).s[0];antall++;
          const kort=l=>JSON.stringify(l.map(it=>[it.n,it.k,it.sd,it.as,it.sets.map(s=>[s.kg,s.reps,s.secs,!!s.w])]));
          if(!s||kort(s.items)!==kort(items)||x.rpe!==r.rpe||x.rest.join('|')!=='Beina: tunge|3 sett igjen neste gang'||b.tapt.length)feil.push([d,s&&kort(s.items),kort(items)])}
        return {antall,feil:feil.length,f:feil[0]}});
      ok(r.antall>250&&!r.feil,'tilfeldige økter leses tilbake nøyaktig som de ble skrevet',r.antall+' økter, '+r.feil+' feil'+(r.f?' '+JSON.stringify(r.f):''));
    }
  }
});
