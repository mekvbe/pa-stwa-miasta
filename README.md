# WIELKIMIXGIERPL – gry imprezowe przed telewizorem

Telewizor pokazuje grę, a telefony dołączają kodem. W zestawie: Plansza, Czytanie w myślach, Ankieta, Quiz i Państwa-Miasta Party (Kalambury, Kto z nas? i Targ są jeszcze zablokowane). Nie trzeba się logować ani być w jednej sieci Wi-Fi.
Strona działa na GitHub Pages, a telefony łączą się przez darmową bazę Firebase Realtime Database.

## Jak grać
1. Na telewizorze otwórz link i wybierz **Ekran TV**. Pojawi się kod gry.
2. Każdy na telefonie otwiera ten sam link, wybiera **Dołącz do gry** i wpisuje kod.
3. Pierwsza osoba, która dołączy, zostaje gospodarzem: ustawia grę i ją uruchamia. Grać może od 3 do 10 osób.

## Wdrożenie synchronizacji v2

**Przed wdrożeniem na GitHub Pages** uzupełnij publiczny `apiKey` aplikacji WWW w `firebase-config.js`, sprawdź `databaseURL` i `projectId` oraz włącz **Authentication → Sign-in method → Anonymous** w tym samym projekcie. Konta powstają w tle, bez formularza logowania. Pusty klucz pozostawia tylko grę w oknach tej samej przeglądarki. Moduł Auth 8.10.1 jest pobierany z www.gstatic.com.

Przetestuj reguły na emulatorze i najpierw sprawdź wdrożenie na projekcie testowym. Wybierz przerwę między rozgrywkami. Reguły z tego repozytorium obsługują wyłącznie `wmg/v2`. Opublikowanie ich w miejsce reguł v1 odetnie stare karty. Jeśli baza obsługuje również inne aplikacje, zachowaj ich reguły. Opublikuj stronę z nową konfiguracją i odśwież TV oraz telefony. Sesje v1 nie są przenoszone. W razie wycofania przywróć razem starą stronę i jej reguły.

### Jak działa pokój

- Klient subskrybuje wyłącznie `wmg/v2/rooms/<kod>`. Znajomość kodu pozwala dołączyć. Kod nie jest hasłem. Każda karta dostaje własny anonimowy UID. Stan gry mogą odczytać uczestnicy. Odpowiedzi i kopię rozgrywki może odczytać gospodarz, a skrzynkę prywatną wyłącznie jej adresat.
- Gospodarz odnawia prawo zapisu co 4 s. Po 14 s bez odnowienia inny uczestnik może je przejąć transakcją. Wybór może trwać dłużej, gdy karta została uśpiona. Aktywna gra wznawia się z ostatniego zapisu, z pozostałym czasem z chwili zapisu. Niepotwierdzone ruchy mogą zginąć. Zapis obejmuje stan silnika i identyfikatory akcji. Lokalne pliki, zdjęcia oraz własne biblioteki treści pozostają na urządzeniach.
- Zmiany stanu są wysyłane od razu. Przy niezmienionym stanie lub równomiernym odliczaniu klient synchronizuje ekran co około 3 s. Limit wiadomości wynosi 64 KiB. Telewizor pozostaje w pokoju wyświetlonym na ekranie.
- Po 6 godzinach gra ignoruje starą kopię. GitHub Actions uruchamia `tools/sweep.mjs` co godzinę o 17. minucie UTC, również gdy strona jest zamknięta. Zadanie działa na standardowym runnerze publicznego repozytorium i nie wymaga klucza administratora ani zmiany planu Spark. W razie wyłączenia harmonogramu w GitHub Actions włącz ponownie **Clean up expired game rooms**. Uruchomienie ręczne jest dostępne w **Run workflow**.
- Aplikacja zapisuje czas połączenia, odświeża go co 30 minut i rejestruje zapis czasu rozłączenia na serwerze. Zadanie loguje się anonimowo, pobiera do 100 kodów ze znacznikami starszymi niż 6 godzin względem początku godziny i usuwa swoje tymczasowe konto po zakończeniu. Reguły bazy przy usuwaniu wymagają braku uczestników i TV oraz co najmniej 6 godzin od ostatniego znacznika, zapisu, stanu i odnowienia uprawnień gospodarza. Nowe połączenie blokuje usunięcie. Pokoje sprzed wdrożenia bez znacznika są pomijane do ponownego połączenia.

### Testy

Test logiki, symulowanej sieci i przejęcia quizu działa w Node.js 22+ bez zależności.

