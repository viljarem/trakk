/* Tråkk · Planlegg: kjernen
   Ren logikk uten skjerm og nett, så alt kan testes i Node: øktspråket til intervals.icu begge veier, soner, tid og belastning,
   merking i lett, moderat og hard, kalenderregler, planer, konkurranse og ernæring, og det som sendes til og leses fra intervals.icu.

   En økt er en liste med rader:
     {k:'s'}  steg:       sec eller m (meter), t (mål), ramp, cad, kind ('w' oppvarming, 'c' nedtrapping, 'r' pause), txt (tekst på klokka)
     {k:'r'}  gjentakelse: n og steps
     {k:'t'}  fri tekst eller overskrift, som beholdes som den er
   Et steg som er lest fra tekst, husker linja si i raw. Den brukes igjen så lenge steget ikke er endret. */
(function(root,make){const K=make();if(typeof module==='object'&&module.exports)module.exports=K;else root.TraakkKjerne=K})(typeof self!=='undefined'?self:this,function(){
'use strict';

/* ---------- datoer ----------
   Datoer er tekst (2027-05-30) og regnes i hele døgn, så sommertid ikke kan forskyve dem. */
const p2=n=>String(n).padStart(2,'0');
const toDay=s=>Math.round(Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10))/864e5);
const fromDay=n=>new Date(n*864e5).toISOString().slice(0,10);
const addDays=(s,n)=>fromDay(toDay(s)+n);
const diffDays=(a,b)=>toDay(a)-toDay(b);
const wday=s=>(toDay(s)+3)%7;                         // mandag = 0
const monday=s=>addDays(s,-wday(s));
const isoWeek=s=>{const th=addDays(monday(s),3);return Math.floor((toDay(th)-toDay(th.slice(0,4)+'-01-01'))/7)+1};
const DAGER=['mandag','tirsdag','onsdag','torsdag','fredag','lørdag','søndag'],DAG2=['ma','ti','on','to','fr','lø','sø'],
  MND=['januar','februar','mars','april','mai','juni','juli','august','september','oktober','november','desember'];
const dShort=s=>DAG2[wday(s)]+' '+(+s.slice(8,10))+'.'+(+s.slice(5,7))+'.';
const dLong=s=>DAGER[wday(s)]+' '+(+s.slice(8,10))+'. '+MND[+s.slice(5,7)-1];
const isDate=s=>/^\d{4}-\d\d-\d\d$/.test(s||'')&&fromDay(toDay(s))===s;

/* ---------- idretter ---------- */
const SPORT={ride:{n:'Sykkel',type:'Ride'},run:{n:'Løp',type:'Run'},swim:{n:'Svøm',type:'Swim'},str:{n:'Styrke',type:'WeightTraining'},other:{n:'Annet',type:'Workout'}};
const SPORTS=['swim','ride','run','str'];             // fast rekkefølge i summer og grafer
const sportOf=t=>/swim/i.test(t||'')?'swim':/ride|cycl|velomobile/i.test(t||'')?'ride':/run/i.test(t||'')?'run':/weight|strength/i.test(t||'')?'str':'other';

/* ---------- tall som tekst ---------- */
const round=(v,s=1)=>Math.round(v/s)*s,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const nf=(v,d=0)=>{const t=(+v).toFixed(d);return (d?t.replace(/\.?0+$/,''):t).replace('.',',').replace(/\B(?=(\d{3})+(?!\d))/g,'\u00a0')};
const mmss=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return (h?h+':'+p2(m):m)+':'+p2(s%60)};
/* varighet i løpende tekst: «45 min», «1 t 30 min», «30 s» */
/* det du har skrevet, uten mellomrom i endene. Er det ellers som før, er det uendret */
const tidy=(v,old)=>v.trim()===(old||'').trim()?old||'':v.trim();
const hx=s=>s>=600&&s<3600&&s%60?Math.floor(s/60)+' min '+s%60+' s':hm(s);     // lengden på ett steg: sekundene er med
const hm=s=>{s=Math.round(s);if(s<60)return s+' s';if(s<600&&s%60)return Math.floor(s/60)+' min '+(s%60)+' s';const m=Math.round(s/60),h=Math.floor(m/60);return h?h+' t'+(m%60?' '+m%60+' min':''):m+' min'};
const kmTxt=(m,sport)=>sport==='swim'&&m<10000?Math.round(m)+' m':m>=1000?nf(m/1000,m%1000?(m%100?2:1):0)+' km':nf(m)+' m';

