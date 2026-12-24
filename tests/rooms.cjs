// node tests/rooms.cjs. No Firebase project is contacted.
const vm = require("node:vm");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const read = p => fs.readFileSync(p, "utf8");

function fakeFirebase() {
  const parent = window.parent;
  const store = parent.records ||= new Map();
  const watchers = parent.watchers ||= new Set();
  const uid = location.pathname.slice(1);
  const snap = (key, v) => ({key, val: () => v ?? null});
  function ref(path) {
    const key = path.split("/").pop();
    return {
      child: k => ref(path + "/" + k),
      orderByChild: () => ({endAt:()=>({limitToFirst:()=>({once:async()=>snap("expiry",{OLD1:{t:1}})})})}),
      onDisconnect: () => ({remove: async () => {},update:async()=>{}}),
      on(event, cb) {
        watchers.add({path, event, cb, uid});
        if (event === "value") cb(snap(key, path === ".info/connected" || store.get(path)));
        if (event === "child_added") for (const [k,v] of store)
          if (k.slice(0,k.lastIndexOf("/")) === path) cb(snap(k.split("/").pop(),v));
      },
      off(event, cb) {
        for (const h of watchers) if (h.cb === cb) watchers.delete(h);
      },
      once: async () => snap(key, store.get(path)),
      async transaction(fn) {
        const val = fn(store.get(path) || null);
        if (!val) return {committed:false};
        await this.set(val);
        return {committed:true};
      },
      remove() { return this.set(null); },
      async set(value) {
        if (window.deny) throw Error("permission denied");
        if (value) value = {...value,t:Date.now()};
        const old = store.get(path);
        if (!value) store.delete(path); else store.set(path,value);
        for (const h of [...watchers]) {
          if (path === h.path && h.event === "value") h.cb(snap(key,value));
          if (h.path === path.slice(0,path.lastIndexOf("/")) &&
              h.event === (!value ? "child_removed" : old ? "child_changed" : "child_added"))
            h.cb(snap(key,value || old));
        }
      }
    };
  }
  window.WMG_FIREBASE = {apiKey:"mock",databaseURL:"mock"};
  window.firebase = {
    database:{ServerValue:{TIMESTAMP:1}},auth:{},
    initializeApp:()=>({database:()=>({ref}),auth:()=>({
      setPersistence:async()=>{},signInAnonymously:async()=>({user:{uid}})
    })})
  };
  if (uid === "tv") localStorage.setItem("wmg.tvcode",JSON.stringify("MIX1"));
  else localStorage.setItem("wmg.phone",JSON.stringify({
    code:uid === "other" ? "MIX2" : "MIX1", role:"player",joined:true,name:uid,ja:Date.now()
  }));
}

// Each device runs the real transport, election, game and payload code.
// Stub the DOM, audio, clock and Firebase. No credentials or external services.
let time=1700000000000;
const parent={}, devices=new Map();
const noop=()=>{};
const element=new Proxy(noop,{get:(_,key)=>key==="then"?undefined:element,apply:()=>element});
const source=read("index.html").split("<script>").pop().split("</script>")[0]
  .replace("var TEST = false;", "var TEST = true;")
  .replace("  route();", `
    renderHost=renderPhone=renderChips=renderTv=renderTvWait=tvStatus=wakeWant=
      syncSfxVol=setMusic=playCues=pbSync=paintLive=()=>{};
    window.probe={state:()=>PT,tv:()=>T,priv:()=>PP,action:phoneDo,
      quiz(){_S.app="quiz"; _S.cfg.quiz.cat="pack"; quizStart(); _S.quiz.score=[4,8]; _S.quiz.run=true; changed();}};
    route();`);
