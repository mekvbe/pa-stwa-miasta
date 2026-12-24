(() => {
  // osobny localStorage dla każdej karty (każda karta = osobne urządzenie)
  const mk = () => { const m = new Map(); return {
    getItem: k => m.has(String(k)) ? m.get(String(k)) : null, setItem: (k, v) => m.set(String(k), String(v)),
    removeItem: k => m.delete(String(k)), clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length(){ return m.size; } }; };
  const s = mk(); Object.defineProperty(window, "localStorage", {value:s, configurable:true});
})();
