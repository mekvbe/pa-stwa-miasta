# Testy przeglądarkowe Państw-Miast (Playwright)

Uruchamiane na lokalnej kopii strony z `var TEST = true` i wyłączonym Firebase (telefony i TV rozmawiają przez BroadcastChannel).

1. Skopiuj stronę do `site/`, w `site/index.html` zmień `var TEST = false;` na `true`, a w `site/firebase-config.js` ustaw `databaseURL` na `http://127.0.0.1:9`.
2. `cd site && python3 -m http.server 8790`
3. W tym folderze: `python3 t_pm2.py klas|roz|eks` (statusy, „Uznaj”), `t_pm3.py man nodb` (ręczne, brak bazy, ponowne połączenie), `t_pm4.py` (duplikaty, punkty), `t_pmai.py` / `t_pmai.py down` (AI z atrapą serwera / AI niedostępne), `t_pmset2.py` (tryb własny i ostrzeżenia).

`t_rev.py N mock|long [shots]` – ekran sprawdzania: scenariusz z makiet (PAŃSTWO · S) albo same długie odpowiedzi, N = 3–8 graczy; pomiary przewijania i nachodzenia na 7 telefonach (320×568 … 430×932) i 5 telewizorach (1280×720 … 3840×2160), synchronizacja głosu i odświeżenie telefonu.
