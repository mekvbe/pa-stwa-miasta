(() => {
  "use strict";

  var CFG = window.WMG_FIREBASE || {};
  var APP_ID = String(CFG.castAppId || "").trim();
  var params = new URLSearchParams(location.search);
  var RECEIVER = params.get("cast") === "1";
  var base = location.origin + location.pathname;
  var TV_URL = base + "?cast=1#tv";
  if (RECEIVER) {
    window.WMG_CAST_RECEIVER = true;
    document.documentElement.classList.add("castrecv");
    if (location.hash !== "#tv") location.hash = "#tv";
    var sdk = document.createElement("script");
    sdk.src = "https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js";
    sdk.onload = () => {
      cast.framework.CastReceiverContext.getInstance().start({
        disableIdleTimeout: true,
        skipPlayersLoad: true
      });
    };
    document.head.appendChild(sdk);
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
  var say = (txt, ok) => {
    var el = document.getElementById("castMsg");
    if (el) {
      el.textContent = txt;
      el.className = "castmsg" + (ok ? " ok" : "");
      el.hidden = false;
    }
  };
  var context, loading = false;
  function syncButton() {
    var button = document.querySelector("#goCast b");
    if (!button || !context) return;
    var connected = !!context.getCurrentSession();
    button.textContent = connected ? "Zakończ Cast" : "Połącz z TV";
    if (connected) say("Połączono. Zeskanuj telefonem kod QR z telewizora.", true);
    else document.getElementById("castMsg").hidden = true;
  }
  function startCast() {
    if (!context) {
      say(loading ? "Trwa ładowanie Google Cast. Spróbuj ponownie za chwilę." :
        "Otwórz grę w Chrome na komputerze lub wybierz Ekran TV i prześlij kartę ręcznie.");
      return;
    }
    if (context.getCurrentSession()) {
      context.endCurrentSession(true);
      return;
    }
    return context.requestSession().then(syncButton, error => {
      if (error !== "cancel" && (error && error.code) !== "cancel")
        say("Nie udało się połączyć. Sprawdź, czy komputer i Chromecast są w tej samej sieci Wi-Fi.");
    });
  }
  addEventListener("DOMContentLoaded", () => {
    var button = document.getElementById("goCast");
    if (!button) return;
    button.addEventListener("click", startCast);
    if (!APP_ID || (location.hash && location.hash !== "#start") || !/Chrome/.test(navigator.userAgent) || /Edg\//.test(navigator.userAgent)) return;
    loading = true;
    window.__onGCastApiAvailable = ok => {
      loading = false;
      if (!ok || !window.cast || !cast.framework) return;
      var ctx = cast.framework.CastContext.getInstance();
      ctx.setOptions({receiverApplicationId:APP_ID, autoJoinPolicy:chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED});
      context = ctx;
      ctx.addEventListener(cast.framework.CastContextEventType.SESSION_STATE_CHANGED, syncButton);
      syncButton();
    };
    var sender = document.createElement("script");
    sender.src = "https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1";
    sender.onerror = () => { loading = false; };
    document.head.appendChild(sender);
  });
  window.__wmgCast = {startCast, TV_URL, APP_ID};
})();
