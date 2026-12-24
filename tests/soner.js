/* Puls og pust i soner. Testene leser bildet av grafen: punktet for «nå» skal ligge i riktig bånd, med tersklene for idretten du er i. */
const fs=require('fs'),path=require('path');
const {mockDevices,ROOT}=require('./helpers');
const SONER={v:2,ftp:250,tPace:270,rFtp:280,lthr:170,lthrB:160,veE:40,ve1:60,ve2:80,veT:100,veEr:12,ve1r:20,ve2r:32,veTr:45,speak:false};

/* båndene leses i en loddrett stripe uten linjer (som andel av bredden), som det lengste stykket i hver farge. «Nå» er punktet helt til høyre i sin farge */
const les=(p,xf=.8)=>p.evaluate(xf=>{
  const c=document.getElementById('chart'),W=c.width,H=c.height,a=c.getContext('2d').getImageData(0,0,W,H).data;
  /* lerretet er gjennomsiktig, og kortet bak er hvitt */
  const at=(x,y)=>{const i=(y*W+x)*4,al=a[i+3]/255;return [0,1,2].map(k=>255-(255-a[i+k])*al)},like=(q,r,t)=>q.every((v,i)=>Math.abs(v-r[i])<=t);
  const zc=['#8e8e93','#0a84ff','#30d158','#ff9f0a','#ff453a'].map(h=>[1,3,5].map(i=>255-(255-parseInt(h.slice(i,i+2),16))*.22));
  const x=Math.round(W*xf),band=zc.map(c=>{let best=null,top=-1;for(let y=0;y<=H;y++){const on=y<H&&like(at(x,y),c,4);if(on&&top<0)top=y;if(!on&&top>=0){if(y-top>5&&(!best||y-top>best.bot-best.top))best={top,bot:y-1};top=-1}}return best});
  if(band.some(b=>!b))return {band:null};
  const bot=band[0].bot+1,top=band[4].top;
  const dot=rgb=>{let mx=-1;const P=[];for(let y=top;y<bot;y++)for(let x=0;x<W;x++)if(like(at(x,y),rgb,12)){P.push([x,y]);if(x>mx)mx=x}
    const e=P.filter(q=>q[0]>mx-7);return e.length>12?(bot-e.reduce((s,q)=>s+q[1],0)/e.length-.5)/(bot-top)*5:null};
  return {band,h:(bot-top)/devicePixelRatio,puls:dot([255,45,85]),pust:dot([88,86,214])};
},xf);
const near=(v,w,t=.15)=>v!=null&&Math.abs(v-w)<=t;

