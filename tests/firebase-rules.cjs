// Run only against the local Realtime Database emulator.
const {initializeTestEnvironment,assertFails,assertSucceeds} = require("@firebase/rules-unit-testing");
const {readFileSync} = require("node:fs");
const {ref,get,set,serverTimestamp,remove,onDisconnect,onValue,query,orderByChild,endAt,limitToFirst} = require("firebase/database");
async function run(){
  const env = await initializeTestEnvironment({
    projectId:"demo-wmg",
    database:{host:"127.0.0.1",port:9000,rules:readFileSync("database.rules.json","utf8")}
  });
  try {
    await env.clearDatabase();
    const host=env.authenticatedContext("host").database();
    const guest=env.authenticatedContext("guest").database();
    const stranger=env.unauthenticatedContext().database();
    const at=(db,path)=>ref(db,"wmg/v2/rooms/MIX1/"+path);
    const packet=uid=>({uid,t:serverTimestamp(),j:"{}"});
    await assertFails(set(at(stranger,"pres/host"),packet("host")));
    await assertSucceeds(set(at(host,"pres/host"),packet("host")));
    await assertFails(get(at(guest,"pres")));
    await assertSucceeds(set(at(guest,"pres/guest"),packet("guest")));
    await assertFails(set(at(guest,"pres/host"),packet("guest")));
    await assertSucceeds(set(at(host,"lease"),{uid:"host",t:serverTimestamp()}));
    await assertFails(set(at(guest,"lease"),{uid:"guest",t:serverTimestamp()}));
    await assertSucceeds(set(at(host,"state"),packet("host")));
    await assertSucceeds(get(at(guest,"state")));
    await assertFails(get(ref(guest,"wmg/v2/rooms/MIX2/state")));
    await assertFails(set(at(guest,"state"),packet("guest")));
    await assertSucceeds(set(at(host,"backup"),packet("host")));
    await assertFails(get(at(guest,"backup")));
    await assertSucceeds(set(at(guest,"actions/guest"),packet("guest")));
    await assertFails(get(at(guest,"actions")));
    await assertSucceeds(get(at(host,"actions")));
    await assertSucceeds(set(at(host,"inbox/guest"),packet("host")));
    await assertSucceeds(get(at(guest,"inbox/guest")));
    await assertFails(get(at(guest,"inbox/host")));
    await assertSucceeds(remove(at(host,"lease")));
    await assertSucceeds(set(at(guest,"lease"),{uid:"guest",t:serverTimestamp()}));
    await assertSucceeds(get(at(guest,"backup")));
    await assertFails(set(at(host,"state"),packet("host")));
    const index=ref(guest,"wmg/v2/expiry");
    const mark=ref(guest,"wmg/v2/expiry/MIX1");
    await assertFails(set(mark,{t:1}));
    await assertSucceeds(set(mark,{t:serverTimestamp()}));
    await assertSucceeds(onDisconnect(ref(guest,"wmg/v2")).update({
      "expiry/MIX1":{t:serverTimestamp()},"rooms/MIX1/pres/guest":null
    }));
    await assertFails(remove(mark));
    await assertFails(get(index));
    await assertFails(get(query(index,orderByChild("t"),endAt(Date.now()),limitToFirst(100))));
    const old = Date.now()-7*3600000;
    async function seed(code, data, t=old){
      await env.withSecurityRulesDisabled(async context=>{
        const db=context.database();
        await set(ref(db,"wmg/v2/rooms/"+code),data);
        await set(ref(db,"wmg/v2/expiry/"+code),{t});
      });
    }
    const target=code=>ref(guest,"wmg/v2/rooms/"+code);
    await seed("GONE",{backup:{t:old}});
    const batch=query(index,orderByChild("t"),endAt(Math.floor(Date.now()/3600000)*3600000-21600000),limitToFirst(100));
    const result=await assertSucceeds(new Promise((resolve,reject)=>onValue(batch,resolve,reject,{onlyOnce:true})));
    if(Object.keys(result.val()).join()!=="GONE")throw Error("expiry filter");
    await assertFails(get(target("GONE")));
    await assertFails(set(target("GONE"),{state:{t:old}}));
    await assertSucceeds(set(ref(host,"wmg/v2/rooms/GONE/pres/host"),packet("host")));
    await assertFails(remove(target("GONE")));
    await assertSucceeds(remove(ref(host,"wmg/v2/rooms/GONE/pres/host")));
    await assertSucceeds(remove(target("GONE")));
    await assertSucceeds(remove(ref(guest,"wmg/v2/expiry/GONE")));
    for(const kind of ["lease","backup","state"]){
      await seed("LIVE",{[kind]:{t:Date.now()}});
      await assertFails(remove(target("LIVE")));
    }
    await seed("LIVE",{backup:{t:old}},Date.now());
    await assertFails(remove(target("LIVE")));
    console.log("OK: Firebase rules, stale cleanup, concurrent rejoin");
  } finally { await env.cleanup(); }
}
run().catch(e=>{ console.error(e);process.exitCode=1; });
