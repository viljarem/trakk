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
    ok(K.cssOf(480,230)===125&&K.cssOf(200,210)===null,'CSS fra 400 og 200 meter');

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
    /* kalenderen er hentet på nytt, og noe er endret på intervals.icu i mellomtiden */
    const D2=JSON.parse(JSON.stringify(D));K.change(D2,base,'e3',{date:'2027-01-09',end:'2027-01-09'});K.change(D2,base,'e2',{name:'Borte'});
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
    ok(t1.moves.map(m=>m.key+'>'+m.to.slice(8)).join()==='e1>06,e2>07,e3>08'&&t1.drops.map(x=>x.key).join()==='e4','ferie skyver øktene, men aldri forbi konkurransen',JSON.stringify(t1));
    ok(t2.drops.map(x=>x.key).join()==='e1,e2'&&!t2.moves.length,'ferie kan også ta bort øktene');

    /* planer */
    const P=K.buildPlan({goal:'oly',start:'2026-12-28',race:'2027-05-30',h0:6,h1:10,th:TH,brick:true}),wkOf=x=>Math.floor(x.day/7)+1;
    ok(P.weeks===22&&P.blocks.map(b=>b.name+' '+b.from+'–'+b.to).join()==='Grunntrening 1–12,Bygging 13–20,Nedtrapping 21–22','plan bakover fra konkurransen',P.blocks.map(b=>b.name+' '+b.from+'–'+b.to).join());
    const hrs=Array.from({length:22},(_,i)=>P.items.filter(x=>wkOf(x)===i+1).reduce((a,x)=>a+x.sec,0)/3600);
    ok(hrs[0]>5.5&&hrs[0]<6.5&&hrs[19]>9.4&&hrs[19]<10.5&&hrs[20]<7&&hrs[21]<3.5&&hrs[16]<hrs[15]*.75,'timene stiger mot toppen, med lette uker og nedtrapping',hrs.map(h=>h.toFixed(1)).join(' '));
    const hd=P.items.filter(x=>K.evTag(x)==='hard').map(x=>x.day),raceDay=K.diffDays('2027-05-30','2026-12-28');
    ok(!hd.some(d=>hd.includes(d+1))&&Math.max(...P.items.map(x=>x.day+(x.days||1)-1))===raceDay&&Math.max(...P.items.filter(x=>x.cat!=='NOTE').map(x=>x.day))<raceDay&&hd.every(d=>raceDay-d>3),'ingen harde dager på rad, og bare rolig de siste dagene');
    ok(P.items.filter(x=>x.tags.includes('brick')).length>=8&&P.items.every(x=>x.cat==='NOTE'||x.type==='WeightTraining'||!K.parse(x.desc).odd.length&&K.hasSteps(K.parse(x.desc).items)),'brick i byggeperioden, og alle øktene har steg');
    const low=K.buildPlan({goal:'r10',start:'2026-12-28',race:'2027-03-06',h0:3,h1:5,th:TH});
    ok([1,2,3].every(w=>low.items.filter(x=>wkOf(x)===w).reduce((a,x)=>a+x.sec,0)/3600<low.hours[w-1].hours*1.15),'få timer i uka gir korte harde økter');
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
  }
});