module.exports=({ok,txt,settle})=>({
  async soner({browser,srv}){
    console.log('Soner i grafen: puls og pust i riktig bånd, med egne tall for sykkel og løp');
    const K=require('../plan/kjerne.js'),src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8'),HRB=(src.match(/HRB=\[([\d,]+)\]/)||[])[1];
    ok(HRB===K.bounds('run','h').join()&&HRB===K.bounds('ride','h').join(),'pulssonene i grafen har samme grenser som i Planlegg',HRB);
    const open=async(vp,set,{icu,zones}={})=>{const c=await browser.newContext({viewport:vp,isMobile:!!vp.touch,hasTouch:!!vp.touch,colorScheme:'light'}),p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
      await c.route('https://intervals.icu/**',r=>r.fulfill(icu?{contentType:'application/json',body:JSON.stringify(icu(r.request().url()))}:{status:500,body:''}));
      await p.clock.install();await p.addInitScript(mockDevices);
      await p.addInitScript(([s,z])=>{if(localStorage.getItem('trakk.settings'))return;localStorage.setItem('trakk.settings',JSON.stringify(s));if(z)localStorage.setItem('trakk.zones',JSON.stringify(z))},[set,zones||null]);
      await p.goto(srv.url);await settle(p);return p};
    const bpm=(p,v)=>p.evaluate(v=>{window.__bt.dev.hr.bpm=v},v),lg=async p=>(await txt(p,'chartLg')).replace(/\s+/g,' ');
    const field=async(p,id,v)=>{await p.fill('#'+id,String(v));await p.press('#'+id,'Tab')};

    // løp: puls mot I1–I5, pust mot VT1 og VT2
    let p=await open({width:1280,height:690,touch:true},SONER);
    await p.tap('#home [data-s=run]');await bpm(p,165);for(const d of ['#cSt','#cHr','#cVp'])await p.tap(d);
    await p.waitForSelector('#tVp:not([hidden])',{state:'attached'});          // flisen for pust skyver lista ned når den kommer
    await p.tap('#wlist [data-go=rx2]');await p.tap('#bStart');await p.clock.runFor(60000);
    let g=await les(p);
    ok(g.band&&g.band.every((b,i)=>!i||b.bot<g.band[i-1].top&&Math.abs((b.bot-b.top)-(g.band[0].bot-g.band[0].top))<=3)&&g.h>=100,'fem like høye soner, I1 nederst og I5 øverst',g.band?g.band.map(b=>b.top+'–'+b.bot).join(' '):'fant ikke båndene');
    ok(near(g.puls,2.51)&&await txt(p,'hVz')==='I3','165 slag med terskel 170 ligger midt i I3, i grafen og i flisen',g.puls+' · '+await txt(p,'hVz'));
    const ve=+(await txt(p,'vVe'));
    ok(near(g.pust,2+(ve-20)/12,.12)&&await txt(p,'vVz')==='Z3 Tempo','VE ligger mellom VT1 og VT2, og viser hvor nær VT2 den er',g.pust+' ved '+ve+' L/min');
    ok(await lg(p)==='Fart · km/tPlanPulsVE','tegnforklaringen viser hva linjene er',await lg(p));
    await bpm(p,174);await p.clock.runFor(12000);g=await les(p);
    ok(near(g.puls,3.39)&&await txt(p,'hVz')==='I4','over terskelen går pulsen opp i I4',g.puls+' · '+await txt(p,'hVz'));
    await bpm(p,170);await p.clock.runFor(12000);
    ok(await txt(p,'hVz')==='I3','på terskelen er du fortsatt i I3',await txt(p,'hVz'));
    await bpm(p,120);await p.clock.runFor(12000);g=await les(p);
    ok(g.puls>0&&g.puls<1&&await txt(p,'hVz')==='I1','rolig puls ligger i I1',g.puls);
    const b=await p.locator('#chart').boundingBox();await p.evaluate(([x,y])=>document.getElementById('chart').dispatchEvent(new PointerEvent('pointermove',{clientX:x,clientY:y,bubbles:true})),[b.x+38+(b.width-92)*50/2760,b.y+b.height*.7]);
    const tip=(await txt(p,'tip')).replace(/\s+/g,' ');
    ok(/Puls165 bpm · I3/.test(tip)&&/VE\d+ L\/min · Z3/.test(tip),'pekeren viser sonen sammen med tallet',tip);

    // tersklene kan endres midt i økta, og gjelder bare idretten du er i
    await p.tap('#bView');await p.tap('.tabs [data-t=innst]');
    ok(await p.inputValue('#sVe2')==='32'&&/løping/.test(await p.innerText('#p-innst .gh:has(.runonly)')),'Innstillinger viser VE-tersklene for løping',await p.inputValue('#sVe2'));
    await field(p,'sVe2',ve-3);await p.tap('#bView');await p.clock.runFor(2000);g=await les(p);
    ok(g.pust>3&&g.pust<4&&await txt(p,'vVz')==='Z4 Terskel','senkes VT2, ligger samme pust over den',g.pust);
    await p.tap('#bStop');await p.tap('#shOk');await settle(p);
    ok(/Z4 Terskel 1:3\d/.test((await txt(p,'doneVe')).replace(/\s+/g,' ')),'tid i soner etterpå bruker tersklene for løping',(await txt(p,'doneVe')).slice(0,90));
    await p.tap('#bHome');await p.tap('#home [data-s=bike]');await p.tap('.tabs [data-t=innst]');
    ok(await p.inputValue('#sVe2')==='80'&&await p.inputValue('#sLthrB')==='160','sykkel har beholdt sine egne tall',await p.inputValue('#sVe2')+' · '+await p.inputValue('#sLthrB'));
    ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));await p.context().close();

    // sykkel uten terskelpuls: pulsen har sin egen stripe, og får soner når terskelen er lagt inn eller hentet
    let inne=false;p=await open({width:1280,height:800},{...SONER,lthrB:0,veE:0,key:'testkey'},{icu:u=>/\/sport-settings$/.test(u)&&inne?[{types:['Run'],lthr:171},{types:['Ride','VirtualRide'],ftp:262,lthr:158}]:[]});
    await p.click('#home [data-s=bike]');await bpm(p,150);for(const d of ['#cTr','#cHr'])await p.click(d);
    await p.click('#wlist [data-go=ex2]');await p.click('#bStart');await p.clock.runFor(20000);
    ok(!(await les(p)).band&&!(await p.isVisible('#hVz'))&&!/Puls/.test(await lg(p)),'uten terskelpuls vises pulsen uten soner');
    await p.click('#bView');await p.click('.tabs [data-t=innst]');inne=true;await p.click('#bFtp');await settle(p);
    ok(await p.inputValue('#sFtp')==='262'&&await p.inputValue('#sLthrB')==='158'&&await txt(p,'toast')==='Hentet FTP 262 W, puls 158','«Hent terskler» tar med terskelpulsen på sykkel',await txt(p,'toast'));
    await p.click('#bView');await p.clock.runFor(2000);g=await les(p);
    ok(near(g.puls,2.17)&&await txt(p,'hVz')==='I3','og grafen får soner med en gang',g.puls+' · '+await txt(p,'hVz'));
    ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));await p.context().close();

    // eldre innstillinger: VE-tersklene var felles, og terskelpulsen på sykkel lå i Planlegg
    p=await open({width:1280,height:800},{v:1,ftp:250,lthr:168,veE:41,ve1:61,ve2:81,veT:101},{zones:{ride:{h:163},cfg:{}}});
    const vis=async()=>{await p.click('.tabs [data-t=innst]');return (await Promise.all(['sVeE','sVe1','sVe2','sVeT'].map(i=>p.inputValue('#'+i)))).join()};
    await p.click('#home [data-s=bike]');const vb=await vis(),hb=await p.inputValue('#sLthrB');await p.click('#bHome');await p.click('#home [data-s=run]');const vr=await vis();
    ok(vb==='41,61,81,101'&&vr===vb&&hb==='163'&&await p.inputValue('#sLthr')==='168','tall du har lagt inn før, følger med til begge idretter',[vb,vr,hb].join(' · '));
    await field(p,'sVe1',55);await p.reload();await settle(p);await p.click('#home [data-s=bike]');const v2=await vis();
    ok(v2===vb,'og etterpå lever de hver for seg',v2);
    await p.click('#bHome');await p.click('#bPlan');await p.click('#plan [data-a="tab:soner"]');const rh='#plan [data-f="z:rh"]',h1=await p.inputValue(rh);await p.fill(rh,'159');await p.press(rh,'Tab');await settle(p);
    await p.click('#bHome');await p.click('#home [data-s=bike]');await p.click('.tabs [data-t=innst]');
    ok(h1==='163'&&await p.inputValue('#sLthrB')==='159','terskelpulsen på sykkel er den samme i Planlegg og Innstillinger',h1+' → '+await p.inputValue('#sLthrB'));
    ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));await p.context().close();

    // lav liggende skjerm: tittelen ligger i topplinja uten å komme borti knappene, og sonene får høyden
    for(const [sp,w,h,dev,go] of [['run',1000,428,['#cSt','#cHr','#cVp'],'rx2'],['bike',1000,428,['#cTr','#cHr','#cVp'],'ex2'],['bike',830,430,['#cTr','#cHr','#cVp'],'ex2']]){
      p=await open({width:w,height:h,touch:true},{...SONER,...(sp==='bike'?{veE:12,ve1:20,ve2:32,veT:45}:{})});await p.tap('#home [data-s='+sp+']');await bpm(p,150);for(const d of dev)await p.tap(d);
      await p.waitForSelector('#tVp:not([hidden])',{state:'attached'});await p.tap('#wlist [data-go='+go+']');await p.tap('#bStart');await p.clock.runFor(30000);g=await les(p,.7);
      const m=await p.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect(),hd=r('.chart .hd'),kids=[...document.querySelectorAll('.chart .hd>*')].map(e=>e.getBoundingClientRect()).filter(q=>q.width),pill=[...document.querySelectorAll('.top .pill')].map(e=>e.getBoundingClientRect()).filter(q=>q.width),de=document.documentElement;
        return {fri:kids.every(k=>k.left>=r('#bHome').right&&k.right<=pill[0].left)&&hd.bottom<=r('.top').bottom+1,rull:de.scrollHeight>innerHeight||de.scrollWidth>innerWidth}});
      ok(m.fri&&!m.rull&&g.band&&g.h>=70&&g.puls!=null&&g.pust!=null,(sp==='run'?'løp':'sykkel')+' på '+w+' × '+h+': sonene får plass, og tittelen går klar av knappene',JSON.stringify({...m,h:g.h}));
      await p.context().close()}
  },
});
