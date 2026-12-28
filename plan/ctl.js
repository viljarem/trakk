/* Tråkk · Planlegg: CTL og ATL framover, regnet ut fra det som er planlagt. Tallene fram til i går er de intervals.icu har, og derfra regnes det videre på samme måte som der */
(function(root){
'use strict';
const P=root.TraakkPlanDel,{st,K,U,BASE}=P,{esc}=U;
const getFit=async()=>(await P.req('/wellness?oldest='+P.span().from+'&newest='+P.today()+'&fields=id,ctl,atl')||[]).filter(x=>x&&K.isDate(x.id)&&x.ctl!=null&&x.atl!=null).map(x=>({d:x.id,c:x.ctl,a:x.atl})).sort((a,b)=>a.d<b.d?-1:1);

/* {dag: {c, a, x}} for ukene M, x = regnet ut her. Uten o er E selve kalenderen. Med o er E en plan: o.base er dagen den er lagt ut fra, o.start når den begynner, og o.at(dag) datoen dagen har i kalenderen.
   Da teller resten av kalenderen også. Har planen ingen dato, begynner den på nivået du har nå */
function fitDays(E,M,o){
  const T=P.today(),old=(st.fit||[]).filter(r=>r.d<T),s=old[old.length-1];if(!P.S.key||!s||!M.length)return null;
  const z=K.addDays(M[M.length-1],6),L=new Map(),add=(d,l)=>{if(l)L.set(d,(L.get(d)||0)+l)},on=e=>K.isW(e)||K.isRace(e),of=d=>L.get(d);
  if(o&&!o.start){for(const e of E)if(on(e))add(e.date,e.load);return new Map(K.fitness({...s,d:K.addDays(M[0],-1)},of,z).map(r=>[r.d,{...r,x:1}]))}
  const n=o?K.diffDays(o.start,o.base):0,at=o&&o.at||(d=>K.addDays(d,n)),end=at(z),l=o&&o.link,mine=new Set(l?l.items.map(x=>x.u).filter(Boolean):[]);
  for(const a of st.acts)add(a.date,a.load);
  let med=false;for(const e of o?P.calE():E)if(on(e)&&!e.done&&e.date>=T&&!mine.has(K.eRef(e))){add(e.date,e.load);if(o&&e.load&&e.date>=o.start&&e.date<=end)med=true}                 // i dag teller det som er gjort, og det som gjenstår
  if(o)for(const e of E)if(on(e)&&!e.ok&&at(e.date)>=T)add(at(e.date),e.load);
  const R=new Map([...old,...K.fitness(s,of,end).map(r=>({...r,x:1}))].map(r=>[r.d,r])),X=new Map();for(let d=M[0];d<=z;d=K.addDays(d,1)){const r=R.get(at(d));if(r)X.set(d,r)}
  return Object.assign(X,{med});
}
/* linjene under søylene, på samme ukeakse. CTL er den det gjelder, ATL ligger svakere bak. Det som er planlagt, er stiplet når begge deler vises */
let now=null;
const read=(r,t)=>r?`<span title="Kondisjon: snitt over 42 dager"><i></i>CTL <b>${Math.round(r.c)}</b></span><span title="Tretthet: snitt over 7 dager"><i class="a"></i>ATL <b>${Math.round(r.a)}</b></span><em>${esc(t)}</em>`:'';
function fitChart(X,M,cur,n,lb){
  now=null;if(!X||X.size<2)return '';const D=7*M.length,P0=[...X].map(([d,r])=>({d,i:K.diffDays(d,M[0])+1,...r})).sort((a,b)=>a.i-b.i),V=P0.flatMap(r=>[r.c,r.a]),v0=Math.min(...V),v1=Math.max(...V),pad=Math.max(2,(20-v1+v0)/2,(v1-v0)*.08),lo=Math.max(0,v0-pad),top=v1+pad,x=r=>(r.i/D*1000).toFixed(1),y=v=>(100-(v-lo)/(top-lo)*100).toFixed(1);
  const mix=P0.some(r=>r.x)&&P0.some(r=>!r.x),k=mix?P0.findIndex(r=>r.x):P0.length,path=(q,L)=>L.length>1?'M'+L.map(r=>x(r)+' '+y(r[q])).join('L'):'',g=(q,c)=>`<path class="${c}" d="${path(q,P0.slice(0,k))}"/>${mix?`<path class="${c} pl" d="${path(q,P0.slice(Math.max(0,k-1)))}"/>`:''}`;
  const g0=[5,10,20,25,50,100].find(s=>(top-lo)/s<3.6)||200,grid=[];for(let v=Math.ceil(lo/g0)*g0;v<top-(top-lo)*.14;v+=g0)if(v>0)grid.push(v);
  const i=Math.max(0,M.indexOf(cur)),j=Math.min(M.length-1,i+n-1),e=X.get(K.addDays(M[j],6))||null,t='etter '+lb(M[j]).toLowerCase()+(X.med?' · med kalenderen':''),a=P0[0],b=P0[P0.length-1],hi=P0.reduce((m,r)=>r.c>m.c?r:m,a);
  now={X,m:M[0],D,t,e,y};
  return `<div class="fkr" data-fk>${read(e,t)}</div><div class="fit" data-fit role="img" aria-label="CTL dag for dag: ${Math.round(a.c)} først, høyest ${Math.round(hi.c)}, og ${Math.round(b.c)} til slutt">${grid.map(v=>`<u style="top:${y(v)}%"><small>${v}</small></u>`).join('')}<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">${g('a','a')}${g('c','c')}</svg>${e?`<i style="left:${((j+1)*7/D*100).toFixed(2)}%;top:${y(e.c)}%"></i>`:''}</div>`;
}
/* pek på eller dra langs linja for å lese av én dag */
function fitHover(e){
  const f=e.target.closest&&e.target.closest('[data-fit]'),off=()=>{for(const x of P.body.querySelectorAll('.fit s'))x.remove()};
  if(!f||!now||e.type==='pointerleave'){if(P.body.querySelector('.fit s')){off();const k=P.body.querySelector('[data-fk]');if(k&&now)k.innerHTML=read(now.e,now.t)}return}
  const b=f.getBoundingClientRect(),i=K.clamp(Math.ceil((e.clientX-b.left)/b.width*now.D),1,now.D),d=K.addDays(now.m,i-1),r=now.X.get(d);if(!r)return;
  off();const s=document.createElement('s');s.style.left=(i/now.D*100)+'%';s.innerHTML='<i style="top:'+now.y(r.c)+'%"></i>';f.append(s);f.parentNode.querySelector('[data-fk]').innerHTML=read(r,st.ed?P.nm(d):K.dShort(d));
}
Object.assign(P,{getFit,fitDays,fitChart,fitHover});
})(self);
