// Skriver også versjon.txt fra VER, så apper som står åpne ser at det finnes en ny versjon.
// Kontrollsummene i index.html for filene som hentes ved behov (plan/). «npm run sum» oppdaterer dem, og npm test sjekker at de stemmer.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const ROOT=path.join(__dirname,'..'),IDX=path.join(ROOT,'index.html'),RE=/'(plan\/[\w.]+)':'(\w+)'/g;
const sum=f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT,f))).digest('hex');      // hele summen: nettleseren sjekker fila mot den (integrity)
const VTXT=path.join(ROOT,'versjon.txt'),ver=()=>fs.readFileSync(IDX,'utf8').match(/const VER='([\d.]+)'/)[1];
const verOk=()=>fs.existsSync(VTXT)&&fs.readFileSync(VTXT,'utf8').trim()===ver();
/* filene som har feil sum: [navn, sum i index.html, riktig sum] */
const stale=()=>[...fs.readFileSync(IDX,'utf8').matchAll(RE)].map(m=>[m[1],m[2],fs.existsSync(path.join(ROOT,m[1]))?sum(m[1]):'mangler']).filter(x=>x[1]!==x[2]);
if(require.main===module){
  const s=fs.readFileSync(IDX,'utf8').replace(RE,(a,f,v)=>fs.existsSync(path.join(ROOT,f))?`'${f}':'${sum(f)}'`:a);
  if(s!==fs.readFileSync(IDX,'utf8')){fs.writeFileSync(IDX,s);console.log('Kontrollsummene er oppdatert')}else console.log('Kontrollsummene stemmer');
  if(!verOk()){fs.writeFileSync(VTXT,ver()+'\n');console.log('versjon.txt er oppdatert')}
}
module.exports={stale,verOk};
