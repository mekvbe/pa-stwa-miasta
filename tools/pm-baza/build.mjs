// Buduje bazę odpowiedzi Państw-Miast, bazę dostępności liter i raport pokrycia.
// Uruchomienie: cd tools/pm-baza && npm install && npm run build
// Wynik:
//   pm/baza/<id>.txt                 – odpowiedzi danej kategorii (pobiera tylko telefon gospodarza po rundzie)
//   pm/dostepnosc.json               – liczby odpowiedzi kategoria × litera (bez samych odpowiedzi)
//   index.html                       – wstrzyknięte definicje kategorii i dostępność (między znacznikami PM_KAT)
//   tools/pm-baza/dostepnosc-przyklady.json – dostępność z przykładami (do przeglądu, gra tego nie wczytuje)
//   tools/pm-baza/RAPORT.md          – raport pokrycia bazy
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const PMS = require(path.join(ROOT, "pm", "pm-silnik.js"));
const KAT = JSON.parse(fs.readFileSync(path.join(HERE, "kategorie.json"), "utf8"));
const SRC = path.join(HERE, "zrodla");
const OUT = path.join(ROOT, "pm", "baza");
fs.mkdirSync(OUT, { recursive: true });

const cats = KAT.kategorie;
const byId = Object.fromEntries(cats.map((c) => [c.id, c]));
// konflikty zawsze w obie strony
for (const c of cats) for (const o of c.konflikty || []) {
  const d = byId[o];
  if (!d) throw new Error(`Nieznany konflikt ${c.id} → ${o}`);
  d.konflikty = d.konflikty || [];
  if (!d.konflikty.includes(c.id)) d.konflikty.push(c.id);
}

