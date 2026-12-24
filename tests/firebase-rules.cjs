// Run only against the local Realtime Database emulator.
const {initializeTestEnvironment,assertFails,assertSucceeds} = require("@firebase/rules-unit-testing");
const {readFileSync} = require("node:fs");
const {ref,get,set,serverTimestamp,remove} = require("firebase/database");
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
    console.log("OK: Firebase rules");
  } finally { await env.cleanup(); }
}
run().catch(e=>{ console.error(e);process.exitCode=1; });
