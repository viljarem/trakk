// Kontroll av kjernen i «Planlegg» (plan/kjerne.js), uten nettleser: øktspråket, soner, kalenderregler, planer, konkurranse og sending.
// Tallene er oppdiktet. Tekstformene er de intervals.icu er kjent for å lese.
const K=require('../plan/kjerne.js');
const TH={ride:{p:250,h:165,max:185},run:{s:1000/270,p:280,h:170,max:188},swim:{s:100/105,h:160}};
const strip=x=>JSON.parse(JSON.stringify(x,(k,v)=>k==='raw'?undefined:v));

/* tilfeldige økter med rare tekster. Skrevet ut og lest tilbake skal de bety det samme */
function fuzz(n,seed){
  const R=()=>(seed=Math.imul(seed^seed>>>15,2246822519)+0x9e3779b9|0,((seed^seed>>>13)>>>0)/4294967296),ri=(a,b)=>a+Math.floor(R()*(b-a+1)),pick=a=>a[ri(0,a.length-1)];
  const CUE=['','','','Hold igjen','5 min rolig','Hold 90 rpm','4x fort','85% følelse','Z2 følelse','Puls under 150bpm','30 sekunder','til 10:30','Crawl','Teknikk 3 slag','- strek først','ramp opp','free','press lap','2km igjen','50/50','Pace','HR','LTHR','200w','intensity=rest','Hold 4:30/km','100 m fort','1h30','ÆØÅ test','a  b   c','8m','Drag 1: hardt','fart 1.46-1.49 per 100','1,5 km','3 x 10','Warmup','Cooldown','Pool length: 50m','Bein (uten plate)','MMP 5m 90%','30s','15"',"5'",'I3','70%'];
  const NOTE=['','','Rolig dag','4x\nrare greier','- strek i notat','5m 80% i notat','Warmup','Se https://example.com/a?b=1','Pool length: 50m er kult','1. Først\n2. Så','Spis 60 g/t'];
  const T={ride:[['p','%',40,90],['p','abs',90,300],['h','%',60,100],['h','abs',100,180],['p','z',1,6]],run:[['s','%',60,105],['s','abs',200,500],['h','%',60,100],['p','%',60,110],['p','abs',150,400],['h','z',1,5],['s','z',1,5]],swim:[['s','%',70,105],['s','abs',75,160],['h','%',60,100]]};
  const tgt=sp=>{if(R()<.15)return null;const [m,u,lo,hi]=pick(T[sp]),a=ri(lo,hi),pace=u==='abs'&&m==='s';return {m,u,a,b:u==='z'?Math.min(7,a+ri(0,1)):pace?a-ri(0,15):a+ri(0,12),...(pace?{per:sp==='swim'?'100m':'km'}:{})}};
  const step=(sp,kind)=>{const s={k:'s',kind,txt:pick(CUE),t:kind==='r'&&R()<.6?null:tgt(sp),sec:null,m:null};if(R()<(sp==='swim'?.85:.35))s.m=sp==='swim'?ri(1,20)*25:pick([400,1000,1500,5000,21100]);else s.sec=pick([5,20,45,60,90,150,300,390,750,3600,5400]);
    if(!s.t&&sp==='ride'&&kind!=='r')s.free=true;if(s.t&&s.t.u==='%'&&R()<.2)s.ramp=true;if(sp!=='swim'&&R()<.2){const c=sp==='run'?ri(150,180):ri(60,110);s.cad=[c,c+pick([0,5])];if(sp==='run')s.spm=true}return s};
  const say=s=>[s.kind||'',s.sec??'',s.m??'',K.targetTxt(s.t)||'',!!s.ramp,s.cad?s.cad.join('-'):''].join('|'),flat=L=>L.filter(x=>x.k!=='t').map(x=>x.k==='r'?x.n+'x['+x.steps.map(say)+']':say(x)).join(' ; ');
  for(let i=0;i<n;i++){
    const sp=pick(['ride','run','swim']),items=[];if(R()<.6)items.push(step(sp,'w'));for(let j=ri(1,4);j--;)items.push(R()<.5?{k:'r',n:ri(2,12),txt:'',steps:Array.from({length:ri(1,3)},(_,q)=>step(sp,q&&R()<.6?'r':''))}:step(sp,R()<.1?'r':''));if(R()<.6)items.push(step(sp,'c'));
    const w={pool:sp==='swim'?pick([25,50,33]):null,poolY:false,note:pick(NOTE),items},o={sport:sp,css:sp==='swim'?105:0},x=K.write(w,o),P=K.parse(x);if(flat(P.items)!==flat(items)||(P.pool||null)!==w.pool||K.write(P,o)!==x)return {i,x,inn:flat(items),ut:flat(P.items)};
  }
  return null;
}

