#!/usr/bin/env python3
"""Import kategorii i zdjęć do Planszy (styl MIXPL).

  python3 tools/plansza_import.py PACZKA                          symulacja (nic nie zapisuje)
  python3 tools/plansza_import.py PACZKA --decyzje decyzje.txt --zapisz
  python3 tools/plansza_import.py --cofnij                        cofa ostatni import
  python3 tools/plansza_import.py --lista                         lista importów

Decyzje to tekst z raportu HTML: „GOTOWE: TAK” oraz linie „P-xxxxxxxxxx: TAK/NIE [| poprawiona odpowiedź]”.
Import przerwany w połowie wznawia ponowne uruchomienie tej samej komendy: gotowe pliki są pomijane.
"""
import argparse, datetime, hashlib, json, os, re, shutil, sys

GRA = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DANE = os.path.join(GRA, "mx", "kategorie.js")
ARCH = os.path.join(GRA, ".import")          # dziennik i kopie zapasowe, poza gitem
NAGL = "/* Plik tworzy tools/plansza_import.py. src: [plik, odpowiedź, 1 = tylko przy treściach 18+] */\n"

sha = lambda p: hashlib.sha256(open(p, "rb").read()).hexdigest()

def wczytaj():
    if not os.path.exists(DANE):
        return {"mix": [], "ext": {}}
    m = re.search(r"window\.WMG_DATA = (\{.*\});\s*$", open(DANE, encoding="utf-8").read(), re.S)
    if not m:
        sys.exit("Nie rozumiem mx/kategorie.js. Przerywam, żeby niczego nie nadpisać.")
    return json.loads(m.group(1))

def zapisz(d):
    j = lambda x: json.dumps(x, ensure_ascii=False)
    mix = ",\n".join('{"id": %s, "name": %s, "img": true, "src": [\n%s\n]}' % (
        j(c["id"]), j(c["name"]), ",\n".join(j(i) for i in c["src"])) for c in d["mix"])
    txt = NAGL + 'window.WMG_DATA = {"mix": [\n%s\n],\n"ext": %s};\n' % (mix, j(d["ext"]))
    os.makedirs(os.path.dirname(DANE), exist_ok=True)
    with open(DANE + ".tmp", "w", encoding="utf-8") as f:
        f.write(txt)
    os.replace(DANE + ".tmp", DANE)

def czytaj_decyzje(p):
    gotowe, dec = False, {}
    for l in open(p, encoding="utf-8"):
        l = l.strip()
        if re.match(r"GOTOWE:\s*TAK$", l, re.I):
            gotowe = True
        m = re.match(r"(P-[\w-]+):\s*(TAK|NIE)\s*(?:\|\s*(.+))?$", l, re.I)
        if m:
            dec[m[1]] = (m[2].upper() == "TAK", m[3])
    return gotowe, dec

def importy():
    return sorted(d for d in os.listdir(ARCH) if os.path.isdir(os.path.join(ARCH, d))) if os.path.isdir(ARCH) else []

