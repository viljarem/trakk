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

/* Kjøres i siden før appen: tale og skjermlås som kan avleses, og simulerte sensorer.
   Bluetooth-delen etterligner Chrome der det betyr noe for appen: samme enhetsobjekt hver gang en enhet velges, nye tjenester og kanaler
   etter hver tilkobling, brudd som kommer som hendelse, tilkoblinger som feiler, henger eller avbrytes, tilgang bare til tjenester som er
   bedt om, og en rulle som svarer på hver kommando og krever at appen har bedt om kontroll. Testene styrer enhetene med window.__bt. */
function mockDevices(){
  window.__said=[];window.__wake=0;window.__awake=false;
  Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],cancel(){},speak:u=>{if(u.text.trim())window.__said.push(u.text)}},configurable:true});
  window.SpeechSynthesisUtterance=function(t){this.text=t};
  Object.defineProperty(navigator,'wakeLock',{value:{request:async()=>{window.__wake++;window.__awake=true;return {addEventListener(){},release:async()=>{window.__awake=false}}}},configurable:true});

  const VP=n=>'40b5000'+n+'-30b5-11e5-a151-feff819cdc90',ZW=n=>'0000000'+n+'-19ca-4651-86e5-fa29dcdd09d1',DI='000018ef-5348-494d-414e-4f5f424c4500',DC='00002ac2-5348-494d-414e-4f5f424c4500';
  const hex=u=>typeof u==='number'?u.toString(16).padStart(4,'0'):String(u).toLowerCase();
  const dv=(n,f)=>{const d=new DataView(new ArrayBuffer(n));f(d);return d},by=a=>new DataView(Uint8Array.from(a).buffer);
  const wait=ms=>new Promise(r=>setTimeout(r,ms)),err=(name,m)=>new DOMException(m,name);
  const GONE=w=>err('NetworkError','GATT Server is disconnected. Cannot '+w+'. (Re)connect first with `device.gatt.connect`.');
  const battery=p=>({'2a19':{read:()=>by([p])}}),power=w=>dv(4,d=>d.setInt16(2,w,true));
  let ts=1000;
  /* rulla: svarer [0x80, kommando, kode] på hver kommando. 5 = har ikke kontroll */
  const ftms=(D,c,b)=>{
    if(D.pending)D.overlap++;
    if(D.ctl==='mute')return;
    D.pending=true;let code=1;
    if(b[0]===0){if(D.ctl==='deny')code=5;else D.owned=true}else if(!D.owned)code=5;else if(D.refuse===b[0])code=2;else if(D.bratt&&b[0]===0x11&&Math.abs((b[3]|b[4]<<8)<<16>>16)>D.bratt*100)code=3;
    if(code===1&&b[0]===0x05)D.watts=b[1]|b[2]<<8;if(code===1&&b[0]===1)D.owned=false;
    const n=D.link;setTimeout(()=>{if(D.link!==n)return;D.pending=false;c.fire(by([0x80,b[0],code]))},D.ackMs)};
  /* Click: svarer med «RideOn» og to byte på kanal 4 */
  const rideOn=(s,...end)=>(D,c,b)=>{if(String.fromCharCode(...b.slice(0,6))==='RideOn'&&!D.deaf)setTimeout(()=>D.chars[s+'/'+ZW(4)]?.fire(by([...b.slice(0,6),...end])),20)};
  const DEF={
    hr:{name:'HRM-Dual',adv:['180d'],svc:{'180d':{'2a37':{every:500,data:D=>by([0,D.bpm??142])}},'180f':battery(80)}},
    pm:{name:'4iiii 123',adv:['1818'],svc:{'1818':{'2a63':{every:500,data:D=>power(D.w??205)}},'180f':battery(55)}},
    ck:{name:'Zwift Click',mfr:0x094a,ad:[9],svc:{'180a':{'2a26':{read:D=>by([...(D.fw||'1.1.0')].map(c=>c.charCodeAt()))}},[ZW(1)]:{[ZW(2)]:{every:1000,data:D=>D.old?null:by([0x15,0])},[ZW(3)]:{write:rideOn(ZW(1),1,3)},[ZW(4)]:{}}}},
    c2:{name:'Zwift Click',mfr:0x094a,ad:[10,1],svc:{fc82:{[ZW(2)]:{},[ZW(3)]:{write:rideOn('fc82',2,3)},[ZW(4)]:{}},'180a':{'2a26':{read:()=>by([...'1.2.0'].map(c=>c.charCodeAt()))}}}},      // v2, den høyre av de to løse knappene
    cv:{name:'Zwift Click',mfr:0x094a,ad:[11,1],svc:{fc82:{[ZW(2)]:{},[ZW(3)]:{},[ZW(4)]:{}}}},      // den venstre: låst, og sender ingenting
    di:{name:'RDR8150',svc:{[DI]:{[DC]:{read:()=>by([0x21,0xf0,0xf0,0xf0,0xf0])}}}},
    vp:{name:'TYME-1A2B',svc:{[VP(0)]:{[VP(1)]:{},[VP(4)]:{every:1000,data:D=>{D.k=(D.k||0)+1;if(D.k%3)return by([2,0,0,0,0,0,0,0,0,0,0,0,0]);   // hvert tredje sekund et pust, ellers bevegelsesdata
      ts+=75;return dv(17,d=>{d.setUint8(0,1);d.setUint32(1,ts,true);d.setUint16(5,120,true);d.setUint16(7,160,true);d.setUint16(9,150,true)})}},[VP(7)]:{}},'180f':battery(64)}},
    st:{name:'Stryd',adv:['1814'],svc:{'1814':{'2a53':{every:500,data:()=>dv(6,d=>{d.setUint8(0,1);d.setUint16(1,Math.round(12/3.6*256),true);d.setUint8(3,88);d.setUint16(4,113,true)})}},'1818':{'2a63':{every:500,data:()=>power(270)}},'180f':battery(90)}},
    th:{name:'TymeHR 1234567',adv:['180d'],svc:{'180d':{'2a37':{every:500,data:()=>by([0,99])}}}},
    tr:{name:'SUITO 1234',adv:['1826','1818'],svc:{'1826':{
      '2ad2':{every:250,data:D=>dv(8,d=>{d.setUint16(0,0x44,true);d.setUint16(2,3150,true);d.setUint16(4,180,true);d.setInt16(6,D.w??210,true)})},
      '2ad8':{read:D=>dv(6,d=>{d.setInt16(0,0,true);d.setInt16(2,D.max||1900,true);d.setUint16(4,1,true)})},'2ad9':{write:ftms}},'1818':{'2a63':{every:500,data:()=>power(212)}}}},
  };
  class Char extends EventTarget{
    constructor(D,u,def){super();this.D=D;this.uuid=u;this.def=def;this.link=D.link;this.value=null;this.on=false;this.busy=false;this.properties={notify:!!def.every||!def.read&&!def.write,indicate:!!def.write||u===DC,read:!!def.read,write:!!def.write}}
    async op(what,f){if(this.busy)throw err('NetworkError','GATT operation already in progress.');this.busy=true;
      try{if(this.link!==this.D.link||!this.D.up)throw GONE('perform GATT operations');await wait(this.D.opMs);if(this.link!==this.D.link||!this.D.up)throw GONE('perform GATT operations');return f()}finally{this.busy=false}}
    fire(v){if(this.on&&this.D.up&&this.link===this.D.link&&!this.D.silent){this.value=v;this.dispatchEvent(new Event('characteristicvaluechanged'))}}
    startNotifications(){return this.op('n',()=>{if(!this.on){this.on=true;if(this.def.every)this.D.timers.push(setInterval(()=>{const v=this.def.data(this.D);if(v)this.fire(v)},this.def.every))}return this})}
    readValue(){return this.op('r',()=>this.value=this.def.read(this.D))}
    write(b){const a=[...new Uint8Array(b.buffer||b,b.byteOffset||0,b.byteLength)];return this.op('w',()=>{this.D.writes.push({t:Date.now(),b:a});this.def.write&&this.def.write(this.D,this,a)})}
    writeValueWithResponse(b){return this.write(b)}
    writeValueWithoutResponse(b){return this.write(b)}
  }
  const bt=window.__bt={dev:{},pick:null,cancel:false,asked:[],hold:null,
    /* brudd: enheten forsvinner. back: den er i nærheten igjen, og en tilkobling som venter, går gjennom */
    drop(k){const D=bt.dev[k];D.range=false;D.cut()},
    back(k){const D=bt.dev[k];D.range=true;D.wake&&D.wake()},
    blip(k){bt.dev[k].cut()},
    char(k,s,c){return bt.dev[k].chars[hex(s)+'/'+hex(c)]},
    emit(k,s,c,a){bt.char(k,s,c).fire(by(a))},
    ck(plus,minus){bt.emit('ck',ZW(1),ZW(2),[0x37,0x08,plus?0:1,0x10,minus?0:1])},
    /* v2: ett 32-bits tall der en nedtrykt knapp er 0 */
    c2(mask){let v=~mask>>>0;const a=[0x23,0x08];while(v>127){a.push(v%128|128);v=Math.floor(v/128)}bt.emit('c2',0xfc82,ZW(2),[...a,v])},
    di(...a){bt.emit('di',DI,DC,a)},
    vp(a){bt.emit('vp',VP(0),VP(4),a)}};
  for(const [key,def] of Object.entries(DEF)){
    /* up = tilkoblet, range = i nærheten, failN = så mange tilkoblinger som feiler, hang = svarer aldri, seig = en tilkobling som venter, lar seg ikke avbryte (som i eldre Chrome), tyst = tjenestene kommer aldri, live = antall connect() som venter samtidig */
    const D=bt.dev[key]={key,def,up:false,link:0,range:true,failN:0,hang:false,n:0,live:0,maxLive:0,opMs:4,ackMs:20,timers:[],chars:{},writes:[],overlap:0,ctl:'ok',owned:false,pending:false,allowed:new Set(),silent:false,mode:'mac'};
    const dev=D.dev=Object.assign(new EventTarget(),{id:'id-'+key,name:def.name});
    D.cut=()=>{if(!D.up)return;D.up=false;dev.gatt.connected=false;D.link++;D.owned=D.pending=false;D.timers.forEach(clearInterval);D.timers=[];D.chars={};dev.dispatchEvent(new Event('gattserverdisconnected'))};
    dev.gatt={device:dev,connected:false,
      async connect(){
        D.n++;if(D.up)return this;
        D.live++;D.maxLive=Math.max(D.maxLive,D.live);
        try{
          if(D.mode==='android'&&!D.range){await wait(20);throw err('NetworkError','Bluetooth Device is no longer in range.')}
          await new Promise((res,rej)=>{D.abort=()=>rej(err('AbortError','Connection attempt was cancelled.'));
            const go=()=>{if(D.hang||!D.range)return;setTimeout(()=>{if(D.failN>0){D.failN--;rej(err('NetworkError','Connection Error: Connection attempt failed.'))}else res()},30)};D.wake=go;go()});
          D.up=true;this.connected=true;D.link++;return this;
        }finally{D.live--;D.abort=D.wake=null}},
      disconnect(){D.offs=(D.offs||0)+1;if(D.up)D.cut();else if(D.abort&&!D.seig)D.abort()},
      async getPrimaryService(u){
        const s=hex(u);if(!D.up)throw GONE('retrieve services');if(D.tyst>0){D.tyst--;await new Promise(r=>dev.addEventListener('gattserverdisconnected',r,{once:true}))}await wait(D.opMs);if(!D.up)throw GONE('retrieve services');
        if(!D.allowed.has(s))throw err('SecurityError','Origin is not allowed to access the service. Tip: Add the service UUID to \'optionalServices\' in requestDevice() options.');
        if(!def.svc[s]||D.noSvc===s)throw err('NotFoundError','No Services matching UUID '+s+' found in Device.');
        const link=D.link;
        return {uuid:s,device:dev,async getCharacteristic(c){const h=hex(c);if(link!==D.link)throw GONE('retrieve characteristics');await wait(D.opMs);if(link!==D.link)throw GONE('retrieve characteristics');
          const x=def.svc[s][h];if(!x)throw err('NotFoundError','No Characteristics matching UUID '+h+' found in Service with UUID '+s+'.');
          return D.chars[s+'/'+h]=D.chars[s+'/'+h]||new Char(D,h,x)}}}};
  }
  const hit=(D,f)=>(!f.services||f.services.every(u=>(D.def.adv||[]).includes(hex(u))))&&(!f.namePrefix||D.def.name.startsWith(f.namePrefix))&&(!f.manufacturerData||f.manufacturerData.some(m=>m.companyIdentifier===D.def.mfr&&[...(m.dataPrefix||[])].every((x,i)=>(D.def.ad||[])[i]===x)));
  Object.defineProperty(navigator,'bluetooth',{configurable:true,value:{getAvailability:async()=>true,async requestDevice(o){
    bt.asked.push(o);bt.open=(bt.open||0)+1;bt.maxOpen=Math.max(bt.maxOpen||0,bt.open);try{if(bt.hold)await bt.hold;
    if(bt.fail){const e=bt.fail;bt.fail=null;throw err(e[0],e[1])}
    const shown=Object.values(bt.dev).filter(D=>o.filters.some(f=>hit(D,f))&&!(o.exclusionFilters||[]).some(f=>hit(D,f))),D=bt.pick?shown.find(x=>x.key===bt.pick):shown[0];
    bt.shown=shown.map(x=>x.key);if(bt.cancel||!D)throw err('NotFoundError','User cancelled the requestDevice() chooser.');
    for(const u of [...(o.optionalServices||[]),...o.filters.flatMap(f=>f.services||[])])D.allowed.add(hex(u));
    return D.dev}finally{bt.open--}}}});
}

/* Leser en verdi rett fra appens database i siden. */
const dbGet=(page,store,key)=>page.evaluate(([s,k])=>new Promise((res,rej)=>{const r=indexedDB.open('trakk');r.onerror=()=>rej(r.error);
  r.onsuccess=()=>{const d=r.result;if(!d.objectStoreNames.contains(s)){d.close();return res(null)}const q=k===null?d.transaction(s).objectStore(s).getAll():d.transaction(s).objectStore(s).get(k);q.onsuccess=()=>{d.close();res(q.result??null)};q.onerror=()=>rej(q.error)}}),[store,key]);

module.exports={startServer,mockDevices,dbGet,ROOT};
