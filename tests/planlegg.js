// Planlegg: kalenderen, øktbyggeren, arkene, planer, bibliotek, soner og sending. Alt går mot et liksom-intervals.icu (icu.js) med oppdiktede økter.
const icu=require('./icu');const {mockDevices,dbGet}=require('./helpers');
const TODAY='2027-01-13';                                 // en onsdag

module.exports=({ok})=>{
  /* åpner appen med fast dato. Alt som sendes til intervals.icu, havner i s.log */
  async function start(browser,url,o={}){
    const c=await browser.newContext({viewport:o.vp||{width:1280,height:900},locale:'nb-NO',timezoneId:'Europe/Oslo',...(o.touch?{hasTouch:true,isMobile:true}:{})}),p=await c.newPage(),s=o.s||icu.make(TODAY);
    p.errs=[];p.files=[];p.setDefaultTimeout(8000);p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text()))p.errs.push(m.text())});
    p.on('request',r=>{const m=r.url().match(/\/(plan\/[^?]+)\?v=(\w+)/);if(m&&m[1]!=='plan/tyme.js')p.files.push(m[1])});   // tyme.js hører til tersklene og hentes med dem
    await p.clock.install({time:new Date(TODAY+'T09:00:00+01:00')});await icu.mount(p,s);await p.addInitScript(mockDevices);
    await p.addInitScript(k=>{if(sessionStorage.getItem('t'))return;sessionStorage.setItem('t','1');localStorage.setItem('trakk.settings',JSON.stringify({v:1,key:k,ath:'0',ftp:250,tPace:270,rFtp:280,lthr:170}))},o.key===false?'':'testnokkel');
    await p.goto(url);const w=ms=>p.waitForTimeout(ms),h={c,p,s,w};
    h.open=async()=>{await p.click('#bPlan');await p.waitForSelector('#plB .bars');if(o.key!==false)await p.waitForSelector('#plB .ev');await w(150)};
    h.plus=async d=>{await p.locator('[data-a="plus:'+d+'"]').first().click();await p.waitForSelector('#xs .adg')};
    h.x=async a=>{await p.locator('#xs [data-x="'+a+'"]').first().click();await w(60)};
    h.a=async a=>{await p.locator('#plan [data-a="'+a+'"]').first().click();await w(60)};
    h.ny=async(d,sp,q)=>{await h.plus(d);await h.x('w:'+sp);await p.waitForSelector('#plan .ob');if(q){await p.fill('#obQ',q);await h.a('quick')}};
    h.save=()=>h.a('save');
    h.ev=(d,n)=>p.locator('[data-d="'+d+'"] .ev').filter({hasText:n}).first();
    h.names=d=>p.$$eval('[data-d="'+d+'"] .ev .et b',l=>l.map(x=>x.textContent));
    h.se=async(d,n)=>{await h.ev(d,n).click();await p.waitForSelector('#xs:not([hidden])');await w(60)};
    h.draft=()=>dbGet(p,'kv','planD');
    h.count=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('trakk.planN')||'0'));
    h.toast=async()=>(await p.textContent('#toast')).trim();
    h.fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
    /* trykker midt på en muskel, der den faktisk er tegnet */
    h.muscle=async(root,mu)=>{const q=await p.waitForFunction(([r,m])=>{for(const e of document.querySelectorAll(r+' [data-mu="'+m+'"]')){const b=e.getBoundingClientRect();for(let y=b.top+2;y<b.bottom;y+=4)for(let x=b.left+2;x<b.right;x+=4)if(document.elementFromPoint(x,y)===e)return {x,y}}return null},[root,mu]);const {x,y}=await q.jsonValue();await p.mouse.click(x,y)};
    h.close=async()=>{for(let i=0;i<4&&await p.isVisible('#xs');i++){await p.click('#xs [data-x="close"]');await w(60)}};
    h.sent=()=>p.waitForSelector('#xs .sent h4:not(:text("Sender"))');
    h.srv=(d,n)=>s.ev.find(e=>e.start_date_local.slice(0,10)===d&&e.name===n);
    if(o.open!==false)await h.open();
    return h;
  }
  const J=JSON.stringify;

  return {
  ...require('./ape')({ok,start}),
  ...require('./claude')({ok,start}),
  ...require('./planer')({ok,start}),
  ...require('./malplan')({ok,start}),
  ...require('./gang')({ok,start}),
  ...require('./kryss').plan({ok,start}),
  ...require('./ettersyn').plan({ok,start}),
  async planlegg({browser,srv}){
    console.log('15. Planlegg: kalender og enkeltøkter');
    const h=await start(browser,srv.url,{open:false}),{p,s,w}=h;await w(250);
    ok((await p.$$('#home .hc')).length===4&&!p.files.length,'planleggeren hentes ikke før den åpnes',p.files.join(' '));
    await h.open();
    ok(p.files.length===15&&await p.isVisible('#plan')&&!(await p.isVisible('#home')),'alle filene lastes når «Planlegg» åpnes',p.files.length+' filer');
    ok((await p.$$('.cgw')).length===4&&J(await h.names('2027-01-13'))==='["Rolig 45 min","Styrke bein"]'&&(await p.$$('.cd.today')).length===1,'fire uker vises, med øktene fra intervals.icu',J(await h.names('2027-01-13')));
    const sum=(await p.innerText('.cgw:nth-child(2) .cs')).replace(/\s+/g,' ');
    ok(/7 t 38/.test(sum)&&/1 t 43 gjort/.test(sum)&&/Svøm 35 min \/ 1 t 13/.test(sum),'uka viser planlagt og gjort per idrett',sum);
    ok((await p.$$('[data-d="2027-01-11"] .dk')).length===1&&(await p.$$('[data-d="2027-01-13"] .dk')).length===0,'økter som er gjennomført, er haket av');

    // en ny økt fra én linje tekst
    await h.ny('2027-01-15','ride','15 min I1, 4 x 8 min I3 p 2 min, 10 min I1');
    ok(await p.inputValue('.obn input')==='4 × 8 min I3'&&/1 t 5 min/.test(await p.innerText('.sums'))&&/moderat/.test(await p.innerText('.sums')),'«Skriv økta kjapt» gir steg, navn, tid og merke',(await p.innerText('.sums')).replace(/\s+/g,' '));
    ok((await p.$$('.stl .st')).length===3&&(await p.$$('.gr polygon')).length===10,'stegene vises som liste og graf');
    await h.a('sel:1');await h.a('inc:n:1');await h.a('z:1.0:4');
    ok(await p.inputValue('.obn input')==='5 × 8 min I4'&&/hard/.test(await p.innerText('.sums')),'antall og sone endres med ett trykk, og navn og merke følger med',await p.inputValue('.obn input'));
    await p.fill('[data-f="len:1.0"]','6:30');await p.keyboard.press('Tab');await w(80);
    ok(await p.inputValue('.obn input')==='5 × 6 min 30 s I4'&&/1 t 5 min|1 t 7 min|1 t 8 min/.test(await p.innerText('.sums')),'lengden kan skrives rett inn',await p.inputValue('.obn input'));
    for(let i=0;i<3;i++)await h.a('undo');
    ok(await p.inputValue('.obn input')==='4 × 8 min I3','angre går ett steg tilbake om gangen',await p.inputValue('.obn input'));
    // dra i grafen
    await p.locator('.gr polygon').nth(1).click();await w(80);
    const drag=async(sel,dx,dy)=>{const b=await p.locator(sel).first().boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx/2,y+dy/2,{steps:3});await p.mouse.move(x+dx,y+dy,{steps:3});await p.mouse.up();await w(80)};
    if(await p.isHidden('.gx')){await p.locator('.gr polygon').nth(1).click();await w(80)}
    await drag('.gx',40,0);const len=await p.inputValue('[data-f="len:1.0"]');await drag('.gy',0,-25);const aim=await p.inputValue('[data-f="a:1.0"]');
    ok(+len.split(':')[0]>8&&+aim>88,'dra i blokka endrer lengde og innsats',len+' · '+aim+' %');
    await h.a('undo');await h.a('undo');
    ok(await p.inputValue('[data-f="len:1.0"]')==='8:00'&&await p.inputValue('[data-f="a:1.0"]')==='88','og kan angres');
    await p.fill('[data-f="note"]','Jevn tråkkfrekvens');await p.check('[data-f="indoor"]');await h.save();
    ok(J(await h.names('2027-01-15'))==='["4 × 8 min I3"]'&&await h.count()===1,'økta ligger i kalenderen, og er merket som ikke sendt',J(await h.names('2027-01-15')));
    let e=Object.values((await h.draft()).add)[0];
    ok(e.desc==='Jevn tråkkfrekvens\n\nWarmup\n- 15m 55-61%\n\n4x\n- 8m 88-96%\n- 2m 45-60% intensity=rest\n\nCooldown\n- 10m 55-61%'&&e.indoor&&e.tags.join()==='moderat'&&e.sec===3900,'teksten til intervals.icu er riktig skrevet',J(e.desc));
    // samme økt på nytt: ingenting endres uten at du endrer noe
    await h.se('2027-01-14','10 × 100 m I3');await h.x('edit');await h.save();
    ok(await h.count()===1,'åpne og lukke en økt endrer ikke noe');
    // tekst som Tråkk ikke forstår, blir stående
    s.ev.find(q=>q.name==='Husk ny kjede');
    await h.se('2027-01-13','Rolig 45 min');await h.x('edit');await h.a('astext');await p.fill('[data-f="text"]','Ta med lykt\n\n- 45m 65-73% Pace\n\nNoe helt annet: 3 runder rundt vannet');await w(80);await h.save();
    e=Object.values((await h.draft()).mod)[0];
    ok(e&&/^Ta med lykt/.test(e.desc)&&/Noe helt annet: 3 runder rundt vannet$/.test(e.desc)&&!('name' in e),'redigering som tekst beholder alt som står der',J(e));

    // en svømmeøkt med «Hoveddel» i teksten: dra-håndtaket flytter raden du tar i
    await h.se('2027-01-21','10 × 100 m I3');await h.x('edit');
    const order=()=>p.$$eval('.stl .st b',l=>l.map(x=>x.textContent).join(' | ')),o0=await order(),gb=await p.locator('.stl .st:not(.lbl) .grip').nth(1).boundingBox(),top=await p.locator('.stl .st').first().boundingBox();
    await p.mouse.move(gb.x+10,gb.y+15);await p.mouse.down();await p.mouse.move(gb.x+10,gb.y-10,{steps:3});await p.mouse.move(gb.x+10,top.y+4,{steps:6});await p.mouse.up();await w(80);const o1=await order();await h.a('undo');
    ok(o0==='400 m innsvømming | 10 × 100 m | 200 m utsvømming'&&o1==='10 × 100 m | 400 m innsvømming | 200 m utsvømming'&&await order()===o0,'rader dras til ny plass, og det kan angres',o1);
    await h.a('cancel');await w(60);ok(await p.isHidden('#sheet'),'og Avbryt spør ikke når alt er som før');

    // svøm: farten kommer med når CSS er lagt inn
    await h.ny('2027-01-15','swim','400 m rolig, 10 x 100 m I3 p 20 s, 200 m rolig');
    ok(/Legg inn CSS/.test(await p.innerText('.obm'))&&/1600 m/.test(await p.innerText('.sums')),'svømmeøkt uten CSS sier fra');
    await h.a('pool:50');await h.save();
    await h.a('tab:soner');await p.fill('[data-f="z:css"]','1:50');await p.keyboard.press('Tab');await w(80);await h.a('tab:kal');
    await h.ny('2027-01-22','swim','300 m rolig, 6 x 50 m I5 p 30 s');await h.save();
    const sw=Object.values((await h.draft()).add).filter(q=>q.type==='Swim');
    ok(/^Pool length: 50m\n/.test(sw[0].desc)&&!/Fart/.test(sw[0].desc)&&/^Pool length: 50m\n/.test(sw[1].desc)&&/- Fart 1\.\d\d-1\.\d\d per 100 50mtr \d+-\d+% Pace/.test(sw[1].desc),'bassenget huskes, og farten står i steget når CSS er kjent',J(sw[1].desc));

    // styrke: trykk på en muskel og velg øvelse
    await h.ny('2027-01-14','str');await h.a('exadd');
    const mu=await p.evaluate(()=>{const X=TraakkPlanDel.C.exAll(),F=TraakkFigur,n={};for(const e of X)for(const k of F.of(e).d)n[k]=(n[k]||0)+1;return {n:X.length,none:X.filter(e=>!F.of(e).d.length).map(e=>e.n),odd:X.flatMap(e=>[...F.of(e).d,...F.of(e).h]).filter(k=>!F.MUS[k]),few:Object.keys(F.MUS).filter(k=>!(n[k]>=2)),lost:Object.keys(F.EX).filter(k=>!X.some(e=>e.id===k))}});
    ok(mu.n>80&&!mu.none.length&&!mu.odd.length&&!mu.few.length&&!mu.lost.length,'alle øvelsene har muskler, og alle musklene på figuren har minst to øvelser',J(mu));
    const all=(await p.$$('#xs .pk')).length;await h.muscle('#xs','rygg');await w(120);const back=(await p.$$('#xs .pk')).length;
    ok(all>60&&back>4&&back<all/3,'trykk på ryggen gir bare ryggøvelser',back+' av '+all);
    await p.locator('#xs .pk',{hasText:'Pull-ups'}).first().click();await w(150);
    await p.fill('[data-f="x:0:sets"]','4');await p.keyboard.press('Tab');await p.fill('[data-f="x:0:v"]','6');await p.keyboard.press('Tab');await w(80);
    ok(!/Ikke trent direkte: rygg/.test(await p.innerText('.obf'))&&/Ikke trent direkte: bryst/.test(await p.innerText('.obf')),'figuren viser hva som er trent, og hva som mangler',(await p.innerText('.obf .hint')));
    await h.save();e=Object.values((await h.draft()).add).find(q=>q.type==='WeightTraining');
    ok(e&&/^- Pull-ups 4x6/.test(e.desc)&&e.sec>300,'styrkeøkta skrives som tekst Tråkk leser igjen',e&&e.desc);

    // arket for en økt
    await h.se('2027-01-12','5 × 5 min I4');
    ok(/Planlagt\s+Gjort/.test(await p.innerText('#xs .pd'))&&/1 t 8 min/.test(await p.innerText('#xs .pd')),'gjennomført økt viser planlagt mot gjort');
    await h.close();await w(60);
    await h.se('2027-01-16','Langtur');await h.x('move');await h.x('d:2027-01-23');
    ok((await h.names('2027-01-16')).length===0&&(await h.names('2027-01-23')).length===2,'«Flytt til …» flytter økta');
    await h.se('2027-01-24','Langtur');await h.x('copy');await h.x('d:2027-01-22');
    ok((await h.names('2027-01-24')).length===1&&(await h.names('2027-01-22')).length===2,'«Kopier til …» lager en ny');
    await h.se('2027-01-20','Rolig 45 min');await h.x('del');const gone=(await h.names('2027-01-20')).length;await p.keyboard.press('Control+z');await w(80);
    ok(gone===1&&(await h.names('2027-01-20')).length===2,'en fjernet økt kan angres med tastaturet');

    // brick: to økter som flyttes sammen
    await h.plus('2027-01-15');await h.x('brick');await p.fill('#xs [data-f="run"]','25 min I2');await h.x('ok');await w(60);
    await h.se('2027-01-15','Brick: løp 25 min');await h.x('move');await h.x('d:2027-01-29');
    ok(J(await h.names('2027-01-29'))==='["Rolig 1 t","Brick: løp 25 min"]','sykkel og løp i en brick flyttes sammen',J(await h.names('2027-01-29')));
    /* også når dagen endres i byggeren */
    await h.se('2027-01-29','Brick: løp 25 min');await h.x('edit');await p.fill('[data-f="date"]','2027-01-30');await p.keyboard.press('Tab');await w(60);await h.save();await w(80);
    const n30=await h.names('2027-01-30');
    ok(n30.includes('Rolig 1 t')&&n30.includes('Brick: løp 25 min')&&!(await h.names('2027-01-29')).length&&/«Rolig 1 t» er flyttet med/.test(await h.toast()),'og når dagen endres i byggeren, følger den andre halvdelen med',J(await h.names('2027-01-30'))+' / '+J(await h.names('2027-01-29'))+' / '+await h.toast());
    await h.se('2027-01-30','Brick: løp 25 min');await h.x('move');await h.x('d:2027-01-29');await w(60);
    await p.evaluate(()=>scrollTo(0,0));await w(60);

    // dra med musa
    const b1=await h.ev('2027-01-18','Rolig svøm').boundingBox(),b2=await p.locator('[data-d="2027-01-19"]').boundingBox();
    await p.mouse.move(b1.x+30,b1.y+12);await p.mouse.down();await p.mouse.move(b1.x+50,b1.y+25,{steps:3});await p.mouse.move(b2.x+60,b2.y+100,{steps:5});await p.mouse.up();await w(120);
    ok((await h.names('2027-01-19')).includes('Rolig svøm')&&!(await p.isVisible('#xs')),'økter kan dras til en annen dag');
    // varsler
    await h.ny('2027-01-20','ride','15 min I1, 5 x 4 min I5 p 3 min, 10 min I1');await h.save();
    ok(/To harde dager på rad/.test(await p.innerText('[data-d="2027-01-20"]')),'to harde dager på rad gir et varsel');

    // hviledag og ferie
    await h.plus('2027-01-26');await h.x('rest');const mv=(await p.innerText('#xs .mvl')).replace(/\s+/g,' ');await h.x('ok');
    ok(/5 × 5 min I4 ti 26\.1\. → on 27\.1\./.test(mv)&&(await h.names('2027-01-26')).length===0,'hviledag viser hva som flyttes, og flytter det',mv);
    const race0=await p.evaluate(()=>[...document.querySelectorAll('.bars button')].findIndex(x=>x.querySelector('b')));
    await h.plus('2027-02-01');await h.x('off');await h.x('how:push');const ft=await p.innerText('#xs .hint');await h.x('ok');
    ok(/\d+ økter skyves 1 uke\. \d+ økter tas ut fordi konkurransen står fast\. Øktene fra \S+ \d+\.\d+\. står som de er, så nedtrappingen holder\./.test(ft)&&(await h.names('2027-02-03')).join()==='Ferie'&&await p.evaluate(()=>[...document.querySelectorAll('.bars button')].findIndex(x=>x.querySelector('b')))===race0,'ferie skyver resten, men konkurransen står',ft);

    // konkurranse med mål, bytter og ernæring
    await h.plus('2027-01-30');await h.x('race');await p.fill('#xs [data-f="name"]','Vårsprinten');await p.selectOption('#xs [data-f="goal"]','oly');await w(60);
    await p.fill('#xs [data-f="g:1"]','36');await p.keyboard.press('Tab');await w(80);await p.fill('#xs [data-f="t:0"]','2:30');await p.keyboard.press('Tab');await w(80);
    const leg=(await p.innerText('#xs .legs')).replace(/\s+/g,' ');await h.x('carbs:1');await h.x('ok');
    e=Object.values((await h.draft()).add).find(q=>q.name==='Vårsprinten');
    ok(/1:06:40/.test(leg)&&e&&e.cat==='RACE_A'&&/T1 · 2:30/.test(e.desc)&&/Sykkel 40 km · 36 km\/t · 1:06:40/.test(e.desc)&&/Ernæring · 65 g karbohydrat/.test(e.desc)&&/gels? ved .+ fra start/.test(e.desc),'konkurransen får splitter, bytter og ernæring',e&&e.desc.replace(/\n+/g,' | '));
    await h.se('2027-01-30','Vårsprinten');const rs=await p.innerText('#xsB');await h.x('edit');
    ok(/Målgang/.test(rs)&&await p.inputValue('#xs [data-f="g:1"]')==='36'&&await p.inputValue('#xs [data-f="t:0"]')==='2:30','og leses likt inn igjen');
    await h.close();await w(60);

    // det som ligger på intervals.icu fra før, endres ikke mer enn du ber om
    await h.a('go:2027-02-15');const wk=await p.$$eval('.cgw:nth-child(2) .cs .ev b',l=>l.map(x=>x.textContent));
    await p.locator('.cgw:nth-child(2) .cs .ev',{hasText:'Mål'}).click();await w(60);const fixed=!(await p.$('#xs [data-x="edit"]'))&&/Dette endrer du på intervals\.icu/.test(await p.innerText('#xsB'));await h.close();await w(60);
    ok(J(wk)==='["Mål sykkel: 5 t, 250 i belastning","Rolig uke"]'&&fixed,'mål og notater for hele uka vises, og mål endres på intervals.icu',J(wk));
    const modOf=async n=>{const D=await h.draft(),e=s.ev.find(q=>q.name===n);return D.mod[e.id]};
    await h.a('go:2027-04-19');await h.se('2027-04-25','Skogsløpet');await h.x('edit');const lg=(await p.innerText('#xs .legs')).replace(/\s+/g,' '),gl=await p.inputValue('#xs [data-f="g:0"]');await p.fill('#xs [data-f="name"]','Skogsløpet 10 km');await h.x('ok');
    ok(/Løp/.test(lg)&&/50:00/.test(lg)&&gl==='5:00'&&J(await modOf('Skogsløpet'))==='{"name":"Skogsløpet 10 km"}','en konkurranse uten plan får distanse og fart fra intervals.icu, og bare det du endrer, blir endret',lg+' · '+J(await modOf('Skogsløpet')));
    await h.a('go:2027-04-12');await h.se('2027-04-17','Fjordtriatlon');await h.x('edit');const tp=await p.innerText('#xs [data-f="goal"] option:checked'),nl=await p.isHidden('#xs .legs');await h.x('pri:B');await h.x('ok');
    ok(tp==='Velg type'&&nl&&J(await modOf('Fjordtriatlon'))==='{"cat":"RACE_B"}','ukjent type gjettes ikke',J(await modOf('Fjordtriatlon')));
    for(const x of [{category:'HOLIDAY',name:null,description:'Hytta\n'},{category:'NOTE',name:' Husk sekk ',description:'Flaske\r\nGel\n'},{type:'Run',name:'Rolig tur ',description:'- 30m Z2 Pace\r\n'},{type:'WeightTraining',name:'Styrke',description:null}])s.put({start_date_local:'2027-04-20T00:00:00',...x});
    await h.a('load');await w(300);await h.a('go:2027-04-19');const c0=await h.count(),K4=await p.$$eval('[data-d="2027-04-20"] .ev',l=>l.map(x=>x.dataset.a.slice(3)));
    for(const k of K4){await h.a('ev:'+k);await h.x('edit');if(await p.$('#plan .obhd'))await h.save();else await h.x('ok')}
    ok(K4.length===5&&await h.count()===c0&&await p.isVisible('.cg'),'det du åpner og lagrer uten å endre, blir ikke endret, heller ikke uten navn eller med uvanlige linjeskift',K4.length+' oppføringer');
    await h.a('now');

    ok(!s.log.length,'ingenting er sendt til intervals.icu underveis',s.log.length);
    const seen=()=>p.$$eval('.cgw [data-d]',l=>l.map(e=>e.dataset.d+': '+[...e.querySelectorAll('.ev .et b')].map(b=>b.textContent).join(', ')).join('\n'));
    const n=await h.count(),was=await seen();await p.reload();await w(300);
    ok(await p.textContent('#hPlanN')===n+' endringer er ikke sendt, så de vises ikke her ennå','forsiden sier fra om det som ikke er sendt',await p.textContent('#hPlanN'));
    await h.open();
    ok(await h.count()===n&&await seen()===was,'utkastet er der etter omlasting',n+' endringer');
    // forlate byggeren med endringer som ikke er lagret
    await h.se('2027-01-15','4 × 8 min I3');await h.x('edit');await h.a('sel:0');await h.a('inc:len:0');await p.click('#bHome');const ask=await p.isVisible('#sheet')&&await p.isVisible('.obhd');await p.click('#shOk');
    const stay=await p.isVisible('.obhd');await h.a('cancel');await p.click('#shNo');await w(80);
    ok(ask&&stay&&await p.isHidden('#sheet')&&await p.isVisible('.cg')&&await h.count()===n,'byggeren spør før endringer forkastes, også når du går til forsiden');
    await p.keyboard.press('ArrowRight');const wk1=await p.$eval('.cgw [data-d]',e=>e.dataset.d);await p.keyboard.press('ArrowLeft');ok(wk1==='2027-01-18','piltastene blar i ukene',wk1);
    // rett over i øktmodus: løp og styrke, og så sykkel
    await h.ny('2027-01-13','run','20 min I2');await h.save();await h.se('2027-01-13','Rolig 20 min');await h.x('run');await w(200);
    ok(await p.isHidden('#plan')&&await p.evaluate(()=>document.body.classList.contains('run'))&&/Rolig 20 min/.test(await p.textContent('#chartH')),'«Start nå» på en løpeøkt åpner den i løpemodus',await p.textContent('#chartH'));
    await p.click('#bHome');await h.open();await h.se('2027-01-13','Styrke bein');await h.x('run');await w(200);
    ok((await p.$$('#qList .qx')).length===3&&/Knebøy/.test(await p.innerText('#qList')),'og på en styrkeøkt med øvelsene klare');
    await p.click('#qEnd');await p.click('[data-x=drop]');await w(150);await p.click('#bHome');await h.open();
    await h.se('2027-01-15','4 × 8 min I3');await h.x('run');await w(200);
    ok(await p.isHidden('#plan')&&await p.isVisible('.dock')&&/4 × 8 min I3/.test(await p.textContent('#chartH')),'«Start nå» åpner økta på rulla',await p.textContent('#chartH'));
    ok(!s.bad.length&&!p.errs.length,'ingen feil, og ingen kall ble avvist',[...s.bad,...p.errs].join(' | '));
  },

  async plansending({browser,srv}){
    console.log('16. Planlegg: se over og send');
    let h=await start(browser,srv.url),{p,s,w}=h;
    const rest=()=>J(s.ev.filter(e=>!touched.has(e.id)).map(e=>[e.id,e.start_date_local,e.name,e.description,e.tags])),touched=new Set();
    const A=h.srv('2027-01-14','10 × 100 m I3'),B=h.srv('2027-01-16','Langtur 2 t 30 min'),C=h.srv('2027-01-13','Rolig 45 min');for(const e of [A,B,C])touched.add(e.id);
    const r0=rest(),n0=s.ev.length;
    await h.ny('2027-01-15','ride','15 min I1, 4 x 8 min I3 p 2 min, 10 min I1');await h.save();
    await h.plus('2027-01-17');await h.x('brick');await h.x('ok');
    await h.se('2027-01-14','10 × 100 m I3');await h.x('move');await h.x('d:2027-01-15');
    await h.se('2027-01-16','Langtur');await h.x('edit');await p.fill('.obn input','Langtur med kaffe');await h.a('tag:lett');await h.save();
    await h.se('2027-01-13','Rolig 45 min');await h.x('del');
    await h.a('review');const L=(await p.innerText('#xsB')).replace(/\s+/g,' ');
    ok((await p.$$('#xs .rv')).length===6&&(await p.$$('#xs .rv.add')).length===3&&(await p.$$('#xs .rv.mod')).length===2&&(await p.$$('#xs .rv.del')).length===1&&/Flyttes fra to 14\.1\. til fr 15\.1\./.test(L)&&/Navn: «Langtur 2 t 30 min» → «Langtur med kaffe»/.test(L)&&/Merke: ingen → lett/.test(L),'alt som endres, vises før det sendes',L.slice(0,400));
    // én endring kan tas bort herfra
    await p.locator('#xs .rv.add [data-x^="drop:"]').last().click();await w(80);
    ok((await p.$$('#xs .rv')).length===5&&!s.log.length,'en enkelt endring kan angres i oversikten');
    await h.x('send');await h.sent();
    ok(/5 endringer er sendt/.test(await p.innerText('#xs .sent'))&&await h.count()===0,'og resten sendes',await p.innerText('#xs .sent h4'));
    const [m0,m1,m2,m3]=s.log;
    ok(s.log.length===4&&m0.path==='/events/bulk'&&m0.b.length===2&&m0.b.every(e=>e.uid&&!('id' in e)&&!('workout_doc' in e))&&/upsertOnUid=true&&?updatePlanApplied=false/.test(m0.q)&&J(m1.b)===J({start_date_local:'2027-01-15T00:00:00'})&&J(Object.keys(m2.b).sort())==='["name","tags"]'&&m3.path==='/events/bulk-delete'&&J(m3.b)===J([{id:C.id}]),'nye først, så endrede, så fjernede. Bare feltene som er endret, sendes',s.log.map(l=>l.m+' '+l.path+' '+J(l.b).slice(0,70)).join(' | '));
    ok(rest().includes(r0.slice(1,-1).slice(0,2000))&&s.ev.length===n0+1&&h.srv('2027-01-15','10 × 100 m I3').id===A.id,'ingenting annet i kalenderen er rørt',n0+' → '+s.ev.length+' oppføringer');
    ok(h.srv('2027-01-15','4 × 8 min I3').workout_doc.steps.length===3,'intervals.icu leser stegene i den nye økta');
    await h.x('ok');ok(!(await p.isVisible('#plBar')),'linja med endringer er borte når alt er sendt');

    // svaret forsvinner etter at øktene er lagt inn
    s.log.length=0;s.fail.push({m:'POST',path:/events\/bulk$/,n:1,how:'after'});
    await h.ny('2027-01-22','run','20 min I2');await h.save();await h.ny('2027-01-22','ride','30 min I2');await h.save();const n1=s.ev.length;
    await h.a('review');await h.x('send');await p.waitForSelector('#xs .tip.w');
    ok(/Fikk ikke kontakt/.test(await p.innerText('#xs .tip.w'))&&await h.count()===2&&s.ev.length===n1+2,'brudd rett etter at øktene kom fram: utkastet beholdes',await p.innerText('#xs .tip.w'));
    await h.x('send');await h.sent();
    ok(s.ev.length===n1+2&&await h.count()===0,'nytt forsøk gir ikke doble økter',(s.ev.length-n1)+' nye');await h.x('ok');

    // feil midt i, og for mange kall
    s.log.length=0;s.fail.push({m:'PUT',path:/events\/\d+$/,n:1,how:500,error:'midlertidig feil'},{m:'POST',path:/events\/bulk$/,n:1,how:429});
    await h.ny('2027-01-23','run','25 min I2');await h.save();await h.se('2027-01-21','10 × 100 m I3');await h.x('move');await h.x('d:2027-01-22');
    await h.a('review');await h.x('send');await p.waitForSelector('#xs .tip.w',{timeout:9000});
    ok(/500: midlertidig feil/.test(await p.innerText('#xs .tip.w'))&&/1 av 2 ble sendt/.test(await p.innerText('#xs .tip.w'))&&s.log.filter(l=>l.m==='POST').length===2&&await h.count()===1,'for mange kall gir nytt forsøk av seg selv, og en feil midt i sier hva som ble sendt',await p.innerText('#xs .tip.w'));
    await h.x('send');await h.sent();ok(!!h.srv('2027-01-22','10 × 100 m I3')&&await h.count()===0,'resten går igjennom på neste forsøk');await h.x('ok');

    // én økt godtas ikke: de andre skal fram, og den avviste blir liggende med forklaring
    s.log.length=0;s.fail.push({m:'POST',path:/events\/bulk$/,n:2,how:422,error:'ukjent felt'});
    await h.ny('2027-01-25','run','35 min I2');await h.save();await h.ny('2027-01-26','run','36 min I2');await h.save();
    await h.plus('2027-01-27');await h.x('lib');await p.locator('#xs [data-x^="pick:"]',{hasText:'Teknikk med fri tekst'}).click();await w(80);
    await h.a('review');await h.x('send');await p.waitForSelector('#xs .tip.w');const rf=(await p.innerText('#xs .tip.w')).replace(/\s+/g,' ');
    ok(/1 endring ble ikke godtatt av intervals\.icu\. 2 av 3 ble sendt/.test(rf)&&/35 min.*422: ukjent felt/.test(rf)&&await h.count()===1&&!!s.ev.find(e=>e.start_date_local.startsWith('2027-01-26')&&/36 min/.test(e.name)),'en økt som blir avvist, stopper ikke de andre',rf);
    const ft=h.srv('2027-01-27','Teknikk med fri tekst');ok(ft&&ft.moving_time===3600&&ft.icu_training_load===50,'økter i fri tekst beholder tid og belastning',ft&&ft.moving_time+' s, '+ft.icu_training_load);
    await h.x('send');await h.sent();await h.x('ok');
    // det samme gjelder sletting og biblioteket
    for(const [d,n] of [['2027-01-26','Rolig 36 min'],['2027-01-27','Teknikk med fri tekst']]){await h.se(d,n);await h.x('del')}
    await h.a('tab:bib');for(const q of ['31 min I2','32 min I2']){await h.a('newlib');await h.x('s:run');await p.fill('#obQ',q);await h.a('quick');await h.save();await w(60)}
    s.fail.push({m:'PUT',path:/bulk-delete$/,n:2,how:403},{m:'POST',path:/workouts\/bulk$/,n:2,how:422,error:'ukjent felt'});
    await h.a('review');await h.x('send');await p.waitForSelector('#xs .tip.w');const rl=(await p.innerText('#xs .tip.w')).replace(/\s+/g,' '),lib=s.fold.find(f=>f.name==='Tråkk');
    ok(/2 endringer ble ikke godtatt av intervals\.icu\. 2 av 4 ble sendt/.test(rl)&&/Rolig 36 min intervals\.icu tillater ikke endringen/.test(rl)&&/31 min.*422: ukjent felt/.test(rl)&&!h.srv('2027-01-27','Teknikk med fri tekst')&&J(lib.children.map(c=>c.name))==='["Rolig 32 min"]'&&await h.count()===2,'det samme gjelder sletting og biblioteket',rl);
    await h.x('send');await h.sent();await h.x('ok');ok(!h.srv('2027-01-26','Rolig 36 min')&&lib.children.length===2,'og de avviste går igjennom når de godtas');await h.a('tab:kal');

    // noen har endret kalenderen på intervals.icu i mellomtida. Den nye hentingen etter en sending styres herfra, så den ikke treffer midt i
    await p.evaluate(()=>{const P=TraakkPlanDel;P.load0=P.load;P.load=()=>Promise.resolve()});s.log.length=0;const D=h.srv('2027-01-19','5 × 5 min I4'),E=h.srv('2027-01-24','Langtur 1 t 20 min');
    await h.se('2027-01-19','5 × 5 min I4');await h.x('move');await h.x('d:2027-01-18');await h.se('2027-01-24','Langtur');await h.x('move');await h.x('d:2027-01-25');
    D.start_date_local='2027-01-20T00:00:00';D.updated='2027-01-13T10:00:00';s.ev.splice(s.ev.indexOf(E),1);
    await h.a('review');await h.x('send');await p.waitForSelector('#xs .tip.w');
    ok(!s.log.length&&/«Langtur 1 t 20 min» finnes ikke lenger på intervals\.icu/.test(await p.innerText('#xs .tip.w'))&&/Er også endret på intervals\.icu \(dato\)/i.test(await p.innerText('#xs .rvl')),'endringer gjort på intervals.icu i mellomtida stopper sendingen og vises',(await p.innerText('#xsB')).replace(/\s+/g,' ').slice(0,300));
    await h.x('send');await h.sent();ok(D.start_date_local.slice(0,10)==='2027-01-18'&&s.log.length===1,'og sendes først når du har sett det');await h.x('ok');

    // kalenderen hentes på nytt mens «Se over» står åpen
    s.log.length=0;const F=h.srv('2027-02-02','5 × 5 min I4'),Lt=h.srv('2027-02-07','Langtur 1 t 20 min');await h.a('go:2027-02-01');
    await h.se('2027-02-02','5 × 5 min I4');await h.x('move');await h.x('d:2027-02-03');await h.se('2027-02-07','Langtur 1 t 20');await h.x('move');await h.x('d:2027-02-06');await h.a('review');const før=await p.innerText('#xsB');
    F.start_date_local='2027-02-05T00:00:00';F.updated='2027-01-13T11:00:00';s.ev.splice(s.ev.indexOf(Lt),1);await p.evaluate(()=>TraakkPlanDel.load0());await w(80);
    const nå=(await p.innerText('#xsB')).replace(/\s+/g,' ');ok(!/også endret/.test(før)&&/«Langtur 1 t 20 min» finnes ikke lenger på intervals\.icu, så endringen er tatt bort\. Se over en gang til/.test(nå)&&/Er også endret på intervals\.icu \(dato\)/i.test(nå)&&!s.log.length,'kommer kalenderen inn på nytt mens «Se over» står åpen, vises det som er endret, der',nå.slice(0,260));
    await h.x('send');await h.sent();ok(F.start_date_local.slice(0,10)==='2027-02-03'&&s.log.length===1,'og sendes når du trykker, uten å stoppe en gang til for det du har sett');await h.x('ok');
    // et tregt svar på kalenderen, bedt om før sendingen
    let slipp;const venter=new Promise(r=>slipp=r);let første=true;
    await p.route('**/events?oldest*',async r=>{if(!første)return r.fallback();første=false;const gammel=JSON.stringify(s.ev);await venter;r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:gammel})});
    await h.ny('2027-02-05','run','33 min I2');await h.save();await p.evaluate(()=>{window.__l=TraakkPlanDel.load0()});await w(120);await h.a('review');await h.x('send');await h.sent();await h.x('ok');
    slipp();await p.evaluate(()=>window.__l);await w(80);
    ok(!!h.srv('2027-02-05','Rolig 33 min')&&await h.ev('2027-02-05','Rolig 33 min').count()===1&&await h.count()===0,'et tregt svar fra før sendingen tar ikke bort det som nettopp ble sendt');
    await p.unroute('**/events?oldest*');await p.evaluate(()=>{const P=TraakkPlanDel;P.load=P.load0});await h.a('go:2027-01-11');

    // intervals.icu leser ikke stegene
    s.blind=true;await h.ny('2027-01-28','ride','40 min I2');await h.save();await h.a('review');await h.x('send');await h.sent();
    ok(/Sendt, men sjekk dette/.test(await p.innerText('#xs .sent'))&&/stegene ble ikke lest/.test(await p.innerText('#xsB')),'svaret kontrolleres, og økter uten steg blir varslet',(await p.innerText('#xsB .rvl')).replace(/\s+/g,' '));s.blind=false;await h.x('ok');
    // feil fra klokka
    h.srv('2027-01-28','Jevn 40 min I2')||0;const G=s.ev.find(e=>e.start_date_local.startsWith('2027-01-28')&&e.type==='Ride');G.push_errors=[{service:'GARMIN_CONNECT',message:'Too many steps',date:'2027-01-13T10:00:00Z'}];
    await h.a('load');await w(300);await h.se('2027-01-28',G.name);
    ok(/Garmin connect: Too many steps/.test(await p.innerText('#xsB')),'feil fra Garmin vises på økta',(await p.innerText('#xs .hint.warn')));await h.close();

    // låst økt
    await h.a('go:2027-02-01');await h.se('2027-02-02','Låst økt');ok(/Låst på intervals\.icu/.test(await p.innerText('#xsB'))&&!(await p.$('#xs [data-x="edit"]')),'låste økter kan ikke endres');await h.close();
    ok(!s.bad.length&&!p.errs.length,'ingen feil, og ingen kall ble avvist',[...s.bad,...p.errs].join(' | '));

    // nøkkelen fjernes, og alt slettes
    await h.a('now');await h.ny('2027-01-15','run','20 min I2');await h.save();await h.se('2027-01-20','Styrke bein');await h.x('del');
    await p.click('#bHome');await w(200);await p.click('#home [data-s=bike]');await p.click('.tabs [data-t=innst]');await p.fill('#sKey','');await p.dispatchEvent('#sKey','change');await p.click('#bHome');await h.open();
    ok(await h.count()===1&&!(await p.$('[data-d="2027-01-20"] .ev'))&&(await h.names('2027-01-15')).length===1&&/bare på denne enheten/.test(await p.innerText('#plBar')),'uten nøkkel er kalenderen fra intervals.icu borte, men dine nye økter er igjen',J(await h.names('2027-01-15')));
    await p.click('#bHome');await w(200);await p.click('#home [data-s=bike]');await p.click('.tabs [data-t=innst]');await p.click('#bWipe');await p.click('#shOk');await p.waitForLoadState('load');await w(400);
    const left=[...(await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('trakk.')))),...(await Promise.all(['planD','planCal','planFold','planE','planWho'].map(async k=>await dbGet(p,'kv',k)?k:''))).filter(Boolean)];
    ok(!left.length,'sletting tar med alt planleggeren har lagret',left.join(', '));
  },

  async planer({browser,srv}){
    console.log('17. Planlegg: planer, bibliotek og soner');
    const h=await start(browser,srv.url),{p,s,w}=h;
    // en plan fra intervals.icu, lagt i kalenderen med en endring som bare gjelder der. Resten om planer er i planer.js
    await h.a('tab:plan');await p.waitForSelector('.pr');const F=s.fold.find(f=>f.id===2),orig=J(F);
    ok(/Åtte uker mot halvmaraton\s+8 uker · 3 t i uka/.test(await p.innerText('#plB'))&&/Delt med meg/.test(await p.innerText('#plB')),'planene på intervals.icu vises, egne og delte');
    await h.a('popen:2');
    ok(/8 uker · 24 økter/.test(await p.innerText('.ped ~ .hint')),'planen åpnes med øktene, uten å telle notatet',await p.innerText('.ped ~ .hint'));
    await p.locator('.cgw:nth-child(2) .ev',{hasText:'Terskel'}).click();await w(80);await h.x('move');await p.locator('#xs [data-x^="d:"]').nth(4).click();await w(80);
    await p.fill('[data-f="pname"]','Min vårplan');await h.a('pplace');await p.uncheck('#xs [data-f="save"]');
    await p.selectOption('#xs [data-f="start"]','2027-01-25');await w(60);const pt=(await p.innerText('#xsB')).replace(/\s+/g,' ');await h.x('ok');await w(120);const e0=Object.values((await h.draft()).add);
    ok(e0.filter(e=>e.cat==='WORKOUT').every(e=>e.tags.length===1)&&e0.filter(e=>e.tags.includes('moderat')).length===8,'øktene merkes ut fra tiden i sonene når planen legges inn');
    ok(/8 uker, til søndag 21\. mars/.test(pt)&&/planlagte økter og 1 periode/.test(pt)&&(await h.names('2027-01-29')).includes('Terskel')&&!(await h.names('2027-01-28')).includes('Terskel'),'planen legges i kalenderen fra valgt uke, med endringene',pt.slice(0,220));
    await h.a('review');ok((await p.$$('#xs .rg')).length===1&&/Min vårplan\s+24 nye økter/.test(await p.innerText('#xs .rg')),'hele planen vises samlet i oversikten',(await p.innerText('#xs .rg')).replace(/\s+/g,' '));
    const n0=s.ev.length;await h.x('send');await h.sent();await h.x('ok');
    ok(s.ev.length===n0+25&&J(F)===orig&&s.log.length===1,'24 økter og ett notat sendes i ett kall, og originalen er uendret',s.ev.length-n0);

    // en plan til: etter sluttdato, som utkast, og hentet fram etter omlasting
    await h.a('tab:plan');await h.a('popen:3');await h.a('pclose');const quiet=await p.isHidden('#sheet')&&await p.isVisible('.pr');await h.a('popen:3');ok(quiet&&/4 uker · 8 økter/.test(await p.innerText('.ped ~ .hint')),'en delt plan åpnes som kopi, og lukkes uten spørsmål når den ikke er endret',await p.innerText('.ped ~ .hint'));
    await h.plus('2001-01-03');await h.x('note');await p.fill('#xs [data-f="name"]','Reiseuke');await h.x('ok');await w(400);
    await p.reload();await w(300);await h.open();ok(await p.inputValue('[data-f="pname"]')==='Klubbens vinterplan (kopi)'&&/Reiseuke/.test(await p.innerText('#plB')),'planen du holder på med, er der etter omlasting');
    await h.a('pclose');const ps=await p.isVisible('#sheet');await p.click('#shOk');await w(80);await p.locator('[data-a^="pdraft:"]').first().click();await w(60);await h.x('open');await h.a('pplace');
    await p.fill('#xs [data-f="end"]','2027-06-27');await w(80);const pe=(await p.innerText('#xs .xsum')).trim(),sv=await p.inputValue('#xs [data-f="start"]');await h.x('ok');await w(120);
    ok(ps&&sv==='2027-05-31'&&/til søndag 27\. juni/.test(pe)&&(await h.names('2027-06-02')).includes('Reiseuke')&&(await h.names('2027-06-01')).includes('FTP-bygger')&&Object.keys((await h.draft()).plans).length===1,'et utkast kan åpnes igjen og legges inn etter sluttdato',sv+' · '+pe);
    await p.keyboard.press('Control+z');await w(80);const reo=await p.inputValue('[data-f="pname"]').catch(()=>'');
    ok((await h.count()===0||await h.count()===1)&&reo==='Klubbens vinterplan (kopi)','og hele innleggingen angres i ett trykk, med planen åpnet igjen',await h.count()+' · '+reo);await h.a('pclose');await w(80);
    for(let i=0;i<20&&await h.count();i++){await p.keyboard.press('Control+z');await w(40)}

    // veiviser fra konkurransedato
    await h.a('tab:plan');await h.a('wiz');
    ok(await p.inputValue('[data-f="w:race"]')==='2027-04-17','konkurransen i kalenderen foreslås som mål',await p.inputValue('[data-f="w:race"]'));
    const hrs=async()=>(await p.$$eval('.wz .stp3 output',l=>l.map(e=>parseFloat(e.textContent.replace(',','.'))))).slice(-2),hintA=async()=>(await p.$$eval('.wz .obs .card2:first-child .hint',l=>l.map(e=>e.textContent).join(' '))).replace(/\s+/g,' ');
    const tri=await hrs(),triTxt=await hintA();
    await p.selectOption('[data-f="w:goal"]','r21');await w(80);const wz=(await p.innerText('.wzp')).replace(/\s+/g,' '),run=await hrs(),runTxt=await hintA();
    /* de siste fire ukene i liksom-kontoen: timene i alt, og timene med løp og styrke */
    const wk0=new Date(TODAY+'T12:00:00');wk0.setDate(wk0.getDate()-((wk0.getDay()+6)%7));const sums=[1,2,3,4].map(i=>{const a=new Date(wk0),b=new Date(wk0);a.setDate(a.getDate()-7*i);b.setDate(b.getDate()-7*i+7);const iso=d=>d.toISOString().slice(0,10),L=s.act.filter(x=>x.type&&x.start_date_local.slice(0,10)>=iso(a)&&x.start_date_local.slice(0,10)<iso(b));return [L.reduce((t,x)=>t+x.moving_time,0),L.filter(x=>/Run|Weight/.test(x.type)).reduce((t,x)=>t+x.moving_time,0)]}).filter(x=>x[0]>0);
    const avg=k=>sums.reduce((t,x)=>t+x[k],0)/sums.length/3600,half=v=>Math.min(20,Math.max(1.5,Math.round(v*2)/2));
    ok(tri[0]===half(avg(0))&&run[0]===half(avg(1))&&run[0]<tri[0]&&run[1]===Math.round(run[0]*1.5*2)/2,'et løpsmål går ut fra timene med løping og styrke, ikke alt du har trent',tri.join('→')+' t for triatlon, '+run.join('→')+' t for halvmaraton');
    ok(/trent \d/.test(triTxt)&&!/løpt/.test(triTxt)&&/løpt [\d,]+ timer i uka, styrke medregnet, og trent [\d,]+ timer i alt/.test(runTxt),'og veiviseren sier hvilke timer den bruker',runTxt);
    ok(/13 uker, \d+ økter/.test(wz)&&/Grunntrening 6 uker, Bygging 5 uker, Nedtrapping 2 uker/.test(wz),'planen regnes bakover fra datoen, i perioder',wz.slice(0,160));
    await p.selectOption('[data-f="wd:4:0"]','ride:lett');await w(80);ok(/fr Rolig/.test((await p.innerText('.wzl')).replace(/\s+/g,' ')),'uka kan settes sammen selv');
    await h.a('wn:h1:1');const own=await hrs();await p.selectOption('[data-f="w:goal"]','r42');await w(80);const kept=await hrs();await p.selectOption('[data-f="w:goal"]','r21');await w(80);
    ok(own[1]===run[1]+.5&&kept.join()===own.join(),'timer du har satt selv, blir stående når målet byttes',own.join('→')+' · '+kept.join('→'));
    await p.selectOption('[data-f="wd:4:0"]','ride:lett');await w(80);await h.a('wzok');await w(100);await h.a('pclose');ok(await p.isVisible('#sheet'),'en ny plan forkastes ikke uten at du blir spurt');await p.click('#shNo');
    const wk=()=>p.innerText('.ped ~ .hint'),a0=await wk();await p.locator('[data-a^="wm:"]').first().click();await w(80);await h.x('cut');const a1=await wk();await p.keyboard.press('Control+z');await w(80);const a2=await wk();
    ok(/^13 uker/.test(a0)&&/^12 uker/.test(a1)&&a2===a0,'en uke kan tas ut og angres',[a0,a1,a2].join(' | '));
    s.log.length=0;s.fail.push({m:'POST',path:/^\/folders$/,n:1,how:'after'});
    await h.a('psave');await w(100);await h.a('review');await h.x('send');await p.waitForSelector('#xs .tip.w');
    s.fail.push({m:'POST',path:/workouts\/bulk$/,n:1,how:'after'});await h.x('send');await p.waitForFunction(()=>/Prøv igjen/.test(document.querySelector('#xsF').textContent));await w(100);await h.x('send');await h.sent();await h.x('ok');
    const N=s.fold.filter(f=>f.name==='Halvmaraton'),kids=N[0]?N[0].children:[];
    ok(N.length===1&&N[0].type==='PLAN'&&N[0].duration_weeks===13&&kids.filter(k=>k.type!=='NOTE').length>50&&kids.filter(k=>k.type==='NOTE').length===3&&new Set(kids.map(k=>k.day+k.name)).size===kids.length&&kids.every(k=>k.day>=0&&k.day<91),'planen lagres som ny plan på intervals.icu, uten dobler etter to brudd',N.length+' plan, '+kids.length+' oppføringer');

    // bibliotek
    await h.a('tab:bib');await p.fill('[data-f="q"]','sweet');await w(80);
    ok((await p.$$('.lr')).length===1&&/Sweetspot/.test(await p.innerText('.lr')),'søk finner økta i mappene fra intervals.icu');
    await p.locator('.lr').click();await h.x('fav');await p.fill('[data-f="q"]','');await w(80);
    ok(/^Favoritter\s+1\s+Sweetspot/.test((await p.innerText('#plB .lbg')).trim()),'favoritter ligger øverst');
    s.log.length=0;s.fail.push({m:'POST',path:/workouts\/bulk$/,n:1,how:'after'});
    await h.a('newlib');await h.x('s:run');await p.fill('#obQ','15 min rolig, 5 x 3 min I4 p 2 min, 10 min rolig');await h.a('quick');await h.save();await w(80);
    ok(/Mine økter|Favoritter/.test(await p.innerText('#plB'))&&/5 × 3 min I4/.test(await p.innerText('#plB')),'nye økter legges i biblioteket');
    await h.a('review');await h.x('send');await p.waitForSelector('#xs .tip.w');await h.x('send');await h.sent();await h.x('ok');
    const T=s.fold.filter(f=>f.name==='Tråkk');ok(T.length===1&&T[0].type==='FOLDER'&&T[0].children.length===1&&T[0].children[0].name==='5 × 3 min I4','og lagres én gang i mappa «Tråkk» på intervals.icu',J(T.map(f=>f.children.map(c=>c.name))));
    s.fold.push({id:98001,type:'FOLDER',name:'Tråkk sykkel',description:'',owner:null,children:[]});await h.a('newlib');await h.x('s:ride');await p.fill('#obQ','10 min rolig, 4 x 8 min I3 p 2 min, 10 min rolig');await h.a('quick');await h.save();await w(80);await h.a('review');await h.x('send');await h.sent();await h.x('ok');
    ok(s.fold.find(f=>f.id===98001).children.length===1&&s.fold.filter(f=>f.name==='Tråkk').length===1&&T[0].children.length===1&&/Mine økter|Favoritter/.test(await p.innerText('#plB')),'har du en egen mappe for idretten, som «Tråkk sykkel», lagres økta der',J(s.fold.filter(f=>/^Tråkk/.test(f.name)).map(f=>[f.name,f.children.length])));
    await p.locator('.lr',{hasText:'5 × 3 min I4'}).click();await h.x('put');await h.x('d:2027-01-15');ok((await h.names('2027-01-15')).includes('5 × 3 min I4'),'økta kan legges rett i kalenderen');

    // soner
    await h.a('tab:soner');await w(200);const f0=await p.inputValue('[data-f="z:ftp"]'),av0=await p.isVisible('[data-a^="zuse:"]');
    await p.fill('[data-f="z:ftp"]','250');await p.keyboard.press('Tab');await p.waitForSelector('[data-a="zuse:ride.p"]');await h.a('tab:kal');await h.a('tab:soner');
    ok(f0==='260'&&!av0,'tersklene er de samme som på intervals.icu',f0);
    ok(/intervals\.icu: 260 W · bruk/.test(await p.innerText('.zg'))&&await p.inputValue('[data-f="z:ftp"]')==='250','et tall du skriver inn selv, blir stående, og avviket vises');
    await h.a('zuse:ride.p');ok(await p.inputValue('[data-f="z:ftp"]')==='260'&&await p.evaluate(()=>JSON.parse(localStorage.getItem('trakk.settings')).ftp)===260,'ett trykk bruker verdien i hele Tråkk');
    await h.a('open:z:ride');await p.fill('[data-f="b:ride:p:2"]','70');await p.keyboard.press('Tab');await w(80);const t1=await h.toast();await p.fill('[data-f="b:ride:p:2"]','98');await p.keyboard.press('Tab');await w(80);
    ok(/Grensene må øke/.test(t1)&&/80–98/.test(await p.innerText('.zg .s-ride'))===false&&await p.evaluate(()=>JSON.parse(localStorage.getItem('trakk.zones')).cfg.ride.p.join())==='65,80,98,108','sonegrensene kan endres, men ikke til noe som ikke går',t1);
    await p.fill('[data-f="z:t400"]','7:00');await p.keyboard.press('Tab');await p.fill('[data-f="z:t200"]','3:20');await p.keyboard.press('Tab');await w(80);await h.a('cssuse');
    ok(await p.inputValue('[data-f="z:css"]')==='1:50','CSS regnes ut fra 400 og 200 m',await p.inputValue('[data-f="z:css"]'));
    s.log.length=0;await h.a('csssend');ok(!s.log.length&&await p.isVisible('#sheet'),'CSS sendes ikke uten at du bekrefter');await p.click('#shOk');await w(300);
    const S=s.sport.find(x=>x.id===13);ok(s.log.length===1&&Math.abs(S.threshold_pace-100/110)<.001&&S.custom_field.a===1&&/recalcHrZones=false/.test(s.log[0].q),'bare terskelfarten endres, resten av oppsettet er som før',J(S));
    ok(!s.bad.length&&!p.errs.length,'ingen feil, og ingen kall ble avvist',[...s.bad,...p.errs].join(' | '));
  },

  async planmobil({browser,srv}){
    console.log('18. Planlegg på telefon og nettbrett');
    const WIN=[[390,844],[320,640],[820,1100]];
    await Promise.all(WIN.map(async([vw,vh])=>{
      const h=await start(browser,srv.url,{vp:{width:vw,height:vh},touch:true}),{p,w}=h,bad=[],see=async n=>{if(!(await h.fits()))bad.push(n)};
      await see('kalender');await h.plus('2027-01-15');await see('legg til');await h.x('w:ride');await p.fill('#obQ','15 min I1, 4 x 8 min I3 p 2 min, 10 min I1');await h.a('quick');await h.a('sel:1');await h.a('more');await see('sykkel');await h.save();
      await h.ny('2027-01-15','swim','400 m rolig, 10 x 100 m I3 p 20 s');await h.a('sel:1');await see('svøm');await h.save();
      await h.ny('2027-01-15','str');await p.locator('[data-a^="tpl:"]').first().click();await w(80);await see('styrke');await h.save();
      await h.plus('2027-01-16');await h.x('race');await see('konkurranse');const over=await p.evaluate(()=>{const b=document.querySelector('#xsB');return b.scrollWidth-b.clientWidth});if(over>1)bad.push('konkurranse '+over+' px');await h.close();await w(60);
            for(const t of ['bib','plan','soner']){await h.a('tab:'+t);await w(150);await see(t);const o=await p.evaluate(()=>[...document.querySelectorAll('#plB .card2')].some(c=>[...c.querySelectorAll('td,input,button,p')].some(e=>e.getBoundingClientRect().right>c.getBoundingClientRect().right+1)));if(o)bad.push(t+': stikker ut av kortet')}
      await h.a('tab:plan');await h.a('wiz');await see('veiviser');await h.a('wzok');await w(80);await see('plan');await h.a('pplace');await see('legg inn');await h.x('ok');await w(150);await h.a('review');await see('se over');
      ok(!bad.length&&!p.errs.length,vw+' × '+vh+': alt får plass i bredden',[...bad,...p.errs].join(', '));await h.c.close()}));

    const h=await start(browser,srv.url,{vp:{width:390,height:844},touch:true}),{p,s,w}=h,cdp=await h.c.newCDPSession(p);
    ok((await p.$$('.dy')).length===7&&/^Uke 2/.test(await p.innerText('.wt')),'telefonen viser én uke som liste');
    const T=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
    /* sida er i ro når nettleseren har meldt fra om all rulling, og det er en stund siden sist, målt med sidas egen klokke.
       Etter et sveip glir sida videre av seg selv, og meldingen om en rulling kommer først ved neste bildeoppdatering. Derfor ventes det på ro, ikke en fast tid */
    await p.evaluate(()=>{window.__sc=-1e9;addEventListener('scroll',()=>{window.__sc=performance.now()},true);addEventListener('pointerdown',()=>{window.__gap=Math.round(performance.now()-window.__sc)},true)});
    const frame=()=>p.evaluate(()=>new Promise(r=>{const e=document.createElement('i');e.style.cssText='position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none';const o=new ResizeObserver(()=>{o.disconnect();e.remove();r()});document.body.append(e);o.observe(e)}));
    const still=async()=>{await frame();for(let i=0;i<120&&!(await p.evaluate(()=>performance.now()-window.__sc>250));i++)await w(50)};
    const mid=async()=>{await still();await p.evaluate(()=>document.querySelector('[data-d="2027-01-13"]').scrollIntoView({block:'center'}));await still();return h.ev('2027-01-13','Rolig 45 min').boundingBox()};
    const lifted=async ms=>{for(let t=0;t<ms;t+=40){if(await p.$('.ghost'))return true;await w(40)}return !!(await p.$('.ghost'))},gap=()=>p.evaluate(()=>window.__gap);
    await h.ev('2027-01-13','Rolig 45 min').scrollIntoViewIfNeeded();await still();const b=await h.ev('2027-01-13','Rolig 45 min').boundingBox();
    // et kort sveip ruller siden, og flytter ingenting
    await T('touchStart',b.x+60,b.y+20);for(let i=1;i<6;i++)await T('touchMove',b.x+60,b.y+20-i*14);await T('touchEnd');await w(250);
    ok(await h.count()===0&&!(await p.$('.ghost')),'et sveip flytter ikke økta');
    // en finger som settes ned mens sida ruller, stopper bare rullingen. Nettleseren lar ikke appen ta over en slik berøring, så økta skal ikke løftes
    let opp=null,ms=null;
    for(let i=0;i<5&&!(ms!==null&&ms<100);i++){            // forsøket teller bare når sida faktisk rullet like før fingeren kom ned. Henger maskinen et øyeblikk, prøves det på nytt
      const a=await mid();
      await p.evaluate(()=>{window.__gl=setInterval(()=>scrollBy(0,1),16)});await w(120);
      await T('touchStart',a.x+60,a.y+a.height/2-8);ms=await gap();opp=await lifted(600);await p.evaluate(()=>clearInterval(window.__gl));
      if(ms<100){for(let j=1;j<=4;j++)await T('touchMove',a.x+60,a.y+a.height/2-8+j*12);await T('touchEnd')}else await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
      await w(150);
    }
    ok(ms<100&&!opp&&await h.count()===0&&!p.errs.length,'en finger som settes ned mens sida ruller, løfter ikke økta',ms+' ms · '+opp+' · '+await h.count()+' · '+p.errs.join(' | '));
    const c=await mid(),d=await p.locator('[data-d="2027-01-14"]').boundingBox();
    await T('touchStart',c.x+60,c.y+20);const up=await lifted(3000);for(let i=1;i<=8;i++)await T('touchMove',c.x+60,c.y+20+(d.y+40-c.y-20)*i/8);await w(60);await T('touchEnd');await w(200);
    ok(up&&(await h.names('2027-01-14')).includes('Rolig 45 min')&&!(await p.isVisible('#xs')),'hold inne og dra flytter økta',J(await h.names('2027-01-14'))+(up?'':' · ikke løftet, '+await gap()+' ms etter siste rulling'));
    ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));await h.c.close();

    // uten nøkkel, og så med
    const k=await start(browser,srv.url,{vp:{width:390,height:844},touch:true,key:false}),q=k.p;
    ok(/ligger bare på denne enheten/.test(await q.innerText('#plB .tip'))&&!k.s.log.length,'uten nøkkel virker kalenderen på enheten');
    await k.ny('2027-01-15','run','30 min I2');await k.save();await k.a('key');await q.fill('#xs [data-f="k"]','testnokkel');await k.x('ok');await q.waitForSelector('[data-d="2027-01-13"] .ev');await k.w(200);
    ok((await k.names('2027-01-15')).length===1&&(await k.names('2027-01-13')).length===2&&await k.count()===1&&/ikke sendt/.test(await q.innerText('#plBar')),'når nøkkelen legges inn, hentes planen, og økta du hadde laget, er klar til å sendes',J(await k.names('2027-01-15')));
    ok(!q.errs.length&&!k.s.bad.length,'ingen feil i nettleseren',[...q.errs,...k.s.bad].join(' | '));
  },

  async bygger({browser,srv}){
    console.log('Øktbyggeren: det du ikke har rørt, står. Det som ikke godtas, endrer ingenting');
    const s=icu.make(TODAY),D='2027-01-19',E='2027-01-20';
    s.put({start_date_local:D+'T00:00:00',type:'WeightTraining',name:'Styrke med notater',moving_time:2400,description:'Varm opp godt\n- Knebøy 3x8 60 kg (tempo 3-1-1, stopp to før du må)\n- Planke 3x40s med vektskive\n- Pull-ups 3x6'});
    const h=await start(browser,srv.url,{s}),{p,w}=h,desc=async n=>{const d=await h.draft();return (Object.values(d.mod).find(x=>'desc' in x)||{}).desc};
    const drop=async()=>{await h.a('cancel');await w(80);if(await p.isVisible('#sheet'))await p.click('#shNo');await w(100)};
    await h.a('go:2027-01-18');

    /* styrke: resten av linja følger med når raden endres */
    await h.se(D,'Styrke med notater');await h.x('edit');await p.waitForSelector('#plan .ob');
    await p.fill('[data-f="x:1:sets"]','x');await p.keyboard.press('Tab');await w(80);
    const t1=await h.toast(),v1=await p.inputValue('[data-f="x:1:sets"]'),u1=await p.isDisabled('[data-a="undo"]');
    ok(/Skriv ett tall/.test(t1)&&v1==='3'&&u1,'et tall som ikke kan brukes, endrer ingenting: feltet viser det gamle, og det er ingenting å angre',t1+' · '+v1+' · '+u1);
    await h.a('cancel');await w(80);
    ok(await p.isHidden('#sheet')&&await p.isHidden('#plan .obhd'),'og Avbryt spør ikke, for økta er som før');
    await h.se(D,'Styrke med notater');await h.x('edit');await p.waitForSelector('#plan .ob');
    await p.fill('[data-f="x:1:v"]','6');await p.keyboard.press('Tab');await p.fill('[data-f="x:2:sets"]','4');await p.keyboard.press('Tab');await w(80);await h.save();
    const d1=await desc();
    ok(d1==='Varm opp godt\n- Knebøy 3x6 60 kg (tempo 3-1-1, stopp to før du må)\n- Planke 4x40s (med vektskive)\n- Pull-ups 3x6','styrke: det som ellers står på linja, følger med når sett og reps endres',J(d1));

    /* fart skrevet raskest først holder seg som et spenn */
    await h.ny(E,'run');await h.a('astext');await p.fill('[data-f="text"]','4x\n- 1km 4:20-4:30/km Pace\n- 2m 60% Pace intensity=rest');await w(100);await h.a('astext');await h.a('sel:0');await w(60);
    await p.fill('[data-f="a:0.0"]','4:25');await p.keyboard.press('Tab');await w(80);
    const pa=await p.inputValue('[data-f="a:0.0"]'),pb=await p.inputValue('[data-f="b:0.0"]');
    ok(pa==='4:30'&&pb==='4:25','et fartsspenn skrevet raskest først blir stående som et spenn når den ene enden endres',pa+'–'+pb);
    /* «Ferdig» med en verdi som ikke kan brukes i feltet du står i, lagrer ikke */
    await p.fill('[data-f="len:0.0"]','abc');await h.save();await w(80);
    ok(await p.isVisible('#plan .obhd')&&/Skriv lengden/.test(await h.toast())&&await p.inputValue('[data-f="len:0.0"]')==='1 km','Ferdig med et felt som ikke kan leses, lagrer ikke før du har sett over',await h.toast());
    await h.save();await w(80);
    const d2=await h.draft(),m2=Object.values(d2.add).find(x=>/4:30/.test(x.desc||''));
    ok(await p.isHidden('#plan .obhd')&&m2&&/- 1km 4:30-4:25\/km Pace/.test(m2.desc),'og neste trykk lagrer økta',m2&&J(m2.desc));

    /* svøm: «+ Drag» ligner draget som står der, og uten CSS kan ikke fart per 100 m velges */
    await h.ny('2027-01-21','swim','8x100 I3 p 20');await h.a('sel:0');await w(60);
    const n0=await p.$$eval('.stl [data-f^="len:0."]',l=>l.length);await h.a('sub:0:d');await w(60);
    const subs=await p.$$eval('.stl [data-f^="len:0."]',l=>l.map(x=>x.value));
    ok(n0===2&&subs.length===3&&subs[2]==='100 m','svøm: «+ Drag» i en serie ligner draget som står der, ikke fem minutter på tid',J(subs));
    await h.a('undo');const st0=await p.evaluate(()=>document.querySelector('[data-f="tg:0.0"]').value);
    await p.selectOption('[data-f="tg:0.0"]','sabs');await w(80);
    const st1=await p.evaluate(()=>document.querySelector('[data-f="tg:0.0"]').value),a0=await p.inputValue('[data-f="a:0.0"]');
    ok(/Terskelen mangler/.test(await h.toast())&&st0==='s%'&&st1==='s%'&&a0==='96','et mål som trenger en terskel du ikke har lagt inn, velges ikke, og målet står som det var',st0+' → '+st1+' · '+a0);
    await drop();

    /* tekstmodus: tastaturet blir stående mens du skriver, også når teksten blir til steg */
    await h.ny('2027-01-22','ride');await h.a('astext');await p.click('[data-f="text"]');await p.keyboard.type('- 10m 60%\n- 20m 75%',{delay:5});await w(120);
    const tx=await p.evaluate(()=>({v:document.querySelector('[data-f="text"]').value,f:document.activeElement&&document.activeElement.dataset.f,g:!!document.querySelector('.obg')}));
    ok(tx.v==='- 10m 60%\n- 20m 75%'&&tx.f==='text'&&tx.g,'tekstmodus: du kan skrive uten avbrudd mens grafen kommer til over teksten',J(tx));
    await drop();

    /* en ny økt som bare er tekst, kan få varighet */
    await h.ny('2027-01-23','run');await h.a('astext');await p.fill('[data-f="text"]','Rolig tur i skogen');await w(100);
    const free=await p.isVisible('.obfree [data-f="sec"]');if(free){await p.fill('[data-f="sec"]','45 min');await p.keyboard.press('Tab');await w(60)}
    await p.fill('[data-f="name"]','Skogstur');await h.save();await w(80);
    const fr=Object.values((await h.draft()).add).find(x=>x.name==='Skogstur');
    ok(free&&fr&&fr.sec===2700&&fr.desc==='Rolig tur i skogen','en ny økt som bare er tekst, kan få varighet med en gang',fr&&J([fr.sec,fr.desc]));

    /* muskelfiguren med tastaturet */
    await h.ny('2027-01-24','str');await p.focus('.obf [data-mu="rygg"]');await p.keyboard.press('Enter');await w(200);
    const pk=(await p.$$('#xs .pk')).length;
    ok(pk>4&&pk<40,'muskelfiguren virker med tastaturet: Enter på ryggen gir ryggøvelsene',pk);
    await h.close();await drop();
    ok(!p.errs.length&&!s.bad.length,'ingen feil i nettleseren',[...p.errs,...s.bad].join(' | '));
  }};
};
