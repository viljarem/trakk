/* «Spør Claude»: teksten du ser, er alt som følger med. Ingenting åpnes eller sendes før du trykker */
module.exports=({ok,start})=>({
  async claude({browser,srv}){
    console.log('Spør Claude: spørsmålet, lenka og veien tilbake');
    const h=await start(browser,srv.url),{p,c,s,w}=h,out=[],END=/ Ikke endre noe i kalenderen før jeg sier ja\.$/;
    await c.grantPermissions(['clipboard-read','clipboard-write'],{origin:new URL(srv.url).origin});
    await c.route('https://claude.ai/**',r=>{out.push({url:r.request().url(),ref:r.request().headers().referer||''});r.fulfill({contentType:'text/html',body:'<title>Claude</title>'})});
    const text=()=>p.innerText('#askQ'),link=()=>p.$eval('#xsF a.btn',a=>({u:a.href,q:new URL(a.href).searchParams.get('q'),t:a.target,r:a.rel})),clip=()=>p.evaluate(()=>navigator.clipboard.readText());
    const tabs=[];for(const t of ['bib','plan','sone','kal']){await p.locator('#plan [data-a^="tab:'+t+'"]').first().click();await w(60);tabs.push(await p.isVisible('#plan [data-a="claude"]'))}
    ok(tabs.every(Boolean)&&(await p.innerText('#plan [data-a="claude"]')).trim()==='Spør Claude','knappen står øverst i Planlegg, uansett fane',tabs.join());
    await h.a('claude');let t=await text(),l=await link();
    ok(/treningsplanen min fra 13\. januar til 9\. februar 2027\./.test(t)&&END.test(t)&&(await p.$$('#xs .ask button')).length===4,'den foreslår å se over de neste fire ukene',t.slice(0,96)+' …');
    ok(l.u.startsWith('https://claude.ai/new?q=')&&l.q===t&&l.t==='_blank'&&/noopener/.test(l.r)&&/noreferrer/.test(l.r),'lenka har akkurat den teksten du ser');
    ok(await p.$eval('#xsB a[href^="claude:"]',a=>new URLSearchParams(a.href.split('?')[1]).get('q'))===t,'på datamaskin kan du velge Claude-appen i stedet');
    const seen=[t];let same=true;
    for(const k of ['form','fyll']){await h.x('ask:'+k);t=await text();seen.push(t);if((await link()).q!==t||!END.test(t)||!/fra 13\. januar til 9\. februar 2027/.test(t))same=false}
    await h.x('n:1');const one=await text();await h.x('ask:siste');t=await text();seen.push(t);
    ok(same&&new Set(seen).size===4&&/HRV/.test(seen[1])&&/uten økt/.test(seen[2])&&/fra 13\. januar til 19\. januar 2027/.test(one),'valgene og antall uker endrer spørsmålet og lenka');
    ok(/fra 7\. januar til 13\. januar 2027/.test(t)&&END.test(t)&&!(await p.$('#xs [data-x="n:1"]'))&&(await link()).q===t,'dagene som gikk, trenger ikke antall uker',t.slice(38,100));
    ok(!out.length,'ingenting er åpnet ennå');

    // det som følger med, er bare spørsmålet
    const secret=await p.evaluate(()=>JSON.parse(localStorage.getItem('trakk.settings')).key),names=[...new Set(s.ev.map(e=>e.name).filter(n=>n&&n.length>4))];
    ok(secret&&names.length>5&&seen.every(q=>!q.includes(secret)&&names.every(n=>!q.includes(n))&&!/\d+ ?(W|bpm|km|kg)\b/.test(q)),'spørsmålet har verken øktene dine, tall eller nøkkelen',names.length+' navn sjekket');
    let got=0;p.on('request',r=>{if(/intervals\.icu\/api/.test(r.url()))got++});const [pop]=await Promise.all([c.waitForEvent('page'),p.click('#xsF a.btn')]);await pop.waitForLoadState();await w(100);
    ok(out.length===1&&new URL(out[0].url).searchParams.get('q')===t&&out[0].ref===''&&await pop.evaluate(()=>window.opener===null),'knappen åpner Claude ved siden av, uten å si hvor du kom fra');
    await p.bringToFront();ok(await h.toast()==='Spørsmålet er kopiert'&&await clip()===t,'og kopierer spørsmålet, i tilfelle feltet er tomt');await pop.close();

    // tilbake fra Claude
    const back=()=>p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange'))),gets=()=>got;
    await back();await w(150);const g0=gets();await p.clock.runFor(20000);await back();await w(500);const g1=gets();
    ok(g0===0&&g1>0&&await p.isVisible('#askQ'),'når du kommer tilbake, hentes kalenderen på nytt, i tilfelle Claude har endret noe',g0+' kall før, '+g1+' etter');
    await back();await w(150);ok(gets()===g1,'men ikke hver gang du bytter vindu',String(gets()));
    await h.close();await h.a('claude');ok(await text()===t,'valget huskes');
    await h.x('ask:plan');await h.x('n:8');await p.evaluate(()=>navigator.clipboard.writeText('x'));await h.x('copy');await w(80);
    ok(await clip()===await text()&&/til 9\. mars 2027/.test(await clip())&&out.length===1,'«Kopier» kopierer uten å åpne noe',(await clip()).slice(38,110));
    ok(!(await p.$('#xs .nbx')),'er alt sendt, er det ingen beskjed om det');await h.close();

    // endringer som ikke er sendt
    await h.ny('2027-01-15','run','40 min I2');await h.save();await w(80);await h.a('claude');
    const note=await p.innerText('#xs .nbx p');ok(/^1 endring er ikke sendt ennå\. Claude ser bare det som ligger på intervals\.icu\./.test(note),'har du endringer som ikke er sendt, får du vite at Claude ikke ser dem',note);
    await h.x('rev');ok(await p.textContent('#xsT')==='Se over'&&!p.errs.length,'og kommer rett til oversikten',p.errs.join(' | '));await c.close();

    // uten nøkkel, på en liten telefon
    const u=await start(browser,srv.url,{key:false,vp:{width:360,height:640},touch:true});await u.a('claude');
    ok(/Koble til intervals\.icu først/.test(await u.p.innerText('#xs .nbx'))&&await u.fits()&&!(await u.p.$('#xsB a[href^="claude:"]')),'uten nøkkel sier den fra, og alt får plass på en liten telefon');
    const box=await u.p.evaluate(()=>{const f=document.querySelector('#xsF').getBoundingClientRect(),ask=[...document.querySelectorAll('#xs .ask button')],all=[...ask,...document.querySelectorAll('#xsF .btn')].map(b=>b.getBoundingClientRect());return [f.bottom<=innerHeight,all.every(b=>b.left>=0&&b.right<=innerWidth&&b.height>=34),ask.every(b=>b.scrollWidth<=b.clientWidth)].join()});
    ok(box==='true,true,true','knappene er synlige uten å rulle, og teksten får plass i dem',box);
    await u.x('key');ok(await u.p.textContent('#xsT')==='Koble til intervals.icu','og du kan legge inn nøkkelen derfra');
    await u.p.click('#xs [data-x="close"]');await u.w(80);ok(await u.p.textContent('#xsT')==='Spør Claude'&&!u.p.errs.length,'«Tilbake» går til spørsmålet igjen',u.p.errs.join(' | '));await u.c.close();
  },
});
