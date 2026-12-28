// En «ape» som trykker og skriver tilfeldig i Planlegg. Den leter etter feil ingen har tenkt på:
//  · byggeren: innholdet skal være det samme når økta åpnes igjen, og angre skal gå helt tilbake
//  · hele planleggeren: etter sending skal kalenderen på det liksom-intervals.icu (icu.js) være nøyaktig den som ble vist, også når serveren feiler underveis
const rnd=seed=>()=>(seed=Math.imul(seed^seed>>>15,2246822519)+0x9e3779b9|0,((seed^seed>>>13)>>>0)/4294967296);

/* det siden trenger for å trykke, skrive og se etter rare tekster. Legges inn i siden én gang */
function tools(){
  const one=(q,r=document)=>r.querySelector(q),all=(q,r=document)=>[...r.querySelectorAll(q)];
  const A=self.__ape={one,all,log:[],bad:[],shown:e=>e&&e.offsetParent!==null,w:ms=>new Promise(r=>setTimeout(r,ms)),
    rnd:seed=>()=>(seed=Math.imul(seed^seed>>>15,2246822519)+0x9e3779b9|0,((seed^seed>>>13)>>>0)/4294967296),
    say(m){if(A.bad.length<6)A.bad.push(m+' ← '+A.log.slice(-8).join(' → '))},
    db:k=>new Promise((ok,no)=>{const o=indexedDB.open('trakk',1);o.onsuccess=()=>{const g=o.result.transaction('kv').objectStore('kv').get(k);g.onsuccess=()=>{ok(g.result);o.result.close()};g.onerror=no}}),
    look(){
      const t=one('#plan').innerText+' '+(one('#xs').hidden?'':one('#xs').innerText)+' '+all('#plan input,#xs input').map(x=>x.value).join(' '),m=t.match(/.{0,40}(NaN|undefined|null|Infinity|\[object).{0,30}/),b=one('#xsB');
      if(m)A.say('rar tekst: '+m[0].replace(/\s+/g,' '));if(document.documentElement.scrollWidth>innerWidth+1)A.say('for bredt');if(!one('#xs').hidden&&b.scrollWidth>b.clientWidth+1)A.say('arket er for bredt');
    },
    press(b){A.log.push((b.dataset.x?'x:'+b.dataset.x:b.dataset.a).slice(0,40));b.click()},
    /* skriver i et felt slik en person gjør: innholdet, så ut av feltet */
    type(f,v){
      const k=f.dataset.f,go=(x,t)=>x.dispatchEvent(new Event(t,{bubbles:true}));
      if(f.type==='checkbox'){f.checked=!f.checked;A.log.push(k+'='+f.checked);go(f,'input');go(f,'change');return}
      f.focus();f.value=v;A.log.push(k+'='+String(v).replace(/\n/g,'⏎').slice(0,30));go(f,'input');
      const g=all('[data-f="'+k+'"]').find(x=>x===document.activeElement)||f;go(g,'change');if(g.isConnected)g.blur();
    }};
}

/* n økter i byggeren: trykk og skriv, lagre, åpne igjen og lagre uendret */
async function builder({sport,seed,n}){
  const {one,all,w,db,say,look,press,type,log,bad}=self.__ape,K=TraakkKjerne,R=self.__ape.rnd(seed),pick=a=>a[Math.floor(R()*a.length)],out={acts:0,saved:0,same:0,undone:0};bad.length=0;
  const VAL={q:['4x8 I3','10 min rolig','abc','5 x 1 km 4:20 p 1 min','400 m rolig','3 x (5 min I4, 2 min I1)',''],name:['Min økt','','æøå «x»'],note:['Rolig','','4x\n- 5m 50%','To\nlinjer'],t:['Tekst','4x'],
    len:['8','8:30','12:30','90 s','1 t 20 min','400 m','2 km','0','abc',''],n:['3','0','99','x'],a:['80','4:30','0','x','2001','1:40'],b:['90','4:10','','1:35','300'],cue:['Hold igjen','5 min','','4x','Pace 90%','1:30'],cad:['90','85-95','','x'],carbs:['60','','x'],sec:['45 min','1:15:00','x'],dist:['2000 m','x'],
    date:['2027-03-20',''],text:['- 10m 60%\n\n4x\n- 5m 95%\n- 2m 50% intensity=rest','bare tekst','- 5km 4:30/km Pace','Pool length: 50m\n\n- 400mtr 85% Pace','- 5m ramp 50-80%\ntull\n- 5m 60% 90rpm',''],x:['3','10','','x','62,5','0'],rt:['Tøy ut','- Knebøy 3x5']};
  const go=async d=>{one('[data-a="go:'+K.monday(d)+'"]').click();await w(5)};
  const card=k=>all('.ev').find(x=>x.outerHTML.includes(k)),quit=async()=>{one('[data-a="cancel"]').click();await w(20);if(!one('#sheet').hidden){one('#shNo').click();await w(20)}};
  for(let r=0;r<n;r++){
    log.length=0;const day=K.addDays('2027-03-01',r%28);await go(day);
    one('[data-a="plus:'+day+'"]').click();await w(20);one('#xs [data-x="w:'+sport+'"]').click();await w(20);
    for(let i=0,m=15+Math.floor(R()*30);i<m;i++){
      const o=one('#plan .ob'),B=all('[data-a]:not(:disabled)',o).filter(b=>{const a=b.dataset.a;return !/^(cancel|save|lib|mktpl|exadd)$/.test(a)&&!(/^(astext|tpl)/.test(a)&&R()<.9)&&!(a==='undo'&&R()<.5)}),F=all('[data-f]',o);
      if(R()<.6)press(pick(B));else{const f=pick(F);type(f,f.tagName==='SELECT'?pick([...f.options]).value:pick(VAL[f.dataset.f.split(':')[0]]||['x']))}
      out.acts++;look();if(i%8===0)await w(0);
    }
    if(r%4===3){for(let i=0;i<90&&one('[data-a="undo"]:not(:disabled)');i++)one('[data-a="undo"]').click();const kj=one('#obQ');if(kj&&kj.value)type(kj,'');one('[data-a="cancel"]').click();await w(20);if(!one('#sheet').hidden){say('angre går ikke helt tilbake');one('#shNo').click();await w(20)}else out.undone++;continue}
    const had=(await db('planD')||{add:{}}).add;one('[data-a="save"]').click();await w(40);
    if(one('#plan .ob')&&one('#sheet').hidden){one('[data-a="save"]').click();await w(40)}       // rett etter et felt som ble avvist, lagrer ikke det første trykket
    if(one('#plan .ob')){await quit();continue}                          // tom økt kan ikke lagres
    const D=await db('planD'),k=Object.keys(D.add).find(k=>!had[k]);if(!k){say('ikke lagret');continue}
    const e=D.add[k],j0=JSON.stringify(e);out.saved++;
    if(!e.name||!K.isDate(e.date)||[e.sec,e.dist,e.load,e.carbs].some(v=>typeof v==='number'&&!isFinite(v)))say('rart innhold: '+j0.slice(0,300));
    if(sport!=='str'&&K.hasSteps(K.parse(e.desc).items)&&!(e.sec>0))say('uten tid: '+JSON.stringify(e.desc));
    await go(e.date);if(!card(k)){say('kortet vises ikke: '+e.date);continue}card(k).click();await w(30);one('#xs [data-x="edit"]').click();await w(30);look();one('[data-a="save"]').click();await w(40);
    if(one('#plan .ob')){say('kunne ikke lagres uendret');await quit();continue}
    const j1=JSON.stringify((await db('planD')).add[k]);if(j1!==j0)say('endret bare av å åpnes: '+j0.slice(0,300)+' ≠ '+j1.slice(0,300));else out.same++;
  }
  return {...out,bad:[...bad]};
}

/* n tilfeldige trykk hvor som helst, og så lukkes alt som er åpent */
async function anywhere({seed,n,plan}){
  const {one,all,shown,w,say,look,press,type,log,bad}=self.__ape,P=TraakkPlanDel,K=TraakkKjerne,st=P.st,R=self.__ape.rnd(seed),pick=a=>a[Math.floor(R()*a.length)];bad.length=0;log.length=0;
  const val=f=>f.tagName==='SELECT'?pick([...f.options]).value:f.type==='date'?pick(['2027-01-20','2027-02-14','2027-03-29','','2027-05-01']):/^(name|note|desc)$/.test(f.dataset.f)?pick(['Tur','','Med «æøå»']):pick(['4:30','90','2','0','','x','1:50','25,5','1:15:00','165']);
  /* begynn i en av dine egne planer. Der trykkes det bare på det som endrer planen */
  if(plan){one('[data-a="tab:plan"]').click();for(let i=0;i<60&&!one('[data-a^="popen:"]');i++)await w(20);const f=(st.fold||[]).find(f=>f.type==='PLAN'&&f.own),b=f&&one('[data-a="popen:'+f.id+'"]');if(b){b.click();await w(30)}}
  for(let i=0;i<n;i++){
    if(!one('#sheet').hidden){const b=pick(all('#sheet button').filter(b=>!b.hidden));log.push('spm:'+b.textContent);b.click()}
    else if(!one('#xs').hidden){
      const B=all('#xs [data-x]:not(:disabled)').filter(b=>shown(b)&&!/^(send|key|run|close)$/.test(b.dataset.x)),F=all('#xs [data-f]').filter(f=>shown(f)&&f.type!=='password'),ok=B.find(b=>b.dataset.x==='ok');
      if(R()<.07||!B.length&&!F.length)one('#xsX').click();else if(F.length&&R()<.35){const f=pick(F);type(f,val(f))}else if(B.length)press(ok&&R()<.3?ok:pick(B));
    }else if(one('#plan .ob')){
      const r=R();if(r<.4){log.push(r<.32?'lagre':'avbryt');one(r<.32?'[data-a="save"]':'[data-a="cancel"]').click();await w(8);if(r<.32&&one('#plan .ob')&&one('#sheet').hidden)one('[data-a="cancel"]').click()}
      else press(pick(all('#plan .ob [data-a]:not(:disabled)').filter(b=>!/^(save|cancel|exadd|mktpl)$/.test(b.dataset.a))));
    }else{
      const F=all('#plan [data-f]').filter(shown),B=all('#plan [data-a]:not(:disabled)').filter(b=>shown(b)&&!/^(key|csssend|load|side)$/.test(b.dataset.a)&&!(plan&&st.ed&&/^(pclose|psave|pplace|pdup)$/.test(b.dataset.a))&&!(/^(undo|go:|tab:)/.test(b.dataset.a)&&R()<.55));
      if(F.length&&R()<.2){const f=pick(F);type(f,val(f))}else press(pick(B));
    }
    await w(i%5?0:10);look();
  }
  for(let i=0;i<14;i++){
    if(!one('#sheet').hidden){const no=one('#shNo');(no.hidden||!/Forkast|Avbryt/.test(no.textContent)?one('#shOk'):no).click()}
    else if(!one('#xs').hidden)one('#xsX').click();else if(one('#plan .ob'))one('[data-a="cancel"]').click();else if(st.ed)one('[data-a="pclose"]').click();else if(st.wz)one('[data-a="wzx"]').click();else break;
    await w(20);
  }
  const kal=one('[data-a="tab:kal"]');if(!kal||!one('#xs').hidden||!one('#sheet').hidden){say('kom ikke ut igjen');return {bad:[...bad]}}
  kal.click();await w(20);for(const e of P.evs())if(!K.isDate(e.date)||!K.isDate(e.end)||e.end<e.date||!isFinite((e.sec||0)+(e.dist||0)+(e.load||0)))say('rar oppføring: '+JSON.stringify([e.name,e.date,e.end,e.sec,e.load]));
  return {bad:[...bad]};
}
/* det kalenderen viser akkurat nå, én linje per oppføring */
const view=()=>{const P=TraakkPlanDel,K=TraakkKjerne,D=P.st.D;return {ev:K.view(P.st.base,D).map(e=>[e.date,e.end,e.cat,e.type||'',(e.name||'').trim(),(e.desc||'').trim(),(e.tags||[]).slice().sort().join(),e.indoor?1:0,e.week?1:0].join('|')).sort(),plans:Object.values(D.plans).map(p=>[p.name,p.on?K.view(p.base,p.D).length:p.items.length,p.on||0]),n:K.count(D)}};
const minus=(a,b)=>{const m=new Map();for(const x of b)m.set(x,(m.get(x)||0)+1);return a.filter(x=>{const k=m.get(x)||0;if(k)m.set(x,k-1);return !k})};
/* det som kan gå galt på veien: tapt svar, brudd, for mange kall, serverfeil og avvist */
const FAIL=[['POST',/events\/bulk$/,'after'],['POST',/events\/bulk$/,'net'],['POST',/events\/bulk$/,429],['POST',/events\/bulk$/,422],['PUT',/events\/\d+$/,'after'],['PUT',/events\/\d+$/,500],['PUT',/events\/\d+$/,403],['PUT',/bulk-delete$/,'after'],['PUT',/bulk-delete$/,'net'],['POST',/workouts\/bulk$/,'after'],['POST',/workouts\/bulk$/,422],['POST',/folders$/,'after'],['POST',/folders$/,503]];

module.exports=({ok,start})=>({
  async ape({browser,srv}){
    console.log('19. Planlegg: tilfeldige trykk');
    /* én side per idrett, så hele planleggeren */
    await Promise.all(['ride','run','swim','str'].map(async(sport,i)=>{
      const h=await start(browser,srv.url,{vp:{width:i%2?390:1200,height:900}});await h.p.evaluate(tools);
      const r=await h.p.evaluate(builder,{sport,seed:71+i,n:12});
      ok(!r.bad.length&&r.same===r.saved&&r.saved>4&&r.undone===3&&!h.p.errs.length,{ride:'sykkel',run:'løp',swim:'svøm',str:'styrke'}[sport]+': '+r.acts+' tilfeldige trykk i byggeren gir økter som er like når de åpnes igjen',[...r.bad,...h.p.errs].join(' | ').slice(0,900)||r.saved+' økter');
      await h.c.close();
    }));
    const h=await start(browser,srv.url),{p,s,w}=h,R=rnd(2027),pick=a=>a[Math.floor(R()*a.length)],bad=[];const J=JSON.stringify,shared=J(s.fold.filter(f=>f.owner));let sent=0,tries=0,own=0;await p.evaluate(tools);
    for(let r=0;r<12;r++){
      bad.push(...(await p.evaluate(anywhere,{seed:Math.floor(R()*2**31),n:30,plan:r%4===1})).bad);
      const want=await p.evaluate(view);if(!want.n||r%2===0)continue;sent++;own+=want.plans.filter(p=>p[2]).length;
      const plans0=s.fold.filter(f=>f.type==='PLAN').length;for(let k=Math.floor(R()*4);k--;){const [m,path,how]=pick(FAIL);s.fail.push({m,path,how,n:1})}
      await p.evaluate(()=>TraakkPlanDel.review());
      for(let i=0;i<10&&await p.locator('#xs [data-x="send"]').count();i++){tries++;await p.click('#xs [data-x="send"]');await p.waitForFunction(()=>!TraakkPlanDel.sending(),null,{timeout:12000});await w(20)}
      s.fail.length=0;await h.close();await p.evaluate(()=>TraakkPlanDel.load());
      const now=await p.evaluate(view),gone=minus(want.ev,now.ev),extra=minus(now.ev,want.ev),uid=s.ev.map(e=>e.uid).filter(Boolean);
      if(now.n)bad.push('ble ikke ferdig sendt');if(gone.length||extra.length)bad.push('etter sending mangler '+gone.length+' og er '+extra.length+' for mye: '+JSON.stringify([gone[0],extra[0]]));if(new Set(uid).size!==uid.length)bad.push('dobbel økt');
      if(s.fold.filter(f=>f.type==='PLAN').length!==plans0+want.plans.filter(p=>!p[2]).length)bad.push('feil antall planer');
      for(const [name,n,on] of want.plans)if(!s.fold.some(f=>f.type==='PLAN'&&(!on||f.id===on)&&f.name===name&&f.children.length===n))bad.push('planen «'+name+'» er ikke hel');
    }
    if(J(s.fold.filter(f=>f.owner))!==shared)bad.push('en delt plan er endret');
    bad.push(...s.bad.filter(x=>!/^(PUT|POST|DELETE)/.test(x)),...p.errs);
    ok(!bad.length&&sent>2&&own>0,'og etter '+sent+' sendinger, med feil underveis, er kalenderen på intervals.icu den samme som i Tråkk',bad.slice(0,3).join(' | ').slice(0,1200)||tries+' forsøk, '+own+' egne planer endret');
  }
});
