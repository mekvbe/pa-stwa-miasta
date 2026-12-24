# Testy w przeglądarce (Playwright, TV + telefony + boty) – 24.12.2026

| Test | Wynik |
|---|---|
| `t_pm2.py klas` – tryb klasyczny: 5 kategorii, statusy (czerwony/żółty/zielony/szary), przycisk „✓ Uznaj”, głos dociera do gospodarza | 5/5 OK |
| `t_pm2.py eks` – tryb ekspert: proporcje 1/1/3, opisy kategorii na telefonie, statusy | 5/5 OK |
| `t_pm3.py man` – sprawdzanie ręczne: bez automatycznych oznaczeń; ponowne połączenie telefonu w trakcie sprawdzania | 3/3 OK |
| `t_pm3.py nodb` – baza niedostępna: zła litera wykryta, reszta „do oceny”, nigdy czerwona; ponowne połączenie | 3/3 OK |
| `t_pm4.py` – „Kanada” i „  KANADA ” = przedruk dla obu; „Krakow” → do weryfikacji (brak ogonków); punkty = suma kategorii | 4/4 OK |
| `t_pmai.py` – AI z atrapą serwera: jedno zbiorcze zapytanie, wysyłane tylko kategoria/zasady/litera/odpowiedź, etykieta „AI: pasuje” | 4/4 OK |
| `t_pmai.py down` – serwer AI nie odpowiada: gra działa dalej | 3/3 OK |
| `t_pmset2.py` – tryb własny: wybór kategorii, ostrzeżenie o podobnych kategoriach | OK |
| `tools/ai-weryfikacja/test-worker.mjs` – serwer AI: CORS, pamięć podręczna, limit zapytań, brak klucza, API niedostępne | 8/8 OK |
| regresja: quiz (12 pytań, 4 telefony), Państwa-Miasta z botami, smoke | OK |
