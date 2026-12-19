/* Państwa-Miasta Party – wysyłanie ekranu TV na Chromecast.
 * Nadawca (telefon z Androidem / komputer z Chrome): przycisk „Chromecast” na ekranie startowym.
 *   1) jeśli w firebase-config.js jest castAppId – uruchamia na Chromecaście własną aplikację (ekran TV działa na samym Chromecaście),
 *   2) bez castAppId – Chrome wyświetla ekran TV na Chromecaście przez Presentation API,
 *   3) iPhone / Safari nie umieją wysyłać stron na Chromecast – pokazujemy, co zrobić zamiast tego.
 * Odbiornik: adres z ?cast=1 – ekran TV startuje sam (na Chromecaście nikt nie kliknie przycisku).
 */
(() => {
  "use strict";
  const CFG = window.WMG_FIREBASE || {};
  const APP_ID = String(CFG.castAppId || "").trim();
  const params = new URLSearchParams(location.search);
  const RECEIVER = params.get("cast") === "1";
  const base = location.origin + location.pathname;
  const TV_URL = base + "?cast=1#tv";

  /* ---------- odbiornik: ekran TV bez klikania ---------- */
  if (RECEIVER) {
    if (location.hash !== "#tv") location.hash = "#tv";
    if (/CrKey/.test(navigator.userAgent)) {
      const s = document.createElement("script");
      s.src = "https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js";
      s.onload = () => { try { cast.framework.CastReceiverContext.getInstance().start({disableIdleTimeout: true, skipPlayersLoad: true}); } catch (e) { console.warn("[cast] receiver", e); } };
      document.head.appendChild(s);
    }
    let tries = 0;
    const auto = setInterval(() => {
      const b = document.querySelector(".tvstartbtn:not(.alt)");
      if (b) { clearInterval(auto); b.click(); document.documentElement.classList.add("castrecv"); }
      else if (++tries > 200) clearInterval(auto);
    }, 100);
    return;
  }

  /* ---------- nadawca ---------- */
  let sdkReady = false;
  if (APP_ID && /Chrome|CriOS/.test(navigator.userAgent) && !/CriOS|Edg\//.test(navigator.userAgent)) {
    window.__onGCastApiAvailable = ok => {
      if (!ok || !window.cast || !cast.framework) return;
      try {
        cast.framework.CastContext.getInstance().setOptions({receiverApplicationId: APP_ID, autoJoinPolicy: chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED});
        sdkReady = true;
      } catch (e) { console.warn("[cast] sender", e); }
    };
    const s = document.createElement("script");
    s.src = "https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1";
    document.head.appendChild(s);
  }
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const say = (txt, ok) => { const el = document.getElementById("castMsg"); if (el) { el.textContent = txt; el.className = "castmsg" + (ok ? " ok" : ""); el.hidden = false; } };

  async function startCast() {
    if (sdkReady) {
      try { await cast.framework.CastContext.getInstance().requestSession(); say("Ekran gry otwiera się na Chromecaście. Za chwilę na telewizorze pojawi się kod gry – dołączcie telefonami.", true); }
      catch (e) { if (e !== "cancel") say("Nie udało się połączyć z Chromecastem. Sprawdź, czy telefon i telewizor są w tej samej sieci Wi-Fi."); }
      return;
    }
    if (window.PresentationRequest && !isIOS) {
      try {
        const req = new PresentationRequest([TV_URL]);
        await req.start();
        say("Ekran gry jest wysyłany na Chromecast. Za chwilę na telewizorze pojawi się kod gry – dołączcie telefonami.", true);
      } catch (e) {
        if (e && e.name === "NotAllowedError") return;               // zamknięte okno wyboru urządzenia
        say(e && e.name === "NotFoundError" ? "Nie widzę Chromecasta. Telefon/komputer i telewizor muszą być w tej samej sieci Wi-Fi." : "Ta przeglądarka nie potrafi wysłać ekranu gry na Chromecast. Użyj Chrome albo otwórz link w przeglądarce telewizora.");
      }
      return;
    }
    say(isIOS
      ? "iPhone nie potrafi wysłać strony na Chromecast. Otwórz ten link w przeglądarce telewizora (wybierz „Ekran TV”) albo wyślij go z Chrome na komputerze lub telefonie z Androidem."
      : "Ta przeglądarka nie potrafi wysłać ekranu gry na Chromecast. Użyj Chrome albo otwórz link w przeglądarce telewizora.");
  }

  addEventListener("DOMContentLoaded", () => {
    const b = document.getElementById("goCast");
    if (b) b.addEventListener("click", startCast);
  });
  window.__wmgCast = {startCast, TV_URL, APP_ID};
})();
