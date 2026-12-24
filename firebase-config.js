/* Ustawienia serwera gry (Firebase Realtime Database).
 * Te dane nie są tajne – każda strona z Firebase ma je w kodzie. Dostęp do bazy ograniczają reguły (database.rules.json).
 */
window.WMG_FIREBASE = {
  apiKey: "", // Klucz aplikacji WWW z konsoli Firebase. Włącz też logowanie anonimowe.
  databaseURL: "https://panstwamiasta-bd798-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "panstwamiasta-bd798",
  // identyfikator aplikacji Chromecast (Google Cast SDK Developer Console) – opcjonalnie, patrz README
  castAppId: ""
};
