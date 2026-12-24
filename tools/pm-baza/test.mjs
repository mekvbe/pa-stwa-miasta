// Testy silnika Państw-Miast: losowanie (symulacja 10 000 rund na tryb), sprawdzanie odpowiedzi, baza.
// Uruchomienie: cd tools/pm-baza && npm test   (najpierw npm run build)
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const PMS = require(path.join(ROOT, "pm", "pm-silnik.js"));
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const m = html.match(/var PM_KAT = (\{[\s\S]*?\});\n\s*var PM_DOST = (\{[\s\S]*?\});\n\s*\/\*PM_KAT_END\*\//);
if (!m) throw new Error("Brak PM_KAT w index.html – uruchom npm run build");
const KAT = JSON.parse(m[1]).kat, DOST = JSON.parse(m[2]);
const fileDost = JSON.parse(fs.readFileSync(path.join(ROOT, "pm", "dostepnosc.json"), "utf8"));

let ok = 0, fail = 0;
const out = [];
const check = (cond, msg) => { if (cond) ok++; else { fail++; out.push("FAIL " + msg); } };
const section = (t) => out.push("\n## " + t);

// ---------- baza i definicje ----------
section("Baza i definicje kategorii");
const ids = Object.keys(KAT);
check(ids.length === 70, `70 kategorii (jest ${ids.length})`);
check([1, 2, 3].map((p) => ids.filter((id) => KAT[id].poziom === p).length).join() === "8,39,23", "podział 8/39/23");
check(JSON.stringify(DOST) === JSON.stringify(fileDost), "dostępność w index.html = pm/dostepnosc.json");
for (const id of ids) {
  const f = path.join(ROOT, "pm", "baza", id + ".txt");
  check(fs.existsSync(f), `plik bazy ${id}.txt istnieje`);
  check(DOST[id] && DOST[id].n > 0, `kategoria ${id} ma odpowiedzi w bazie`);
  for (const c of KAT[id].konflikty) check(KAT[c] && KAT[c].konflikty.includes(id), `konflikt ${id}↔${c} symetryczny`);
}
// dostępność liczona z tej samej bazy, którą sprawdzamy odpowiedzi
const dbCache = {};
const dbOf = (id) => {
  if (dbCache[id]) return dbCache[id];
  const parts = [id];
  const walk = (x) => (KAT[x].sklad || []).forEach((y) => { if (!parts.includes(y)) { parts.push(y); walk(y); } });
  walk(id);
  const text = parts.map((p) => fs.readFileSync(path.join(ROOT, "pm", "baza", p + ".txt"), "utf8")).join("\n");
  return (dbCache[id] = PMS.parseDb(text, KAT[id].litera));
};
for (const id of ids) {
  const db = dbOf(id);
  const cnt = {};
  const seen = new Set();
  for (const e of db.e) {
    const k = PMS.norm(e.n);
    if (seen.has(k)) continue;
    seen.add(k);
    const L = PMS.letterOf(e.n, KAT[id].litera, e.p);
    cnt[L] = (cnt[L] || 0) + 1;
  }
  const bad = PMS.LETTERS_DEF.filter((L) => (cnt[L] || 0) !== (PMS.countOf(DOST, id, L)));
  check(!bad.length, `dostępność ${id} zgodna z bazą (różnice: ${bad.join(" ")})`);
  // każda litera z potwierdzoną odpowiedzią: przykładowa odpowiedź przechodzi sprawdzenie na zielono
  for (const L of PMS.LETTERS_DEF) {
    if (!PMS.countOf(DOST, id, L)) continue;
    const e = db.e.find((x) => PMS.letterOf(x.n, KAT[id].litera, x.p) === L);
    const v = PMS.verify(e.n, L, KAT[id].litera, db);
    check(v.s === "g", `${id}/${L}: „${e.n}” potwierdzona (${v.s}:${v.r})`);
  }
}
// zamknięte listy: znane braki
check(PMS.countOf(DOST, "panstwo", "Ż") === 0 && DOST.panstwo.z === 1, "Państwo na Ż: potwierdzony brak");
check(PMS.countOf(DOST, "pierwiastek", "Ł") === 0 && DOST.pierwiastek.z === 1, "Pierwiastek na Ł: potwierdzony brak");
check(PMS.countOf(DOST, "panstwo", "K") >= 5, "Państwo na K: co najmniej 5");

// ---------- sprawdzanie odpowiedzi ----------
section("Sprawdzanie odpowiedzi");
const P = dbOf("panstwo");
const t = (a, L, s, r, db = P, rule = "first") => {
  const v = PMS.verify(a, L, rule, db);
  check(v.s === s && (!r || v.r === r), `„${a}” / ${L} → ${s}:${r || "*"} (jest ${v.s}:${v.r}${v.sug ? " → " + v.sug : ""})`);
  return v;
};
t("Kanada", "K", "g", "ok");
t("kanada", "K", "g", "ok");
t("KANADA", "K", "g", "ok");
t("  Kanada   ", "K", "g", "ok");
t("Kanadda", "K", "y", "typo");
t("Kanda", "K", "y", "typo");
t("Lotwa", "Ł", "y", "dia");
t("Łotwa", "L", "r", "let");
t("Polska", "K", "r", "let");
t("Kotek", "K", "y", "nf");
t("", "K", "n", "empty");
t("   ", "K", "n", "empty");
t("!!!???", "K", "r", "junk");
t("kkkkkk", "K", "r", "junk");
t("Niemcy", "N", "g", "ok");
t("USA", "U", "g", "ok");
t("Stany Zjednoczone", "S", "g", "ok");
t("Wybrzeże Kości Słoniowej", "W", "g", "ok");
t("Watykan", "W", "g", "ok");
// brak bazy nigdy nie daje czerwonego
t("Kanada", "K", "y", "nodb", null);
// nazwiska
const A = dbOf("sportowiec");
t("Robert Lewandowski", "L", "g", "ok", A, "surname");
t("Lewandowski", "L", "g", "ok", A, "surname");
t("Robert Lewandowski", "R", "y", "sur", A, "surname");
t("Iga Świątek", "Ś", "g", "ok", A, "surname");
t("Iga Swiatek", "Ś", "y", "dia", A, "surname");
t("Jan Kowalski", "K", "y", "nf", A, "surname");
const S = dbOf("piosenkarz");
t("Sanah", "S", "g", "ok", S, "surname");
t("Dawid Podsiadło", "P", "g", "ok", S, "surname");
// gramatyka
t("biegać", "B", "g", "ok", dbOf("czasownik"));
t("zielony", "Z", "g", "ok", dbOf("przymiotnik"));
t("dom", "D", "g", "ok", dbOf("rzeczownik"));
t("Łódź", "Ł", "g", "ok", dbOf("miasto_pl"));
t("Lodz", "Ł", "y", "dia", dbOf("miasto_pl"));
t("Bielsko Biała", "B", "g", "ok", dbOf("miasto_pl"));
// identyczne odpowiedzi → ten sam klucz grupy
const g1 = PMS.verify("Kanada", "K", "first", P).g, g2 = PMS.verify(" KANADA", "K", "first", P).g;
check(g1 === g2, "Kanada = KANADA (ten sam klucz)");
const g3 = PMS.verify("Stany Zjednoczone", "S", "first", P).g, g4 = PMS.verify("USA", "U", "first", P).g;
check(g3 === g4, "Stany Zjednoczone = USA (wariant tej samej odpowiedzi)");
check(PMS.verify("Kanadda", "K", "first", P).g !== g1, "literówka nie łączy się automatycznie z poprawną odpowiedzią");

// ---------- losowanie ----------
section("Losowanie – symulacja");
const modes = ["klas", "roz", "eks"];
const stats = {};
for (const mode of modes) {
  const st = (stats[mode] = { reuseL: 0, rounds: 0, bad: 0, conflict: 0, quota: 0, size: 0, relax: 0, repeatL: 0, sameSet: 0, minFail: 0, byStage: {}, letters: {} });
  let seed = 1;
  for (let game = 0; game < 1700; game++) {
    const n = 3 + (game % (mode === "klas" ? 6 : 8));
    const players = 3 + (game % 8);
    const usedL = [], used = {};
    let prev = null;
    const keep = game % 5 === 0;
    let cats = null;
    for (let r = 0; r < 6; r++) {
      const letters = PMS.LETTERS_DEF;
      if (usedL.length >= letters.length) usedL.length = 0;
      const res = PMS.draw({ kat: KAT, avail: DOST, mode, n, round: r, players, letters, usedL, used, prevSet: prev, keep: keep && r > 0 ? cats : null, seed: seed++ });
      st.rounds++;
      if (res.err) { st.bad++; continue; }
      st.byStage[res.stage] = (st.byStage[res.stage] || 0) + 1;
      st.letters[res.L] = (st.letters[res.L] || 0) + 1;
      if (res.cats.length !== n) st.size++;
      if (res.cats.some((id) => PMS.countOf(DOST, id, res.L) < 1)) st.minFail++;
      for (let i = 0; i < res.cats.length; i++) for (let j = i + 1; j < res.cats.length; j++) if (PMS.conflict(KAT, res.cats[i], res.cats[j])) st.conflict++;
      const q = PMS.quotas(mode, n, r);
      const lv = { 1: 0, 2: 0, 3: 0 };
      res.cats.forEach((id) => lv[KAT[id].poziom]++);
      if (!keep && (lv[1] !== q[1] || lv[2] !== q[2] || lv[3] !== q[3])) { if (res.flex) st.relax++; else st.quota++; }
      if (usedL.includes(res.L)) { if (res.reuseL) st.reuseL++; else st.repeatL++; }
      const poolSize = mode === "klas" ? 8 : 999;
      if (prev && !keep && poolSize - n >= 2 && prev.slice().sort().join() === res.cats.slice().sort().join()) st.sameSet++;
      usedL.push(res.L);
      res.cats.forEach((id) => (used[id] = (used[id] || 0) + 1));
      prev = res.cats;
      cats = res.cats;
    }
  }
  check(st.rounds >= 10000, `${mode}: co najmniej 10 000 losowań (${st.rounds})`);
  check(st.bad === 0, `${mode}: każda runda się udała (porażki: ${st.bad})`);
  check(st.minFail === 0, `${mode}: żadna kategoria bez potwierdzonej odpowiedzi na literę (${st.minFail})`);
  check(st.size === 0, `${mode}: liczba kategorii zgodna z ustawieniem (${st.size})`);
  check(st.conflict === 0, `${mode}: brak konfliktów kategorii (${st.conflict})`);
  check(st.quota === 0, `${mode}: proporcje poziomów zgodne (odstępstwa bez etapu luzowania: ${st.quota}; z luzowaniem: ${st.relax})`);
  check(st.repeatL === 0, `${mode}: litera powtarza się w cyklu tylko, gdy żadna nowa nie pasuje (bez potrzeby: ${st.repeatL}, z konieczności: ${st.reuseL})`);
  check(st.sameSet === 0, `${mode}: brak identycznych zestawów pod rząd (${st.sameSet})`);
}
// tryb własny
section("Tryb własny");
const chk = (o) => PMS.checkCustom(Object.assign({ kat: KAT, avail: DOST, letters: PMS.LETTERS_DEF, rounds: 3 }, o));
let r1 = chk({ sel: ["panstwo", "miasto", "zwierze", "roslina", "imie", "rzecz"], fixed: true });
check(r1.ok, "stały zestaw klasyczny: można grać");
let r2 = chk({ sel: ["panstwo", "pierwiastek", "waluta", "stolica"], fixed: true });
check(typeof r2.ok === "boolean", `trudny stały zestaw oceniony (${r2.ok ? "ok, liter: " + r2.letters : r2.msg})`);
let r3 = chk({ sel: ["panstwo", "miasto"], fixed: true });
check(!r3.ok, "za mało kategorii przy stałym zestawie → komunikat");
let r4 = chk({ sel: ["miasto", "miasto_pl", "stolica", "rzeka"], fixed: true });
check(r4.ok && r4.warn.some((w) => w.includes("Podobne")), "podobne kategorie → ostrzeżenie, ale można grać");
let r5 = chk({ sel: ["panstwo", "zwierze", "rzecz"], fixed: false, n: 6 });
check(!r5.ok, "pula mniejsza niż kategorie na rundę → komunikat");
// zestaw, którego nie da się rozegrać (sztuczna dostępność)
const fake = { a: { c: { A: 1 } }, b: { c: { B: 1 } }, c: { c: { A: 2, B: 1 } } };
const fk = { a: { nazwa: "A", poziom: 2, grupa: "x", konflikty: [] }, b: { nazwa: "B", poziom: 2, grupa: "y", konflikty: [] }, c: { nazwa: "C", poziom: 2, grupa: "z", konflikty: [] } };
const r6 = PMS.checkCustom({ kat: fk, avail: fake, sel: ["a", "b", "c"], fixed: true, letters: ["A", "B"] });
check(!r6.ok && r6.bad.length > 0, `niemożliwy zestaw → komunikat ze wskazaniem kategorii (${r6.bad.join(",")})`);
// stały zestaw w losowaniu: zawsze te same kategorie, litera pasuje do wszystkich
let custBad = 0;
for (let i = 0; i < 2000; i++) {
  const res = PMS.draw({ kat: KAT, avail: DOST, mode: "wl", sel: ["panstwo", "miasto", "rzeka", "zwierze", "roslina", "imie"], fixed: true, n: 6, letters: PMS.LETTERS_DEF, usedL: [], used: {}, seed: i + 1 });
  if (res.err || res.cats.length !== 6 || res.cats.some((id) => PMS.countOf(DOST, id, res.L) < 1)) custBad++;
}
check(custBad === 0, `tryb własny (stały): 2000 losowań bez błędów (${custBad})`);
// zabezpieczenie przed pętlą: brak możliwości → kończy się błędem, a nie zawiesza
const t0 = Date.now();
const imp = PMS.draw({ kat: fk, avail: fake, mode: "wl", sel: ["a", "b"], fixed: true, n: 2, letters: ["C"], seed: 3 });
check(!!imp.err && Date.now() - t0 < 500, "niemożliwe losowanie kończy się komunikatem (bez nieskończonej pętli)");

// ---------- wynik ----------
const sum = `Testy: ${ok} OK, ${fail} błędów`;
out.unshift("# Testy silnika Państw-Miast\n\n" + sum);
section("Statystyki symulacji");
for (const mode of modes) {
  const st = stats[mode];
  out.push(`- **${mode}**: ${st.rounds} rund; powtórzone litery z konieczności: ${st.reuseL}; etapy luzowania: ${Object.entries(st.byStage).map(([k, v]) => `${k}:${v}`).join(", ")}; zmiana proporcji (etap luzowania): ${st.relax}`);
  out.push(`  - litery: ${Object.entries(st.letters).sort((a, b) => b[1] - a[1]).map(([L, v]) => `${L} ${v}`).join(", ")}`);
}
fs.writeFileSync(path.join(HERE, "TESTY.md"), out.join("\n") + "\n");
console.log(out.filter((l) => l.startsWith("FAIL")).join("\n"));
console.log(sum);
process.exit(fail ? 1 : 0);
