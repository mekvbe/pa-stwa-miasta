# WIELKIMIXGIERPL – gry imprezowe przed telewizorem

Telewizor pokazuje grę, a telefony dołączają kodem. W zestawie: Plansza, Czytanie w myślach, Ankieta, Quiz i Państwa-Miasta Party (Kalambury, Kto z nas? i Targ są jeszcze zablokowane). Nie trzeba się logować ani być w jednej sieci Wi-Fi.
Strona działa na GitHub Pages, a telefony łączą się przez darmową bazę Firebase Realtime Database.

## Jak grać
1. Na telewizorze otwórz link i wybierz **Ekran TV**. Pojawi się kod gry.
2. Każdy na telefonie otwiera ten sam link, wybiera **Dołącz do gry** i wpisuje kod.
3. Pierwsza osoba, która dołączy, zostaje gospodarzem: ustawia grę i ją uruchamia. Grać może od 3 do 10 osób.

## Konfiguracja (jednorazowo, ok. 5 minut)

### 1. Firebase
1. Wejdź na https://console.firebase.google.com i kliknij **Utwórz projekt**. Nazwa np. `panstwa-miasta`. Google Analytics możesz wyłączyć.
2. W menu po lewej wybierz **Kompilacja → Realtime Database → Utwórz bazę danych**. Jako lokalizację wybierz **Belgia (europe-west1)**, potem **Uruchom w trybie zablokowanym** i **Włącz**.
3. Przejdź do zakładki **Reguły**, zastąp całą treść zawartością pliku `database.rules.json` z tego repo i kliknij **Opublikuj**.
4. Kliknij zębatkę → **Ustawienia projektu** → **Twoje aplikacje** → ikona **`</>`** (aplikacja internetowa). Wpisz dowolną nazwę i kliknij **Zarejestruj aplikację**. Hostingu Firebase nie zaznaczaj.
5. Skopiuj wartości z wyświetlonego `firebaseConfig` do pliku `firebase-config.js`. Najważniejsze jest `databaseURL`. Jeśli go brakuje, znajdziesz go na górze strony Realtime Database (adres zaczyna się od `https://` i kończy na `firebasedatabase.app`).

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

Jedna gra na 10 osób zużywa około 60–80 MB na godzinę, więc na imprezy wystarcza z dużym zapasem.

## Pliki
- `index.html`: cała gra.
- `net-firebase.js`: połączenie telefonów i telewizora przez Firebase.
- `firebase-config.js`: ustawienia Twojej bazy.
- `database.rules.json`: reguły bezpieczeństwa bazy, do wklejenia w konsoli Firebase.
- `firebase/`: biblioteka Firebase JS SDK 10.12.2 (Apache-2.0).
- `audio/`, `sfx/`, `pm/`, `mx/`: dźwięki, hasła i grafiki.

## Zdjęcia do Planszy
- `mx/kategorie.js` i `mx/<kategoria>/`: kategorie obrazkowe w stylu MIXPL.
- `tools/plansza_import.py`: dodaje kolejne paczki zdjęć. Bez `--zapisz` tylko pokazuje, co by zrobił.
