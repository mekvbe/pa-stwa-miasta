# Weryfikacja AI w Państwach-Miastach (opcjonalna)

Gra działa w pełni bez tego: odpowiedzi sprawdza lokalna baza (`pm/baza`), a wątpliwości rozstrzygają gracze.
AI nie sprawdza niczego samo. W trybie „+ przycisk AI” gracz może przy wątpliwej odpowiedzi nacisnąć na telefonie „Sprawdź AI” – wtedy gra wysyła tę jedną odpowiedź, a wynik (✓ AI / ✕ AI) pojawia się na TV i telefonach jako podpowiedź. Nie zmienia punktów i nigdy sama nie odrzuca odpowiedzi.

## Uruchomienie (Cloudflare Workers, darmowy plan wystarcza)

1. `npm i -g wrangler` i `wrangler login`
2. W tym folderze: `wrangler secret put ANTHROPIC_API_KEY` (klucz z console.anthropic.com – zostaje tylko na serwerze)
3. `wrangler deploy` – dostaniesz adres typu `https://wmg-pm-ai.<konto>.workers.dev`
4. W `pm/panstwa-miasta.json` wpisz go w `weryfikacja_ai.adres` i wypchnij stronę
5. W ustawieniach gry: Sprawdzanie odpowiedzi → „+ przycisk AI”

## Co jest zabezpieczone

- klucz API tylko w zmiennej środowiskowej serwera, nigdy w przeglądarce
- limit zapytań na adres IP (`RATE_PER_MIN`), gra wysyła tylko odpowiedzi, o które poprosił gracz (każdą raz; limit `max_na_runde` × liczba rund)
- limit czasu: 9 s na serwerze, w grze `weryfikacja_ai.limit_ms` (domyślnie 6 s) – po nim gra działa dalej bez AI
- pamięć wyników (w instancji, opcjonalnie KV `CACHE`)
- odpowiedzi graczy są przekazywane jako dane JSON; instrukcja systemowa każe ignorować polecenia w nich; wynik jest walidowany (tylko `valid` / `invalid` / `uncertain` + krótki powód)
- CORS tylko dla adresów z `ALLOWED_ORIGINS`
