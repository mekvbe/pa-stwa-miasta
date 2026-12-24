# Testy w przeglądarce (Playwright, TV + telefony + boty) – 24.12.2026

| Test | Wynik |
|---|---|
| `t_pm2.py klas` – zła litera przekreślona i bez przycisku, brak gwiazdek i napisów o bazie na telefonie i TV | 8/8 OK |
| `t_pm2.py eks` – tryb ekspert: proporcje 1/1/3, opisy kategorii na telefonie, statusy | 5/5 OK |
| `t_pm3.py man` – sprawdzanie ręczne: bez automatycznych oznaczeń; ponowne połączenie telefonu w trakcie sprawdzania | 3/3 OK |
| `t_pm3.py nodb` – baza niedostępna: zła litera wykryta, reszta „do oceny”, nigdy czerwona; ponowne połączenie | 3/3 OK |
| `t_pm4.py` – „Kanada” i „  KANADA ” = przedruk dla obu; „Krakow” → do weryfikacji (brak ogonków); punkty = suma kategorii | 4/4 OK |
| `t_pmai.py` – AI na żądanie: 0 zapytań bez kliknięcia, „Sprawdź AI” wysyła jedną odpowiedź, znacznik ✓ AI na TV i telefonie | 7/7 OK |
| `t_pmai.py down` – serwer AI nie odpowiada: brak znacznika, gra działa, przycisk wraca | 6/6 OK |
| `t_pmset2.py` – tryb własny: wybór kategorii, ostrzeżenie o podobnych kategoriach | OK |
| `tools/ai-weryfikacja/test-worker.mjs` – serwer AI: CORS, pamięć podręczna, limit zapytań, brak klucza, API niedostępne | 8/8 OK |
| regresja: quiz (12 pytań, 4 telefony), Państwa-Miasta z botami, smoke | OK |

## Ekran sprawdzania (redesign, 24.12.2026)

`t_rev.py` dla 3, 4, 5, 6, 7 i 8 graczy × odpowiedzi z makiety i same długie (np. „Republika Środkowoafrykańska”, „Demokratyczna Republika Konga”):
- 7 rozdzielczości telefonów × 12 przebiegów: 0 przewinięć, 0 nachodzeń hasła na punkty/przycisk, maks. 2 linie, przyciski ≥ 44 px;
- 5 rozdzielczości TV × 12 przebiegów: 0 przewinięć i nachodzeń, 1 kolumna do 4 graczy, 2 kolumny od 5;
- stan z makiety: zła litera przekreślona bez przycisku, „Brak odpowiedzi” szare, ✓ AI niebieskie, licznik ✕ n/wymagane w przycisku i pod hasłem po odrzuceniu, własny głos = wypełniony przycisk, inni widzą licznik w pustym przycisku, głos przetrwa odświeżenie telefonu, na TV 0 przycisków.
Gra wymaga min. 3 graczy, więc wariant 2-osobowy nie istnieje.