// ---------- źródła ----------
const SOURCES = {}; // id -> opis źródeł
const own = {}; // id -> [[nazwa, ...warianty, pseudo]]
const note = (id, s) => (SOURCES[id] = SOURCES[id] || new Set()).add(s);
const add = (id, names, pseudo = false) => {
  names = names.map((x) => PMS.clean(x)).filter(Boolean);
  if (!names.length) return;
  (own[id] = own[id] || []).push({ n: names, p: pseudo });
};
function readList(id, file = id) {
  const fn = path.join(SRC, file + ".txt");
  if (!fs.existsSync(fn)) return 0;
  let n = 0;
  for (const raw of fs.readFileSync(fn, "utf8").split(/\r?\n/)) {
    const ln = raw.trim();
    if (!ln) continue;
    if (ln.startsWith("#")) { note(id, ln.replace(/^#\s*/, "")); continue; }
    for (let item of ln.split(";")) {
      item = item.trim();
      if (!item) continue;
      let pseudo = false;
      if (item.startsWith("@")) { pseudo = true; item = item.slice(1); }
      add(id, item.split("|"), pseudo);
      n++;
    }
  }
  return n;
}

// Państwa: i18n-iso-countries (MIT), nazwy polskie; lista państw: 193 członków ONZ + Watykan, Palestyna, Kosowo, Tajwan
const SOVEREIGN = "AF AL DZ AD AO AG SA AR AM AU AT AZ BS BH BD BB BE BZ BJ BT BY BO BA BW BR BN BG BF BI CL CN HR CY TD ME CZ DK CD DM DO DJ EG EC ER EE SZ ET FJ PH FI FR GA GM GH GR GD GE GY GT GN GW GQ HT ES NL HN IN ID IQ IR IE IS IL JM JP YE JO KH CM CA QA KZ KE KG KI CO KM CG KR KP CR CU KW LA LS LB LR LY LI LT LU LV MK MG MW MV MY ML MT MA MR MU MX FM MM MD MC MN MZ NA NR NP DE NE NG NI NO NZ OM PK PW PA PG PY PE PL PT ZA CF CV RU RO RW KN LC VC SV WS SM SN RS SC SL SG SK SI SO LK US SD SS SR SY CH SE TJ TH TZ TL TG TO TT TN TR TM TV UG UA UY UZ VU VA VE HU GB VN IT CI MH SB ST ZM ZW AE PS XK TW".split(" ");
{
  const iso = require("i18n-iso-countries");
  iso.registerLocale(require("i18n-iso-countries/langs/pl.json"));
  const ALIAS = {
    US: ["USA", "Stany", "Ameryka"], GB: ["Anglia? ", "Zjednoczone Królestwo"], KR: ["Korea"], CD: ["DR Konga", "Kongo-Kinszasa"], CG: ["Kongo-Brazzaville"],
    CZ: ["Republika Czeska"], NL: ["Niderlandy"], MK: ["Macedonia"], AE: ["Emiraty", "ZEA"], ZA: ["Republika Południowej Afryki", "RPA"],
    CF: ["RŚA"], BA: ["Bośnia"], TT: ["Trynidad"], VC: ["Saint Vincent"], KN: ["Saint Kitts"], ST: ["Wyspy Świętego Tomasza"], MM: ["Birma"],
    SZ: ["Suazi"], CI: ["Côte d'Ivoire"], TL: ["Timor"], DE: ["RFN"], RU: ["Federacja Rosyjska"], VA: ["Państwo Watykańskie"], CV: ["Wyspy Zielonego Przylądka"],
  };
  for (const code of SOVEREIGN) {
    const names = iso.getName(code, "pl", { select: "all" });
    if (!names || !names.length) throw new Error("Brak nazwy państwa " + code);
    add("panstwo", [...names, ...(ALIAS[code] || []).filter((x) => !x.endsWith("? "))]);
  }
  note("panstwo", "i18n-iso-countries (licencja MIT) – polskie nazwy państw; lista: państwa członkowskie ONZ + Watykan, Palestyna, Kosowo, Tajwan");
}

// Miasta w Polsce: pakiet polish-cities (ODbL 1.0; dane GUS TERYT + OpenStreetMap) – miejscowości z prawami miejskimi
{
  const pc = require("polish-cities/data/city.json").city;
  for (const c of pc) add("miasto_pl", [c.name]);
  note("miasto_pl", `polish-cities ${require("polish-cities/package.json").version} (ODbL 1.0) – wykaz miast GUS TERYT; ${pc.length} miast`);
}

// Imiona: kalendarz imienin (pakiet imieniny, MIT) + lista redakcyjna; płeć wg końcówki (jak w pakiecie wolacz, MIT)
{
  const MALE_A = new Set(["barnaba", "bonawentura", "dyzma", "jarema", "kosma", "kuba", "luca", "misza", "nikita", "saba", "sasza", "zawisza", "bodzia", "jona", "akiba"]);
  const FEMALE_NOT_A = new Set(["abigail", "beatrycze", "carmen", "doris", "ester", "inez", "ingrid", "iris", "karmen", "lili", "mercedes", "miriam", "nel", "nicole", "nikol", "noemi", "rachel", "rut", "ruth", "astrid", "chloe", "sophie", "grace", "lily", "ruby", "harper", "ella", "emma", "mia", "ava", "isabella", "charlotte", "olivia", "sophia", "aiko", "yuki", "fatima", "aisha", "ula", "ulla", "edyta"]);
  const fem = (n) => {
    const k = n.toLowerCase();
    if (FEMALE_NOT_A.has(k)) return true;
    if (MALE_A.has(k)) return false;
    return k.endsWith("a") || k.endsWith("e") && ["beatrycze", "chloe", "sophie", "grace"].includes(k);
  };
  const all = new Set();
  for (const month of require("imieniny/lib/imiona.js")) for (const day of month) for (const n of day || []) if (typeof n === "string" && n.trim()) all.add(n.trim());
  note("imie_z", "imieniny 1.0.1 (MIT) – polski kalendarz imienin; płeć według końcówki imienia (reguła z pakietu wolacz, MIT)");
  note("imie_m", "imieniny 1.0.1 (MIT) – polski kalendarz imienin; płeć według końcówki imienia (reguła z pakietu wolacz, MIT)");
  const extra = fs.readFileSync(path.join(SRC, "imie_extra.txt"), "utf8").split(/\r?\n/).filter((l) => l && !l.startsWith("#")).join(";").split(";").map((x) => x.trim()).filter(Boolean);
  note("imie_z", "lista redakcyjna – popularne imiona współczesne i zagraniczne");
  note("imie_m", "lista redakcyjna – popularne imiona współczesne i zagraniczne");
  for (const n of all) add(fem(n) ? "imie_z" : "imie_m", [n]);
  for (const item of extra) {
    const names = item.split("|");
    add(fem(names[0]) ? "imie_z" : "imie_m", names);
  }
}

// Języki: CLDR (Unicode-3.0) – polskie nazwy języków; bez polskiego
{
  const L = require("cldr-localenames-full/main/pl/languages.json").main.pl.localeDisplayNames.languages;
  let n = 0;
  for (const [code, name] of Object.entries(L)) {
    if (code.includes("-alt-") || code.includes("_") || code === "pl" || code === "und" || code === "zxx" || code === "mul") continue;
    if (/[()]/.test(name) || /\d/.test(name)) continue;
    if (name.toLowerCase().startsWith("polski")) continue;
    add("jezyk", [name, "język " + name]);
    n++;
  }
  note("jezyk", `CLDR 49 (Unicode License v3) – ${n} polskich nazw języków`);
}

// Waluty: CLDR – polskie nazwy walut (bez historycznych z datami w nawiasie); wariant: samo pierwsze słowo
{
  const C = require("cldr-numbers-full/main/pl/currencies.json").main.pl.numbers.currencies;
  let n = 0;
  for (const [code, v] of Object.entries(C)) {
    const name = v.displayName;
    if (!name || /[()]/.test(name) || /\d/.test(name)) continue;
    const first = name.split(" ")[0];
    add("waluta", [name, first, code]);
    n++;
  }
  note("waluta", `CLDR 49 (Unicode License v3) – ${n} polskich nazw walut; wariantem jest samo pierwsze słowo (np. „dolar”) i kod ISO`);
}

// Jednostki: lista redakcyjna + CLDR (liczba pojedyncza z wzorca „{0} metr”)
{
  const U = require("cldr-units-full/main/pl/units.json").main.pl.units.long;
  let n = 0;
  for (const v of Object.values(U)) {
    const pat = v && (v["unitPattern-count-one"] || "");
    if (!pat.includes("{0}")) continue;
    const name = pat.replace("{0}", "").replace(/\s+/g, " ").trim();
    if (!name || name.length < 2 || /[{}\d/]/.test(name) || /^część|^na |^punkt|^element|^znak/.test(name)) continue;
    add("jednostka", [name]);
    n++;
  }
  note("jednostka", `CLDR 49 (Unicode License v3) – ${n} nazw jednostek`);
}

// Czasownik / przymiotnik / rzeczownik: słownik SJP.PL (pakiet dictionary-pl; GPL/LGPL/MPL),
// część mowy rozpoznana po znacznikach odmiany Hunspella (czasownik: bezokolicznik + odmiana osobowa;
// przymiotnik: odmiana przymiotnikowa, bez form z „nie-” i „naj-” oraz imiesłowów na -ący;
// rzeczownik: odmiana rzeczownikowa, bez zaprzeczonych rzeczowników odczasownikowych)
{
  const dic = fs.readFileSync(path.join(HERE, "node_modules", "dictionary-pl", "index.dic"), "utf8").split("\n");
  const V = [], A = new Set(), N = [];
  const NF = new Set("MNOPQRSTUVZA");
  const rows = [];
  for (const raw of dic) {
    const ln = raw.trim();
    const i = ln.indexOf("/");
    const w = i < 0 ? ln : ln.slice(0, i), f = i < 0 ? "" : ln.slice(i + 1);
    if (!/^[a-ząćęłńóśźż]{2,}$/.test(w)) continue;
    rows.push([w, new Set(f)]);
  }
  for (const [w, fs_] of rows) if ((w.endsWith("ć") || w.endsWith("c")) && fs_.has("H")) V.push(w);
  for (const [w, fs_] of rows) if (/[yi]$/.test(w) && fs_.has("X") && fs_.has("x")) A.add(w);
  const adj = [...A].filter((w) => !(w.startsWith("nie") && A.has(w.slice(3))) && !w.startsWith("naj") && !/ący$/.test(w));
  for (const [w, fs_] of rows) {
    if (fs_.has("H") || fs_.has("X")) continue;
    if (![...fs_].some((x) => NF.has(x))) continue;
    if (w.startsWith("nie") && /(nie|cie)$/.test(w)) continue;
    N.push(w);
  }
  for (const w of ["iść", "jeść", "móc", "być", "mieć", "wziąć", "wyjść", "przyjść", "pójść", "znaleźć", "biec", "piec", "strzec"]) if (!V.includes(w)) V.push(w);
  for (const w of V) add("czasownik", [w]);
  for (const w of adj) add("przymiotnik", [w]);
  for (const w of N) add("rzeczownik", [w]);
  const ver = JSON.parse(fs.readFileSync(path.join(HERE, "node_modules", "dictionary-pl", "package.json"), "utf8")).version;
  note("czasownik", `słownik SJP.PL przez dictionary-pl ${ver} (GPL-3.0/LGPL-3.0/MPL-2.0) – ${V.length} bezokoliczników`);
  note("przymiotnik", `słownik SJP.PL przez dictionary-pl ${ver} – ${adj.length} przymiotników (bez form z nie-/naj- i imiesłowów na -ący)`);
  note("rzeczownik", `słownik SJP.PL przez dictionary-pl ${ver} – ${N.length} rzeczowników w mianowniku`);
}

// Listy redakcyjne
for (const c of cats) readList(c.id);

// ---------- składanie, normalizacja, zapis ----------
const LETTERS = PMS.LETTERS_ALL;
const rule = (id) => (byId[id].litera === "surname" ? "surname" : "first");
const files = {};
const dbs = {};
for (const c of cats) {
  const seen = new Map();
  const lines = [];
  for (const e of own[c.id] || []) {
    const key = PMS.norm(e.n[0]);
    if (!key) continue;
    if (seen.has(key)) {
      // scal warianty
      const prev = lines[seen.get(key)];
      for (const a of e.n.slice(1)) if (!prev.n.some((x) => PMS.norm(x) === PMS.norm(a))) prev.n.push(a);
      continue;
    }
    seen.set(key, lines.length);
    lines.push({ n: e.n.filter((x, i, arr) => arr.findIndex((y) => PMS.norm(y) === PMS.norm(x)) === i), p: e.p });
  }
  lines.sort((a, b) => a.n[0].localeCompare(b.n[0], "pl"));
  const text = lines.map((e) => (e.p ? "@" : "") + e.n.join("|")).join("\n") + "\n";
  files[c.id] = text;
  fs.writeFileSync(path.join(OUT, c.id + ".txt"), lines.length ? text : "");
}
// kategorie złożone (np. Zwierzę = własna lista + ssaki + ptaki…)
const compose = (id, acc = new Set()) => {
  if (acc.has(id)) return acc;
  acc.add(id);
  for (const s of byId[id].sklad || []) compose(s, acc);
  return acc;
};
const avail = {};
const examples = {};
const report = [];
let total = 0;
for (const c of cats) {
  const parts = [...compose(c.id)];
  const text = parts.map((p) => files[p] || "").join("\n");
  const db = PMS.parseDb(text, rule(c.id));
  dbs[c.id] = db;
  const cnt = {}, ex = {};
  const counted = new Set();
  db.e.forEach((e, i) => {
    const k = PMS.norm(e.n);
    if (counted.has(k)) return;
    counted.add(k);
    const L = PMS.letterOf(e.n, rule(c.id), e.p);
    if (!LETTERS.includes(L)) return;
    cnt[L] = (cnt[L] || 0) + 1;
    (ex[L] = ex[L] || []).length < 3 && ex[L].push(e.n);
  });
  const ownN = (own[c.id] || []).length ? files[c.id].trim().split("\n").length : 0;
  total += ownN;
  avail[c.id] = { c: cnt, z: c.zamknieta ? 1 : 0, n: counted.size };
  examples[c.id] = Object.fromEntries(LETTERS.map((L) => [L, cnt[L] ? { status: "potwierdzone", count: cnt[L], examples: ex[L] } : { status: c.zamknieta ? "potwierdzony brak" : "brak danych", count: 0 }]));
  report.push({ c, parts, cnt, own: ownN, all: counted.size });
}

// ---------- wstrzyknięcie do index.html ----------
const GAME_L = PMS.LETTERS_DEF;
const katOut = {};
for (const c of cats) {
  katOut[c.id] = { nazwa: c.nazwa, poziom: c.poziom, grupa: c.grupa, opis: c.opis || "", litera: rule(c.id), konflikty: c.konflikty || [], sklad: c.sklad || [], zamknieta: !!c.zamknieta };
}
const injected = `/*PM_KAT_START*/\n  var PM_KAT = ${JSON.stringify({ grupy: KAT.grupy, kat: katOut, kolej: cats.map((c) => c.id) })};\n  var PM_DOST = ${JSON.stringify(avail)};\n  /*PM_KAT_END*/`;
const idx = path.join(ROOT, "index.html");
let html = fs.readFileSync(idx, "utf8");
if (!/\/\*PM_KAT_START\*\/[\s\S]*?\/\*PM_KAT_END\*\//.test(html)) throw new Error("Brak znaczników PM_KAT w index.html");
html = html.replace(/\/\*PM_KAT_START\*\/[\s\S]*?\/\*PM_KAT_END\*\//, () => injected);
fs.writeFileSync(idx, html);
fs.writeFileSync(path.join(ROOT, "pm", "dostepnosc.json"), JSON.stringify(avail));
fs.writeFileSync(path.join(HERE, "dostepnosc-przyklady.json"), JSON.stringify(examples, null, 1));

// ---------- raport ----------
const lvlName = { 1: "Klasyczne", 2: "Rozszerzone", 3: "Ekspert" };
const pref = { 1: 5, 2: 3, 3: 2 };
let md = `# Raport pokrycia bazy – Państwa-Miasta\n\nWygenerowano: ${new Date().toISOString().slice(0, 10)} · skrypt \`tools/pm-baza/build.mjs\`\n\n`;
md += `Litery w grze: ${GAME_L.join(" ")} (Ć, Ń, Ó, Ź, Ą, Ę, Q, V, X, Y domyślnie wyłączone).\n\n`;
md += `Łącznie odpowiedzi w plikach bazy: **${total.toLocaleString("pl-PL")}** (bez liczenia kategorii złożonych drugi raz).\n\n`;
md += `Legenda: liczba = potwierdzone odpowiedzi na literę · **–** = potwierdzony brak (lista pełna) · **?** = brak danych · pogrubione liczby są poniżej preferowanego minimum dla poziomu (5/3/2).\n\n`;
for (const lvl of [1, 2, 3]) {
  md += `## ${lvlName[lvl]}\n\n| Kategoria | Odp. | ${GAME_L.join(" | ")} | Liter OK | Uwagi |\n|---|---:|${GAME_L.map(() => "---:").join("|")}|---:|---|\n`;
  for (const r of report.filter((x) => x.c.poziom === lvl)) {
    const cells = GAME_L.map((L) => {
      const n = r.cnt[L] || 0;
      if (!n) return r.c.zamknieta ? "–" : "?";
      return n < pref[lvl] ? `**${n}**` : String(n);
    });
    const okL = GAME_L.filter((L) => r.cnt[L]).length;
    const low = GAME_L.filter((L) => (r.cnt[L] || 0) < pref[lvl] && !(r.c.zamknieta && !r.cnt[L])).length;
    const uw = [];
    if (r.parts.length > 1) uw.push("liczy też: " + r.parts.slice(1).map((p) => byId[p].nazwa).join(", "));
    if (low > 6 && !r.c.zamknieta) uw.push("**do uzupełnienia** (" + low + " liter poniżej minimum)");
    md += `| ${r.c.nazwa} | ${r.all} | ${cells.join(" | ")} | ${okL}/${GAME_L.length} | ${uw.join("; ")} |\n`;
  }
  md += "\n";
}
md += `## Brakujące kombinacje (brak danych, litery z puli gry)\n\n`;
for (const r of report) {
  const miss = GAME_L.filter((L) => !r.cnt[L]);
  if (miss.length) md += `- **${r.c.nazwa}**: ${miss.join(" ")}${r.c.zamknieta ? " (potwierdzony brak – lista pełna)" : ""}\n`;
}
md += `\n## Źródła danych\n\n`;
for (const c of cats) {
  const s = SOURCES[c.id];
  if (s && s.size) md += `- **${c.nazwa}** (\`${c.id}\`): ${[...s].join("; ")}\n`;
}
md += `\nListy redakcyjne są w \`tools/pm-baza/zrodla/*.txt\` (jedna odpowiedź = nazwa|warianty; „@” = pseudonim). Po każdej zmianie uruchom \`npm run build\` i \`npm test\`.\n`;
fs.writeFileSync(path.join(HERE, "RAPORT.md"), md);

console.log(`Kategorie: ${cats.length}; odpowiedzi w plikach: ${total}`);
for (const r of report) console.log(`${r.c.id.padEnd(13)} ${String(r.all).padStart(6)}  ${GAME_L.map((L) => (r.cnt[L] ? (r.cnt[L] > 99 ? "+" : String(r.cnt[L]).padStart(2)) : " .")).join(" ")}`);
