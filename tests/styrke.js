// Styrke: lesing av øvelseslinjer, forslag og rekorder, strekfigurene, og planlegging av styrkeøkter. Alle tallene er oppdiktet.
const O=require('../plan/ovelse.js'),K=require('../plan/kjerne.js'),icu=require('./icu.js'),{dbGet,mockDevices}=require('./helpers');
const TODAY='2027-01-13',J=JSON.stringify;
/* øvelsene slik de står i index.html */
const HTML=require('fs').readFileSync(require('path').join(__dirname,'../index.html'),'utf8'),A0=HTML.indexOf('const STR_EX='),STR=new Function(HTML.slice(A0,HTML.indexOf('let myEx=',A0))+';return STR_EX')();

module.exports=({open,ok,txt,settle,waitFor})=>({
  async linjer({browser,srv}){
    console.log('Øvelseslinjer: de måtene folk skriver sett, reps, vekt og pause på');
    const p=await open(browser,srv.url,{}),les=L=>p.evaluate(L=>L.map(t=>{const x=planLine(t);return x?[x.e.n,x.sets,x.v,x.kg,x.rest,x.tail]:null}),L);
    /* [linja, øvelse, sett, reps eller sekunder, kg, pause, resten] */
    const F=[['Knebøy 3x8 60kg','Knebøy',3,8,60],['Knebøy: 3 sett à 10 reps, 60 kg','Knebøy',3,10,60],['Knebøy 3 × 10 @ 60kg','Knebøy',3,10,60],['Knebøy 8 reps 3 sett','Knebøy',3,8],['Knebøy 8 reps x 3','Knebøy',3,8],['Knebøy 3*8 60kg','Knebøy',3,8,60],
      ['3x8 knebøy','Knebøy',3,8],['3 x 8 Knebøy 60 kg','Knebøy',3,8,60],['3 sett à 45 sek planke','Planke',3,45],['1. Knebøy 3x8','Knebøy',3,8],['Knebøy 3 x 8 x 60','Knebøy',3,8,60],['60x8x3 knebøy','Knebøy',3,8,60],['Benkpress 60 kg x 8 x 3','Benkpress',3,8,60],
      ['Benkpress 60 kg x 8','Benkpress',0,8,60],['Knebøy 3x60 kg','Knebøy',3,0,60],['Hip thrust 4x8 80, pause 90','Hip thrust',4,8,80,90],['Bicepscurl 3x10 2x12 kg','Bicepscurl',3,10,12],['Benkpress 8,8,6 60 kg','Benkpress',3,8,60,null,'8, 8, 6 reps'],
      ['Markløft 5x5 80kg p 2 min','Markløft',5,5,80,120],['Markløft 5x5 80kg pause 2:30','Markløft',5,5,80,150],['Markløft 5x5 80kg pause 90','Markløft',5,5,80,90],['Markløft 5x5 - 3 min hvile','Markløft',5,5,null,180],['Markløft 5x5 80 kg pause 1,5 min','Markløft',5,5,80,90],
      ['Planke 45 sek x 3','Planke',3,45],['Planke 3 x 1 min','Planke',3,60],['- Planke 3x1:30','Planke',3,90],['Planke 2 min','Planke',1,120],['Planke 60x3','Planke',3,60],
      ['Pull ups 3x6','Pull-ups',3,6],['Pull-ups 3x maks','Pull-ups',3,0,null,null,'maks'],['Knebøy 3x8-12','Knebøy',3,8,null,null,'8–12 reps'],['Knebøy 3x5 @ 80 %','Knebøy',3,5,null,null,'80 %'],['Knebøy 3x5 @ 8','Knebøy',3,5,null,null,'@ 8'],['Knebøy 3x5/5/3','Knebøy',3,5,null,null,'/5/3'],
      ['Knebøy 3x8 (siste sett med 2x5 kg ekstra)','Knebøy',3,8,null,null,'(siste sett med 2x5 kg ekstra)'],['Sideplanke 3x30 (kort pause 30 s mellom sidene)','Sideplanke',3,30,null,null,'(kort pause 30 s mellom sidene)'],['Knebøy 3x8 (60 kg)','Knebøy',3,8,60],
      ['Bulgarsk utfall 3x8 pr bein','Bulgarsk utfall',3,8],['Beinpress med ett bein 3x10 80 kg','Beinpress med ett bein',3,10,80],['Knebøy med ett bein 3x5','Pistol squat',3,5],['Pull-ups med strikk 3x8','Pull-ups med avlastning',3,8],['Strak mark 3x8','Rumensk markløft',3,8],['Knebøy med belte 3x5 100 kg','Knebøy',3,5,100,null,'med belte'],
      ['Knebøy 3x5 (60 kg, pause 3 min)','Knebøy',3,5,60,180],['Knebøy 3x8 (tempo 3-1-1, pause 2 min)','Knebøy',3,8,null,120,'(tempo 3-1-1)'],['Knebøy 3x8 (90 s pause mellom settene)','Knebøy',3,8,null,90],['Knebøy 3x8 (60 kg) rolig ned','Knebøy',3,8,60,null,'rolig ned'],['Knebøy 3x8 pause 90-120','Knebøy',3,8,null,90],['Knebøy 3x8, 2-3 min pause','Knebøy',3,8,null,120],['Knebøy 3 x 2 - 3 min hvile','Knebøy',3,2,null,180],['Planke 3x45 pause 60-90 s','Planke',3,45,null,60],['Knebøy pause 90 - 3x8','Knebøy',3,8,null,90],
      ['Farmers walk 3x40 m 24 kg','Farmers walk',3,45,24,null,'40 m'],['Farmers walk 40 m','Farmers walk',1,45,null,null,'40 m'],['Farmers walk 3x45 s','Farmers walk',3,45],['Planke 3 x 2 m','Planke',3,120],['Planke 3x1,5 min','Planke',3,90],['Pull-ups 3x8 -20 kg','Pull-ups',3,8,null,null,'−20 kg'],['Pull-ups 3x8 - 20 kg','Pull-ups',3,8,20],['Planke 3x30 (per side)','Planke',3,30,null,null,'per side']];
    /* tid foran antallet, spenn i sett og vekt, engelske skrivemåter, tid på en øvelse som telles i reps, og flere enn tolv sett */
    F.push(['Planke 1:30 x 2','Planke',2,90],['Planke 2 min x 3','Planke',3,120],['Planke 45 sek 3 sett','Planke',3,45],['Knebøy 3-4 sett 8 reps','Knebøy',3,8,null,null,'(3–4 sett)'],['Knebøy 3-4x8 60 kg','Knebøy',3,8,60,null,'(3–4 sett)'],['Knebøy 3x8 60-70 kg','Knebøy',3,8,60,null,'60–70 kg'],['Knebøy 5x5-10 kg','Knebøy',5,5,10],
      ['Knebøy 5 sets 5 reps 80 kg','Knebøy',5,5,80],['Knebøy 60 kg × 8 × 3','Knebøy',3,8,60],['Armhevinger 3x40 s','Armhevinger',3,10,null,null,'40 s'],['Bulgarsk utfall 3x8 på hvert bein 20 kg','Bulgarsk utfall',3,8,20],['Knebøy 16x3 60 kg','Knebøy',16,3,60],['Planke pause 1-2 min 3 sett 45 s','Planke',3,45,null,60]);
    const R=await les(F.map(x=>x[0])),bad=F.filter(([,n,s,v,kg=null,ps=null,rest=''],i)=>J(R[i])!==J([n,s,v,kg,ps,rest]));
    ok(!bad.length,F.length+' måter å skrive en øvelse på leses riktig',bad.map(b=>b[0]+' → '+J(R[F.indexOf(b)])).join(' | '));
    ok((await les(['squat jumps 3x10','curl-ups 3x10','Tøying 10 min','2 runder knebøy','Varm opp godt'])).every(x=>x===null),'det som ligner, men er noe annet, blir ikke tatt for en øvelse');
    /* det Planlegg skriver tilbake, leses likt neste gang: tallene i merknaden blir ikke til sett og vekt */
    const K=require('../plan/kjerne.js'),igjen=await p.evaluate(L=>L.map(t=>planLine(t)),F.map(x=>x[0]).filter((x,i)=>R[i]&&R[i][1]&&R[i][2])),skr=igjen.map(x=>K.strLine({n:x.e.n,sets:x.sets,v:x.v,time:x.e.k==='t',kg:x.kg,rest:x.rest,tail:x.tail})),to=await les(skr),fra=igjen.map(x=>[x.e.n,x.sets,x.v,x.kg||null,x.rest??null]);
    const ub=skr.filter((x,i)=>!to[i]||J([to[i][0],to[i][1],to[i][2],to[i][3]||null,to[i][4]??null])!==J(fra[i]));ok(!ub.length,skr.length+' linjer skrevet av Planlegg leses likt igjen',ub.join(' | '));
    /* egne øvelser som begynner med tall, og skrivemåter Tråkk ikke har, overlever turen gjennom teksten */
    await p.evaluate(()=>localStorage.setItem('trakk.strEx',JSON.stringify(['1-beins hofteløft','90/90-hofte','21s-heng'].map((n,i)=>({id:'e'+i,n,k:i===2?'t':'b',g:'s',sd:false,wt:false,as:false,f:[65534,null],a:'',c:1})))));await p.reload();await settle(p);
    const r=await p.evaluate(()=>{
      const t={name:'x',items:[{ex:'e0',sets:3,v:10,rest:90},{ex:'e1',sets:2,v:8,rest:60},{ex:'e2',sets:3,v:10,rest:45}]},x=malLes(malTxt(t));return [x.items,x.rest.length,malLes('Del 1, tungt\n- Knebøy 3x5\nDel 2, lett\n- Planke 3x40s\nAvslutt med tøying')]});
    ok(r[0].map(x=>x.ex).join()==='e0,e1,e2'&&!r[1],'egne øvelser som begynner med tall, leses tilbake',J(r[0]));
    const M=r[2],ut=await p.evaluate(x=>malTxt({note:x.rest.join('\n'),items:x.items,etter:x.etter},true),M);
    ok(M.items[1].over==='Del 2, lett'&&ut==='Del 1, tungt\n- Knebøy 3x5\nDel 2, lett\n- Planke 3x40s\nAvslutt med tøying','overskrifter mellom øvelsene beholder plassen',ut);
    const n=STR.map(e=>[e.id,[e.n,...e.a.split('|').filter(Boolean)].map(a=>a.toLowerCase().replace(/[-–]/g,' '))]).flatMap(([id,a],_,A)=>a.filter(k=>A.some(([i,b])=>i!==id&&b.includes(k))));
    ok(!n.length,'ingen navn peker på to øvelser',n.join());
    const v=await p.evaluate(()=>{const x=malLes('Pull-ups 3x maks\nPlanke 2x20 per side'),t={items:x.items};return [x.items,x.alt,malLes(malTxt(t)).items]});
    ok(!v[1].length&&v[0][0].tip==='maks'&&v[0][0].v===10&&v[0][1].tip==='per side'&&J(v[0])===J(v[2]),'«3x maks» og «per side» overlever turen til mal og tilbake',J(v));
    ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));
  },

  async forslag({browser,srv}){
    console.log('Forslag og rekorder: hva du skal prøve neste gang');
    const p=await open(browser,srv.url,{}),now=await p.evaluate(()=>Date.now()),dag=n=>{const d=new Date(now-n*864e5);return d.getDate()+'.'+(d.getMonth()+1)+'.'+d.getFullYear()};
    const inn=async()=>{if(await p.isVisible('#home [data-s=str]'))await p.click('#home [data-s=str]')},legg=async t=>{await p.click('.tabs [data-t=ferdig]');await p.click('#bImp');await p.fill('#imT',t);await p.click('#xs [data-x=save]');await settle(p)};
    const row=(i,j)=>`.qrow[data-i="${i}"][data-j="${j}"]`,start=async n=>{await p.click('.tabs [data-t=okter]');await p.locator('#slist .card',{has:p.locator('b,h3',{hasText:n})}).first().locator('[data-st]').first().click();return Object.fromEntries(await p.$$eval('#qList .qx',a=>a.map(x=>[x.querySelector('.qxn').textContent.trim().replace(/ per side$/,''),x.querySelector('.qsub').textContent.trim()])))};
    const drop=async()=>{await p.click('#qEnd');const d=p.locator('#xs [data-x=drop]');await d.click();if(await p.isVisible('#xs [data-x=drop]'))await d.click();await settle(p)};
    await inn();
    await legg('Mal: Prøve\nKnebøy: 3 × 8\nBenkpress: 2 × 8\nBicepscurl: 2 × 10\nSkulderpress: 2 × 8\nPlanke: 2 × 0:45\nPull-ups: 2 × 6\nBeinpress: 3 × 8\nDips: 2 × 12\n\nMal: Gammelt\nMarkløft: 2 × 5\nHip thrust: 2 × 8\n\n'
      +dag(3)+' Prøve\nKnebøy: 60 kg × 8, 8, 8\nBenkpress: 50 kg × 8, 6\nBicepscurl: 8 kg × 10, 10\nSkulderpress: 20 kg × 8, 8\nPlanke: 0:45, 0:45\nPull-ups: 6, 6\nBeinpress: 100 kg × 4, 4, 4\nDips: +10 kg × 5, 5\n\n'
      +dag(30)+' Gammelt\nMarkløft: 100 kg × 5, 5\n\n'+dag(70)+' Eldst\nHip thrust: 100 kg × 8, 8');
    const s=await start('Prøve');
    ok(/Prøv 62,5 kg/.test(s['Knebøy'])&&/Hold 50 kg/.test(s.Benkpress),'alle settene i mål: litt tyngre. Ellers samme vekt',s['Knebøy']+' | '+s.Benkpress);
    ok(/Prøv 11 reps/.test(s.Bicepscurl)&&/Prøv 9 reps/.test(s.Skulderpress),'er steget opp mer enn ti prosent av vekta, øker du reps først',s.Bicepscurl+' | '+s.Skulderpress);
    ok(/Prøv 50 s/.test(s.Planke)&&/Prøv 7 reps/.test(s['Pull-ups']),'tid øker fem sekunder, kroppsvekt én repetisjon',s.Planke+' | '+s['Pull-ups']);
    ok(/Prøv 87,5 kg/.test(s.Beinpress),'flere reps enn sist: vekta regnes om, så den er like tung',s.Beinpress);
    ok(/Prøv uten vekt/.test(s.Dips),'og er det kroppsvekta alene som passer, står det «Prøv uten vekt»',s.Dips);
    /* tall som ikke kan leses */
    await p.fill(row(0,0)+' [data-f=reps]','8-10');await p.click(row(0,0)+' [data-a=ok]');
    ok(await p.$eval(row(0,0)+' [data-f=reps]',e=>e.classList.contains('bad'))&&!(await p.$(row(0,0)+'.done')),'«8-10» i reps-feltet blir rødt, og settet krysses ikke av',await txt(p,'toast'));
    /* rekord: 65 × 8 slår 60 × 8. Blir settet til oppvarming, er det ingen rekord */
    await p.fill(row(0,0)+' [data-f=kg]','65');await p.fill(row(0,0)+' [data-f=reps]','8');await p.click(row(0,0)+' [data-a=ok]');
    const pr=()=>p.$$eval('#qList .qx[data-i="0"] .prb',a=>a.length),a=await pr();await p.click(row(0,0)+' [data-a=wu]');const b=await pr();
    ok(a===1&&b===0,'rekorden kommer med en gang, og går bort når settet blir oppvarming',a+' → '+b);
    await p.click('#qList .qx[data-i="0"] [data-a=add]');const sub=(await p.textContent('#qList .qx[data-i="0"] .qsub')).trim();
    ok(/Prøv 62,5 kg/.test(sub)&&(await p.$$('#qList .qrow[data-i="0"]')).length===4,'et ekstra sett til oppvarming senker ikke forslaget',sub);
    await drop();
    const g=await start('Gammelt');
    ok(/Hold 100 kg/.test(g['Markløft'])&&/Prøv 90 kg/.test(g['Hip thrust']),'etter tre uker holder du vekta, etter åtte begynner du ti prosent lettere',J(g));
    await drop();ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));
  },

  async figurer({browser,srv}){
    console.log('Strekfigurene: alle øvelsene, bevegelsen, og egne øvelser');
    const NR=/-?\d*\.?\d+(?:e-?\d+)?/g,feil=[],p=await open(browser,srv.url,{}),STD=STR.map(e=>[e.id,e.n]);
    for(const [id,n] of STD){if(!O.har(id)||!O.tip(id)){feil.push(n+' mangler');continue}
      const e=O.EX[id],ant=new Set();let lav=-1e9;for(let i=0;i<e.p.length;i++)for(const k of [0,.2,.4,.6,.8,.99]){const u=O.tegn(e,i,k,['forlar']).u;ant.add(u.length);for(const a of u){if(/NaN|undef|Inf/.test(a.d))feil.push(n+' NaN');if(a.d==='M0 0'||a.c==='h')continue;const z=a.d.match(NR).map(Number);lav=Math.max(lav,(a.d.includes('a')?z[1]+z[2]:Math.max(...z.filter((_,j)=>j%2)))+(a.w||0)/2)}}
      if(ant.size>1)feil.push(n+' bytter antall streker');if(lav>3)feil.push(n+' går gjennom gulvet, '+lav.toFixed(1));if(O.tip(id).length>140)feil.push(n+' har for langt tips')}
    ok(STD.length>=89&&!feil.length&&Object.keys(O.EX).every(k=>STD.some(x=>x[0]===k)),'alle '+STD.length+' øvelsene har figur og tips, og ingen går gjennom gulvet',feil.join(' | '));
    /* arm og bein er like lange hele veien: det er en kropp, ikke gummi */
    const L=O.L,D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),gummi=[];for(const id in O.EX){const e=O.EX[id];if(e.v==='f')continue;for(let i=0;i<e.p.length;i++)for(const k of [0,.25,.5,.75]){const q=O.still(e,i,k),B=O.kropp(e,q);if(e.am!=='r'&&(q.a||[]).length===2&&Math.abs(D(B.sn,B.aln)-L.u)+Math.abs(D(B.aln,B.han)-L.f)>4)gummi.push(id+' arm');if(e.lm!=='r'&&(q.l||[]).length===2&&Math.abs(D(B.hn,B.kn)-L.th)+Math.abs(D(B.kn,B.an)-L.s)>4)gummi.push(id+' bein')}}
    ok(!gummi.length,'armer og bein har samme lengde i hele bevegelsen',[...new Set(gummi)].join());
    /* hender og føtter når fram dit de skal, og stanga går rett opp og ned når den løftes fra gulvet */
    const feilp=[];for(const id in O.EX){const e=O.EX[id],hx=[];for(let i=0;i<e.p.length;i++)for(const k of [0,.2,.4,.6,.8]){const B=O.kropp(e,O.still(e,i,k));hx.push(B.han[0]);
      for(const [n,a,b,l] of [['arm',B.sn,B.han,L.u+L.f],['bakre arm',B.sf,B.haf,L.u+L.f],['bein',B.hn,B.an,L.th+L.s],['bakre bein',B.hf,B.af,L.th+L.s]])if(D(a,b)>l+1.5)feilp.push(id+' '+n+' '+D(a,b).toFixed(1))}
      if(/^(deadlift|rdl)$/.test(id)&&Math.max(...hx)-Math.min(...hx)>2.5)feilp.push(id+' stanga svinger '+(Math.max(...hx)-Math.min(...hx)).toFixed(1))}
    ok(!feilp.length,'ingen arm eller fot er strukket for langt, og stanga går rett i markløft',[...new Set(feilp)].join());

    await p.click('#home [data-s=str]');await p.click('#slist [data-st="t1"]');await p.waitForSelector('#qList .qfig svg');
    ok((await p.$$('#qList .qfig svg.ov')).length===5,'hver øvelse i økta har et lite bilde');
    await p.click('#qList .qx[data-i="0"] .qfig');await p.waitForSelector('#ovS svg');
    const bilde=()=>p.$eval('#ovS svg',s=>[...s.querySelectorAll('path')].map(x=>x.getAttribute('d')).join()),rull=async()=>{const a=await bilde();for(let i=0;i<6;i++)await p.clock.runFor(100);return a!==await bilde()};
    const m1=await rull();await p.click('#ovS');const m2=await rull();await p.click('#ovS');const m3=await rull();
    ok(m1&&!m2&&m3,'figuren beveger seg, stopper når du trykker, og går igjen',[m1,m2,m3].join());
    ok((await p.textContent('#xs .ovt')).trim()===O.tip('squat'),'og tipset står under',(await p.textContent('#xs .ovt')).trim());
    await p.click('#xsX');ok(!(await p.$('#ovS')),'figuren er borte når arket lukkes');
    /* egen øvelse: Tråkk gjetter figuren av navnet, og du kan velge en annen */
    await p.click('#qAdd');await p.click('#xs [data-x=new]');await p.fill('#neN','Beinpress med ett bein');
    ok(/Beinpress/.test(await p.innerText('#xs .lkn'))&&await p.isChecked('#neS'),'egen øvelse: navnet gir figuren til Beinpress, og «per side»',await p.innerText('#xs .lkn'));
    const g=await p.evaluate(()=>['Dips på benk','Hopp over benk','Smal benk','Knebøy med stang'].map(n=>(ligner(n)||{}).id||''));ok(g.join()==='dips,,bench,squat','det etter «på», «over» og «med» er utstyr, ikke øvelsen',g.join());
    await p.click('#xs [data-x=lik]');await p.fill('#pkQ','hack');await p.click('#xs [data-x="ex:hacksquat"]');ok(/Hack squat/.test(await p.innerText('#xs .lkn')),'og du kan velge en annen');
    await p.click('#xs [data-x=save]');await settle(p);
    const my=await p.evaluate(()=>JSON.parse(localStorage.getItem('trakk.strEx')));ok(my.length===1&&my[0].lik==='hacksquat'&&(await p.$$('#qList .qfig svg.ov')).length===6,'valget huskes, og figuren vises i økta',J(my[0]));
    await p.click('#qList .qx:last-child .qfig');await p.waitForSelector('#ovS svg');ok(/Hack squat/.test(await p.innerText('#xs .ovt')),'arket sier hvilken øvelse figuren er hentet fra',await p.innerText('#xs .ovt'));await p.click('#xsX');
    /* figuren følger med til de andre enhetene */
    const [l,x]=await p.evaluate(()=>{const l=exLinje(JSON.parse(localStorage.getItem('trakk.strEx'))[0]);return [l,exLes(l)]});ok(x.lik==='hacksquat'&&x.sd===true,'figuren ligger i linja som deles mellom enhetene',l);
    const u=await p.evaluate(()=>{const e={...JSON.parse(localStorage.getItem('trakk.strEx'))[0],lik:'-'};return [ovBilde(e),exLes(exLinje(e)).lik]});ok(u[0]===''&&u[1]==='-','«Uten figur» gir ingen figur, heller ikke på en annen enhet',J(u));
    ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));
  },

  async styrkesky({browser,srv}){
    console.log('Når noe svikter mellom enhetene: tapt svar, avvist mal, sletting mot nyere endring, retting under opplasting');
    const sky={f:null,nr:100,akt:[],taus:0,nei:'',ned:'',tid:0};
    const naa=()=>new Date(Date.now()+sky.tid).toISOString().replace(/\.\d+Z$/,''),legg=(name,description)=>{const w={id:++sky.nr,type:'WeightTraining',name,description,moving_time:1200,tags:null,updated:naa()};sky.f.children.push(w);return w};
    const icuS=(n,q)=>{const p=new URL(q.url()).pathname.replace(/^\/api\/v1(\/athlete\/[^/]+)?/,''),m=q.method(),B=/^\/(folders|workouts)/.test(p)&&q.postData()?q.postDataJSON():null,j=(status,b)=>({status,body:b===undefined?'':JSON.stringify(b)}),ut=b=>sky.taus&&m!=='GET'?(sky.taus--,j(502,{})):j(200,b);let x;
      if(p==='/folders'&&m==='GET')return j(200,sky.f?[sky.f]:[]);if(p==='/folders'){sky.f={id:1,owner:null,children:[],...B};return j(200,sky.f)}if(/^\/folders\/1$/.test(p)){Object.assign(sky.f,B);return j(200,{})}
      if(p==='/workouts/bulk'){const b=B[0];if(b.name===sky.nei)return j(422,{});if(b.name===sky.ned)return j(500,{});return ut([legg(b.name,b.description)])}
      if(x=p.match(/^\/workouts\/(\d+)$/)){const c=sky.f.children.find(c=>c.id===+x[1]);if(!c)return j(404,{});if(m==='DELETE'){sky.f.children.splice(sky.f.children.indexOf(c),1);return ut()}Object.assign(c,B,{updated:naa()});return ut(c)}
      if(x=p.match(/^\/activity\/(\w+)$/)){const a=sky.akt.find(a=>a.id===x[1]);if(!a)return j(404,{});if(m==='DELETE'){sky.akt.splice(sky.akt.indexOf(a),1);return j(200,{})}if(m==='PUT')Object.assign(a,q.postDataJSON());return j(200,a)}
      return j(200,[])};
    const ro=async p=>{for(let k=0;k<4;k++)await settle(p)},til=async p=>{if(await p.isVisible('#home [data-s=str]'))await p.click('#home [data-s=str]');await p.click('.tabs [data-t=okter]');await ro(p)},dev=async()=>{const p=await open(browser,srv.url,{settings:{key:'liksom',auto:true},icu:icuS});await til(p);return p},hent=async p=>{await p.click('#bFetch');await ro(p);await ro(p)};
    const mal=async(p,navn,ov='Dips')=>{await p.click('#bNewTpl');await p.fill('#edN',navn);await p.click('#xs [data-x=add]');await p.locator('#xs .pk',{hasText:new RegExp('^'+ov)}).first().click();await p.click('#xs [data-x=save]');await ro(p)},kort=(p,n)=>p.locator('#slist .card',{hasText:n}),navn=()=>sky.f.children.map(c=>c.name).join(),src=(p,n)=>kort(p,n).locator('.src').innerText();
    const A=await dev(),B=await dev();
    /* svaret blir borte, og malen endres før Tråkk prøver igjen */
    sky.taus=1;await mal(A,'Tapt svar');await kort(A,'Tapt svar').locator('[data-se]').click();await A.fill('.ted[data-k="0"] [data-t=sets]','5');await A.click('#xs [data-x=save]');await ro(A);await hent(A);await hent(A);
    ok(navn()==='Tapt svar'&&/^- Dips 5x/.test(sky.f.children[0].description),'kommer ikke svaret fram, og du endrer malen imens, blir det likevel én mal',navn()+' · '+sky.f.children[0].description);
    /* én mal som ikke tas imot, og én som feiler, stopper ikke de andre */
    sky.nei='Avvist';sky.ned='Feiler';await mal(A,'God');await mal(A,'Feiler');await mal(A,'Avvist');await hent(A);
    ok(/God/.test(navn())&&!/Avvist|Feiler/.test(navn())&&/ikke lagret på intervals.icu ennå/.test(await src(A,'Avvist'))&&/ikke lagret på intervals.icu ennå/.test(await src(A,'Feiler')),'én mal som feiler, stopper ikke de andre, og kortet sier at den ikke er lagret der',navn()+' · '+await src(A,'Avvist'));
    sky.nei=sky.ned='';await hent(A);await hent(A);ok(/Feiler/.test(navn())&&new Set(navn().split(',')).size===sky.f.children.length,'og de sendes når tjenesten tar imot igjen, uten dobbelt',navn());
    /* slettet uten nett på den ene, endret etterpå på den andre */
    await hent(B);await A.context().setOffline(true);await A.context().route('https://intervals.icu/**',r=>r.abort());await kort(A,'God').locator('[data-se]').click();await A.click('#xs [data-x=del]');await A.click('#shOk');await ro(A);
    sky.tid=60e3;await kort(B,'God').locator('[data-se]').click();await B.fill('.ted[data-k="0"] [data-t=v]','11');await B.click('#xs [data-x=save]');await ro(B);sky.tid=0;
    await A.context().setOffline(false);await A.context().unroute('https://intervals.icu/**');await A.context().route('https://intervals.icu/**',r=>{const a=icuS(0,r.request());r.fulfill({contentType:'application/json',...a})});await hent(A);await hent(A);
    ok(/God/.test(navn())&&await kort(A,'God').count()===1,'en sletting uten nett sletter ikke en mal som er endret på en annen enhet etterpå',navn());
    /* samme navn: erstatt, begge eller avbryt */
    await A.click('#bNewTpl');await A.fill('#edN','god');await A.click('#xs [data-x=add]');await A.locator('#xs .pk',{hasText:/^Step-up/}).first().click();await A.fill('.ted[data-k="0"] [data-t=rest]','2-3 min');await A.click('#xs [data-x=save]');const rod=await A.$eval('.ted[data-k="0"] [data-t=rest]',e=>e.classList.contains('bad'))&&!(await A.isVisible('#sheet'));await A.fill('.ted[data-k="0"] [data-t=rest]','2 min');await A.click('#xs [data-x=save]');await ro(A);const sp=await A.innerText('#sheet');
    await A.click('#shNo');const igjen=await A.isVisible('#xs')&&await A.inputValue('#edN')==='god'&&(await A.$$('#xs .ted')).length===1;await A.click('#xs [data-x=save]');await A.click('#shOk');await ro(A);await hent(A);
    ok(/Erstatte malen «God»\?/.test(sp)&&/Behold begge/.test(sp)&&sky.f.children.filter(c=>/^god/i.test(c.name)).length===1&&/Step-up/.test(sky.f.children.find(c=>/^god/i.test(c.name)).description),'en ny mal med samme navn: du velger om den gamle skal erstattes',sp.replace(/\s+/g,' '));
    ok(igjen&&rod&&/pause 120 s/.test(sky.f.children.find(c=>/^god/i.test(c.name)).description),'«Avbryt» går tilbake til malen med alt på plass, og et tall som ikke kan leses, stopper lagringen',J([igjen,rod]));
    /* økta rettes og slettes mens den lastes opp */
    const okt=async(p,slipp)=>{let sl;const vent=new Promise(r=>sl=r);let traff=0;await p.context().route(/\/activities\?/,async r=>{const q=r.request();if(q.method()!=='POST')return r.fulfill({contentType:'application/json',body:'[]'});traff++;const u=new URL(q.url()).searchParams,a={id:'i'+(++sky.nr),type:'WeightTraining',name:u.get('name'),description:u.get('description'),tags:[]};sky.akt.push(a);await vent;r.fulfill({status:201,contentType:'application/json',body:JSON.stringify({id:a.id})})});
      await til(p);await kort(p,'Helkropp styrke').locator('[data-st]').click();await p.fill('.qrow[data-i="0"][data-j="0"] [data-f=kg]','60');await p.fill('.qrow[data-i="0"][data-j="0"] [data-f=reps]','8');await p.click('.qrow[data-i="0"][data-j="0"] [data-a=ok]');await p.click('#qEnd');await p.click('#xs [data-x=save]');await waitFor(()=>traff);await settle(p);return sl};
    let sl=await okt(A);await A.click('#bFix');await A.fill('#xs [data-q="0:0:kg"]','65');await A.click('#xs [data-x=save]');await settle(A);sl();for(let k=0;k<20&&!/65 kg/.test(sky.akt[0].description);k++)await ro(A);
    ok(/^Knebøy: 65 kg × 8/.test(sky.akt[0].description),'retter du økta mens den lastes opp, blir rettelsen med',sky.akt[0].description.split('\n')[0]);
    sl=await okt(B);await B.click('#bDel');await B.click('#shOk');await settle(B);sl();await ro(B);await ro(B);const rb=(await dbGet(B,'rides',null)).filter(r=>r.sport==='str');
    ok(!rb.length,'sletter du økta mens den lastes opp, kommer den ikke tilbake på enheten',J(rb.map(r=>r.name)));
    ok(![A,B].some(p=>p.errs.length),'ingen feil i nettleserne',[...A.errs,...B.errs].join(' | '));
  },

  async styrkeplan({browser,srv}){
    console.log('Planlegging av styrke: skriv, lim inn, varighet, like økter framover og planer');
    /* regler i kjernen */
    const d=K.strEasy('Varm opp\n- Knebøy 3x8 60 kg\n- 90/90-hofte 2x10\n- Benkpress 5x5 80 kg');
    ok(d==='Færre sett enn ellers.\nVarm opp\n- Knebøy 2x8 60 kg\n- 90/90-hofte 2x10\n- Benkpress 3x5 80 kg','lett uke: tre sett blir to, fem blir tre',d);
    const H=(desc,tags)=>K.heavyLegs({type:'WeightTraining',desc,tags}),h=[H('- Knebøy 5x5 100 kg'),H('- Frontbøy 3x5\n- Lårcurl 3x8'),H('- Knebøy 3x8'),H('- Benkpress 5x5',['hard']),H('- Knebøy 5x5',['lett']),H('- Beinpress 2x12 til utmattelse'),H('Ikke knebøy i dag'),H('Knebøy 60x8x3'),H('Knebøy 60 kg x 8 x 5')];
    ok(h.join()==='true,true,false,false,false,true,false,false,true','tung beinstyrke er fire sett eller mer for beina, og merket ditt går foran',h.join());
    const P=o=>K.buildPlan({goal:'r10',start:'2027-01-04',race:'2027-03-28',h0:4,h1:6,str:[{name:'Bein',desc:'- Knebøy 3x8',sec:2400,tags:['hard']}],id:'x',...o}),pl=P({}),S=pl.items.filter(x=>x.type==='WeightTraining');
    ok(S.every(x=>x.tags[0]==='hard')&&S.filter(x=>/2x8/.test(x.desc)).length===pl.hours.filter((w,i)=>w.easy&&S.some(x=>Math.floor(x.day/7)===i)).length&&pl.race.day-Math.max(...S.map(x=>x.day))>=8,'planen: færre sett i lette uker, merket følger malen, og ingen styrke den siste uka',S.map(x=>x.day+(/2x8/.test(x.desc)?'*':'')).join());

    /* i nettleseren */
    const c=await browser.newContext({viewport:{width:390,height:844},locale:'nb-NO',timezoneId:'Europe/Oslo'}),p=await c.newPage(),s=icu.make(TODAY);p.errs=[];p.setDefaultTimeout(8000);p.on('pageerror',e=>p.errs.push(e.message));
    for(const [i,dt] of ['2027-01-14','2027-01-21','2027-01-28'].entries())s.put({start_date_local:dt+'T00:00:00',type:'WeightTraining',name:'Fast styrke',moving_time:1200,description:'Knebøy 3x5 @ 70 kg\nPlanke 3x45s'+(i===2?' ':'')});
    await p.clock.install({time:new Date(TODAY+'T09:00:00+01:00')});await icu.mount(p,s);await p.addInitScript(mockDevices);await p.addInitScript(()=>{if(!localStorage.getItem('trakk.settings'))localStorage.setItem('trakk.settings',JSON.stringify({v:1,key:'testnokkel',ath:'0',ftp:250,tPace:270,rFtp:280,lthr:170}))});
    await p.goto(srv.url);const w=n=>p.waitForTimeout(n),a=async x=>{await p.locator('#plan [data-a="'+x+'"]').first().click();await w(60)},x=async v=>{await p.locator('#xs [data-x="'+v+'"]').first().click();await w(60)},sums=async()=>(await p.innerText('#plan .sums')).replace(/\s+/g,' ');
    const draft=()=>dbGet(p,'kv','planD'),ev=dt=>p.locator('[data-d="'+dt+'"] .ev');
    await p.click('#bPlan');await p.waitForSelector('#plB .bars');await a('go:2027-01-11');await p.waitForSelector('#plB .ev');
    /* en økt skrevet på intervals.icu uten strek foran */
    await ev('2027-01-14').filter({hasText:'Fast styrke'}).click();await w(80);const ark=(await p.innerText('#xs')).replace(/\s+/g,' ');
    ok(/Knebøy 3 × 5 · 70 kg/.test(ark)&&await p.isVisible('#xs [data-x=run]'),'en økt skrevet uten strek foran øvelsene kan startes, og leses pent',ark.slice(0,120));
    /* endre den, og ta med de like øktene senere */
    await x('edit');await p.fill('[data-f="x:0:sets"]','4');await p.keyboard.press('Tab');await w(60);await a('save');
    ok(await p.isVisible('#sheet')&&/ligger likt 2 ganger/.test(await p.textContent('#shP')),'like økter senere: du blir spurt om de skal endres også',await p.textContent('#shP'));
    await p.click('#shOk');await w(80);let D=await draft();ok(Object.values(D.mod).filter(e=>/^- Knebøy 4x5 70 kg/.test(e.desc)).length===3,'«Alle framover» endrer dem',J(Object.values(D.mod).map(e=>e.desc)));
    await a('undo');D=await draft();ok(Object.values(D.mod).length===1,'og kan angres');
    /* ny økt: lim inn tekst */
    await p.locator('[data-a="plus:2027-01-15"]').first().click();await w(60);await x('w:str');await a('rtxt');await p.locator('#plan .st.tx textarea').last().fill('Varm opp godt\nKnebøy 3x8 60kg\n3x10 utfall per side pause 2 min\nHoppetau 3x50');await p.keyboard.press('Tab');await w(80);
    ok((await p.$$('#plan .exr')).length===2&&/2 øvelser 6 sett/.test(await sums())&&/per side/.test(await p.innerText('#plan .exr >> nth=1'))&&/kjenner ikke øvelsen/.test(await p.innerText('#plan .stl')),'tekst du skriver eller limer inn, blir øvelser. Det Tråkk ikke kjenner, står igjen med beskjed',await sums());
    await p.fill('[data-f="x:1:rest"]','1:30');await p.keyboard.press('Tab');await w(60);const r1=await p.inputValue('[data-f="x:1:rest"]');await p.fill('[data-f="x:2:rest"]','2 min');await p.keyboard.press('Tab');await w(60);
    ok(r1==='90'&&await p.inputValue('[data-f="x:2:rest"]')==='120','pausen kan skrives som 1:30 og 2 min',r1);
    /* varigheten følger øvelsene til du setter den selv */
    const v0=await p.inputValue('[data-f="sec"]');await p.fill('[data-f="x:1:sets"]','8');await p.keyboard.press('Tab');await w(60);const v1=await p.inputValue('[data-f="sec"]');await p.fill('[data-f="sec"]','50 min');await p.keyboard.press('Tab');await w(60);const f1=await p.innerText('#plan .obs');await a('sec:auto');const v2=await p.inputValue('[data-f="sec"]');
    ok(v0!==v1&&/Bruk forslaget/.test(f1)&&v2===v1,'varigheten følger øvelsene, og du kan gå tilbake til forslaget',[v0,v1,v2].join(' → '));
    await a('save');D=await draft();const n=Object.values(D.add)[0];
    ok(n.desc==='Varm opp godt\n- Knebøy 8x8 60 kg pause 90 s\n- Utfall 3x10 pause 120 s per side\nHoppetau 3x50','økta skrives slik Tråkk og intervals.icu leser den',n.desc);
    /* en mal med overskrifter, avslutning og en variant, lagt inn i en økt */
    await p.evaluate(()=>{const m=malLes('Beinpress med ett bein 3x10\nDel 2\nPlanke 2x20 per side\nTøy ut');exLegg(m.add);malLagre({id:'tdel',name:'Delt',items:m.items,etter:m.etter})});await w(60);
    await p.locator('[data-a="plus:2027-01-16"]').first().click();await w(60);await x('w:str');await p.locator('#plan [data-a^="tpl:"]',{hasText:'Delt'}).click();await w(80);
    const dt=await p.$$eval('#plan .st.tx textarea',l=>l.map(e=>e.value)),miss=(await p.innerText('#plan .obf')).replace(/\s+/g,' ');
    ok(dt.join('|')==='Del 2|Tøy ut'&&/per side/.test(await p.innerText('#plan .exr >> nth=1')),'mellomoverskrifter og avslutning følger med når en mal legges inn',dt.join('|'));
    ok(/Ikke trent direkte/.test(miss)&&!/forside lår/.test(miss),'«Beinpress med ett bein» teller på muskelfiguren',miss.slice(-120));
    await a('save');
    /* ny mal fra biblioteket med et navn som finnes: «Avbryt» beholder alt */
    await a('tab:bib');await a('newlib');await x('s:str');await p.fill('#plan [data-f="name"]','Delt');await a('rtxt');await p.locator('#plan .st.tx textarea').last().fill('Knebøy 5x5');await p.keyboard.press('Tab');await w(60);await a('save');
    const spm=await p.isVisible('#sheet');await p.click('#shNo');await w(60);const igjen=(await p.$$('#plan .exr')).length;await a('save');await p.click('#shAlt');await w(80);
    ok(spm&&igjen===1&&(await p.evaluate(()=>JSON.parse(localStorage.getItem('trakk.strTpl')).map(t=>t.name))).includes('Delt 2')&&await p.isVisible('#plan [data-a=newlib]'),'finnes navnet på en mal fra før, og du velger «Avbryt», er du tilbake i økta med alt på plass',J([spm,igjen]));
    /* veiviseren */
    await a('tab:plan');await a('wiz');await p.selectOption('[data-f="w:goal"]','none');await w(60);await a('wztom');
    ok(/0 økter/.test(await p.innerText('#plan .wzp'))&&/Uka er tom/.test(await p.innerText('#plan .wzp')),'«Tøm uka» gir en tom plan du kan fylle selv',(await p.innerText('#plan .wzp')).slice(0,60));
    await p.selectOption('[data-f="wd:0:0"]','str:lett');await w(60);const t1=await p.$$eval('[data-f^="wt:"]',l=>l.map(e=>e.checked).join());await p.selectOption('[data-f="wd:3:0"]','str:lett');await w(60);const t2=await p.$$eval('[data-f^="wt:"]',l=>l.map(e=>e.checked).join());
    ok(/^true(,false)+$/.test(t1)&&/^true,true(,false)+$/.test(t2),'én styrkeøkt i uka bruker den første malen hver gang, to bruker to',t1+' | '+t2);
    ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)&&!p.errs.length,'alt får plass på telefon, og ingen feil i nettleseren',p.errs.join(' | '));await c.close();
  }
});
