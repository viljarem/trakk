/* Tråkk · Planlegg: notatet ditt mens du planlegger. Ett for hver plan og ett for kalenderen, med enkel Markdown. Det ligger bare på denne enheten og sendes aldri.
   st.memo = {nøkkel: tekst}: 'cal' er kalenderen, 'o:' og 'd:' planer og utkast som i gang.js, 'g:' en plan som bare ligger i kalenderen, 's:' en delt plan, og 'ed' planen som er åpen og ikke er lagret ennå */
(function(root){
'use strict';
const P=root.TraakkPlanDel,{st,K,U}=P,{esc,I}=U;
let edit=false;
const memoKey=(e=st.ed)=>!e?'cal':e.on?'o:'+e.on:e.draft?'d:'+e.draft:e.g?'g:'+e.g:e.src&&e.by!=null?'s:'+e.p.id:'ed';
const get=k=>(st.memo||{})[k]||'',save=()=>P.C.DB.put('kv',st.memo,'planNote').catch(e=>P.C.log('Notat: '+e.message));
function memoSet(t,k=memoKey()){st.memo=st.memo||{};if(t.trim())st.memo[k]=t;else delete st.memo[k];save()}
/* notatet følger planen når den lagres, legges i kalenderen eller sendes. Fra en delt plan, eller når planen dupliseres, blir det med som en kopi. Har planen et notat der den kommer, beholdes begge */
function memoMove(a,b,e){
  if(e)e.mk=b;const t=get(a);if(a===b||!t)return;const old=get(b);if(!/^s:/.test(a))delete st.memo[a];st.memo[b]=old&&old!==t?old+'\n\n'+t:t;save();
}
const memoCopy=(a,b)=>{const t=get(a);if(t&&!get(b)){st.memo[b]=t;save()}};
/* angre åpner planen igjen: da skal notatet tilbake dit */
const memoBack=e=>{if(e.mk){const k=memoKey(e);if(k!==e.mk&&!/^s:/.test(k))memoMove(e.mk,k);delete e.mk}};
const memoDrop=k=>{if(get(k)){delete st.memo[k];save()}};
/* notater til utkast som ikke finnes lenger. Kjøres ved start, når det ikke er noe å angre */
function memoTidy(){let n=0;for(const k in st.memo||{})if(k[0]==='d'&&k[1]===':'&&!(st.D.plans||{})[k.slice(2)]||/^g:/.test(k)&&!(st.D.links||{})[k.slice(2)]||k==='ed'&&!st.ed){delete st.memo[k];n++}if(n)save()}

/* ---------- Markdown ---------- */
const inl=t=>esc(t).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/(^|[\s(])[*_]([^\s*_][^*_]*)[*_](?=$|[\s).,:;!?])/g,'$1<i>$2</i>').replace(/~~([^~]+)~~/g,'<s>$1</s>').replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
/* overskrifter, punkter, nummer, huskelister, sitat og skillelinje. Punktene i huskelista kan krysses av med et trykk: act er navnet på attributtet trykket går til */
function md(t,act='a'){
  const o=[];let li='',p=[];const end=()=>{if(p.length)o.push('<p>'+p.join('<br>')+'</p>');p=[];if(li)o.push('</'+li+'>');li=''},open=(k,c)=>{if(p.length){o.push('<p>'+p.join('<br>')+'</p>');p=[]}if(li!==k){if(li)o.push('</'+li+'>');o.push('<'+k+(c?' class="'+c+'"':'')+'>');li=k}};
  String(t||'').replace(/\r/g,'').split('\n').forEach((l,i)=>{let m;
    if(!l.trim())end();
    else if(m=l.match(/^(#{1,4})\s+(.+)/)){end();o.push('<h4 class="h'+m[1].length+'">'+inl(m[2])+'</h4>')}
    else if(/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)){end();o.push('<hr>')}
    else if(m=l.match(/^\s*[-*+]\s+\[([ xX])\]\s*(.*)/)){open('ul');const on=m[1]!==' ';o.push(`<li class="ck"><button data-${act}="mck:${i}" role="checkbox" aria-checked="${on}" aria-label="${esc(m[2])}">${on?I.ok:''}</button><span${on?' class="off"':''}>${inl(m[2])}</span></li>`)}
    else if(m=l.match(/^\s*[-*+]\s+(.*)/)){open('ul');o.push('<li>'+inl(m[1])+'</li>')}
    else if(m=l.match(/^\s*\d+[.)]\s+(.*)/)){open('ol');o.push('<li>'+inl(m[1])+'</li>')}
    else if(m=l.match(/^>\s?(.*)/)){end();o.push('<blockquote>'+inl(m[1])+'</blockquote>')}
    else{if(li){o.push('</'+li+'>');li=''}p.push(inl(l))}});
  end();return o.join('');
}
const tickLine=i=>memoSet(get(memoKey()).split('\n').map((l,j)=>j===+i?l.replace(/\[([ xX])\]/,(a,c)=>c===' '?'[x]':'[ ]'):l).join('\n'));

/* ---------- vises ved siden av kalenderen på stor skjerm, ellers i et ark ---------- */
const HINT='Bare på denne enheten. Sendes ikke til intervals.icu, og slettes med dataene i Tråkk.';
const body=act=>{const t=get(memoKey());return edit||!t?`<textarea id="memo-${esc(memoKey())}" data-f="memo" rows="9" placeholder="Planlagt til og med uke 2&#10;- [ ] Vurder konkurranseuke" aria-label="Notat">${esc(t)}</textarea><p class="hint">${HINT}</p><p class="hint">Skriv <code># overskrift</code>, <code>- punkt</code>, <code>- [ ] huskeliste</code> eller <code>**fet**</code>.</p>`:`<div class="md">${md(t,act)}</div><p class="hint">${HINT}</p>`};
const wideNow=()=>matchMedia('(min-width:1080px)').matches;
const memoPane=()=>`<aside class="card2 sidep mmo" aria-label="Notat"><div class="mmh"><b>${st.ed?'Notat til planen':'Notat'}</b><button class="lnk" data-a="medit">${edit||!get(memoKey())?'Ferdig':'Rediger'}</button></div>${body('a')}</aside>`;
const focus=()=>{const t=document.querySelector((wideNow()?'#plan':'#xs')+' [data-f="memo"]');if(t){t.focus();t.setSelectionRange(t.value.length,t.value.length)}};
let re=()=>{};
function memoOpen(){
  edit=!get(memoKey());
  if(wideNow()){st.pad=!st.pad;if(st.pad&&st.side){st.side=false;P.C.store.set('planSide',false)}P.paint();if(st.pad&&edit)focus();return}
  re=P.ark({id:'memo',title:st.ed?'Notat til planen':'Notat',html:()=>body('x'),foot:()=>`<button class="btn${edit?'':' sec'}" data-x="ed">${edit?'Ferdig':'Rediger'}</button>`,input:el=>{if(el.dataset.f==='memo')memoSet(el.value)},end:()=>{P.shut();P.paint()},
    on:{ed:()=>{if(edit){edit=false;if(!get(memoKey())){P.shut();P.paint();return}re()}else{edit=true;re();focus()}},mck:i=>{tickLine(i);re()}}});if(edit)focus();
}
const memoEdit=()=>{if(edit||!get(memoKey())){edit=false;if(!get(memoKey()))st.pad=false;P.paint()}else{edit=true;P.paint();focus()}};
const memoBtn=()=>{const on=!!get(memoKey());return `<button class="rb mm${st.pad&&wideNow()?' on':''}" data-a="memo" aria-label="Notat${on?', har tekst':''}" title="Notat">${I.note}${on?'<i></i>':''}</button>`};

Object.assign(P,{memoKey,memoSet,memoMove,memoCopy,memoBack,memoDrop,memoTidy,memoOpen,memoEdit,memoPane,memoBtn,memoTick:i=>{tickLine(i);P.paint()},md});
})(self);
