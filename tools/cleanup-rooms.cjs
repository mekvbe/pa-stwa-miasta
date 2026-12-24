// Run on a trusted scheduler with Application Default Credentials. Never in the client.
const TTL = 6 * 3600000;
function expired(room, cutoff) {
  return !!(room && !room.pres && room.backup && room.backup.t > 0 &&
    room.backup.t <= cutoff && (!room.lease || room.lease.t <= cutoff));
}
async function cleanup(rooms, now = Date.now()) {
  const cutoff = now - TTL;
  const snapshot = await rooms.orderByChild("backup/t").startAt(1).endAt(cutoff).once("value");
  const candidates = [];
  snapshot.forEach(child => {
    if (expired(child.val(), cutoff)) candidates.push(child);
  });
  let count = 0;
  for (const child of candidates) {
    // Re-check inside the transaction so a newly joined player cancels removal.
    const result = await child.ref.transaction(value => {
      if (expired(value, cutoff)) return null;
      return undefined;
    });
    if (result.committed) count++;
  }
  return count;
}
module.exports = {cleanup, expired};
if (require.main === module) {
  const {initializeApp, applicationDefault} = require("firebase-admin/app");
  const {getDatabase} = require("firebase-admin/database");
  const databaseURL = process.env.FIREBASE_DATABASE_URL;
  if (!databaseURL) throw Error("Set FIREBASE_DATABASE_URL");
  const app = initializeApp({credential:applicationDefault(),databaseURL});
  const db = getDatabase(app);
  cleanup(db.ref("wmg/v2/rooms")).then(n => console.log("Removed rooms:",n))
    .catch(e=>{ console.error(e); process.exitCode=1; }).finally(()=>db.goOffline());
}
