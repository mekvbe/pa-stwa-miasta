function _regenerator() { var e, t, r = "function" == typeof Symbol ? Symbol : {}, n = r.iterator || "@@iterator", o = r.toStringTag || "@@toStringTag"; function i(r, n, o, i) { var c = n && n.prototype instanceof Generator ? n : Generator, u = Object.create(c.prototype); return _regeneratorDefine2(u, "_invoke", function (r, n, o) { var i, c, u, f = 0, p = o || [], y = !1, G = { p: 0, n: 0, v: e, a: d, f: d.bind(e, 4), d: function d(t, r) { return i = t, c = 0, u = e, G.n = r, a; } }; function d(r, n) { for (c = r, u = n, t = 0; !y && f && !o && t < p.length; t++) { var o, i = p[t], d = G.p, l = i[2]; r > 3 ? (o = l === n) && (u = i[(c = i[4]) ? 5 : (c = 3, 3)], i[4] = i[5] = e) : i[0] <= d && ((o = r < 2 && d < i[1]) ? (c = 0, G.v = n, G.n = i[1]) : d < l && (o = r < 3 || i[0] > n || n > l) && (i[4] = r, i[5] = n, G.n = l, c = 0)); } if (o || r > 1) return a; throw y = !0, n; } return function (o, p, l) { if (f > 1) throw TypeError("Generator is already running"); for (y && 1 === p && d(p, l), c = p, u = l; (t = c < 2 ? e : u) || !y;) { i || (c ? (c > 1 && (G.n = c < 3 ? -1 : u), d(c, u)) : G.v = u); try { if (f = 2, i) { if (c || (o = "next"), t = i[o]) { if (!(t = t.call(i, u))) throw TypeError("iterator result is not an object"); if (!t.done) return t; u = t.value, c < 2 && (c = 0); } else 1 === c && (t = i.return) && t.call(i), c < 2 && (u = TypeError("The iterator does not provide a '" + o + "' method"), c = 1); i = e; } else if ((t = (y = G.n < 0) ? u : r.call(n, G)) !== a) break; } catch (t) { i = e, c = 1, u = t; } finally { f = 1; } } return { value: t, done: y }; }; }(r, o, i), !0), u; } var a = {}; function Generator() {} function GeneratorFunction() {} function GeneratorFunctionPrototype() {} t = Object.getPrototypeOf; var c = [][n] ? t(t([][n]())) : (_regeneratorDefine2(t = {}, n, function () { return this; }), t), u = GeneratorFunctionPrototype.prototype = Generator.prototype = Object.create(c); function f(e) { return Object.setPrototypeOf ? Object.setPrototypeOf(e, GeneratorFunctionPrototype) : (e.__proto__ = GeneratorFunctionPrototype, _regeneratorDefine2(e, o, "GeneratorFunction")), e.prototype = Object.create(u), e; } return GeneratorFunction.prototype = GeneratorFunctionPrototype, _regeneratorDefine2(u, "constructor", GeneratorFunctionPrototype), _regeneratorDefine2(GeneratorFunctionPrototype, "constructor", GeneratorFunction), GeneratorFunction.displayName = "GeneratorFunction", _regeneratorDefine2(GeneratorFunctionPrototype, o, "GeneratorFunction"), _regeneratorDefine2(u), _regeneratorDefine2(u, o, "Generator"), _regeneratorDefine2(u, n, function () { return this; }), _regeneratorDefine2(u, "toString", function () { return "[object Generator]"; }), (_regenerator = function _regenerator() { return { w: i, m: f }; })(); }
function _regeneratorDefine2(e, r, n, t) { var i = Object.defineProperty; try { i({}, "", {}); } catch (e) { i = 0; } _regeneratorDefine2 = function _regeneratorDefine(e, r, n, t) { function o(r, n) { _regeneratorDefine2(e, r, function (e) { return this._invoke(r, n, e); }); } r ? i ? i(e, r, { value: n, enumerable: !t, configurable: !t, writable: !t }) : e[r] = n : (o("next", 0), o("throw", 1), o("return", 2)); }, _regeneratorDefine2(e, r, n, t); }
function asyncGeneratorStep(n, t, e, r, o, a, c) { try { var i = n[a](c), u = i.value; } catch (n) { return void e(n); } i.done ? t(u) : Promise.resolve(u).then(r, o); }
function _asyncToGenerator(n) { return function () { var t = this, e = arguments; return new Promise(function (r, o) { var a = n.apply(t, e); function _next(n) { asyncGeneratorStep(a, r, o, _next, _throw, "next", n); } function _throw(n) { asyncGeneratorStep(a, r, o, _next, _throw, "throw", n); } _next(void 0); }); }; }
(() => {
  "use strict";

  var CFG = window.WMG_FIREBASE || {};
  var APP_ID = String(CFG.castAppId || "").trim();
  var params = new URLSearchParams(location.search);
  var RECEIVER = params.get("cast") === "1";
  var base = location.origin + location.pathname;
  var TV_URL = base + "?cast=1#tv";
  if (RECEIVER) {
    if (location.hash !== "#tv") location.hash = "#tv";
    if (/CrKey/.test(navigator.userAgent)) {
      var s = document.createElement("script");
      s.src = "https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js";
      s.onload = () => {
        try {
          cast.framework.CastReceiverContext.getInstance().start({
            disableIdleTimeout: true,
            skipPlayersLoad: true
          });
        } catch (e) {
          console.warn("[cast] receiver", e);
        }
      };
      document.head.appendChild(s);
    }
    var tries = 0;
    var auto = setInterval(() => {
      var b = document.querySelector(".tvstartbtn:not(.alt)");
      if (b) {
        clearInterval(auto);
        b.click();
        document.documentElement.classList.add("castrecv");
      } else if (++tries > 200) clearInterval(auto);
    }, 100);
    return;
  }
  function fitTv() {
    var tv = document.getElementById("tv");
    if (!tv) return;
    if (location.hash !== "#tv") {
      if (tv.style.width) {
        tv.style.width = tv.style.height = "";
        document.documentElement.style.height = document.body.style.height = "";
      }
      return;
    }
    var w = window.innerWidth || document.documentElement.clientWidth,
      h = window.innerHeight || document.documentElement.clientHeight;
    tv.style.width = w + "px";
    tv.style.height = h + "px";
    tv.style.top = "0px";
    tv.style.left = "0px";
    document.documentElement.style.height = document.body.style.height = h + "px";
  }
  addEventListener("resize", fitTv);
  addEventListener("orientationchange", fitTv);
  addEventListener("hashchange", fitTv);
  document.addEventListener("fullscreenchange", fitTv);
  document.addEventListener("webkitfullscreenchange", fitTv);
  addEventListener("DOMContentLoaded", fitTv);
  setInterval(fitTv, 2000);
  var focusTries = 0;
  var focusStart = setInterval(() => {
    if (location.hash !== "#tv") {
      if (++focusTries > 600) clearInterval(focusStart);
      return;
    }
    var b = document.querySelector(".tvstartbtn:not(.alt)");
    if (b && document.activeElement !== b) {
      try {
        b.focus();
      } catch (e) {}
    }
    if (b || ++focusTries > 600) clearInterval(focusStart);
  }, 200);
  var sdkReady = false;
  if (APP_ID && /Chrome|CriOS/.test(navigator.userAgent) && !/CriOS|Edg\//.test(navigator.userAgent)) {
    window.__onGCastApiAvailable = ok => {
      if (!ok || !window.cast || !cast.framework) return;
      try {
        cast.framework.CastContext.getInstance().setOptions({
          receiverApplicationId: APP_ID,
          autoJoinPolicy: chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED
        });
        sdkReady = true;
      } catch (e) {
        console.warn("[cast] sender", e);
      }
    };
    var _s = document.createElement("script");
    _s.src = "https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1";
    document.head.appendChild(_s);
  }
  var isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  var say = (txt, ok) => {
    var el = document.getElementById("castMsg");
    if (el) {
      el.textContent = txt;
      el.className = "castmsg" + (ok ? " ok" : "");
      el.hidden = false;
    }
  };
  function startCast() {
    return _startCast.apply(this, arguments);
  }
  function _startCast() {
    _startCast = _asyncToGenerator(_regenerator().m(function _callee() {
      var req, _t, _t2;
      return _regenerator().w(function (_context) {
        while (1) switch (_context.p = _context.n) {
          case 0:
            if (!sdkReady) {
              _context.n = 5;
              break;
            }
            _context.p = 1;
            _context.n = 2;
            return cast.framework.CastContext.getInstance().requestSession();
          case 2:
            say("Ekran gry otwiera się na Chromecaście. Za chwilę na telewizorze pojawi się kod gry – dołączcie telefonami.", true);
            _context.n = 4;
            break;
          case 3:
            _context.p = 3;
            _t = _context.v;
            if (_t !== "cancel") say("Nie udało się połączyć z Chromecastem. Sprawdź, czy telefon i telewizor są w tej samej sieci Wi-Fi.");
          case 4:
            return _context.a(2);
          case 5:
            if (!(window.PresentationRequest && !isIOS)) {
              _context.n = 11;
              break;
            }
            _context.p = 6;
            req = new PresentationRequest([TV_URL]);
            _context.n = 7;
            return req.start();
          case 7:
            say("Ekran gry jest wysyłany na Chromecast. Za chwilę na telewizorze pojawi się kod gry – dołączcie telefonami.", true);
            _context.n = 10;
            break;
          case 8:
            _context.p = 8;
            _t2 = _context.v;
            if (!(_t2 && _t2.name === "NotAllowedError")) {
              _context.n = 9;
              break;
            }
            return _context.a(2);
          case 9:
            say(_t2 && _t2.name === "NotFoundError" ? "Nie widzę Chromecasta. Telefon/komputer i telewizor muszą być w tej samej sieci Wi-Fi." : "Ta przeglądarka nie potrafi wysłać ekranu gry na Chromecast. Użyj Chrome albo otwórz link w przeglądarce telewizora.");
          case 10:
            return _context.a(2);
          case 11:
            say(isIOS ? "iPhone nie potrafi wysłać strony na Chromecast. Otwórz ten link w przeglądarce telewizora (wybierz „Ekran TV”) albo wyślij go z Chrome na komputerze lub telefonie z Androidem." : "Ta przeglądarka nie potrafi wysłać ekranu gry na Chromecast. Użyj Chrome albo otwórz link w przeglądarce telewizora.");
          case 12:
            return _context.a(2);
        }
      }, _callee, null, [[6, 8], [1, 3]]);
    }));
    return _startCast.apply(this, arguments);
  }
  addEventListener("DOMContentLoaded", () => {
    var b = document.getElementById("goCast");
    if (b) b.addEventListener("click", startCast);
  });
  window.__wmgCast = {
    startCast,
    TV_URL,
    APP_ID
  };
})();