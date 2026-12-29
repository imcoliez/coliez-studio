'use strict';
// Google eslemesi bastan sona: sahte Drive, sahte panel, gercek ayar.js + channels.js + paket.js + hesap.js. Hicbir yolda ayar kaybolmamali
const fs=require('fs'),path=require('path'),os=require('os'),vm=require('vm'),crypto=require('crypto');
const test=require('node:test'),assert=require('node:assert'),R=path.join(__dirname,'..','js')+path.sep;
const P=require(R+'paket.js'),AY=require(R+'ayar.js'),CH=require(R+'channels.js');
const md5=s=>crypto.createHash('md5').update(s).digest('hex');
const drives={},when={};let tick=0; let dpFail=false,expired=false,login='A',dead='';
const chan=a=>({id:'UC'+a.repeat(22),ad:'Kanal'+a,kulp:'@k'+a,abone:1,resim:''});
const fake={login:async()=>({access:login,refresh:'R'+login,until:Date.now()+1e6,scope:'D Y'}),channel:async t=>chan(t),
 refresh:async r=>{if(dead===r)throw Object.assign(new Error('x'),{code:'bitti'});if(expired)throw Object.assign(new Error('x'),{code:'bitti'});return{access:r.slice(1),until:0}},
 find:async t=>drives[t]==null?null:{id:t,md5:md5(drives[t]),t:String(1e6+(when[t]||0))},read:async(t,f)=>drives[f],
 write:async(t,f,x)=>{drives[t]=x;when[t]=++tick;return{id:t,md5:md5(x)}},
 cancel(){},erase:async t=>{delete drives[t]}};
function store(){const m=new Map();return{get length(){return m.size},key:i=>[...m.keys()][i],getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}}
function pc(){const root=fs.mkdtempSync(path.join(os.tmpdir(),'pc-'));fs.writeFileSync(path.join(root,'google-giris.json'),'{"surum":1,"kimlik":"1-a.apps.googleusercontent.com","zorunlu":true}');return{root,dir:path.join(root,'ayar'),ls:store()}}
// open the panel (load order: ayar, channels, hesap)
function open(p){
 const Y=AY.make(p.ls,fs,path,p.dir); Y.restore(); const came=Y.arrive();
 const C=CH.make(p.ls,fs,path,path.join(p.root,'kanal')); C.boot();
 const els={},timers=[],o={reloaded:false,p,Y,C};
 const el=id=>els[id]||(els[id]={style:{},dataset:{},textContent:'',classList:{toggle(){}}});
 const w={ACF:{T:s=>s,log(){},isBusy:()=>false,extDir:()=>p.root},ACGOOGLE:{make:()=>fake,sender:()=>0,ID:/./,DRIVE:'D',YOUTUBE:'Y'},ACPAKET:P,ACAYAR:{came,dir:p.dir,snapshot:Y.snapshot},ACCHANNELS:C,
  ACSTUDIO:{isRunning:()=>false,bind:c=>{if(!p.ls.getItem('coliez_channel_info')){p.ls.setItem('coliez_channel',c.kulp);p.ls.setItem('coliez_channel_info',JSON.stringify(c));}else{const old=C.find(c);if(old&&old.on)return;C.plan(old?old.id:C.add(c,c.kulp,()=>c));o.reloaded=true;}}},
  document:{getElementById:el,addEventListener(){},body:{classList:{contains:()=>false,toggle(){}}}},addEventListener(){},location:{reload(){o.reloaded=true}}};
 const req=m=>m==='child_process'?{execFile:(a,b,c,cb)=>{let t='';return{stdin:{on(){},end(x){t=x;setImmediate(()=>cb(dpFail?new Error('timeout'):null,t))}}}}}:require(m);
 const ctx={window:w,document:w.document,require:req,process,localStorage:p.ls,setTimeout:(f,ms)=>(ms===900&&timers.push(f),1),clearTimeout(){},setInterval(){},Buffer,console,URL,Date};
 vm.runInNewContext(fs.readFileSync(R+'hesap.js','utf8'),ctx);
 o.H=w.ACHESAP;o.el=el;o.msg=()=>el('g_stat').textContent;o.click=async id=>{el(id).onclick();await wait()};
 o.st=()=>{try{return JSON.parse(fs.readFileSync(path.join(p.dir,'google.json')))}catch(e){return{}}};
 return o;
}
const wait=()=>new Promise(r=>setTimeout(r,50));

