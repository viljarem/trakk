// Styrkemaler på tvers av enheter: to nettlesere med samme nøkkel, og biblioteket på et liksom-intervals.icu mellom dem. Alt innhold er oppdiktet.
const NAVN=[...require('fs').readFileSync(require('path').join(__dirname,'../index.html'),'utf8').matchAll(/^  \['(\w+)','([^']+)','([wbt])','[sc]',\d,\[/gm)].map(m=>[m[2],m[3]]);

const J=JSON.stringify;
module.exports=({open,ok,txt,settle,waitFor})=>({
  async maler({browser,srv}){
    console.log('Styrkemaler i biblioteket på intervals.icu');
    const sky={fold:[],nr:5000,log:[],syk:0,taus:0,tid:0,liste:0};
    const naa=()=>new Date(Date.now()+sky.tid).toISOString().replace(/\.\d+Z$/,''),barn=()=>sky.fold.filter(f=>/^Tråkk( styrke)?$/.test(f.name)&&!f.owner).flatMap(f=>f.children),ok1=(f,b)=>{const w={id:++sky.nr,days:null,tags:null,moving_time:null,indoor:false,...b,updated:naa()};delete w.folder_id;f.children.push(w);return w};
    const mappe=(name,children,x={})=>{const f={id:++sky.nr,type:'FOLDER',name,description:'',owner:null,children:[],...x};sky.fold.push(f);for(const c of children)ok1(f,{type:'WeightTraining',...c});return f};
    const icu=(n,q)=>{const p=new URL(q.url()).pathname.replace(/^\/api\/v1\/athlete\/[^/]+/,''),m=q.method(),B=/^\/(folders|workouts)/.test(p)&&q.postData()?q.postDataJSON():null,j=(status,b)=>({status,body:b===undefined?'':JSON.stringify(b)});let x;
      if(!/^\/(folders|workouts)/.test(p))return j(200,[]);
      if(m==='GET')sky.liste++;else sky.log.push([m,p,B]);
      if(sky.syk)return j(503,{});
      const ut=(s,b)=>{if(sky.taus&&m!=='GET'){sky.taus--;return j(502,{})}return j(s,b)};
      if(p==='/folders'&&m==='GET')return j(200,sky.fold);
      if(p==='/folders'){const f={id:++sky.nr,owner:null,children:[],...B};sky.fold.push(f);return ut(200,f)}
      if((x=p.match(/^\/folders\/(\d+)$/))&&m==='PUT'){const f=sky.fold.find(f=>f.id===+x[1]);if(!f)return j(404,{});Object.assign(f,B);return ut(200,{...f,children:undefined})}
      if(p==='/workouts/bulk'){const o=B.map(b=>{const f=sky.fold.find(f=>f.id===b.folder_id&&!f.owner);return f&&ok1(f,b)});return o.every(Boolean)?ut(200,o):j(403,{})}
      if(x=p.match(/^\/workouts\/(\d+)$/)){const f=sky.fold.find(f=>!f.owner&&f.children.some(c=>c.id===+x[1])),c=f&&f.children.find(c=>c.id===+x[1]);if(!c)return j(404,{});
        if(m==='DELETE'){f.children.splice(f.children.indexOf(c),1);return ut(200,undefined)}for(const k in B)if(B[k]!=null)c[k]=B[k];c.updated=naa();return ut(200,c)}
      return j(404,{})};
    const tpl=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('trakk.strTpl')||'null')||[]),ex=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('trakk.strEx')||'[]'));
    const ro=async p=>{for(let k=0;k<4;k++)await settle(p)},hent=async p=>{const n=sky.liste;await p.click('#bFetch');await waitFor(()=>sky.liste>n);await ro(p)};
    const dev=async(ls={},o={})=>{const p=await open(browser,srv.url,{settings:{key:'liksom',auto:true,...o},icu});if(Object.keys(ls).length){await p.evaluate(l=>{for(const k in l)localStorage.setItem('trakk.'+k,JSON.stringify(l[k]))},ls);await p.reload();await ro(p)}return p};
    const styrke=async p=>{if(await p.isVisible('#home [data-s=str]'))await p.click('#home [data-s=str]');await p.click('.tabs [data-t=okter]');await ro(p)},kort=(p,i=0)=>p.$$eval('#slist .card',a=>a.map(c=>[c.querySelector('h3').textContent,c.querySelector('.src').textContent,c.querySelector('.exl').textContent]));
    const navn=async p=>(await kort(p)).map(k=>k[0]);

    /* en enhet som er brukt før dette fantes: en egen mal og to egne øvelser, uten noe merke på dem */
    const A=await dev({strTpl:[{id:'tgml',name:'Beinøkt',items:[{ex:'squat',sets:4,v:6,rest:150},{ex:'cgml',sets:3,v:12,rest:60,tip:'rolig ned (3 s)'},{ex:'plank',sets:3,v:40,rest:45}]},{id:'t2',name:'Kjerne',items:[{ex:'plank',sets:3,v:45,rest:30},{ex:'sideplank',sets:2,v:30,rest:30},{ex:'deadbug',sets:3,v:10,rest:30},{ex:'birddog',sets:2,v:10,rest:30},{ex:'bridge',sets:3,v:15,rest:30},{ex:'rtwist',sets:3,v:20,rest:30}]}],strTpl3:true,
      strEx:[{id:'cgml',n:'Kabeldrag: smal 45°',k:'w',g:'s',sd:true,wt:false,f:[65534,null],a:'',c:1,mu:['rygg','biceps']},{id:'cb',n:'21s-heng',k:'t',g:'s',sd:false,wt:false,f:[65534,null],a:'',c:1}]});
    await waitFor(()=>barn().length>0);await ro(A);
    ok(sky.fold.length===1&&sky.fold[0].type==='FOLDER'&&barn().length===1&&barn()[0].type==='WeightTraining'&&barn()[0].name==='Beinøkt'&&barn()[0].description==='- Knebøy 4x6 pause 150 s\n- Kabeldrag: smal 45° 3x12 pause 60 s (rolig ned (3 s))\n- Planke 3x40s pause 45 s','din egen mal legges i mappa «Tråkk», og malen som følger med, sendes ikke',barn()[0]&&barn()[0].description);
    ok(barn()[0].moving_time>=1200&&/Egne øvelser i Tråkk:\n- Kabeldrag: smal 45°: vekt · per side · styrke · øver rygg\+biceps\n- 21s-heng: tid · styrke/.test(sky.fold[0].description),'egne øvelser står i beskrivelsen av mappa',sky.fold[0].description);
    const n0=sky.log.length;await styrke(A);await hent(A);ok(sky.log.length===n0&&(await tpl(A))[0].id==='tgml'&&!(await tpl(A))[0].ny,'og ingenting sendes en gang til');

    /* en ny enhet */
    const B=await dev();ok(sky.log.length===n0&&!(await tpl(B)).length,'på forsiden hentes ikke malene ennå');await styrke(B);
    ok((await navn(B)).join()==='Beinøkt,Helkropp styrke,Kjerne,Ettbeins beinstyrke,Fri styrkeøkt'&&/^1 mal er hentet/.test(await txt(B,'toast')),'en annen enhet får malen når du går inn på Styrke',(await navn(B)).join()+' · '+await txt(B,'toast'));
    const eb=await ex(B),k1=eb.find(e=>/smal/.test(e.n));ok(eb.length===2&&k1.k==='w'&&k1.sd===true&&k1.mu.join()==='rygg,biceps'&&eb.find(e=>/21s/.test(e.n)).k==='t','med de egne øvelsene: type, per side og muskler',JSON.stringify(eb));
    await B.click('#slist [data-st^="w"]');ok(/Kabeldrag: smal 45°/.test(await B.innerText('#qList'))&&/rolig ned \(3 s\)/.test(await B.innerText('#qList'))&&(await B.$$('.qx[data-i="0"] .qrow:not(.hd)')).length===4,'og den kan startes der');await B.click('#qEnd');await B.click('#xs [data-x=drop]');await ro(B);

    /* endre på den ene, se det på den andre */
    await B.locator('#slist [data-se^="w"]').click();await B.fill('.ted[data-k="0"] [data-t=sets]','5');await B.click('#xs [data-x=save]');await ro(B);
    ok(/^- Knebøy 5x6/.test(barn()[0].description)&&barn().length===1&&sky.log.filter(x=>x[0]==='POST'&&/bulk/.test(x[1])).length===1,'en endring oppdaterer den samme økta',barn()[0].description.split('\n')[0]);
    await hent(A);ok((await tpl(A)).find(t=>t.id==='tgml').items[0].sets===5&&(await tpl(A)).length===2,'og kommer fram på den første enheten');
    /* en av malene som følger med, endres */
    await A.click('#slist [data-se="t2"]');await A.fill('#edN','Kjerne kort');await A.click('#xs [data-x="er:5"]');await A.click('#xs [data-x=save]');await ro(A);await hent(B);
    ok(barn().length===2&&(await navn(B)).slice(0,2).join()==='Kjerne kort,Beinøkt','en innebygd mal du endrer, blir med',(await navn(B)).join());
    await A.click('#slist [data-se="t2"]');await A.fill('#edN','Kjerne');await A.click('#xs [data-x=save]');await ro(A);
    const Cc=await dev();await styrke(Cc);ok((await navn(Cc)).join()==='Beinøkt,Helkropp styrke,Kjerne,Ettbeins beinstyrke,Fri styrkeøkt'&&(await tpl(Cc)).find(t=>t.id==='t2').items.length===5,'og på en ny enhet erstatter den den som følger med, så den ikke står to ganger',(await navn(Cc)).join());

    /* uten nett, og et svar som ikke kommer fram */
    sky.syk=1;await styrke(A);await A.click('#bNewTpl');await A.fill('#edN','Overkropp');await A.click('#xs [data-x=add]');await A.locator('#xs .pk',{hasText:/^Benkpress/}).first().click();await A.click('#xs [data-x=save]');await ro(A);
    ok(/ikke lagret på intervals.icu ennå/.test((await kort(A)).find(k=>k[0]==='Overkropp')[1])&&barn().length===2,'uten kontakt sier Tråkk at malen ikke er lagret der ennå',(await kort(A)).find(k=>k[0]==='Overkropp')[1]);
    await A.reload();await ro(A);sky.syk=0;sky.taus=1;await A.evaluate(()=>dispatchEvent(new Event('online')));await waitFor(()=>barn().length===3);await ro(A);await styrke(A);await hent(A);await ro(A);
    ok(barn().filter(c=>c.name==='Overkropp').length===1&&(await navn(A)).filter(n=>n==='Overkropp').length===1&&!(await tpl(A)).some(t=>t.ny),'når nettet er tilbake, sendes den én gang, også når svaret blir borte');

    /* endret på intervals.icu, og endret begge steder */
    const ov=barn().find(c=>c.name==='Overkropp');ov.description='Varm opp skuldrene\n\n- Benkpress 5x5 72,5 kg pause 3 min\n- Nedtrekk 3x8-12';ov.updated=naa();await hent(A);
    const to=(await tpl(A)).find(t=>t.name==='Overkropp');ok(to.note==='Varm opp skuldrene'&&to.items[0].kg===72.5&&to.items[0].rest===180&&to.items[1].v===8&&to.items[1].tip==='8–12 reps','rettes økta på intervals.icu, følger malen etter, med vekt og merknad',JSON.stringify(to));
    await A.locator('#slist .card',{hasText:'Overkropp'}).locator('[data-st]').click();ok(await A.getAttribute('.qrow[data-i="0"][data-j="0"] [data-f=kg]','placeholder')==='72,5'&&/Varm opp skuldrene/.test(await A.innerText('#qNote')),'vekta i malen blir forslaget i økta');await A.click('#qEnd');await A.click('#xs [data-x=drop]');await ro(A);
    await styrke(A);await A.locator('#slist .card',{hasText:'Overkropp'}).locator('[data-se]').click();await A.fill('.ted[data-k="0"] [data-t=kg]','75');await A.click('#xs [data-x=save]');await ro(A);
    ok(ov.description==='Varm opp skuldrene\n- Benkpress 5x5 75 kg pause 180 s\n- Nedtrekk 3x8 pause '+(await A.evaluate(()=>JSON.parse(localStorage.getItem('trakk.settings')).restS||90))+' s (8–12 reps)','og endres den i Tråkk, står merknaden der fortsatt',ov.description);
    const endre=async(p,n,s)=>{await p.locator('#slist .card',{hasText:n}).locator('[data-se]').click();await p.fill('.ted[data-k="0"] [data-t=sets]',String(s));await p.click('#xs [data-x=save]');await ro(p)};
    await styrke(B);await hent(B);sky.syk=1;await endre(B,'Overkropp',2);sky.syk=0;sky.tid=3600e3;ov.description=ov.description.replace('5x5','4x4');ov.updated=naa();await hent(B);
    ok((await tpl(B)).find(t=>t.name==='Overkropp').items[0].sets===4,'er den endret begge steder, gjelder det som er gjort sist');sky.tid=-7200e3;
    sky.syk=1;await endre(B,'Overkropp',2);sky.syk=0;ov.description=ov.description.replace('4x4','3x3');ov.updated=naa();await hent(B);ok(/Benkpress 2x4/.test(ov.description),'begge veier',ov.description.split('\n')[1]);sky.tid=0;await hent(A);

    /* sletting */
    const wO=String(ov.id);await A.locator('#slist .card',{hasText:'Overkropp'}).locator('[data-se]').click();await A.click('#xs [data-x=del]');const st=await A.innerText('#sheet');await A.click('#shNo');ok(await A.isVisible('#xs')&&/Slette malen overalt\?/.test(st)&&/Bare på denne enheten/.test(st),'før en mal slettes på intervals.icu, spør Tråkk',st.replace(/\s+/g,' '));
    await A.click('#xs [data-x=del]');await A.click('#shAlt');await ro(A);await hent(A);ok(barn().some(c=>String(c.id)===wO)&&!(await navn(A)).includes('Overkropp'),'velger du bare denne enheten, blir den der, og kommer ikke tilbake hit');
    await B.locator('#slist .card',{hasText:'Overkropp'}).locator('[data-se]').click();await B.click('#xs [data-x=del]');await B.click('#shOk');await ro(B);await hent(B);ok(!barn().some(c=>String(c.id)===wO)&&!(await navn(B)).includes('Overkropp'),'velger du overalt, er den borte der også');
    await hent(A);await hent(B);sky.syk=1;await B.locator('#slist .card',{hasText:'Beinøkt'}).locator('[data-se]').click();await B.click('#xs [data-x=del]');await B.click('#shOk');await ro(B);sky.syk=0;await B.reload();await waitFor(()=>!barn().some(c=>c.name==='Beinøkt'));await ro(B);await styrke(B);await hent(A);
    ok(!barn().some(c=>c.name==='Beinøkt')&&!(await navn(A)).includes('Beinøkt')&&!(await navn(B)).includes('Beinøkt'),'en sletting uten nett sendes senere, og malen er borte på alle',(await navn(A)).join());

    /* de andre mappene */
    mappe('Styrke',[{name:'Klar økt',description:'- Knebøy 3x5 80 kg\n- Planke 3x40s'},{name:'Ett bein',description:'- Beinpress med ett bein 3x10 60 kg'},{name:'Med noe rart',description:'- Knebøy 3x5\n- Hopp som en frosk 3x10'},{name:'Sirkel',description:'40 s på, 20 s av'},{name:'Løpetur',type:'Run',description:'- 30m 70%'}]);
    mappe('Klubben',[{name:'Delt styrke',description:'- Knebøy 3x5'}],{owner:{id:'i9',name:'Klubben'}});mappe('Tråkk',[{name:'En annens',description:'- Knebøy 3x5'}],{owner:{id:'i9',name:'Klubben'}});
    await hent(A);const ka=await kort(A);ok(ka.some(k=>k[0]==='Klar økt'&&k[1]==='intervals.icu · Styrke')&&ka.some(k=>k[0]==='Ett bein')&&!ka.some(k=>/rart|Sirkel|Delt|annens|Løpetur/.test(k[0]))&&!(await A.locator('#slist .card',{hasText:'Klar økt'}).locator('[data-se]').count()),'styrkeøkter fra de andre mappene dine vises når alle linjene er forstått. Det andre har delt, vises ikke',ka.map(k=>k.slice(0,2).join(': ')).join(', '));
    await A.locator('#slist .card',{hasText:'Klar økt'}).locator('[data-st]').click();ok(await A.getAttribute('.qrow[data-i="0"][data-j="0"] [data-f=kg]','placeholder')==='80','og kan startes');await A.click('#qEnd');await A.click('#xs [data-x=drop]');await ro(A);
    const f0=(await ex(A)).some(e=>e.n==='Beinpress med ett bein');await A.reload();await ro(A);await styrke(A);await ro(A);
    await A.locator('#slist .card',{hasText:'Ett bein'}).locator('[data-st]').click();const ebn=(await A.innerText('#qList .qx[data-i="0"]')).replace(/\s+/g,' ');ok(!f0&&/Beinpress med ett bein per side/.test(ebn)&&(await ex(A)).some(e=>e.n==='Beinpress med ett bein'&&e.lik==='legpress'),'en variant av en øvelse blir din når økta startes',ebn.slice(0,80));await A.click('#qEnd');await A.click('#xs [data-x=drop]');await ro(A);

    /* en egen øvelse som endres og lages, og en mal av en ferdig økt */
    await styrke(B);await hent(B);await B.click('#slist [data-st=""]');await B.click('#qAdd');await B.click('#xs [data-x=new]');await B.fill('#neN','Froskehopp');await B.click('#xs [data-x="k:b"]');await B.click('#xs [data-x="save"]');await B.fill('.qrow[data-i="0"][data-j="0"] [data-f=reps]','9');await B.click('.qrow[data-i="0"][data-j="0"] [data-a=ok]');await B.click('#qEnd');await B.click('#xs [data-x=save]');await ro(B);
    await B.click('#bMkTpl');await ro(B);ok(barn().some(c=>/^- Froskehopp \dx\d+ pause \d+ s$/.test(c.description)),'en ferdig økt som mal havner også der',JSON.stringify(barn().map(c=>c.description)));
    await hent(A);ok((await ex(A)).find(e=>e.n==='Froskehopp').k==='b'&&/Hopp|Froskehopp/.test((await kort(A)).map(k=>k[2]).join()),'og den nye øvelsen blir med til de andre enhetene',JSON.stringify((await ex(A)).pop()));

    /* to vinduer på samme maskin */
    const A2=await A.context().newPage();await A2.clock.install();await A2.goto(srv.url);await ro(A2);await styrke(A2);await A.click('#bNewTpl');await A.fill('#edN','Fra vindu en');await A.click('#xs [data-x=add]');await A.locator('#xs .pk',{hasText:/^Dips/}).click();await A.click('#xs [data-x=save]');await ro(A);await ro(A2);
    ok((await navn(A2)).includes('Fra vindu en')&&barn().filter(c=>c.name==='Fra vindu en').length===1,'to vinduer viser det samme, og malen sendes én gang');await A2.close();

    /* hele mappa slettes på intervals.icu */
    const fTr=sky.fold.find(f=>f.name==='Tråkk'&&!f.owner);sky.fold.splice(sky.fold.indexOf(fTr),1);const n1=sky.log.length;await hent(A);await hent(A);ok((await navn(A)).includes('Fra vindu en')&&sky.log.length===n1,'slettes hele mappa, blir malene her, og de sendes ikke på nytt av seg selv');
    sky.fold.push(fTr);await hent(A);ok((await navn(A)).filter(n=>n==='Fra vindu en').length===1&&sky.log.length===n1,'og kommer mappa tilbake, kobles de igjen');

    /* mappa får nytt navn på intervals.icu */
    const i0=(await tpl(A)).map(t=>t.wid).join(),b0=barn().length;fTr.name='Tråkk styrke';await hent(A);ok((await tpl(A)).map(t=>t.wid).join()===i0&&sky.log.length===n1,'heter mappa «Tråkk styrke», er malene de samme, og ingenting sendes på nytt');
    await A.click('#bNewTpl');await A.fill('#edN','Etter nytt navn');await A.click('#xs [data-x=add]');await A.locator('#xs .pk',{hasText:/^Dips/}).click();await A.click('#xs [data-x=save]');await ro(A);
    ok(fTr.children.some(c=>c.name==='Etter nytt navn')&&barn().length===b0+1&&fTr.name==='Tråkk styrke'&&!sky.fold.some(f=>f.name==='Tråkk'&&!f.owner),'nye maler legges der, og det lages ingen ny mappe «Tråkk»',J(sky.fold.map(f=>f.name)));

    /* to ulike maler med samme navn */
    await styrke(B);await hent(B);sky.syk=1;for(const [p,o] of [[A,'Dips'],[B,'Step-up']]){await styrke(p);await p.click('#bNewTpl');await p.fill('#edN','Ny');await p.click('#xs [data-x=add]');await p.locator('#xs .pk',{hasText:new RegExp('^'+o)}).click();await p.click('#xs [data-x=save]');await ro(p)}
    sky.syk=0;await hent(A);await hent(B);await hent(A);ok(['Ny','Ny 2'].every(n=>barn().filter(c=>c.name===n).length===1)&&['Ny','Ny 2'].every(async n=>(await navn(A)).includes(n)),'to ulike maler med samme navn blir begge med',barn().map(c=>c.name).join());

    /* nøkkelen byttes */
    const n2=sky.log.length;await A.click('.tabs [data-t=innst]');await A.fill('#sKey','');await A.dispatchEvent('#sKey','change');await ro(A);await styrke(A);const u=await navn(A);
    ok(u.includes('Ny')&&!u.includes('Ny 2')&&!u.includes('Klar økt')&&sky.log.length===n2,'fjerner du nøkkelen, forsvinner malene som er hentet, og de du har laget her, blir',u.join());
    const gammel=sky.fold;sky.fold=[];await A.click('.tabs [data-t=innst]');await A.fill('#sKey','en-annen');await A.dispatchEvent('#sKey','change');await ro(A);await styrke(A);await hent(A);ok(sky.log.length===n2&&!sky.fold.length,'og de sendes ikke av seg selv til en annen konto');
    sky.fold=gammel;await hent(A);const u2=await navn(A);ok(new Set(u2).size===u2.length&&u2.includes('Ny 2')&&sky.log.length===n2,'er det den samme kontoen, kobles alt igjen uten at noe blir dobbelt',u2.join());
    /* en variant som bare ble din fordi økta startet, går ut igjen når økta forkastes, og sendes ikke imens */
    mappe('Varianter',[{name:'Spenst',description:'- Utfall med hopp 3x8'}]);await hent(A);await styrke(A);const vh=async()=>(await ex(A)).some(e=>e.n==='Utfall med hopp'),start=()=>A.locator('#slist .card',{hasText:'Spenst'}).locator('[data-st]').click();
    await start();const v1=await vh();await A.evaluate(()=>pullMal(true));await ro(A);const sendt=sky.fold.some(f=>/Utfall med hopp/.test(f.description));await A.click('#qEnd');await A.click('#xs [data-x=drop]');await ro(A);
    ok(v1&&!sendt&&!(await vh()),'forkastes økta, blir ikke varianten liggende blant dine øvelser',J([v1,sendt,await vh()]));
    await start();await A.fill('.qrow[data-i="0"][data-j="0"] [data-f=reps]','8');await A.click('.qrow[data-i="0"][data-j="0"] [data-a=ok]');await A.click('#qEnd');await A.click('#xs [data-x=save]');await ro(A);ok(await vh(),'lagres økta, er varianten din');

    /* en sletting som ikke er sendt når nøkkelen byttes, sendes med den nye */
    await styrke(A);await hent(A);sky.syk=1;await A.locator('#slist .card',{hasText:'Ny 2'}).locator('[data-se]').click();await A.click('#xs [data-x=del]');await A.click('#shOk');await ro(A);const d0=barn().some(c=>c.name==='Ny 2');sky.syk=0;
    await A.click('.tabs [data-t=innst]');await A.fill('#sKey','ny-nokkel');await A.dispatchEvent('#sKey','change');await ro(A);await styrke(A);await hent(A);await ro(A);
    ok(d0&&!barn().some(c=>c.name==='Ny 2')&&!(await navn(A)).includes('Ny 2'),'byttes nøkkelen før en sletting er sendt, sendes den med den nye',(await navn(A)).join());
    ok(![A,B,Cc].some(p=>p.errs.length),'ingen feil i nettleserne',[...A.errs,...B.errs,...Cc.errs].join(' | '));
    await rundtur();
    /* tilfeldige maler skrives som tekst og leses tilbake på en enhet som bare kjenner beskrivelsen av mappa */
    async function rundtur(){
      const p=await open(browser,srv.url,{}),q=await open(browser,srv.url,{});
      const L=await p.evaluate(NAVN=>{let n=11;const rnd=k=>{n=(n*1103515245+12345)%2147483648;return Math.floor(n/65536)%k};
        const E=[['Press 5x5-varianten','w'],['21s curl','w',0,0,['biceps']],['Heng: bredt (tau)','t',0,1],['Froskehopp','b',1],['3-veis hofte','b',0,0,['sete']]].map(([n,k,sd,wt,mu],i)=>({id:'cx'+i,n,k,g:i%2?'c':'s',sd:!!sd,wt:!!wt,as:false,f:[65534,null],a:'',c:1,...(mu?{mu}:{}),ny:1}));for(const e of E)exInn('Egne øvelser i Tråkk:\n'+exLinje(e));
        const id=n=>malLes('- '+n+' 1x1').items[0].ex,A=[...NAVN,...E.map(e=>[e.n,e.k])].map(([n,k])=>({id:id(n),n,k,as:/avlastning/.test(n)})),tips=['','rolig ned','tempo 3-1-1','(3 s) opp','til nær utmattelse, ofte 10–40 reps','med 2x5 kg i hver hånd','per side'],T=[];
        for(let i=0;i<400;i++){const items=Array.from({length:1+rnd(6)},()=>{const e=A[rnd(3)?rnd(A.length):A.length-1-rnd(5)],kg=e.k==='w'&&!rnd(3)?(1+rnd(500))/4*(e.as?-1:1):0,tip=tips[rnd(tips.length)];return {ex:e.id,sets:1+rnd(12),v:1+rnd(e.k==='t'?600:40),rest:rnd(61)*10,...(kg?{kg}:{}),...(tip?{tip}:{})}}),note=rnd(4)?'':'Varm opp godt.\nHusk vann';
          T.push({txt:malTxt({items,note}),n:items.map(x=>[A.find(e=>e.id===x.ex).n,x.sets,x.v,x.rest,x.kg||0,x.tip||'']),note})}
        return {T,E:E.map(exLinje),K:E.map(e=>[e.n,e.k,e.g,e.sd,e.wt,e.mu||[]])}},NAVN);
      const r=await q.evaluate(({T,E,K})=>{exInn('Skrevet av meg\n\nEgne øvelser i Tråkk:\n'+E.join('\n')+'\n\nMer tekst');const feil=[];for(const t of T){const x=malLes(t.txt,true),n=x.items.map(y=>[y.sets,y.v,y.rest,y.kg||0,y.tip||'']);if(JSON.stringify(n)!==JSON.stringify(t.n.map(y=>y.slice(1)))||malTxt({items:x.items,note:t.note})!==t.txt||x.rest.join('\n')!==t.note||x.add.length)feil.push([t.txt,JSON.stringify(n)])}
        const k=K.map(([n])=>JSON.parse(localStorage.getItem('trakk.strEx')).find(e=>e.n===n)).map(e=>e&&[e.n,e.k,e.g,e.sd,e.wt,e.mu||[]]);return {antall:T.length,feil:feil.length,f:feil[0],like:JSON.stringify(k)===JSON.stringify(K),k}},L);
      ok(r.antall===400&&!r.feil,'tilfeldige maler leses tilbake nøyaktig som de ble skrevet',r.antall+' maler, '+r.feil+' feil'+(r.f?' '+JSON.stringify(r.f):''));ok(r.like,'og egne øvelser med rare navn får med seg type og muskler',JSON.stringify(r.k));
    }
  }
});