/* ---------- øktspråket: varighet, distanse og mål ---------- */
function readDur(t){
  let m=t.match(/^(?:(\d+(?:\.\d+)?)h)?(?:(\d+(?:\.\d+)?)m)?(?:(\d+)s)?$/i);
  if(m&&(m[1]||m[2]||m[3]))return Math.round((+m[1]||0)*3600+(+m[2]||0)*60+(+m[3]||0));
  m=t.match(/^(?:(\d+):)?(\d{1,3}):([0-5]\d)$/);if(m)return (+m[1]||0)*3600+ +m[2]*60+ +m[3];
  m=t.match(/^(?:(\d+)['′])?(?:(\d+)["″])?$/);if(m&&(m[1]||m[2]))return (+m[1]||0)*60+(+m[2]||0);
  return null;
}
const DIST={mtr:1,km:1000,mi:1609.344,yrd:.9144,yd:.9144,y:.9144};
const readDist=t=>{const m=t.match(/^(\d+(?:\.\d+)?)(mtr|km|mi|yrd|yd|y)$/i);return m?Math.round(+m[1]*DIST[m[2].toLowerCase()]*100)/100:null};
const durTxt=s=>{s=Math.max(1,Math.round(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+'h':'')+(m?m+'m':'')+(x?x+'s':'')};
const distTxt=(m,sport)=>sport!=='swim'&&m>=1000&&m%10===0?String(m/1000)+'km':String(Math.round(m))+'mtr';

/* mål: m = 'p' (watt), 'h' (puls), 's' (fart). u = '%' av terskel, 'max' (% av makspuls), 'abs' (W, slag i minuttet, sekunder per enhet), 'z' (egne soner på intervals.icu), 'mmp' */
const PER={km:1000,mi:1609.344,'100m':100,'100y':91.44,'500m':500,'400m':400,'250m':250};
const num=v=>String(Math.round(v*100)/100);
const rng=(a,b)=>a===b?num(a):num(a)+'-'+num(b);
function targetTxt(t){
  if(!t)return '';
  const {m,u,a,b}=t;
  if(u==='z')return (a===b?'Z'+a:'Z'+a+'-Z'+b)+(m==='h'?' HR':m==='s'?' Pace':'');
  if(u==='mmp')return rng(a,b)+'% MMP'+(t.d?' '+t.d:'');
  if(m==='p')return rng(a,b)+(u==='abs'?'w':'%');
  if(m==='h')return u==='abs'?rng(a,b)+'bpm':rng(a,b)+(u==='max'?'% HR':'% LTHR');
  if(u==='abs')return (a===b?mmss(a):mmss(a)+'-'+mmss(b))+'/'+t.per+' Pace';
  return rng(a,b)+'% Pace';
}
/* leser målet som starter på plass j. Gir [mål, antall ord brukt] eller null */
function readTarget(tk,j){
  const t=tk[j],nx=(tk[j+1]||'').toLowerCase();let m;
  if(m=t.match(/^(\d+(?:\.\d+)?)%?(?:-(\d+(?:\.\d+)?))?%$/)){
    const a=+m[1],b=+(m[2]??m[1]);
    if(nx==='pace')return [{m:'s',u:'%',a,b},2];
    if(nx==='lthr')return [{m:'h',u:'%',a,b},2];
    if(nx==='hr')return [{m:'h',u:'max',a,b},2];
    if(nx==='mmp'){const d=tk[j+2],has=d&&readDur(d)!=null;return [{m:'p',u:'mmp',a,b,...(has?{d}:{})},has?3:2]}
    return [{m:'p',u:'%',a,b},nx==='ftp'||nx==='power'?2:1];
  }
  if(m=t.match(/^z(\d)(?:-z?(\d))?$/i)){
    const a=+m[1],b=+(m[2]||m[1]);
    return nx==='hr'||nx==='lthr'?[{m:'h',u:'z',a,b},2]:nx==='pace'?[{m:'s',u:'z',a,b},2]:[{m:'p',u:'z',a,b},nx==='power'?2:1];
  }
  if(m=t.match(/^(\d+)(?:-(\d+))?w$/i))return [{m:'p',u:'abs',a:+m[1],b:+(m[2]||m[1])},1];
  if(m=t.match(/^(\d+)(?:-(\d+))?bpm$/i))return [{m:'h',u:'abs',a:+m[1],b:+(m[2]||m[1])},1];
  if((m=t.match(/^(\d{1,2}:\d\d)(?:-(\d{1,2}:\d\d))?\/(km|mi|100m|100y|500m|400m|250m)$/i))&&nx==='pace')
    return [{m:'s',u:'abs',a:readDur(m[1]),b:readDur(m[2]||m[1]),per:m[3].toLowerCase()},2];
  return null;
}

/* teksten på klokka står foran varigheten, så den må ikke inneholde noe som kan leses som varighet, distanse eller mål */
const cleanCue=t=>String(t||'').replace(/[\r\n]+/g,' ').replace(/(\d):(\d\d)/g,'$1.$2').replace(/(\d)\s*%/g,'$1 prosent').replace(/\bz(\d)\b/gi,'sone $1')
  .replace(/(\d)(h|m|s|w|km|mtr|mi|yrd|yd|y|bpm|rpm|spm)\b/gi,'$1 $2').replace(/(\d)(['"′″])/g,(a,d,q)=>d+(/['′]/.test(q)?' min':' s')).replace(/\s+/g,' ').trim();

/* farten i svømmesteg må stå i teksten for å vises på klokka (målet gjør det ikke): «Fart 1.46-1.49 per 100» */
const AUTO=/(?:^|\s)Fart \d+\.\d\d(?:-\d+\.\d\d)? per 100$/;
const p100=(pct,css)=>css/(pct/100);
const dotT=s=>{s=Math.round(s);return Math.floor(s/60)+'.'+p2(s%60)};
function swimCue(s,css){
  if(!css||!s.t||s.t.m!=='s'||s.t.u!=='%')return '';
  const f=p100(s.t.b,css),sl=p100(s.t.a,css);return 'Fart '+(dotT(f)===dotT(sl)?dotT(f):dotT(f)+'-'+dotT(sl))+' per 100';
}

const INT={rest:'r',recovery:'r',warmup:'w',cooldown:'c'};
/* ett steg uten bindestreken foran. null = ingen varighet eller distanse, altså ikke et steg */
function parseStep(body){
  const tk=body.trim().split(/\s+/),i=tk.findIndex(t=>readDur(t)!=null||readDist(t)!=null);if(i<0)return null;
  const s={k:'s',sec:null,m:null,t:null,kind:'',txt:tk.slice(0,i).join(' ')},x=[],d=readDist(tk[i]);
  if(d!=null)s.m=d;else s.sec=readDur(tk[i]);
  if(!(s.m||s.sec))return null;
  for(let j=i+1;j<tk.length;j++){
    const low=tk[j].toLowerCase();let m;
    if(low==='ramp'){s.ramp=true;continue}
    if(/^free(ride)?$/.test(low)){s.free=true;continue}
    if(m=low.match(/^intensity=(\w+)$/)){s.int=m[1];s.kind=INT[m[1]]||'';continue}
    if(m=low.match(/^(\d+)(?:-(\d+))?(rpm|spm)$/)){s.cad=[+m[1],+(m[2]||m[1])];if(m[3]==='spm')s.spm=true;continue}
    if((tk[j+1]||'').toLowerCase()==='rest'&&readDur(tk[j])!=null){s.ar=readDur(tk[j]);j++;continue}
    const r=s.t?null:readTarget(tk,j);if(r){s.t=r[0];j+=r[1]-1;continue}
    x.push(tk[j]);
  }
  if(x.length)s.x=x.join(' ');
  if(AUTO.test(s.txt)){s.auto=true;s.txt=s.txt.replace(AUTO,'').trim()}
  return s;
}
const secOf=l=>/^warm\s*-?\s*up\b/i.test(l)?'w':/^cool\s*-?\s*down\b/i.test(l)?'c':'';
const REP=/^(?:(.*?)\s*[\s:–-]\s*)?(\d{1,3})\s*x$/i,STEP=/^\s*-\s*(\S.*)$/,POOL=/^pool\s*length\s*[:=]?\s*(\d+)\s*(m|mtr|y|yd|yrd|yards?|met(?:er|re)s?)?\s*$/i;
/* hele beskrivelsen → {pool, note, items, odd}. note er teksten øverst, odd er linjer med bindestrek som ikke er steg */
function parse(text){
  const L=String(text||'').replace(/\r\n?/g,'\n').split('\n'),out={pool:null,poolY:false,note:'',items:[],odd:[]};
  let rep=null,sec='',buf=[],first=true;
  const isStep=l=>{const m=(l||'').match(STEP);return !!m&&!!parseStep(m[1])};
  const flush=()=>{while(buf.length&&!buf[0].trim())buf.shift();while(buf.length&&!buf[buf.length-1].trim())buf.pop();
    if(buf.length){const t=buf.join('\n');if(first&&!out.note)out.note=t;else out.items.push({k:'t',txt:t})}buf=[]};
  L.forEach((raw,i)=>{
    const l=raw.trim();let m;
    if(!l){rep=null;buf.push('');return}
    if(m=raw.match(STEP)){
      const s=parseStep(m[1]);
      if(s){flush();first=false;s.raw=l;if(!s.kind&&sec&&!rep)s.kind=sec;(rep?rep.steps:out.items).push(s);return}
      out.odd.push(l);rep=null;buf.push(raw.replace(/\s+$/,''));return;
    }
    if((m=l.match(POOL))&&out.pool==null){out.pool=+m[1];out.poolY=/^y/i.test(m[2]||'');return}
    if((m=l.match(REP))&&+m[2]>0&&isStep(L[i+1])){flush();first=false;sec='';rep={k:'r',n:+m[2],name:(m[1]||'').trim(),steps:[]};out.items.push(rep);return}
    rep=null;
    /* en tekstlinje rett over et steg er en overskrift, og hører ikke til teksten øverst */
    if(isStep(L[i+1])){flush();first=false;sec=secOf(l);if(!/^(warm\s?up|cool\s?down)$/i.test(l))out.items.push({k:'t',txt:l,h:true});return}
    sec='';buf.push(raw.replace(/\s+$/,''));
  });
  flush();
  return out;
}

function stepTxt(s,o={}){
  if(s.raw&&!(s.auto&&o.css))return s.raw;
  const cue=[cleanCue(s.txt),o.sport==='swim'||s.auto?swimCue(s,o.css):''].filter(Boolean).join(' '),p=['-'];
  if(cue)p.push(cue);
  p.push(s.m!=null?distTxt(s.m,o.sport):durTxt(s.sec));
  if(s.t){if(s.ramp)p.push('ramp');p.push(targetTxt(s.t))}
  else if(s.free)p.push('free');
  if(s.cad)p.push(rng(s.cad[0],s.cad[1])+(s.spm?'spm':'rpm'));
  if(s.ar)p.push(durTxt(s.ar),'rest');
  if(s.x)p.push(s.x);
  if(s.kind==='r')p.push('intensity='+(s.int==='recovery'?'recovery':'rest'));
  else if(o.rep&&(s.kind==='w'||s.kind==='c'))p.push('intensity='+(s.kind==='w'?'warmup':'cooldown'));
  else if(s.int&&!INT[s.int])p.push('intensity='+s.int);
  return p.join(' ');
}
/* {pool, note, items} → beskrivelsen som sendes. o.css (sekunder per 100 m) brukes til farten i svømmesteg */
function write(w,o={}){
  const B=[];let cur=null,sec='';                     // B = avsnitt, og det er en tom linje mellom dem
  const para=l=>{cur=[l];B.push(cur)};
  if(w.pool)para('Pool length: '+w.pool+(w.poolY?'y':'m'));
  if(w.note&&w.note.trim())B.push([w.note.trim().split('\n').map(l=>{const m=l.match(STEP);return m&&parseStep(m[1])?'• '+m[1]:l}).join('\n')]);      // «- 5m pause hvis tungt» i notatet ville blitt et steg på klokka
  cur=null;
  const items=w.items||[];
  items.forEach((x,i)=>{
    if(x.k==='t'){const nx=items[i+1];sec=x.h?secOf(x.txt):'';para(x.txt);if(!(x.h&&nx&&nx.k==='s'))cur=null;return}
    if(x.k==='r'){if(!x.steps.length)return;para((x.name?x.name+' ':'')+x.n+'x');for(const s of x.steps)cur.push(stepTxt(s,{...o,rep:true}));cur=null;sec='';return}
    const kind=x.kind==='w'||x.kind==='c'?x.kind:'';
    if(kind!==sec||!cur){
      if(kind)para(kind==='w'?'Warmup':'Cooldown');
      else if(sec)para('Hoveddel');
      else if(!cur){cur=[];B.push(cur)}
      sec=kind;
    }
    cur.push(stepTxt(x,o));
  });
  return B.map(p=>p.join('\n')).join('\n\n');
}
const steps=items=>(items||[]).flatMap(x=>x.k==='s'?[x]:x.k==='r'?x.steps:[]);
const touch=s=>{delete s.raw;return s};                // steget er endret, så linja skrives på nytt
const hasSteps=items=>steps(items).length>0;
/* stegene i rekkefølge med gjentakelsene brettet ut: [{s, i (rad), j (plass i gjentakelsen), rep, of}] */
function flat(items){
  const o=[];(items||[]).forEach((x,i)=>{if(x.k==='s')o.push({s:x,i,j:-1});else if(x.k==='r')for(let r=0;r<x.n;r++)x.steps.forEach((s,j)=>o.push({s,i,j,rep:r,of:x.n}))});return o;
}

/* ---------- soner ----------
   Én felles skala, I1–I5 (Olympiatoppen), med terskelen øverst i I3. Tallene er øvre grense for I1–I4 i prosent av terskelen:
   FTP på sykkel, terskelfart i løp, CSS i svøm og terskelpuls. Pulsgrensene er 72, 82, 87 og 92 % av makspuls, regnet om med terskel på 87 %. */
const BND={ride:{p:[65,80,100,108],h:[83,94,100,106]},run:{s:[78,88,100,106],p:[78,88,100,106],h:[83,94,100,106]},swim:{s:[85,93,100,105],h:[83,94,100,106]}};
const AIM={ride:{p:[[55,61],[68,76],[88,96],[102,107],[112,120]],h:[[72,81],[85,92],[95,99],[101,105],[107,111]]},
  run:{s:[[65,73],[80,85],[93,98],[102,105],[108,114]],p:[[65,73],[80,85],[93,98],[102,105],[108,114]],h:[[72,81],[85,92],[95,99],[101,105],[107,111]]},
  swim:{s:[[78,83],[87,91],[96,99],[101,104],[106,110]],h:[[72,81],[85,92],[95,99],[101,105],[107,111]]}};
const MAIN={ride:'p',run:'s',swim:'s'};                // vanlig måltype i hver idrett
const INAME=['Rolig','Rolig langkjøring','Terskel','Hardt','Svært hardt'];
const okBnd=b=>Array.isArray(b)&&b.length===4&&b.every((v,i)=>v>=30&&v<=200&&(!i||v>b[i-1]));
const bounds=(sport,m,cfg)=>{const c=cfg&&cfg[sport]&&cfg[sport][m];return okBnd(c)?c:(BND[sport]||BND.ride)[m]||BND.ride.p};
const zoneOf=(sport,m,pct,cfg)=>{const b=bounds(sport,m,cfg);for(let i=0;i<4;i++)if(pct<=b[i]+1e-9)return i+1;return 5};
/* forslag til mål midt i en sone, flyttet innenfor grensene hvis de er endret */
function aim(sport,m,z,cfg){
  const b=bounds(sport,m,cfg),[a,c]=((AIM[sport]||AIM.ride)[m]||AIM.ride.p)[z-1],lo=z===1?0:b[z-2]+1,hi=z===5?250:b[z-1];
  const w=Math.min(c-a,hi-lo);let x=clamp(a,lo,hi-w);if(c>hi)x=hi-w;return [Math.round(x),Math.round(x+w)];
}

/* standard soner på intervals.icu, brukt når de egne ikke er hentet */
const DZ={p:[55,75,90,105,120,150,999],h:[81,89,93,99,102,106,112],s:[77.5,87.7,94.3,100,103.4,111.5,999]};
/* målet i prosent av terskelen, [fra, til]. null når det ikke kan regnes ut.
   th = {ride:{p,h,max,pz,hz}, run:{s (m/s),p,h,max,pz,hz,sz}, swim:{s,h}} */
function pct(t,sport,th){
  if(!t)return null;const T=(th&&th[sport])||{},{m,u,a,b}=t;
  if(u==='%')return [a,b];
  if(u==='max')return T.max&&T.h?[a*T.max/T.h,b*T.max/T.h]:[a*1.1,b*1.1];
  if(u==='abs'){
    if(m==='s'){const v=x=>PER[t.per]/x,s=thr(sport,th);return s?[v(a)/s*100,v(b)/s*100]:null}      // uten terskel anslås innsatsen fra den samme farten som tida regnes med
    const r=m==='p'?T.p:T.h;return r?[a/r*100,b/r*100]:null;
  }
  if(u==='z'){
    let z=m==='h'?T.hz:m==='p'?T.pz:T.sz;
    if(!Array.isArray(z)||z.length<3)z=DZ[m];else if(m==='h')z=T.h?z.map(v=>v/T.h*100):DZ.h;
    const lo=k=>k<=1?z[0]*.8:z[Math.min(k,z.length)-2],hi=k=>{const v=z[Math.min(k,z.length)-1];return v>=200?lo(k)*1.12:v};
    return a<=b?[lo(a),hi(b)]:t.ramp?[hi(a),lo(b)]:[lo(b),hi(a)];
  }
  return null;
}
/* puls er sammenpresset: 83 % av terskelpuls er like rolig som 65 % av FTP. Gjøres om via sonegrensene */
function hrTo(p,sport,cfg){
  const h=bounds(sport,'h',cfg),e=bounds(sport,MAIN[sport]||'p',cfg),X=[0,60,...h,115],Y=[0,e[0]*.7,...e,e[3]*1.15];
  for(let i=1;i<X.length;i++)if(p<=X[i])return Y[i-1]+(Y[i]-Y[i-1])*(p-X[i-1])/(X[i]-X[i-1]);return Y[Y.length-1];
}
const FREE={ride:55,run:70,swim:80};                   // steg uten mål regnes som rolige
const EASY={ride:[45,60],run:[50,73],swim:[70,83]};    // pausene er vide nedover, så klokka ikke maser når du går eller triller
/* innsatsen i prosent av terskelen [fra, til], uansett måltype, til graf, soner og belastning */
function effort(s,sport,th,cfg){
  /* «% av beste» kan ikke regnes om uten effektkurven. Den anslås fra varigheten, så økta ikke måles som rolig */
  if(s.t&&s.t.u==='mmp'){const d=(s.t.d&&readDur(s.t.d))||s.sec||300,q=d<=30?2.5:d<=120?1.5:d<=480?1.18:d<=1800?1.04:.95;return [s.t.a*q,s.t.b*q]}
  const p=pct(s.t&&{...s.t,ramp:s.ramp},sport,th);
  if(!p)return s.kind==='r'&&(sport==='swim'||s.m==null&&!s.t&&sport!=='ride')?[0,0]:[FREE[sport]||55,FREE[sport]||55];
  return s.t.m==='h'?p.map(v=>hrTo(v,sport,cfg)):p;
}
/* fart i m/s for steget, til å regne mellom tid og distanse. Sykkel har ingen sammenheng mellom watt og fart, så der anslås bare tiden */
const V0={ride:8.3,run:2.9,swim:.75};
const thr=(sport,th)=>((th&&th[sport])||{}).s||(sport==='run'?3.5:sport==='swim'?.9:null);
function speed(s,sport,th,cfg){
  if(sport!=='run'&&sport!=='swim')return V0[sport]||V0.ride;
  if(s.t&&s.t.m==='s'&&s.t.u==='abs'&&PER[s.t.per]&&s.t.a>0&&s.t.b>0)return PER[s.t.per]/((s.t.a+s.t.b)/2);   // farten som er oppgitt, brukes som den står, også når terskelen mangler
  const [a,b]=effort(s,sport,th,cfg);return thr(sport,th)*(a+b)/200;
}
/* tid, distanse, tid i hver sone og anslått belastning */
function measure(items,sport,th,cfg){
  const r={sec:0,m:0,z:[0,0,0,0,0],load:0,n:0,est:false};let p4=0,w=0,hi=0;
  for(const {s} of flat(items)){
    r.n++;
    const v=speed(s,sport,th,cfg),[a,b]=effort(s,sport,th,cfg),still=a===0&&b===0;
    const sec=s.sec!=null?s.sec:v>0?s.m/v:s.m?s.m/((thr(sport,th)||V0[sport]||V0.ride)*.7):0;if(s.sec==null&&!(sport==='run'||sport==='swim')||!s.t&&s.m)r.est=true;
    r.sec+=sec+(s.ar||0);
    if(s.m!=null)r.m+=s.m;else if((sport==='run'||sport==='swim')&&!still)r.m+=sec*v;
    if(!still){
      const N=a===b||!s.ramp?1:12;
      for(let i=0;i<N;i++){const f=N===1?(a+b)/2:a+(b-a)*(i+.5)/N,t=sec/N;r.z[zoneOf(sport,MAIN[sport]||'p',f,cfg)-1]+=t;if(f>=150)hi+=t;
        p4+=Math.pow(f/100,4)*t;w+=Math.pow(f/100,sport==='swim'?3:2)*t}
    }
  }
  r.load=Math.round(sport==='ride'?(r.sec?Math.sqrt(p4/r.sec)*r.sec/36:0):w/36);
  r.sec=Math.round(r.sec);r.m=Math.round(r.m);r.z=r.z.map(Math.round);r.z.hi=Math.round(hi);
  return r;
}
/* tre-sone-modellen: lett (I1–I2), moderat (I3) og hard (I4–I5) */
const TAGS=['lett','moderat','hard'];
const tagOf=z=>z[3]+z[4]>=360||(z.hi||0)>=120?'hard':z[2]+z[3]+z[4]>=600?'moderat':'lett';   // z.hi: sekunder langt over terskel (spurter), som er harde selv om de er få
const evTag=e=>(e.tags||[]).map(t=>String(t).toLowerCase()).find(t=>TAGS.includes(t))||null;
const withTag=(tags,t)=>[...(tags||[]).filter(x=>!TAGS.includes(String(x).toLowerCase())),...(t?[t]:[])];

/* hva et mål er i watt, fart og puls: «243–255 W», «4:24–4:38 /km», «1:46–1:49 /100 m» */
function live(t,sport,th){
  if(!t)return '';const T=(th&&th[sport])||{};
  const two=(a,b,f)=>f(a)===f(b)?f(a):f(a)+'–'+f(b);
  if(t.u==='mmp')return rng(t.a,t.b)+' % av beste'+(t.d?' '+hm(readDur(t.d)):'');
  const p=pct(t,sport,th);if(!p)return '';
  if(t.m==='p')return T.p?two(p[0],p[1],v=>String(Math.round(v*T.p/100)))+' W':'';
  if(t.m==='h')return T.h?two(p[0],p[1],v=>String(Math.round(v*T.h/100)))+' bpm':'';
  const per=sport==='swim'?100:1000;if(!T.s)return t.u==='abs'?two(Math.min(t.a,t.b)*per/PER[t.per],Math.max(t.a,t.b)*per/PER[t.per],mmss)+(sport==='swim'?' /100 m':' /km'):'';      // farten som er skrevet, vises også når terskelen mangler
  return two(Math.max(...p),Math.min(...p),v=>mmss(per/(T.s*v/100)))+(sport==='swim'?' /100 m':' /km');
}

/* ---------- navn på økta ---------- */
function autoName(items,sport,th,cfg){
  const M=measure(items,sport,th,cfg);if(!M.n)return SPORT[sport]?SPORT[sport].n:'Økt';
  const zs=s=>zoneOf(sport,MAIN[sport]||'p',(e=>(e[0]+e[1])/2)(effort(s,sport,th,cfg)),cfg),len=s=>s.m!=null?kmTxt(s.m,sport):hx(s.sec);
  const work=steps(items).filter(s=>!s.kind),total=sport==='swim'?kmTxt(round(M.m,25),sport):work.length&&work.every(s=>s.m!=null)&&sport!=='ride'?kmTxt(round(M.m,100)):M.sec<90?hm(M.sec):hm(round(M.sec,60));
  const secOf=s=>s.sec!=null?s.sec:(v=>v>0?s.m/v:0)(speed(s,sport,th,cfg));
  const reps=(items||[]).filter(x=>x.k==='r'&&x.n>1&&x.steps.some(s=>s.kind!=='r'));
  let best=null;
  /* hoveddelen er den blokka du er lengst i, på I3 eller hardere. Er det to ulike blokker, står begge i navnet */
  const key=r=>r.n+'|'+r.steps.map(s=>(s.sec??'m'+s.m)+targetTxt(s.t)).join(),B=[];
  for(const r of reps){const w=r.steps.filter(s=>s.kind!=='r').reduce((a,s)=>!a||zs(s)>zs(a)?s:a,null),z=zs(w),k=key(r),o=B.find(b=>b.k===k);
    if(z<3)continue;if(o){o.sets++;o.t+=r.n*secOf(w)}else B.push({k,r,w,z,sets:1,t:r.n*secOf(w)})}
  B.sort((a,b)=>b.t-a.t||b.z-a.z);best=B[0]||null;
  if(best){
    const one=b=>{const a=b.r.steps,sh=a.length===2&&a.every(s=>s.sec&&s.sec<=90),o=b.r.n+' × '+(sh?a[0].sec+'/'+a[1].sec+' s':len(b.w));return (b.sets>1?b.sets+' × ('+o+')':o)+' I'+b.z};
    if(tagOf(M.z)==='lett'&&M.sec>=1500)return 'Rolig '+total+' + '+best.r.n+' × '+len(best.w);   // noen korte drag gjør ikke økta hard
    return one(best)+(B[1]?' + '+one(B[1]):'');
  }
  const top=work.reduce((a,s)=>!a||zs(s)>zs(a)?s:a,null);
  if(top&&zs(top)>=3){
    /* løse drag: «3 × 5 min» bare når de er like lange, ellers «4-3-2-1 min» */
    const z=zs(top),same=work.filter(s=>zs(s)===z),eq=same.every(s=>s.sec===same[0].sec&&s.m===same[0].m);
    if(same.length===1||eq)return (same.length>1?same.length+' × ':'')+len(top)+' I'+z;
    const mins=same.every(s=>s.sec!=null&&s.sec%60===0),kms=same.every(s=>s.m!=null&&s.m%1000===0),ms=same.every(s=>s.m!=null);
    if(same.length<=6&&(mins||kms||ms))return same.map(s=>mins?s.sec/60:kms?s.m/1000:s.m).join('-')+(mins?' min':kms?' km':' m')+' I'+z;
    const tt=same.reduce((a,s)=>a+secOf(s),0);return same.length+' drag I'+z+', '+(same.every(s=>s.m!=null)?kmTxt(same.reduce((a,s)=>a+s.m,0),sport):hm(tt<90?tt:round(tt,60)));
  }
  if(sport==='ride'&&M.sec>=7200||sport==='run'&&M.sec>=5400)return 'Langtur '+total;
  return 'Rolig '+total;
}

/* ---------- skriv økta kjapt ----------
   «15 min I1, 4 x 8 min I3 p 2 min, 10 min I1» eller «400 m rolig, 8 x 100 m I3 p 20 s» → rader */
const Q_U='timer|time|minutters|minutter|minutt|min|sekunders|sekunder|sekund|sek|meter|mtr|km|t|h|m|s|\'|"';
const Q_LEN=new RegExp('^(\\d+(?:[.,]\\d+)?)\\s*('+Q_U+')?(?:\\s*(\\d{1,2})\\s*(min|m|sek|s|")(?![a-zæøå]))?(?![a-zæøå\\d])','i');
/* lengden først i teksten: {sec} eller {m}, og n = hvor mange tegn som er lest. rep: tallet står i «N x …», der 400 uten enhet er meter når du løper */
function qLen(t,sport,rep){
  let c=t.match(/^(\d{1,2}):(\d\d):(\d\d)(?!\d)/);if(c)return {sec:+c[1]*3600+ +c[2]*60+ +c[3],n:c[0].length};       // t:mm:ss
  c=t.match(/^(\d{1,2}):(\d\d)\s*(?:timer|time|t|h)(?![a-zæøå])/i);if(c)return {sec:+c[1]*3600+ +c[2]*60,n:c[0].length};                  // «1:45 t»
  c=t.match(/^(\d{1,2})\s*[th]([0-5]\d)(?=\s|$)(?!\s*(?:min|m|sek|s)\b)/i);if(c)return {sec:+c[1]*3600+ +c[2]*60,n:c[0].length};   // «1t30»
  const m=t.match(Q_LEN);if(!m)return null;c=t.match(/^(\d{1,2}):(\d\d)(?!\d|\s*(?:\/|min\/|per))/);
  if(c)return {sec:+c[1]*60+ +c[2],n:c[0].length};
  const v=+m[1].replace(',','.'),u=(m[2]||'').toLowerCase(),n1=m[3]?t.search(new RegExp('\\s*'+m[3]+'\\s*'+m[4].replace('"','\\"')+'(?![a-zæøå])')):m[0].length;let n=m[0].length;if(!(v>0))return null;   // n1: uten «30 min» i «1 t 30 min»
  if(!u)return sport==='swim'&&v>=25?{m:v,n:n1}:sport==='run'&&rep&&v>=100?{m:v,n:n1}:sport!=='swim'&&v<=300?{sec:v*60,n:n1}:null;
  if(u==='km')return {m:v*1000,n:n1};
  if(u==='meter'||u==='mtr'||u==='m'&&(sport==='swim'||v>=100||sport==='run'&&rep&&v>=40))return {m:v,n:n1};      // «4x80 m» er korte drag, ikke 80 minutter
  if(u==='m'&&sport==='run'&&rep&&v>20)return null;                                                            // «3x30 m» kan være begge deler
  let ex=m[3]?+m[3]*(/^m/i.test(m[4])?60:1):0;
  if(/^(t|h|time|timer)$/.test(u)){
    if(!m[3]){const x=t.slice(n).match(/^\s*(\d{1,2})(?=\s|$)(?!\s*(?:[x×*%:]|w\b|watt|rpm|spm|bpm|slag|km|m\b|s\b|sek))/);if(x&&+x[1]<60){ex=+x[1]*60;n+=x[0].length}}   // «1 t 15» er en time og et kvarter
    return {sec:Math.round(v*3600)+ex,n}}
  /* «3 min 30 s» hører sammen, men «3 min 1 min jogg» er to ting */
  if(/^(m|min|minutt|minutters?|')$/.test(u)){const to=m[3]&&!/^m/i.test(m[4]);return {sec:Math.round(v*60)+(to?ex:0),n:to?n:n1}}
  return {sec:Math.round(v),n:n1};
}
/* det som står igjen når alt Tråkk forstår av mål og takt er tatt bort. Står det tall igjen, er noe ikke lest */
const Q_KNOWN=[/\d{2,3}\s*(?:[-–]\s*\d{2,3}\s*)?(?:rpm|spm)\b/gi,/(?:kadens|tråkkfrekvens|frekvens)\s*\d{2,3}(?:\s*[-–]\s*\d{2,3})?/gi,/\d{2,3}\s*(?:[-–]\s*\d{2,3})?\s*%/g,/\d{2,4}\s*(?:[-–]\s*\d{2,4})?\s*w(?:att)?\b/gi,/\d{2,3}\s*(?:[-–]\s*\d{2,3})?\s*(?:bpm|slag|i puls)/gi,/puls\s*\d{2,3}(?:\s*[-–]\s*\d{2,3})?/gi,
  /(?:på\s+)?(?:\d{1,2}:)?\d{1,2}[:.]\d\d\s*(?:[-–]\s*\d{1,2}[:.]\d\d)?\s*(?:min)?\s*(?:\/|per|pr\.?)?\s*(?:km|100\s*m?)?/gi,/på\s+\d{1,3}\s*(?:s|sek|sekunder)\b/gi,/(?:^|[^a-zæøå])(?:i|z|sone\s*)[1-5](?:_[1-5])?\b/gi];
const qMask=t=>Q_KNOWN.reduce((a,r,i)=>i===6||i===7?a:a.replace(r,x=>'_'.repeat(x.length)),t);      // mål og takt dekket til, så lengden kan finnes også når målet står først: «I2: 20 min»
const qLeft=t=>Q_KNOWN.reduce((a,r)=>a.replace(r,' '),' '+t+' ');
function qCad(t,sport){
  let m=t.match(/(?:^|\s)(\d{2,3})\s*(?:[-–]\s*(\d{2,3})\s*)?(rpm|spm)\b/i);if(m)return {cad:[+m[1],+(m[2]||m[1])],...(m[3].toLowerCase()==='spm'?{spm:true}:{})};
  m=t.match(/(?:kadens|tråkkfrekvens|frekvens)\s*(\d{2,3})(?:\s*[-–]\s*(\d{2,3}))?/i);return m?{cad:[+m[1],+(m[2]||m[1])],...(sport==='run'?{spm:true}:{})}:null}
/* målet i teksten. dist = stegets lengde i meter når det er gitt som distanse: «400 m på 1:30» og «400 m 90 s» er tida på distansen, ikke fart per kilometer */
function qAim(t,sport,th,cfg,dist){
  const M=MAIN[sport]||'p',mk=(z,m=M)=>{const [a,b]=aim(sport,m,z,cfg);return {m,u:'%',a,b}};let m;
  if(m=t.match(/(?:^|\s)(\d{2,3})\s*(?:[-–]\s*(\d{2,3}))?\s*%/)){const a=+m[1],b=+(m[2]||m[1]);const h=/puls|(?:^|[^a-zæøå])(?:lt)?h[fr]/i.test(t);return {m:h?'h':M,u:h&&/ma(?:ks|x)/i.test(t)?'max':'%',a:Math.min(a,b),b:Math.max(a,b)}}
  if(m=t.match(/(?:^|\s)(\d{2,4})\s*(?:[-–]\s*(\d{2,4}))?\s*w(?:att)?\b/i))return {m:'p',u:'abs',a:+m[1],b:+(m[2]||m[1])};
  if(m=t.match(/(?:^|\s)(\d{2,3})\s*(?:[-–]\s*(\d{2,3}))?\s*(?:bpm|slag|i puls)/i)||t.match(/puls\s*(\d{2,3})(?:\s*[-–]\s*(\d{2,3}))?/i))return {m:'h',u:'abs',a:+m[1],b:+(m[2]||m[1])};
  if(sport!=='ride'){
    const per=sport==='swim'?'100m':'km',T=((th&&th[sport])||{}).s,T0=thr(sport,th),sane=x=>{const f=PER[per]/x/T0*100;return f>=45&&f<=160};
    const out=(a,b)=>{if(!sane(a)||!sane(b))return null;if(T){const f=x=>Math.round(PER[per]/x/T*100);return {m:'s',u:'%',a:Math.min(f(a),f(b)),b:Math.max(f(a),f(b))}}return {m:'s',u:'abs',a:Math.round(a),b:Math.round(b),per}};
    if(dist&&(m=t.match(/(?:^|\s)(?:på\s+)?(\d{1,3})\s*(?:s|sek|sekunder)\b/i))){const x=+m[1]*PER[per]/dist,r=out(x,x);if(r)return r}
    if(m=t.match(/(?:^|\s)(på\s+)?(\d{1,2})[:.](\d\d)(?::(\d\d))?\s*(?:[-–]\s*(\d{1,2})[:.](\d\d))?\s*(?:min)?\s*(\/|per|pr\.?)?\s*(km|100)?/i)){
      const a=m[4]!=null?+m[2]*3600+ +m[3]*60+ +m[4]:+m[2]*60+ +m[3],b=m[5]?+m[5]*60+ +m[6]:a,unit=m[7]||m[8],k=dist?PER[per]/dist:0;
      /* med «på» er det tida på distansen. Uten: fart, hvis den gir mening, ellers tida på distansen */
      const pace=out(a,b),time=k?out(a*k,b*k):null,near=x=>{const f=PER[per]/x/T0*100;return f>=85&&f<=130},tid=time&&near((a+b)/2*k)&&!near((a+b)/2)&&!/rolig|lett|lugn|oppv|varm|jogg|innsv|utsv|(?:^|\s)(?:inn|ut|ned)/i.test(t);      // «1600 m 6:40» er tida, for 6:40 per km er ikke et drag
      const r=unit?pace:m[1]||tid?time||pace:pace||time;if(r)return r;
    }
  }
  if(m=t.match(/(?:^|[^a-zæøå])(?:i|z|sone\s*)([1-5])(?:_([1-5]))?\b/i)){const h=/puls/i.test(t)?'h':M,x=mk(+m[1],h),y=mk(+(m[2]||m[1]),h);return {...x,a:Math.min(x.a,y.a),b:Math.max(x.b,y.b)}}
  if(/maks|spurt|svært hardt/i.test(t))return mk(5);if(/hard/i.test(t))return mk(4);if(/terskel|css/i.test(t))return mk(3);if(/moderat/i.test(t))return mk(3);if(/lang|jevn/i.test(t))return mk(2);if(/rolig|lett|lugn|restitu|easy|recovery/i.test(t))return mk(1);
  return null;
}
/* et tall uten enhet er minutter (eller meter i vann), men ikke når det teller noe: «6 stigningsløp», «4 korte drag» og «8 lengder» er ikke minutter */
const Q_NUM='stigning|strides?|sprint|spurt|lengder?|hopp|gang(?:er)?|rep(?:s|etisjoner)?|mil|runder?|omgang(?:er)?|dag(?:er)?|uker?|basseng|sett|serier?|økter?|etapper?|blokker|stk|trapper',
  Q_LONE=new RegExp('^\\d+(?:[.,]\\d+)?\\s+(?:[a-zæøå]+\\s+){0,2}?[a-zæøå]*(?:'+Q_NUM+'|drag|intervall|bakker)(?:sløp|er|e)?(?![a-zæøå])','i'),Q_LONE_N=new RegExp('^\\d+(?:[.,]\\d+)?\\s+(?:[a-zæøå]+\\s+)?(?:'+Q_NUM+')(?:sløp|er|e)?(?![a-zæøå])','i');
const Q_SW=[['Crawl','crawl|cr|fri'],['Rygg','rygg(?:crawl|svøm\\w*)?'],['Bryst','bryst(?:svøm\\w*)?'],['Butterfly','butterfly|fly'],['Medley','medley|im'],['Bein','bein(?:spark)?|ben(?:spark)?|kick'],['Pull','pull(?:\\s?-?buoy)?'],['Padler','padler|paddles?'],['Teknikk','teknikk|drills?']].map(([n,r])=>[n,new RegExp('(^|[^a-zæøå])(?:'+r+')(?![a-zæøå])','i')]);
const qSwim=t=>Q_SW.filter(([,r])=>r.test(t)).map(x=>x[0]).join(' ');
const qLone=(t,sport,rep)=>!new RegExp('^\\d+(?:[.,]\\d+)?\\s*(?:'+Q_U+')(?![a-zæøå])','i').test(t)&&(rep?parseInt(t,10)<(sport==='run'?100:sport==='swim'?25:1e9)&&Q_LONE_N.test(t):Q_LONE.test(t));
/* antall sett rundt settet, to ulike soner i samme steg og rampe kan ikke skrives kjapt. Heller «Forstår ikke» enn noe annet enn det som står der */
const Q_SETS=/(?:^|\s)(?:\d{1,2}|to|tre|fire|fem|seks)\s*(?:sett|sets?|serier?|runder?|omgang(?:er)?|gang(?:er)?|[x×*])(?![a-zæøå])/i;
/* avgang hvert annet minutt, og noe som er en del av det foran («2 t, siste 30 min I3»), kan heller ikke skrives kjapt */
const Q_AVG=/avgang|(?:^|\s)hver(?:t|\.)?\s*\d|start\s*(?:på\s*)?\d/i,Q_DEL_AV=/(?:^|\s)(?:siste|første|herav|hvorav|derav|inkl\w*|underveis)(?![a-zæøå])/i;
/* det gjelder også to mål i prosent eller watt, eller ett av hvert («80 % 250 W»), «10 % stigning» og «90 % av maks» uten at det står maks av hva */
const qTwo=t=>/(?:^|[^a-zæøå])(?:opp|ned)?ramp/i.test(t)||(t.match(/\d\s*%/g)||[]).length>1||(t.match(/\d\s*w(?:att)?(?![a-zæøå])/gi)||[]).length>1||/\d\s*%/.test(t)&&/\d\s*w(?:att)?(?![a-zæøå])/i.test(t)||/(?:^|\D)[12]?\d\s*%/.test(t)||/%\s*(?:av\s+)?ma(?:ks|x)(?![a-zæøå]*puls)/i.test(t)&&!/puls|(?:^|[^a-zæøå])(?:lt)?h[fr]/i.test(t)||new Set([...t.matchAll(/(?:^|[^a-zæøå])(?:i|z|sone\s*)([1-5](?:_[1-5])?)\b/gi)].map(m=>m[1])).size>1;
/* skrivemåter som betyr det samme: «1½ t» er 1.5 t, «@4:05» er «@ 4:05», og nabosonene «I1–I2» og «sone 2-3» er ett spenn, skrevet i1_2 mens linja leses */
const Q_DEL={'½':.5,'¼':.25,'¾':.75,'1/2':.5,'1/4':.25,'3/4':.75};
const Q_TALL={to:2,tre:3,fire:4,fem:5,seks:6,sju:7,syv:7,'åtte':8,ni:9,ti:10};
const qNorm=t=>String(t||'')
  /* «4 x (8 min I3 + 2 min I1)»: to deler er drag og pause. Flere deler kan ikke skrives kjapt */
  .replace(/([x×*]\s*)\(([^()]*)\)/gi,(x,a,b)=>{const d=b.split(/\s*(?:[+,;\/]|\sog\s)\s*(?=\d)/i);return d.length===1?x:a+(d.length===2&&/[a-zæøå]/i.test(d[0])&&!(Q_SW.some(([,r])=>r.test(d[1]))&&!/rolig|lett|lugn|pause|hvile|(?:i|z|sone\s*)1(?!\d)/i.test(d[1]))?d.join(' pause '):d.join(' & '))})
  /* «150w-200w», «50 % til 75 %» og «4:30/km-4:45/km» er ett spenn. «fra 50 % til 75 %» er en rampe, og den kan ikke skrives kjapt */
  .replace(/(^|[^\d:.,])(\d{2,4})\s*(%|w(?:att)?|bpm|slag)?\s*(-|–|til)\s*(\d{2,4})(\s*)(%|w(?:att)?|bpm|slag)(?![a-zæøå])/gi,(x,p,a,u,s,b,m,v,i,t)=>(u?u[0].toLowerCase()!==v[0].toLowerCase():s!=='til'||/[x×*]\s*$/.test(t.slice(0,i+p.length)))||/(?:^|\s)fra\s*$/i.test(t.slice(0,i+p.length))?x:p+a+'-'+b+m+v)
  .replace(/(\d{1,2}[:.]\d\d)\s*(?:\/\s*(?:km|100\s*m?)\s*(?:-|–|til)|til)\s*(\d{1,2}[:.]\d\d)(?=\s*(?:min)?\s*\/)/gi,'$1-$2')
  .replace(/[()]/g,' ').replace(/(^|\s)(p|pause|hvile)\.\s*(?=\d)/gi,'$1$2 ')
  .replace(/(^|[^a-zæøå\d])(\d{1,2}|to|tre|fire|fem|seks|sju|syv|åtte|ni|ti)\s+(?:ganger|repetisjoner|reps?|drag|intervall(?:er)?)\s*(?:(?:på|à|av|x|med)\s*)?(?=\d)/gi,(x,p,n)=>p+(Q_TALL[n.toLowerCase()]||n)+' x ')
  .replace(/(^|[^a-zæøå])(?:i|z|sone\s*)([1-5])\s+(?:og|eller)\s+(?:i|z|sone\s*)?([1-5])(?!\d|[:.,]\d|\s*(?:[x×*%]|[a-zæøå"']))/gi,(x,p,a,b)=>Math.abs(a-b)===1?p+'i'+Math.min(a,b)+'_'+Math.max(a,b):x)
  .replace(/((?:^|[^a-zæøå\d])(?:i|z|sone\s*)[1-5])\s+(?=[½¼¾])/gi,'$1, ').replace(/(\d+)?\s*([½¼¾])/g,(x,a,b)=>(/^\s/.test(x)&&!a?' ':'')+String(+(a||0)+Q_DEL[b])).replace(/(^|[^\d/])(?:(\d+)\s+)?([13]\/[24])(?=\s*(?:t|timer?)(?![a-zæøå]))/gi,(x,p,a,b)=>Q_DEL[b]?p+String(+(a||0)+Q_DEL[b]):x).replace(/@(?=\S)/g,'@ ')
  .replace(new RegExp('(^|[^a-zæøå])(?:i|z|sone\\s*)([1-5])(?:\\s*(?:[-–]|til)\\s*(?:i|z|sone\\s*)([1-5])\\b|[-–]([1-5])(?!\\d|[:.,]\\d|\\s*(?:(?:'+Q_U+')(?![a-zæøå])|[x×*%])))','gi'),(x,p,a,b,c)=>{const q=+(b||c),l=Math.min(a,q),h=Math.max(a,q);return h-l===1?p+'i'+l+'_'+h:h===l?p+'i'+l:x});
function quick(text,sport,th,cfg){
  const alene=(p,f)=>/\d/.test(p)&&!/\d/.test(qLeft(p))&&(!/\d[:.]\d\d/.test(p)||/\/|@|(?:^|\s)(?:per|pr|på|fart|tempo)(?![a-zæøå])/i.test(p)||sport!=='ride'&&/^\d{1,2}[:.]\d\d$/.test(p)&&/\d\s*(?:km|m|meter)(?![a-zæøå])/i.test(f));
  /* «90 s pause», «90 sek joggepause», «2 min aktiv pause» og «2 min rolig jogg mellom» hører til dragene foran */
  const QP=/^(?:med\s+)?(\d+(?:[.,:]\d+)?\s*(?:min|m|s|sek|sekunders?|minutters?|minutt|km|meter|mtr)?)(?![a-zæøå])\s*(?:(?:(?:aktiv|rolig)\s+)?(?:[a-zæøå]*pause|hvile|p)|[a-zæøå][a-zæøå\s]*\smellom(?:\s[a-zæøå\s]*)?)\.?$/i,isRep=p=>/\d\s*[x×*]\s*\d/i.test(p);
  const parts=qNorm(text).split(/\n|;|\+|,(?!\d)|,(?=\d+\s*[x×])|,(?=\d{2,}\s*(?:m|min|t|s|km)\b)|\s+og\s+(?=\D*\d)|\.\s+(?=\d)|\s[-–]\s(?=\d{1,2}\s*[x×*]\s*\d)/i).map(s=>s.trim()).filter(Boolean)
    .reduce((a,p)=>{const i=a.length-1,f=i>=0?a[i]:'',last=f&&isRep(f),pw=p.match(QP),pp=p.match(/^(?:med\s+)?(?:p|pause|hvile)\s*:?\s*(?=\d)/i),har=/(?:^|\s)(?:p|pause|hvile)\s*:?\s*\d|\d\s*(?:min|m|s|sek)?\s*\/\s*\d/i.test(f);
      /* et mål for seg selv, som «90 rpm», «240 W» og «puls 140», hører til steget foran. Er det drag, står det foran pausen */
      if(f&&alene(p,f)){const m=f.match(/^(?:.*?\s)?\d{1,2}\s*[x×*]\s*(?=\d)/i),w=m&&!/\d\s*(?:min|m|s|sek)?\s*\/\s*\d/.test(f)&&qLen(f.slice(m[0].length),sport,true),n=w?m[0].length+w.n:f.length;a[i]=f.slice(0,n)+' '+p+f.slice(n);return a}
      /* dragene får den første pausen. Kommer det en til, er den et eget steg før det neste */
      if(last&&pp)har?a.push('pause '+p.slice(pp[0].length)):a[i]+=' '+p;else if(last&&pw&&!har)a[i]+=' pause '+pw[1]+(sport==='swim'&&/^\d+$/.test(pw[1].trim())&&!/pause|hvile/i.test(p)?' rolig':'');else a.push(p);return a},[]),items=[],bad=[],mkS=mk(sport,cfg);
  const M=MAIN[sport]||'p',T=z=>{const [a,b]=aim(sport,M,z,cfg);return {m:M,u:'%',a,b}};
  /* ikke lest: tall som står igjen, eller en tid som ikke ble til fart (på sykkel, eller en fart som ikke gir mening) */
  const TIME=/(?:^|\s)(?:på\s+)?\d{1,2}[:.]\d\d|(?:^|\s)på\s+\d{1,3}\s*(?:s|sek)/i,odd=(txt,t,dist)=>/\d/.test(qLeft(txt.replace(/(?:^|\s)(?:på\s+)?\d{1,3}\s*(?:s|sek|sekunder)\b/i,x=>dist&&t&&t.m==='s'&&qAim(x,sport,th,cfg,dist)?' ':x)))||TIME.test(txt)&&!(t&&t.m==='s');
  const UNIT=new RegExp('^(\\d+(?:[.,]\\d+)?)\\s*('+Q_U+')?(?![a-zæøå])','i'),bare=t=>/^\d+(?:[.,]\d+)?$/.test(t.trim());
  for(const [nr,p] of parts.entries()){
    if(Q_AVG.test(p)||nr&&(Q_DEL_AV.test(p)||/^[1-5]$/.test(p))){bad.push(p);continue}
    let m=p.match(/^(?:.*?\s)?(\d{1,2})\s*[x×*]\s*(?=\d)/i);
    if(m){
      /* det som står foran «N x»: en egen del av økta når det har en lengde, ellers en merkelapp */
      const pre=p.slice(0,m[0].length).replace(/\d{1,2}\s*[x×*]\s*$/,'').replace(/[\s,.:–-]*(?:\s(?:og|med|så|deretter|pluss))?[\s,.:–-]*$/i,'').trim(),pt=/\d|terskel|css|moderat|hard|maks/i.test(pre)?pre:'';let egen=false;      // «I4: 6x3 min»: målet kan stå foran
      if(/\d\s*(?:timer|time|min|km|meter|mtr|sek|[tmhs])\b|\d:\d\d|^\d+\s+[a-zæøå]{2,}/i.test(pre)&&!Q_SETS.test(pre)){const r=quick(pre,sport,th,cfg);if(r.bad.length||!r.items.length){bad.push(p);continue}items.push(...r.items);egen=true}
      const n=+m[1],rest=p.slice(m[0].length);if(Q_SETS.test(pre)||/^\d{1,2}\s*[x×*]\s*\d/.test(rest)){bad.push(p);continue}
      const sl=rest.match(/^([^/]*?)\s*\/\s*(\d.*)$/),pm=rest.match(/^(.*?)[\s,(]+(?:med\s+)?(?:p|pause|hvile)\.?\s*:?\s*(\d.*)$/i)||rest.match(/^(.*?\S)[\s(]+(\d+(?:[.,:]\d+)?\s*(?:min|m|s|sek|sekunders?|minutters?|minutt|km|meter)?\s*)(?:(?:aktiv|rolig)\s+)?(?:[a-zæøå]*pause|hvile)\)?\.?\s*(.*)$/i)||rest.match(/^(.*\S)\s+med\s+(\d.*(?:jogg|gange|rolig|mellom).*)$/i)||rest.match(/^(.*\S)\s+(\d+(?:[.,:]\d+)?\s*(?:min|m|s|sek|sekunder|minutter|km|meter)\s+(?:(?:rolig|lett|aktiv)\s+)?(?:jogg|gange|gå)[a-zæøå]*(?:\s+mellom)?)\.?$/i)||(!/\/\s*(?:km|100)/i.test(rest)&&sl)||null;
      let wt=pm?pm[1]:rest,q=pm?(pm[2]+(pm!==sl&&pm[3]||'')).replace(/\)\s*$/,''):null,short=false;
      if(pm&&pm===sl){
        /* «30/30» er sekunder, «4/2» er minutter, og en enhet på den ene siden gjelder begge: «8/2 min», «400/200 m» */
        const qu=q.match(UNIT),wu=wt.trim().match(UNIT),wb=bare(wt);
        if(wb&&qu&&qu[2]){wt=wt.trim()+' '+qu[2]}
        else if(wb&&qu&&!qu[2]&&sport!=='swim'&&!(sport==='run'&&+wt.trim()>=100)){if(+wt.trim()<=10){wt=wt.trim()+' min';q=q.replace(/^\d+(?:[.,]\d+)?/,x=>x+' min')}else short=+wt.trim()<=90}
        else if(!wb&&wu&&wu[2]&&qu&&!qu[2]&&sport!=='swim')q=q.replace(/^\d+(?:[.,]\d+)?/,x=>x+' '+wu[2]);
      }
      const w=qLen(wt,sport,true);
      if(!w||qLone(wt,sport,true)||sport==='swim'&&/start/i.test(rest)){bad.push(p);continue}
      const work={k:'s',sec:short?+wt.trim():w.sec??null,m:short?null:w.m??null,kind:'',txt:''};
      /* «1 min I5 / 1 min I1» og «8/2 min I3/I1»: sonen til pausen er ikke dragets */
      const zs=/(?:^|[^a-zæøå])(?:i|z|sone\s*)[1-5]/i;let slT=null,egetM=wt.slice(short?wt.length:w.n),pauseM=pm===sl&&q?q.replace(UNIT,''):'';
      if(pauseM){const d=pauseM.split('/');if(zs.test(egetM)&&zs.test(pauseM)){if(!/(?:i|z|sone\s*)[12](?!\d)/i.test(pauseM)){bad.push(p);continue}pauseM=''}else if(d.length===2&&zs.test(d[0])&&/(?:i|z|sone\s*)[12](?!\d)|rolig|lett/i.test(d[1]))pauseM=d[0];
        /* «8 min 250 W / 2 min 120 W»: pausen har sitt eget mål */
        const ta=/\d\s*(?:%|w)/i.test(egetM)&&/\d\s*(?:%|w)/i.test(pauseM)&&qAim(pauseM,sport,th,cfg);if(ta){if((e=>(e[0]+e[1])/2)(effort({k:'s',sec:60,m:null,t:ta},sport,th,cfg))>70){bad.push(p);continue}slT=ta;pauseM=''}}
      let aimTxt=egetM+' '+pauseM;if(pt&&!egen&&!qAim(aimTxt,sport,th,cfg,work.m)&&qAim(pt,sport,th,cfg,work.m)&&!/\d/.test(qLeft(pt)))aimTxt+=' '+pt;const cad=qCad(aimTxt,sport);if(cad)Object.assign(work,cad);
      const wa=qAim(aimTxt,sport,th,cfg,work.m);if(odd(aimTxt,wa,work.m)||qTwo(aimTxt)){bad.push(p);continue}if(sport==='swim')work.txt=qSwim(p);
      const dur=short?work.sec:w.sec??(sport==='run'&&w.m?w.m/thr(sport,th):null);
      work.t=wa||T(/Bein|Teknikk/.test(work.txt)?1:dur&&dur<=180?5:dur&&dur<=300?4:3);
      const st=[work],z=zoneOf(sport,M,(e=>(e[0]+e[1])/2)(effort(work,sport,th,cfg)),cfg);
      if(!pm&&n>1){const len=work.sec??work.m/speed(work,sport,th,cfg);st.push(mkS.rest(sport==='swim'?(z>=4?30:20):z>=5?clamp(round(len,30),30,180):z===4?clamp(round(len*.6,30),60,180):clamp(round(len/4,30),60,180)))}
      if(q){
        /* svøm: «p 20» er sekunder, «p 100 rolig» er hundre meter rolig */
        q=q.trim();const sw=sport==='swim'?q.match(/^(\d+)(?![\d:.,])\s*(\S*)/):null,uten=sw&&!new RegExp('^(?:'+Q_U+')(?![a-zæøå])','i').test(sw[2]),swM=uten&&sw[2]&&!/^(?:(?:i|z)[1-5]|sone|på|@|med)/i.test(sw[2])&&+sw[1]>=25&&+sw[1]%25===0;
        /* «p 90» er sekunder og «p 3» er minutter. «2 x 20 min p 15» kan være begge deler */
        const bart=!sw&&!short&&pm!==sl&&q.match(/^(\d+)(?![\d:.,])\s*(\S*)/);if(bart&&+bart[1]>10&&!(sport==='run'&&+bart[1]>=100)&&!new RegExp('^(?:'+Q_U+')(?![a-zæøå])','i').test(bart[2])){if(+bart[1]<=20&&work.sec>=600){bad.push(p);continue}q=q.replace(/^\d+/,x=>x+' s')}
        const r=short?{sec:parseInt(q,10),n:q.match(/^\d*/)[0].length}:swM?{m:+sw[1],n:sw[1].length}:uten?{sec:+sw[1],n:sw[1].length}:qLen(q,sport,true);
        /* det som står etter pausen: målet for draget når det ikke står foran, som i «6x3 min p 2 min I3». «rolig jogg» hører til pausen. Kan det ikke leses, sier Tråkk fra */
        const hale=r&&pm!==sl?q.slice(r.n).trim():'';let pt2=slT;      // «p 2 min 100 W»: et lavt mål hører til pausen
        if(hale){const ta=qAim(hale,sport,th,cfg,work.m),tc=qCad(hale,sport);if(odd(hale,ta,work.m)||qTwo(hale)){bad.push(p);continue}if(tc&&!cad)Object.assign(work,tc);if(ta&&!/rolig|lett|lugn|jogg|gange|aktiv|(?:i|z|sone\s*)1\b/i.test(hale)){const lav=(e=>(e[0]+e[1])/2)(effort({k:'s',sec:60,m:null,t:ta},sport,th,cfg))<=70;if(wa&&lav)pt2=ta;else if(!wa||ta.u==='abs')work.t=ta;else if(!/(?:i|z|sone\s*)2(?!\d)/i.test(hale)){bad.push(p);continue}}}
        if(r&&(r.sec||r.m)){const sec=r.sec??null;st.push(sec!=null?{...mkS.rest(sec),...(pt2?{t:pt2}:{})}:{k:'s',sec:null,m:r.m,kind:'r',txt:'',t:easy(sport,cfg)})}
        else{bad.push(p);continue}}
      if(st.some(x=>x.kind==='r'?x.sec>1800:x.sec>3*3600)){bad.push(p);continue}       // en pause på over en halv time er en feillest enhet
      if(n>1)items.push({k:'r',n,name:'',steps:st});else items.push(...st);
      continue;
    }
    const kind=/oppv|varm\s*opp|innsv|warm|(?:^|\s)inn$/i.test(p)?'w':/ned(?:jogg|trapp|svøm|kjøl|syk)|utsv|cool|(?:^|\s)(?:ned|ut)$/i.test(p)?'c':'',at=qMask(p).search(/\d/),w=at<0?null:qLen(p.slice(at),sport);
    if(!w||qLone(p.slice(at),sport)||sport==='swim'&&/start/i.test(p)){bad.push(p);continue}
    const rest=p.slice(0,at)+' '+p.slice(at+w.n),cad=qCad(rest,sport);
    const t=qAim(rest,sport,th,cfg,w.m);
    if(odd(rest,t,w.m)||qTwo(rest)){bad.push(p);continue}
    if(/(?:^|\s)(?:pause|hvile)\b/i.test(rest)&&w.sec&&!t)items.push(mkS.rest(w.sec));
    else if(!t&&kind&&w.sec)items.push({...(kind==='w'?mkS.warm(w.sec):mkS.cool(w.sec)),...cad});
    else items.push({k:'s',sec:w.sec??null,m:w.m??null,kind,txt:sport==='swim'?qSwim(rest):'',t:t||T(kind?1:sport==='swim'?1:2),...cad});
  }
  /* rolig først og sist, med noe annet imellom, er oppvarming og nedtrapping */
  const S=items.filter(x=>x.k==='s'),calm=x=>x&&x.k==='s'&&!x.kind&&x.t&&x.t.u==='%'&&zoneOf(sport,x.t.m,(x.t.a+x.t.b)/2,cfg)<=2,
    lone=x=>calm(x)&&(x.sec!=null?x.sec<=1800:x.m<=(sport==='swim'?800:5000));
  if(items.length>1&&items.some(x=>x.k==='r'||x.k==='s'&&x.kind!=='r'&&!calm(x))||S.some(x=>x.kind==='w'||x.kind==='c')){
    if(items.length>1&&lone(items[0]))items[0].kind='w';if(items.length>2&&lone(items[items.length-1]))items[items.length-1].kind='c'}
  return {items,bad:bad.map(b=>b.replace(/i([1-5])_([1-5])/g,'I$1–I$2'))};
}

/* ---------- workout_doc: slik intervals.icu har tolket teksten ---------- */
const DOCU={'%ftp':['p','%'],w:['p','abs'],power_zone:['p','z'],'%mmp':['p','mmp'],'%lthr':['h','%'],'%hr':['h','max'],bpm:['h','abs'],hr_zone:['h','z'],'%pace':['s','%'],pace_zone:['s','z']};
const docFlat=(st,o=[])=>{for(const s of st||[]){if(s.steps&&s.steps.length)for(let r=0;r<(s.reps||1);r++)docFlat(s.steps,o);else if(s.duration||s.distance||s.until_lap_press)o.push(s)}return o};
const docT=s=>{const q=s.power?['p',s.power]:s.hr?['h',s.hr]:s.pace?['s',s.pace]:null;if(!q)return null;
  const [m,v]=q,u=DOCU[String(v.units||'').toLowerCase()];return {m,u:u?u[1]:'?',a:v.start??v.value,b:v.end??v.value}};
/* stemmer vår tolkning med den på intervals.icu? Gir en liste med avvik; tom liste = likt */
function docDiff(items,doc){
  const A=flat(items),B=docFlat(doc&&doc.steps),out=[];
  if(A.length!==B.length)return ['antall steg: '+B.length+' på intervals.icu, '+A.length+' her'];
  for(let i=0;i<A.length&&out.length<3;i++){
    const s=A[i].s,d=B[i],t=docT(d);
    if(s.m!=null?Math.abs((d.distance||0)-s.m)>Math.max(1,s.m*.01):Math.abs((d.duration||0)-s.sec-(s.ar||0))>1&&Math.abs((d.duration||0)-s.sec)>1)out.push('steg '+(i+1)+' har en annen lengde');
    else if(!!t!==!!s.t)out.push('steg '+(i+1)+(t?' har et mål vi ikke ser':' mangler målet'));
    else if(t&&t.u!=='?'&&(t.m!==s.t.m||t.u!==s.t.u||t.u!=='mmp'&&(Math.abs(t.a-s.t.a)>.6||Math.abs(t.b-s.t.b)>.6)&&(Math.abs(t.a-s.t.b)>.6||Math.abs(t.b-s.t.a)>.6)))out.push('steg '+(i+1)+' har et annet mål');
  }
  return out;
}
/* våre rader → samme form som workout_doc.steps, så økta kan kjøres i Tråkk uten å gå veien om intervals.icu */
const UNIT={p:{'%':'%ftp',abs:'w',z:'power_zone',mmp:'%mmp'},h:{'%':'%lthr',max:'%hr',abs:'bpm',z:'hr_zone'},s:{'%':'%pace',z:'pace_zone'}};
function toDoc(items,sport,th){
  const one=s=>{const d={};if(s.sec!=null)d.duration=s.sec;if(s.m!=null)d.distance=s.m;if(s.txt)d.text=s.txt;if(s.kind==='w')d.warmup=true;if(s.kind==='c')d.cooldown=true;if(s.kind==='r'){d.intensity='rest';if(!s.txt)d.text='Pause'}
    if(s.ramp)d.ramp=true;if(!s.t){d.freeride=true;return d}
    let t=s.t;if(t.m==='s'&&t.u==='abs'){const p=pct(t,sport,th);if(!p)return {...d,freeride:true};t={m:'s',u:'%',a:p[0],b:p[1]}}
    d[{p:'power',h:'hr',s:'pace'}[t.m]]={units:UNIT[t.m][t.u],...(t.a===t.b?{value:t.a}:{start:t.a,end:t.b})};return d};
  return (items||[]).flatMap(x=>x.k==='s'?[one(x)]:x.k==='r'?[{reps:x.n,steps:x.steps.map(one)}]:[]);
}

/* ---------- styrke ----------
   Én linje per øvelse, slik styrkedelen i Tråkk leser den: «- Knebøy 3x8 60 kg» eller «- Planke 3x40s» */
/* merknaden står i parentes, ellers blir tallene i den («10, 8, 6 reps») lest som sett og vekt neste gang */
const strTail=t=>{if(!t)return '';const p=/^per side(?![a-zæøå])\s*/i.exec(t),r=p?t.slice(p[0].length):t;return (p?' per side':'')+(!r?'':/^\([^()]*\)$/.test(r)?' '+r:' ('+r.replace(/\)\s*$/,'').replace(/\s*\(/g,', ').replace(/\)/g,'').replace(/^,\s*/,'')+')')};
const strLine=x=>'- '+x.n+' '+x.sets+'x'+x.v+(x.time?'s':'')+(x.kg?' '+String(x.kg).replace('.',',')+' kg':'')+(x.rest!=null?' pause '+x.rest+' s':'')+strTail(x.tail);   // tail: det som ellers sto på linja, f.eks. «(tempo 3-1-1)»
/* read(linje) → {ex, n, sets, v, time, sd, kg, rest} eller null. Linjer som ikke er øvelser, beholdes som tekst der de står */
const strParse=(desc,read)=>{const L=String(desc||'').split('\n').map(l=>{const x=l.trim()?read(l):null;return x?{...x,raw:l}:{txt:l}});
  while(L.length&&L[0].txt!=null&&!L[0].txt.trim())L.shift();while(L.length&&L[L.length-1].txt!=null&&!L[L.length-1].txt.trim())L.pop();return L};
const strWrite=rows=>rows.map(r=>r.txt!=null?r.txt:r.raw||strLine(r)).join('\n').trim();
const strSec=(rows,def=()=>75)=>{const L=rows.filter(x=>x.txt==null);return L.length?300+Math.round(L.reduce((a,x)=>a+x.sets*((x.time?x.v:x.v*4)*(x.sd?2:1)+(x.rest??def(x))),0)/300)*300:0};      // def: pausen du får når den ikke står på linja
/* samme økt med færre sett: tre blir to, fire blir tre. Til lette uker og nedtrapping */
const strEasy=desc=>{let n=0;const t=String(desc||'').replace(/^(\s*-.*? )(\d{1,2})(?=x\d)/gm,(m,a,s)=>{if(+s<3)return m;n++;return a+Math.round(s*2/3)});return n?'Færre sett enn ellers.\n'+t:t};

/* ---------- standardøkter ----------
   [navn, idrett, slag, økta skrevet kort]. Slaget er lett, moderat eller hard */
const w1=(sec,z,o={})=>({k:'s',sec,m:null,t:z,kind:'',txt:'',...o});
const easy=(sport,cfg)=>{const M=MAIN[sport]||'p',[a,b]=EASY[sport]||EASY.ride,t=bounds(sport,M,cfg)[0];return {m:M,u:'%',a:Math.min(a,t-5),b:Math.min(b,t)}};
function mk(sport,cfg){
  const M=MAIN[sport]||'p',at=(z,m=M)=>{const [a,b]=aim(sport,m,z,cfg);return {m,u:'%',a,b}},mid=z=>{const [a,b]=aim(sport,M,z,cfg);return Math.round((a+b)/2)};
  return {
    rest:sec=>sport==='swim'?w1(sec,null,{kind:'r',txt:'Hvile'}):w1(sec,easy(sport,cfg),{kind:'r'}),
    warm:sec=>w1(sec,sport==='ride'?{m:M,u:'%',a:50,b:mid(2)}:at(1),{kind:'w',ramp:sport==='ride'}),
    cool:sec=>w1(sec,sport==='ride'?{m:M,u:'%',a:mid(1),b:45}:at(1),{kind:'c',ramp:sport==='ride'}),
    even:(sec,z,o)=>w1(sec,at(z),o),
    rep:(n,sec,rest,z)=>({k:'r',n,name:'',steps:[w1(sec,at(z)),w1(rest,easy(sport,cfg),{kind:'r'})]}),
    swim:(m,z,o)=>({k:'s',sec:null,m,t:at(z),kind:'',txt:'',...o}),
    laps:(n,m,rest,z)=>({k:'r',n,name:'',steps:[{k:'s',sec:null,m,t:at(z),kind:'',txt:''},{k:'s',sec:rest,m:null,t:null,kind:'r',txt:'Hvile'}]})
  };
}
function standard(cfg){
  const b=mk('ride',cfg),r=mk('run',cfg),s=mk('swim',cfg),H=3600,o=[];
  const add=(sport,id,name,items,x={})=>o.push({id:'std-'+id,sport,type:SPORT[sport].type,name,items,...x});
  add('ride','r1','Rolig 1 t',[b.even(H,2)]);
  add('ride','r2','Langtur 2 t 30 min',[b.even(2.5*H,2)],{carbs:60});
  add('ride','r3','4 × 8 min I3',[b.warm(900),b.rep(4,480,120,3),b.cool(600)]);
  add('ride','r4','3 × 15 min I3',[b.warm(900),b.rep(3,900,180,3),b.cool(600)]);
  add('ride','r5','5 × 5 min I4',[b.warm(900),b.rep(5,300,180,4),b.cool(600)]);
  add('ride','r6','3 × (13 × 30/15 s) I5',[b.warm(1200),b.rep(13,30,15,5),b.rest(180),b.rep(13,30,15,5),b.rest(180),b.rep(13,30,15,5),b.cool(600)]);
  add('run','l1','Rolig 45 min',[r.even(2700,1)]);
  add('run','l2','Langtur 1 t 30 min',[r.even(5400,2)]);
  add('run','l3','6 × 6 min I3',[r.warm(900),r.rep(6,360,60,3),r.cool(600)]);
  add('run','l4','5 × 4 min I4',[r.warm(900),r.rep(5,240,150,4),r.cool(600)]);
  add('run','l5','10 × 60/60 s I5',[r.warm(900),r.rep(10,60,60,5),r.cool(600)]);
  add('run','l6','Rolig med stigningsløp',[r.even(2100,1),r.rep(6,20,60,5),r.cool(300)]);
  add('swim','s1','Rolig 1500 m',[s.swim(300,1,{kind:'w'}),s.laps(4,200,20,2),s.swim(400,1,{kind:'c'})]);
  add('swim','s2','10 × 100 m I3',[s.swim(400,1,{kind:'w'}),s.laps(4,50,15,2),s.laps(10,100,20,3),s.swim(200,1,{kind:'c'})]);
  add('swim','s3','5 × 200 m I3',[s.swim(400,1,{kind:'w'}),s.laps(4,50,15,2),s.laps(5,200,30,3),s.swim(200,1,{kind:'c'})]);
  add('swim','s4','16 × 50 m I5',[s.swim(400,1,{kind:'w'}),s.laps(4,50,15,2),s.laps(16,50,30,5),s.swim(300,1,{kind:'c'})]);
  add('swim','s5','3 × 600 m I2',[s.swim(300,1,{kind:'w'}),s.laps(3,600,45,2),s.swim(200,1,{kind:'c'})]);
  return o;
}

/* ---------- kalenderen ----------
   En oppføring (ev) har samme form enten den kommer fra intervals.icu eller er laget her:
   {key, id, uid, cat, date, end (siste dag, tatt med), time, type, name, desc, sec, dist, load, tags, indoor, target, carbs, avail, lock, …} */
const isW=e=>e.cat==='WORKOUT',isRace=e=>/^RACE/.test(e.cat),isOff=e=>/^(HOLIDAY|SICK|INJURED)$/.test(e.cat);
/* en oppføring over flere dager slutter dagen etter ved midnatt på intervals.icu */
const endIn=(a,b)=>{const s=a.slice(0,10);if(!b)return s;let e=b.slice(0,10);if(/T00:00(:00)?$/.test(b)&&e>s)e=addDays(e,-1);return e<s?s:e};
/* slagene som kan endres herfra. Resten (mål, sesongstart og FTP satt for hånd) vises, men endres på intervals.icu */
const KNOWN=/^(WORKOUT|RACE_[ABC]|NOTE|HOLIDAY|SICK|INJURED)$/,FIXN={TARGET:'Mål',SEASON_START:'Sesongstart',SET_EFTP:'eFTP satt for hånd'};
/* økt uten steg som intervals.icu kan lese: belastningen regnes ikke ut der, så den må sendes med */
const loose=e=>isW(e)&&(sportOf(e.type)==='str'||!hasSteps(parse(e.desc||'').items));
function fromIcu(x){
  const date=String(x.start_date_local||'').slice(0,10),er=x.end_date_local?String(x.end_date_local):null,end=endIn(String(x.start_date_local||''),er);
  const cat=x.category||'WORKOUT',fix=!KNOWN.test(cat),goal=[x.time_target?hm(x.time_target):'',x.distance_target?kmTxt(x.distance_target):'',x.load_target?x.load_target+' i belastning':''].filter(Boolean).join(', ');
  return {key:'e'+x.id,id:x.id,uid:x.uid||null,cat,date,end,...(er?{er,d0:date,e0:end}:{}),time:String(x.start_date_local||'').slice(11,19)||'00:00:00',
    type:x.type||'',name:x.name||(fix?(FIXN[cat]||'Oppføring')+(cat==='TARGET'?(x.type?' '+SPORT[sportOf(x.type)].n.toLowerCase():'')+(goal?': '+goal:''):''):''),desc:x.description||'',sec:x.moving_time||x.time_target||0,dist:x.distance||x.distance_target||0,load:x.icu_training_load??null,tags:x.tags||[],
    indoor:!!x.indoor,target:x.target||'AUTO',carbs:x.carbs_per_hour||null,avail:x.training_availability||null,color:x.color||null,week:!!x.for_week,
    /* kalender nummer 1 er intervals.icu sin egen. De andre er kalendere du abonnerer på, som jobb, og kan ikke endres */
    ...(x.calendar_id&&x.calendar_id!==1?{cal:true}:{}),...(x.plan_applied?{pa:x.plan_applied+'|'+(x.plan_folder_id||''),pn:x.plan_name||''}:{}),
    lock:!!(x.athlete_cannot_edit||x.structure_read_only||x.calendar_id&&x.calendar_id!==1)||fix,...(fix?{fix:true}:{}),doc:x.workout_doc&&x.workout_doc.steps?{steps:x.workout_doc.steps}:null,upd:x.updated||null,err:(x.push_errors||[]).map(p=>({s:p.service||'',m:p.message||''}))};
}
/* sluttdatoen har samme skrivemåte som den kom med, og følger med når oppføringen flyttes. Uten sluttdato fra før sendes den bare når oppføringen varer flere dager */
const endOut=e=>{const end=e.end||e.date;
  if(e.er)return addDays(e.er.slice(0,10),diffDays(end,e.e0))+e.er.slice(10);
  return end>e.date||isOff(e)?addDays(end,1)+'T00:00:00':null};
/* bare feltene som er endret, sendes. date og time blir til ett felt. null betyr «uendret» på intervals.icu, så karbohydrat tas bort med -1 */
const FIELD={type:'type',name:'name',desc:'description',sec:'moving_time',dist:'distance',tags:'tags',indoor:'indoor',target:'target',carbs:'carbs_per_hour',cat:'category',avail:'training_availability',color:'color'};
const isoT=(d,t)=>d+'T'+((t||'00:00:00')+':00').slice(0,8),toApi=(k,v)=>k==='carbs'&&v==null?-1:v??null;
function toIcu(e,only){
  const has=k=>!only||k in only,b={};
  if(has('date')||has('time'))b.start_date_local=isoT(e.date,e.time);
  if(has('date')||has('end')){const end=endOut(e);if(end)b.end_date_local=end}
  for(const k in FIELD)if(has(k)){let v=e[k];
    if(only){b[FIELD[k]]=toApi(k,v);continue}
    if(v==null||v===''||k==='sec'&&!v||k==='dist'&&!v||k==='indoor'&&!v||k==='tags'&&!v.length||k==='target'&&v==='AUTO')continue;
    b[FIELD[k]]=v}
  if(!only){if(e.uid)b.uid=e.uid;b.category=e.cat;if(e.week)b.for_week=true;if(e.load&&loose(e))b.icu_training_load=Math.round(e.load)}
  else if('load' in only&&e.load&&loose(e))b.icu_training_load=Math.round(e.load);       // bare belastningen er endret: den må også sendes
  return b;
}
const EMPTY=()=>({add:{},mod:{},del:{},was:{},clash:{},lib:{},plans:{}});
const same=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
/* det som vises: kalenderen fra intervals.icu med endringene lagt på */
function view(base,D){
  const o=[];for(const e of base)if(!D.del[e.id])o.push(D.mod[e.id]?{...e,...D.mod[e.id],mod:true}:e);
  for(const k in D.add)o.push({...D.add[k],isNew:true});
  return sortEv(o);
}
const RANK=e=>isRace(e)?0:isW(e)?1:2;
const sortEv=l=>l.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:RANK(a)-RANK(b)||(a.time<b.time?-1:a.time>b.time?1:0)||(a.seq||0)-(b.seq||0)||(a.id||9e15)-(b.id||9e15));         // det du nettopp la til, kommer etter det som lå der
/* En ny økt heter n og uid. Når den er sendt, også fra et annet vindu eller mens et ark er åpent, heter den e og nummeret den fikk. MOVED husker de som ble lagt inn med en annen uid */
const MOVED=new Map(),nowKey=(D,base,key)=>{if(key[0]!=='n'||D.add[key])return key;const e=(base||[]).find(x=>x.uid===key.slice(1));return e?e.key:MOVED.get(key)||key};
/* endrer en oppføring i laget av endringer. Settes alt tilbake til det som var, forsvinner endringen */
function change(D,base,key,patch){key=nowKey(D,base,key);
  if(D.add[key]){D.add[key]={...D.add[key],...patch};return D}
  const id=+key.slice(1),e=base.find(x=>x.id===id);if(!e)return D;
  const m={...(D.mod[id]||{}),...patch},w=D.was[id]||{_n:e.name};for(const k in m){if(!(k in w))w[k]=e[k]??null;if(same(m[k],e[k])){delete m[k];delete w[k]}}
  if(Object.keys(m).length){D.mod[id]=m;D.was[id]=w}else{delete D.mod[id];delete D.was[id]}
  return D;
}
const MARK=['date','name','desc','sec'];
function remove(D,key,base){key=nowKey(D,base,key);
  if(D.add[key]){delete D.add[key];return D}if(key[0]==='n')return D;
  const id=+key.slice(1),e=(base||[]).find(x=>x.id===id),w={};if(e)for(const k of MARK)w[k]=e[k]??null;
  delete D.mod[id];D.del[id]=true;D.was[id]=w;return D;
}
/* ett punkt i oversikten angres */
function drop(D,key){const id=key.slice(1);if(D.add[key])delete D.add[key];else{delete D.mod[id];delete D.del[id];delete D.was[id];delete D.clash[id]}return D}
/* nye data fra intervals.icu under endringene. Endringer som alt er gjort, faller bort. Er det samme feltet endret begge steder, havner det i D.clash,
   så det vises før noe sendes. gone = endrede økter som ikke finnes lenger, clash = navn på økter som er endret begge steder */
/* økter fra en plan som en annen enhet har lagt inn i mellomtiden: de skal ikke inn en gang til. Planen husker de som ligger der. Er innholdet ulikt, sier planen fra om det */
const lik=(a,b)=>lineEnds(a.desc)?lineEnds(a.desc)===lineEnds(b.desc):!lineEnds(b.desc)&&(a.sec||0)===(b.sec||0),nmLik=(a,b)=>String(a.name||'').trim()===String(b.name||'').trim();
const PLACE=[(a,e)=>e.date===a.date&&nmLik(a,e),(a,e)=>monday(e.date)===monday(a.date)&&nmLik(a,e),(a,e)=>e.date===a.date&&lik(a,e)].map(f=>(a,e)=>gid(a)===gid(e)&&a.cat===e.cat&&(a.type||'')===(e.type||'')&&f(a,e));     // samme dag og navn, så flyttet i uka, så nytt navn med samme innhold
/* før er kalenderen slik den var sist. Er dagen eller navnet et annet, må økta være kommet siden da: ellers kan det være to ulike økter */
const nye=(base,før)=>{const s=new Set((før||base).map(e=>String(e.id)));return e=>!s.has(String(e.id))};
function samePlace(base,D,før){
  const A=Object.entries(D.add||{}).filter(([,a])=>gid(a));if(!A.length)return 0;
  const kn=new Set(),got=new Map();
  for(const L of Object.values(D.links||{}))for(const u of [...L.items.map(x=>x.u),...(L.x||[])])kn.add(u);
  let F=base.filter(e=>gid(e)&&!kn.has(eRef(e))&&!(e.id in D.del));const ny=nye(base,før);
  /* den vi alt vet hvilken er, først: «Angre» kan ha hentet den gamle tilbake */
  const kjent=(a,e)=>MOVED.get('n'+a.uid)===e.key&&gid(a)===gid(e);
  for(const ok of [kjent,...PLACE])for(const [k,a] of A){if(!D.add[k])continue;const e=F.find(e=>(ok===kjent||ok===PLACE[0]||ny(e))&&ok(a,e));if(e){F=F.filter(x=>x!==e);got.set(a.uid,eRef(e));MOVED.set(k,e.key);delete D.add[k]}}
  if(got.size&&D.links)D.links=Object.fromEntries(Object.entries(D.links).map(([g,L])=>[g,{...L,items:L.items.map(x=>got.has(x.u)?{...x,u:got.get(x.u)}:x),x:(L.x||[]).map(u=>got.get(u)||u)}]));
  return got.size;
}
/* et annet vindu har skrevet utkastet: nye økter som ikke er i det lenger, men ligger i kalenderen med en annen uid, får sitt nye navn */
function follow(old,D,base,før){const ny=nye(base,før);for(const [k,a] of Object.entries(old.add||{}))if(!D.add[k]&&gid(a)&&!base.some(e=>e.uid===a.uid))for(const ok of PLACE){const e=base.find(e=>ny(e)&&ok(a,e));if(e){MOVED.set(k,e.key);break}}}
function rebase(base,D,før){
  const by=new Map(base.map(e=>[String(e.id),e])),r={gone:[],clash:[]};D.was=D.was||{};D.clash={};
  /* nye økter som alt ligger der: de kom fram, men svaret ble borte. Er økta endret siden, blir forskjellen en endring på den som ligger der */
  const U=new Map(base.filter(e=>e.uid).map(e=>[e.uid,e]));
  for(const [k,a] of Object.entries(D.add||{})){
    const e=U.get(a.uid);if(!e)continue;const p={};if(a.date!==e.date||(a.end||a.date)!==(e.end||e.date))Object.assign(p,{date:a.date,end:a.end||a.date});if(String(a.name||'').trim()!==String(e.name||'').trim())p.name=a.name;if(lineEnds(a.desc)!==lineEnds(e.desc))Object.assign(p,{desc:a.desc,sec:a.sec});
    for(const q of ['tags','indoor','target','carbs','type','time'])if(SAME[q](a)!==SAME[q](e))p[q]=a[q]??null;if(a.cat!==e.cat)p.cat=a.cat;if(a.avail&&a.avail!==e.avail)p.avail=a.avail;
    if(loose(a)||!isW(a)){for(const q of ['sec','dist'])if(Math.abs((a[q]||0)-(e[q]||0))>1)p[q]=a[q]||0;if(loose(a)&&a.load&&Math.round(a.load)!==Math.round(e.load||0))p.load=a.load}
    delete D.add[k];if(Object.keys(p).length)change(D,base,e.key,p)}
  /* tatt bort her mens den var på vei til intervals.icu: den tas bort der også */
  for(const u in D.bort||{}){const e=U.get(u);if(e){if(!(e.id in D.del))remove(D,e.key,base);delete D.bort[u]}else if(D.add['n'+u]||Date.now()-D.bort[u]>14*864e5)delete D.bort[u]}
  if(D.bort&&!Object.keys(D.bort).length)delete D.bort;
  r.dup=samePlace(base,D,før);
  for(const id of Object.keys(D.mod)){
    const e=by.get(id),m=D.mod[id];if(e&&!D.was[id])D.was[id]=Object.assign({_n:e.name},...Object.keys(m).map(k=>({[k]:e[k]??null})));const w=D.was[id]||{};
    if(!e){r.gone.push(m.name||w._n||w.name||'en økt');delete D.mod[id];delete D.was[id];continue}
    for(const k of Object.keys(m)){if(same(m[k],e[k]))delete m[k];else if(k!=='end'&&k in w&&!same(w[k],e[k]))(D.clash[id]=D.clash[id]||[]).push(k)}
    if(!Object.keys(m).length){delete D.mod[id];delete D.was[id];delete D.clash[id]}else if(D.clash[id])r.clash.push(e.name);
  }
  for(const id of Object.keys(D.del)){
    const e=by.get(id),w=D.was[id]||{};if(!e){delete D.del[id];delete D.was[id];continue}
    if(MARK.some(k=>k in w&&!same(w[k],e[k]))){D.clash[id]=['del'];r.clash.push(e.name)}
  }
  return r;
}
const moveTo=(e,date)=>({date,end:addDays(e.end||e.date,diffDays(date,e.date))});
const count=D=>Object.keys(D.add).length+Object.keys(D.mod).length+Object.keys(D.del).length+Object.keys(D.lib||{}).length+Object.keys(D.plans||{}).length;

/* ukesummer. acts = gjennomførte aktiviteter {date, type, sec, dist, load, ev} */
function weekSum(evs,acts,mon){
  const end=addDays(mon,6),z=()=>({swim:0,ride:0,run:0,str:0,other:0}),r={mon,plan:z(),done:z(),load:0,doneLoad:0,tag:{lett:0,moderat:0,hard:0},n:0,nDone:0,dist:z(),race:[]};
  for(const e of evs){if(e.date<mon||e.date>end)continue;if(isRace(e))r.race.push(e);if(!(isW(e)||isRace(e)))continue;const s=sportOf(e.type);r.plan[s]+=e.sec||0;r.dist[s]+=e.dist||0;r.load+=e.load||0;if(isW(e)){r.n++;if(e.done)r.nDone++;const t=evTag(e);if(t)r.tag[t]+=e.sec||0}}
  for(const a of acts||[])if(a.date>=mon&&a.date<=end){r.done[sportOf(a.type)]+=a.sec||0;r.doneLoad+=a.load||0}
  r.sec=Object.values(r.plan).reduce((a,b)=>a+b,0);r.doneSec=Object.values(r.done).reduce((a,b)=>a+b,0);
  return r;
}
/* kobler gjennomført til planlagt: først på koblingen intervals.icu har laget, så på samme dag og idrett */
function pair(evs,acts){
  const by=new Map(),left=[];for(const e of evs)e.done=null;
  for(const a of acts||[])if(a.ev)by.set(String(a.ev),a);else left.push(a);
  for(const e of evs)if(isW(e)||isRace(e)){const a=e.id&&by.get(String(e.id));if(a)e.done=a}
  for(const e of evs)if((isW(e)||isRace(e))&&!e.done){const s=sportOf(e.type),i=left.findIndex(a=>a.date===e.date&&sportOf(a.type)===s&&(s!=='other'||a.type===e.type));if(i>=0)e.done=left.splice(i,1)[0]}
  return evs;
}

/* varsler: to harde dager på rad, tung beinstyrke dagen før intervaller eller like før en konkurranse, og for stort hopp i ukebelastning.
   Tung beinstyrke er fire sett eller mer for beina, eller én øvelse til utmattelse. Merket ditt går foran: «lett» er aldri tungt, og «hard» er det når økta har en beinøvelse */
const LEG=/(?:kne|front|bak)bøy|squat|markløft|deadlift|strak(?:e|t)? mark|utfall|lunge|beinpress|leg press|hip thrust|step.?ups?|oppsteg|split|lårcurl|leg curl|hamstring|kneekstensjon|leg extension|good ?morning|nordic|kassehopp|box ?jump|kettlebells(?:ving| ?wing)/i;
/* antall sett på linja. I «60x8x3» og «60 kg x 8 x 3» står vekta først og settene sist */
const nSett=l=>{const t=l.match(/(\d+(?:[.,]\d+)?)\s*(kg)?\s*[x×*]\s*\d+\s*[x×*]\s*(\d{1,2})(?!\d|\s*kg)/i);if(t&&(t[2]||parseFloat(t[1])>12))return +t[3];const m=l.match(/(\d+)\s*(?:[x×*]|sett)/i);return m&&+m[1]<=12?+m[1]:3};
const heavyLegs=e=>{if(sportOf(e.type)!=='str')return false;const t=evTag(e),A=String(e.desc||'').split('\n').filter(l=>/\d\s*(?:[x×*]\s*(?:\d|maks)|sett)/i.test(l)),L=A.filter(l=>LEG.test(l));if(t==='lett')return false;if(t==='hard')return !A.length||L.length>0;
  return L.reduce((a,l)=>a+nSett(l),0)>=4||L.some(l=>/utmatt/i.test(l))};
const isHard=e=>isW(e)&&sportOf(e.type)!=='str'&&evTag(e)==='hard'||isRace(e);
function warnings(evs,from,to,acts){
  const by={},o=[];for(const e of evs)if(isW(e)||isRace(e))(by[e.date]=by[e.date]||[]).push(e);
  for(let d=from;d<=to;d=addDays(d,1)){
    const A=by[d]||[],B=by[addDays(d,1)]||[],h=A.find(isHard),h2=B.find(isHard),legs=A.find(heavyLegs);
    if(h&&h2)o.push({date:addDays(d,1),k:'hard',keys:[h.key,h2.key],t:isRace(h2)?'Hard økt dagen før konkurranse':isRace(h)?'Hard økt dagen etter konkurranse':'To harde dager på rad'});
    const mid=e=>isW(e)&&/ride|run/.test(sportOf(e.type))&&/^(moderat|hard)$/.test(evTag(e)||''),L=(t,...k)=>o.push({date:d,k:'legs',keys:[legs.key,...k],t});
    if(legs){const l2=B.find(heavyLegs);if(B.some(isRace))L('Tung beinstyrke dagen før konkurranse');else if((by[addDays(d,2)]||[]).some(isRace))L('Tung beinstyrke to dager før konkurranse');else if(B.some(mid))L('Tung beinstyrke dagen før '+(B.some(e=>mid(e)&&isHard(e))?'en hard økt':'intervaller'));else if(l2)L('Tung beinstyrke to dager på rad',l2.key)}
  }
  for(let m=monday(from);m<=to;m=addDays(m,7)){
    const now=weekSum(evs,[],m),past=[1,2,3].map(i=>{const x=weekSum(evs,acts,addDays(m,-7*i));return Math.max(x.load,x.doneLoad)}).filter(v=>v>0);
    if(past.length<2||now.load<100)continue;const avg=past.reduce((a,b)=>a+b,0)/past.length,max=Math.max(...past);
    /* en lett uke trekker snittet ned. Derfor må uka også ligge klart over den tyngste av de tre, ellers varsles hver uke etter en hvileuke */
    if(now.load>avg*1.3&&now.load>max*1.2)o.push({date:m,k:'load',week:true,t:'Belastningen øker '+Math.round((now.load/max-1)*100)+' % fra de siste ukene'});
  }
  return o;
}

/* hviledag: dagens økter og de som følger, flyttes én dag fram til første dag uten økt. Går det ikke opp innen sju dager, faller den letteste ut.
   Gir forslag som vises før de brukes: {moves:[{key,from,to}], drops:[{key}]} */
const stay=e=>e.lock||isRace(e)||!isW(e)||!!e.done;
function restDay(evs,date,max=7){
  const on=d=>evs.filter(e=>e.date===d&&!stay(e)),stop=d=>evs.some(e=>(isRace(e)||isOff(e))&&e.date<=d&&(e.end||e.date)>=d),r={moves:[],drops:[]};
  if(!on(date).length)return r;
  let n=0;while(n<max&&on(addDays(date,n)).length&&!stop(addDays(date,n+1)))n++;
  const free=!on(addDays(date,n)).length;
  if(free){for(let i=n-1;i>=0;i--)for(const e of on(addDays(date,i)))r.moves.push({key:e.key,from:e.date,to:addDays(e.date,1)});return r}
  /* ingen ledig dag: øktene fram til den letteste skyves, og den letteste dagen faller ut */
  const days=[];for(let i=0;i<=n;i++)days.push(addDays(date,i));
  const w=d=>on(d).reduce((a,e)=>a+(TAGS.indexOf(evTag(e)||'lett')+1)*1e4+(e.load||e.sec/60),0),low=days.reduce((a,d)=>w(d)<w(a)?d:a,days[0]);
  for(const e of on(low))r.drops.push({key:e.key,from:e.date});
  for(const d of days)if(d<low)for(const e of on(d))r.moves.push({key:e.key,from:d,to:addDays(d,1)});
  return r;
}
/* ferie, syk eller skade fra–til. mode 'drop' tar bort øktene. 'push' skyver øktene fram: hver økt du går glipp av, tas neste gang ukedagen kommer,
   og øktene etter den på samme ukedag følger med. Da beholder langturen helga si, og en hel uke borte skyver alt en uke.
   Konkurranser flyttes aldri. De siste 14 dagene før en konkurranse, og nedtrappingen når den er merket, står urørt: det som ikke får plass før, tas ut */
function timeOff(evs,from,to,mode){
  const n=diffDays(to,from)+1,r={moves:[],drops:[],late:[],zone:null};
  const race=evs.filter(e=>isRace(e)&&e.date>=from).map(e=>e.date).sort()[0]||null;
  if(race){const tp=evs.filter(e=>e.cat==='NOTE'&&/nedtrapp|taper/i.test(e.name||'')&&e.date<=race&&(e.end||e.date)>=addDays(race,-7)).map(e=>e.date).sort()[0],z=addDays(race,-14);r.zone=tp&&tp<z?tp:z}
  const k=[0,0,0,0,0,0,0];for(let i=0;i<n;i++)k[(wday(from)+i)%7]++;
  for(const e of evs){
    if(stay(e)||e.date<from)continue;
    if(mode==='push'){
      if(race&&e.date>=race)continue;
      if(r.zone&&e.date>=r.zone){if(e.date<=to)r.drops.push({key:e.key,from:e.date});continue}
      const w=k[wday(e.date)];if(!w)continue;const t=addDays(e.date,7*w);
      if(r.zone&&t>=r.zone)r.drops.push({key:e.key,from:e.date});else r.moves.push({key:e.key,from:e.date,to:t});
    }
    else if(mode==='drop'&&e.date<=to)r.drops.push({key:e.key,from:e.date});
  }
  return r;
}

/* ---------- planer ----------
   {id, name, note, weeks, blocks:[{name, kind, from, to}], items:[{day (0 = mandag i uke 1), …som en oppføring}], race} */
const GOAL={
  sprint:{n:'Triatlon, sprint',sp:'tri',taper:1,long:{ride:120,run:75},legs:[['swim',750],['ride',20000],['run',5000]]},
  oly:{n:'Triatlon, olympisk',sp:'tri',taper:2,long:{ride:180,run:100},legs:[['swim',1500],['ride',40000],['run',10000]]},
  half:{n:'Triatlon, halv (70.3)',sp:'tri',taper:2,long:{ride:240,run:120},legs:[['swim',1900],['ride',90000],['run',21097]]},
  full:{n:'Triatlon, full',sp:'tri',taper:3,long:{ride:360,run:150},legs:[['swim',3800],['ride',180000],['run',42195]]},
  r5:{n:'Løp, 5 km',sp:'run',taper:1,long:{run:75},legs:[['run',5000]]},
  r10:{n:'Løp, 10 km',sp:'run',taper:1,long:{run:90},legs:[['run',10000]]},
  r21:{n:'Halvmaraton',sp:'run',taper:2,long:{run:120},legs:[['run',21097]]},
  r42:{n:'Maraton',sp:'run',taper:3,long:{run:150},legs:[['run',42195]]},
  ride:{n:'Sykkelritt',sp:'ride',taper:1,long:{ride:240},legs:[['ride',100000]]},
  swim:{n:'Svømming',sp:'swim',taper:1,long:{},legs:[['swim',3000]]},
  none:{n:'Uten konkurranse',sp:'tri',taper:0,long:{ride:180,run:100},legs:[]}
};
/* vanlig uke: per dag en liste med [idrett, slag]. Slagene er lett, hard og lang */
const WEEK={
  tri:[[['swim','lett']],[['ride','hard']],[['run','lett'],['str','lett']],[['swim','hard']],[],[['ride','lang']],[['run','lang']]],
  run:[[],[['run','hard']],[['run','lett']],[['run','hard'],['str','lett']],[],[['run','lett']],[['run','lang']]],      // styrke etter den harde økta, dagen før fridagen: aldri tung beinstyrke dagen før intervaller
  ride:[[],[['ride','hard']],[['ride','lett']],[['ride','hard'],['str','lett']],[],[['ride','lang']],[['ride','lett']]],
  swim:[[['swim','lett']],[],[['swim','hard'],['str','lett']],[['swim','lett']],[['swim','hard']],[],[['swim','lang']]]
};
const PROG={
  ride:{base:[[3,480,120,3],[3,600,120,3],[4,480,120,3],[4,600,120,3],[3,720,150,3],[4,720,150,3],[3,900,180,3],[3,1080,180,3]],build:[[5,240,180,4],[5,300,180,4],[6,240,150,4],[6,300,180,4],[5,360,180,4],[4,480,180,4],[7,300,180,4]],taper:[[4,180,180,4],[3,180,180,4]]},
  run:{base:[[6,240,60,3],[5,360,60,3],[6,360,60,3],[4,480,90,3],[5,480,90,3],[3,600,120,3],[4,600,120,3],[3,720,120,3]],build:[[6,180,120,4],[5,240,150,4],[6,240,150,4],[8,180,120,4],[5,300,180,4],[6,300,180,4],[7,240,150,4]],taper:[[4,120,120,4],[5,60,60,4]]},
  swim:{base:[[8,100,20,3],[10,100,20,3],[5,200,30,3],[12,100,20,3],[6,200,30,3],[15,100,20,3],[4,300,30,3],[7,200,30,3]],build:[[8,100,30,4],[10,100,30,4],[16,50,30,5],[12,100,30,4],[6,200,45,4],[20,50,30,5],[14,100,30,4]],taper:[[4,100,30,4],[6,50,30,4]]}
};
const EASE={lett:1,hard:1.15,lang:1.9},SHARE={ride:1.35,run:1,swim:.8};
/* økta i en plan: idrett, slag, periode, nummer i rekken og minutter */
function planned(sport,role,ph,k,min,cfg,easy){
  const f=mk(sport,cfg),sec=round(min*60,300);
  if(role==='hard'){
    const L=PROG[sport][ph],p=[...L[Math.min(k,L.length-1)]];if(easy)p[0]=Math.max(2,Math.round(p[0]*.6));
    if(sport==='swim'){const main=p[0]*p[1],tot=Math.max(main+600,round(min/60*2400,100)),ex=tot-main;
      return [f.swim(clamp(round(ex*.45,50),200,600),1,{kind:'w'}),f.laps(4,50,15,2),f.laps(...p),f.swim(clamp(round(ex*.3,50),100,400),1,{kind:'c'})]}
    while(p[0]>2&&p[0]*(p[1]+p[2])+1200>Math.max(sec,2400))p[0]--;               // få timer i uka: færre drag, ikke lengre økt
    const core=p[0]*(p[1]+p[2]),left=Math.max(1200,sec-core),cool=clamp(round(left*.35,300),300,900);let warm=round(left-cool,300);const o=[];
    if(warm>1500){o.push(f.warm(900),f.even(warm-900,2))}else o.push(f.warm(Math.max(600,warm)));
    return [...o,f.rep(...p),f.cool(cool)];
  }
  if(sport==='swim'){const tot=Math.max(800,round(min/60*2400,100)),n=Math.max(2,Math.round((tot-500)/(role==='lang'?400:200)));return [f.swim(300,1,{kind:'w'}),f.laps(n,role==='lang'?400:200,20,2),f.swim(200,1,{kind:'c'})]}
  const S=Math.max(1200,sec);
  if(sport==='run'&&role==='lett'&&(ph==='build'||ph==='taper')&&S>=2100)return [f.even(S-780,1),f.rep(6,20,60,5),f.cool(300)];   // stigningsløp holder farten ved like
  return [f.even(S,sport==='run'?1:2)];                                          // løp: rolige turer og langturer i I1, sykkel i I2
}
/* o: {goal, start (mandag), race (dato) eller weeks, h0, h1 (timer per uke nå og på det meste), week (vanlig uke), keep (uka er satt sammen av deg: ingen økter tas ut), str (styrkemaler), th, cfg, brick, carbs} */
function buildPlan(o){
  const G=GOAL[o.goal]||GOAL.none,N=o.race?Math.floor(diffDays(monday(o.race),o.start)/7)+1:o.weeks;
  if(!(N>=1))return null;
  /* nedtrappingen er de siste dagene til og med konkurransen, så den er like lang uansett ukedag: sju dager per uke målet trenger.
     Er det kortere igjen enn det, er alt nedtrapping. Ukene som ligger helt inne i den, heter nedtrapping. Uka den starter midt i, hører til perioden før */
  const R=o.race?diffDays(o.race,o.start):null,tDays=R!=null?7*G.taper:0,T0=tDays?Math.max(0,R-tDays+1):null,taper=T0!=null?N-Math.ceil(T0/7):0;
  const build=Math.min(8,Math.max(0,Math.round((N-taper)*.45))),base=N-taper-build;
  const blocks=[];let w=1;const blk=(name,kind,n)=>{if(n>0){blocks.push({name,kind,from:w,to:w+n-1});w+=n}};
  blk('Grunntrening','base',base);blk('Bygging','build',build);blk('Nedtrapping','taper',taper);
  const items=[],weeks=[],wk=o.week||WEEK[G.sp],cnt={},grow=base+build,h0=+o.h0||5,h1=Math.max(h0,+o.h1||h0);
  const tf=near=>G.taper===1?.5:[.45,.6,.75][Math.min(Math.floor((near-1)/7),2)];      // sju dager igjen: under halvparten. Lange nedtrappinger går gradvis
  const cap=x=>x.role==='lang'?(G.long[x.sport]||(x.sport==='swim'?75:180)):x.role==='hard'?(x.sport==='swim'?70:90):x.sport==='ride'?120:x.sport==='run'?70:60;
  const need=x=>x.sport==='swim'?(x.role==='lett'?25:30):x.role==='lett'?30:x.role==='hard'?40:45;
  let peak=h0,cut=0,full=0,was='';                       // full = timene i den siste fulle uka, was = perioden den lå i
  for(let n=1;n<=N;n++){
    const b=blocks.find(x=>n>=x.from&&n<=x.to),ph=b.kind,easy=ph!=='taper'&&n>2&&(grow-n)%4===3;   // tre uker opp, én lett. Telles bakfra, så uka før nedtrappingen er en full uke
    /* timene går jevnt opp mot toppen, men aldri mer enn ti prosent fra den siste fulle uka, og ikke noe når en ny periode begynner: da blir øktene hardere. Nedtrappingen regnes fra det planen faktisk kom opp i */
    const top=ph==='taper'?peak:Math.min(grow>1?h0+(h1-h0)*(n-1)/(grow-1):h0,!full?h0:ph!==was?full:full*1.1);if(ph!=='taper'&&!easy){full=top;was=ph;peak=Math.max(peak,top)}
    weeks.push({n,ph,easy,hours:top*(ph==='taper'?tf(Math.max(1,R-(n-1)*7)):easy?.62:1)});
    const L=[];wk.forEach((day,d)=>day.forEach(([sport,role],i)=>{const dn=(n-1)*7+d,near=R!=null?R-dn:99;L.push({d,dn,sport,role,i,near,tp:near<tDays,w:sport==='str'?0:EASE[role]*SHARE[sport]})}));
    const T=o.str||[],strMin=T.length?T.reduce((a,t)=>a+(t.sec||2700),0)/T.length/60:ph==='base'?45:30,nStr=L.filter(x=>x.sport==='str').length,rest=Math.max(1,top*60-nStr*strMin);
    /* en full uke fordeles først. Er det for få timer til alle øktene, tas de rolige ut før langturen og intervallene krympes */
    let use=L.filter(x=>x.w);
    const share=()=>{let r=rest,open=use.slice();for(const x of use)x.min=0;
      for(let t=0;t<6&&open.length;t++){const W=open.reduce((a,x)=>a+x.w,0),over=open.filter(x=>r*x.w/W>cap(x));
        if(!over.length){for(const x of open)x.min=r*x.w/W;return}for(const x of over){x.min=cap(x);r-=x.min}open=open.filter(x=>!over.includes(x))}};
    for(;;){share();const soft=use.filter(x=>x.role==='lett');if(o.keep||use.length<=2||!soft.length||!use.some(x=>x.min<need(x)))break;
      const out=soft.reduce((a,x)=>x.min<=a.min?x:a);out.cut=true;use=use.filter(x=>x!==out)}
    if(L.some(x=>x.cut))cut++;
    const hn={};
    for(const x of L){
      if(x.cut||x.near<=0)continue;                                                  // tatt ut, eller på og etter konkurransedagen
      const day=x.dn;if(x.near===1&&G.sp!=='swim'&&x.role!=='lett')continue;
      if(x.sport==='str'){if(x.tp&&x.near<10)continue;                               // lett uke og nedtrapping: færre sett. Siste styrkeøkt er minst ti dager før konkurransen, eller uka før en kort nedtrapping
        const t=T.length?T[(cnt.str=(cnt.str||0)+1,cnt.str-1)%T.length]:null,li=easy||x.tp;items.push({day,cat:'WORKOUT',type:'WeightTraining',name:t?t.name:'Styrke',desc:t?li?strEasy(t.desc):t.desc:'',sec:round((t&&t.sec?t.sec:strMin*60)*(li?.7:1),300),tags:t&&t.tags?[...t.tags]:[],seq:x.i});continue}
      /* hver økt ganges med sin egen faktor: lett uke, eller hvor mange dager det er igjen til konkurransen */
      const p2=x.tp?'taper':ph;let role=x.role,list=p2,k=0,min=x.min*(x.tp?tf(x.near):easy?.62:1);
      if(role==='hard'){
        const no=hn[x.sport]=(hn[x.sport]||0)+1,step=key=>easy?Math.max(0,(cnt[key]||1)-1):(cnt[key]=(cnt[key]||0)+1)-1;
        if(no===1)k=step(x.sport+p2);                                               // intervallene går ett steg fram i uka
        else if(p2==='taper')role='lett';                                           // én hard økt i uka er nok når det trappes ned
        else{const c=step(x.sport+'B'),n8=PROG[x.sport].base.length;list='base';k=ph==='base'?(c+4)%n8:4+c%(n8-4)}   // ukas andre harde økt er terskeldrag, så de to ikke blir like
      }
      if(x.tp&&x.near<=7&&role==='lang'){role='lett';min=Math.min(min,cap({...x,role:'lett'}))}   // siste uka: ingen langtur
      if(x.near<=3){role='lett';min=Math.min(min,30)}
      min=Math.max(x.sport==='swim'?25:20,min);
      const it=planned(x.sport,role,role==='hard'?list:p2,k,min,o.cfg,easy);
      const e=session(it,x.sport,o,{day,seq:x.i,...(role==='lang'&&x.sport==='ride'&&min>=90?{carbs:min>=150?60:45}:{})});
      if(role==='lang')e.name=e.name.replace(/^Rolig/,'Langtur');
      items.push(e);
      if(o.brick&&G.sp==='tri'&&ph==='build'&&!easy&&!x.tp&&x.sport==='ride'&&x.role==='lang'){
        const a=items[items.length-1];a.tags=[...a.tags,'brick'];
        const r=session([mk('run',o.cfg).even(clamp(round(min*.12,5),15,40)*60,2)],'run',o,{day,seq:x.i+.5});r.name='Brick: løp '+hm(r.sec);r.tags=[...r.tags,'brick'];items.push(r);
      }
    }
  }
  if(blocks.length>1)for(const b of blocks){
    let from=(b.from-1)*7,to=b.to*7-1;if(T0!=null){if(b.kind==='taper'){from=T0;to=R}else to=Math.min(to,T0-1)}
    if(to>=from)items.push({day:from,days:to-from+1,cat:'NOTE',type:'',name:b.name,desc:'',sec:0,tags:[],seq:-1})}
  items.sort((a,b)=>a.day-b.day||(a.seq||0)-(b.seq||0));
  return {id:'p'+(o.id||'1'),name:o.name||G.n,note:'',weeks:N,blocks,items,hours:weeks,peak,slow:h1-peak>.01,cut,race:o.race?{goal:o.goal,day:diffDays(o.race,o.start)}:null};
}
/* rader → oppføring med navn, tekst, tid, distanse, belastning og merke */
function session(items,sport,o={},x={}){
  const M=measure(items,sport,o.th,o.cfg),css=o.th&&o.th.swim&&o.th.swim.s?100/o.th.swim.s:0,t=steps(items).map(s=>s.t&&s.t.m).filter(Boolean),m=MAIN[sport]&&t.length?t.reduce((a,b)=>t.filter(q=>q===a).length>=t.filter(q=>q===b).length?a:b):null;
  return {cat:'WORKOUT',type:x.type||SPORT[sport].type,name:autoName(items,sport,o.th,o.cfg),desc:write({pool:sport==='swim'?o.pool||25:null,note:o.note||'',items},{sport,css}),
    sec:M.sec,dist:sport==='ride'?0:M.m,load:M.load,tags:[tagOf(M.z)],target:m==='h'?'HR':m==='s'?'PACE':m==='p'?'POWER':'AUTO',...x};
}
/* en plan fra intervals.icu. Notatene der har typen NOTE. De er ikke økter */
const isNote=c=>/^note$/i.test(c.type||''),dayKids=f=>(f.children||[]).filter(c=>c.day!=null&&c.day>=0).sort((a,b)=>a.day-b.day);
function planFromIcu(f){
  const items=dayKids(f).map((c,seq)=>{const n=isNote(c)||!c.type&&!c.workout_doc;return {day:c.day,cat:n?'NOTE':'WORKOUT',type:n?'':c.type||'',name:c.name||'',desc:c.description||'',sec:c.moving_time||0,dist:c.distance||0,load:c.icu_training_load??null,tags:c.tags||[],indoor:!!c.indoor,target:c.target||'AUTO',carbs:c.carbs_per_hour||null,color:c.color||null,days:c.days||1,week:!!c.for_week,time:c.time||null,seq}});
  const w=Math.max(1,f.duration_weeks||0,...items.map(x=>Math.floor(x.day/7)+1));
  return {id:'k'+f.id,name:f.name||'Plan',note:f.description||'',weeks:w,blocks:[],items,race:null,src:f.id};
}
/* planen lagt ut fra en mandag, og tilbake igjen */
const placePlan=(p,start,uid)=>p.items.map(({day,days,...x})=>{const date=addDays(start,day),u=uid();return {...x,key:'n'+u,uid:u,date,end:addDays(date,Math.max(1,days||1)-1),time:x.time?(x.time+':00').slice(0,8):'00:00:00',tags:x.tags||[],desc:x.desc||'',grp:p.name}});
const toPlan=(evs,start,p)=>{const items=evs.map(({key,id,uid,date,end,time,grp,isNew,mod,done,doc,upd,err,lock,...x})=>({...x,day:diffDays(date,start),days:diffDays(end||date,date)+1,...(time&&time!=='00:00:00'?{time:time.slice(0,5)}:{})})).sort((a,b)=>a.day-b.day||(a.seq||0)-(b.seq||0));
  return {...p,items,weeks:Math.max(p.weeks||1,...items.map(x=>Math.floor((x.day+(x.cat==='NOTE'?0:x.days-1))/7)+1))}};
/* din egen plan på intervals.icu endres på stedet. Den legges ut fra en mandag med numrene øktene har der, og endringene ligger i et lag over, som i kalenderen.
   Et utkast er {on: planens nummer, was: {name, weeks} slik de er der, name, note, weeks, base, D} */
const planBase=(f,start)=>{const L=dayKids(f);return placePlan(planFromIcu(f),start,()=>null).map(({grp,...e},i)=>({...e,id:L[i].id,key:'e'+L[i].id}))};
const planWeeks=(evs,start)=>evs.reduce((m,x)=>Math.max(m,Math.floor(diffDays(isW(x)?x.end:x.date,start)/7)+1),1);
const planN=p=>count(p.D)+(p.name!==p.was.name)+(p.weeks!==p.was.weeks);
/* planen er hentet på nytt. En ny økt som alt er kommet fram, for eksempel før et brudd, sendes ikke en gang til. Gir det samme som rebase */
function rebasePlan(p,f,start){
  const base=planBase(f,start),old=new Set(p.base.map(e=>e.id)),k=e=>[e.date,wName(e),(e.desc||'').trim()].join('|'),came=base.filter(e=>!old.has(e.id)).map(k),now={name:f.name||'Plan',weeks:planFromIcu(f).weeks};
  for(const a in p.D.add){const i=came.indexOf(k(p.D.add[a]));if(i>=0){came.splice(i,1);delete p.D.add[a]}}
  const r=rebase(base,p.D);if(p.name===p.was.name)p.name=now.name;if(p.weeks===p.was.weeks)p.weeks=now.weeks;
  p.weeks=Math.max(p.weeks,planWeeks(view(base,p.D),start));p.was=now;p.base=base;return r;
}
/* perioder i planen eller kalenderen: notater over minst en uke */
const blocksOf=evs=>evs.filter(e=>e.cat==='NOTE'&&!e.week&&!e.cal&&diffDays(e.end||e.date,e.date)>=6).map(e=>({name:e.name,from:e.date,to:e.end,key:e.key}));
const wName=x=>x.name||(x.cat==='NOTE'?'Notat':'Økt');
const toWorkout=(x,folder)=>{const b={folder_id:folder,name:wName(x),description:x.desc||'',type:x.type||'Workout'};if(x.day!=null)b.day=x.day;if(x.sec)b.moving_time=x.sec;if(x.dist)b.distance=x.dist;if(x.tags&&x.tags.length)b.tags=x.tags;if(x.indoor)b.indoor=true;if(x.target&&x.target!=='AUTO')b.target=x.target;if(x.carbs)b.carbs_per_hour=x.carbs;if(x.days>1)b.days=x.days;if(x.time)b.time=x.time;if(x.color)b.color=x.color;if(x.week)b.for_week=true;if(x.load&&loose({...x,cat:x.cat||'WORKOUT'}))b.icu_training_load=Math.round(x.load);if(x.cat==='NOTE'){b.type='NOTE';delete b.moving_time}return b};
/* det som er endret på en økt i en plan. o = økta slik den ligger der, only = feltene som er endret */
function workoutMod(o,only,start){
  const e={...o,...only},b={},n=x=>diffDays(x.end||x.date,x.date)+1;
  for(const k of ['type','name','desc','sec','dist','tags','indoor','target','carbs'])if(k in only)b[FIELD[k]]=toApi(k,only[k]);
  if('date' in only)b.day=diffDays(e.date,start);if(('date' in only||'end' in only)&&n(e)!==n(o))b.days=n(e);if('load' in only&&e.load&&loose(e))b.icu_training_load=Math.round(e.load);
  return b;
}

/* ---------- konkurranse og ernæring ----------
   etapper: {sport, m, goal: sekunder per 100 m (svøm) eller per km (løp), eller km/t (sykkel)}, bytter: t1 og t2 i sekunder.
   Karbohydrat: 30–60 g i timen på konkurranser over 90 minutter, og opp mot 90 g når de varer over to og en halv time (da en blanding av
   glukose og fruktose). Væske: 0,5–1 liter i timen etter temperatur. */
const legSec=l=>l.sport==='ride'?l.m/1000/l.goal*3600:l.sport==='swim'?l.m/100*l.goal:l.m/1000*l.goal;
function race(r){
  const o=[];let t=0;
  r.legs.forEach((l,i)=>{const sec=Math.round(legSec(l));o.push({k:'leg',sport:l.sport,m:l.m,goal:l.goal,at:t,sec});t+=sec;
    if(i<r.legs.length-1){const s=Math.max(0,Math.round((r.t||[])[i]||0));o.push({k:'t',n:'T'+(i+1),at:t,sec:s});t+=s}});
  return {rows:o,sec:t};
}
const carbAim=h=>h<.75?0:h<1.25?30:h<2.5?60:80;
/* inntak: jevnt fordelt på sykkel og løp (ikke i svømmingen). prod: {gel, bar, drink} = gram per enhet, drink per flaske på ml */
function fuel(r,f){
  const R=race(r),eat=R.rows.filter(x=>x.k==='leg'&&x.sport!=='swim'),H=eat.reduce((a,x)=>a+x.sec,0)/3600,rows=[];
  const total=Math.round(f.carbs*H),ml=Math.round(f.fluid*1000*H/50)*50;
  for(const x of eat){
    const h=x.sec/3600,g=f.carbs*h,v=f.fluid*1000*h,bike=x.sport==='ride';
    const bottles=bike&&f.bottle>0?Math.max(0,Math.round(v/f.bottle)):0,fromDrink=bottles*(f.drink||0),gels=f.gel>0?Math.min(60,Math.max(0,Math.round((g-fromDrink)/f.gel))):0,every=gels?x.sec/gels:0,at=[];
    for(let i=0;i<gels;i++)at.push(Math.round((x.at+every*(i+.5))/60)*60);
    rows.push({sport:x.sport,sec:x.sec,g:Math.round(g),ml:Math.round(v/50)*50,bottles,gels,at,got:fromDrink+gels*f.gel});
  }
  return {total,ml,rows,h:H,got:rows.reduce((a,x)=>a+x.got,0)};
}
const LEGN={swim:'Svøm',ride:'Sykkel',run:'Løp'};
const goalTxt=l=>l.sport==='ride'?nf(l.goal,1)+' km/t':mmss(l.goal)+(l.sport==='swim'?' per 100 m':' per km');
/* planen for dagen som tekst i beskrivelsen. raceRead leser den samme teksten tilbake, så det bare finnes ett sted å se */
function raceText(r,f,note){
  const R=race(r),L=[];if(note)L.push(note.trim(),'');
  L.push('Konkurranseplan · '+mmss(R.sec));
  const km=m=>m>=1000&&m%10?nf(m/1000,3)+' km':kmTxt(m);                // 21 097 m skal ikke bli 21,1 km når planen leses tilbake
  R.rows.forEach(x=>L.push(x.k==='t'?x.n+' · '+mmss(x.sec):LEGN[x.sport]+' '+km(x.m)+' · '+goalTxt(x)+' · '+mmss(x.sec)));
  if(f){const F=fuel(r,f);L.push('','Ernæring · '+f.carbs+' g karbohydrat og '+nf(f.fluid,2)+' l væske i timen');
    L.push('Produkter · gel '+f.gel+' g, flaske '+f.bottle+' ml med '+f.drink+' g');
    for(const x of F.rows)L.push(LEGN[x.sport]+': '+[x.bottles?x.bottles+(x.bottles===1?' flaske':' flasker'):'',x.gels?x.gels+(x.gels===1?' gel':' gels')+' ved '+x.at.map(mmss).join(', ').replace(/, ([^,]+)$/,' og $1')+' fra start':'',x.sport==='run'&&x.ml?'drikke på stasjonene, ca. '+nf(x.ml/1000,1)+' l':''].filter(Boolean).join(', '))}
  return L.join('\n');
}
function raceRead(txt){
  const L=String(txt||'').split('\n'),i=L.findIndex(l=>/^Konkurranseplan · /.test(l));if(i<0)return null;
  const r={legs:[],t:[]},own=[];let f=null,j=i+1;const S={Svøm:'swim',Sykkel:'ride',Løp:'run'},mt=t=>{const m=t.replace(/\u00a0/g,'').match(/^([\d,]+) (km|m)$/);return m?Math.round(+m[1].replace(',','.')*(m[2]==='km'?1000:1)):0};
  for(;j<L.length&&L[j].trim();j++){let m;
    if(m=L[j].match(/^T\d · ([\d:]+)$/))r.t.push(readDur(m[1])||0);
    else if(m=L[j].match(/^(Svøm|Sykkel|Løp) (.+?) · (.+?) · ([\d:]+)$/)){const sp=S[m[1]],g=m[3];r.legs.push({sport:sp,m:mt(m[2]),goal:sp==='ride'?+g.replace(' km/t','').replace(',','.'):readDur(g.split(' ')[0])||0})}else own.push(L[j])}      // en linje Tråkk ikke kjenner igjen, er din egen: den følger med som notat
  for(;j<L.length;j++){let m;
    if(m=L[j].match(/^Ernæring · (\d+) g karbohydrat og ([\d,]+) l/))f={carbs:+m[1],fluid:+m[2].replace(',','.'),gel:25,bottle:500,drink:30};
    else if(f&&(m=L[j].match(/^Produkter · gel (\d+) g, flaske (\d+) ml med (\d+) g/)))Object.assign(f,{gel:+m[1],bottle:+m[2],drink:+m[3]});
    else if(f&&/^(Svøm|Sykkel|Løp): .*(flaske|gel|drikke på stasjonene)/.test(L[j]));          // linjene Tråkk selv skriver om gel og flasker
    else if(L[j].trim())own.push(L[j])}
  /* det du har skrevet selv, over eller under planen, er notatet */
  return r.legs.length?{r,f,note:[L.slice(0,i).join('\n').trim(),own.join('\n').trim()].filter(Boolean).join('\n\n')}:null;
}
/* CSS fra to tester: 400 og 200 meter alt du har */
const cssOf=(t400,t200)=>t200>0&&t400>2*t200?(t400-t200)/2:null;       // 400 m går saktere per 100 enn 200 m. Ellers er tidene byttet om eller feil

/* ---------- se over og kontroller ---------- */
const NAMES={date:'Dato',end:'Siste dag',time:'Klokkeslett',name:'Navn',desc:'Innhold',sec:'Varighet',dist:'Distanse',tags:'Merke',type:'Type',indoor:'Inne',target:'Mål',carbs:'Karbohydrat i timen',avail:'Trening',cat:'Slag',color:'Farge'};
/* ---------- planer som ligger i kalenderen ----------
   Alt som legges inn fra én plan, har samme merke i uid, så planen kan tas ut samlet, også fra en annen enhet. Planer lagt inn på intervals.icu har «plan_applied» */
const gid=e=>{const m=/^trakk-([0-9a-z]{8})-/.exec(e.uid||'');return m?m[1]:''};
/* planen økter uten merke kommer fra: samme navn og idrett på de samme dagene. P = [{name, items}] */
function planMatch(E,P){
  const by=new Map();let best=null;for(const e of E)if(isW(e)&&!e.cal){const k=e.type+'|'+e.name;if(!by.has(k))by.set(k,new Set());by.get(k).add(e.date)}
  for(const p of P){
    const W=p.items.filter(isW),n=new Map();
    for(const x of W)for(const d of by.get(x.type+'|'+x.name)||[]){const s=addDays(d,-x.day);if(wday(s)===0)n.set(s,(n.get(s)||0)+1)}
    for(const [start,c] of n)if(c>=4&&c>=W.length*.6&&(!best||c>best.n))best={p,start,n:c};
  }
  return best;
}
/* ---------- pågående planer ----------
   En plan som ligger i kalenderen, huskes slik den ble lagt inn: L = {name, note, start, weeks, to (uker som er lagt inn, 0 = alle), race, items, x}.
   En økt i items som ligger i kalenderen, har u (merket den har der) og t (lett, moderat eller hard, når Tråkk satte det selv). q betyr at den var ulik i kalenderen
   da planen ble kjent igjen på en ny enhet, så vi ikke vet hvem som endret den. x er økter du har lagt til i kalenderen selv og tatt med i planen */
const eRef=e=>e.uid||'i'+e.id,eEnd=e=>e.end||e.date,evItem=e=>({...e,days:diffDays(eEnd(e),e.date)+1});
const lineEnds=t=>String(t||'').replace(/\r/g,'').split('\n').map(l=>l.trimEnd()).join('\n').trim();
const SAME={type:x=>isW(x)?x.type||'Workout':'',name:x=>wName(x).trim(),desc:x=>lineEnds(x.desc),tags:x=>(x.tags||[]).map(t=>String(t).toLowerCase()).sort().join('|'),indoor:x=>!!x.indoor,target:x=>x.target||'AUTO',carbs:x=>x.carbs||0,
  time:x=>{const t=String(x.time||'').slice(0,5);return t==='00:00'?'':t},color:x=>x.color||'',days:x=>Math.max(1,x.days||1)};
/* det som skiller to økter. Tid, distanse og belastning regner intervals.icu ut fra stegene, så de teller bare i økter uten steg */
function itemDiff(a,b){
  const o=Object.keys(SAME).filter(k=>SAME[k](a)!==SAME[k](b)),far=(x,y,d)=>Math.abs((x||0)-(y||0))>d;
  if(isW(a)&&!o.includes('desc')&&loose(a)&&(far(a.sec,b.sec,30)||far(a.dist,b.dist,Math.max(10,(a.dist||0)*.01))||a.load&&b.load&&far(a.load,b.load,1)))o.push('desc');
  return o;
}
/* finner hvilken økt i A hver økt i B var. Først de helt like, så de som er flyttet inntil to uker, så de som er endret på samme dag eller i samme uke. free(i): økt i kan ha blitt flyttet */
function pairItems(A,B,free){
  const m=B.map(()=>-1),used=new Set(),str=x=>x.cat+JSON.stringify(Object.keys(SAME).map(k=>SAME[k](x)))+(isW(x)&&loose(x)?Math.round((x.sec||0)/60):''),ka=A.map(str),kb=B.map(str),wk=x=>Math.floor(x.day/7);
  const kind=(a,b)=>a.cat===b.cat&&SAME.type(a)===SAME.type(b),nm=(a,b)=>SAME.name(a)===SAME.name(b);
  const go=ok=>B.forEach((b,j)=>{if(m[j]>=0)return;let best=-1,d=1e9;A.forEach((a,i)=>{const q=Math.abs(a.day-b.day);if(q<d&&!used.has(i)&&ok(a,b,i,j)){d=q;best=i}});if(best>=0){m[j]=best;used.add(best)}});
  go((a,b,i,j)=>a.day===b.day&&ka[i]===kb[j]);
  go((a,b,i,j)=>Math.abs(a.day-b.day)<=14&&ka[i]===kb[j]&&free(i));
  go((a,b)=>a.day===b.day&&kind(a,b)&&nm(a,b));go((a,b)=>a.day===b.day&&kind(a,b));
  go((a,b,i)=>wk(a)===wk(b)&&kind(a,b)&&nm(a,b)&&free(i));go((a,b,i)=>wk(a)===wk(b)&&kind(a,b)&&free(i));          // både flyttet og endret i samme uke
  return m;
}
/* det som må til for at kalenderen E skal bli lik planen p. o: {start, to, today, uid(), tag(økt)}.
   add, mod og del kan gjøres rett fram. ask er det du har endret i kalenderen selv, og som bare byttes når du velger det (f er feltene det gjelder).
   Det som er gjort eller passert, røres aldri: old teller endringene det gjelder. items er planen slik den huskes når dette er gjort.
   o.g er merket planen har i kalenderen. Økter med det merket som L ikke kjenner, er lagt inn fra en annen enhet, og kobles til planen i stedet for å legges inn en gang til.
   off på en økt er dagene den ligger senere enn planen sier, fordi uka foran var skjøvet da den ble lagt inn */
function planSync(L,p,E,o){
  const C=new Map(E.map(e=>[eRef(e),e])),T=o.today,to=o.to||1e9,at=(s,x)=>addDays(s,x.day+(x.off||0)),last=(s,x)=>addDays(at(s,x),isW(x)?0:Math.max(1,x.days||1)-1),full=(x,t)=>t?{...x,tags:withTag(x.tags,t)}:x;
  const tag=x=>o.tag&&isW(x)&&!evTag(x)&&o.tag(x)||null,past=c=>!!c.done||eEnd(c)<T,free=i=>{const a=L.items[i],c=a.u&&C.get(a.u);return !a.u||(c?!past(c):last(L.start,a)>=T)};
  const W=o.start===L.start?weekOff(L,E):[];
  const kn=new Set([...L.items.map(x=>x.u),...(L.x||[])]),fri=o.g?E.filter(e=>gid(e)===o.g&&!kn.has(eRef(e))):[];
  /* en uke som er skjøvet i kalenderen etter at den ble lagt inn: øktene i den hører til dagene de ligger på nå, så en økt du flytter i planen, havner der planen viser den */
  if(W.some(Boolean))L={...L,items:L.items.map(a=>{const w=a.u&&a.off==null&&W[Math.floor(a.day/7)],c=w&&C.get(a.u);return w&&!(c&&c.date===addDays(L.start,a.day))?{...a,off:w}:a})};
  const m=pairItems(L.items,p.items,free),wo=x=>W[Math.min(Math.floor(x.day/7),W.length-1)]||0,got=new Map(),hit=(ok,alle)=>fri.length&&p.items.forEach((x,j)=>{const a=L.items[m[j]];if(a&&a.u||got.has(j))return;const d=addDays(o.start,x.day+wo(x)),i=fri.findIndex(e=>e.cat===x.cat&&SAME.type(e)===SAME.type(x)&&(alle?lik(x,e):SAME.name(e)===SAME.name(x))&&ok(e.date,d));if(i>=0)got.set(j,fri.splice(i,1)[0])});
  hit((a,b)=>a===b);hit((a,b)=>monday(a)===monday(b));hit((a,b)=>a===b,true);       // den siste: økta har fått nytt navn på den andre enheten, men samme innhold
  const r={items:[],add:[],mod:[],del:[],ask:[],old:0};
  const out=(a,id,cut)=>{
    const c=a.u&&C.get(a.u);if(!c)return;if(past(c)||c.lock){if(!cut)r.old++;return}
    const f=[...(c.date!==at(L.start,a)?['date']:[]),...itemDiff(full(a,a.t),evItem(c)).filter(k=>/^(name|desc|days)$/.test(k))],b={id,key:c.key,name:wName(c),date:c.date,w:isW(c),f};
    (a.q||f.length?r.ask:r.del).push(!isW(c)&&c.date<T?{...b,k:'mod',patch:{end:addDays(T,-1)}}:{...b,k:'del'})};           // en periode du er midt i, slutter i går
  p.items.forEach(({u,t,q,off:_,...x},j)=>{
    let a=L.items[m[j]]||null;const g0=got.get(j);if(g0){const t=evTag(x)?null:evTag(g0);a={...x,u:eRef(g0),off:wo(x),...(t?{t}:{})};if(g0.date!==at(o.start,a)||itemDiff(full(a,t),evItem(g0)).length)a.q=1}
    const off=o.start!==L.start?0:a&&a.u&&Math.floor(a.day/7)===Math.floor(x.day/7)?a.off||0:wo(x),y={...x,...(off?{off}:{})},S0=addDays(o.start,off),date=at(S0,x),gone=last(S0,x)<T,id='j'+j;r.items.push(y);
    const w=a&&a.q?{q:1}:{},add=ask=>{const t=tag(x),e={load:null,indoor:false,target:'AUTO',carbs:null,dist:0,...placePlan({name:p.name,items:[full(x,t)]},S0,o.uid)[0]};y.u=e.uid;if(t)y.t=t;(ask?r.ask:r.add).push({...w,k:'add',id,ev:e,name:wName(x),date,w:isW(x),f:['gone']})};
    if(Math.floor(x.day/7)>=to){if(a)out(a,id,true);return}
    if(a&&!a.u&&!a.q&&o.start===L.start&&a.day===x.day&&Math.floor(a.day/7)<(L.to||1e9)&&!itemDiff(a,x).length){r.old++;return}       // var passert da planen ble lagt inn, og kommer ikke tilbake fordi uka skyves
    if(!a||!a.u){if(!gone)add(a&&a.q);else if(!a)r.old++;return}
    const c=C.get(a.u),own=itemDiff(a,x),nt=evTag(x)?null:own.includes('desc')?tag(x):a.t||null,s=full(a,a.t),n=full(x,nt),ch=[...itemDiff(s,n),...(date!==at(L.start,a)?['date']:[])];
    y.u=a.u;if(nt)y.t=nt;
    if(!ch.length&&!a.q)return;
    if(!c){if(gone||!ch.length&&!a.q){if(ch.length)r.old++;return}delete y.t;add(true);return}                                      // tatt bort i kalenderen
    if(past(c)){if(!c.done&&!gone&&ch.length){delete y.t;add(false)}else if(ch.length)r.old++;return}                         // en økt som ble hoppet over, blir stående. Flyttes planen fram, kommer den på nytt
    if(gone||c.lock){r.old++;return}
    const g=evItem(c),now=[...itemDiff(n,g),...(c.date!==date?['date']:[])],F=(a.q?now:ch).filter(k=>now.includes(k));if(!F.length)return;
    const mine=itemDiff(s,g),clash=a.q?F:F.filter(k=>k==='date'?c.date!==at(L.start,a):mine.includes(k)),patch={};
    for(const k of F){
      if(k==='date')patch.date=date;else if(k==='desc')Object.assign(patch,{desc:n.desc||'',sec:n.sec||0,dist:n.dist||0,load:n.load??null});
      else if(k==='name')patch.name=wName(n);else if(k==='tags')patch.tags=n.tags||[];else if(k==='indoor')patch.indoor=!!n.indoor;else if(k==='target')patch.target=n.target||'AUTO';
      else if(k==='time')patch.time=SAME.time(n)?SAME.time(n)+':00':'00:00:00';else if(k!=='days')patch[k]=n[k]||null}
    if(F.includes('date')||F.includes('days'))patch.end=addDays(patch.date||c.date,(F.includes('days')?SAME.days(n):g.days)-1);
    (clash.length?r.ask:r.mod).push({...w,k:'mod',id,key:c.key,patch,from:c.date,name:wName(n),date:patch.date||c.date,w:isW(c),f:clash.length?clash:F});
  });
  const used=new Set(m);L.items.forEach((a,i)=>{if(!used.has(i)&&a.u)out(a,'i'+i)});
  return r;
}
/* hvor mange dager hver uke i planen ligger senere enn planen sier, når de fleste øktene i uka er skjøvet hele uker («Skyv alt»). Ukene som ikke er lagt inn ennå, kommer etter den siste som er det */
function weekOff(L,E){
  const C=new Map(E.map(e=>[eRef(e),e])),N=Array.from({length:L.weeks||0},()=>[]),o=[];
  for(const x of L.items){const c=x.u&&C.get(x.u),w=N[Math.floor(x.day/7)];if(w&&c&&isW(c))w.push(diffDays(c.date,addDays(L.start,x.day)))}
  N.forEach((l,k)=>{const n=new Map();for(const d of l)n.set(d,(n.get(d)||0)+1);const b=[...n].find(([d,c])=>d>0&&d%7===0&&c>l.length/2);o.push(b?b[0]:L.to&&k>=L.to?o[k-1]||0:0)});return o;
}
/* er planen skjøvet i kalenderen, etter sykdom for eksempel, flyttes starten like mange uker. Da havner ukene du legger til senere, rett etter de som ligger der */
function planShift(L,E,T){
  const C=new Map(E.map(e=>[eRef(e),e])),n=new Map();let all=0;for(const x of L.items){const e=x.u&&C.get(x.u);if(!e||!isW(e)||e.done||e.date<T)continue;all++;const d=diffDays(e.date,addDays(L.start,x.day+(x.off||0)));n.set(d,(n.get(d)||0)+1)}
  for(const [d,c] of n)if(d&&d%7===0&&c>=2&&c>=all*.6)return {...L,start:addDays(L.start,d)};return L;
}
/* hvilken av planene P øktene kommer fra, og når den startet. Er bare noen av ukene lagt inn, teller det hvor mye av det som ligger der, som passer */
function planOf(list,P,name){
  const W=list.filter(e=>isW(e)&&!e.cal),by=new Map();let best=null;for(const e of W){const k=SAME.type(e)+'|'+SAME.name(e);if(!by.has(k))by.set(k,new Set());by.get(k).add(e.date)}
  for(const p of P){
    const n=new Map(),same=p.name===name;for(const x of p.items)if(isW(x))for(const d of by.get(SAME.type(x)+'|'+SAME.name(x))||[]){const s=addDays(d,-x.day);if(wday(s)===0)n.set(s,(n.get(s)||0)+1)}
    for(const [start,c] of n){const v=c+(same?1e4:0);if(c>=2&&c>=W.length*(same?.3:.6)&&(!best||v>best.v))best={p,start,v}}
  }
  return best;
}
/* kobler en plan til øktene som ligger i kalenderen, når planen ble lagt inn på en annen enhet, eller før Tråkk husket det */
function planLink(p,start,list){
  const items=p.items.map(({u,t,q,off,...x})=>x),free=new Set(list.filter(e=>!isRace(e))),day=x=>addDays(start,x.day),kind=(x,e)=>e.cat===x.cat&&SAME.type(e)===SAME.type(x),nm=(x,e)=>SAME.name(e)===SAME.name(x);
  const go=ok=>{for(const x of items)if(!x.u)for(const e of free)if(kind(x,e)&&ok(x,e)){
    const t=evTag(x)?null:evTag(e);x.u=eRef(e);free.delete(e);if(t)x.t=t;if(e.date!==day(x)||itemDiff(t?{...x,tags:withTag(x.tags,t)}:x,evItem(e)).length)x.q=1;break}};
  go((x,e)=>e.date===day(x)&&nm(x,e));go((x,e)=>e.date===day(x));go((x,e)=>nm(x,e)&&monday(e.date)===monday(day(x)));
  const wk=Math.max(0,...items.filter(x=>x.u).map(x=>Math.floor(x.day/7)+1)),to=wk&&wk<p.weeks?wk:0;
  for(const x of items)if(!x.u&&Math.floor(x.day/7)<(to||1e9))x.q=1;
  return {name:p.name,note:p.note||'',start,weeks:p.weeks,to,race:p.race||null,items,x:[...free].map(eRef)};
}
/* CTL og ATL dag for dag, regnet som på intervals.icu: snitt over 42 og 7 dager der de siste dagene teller mest. seed = {d, c, a} er tallene derfra, load(dato) er belastningen den dagen */
const F42=Math.exp(-1/42),F7=Math.exp(-1/7);
function fitness(seed,load,to){let {d,c,a}=seed;const o=[];while(d<to){d=addDays(d,1);const l=load(d)||0;c=c*F42+l*(1-F42);a=a*F7+l*(1-F7);o.push({d,c,a})}return o}
/* [{id, name, list}] for alle planer i kalenderen. names = navnene denne enheten husker, own = hvilken plan en økt hører til når det ikke står i merket */
function planGroups(evs,P,names={},own=new Map()){
  const g=new Map(),o=[],mine=new Set(own.values());let left=[];
  for(const e of evs){const id=own.get(eRef(e))||gid(e)||(e.pa?'a'+e.pa:'');if(!id){left.push(e);continue}if(!g.has(id))g.set(id,[]);g.get(id).push(e)}
  for(const [id,list] of g){if(!mine.has(id)&&list.filter(isW).length<2)continue;let name=names[id]||(list.find(e=>e.grp||e.pn)||{});name=typeof name==='string'?name:name.grp||name.pn;if(!name){const m=planMatch(list,P);name=m?m.p.name:'Plan'}o.push({id,name,list})}
  for(let i=0;i<8;i++){
    const m=planMatch(left,P);if(!m)break;const has=new Set(m.p.items.map(x=>addDays(m.start,x.day)+'|'+(x.type||'')+'|'+x.name)),hit=e=>!isRace(e)&&!e.cal&&has.has(e.date+'|'+(e.type||'')+'|'+e.name);
    o.push({id:'m'+m.start+m.p.name,name:m.p.name,list:left.filter(hit)});left=left.filter(e=>!hit(e));
  }
  return o;
}

/* linjene i oversikten: {k:'add'|'mod'|'del', key, date, name, type, cat, what:[…]}. dt skriver en dato */
function review(base,D,dt=dShort){
  const o=[],by=new Map(base.map(e=>[String(e.id),e]));
  for(const k in D.add){const e=D.add[k];o.push({k:'add',key:k,date:e.date,end:e.end,name:e.name,type:e.type,cat:e.cat,grp:e.grp||'',gi:e.gi||gid(e),what:[[e.sec?hm(e.sec):'',e.dist&&sportOf(e.type)==='swim'?kmTxt(e.dist,'swim'):''].filter(Boolean).join(' · ')].filter(Boolean)})}
  for(const id in D.mod){const e=by.get(id),m=D.mod[id];if(!e)continue;const w=[];
    if(m.date)w.push('Flyttes fra '+dt(e.date)+' til '+dt(m.date));
    if('name' in m)w.push('Navn: «'+e.name+'» → «'+m.name+'»');
    if('sec' in m)w.push('Varighet: '+(e.sec?hm(e.sec):'ingen')+' → '+(m.sec?hm(m.sec):'ingen'));
    if('desc' in m)w.push('Innholdet er endret');
    if('tags' in m){const a=evTag(e),b=evTag({tags:m.tags});w.push(a!==b?'Merke: '+(a||'ingen')+' → '+(b||'ingen'):'Merkene er endret')}
    if('dist' in m){const sp=sportOf(m.type||e.type),t=v=>v?kmTxt(v,sp):'ingen';w.push('Distanse: '+t(e.dist)+' → '+t(m.dist))}
    if('load' in m)w.push('Belastning: '+(e.load?Math.round(e.load):'ingen')+' → '+(m.load?Math.round(m.load):'ingen'));
    for(const q of ['target','color'])if(q in m)w.push(NAMES[q]+' er endret');
    for(const q of ['time','type','indoor','carbs','end','avail','cat'])if(q in m&&!(q==='end'&&m.date))w.push(NAMES[q]+(q==='indoor'?': '+(m.indoor?'ja':'nei'):q==='end'?': '+dt(m.end):q==='time'?': '+(m.time.slice(0,5)==='00:00'?'ingen':m.time.slice(0,5)):' er endret'));
    o.push({k:'mod',key:'e'+id,date:m.date||e.date,name:m.name??e.name,type:m.type||e.type,cat:e.cat,grp:(D.was[id]||{})._g||'',gi:(D.was[id]||{})._gi||gid(e),what:w})}
  for(const id in D.del){const e=by.get(id);if(e)o.push({k:'del',key:'e'+id,date:e.date,name:e.name,type:e.type,cat:e.cat,grp:(D.was[id]||{})._g||'',gi:(D.was[id]||{})._gi||gid(e),what:[]})}
  for(const r of o){const id=r.key.slice(1);r.clash=r.k!=='add'&&D.clash&&D.clash[id]?'Er også endret på intervals.icu'+(r.k==='mod'?' ('+D.clash[id].map(k=>(NAMES[k]||k).toLowerCase()).join(', ')+')':'')+'. Sender du, er det dette som gjelder.':''}
  const R={del:0,mod:1,add:2};return o.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:R[a.k]-R[b.k]);
}
/* linjene som hører til en plan, samlet: {id, k, name, list}. To planer kan hete det samme, så merket til planen (gi) skiller dem. En linje uten merke, fra et eldre utkast, går sammen med den første med samme navn */
function reviewGroups(R){
  const o=[],L=R.filter(r=>r.grp);
  for(const r of [...L.filter(r=>r.gi),...L.filter(r=>!r.gi)]){let g=o.find(g=>g.k===r.k&&g.name===r.grp&&(!r.gi||g.gi===r.gi));if(!g)o.push(g={id:r.k+'|'+(r.gi||'')+'|'+r.grp,k:r.k,gi:r.gi||'',name:r.grp,list:[]});g.list.push(r)}
  for(const g of o)g.list.sort((a,b)=>R.indexOf(a)-R.indexOf(b));return o.sort((a,b)=>R.indexOf(a.list[0])-R.indexOf(b.list[0]));
}
/* svaret fra intervals.icu sammenlignet med det som ble sendt. Tom liste = alt stemmer */
function check(e,got,o={}){
  const out=[];if(!got||!got.id)return ['intervals.icu bekreftet ikke at økta er lagret'];
  if(String(got.start_date_local||'').slice(0,10)!==e.date)out.push('datoen ble '+String(got.start_date_local||'').slice(0,10));
  if((got.name||'')!==(e.name||''))out.push('navnet ble «'+(got.name||'')+'»');
  if(e.type&&got.type&&got.type!==e.type)out.push('typen ble '+got.type);
  if(!isW(e)||'desc' in (o.only||{desc:1})===false)return out;
  return [...out,...readBack(e,got.workout_doc)];
}
/* leste intervals.icu de samme stegene som vi skrev? */
function readBack(e,doc){
  const P=parse(e.desc),sport=sportOf(e.type);if(sport==='str'||sport==='other'||!hasSteps(P.items))return [];
  const A=flat(P.items),B=docFlat(doc&&doc.steps);
  if(!B.length)return ['stegene ble ikke lest, så økta kommer ikke som steg på klokka'];
  return A.length!==B.length?['intervals.icu leste '+B.length+' steg, ikke '+A.length]:docDiff(P.items,doc).slice(0,1);
}

return {toDay,fromDay,addDays,diffDays,wday,monday,isoWeek,dShort,dLong,isDate,DAGER,DAG2,MND,SPORT,SPORTS,sportOf,round,clamp,nf,mmss,hm,kmTxt,readDur,readDist,durTxt,distTxt,targetTxt,parseStep,parse,write,stepTxt,steps,touch,hasSteps,flat,cleanCue,
  BND,AIM,MAIN,INAME,okBnd,bounds,zoneOf,aim,pct,effort,speed,measure,TAGS,tagOf,evTag,withTag,live,autoName,quick,docFlat,docDiff,hx,tidy,toDoc,strLine,strParse,strWrite,strSec,strEasy,mk,standard,
  isW,isRace,isOff,gid,eRef,planMatch,planGroups,itemDiff,pairItems,planSync,planShift,weekOff,planOf,planLink,fitness,fromIcu,toIcu,EMPTY,view,sortEv,nowKey,follow,change,remove,drop,rebase,moveTo,count,weekSum,pair,heavyLegs,isHard,warnings,restDay,timeOff,
  GOAL,WEEK,buildPlan,session,isNote,planFromIcu,placePlan,toPlan,planBase,planWeeks,planN,rebasePlan,blocksOf,toWorkout,workoutMod,legSec,race,carbAim,fuel,raceText,raceRead,goalTxt,cssOf,review,reviewGroups,check,readBack};
});
