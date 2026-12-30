/* Tråkk · figurene som viser styrkeøvelsene.
   Hver øvelse er to eller flere stillinger med tall. Resten regnes ut, så armer og bein alltid er like lange.
   Figuren er 101 høy når den står. x er framover (mot høyre), y er opp, og gulvet er y = 0.

   Sett fra siden: h hofte [x,y] · t overkroppens vinkel (90 = oppreist) · b hvor mye ryggen krummes · n nakken, i grader fra ryggen
     a hånd, l ankel, f fotens vinkel. Store bokstaver er armen og beinet på den andre siden. De er like når de ikke er oppgitt.
     am: hva armtallene er regnet fra: s skulderen, g gulvet, k kroppen [langs ryggen, framover], v vinkler [overarm, underarm], r strak arm til et punkt
     lm: beintallene: g gulvet, v vinkler [lår, legg], r strake bein. Fire tall er [albue/kne x,y, hånd/ankel x,y]
   Sett forfra (v:'f'): det samme, men høyre og venstre er speilet når bare den ene er oppgitt. s er hvor lang overkroppen ser ut, og u hvor høyt skuldrene er løftet, og sb den halve bredden over skuldrene.
   r er redskapene (stang: radius, hvor, og hvor langt stanga ligger fra håndleddet: over ved undergrep, under ved overgrep), d hvor lenge hver bevegelse varer, s pausen i hver stilling, m en stilling midt i bevegelsen, q hvilken stilling det stille bildet viser. */