function add(name,code="MIX1") {
  const timers=[], storage=new Map();
  const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
  function schedule(fn,ms=0,repeat=false) {
    const t={fn,ms:Math.max(ms,1),at:time+Math.max(ms,1),repeat};
    timers.push(t);
    return t;
  }
  const ctx=vm.createContext({
    parent,console,TextEncoder,TextDecoder,URL,URLSearchParams,crypto,queueMicrotask,
    Date:class extends Date {static now(){return time;}},
    navigator:{},localStorage,sessionStorage:localStorage,document:element,
    location:{pathname:"/"+name,hash:name==="tv"?"#tv":"#graj",search:"",reload(){throw Error("unexpected reload");}},
    addEventListener:noop, requestAnimationFrame:noop,fetch:async()=>({ok:false}),
    setInterval:(fn,n)=>schedule(fn,n,true),setTimeout:schedule,
    clearTimeout:t=>{if(t)t.at=Infinity;}, clearInterval:t=>{if(t)t.at=Infinity;},
    performance:{now:()=>time},matchMedia:()=>({matches:false})
  });
  ctx.window=ctx;
  vm.runInContext("("+fakeFirebase+")()",ctx);
  if(name!=="tv")localStorage.setItem("wmg.phone",JSON.stringify({
    code,role:"player",joined:true,name,ja:time
  }));
  vm.runInContext(read("net-firebase.js"),ctx);
  vm.runInContext(source,ctx,{filename:"index.js"});
  devices.set(name,timers);
  return ctx;
}
async function advance(ms) {
  const end=time+ms;
  while(time<end){
    await new Promise(setImmediate);
    time+=50;
    for(const timers of devices.values()) for(const t of timers) if(t.at<=time) {
      t.at=t.repeat?time+t.ms:Infinity;
      t.fn();
    }
  }
  await new Promise(setImmediate);
}
(async()=>{
  const a=add("Ala");
  await advance(200);
  parent.records.set("wmg/v2/rooms/OLD1",{t:1});
  const b=add("Ola"),tv=add("tv"),other=add("other","MIX2");
  await advance(4100);
  assert.equal(parent.records.has("wmg/v2/rooms/OLD1"),false);
  assert.equal(a.__wmg.engine(),true);
  assert.equal(b.__wmg.engine(),false);
  assert.equal(a.__wmg.S().roster.length,2);
  assert.equal(other.__wmg.S().roster.length,1);
  a.probe.quiz();
  await advance(1200);
  assert.equal(tv.probe.tv().app,"quiz");
  assert.equal(b.probe.state().app,"quiz");
  const key=a.__wmg.S().quiz.key;
  assert.ok(key);
  const room=await a.claude.use("room");
  const guest=await b.claude.use("room");
  assert.equal(await guest.claim("MIX1"),null);
  await assert.rejects(guest.emit("state",{code:"MIX1"}));
  b.probe.action("test",key,1);
  await advance(100);
  const base="wmg/v2/rooms/MIX1/";
  assert.ok(parent.records.get("wmg/v2/expiry/MIX1").t);
  assert.equal(JSON.parse(parent.records.get(base+"pres/Ola").j).act,undefined);
  assert.equal(JSON.parse(parent.records.get(base+"actions/Ola").j).v,1);
  assert.ok(a.__wmgNet.stats.dropped>0);
  const data={code:"MIX1",to:"ola",recipient:"Ola",e:a.__wmg.payload().e,d:{test:"x".repeat(5000)}};
  await room.emit("priv",data);
  assert.equal(b.probe.priv().test.length,5000);
  assert.equal(other.probe.priv(),null);
  a.deny=true;
  await assert.rejects(room.emit("priv",data),e=>e.code==="firebase_denied");
  a.deny=false;
  await assert.rejects(room.emit("state",{code:"MIX2"}));
  assert.ok(other.__wmgNet.stats.dropped>0);
  // Freeze the first tab without a pagehide or presence cleanup.
  devices.delete("Ala");
  for (const w of parent.watchers) if (w.uid==="Ala") parent.watchers.delete(w);
  await advance(5000);
  assert.equal(b.__wmg.engine(),false);
  await advance(13000);
  assert.equal(b.__wmg.engine(),true);
  const restored=b.__wmg.S().quiz;
  assert.equal(restored.key,key);
  assert.equal(restored.score.join(","),"4,8");
  assert.ok(restored.t>0 && restored.run);
  console.log("OK: 2 rooms, TV, private delivery >4 KiB, denied write, idle deduplication, quiz failover and timer");
})().catch(e=>{ console.error(e);process.exitCode=1; });

const {expired} = require("../tools/cleanup-rooms.cjs");
assert.equal(expired({backup:{t:1}},2),true);
assert.equal(expired({backup:{t:1},pres:{a:{}}},2),false);
assert.equal(expired({backup:{t:1},lease:{t:3}},2),false);
assert.equal(expired({backup:{t:3}},2),false);
