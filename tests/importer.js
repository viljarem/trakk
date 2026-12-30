// Import av tidligere styrkeøkter fra tekst, statistikk per øvelse og pull-ups med avlastning. Alle tallene er oppdiktet.
const fs=require('fs'),os=require('os'),path=require('path');const {dbGet}=require('./helpers');

module.exports=({open,ok,txt,settle,waitFor,decodeFit,saveDownload})=>({
  async import({browser,srv}){
    console.log('11. Import av styrkeøkter, statistikk og avlastning');
    const TEKST=['# Oppdiktede tall','Mal: Helkropp B','Knebøy: 2 × 5, pause 150 s','Pull-ups med avlastning: 2 x 6','Planke: 1 × 1:00','',
      '3.2.2023 Helkropp B','Knebøy: oppv. 40 kg x 8; 80 kg x 5, 5','Pull-ups med avlastning: −20 kg × 6, 5','Landmineroing: 35 kg × 12, 10','Hofteløft: 12, 11 per side','Planke: 0:50, 1:05','',
      '10.02.23 Helkropp B','Knebøy: 82,5 kg × 5, 4 (med belte)','pull-ups med avlastning: 15 kg * 6','Planke: 70 s','3 sett · 700 kg · RPE 8',
      '2023-02-17','Bench: +60 kg × 5'].join('\r\n');
    const posts=p=>p.icu.filter(x=>x.method!=='GET'&&!/\/(folders|workouts)\b/.test(x.url));   // malen i teksten lagres i biblioteket, øktene sendes ikke
    const p=await open(browser,srv.url,{settings:{key:'testkey'},icu:(i,q)=>q.method()==='GET'?{status:200,body:'[]'}:{status:201,body:JSON.stringify({id:'i7',activities:[{id:'i7'}]})}});
    const tx=async s=>(await p.textContent(s)).trim(),prev=async()=>(await p.innerText('#imP')).replace(/\s+/g,' ').trim(),rides=async()=>(await dbGet(p,'rides',null)).sort((a,b)=>a.start-b.start);
    const row=(i,j)=>`.qrow[data-i="${i}"][data-j="${j}"]`,vals=it=>it.sets.map(s=>[s.kg,s.reps??s.secs]);
    const paste=async t=>{await p.click('.tabs [data-t=ferdig]');await p.click('#bImp');await p.fill('#imT',t)},save=async()=>{await p.click('#xs [data-x=save]');await settle(p)};
    await p.click('#home [data-s=str]');await p.click('.tabs [data-t=stat]');
    ok(/Når du har lagret en styrkeøkt/.test(await txt(p,'stNote'))&&!(await p.$('#stats button')),'statistikken er tom før første økt');

    /* fil med BOM og Windows-linjeskift */
    const file=path.join(os.tmpdir(),'trakk-import-'+process.pid+'.txt');fs.writeFileSync(file,'\ufeff'+TEKST);
    await p.click('.tabs [data-t=ferdig]');await p.click('#bImp');
    ok(await p.isDisabled('#xs [data-x=save]'),'uten tekst er det ingenting å legge inn');
    await p.setInputFiles('#fImp',file);await settle(p);fs.unlinkSync(file);
    ok(await prev()==='3 økter fra 3. feb. 2023 til 17. feb. 2023, 16 sett Mal: Helkropp B, 3 øvelser Nye øvelser: Landmineroing, Hofteløft','forhåndsvisningen sier hva som blir lagt inn',await prev());
    ok((await rides()).length===0,'ingenting lagres før du trykker Legg inn');
    await save();
    let r=await rides();
    ok(r.length===3&&r.every(x=>x.sport==='str'&&x.imp&&new Date(x.start).getHours()===12)&&r.map(x=>x.name).join()==='Helkropp B,Helkropp B,Styrkeøkt','øktene er lagret med dato og navn',r.map(x=>x.name).join());
    const it=(k,n)=>r[k].items.find(x=>x.n===n);
    ok(JSON.stringify(vals(it(0,'Knebøy')))==='[[40,8],[80,5],[80,5]]'&&it(0,'Knebøy').sets[0].w===1&&!it(0,'Knebøy').sets[1].w&&it(1,'Knebøy').sets[0].kg===82.5&&it(1,'Knebøy').note==='med belte','vekt, reps, oppvarming og merknad',JSON.stringify(vals(it(0,'Knebøy'))));
    ok(JSON.stringify(vals(it(0,'Pull-ups med avlastning')))==='[[-20,6],[-20,5]]'&&JSON.stringify(vals(it(1,'Pull-ups med avlastning')))==='[[-15,6]]','avlastning lagres med minus, også når fortegnet mangler',JSON.stringify(vals(it(1,'Pull-ups med avlastning'))));
    ok(JSON.stringify(vals(it(0,'Planke')))==='[[0,50],[0,65]]'&&vals(it(1,'Planke'))[0][1]===70&&r[1].rpe===8&&r[2].items[0].ex==='bench','tid, RPE og andre navn på øvelsene',JSON.stringify(vals(it(0,'Planke'))));
    ok(it(0,'Landmineroing').k==='w'&&it(0,'Hofteløft').k==='b'&&it(0,'Hofteløft').sd===true,'nye øvelser får type etter hvordan de er skrevet');
    ok(r[0].vol===40*8+80*10+35*22,'avlastning trekkes ikke fra volumet',r[0].vol);

    /* statistikk */
    ok(await p.evaluate(()=>document.getElementById('p-stat').classList.contains('act'))&&await txt(p,'toast')==='3 økter er lagt inn','statistikken åpnes når øktene er lagt inn',await txt(p,'toast'));
    const st=async n=>(await p.innerText('#stats button:has-text("'+n+'")')).replace(/\s+/g,' ').trim();
    ok(await st('Knebøy')==='Knebøy 2 økter · sist 10. feb. 2023 96,5 kg'&&await st('Planke')==='Planke 2 økter · sist 10. feb. 2023 1:10'&&/ 7\d kg$/.test(await st('Pull-ups')),'beste resultat per øvelse, uten oppvarming. Avlastning regnes mot kroppsvekten',[await st('Knebøy'),await st('Planke'),await st('Pull-ups')].join(' | '));
    await p.click('#stats button:has-text("Knebøy")');
    ok(await tx('#xsT')==='Knebøy'&&(await p.$$('#hSvg circle')).length===2&&/82,5 kg × 5, 4 \(med belte\)/.test(await p.innerText('#xsB'))&&/oppv\. 40 kg × 8; 80 kg × 5, 5/.test(await p.innerText('#xsB')),'et trykk viser graf og alle gangene',(await p.innerText('#xsB')).replace(/\s+/g,' '));
    await p.click('#xs [data-x=close]');

    /* historikk: år, ingen klokkeslett, ingen opplasting */
    await p.click('.tabs [data-t=ferdig]');await p.click('#hist .hrow:last-child');await settle(p);
    ok(await txt(p,'doneInfo')==='fredag 3. februar 2023'&&(await p.innerText('#hist .hrow:last-child .d'))==='3. feb. 2023'&&!/Tid|puls/i.test(await p.innerText('#doneGrid')),'gamle økter vises med år og uten oppdiktet klokkeslett',await txt(p,'doneInfo'));
    ok(!(await p.isVisible('#bUp'))&&!(await p.isVisible('#bFit'))&&/lastes ikke opp/.test(await txt(p,'upStat')),'importerte økter kan ikke lastes opp',await txt(p,'upStat'));
    await p.evaluate(()=>dispatchEvent(new Event('online')));await settle(p);
    ok(!posts(p).length,'og øktene sendes ikke til intervals.icu');

    /* linjer som ikke er forstått */
    await paste('Knebøy: 50 kg × 8\n31.2.2024 Feil dato\nKnebøy: 50 kg × 8\n1.1.2999 Fram i tid\nKnebøy: 50 kg × 8\n5.5.2023 Test\nMarkløft 50 kg × 8\nMarkløft: åtte\nMarkløft: 1:20\nMarkløft: -50 kg × 8\nMarkløft: 60 kg × 8\n6.5.2023 Tom');
    const w=(await p.$$eval('#imP .w',a=>a.map(x=>x.textContent)));
    ok(/^1 økt 5\. mai 2023, 1 sett/.test(await prev())&&w.length===7&&/^Linje 1 .+mangler en linje med dato/.test(w[0])&&/^Linje 2 .+datoen finnes ikke/.test(w[1])&&/^Linje 4 .+fram i tid/.test(w[2])&&/^Linje 7 .+kolon/.test(w[3])&&/^Linje 8 .+forstår ikke/.test(w[4])&&/^Linje 9 .+reps, ikke tid/.test(w[5])&&/^Og 2 linjer til/.test(w[6]),'linjer som ikke er forstått, vises med linjenummer',w.map(x=>x.slice(0,60)).join(' | '));
    await p.fill('#imT','4.4.2023 <img src=x onerror=window.__x=1>\n<b>Ny</b>: 10 kg × 5');
    ok(/<b>Ny<\/b>/.test(await p.innerText('#imP'))&&!(await p.$('#imP img')),'teksten vises som tekst, ikke som HTML');
    await p.click('#xs [data-x=close]');ok(/^Forkaste/.test((await p.innerText('#sheet')).trim())&&await p.isVisible('#xs'),'limt inn tekst forkastes ikke uten at du blir spurt');await p.click('#shNo');

    /* rettet tekst: erstatter i stedet for å legge til på nytt */
    await paste('Mal: helkropp b\nKnebøy: 3 × 5\n\n3.2.2023 Helkropp B\nKnebøy: 85 kg × 5\n\n3.2.2023 Kveldsøkt\nPlanke: 1:00');
    ok(/2 økter 3\. feb\. 2023, 2 sett\. 1 ligger der fra før og blir erstattet/.test(await prev())&&/Den du har fra før, blir erstattet/.test(await prev()),'forhåndsvisningen sier hva som erstattes',await prev());
    await save();r=await rides();
    ok(r.length===4&&vals(r[0].items[0])[0][0]===85&&r[1].name==='Kveldsøkt'&&(await p.$$('#slist [data-st]')).length===5,'samme dag og navn erstattes, en annen økt samme dag legges til',r.map(x=>x.name).join());

    /* ny økt fra malen, med avlastning */
    const d=new Date(Date.now()-3*864e5),dag=d.getDate()+'.'+(d.getMonth()+1)+'.'+d.getFullYear();
    await paste('Mal: Avlastet\nKnebøy: 1 × 5\nPull-ups med avlastning: 2 × 6\nMarkløft: 1 × 8\n\n1.3.2023 Avlastet\nMarkløft: 142,5 kg × 12\n\n'+dag+' Avlastet\nKnebøy: 80 kg × 5\nPull-ups med avlastning: −20 kg × 6, 6');await save();
    await p.click('.tabs [data-t=okter]');await p.click('#slist .card:has-text("Avlastet") [data-st]');
    ok(/Prøv 82,5 kg/.test(await tx('.qx[data-i="0"] .qsub'))&&/−20 kg × 6, 6 · Prøv mindre avlastning/.test(await tx('.qx[data-i="1"] .qsub')),'ny økt foreslår mer vekt, eller mindre avlastning',await tx('.qx[data-i="1"] .qsub'));
    ok(await tx('.qx[data-i="2"] .qsub')==='Sist 1. mars 2023: 142,5 kg × 12 · Prøv 140 kg'&&await p.getAttribute(row(2,0)+' [data-f=kg]','placeholder')==='140','er det over åtte uker siden sist, begynner du ti prosent lettere, regnet om til antall reps nå',await tx('.qx[data-i="2"] .qsub'));
    ok(await tx('.qx[data-i="1"] .hd span:nth-child(3)')==='−kg'&&await p.getAttribute(row(1,0)+' [data-f=kg]','placeholder')==='20'&&await tx(row(1,0)+' .qp')==='−20 × 6','avlastningen skrives uten fortegn');
    const cut=[];for(const w of [360,375,390]){await p.setViewportSize({width:w,height:740});cut.push(...await p.$$eval('.qrow:not(.hd) .qp',a=>a.filter(e=>e.scrollWidth>e.clientWidth).map(e=>innerWidth+': '+e.textContent)))}
    await p.setViewportSize({width:1280,height:900});ok(!cut.length,'forrige sett får plass på vanlige telefoner',cut.join(' | '));
    await p.fill(row(1,0)+' [data-f=kg]','12,5');await p.fill(row(1,0)+' [data-f=reps]','3');await p.click(row(1,0)+' [data-a=ok]');
    ok(await tx(row(1,0)+' .prb')==='PR'&&await p.inputValue(row(1,0)+' [data-f=kg]')==='12,5'&&/−12,5 × 3/.test(await txt(p,'toast')),'mindre avlastning enn noen gang er rekord',await txt(p,'toast'));
    await p.fill(row(1,1)+' [data-f=kg]','-20');await p.click(row(1,1)+' [data-a=ok]');
    ok(!(await p.$(row(1,1)+' .prb'))&&/^0\s*kg$/.test(await txt(p,'qVol')),'mer avlastning med like mange reps er ikke rekord, og volumet er 0',await txt(p,'qVol'));
    await p.click(row(0,0)+' [data-a=ok]');await p.click('#qEnd');await p.click('[data-x=save]');await settle(p);await waitFor(()=>posts(p).length>0);
    const desc=posts(p).length?new URL(posts(p)[0].url).searchParams.get('description'):'';
    ok(posts(p).length===1&&/Pull-ups med avlastning: −12,5 kg × 3; −20 kg × 6/.test(desc),'bare den nye økta lastes opp, med avlastningen i beskrivelsen',desc.replace(/\n+/g,' | '));
    const act=(await decodeFit((await saveDownload(p,'#bFit')).file)).messages.setMesgs.filter(s=>s.setType==='active');
    ok(act.length===3&&act.filter(s=>[].concat(s.category)[0]==='pullUp').every(s=>!s.weight)&&act.some(s=>s.weight===82.5),'avlastning blir ikke til vekt i FIT-fila',JSON.stringify(act.map(s=>[[].concat(s.category)[0],s.weight??null,s.repetitions])));

    /* beskrivelsen Tråkk skriver, kan importeres igjen */
    await paste('7.7.2023 Fra beskrivelsen\n'+desc);
    ok(!(await p.$('#imP .w'))&&/^1 økt 7\. juli 2023, 3 sett/.test(await prev()),'beskrivelsen fra intervals.icu kan limes inn med dato over',await prev());
    await save();r=await rides();
    const a=r.find(x=>x.name==='Fra beskrivelsen'),o=r.find(x=>x.name==='Avlastet'&&!x.imp);
    ok(a&&o&&JSON.stringify(a.items.map(x=>[x.ex,vals(x)]))===JSON.stringify(o.items.map(x=>[x.ex,vals(x)])),'og gir de samme settene',JSON.stringify(a.items.map(x=>[x.ex,vals(x)])));

    /* fjern alt som er importert */
    await p.click('.tabs [data-t=ferdig]');await p.click('#bImp');const n=await tx('#xs [data-x=drop]');await p.click('#xs [data-x=drop]');
    ok((await rides()).length===8&&await p.isVisible('#xs'),'fjerning må bekreftes',n);
    await p.click('#xs [data-x=drop]');await settle(p);r=await rides();
    ok(n==='Fjern 7 importerte økter'&&r.length===1&&!r[0].imp&&(await p.$$('#hist .hrow')).length===1&&await txt(p,'toast')==='7 importerte økter er fjernet','importerte økter kan fjernes samlet, og den ekte økta blir igjen',await txt(p,'toast'));

    /* smal telefon, og tilbake til sykkel */
    await p.click('.tabs [data-t=stat]');await p.setViewportSize({width:320,height:640});
    ok(await p.evaluate(()=>{const t=document.querySelector('.tabs').getBoundingClientRect();return t.left>=0&&t.right<=innerWidth&&document.documentElement.scrollWidth<=innerWidth}),'fanene får plass på en smal telefon');
    await p.setViewportSize({width:1280,height:900});await p.click('#bHome');await p.click('#home [data-s=bike]');
    ok(!(await p.isVisible('.tabs [data-t=stat]'))&&!(await p.isVisible('#p-stat'))&&await p.isVisible('#wlist'),'statistikk og import hører til styrke');
    ok(!(await p.evaluate(()=>window.__x))&&!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));
  },
});
