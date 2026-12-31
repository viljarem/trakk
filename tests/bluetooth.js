// Bluetooth: tilkobling, brudd og gjenopptak, og styring av rulla. Enhetene styres med window.__bt (se helpers.js).
module.exports=({open,ok,txt,settle})=>{
  const bt=(p,f,a)=>p.evaluate(f,a),D=(p,k,f)=>p.evaluate(([k,f])=>__bt.dev[k][f],[k,f]);
  const pill=(p,id)=>p.evaluate(id=>{const c=document.getElementById(id).classList;return c.contains('on')?'på':c.contains('wait')?'venter':'av'},id);
  const start=async(browser,srv,sport='bike',o)=>{const p=await open(browser,srv.url,o);await p.click('#home [data-s='+sport+']');return p};
  const con=async(p,...ids)=>{for(const id of ids){await p.click('#'+id);await p.waitForFunction(id=>document.getElementById(id).classList.contains('on'),id)}};
  const samples=async p=>{await p.clock.runFor(6000);await settle(p);return p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('trakk');q.onsuccess=()=>{const g=q.result.transaction('kv').objectStore('kv').get('current');g.onsuccess=()=>{q.result.close();r(g.result?g.result.samples:[])}}}))};
  const sheet=async p=>await p.isVisible('#sheet')?(await txt(p,'shT'))+' | '+(await p.textContent('#shP')).replace(/\s+/g,' '):'';
  const clean=async p=>{ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));await p.context().close()};

  return {
  async tilkobling({browser,srv}){
    console.log('8. Bluetooth: tilkobling, brudd og gjenopptak');
    let p=await start(browser,srv);
    await bt(p,()=>{__bt.dev.hr.failN=2});await p.click('#cHr');await p.clock.runFor(6000);
    ok(await pill(p,'cHr')==='på'&&await D(p,'hr','n')===3&&await txt(p,'vH')==='142','feiler det første forsøket, prøver Tråkk igjen av seg selv',await D(p,'hr','n')+' forsøk, puls '+await txt(p,'vH'));
    await p.click('#cHr');
    ok(await sheet(p)==='Pulsbelte | HRM-Dual er tilkoblet. Batteri: 80 %','trykk på en tilkoblet sensor viser navn og batteri',await sheet(p));
    await p.click('#shNo');ok(await pill(p,'cHr')==='på','«Lukk» lar den være tilkoblet');
    await p.click('#cHr');await p.click('#shOk');await p.clock.runFor(60000);
    ok(await pill(p,'cHr')==='av'&&!await D(p,'hr','up')&&await txt(p,'vH')==='–','«Koble fra» slipper sensoren, og den kobles ikke til igjen');

    await bt(p,()=>{__bt.dev.hr.hang=true});await p.click('#cHr');await p.clock.runFor(2000);
    const during=await pill(p,'cHr');await p.clock.runFor(45000);
    ok(during==='venter'&&await pill(p,'cHr')==='av'&&/^Fikk ikke koblet til pulsbeltet \| Ta på beltet/.test(await sheet(p))&&await D(p,'hr','live')===0,'svarer sensoren aldri, gir Tråkk seg og sier hva du kan gjøre',await sheet(p));
    await bt(p,()=>{__bt.dev.hr.hang=false});await p.click('#shOk');await p.clock.runFor(1000);
    ok(await pill(p,'cHr')==='på','«Søk igjen» kobler til');

    /* velgeren */
    await bt(p,()=>{__bt.cancel=true});await p.click('#cPm');await settle(p);const quick=await sheet(p);
    await bt(p,()=>{__bt.hold=new Promise(r=>setTimeout(r,12000))});await p.click('#cPm');await p.clock.runFor(12500);
    ok(quick===''&&/^Fant du ikke wattmåleren\? \| Drei krankarmen/.test(await sheet(p)),'lukker du søkelisten med en gang, skjer ingenting, men har du lett en stund, kommer det tips',await sheet(p));
    await p.click('#shNo');
    await bt(p,()=>{__bt.cancel=false;__bt.hold=null;__bt.fail=['NotFoundError','Bluetooth adapter not available.']});await p.click('#cPm');await settle(p);
    ok(/Bluetooth er av på denne enheten/.test(await sheet(p)),'er Bluetooth av, står det i klartekst',await sheet(p));
    await p.click('#shNo');
    await bt(p,()=>{__bt.pick='th'});await p.click('#cVp');await p.clock.runFor(6000);
    ok(await pill(p,'cVp')==='av'&&/Heter den TymeHR, er det pulssensoren/.test(await sheet(p))&&!await D(p,'th','up'),'velger du pulssensoren fra Tymewear som pustesensor, sier Tråkk hvor den hører hjemme',await sheet(p));
    await p.click('#shNo');
    await p.click('#cHr');await p.click('#shOk');await p.click('#cHr');await p.clock.runFor(2000);
    ok(await pill(p,'cHr')==='på'&&await txt(p,'vH')==='99'&&!await D(p,'hr','up'),'og der virker den',await txt(p,'vH'));
    await bt(p,()=>{__bt.pick=null;__bt.dev.di.noSvc='000018ef-5348-494d-414e-4f5f424c4500'});await p.click('#cDi');await p.clock.runFor(8000);
    ok(/Fant ikke D-FLY på girsystemet/.test(await sheet(p))&&!await D(p,'di','up'),'mangler tjenesten, sier Tråkk hva som er feil og slipper enheten',await sheet(p));
    await p.click('#shNo');await clean(p);

    /* brudd midt i økta */
    p=await start(browser,srv);await con(p,'cTr','cHr','cCk','cVp');await p.click('#bStart');await p.clock.runFor(20000);
    ok(await txt(p,'vW')==='210'&&await txt(p,'vH')==='142'&&await txt(p,'vVe')==='30','rulle, puls og pust gir tall',[await txt(p,'vW'),await txt(p,'vH'),await txt(p,'vVe')].join(' '));
    await bt(p,()=>{for(const k of ['tr','hr','vp'])__bt.drop(k)});const told=await txt(p,'toast');await p.clock.runFor(100000);
    ok(/^Mistet .+\. Kobler til igjen …$/.test(told)&&await pill(p,'cHr')==='venter'&&[await txt(p,'vW'),await txt(p,'vH'),await txt(p,'vVe'),await txt(p,'vC')].every(x=>x==='–'),'faller sensorene ut, vises «–» og ikke siste verdi',told+' → '+[await txt(p,'vW'),await txt(p,'vH'),await txt(p,'vVe')].join(' '));
    let s=(await samples(p)).slice(-90);
    ok(s.length===90&&s.every(x=>x.w===0&&x.h===0&&x.c===0&&!x.ve),'og ingenting oppdiktet lagres i økta',JSON.stringify(s.at(-1)));
    await p.click('#cHr');const asks=await sheet(p);
    await bt(p,()=>{for(const k of ['tr','hr','vp'])__bt.back(k)});await p.clock.runFor(15000);
    ok(/^Pulsbelte \| Har mistet kontakten med HRM-Dual/.test(asks)&&await sheet(p)==='','arket om bruddet lukkes av seg selv når sensoren er tilbake',asks);
    ok((await Promise.all(['cTr','cHr','cVp'].map(x=>pill(p,x)))).join()==='på,på,på'&&await txt(p,'vW')==='210'&&await txt(p,'vH')==='142','etter nesten to minutter uten kontakt kobles alle til igjen uten at du gjør noe',await txt(p,'vW')+' W, '+await txt(p,'vH')+' bpm');
    ok(await bt(p,()=>Object.values(__bt.dev).every(d=>d.maxLive<=1)),'aldri mer enn én tilkobling om gangen per sensor');
    for(let i=0;i<3;i++){await bt(p,()=>__bt.blip('ck'));await p.clock.runFor(20000)}
    const w0=parseInt(await txt(p,'adjVal'));await bt(p,()=>{__bt.ck(1,0);__bt.ck(0,0)});
    ok(await pill(p,'cCk')==='på'&&parseInt(await txt(p,'adjVal'))===w0+10,'etter tre brudd gir ett trykk på Click fortsatt ett steg',w0+' → '+await txt(p,'adjVal'));
    await bt(p,()=>{const d=__bt.dev.ck;d.opMs=300;__bt.blip('ck')});await p.clock.runFor(1600);await bt(p,()=>{__bt.dev.ck.opMs=4;__bt.blip('ck')});await p.clock.runFor(15000);
    ok(await pill(p,'cCk')==='på','et brudd midt i oppsettet gjør ikke at tilkoblingen stopper opp');

    /* tilkoblet, men stille */
    const n0=await D(p,'hr','n');await bt(p,()=>{__bt.dev.hr.silent=true;document.getElementById('toast').textContent=''});await p.clock.runFor(50000);await bt(p,()=>{__bt.dev.hr.silent=false});await p.clock.runFor(15000);
    ok(await D(p,'hr','n')>n0&&await txt(p,'vH')==='142'&&await txt(p,'toast')==='','et belte som er tilkoblet uten å sende, kobles til på nytt i stillhet',(await D(p,'hr','n')-n0)+' ny tilkobling');
    await clean(p);

    /* en tilkobling som har hengt seg opp, avbrytes og prøves på nytt */
    p=await start(browser,srv);await con(p,'cHr');await bt(p,()=>{const d=__bt.dev.hr;d.hang=true;__bt.blip('hr')});await p.clock.runFor(3000);await bt(p,()=>{__bt.dev.hr.hang=false});await p.clock.runFor(62000);
    ok(await pill(p,'cHr')==='på'&&await txt(p,'vH')==='142','en tilkobling som har hengt seg opp, avbrytes og prøves på nytt',await D(p,'hr','n')+' forsøk');
    await clean(p);

    /* Android: en tilkobling som ikke lar seg avbryte, og som går gjennom etter at Tråkk har gitt seg. Blir den stående, er beltet opptatt og borte fra søket */
    p=await start(browser,srv);await bt(p,()=>Object.assign(__bt.dev.hr,{hang:true,seig:true}));await p.click('#cHr');await p.clock.runFor(50000);
    const gav=await sheet(p);await bt(p,()=>{const d=__bt.dev.hr;d.hang=false;d.wake()});await p.clock.runFor(1000);
    ok(/^Fikk ikke koblet til pulsbeltet/.test(gav)&&!await D(p,'hr','up')&&await D(p,'hr','live')===0,'kommer tilkoblingen etter at Tråkk har gitt seg, slippes beltet, så det kan finnes igjen',gav.slice(0,40));
    await p.click('#shOk');await p.clock.runFor(1000);ok(await pill(p,'cHr')==='på'&&await txt(p,'vH')==='142','og «Søk igjen» kobler til');
    await clean(p);
    p=await start(browser,srv);await bt(p,()=>Object.assign(__bt.dev.hr,{hang:true}));await p.click('#cHr');await p.clock.runFor(5000);await bt(p,()=>{__bt.dev.hr.hang=false});await p.clock.runFor(7000);
    ok(await pill(p,'cHr')==='på','henger det første forsøket, er et nytt i gang etter ti sekunder',await D(p,'hr','n')+' forsøk');await clean(p);
    p=await start(browser,srv);await bt(p,()=>{__bt.dev.hr.tyst=1});await p.click('#cHr');await p.clock.runFor(18000);
    ok(await pill(p,'cHr')==='på'&&await txt(p,'vH')==='142','kobler beltet til uten å vise tjenestene sine, prøver Tråkk på nytt av seg selv',await D(p,'hr','n')+' forsøk');await clean(p);
    /* to trykk før listen er oppe */
    p=await start(browser,srv);await bt(p,()=>{__bt.hold=new Promise(r=>setTimeout(r,3000));document.getElementById('cHr').click();document.getElementById('cHr').click();document.getElementById('cPm').click()});await p.clock.runFor(4000);
    ok(await bt(p,()=>__bt.maxOpen===1&&__bt.asked.length===1)&&await pill(p,'cHr')==='på','flere raske trykk åpner bare én søkeliste',await bt(p,()=>__bt.asked.length)+' søk');await clean(p);

    /* Android glemmer enheter som har vært borte en stund, og finner dem igjen når du søker */
    p=await start(browser,srv);await con(p,'cHr');await bt(p,()=>{const d=__bt.dev.hr;d.mode='android';__bt.drop('hr')});await p.clock.runFor(3000);
    const gone=await txt(p,'toast');await bt(p,()=>{__bt.dev.hr.range=true;__bt.cancel=true});await p.click('#cPm');await p.clock.runFor(300);
    ok(/^Finner ikke pulsbeltet\. Trykk på sensoren/.test(gone)&&await pill(p,'cHr')==='på','et nytt søk får ventende sensorer til å prøve igjen med en gang',gone);
    await clean(p);

    /* før økta er startet */
    p=await start(browser,srv);await con(p,'cTr');await p.clock.runFor(1000);
    const live=await bt(p,()=>{const a=document.getElementById('vW').textContent;__bt.drop('tr');return a+' → '+document.getElementById('vW').textContent});
    ok(live==='210 → –','tallene forsvinner i samme øyeblikk som sensoren, også når ingen økt går',live);
    await clean(p);

    /* rulla kan også stå som wattmåler. De to deler én forbindelse */
    p=await start(browser,srv);await bt(p,()=>{__bt.pick='tr'});await con(p,'cTr','cPm');await p.click('#cPm');await p.click('#shOk');await p.clock.runFor(3000);
    ok(await pill(p,'cPm')==='av'&&await pill(p,'cTr')==='på'&&await txt(p,'vW')==='210','kobler du fra wattmåleren, beholder rulla forbindelsen de deler');
    await clean(p);

    /* løp med pulsmål: Stryd skal synes selv om målet er puls */
    p=await start(browser,srv,'run');await con(p,'cSt','cHr');
    await bt(p,()=>loadWorkout({id:'puls',name:'Puls',sport:'run',segs:[{dur:600,lo:.8,hi:.85,kind:'hr',label:'Rolig'}]}));await p.click('#bStart');await p.clock.runFor(20000);
    ok(await txt(p,'lblW')==='Tempo · Stryd'&&await txt(p,'vW')==='5:00'&&await p.isVisible('#unitW b')&&await p.innerText('#unitW b')==='270 W'&&await p.isVisible('#vDelta')&&await txt(p,'vC')==='176','med pulsmål vises tempo, watt og kadens fra Stryd',await txt(p,'lblW')+' · '+await txt(p,'unitW'));
    await clean(p);

    /* løp: Stryd faller ut */
    p=await start(browser,srv,'run');await con(p,'cSt','cHr');await p.click('#bStart');await p.clock.runFor(20000);await bt(p,()=>__bt.drop('st'));await p.clock.runFor(60000);
    s=(await samples(p)).slice(-50);
    ok(s.every(x=>Math.abs(x.s-12)<.11&&x.w===0&&x.c===0)&&/12,0 km\/t/.test(await txt(p,'unitW')),'faller Stryd ut, fortsetter farten du hadde, uten oppdiktede watt og kadens',s.at(-1).s+' km/t');
    await bt(p,()=>__bt.back('st'));await p.clock.runFor(15000);
    ok(await pill(p,'cSt')==='på'&&await txt(p,'vC')==='176'&&await txt(p,'vWsrc')==='fart fra Stryd','og Stryd tar over igjen når den er tilbake',await txt(p,'vC')+' · '+await txt(p,'vWsrc'));
    await clean(p);
  },

  async skjerm({browser,srv}){
    console.log('Skjermen holdes våken');
    const p=await start(browser,srv,'run'),A=()=>p.evaluate(()=>__laas.filter(x=>!x.released).length),min=async n=>{await p.clock.fastForward(n*60000);await p.clock.runFor(1500)};
    /* låser som systemet kan slippe eller nekte, som i Chrome */
    await p.evaluate(()=>{window.__laas=[];window.__nei=false;navigator.wakeLock.request=async()=>{if(__nei)throw new DOMException('Nektet','NotAllowedError');const x=new EventTarget();x.released=false;x.release=async()=>{if(!x.released){x.released=true;x.dispatchEvent(new Event('release'))}};__laas.push(x);return x}});
    await p.clock.runFor(1500);ok(await A()===0,'løpeskjermen alene holder ikke skjermen våken');
    await con(p,'cHr');await p.clock.runFor(1500);ok(await A()===1,'pulsbelte koblet til: våken før økta er startet');
    await min(10);await p.evaluate(()=>dispatchEvent(new Event('pointerdown')));await min(10);ok(await A()===1,'et trykk gir et nytt kvarter');
    await min(6);ok(await A()===0,'slipper et kvarter etter siste trykk når økta ikke er startet');
    await p.click('#bStart');await p.clock.runFor(1500);for(let i=0;i<20;i++)await min(1);ok(await A()===1,'under økta: våken i tjue minutter uten et trykk');
    await p.evaluate(()=>__laas.at(-1).release());await p.clock.runFor(1500);ok(await A()===1,'slipper systemet låsen, tas den igjen');
    await p.evaluate(()=>{__nei=true;__laas.at(-1).release()});await p.clock.runFor(5000);const n=await A();await p.evaluate(()=>{__nei=false});await p.clock.runFor(12000);ok(n===0&&await A()===1,'sier systemet nei, prøves det igjen');
    await p.click('#bStop');await p.click('#shOk');await settle(p);await min(16);ok(await A()===0,'etter økta får skjermen slukne');
    await clean(p);
    const v=await start(browser,srv,'run');await v.click('#bView');await v.clock.runFor(1500);const g=await v.evaluate(()=>__awake);await v.click('#bFull');await v.waitForFunction(()=>document.fullscreenElement);await v.clock.runFor(1500);const f=await v.evaluate(()=>__awake);await v.click('#bView');await v.clock.runFor(1500);
    ok(g&&f&&!await v.evaluate(()=>__awake),'øktvisningen og fullskjerm uten sensor: våken til du lukker den');await clean(v);
  },

  async rulle({browser,srv}){
    console.log('9. Rulla og wattkilden');
    const W=p=>D(p,'tr','watts'),writes=p=>bt(p,()=>__bt.dev.tr.writes.map(w=>w.b.join(' ')).join(' | '));
    let p=await start(browser,srv,'bike',{settings:{ftp:250}});
    await con(p,'cTr');await p.clock.runFor(500);
    ok(await writes(p)==='0 | 7 | 5 150 0'&&await W(p)===150,'ber om kontroll, starter og setter målet, i den rekkefølgen',await writes(p));
    await bt(p,()=>{const d=__bt.dev.tr;d.writes=[];d.ackMs=300;for(let i=0;i<12;i++)document.getElementById('up').click()});await p.clock.runFor(2000);
    ok(await W(p)===270&&await D(p,'tr','overlap')===0&&(await D(p,'tr','writes')).length<=3,'raske trykk: venter på svar fra rulla og sender bare det siste målet',(await D(p,'tr','writes')).length+' kommandoer for 12 trykk → '+await W(p)+' W');
    await bt(p,()=>{const d=__bt.dev.tr;d.ackMs=20;d.owned=false;document.getElementById('up').click()});await p.clock.runFor(1500);
    ok(await W(p)===280,'mister Tråkk kontrollen over rulla, ber den om den igjen og sender målet på nytt',await W(p)+' W');

    /* pause, og slutt på økta */
    await p.click('#bStart');await p.clock.runFor(3000);const on=await W(p);await p.click('#bStart');await p.clock.runFor(500);const off=await W(p),awake=await p.evaluate(()=>__awake);await p.click('#bStart');await p.clock.runFor(500);
    ok(on===280&&off===125&&await W(p)===280,'i pause går rulla ned til halve FTP, og opp igjen når du fortsetter',[on,off,await W(p)].join(' → ')+' W');
    await p.click('#bStart');await p.clock.fastForward(16*60000);await p.clock.runFor(1000);
    ok(awake&&!await p.evaluate(()=>__awake),'skjermen holdes våken i pausen, men ikke lenger enn et kvarter');
    await p.click('#bStart');await p.clock.runFor(1000);ok(await p.evaluate(()=>__awake)&&await W(p)===280,'og igjen når du fortsetter');
    await bt(p,()=>__bt.drop('tr'));await p.clock.runFor(30000);await bt(p,()=>{__bt.dev.tr.watts=0;__bt.back('tr')});await p.clock.runFor(15000);
    ok(await W(p)===280&&await D(p,'tr','overlap')===0,'faller rulla ut, får den målet på nytt når den er tilbake',await W(p)+' W');
    await p.click('#bStop');await p.click('#shOk');await settle(p);await p.clock.runFor(500);
    ok(await W(p)===125&&await txt(p,'adjVal')==='125 W','når økta er lagret, blir motstanden lett',await W(p)+' W');
    await p.click('#cTr');await p.click('#shOk');await p.clock.runFor(1500);
    ok((await writes(p)).endsWith('| 1')&&await pill(p,'cTr')==='av'&&!await D(p,'tr','up'),'«Koble fra» nullstiller rulla først');
    await clean(p);

    /* en rulle som svarte tregt to ganger, regnes som stum. Svarer den igjen, venter Tråkk på svarene igjen */
    p=await start(browser,srv);await bt(p,()=>{__bt.dev.tr.ackMs=2600});await p.click('#cTr');await p.clock.runFor(12000);
    await bt(p,()=>{const d=__bt.dev.tr;d.ackMs=20;d.owned=false;document.getElementById('up').click()});await p.clock.runFor(1500);const w1=await W(p);
    await bt(p,()=>{__bt.dev.tr.owned=false;document.getElementById('up').click()});await p.clock.runFor(1500);
    ok(w1===160&&await W(p)===170,'en rulle som svarte tregt, får riktig mål også om den har glemt hvem som styrer',w1+' → '+await W(p)+' W');
    await clean(p);

    /* en annen app har rulla */
    p=await start(browser,srv);await bt(p,()=>{__bt.dev.tr.ctl='deny'});await con(p,'cTr');await p.clock.runFor(1000);
    ok(/^Rulla lar seg ikke styre \| .*i bruk av en annen app/.test(await sheet(p))&&await txt(p,'vW')==='210','nekter rulla styring, får du vite det, og watt vises likevel',await sheet(p));
    await p.click('#shOk');await bt(p,()=>{__bt.dev.tr.ctl='ok'});await p.clock.runFor(12000);
    ok(await W(p)===150&&await txt(p,'toast')==='Rulla tar imot motstand igjen','når den andre appen slipper, tar Tråkk over av seg selv',await W(p)+' W');
    await clean(p);

    /* rulle som aldri svarer på kommandoer, og en med lavere grense enn målet */
    p=await start(browser,srv);await bt(p,()=>{Object.assign(__bt.dev.tr,{ctl:'mute',max:400})});await p.click('#cTr');await p.clock.runFor(6000);
    await bt(p,()=>{for(let i=0;i<40;i++)document.getElementById('up').click()});await p.clock.runFor(1000);
    ok(await pill(p,'cTr')==='på'&&(await writes(p)).endsWith('5 144 1'),'en rulle som ikke svarer, styres likevel, og målet holdes innenfor det rulla tåler',await txt(p,'adjVal')+' → '+(await writes(p)).split(' | ').at(-1));
    await clean(p);

    /* wattkilde og pust */
    p=await start(browser,srv,'bike',{settings:{src:'pm'}});await con(p,'cTr','cPm','cVp');await p.clock.runFor(10000);
    const a=[await txt(p,'vW'),await txt(p,'vWsrc')].join(' ');await bt(p,()=>__bt.drop('pm'));await p.clock.runFor(8000);const b=[await txt(p,'vW'),await txt(p,'vWsrc')].join(' ');
    ok(a==='205 wattmåler'&&b==='210 rulle','faller wattmåleren ut, tar rulla over som kilde',a+' → '+b);
    await bt(p,()=>{const d=new DataView(new ArrayBuffer(17));d.setUint8(0,1);d.setUint32(1,9e5,true);d.setUint16(5,40,true);d.setUint16(7,40,true);d.setUint16(9,150,true);const x=[...new Uint8Array(d.buffer)];for(let i=0;i<8;i++)__bt.vp(x)});
    const rf=+(await txt(p,'vBr')).match(/RF (\d+)/)[1];ok(rf<45,'samme pust sendt åtte ganger telles én gang','RF '+rf);
    await bt(p,()=>{for(let i=1;i<=8;i++){const d=new DataView(new ArrayBuffer(17));d.setUint8(0,1);d.setUint32(1,9e5+25*i,true);d.setUint16(5,40,true);d.setUint16(7,60,true);d.setUint16(9,460,true);__bt.vp([...new Uint8Array(d.buffer)])}});
    ok(await txt(p,'vVe')==='276','harde pust i en makstest vises, også over 250',await txt(p,'vVe'));
    await bt(p,()=>{__bt.dev.pm.w=0;__bt.back('pm');__bt.emit('vp','40b50000-30b5-11e5-a151-feff819cdc90','40b50004-30b5-11e5-a151-feff819cdc90',[1,2,3])});await p.clock.runFor(8000);
    ok(await txt(p,'vW')==='0'&&await txt(p,'vWsrc')==='wattmåler','null watt fra wattmåleren er null, ikke et manglende tall',await txt(p,'vW')+' '+await txt(p,'vWsrc'));
    await clean(p);
  },

  async knapper({browser,srv}){
    console.log('10. Click og Di2');
    let p=await start(browser,srv);await con(p,'cTr','cCk','cDi');const val=async()=>parseInt(await txt(p,'adjVal'));
    await bt(p,()=>__bt.ck(1,0));await p.clock.runFor(2000);await bt(p,()=>__bt.ck(0,0));const held=await val();await p.clock.runFor(3000);
    ok(held>=200&&held<=230&&await val()===held,'pluss holdt inne på Click øker til du slipper','150 → '+held+' W');
    await bt(p,()=>__bt.ck(1,0));await p.clock.runFor(1000);await bt(p,()=>__bt.drop('ck'));const cut=await val();await p.clock.runFor(20000);
    ok(await val()===cut,'faller Click ut med knappen inne, stopper økningen',cut+' W → '+await val()+' W');
    await bt(p,()=>__bt.back('ck'));await p.clock.runFor(10000);const d0=await val();
    await bt(p,()=>{__bt.di(0x22,0x11,0xf0,0xf0,0xf0);__bt.di(0x23,0x42,0xf0,0xf0,0xf0)});ok(await val()===d0+20,'to raske trykk på Di2 er to steg',d0+' → '+await val());
    await bt(p,()=>__bt.di(0x24,0xf0,0x21,0xf0,0xf0));await p.clock.runFor(1000);const d1=await val();await bt(p,()=>__bt.drop('di'));await p.clock.runFor(10000);
    ok(d1<d0+10&&await val()===d1,'og Di2 holdt inne stopper også når den faller ut',d1+' W');
    await clean(p);

    /* Click v2: to løse knapper. Høyre har + (0x1000) og B (0x20), venstre − (0x100) */
    p=await start(browser,srv);await bt(p,()=>{__bt.pick='c2'});await p.click('#cCk');await p.clock.runFor(3000);
    ok(await pill(p,'cCk')==='på'&&/^Click v2 er tilkoblet\. Bruk den høyre/.test(await txt(p,'toast'))&&await bt(p,()=>__bt.dev.c2.writes.map(w=>w.b.length+':'+w.b.slice(6)).join())==='8:2,3','Click v2 kjennes igjen og startes riktig',await txt(p,'toast'));
    const at=async m=>{await bt(p,m=>{__bt.c2(m);__bt.c2(0)},m);return val()};
    const v=[await val(),await at(0x1000),await at(0x20),await at(0x20),await at(0x100)];
    ok(v.join()==='150,160,150,140,130','på v2 øker +, og B og − senker',v.join(' → '));
    await bt(p,()=>__bt.emit('c2',0xfc82,'00000002-19ca-4651-86e5-fa29dcdd09d1',[0xff,5,0,0xea,5]));const locked=await txt(p,'toast');await p.click('#cCk');
    ok(/bruk den høyre/.test(locked)&&/Zwift låser den venstre knappen/.test(await sheet(p)),'slutter den venstre knappen å sende, sier Tråkk hvorfor',locked);
    await p.click('#shNo');await bt(p,()=>{document.getElementById('toast').textContent=''});await p.clock.fastForward(60000);await p.clock.runFor(500);await bt(p,()=>__bt.drop('c2'));await p.clock.runFor(500);
    const asleep=[await pill(p,'cCk'),await txt(p,'toast')];await p.clock.runFor(312500);await bt(p,()=>__bt.back('c2'));await p.clock.runFor(1200);
    ok(asleep.join('|')==='venter|'&&await pill(p,'cCk')==='på'&&await txt(p,'toast')==='','en Click som sovner, gir ingen melding, og er tilbake i løpet av et sekund når den våkner fem minutter senere',await pill(p,'cCk'));
    await clean(p);
    p=await start(browser,srv);await bt(p,()=>{__bt.pick='c2';__bt.dev.c2.deaf=true});await p.click('#cCk');await p.clock.runFor(4000);
    ok(await pill(p,'cCk')==='på'&&await bt(p,()=>__bt.dev.c2.writes.map(w=>w.b.length).join())==='8,6'&&await bt(p,()=>/Click v2 svarte ikke på RideOn/.test(document.getElementById('log').textContent)),'svarer den ikke, prøver Tråkk begge måtene og skriver det i loggen');
    await clean(p);
  },

  async clickhjelp({browser,srv}){
    console.log('11. Click: kommer trykkene fram, og hvorfor ikke');
    const logg=p=>p.evaluate(()=>document.getElementById('log').textContent),trykk=(p,a,b)=>bt(p,([a,b])=>{__bt.ck(a,b);__bt.ck(0,0)},[a,b]);
    /* v1 som virker: arket viser trykket mens det står åpent */
    let p=await start(browser,srv);await con(p,'cCk');await p.clock.runFor(500);const t0=await txt(p,'toast');await p.click('#cCk');const s0=await sheet(p);await trykk(p,1,0);const s1=await sheet(p);await trykk(p,0,1);const s2=await sheet(p);
    ok(t0==='Click er tilkoblet. Trykk på + for å prøve'&&/Trykk på \+ på Click nå\. Kommer trykket fram, står det her/.test(s0)&&/Siste trykk: \+\. Click virker\.$/.test(s1)&&/Siste trykk: −\. Click virker\.$/.test(s2),'arket viser med en gang at trykket kom fram',[t0,s0.slice(0,90),s1,s2].join(' · '));
    await p.click('#shNo');await p.click('#cTr');await p.waitForFunction(()=>document.getElementById('cTr').classList.contains('on'));await p.click('#cTr');const r0=await sheet(p);await trykk(p,1,0);ok(await sheet(p)===r0,'arket til en annen sensor røres ikke',r0);await p.click('#shNo');
    await p.clock.runFor(15000);ok(!/sender ingenting/.test(await logg(p))&&/Click har fastvare 1\.1\.0/.test(await logg(p))&&(await logg(p)).match(/Click-melding: 37 /g).length===4,'loggen har fastvaren og de første trykkene, og ikke mer');
    /* der knappen ikke kan endre noe, sier Tråkk det i stedet for å tie */
    await p.click('#bHome');await bt(p,()=>{document.getElementById('toast').textContent=''});await trykk(p,1,0);const h1=await txt(p,'toast');await bt(p,()=>{document.getElementById('toast').textContent=''});await trykk(p,1,0);const h2=await txt(p,'toast');
    ok(h1==='Knappen virker. Åpne Sykkel for å endre watt eller gir'&&h2==='','på forsiden sier Tråkk at knappen virker, men ikke for hvert trykk',h1+' | '+h2);
    await clean(p);
    /* v1 med gammel fastvare: kobler til, men sender ingenting */
    p=await start(browser,srv);await bt(p,()=>Object.assign(__bt.dev.ck,{old:true,fw:'1.0.0'}));await con(p,'cCk');await p.clock.runFor(500);const g0=await txt(p,'toast');await p.click('#cCk');const g1=await sheet(p);
    ok(g0==='Click har gammel fastvare (1.0.0). Oppdater den i Zwift Companion'&&/sender ikke trykk \(fastvare 1\.0\.0\)/.test(g1)&&/Velg «Update Firmware»/.test(g1),'er fastvaren for gammel, står det hva du skal gjøre',g0+' · '+g1);
    await trykk(p,1,0);ok(/Siste trykk: \+\. Click virker/.test(await sheet(p)),'kommer trykket fram likevel, er det det som gjelder',await sheet(p));await clean(p);
    /* v1 som ikke oppgir fastvaren, og er taus */
    p=await start(browser,srv);await bt(p,()=>{const d=__bt.dev.ck;d.old=true;delete d.def.svc['180a']});await con(p,'cCk');await p.clock.runFor(9000);const n0=/sender ingenting/.test(await logg(p));await p.click('#cCk');await p.clock.runFor(6000);const n1=await sheet(p);
    ok(!n0&&/sender ikke trykk\. Da er den trolig for gammel/.test(n1)&&/Den må trolig oppdateres i Zwift Companion/.test(await txt(p,'toast')),'er den taus i tolv sekunder, sier Tråkk fra, og arket følger med',n1.slice(0,120));
    await bt(p,()=>{__bt.dev.ck.old=false});await p.clock.runFor(1500);ok(!/for gammel/.test(await sheet(p)),'og tar det tilbake når den begynner å sende');await clean(p);
    /* v1 som har begge tjenestene, startes som en v1 */
    p=await start(browser,srv);await bt(p,()=>{const s=__bt.dev.ck.def.svc,k=Object.keys(s).find(k=>/^00000001/.test(k)),[c2,c3,c4]=Object.keys(s[k]);s.fc82={[c2]:{},[c3]:{write:(D,c,b)=>setTimeout(()=>D.chars['fc82/'+c4].fire(new DataView(Uint8Array.from([...b.slice(0,6),1,3]).buffer)),20)},[c4]:{}}});await con(p,'cCk');await p.clock.runFor(2500);const w=await bt(p,()=>__bt.dev.ck.writes.map(w=>w.b.length).join());
    ok(w==='6'&&/^Click er tilkoblet/.test(await txt(p,'toast')),'en v1 med begge tjenestene startes som v1',w+' · '+await txt(p,'toast'));await clean(p);
    /* v2: begge knappene er våkne, men bare den høyre står i listen */
    p=await start(browser,srv);await bt(p,()=>{__bt.pick='c2'});await con(p,'cCk');const L=await bt(p,()=>__bt.shown.join());await p.click('#cCk');const a0=await sheet(p);await bt(p,()=>{__bt.c2(0x10);__bt.c2(0)});const a1=await sheet(p);await bt(p,()=>{__bt.c2(0x1000);__bt.c2(0)});const a2=await sheet(p);
    ok(L==='ck,c2'&&/Bruk den høyre av de to/.test(a0)&&/den knappen er ikke i bruk\. \+ øker, og B senker/.test(a1)&&/Siste trykk: \+/.test(a2),'den venstre på v2 vises ikke i listen, og en knapp uten oppgave sier fra i arket',L+' · '+a1);
    await clean(p);
  }};
};