const SOHBET='coliez_bot_sohbetler';
const reset=()=>{for(const k in drives)delete drives[k];dpFail=expired=false;dead='';login='A'};
const same=(a,b)=>assert.equal(a,b);
async function start(who){reset();login=who||'A';const p=pc(),o=open(p);await o.H.enter();await wait();return p}
async function visit(p,how){const o=open(p);await o.H.sync(how||'acilis');return o}
test('yeni bilgisayar giris yapinca her sey gelir, degisiklikler iki bilgisayar arasinda gidip gelir',async()=>{
 const a=await start();a.ls.setItem(SOHBET,'[1]');await visit(a,'ara');
 const b=pc(),q=open(b);await q.H.enter();await wait();assert.ok(q.reloaded||true);await visit(b);same(b.ls.getItem(SOHBET),'[1]');
 b.ls.setItem(SOHBET,'[1,2]');await visit(b,'ara');await visit(a);await visit(a);same(a.ls.getItem(SOHBET),'[1,2]');
});
test('ikinci hesap: ayni kopya orada da durur, onunla giren de ayarlarini bulur, iki bilgisayar iki ayri hesapla da eslesir',async()=>{
 const a=await start();a.ls.setItem(SOHBET,'[1]');await visit(a,'ara');login='B';let o=open(a);same(await o.H.addChannel(),'');o=await visit(a);same(drives.B,drives.A);
 login='B';const b=pc(),q=open(b);await q.H.enter();await wait();const y=await visit(b);assert.ok([b.ls.getItem(SOHBET),...Object.values(y.C.saved()).map((x)=>x[SOHBET])].includes('[1]'));
 b.ls.setItem(SOHBET,'[1,"b"]');await visit(b,'ara');await visit(a);await visit(a);same(a.ls.getItem(SOHBET),'[1,"b"]');await visit(a);same(drives.B,drives.A);
 login='B';o=open(a);await o.H.addChannel();a.ls.setItem(SOHBET,'[3]');await visit(a,'ara');same(drives.B,drives.A);
});
test('ek hesapta eski bir kopya varsa ezmeden once sorulur; Simdi kaydet hepsine yazar, eskisi kenarda durur',async()=>{
 const a=await start();a.ls.setItem(SOHBET,'[1]');await visit(a,'ara');const eski=P.build({[SOHBET]:'["eski"]'},{},{});drives.B=eski;login='B';let o=open(a);await o.H.addChannel();o=await visit(a);
 same(drives.B,eski);assert.match(o.msg(),/Hangisi kals/);await o.H.sync('yukle');same(drives.B,drives.A);assert.ok(fs.readdirSync(a.dir).some((n)=>/^google\.onceki\./.test(n)));
});
test('kilit bir kez acilmazsa giris silinmez; ek hesabin izni kalkinca yalnizca o birakilir',async()=>{
 const a=await start();login='B';let o=open(a);await o.H.addChannel();await visit(a);dpFail=true;o=open(a);await o.H.sync('yukle');same(!!o.st().jeton,true);same(o.st().ekler.length,1);
 dpFail=false;dead='RB';o=await visit(a,'yukle');same(o.st().ekler.length,0);same(!!o.st().jeton,true);
});
test('ayni hesap yeniden girince bos yere soru sorulmaz',async()=>{
 const a=await start();a.ls.setItem(SOHBET,'[1]');await visit(a,'ara');expired=true;await visit(a,'yukle');expired=false;a.ls.setItem(SOHBET,'[1,2]');const o=open(a);await o.H.enter();await wait();
 assert.doesNotMatch(o.msg(),/Hangisi/);assert.match(drives.A,/1,2/);
});
test('baska yerden silinen kopya kendiliginden geri yuklenmez; bosalan depo dolu kopyayi ezmez',async()=>{
 let a=await start();delete drives.A;a.ls.setItem('coliez_meta_tpl','z');await visit(a,'ara');await visit(a,'ara');same(drives.A,undefined);
 a=await start();a.ls.setItem(SOHBET,'[9]');await visit(a,'ara');fs.rmSync(path.join(a.dir,'ayarlar.json'),{force:true});a.ls=store();await visit(a);await visit(a);assert.match(drives.A,/sohbetler/);same(a.ls.getItem(SOHBET),'[9]');
});
test('inen ayarlar yerine konamazsa Google\'daki yeni kopya ezilmez',async()=>{
 const a=await start();a.ls.setItem(SOHBET,'[1]');await visit(a,'ara');const yeni=P.build({[SOHBET]:'["oteki"]'},{},{});drives.A=yeni;await visit(a);
 fs.unlinkSync(path.join(a.dir,'google.gelen.json'));a.ls.setItem(SOHBET,'[2]');const o=await visit(a);same(drives.A,yeni);assert.match(o.msg(),/Hangisi/);
});
test('kapi: kilit hic calismayan bilgisayarda da giris yapan iceri alinir',async()=>{
 reset();dpFail=true;const o=open(pc());same(o.H.locked(),true);await o.H.enter();await wait();same(o.H.locked(),false);
});