```sh
node tests/rooms.cjs
```

Test reguł wymaga Javy, Node.js i lokalnego emulatora. Używa wyłącznie projektu demonstracyjnego.

```sh
npm install --no-save firebase firebase-tools @firebase/rules-unit-testing
npx firebase emulators:exec --project demo-wmg --config firebase.emulator.json --only database "node tests/firebase-rules.cjs"
```

Przed publikacją otwórz dwa pokoje na różnych urządzeniach, rozegraj quiz i odłącz telefon gospodarza. Sprawdź przejęcie, wyniki, odliczanie, odpowiedzi i ponowne dołączenie. W drugim pokoju sprawdź, czy nic się nie zmieniło.

## Konfiguracja nowego projektu

### 1. Firebase
1. Wejdź na https://console.firebase.google.com i kliknij **Utwórz projekt**. Nazwa np. `panstwa-miasta`. Google Analytics możesz wyłączyć.
2. W menu po lewej wybierz **Kompilacja → Realtime Database → Utwórz bazę danych**. Jako lokalizację wybierz **Belgia (europe-west1)**, potem **Uruchom w trybie zablokowanym** i **Włącz**.
3. Przejdź do zakładki **Reguły**, zastąp całą treść zawartością pliku `database.rules.json` z tego repo i kliknij **Opublikuj**.
4. Kliknij zębatkę → **Ustawienia projektu** → **Twoje aplikacje** → ikona **`</>`** (aplikacja internetowa). Wpisz dowolną nazwę i kliknij **Zarejestruj aplikację**. Hostingu Firebase nie zaznaczaj.
5. Skopiuj wartości z wyświetlonego `firebaseConfig` do pliku `firebase-config.js`. Uzupełnij `apiKey`, `projectId` i `databaseURL`. Włącz logowanie anonimowe w Authentication. Jeśli go brakuje, znajdziesz go na górze strony Realtime Database (adres zaczyna się od `https://` i kończy na `firebasedatabase.app`).

Dane z `firebase-config.js` nie są tajne: są widoczne w kodzie każdej strony korzystającej z Firebase. Dostęp do bazy ograniczają reguły.

### 2. GitHub Pages
W repo otwórz **Settings → Pages**. W polu **Source** wybierz **Deploy from a branch**, ustaw gałąź **main** i folder **/ (root)**, a potem **Save**.
Po minucie lub dwóch gra będzie dostępna pod adresem `https://<login>.github.io/<nazwa-repo>/`.

## Chromecast
Na ekranie startowym jest przycisk **Wyślij ekran TV na Chromecast**.
- Działa w Chrome na komputerze i na telefonie z Androidem. Urządzenie i telewizor muszą być w tej samej sieci Wi-Fi.
- iPhone nie potrafi wysłać strony na Chromecast. Zamiast tego otwórz link w przeglądarce telewizora albo wyślij go z komputera.
- Lepsza wersja (opcjonalnie): ekran gry działa wtedy na samym Chromecaście, a nie jest przesyłany z komputera, więc nie miga i komputer można zamknąć.
  1. Zarejestruj się na https://cast.google.com/publish (jednorazowa opłata 5 USD).
  2. Wybierz **Add new application** → **Custom Receiver**. Jako adres podaj `https://mekvbe.github.io/?cast=1#tv`.
  3. Kliknij **Publish**.
  4. Wpisz otrzymany identyfikator aplikacji do pola `castAppId` w pliku `firebase-config.js`.

## Limity darmowego planu Firebase
- Jednocześnie może być połączonych do 100 urządzeń.
- Miesięcznie można pobrać do 10 GB danych.

Zużycie transferu dla v2 sprawdź w konsoli Firebase podczas rzeczywistej rozgrywki.

## Pliki
- `index.html`: cała gra.
- `net-firebase.js`: połączenie telefonów i telewizora przez Firebase.
- `firebase-config.js`: ustawienia Twojej bazy.
- `database.rules.json`: reguły bezpieczeństwa bazy, do wklejenia w konsoli Firebase.
- `firebase/`: biblioteka Firebase JS SDK 8.10.1 (Apache-2.0).
- `audio/`, `sfx/`, `pm/`, `mx/`: dźwięki, hasła i grafiki.

## Zdjęcia do Planszy
- `mx/kategorie.js` i `mx/<kategoria>/`: kategorie obrazkowe.
- `tools/plansza_import.py`: dodaje kolejne paczki zdjęć. Bez `--zapisz` tylko pokazuje, co by zrobił.
