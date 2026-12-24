/* Firebase 8.x. Każda karta ma własne anonimowe konto. */
(() => {
  "use strict";
  const cfg = window.WMG_FIREBASE || {};
  const sdk = window.firebase;
  const ok = !!(cfg.databaseURL && cfg.apiKey && sdk && sdk.database && sdk.auth);
  const net = window.__wmgNet = {ok, why: cfg.apiKey ? "sdk" : "config"};
  window.claude = {use: async name => name === "room" && ok ? room : null};
  if (!ok) return;

  const app = sdk.initializeApp(cfg);
  const db = app.database(), auth = app.auth();
  const TS = sdk.database.ServerValue.TIMESTAMP;
  const ROOT = "wmg/v2";
  const LEASE = 14000, MAX_AGE = 6 * 3600000;
  let offset = 0, online = false, session = null, login;
  const now = () => Date.now() + offset;
  const handlers = {priv: [], state: [], peers: [], connection: []};
  const stats = {maxEv: {}, evCount: 0, dropped: 0};
  Object.assign(net, {db, root: ROOT, stats});
  const normalize = e => ({
    code: /permission/i.test(e.code || e.message) ? "firebase_denied" : e.code || "firebase_error",
    message: String(e.message || e)
  });
  function notify(k, value, error) {
    for (const h of handlers[k]) {
      try {
        if (error) { if (h.err) h.err(normalize(error)); }
        else h.fn(value);
      } catch (e) { console.error("[net]", e); }
    }
  }
  function subscribe(k, fn, err) {
    const h = {fn, err};
    handlers[k].push(h);
    return () => { handlers[k] = handlers[k].filter(x => x !== h); };
  }
  function signIn() {
    if (!login) login = auth.setPersistence("none")
      .then(() => auth.signInAnonymously()).then(r => r.user.uid)
      .catch(e => { login = null; throw e; });
    return login;
  }
  function unpack(v) {
    if (!v || typeof v.j !== "string") return null;
    try { return JSON.parse(v.j); } catch (_) { return null; }
  }
  function members(s, joined = [], left = []) {
    const peers = Array.from(s.people, ([peer, p]) => ({peer, presence: p, you: peer === s.uid}));
    notify("peers", {peers, joined, left});
  }
  function listen(s, path, event, fn) {
    const ref = s.ref.child(path);
    const cb = snap => { if (s === session) fn(snap); };
    ref.on(event, cb, e => { if (s === session) notify("connection", false, e); });
    s.off.push(() => ref.off(event, cb));
  }
  function bind(s) {
    const take = snap => {
      const v = snap.val(), p = unpack(v);
      if (!p || p.code !== s.code) return;
      const isNew = !s.people.has(snap.key);
      if (s.actions.has(snap.key)) p.act = s.actions.get(snap.key);
      s.people.set(snap.key, p);
      members(s, isNew ? [snap.key] : []);
    };
    listen(s, "pres", "child_added", take);
    listen(s, "pres", "child_changed", take);
    listen(s, "pres", "child_removed", snap => {
      if (s.people.delete(snap.key)) members(s, [], [snap.key]);
    });
    function receive(topic, snap) {
      const v = snap.val(), data = unpack(v);
      if (!data || v.uid === s.uid || now() - v.t > 12000 || data.code !== s.code) return;
      if (topic === "photo") {
        if ((!data.fmPhoto && !data.fmShown) || data.d) return;
        topic = "priv";
      }
      notify(topic, {peer: v.uid, data, age:Math.max(0, now() - v.t)});
    }
    listen(s, "state", "value", snap => receive("state", snap));
    listen(s, "inbox/" + s.uid, "value", snap => receive("priv", snap));
    for (const event of ["child_added", "child_changed"])
      listen(s, "photos", event, snap => receive("photo", snap));
    listen(s, "lease", "value", snap => {
      s.owner = snap.val();
      if (s.host && (!s.owner || s.owner.uid !== s.uid)) lost(s);
    });
  }
  // Only the lease holder subscribes to answers.
  function watchActions(s) {
    for (const event of ["child_added", "child_changed", "child_removed"]) {
      listen(s, "actions", event, snap => {
        if (!s.host) return;
        const act = event === "child_removed" ? null : unpack(snap.val());
        if (act) s.actions.set(snap.key, act);
        else s.actions.delete(snap.key);
        const p = s.people.get(snap.key);
        if (p) { p.act = act; members(s); }
      });
    }
  }
  function lost(s) {
    if (s !== session || !s.host) return;
    s.host = false;
    if (room.onLost) room.onLost();
  }
  // Separate timestamp index. Never publish game state or answers here.
  function touch(s) {
    return db.ref(ROOT + "/expiry/" + s.code).set({t:TS});
  }
  // Fallback when GitHub pauses scheduled runs on an inactive repository.
  async function sweepOnTV(s) {
    if (s.swept || JSON.parse(s.j).role !== "tv") return;
    s.swept = true;
    const hour = 3600000;
    const end = Math.floor(now() / hour) * hour - MAX_AGE;
    const batch = await db.ref(ROOT + "/expiry").orderByChild("t")
      .endAt(end).limitToFirst(10).once("value");
    for (const code of Object.keys(batch.val() || {})) {
      if (!/^[A-Z0-9]{4,8}$/.test(code) || code === s.code) continue;
      try {
        await db.ref(ROOT + "/rooms/" + code).remove();
        await db.ref(ROOT + "/expiry/" + code).remove();
      } catch (e) {
        if (normalize(e).code !== "firebase_denied") throw e;
      }
    }
  }
  function close() {
    const s = session;
    session = null;
    if (!s) return;
    s.off.forEach(stop => stop());
    if (s.uid) {
      if (s.ready) touch(s).catch(() => {});
      for (const path of ["pres/", "actions/", "photos/", "inbox/"])
        s.ref.child(path + s.uid).remove().catch(() => {});
    }
    notify("peers", {peers: [], joined: [], left: [...s.people.keys()]});
    notify("connection", false);
  }
  async function connect(s) {
    if (!s || s.busy || !online || s !== session) return;
    s.busy = true;
    try {
      s.uid = net.pid = await signIn();
      if (s !== session || !online) return;
      const ref = s.ref.child("pres/" + s.uid);
      await Promise.all(["pres/", "actions/", "photos/", "inbox/"].map(path =>
        s.ref.child(path + s.uid).onDisconnect().remove()));
      if (s !== session || !online) return;
      const sent = s.j;
      await ref.set({j: sent, t: TS});
      if (s !== session || !online) return;
      try {
        await touch(s);
        if (s !== session || !online) return;
        // Submit the last-seen timestamp and presence removal together.
        await db.ref(ROOT).onDisconnect().update({
          ["expiry/" + s.code]: {t:TS},
          ["rooms/" + s.code + "/pres/" + s.uid]: null
        });
        s.touched = now();
      } catch (e) { console.warn("[net] expiry", normalize(e).code); }
      if (s !== session || !online) return;
      if (!s.off.length) {
        bind(s);
        if (s.host) {
          const owner = (await s.ref.child("lease").once("value")).val();
          if (!owner || owner.uid !== s.uid) return lost(s);
          await s.ref.child("lease").set({uid:s.uid, t:TS});
          watchActions(s);
        }
      }
      if (s !== session || !online) return;
      const act = s.act;
      if (act) await s.ref.child("actions/" + s.uid).set({j:act, t:TS});
      if (s !== session || !online) return;
      s.ready = true;
      if (s.j !== sent) await ref.set({j: s.j, t: TS});
      if (s.act !== act) await s.ref.child("actions/" + s.uid).set(s.act ? {j:s.act, t:TS} : null);
      if (s === session) {
        notify("connection", true);
        sweepOnTV(s).catch(e => console.warn("[net] sweep",normalize(e).code));
      }
    } catch (e) {
      if (s === session) {
        s.ready = false;
        notify("connection", false, e);
        console.warn("[net] connect", normalize(e).code);
      }
    } finally { s.busy = false; }
  }
  db.ref(".info/serverTimeOffset").on("value", snap => { offset = Number(snap.val()) || 0; });
  db.ref(".info/connected").on("value", snap => {
    online = !!snap.val();
    if (!online && session) {
      session.ready = false;
      session.off.splice(0).forEach(stop => stop());
      session.people.clear();
      session.actions.clear();
      members(session);
      notify("connection", false);
    } else if (online) connect(session);
  });
  setInterval(() => {
    const s = session;
    if (!s) return;
    if (!s.ready) return connect(s);
    if (s.retry) room.presence({...JSON.parse(s.j), act:s.act && JSON.parse(s.act)}).catch(() => {});
    if (now() - (s.touched || 0) > 1800000) {
      s.touched = now();
      touch(s).catch(e => console.warn("[net] expiry",normalize(e).code));
    }
    if (!s.host || s.renewing) return;
    s.renewing = true;
    s.ref.child("lease").set({uid: s.uid, t: TS}).catch(e => {
      if (normalize(e).code === "firebase_denied") lost(s);
      else notify("connection", false, e);
    }).finally(() => { s.renewing = false; });
  }, 4000);
  addEventListener("pagehide", e => { if (!e.persisted) close(); });

  const room = {
    on: subscribe,
    onPeers(fn, err) {
      const off = subscribe("peers", fn, err);
      if (session) members(session, [...session.people.keys()]);
      return off;
    },
    onConnection(fn, err) {
      const off = subscribe("connection", fn, err);
      fn(room.connected());
      return off;
    },
    connected: () => !!(online && session && session.ready),
    leave: close,
    async presence(p) {
      if (!p || p.role === "left") return close();
      if (!/^[A-Z0-9]{4,8}$/.test(p.code)) throw Error("room code");
      const j = JSON.stringify({...p, act:undefined});
      const act = p.act ? JSON.stringify(p.act) : null;
      if (!session || session.code !== p.code) {
        close();
        session = {code: p.code, ref: db.ref(ROOT + "/rooms/" + p.code),
          people: new Map(), actions:new Map(), off: [], j, act};
        return connect(session);
      }
      const s = session;
      const presenceChanged = s.j !== j || s.retry;
      const actionChanged = s.act !== act || s.retry;
      if (!presenceChanged && !actionChanged) return;
      s.act = act;
      s.j = j;
      if (!s.ready) return;
      try {
        const writes = [];
        if (presenceChanged) writes.push(s.ref.child("pres/" + s.uid).set({j, t: TS}));
        if (actionChanged) writes.push(s.ref.child("actions/" + s.uid).set(act ? {j:act, t:TS} : null));
        await Promise.all(writes);
        s.retry = false;
      } catch (e) {
        s.retry = true;
        notify("peers", null, e);
        throw normalize(e);
      }
    },
    async claim(code) {
      const s = session;
      if (!room.connected() || s.code !== code || s.host) return null;
      const active = v => v && v.uid !== s.uid && now() - v.t < LEASE;
      if (active(s.owner)) return null;
      const lease = s.ref.child("lease");
      const result = await lease.transaction(v => active(v) ? undefined : {uid:s.uid, t:TS}, null, false);
      if (!result.committed || s !== session) return null;
      s.host = true;
      try {
        const snap = (await s.ref.child("backup").once("value")).val();
        if (s !== session || !s.host) return null;
        if (!snap || now() - snap.t > MAX_AGE) {
          watchActions(s);
          return {state:null};
        }
        const data = unpack(snap);
        if (!data || !data.state || data.state.code !== code || data.state.v !== 5)
          throw Error("Nieprawidłowy zapis pokoju");
        watchActions(s);
        return data;
      } catch (e) { s.host = false; throw e; }
    },
    async checkpoint(data) {
      const s = session;
      if (!room.connected() || !s.host || data.state.code !== s.code) return;
      // Roster liveness timestamps are device-local and change every two seconds.
      const state = {...data.state, roster:data.state.roster.map(({seenAt, ...player}) => player)};
      const j = JSON.stringify({...data, state});
      if (j === s.saved && now() - s.savedAt < 60000) return;
      try { await s.ref.child("backup").set({j, t: TS}); }
      catch (e) { throw normalize(e); }
      s.saved = j;
      s.savedAt = now();
    },
    async release() {
      const s = session;
      if (!s || !s.host) return;
      s.host = false;
      await s.ref.child("lease").remove();
    },
    async emit(topic, data) {
      const s = session;
      if (!room.connected() || data.code !== s.code) throw Error("offline");
      const photo = topic === "priv" && (data.fmPhoto || data.fmShown);
      if (!photo && !s.host) throw Error("host only");
      let path = "state";
      if (photo) path = "photos/" + s.uid;
      else if (topic === "priv") {
        if (!data.recipient || !s.people.has(data.recipient)) throw Error("recipient");
        path = "inbox/" + data.recipient;
      }
      const j = JSON.stringify(data);
      const size = new TextEncoder().encode(j).length;
      stats.maxEv[topic] = Math.max(stats.maxEv[topic] || 0, size);
      if (size > 65536) throw {code:"too_large"};
      // Clients already interpolate these running clocks. Transmit pauses,
      // changed deadlines and transitions immediately; otherwise resync every 3 s.
      const shape = {...data, s:0};
      let deadline = 0;
      if (data.g && data.g.run && data.tk && data.tk[1] && data.tk[0] === data.g.t) {
        deadline = now() + data.g.t;
        shape.g = {...data.g, t:0};
        shape.tk = [0, true, data.tk[2]];
      }
      const signature = topic === "state" && JSON.stringify(shape);
      if (signature && !s.pending && signature === s.sent && Math.abs(deadline - s.deadline) < 120 && now() - s.at < 2800) {
        stats.dropped++;
        return;
      }
      stats.evCount++;
      s.pending = (s.pending || 0) + 1;
      try {
        await s.ref.child(path).set({j, uid:s.uid, t:TS});
        if (signature) { s.sent = signature; s.deadline = deadline; s.at = now(); }
      } catch (e) { throw normalize(e); }
      finally { s.pending--; }
    }
  };
  let propN = 0;
  function propose(rec) {
    if (!rec || propN >= 60) return;
    var k = String(rec.k || "").replace(/[^a-z_]/g, "").slice(0, 20),
      t = String(rec.t || "").replace(/[.#$\[\]\/\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60),
      l = String(rec.l || "").slice(0, 2);
    if (!k || !t) return;
    propN++;
    try {
      db.ref(`${ROOT}/pmprop/${k}`).push({
        t,
        l,
        ts: TS
      }).catch(() => {});
    } catch (e) {}
  }
  net.propose = propose;
})();
