/* Państwa-Miasta Party – sieć gry przez Firebase Realtime Database.
 * Zastępuje „pokój” Claude tym samym zestawem funkcji, z którego korzysta gra:
 *   on(topic, fn), emit(topic, data), presence(obj), onPeers(fn), onConnection(fn, err), connected()
 * Nie wymaga żadnego logowania. Dane w bazie:
 *   <root>/pres/<peer>        {j: JSON obecności, t: czas serwera}  – kto jest w grze (znika po rozłączeniu)
 *   <root>/ev/<topic>/<peer>  {j: JSON wiadomości, t, n}            – ostatnia wiadomość nadawcy (nadpisywana)
 * Konfiguracja: window.WMG_FIREBASE z pliku firebase-config.js.
 */
(() => {
  "use strict";
  const cfg = window.WMG_FIREBASE || null;
  const placeholder = !cfg || !cfg.databaseURL || /WKLEJ|TWOJ|xxxx/i.test(String(cfg.databaseURL) + String(cfg.apiKey || ""));
  if (placeholder || !window.firebase || !firebase.database) {
    window.__wmgNet = {ok:false, why: !window.firebase ? "sdk" : "config"};
    window.claude = {use: async () => null};
    return;
  }

  const app = firebase.initializeApp(cfg);
  const db = app.database();
  const ROOT = String(cfg.root || "wmg/v1").replace(/^\/+|\/+$/g, "");
  const TS = firebase.database.ServerValue.TIMESTAMP;
  const PID = (() => {
    const a = "abcdefghijkmnpqrstuvwxyz23456789"; let s = "p";
    const r = new Uint32Array(11); (window.crypto || {getRandomValues: x => x.map(() => Math.random() * 4e9)}).getRandomValues(r);
    for (const v of r) s += a[v % a.length];
    return s;
  })();
  const OPT = Object.assign({hb: 4000, stale: 15000, evStale: 12000, gc: 600000, maxBytes: 4096}, window.__WMG_NETOPT || {});

  let off = 0;
  db.ref(".info/serverTimeOffset").on("value", s => { off = Number(s.val()) || 0; });
  const now = () => Date.now() + off;
  const safe = (fn, ...a) => { try { fn(...a); } catch (e) { console.error("[net]", e); } };
  const errOf = e => ({code: /permission/i.test(String(e && (e.code || e.message))) ? "firebase_denied" : "firebase_error", message: String(e && e.message || e)});

  /* ---------- połączenie ---------- */
  let conn = false;
  const connCbs = [];
  const presRef = db.ref(`${ROOT}/pres/${PID}`);
  const evSlots = new Set();               // tematy, na których coś wysłaliśmy (sprzątane po rozłączeniu)
  db.ref(".info/connected").on("value", s => {
    const c = !!s.val();
    if (c === conn) return;
    conn = c;
    if (c) {
      // po każdym (ponownym) połączeniu: rejestrujemy sprzątanie i odtwarzamy obecność
      presRef.onDisconnect().remove().catch(() => {});
      evSlots.forEach(t => db.ref(`${ROOT}/ev/${t}/${PID}`).onDisconnect().remove().catch(() => {}));
      writePres(true);
    }
    connCbs.forEach(cb => safe(cb.fn, c));
    firePeers([], []);
  }, e => connCbs.forEach(cb => cb.err && safe(cb.err, errOf(e))));

  /* ---------- obecność ---------- */
  let myPres = null, presJ = null, presTimer = null, presDirty = false;
  function writePres(force) {
    presTimer = null;
    if (!presDirty && !force) return;
    presDirty = false;
    if (myPres == null) { presRef.remove().catch(() => {}); return; }
    presRef.set({j: presJ, t: TS}).catch(e => peerErr(e));
  }
  // co kilka sekund odświeżamy wpis – po tym inni wiedzą, że wciąż jesteśmy (telefon zgaszony = znika z listy)
  setInterval(() => { if (myPres != null && conn) writePres(true); }, OPT.hb);

  const peers = {};                        // peer -> {presence, t}
  const peersCbs = [];
  let visible = new Set();
  const live = (p) => p && now() - p.t < OPT.stale;
  function list() {
    const out = [];
    for (const k in peers) if (visible.has(k)) out.push({peer: k, presence: peers[k].presence});
    out.push({peer: PID, presence: myPres, you: true});
    return out;
  }
  function firePeers(joined, left) {
    const ch = {peers: list(), joined, left};
    peersCbs.forEach(cb => safe(cb.fn, ch));
  }
  function sweep(extraChanged) {
    const nv = new Set(Object.keys(peers).filter(k => live(peers[k])));
    const joined = [...nv].filter(k => !visible.has(k)), left = [...visible].filter(k => !nv.has(k));
    visible = nv;
    if (joined.length || left.length || extraChanged) firePeers(joined, left);
  }
  function peerErr(e) { peersCbs.forEach(cb => cb.err && safe(cb.err, errOf(e))); }
  const presCol = db.ref(`${ROOT}/pres`);
  const takePres = s => {
    if (s.key === PID) return;
    const v = s.val() || {};
    let p = null; try { p = typeof v.j === "string" ? JSON.parse(v.j) : null; } catch (e) { p = null; }
    const old = peers[s.key];
    peers[s.key] = {presence: p, t: Number(v.t) || 0};
    if (Number(v.t) && now() - Number(v.t) > OPT.gc) { delete peers[s.key]; presCol.child(s.key).remove().catch(() => {}); }
    sweep(!!old && visible.has(s.key) && old.presence !== p && JSON.stringify(old.presence) !== JSON.stringify(p));
  };
  let presListening = false;
  function listenPres() {
    if (presListening) return; presListening = true;
    presCol.on("child_added", takePres, peerErr);
    presCol.on("child_changed", takePres, peerErr);
    presCol.on("child_removed", s => { if (peers[s.key]) { delete peers[s.key]; sweep(false); } }, peerErr);
    setInterval(() => sweep(false), 1000);
  }

  /* ---------- wiadomości ---------- */
  const handlers = {};
  const evSeq = {};
  const stats = {maxEv: {}, evCount: 0, dropped: 0};
  function listenTopic(topic) {
    const col = db.ref(`${ROOT}/ev/${topic}`);
    const take = s => {
      if (s.key === PID) return;
      const v = s.val() || {};
      if (typeof v.j !== "string") return;
      if (Number(v.t) && now() - Number(v.t) > OPT.evStale) return;   // stara wiadomość po kimś, kto już wyszedł
      let data; try { data = JSON.parse(v.j); } catch (e) { return; }
      (handlers[topic] || []).forEach(h => safe(h.fn, {data, peer: s.key}));
    };
    const err = e => (handlers[topic] || []).forEach(h => h.err && safe(h.err, errOf(e)));
    col.on("child_added", take, err);
    col.on("child_changed", take, err);
  }

  const room = {
    on(topic, fn, err) {
      topic = String(topic);
      if (!handlers[topic]) { handlers[topic] = []; listenTopic(topic); }
      const h = {fn, err}; handlers[topic].push(h);
      return () => { handlers[topic] = handlers[topic].filter(x => x !== h); };
    },
    emit(topic, data) {
      topic = String(topic);
      let j;
      try { j = JSON.stringify(data); } catch (e) { return Promise.reject({code: "bad_data", message: String(e)}); }
      const b = new TextEncoder().encode(j).length;
      stats.evCount++; stats.maxEv[topic] = Math.max(stats.maxEv[topic] || 0, b);
      if (b > OPT.maxBytes) return Promise.reject({code: "too_large", message: "event too large " + b});
      const ref = db.ref(`${ROOT}/ev/${topic}/${PID}`);
      if (!evSlots.has(topic)) { evSlots.add(topic); ref.onDisconnect().remove().catch(() => {}); }
      evSeq[topic] = (evSeq[topic] || 0) + 1;
      ref.set({j, t: TS, n: evSeq[topic]}).catch(e => console.warn("[net] emit", errOf(e).code));
      return Promise.resolve();
    },
    presence(p) {
      myPres = p == null ? null : JSON.parse(JSON.stringify(p));
      presJ = myPres == null ? null : JSON.stringify(myPres);
      presDirty = true;
      if (!presTimer) presTimer = setTimeout(writePres, 40);
      setTimeout(() => firePeers([], []), 0);
      return Promise.resolve();
    },
    onPeers(fn, err) {
      const cb = {fn, err}; peersCbs.push(cb); listenPres();
      setTimeout(() => safe(fn, {peers: list(), joined: [...visible], left: []}), 30);
      return () => { const i = peersCbs.indexOf(cb); if (i >= 0) peersCbs.splice(i, 1); };
    },
    onConnection(fn, err) {
      const cb = {fn, err}; connCbs.push(cb);
      setTimeout(() => safe(fn, conn), 0);
      return () => { const i = connCbs.indexOf(cb); if (i >= 0) connCbs.splice(i, 1); };
    },
    connected() { return conn; },
    join() { return room; }, leave() {}
  };
  listenPres();
  addEventListener("pagehide", () => { try { presRef.remove(); evSlots.forEach(t => db.ref(`${ROOT}/ev/${t}/${PID}`).remove()); } catch (e) {} });

  window.__wmgNet = {ok: true, pid: PID, db, root: ROOT, stats};
  window.claude = {use: async name => name === "room" ? room : null};
})();
