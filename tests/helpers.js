// Felles hjelpere for testene: lokal filtjener og simulerte Bluetooth-enheter.
const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');
const TYPES={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'};

function startServer(){
  return new Promise(res=>{
    const srv=http.createServer((q,r)=>{
      const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/,'/index.html'));
      if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
      r.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);
    }).listen(0,'127.0.0.1',()=>res({url:'http://127.0.0.1:'+srv.address().port+'/',close:()=>srv.close()}));
  });
}

/* Kjøres i siden før appen: simulert rulle, pulsbelte, Stryd og pustesensor, pluss tale og skjermlås. */
function mockDevices(){
  window.__said=[];window.__wake=0;
  Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],cancel(){},speak:u=>window.__said.push(u.text)},configurable:true});
  window.SpeechSynthesisUtterance=function(t){this.text=t};
  Object.defineProperty(navigator,'wakeLock',{value:{request:async()=>{window.__wake++;return {addEventListener(){},release:async()=>{}}}},configurable:true});
  const VP='40b50004-30b5-11e5-a151-feff819cdc90';
  const mk=u=>{const ls=[],send=dv=>ls.forEach(f=>f({target:{value:dv}}));
    const c={properties:{notify:true},addEventListener:(t,f)=>ls.push(f),readValue:async()=>new DataView(new Uint8Array([64]).buffer),writeValueWithResponse:async()=>{},
      startNotifications:async()=>{let ts=1000;
        if(u===VP)setInterval(()=>{ts+=75;const d=new DataView(new ArrayBuffer(17));d.setUint8(0,1);d.setUint32(1,ts,true);d.setUint16(5,120,true);d.setUint16(7,160,true);d.setUint16(9,150,true);send(d)},300);
        if(u===0x2ad2)setInterval(()=>{const d=new DataView(new ArrayBuffer(8));d.setUint16(0,0x44,true);d.setUint16(2,3150,true);d.setUint16(4,180,true);d.setInt16(6,210,true);send(d)},250);
        if(u===0x2a37)setInterval(()=>{const d=new DataView(new ArrayBuffer(2));d.setUint8(1,142);send(d)},500);
        if(u===0x2a53)setInterval(()=>{const d=new DataView(new ArrayBuffer(6));d.setUint8(0,1);d.setUint16(1,Math.round(12/3.6*256),true);d.setUint8(3,88);d.setUint16(4,113,true);send(d)},500);
        if(u===0x2a63)setInterval(()=>{const d=new DataView(new ArrayBuffer(4));d.setInt16(2,270,true);send(d)},500);
        return c}};
    return c};
  Object.defineProperty(navigator,'bluetooth',{value:{getAvailability:async()=>true,requestDevice:async()=>({name:'Test',addEventListener(){},gatt:{connect:async()=>({getPrimaryService:async()=>({getCharacteristic:async u=>mk(u)})})}})}});
}

/* Leser en verdi rett fra appens database i siden. */
const dbGet=(page,store,key)=>page.evaluate(([s,k])=>new Promise((res,rej)=>{const r=indexedDB.open('trakk');r.onerror=()=>rej(r.error);
  r.onsuccess=()=>{const d=r.result;if(!d.objectStoreNames.contains(s)){d.close();return res(null)}const q=k===null?d.transaction(s).objectStore(s).getAll():d.transaction(s).objectStore(s).get(k);q.onsuccess=()=>{d.close();res(q.result??null)};q.onerror=()=>rej(q.error)}}),[store,key]);

module.exports={startServer,mockDevices,dbGet,ROOT};
