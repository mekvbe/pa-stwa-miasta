function _createForOfIteratorHelper(r, t) { var e = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"]; if (!e) { if (Array.isArray(r) || (e = _unsupportedIterableToArray(r)) || t && r && "number" == typeof r.length) { e && (r = e); var _n = 0, F = function F() {}; return { s: F, n: function n() { return _n >= r.length ? { done: !0 } : { done: !1, value: r[_n++] }; }, e: function e(r) { throw r; }, f: F }; } throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); } var o, a = !0, i = !1; return { s: function s() { e = e.call(r); }, n: function n() { var r = e.next(); return a = r.done, r; }, e: function e(r) { i = !0, o = r; }, f: function f() { try { if (!a) { var r = e.return; if (null != r && (r = r.call(e), Object(r) !== r)) throw TypeError("iterator result is not an object"); } } finally { if (i) throw o; } } }; }
function _unsupportedIterableToArray(r, a) { if (r) { if ("string" == typeof r) return _arrayLikeToArray(r, a); var t = {}.toString.call(r).slice(8, -1); return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray(r, a) : void 0; } }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
function _regenerator() { var e, t, r = "function" == typeof Symbol ? Symbol : {}, n = r.iterator || "@@iterator", o = r.toStringTag || "@@toStringTag"; function i(r, n, o, i) { var c = n && n.prototype instanceof Generator ? n : Generator, u = Object.create(c.prototype); return _regeneratorDefine2(u, "_invoke", function (r, n, o) { var i, c, u, f = 0, p = o || [], y = !1, G = { p: 0, n: 0, v: e, a: d, f: d.bind(e, 4), d: function d(t, r) { return i = t, c = 0, u = e, G.n = r, a; } }; function d(r, n) { for (c = r, u = n, t = 0; !y && f && !o && t < p.length; t++) { var o, i = p[t], d = G.p, l = i[2]; r > 3 ? (o = l === n) && (u = i[(c = i[4]) ? 5 : (c = 3, 3)], i[4] = i[5] = e) : i[0] <= d && ((o = r < 2 && d < i[1]) ? (c = 0, G.v = n, G.n = i[1]) : d < l && (o = r < 3 || i[0] > n || n > l) && (i[4] = r, i[5] = n, G.n = l, c = 0)); } if (o || r > 1) return a; throw y = !0, n; } return function (o, p, l) { if (f > 1) throw TypeError("Generator is already running"); for (y && 1 === p && d(p, l), c = p, u = l; (t = c < 2 ? e : u) || !y;) { i || (c ? (c > 1 && (G.n = c < 3 ? -1 : u), d(c, u)) : G.v = u); try { if (f = 2, i) { if (c || (o = "next"), t = i[o]) { if (!(t = t.call(i, u))) throw TypeError("iterator result is not an object"); if (!t.done) return t; u = t.value, c < 2 && (c = 0); } else 1 === c && (t = i.return) && t.call(i), c < 2 && (u = TypeError("The iterator does not provide a '" + o + "' method"), c = 1); i = e; } else if ((t = (y = G.n < 0) ? u : r.call(n, G)) !== a) break; } catch (t) { i = e, c = 1, u = t; } finally { f = 1; } } return { value: t, done: y }; }; }(r, o, i), !0), u; } var a = {}; function Generator() {} function GeneratorFunction() {} function GeneratorFunctionPrototype() {} t = Object.getPrototypeOf; var c = [][n] ? t(t([][n]())) : (_regeneratorDefine2(t = {}, n, function () { return this; }), t), u = GeneratorFunctionPrototype.prototype = Generator.prototype = Object.create(c); function f(e) { return Object.setPrototypeOf ? Object.setPrototypeOf(e, GeneratorFunctionPrototype) : (e.__proto__ = GeneratorFunctionPrototype, _regeneratorDefine2(e, o, "GeneratorFunction")), e.prototype = Object.create(u), e; } return GeneratorFunction.prototype = GeneratorFunctionPrototype, _regeneratorDefine2(u, "constructor", GeneratorFunctionPrototype), _regeneratorDefine2(GeneratorFunctionPrototype, "constructor", GeneratorFunction), GeneratorFunction.displayName = "GeneratorFunction", _regeneratorDefine2(GeneratorFunctionPrototype, o, "GeneratorFunction"), _regeneratorDefine2(u), _regeneratorDefine2(u, o, "Generator"), _regeneratorDefine2(u, n, function () { return this; }), _regeneratorDefine2(u, "toString", function () { return "[object Generator]"; }), (_regenerator = function _regenerator() { return { w: i, m: f }; })(); }
function _regeneratorDefine2(e, r, n, t) { var i = Object.defineProperty; try { i({}, "", {}); } catch (e) { i = 0; } _regeneratorDefine2 = function _regeneratorDefine(e, r, n, t) { function o(r, n) { _regeneratorDefine2(e, r, function (e) { return this._invoke(r, n, e); }); } r ? i ? i(e, r, { value: n, enumerable: !t, configurable: !t, writable: !t }) : e[r] = n : (o("next", 0), o("throw", 1), o("return", 2)); }, _regeneratorDefine2(e, r, n, t); }
function asyncGeneratorStep(n, t, e, r, o, a, c) { try { var i = n[a](c), u = i.value; } catch (n) { return void e(n); } i.done ? t(u) : Promise.resolve(u).then(r, o); }
function _asyncToGenerator(n) { return function () { var t = this, e = arguments; return new Promise(function (r, o) { var a = n.apply(t, e); function _next(n) { asyncGeneratorStep(a, r, o, _next, _throw, "next", n); } function _throw(n) { asyncGeneratorStep(a, r, o, _next, _throw, "throw", n); } _next(void 0); }); }; }
(() => {
  "use strict";

  var cfg = window.WMG_FIREBASE || null;
  var placeholder = !cfg || !cfg.databaseURL || /WKLEJ|TWOJ|xxxx/i.test(String(cfg.databaseURL) + String(cfg.apiKey || ""));
  if (placeholder || !window.firebase || !firebase.database) {
    window.__wmgNet = {
      ok: false,
      why: !window.firebase ? "sdk" : "config"
    };
    window.claude = {
      use: function () {
        var _use = _asyncToGenerator(_regenerator().m(function _callee() {
          return _regenerator().w(function (_context) {
            while (1) switch (_context.n) {
              case 0:
                return _context.a(2, null);
            }
          }, _callee);
        }));
        function use() {
          return _use.apply(this, arguments);
        }
        return use;
      }()
    };
    return;
  }
  var app = firebase.initializeApp(cfg);
  var db = app.database();
  var ROOT = String(cfg.root || "wmg/v1").replace(/^\/+|\/+$/g, "");
  var TS = firebase.database.ServerValue.TIMESTAMP;
  var PID = (() => {
    var a = "abcdefghijkmnpqrstuvwxyz23456789";
    var s = "p";
    var r = new Uint32Array(11);
    (window.crypto || {
      getRandomValues: x => x.map(() => Math.random() * 4e9)
    }).getRandomValues(r);
    var _iterator = _createForOfIteratorHelper(r),
      _step;
    try {
      for (_iterator.s(); !(_step = _iterator.n()).done;) {
        var v = _step.value;
        s += a[v % a.length];
      }
    } catch (err) {
      _iterator.e(err);
    } finally {
      _iterator.f();
    }
    return s;
  })();
  var OPT = Object.assign({
    hb: 4000,
    stale: 15000,
    evStale: 12000,
    gc: 600000,
    maxBytes: 4096
  }, window.__WMG_NETOPT || {});
  var off = 0;
  db.ref(".info/serverTimeOffset").on("value", s => {
    off = Number(s.val()) || 0;
  });
  var now = () => Date.now() + off;
  var safe = (fn, ...a) => {
    try {
      fn(...a);
    } catch (e) {
      console.error("[net]", e);
    }
  };
  var errOf = e => ({
    code: /permission/i.test(String(e && (e.code || e.message))) ? "firebase_denied" : "firebase_error",
    message: String(e && e.message || e)
  });
  var conn = false;
  var connCbs = [];
  var presRef = db.ref(`${ROOT}/pres/${PID}`);
  var evSlots = new Set();
  db.ref(".info/connected").on("value", s => {
    var c = !!s.val();
    if (c === conn) return;
    conn = c;
    if (c) {
      presRef.onDisconnect().remove().catch(() => {});
      evSlots.forEach(t => db.ref(`${ROOT}/ev/${t}/${PID}`).onDisconnect().remove().catch(() => {}));
      writePres(true);
    }
    connCbs.forEach(cb => safe(cb.fn, c));
    firePeers([], []);
  }, e => connCbs.forEach(cb => cb.err && safe(cb.err, errOf(e))));
  var myPres = null,
    presJ = null,
    presTimer = null,
    presDirty = false;
  function writePres(force) {
    presTimer = null;
    if (!presDirty && !force) return;
    presDirty = false;
    if (myPres == null) {
      presRef.remove().catch(() => {});
      return;
    }
    presRef.set({
      j: presJ,
      t: TS
    }).catch(e => peerErr(e));
  }
  setInterval(() => {
    if (myPres != null && conn) writePres(true);
  }, OPT.hb);
  var peers = {};
  var peersCbs = [];
  var visible = new Set();
  var live = p => p && now() - p.t < OPT.stale;
  function list() {
    var out = [];
    for (var k in peers) if (visible.has(k)) out.push({
      peer: k,
      presence: peers[k].presence
    });
    out.push({
      peer: PID,
      presence: myPres,
      you: true
    });
    return out;
  }
  function firePeers(joined, left) {
    var ch = {
      peers: list(),
      joined,
      left
    };
    peersCbs.forEach(cb => safe(cb.fn, ch));
  }
  function sweep(extraChanged) {
    var nv = new Set(Object.keys(peers).filter(k => live(peers[k])));
    var joined = [...nv].filter(k => !visible.has(k)),
      left = [...visible].filter(k => !nv.has(k));
    visible = nv;
    if (joined.length || left.length || extraChanged) firePeers(joined, left);
  }
  function peerErr(e) {
    peersCbs.forEach(cb => cb.err && safe(cb.err, errOf(e)));
  }
  var presCol = db.ref(`${ROOT}/pres`);
  var takePres = s => {
    if (s.key === PID) return;
    var v = s.val() || {};
    var p = null;
    try {
      p = typeof v.j === "string" ? JSON.parse(v.j) : null;
    } catch (e) {
      p = null;
    }
    var old = peers[s.key];
    peers[s.key] = {
      presence: p,
      t: Number(v.t) || 0
    };
    if (Number(v.t) && now() - Number(v.t) > OPT.gc) {
      delete peers[s.key];
      presCol.child(s.key).remove().catch(() => {});
    }
    sweep(!!old && visible.has(s.key) && old.presence !== p && JSON.stringify(old.presence) !== JSON.stringify(p));
  };
  var presListening = false;
  function listenPres() {
    if (presListening) return;
    presListening = true;
    presCol.on("child_added", takePres, peerErr);
    presCol.on("child_changed", takePres, peerErr);
    presCol.on("child_removed", s => {
      if (peers[s.key]) {
        delete peers[s.key];
        sweep(false);
      }
    }, peerErr);
    setInterval(() => sweep(false), 1000);
  }
  var handlers = {};
  var evSeq = {};
  var stats = {
    maxEv: {},
    evCount: 0,
    dropped: 0
  };
  function listenTopic(topic) {
    var col = db.ref(`${ROOT}/ev/${topic}`);
    var take = s => {
      if (s.key === PID) return;
      var v = s.val() || {};
      if (typeof v.j !== "string") return;
      if (Number(v.t) && now() - Number(v.t) > OPT.evStale) return;
      var data;
      try {
        data = JSON.parse(v.j);
      } catch (e) {
        return;
      }
      (handlers[topic] || []).forEach(h => safe(h.fn, {
        data,
        peer: s.key
      }));
    };
    var err = e => (handlers[topic] || []).forEach(h => h.err && safe(h.err, errOf(e)));
    col.on("child_added", take, err);
    col.on("child_changed", take, err);
  }
  var room = {
    on(topic, fn, err) {
      topic = String(topic);
      if (!handlers[topic]) {
        handlers[topic] = [];
        listenTopic(topic);
      }
      var h = {
        fn,
        err
      };
      handlers[topic].push(h);
      return () => {
        handlers[topic] = handlers[topic].filter(x => x !== h);
      };
    },
    emit(topic, data) {
      topic = String(topic);
      var j;
      try {
        j = JSON.stringify(data);
      } catch (e) {
        return Promise.reject({
          code: "bad_data",
          message: String(e)
        });
      }
      var b = new TextEncoder().encode(j).length;
      stats.evCount++;
      stats.maxEv[topic] = Math.max(stats.maxEv[topic] || 0, b);
      if (b > OPT.maxBytes) return Promise.reject({
        code: "too_large",
        message: "event too large " + b
      });
      var ref = db.ref(`${ROOT}/ev/${topic}/${PID}`);
      if (!evSlots.has(topic)) {
        evSlots.add(topic);
        ref.onDisconnect().remove().catch(() => {});
      }
      evSeq[topic] = (evSeq[topic] || 0) + 1;
      ref.set({
        j,
        t: TS,
        n: evSeq[topic]
      }).catch(e => console.warn("[net] emit", errOf(e).code));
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
      var cb = {
        fn,
        err
      };
      peersCbs.push(cb);
      listenPres();
      setTimeout(() => safe(fn, {
        peers: list(),
        joined: [...visible],
        left: []
      }), 30);
      return () => {
        var i = peersCbs.indexOf(cb);
        if (i >= 0) peersCbs.splice(i, 1);
      };
    },
    onConnection(fn, err) {
      var cb = {
        fn,
        err
      };
      connCbs.push(cb);
      setTimeout(() => safe(fn, conn), 0);
      return () => {
        var i = connCbs.indexOf(cb);
        if (i >= 0) connCbs.splice(i, 1);
      };
    },
    connected() {
      return conn;
    },
    join() {
      return room;
    },
    leave() {}
  };
  listenPres();
  addEventListener("pagehide", () => {
    try {
      presRef.remove();
      evSlots.forEach(t => db.ref(`${ROOT}/ev/${t}/${PID}`).remove());
    } catch (e) {}
  });
  /* Państwa-Miasta: odpowiedzi zaakceptowane przez graczy, których nie ma w bazie, trafiają do osobnej
     listy propozycji (tylko zapis; odczyt wyłącznie przez konsolę Firebase). Nie zmieniają bazy gry. */
  var propN = 0;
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
  window.__wmgNet = {
    ok: true,
    pid: PID,
    db,
    root: ROOT,
    stats,
    propose
  };
  window.claude = {
    use: function () {
      var _use2 = _asyncToGenerator(_regenerator().m(function _callee2(name) {
        return _regenerator().w(function (_context2) {
          while (1) switch (_context2.n) {
            case 0:
              return _context2.a(2, name === "room" ? room : null);
          }
        }, _callee2);
      }));
      function use(_x) {
        return _use2.apply(this, arguments);
      }
      return use;
    }()
  };
})();