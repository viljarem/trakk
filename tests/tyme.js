/* Tyme-soner: tallene fra terskeltesten inn i Tråkk, og soneprofilene på intervals.icu.
   Alt går mot et liksom-intervals.icu (icu.js) med de samme reglene som nettsiden deres, og alle tall er oppdiktet. */
const {isDeepStrictEqual:eq}=require('util');
const {mockDevices}=require('./helpers'),icu=require('./icu');
const copy=o=>JSON.parse(JSON.stringify(o));

module.exports=({ok,txt,settle})=>({
  async tyme({browser,srv}){
    console.log('Tyme-soner: arket, lenken og egne soneprofiler på intervals.icu');
    const d=new Date(),today=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    /* utøveren har fra før en gammel pusteprofil på løping, og et diagram som tilfeldigvis har samme kode som vår profil */
    const icuNew=()=>{const s=icu.make(today);
      s.items=[{id:501,type:'ZONES',name:'Gamle pustesoner',description:'Ikke rør',visibility:'PRIVATE',index:4,content:{code:'GamlePust',color:'#333333',stream_type:'tidal_volume_min',anchor:'none',zones:[{id:'1',name:'Z1',start:0,end:70},{id:'2',name:'Z2',start:70,end:null}]}},
        {id:502,type:'ACTIVITY_CHART',name:'Et diagram',visibility:'PRIVATE',index:9,content:{code:'TymeRunVE',script:'x'}}];
      Object.assign(s.sport[1],{custom_zones_ids:[501],activity_charts:{home:[{id:'map'}],power:[{id:'power-zones'},{id:'cz-GamlePust'},{id:'power-curves'}],hr:[{id:'hr-curves'}],pace:null,data:[{id:'interval-table',width:'100%'}]}});
      return s};
    const open=async(s,{vp={width:1280,height:800},set={},hash='',touch}={})=>{
      const c=await browser.newContext({viewport:vp,isMobile:!!touch,hasTouch:!!touch,colorScheme:'light'}),p=await c.newPage();p.errs=[];p.hits=0;p.on('pageerror',e=>p.errs.push(e.message));p.on('request',r=>{if(/intervals\.icu/.test(r.url()))p.hits++});
      await icu.mount(c,s);await p.addInitScript(mockDevices);
      await p.addInitScript(x=>{if(!localStorage.getItem('trakk.settings'))localStorage.setItem('trakk.settings',JSON.stringify(x))},{v:2,key:'testkey',speak:false,...set});
      await p.goto(srv.url+hash);await settle(p);return p};
    const S=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('trakk.settings'))),shut=async(...P)=>{const e=P.flatMap(p=>p.errs);ok(!e.length,'ingen feil i nettleseren',e.join(' | '));for(const p of P)await p.context().close()};
    const inn=async(p,sp)=>{await p.click('#home [data-s='+sp+']');await p.click('.tabs [data-t=innst]')};
    const cells=p=>p.$$eval('.tyt tbody tr',L=>L.map(r=>[...r.querySelectorAll('input')].map(i=>i.value).join(' ')).join(' | '));
    const fill=async(p,k,v)=>{for(let i=0;i<4;i++)await p.fill(`[data-k="${k}${i}"]`,String(v[i]))},go='#xs [data-x=go]',err=async p=>await p.isVisible('.tye')?(await p.textContent('.tye')).trim():'';
    const ready=p=>p.waitForFunction(()=>document.getElementById('xsT').textContent==='Soneprofilene er klare',null,{timeout:8000}).then(()=>true,()=>false),failed=async p=>{await p.waitForFunction(()=>{const e=document.querySelector('.tye');return e&&!e.hidden},null,{timeout:8000}).catch(()=>{});return err(p)};
    const item=(s,c)=>s.items.find(x=>x.type==='ZONES'&&x.content.code===c),lim=it=>it.content.zones.map(z=>[z.start,z.end].join('–')).join(' '),wrote=s=>s.log.map(l=>l.m+' '+l.path.replace(/\/\d+$/,'/#')).join(', ');

    /* løping på Mac: arket, feil i tallene, og tre nye profiler */
    let s=icuNew();const before=copy(s);
    let p=await open(s,{set:{veEr:58,ve1r:84,ve2r:110,veTr:131,veE:50,ve1:70,ve2:90,veT:105}});await inn(p,'run');await p.click('#bTyme');await p.waitForSelector('.tyt');
    ok(await txt(p,'xsT')==='Tyme-soner, løping'&&await cells(p)==='58 84 110 131 |     |    ','arket viser VE-tallene som alt ligger i Tråkk',await cells(p));
    await fill(p,'h',[121,141,'',172]);await p.click(go);
    ok(/alle fire tallene for puls/.test(await err(p))&&await p.evaluate(()=>document.activeElement.dataset.k==='h2'),'mangler et tall, sier Tråkk hvor',await err(p));
    await fill(p,'h',[121,141,138,172]);await p.click(go);const e1=await err(p);await fill(p,'h',[121,141,166,172]);
    await fill(p,'p',['7:10','5:35','6:45','4:20']);await p.click(go);const e2=await err(p);await fill(p,'p',['7:10','5:35','4:75','4:20']);await p.click(go);const e3=await err(p);
    ok(/puls må stige/.test(e1)&&/raskere mot høyre/.test(e2)&&/som 5:20/.test(e3)&&!s.log.length,'tall i feil rekkefølge stoppes, og ingenting er sendt',[e1,e2,e3].join(' '));
    await fill(p,'p',['710','5.35','4,40','4:20']);await p.press('[data-k=p3]','Tab');
    ok(/\| 7:10 5:35 4:40 4:20$/.test(await cells(p)),'tempo kan skrives uten kolon',await cells(p));
    await p.click(go);const r1=await ready(p),ve=item(s,'TymeRunVE'),hr=item(s,'TymeRunHR'),pa=item(s,'TymeRunPace');
    ok(r1&&ve&&hr&&pa&&(await p.$$eval('.tyk li',l=>l.map(x=>x.textContent.trim()).join()))==='Tyme løp VE,Tyme løp puls,Tyme løp tempo','tre profiler lages: VE, puls og tempo',r1?wrote(s):await err(p));
    ok(lim(ve)==='0–58 58–84 84–110 110–131 131–'&&lim(hr)==='0–121 121–141 141–166 166–172 172–'&&lim(pa)==='0–2.3256 2.3256–2.9851 2.9851–3.5714 3.5714–3.8462 3.8462–','sonene har grensene fra testen, og tempo i meter per sekund',lim(pa));
    ok([ve,hr,pa].every(x=>x.visibility==='PRIVATE'&&x.content.anchor==='none'&&x.content.zones.length===5&&x.content.zones[2].name==='Z3 Tempo')&&ve.content.stream_type==='tidal_volume_min'&&hr.content.stream_type==='heartrate'&&pa.content.stream_type==='velocity_smooth'&&pa.content.use_pace_units&&!ve.content.use_pace_units&&hr.content.round_zones_down&&!ve.content.round_zones_down&&[ve,hr,pa].map(x=>x.index).join()==='5,6,7','de er private, og hver følger sin datastrøm');
    const run=s.sport[1],ch=l=>(run.activity_charts[l]||[]).map(x=>x.id).join(' ');
    ok(eq(run.custom_zones_ids,[501,ve.id,hr.id,pa.id])&&ch('power')==='power-zones cz-TymeRunVE cz-GamlePust power-curves'&&ch('hr')==='hr-curves cz-TymeRunVE cz-TymeRunHR'&&ch('pace')==='pace-zones cz-TymeRunPace cz-TymeRunVE pace-histogram pace-curves','de slås på for løping, rett etter de vanlige sonene',[ch('power'),ch('hr'),ch('pace')].join(' | '));
    const rest=({custom_zones_ids,activity_charts,...o})=>({...o,home:activity_charts&&activity_charts.home,data:activity_charts&&activity_charts.data});
    ok(eq(rest(run),rest(before.sport[1]))&&eq(s.sport[0],before.sport[0])&&eq(s.sport[2],before.sport[2])&&eq(s.items.slice(0,2),before.items)&&s.log.length===4&&!s.bad.length,'terskler, vanlige soner, andre idretter og gamle profiler er urørt',wrote(s)+' '+s.bad.join());
    ok(s.log[3].q==='?recalcHrZones=false','pulssonene der regnes ikke om',s.log[3].q);
    let q=await S(p);
    ok([q.veEr,q.ve1r,q.ve2r,q.veTr].join()==='58,84,110,131'&&[q.veE,q.veT].join()==='50,105'&&eq(q.ty,{run:{h:[121,141,166,172],p:[430,335,280,260]}}),'tallene ligger også i Tråkk, og bare for løping',JSON.stringify(q.ty));

    /* nye tall: samme profil oppdateres, og det utøveren har endret selv, beholdes */
    await p.click('#xs [data-x=close]');ve.name='Pust på mølla';ve.content.zones[0].color='#123456';s.log.length=0;const ids=s.items.map(x=>x.id).join();
    await p.click('#bTyme');const again=await cells(p);await p.fill('[data-k=v2]','112,5');await p.click(go);const r2=await ready(p);
    ok(r2&&again==='58 84 110 131 | 121 141 166 172 | 7:10 5:35 4:40 4:20'&&s.items.map(x=>x.id).join()===ids&&wrote(s)==='PUT /custom-item/#'&&lim(ve)==='0–58 58–84 84–112.5 112.5–131 131–','nye tall oppdaterer profilen i stedet for å lage en til',wrote(s)+' · '+lim(ve));
    ok(ve.name==='Pust på mølla'&&ve.content.zones[0].color==='#123456'&&/Pust på mølla/.test(await p.innerText('.tyk')),'navn og farger du har endret der, beholdes',ve.name);
    await p.click('#xs [data-x=close]');s.log.length=0;await p.click('#bTyme');await p.click(go);await ready(p);
    ok(!s.log.length,'er tallene de samme, sendes ingenting');
    await p.click('#xs [data-x=close]');ok(await p.inputValue('#sVe2')==='112.5','feltene i Innstillinger følger med',await p.inputValue('#sVe2'));

    /* en annen enhet henter dem */
    const t=await open(s,{vp:{width:800,height:1170},touch:true,set:{veE:41,ve1:61,ve2:81,veT:101}});await inn(t,'run');await t.tap('#bFtp');await settle(t);await t.waitForTimeout(300);
    ok(/puls 172, VE 58\/84\/112,5\/131$/.test(await txt(t,'toast'))&&await t.inputValue('#sVe2')==='112.5'&&await t.inputValue('#sLthr')==='172','«Hent terskler» tar med VE fra profilen til en ny enhet',await txt(t,'toast'));
    q=await S(t);ok(eq(q.ty.run,{h:[121,141,166,172],p:[430,335,280,260]})&&q.ve2===81,'sammen med puls og tempo, og sykkel er urørt',JSON.stringify(q.ty));
    await t.tap('#bHome');await inn(t,'bike');await t.tap('#bFtp');await settle(t);await t.waitForTimeout(300);
    ok(await txt(t,'toast')==='Hentet FTP 260 W, puls 168'&&await t.inputValue('#sVe2')==='81','uten sykkelprofil hentes det vanlige, og VE står som før',await txt(t,'toast'));
    await shut(p,t);

    /* lenke med tallene: arket åpnes utfylt, og ingenting skjer før du trykker */
    s=icuNew();const H='#tyme=run&ve=58,84,110.5,131&puls=121,141,166,172&tempo=7:10,5:35,4:40,4:20';
    p=await open(s,{vp:{width:390,height:844},touch:true,hash:H});
    ok(await p.isVisible('#xs')&&await p.isVisible('#home')&&await cells(p)==='58 84 110,5 131 | 121 141 166 172 | 7:10 5:35 4:40 4:20','lenken åpner arket ferdig utfylt',await cells(p));
    ok(!(await p.evaluate(()=>location.href)).includes('#')&&!(await S(p)).ve2r&&!s.log.length,'tallene er borte fra adressen, og ingenting er lagret eller sendt');
    await p.tap(go);const r3=await ready(p);ok(r3&&(await S(p)).ve2r===110.5&&s.items.length===5,'ett trykk lagrer og lager profilene',wrote(s));
    await p.tap('#xs [data-x=close]');await p.evaluate(()=>{location.hash='#tyme=bike&watt=140,180,230,260'});await settle(p);
    ok(await txt(p,'xsT')==='Tyme-soner, sykling'&&await cells(p)==='    |     | 140 180 230 260','lenken virker også når Tråkk er åpen, her for sykling',await cells(p));
    await p.evaluate(()=>{location.hash='#tyme=ski&ve=1,2,3,4'});await settle(p);ok(await txt(p,'toast')==='Tråkk forstår ikke lenken','ukjent idrett avvises',await txt(p,'toast'));
    await p.evaluate(()=>{window.__x=0;location.hash='#tyme=run&ve='+encodeURIComponent('"><img src=x onerror=__x=1>,2,3,4')});await settle(p);await p.tap(go);
    ok(/Sjekk VE ved Endurance/.test(await err(p))&&await p.evaluate(()=>!window.__x&&!document.querySelector('#xsB img')),'rare tegn i lenken blir bare tekst',await err(p));
    await shut(p);

    /* uten nøkkel, og nøkkel som ikke virker */
    s=icuNew();p=await open(s,{set:{key:''},hash:H});const b0=(await p.textContent(go)).trim();await p.click(go);await settle(p);
    ok(b0==='Lagre'&&!p.hits&&!(await p.isVisible('#xs'))&&(await S(p)).ve2r===110.5&&/løping er lagret/.test(await txt(p,'toast')),'uten API-nøkkel lagres tallene bare i Tråkk',b0+' · '+await txt(p,'toast'));
    await inn(p,'run');await p.click('#bTyme');await p.waitForSelector('.tyt');await fill(p,'p',['','','','']);await p.click(go);await p.click('#bTyme');await p.waitForSelector('.tyt');const c1=await cells(p);
    for(const k of 'vh')await fill(p,k,['','','','']);await p.click(go);
    ok(c1==='58 84 110,5 131 | 121 141 166 172 |    '&&/minst én rad/.test(await err(p)),'en rad du tømmer, blir borte, men alt kan ikke være tomt',c1+' · '+await err(p));
    await shut(p);

    /* feil fra intervals.icu */
    s=icuNew();s.fail.push({m:'POST',path:/custom-item/,n:1,how:403,error:'Krever abonnement'});p=await open(s,{hash:H});await p.click(go);let m=await failed(p);
    ok(/intervals\.icu svarte 403: Krever abonnement\. Tallene er lagret/.test(m)&&(await S(p)).ve2r===110.5&&await p.isEnabled(go)&&s.items.length===2,'sier intervals.icu nei, får du vite hvorfor, og tallene er trygge',m);
    s.fail.push({m:'POST',path:/custom-item/,n:1,how:'after'});await p.click(go);await p.waitForFunction(()=>/kontakt/.test(document.querySelector('.tye').textContent));m=await err(p);const lost=s.items.length;await p.click(go);const r4=await ready(p);
    ok(/Fikk ikke kontakt/.test(m)&&lost===3&&r4&&s.items.length===5&&s.sport[1].custom_zones_ids.length===4,'blir svaret borte, fortsetter neste trykk uten å lage to like',m);
    await p.click('#xs [data-x=close]');await shut(p);
    s=icuNew();s.onItem=o=>{o.content.zones[1].end=99};p=await open(s,{hash:H});await p.click(go);m=await failed(p);
    ok(/Profilen for VE kom ikke riktig fram/.test(m)&&eq(s.sport[1],icuNew().sport[1]),'ligger det andre grenser der enn de som ble sendt, slås profilen ikke på',m);await p.context().close();
    s=icuNew();s.onSport=o=>{o.custom_zones_ids=[501]};p=await open(s,{hash:H});await p.click(go);m=await failed(p);ok(/laget, men ble ikke slått på for løping/.test(m),'slås de ikke på, sier Tråkk fra',m);await p.context().close();
    s=icuNew();s.onSport=o=>{o.ftp=1};p=await open(s,{hash:H});await p.click(go);m=await failed(p);ok(/endret også ftp for løping/.test(m),'endres noe annet i oppsettet, sier Tråkk fra',m);await p.context().close();
    s=icuNew();Object.assign(s.sport[1],{updated:'a',mmp_model:{ftp:300}});s.onSport=o=>{Object.assign(o,{updated:'b',mmp_model:{ftp:301}})};p=await open(s,{hash:H});await p.click(go);ok(await ready(p),'det intervals.icu regner ut selv, gir ikke falsk alarm',await err(p));await p.context().close();
    s=icuNew();s.fail.push({m:'GET',path:/custom-item/,n:9,how:401});p=await open(s,{hash:H});await p.click(go);m=await failed(p);ok(/godtok ikke API-nøkkelen/.test(m),'feil nøkkel forklares',m);await p.context().close();

    /* sykkel på en liten telefon: egne profiler med watt, og alt får plass */
    s=icuNew();p=await open(s,{vp:{width:360,height:640},touch:true});await inn(p,'bike');await p.tap('#bTyme');await p.waitForSelector('.tyt');await fill(p,'v',[50,70,90,105]);await fill(p,'h',[115,135,158,164]);await fill(p,'w',[140,180,230,260]);
    const fit=await p.evaluate(()=>{const r=e=>e.getBoundingClientRect(),I=[...document.querySelectorAll('.tyt input')].map(r),b=r(document.querySelector('.xsbox')),g=r(document.querySelector('#xs [data-x=go]')),H=[...document.querySelectorAll('.tyt th')];
      return {smal:Math.round(Math.min(...I.map(x=>x.width))),lav:Math.min(...I.map(x=>x.height)),inne:I.every(x=>x.left>=b.left&&x.right<=b.right),knapp:g.bottom<=innerHeight,side:document.documentElement.scrollWidth<=innerWidth,tekst:H.every(h=>h.scrollWidth<=h.clientWidth+1)}});
    ok(fit.smal>=44&&fit.lav>=44&&fit.inne&&fit.knapp&&fit.side&&fit.tekst,'på en liten telefon får tabellen og knappen plass',JSON.stringify(fit));
    await p.tap(go);const r5=await ready(p),pw=item(s,'TymeRidePower'),ride=s.sport[0];
    ok(r5&&s.items.slice(2).map(x=>x.content.code).join()==='TymeRideVE,TymeRideHR,TymeRidePower'&&lim(pw)==='0–140 140–180 180–230 230–260 260–'&&pw.content.round_zones_down&&pw.content.stream_type==='watts','sykkel får egne profiler, med watt i stedet for tempo',r5?lim(pw):await err(p));
    ok(ride.custom_zones_ids.length===3&&ride.activity_charts.power.map(x=>x.id).join(' ')==='power-zones cz-TymeRidePower cz-TymeRideVE power-histogram power-curves power-hr power-hr-trace lr-balance'&&eq(s.sport[1],icuNew().sport[1])&&!s.bad.length,'standardvisningen på intervals.icu er med når den må skrives ut',ride.activity_charts.power.map(x=>x.id).join(' '));
    await shut(p);
  }
});