def cofnij():
    L = [d for d in importy() if not os.path.exists(os.path.join(ARCH, d, "cofniety"))]
    if not L:
        sys.exit("Nie ma czego cofać.")
    k = os.path.join(ARCH, L[-1])
    n = 0
    for l in open(os.path.join(k, "dziennik.jsonl"), encoding="utf-8"):
        r = json.loads(l)
        p = os.path.join(GRA, r.get("dest") or "")
        if r["op"] == "dodano" and r.get("dest") and os.path.isfile(p) and sha(p) == r["sha256"]:
            os.remove(p); n += 1
            if not os.listdir(os.path.dirname(p)):
                os.rmdir(os.path.dirname(p))
    kopia = os.path.join(k, "kategorie.js")
    if os.path.exists(kopia):
        shutil.copy2(kopia, DANE)
    elif os.path.exists(DANE):
        os.remove(DANE)
    open(os.path.join(k, "cofniety"), "w").close()
    print(f"Cofnięto import {L[-1]}: usunięto {n} zdjęć, przywrócono poprzednie kategorie.")

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("paczka", nargs="?")
    ap.add_argument("--decyzje")
    ap.add_argument("--zapisz", action="store_true", help="bez tego jest tylko symulacja")
    ap.add_argument("--cofnij", action="store_true")
    ap.add_argument("--lista", action="store_true")
    a = ap.parse_args()
    if a.cofnij:
        return cofnij()
    if a.lista:
        return print("\n".join(importy()) or "Brak importów.")
    if not a.paczka:
        ap.error("podaj folder paczki")
    man = json.load(open(os.path.join(a.paczka, "manifest.json"), encoding="utf-8"))
    gotowe, dec = czytaj_decyzje(a.decyzje) if a.decyzje else (False, {})
    if a.zapisz and not a.decyzje:
        sys.exit("Import wymaga pliku z decyzjami (--decyzje).")
    if not a.decyzje:
        gotowe = True                         # symulacja bez decyzji: tylko grupa „gotowe”
    d = wczytaj()
    mix = {c["id"]: c for c in d["mix"]}
    # co już jest w grze: ścieżki z danych i skróty plików ze wszystkich folderów mx/
    wpisane = {s[0] for c in d["mix"] for s in c["src"]}
    skroty = {}
    for kat, _, pliki in os.walk(os.path.join(GRA, "mx")):
        for f in pliki:
            if f.lower().endswith(".jpg"):
                p = os.path.join(kat, f)
                skroty[sha(p)] = os.path.relpath(p, GRA).replace(os.sep, "/")
    log = None
    if a.zapisz:
        kosz = os.path.join(ARCH, datetime.datetime.now().strftime("%Y%m%d-%H%M%S-%f"))
        os.makedirs(kosz)
        if os.path.exists(DANE):
            shutil.copy2(DANE, os.path.join(kosz, "kategorie.js"))
        log = open(os.path.join(kosz, "dziennik.jsonl"), "a", encoding="utf-8")
    ile = dict.fromkeys(["dodano", "pominięto: już w grze", "pominięto: brak zgody", "błąd"], 0)
    nowe, bledy = {}, []
    def zapis(op, x, **k):
        ile[op] += 1
        if log:
            log.write(json.dumps(dict(op=op, id=x["id"], dest=x.get("dest"), **k), ensure_ascii=False) + "\n"); log.flush()
    for x in man["items"]:
        ok, odp = dec.get(x["id"], (gotowe and x["group"] == "gotowe", None))
        if not ok:
            zapis("pominięto: brak zgody", x); continue
        odp = (odp or x["answer"]).strip()
        try:
            if not odp:
                raise ValueError("brak odpowiedzi: dopisz ją w decyzjach po znaku |")
            if x["kind"] == "text":
                L = d["ext"].setdefault(x["cat"], [])
                if any(q == x["q"] or o == odp for q, o in L):
                    zapis("pominięto: już w grze", x); continue
                L.append([x["q"], odp])
            else:
                dest = x["dest"]
                if not re.fullmatch(r"mx/[a-z0-9-]+/[a-z0-9]+\.jpg", dest):
                    raise ValueError("niedozwolona ścieżka " + dest)
                if dest in wpisane:
                    zapis("pominięto: już w grze", x); continue
                src, cel = os.path.join(a.paczka, x["file"]), os.path.join(GRA, dest)
                s = sha(src)
                if s != x["sha256"]:
                    raise ValueError("plik w paczce jest uszkodzony albo zmieniony")
                if s in skroty and skroty[s] != dest:
                    zapis("pominięto: już w grze", x); continue
                if os.path.exists(cel) and sha(cel) != s:
                    raise ValueError("w grze jest już inny plik " + dest)
                if a.zapisz and not os.path.exists(cel):
                    os.makedirs(os.path.dirname(cel), exist_ok=True)
                    shutil.copyfile(src, cel + ".tmp"); os.replace(cel + ".tmp", cel)
                skroty[s] = dest
                if x["cat"] not in mix:
                    mix[x["cat"]] = dict(id=x["cat"], name=x["cat_name"], img=True, src=[])
                    d["mix"].append(mix[x["cat"]])
                mix[x["cat"]]["src"].append([dest, odp, x["adult"]])
            nowe[x["cat_name"]] = nowe.get(x["cat_name"], 0) + 1
            zapis("dodano", x, sha256=x.get("sha256"))
        except Exception as e:
            bledy.append(f'{x["id"]}: {e}'); zapis("błąd", x, opis=str(e))
    if a.zapisz:
        zapisz(d)
    print("IMPORT" if a.zapisz else "SYMULACJA (nic nie zapisano)")
    for k, v in ile.items():
        print(f"  {k}: {v}")
    for k, v in nowe.items():
        print(f"    + {k}: {v}")
    for b in bledy:
        print("  BŁĄD", b)

if __name__ == "__main__":
    main()
