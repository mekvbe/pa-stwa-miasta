// Device-local feedback. Never send vibrations over the room connection.
(function () {
  const key = "wmg.haptics";
  const supported = typeof navigator.vibrate === "function";
  let enabled = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  try {
    const saved = localStorage.getItem(key);
    if (saved !== null) enabled = saved === "1";
  } catch (_) {}
  window.addEventListener("storage", e => {
    if (e.key === key) enabled = e.newValue === "1";
  });
  const patterns = {tap:8, confirm:16, miss:[12,35,12], win:[16,55,24]};
  let last = -Infinity;
  function pulse(kind) {
    if (!supported || !enabled || document.hidden) return;
    const now = performance.now();
    if (now - last < 90 && kind !== "win") return;
    last = now;
    try { navigator.vibrate(patterns[kind] || patterns.tap); } catch (_) {}
  }
  window.gameTouch = {
    supported, pulse,
    get enabled() { return enabled; },
    setEnabled(on) {
      enabled = !!on;
      try { localStorage.setItem(key, enabled ? "1" : "0"); } catch (_) {}
      if (enabled) pulse("confirm");
      else if (supported) try { navigator.vibrate(0); } catch (_) {}
    }
  };

  // Bubble after the game handler so a result takes priority over a light tap.
  document.addEventListener("click", e => {
    const button = e.target.closest("button,summary");
    if (!e.isTrusted || !button || button.closest("#tv,[data-haptic-toggle]")) return;
    pulse(button.matches(".bad") ? "miss" : button.matches(".primary,.ok,.red") ? "confirm" : "tap");
  });
  document.addEventListener("change", e => {
    if (e.isTrusted && e.target.matches("select,input[type=checkbox]")) pulse("tap");
  });
})();