(function(root,make){const F=make();if(typeof module==='object'&&module.exports)module.exports=F;else root.TraakkOvelse=F})(typeof self!=='undefined'?self:this,function(){
'use strict';
const L={t:30,u:18,f:17,th:24,s:24,h:11,ft:8,sk:8,ho:4.8},R=Math.PI/180;
const pol=(a,g,l)=>[a[0]+Math.cos(g*R)*l,a[1]+Math.sin(g*R)*l];
const mid=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
/* leddet mellom a og målet b, med lengdene p og q. d er hvilken vei det bøyes */
const ledd=(a,b,p,q,d)=>{let x=b[0]-a[0],y=b[1]-a[1];const n=Math.hypot(x,y)||.01,m=Math.min(n,p+q-.01);x/=n;y/=n;const k=(p*p-q*q+m*m)/(2*m),h=Math.sqrt(Math.max(0,p*p-k*k))*d;
  return [[a[0]+x*k-y*h,a[1]+y*k+x*h],[a[0]+x*m,a[1]+y*m]]};

const STANG=['stang'],MAN=['man'],ENDE=['ende'];
const EX={
/* ---- bein ---- */
squat:{tip:'Sett hofta bak og ned til lårene er vannrette. Vekta midt på foten.',r:[STANG],am:'k',ed:1,p:[{h:[3,52.7],t:87,a:[-1,-4],l:[0,5]},{h:[-13,28],t:52,n:20}]},
fsquat:{tip:'Hold albuene høyt og overkroppen oppreist. Stanga hviler på skuldrene.',r:[STANG],am:'k',p:[{h:[0,52.8],t:89,a:[1,16,2.5,6.5],l:[0,5]},{h:[-11.5,28],t:67,a:[5,14.5,2.5,6.5],n:10}]},
goblet:{tip:'Hold vekta tett inntil brystet. Sett deg ned mellom knærne.',r:[['kloss']],am:'k',p:[{h:[0,52.8],t:89,a:[-17,4,-3,9.8],l:[0,5]},{h:[-11.5,27],t:67,n:10}]},
legpress:{tip:'Senk til knærne er godt bøyd, uten at rumpa løfter seg fra setet.',am:'g',r:[['strek',-38,32,-38,0],['strek',-10,11,-10,0],['pute',-45,40,-16,15],['pute',-16,13,-3,11],['skinne',8,38,33,63],['plate']],p:[{h:[-11,20],t:148,n:-20,a:[-6,20],l:[21,55.2],L:[21,55.2],f:137},{l:[7,41],L:[7,41],h:[-11,20]}]},
hacksquat:{tip:'Hold hele ryggen mot puta. Senk rolig til lårene er vannrette.',am:'k',r:[['skinne',-20,88,9,1],['ryggpute'],['kasse',16,36,3]],p:[{h:[0,49],t:107,a:[-2,7],l:[24,8],f:-12},{h:[6.7,28],t:107}]},
legext:{tip:'Strekk knærne helt ut. Senk rolig tilbake.',o:1,am:'g',lm:'v',r:[['pute',-18,25,8,25],['pute',-16,30,-22,62],['strek',-4,24,-4,0],['strek',-14,2,6,2],['rulle','an',4.6,78]],p:[{h:[-9,31.5],t:99,a:[-8,30],l:[0,-96],f:-8},{l:[2,-6],f:78}]},
bulgarian:{tip:'Bakre fot på benken. Senk deg rett ned til bakre kne er like over gulvet.',r:[MAN,['kasse',-34,-17,19]],p:[{h:[2,50.5],t:86,a:[1.1,-35],l:[12,5],L:[-23,23],F:196},{h:[-3,31],t:78,n:6}]},
pistol:{tip:'Strekk det frie beinet fram, og bruk armene til balanse.',p:[{h:[-1,50.5],t:88,a:[7.9,-32.7],A:[5.6,-32.7],l:[0,5],L:[16,11],F:8},{h:[-15,20],t:54,n:16,a:[31.6,3.4],A:[30.5,1.1],L:[31,24],F:55}]},
lunge:{tip:'Senk deg rett ned. Bakre kne stopper like over gulvet.',r:[MAN],p:[{h:[-2,49],t:89,a:[1.1,-35.3],A:[-1.1,-35.3],l:[17,5],L:[-19,9],F:-62},{h:[-2,28],t:87}]},
stepup:{tip:'Trykk fra med hele foten på kassa. Ikke spark fra med den bakre.',q:0,o:1,r:[MAN,['kasse',4,30,20]],p:[{h:[-1,50],t:80,a:[0,-35.3],l:[14,25],L:[-9,6],F:-30},{h:[14,73],t:89,L:[17,25],F:-20}],m:{L:[-3,31]}},
boxjump:{tip:'Hopp med hele foten på kassa, og land mykt. Gå ned igjen.',am:'v',q:3,r:[['kasse',12,40,24]],d:[450,260,240,600,0],s:[500,60,0,250,700],p:[{h:[-14,52.8],t:89,a:[-80,-70],l:[-14,5]},{h:[-23,36],t:48,n:14,a:[-140,-130]},{h:[6,62],t:74,a:[25,40],l:[15,28],f:-26},{h:[13,52],t:58,n:12,a:[10,25],l:[24,29],f:-20},{h:[24,76.8],t:89,n:0,a:[-80,-70],l:[24,29]}],m:[0,{l:[-5,24],L:[-3,24]}]},
legcurl:{tip:'Trekk hælene mot rumpa. Hold hofta nede på benken.',q:.75,o:1,am:'g',lm:'v',r:[['pute',-16,24.5,42,24.5],['strek',-8,24,-8,0],['strek',32,24,32,0],['rulle','an',4.6,90]],p:[{h:[0,31.5],t:0,n:6,a:[38,12],l:[184,180],f:-100},{l:[184,82],f:-190}]},
nordic:{tip:'Hold kroppen rett fra kne til hode. Brems så lenge du klarer.',q:1,am:'v',r:[['klemme',-27,4]],d:[2300,900],p:[{h:[-4,28.5],t:88,a:[-60,60],l:[-4,4.6,-28,5],f:-100},{h:[15,19.5],t:39,a:[-20,40]}],m:{h:[8.6,25.3]}},
deadlift:{tip:'Rett rygg, og stanga tett inntil leggene. Press gulvet fra deg.',o:1,q:0,r:[['stang',12.6]],p:[{h:[-21.5,34],t:26,n:10,a:[-1,-34.6],l:[0,5]},{h:[0,52.8],t:90,n:0,a:[5.6,-34.4]}],m:{h:[-17,44.5],t:43,a:[.2,-34.9]}},
sumo:{tip:'Bred fotstilling og knærne ut over tærne. Hold brystet oppe.',v:'f',o:1,q:0,r:[['stangf',12.6]],p:[{h:[0,26],s:21,a:[-2.2,-34],l:[25,5],f:-28},{h:[0,48.3],s:30,a:[-2.2,-34.8]}]},
rdl:{tip:'Skyv hofta bakover med rett rygg. Stanga går tett langs beina.',r:[['stang',11]],p:[{h:[0,52.6],t:88,a:[4.5,-35.2],l:[0,5]},{h:[-17,47.5],t:20,n:12,a:[-7.9,-34.1]}],m:{h:[-10,50.5],a:[-3.8,-34.7]}},
sldl:{tip:'Skyv hofta bak og strekk det frie beinet bakover. Hold hofta rett.',r:[MAN],p:[{h:[0,52.6],t:88,a:[1.1,-35.2],l:[0,5],L:[-5,7],F:-40},{h:[-7,49.5],t:10,n:10,a:[0,-35.2],L:[-54,53],F:-95}],m:{L:[-34,22]}},
goodmorning:{tip:'Bøy i hofta med rett rygg og litt bøy i knærne. Stopp når det strekker bak på lårene.',r:[STANG],am:'k',ed:1,p:[{h:[3,52.6],t:88,a:[-1,-4],l:[0,5]},{h:[-17,47],t:35,n:10}],m:{h:[-8,51]}},
hipthrust:{tip:'Press hofta opp til kroppen er rett fra knær til skuldre. Hold haka inne.',o:1,am:'g',r:[['kasse',-40,-19,21],['stang',9.5,'hofte']],p:[{h:[3,15.5],t:153,n:-22,a:[1,23],l:[30,5]},{h:[6,27.5],t:180,n:-36,a:[5,35.5]}]},
kick:{tip:'Hold ryggen i ro, og før hælen rett bakover med setet.',o:1,am:'g',r:[['kabel',36,5,'an'],['strek',36,0,36,72]],p:[{h:[0,52.8],t:74,a:[33,62],l:[6,7],L:[1,5],f:-15},{h:[-1,52.2],t:68,l:[-28.5,13.2],f:-50}],m:{l:[-11,7]}},
abd:{tip:'Press knærne ut til siden. Kom rolig tilbake.',v:'f',o:1,fb:1,am:'g',r:[['sete',26,15],['putek',1]],p:[{h:[0,33],a:[17,31],l:[5.5,27,6,5],f:-60},{l:[21,28,17,6]}]},
add:{tip:'Press knærne sammen. Slipp rolig ut igjen.',q:0,v:'f',o:1,fb:1,am:'g',r:[['sete',26,15],['putek',-1]],p:[{h:[0,33],a:[17,31],l:[21,28,17,6],f:-60},{l:[5.5,27,6,5]}]},
bandwalk:{tip:'Litt bøyde knær og stram strikk hele tiden. Steg rolig ut til siden.',v:'f',r:[['strikk']],q:1,d:[600,600,600,600],s:[150,150,150,150],p:[{h:[-6.5,48],s:28,a:[6,-16.5,-6,-15],l:[1.5,26.5,2,5],L:[-14.5,26.5,-15,5]},{h:[0,45.5],l:[12.5,26,15,5]},{h:[6.5,48],l:[14.5,26.5,15,5],L:[-1.5,26.5,-2,5]},{h:[0,45.5],l:[12.5,26,15,5],L:[-12.5,26,-15,5]}],m:[{l:[9,28.5,9,7.5]},{L:[-9,28.5,-9,7.5]},{l:[9,28.5,9,7.5]},{L:[-9,28.5,-9,7.5]}]},
calf:{tip:'Helt opp på tå, og helt ned til det strekker i leggen.',o:1,r:[MAN,['kasse',4,20,10]],p:[{h:[1.5,56.3],t:90,a:[0,-35.3],l:[1.5,8.5],f:26},{h:[4.6,66.6],l:[4.4,18.8],f:-55}]},
calfsit:{tip:'Press opp på tå med bøyde knær. Senk hælene godt ned.',o:1,am:'k',r:[['pute',-22,20,-4,20],['strek',-13,19,-13,0],['kasse',12,28,10],['lårpute']],p:[{h:[-13,27],t:86,a:[-16,14],l:[9.5,8.5],f:26},{l:[12.4,18.8],f:-55}]},
calf1:{tip:'Stå på ett bein. Helt opp på tå, og rolig ned under trinnet.',o:1,am:'g',r:[['vegg',36],['kasse',4,20,10]],p:[{h:[1.5,56.3],t:88,a:[32,72],l:[1.5,8.5],f:26,L:[-13,25],F:-70},{h:[4.6,66.6],a:[32,80],l:[4.4,18.8],f:-55,L:[-10,36]}]},
tibraise:{tip:'Len deg mot en vegg med hælene i gulvet, og løft tærne mot deg.',o:1,r:[['vegg',-14]],p:[{h:[-5,50.5],t:93,a:[2.3,-35],l:[9,5],f:-20},{f:32}]},
/* ---- bryst ---- */
bench:{tip:'Senk stanga til nedre del av brystet. Føttene står i gulvet.',q:0,r:[['benk',-39,15,18.6],STANG],p:[{h:[10,27],t:180,a:[1.7,18,3.4,35.3],l:[29,5]},{a:[14.1,-11.2,13.5,5.8]}],m:{a:[10.7,4.5,9,20.9]}},
dbbench:{tip:'Senk manualene ned på siden av brystet. Press opp og litt sammen.',q:0,r:[['benk',-39,15,18.6],ENDE],p:[{h:[10,27],t:180,a:[1.1,18,2.3,35.3],l:[29,5]},{a:[13.5,-11.8,12.4,4.6]}],m:{a:[10.7,4.5,8.4,20.9]}},
incline:{tip:'Benken på 30 til 45 grader. Senk stanga til øvre del av brystet.',q:0,r:[['pute',1,13,24,13],['pute',-1,16,-31,42],['strek',-14,28,-14,0],['strek',18,12,18,0],STANG],p:[{h:[9,21],t:140,a:[2.7,17.8,4.5,35.1],l:[31,5]},{a:[11.3,-15.7,11.3,1.3]}],m:{a:[10.1,1.7,8.4,18.7]}},
cgbench:{tip:'Skulderbredt grep, og albuene tett inntil kroppen.',r:[['benk',-39,15,18.6],STANG],p:[{h:[10,27],t:180,a:[4.5,35.2],l:[29,5]},{a:[15.5,8]}]},
flye:{tip:'Litt bøyde albuer hele veien. Senk til du kjenner strekk over brystet.',q:.6,v:'f',nl:1,hb:1,r:[['benkf',26],ENDE],p:[{h:[0,28.5],s:3,hd:[0,7],a:[1.1,15.8,-4,32.8],l:[5,5]},{a:[16.9,3.4,32.7,10.2]}],m:{a:[12.9,12.4,18,28.8]}},
cablecross:{tip:'Ett steg fram og litt bøyde albuer. Før hendene sammen foran deg.',q:.45,v:'f',o:1,r:[['kabelf',44,99]],p:[{h:[0,52.8],a:[15.8,6.8,30.5,14.7],l:[8,5]},{a:[4.5,-16.9,-5.1,-29.3]}],m:{a:[14.6,-10.1,19.2,-24.9]}},
pushup:{tip:'Hold kroppen rett fra hæl til hode hele veien.',q:.75,am:'g',lm:'r',p:[{h:[1.9,25.4],t:20.6,n:4,a:[29.4,18.4,31,1.5],A:[31.4,18.4,33,1.5],l:[-43,8.5],L:[-42,8.5],f:-72},{h:[4.9,11],t:3,a:[25.6,17.6,31,1.5],A:[27.6,17.6,33,1.5]}],m:{a:[25,17.4,31,1.5],A:[27,17.4,33,1.5]}},
dips:{tip:'Senk til overarmene er vannrette. Press rolig opp igjen.',am:'g',lm:'v',r:[['barre',55]],p:[{h:[-3,61.4],t:85,a:[2,56.5],l:[-76,-166],f:-120},{h:[-1,47],t:62,n:10}]},
/* ---- skuldre ---- */
ohp:{tip:'Spenn mage og sete. Press stanga rett opp til armene er strake.',v:'f',o:1,op:1,r:[['stangf',9.5]],p:[{h:[0,52.8],a:[10.1,-13.5,7.9,3.5],l:[8,5]},{a:[3.9,17.6,7.9,34.1]}],m:{a:[13.5,3.4,7.8,19.2]}},
dbohp:{tip:'Press manualene rett opp. Hold ribbeina nede og magen stram.',v:'f',o:1,op:1,r:[['manf']],p:[{h:[0,52.8],a:[13.5,-10.7,13.5,6.3],l:[8,5]},{a:[2.3,18,3.4,34.8]}],m:{a:[16.3,4.5,12.3,20.9]}},
arnold:{tip:'Start med håndflatene mot deg. Vri dem utover mens du presser opp.',v:'f',o:1,op:1,q:0,r:[['manf']],p:[{h:[0,52.8],a:[1.1,-18,-3.4,-1.6],l:[8,5]},{a:[2.3,18,3.4,34.8]}],m:{a:[15.8,-7.9,12.4,9.1]}},
latraise:{tip:'Løft til skulderhøyde med litt bøyde albuer. Rolig ned.',v:'f',o:1,r:[ENDE],p:[{h:[0,52.8],a:[3.9,-17.5,6.8,-34.2],l:[7,5]},{a:[17.9,-1.6,34.8,-1.1]}],m:{a:[14.1,-11.2,25.4,-23.9]}},
frontraise:{tip:'Løft rett fram til skulderhøyde. Ikke sving med kroppen.',o:1,am:'v',r:[ENDE],p:[{h:[0,52.8],t:90,a:[-86,-82],l:[0,5]},{a:[0,3]}]},
revflye:{tip:'Bøy deg fram med rett rygg. Løft armene ut til siden og klem skulderbladene sammen.',v:'f',o:1,hk:1,r:[ENDE],p:[{h:[0,50],s:10,hd:[0,-8],a:[2.3,-17.8,-1.1,-34.3],l:[8.4,27.5,9,5]},{a:[17.3,3.9,33.9,7.9]}],m:{a:[14.1,-11.2,25.4,-23.3]}},
extrot:{tip:'Hold albuen inntil siden. Drei underarmen rolig utover.',v:'f',o:1,en:1,r:[['kabel',-40,68,'foran']],p:[{h:[0,52.8],a:[1.1,-18,-12.5,-16.9],A:[-2.2,-17.8,-3.4,-34.5],l:[7,5]},{a:[1.1,-18,13.6,-16.3]}]},
shrug:{tip:'Løft skuldrene rett opp mot ørene. Hold et øyeblikk, og senk rolig.',v:'f',o:1,r:[ENDE],p:[{h:[0,52.8],a:[2.8,-17.8,4.5,-34.5],l:[7,5]},{u:4.5}]},
uprow:{tip:'Dra stanga opp langs kroppen til brystet, med albuene først, ikke høyere enn skuldrene.',v:'f',o:1,r:[['stangf',7]],p:[{h:[0,52.8],a:[2.8,-17.8,-1.2,-34.3],l:[7,5]},{a:[17.8,-1.1,3.3,-10.2]}],m:{a:[13.5,-11.8,.8,-22.6]}},
facepull:{tip:'Dra tauet mot ansiktet med albuene høyt og ut til siden.',o:1,r:[['kabel',50,90,'han']],p:[{h:[-6,52],t:94,a:[17.4,3.4,34.3,5.2],l:[-1,5],L:[-14,5]},{a:[-6.7,4.5,5.7,13.6]}]},
/* ---- rygg ---- */
row:{tip:'Hold ryggen i ro. Dra stanga mot magen, med albuene bakover.',o:1,r:[['stang',11]],p:[{h:[-20,43],t:30,n:10,a:[-.5,-18,-1,-35],l:[0,5]},{t:32,a:[-15.5,9,-12.5,-7.6]}],m:{a:[-11.5,-8,-7,-24]}},
dbrow:{tip:'Støtt deg på benken. Dra manualen mot hofta, og hold ryggen rett.',o:1,Am:'g',r:[['benk',-26,34,20],['man1']],p:[{h:[-12,45],t:16,n:8,a:[0,-35.2],A:[22,22.5],l:[-15,5],L:[3,26.5,-21,26]},{a:[-13.5,-12.4]}]},
cablerow:{tip:'Sitt oppreist. Dra håndtaket mot magen, og klem skulderbladene sammen.',o:1,r:[['pute',-28,8,2,8],['strek',-13,7,-13,0],['strek',33,2,33,26],['kabel',52,30,'han']],p:[{h:[-15,15.5],t:78,a:[32.8,-11.5],l:[28,11],f:62},{t:94,a:[9,-19]}]},
pulldown:{tip:'Dra stanga ned mot øvre del av brystet. Len deg bare litt bak.',v:'f',o:1,fb:1,op:1,am:'g',r:[['sete',26,15,1],['nedtrekk',122],['stangn']],p:[{h:[0,33],a:[21,94.8],l:[7.5,28,7,6],f:-60},{s:28.5,a:[21,59.5]}]},
pullover:{tip:'Hold armene nesten strake. Dra ned mot lårene med ryggen.',q:.45,o:1,am:'v',r:[['kabel',44,103,'han']],p:[{h:[-4,51.8],t:72,a:[36,30],l:[0,5]},{t:80,a:[-78,-66]}]},
pullup:{tip:'Start med strake armer. Dra til haka er over stanga.',v:'f',o:1,op:1,am:'g',r:[['hengerf',119.5]],p:[{h:[0,57.2],a:[20,119.5],l:[5.2,33.5,4.8,22],f:-80},{h:[0,84],l:[5.2,60.3,4.8,48.8]}]},
apullup:{tip:'Strikken eller maskinen tar noe av vekta. Dra til haka er over stanga.',o:1,am:'g',lm:'v',r:[['henger',3,119.5],['hjelp']],p:[{h:[-2,55],t:89,a:[3,119.5],l:[-72,-160],f:-120},{h:[-9,87.5],t:97,n:-6}]},
chinup:{tip:'Håndflatene mot deg. Start med strake armer, og dra til haka er over stanga.',o:1,am:'g',r:[['henger',3,119.5]],p:[{h:[-2,55],t:89,a:[3,119.5],l:[-16,16],L:[-13,15],f:-70},{h:[-9,87.5],t:97,n:-6,l:[-24,49],L:[-21,48]}]},
/* ---- armer ---- */
curl:{tip:'Hold albuene inntil siden. Løft uten å svinge med kroppen.',q:.75,o:1,am:'v',r:[['stang',9.5,'',2.4]],p:[{h:[0,52.8],t:90,a:[-92,-80],l:[0,5]},{a:[-82,58]}]},
hammer:{tip:'Tommelen peker opp hele veien. Hold albuene i ro.',q:.75,o:1,am:'v',r:[['hammer']],p:[{h:[0,52.8],t:90,a:[-92,-80],l:[0,5]},{a:[-82,58]}]},
inccurl:{tip:'Len deg bakover på skråbenken, og la armene henge rett ned.',q:.75,o:1,am:'v',r:[['pute',-3,14,20,14],['pute',-5,17,-25,52],['strek',-13,30,-13,0],['strek',13,13,13,0],ENDE],p:[{h:[4,22],t:120,n:-8,a:[-92,-84],l:[27,5]},{a:[-86,48]}]},
preacher:{tip:'Overarmene ligger på puta hele veien. Ikke strekk helt ut nederst.',q:.6,o:1,am:'v',r:[['pute',-20,21,-2,21],['strek',-10,20,-10,0],['pute',5,50.5,17,35],['strek',11,41,11,0],['stang',9.5,'',2.4]],p:[{h:[-11,28],t:76,a:[-46,-34],l:[13,5],L:[16,5]},{a:[-46,96]}]},
revcurl:{tip:'Håndflatene ned. Løft rolig med albuene inntil siden.',q:.75,o:1,am:'v',r:[['stang',9.5,'',-2.4]],p:[{h:[0,52.8],t:90,a:[-92,-80],l:[0,5]},{a:[-84,40]}]},
wristcurl:{tip:'Underarmene hviler på lårene. Bare håndleddene beveger seg.',o:1,hv:1,am:'g',r:[['pute',-24,20,-6,20],['strek',-15,19,-15,0],['stang',6,'neve']],p:[{h:[-15,27.5],t:42,n:20,a:[0,34.3,17,35],w:-62,l:[9,5]},{w:42}]},
pushdown:{tip:'Albuene inntil siden. Press ned til armene er strake.',q:.6,o:1,am:'v',r:[['kabel',26,104,'han']],p:[{h:[-3,52.4],t:82,a:[-92,44],l:[0,5]},{a:[-94,-84]}]},
ohtri:{tip:'Overarmene peker opp hele veien. Senk vekta bak hodet, og strekk ut.',q:.4,o:1,am:'v',r:[['kloss']],p:[{h:[0,52.8],t:88,a:[82,222],l:[0,5]},{a:[86,94]}]},
skull:{tip:'Overarmene står i ro. Senk stanga mot panna, og strekk ut igjen.',q:.6,am:'v',r:[['benk',-39,15,18.6],STANG],p:[{h:[10,27],t:180,a:[97,92],l:[29,5]},{a:[99,206]}]},
trikick:{tip:'Overarmen langs kroppen. Strekk albuen helt ut bakover.',o:1,am:'v',Am:'g',r:[['benk',-26,34,20],['hammer']],p:[{h:[-12,45],t:16,n:8,a:[196,284],A:[22,22.5],l:[-15,5],L:[3,26.5,-21,26]},{a:[196,197]}]},
/* ---- hele kroppen ---- */
kbswing:{tip:'Kraften kommer fra hofta. Armene er bare et tau.',o:1,am:'v',q:1,d:[700,850],s:[60,120],r:[['kule']],p:[{h:[-15,47],t:24,n:12,a:[-128,-134],l:[0,5]},{h:[1,52.8],t:92,n:0,a:[-6,-3]}],m:{a:[-72,-72],A:[-72,-72]}},
farmer:{tip:'Gå rolig og rak i ryggen. Skuldrene ned, og magen stram.',am:'s',d:[720,720],s:[0,0],lin:1,q:0,r:[MAN],p:[{h:[0,51],t:88,a:[1.1,-35.2],A:[0,-35.2],l:[14,5],L:[-14,8],f:-8,F:-48},{l:[-14,8],L:[14,5],f:-48,F:-8}],m:[{L:[2,13],l:[0,5],h:[0,52.4]},{l:[2,13],L:[0,5],h:[0,52.4]}]},
/* ---- kjerne ---- */
plank:{tip:'Spenn mage og sete. Hold stillingen, og pust rolig.',hold:1,am:'g',lm:'r',p:[{h:[-1.6,16.3],t:8.7,n:2,a:[28,2.8,45,2.4],A:[30,2.8,47,2.4],l:[-49,9],f:-72,F:-72},{h:[-1.6,15.6],t:9.8}]},
planktap:{tip:'Ta hånda til motsatt skulder. Hold hofta i ro.',am:'g',lm:'r',q:1,d:[600,600,600,600],s:[120,200,120,200],p:[{h:[1.9,25.4],t:21,n:4,a:[32.4,1.5],A:[33.4,1.5],l:[-43,8.5],L:[-41,8.5],f:-72},{a:[37,31]},{},{A:[38,31]}]},
revplank:{tip:'Løft hofta til kroppen er rett. Se opp, og hold.',hold:1,am:'g',lm:'r',p:[{h:[2.3,22.6],t:157,n:-6,a:[-26,17.5,-26.5,1.6],l:[45.6,5.4],L:[46.4,5.4],f:62},{h:[2.3,23.6],t:158.8}]},
sideplank:{tip:'Albuen rett under skulderen. Løft hofta til kroppen er rett.',v:'f',hold:1,am:'g',lm:'r',p:[{h:[-2,18],t:20,n:0,a:[28.6,2.8,41,2.6],A:[11,40.5,1.5,26.5],l:[-49,5],L:[-48,10],f:-60,F:-60},{h:[-2,18.9],t:19.2}]},
deadbug:{tip:'Press korsryggen i gulvet mens motsatt arm og bein strekkes ut.',q:1,d:[1200,1000,1200,1000],s:[250,250,250,250],p:[{h:[12,6],t:180,a:[2.3,35.3],A:[0,35.3],l:[36,30],L:[34,31],f:75},{A:[-33.9,9],l:[57,13],f:60},{},{a:[-33.9,9],L:[55,14],F:60}]},
birddog:{tip:'Strekk motsatt arm og bein. Hold hofta og ryggen i ro.',o:1,am:'v',lm:'v',p:[{h:[-12,28.5],t:15,n:-2,a:[-88,-92],l:[-92,180],L:[268,180],f:-150},{a:[10,8],L:[186,182],F:-100}]},
rtwist:{tip:'Len deg litt bakover, og drei hele overkroppen fra side til side.',v:'f',fb:1,q:1,d:[900,900],s:[150,150],r:[['ball']],p:[{h:[0,6],s:27,t:93,a:[2,-15.5,-26,-22],A:[-14.5,-9.5,-14,-22],l:[10.5,20,6.5,6.5]},{t:87,a:[14.5,-9.5,14,-22],A:[-2,-15.5,26,-22]}],m:{a:[6.5,-16.5,-6,-13],A:[-6.5,-16.5,6,-13]}},
hlr:{tip:'Hold kroppen i ro, og løft strake bein til de er vannrette.',o:1,am:'g',lm:'v',r:[['henger',3,119.5,-24]],p:[{h:[-1,55],t:90,a:[3,119.5],l:[-90,-92],f:-20},{h:[1,56],t:98,b:-8,l:[2,0],f:50}]},
legraise:{tip:'Press korsryggen i gulvet. Senk beina så langt du klarer med ryggen nede.',q:.45,am:'v',lm:'v',p:[{h:[0,6.4],t:180,n:-6,a:[-7,-4],l:[86,84],f:150},{l:[10,8],f:75}]},
abwheel:{tip:'Rull fram med stram mage. Ikke svai i korsryggen.',q:1,am:'g',r:[['hjul']],p:[{h:[-9,28],t:26,b:-10,n:0,a:[23,7],l:[-14,4.6,-37,5],f:-150},{h:[8.2,13.8],t:13,b:0,a:[70,7]}],m:{a:[52.3,7],A:[52.3,7]}},
bridge:{tip:'Press hælene i gulvet, og løft hofta til kroppen er rett fra knær til skuldre.',o:1,am:'v',p:[{h:[4,6.4],t:180,n:-6,a:[-7,-4],l:[27,5]},{h:[2,18.5],t:204,n:-30}]},
pallof:{tip:'Kabelen drar fra siden. Press hendene rett fram uten å vri deg.',v:'f',o:1,r:[['kabel',-42,72,'foran'],['grep']],p:[{h:[0,52.8],a:[8.5,-14.5,-6,-10],l:[8,5],g:3},{a:[-.5,-8,-6.5,-13],g:6.4}]},
woodchop:{tip:'Drei hele kroppen og dra ned mot motsatt hofte. Armene er nesten strake.',v:'f',o:1,am:'r',r:[['kabel',-44,112,'foran']],p:[{h:[-1,51.5],t:94,sb:4,a:[-25,92],A:[-25,92],l:[8.5,28.5,11,5],L:[-9,28.5,-11,5]},{h:[2,47],t:82,sb:5,l:[11.5,26.5,11,5],L:[-6.5,26.5,-11,5],a:[19,50.5],A:[19,50.5]}],m:{a:[-1,69],A:[-1,69],sb:9}},
sidebend:{tip:'Bøy rett ut til siden, og dra deg opp igjen med magen på motsatt side.',v:'f',en:1,r:[['ende1']],p:[{h:[0,52.8],t:90,a:[2.8,-17.8,4.5,-34.5],A:[-13,9,.5,13],l:[7,5]},{h:[-2,52.2],t:66,a:[1.7,-18,1.7,-35],A:[-8,14,5,9.5]}]},
backext:{tip:'Bøy i hofta, og løft til kroppen er rett. Ikke svai på toppen.',o:1,am:'k',lm:'r',r:[['pute',-8,20.5,4.5,33],['strek',-5,28,-5,0],['strek',-33,1,8,1],['klemme',-32,10]],p:[{h:[2,41.5],t:-42,n:4,a:[-9,7],l:[-32,8],f:-45},{t:44}]},
superman:{tip:'Løft armer, bryst og bein samtidig. Hold et øyeblikk, og senk rolig.',o:1,am:'v',lm:'v',p:[{h:[0,6.4],t:1,n:4,a:[1,1],l:[181,181],f:-172},{t:7,b:7,n:8,a:[18,18],l:[168,166],f:-186}]},
hollow:{tip:'Press korsryggen i gulvet. Løft skuldre og bein, og hold.',hold:1,am:'v',lm:'v',p:[{h:[0,6.4],t:173,b:-7,n:-8,a:[157,157],l:[15,15],f:40},{l:[13.6,13.6],t:174}]},
situp:{tip:'Rull rolig opp til du sitter, og like rolig ned.',q:.6,o:1,ed:1,am:'k',p:[{h:[0,6.4],t:180,n:-8,a:[-9,7.5],l:[28,5]},{t:100,b:-6,n:-10}],m:{b:-14}},
crunch:{tip:'Løft bare skulderbladene fra gulvet. Korsryggen ligger nede.',o:1,am:'k',p:[{h:[0,6.4],t:180,n:-6,a:[8,3],l:[28,5]},{t:160,b:-19,n:-6}]},
revcrunch:{tip:'Rull hofta opp fra gulvet, og dra knærne mot brystet.',o:1,am:'v',lm:'v',p:[{h:[0,6.4],t:180,n:-6,a:[-7,-4],l:[92,10],f:80},{h:[-2,14],t:195,b:-15,l:[140,48],f:120}]},
bicycle:{tip:'Før albuen mot motsatt kne, og strekk det andre beinet ut.',am:'k',lm:'v',q:0,d:[900,900],s:[120,120],p:[{h:[0,6.4],t:158,b:-17,n:-6,a:[9,-13.2,10,2],A:[2,15.9,10,3],l:[122,8],L:[20,14],f:90,F:60},{a:[2,15.9,10,3],A:[9,-13.2,10,2],l:[20,14],L:[122,8],f:60,F:90}]},
vup:{tip:'Løft strake bein og overkropp samtidig, og møt på midten.',o:1,am:'v',lm:'v',p:[{h:[0,6.4],t:180,a:[180,180],l:[3,3],f:70},{t:128,b:-8,a:[50,48],l:[62,62],f:130}]},
climber:{tip:'Hold hofta lavt, og dra knærne fram én om gangen.',am:'g',q:0,d:[420,420],s:[60,60],p:[{h:[2,29.5],t:12.6,n:6,a:[33,1.5],A:[34,1.5],l:[6,9],L:[-41.2,8.5],f:-62,F:-72},{l:[-41.2,8.5],L:[6,9],f:-72,F:-62}],m:{l:[-18,14.5],L:[-16,16]}},
copenhagen:{tip:'Øverste fot på benken. Løft hofta til kroppen er rett, og hold.',v:'f',hold:1,am:'g',lm:'r',r:[['benkx',-64,-40,20]],p:[{h:[-2,21.5],t:11,a:[28.6,2.8,41,2.6],A:[13,38,2,26],l:[-46,12],L:[-49,25],f:-60,F:-60},{h:[-2,22.3],t:10.2}]}
};
const speil=v=>v.map((x,i)=>i%2?x:-x);
/* hvert mål som ikke er oppgitt i en stilling, er som i den første */
for(const id in EX){const e=EX[id];e.id=id;e.r=e.r||[];const p0=e.p[0];
  e.p=e.p.map(p=>{const q={t:90,b:0,n:0,s:L.t,u:0,w:0,sb:L.sk,hd:null,...p0,...p};if(e.v!=='f'){q.A=q.A||q.a;q.L=q.L||(q.l.length===2&&e.lm!=='v'?[q.l[0]+2,q.l[1]]:q.l);q.f=q.f??-20;q.F=q.F??q.f}
    else{q.A=q.A||speil(q.a);q.L=q.L||speil(q.l);q.f=q.f??-52;q.F=q.F??180-q.f}
    if(!q.hd)delete q.hd;return q});
  const n=e.p.length;
  e.d=e.d||(e.hold?[2100,2100]:e.o?[1050,1500]:[1500,1050]);e.s=e.s||(e.hold?[0,0]:[500,250]);
  e.q=e.q??1;e.sum=e.d.reduce((a,b)=>a+b,0)+e.s.reduce((a,b)=>a+b,0);e.m=!e.m?[]:Array.isArray(e.m)?e.m:Array(n).fill(e.m);
  if(e.v!=='f'&&e.p.every(q=>q.A===q.a))e.m=e.m.map(m=>m&&m.a&&!m.A?{...m,A:m.a}:m);      // den bakre armen går samme vei som den nærmeste
  if(e.v==='f')e.m=e.m.map(m=>({...m,...(m.a&&!m.A?{A:speil(m.a)}:{}),...(m.l&&!m.L?{L:speil(m.l)}:{})}));
}
const myk=x=>(1-Math.cos(Math.PI*x))/2;
const lin=(a,b,k)=>typeof a==='number'?a+(b-a)*k:a.map((x,i)=>x+(b[i]-x)*k);
const tre=(a,m,b,k)=>typeof a==='number'?a*(1-k)*(1-2*k)+m*4*k*(1-k)+b*k*(2*k-1):a.map((x,i)=>tre(x,m[i],b[i],k));
/* stillingen etter t millisekunder */
function naar(e,t){t%=e.sum;const n=e.p.length;for(let i=0;i<n;i++){if(t<e.s[i])return [i,0];t-=e.s[i];if(t<e.d[i])return [i,e.lin?t/e.d[i]:myk(t/e.d[i])];t-=e.d[i]}return [0,0]}
function still(e,i,k){const a=e.p[i],b=e.p[(i+1)%e.p.length],m=e.m[i]||{},r={};for(const x in a)r[x]=x in m?tre(a[x],m[x],b[x],k):lin(a[x],b[x],k);return r}

/* leddene i en stilling */
function kropp(e,q){
  const F=e.v==='f',J={},D1=q.t-q.b,D2=q.t+q.b;J.D1=D1;J.D2=D2;J.h=q.h;J.m=pol(q.h,D1,q.s/2);J.s=pol(J.m,D2,q.s/2);J.s0=J.s;
  J.nk=pol(J.s,D2+q.n,5);J.hode=q.hd?[J.s[0]+q.hd[0],J.s[1]+q.hd[1]]:pol(J.s,D2+q.n,L.h);
  J.sn=J.sf=J.s;J.hn=J.hf=J.h;
  if(F){const r=q.t-90;const hr=Math.abs(r)<45?0:r;   // står du, er hofta vannrett selv om overkroppen er på skrå
    J.sn=pol(pol(J.s,r,q.sb),q.t,q.u);J.sf=pol(pol(J.s,r+180,q.sb),q.t,q.u);J.hn=pol(J.h,hr,L.ho);J.hf=pol(J.h,hr+180,L.ho)}
  const arm=(S,v,mo,ed)=>{
    if(mo==='v'){const a=pol(S,v[0],L.u);return [a,pol(a,v[1],L.f)]}
    if(mo==='r')return [mid(S,v,.52),v.slice()];
    const fra=(x,y)=>mo==='g'?[x,y]:mo==='k'?pol(pol(S,D2,x),D2-90,y):[S[0]+x,S[1]+y];
    return v.length===4?[fra(v[0],v[1]),fra(v[2],v[3])]:ledd(S,fra(v[0],v[1]),L.u,L.f,ed)};
  const bein=(H,v,d)=>{
    if(v.length===4)return [[v[0],v[1]],[v[2],v[3]]];
    if(e.lm==='v'){const a=pol(H,v[0],L.th);return [a,pol(a,v[1],L.s)]}
    return e.lm==='r'?[mid(H,v,.5),v.slice()]:ledd(H,v,L.th,L.s,d)};
  const am=e.am||'s',ed=e.ed||-1;
  [J.aln,J.han]=arm(J.sn,q.a,am,F&&!e.ed?-1:ed);[J.alf,J.haf]=arm(J.sf,q.A,e.Am||am,F?-(e.ed||-1):ed);
  [J.kn,J.an]=bein(J.hn,q.l,1);[J.kf,J.af]=bein(J.hf,q.L,F?-1:1);
  J.tn=pol(J.an,q.f,F?5:L.ft);J.tf=pol(J.af,q.F,F?5:L.ft);
  for(const [a,t] of [['an','tn'],['af','tf']])if(J[t][1]<.7&&J[a][1]>=.7){const h=J[a][1]-.7,l=F?5:L.ft;if(h<l)J[t]=[J[a][0]+(J[t][0]<J[a][0]?-1:1)*Math.sqrt(l*l-h*h),.7]}      // tærne går ikke gjennom gulvet
  if(e.hv)J.neve=pol(J.han,q.w,5.5);
  return J}

/* ---- tegningen: en liste med streker, bakerst først. c: farge, w: bredde (0 = fylt), d: selve streken ---- */
const B={t:11.5,ua:6,fa:4.8,th:9,sh:6.4,ft:4.6,hd:7.2};
const KANT=2.4;   // den lyse kanten som skiller en arm eller et bein fra kroppen bak
const n2=x=>(Math.round(x*100)/100).toString();
const P=(...p)=>'M'+p.map(a=>n2(a[0])+' '+n2(-a[1])).join('L');
const O=(c,r)=>'M'+n2(c[0]-r)+' '+n2(-c[1])+'a'+r+' '+r+' 0 1 0 '+2*r+' 0a'+r+' '+r+' 0 1 0 '+-2*r+' 0';
const KROPPSDEL={forlar:'th',baklar:'th',innlar:'th',legg:'sh',sete:'ho',biceps:'ua',triceps:'ua',underarm:'fa',skulder:'sk',bryst:'br',mage:'ma',skramage:'si',rygg:'ry',korsrygg:'ko',trapes:'tr'};
function tegn(e,i,k,mu){
  const q=still(e,i,k),J=kropp(e,q),F=e.v==='f',on=new Set((mu||[]).map(x=>KROPPSDEL[x])),u=[];
  const x=(c,w,d,o)=>u.push({c,w,d,o}),har=n=>e.r.find(r=>r[0]===n),bl=n=>on.has(n)?'b':'k';
  const tykk=(w,...p)=>x('g',w,P(...p));
  /* redskap bak kroppen */
  for(const r of e.r){const [n,a,b,c,d]=r;
    if(n==='pute')tykk(4.6,[a,b],[c,d]);
    else if(n==='strek')x('g',2.4,P([a,b],[c,d]),.6);
    else if(n==='skinne')x('g',2,P([a,b],[c,d]),.45);
    else if(n==='benk'){x('g',2.6,P([a+5,c-2],[a+5,1])+P([b-5,c-2],[b-5,1]),.6);tykk(4.4,[a,c],[b,c])}
    else if(n==='kasse')x('g',2.4,P([a,1.2],[a,c-1.2],[b,c-1.2],[b,1.2])+'Z');
    else if(n==='vegg')x('g',2.6,P([a,1],[a,96]),.6);
    else if(n==='henger'){const s=a+(c??31);x('g',2.4,P([s,1],[s,b],[a+(c?4:0),b]),.5)}
    else if(n==='barre')x('g',2.4,P([-24,a],[22,a])+P([-20,a],[-20,1])+P([18,a],[18,1]),.55);
    else if(n==='ryggpute'){const v=J.D1+90,p=pol(J.h,v,8.4),z=pol(J.s,v,8.4);tykk(4.4,mid(p,z,-.1),mid(p,z,1.35))}
    else if(n==='klemme')x('g',0,O([a,b+5.5],3.4),.8);
    else if(n==='kabel'&&(c==='han'||c==='foran')){const lav=b<9;if(!lav)x('g',2.2,P([a,1],[a,b]),.45);x('g',0,O([a,b],2.4));if(c==='han')x('g',1.1,P([a,b],J.han),.9)}
    else if(n==='kabelf'){for(const s of [1,-1]){x('g',2.2,P([a*s,1],[a*s,b]),.45);x('g',0,O([a*s,b],2.4))}x('g',1.1,P([a,b],J.han)+P([-a,b],J.haf),.9)}
    else if(n==='benkf'){x('g',2.6,P([-6,a-3],[-6,1])+P([6,a-3],[6,1]),.6);tykk(5,[-9,a-2.4],[9,a-2.4])}
    else if(n==='benkx'){x('g',2.6,P([a+5,c-2],[a+5,1])+P([b-3,c-2],[b-3,1]),.6);tykk(4.4,[a,c],[b,c])}
    else if(n==='sete'){x('g',2.6,P([0,a-3],[0,1])+P([-9,1.4],[9,1.4]),.6);tykk(5,[-b+3,a-1],[b-3,a-1]);if(!c)tykk(9,[0,a+12],[0,a+40])}
    else if(n==='hengerf'){x('g',2.4,P([-34,1],[-34,a],[34,a],[34,1]),.5);x('g',2.8,P([-32,a],[32,a]))}
    else if(n==='nedtrekk'){x('g',2.4,P([-33,1],[-33,a],[33,a],[33,1]),.45);x('g',0,O([0,a-3],3));x('g',1.2,P([0,a-5],mid(J.haf,J.han,.5)),.9)}
  }
  if(!F){
    x('f',B.ua,P(J.s,J.alf));x('f',B.fa,P(J.alf,J.haf));x('f',B.th,P(J.h,J.kf));x('f',B.sh,P(J.kf,J.af));x('f',B.ft,P(J.af,J.tf));
    const m2=har('man'),e2=har('ende');if(m2)x('g',6,P([J.haf[0]-4.5,J.haf[1]-1],[J.haf[0]+4.5,J.haf[1]-1]),.55);if(e2)x('g',0,O(J.haf,4.2),.55);
    /* overkroppen er buet når ryggen krummes, med de blå feltene på forsiden eller baksiden */
    const a=pol(J.h,J.D1,3),b=pol(J.s,J.D2,-3.6);
    x('k',B.t,q.b?'M'+n2(a[0])+' '+n2(-a[1])+'Q'+n2(J.m[0])+' '+n2(-J.m[1])+' '+n2(b[0])+' '+n2(-b[1]):P(a,b));
    const felt=(fra,til,side)=>{const pt=v=>{const c=v<.5?pol(J.h,J.D1,v*q.s):pol(J.m,J.D2,(v-.5)*q.s);return pol(c,(v<.5?J.D1:J.D2)-90,3*side)};x('b',5.4,P(pt(fra),...(fra<.5&&til>.5?[pt(.5)]:[]),pt(til)))};
    if(on.has('br'))felt(.66,.9,1);if(on.has('ma'))felt(.16,.56,1);if(on.has('si'))felt(.18,.52,on.has('ma')?-.2:.4);
    if(on.has('ry'))felt(.32,.86,-1);if(on.has('ko'))felt(.08,.36,-1);if(on.has('tr'))felt(.84,1.02,-1);
    x('k',0,O(J.hode,B.hd));x('k',0,O(pol(J.hode,J.D2+q.n-90,B.hd*.86),1.7));
    x('h',B.th+KANT,P(mid(J.h,J.kn,.42),J.kn));x(bl('th'),B.th,P(J.h,J.kn));x(bl('sh'),B.sh,P(J.kn,J.an));x('k',B.ft,P(J.an,J.tn));
    if(on.has('ho'))x('b',0,O(J.h,5.7));
  }else{
    const bein=()=>{for(const [h,kn,an,t] of [[J.hf,J.kf,J.af,J.tf],[J.hn,J.kn,J.an,J.tn]]){if(e.fb){x('h',B.th-.6+KANT,P(mid(h,kn,.3),kn));x('h',B.sh+KANT,P(kn,an))}x(bl('th'),B.th-.6,P(h,kn));x(bl('sh'),B.sh,P(kn,an));x('k',B.ft,P(an,t))}};
    if(!e.fb&&!e.nl)bein();if(e.hb)x('k',0,O(J.hode,B.hd));
    const inn=(p,g)=>pol(p,g,1.5),r=q.t-90;
    x('kk',7,q.s<6?P(inn(J.sf,r),inn(J.sn,r+180)):P(inn(J.sf,r),inn(J.sn,r+180),J.hn,J.hf)+'Z');
    const pa=(k,o)=>pol(pol(J.h,q.t,k*q.s),r,o);
    if(on.has('br')&&q.s>6){x('b',6,P(pa(.78,3),pa(.8,6.2)));x('b',6,P(pa(.78,-3),pa(.8,-6.2)))}else if(on.has('br'))x('b',5,P(pa(1,-7),pa(1,7)));
    if(on.has('ma'))x('b',7,P(pa(.12,0),pa(.52,0)));if(on.has('si')){const [m,n]=e.fb?[.42,.8]:[.14,.5];if(!e.en)x('b',4,P(pa(m,5.6),pa(n,6.6)));x('b',4,P(pa(m,-5.6),pa(n,-6.6)))}
    if(on.has('ry'))for(const m of [1,-1])x('b',5.6,P(pa(.36,4.6*m),pa(.8,6.6*m)));
    if(on.has('tr')){x('b',4.6,P(J.nk,mid(J.nk,J.sn,.75)));x('b',4.6,P(J.nk,mid(J.nk,J.sf,.75)))}
    const ho=()=>{if(on.has('ho')){x('b',0,O(pol(J.hn,r,e.fb?3:1.6),4.4));x('b',0,O(pol(J.hf,r,e.fb?-3:-1.6),4.4))}};
    if(!e.fb)ho();else{bein();ho()}
    if(e.hk)x('h',2.6,O(J.hode,B.hd+.6));      // hodet er foran kroppen: en lys kant, så det synes
    if(!e.hb)x('k',0,O(J.hode,B.hd));
  }
  /* redskap i hendene eller på kroppen */
  for(const r of e.r){const [n,a,b]=r;
    if(n==='stang'){const c=b==='hofte'?pol(J.h,J.D1-90,8):b==='neve'?J.neve:r[3]?pol(J.han,Math.atan2(J.han[1]-J.aln[1],J.han[0]-J.aln[0])/R+90,r[3]):J.han,z=a??9.5;if(z){x('gs',0,O(c,z));x('g',2.2,O(c,z))}x('g',0,O(c,2.3))}
    else if(n==='stangf'){const c=mid(J.haf,J.han,.5),v=Math.atan2(J.han[1]-J.haf[1],J.han[0]-J.haf[0])/R,p=pol(c,v,37),z=pol(c,v+180,37);x('g',2.4,P(p,z));for(const y of [pol(c,v,31),pol(c,v+180,31)])x('g',4,P(pol(y,v+90,a),pol(y,v-90,a)))}
    else if(n==='kabel'&&b!=null&&r[3]==='an'){x('g',0,O([a,b],2.4));x('g',1.1,P([a,b],J.an),.9)}
    else if(n==='rulle')x('g',0,O(pol(mid(J.kn,J.an,.84),Math.atan2(J.an[1]-J.kn[1],J.an[0]-J.kn[0])/R+(r[3]>=90?-90:90),b+1.6),3.6));
    else if(n==='plate'){const v=q.f-90,c=pol(J.an,v+0,3.6);x('g',3.4,P(pol(c,q.f,12),pol(c,q.f,-9)))}
    else if(n==='lårpute')x('g',0,O([J.kn[0]-5,J.kn[1]+6.6],4.2));
    else if(n==='stangn'){const c=mid(J.haf,J.han,.5),y=c[1];x('g',2.8,P([-29,y-3.5],[-23,y],[23,y],[29,y-3.5]));x('g',7,P([-14,J.kn[1]+7],[14,J.kn[1]+7]))}
    else if(n==='strikk')x('g',2,P(mid(J.kf,J.af,.7),mid(J.kn,J.an,.7)));
    else if(n==='putek')for(const [kn,s] of [[J.kn,1],[J.kf,-1]])x('g',4,P([kn[0]+s*a*6.6,kn[1]-5],[kn[0]+s*a*6.6,kn[1]+7]));
    else if(n==='henger')x('g',0,O([a,b],2.8));
    else if(n==='hjul'){x('gs',0,O(J.han,6.6));x('g',2.2,O(J.han,6.6))}
  }
  /* den nærmeste armen ligger over alt annet */
  const over=!F&&Math.hypot(...[0,1].map(i=>mid(J.s,J.aln,.68)[i]-J.hode[i]))<7;   // armen går forbi øret: en kant der ville delt hodet i to. Streken blir tom, så antallet er det samme i hele bevegelsen
  const naer=(a,b)=>{const u=[b[0]-a[0],b[1]-a[1]],k=Math.max(0,Math.min(1,((J.hode[0]-a[0])*u[0]+(J.hode[1]-a[1])*u[1])/(u[0]*u[0]+u[1]*u[1])));return Math.hypot(...mid(a,b,k).map((v,i)=>v-J.hode[i]))<B.hd+4.4};
  const arm=(s,al,ha)=>{const o1=over||e.op&&naer(s,al),o2=e.op&&naer(al,ha);x('h',B.ua+KANT,o1?'M0 0':P(mid(s,al,.35),al));x('h',B.fa+KANT,o2?'M0 0':P(over?mid(al,ha,.3):al,ha));x(bl('ua'),B.ua,P(s,al));x(bl('fa'),B.fa,P(al,ha))};
  if(F){arm(J.sf,J.alf,J.haf)}
  const sk=()=>{if(on.has('sk')){x('b',0,O(J.sn,4.4));if(F&&!e.en)x('b',0,O(J.sf,4.4))}};
  arm(J.sn,J.aln,J.han);sk();if(J.neve)x('k',4.4,P(J.han,J.neve));
  for(const r of e.r){const [n]=r,H=F?[J.haf,J.han]:[J.han],v=Math.atan2(J.han[1]-J.aln[1],J.han[0]-J.aln[0])/R;
    if(n==='man'||n==='man1')x('g',6,P([J.han[0]-4.5,J.han[1]-1],[J.han[0]+4.5,J.han[1]-1]));
    else if(n==='ende')for(const h of H)x('g',0,O(h,4.4));
    else if(n==='ende1')x('g',0,O(J.han,4.8));
    else if(n==='kabel'&&r[3]==='foran')x('g',1.3,P([r[1],r[2]],J.han));
    else if(n==='grep1')x('g',0,O(J.han,3.2));
    else if(n==='hjelp'){const [a,b]=J.kn;x('g',1.7,P(J.han,[a-5,b+1],[a,b-5.6],[a+5,b+1])+'Z')}      // strikken henger som en løkke fra stanga til under kneet
    else if(n==='grep')x('g',0,O(mid(J.han,J.haf,.5),q.g));      // hendene kommer mot deg, og blir større
    else if(n==='manf')for(const h of H){x('g',2.4,P([h[0]-6,h[1]],[h[0]+6,h[1]]));x('g',3.6,P([h[0]-6,h[1]-3],[h[0]-6,h[1]+3])+P([h[0]+6,h[1]-3],[h[0]+6,h[1]+3]))}
    else if(n==='hammer')x('g',5.6,P(pol(J.han,v+90,4.6),pol(J.han,v-90,4.6)));
    else if(n==='kloss'){const w=e.am==='v'?v:-90;x('g',7,P(pol(J.han,w,-2.4),pol(J.han,w,5.4)))}
    else if(n==='kule'){const c=pol(J.han,v,7.4);x('g',1.8,O(pol(J.han,v,2),2.8));x('g',0,O(c,5.4))}
    else if(n==='ball')x('g',0,O(mid(J.han,J.haf,.5),5.6));
  }
  return {u,J,q};
}
/* området streken dekker, så figuren kan fylle bildet den får */
const NR=/-?\d*\.?\d+(?:e-?\d+)?/g;
function ramme(u,b){for(const {d,w} of u){if(d==='M0 0')continue;const h=w/2;
  if(d.includes('a')){const [x,y,r]=d.match(NR).map(Number);b[0]=Math.min(b[0],x-h);b[1]=Math.min(b[1],y-r-h);b[2]=Math.max(b[2],x+2*r+h);b[3]=Math.max(b[3],y+r+h)}
  else{const a=d.match(NR).map(Number);for(let i=0;i<a.length;i+=2){b[0]=Math.min(b[0],a[i]-h);b[2]=Math.max(b[2],a[i]+h);b[1]=Math.min(b[1],a[i+1]-h);b[3]=Math.max(b[3],a[i+1]+h)}}}return b}
const tomt=()=>[1e9,-60,-1e9,1.6];
const boks=(b,form)=>{let w=b[2]-b[0]+7,h=b[3]-b[1]+6;const cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2;if(w/h>form)h=w/form;else w=h*form;return [cx-w/2,cy-h/2,w,h]};
const el=(a,i)=>'<path class="o'+a.c+'"'+(a.w?' stroke-width="'+a.w+'"':'')+(a.o?' opacity="'+a.o+'"':'')+' d="'+a.d+'"'+(i==null?'':' data-n="'+i+'"')+'/>';
const svg=(v,inn,navn)=>'<svg class="ov" viewBox="'+v.map(x=>x.toFixed(1)).join(' ')+'"'+(navn?' role="img" aria-label="'+navn+'"':' aria-hidden="true"')+'><path class="ol" stroke-width="1.4" d="M'+(v[0]+2).toFixed(1)+' 1.6h'+(v[2]-4).toFixed(1)+'"/>'+inn+'</svg>';
/* et stille bilde av øvelsen. mu: musklene som skal være blå */
function bilde(id,{mu,form=1.15,q}={}){const e=EX[id];if(!e)return '';q=q??e.q;const u=tegn(e,Math.floor(q),q%1,mu).u;return svg(boks(ramme(u,tomt()),form),u.map(a=>el(a)).join(''))}
/* figuren i bevegelse. Den går så lenge den står på siden, og hviler når siden er skjult */
function spill(vert,id,{mu,form=1.5,rolig}={}){
  const e=EX[id];if(!e)return null;const b=tomt();
  for(let i=0;i<e.p.length;i++)for(const k of [0,.25,.5,.75])ramme(tegn(e,i,k,mu).u,b);
  const v=boks(b,form),sett=(i,k)=>tegn(e,i,k,mu).u;
  vert.innerHTML=svg(v,sett(0,0).map((a,i)=>el(a,i)).join(''));
  const D=[...vert.querySelectorAll('[data-n]')];let t=0,sist=0,gaar=!rolig,id2=0;
  const vis=()=>{const [i,k]=naar(e,t);sett(i,k).forEach((a,j)=>{if(D[j].d_!==a.d)D[j].setAttribute('d',D[j].d_=a.d)})};
  const takt=n=>{id2=0;if(!vert.isConnected||!gaar)return;t+=Math.min(60,n-sist||0);sist=n;vis();id2=requestAnimationFrame(takt)};
  const start=()=>{if(!id2){sist=0;id2=requestAnimationFrame(takt)}};
  if(gaar)start();else{t=e.s[0]+e.d[0];vis()}
  return {get gaar(){return gaar},veksle(){gaar=!gaar;if(gaar)start();return gaar},til(ms){t=ms;vis()},sum:e.sum};
}
return {EX,L,har:id=>!!EX[id],tip:id=>EX[id]?EX[id].tip:'',bilde,spill,naar,still,kropp,tegn};
});