module.exports=({ok})=>({
  async kjerne(){
    console.log('10. Planlegg, kjernen: øktspråk, soner, regler og planer');
    ok(!require('./versjon').stale().length,'kontrollsummene i index.html stemmer med filene i plan/ (npm run sum)',require('./versjon').stale().map(x=>x[0]).join(', '));
    ok(require('./versjon').verOk(),'versjon.txt har samme versjon som index.html (npm run sum)');
    const eq=(a,b,w)=>ok(a===b,w,a===b?'':JSON.stringify(a)+' ≠ '+JSON.stringify(b));

    /* datoer: over sommertid, årsskifte og skuddår */
    ok(K.addDays('2027-03-27',2)==='2027-03-29'&&K.addDays('2028-02-28',1)==='2028-02-29'&&K.addDays('2026-12-31',1)==='2027-01-01','datoer regnes i hele døgn');
    ok(K.monday('2026-12-23')==='2026-12-21'&&K.monday('2026-12-27')==='2026-12-21'&&K.isoWeek('2027-01-01')===53&&K.isoWeek('2027-01-04')===1,'mandag og ukenummer',K.isoWeek('2027-01-01')+', '+K.isoWeek('2027-01-04'));

    /* tekst → økt. Hver form gir dette: varighet eller distanse, mål, og det som ikke er forstått */
    const one=t=>K.parse('- '+t).items[0],sig=s=>s?[s.sec??s.m+'m',K.targetTxt(s.t),s.kind,s.txt,s.x||''].join('|'):'ikke steg';
    const forms={'10m 55%':'600|55%|||','1h30m 68-76%':'5400|68-76%|||','90s 250w':'90|250w|||','2m30s Z1-Z2 Pace':'150|Z1-Z2 Pace|||','90m Z2-z3':'5400|Z2-Z3|||','12m ramp Z1-Z2 HR':'720|Z1-Z2 HR|||',
      '6m 98% LTHR intensity=interval':'360|98% LTHR|||','2m Z1 HR intensity=rest':'120|Z1 HR|r||','45s 102-120% Pace':'45|102-120% Pace|||','Hvile 15s':'15|||Hvile|','Press lap 9m 70-93% Pace':'540|70-93% Pace||Press lap|',
      'Hold igjen på drag 1 6m 98% LTHR':'360|98% LTHR||Hold igjen på drag 1|','5km 4:45/km pace':'5000m|4:45/km Pace|||','200mtr 1:45/100m pace':'200m|1:45/100m Pace|||','5m 140-150bpm':'300|140-150bpm|||','5m 75% HR':'300|75% HR|||','20m free':'1200||||','5:00 90%':'300|90%|||','10m 88-94% 90rpm':'600|88-94%|||','10m 75% noe ukjent':'600|75%|||noe ukjent'};
    const wrong=Object.entries(forms).filter(([t,e])=>sig(one(t))!==e);
    ok(!wrong.length,Object.keys(forms).length+' skrivemåter for steg leses riktig',wrong.map(([t,e])=>t+': '+sig(one(t))+' ≠ '+e).join(' ; '));
    ok(!K.parse('- Knebøy 3x12\n- Planke 3x40s').items.length&&K.parse('- Knebøy 3x12').odd.length===1,'styrkelinjer er ikke steg, og beholdes som tekst');

    const fz=fuzz(20000,7);ok(!fz,'20 000 tilfeldige økter betyr det samme når teksten leses tilbake',fz?JSON.stringify(fz):'');
    ok(K.autoName(K.parse('4x\n- 12m30s 92%\n- 3m 50% intensity=rest').items,'ride',TH)==='4 × 12 min 30 s I3','sekundene i et drag er med i navnet',K.autoName(K.parse('4x\n- 12m30s 92%\n- 3m 50% intensity=rest').items,'ride',TH));

    /* hel økt: tekst over og under, oppvarming, gjentakelse og nedtrapping */
    const A='Rolig økt på rulla.\nJevn tråkk.\n\nWarmup\n- 12m ramp Z1-Z2 HR\n\n5x\n- Hold igjen 6m 98% LTHR intensity=interval\n- 2m Z1 HR intensity=rest\n\nCooldown\n- 10m Z1 HR\n\nHusk mat etterpå.';
    const p=K.parse(A);
    ok(p.note==='Rolig økt på rulla.\nJevn tråkk.'&&p.items.map(x=>x.k==='r'?x.n+'x'+x.steps.length:x.k==='s'?x.kind:'tekst').join()==='w,5x2,c,tekst','hele økta forstås',p.items.map(x=>x.k).join());
    eq(K.write(p,{sport:'ride'}),A,'uendret økt skrives tilbake tegn for tegn');
    /* endres ett steg, skrives bare den linja på nytt */
    const q=K.parse(A);K.touch(q.items[1].steps[0]).sec=480;
    eq(K.write(q,{sport:'ride'}),A.replace('6m 98% LTHR','8m 98% LTHR'),'bare linja som er endret, skrives på nytt');
    const sg=(d,t,o)=>({duration:d,hr:t,...o}),doc={steps:[sg(720,{units:'hr_zone',start:1,end:2},{ramp:true,warmup:true}),{reps:5,text:'5x',steps:[sg(360,{units:'%lthr',value:98}),sg(120,{units:'hr_zone',value:1},{intensity:'rest'})]},sg(600,{units:'hr_zone',value:1},{cooldown:true})]};
    ok(!K.docDiff(p.items,doc).length,'stemmer med slik intervals.icu har lest den',K.docDiff(p.items,doc).join());
    ok(/lengde/.test(K.docDiff(q.items,doc)[0]||'')&&/antall steg/.test(K.docDiff(p.items.slice(1),doc)[0]||''),'avvik oppdages');
    const L2=K.write({items:[{k:'s',sec:600,t:{m:'p',u:'%',a:60,b:60},kind:'w',txt:''},{k:'s',sec:3600,t:{m:'p',u:'%',a:70,b:75},kind:'',txt:''},{k:'s',sec:300,t:{m:'p',u:'%',a:50,b:50},kind:'c',txt:''}]},{sport:'ride'});
    eq(L2,'Warmup\n- 10m 60%\n\nHoveddel\n- 1h 70-75%\n\nCooldown\n- 5m 50%','oppvarmingen avsluttes med en ny overskrift');
    /* tekst på klokka kan ikke bli til varighet eller mål */
    const c=K.cleanCue('Hold 4:30, 90% i Z2, 30s av 200w og 5\' ekstra'),cs=K.parseStep(c+' 5m 80%');
    ok(cs.sec===300&&K.targetTxt(cs.t)==='80%'&&cs.txt===c,'teksten på klokka kan ikke forveksles med varighet eller mål',c);

    /* svøm: bassenglengden først, farten i teksten, pausen som ekte pause */
    const S=K.standard().find(s=>s.id==='std-s2'),sw=K.write({pool:25,note:'',items:S.items},{sport:'swim',css:105});
    ok(sw.startsWith('Pool length: 25m\n\nWarmup\n- Fart 2.07-2.15 per 100 400mtr 78-83% Pace')&&sw.includes('\n\n10x\n- Fart 1.46-1.49 per 100 100mtr 96-99% Pace\n- Hvile 20s intensity=rest'),'svømmeøkt med bassenglengde, fart i teksten og ekte pauser',sw.replace(/\n/g,' ⏎ ').slice(0,150));
    const sp=K.parse(sw);
    ok(sp.pool===25&&sp.items[0].txt===''&&sp.items[0].auto&&K.write(strip(sp),{sport:'swim',css:105})===sw,'farten kjennes igjen og skrives likt tilbake');
    ok(K.write(strip(sp),{sport:'swim',css:100}).includes('Fart 1.41-1.44 per 100 100mtr'),'ny CSS gir ny fart i teksten');
    ok(K.cssOf(480,230)===125&&K.cssOf(200,210)===null&&K.cssOf(300,160)===null,'CSS fra 400 og 200 meter, og tider som ikke henger sammen, gir ingen CSS');

    /* soner og tall */
    ok([60,75,95,105,115].map(v=>K.zoneOf('ride','p',v)).join()==='1,2,3,4,5'&&K.zoneOf('ride','p',95,{ride:{p:[55,75,90,105]}})===4,'I1–I5, også med egne grenser');
    ok(K.live({m:'p',u:'%',a:88,b:96},'ride',TH)==='220–240 W'&&K.live({m:'s',u:'%',a:93,b:98},'run',TH)==='4:36–4:50 /km'&&K.live({m:'s',u:'%',a:96,b:99},'swim',TH)==='1:46–1:49 /100 m'&&K.live({m:'h',u:'%',a:95,b:99},'run',TH)==='162–168 bpm','målet vises i watt, fart og puls',K.live({m:'s',u:'%',a:93,b:98},'run',TH));
    const icuZ={ride:{p:250,h:160,pz:[55,75,90,105,120,150,999],hz:[130,142,150,158,163,168,185]}};
    ok(K.live({m:'p',u:'z',a:2,b:2},'ride',icuZ)==='138–188 W'&&K.live({m:'h',u:'z',a:2,b:2},'ride',icuZ)==='130–142 bpm','Z2 i eksisterende økter følger sonene fra intervals.icu',K.live({m:'p',u:'z',a:2,b:2},'ride',icuZ)+' · '+K.live({m:'h',u:'z',a:2,b:2},'ride',icuZ));
    const ned=[true,false].map(ramp=>K.live({m:'p',u:'z',a:2,b:1,ramp},'ride',icuZ)).join(' · ');ok(ned==='188–110 W · 110–188 W','en rampe nedover gjennom sonene går fra toppen til bunnen',ned);
    const M=(id)=>{const s=K.standard().find(x=>x.id===id);return K.measure(s.items,s.sport,TH)};
    ok(M('std-r1').sec===3600&&M('std-r1').load===52&&K.tagOf(M('std-r1').z)==='lett'&&K.tagOf(M('std-r3').z)==='moderat'&&K.tagOf(M('std-r5').z)==='hard','tid, belastning og merke',M('std-r1').load+', '+K.tagOf(M('std-r3').z));
    ok(M('std-s2').m===1800&&Math.abs(M('std-s2').sec-39*60)<60,'svøm: distanse og tid med pauser',K.hm(M('std-s2').sec));
    const names=K.standard().filter(s=>!/Rolig|I2/.test(s.name)).filter(s=>K.autoName(s.items,s.sport,TH)!==s.name);
    ok(!names.length,'økta får navn av seg selv',names.map(s=>s.name+' ≠ '+K.autoName(s.items,s.sport,TH)).join(' ; '));
    ok(K.withTag(['Rulle','Hard','brick'],'lett').join()==='Rulle,brick,lett','merket byttes ut, og andre merker beholdes');

    /* skriv økta kjapt */
    const Q=(t,s)=>{const r=K.quick(t,s,TH);return r.bad.length?'nei: '+r.bad.join():K.write({items:r.items},{sport:s}).replace(/\n+/g,' ')};
    const quick=[['15 min I1, 4 x 8 min I3 p 2 min, 10 min I1','ride','Warmup - 15m 55-61% 4x - 8m 88-96% - 2m 45-60% intensity=rest Cooldown - 10m 55-61%'],
      ['4 × 8 min terskel, pause 3 min','ride','4x - 8m 88-96% - 3m 45-60% intensity=rest'],['400 m rolig, 8 x 100 m I3 p 20 s','swim','Warmup - 400mtr 78-83% Pace 8x - 100mtr 96-99% Pace - Hvile 20s intensity=rest'],
      ['10 x 30/30','ride','10x - 30s 112-120% - 30s 45-60% intensity=rest'],['2x20 min 250w p 5 min','ride','2x - 20m 250w - 5m 45-60% intensity=rest'],['6 x 1000 m 4:20 p 1 min','run','6x - 1km 104% Pace - 1m 50-73% Pace intensity=rest'],
      ['1,5 t I2','ride','- 1h30m 68-76%'],['1 t 30 min rolig','ride','- 1h30m 55-61%'],['tull','ride','nei: tull']];
    const qb=quick.filter(([t,s,e])=>Q(t,s)!==e);
    ok(!qb.length,quick.length+' korte skrivemåter blir til økter',qb.map(([t,s,e])=>t+' → '+Q(t,s)).join(' ; '));
    /* ingenting av det som skrives, faller stille bort: enten er det med i økta, eller så står det som «Forstår ikke» */
    const whole=[['15 min rolig og 4x8 min I3 p 2 min','ride','Warmup - 15m 55-61% 4x - 8m 88-96% - 2m 45-60% intensity=rest'],['15 min rolig. 4x8 min I3 p 2 min','ride','Warmup - 15m 55-61% 4x - 8m 88-96% - 2m 45-60% intensity=rest'],
      ['75 min I2 med 3x5 min I4','ride','- 1h15m 68-76% 3x - 5m 102-107% - 3m 45-60% intensity=rest'],['4x8 min I3, 2 min pause','ride','4x - 8m 88-96% - 2m 45-60% intensity=rest'],
      ['20 min I2 90 rpm','ride','- 20m 68-76% 90rpm'],['4x8 min I3 kadens 85','ride','4x - 8m 88-96% 85rpm - 2m 45-60% intensity=rest'],['20 min z3','ride','- 20m 88-96%'],['20 min puls 150','ride','- 20m 150bpm'],
      ['20 min I2, 10 min pause, 20 min I2','ride','- 20m 68-76% - 10m 45-60% intensity=rest - 20m 68-76%'],['20 min 4:30','ride','nei: 20 min 4:30'],['10 x 400 m 30 s','run','nei: 10 x 400 m 30 s']];
    const wb=whole.filter(([t,s,e])=>Q(t,s)!==e);
    ok(!wb.length,'det som skrives, er enten med i økta eller meldt som ikke forstått',wb.map(([t,s,e])=>t+' → '+Q(t,s)).join(' ; '));
    const units=[['4x8/2 min','ride','4x - 8m 88-96% - 2m 45-60% intensity=rest'],['8x1/1','ride','8x - 1m 112-120% - 1m 45-60% intensity=rest'],['1:30:00 rolig','ride','- 1h30m 55-61%'],['1 t 15 I2','ride','- 1h15m 68-76%'],['1:45 t rolig','ride','- 1h45m 55-61%'],
      ['20x200/200','run','20x - 200mtr 108-114% Pace - 200mtr 50-73% Pace intensity=rest'],['8x100 p 100 rolig','swim','8x - 100mtr 96-99% Pace - 100mtr 70-83% Pace intensity=rest'],['8x100 p 20','swim','8x - 100mtr 96-99% Pace - Hvile 20s intensity=rest']];
    const ub=units.filter(([t,s,e])=>Q(t,s)!==e);
    ok(!ub.length,'enhetene leses riktig: «8/2 min», «1/1», timer med kolon og pause i meter',ub.map(([t,s,e])=>t+' → '+Q(t,s)).join(' ; '));
    const paces=[['10 x 400 m på 1:30 p 1 min','run','10x - 400mtr 120% Pace - 1m 50-73% Pace intensity=rest'],['10 x 400 m 90 s p 1 min','run','10x - 400mtr 120% Pace - 1m 50-73% Pace intensity=rest'],['5 km på 25:00','run','- 5km 90% Pace'],
      ['400 m på 7:00','swim','- 400mtr 100% Pace'],['6 x 1000 m 4:20/km p 1 min','run','6x - 1km 104% Pace - 1m 50-73% Pace intensity=rest'],['21,1 km på 1:45:00','run','- 21.1km 90% Pace']];
    const pb=paces.filter(([t,s,e])=>Q(t,s)!==e);
    ok(!pb.length,'«400 m på 1:30» er tida på distansen, «4:20/km» er fart',pb.map(([t,s,e])=>t+' → '+Q(t,s)).join(' ; '));
    /* det som ikke kan skrives kjapt, sies det fra om. Svømmeart og utstyr følger med i teksten */
    const more=[['30 min rolig, 6 stigningsløp','run','nei: 6 stigningsløp'],['3 sett 10x40/20','ride','nei: 3 sett 10x40/20'],['2 x 6 x 30/30','ride','nei: 2 x 6 x 30/30'],['2 serier 6 x 30/30','ride','nei: 2 serier 6 x 30/30'],['4x8 min I3-I5 p 2 min','ride','nei: 4x8 min I3-I5 p 2 min'],['4x8 min I3-I4 p 2 min','ride','4x - 8m 88-107% - 2m 45-60% intensity=rest'],['6 spurter','ride','nei: 6 spurter'],['8 lengder','swim','nei: 8 lengder'],['10 min rampe 100-200W','ride','nei: 10 min rampe 100-200W'],
      ['Del 2: 4x8 min','ride','4x - 8m 88-96% - 2m 45-60% intensity=rest'],['30 rolig','run','- 30m 65-73% Pace'],['20 terskel','ride','- 20m 88-96%'],['1t30 I2','ride','- 1h30m 68-76%'],
      ['4 x 50 m bein p 15','swim','4x - Bein 50mtr 78-83% Pace - Hvile 15s intensity=rest'],['8 x 100 m pull I3 p 20','swim','8x - Pull 100mtr 96-99% Pace - Hvile 20s intensity=rest'],['400 m teknikk','swim','- Teknikk 400mtr 78-83% Pace'],['10x100 m crawl start 2:00','swim','nei: 10x100 m crawl start 2:00']];
    const mb0=more.filter(([t,s,e])=>Q(t,s)!==e);
    /* mål for seg selv, pauser skrevet på flere måter, og korte drag. Hver av disse ble lest galt før, uten at det ble sagt fra */
    const lest=[['60 min I2, 90 rpm','ride','- 1h 68-76% 90rpm'],['4x8 min I3, 240 W, p 2 min','ride','4x - 8m 240w - 2m 45-60% intensity=rest'],['4x8 min I3 (240-250 W)','ride','4x - 8m 240-250w - 2m 45-60% intensity=rest'],['8 km rolig, puls 140','run','- 8km 140bpm'],
      ['4x80 m stigningsløp','run','4x - 80mtr 108-114% Pace - 30s 50-73% Pace intensity=rest'],['3x30 m bakke','run','nei: 3x30 m bakke'],['10x400 m p 30','run','10x - 400mtr 108-114% Pace - 30s 50-73% Pace intensity=rest'],['2x20 min p 10','ride','2x - 20m 88-96% - 10m 45-60% intensity=rest'],['2x20 min p 15','ride','nei: 2x20 min p 15'],
      ['6 x 3 min 1 min jogg','run','6x - 3m 108-114% Pace - 1m 50-73% Pace intensity=rest'],['4x8 min I3, 60 sekunders pause','ride','4x - 8m 88-96% - 1m 45-60% intensity=rest'],['3x2 km I3 p. 2 min','run','3x - 2km 93-98% Pace - 2m 50-73% Pace intensity=rest'],['5x2 km I3, 1 km jogg mellom','run','5x - 2km 93-98% Pace - 1km 50-73% Pace intensity=rest'],['8x100 I3, 100 rolig mellom','swim','8x - 100mtr 96-99% Pace - 100mtr 70-83% Pace intensity=rest'],
      ['8x40/20 I5, 5 min pause, 8x40/20 I5','ride','8x - 40s 112-120% - 20s 45-60% intensity=rest - 5m 45-60% intensity=rest 8x - 40s 112-120% - 20s 45-60% intensity=rest'],['10 x 1 min I5 / 1 min I1','ride','10x - 1m 112-120% - 1m 45-60% intensity=rest'],['4x8 min I3 p 2 min 100 W','ride','4x - 8m 88-96% - 2m 100w intensity=rest'],
      ['I4: 6x3 min','ride','6x - 3m 102-107% - 2m 45-60% intensity=rest'],['I2: 60 min','ride','- 1h 68-76%'],['3x1600 m 6:40','run','3x - 1.6km 108% Pace - 3m 50-73% Pace intensity=rest'],['2 km rolig 6:30','run','- 2km 69% Pace'],['8x100 avgang 2:00','swim','nei: 8x100 avgang 2:00'],['20x50 I4 20 s','swim','nei: 20x50 I4 20 s'],
      ['fire drag på 8 min','ride','4x - 8m 88-96% - 2m 45-60% intensity=rest'],['60 min i sone 1 og 2','ride','- 1h 55-76%'],['20 min I1-2, 10 min I1','ride','- 20m 55-76% - 10m 55-61%'],['2 t, siste 30 min I3','ride','nei: siste 30 min I3'],['4 x (8 min I3 + 2 min I1)','ride','4x - 8m 88-96% - 2m 45-60% intensity=rest'],['5 x 1 min tunge tramp','ride','5x - 1m 112-120% - 1m 45-60% intensity=rest'],['I3','ride','nei: I3']];
    /* prosent av makspuls er ikke prosent av terskelen, et spenn med enhet på begge tallene er ett spenn, og to mål i samme drag meldes */
    lest.push(['4x8 min 85-90 % av makspuls p 2 min','ride','4x - 8m 85-90% HR - 2m 45-60% intensity=rest'],['30 min 150w-200w','ride','- 30m 150-200w'],['20 min 50 % til 75 %','ride','- 20m 50-75%'],['10 min 80 % 90 %','ride','nei: 10 min 80 % 90 %'],['10 min 80 % 250 W','ride','nei: 10 min 80 % 250 W'],['4x8 min 250w 90% p 2 min','ride','nei: 4x8 min 250w 90% p 2 min'],['4x8 min 90 % / 2 min 120 W','ride','4x - 8m 90% - 2m 120w intensity=rest'],['2x20 min – 250 W p 5 min','ride','2x - 20m 250w - 5m 45-60% intensity=rest'],['3x10 min - 90 % p 5 min','ride','3x - 10m 90% - 5m 45-60% intensity=rest'],['3x10 - 90%','ride','3x - 10m 90% - 2m30s 45-60% intensity=rest'],['30 min 240 til 260 W','ride','- 30m 240-260w']);
    const lb=lest.filter(([t,s,e])=>Q(t,s)!==e);ok(!lb.length,lest.length+' linjer slik en utøver skriver dem: lest riktig, eller meldt',lb.map(([t,s,e])=>t+' → '+Q(t,s)).join(' ; '));
    ok(!/\(\?<[!=]/.test(require('fs').readdirSync(__dirname+'/../plan').filter(f=>/js$/.test(f)).map(f=>require('fs').readFileSync(__dirname+'/../plan/'+f,'utf8')).join('')),'ingen regex eldre iPhoner ikke forstår');
    ok(!mb0.length,'sett rundt sett, soner langt fra hverandre, noe som bare er telt, rampe og «start 2:00» meldes, og svømmeart og utstyr blir med',mb0.map(([t,s,e])=>t+' → '+Q(t,s)).join(' ; '));
    const nc=K.quick('300 m rolig, 10 x 100 m 1:45/100 m p 20 s, 200 m rolig','swim',{}),ncT=nc.items[1].steps[0].t;
    ok(K.live(ncT,'swim',{})==='1:45 /100 m'&&K.tagOf(K.measure(nc.items,'swim',{}).z)==='hard'&&!/^Rolig/.test(K.autoName(nc.items,'swim',{})),'svøm uten CSS: farten du skriver, vises, og økta regnes ikke som rolig',K.live(ncT,'swim',{})+' '+K.autoName(nc.items,'swim',{}));
    const noTh=K.quick('400 m på 7:00','swim',{}),mNo=K.measure(noTh.items,'swim',{});
    ok(noTh.items[0].t.u==='abs'&&noTh.items[0].t.a===105&&Math.round(mNo.sec)===420,'uten terskel står farten som den er skrevet, og tida regnes av den',JSON.stringify(noTh.items[0].t)+' '+mNo.sec);
    const nm=(t,s)=>K.autoName(K.parse(t).items,s,TH),names2=[['- 4m 105%\n- 3m 105%\n- 2m 105%\n- 1m 105%','ride','4-3-2-1 min I4'],['- 5m 105%\n- 5m 105%\n- 5m 105%','ride','3 × 5 min I4'],['- 3km 110% Pace\n- 2km 110% Pace\n- 1km 110% Pace','run','3-2-1 km I5'],
      ['3x\n- 12m 92%\n- 3m 50% intensity=rest\n\n6x\n- 30s 115%\n- 30s 50% intensity=rest','ride','3 × 12 min I3 + 6 × 30/30 s I5'],['- 29s 50%','ride','Rolig 29 s'],['- 4m30s 105%\n- 3m 105%','ride','2 drag I4, 8 min']];
    const nb=names2.filter(([t,s,e])=>nm(t,s)!==e);
    ok(!nb.length,'navnet beskriver økta som den er: ulike drag, to blokker og helt korte økter',nb.map(([t,s,e])=>e+' ≠ '+nm(t,s)).join(' ; '));
    const swR=K.measure(K.parse('8x\n- 100mtr 97% Pace\n- 50mtr intensity=rest').items,'swim',TH);
    ok(swR.m===1200&&swR.sec>1300&&swR.sec<1600,'en pause som svømmes, tar også tid',Math.round(swR.sec)+' s');

    /* kalenderen: endringer ligger i et eget lag, og ingenting endres om alt settes tilbake */
    const ev=(id,date,type,tag,x={})=>K.fromIcu({id,category:'WORKOUT',start_date_local:date+'T00:00:00',type,name:'Økt '+id,moving_time:3600,icu_training_load:50,tags:tag?[tag]:[],description:'- 1h 70%',...x});
    const base=[ev(1,'2027-01-04','Ride','lett'),ev(2,'2027-01-05','Run','hard'),ev(3,'2027-01-06','Swim','lett'),ev(4,'2027-01-08','Ride','moderat')],D=K.EMPTY();
    K.change(D,base,'e2',{date:'2027-01-07',end:'2027-01-07'});
    ok(K.count(D)===1&&K.view(base,D).map(e=>e.id).join()==='1,3,2,4','flyttet økt vises på ny dag');
    ok(JSON.stringify(K.toIcu({...base[1],...D.mod[2]},D.mod[2]))==='{"start_date_local":"2027-01-07T00:00:00"}','bare datoen sendes når bare datoen er endret',JSON.stringify(K.toIcu({...base[1],...D.mod[2]},D.mod[2])));
    const we=ev(20,'2027-01-05','Ride',null,{end_date_local:'2027-01-06T00:00:00'}),wm=K.moveTo(we,'2027-01-09');
    ok(we.end==='2027-01-05'&&JSON.stringify(K.toIcu({...we,...wm},wm))==='{"start_date_local":"2027-01-09T00:00:00","end_date_local":"2027-01-10T00:00:00"}','har økta en sluttdato, flyttes den like langt',JSON.stringify(K.toIcu({...we,...wm},wm)));
    ok(K.review(base,D)[0].what[0]==='Flyttes fra ti 5.1. til to 7.1.','oversikten sier hva som endres',K.review(base,D)[0].what[0]);
    K.change(D,base,'e2',{date:'2027-01-05',end:'2027-01-05'});ok(K.count(D)===0,'flyttet tilbake er ingen endring');
    K.remove(D,'e1',base);K.change(D,base,'e4',{name:'Nytt navn',sec:4500});
    ok(K.review(base,D).map(x=>x.k).join()==='del,mod'&&/60 min|1 t → 1 t 15 min/.test(K.review(base,D)[1].what.join()),'fjernet og endret i oversikten',K.review(base,D)[1].what.join(' · '));
    /* to planer med samme navn er to linjer i «Se over», og en konkurranse uten merke går sammen med den første */
    const Gd=K.EMPTY(),gl=(k,uid,date,x={})=>{Gd.add[k]={key:k,uid,date,end:date,cat:'WORKOUT',type:'Run',name:'Økt',sec:1800,grp:'Vår',...x}};
    gl('na','trakk-aaaaaaaa-1','2027-03-01');gl('nb','trakk-bbbbbbbb-1','2027-03-02');gl('nc','trakk-aaaaaaaa-2','2027-03-03');gl('nd','uten','2027-03-04',{cat:'RACE_A'});gl('ne','løs','2027-03-05',{grp:''});
    const Gg=K.reviewGroups(K.review([],Gd)).map(g=>g.name+':'+g.list.map(r=>r.key).join());ok(Gg.join(' ')==='Vår:na,nc,nd Vår:nb','to planer med samme navn holdes fra hverandre i oversikten',Gg.join(' '));
    const Dl=K.EMPTY();K.change(Dl,base,'e3',{dist:12000,load:55});const wRev=(K.review(base,Dl)[0]||{what:[]}).what;
    ok(wRev.some(t=>/^Distanse: .* → 12 km$/.test(t))&&wRev.some(t=>/^Belastning: .* → 55$/.test(t)),'er bare distansen eller belastningen endret, står det også i oversikten',wRev.join(' · '));
    /* kalenderen er hentet på nytt, og noe er endret på intervals.icu i mellomtiden */
    const D2=JSON.parse(JSON.stringify(D));K.change(D2,base,'e3',{date:'2027-01-09',end:'2027-01-09'});K.change(D2,base,'e2',{name:'Borte'});
    /* svaret ble borte, og oppføringen er endret siden: hvert felt som er endret, blir med når det sendes igjen */
    {const mk=x=>({cat:'WORKOUT',type:'Run',name:'Tur',desc:'',sec:3600,dist:10000,load:null,tags:[],indoor:false,target:'AUTO',carbs:null,time:'00:00:00',date:'2027-01-15',end:'2027-01-15',uid:'u1',key:'nu1',...x}),
      fel=[[{},{sec:5400}],[{},{dist:15000}],[{type:'WeightTraining',desc:'- Knebøy 3x5',dist:0},{sec:5400}],[{cat:'HOLIDAY',name:'Ferie',type:'',sec:0,dist:0,avail:'UNAVAILABLE'},{cat:'SICK'}],[{cat:'RACE_A',name:'Løp',desc:'x'},{cat:'RACE_B'}],[{},{name:'Tur 2'}],[{},{tags:['hard']}],[{},{indoor:true}],[{},{carbs:60}],[{},{date:'2027-01-16',end:'2027-01-16'}]].map(([a0,p])=>{
        const a=mk(a0),b=[K.fromIcu({...K.toIcu(a),id:7})],D=K.EMPTY();D.add.nu1={...a,...p};K.rebase(b,D);const v=K.view(b,D),k=Object.keys(p)[0];return v.length===1&&JSON.stringify(v[0][k])===JSON.stringify(p[k])&&!Object.keys(D.add).length?'':k}).filter(Boolean);
      ok(!fel.length,'endrer du en økt etter at svaret ble borte, blir alle feltene med',fel.join());
      const b=[K.fromIcu({...K.toIcu(mk({})),id:7})],D=K.EMPTY();D.bort={u1:Date.now()};K.rebase(b,D);ok(D.del[7]&&!D.bort,'og sletter du den, tas den bort på intervals.icu også')}
    const nyere=[ev(1,'2027-01-04','Ride','lett',{name:'Omdøpt'}),ev(3,'2027-01-06','Swim','lett',{description:'- 500mtr 90% Pace'}),ev(4,'2027-01-08','Ride','moderat',{name:'Nytt navn',moving_time:5000})],rs=K.rebase(nyere,D2);
    ok(rs.gone.join()==='Borte'&&!D2.mod[2]&&rs.clash.join()==='Nytt navn,Omdøpt'&&D2.clash[4].join()==='sec'&&!D2.clash[3]&&D2.mod[3].date==='2027-01-09'&&!('name' in D2.mod[4]),'endringer på begge steder slås sammen, og bare ekte kollisjoner meldes',JSON.stringify([rs,D2.clash]));
    ok(/også endret på intervals.icu \(varighet\)/.test(K.review(nyere,D2).find(x=>x.key==='e4').clash)&&K.count(K.drop(K.drop(K.drop(D2,'e1'),'e3'),'e4'))===0,'kollisjonen vises i oversikten, og hvert punkt kan angres');
    /* ferie over flere dager: siste dag er tatt med her, men slutter ved midnatt dagen etter på intervals.icu */
    const hol=K.fromIcu({id:9,category:'HOLIDAY',start_date_local:'2027-02-01T00:00:00',end_date_local:'2027-02-08T00:00:00',name:'Ferie'});
    ok(hol.end==='2027-02-07'&&K.toIcu({...hol,uid:'u'}).end_date_local==='2027-02-08T00:00:00'&&K.fromIcu({id:9,start_date_local:'2027-02-01T00:00:00',end_date_local:'2027-02-07T23:59:59'}).end==='2027-02-07','oppføring over flere dager');
    const nw=K.toIcu({uid:'u1',cat:'WORKOUT',date:'2027-01-09',type:'Ride',name:'Ny',desc:'- 1h 70%',sec:3600,tags:['lett'],target:'POWER',time:'07:30'});
    ok(nw.uid==='u1'&&nw.start_date_local==='2027-01-09T07:30:00'&&nw.moving_time===3600&&nw.category==='WORKOUT'&&!('id' in nw)&&!('indoor' in nw),'ny økt sendes med egen id, så den ikke kan komme dobbelt',JSON.stringify(nw));

    /* svaret kontrolleres */
    const sent={cat:'WORKOUT',date:'2027-01-09',type:'Ride',name:'Ny',desc:'Warmup\n- 10m 60%\n\n3x\n- 5m 105%\n- 3m 50% intensity=rest'},st=(d,v,o)=>({duration:d,power:{units:'%ftp',value:v},...o});
    const good={id:5,start_date_local:'2027-01-09T00:00:00',type:'Ride',name:'Ny',workout_doc:{steps:[st(600,60,{warmup:true}),{reps:3,steps:[st(300,105),st(180,50,{intensity:'rest'})]}]}};
    ok(!K.check(sent,good).length,'riktig svar gir ingen anmerkning',K.check(sent,good).join());
    ok(/ble ikke lest/.test(K.check(sent,{...good,workout_doc:{}})[0])&&/leste 1 steg, ikke 7/.test(K.check(sent,{...good,workout_doc:{steps:[st(600,60)]}})[0])&&/datoen/.test(K.check(sent,{...good,start_date_local:'2027-01-10T00:00:00'})[0])&&/bekreftet ikke/.test(K.check(sent,null)[0]),'feil i svaret oppdages');

    /* gjennomført mot planlagt */
    const pr=K.pair([ev(1,'2027-01-04','Ride'),ev(2,'2027-01-04','Run'),ev(3,'2027-01-05','Run')],[{date:'2027-01-06',type:'VirtualRide',sec:3000,ev:1},{date:'2027-01-04',type:'Run',sec:1800}]);
    ok(pr[0].done&&pr[1].done&&!pr[2].done,'gjennomført kobles på koblingen fra intervals.icu, ellers på dag og idrett');

    /* varsler */
    const W=K.warnings([ev(1,'2027-01-05','Ride','hard'),ev(2,'2027-01-06','Run','hard'),ev(3,'2027-01-07','WeightTraining',null,{description:'- Knebøy 4x5 100 kg\n- Rumensk markløft 3x8 80 kg'}),ev(4,'2027-01-08','Run','hard')],'2027-01-04','2027-01-10');
    ok(W.map(w=>w.k).join()==='hard,legs'&&W[0].date==='2027-01-06'&&W[1].date==='2027-01-07','to harde dager og tung beinstyrke varsles',W.map(w=>w.date+' '+w.t).join(' · '));
    const lw=[0,1,2,3].flatMap(i=>[ev(10+i,K.addDays('2027-01-04',7*i),'Ride','lett',{icu_training_load:i===3?400:200})]);
    ok(/øker 100 %/.test(K.warnings(lw,'2027-01-25','2027-01-31').map(w=>w.t).join()),'stort hopp i belastning varsles',K.warnings(lw,'2027-01-25','2027-01-31').map(w=>w.t).join());

    /* hviledag og ferie */
    const wk=[ev(1,'2027-01-04','Ride','lett'),ev(2,'2027-01-05','Run','hard'),ev(3,'2027-01-06','Swim','lett'),ev(4,'2027-01-08','Ride','moderat')];
    const r1=K.restDay(wk,'2027-01-04');
    ok(r1.moves.map(m=>m.key+'>'+m.to.slice(8)).join()==='e3>07,e2>06,e1>05'&&!r1.drops.length,'hviledag skyver øktene til første ledige dag',r1.moves.map(m=>m.key+'>'+m.to.slice(8)).join());
    const full=[4,5,6,7,8,9,10,11,12].map((d,i)=>ev(i+1,'2027-01-'+String(d).padStart(2,'0'),'Ride',i===2?'lett':'moderat',{icu_training_load:i===2?20:60})),r2=K.restDay(full,'2027-01-04');
    ok(r2.drops.map(x=>x.key).join()==='e3'&&r2.moves.map(m=>m.key).sort().join()==='e1,e2','uten ledig dag faller den letteste økta ut',JSON.stringify(r2));
    const raceEv=K.fromIcu({id:99,category:'RACE_A',start_date_local:'2027-01-09T00:00:00',type:'Run',name:'Løp'}),r3=K.restDay([...wk.slice(3),raceEv],'2027-01-08');
    ok(!r3.moves.length&&r3.drops.map(x=>x.key).join()==='e4','konkurransen flyttes ikke, og ingen økt havner på konkurransedagen',JSON.stringify(r3));
    const t1=K.timeOff([...wk,raceEv],'2027-01-04','2027-01-05','push'),t2=K.timeOff([...wk,raceEv],'2027-01-04','2027-01-05','drop');
    ok(!t1.moves.length&&t1.drops.map(x=>x.key).join()==='e1,e2'&&t1.zone==='2026-12-26','de siste to ukene før en konkurranse skyves ingenting: øktene du er borte fra, tas ut, resten står',JSON.stringify(t1));
    /* ni uker med økt tirsdag, torsdag og søndag, konkurranse siste søndag og en oppvarming samme dag */
    const D0='2027-01-04',nine=[],rc=K.fromIcu({id:900,category:'RACE_A',start_date_local:K.addDays(D0,62)+'T00:00:00',type:'Run',name:'Løp'});
    for(let u=0;u<9;u++)for(const d of [1,3,6])if(u*7+d<62)nine.push(ev(100+u*7+d,K.addDays(D0,u*7+d),'Run',d===1?'hard':'lett'));
    nine.push(ev(162,K.addDays(D0,62),'Run','lett'));
    const p1=K.timeOff([...nine,rc],K.addDays(D0,8),K.addDays(D0,9),'push'),zone=K.addDays(D0,48);
    ok(p1.zone===zone&&p1.moves.length===5&&p1.moves.every(m=>K.wday(m.from)===1&&K.diffDays(m.to,m.from)===7&&m.to<zone)&&p1.drops.map(x=>x.key).join()==='e143','borte tirsdag og onsdag: tirsdagsøktene tas en uke senere, og beholder ukedagen',p1.moves.map(m=>m.from.slice(5)+'>'+m.to.slice(5)).join(' ')+' · ut: '+p1.drops.map(x=>x.from).join());
    ok(![...p1.moves,...p1.drops].some(m=>m.from>=zone),'nedtrappingen og økta på konkurransedagen står urørt');
    const p2=K.timeOff(nine,K.addDays(D0,7),K.addDays(D0,13),'push'),late=nine.filter(e=>e.date>=K.addDays(D0,7));
    ok(!p2.zone&&p2.moves.length===late.length&&!p2.drops.length&&p2.moves.every(m=>K.diffDays(m.to,m.from)===7),'en hel uke borte uten konkurranse skyver alt en uke',p2.moves.length+' økter');
    const p3=K.timeOff([...nine,rc],K.addDays(D0,7),K.addDays(D0,13),'push');
    ok(p3.moves.length===14&&p3.drops.map(x=>x.from).sort().join()===[41,43,45].map(d=>K.addDays(D0,d)).sort().join(),'med konkurranse: uka som ikke får plass før de siste 14 dagene, tas ut',p3.drops.map(x=>x.from).join());
    const tpn=K.fromIcu({id:901,category:'NOTE',start_date_local:K.addDays(D0,42)+'T00:00:00',end_date_local:K.addDays(D0,63)+'T00:00:00',name:'Nedtrapping'});
    ok(K.timeOff([...nine,rc,tpn],K.addDays(D0,7),K.addDays(D0,13),'push').zone===K.addDays(D0,42),'er nedtrappingen merket som periode, står hele den urørt');
    /* varsel om belastning: uka etter en lett uke er ikke et hopp */
    const ld=(a)=>a.flatMap((v,i)=>[ev(300+i,K.addDays(D0,7*i),'Ride','lett',{icu_training_load:v})]),wl=a=>K.warnings(ld(a),K.addDays(D0,21),K.addDays(D0,27)).filter(w=>w.k==='load').map(w=>w.t).join();
    ok(wl([300,330,205,363])===''&&/øker 27 %/.test(wl([300,330,205,420])),'uka etter en lett uke varsles ikke, et virkelig hopp gjør det',wl([300,330,205,420]));
    ok(t2.drops.map(x=>x.key).join()==='e1,e2'&&!t2.moves.length,'ferie kan også ta bort øktene');

    /* planer */
    const P=K.buildPlan({goal:'oly',start:'2026-12-28',race:'2027-05-30',h0:6,h1:10,th:TH,brick:true}),wkOf=x=>Math.floor(x.day/7)+1;
    let qn=0;
    ok(P.weeks===22&&P.blocks.map(b=>b.name+' '+b.from+'–'+b.to).join()==='Grunntrening 1–12,Bygging 13–20,Nedtrapping 21–22','plan bakover fra konkurransen',P.blocks.map(b=>b.name+' '+b.from+'–'+b.to).join());
    const hrs=Array.from({length:22},(_,i)=>P.items.filter(x=>wkOf(x)===i+1).reduce((a,x)=>a+x.sec,0)/3600);
    ok(hrs[0]>5.5&&hrs[0]<6.5&&hrs[19]>9.4&&hrs[19]<10.5&&hrs[20]<7&&hrs[21]<3.5&&hrs[16]<hrs[15]*.75,'timene stiger mot toppen, med lette uker og nedtrapping',hrs.map(h=>h.toFixed(1)).join(' '));
    const hd=P.items.filter(x=>K.evTag(x)==='hard').map(x=>x.day),raceDay=K.diffDays('2027-05-30','2026-12-28');
    ok(!hd.some(d=>hd.includes(d+1))&&Math.max(...P.items.map(x=>x.day+(x.days||1)-1))===raceDay&&Math.max(...P.items.filter(x=>x.cat!=='NOTE').map(x=>x.day))<raceDay&&hd.every(d=>raceDay-d>3),'ingen harde dager på rad, og bare rolig de siste dagene');
    ok(P.items.filter(x=>x.tags.includes('brick')).length>=8&&P.items.every(x=>x.cat==='NOTE'||x.type==='WeightTraining'||!K.parse(x.desc).odd.length&&K.hasSteps(K.parse(x.desc).items)),'brick i byggeperioden, og alle øktene har steg');
    const low=K.buildPlan({goal:'r10',start:'2026-12-28',race:'2027-03-06',h0:3,h1:5,th:TH});
    ok([1,2,3].every(w=>low.items.filter(x=>wkOf(x)===w).reduce((a,x)=>a+x.sec,0)/3600<low.hours[w-1].hours*1.15),'få timer i uka gir korte harde økter');
    /* planbyggeren sett med trenerøyne */
    const mkP=o=>K.buildPlan({th:TH,str:[{name:'Styrke A',desc:'- Knebøy 3x8 60 kg\n- Markløft 3x5 80 kg',sec:2700}],...o}),isWo=x=>x.cat==='WORKOUT',spOf=x=>K.sportOf(x.type),hWk=(p,w)=>p.items.filter(x=>isWo(x)&&wkOf(x)===w).reduce((a,x)=>a+x.sec,0)/3600,lng=(p,w)=>Math.max(0,...p.items.filter(x=>isWo(x)&&wkOf(x)===w&&spOf(x)!=='str').map(x=>x.sec/60));
    const m3=mkP({goal:'r42',start:'2027-03-01',race:'2027-03-21',h0:6,h1:8.4});
    ok(m3.blocks.map(b=>b.kind).join()==='taper'&&hWk(m3,1)<4.6&&hWk(m3,2)<hWk(m3,1)&&hWk(m3,3)<hWk(m3,2)&&lng(m3,1)<=70&&m3.slow,'maraton om tre uker: alt er nedtrapping fra dagens nivå, ingen opptrapping',[1,2,3].map(w=>hWk(m3,w).toFixed(1)).join(' ')+' t, lengste '+lng(m3,1)+' min');
    const k2=mkP({goal:'r10',start:'2027-03-01',race:'2027-03-14',h0:5,h1:7}),k1=mkP({goal:'r10',start:'2027-03-01',race:'2027-03-06',h0:5,h1:7});
    ok(k2.blocks.map(b=>b.kind).join()==='base,taper'&&hWk(k2,1)<5.3&&hWk(k2,2)<2.6&&k1.blocks.map(b=>b.kind).join()==='taper'&&hWk(k1,1)<2.6,'løp om to uker eller denne uka: siste sju dager er alltid nedtrapping, og uka før planlegges ikke på toppnivå',hWk(k2,1).toFixed(1)+' '+hWk(k2,2).toFixed(1)+' · '+hWk(k1,1).toFixed(1));
    const th=mkP({goal:'r5',start:'2027-03-01',race:'2027-04-08',h0:4,h1:6}),rd=th.race.day,last=th.items.filter(x=>isWo(x)&&rd-x.day<=6);
    ok(last.length>=3&&last.every(x=>K.evTag(x)!=='hard'&&x.sec<=70*60)&&th.items.find(x=>x.cat==='NOTE'&&x.name==='Nedtrapping').day===rd-6,'konkurranse på en torsdag: nedtrappingen er de siste sju dagene, ikke bare mandag til onsdag',last.map(x=>(rd-x.day)+' d: '+x.name).join(' · '));
    const upOk=p=>{let f=null;return p.hours.filter(h=>h.ph!=='taper'&&!h.easy).every(h=>{const k=!f||h.hours<=f.hours*(h.ph===f.ph?1.1:1)+.01;f=h;return k})};
    ok(Math.abs(th.peak-4*Math.pow(1.1,3))<.01&&th.slow&&upOk(th),'timene øker aldri mer enn ti prosent fra den siste fulle uka, og ikke når en ny periode begynner',th.hours.map(h=>h.hours.toFixed(1)).join(' '));
    const wz=[];for(const goal of ['oly','half','r21','r42','ride','swim'])for(const w of [6,9,12,16])for(const [h0,h1] of [[4,6],[7.5,11.5]]){const race=K.addDays('2027-03-01',7*w-1),p=mkP({goal,start:'2027-03-01',race,h0,h1,brick:true});if(!upOk(p)||K.warnings(K.placePlan(p,'2027-03-01',()=>'w'+(++qn)),'2027-03-01',race).some(x=>x.k==='load'))wz.push(goal+' '+w+' uker '+h0+' t')}
    ok(!wz.length,'planer fra veiviseren får ikke Tråkks egen advarsel om for stor økning',wz.join(' · '));
    const mb=mkP({goal:'r42',start:'2027-03-01',race:'2027-06-20',h0:10,h1:15}),sun=w=>(mb.items.find(x=>isWo(x)&&x.day===w*7-1)||{sec:0}).sec/60;
    ok(sun(13)===150&&sun(14)<=95&&sun(14)>=80&&sun(15)<=70&&hWk(mb,14)<hWk(mb,13)*.75&&hWk(mb,15)<hWk(mb,14)&&hWk(mb,16)<hWk(mb,15),'mange timer: nedtrappingen kutter virkelig, og siste langtur er tre uker før',[13,14,15,16].map(w=>hWk(mb,w).toFixed(1)).join(' ')+' t · søndager '+[13,14,15].map(sun).join('/'));
    const fw=mkP({goal:'r42',start:'2027-03-01',race:'2027-05-23',h0:3,h1:3}),w1=fw.items.filter(x=>isWo(x)&&wkOf(x)===1);
    ok(w1.filter(x=>spOf(x)==='run').length===3&&lng(fw,1)>=60&&hWk(fw,1)<3.3,'få timer: de rolige øktene tas ut før langturen krympes, og uka holder seg til timene',w1.map(x=>x.name).join(' · ')+' = '+hWk(fw,1).toFixed(1)+' t');
    const rp=mkP({goal:'r21',start:'2027-03-01',race:'2027-06-13',h0:5,h1:7.5}),rpE=K.placePlan(rp,'2027-03-01',()=>'q'+(++qn)),rdp=mkP({goal:'ride',start:'2027-03-01',race:'2027-05-09',h0:6,h1:9});
    ok(!K.warnings(rpE,'2027-03-01','2027-06-13').some(w=>w.k==='legs'||w.k==='hard')&&!K.warnings(K.placePlan(rdp,'2027-03-01',()=>'q'+(++qn)),'2027-03-01','2027-05-09').some(w=>w.k==='legs'||w.k==='hard'),'planens egne uker gir ingen varsler om beinstyrke før hard økt eller harde dager på rad');
    const two=w=>rp.items.filter(x=>isWo(x)&&wkOf(x)===w&&/ × /.test(x.name)&&!/^Rolig/.test(x.name)).map(x=>x.name);
    ok([1,4,8,12].every(w=>two(w).length===2&&two(w)[0]!==two(w)[1])&&/I4/.test(two(9)[0])&&/I3/.test(two(9)[1])&&two(8)[0]!==two(9)[0],'to harde økter i uka er ulike, og intervallene går ett steg fram per uke',[8,9].map(w=>two(w).join(' + ')).join(' · '));
    const lr=rp.items.find(x=>/^Langtur/.test(x.name)),er=rp.items.find(x=>/^Rolig/.test(x.name)&&spOf(x)==='run');
    ok(K.parse(lr.desc).items[0].t.a===K.parse(er.desc).items[0].t.a,'lange løpeturer går i samme rolige sone som de rolige turene',lr.desc.trim());
    const tg=t=>K.tagOf(K.measure(K.parse(t).items,'ride',TH).z);
    ok(tg('- 15m 60%\n\n6x\n- 30s 200%\n- 4m 50%\n\n- 10m 55%')==='hard'&&tg('- 15m 60%\n\n3x\n- 15s 200%\n- 4m 50%')==='lett'&&tg('- 10m 60%\n\n4x\n- 5m 95% MMP 5m\n- 5m 50%')==='hard','spurter langt over terskel og drag i prosent av beste gjør økta hard, tre korte spurter gjør det ikke');
    let n=0;const pl=K.placePlan(P,'2026-12-28',()=>'u'+(++n));
    ok(pl[0].date==='2026-12-28'&&new Set(pl.map(x=>x.uid)).size===pl.length&&!('day' in pl[0]),'planen legges ut fra en mandag');
    const bl=K.blocksOf(pl),bk=K.toPlan(pl,'2026-12-28',{name:P.name,weeks:1});
    ok(bl.map(b=>b.name+' '+b.from+' '+b.to).join()==='Grunntrening 2026-12-28 2027-03-21,Bygging 2027-03-22 2027-05-16,Nedtrapping 2027-05-17 2027-05-30'&&bk.weeks===22&&bk.items.length===P.items.length&&bk.items.every((x,i)=>x.day===P.items[i].day&&x.name===P.items[i].name)&&!('uid' in bk.items[0]),'periodene følger med som notater, og planen kan leses tilbake',JSON.stringify(bl));
    const im=K.planFromIcu({id:7,type:'PLAN',name:'Min plan',duration_weeks:2,children:[{id:1,day:8,type:'Run',name:'B',description:'- 30m Z2 Pace',moving_time:1800,tags:['x']},{id:2,day:0,type:'Ride',name:'A',description:'- 1h 70%',moving_time:3600},{id:3,name:'Uten dag'}]});
    ok(im.weeks===2&&im.items.map(x=>x.name).join()==='A,B'&&im.src===7&&im.id==='k7','plan fra intervals.icu åpnes som kopi',im.items.map(x=>x.name+x.day).join());
    const tw=K.toWorkout(im.items[1],55);ok(tw.folder_id===55&&tw.day===8&&tw.type==='Run'&&tw.tags[0]==='x','og kan lagres som ny plan',JSON.stringify(tw));

    /* styrke: rader fra teksten, og bare det som er endret, skrives på nytt */
    const sr=K.strParse('Varm opp godt\n- Knebøy 3x8 60 kg\n- Planke 3x40s\nTøy ut',l=>{const m=l.match(/^- (\S+) (\d+)x(\d+)(s?)(?: (\d+) kg)?/);return m?{ex:m[1].toLowerCase(),n:m[1],sets:+m[2],v:+m[3],time:!!m[4],kg:m[5]?+m[5]:null}:null});
    ok(sr.length===4&&K.strWrite(sr)==='Varm opp godt\n- Knebøy 3x8 60 kg\n- Planke 3x40s\nTøy ut','styrkeøkta er uendret når ingenting er rørt',K.strWrite(sr));
    Object.assign(K.touch(sr[1]),{sets:4,kg:62.5,rest:120});ok(K.strWrite(sr).split('\n')[1]==='- Knebøy 4x8 62,5 kg pause 120 s'&&K.strSec(sr)%300===0,'endret øvelse skrives om, resten står',K.strWrite(sr));

    /* konkurranse og ernæring */
    const R={legs:[{sport:'swim',m:1500,goal:120},{sport:'ride',m:40000,goal:32},{sport:'run',m:10000,goal:300}],t:[150,90]},F={carbs:60,fluid:.5,gel:25,bottle:500,drink:30};
    ok(K.race(R).sec===1800+150+4500+90+3000&&K.race(R).rows.map(x=>x.at).join()==='0,1800,1950,6450,6540','splitter og bytter',K.mmss(K.race(R).sec));
    const fu=K.fuel(R,F);ok(fu.total===125&&fu.rows[0].bottles===1&&fu.rows.every(x=>x.at.every(t=>t>=1950))&&Math.abs(fu.got-fu.total)<=25,'inntaket fordeles på sykkel og løp',JSON.stringify(fu.rows.map(x=>[x.gels,x.bottles,x.got])));
    const rt=K.raceText(R,F,'Mål: under 2:45'),rb=K.raceRead(rt);
    ok(rb&&rb.note==='Mål: under 2:45'&&JSON.stringify(rb.r)===JSON.stringify(R)&&JSON.stringify(rb.f)===JSON.stringify(F),'konkurranseplanen leses tilbake fra teksten',rt.split('\n').slice(2,5).join(' ⏎ '));
    ok(K.raceRead('Helt vanlig tekst')===null,'annen tekst røres ikke');
    const hm={legs:[{sport:'run',m:21097,goal:300}],t:[]},ht=K.raceText(hm,null,'Husk nummerlapp'),h1=K.raceRead(ht),h2=K.raceRead(ht+'\n\nEgen linje under planen'),h3=K.raceRead(ht.replace(/\n(Løp )/,'\nHusk drikke\n$1')),h4=K.raceRead(rt+'\nMin egen huskelapp\n');
    ok(h1&&h1.r.legs[0].m===21097&&/Løp 21,097 km/.test(ht),'en halvmaraton er 21 097 meter også etter at planen er lest tilbake',ht.split('\n')[3]);
    ok(h2&&h2.note==='Husk nummerlapp\n\nEgen linje under planen'&&h3&&h3.r.legs.length===1&&/Husk drikke/.test(h3.note)&&h4&&h4.note==='Mål: under 2:45\n\nMin egen huskelapp'&&JSON.stringify(h4.f)===JSON.stringify(F),'det du skriver selv over, under eller midt i konkurranseplanen, følger med som notat',JSON.stringify([h2&&h2.note,h3&&h3.note,h4&&h4.note]));
  }
});
