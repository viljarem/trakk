/* Tråkk · Planlegg: «Spør Claude». Lager et spørsmål om planen og åpner det i Claude, som henter tallene fra intervals.icu og svarer der.
   Tråkk sender ingenting: teksten i arket er alt som følger med lenka, og du ser den før du åpner. */
(function(root){
'use strict';
const P=root.TraakkPlanDel,{st,K,U,O,plural}=P,{esc}=U;
const $=id=>document.getElementById(id);
const day=d=>+d.slice(8,10)+'. '+K.MND[+d.slice(5,7)-1],year=d=>d.slice(0,4),span=(a,z)=>'fra '+day(a)+(year(a)===year(z)?'':' '+year(a))+' til '+day(z)+' '+year(z);

/* w: spørsmålet gjelder ukene framover. Ellers gjelder det dagene bak */
const ASK={
  plan:{t:'Se over planen',w:true,q:r=>`Bruk koblingen til intervals.icu, og se over treningsplanen min ${r}. Er mengden, hvilen og fordelingen mellom lett, moderat og hard fornuftig, og passer planen med konkurransene mine? Se den opp mot formen min og det jeg har trent de siste fire ukene. Foreslå konkrete endringer: hvilken dag, hvilken økt og hvorfor.`},
  form:{t:'Juster etter formen',w:true,q:r=>`Bruk koblingen til intervals.icu, og se på formen min nå: belastning, søvn, hvilepuls, HRV og hvordan de siste øktene gikk. Passer øktene som er planlagt ${r}? Gå gjennom dem dag for dag, og si hva som bør bli lettere, hardere eller flyttes, og hvorfor. Er planen fin som den er, så si det.`},
  fyll:{t:'Fyll ledige dager',w:true,q:r=>`Bruk koblingen til intervals.icu, og finn dagene uten økt i kalenderen min ${r}. Foreslå økter som passer med resten av planen, formen min og konkurransene mine, men la det være nok hvile igjen. Bruk helst økter fra biblioteket mitt. Vis dag, økt, varighet og hvorfor.`},
  siste:{t:'Siste sju dager',w:false,q:r=>`Bruk koblingen til intervals.icu, og se på det jeg har trent ${r}, opp mot det som var planlagt. Hva gikk bra, hva bør jeg passe på, og hva betyr det for de neste dagene? Hold det kort, og bygg på tallene som ligger der.`}
};
const WEEKS=[1,2,4,8];
let opened=0;
const pick=()=>{const q=P.C.store.get('spor',{});return {k:ASK[q.k]?q.k:'plan',n:WEEKS.includes(q.n)?q.n:4}};
function question(q){const a=ASK[q.k],t=P.today();return a.q(a.w?span(t,K.addDays(t,7*q.n-1)):span(K.addDays(t,-6),t))+' Ikke endre noe i kalenderen før jeg sier ja.'}
/* kopierer med en gang, før den nye siden tar over. Ellers sier nettleseren nei */
async function copy(t){
  const a=document.createElement('textarea'),f=document.activeElement;let ok=false;a.value=t;a.readOnly=true;a.style.cssText='position:fixed;top:0;opacity:0';$('xs').append(a);a.select();a.setSelectionRange(0,t.length);
  try{ok=document.execCommand('copy')}catch{}a.remove();if(f&&f.focus)f.focus({preventScroll:true});if(ok)return true;
  try{await navigator.clipboard.writeText(t);return true}catch{return false}
}
function claudeSheet(){
  const q=pick(),link=()=>'new?q='+encodeURIComponent(question(q)),set=()=>{P.C.store.set('spor',q);re()},mac=matchMedia('(hover:hover) and (pointer:fine)').matches;
  const html=()=>{const n=P.S.key?K.count(st.D):0;return `<div class="chips ask" role="group" aria-label="Hva vil du spørre om?">${Object.entries(ASK).map(([k,a])=>`<button data-x="ask:${k}" aria-pressed="${q.k===k}"${q.k===k?' class="act"':''}>${a.t}</button>`).join('')}</div>
    ${ASK[q.k].w?P.xseg('n',WEEKS.map(w=>[String(w),plural(w,'uke','uker')]),String(q.n),'Hvor langt fram'):''}
    <p class="qtx" id="askQ">${esc(question(q))}</p>
    ${!P.S.key?'<div class="nbx"><p>Kalenderen ligger bare på denne enheten, så Claude kan ikke se den. Koble til intervals.icu først.</p><button class="lnk" data-x="key">Legg inn nøkkel</button></div>':n?`<div class="nbx"><p>${plural(n,'endring er','endringer er')} ikke sendt ennå. Claude ser bare det som ligger på intervals.icu.</p><button class="lnk" data-x="rev">Se over</button></div>`:''}
    <p class="hint">Claude henter tallene selv, så intervals.icu må være koblet til i Claude. Spørsmålet kopieres når du åpner, så du kan lime det inn hvis feltet er tomt.${mac?` Du kan også <a data-x="go" href="claude://claude.ai/${esc(link())}">bruke Claude-appen</a>.`:''}</p>`};
  const foot=()=>`<a class="btn" data-x="go" href="https://claude.ai/${esc(link())}" target="_blank" rel="noopener noreferrer">Åpne i Claude</a><button class="btn sec" data-x="copy">Kopier</button>`;
  const done=ok=>P.C.toast(ok?'Spørsmålet er kopiert':'Fikk ikke kopiert. Merk teksten og kopier den');
  const give=()=>{opened=Date.now();copy(question(q)).then(done)};
  const re=P.ark({id:'spor',title:'Spør Claude',html,foot,on:{ask:k=>{q.k=k;set()},n:n=>{q.n=+n;set()},go:give,copy:give,rev:()=>{P.shut();P.review()},key:()=>P.keySheet(claudeSheet)}});
}
/* tilbake fra Claude: har den endret noe etter at du sa ja, skal det vises her */
document.addEventListener('visibilitychange',()=>{
  if(document.hidden||!opened||Date.now()-opened>6*36e5||Date.now()-st.at<15000||!P.S.key||st.busy||st.ed||st.wz||O.isOpen()||!P.isShown()||!$('xs').hidden&&P.arkId()!=='spor')return;
  P.load();
});
Object.assign(P,{claudeSheet});
})(self);
