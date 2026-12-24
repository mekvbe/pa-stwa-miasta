/* Państwa-Miasta – silnik losowania i sprawdzania odpowiedzi (WIELKIMIXGIERPL).
   Ten sam plik działa w przeglądarce (window.PMS) i w Node (skrypty bazy i testy).
   Nie zawiera żadnych odpowiedzi – baza (pm/baza/*.txt) jest pobierana tylko przez telefon gospodarza
   i dopiero po zakończeniu pisania. */
(function (root) {
  "use strict";

  var DASH = /[\u2010-\u2015\u2212-]/g;
  var QUOTE = /["'`\u2018\u2019\u201A\u201B\u201C\u201D\u201E\u00AB\u00BB\u2032]/g;
  var PUNCT = /[.,;:!?()[\]{}\/\\*_~^|<>+=#%$@]/g;
  var LETTER = /[A-Za-z\u00C0-\u024F]/;
  var LETTER_G = /[A-Za-z\u00C0-\u024F]/g;

  function nfc(s) {
    s = String(s == null ? "" : s);
    return s.normalize ? s.normalize("NFC") : s;
  }
  /* klucz porównania: wielkość liter, spacje, myślniki, cudzysłowy i interpunkcja nie mają znaczenia;
     polskie znaki zostają (Ł ≠ L) */
  function norm(s) {
    return nfc(s).toLowerCase().replace(/&/g, " & ").replace(DASH, " ").replace(QUOTE, "").replace(PUNCT, " ").replace(/\s+/g, " ").trim();
  }
  /* klucz bez polskich znaków – tylko do wykrywania braku ogonków i literówek */
  function fold(s) {
    var k = norm(s).replace(/ł/g, "l");
    k = k.normalize ? k.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : k;
    return k;
  }
  function clean(s) {
    return nfc(s).replace(/\s+/g, " ").trim();
  }
  function firstLetter(s) {
    var t = clean(s);
    for (var i = 0; i < t.length; i++) {
      var c = t.charAt(i);
      if (LETTER.test(c)) return c.toUpperCase();
      if (/[0-9]/.test(c)) return c;
    }
    return "";
  }
  var SUFFIX = { "jr": 1, "jr.": 1, "sr": 1, "sr.": 1, "ii": 1, "iii": 1, "iv": 1 };
  function tokens(s) {
    return clean(s).replace(QUOTE, "").split(" ").filter(function (t) { return t && !SUFFIX[t.toLowerCase()]; });
  }
  /* litera dla kategorii „osobowych”: nazwisko (ostatni człon), a przy jednym słowie – to słowo */
  function personLetter(s, pseudo) {
    var tk = tokens(s);
    if (!tk.length) return "";
    return firstLetter(pseudo || tk.length === 1 ? tk[0] : tk[tk.length - 1]);
  }
  function letterOf(s, rule, pseudo) {
    return rule === "surname" ? personLetter(s, pseudo) : firstLetter(s);
  }
  var FOLDL = { "Ą": "A", "Ć": "C", "Ę": "E", "Ł": "L", "Ń": "N", "Ó": "O", "Ś": "S", "Ź": "Z", "Ż": "Z" };
  function baseLetter(L) {
    return FOLDL[L] || L;
  }

  function lev(a, b, max) {
    if (a === b) return 0;
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > max) return max + 1;
    var pp = null, p = [], c, i, j;
    for (j = 0; j <= lb; j++) p[j] = j;
    for (i = 1; i <= la; i++) {
      c = [i];
      var best = i;
      for (j = 1; j <= lb; j++) {
        var cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
        var v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + cost);
        /* przestawienie sąsiednich liter liczy się jako jeden błąd */
        if (pp && j > 1 && a.charCodeAt(i - 1) === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) v = Math.min(v, pp[j - 2] + 1);
        c[j] = v;
        if (v < best) best = v;
      }
      if (best > max) return max + 1;
      pp = p;
      p = c;
    }
    return p[lb];
  }
  /* tolerancja literówek zależna od długości słowa */
  function typoMax(len) {
    return len < 4 ? 0 : len <= 8 ? 1 : 2;
  }

  /* ---------- baza odpowiedzi ---------- */
  /* format pliku: jedna odpowiedź w linii: Nazwa|wariant|wariant; „@” na początku = pseudonim */
  function parseDb(text, rule) {
    var db = { e: [], key: {}, fold: {}, byL: {} };
    String(text || "").split(/\r?\n/).forEach(function (ln) {
      ln = ln.trim();
      if (!ln || ln.charAt(0) === "#") return;
      var pseudo = ln.charAt(0) === "@";
      if (pseudo) ln = ln.slice(1);
      var names = ln.split("|").map(clean).filter(Boolean);
      if (!names.length) return;
      var id = db.e.length;
      db.e.push({ n: names[0], p: pseudo });
      var add = function (nm, ps) {
        var k = norm(nm);
        if (!k) return;
        if (db.key[k] == null) db.key[k] = id;
        var f = fold(nm);
        (db.fold[f] = db.fold[f] || []).indexOf(id) < 0 && db.fold[f].push(id);
        var bl = baseLetter(letterOf(nm, rule, ps));
        (db.byL[bl] = db.byL[bl] || []).push([f, id]);
      };
      names.forEach(function (nm) { add(nm, pseudo); });
      if (rule === "surname" && !pseudo) {
        names.forEach(function (nm) {
          var tk = tokens(nm);
          if (tk.length > 1) add(tk[tk.length - 1], false);
        });
      }
    });
    return db;
  }
  function mergeDb(list, rule) {
    var text = list.join("\n");
    return parseDb(text, rule);
  }

  /* wynik: s = g (potwierdzona) | y (do weryfikacji) | r (niepoprawna) | n (brak odpowiedzi)
     r = powód: ok, nf, typo, dia, let, junk, empty, sur, nodb; sug = podpowiedź pisowni; g = klucz grupy duplikatów */
  function junk(t) {
    var letters = (t.match(LETTER_G) || []).length;
    if (!letters) return true;
    var compact = t.replace(/\s+/g, "").toLowerCase();
    if (/^(.)\1{2,}$/.test(compact) || /^(..)\1{2,}$/.test(compact) || /^(...)\1{2,}$/.test(compact)) return true;
    if (/(.)\1{3,}/.test(compact)) return true;
    return false;
  }
  function verify(answer, L, rule, db) {
    var t = clean(answer);
    if (!t) return { s: "n", r: "empty", g: "" };
    var k = norm(t), f = fold(t);
    if (junk(t)) return { s: "r", r: "junk", g: f };
    L = String(L || "").toUpperCase();
    var hit = db && db.key[k] != null ? db.key[k] : -1;
    var ent = hit >= 0 ? db.e[hit] : null;
    /* przy nazwiskach pseudonim z bazy liczy się od pierwszej litery */
    var myL = letterOf(t, rule, ent ? ent.p : false);
    if (myL !== L) {
      if (baseLetter(myL) === baseLetter(L) && myL !== "" && db) {
        var fi = db.fold[f];
        if (fi && fi.length) {
          var e0 = db.e[fi[0]];
          if (letterOf(e0.n, rule, e0.p) === L) return { s: "y", r: "dia", sug: e0.n, g: "#" + fi[0] };
        }
      }
      if (rule === "surname" && firstLetter(t) === L) return { s: "y", r: "sur", g: f };
      return { s: "r", r: "let", g: f };
    }
    if (!db) return { s: "y", r: "nodb", g: f };
    if (hit >= 0) return { s: "g", r: "ok", g: "#" + hit, id: hit };
    var fl = db.fold[f];
    if (fl && fl.length) return { s: "y", r: "dia", sug: db.e[fl[0]].n, g: "#" + fl[0] };
    var mx = typoMax(f.replace(/ /g, "").length);
    if (mx > 0) {
      var cand = db.byL[baseLetter(L)] || [], best = null, bd = mx + 1;
      for (var i = 0; i < cand.length && bd > 1; i++) {
        var d = lev(f, cand[i][0], mx);
        if (d < bd) { bd = d; best = cand[i][1]; }
      }
      if (best != null && bd <= mx) return { s: "y", r: "typo", sug: db.e[best].n, g: f };
    }
    return { s: "y", r: "nf", g: f };
  }
  var REASON = {
    ok: "Potwierdzono w bazie",
    nf: "Nie znaleziono w bazie",
    typo: "Możliwa literówka",
    dia: "Brak polskich znaków",
    let: "Nieprawidłowa litera",
    junk: "Podejrzana odpowiedź",
    empty: "Brak odpowiedzi",
    sur: "Liczy się nazwisko",
    nodb: "Baza niedostępna"
  };

  /* ---------- losowanie litery i kategorii ---------- */
  var LETTERS_ALL = "AĄBCĆDEĘFGHIJKLŁMNŃOÓPQRSŚTUVWXYZŹŻ".split("");
  var LETTERS_DEF = "A B C D E F G H I J K L Ł M N O P R S Ś T U W Z Ż".split(" ");
  var PREF_MIN = { klas: 5, roz: 3, eks: 2, wl: 2 };

  function rng(seed) {
    if (seed == null) return Math.random;
    var s = seed >>> 0 || 1;
    return function () {
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      return (s >>> 0) / 4294967296;
    };
  }
  function shuffle(a, R) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(R() * (i + 1)), t = a[i];
      a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  /* proporcje poziomów: zawsze sumują się do n */
  function quotas(mode, n, round) {
    if (mode === "klas") return { 1: n, 2: 0, 3: 0 };
    if (mode === "roz") {
      var half = Math.floor(n / 2), extra = n - 2 * half;
      var one = half + (extra && round % 2 === 0 ? 1 : 0);
      return { 1: one, 2: n - one, 3: 0 };
    }
    if (mode === "eks") {
      var w = [0.2, 0.3, 0.5], raw = w.map(function (x) { return x * n; });
      var q = raw.map(Math.floor), left = n - q[0] - q[1] - q[2];
      var order = [0, 1, 2].sort(function (a, b) { return (raw[b] - q[b]) - (raw[a] - q[a]) || b - a; });
      for (var i = 0; i < left; i++) q[order[i % 3]]++;
      return { 1: q[0], 2: q[1], 3: q[2] };
    }
    return null;
  }
  function countOf(avail, id, L) {
    var a = avail[id];
    return a && a.c && a.c[L] ? a.c[L] : 0;
  }
  /* czy dwie kategorie się wykluczają (konflikty są symetryczne) */
  function conflict(kat, a, b) {
    var A = kat[a], B = kat[b];
    return !!(A && A.konflikty && A.konflikty.indexOf(b) >= 0) || !!(B && B.konflikty && B.konflikty.indexOf(a) >= 0);
  }
  function groupCap(n) {
    return Math.max(2, Math.floor(n / 3));
  }
  function sameSet(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    var x = a.slice().sort().join(","), y = b.slice().sort().join(",");
    return x === y;
  }

  /* jedna próba zbudowania zestawu dla litery L; zwraca listę id albo null */
  function build(L, o, st, R) {
    var kat = o.kat, need = st.q, chosen = [], groups = {};
    var levels = need ? [3, 2, 1] : [0];
    for (var li = 0; li < levels.length; li++) {
      var lvl = levels[li], want = need ? need[lvl] : o.n;
      if (!want) continue;
      var pool = (need ? o.pool[lvl] : o.pool[0]).filter(function (id) {
        if (countOf(o.avail, id, L) < st.min) return false;
        /* bez powtórki kategorii z poprzedniej rundy; dawno nieużywane są preferowane wagami */
        if (!st.reuseC && o.prevSet && o.prevSet.indexOf(id) >= 0 && !o.fresh0) return false;
        return true;
      });
      var cand = pool.map(function (id) {
        var c = countOf(o.avail, id, L), used = o.used[id] || 0;
        /* duże słowniki (np. rzeczowniki) nie mogą zdominować losowania */
        var w = Math.log(1 + Math.min(c, 40)) * (used ? 0.35 / used : 1) * (0.5 + R());
        return [id, w];
      }).sort(function (a, b) { return b[1] - a[1]; });
      var got = 0;
      for (var ci = 0; ci < cand.length && got < want; ci++) {
        var id = cand[ci][0];
        if (chosen.indexOf(id) >= 0) continue;
        if (!o.allowConflicts && chosen.some(function (c) { return conflict(kat, c, id); })) continue;
        var g = kat[id] ? kat[id].grupa : "";
        if (st.cap && (groups[g] || 0) >= groupCap(o.n)) continue;
        chosen.push(id);
        groups[g] = (groups[g] || 0) + 1;
        got++;
      }
      if (got < want) return null;
    }
    return chosen.length === o.n ? chosen : null;
  }

  /* o: { kat: {id: def}, avail: {id: {c: {L: n}}}, mode, n, round, players, sel, fixed, keep,
          letters: [...], usedL: [...], used: {id: ile}, prevSet: [...], seed }
     zwraca { L, cats, stage, note } albo { err, bad } */
  function draw(o) {
    var R = rng(o.seed), kat = o.kat, mode = o.mode, n = o.n | 0;
    var letters = (o.letters && o.letters.length ? o.letters : LETTERS_DEF).slice();
    var usedL = o.usedL || [], used = o.used || {};
    var ids = Object.keys(kat);
    var pool = { 0: [], 1: [], 2: [], 3: [] };
    var custom = mode === "wl";
    if (custom) {
      pool[0] = (o.sel || []).filter(function (id) { return kat[id]; });
      if (o.fixed) n = pool[0].length;
    } else {
      ids.forEach(function (id) {
        var p = kat[id].poziom;
        if (mode === "klas" && p !== 1) return;
        if (mode === "roz" && p > 2) return;
        pool[p].push(id);
      });
    }
    var base = {
      kat: kat, avail: o.avail, n: n, pool: pool, used: used, allowConflicts: custom,
      fresh0: false, prevSet: o.prevSet || null
    };
    var pref = PREF_MIN[mode] || 2;
    var top = Math.max(pref, Math.min(o.players || 0, 6));
    var mins = [];
    [top, pref, Math.ceil(pref / 2), 1].forEach(function (m) { if (mins.indexOf(m) < 0) mins.push(m); });
    var q0 = custom ? null : quotas(mode, n, o.round || 0);
    /* etapy luzowania wymagań – od najostrzejszego */
    var stages = [];
    var keepSet = o.keep && o.keep.length ? o.keep.filter(function (id) { return kat[id]; }) : null;
    if (custom && o.fixed) keepSet = pool[0].slice();
    mins.forEach(function (m) { stages.push({ min: m, reuseC: false, reuseL: false, cap: true, q: q0 }); });
    stages.push({ min: 1, reuseC: true, reuseL: false, cap: true, q: q0 });
    stages.push({ min: 1, reuseC: true, reuseL: true, cap: true, q: q0 });
    if (q0 && mode !== "klas") {
      flexQuotas(mode, n, q0).forEach(function (q) { stages.push({ min: 1, reuseC: true, reuseL: true, cap: true, q: q, flex: 1 }); });
    }
    stages.push({ min: 1, reuseC: true, reuseL: true, cap: false, q: q0 });
    if (q0 && mode !== "klas") flexQuotas(mode, n, q0).forEach(function (q) { stages.push({ min: 1, reuseC: true, reuseL: true, cap: false, q: q, flex: 1 }); });

    /* świeże kategorie: dopóki w puli są niewykorzystane, nie bierzemy wykorzystanych */
    var allPool = custom ? pool[0] : pool[1].concat(pool[2], pool[3]);
    var freshLeft = allPool.filter(function (id) { return !o.prevSet || o.prevSet.indexOf(id) < 0; }).length;
    base.fresh0 = freshLeft < n;

    for (var si = 0; si < stages.length; si++) {
      var st = stages[si];
      var Ls = letters.filter(function (L) { return st.reuseL || usedL.indexOf(L) < 0; });
      if (!Ls.length) continue;
      var ok = [];
      for (var li = 0; li < Ls.length; li++) {
        var L = Ls[li], set = null;
        if (keepSet) {
          var fine = keepSet.every(function (id) { return countOf(o.avail, id, L) >= st.min; });
          if (fine) set = keepSet.slice();
        } else {
          for (var t = 0; t < 24 && !set; t++) {
            var s = build(L, base, st, R);
            if (s && (!o.prevSet || !sameSet(s, o.prevSet) || si >= stages.length - 2)) set = s;
          }
        }
        if (set) {
          var score = set.reduce(function (a, id) { return a + Math.log(1 + Math.min(countOf(o.avail, id, L), 40)); }, 0);
          ok.push([L, set, score]);
        }
      }
      if (ok.length) {
        /* preferuj kombinacje z większą liczbą odpowiedzi, ale zostaw losowość */
        ok.sort(function (a, b) { return b[2] - a[2]; });
        var top3 = ok.slice(0, Math.max(3, Math.ceil(ok.length * 0.6)));
        var tot = top3.reduce(function (a, x) { return a + x[2]; }, 0), r = R() * tot, pick = top3[0];
        for (var k = 0; k < top3.length; k++) { r -= top3[k][2]; if (r <= 0) { pick = top3[k]; break; } }
        var cats = keepSet ? pick[1] : shuffle(pick[1], R);
        /* ponowna weryfikacja całego zestawu */
        if (!cats.every(function (id) { return countOf(o.avail, id, pick[0]) >= 1; })) continue;
        return { L: pick[0], cats: cats, stage: si, min: st.min, flex: !!st.flex, reuseL: !!st.reuseL, reuseC: !!st.reuseC };
      }
    }
    if (keepSet) return { err: "keep", bad: blockers(keepSet, o.avail, letters) };
    return { err: "none", bad: [] };
  }
  /* lekka zmiana proporcji trudności (±1 między sąsiednimi poziomami) */
  function flexQuotas(mode, n, q) {
    var out = [];
    var mv = function (from, to) {
      if (q[from] <= 0) return;
      var x = { 1: q[1], 2: q[2], 3: q[3] };
      x[from]--; x[to]++;
      out.push(x);
    };
    if (mode === "roz") { mv(2, 1); mv(1, 2); }
    if (mode === "eks") { mv(3, 2); mv(2, 1); mv(3, 1); }
    return out;
  }
  /* które kategorie blokują najwięcej liter (do komunikatu w trybie własnym) */
  function blockers(set, avail, letters) {
    return set.map(function (id) {
      return [id, letters.filter(function (L) { return countOf(avail, id, L) < 1; }).length];
    }).filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; }).map(function (x) { return x[0]; });
  }
  /* sprawdzenie ustawień trybu własnego przed grą */
  function checkCustom(o) {
    var kat = o.kat, sel = (o.sel || []).filter(function (id) { return kat[id]; });
    var letters = o.letters && o.letters.length ? o.letters : LETTERS_DEF;
    var res = { ok: true, msg: "", warn: [], bad: [], letters: 0 };
    if (o.fixed) {
      if (sel.length < 3 || sel.length > 10) { res.ok = false; res.msg = "Przy stałym zestawie zaznacz od 3 do 10 kategorii."; return res; }
      var good = letters.filter(function (L) { return sel.every(function (id) { return countOf(o.avail, id, L) >= 1; }); });
      res.letters = good.length;
      if (!good.length) {
        res.ok = false;
        res.bad = blockers(sel, o.avail, letters).slice(0, 3);
        res.msg = "Ten zestaw nie ma żadnej litery, na którą każda kategoria ma odpowiedź.";
        return res;
      }
      if (good.length < (o.rounds || 1)) res.warn.push(`Pasuje tylko ${good.length} ${good.length === 1 ? "litera" : "liter"} – litery będą się powtarzać.`);
    } else {
      if (sel.length < o.n) { res.ok = false; res.msg = `Zaznacz co najmniej ${o.n} kategorii (tyle jest na rundę).`; return res; }
      var test = draw({ kat: kat, avail: o.avail, mode: "wl", n: o.n, sel: sel, letters: letters, seed: 7 });
      if (test.err) { res.ok = false; res.msg = "Z tej puli nie da się ułożyć rundy."; res.bad = blockers(sel, o.avail, letters).slice(0, 3); return res; }
    }
    var pairs = [];
    for (var i = 0; i < sel.length; i++) for (var j = i + 1; j < sel.length; j++) if (conflict(kat, sel[i], sel[j])) pairs.push([sel[i], sel[j]]);
    if (pairs.length) res.warn.push("Podobne kategorie: " + pairs.slice(0, 4).map(function (p) { return kat[p[0]].nazwa + " i " + kat[p[1]].nazwa; }).join(", ") + (pairs.length > 4 ? "…" : "") + " – ta sama odpowiedź może pasować do obu.");
    return res;
  }

  var PMS = {
    norm: norm, fold: fold, clean: clean, firstLetter: firstLetter, personLetter: personLetter, letterOf: letterOf,
    baseLetter: baseLetter, lev: lev, typoMax: typoMax, parseDb: parseDb, mergeDb: mergeDb, verify: verify, junk: junk,
    REASON: REASON, LETTERS_ALL: LETTERS_ALL, LETTERS_DEF: LETTERS_DEF, PREF_MIN: PREF_MIN,
    quotas: quotas, conflict: conflict, draw: draw, checkCustom: checkCustom, countOf: countOf, groupCap: groupCap, rng: rng
  };
  if (typeof module !== "undefined" && module.exports) module.exports = PMS;
  else root.PMS = PMS;
})(typeof window !== "undefined" ? window : this);
