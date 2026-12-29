/* Ruter: tegning i kart, og høydene langs veien. Rutetjenesten og Kartverket er etterlignet her, med de samme svarene og feilene som de ekte. */
const fs=require('fs'),path=require('path');
const {ROOT,dbGet}=require('./helpers');
const R=Math.PI/180,hav=(a,b)=>{const x=Math.sin((b[0]-a[0])*R/2)**2+Math.cos(a[0]*R)*Math.cos(b[0]*R)*Math.sin((b[1]-a[1])*R/2)**2;return 12742000*Math.asin(Math.sqrt(x))};
/* veien som tekst, slik rutetjenesten sender den */
function encode(pts){let o='',a=0,b=0;const put=v=>{v=v<0?~(v<<1):v<<1;while(v>=32){o+=String.fromCharCode((32|(v&31))+63);v>>=5}o+=String.fromCharCode(v+63)};for(const [x,y] of pts){const i=Math.round(x*1e6),j=Math.round(y*1e6);put(i-a);put(j-b);a=i;b=j}return o}
/* liksom-Norge: bølger på 2 km som stiger høyst 6 %, og et stort hav i øst */
const SEA=10.79,land=(la,lo)=>lo>SEA?-60:100+20*Math.sin(lo*175.5);

module.exports=({open,ok,txt,settle})=>({
  async ruter({browser,srv}){
    console.log('2. Ruter: kart, tegning, lagring og sykling');
    const own=new URL(srv.url).origin+'/',cors={'access-control-allow-origin':'*'};
    /* sick: neste svar fra rutetjenesten [status, tekst]. ill: hva Kartverket svarer med i stedet */
    async function world(settings){
      const p=await open(browser,srv.url,{settings,icu:()=>({status:200,body:'[]'})}),w={p,asked:[],times:()=>p.evaluate(()=>window.__v),high:[],sick:[],kv:[],hold:false,off:false,ill:0,busy:0,most:0,seen:[]};
      p.on('request',r=>{const h=new URL(r.url()).host;if(!r.url().startsWith(srv.url)&&/^http/.test(r.url()))w.seen.push({h,ref:r.headers().referer||''})});
      await p.context().route('https://valhalla1.openstreetmap.de/**',async r=>{
        const q=r.request(),b=q.postDataJSON(),what=new URL(q.url()).pathname,a={b,n:(b.locations||[]).length,ref:q.headers().referer||'',id:q.headers()['x-client-id'],method:q.method()};
        if(what==='/height'){w.high.push(a);return r.fulfill({contentType:'application/json',headers:cors,body:JSON.stringify({height:b.shape.map((_,i)=>500+i)})}).catch(()=>{})}
        w.asked.push(a);w.most=Math.max(w.most,++w.busy);if(w.hold)await new Promise(go=>a.go=go);w.busy--;
        if(w.off)return r.abort('internetdisconnected').catch(()=>{});
        const x=w.sick.shift();if(x)return r.fulfill({status:x[0],headers:x[0]===502?{}:cors,body:typeof x[1]==='number'?JSON.stringify({error_code:x[1],error:'x',status_code:400}):x[1]}).catch(()=>{});   // 502 kommer uten CORS, som i virkeligheten
        const L=b.locations.map(l=>[l.lat,l.lon]);
        if(L.some(l=>l[1]>SEA))return r.fulfill({status:400,headers:cors,body:'{"error_code":171,"error":"No suitable edges near location","status_code":400,"status":"Bad Request"}'}).catch(()=>{});
        /* en vei med en sving på, og høyder som hopper 25 m opp og ned, som i bratte sider */
        const legs=L.slice(1).map((z,i)=>{const s=L[i],P=Array.from({length:21},(_,k)=>{const f=k/20;return [s[0]+(z[0]-s[0])*f+Math.sin(f*Math.PI)*Math.abs(z[1]-s[1])*.05,s[1]+(z[1]-s[1])*f]});let D=0;for(let k=1;k<21;k++)D+=hav(P[k-1],P[k]);
          const n=Math.round(D/30)+1;return {shape:encode(P),elevation:Array.from({length:n},(_,k)=>+(130+25*Math.sin(k*1.1)).toFixed(1)),elevation_interval:30,summary:{length:D/1000}}});
        r.fulfill({contentType:'application/json',headers:cors,body:JSON.stringify({trip:{legs,status:0}})}).catch(()=>{})});
      await p.context().route('https://ws.geonorge.no/**',r=>{
        const u=new URL(r.request().url()),P=JSON.parse(u.searchParams.get('punkter'));w.kv.push(P.length);
        if(w.ill)return w.ill===1?r.abort('failed').catch(()=>{}):r.fulfill({status:w.ill,headers:cors,body:'{}'}).catch(()=>{});
        r.fulfill({contentType:'application/json',headers:cors,body:JSON.stringify({koordsys:4258,punkter:P.map(([x,y])=>{const z=land(y,x);return z<0?{x,y,z,datakilde:'dybdekurver',terreng:'Havflate'}:{x,y,z:+z.toFixed(2),datakilde:'dtm1',terreng:'Skog'}})})}).catch(()=>{})});
      await p.evaluate(()=>{const f=window.fetch;window.__v=[];window.fetch=(u,o)=>{if(/valhalla1/.test(u))window.__v.push(Date.now());return f(u,o)}});
      w.at=async(x,y=.5,o)=>{const b=await p.locator('#map').boundingBox();await p.mouse.click(b.x+b.width*x,b.y+b.height*y,o)};
      w.tick=async(ms=200)=>{await p.clock.runFor(ms);await settle(p)};
      w.calc=async()=>{await w.tick();await w.tick(1200)};                                      // venter også ut pausen mellom to kall
      w.stat=async re=>parseFloat(((await p.textContent('#rStats')).match(re)?.[1]||'0').replace(',','.'));w.km=()=>w.stat(/Distanse([\d,]+) km/);w.hint=()=>txt(p,'rHint');w.says=async()=>(await p.textContent('#toast')).trim();
      w.shut=()=>p.evaluate(()=>['rRide','rSave'].every(i=>document.getElementById(i).disabled));
      w.lines=()=>p.evaluate(()=>['#map path[stroke="#0a84ff"][fill="none"]:not([stroke-dasharray])','#map path[stroke-dasharray]'].map(q=>document.querySelectorAll(q).length).join('+'));   // streker: ferdig + på vei
      w.dots=()=>p.evaluate(()=>document.querySelectorAll('#map path[fill-opacity="1"]').length);
      w.go=async(view,size)=>{if(size)await p.setViewportSize(size);await p.click('#home [data-s=bike]');await p.evaluate(v=>localStorage.setItem('trakk.mapView',v),JSON.stringify(view));await p.click('.tabs [data-t=ruter]');await settle(p);await w.tick(300);await p.locator('#map').scrollIntoViewIfNeeded()};
      return w;
    }
    const w=await world({key:'testkey'}),{p,asked,sick,kv,at,tick,calc,stat,km,hint,says,shut,lines,dots,seen}=w;
    await w.go([59.9,10.7,12]);
    ok(await p.isVisible('#map.leaflet-container'),'kartet starter fra lokal kopi av Leaflet');
    const tiles=()=>seen.filter(x=>x.h==='tile.openstreetmap.org');
    ok(tiles().length>3&&tiles().every(x=>x.ref===own),'kartbildene sier hvilket nettsted de hentes fra, som OpenStreetMap krever, og ikke mer enn det',tiles().length+' bilder · '+[...new Set(tiles().map(x=>x.ref||'uten avsender'))].join(' '));
    ok(await p.evaluate(()=>{const a=document.querySelector('#map .leaflet-control-attribution'),l=[...a.querySelectorAll('a')];return a.textContent.trim()==='© OpenStreetMap'&&l.length===1&&l[0].href==='https://www.openstreetmap.org/copyright'&&l[0].target==='_blank'}),'kartet krediterer OpenStreetMap med lenke, som åpnes ved siden av Tråkk');
    const cred=await p.evaluate(()=>({t:document.querySelector('.cred').textContent,l:[...document.querySelectorAll('.cred a')].map(a=>a.href),mail:[...document.querySelectorAll('.mail')].map(a=>[a.textContent,a.getAttribute('href'),a.closest('section').id]),seen:document.querySelector('.cred .mail').getBoundingClientRect().width>60}));
    ok(/FOSSGIS/.test(cred.t)&&/© Kartverket/.test(cred.t)&&cred.l.includes('https://www.openstreetmap.org/fixthemap')&&cred.l.includes('https://www.openstreetmap.org/copyright'),'under kartet står det hvem som lager veiene og høydene, og hvor du melder feil i kartet',cred.t.replace(cred.mail[0][0],'…'));
    ok(cred.seen&&cred.mail.length===2&&cred.mail[0][2]==='p-ruter'&&cred.mail.every(m=>/^[^@\s]+@[^@\s]+\.[a-z]+$/.test(m[0])&&m[1]==='mailto:'+m[0])&&!fs.readFileSync(path.join(ROOT,'index.html'),'utf8').includes(cred.mail[0][0]),'kontaktadressen står der FOSSGIS vil ha den, som lenke, men ikke som ren tekst i koden',cred.mail.map(m=>m[2]).join(' og '));

    await at(.3);await calc();
    ok(asked.length===0&&await hint()==='Klikk der ruten skal gå videre.'&&await shut(),'ett punkt er ingen rute, og du får vite hva som er neste');
    w.hold=true;await at(.42);await calc();const w0=[await hint(),await lines(),await shut()].join();w.hold=false;asked[0].go();await calc();const k2=await km(),q0=asked[0];
    ok(w0==='Beregner rute … Du kan tegne videre.,0+1,true'&&k2>1&&await lines()==='1+0'&&!(await shut())&&await hint()==='Klikk for å forlenge ruten.','to klikk gir en rute langs vei, med distanse, høydemeter og stigning. Den er prikket til den er klar',(await p.textContent('#rStats')).replace(/([a-z])(?=\d)/g,'$1 ').replace(/(?<=[m%])(?=[A-Z])/g,' · '));
    ok(q0.method==='POST'&&q0.b.costing==='bicycle'&&q0.b.elevation_interval===30&&q0.b.locations.every(l=>l.search_cutoff===300)&&q0.ref===own&&q0.id===new URL(srv.url).host+'/','rutetjenesten får vite hvilket nettsted som spør, slik de ber om, og ingenting mer',q0.ref+' · '+q0.id);
    ok(kv.length>0&&kv.every(n=>n<=50)&&await stat(/Bratteste([\d,]+)/)<7,'høydene er Kartverkets, ikke de som hopper opp og ned',kv.reduce((a,b)=>a+b,0)+' punkter i '+kv.length+' kall');

    w.hold=true;await at(.5);await tick();await tick(1200);await at(.58);await calc();await at(.66);await calc();
    const n1=asked.length,c1=kv.length;asked[1].go();await calc();const part=await lines();w.hold=false;asked[2].go();await calc();const k5=await km();
    ok(n1===2&&part==='1+1'&&asked.length===3&&asked.map(x=>x.n).join()==='2,2,3'&&w.most===1&&k5>k2*2&&kv.length>c1&&await lines()==='1+0','klikker du fort, hentes de som venter, samlet i ett kall, og ruten vokser etter hvert',k2+' → '+k5+' km, '+asked.length+' kall');
    const c2=kv.length;await p.click('#rUndo');await p.click('#rUndo');await calc();const k3=await km();await at(.58);await calc();
    ok(k3<k5&&await km()>k3&&await dots()===4&&asked.length===3&&kv.length===c2,'«Angre», og det samme punktet på nytt, trenger ingen nye kall',k3+' km');
    await at(.62,.5,{clickCount:2});await calc();ok(await dots()===5&&asked.length===4,'et dobbeltklikk er ett punkt');
    sick.push([502,'<html>502 Bad Gateway</html>'],[429,'{"error":"rate limit"}']);const k7=await km();await at(.67);await calc();const w1=await hint(),s1=await shut();await tick(3100);await tick(6100);
    ok(/opptatt/.test(w1)&&s1&&asked.length===7&&await km()>k7&&await lines()==='1+0'&&!(await shut()),'er rutetjenesten full eller nede et øyeblikk, prøver Tråkk igjen i stedet for å tegne en rett linje',w1);
    w.hold=true;await at(.7);await calc();await at(.72);await calc();await p.click('#rClear');await calc();const c0=[await km(),await lines(),await hint()].join(),n8=asked.length;w.hold=false;
    await at(.3,.4);await at(.5,.4);await calc();const c3=[await km()>1,await lines(),asked.length-n8].join();asked[n8-1].go();await calc();
    ok(c0==='0,0+0,Klikk i kartet for å legge til punkter.'&&c3==='true,1+0,1'&&await dots()===2,'«Tøm» er tomt, også om svar var på vei, og neste rute trenger ikke vente på dem',c3);
    for(let i=0;i<3;i++)sick.push([503,'Service Unavailable']);const n9=asked.length;await at(.55,.4);await calc();await at(.6,.4);await tick(3100);await tick(6100);const w2=[await hint(),await lines(),await shut()].join(),n2=asked.length;await p.click('#rAgain');await calc();
    ok(w2==='Rutetjenesten svarer ikke. Prøv igjen,1+1,true'&&n2===n9+3&&asked.length===n9+4&&asked.at(-1).n===3&&await lines()==='1+0'&&!(await shut()),'svarer den ikke, får du vite det og kan prøve igjen, og køen maser ikke',w2);
    w.hold=true;const n3=asked.length;await at(.62,.4);await calc();await tick(5000);const w4=await hint();await tick(10000);await tick(3100);await tick(15100);const w5=await hint(),n4=asked.length;asked.slice(n3).forEach(a=>a.go());w.hold=false;await p.click('#rAgain');await calc();
    ok(/^Rutetjenesten er treg/.test(w4)&&w5==='Rutetjenesten svarer ikke. Prøv igjen'&&n4===n3+2&&await lines()==='1+0','er den treg, står det der, og etter et halvt minutt gir Tråkk seg',w4);
    sick.push([503,'x']);await at(.64,.4);await calc();const n5=asked.length;await p.click('#rUndo');await at(.63,.4);await calc();
    ok(asked.length===n5+1&&await lines()==='1+0','«Angre» mens den venter, slipper neste punkt til');
    await p.context().setOffline(w.off=true);await at(.65,.4);await calc();const w3=await hint();await p.context().setOffline(w.off=false);await p.click('#rAgain');await calc();
    ok(w3==='Rutetjenesten svarer ikke. Er du på nett? Prøv igjen'&&await lines()==='1+0','uten nett får du vite det med en gang',w3);

    w.ill=1;const n6=asked.length;await at(.67,.4);await calc();await tick(1200);const e1=[await hint(),await shut()].join(),c4=kv.length;await at(.69,.4);await calc();const c5=kv.length;w.ill=0;await p.click('#rAgain');await calc();
    ok(e1==='Høydene er omtrentlige, for Kartverket svarte ikke. Prøv igjen,false'&&c5===c4&&asked.length===n6+2&&await hint()==='Klikk for å forlenge ruten.'&&await stat(/Bratteste([\d,]+)/)<7,'svarer ikke Kartverket, får du ruten likevel, og kan hente høydene på nytt uten å beregne veien igjen',e1);
    const k6=await km(),n7=asked.length,h7=w.high.length;await at(.93,.4);await calc();
    ok(await km()>k6&&/Fant ingen vei dit/.test(await says())&&await lines()==='1+0'&&asked.length===n7+1&&w.high.length===h7&&!(await shut()),'går det ingen vei dit, blir det en rett linje, også over vann',await says());
    await p.click('#rUndo');await calc();const n10=asked.length;w.hold=true;await at(.7,.42);await calc();await at(.92,.42);await at(.72,.42);await at(.73,.45);await calc();w.hold=false;asked.at(-1).go();for(let i=0;i<8;i++)await tick(1200);
    ok(await lines()==='1+0'&&!(await shut())&&asked.length-n10<=7,'har ett av flere punkter ingen vei, finner Tråkk ut hvilket, og de andre følger veien',asked.slice(n10).map(x=>x.n).join(' '));
    await p.click('#rClear');await calc();await at(.3,.4);await at(.5,.4);await calc();const k1=await km();
    const n11=asked.length;await p.click('#rFollow');await calc();const kr=await km(),n12=asked.length;await p.click('#rFollow');await calc();
    ok(kr>0&&kr<k1&&n12===n11&&asked.length===n11&&await km()===k1,'uten «Følg veier» blir det rette linjer, og veien er husket når du slår det på igjen',k1+' → '+kr+' km');
    await p.fill('#rName','Kveldsrunden');await p.click('#rSave');
    ok(k1>1&&(await p.$$('#rlist .card')).length===1&&/Kveldsrunden/.test(await p.textContent('#rlist')),'ruten lagres med navn');
    await p.click('#rClear');await p.click('#rlist [data-rv]');await calc();await p.click('#rUndo');await calc();
    ok(Math.abs(await km()-k1)<.15&&await hint()==='Klikk i kartet for å tegne en ny rute.','en lagret rute vises igjen, og blir stående selv om du trykker Angre',await km()+' km');

    const gpx=(name,ele)=>({name:name+'.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from('<?xml version="1.0"?><gpx xmlns="http://www.topografix.com/GPX/1/1"><trk><name>'+name+'</name><trkseg>'+Array.from({length:80},(_,i)=>`<trkpt lat="59.9" lon="${(10.6+i*.0005).toFixed(5)}">${ele(i)}</trkpt>`).join('')+'</trkseg></trk></gpx>')});
    const g0=[asked.length,w.high.length,kv.length];await p.setInputFiles('#fGpx',gpx('Med høyder',i=>i%20===7?'':`<ele>${200+i}</ele>`));await tick();const g1=[await txt(p,'rStats'),asked.length,w.high.length,kv.length];
    ok(/Høydemeter7\d m/.test(g1[0])&&g1.slice(1).join()===g0.join()&&/^Importerte Med høyder$/.test(await says()),'en GPX-fil med høyder brukes som den er, uten at noen får vite om den',g1[0].replace(/([a-z])(?=\d)/g,'$1 '));
    await p.setInputFiles('#fGpx',gpx('Uten høyder',()=>''));await tick();const g2=await stat(/Høydemeter(\d+) m/);
    ok(kv.length>g0[2]&&asked.length===g0[0]&&w.high.length===g0[1]&&g2>15&&g2<60,'mangler høydene, hentes de fra Kartverket',g2+' m');
    await p.setInputFiles('#fGpx',{name:'x.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from('<gpx></gpx>')});await tick();
    ok(/^GPX: For få punkter/.test(await says())&&!/Henter/.test(await hint()),'en tom fil gir en forklaring',await says());

    await p.click('#cTr');await settle(p);const t0=tiles().length;await p.click('#rlist [data-rr]');await settle(p);
    ok(await p.isVisible('#rideMap.leaflet-container')&&tiles().length>t0&&tiles().every(x=>x.ref===own)&&(await p.textContent('#rideMap .leaflet-control-attribution')).trim()==='© OpenStreetMap','kartet er med når du sykler ruten');
    await p.click('#bStart');await p.clock.runFor(61000);const info=await txt(p,'rideInfo');
    ok(parseFloat(info.replace(',','.'))>.15&&/ km · \d+ moh$/.test(info),'du flytter deg langs ruten når du tråkker',info);
    const inv=()=>p.evaluate(()=>['map','rideMap'].map(i=>getComputedStyle(document.querySelector('#'+i+' .leaflet-tile-pane')).filter.includes('invert')).join());
    await p.emulateMedia({colorScheme:'light'});const lys=await inv();await p.emulateMedia({colorScheme:'dark'});
    ok(lys==='false,false'&&await inv()==='true,true','kartet blir mørkt i mørk modus',await inv());
    const when=await w.times(),gap=Math.min(...when.slice(1).map((t,i)=>t-when[i]));ok(when.length>=asked.length&&gap>=1000,'rutetjenesten får aldri mer enn ett kall i sekundet',when.length+' kall, minst '+gap+' ms mellom');
    const quiet=seen.filter(x=>!/openstreetmap/.test(x.h));
    ok(quiet.length>2&&quiet.every(x=>!x.ref),'ingen andre får vite hvilken side du er på',[...new Set(quiet.map(x=>x.h))].join(', '));
    ok(p.ext.every(u=>/^https:\/\/(tile\.openstreetmap\.org|intervals\.icu|valhalla1\.openstreetmap\.de|ws\.geonorge\.no)\//.test(u)),'bare karttjenestene og intervals.icu kontaktes');
    ok(p.errs.length===0,'ingen feil i nettleseren',p.errs.join(' | '));

    /* utlandet, på telefon */
    const f=await world({});await f.go([45.07,6.05,12],{width:390,height:844});await f.at(.2);await f.at(.8);await f.calc();
    ok(await f.km()>1&&f.kv.length===0&&f.high.length===0&&f.asked.length===1&&await f.stat(/Bratteste([\d,]+)/)<=15&&await f.hint()==='Klikk for å forlenge ruten.','i utlandet spørres ikke Kartverket, og de grove høydene jevnes ut',(await f.p.textContent('#rStats')).replace(/([a-z])(?=\d)/g,'$1 ').replace(/(?<=[m%])(?=[A-Z])/g,' · '));
    await f.p.click('#rFollow');await f.calc();ok(f.high.length===1&&f.high[0].b.shape.length>20&&await f.stat(/Høydemeter(\d+) m/)>20,'rette linjer i utlandet får høyder fra den samme tjenesten',f.high[0].b.shape.length+' punkter');
    const fit=await f.p.evaluate(()=>{const c=document.querySelector('.cred').getBoundingClientRect(),m=document.querySelector('.cred .mail').getBoundingClientRect();return [document.documentElement.scrollWidth<=innerWidth,c.right<=innerWidth,m.right<=innerWidth].join()});
    ok(fit==='true,true,true','kontakt og kilder får plass på telefonen');
    await f.p.click('#rFollow');await f.p.click('#rClear');for(let i=0;i<5;i++){await f.p.click('#map .leaflet-control-zoom-out');await f.tick(400)}const n13=f.asked.length;await f.at(.25,.6);await f.at(.85,.6);await f.calc();
    ok(/^Det er mer enn 140 km/.test(await f.hint())&&f.asked.length===n13&&await f.shut(),'er det for langt mellom to punkter, får du vite hva du kan gjøre',await f.hint());
    await f.p.click('#rUndo');await f.calc();ok(await f.hint()==='Klikk der ruten skal gå videre.'&&!f.p.errs.length,'og «Angre» rydder opp',f.p.errs.join(' | '));
  },

  async kjente({browser,srv}){
    console.log('Kjente ruter: ferdige i appen, med tid etter FTP og vekt');
    const flat=s=>s.replace(/\s+/g,' ').trim(),go=async(p,t)=>{await p.click('.tabs [data-t='+t+']');await settle(p);await p.clock.runFor(400);await settle(p)};
    const p=await open(browser,srv.url,{settings:{key:'',ftp:200,kg:70,bike:8},icu:()=>({status:200,body:'[]'})}),asked=[],files=[];
    p.on('request',r=>{const u=new URL(r.url());if(/valhalla|geonorge/.test(u.host))asked.push(u.host);if(/plan\/ruter\.js/.test(u.pathname))files.push(u.pathname)});
    await p.click('#home [data-s=bike]');await settle(p);const f0=files.length;await p.context().route('**/plan/ruter.js*',r=>r.abort('internetdisconnected'));await go(p,'ruter');
    const e0=await txt(p,'kInfo'),e1=await p.locator('#klist .card').count();await p.context().unroute('**/plan/ruter.js*');await p.click('#kAgain');await p.waitForSelector('#klist .card');
    ok(f0===0&&/^Fikk ikke hentet plan\/ruter\.js\. Er du på nett\? Prøv igjen$/.test(e0)&&e1===0,'rutene hentes først når du åpner «Ruter», og du kan prøve igjen uten nett',e0);
    const read=()=>p.evaluate(()=>[...document.querySelectorAll('#klist .card')].map(c=>({n:c.querySelector('h3').textContent,l:c.querySelector('.kt span').textContent,t:c.querySelector('p').textContent,m:c.querySelector('.kt b').textContent.match(/^(\d+)–(\d+) min$/)?.slice(1).map(Number)||[],s:c.querySelector('.meta').textContent.match(/([\d,]+) km(\d+) hmmaks ([\d,]+) %/)?.slice(1).map(x=>+x.replace(',','.'))||[],svg:!!c.querySelector('svg polygon')})));
    const L=await read(),by=n=>L.find(x=>x.n.startsWith(n));
    ok(L.length===12&&new Set(L.map(x=>x.n)).size===12&&L.every(x=>x.l&&x.t&&x.svg&&x.s.length===3&&x.m.length===2&&x.m[0]<x.m[1]),'tolv ruter, hver med land, tekst, lengde, stigning, profil og tid',L.map(x=>x.n+' '+x.m.join('–')).join(' · '));
    ok(L.every((x,i)=>!i||L[i-1].m[0]<=x.m[0]),'de står fra kort til lang tid');
    /* det som er kjent om stigningene: lengde i km, høydemeter, og bratteste hundre meter */
    const F={'Alpe':[13.8,15.2,1050,1160],'Mont Ventoux':[21,22,1550,1630],'Stelvio':[24,25.2,1800,1880],'Sa Calobra':[9.4,10.4,670,720],'Tourmalet':[18.4,19.2,1370,1420],'Galibier':[17.4,18.4,1200,1260],'Trollstigen':[18,19.5,690,830],'Lysebotn':[7,8,610,650],'La Planche':[5.8,7.6,500,560],'Cipressa':[26,27.6,370,440],'VM-runden':[17.8,19.4,230,320],'Atlanterhavsveien':[16,17.2,20,100]};
    const bad=Object.entries(F).filter(([n,[a,b,c,d]])=>{const x=by(n);return !x||x.s[0]<a||x.s[0]>b||x.s[1]<c||x.s[1]>d||x.s[2]>15}).map(([n])=>n+' '+by(n)?.s);
    ok(!bad.length,'lengde og høydemeter stemmer med det som er kjent, og ingen er brattere enn 15 %',bad.join(' | ')||L.map(x=>x.s.join('/')).join(' '));
    const info=await txt(p,'kInfo');ok(/^Tidene går fra hardt \(170 W\) til rolig \(140 W\), når du veier 70 kg\./.test(info),'det står hva tidene bygger på',info);
    /* regnet for hånd: i jevn stigning går nesten all watt til å løfte vekten */
    const al=by('Alpe'),min=78*9.81*(al.s[1]+al.s[0]*1000*.004)/170/60;ok(al.m[0]>min*.99&&al.m[0]<min*1.12,'tiden opp Alpe d’Huez stemmer med fysikken',al.m[0]+' min, og minst '+min.toFixed(0)+' uten luftmotstand');
    ok(asked.length===0,'verken rutetjenesten eller Kartverket spørres');
    await go(p,'innst');await p.fill('#sKg','90');await p.dispatchEvent('#sKg','change');await go(p,'ruter');const M=await read();
    ok(M.find(x=>x.n.startsWith('Alpe')).m[0]>al.m[0]+10&&/veier 90 kg/.test(await txt(p,'kInfo')),'endrer du vekten, følger tidene med',al.m.join('–')+' → '+M.find(x=>x.n.startsWith('Alpe')).m.join('–'));
    ok(await p.locator('#rlistH').isHidden(),'uten egne ruter står det ingen tom overskrift over dem');
    await p.locator('#klist .card',{hasText:'Trollstigen'}).locator('[data-kv]').click();await p.clock.runFor(1000);await settle(p);
    const v=[await p.inputValue('#rName'),flat(await p.textContent('#rStats')),await p.evaluate(()=>{const r=document.getElementById('map').getBoundingClientRect();return r.top<innerHeight&&r.bottom>0})];
    ok(v[0]==='Trollstigen'&&/^Distanse18,\d km/.test(v[1])&&v[2],'«Vis» viser ruten i kartet, og kartet er på skjermen',v.join(' · '));
    await p.click('#rSave');ok(await p.locator('#rlist .card').count()===1&&/Trollstigen/.test(await p.textContent('#rlist'))&&await p.locator('#rlistH').isVisible()&&await p.locator('#klist .card').count()===12,'og kan lagres blant dine egne');
    await p.click('#cTr');await settle(p);await p.locator('#klist .card',{hasText:'Sa Calobra'}).locator('[data-kr]').click();await settle(p);const r0=await txt(p,'rideInfo');await p.click('#bStart');await p.clock.runFor(61000);const r1=await txt(p,'rideInfo');
    ok(/^\d+–\d+ min · 0,00 \/ 1\d,\d km · 2\d moh$/.test(r0)&&await p.locator('#lapBox').isHidden()&&parseFloat(r1.replace(',','.'))>.05,'«Sykle» setter i gang ruten, og du flytter deg',r0+' → '+r1);
    ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));
    const m=await open(browser,srv.url,{icu:()=>({status:200,body:'[]'})});await m.setViewportSize({width:360,height:760});await m.click('#home [data-s=bike]');await go(m,'ruter');await m.waitForSelector('#klist .card');
    const w=await m.evaluate(()=>[document.documentElement.scrollWidth<=innerWidth,[...document.querySelectorAll('#klist .card *')].every(e=>{const r=e.getBoundingClientRect();return r.right<=innerWidth}),[...document.querySelectorAll('#klist .kt b')].every(e=>e.getClientRects().length===1)].join());
    ok(w==='true,true,true'&&!m.errs.length,'alt får plass på en smal telefon',w);
  },

  async runder({browser,srv}){
    console.log('Runder: en rute som slutter der den starter, kan sykles flere ganger');
    const p=await open(browser,srv.url,{settings:{key:'',ftp:200,kg:70},icu:()=>({status:200,body:'[]'})}),run=async s=>{await p.clock.runFor(s*1000);await settle(p)},info=()=>txt(p,'rideInfo'),laps=()=>txt(p,'lapN'),num=s=>parseFloat(s.replace(',','.')),pos=async()=>num((await info()).match(/([\d,]+) \/ /)[1]),tot=async()=>num((await info()).match(/\/ ([\d,]+) km/)[1]);
    await p.click('#home [data-s=bike]');await p.click('.tabs [data-t=ruter]');await p.waitForSelector('#klist .card');
    const known=async n=>{await p.locator('#klist .card',{hasText:n}).locator('[data-kr]').click();await settle(p);return p.isVisible('#lapBox')};
    const k=[await known('Trollstigen'),await known('Stelvio'),await known('Atlanterhavsveien')];ok(k.join()==='false,false,true','bare ruter som slutter der de starter, har runder',k.join());
    ok(await known('VM-runden')&&/Velg antall runder, og trykk ▶$/.test(await txt(p,'toast'))&&await laps()==='1'&&await p.isDisabled('#lapDn'),'VM-runden er klar med én runde, og du får vite at du kan velge',await txt(p,'toast'));
    const m=async()=>(await info()).match(/^(\d+)–(\d+) min/).slice(1).map(Number),m1=await m(),t1=await tot();await p.click('#lapUp');await p.click('#lapUp');const m3=await m(),t3=await tot();
    ok(await laps()==='3'&&Math.abs(t3-3*t1)<.2&&m3.every((x,i)=>Math.abs(x-3*m1[i])<=3)&&await txt(p,'vLeft').then(x=>Math.abs(num(x)-t3)<.1),'tre runder gir tre ganger så langt og så lang tid',t1+' km, '+m1.join('–')+' min → '+t3+' km, '+m3.join('–')+' min');
    await p.click('#lapDn');ok(await laps()==='2'&&Math.abs(await tot()-2*t1)<.2,'og kan settes ned igjen',await info());
    for(let i=0;i<60&&!(await p.isDisabled('#lapUp'));i++)await p.click('#lapUp');ok(await p.isDisabled('#lapUp')&&await tot()<=500,'det stopper før det blir for mye',await laps()+' runder, '+await tot()+' km');
    ok(await known('VM-runden')&&await laps()==='1','velger du ruten på nytt, starter den med én runde');
    /* en ring på rundt 630 meter */
    const pt=Array.from({length:41},(_,i)=>{const a=i/40*2*Math.PI;return `<trkpt lat="${(59.9+.0009*Math.sin(a)).toFixed(6)}" lon="${(10.6+.0018*(Math.cos(a)-1)).toFixed(6)}"><ele>${(100+2*Math.sin(a)).toFixed(1)}</ele></trkpt>`}).join('');
    await p.setInputFiles('#fGpx',{name:'ring.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from('<?xml version="1.0"?><gpx xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Ringen</name><trkseg>'+pt+'</trkseg></trk></gpx>')});await run(1);
    await p.click('#cTr');await settle(p);await p.click('#rRide');await settle(p);const l1=await tot();await p.click('#lapUp');await p.click('#bStart');let g=0;for(;g<40&&await pos()<=l1*1.02;g++)await run(5);
    const i2=await info();ok(l1>.5&&l1<.8&&/^Runde 2 av 2 · /.test(i2)&&await txt(p,'toast')==='Runde 2 av 2'&&await p.isDisabled('#lapDn'),'underveis ser du hvilken runde du er på, og en runde du har begynt på, kan ikke tas bort',i2);
    const track=(await dbGet(p,'kv','current')).samples.filter(s=>s.la!=null);ok(track.length>20&&track.every(s=>Math.abs(s.la-59.9)<.001&&s.al>97&&s.al<103),'sporet følger ringen, også på runde to');
    await p.click('#lapUp');const i3=await info(),d3=await p.isDisabled('#lapDn');ok(/^Runde 2 av 3 · /.test(i3)&&!d3&&await p.isVisible('#lapBox'),'du kan legge til en runde mens du sykler',i3);
    const saved=(await dbGet(p,'kv','current'));ok(saved.route.laps===3&&saved.route.lat.length===3*(saved.route.lapN-1)+1,'og den er med hvis siden lukkes');
    await p.reload();await settle(p);await p.waitForSelector('#sheet:not([hidden])',{timeout:5000}).catch(()=>{});await p.click('#shOk');await settle(p);const i4=await info();
    ok(/^Runde 2 av 3 · /.test(i4)&&await laps()==='3','åpner du Tråkk igjen, fortsetter du på samme runde',i4);
    await p.click('#cTr');await settle(p);await p.click('#bStart');for(g=0;g<60&&await p.isVisible('#rideRoute');g++)await run(5);
    const end=await dbGet(p,'kv','current'),d=end?end.pos/1000:0;ok(g<60&&Math.abs(d-3*l1)<.15,'turen er ferdig etter tre runder',d.toFixed(2)+' km av '+(3*l1).toFixed(2));
    ok(!p.errs.length,'ingen feil i nettleseren',p.errs.join(' | '));
    const f=await open(browser,srv.url,{icu:()=>({status:200,body:'[]'})});await f.setViewportSize({width:360,height:760});await f.click('#home [data-s=bike]');await f.click('.tabs [data-t=ruter]');await f.waitForSelector('#klist .card');await f.locator('#klist .card',{hasText:'VM-runden'}).locator('[data-kr]').click();await settle(f);for(let i=0;i<11;i++)await f.click('#lapUp');
    const w=await f.evaluate(()=>[document.documentElement.scrollWidth<=innerWidth,[...document.querySelectorAll('.rp .hd *')].every(e=>e.getBoundingClientRect().right<=innerWidth)].join());ok(w==='true,true'&&!f.errs.length,'tolv runder får plass på en smal telefon',w);
  },

  async hoyder(){
    console.log('Høyder: bru, tunnel, ferge, grense og grov modell');
    const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8'),cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);if(i<0||j<0)throw new Error('finner ikke «'+a+'» i index.html');return src.slice(i,j)};
    const M=new Function(cut('const hav=','function gradeColor')+cut('function decodeLine','/* Høyder. Kartverket')+cut('const cum=','let kN=0')+cut('const med=','/* streken på kartet')+'return {hav,buildRoute,decodeLine,along,roadHeights,joinLegs,fill,slope}')();
    let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647,noise=a=>(rnd()-.5)*2*a,r1=x=>Math.round(x*10)/10;
    const N=(n,f)=>Array.from({length:n},(_,i)=>f(i)),err=(h,t)=>Math.max(...h.map((x,i)=>Math.abs(x-t[i]))),up=h=>h.reduce((a,x,i)=>a+(i?Math.max(0,x-h[i-1]):0),0),steep=h=>Math.max(...h.map((x,i)=>i>2?Math.abs(x-h[i-3])/.9:0));
    const same=(a,b)=>a.length===b.length&&a.every((p,i)=>Math.abs(p[0]-b[i][0])<1e-6&&Math.abs(p[1]-b[i][1])<1e-6);
    ok(same(M.decodeLine('_p~iF~ps|U_ulLnnqC_mqNvxq`@'),[[3.85,-12.02],[4.07,-12.095],[4.3252,-12.6453]]),'veien leses riktig fra tekst (eksemplet i beskrivelsen av formatet)');
    const P=N(300,()=>[noise(80),noise(170)]);ok(same(M.decodeLine(encode(P)),P),'og for 300 tilfeldige punkter på kloden');

    const hills=N(400,i=>120+45*Math.sin(i/22)+12*Math.sin(i/7)),rough=hills.map(h=>r1(h+noise(22)));
    let h=M.roadHeights(rough,hills.map(x=>r1(x+noise(.4))));
    ok(err(h,hills)<4&&Math.abs(up(h)/up(hills)-1)<.12,'vanlig vei følger Kartverket, selv om den grove modellen spretter',`største avvik ${err(h,hills).toFixed(1)} m · ${Math.round(up(h))} av ${Math.round(up(hills))} høydemeter`);
    const v=N(120,i=>100+Math.abs(i-60)*3);h=M.roadHeights(v.map(x=>r1(x+noise(8))),v);
    ok(err(h,v)<4&&Math.abs(steep(h)-10)<.5,'en skarp dalbunn med 10 % på begge sider blir ikke flatet ut',err(h,v).toFixed(1)+' m');

    /* bru: dalen under er dyp, og i sjøen er det ingen høyde */
    const deck=N(200,i=>60+(i<70?(70-i)*1.5:i>130?(i-130)*1.2:0)),bed=deck.map((x,i)=>i>=70&&i<=130?(i>80&&i<120?undefined:x-8*Math.min(i-69,131-i)):x),lin=deck.map((x,i)=>r1(i>=70&&i<=130?x+9:x+9+noise(5)));
    h=M.roadHeights(lin,bed);ok(err(h,deck)<6&&steep(h)<7,'en lang bru går rett over, ikke ned i fjorden',err(h,deck).toFixed(1)+' m');
    const hill=deck.map((x,i)=>i>=70&&i<=130?x+15*Math.min(i-69,131-i):x);h=M.roadHeights(lin,hill);ok(err(h,deck)<6&&steep(h)<7,'en lang tunnel går gjennom fjellet, ikke over',err(h,deck).toFixed(1)+' m');
    const flat=N(120,i=>50+i*.5),two=flat.map((x,i)=>i>=52&&i<=54?x+30:i>=56&&i<=95?undefined:x),own=flat.map((x,i)=>r1(i>=55&&i<=96?x+4:x+4+noise(4)));
    h=M.roadHeights(own,two);ok(err(h,flat)<6&&steep(h)<8,'en kort tunnel rett før en bru blir ingen bakke',err(h,flat).toFixed(1)+' m');
    const gorge=flat.map((x,i)=>i>=40&&i<=42?x-25:x);h=M.roadHeights(flat.map(x=>r1(x+noise(4))),gorge);ok(err(h,flat)<3,'en kort bru over et juv heller ikke',err(h,flat).toFixed(1)+' m');

    const climb=N(300,i=>200+i*2.4),cliff=climb.map((x,i)=>r1(x+(i>100&&i<118?70*Math.sin((i-100)/18*Math.PI):noise(15))));h=M.roadHeights(cliff,climb.map(()=>null));
    ok(steep(h)<=15.01&&Math.abs(h.at(-1)-climb.at(-1))<25&&Math.abs(up(h)/up(climb)-1)<.12,'uten Kartverket jevnes den grove modellen ut, og ingen bakke blir over 15 %',`bratteste ${steep(h).toFixed(1)} % · ${Math.round(up(h))} av ${Math.round(up(climb))} høydemeter`);
    h=M.roadHeights(climb.map(x=>r1(x+20+noise(2))),climb.map((x,i)=>i<150?x:null));ok(steep(h)<13&&Math.abs(h[151]-h[149]-4.8)<3,'krysser du grensen, blir det ingen kant der målingene slutter',(h[151]-h[149]).toFixed(1)+' m på 60 m');
    h=M.roadHeights(N(9,()=>null),N(9,()=>null));ok(h.every(x=>x===0),'uten noen høyder er ruten flat');
    ok(M.fill([null,null,4,null,null,10,null]).join()==='4,4,4,6,8,10,10'&&M.slope([0,0,0,100,0,0,0],10).every((x,i,a)=>!i||Math.abs(x-a[i-1])<=10),'hull fylles rett over, og grensen for stigning holdes');

    /* strekninger satt sammen, med skjøten midt på en bru */
    const at=i=>[60+i*30/111195,6],leg=(a,z,kar)=>({pts:[at(a),at((a+z)/2|0),at(z)],own:lin.slice(a,z+1),kar:kar.slice(a,z+1)}),whole=M.buildRoute(M.joinLegs([leg(0,199,bed)]),'x'),split=M.buildRoute(M.joinLegs([leg(0,100,bed),leg(100,140,bed),leg(140,199,bed)]),'x');
    ok(whole.ele.length===split.ele.length&&whole.ele.every((x,i)=>Math.abs(x-split.ele[i])<.01)&&split.maxGr<7,'et punkt midt på brua lager ingen kant',split.maxGr.toFixed(1)+' %');
    const raw=M.joinLegs([leg(0,199,bed)]);ok(raw.every((q,i)=>!i||M.hav(raw[i-1],q)<=30.01)&&Math.abs(whole.total-199*30)<=10,'ruten har et punkt minst hver 30. meter, og riktig lengde',(whole.total/1000).toFixed(2)+' km');
    let bad=0;for(let k=0;k<3000;k++){const n=2+Math.floor(rnd()*80),g=rnd(),o=N(n,()=>rnd()<.1?null:r1(300+noise(g*300))),z=N(n,()=>{const q=rnd();return q<.2?null:q<.3?undefined:300+noise(g*300)}),q=M.roadHeights(o,z);if(q.length!==n||q.some(x=>!isFinite(x)||x<-1500||x>2100))bad++}
    ok(!bad,'3000 tilfeldige ruter gir alltid gyldige høyder',bad+' feil');
  },
});
