# Baza Państw-Miast

Skąd gra wie, że „Kanada” to państwo i że na „Ż” nie ma żadnego państwa.

## Pliki

| Plik | Co to jest |
|---|---|
| `kategorie.json` | 70 kategorii: id, nazwa, poziom (1–3), grupa, opis, zasada litery, konflikty, składowe |
| `zrodla/*.txt` | listy redakcyjne: `Nazwa|wariant|wariant` oddzielone `;` lub nową linią, `@` = pseudonim, `#` = komentarz/źródło |
| `build.mjs` | buduje bazę z list i pakietów danych (CLDR, TERYT, kalendarz imion, słownik SJP.PL) |
| `test.mjs` | testy + symulacja 10 000 losowań na tryb |
| `RAPORT.md` | raport pokrycia (generowany) |
| `TESTY.md` | wynik ostatnich testów (generowany) |
| `dostepnosc-przyklady.json` | dostępność kategoria × litera z przykładami i statusem (do przeglądu) |

W grze: `pm/baza/<id>.txt` (pobiera tylko telefon gospodarza, dopiero po zakończeniu pisania), `pm/dostepnosc.json` i wstrzyknięte do `index.html` definicje kategorii z liczbami odpowiedzi (bez samych odpowiedzi), `pm/pm-silnik.js` (losowanie i sprawdzanie).

## Jak dopisać odpowiedzi

1. Dopisz do `zrodla/<id>.txt` (np. `zrodla/rzeka.txt`: `;Wieprza|Wieprz`).
2. `npm install` (raz), potem `npm run build` i `npm test`.
3. Wypchnij zmiany (`pm/baza`, `pm/dostepnosc.json`, `index.html`).

Losowanie bierze tylko kombinacje kategoria + litera, które mają potwierdzoną odpowiedź w bazie, więc każda nowa odpowiedź na rzadką literę od razu poszerza losowanie.

## Propozycje od graczy

Gdy gracze zaakceptują odpowiedź spoza bazy, telefon gospodarza zapisuje ją jako propozycję w Firebase (`wmg/v1/pmprop/<kategoria>`, tylko zapis – odczyt przez konsolę Firebase) i lokalnie (`localStorage.wmg_pm_prop`). Propozycje nie trafiają same do bazy: przejrzyj je i dopisz ręcznie do `zrodla/`. Reguła zapisu jest w `database.rules.json` – wgraj ją w konsoli Firebase (Realtime Database → Reguły).
