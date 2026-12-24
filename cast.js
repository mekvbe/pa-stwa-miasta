(() => {
  "use strict";

  var CFG = window.WMG_FIREBASE || {};
  var APP_ID = String(CFG.castAppId || "").trim();
  var params = new URLSearchParams(location.search);
  if (window.WMG_CAST_RECEIVER) return;
  var TV_URL = location.origin + location.pathname + "?cast=1";
  window.WMG_TAB_MIRROR = params.get("mirror") === "1" && location.hash === "#tv";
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
      if (!ok) {
        var link = document.createElement("a");
        link.href = "?mirror=1#tv";
        link.textContent = "Prześlij kartę Chrome";
        el.appendChild(link);
      }
      el.hidden = false;
    }
  };
  var context, loading = false;
  function failed(error) {
    var code = typeof error === "string" ? error : error && error.code;
    var codes = chrome.cast.ErrorCode || {};
    if (code === "cancel" || (code && code === codes.CANCEL)) {
      say("Brakuje telewizora na liście? Spróbuj przesłać kartę.");
      return;
    }
    var message = "Nie udało się uruchomić gry na telewizorze.";
    if (code && code === codes.RECEIVER_UNAVAILABLE) message = "Chrome nie znalazł zgodnego odbiornika gry.";
    if (code && code === codes.TIMEOUT) message = "Upłynął czas oczekiwania na odbiornik.";
    if (code && code === codes.CHANNEL_ERROR) message = "Chrome stracił połączenie z odbiornikiem.";
    say(message + (code ? " (" + code + ")" : ""));
  }
  function syncButton(event) {
    var button = document.querySelector("#goCast b");
    if (!button || !context) return;
    var connected = !!context.getCurrentSession();
    button.textContent = connected ? "Zakończ Cast" : "Połącz z TV";
    if (event && event.errorCode) return failed(event.errorCode);
    if (connected) say("Połączono. Zeskanuj telefonem kod QR z telewizora.", true);
    else if (!event || event.sessionState === "SESSION_ENDED")
      document.getElementById("castMsg").hidden = true;
  }
  function startCast() {
    if (!context) {
      say(loading ? "Trwa ładowanie Google Cast. Spróbuj ponownie za chwilę." :
        "Google Cast jest niedostępny. Otwórz grę w Chrome na komputerze.");
      return;
    }
    if (context.getCurrentSession()) {
      context.endCurrentSession(true);
      return;
    }
    say("Nie widzisz telewizora? Zamknij listę i spróbuj przesłać kartę.");
    try {
      return context.requestSession().then(() => syncButton(), failed);
    } catch (error) {
      failed(error);
    }
  }
  addEventListener("DOMContentLoaded", () => {
    if (window.WMG_TAB_MIRROR) return;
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
    setTimeout(() => { loading = false; }, 10000);
    document.head.appendChild(sender);
  });
  window.__wmgCast = {startCast, TV_URL, APP_ID};
})();
