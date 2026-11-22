# mt-czat — własny serwer dla skryptu „Czat MT”

To mały serwer („przekaźnik”) dla skryptu **Czat MT** (`czat/OGame_MT_Czat.user.js` — osobny skrypt, działa z MultiToolem albo bez niego). Działa za darmo
na Twoim własnym koncie Cloudflare (Workers + Durable Objects).

**Prywatność:** wiadomości i nicki są szyfrowane w przeglądarce (end-to-end).
Serwer przechowuje wyłącznie zaszyfrowane dane (szyfrogramy) i nie zna kluczy —
nawet właściciel konta Cloudflare nie może przeczytać rozmów.

---

## Instalacja krok po kroku (Windows)

### 1. Zainstaluj Node.js (jeśli jeszcze go nie masz)

1. Otwórz menu Start, wpisz `PowerShell` i uruchom **Windows PowerShell**.
2. Wpisz `node --version` i naciśnij Enter.
   - Jeśli pojawi się numer wersji (np. `v20.11.0` lub wyższy) — przejdź do kroku 2.
   - Jeśli pojawi się błąd — wejdź na <https://nodejs.org>, pobierz wersję **LTS**,
     zainstaluj ją (same „Dalej”), a potem **zamknij i otwórz ponownie** PowerShell.

### 2. Przejdź do folderu z serwerem

W PowerShell wpisz (dopasuj ścieżkę do miejsca, gdzie masz MultiTool):

```
cd C:\Users\TWOJA_NAZWA\Code\multitool\gh-multitool\tools\czat-worker
```

Wskazówka: możesz wpisać `cd ` (ze spacją) i przeciągnąć folder `czat-worker`
z Eksploratora do okna PowerShell — ścieżka wklei się sama.

### 3. Zaloguj się do Cloudflare

```
npx wrangler login
```

- Przy pierwszym uruchomieniu `npx` zapyta, czy zainstalować `wrangler` — wpisz `y` i Enter.
- Otworzy się przeglądarka. Zaloguj się na **swoje** konto Cloudflare
  (lub załóż darmowe na <https://dash.cloudflare.com/sign-up>) i kliknij **Allow**.
- Gdy zobaczysz komunikat o udanym logowaniu, wróć do PowerShell.

### 4. Wdróż serwer

```
npx wrangler deploy
```

- Przy pierwszym wdrożeniu Cloudflare może poprosić o wybranie nazwy subdomeny
  `workers.dev` (np. swojego pseudonimu) — wybierz dowolną wolną.
- Na końcu pojawi się adres w rodzaju:

```
https://mt-czat.TWOJA-SUBDOMENA.workers.dev
```

Skopiuj go (zaznacz myszką i naciśnij Enter lub Ctrl+C).

Sprawdzenie: otwórz ten adres w przeglądarce — powinien pojawić się napis `mt-czat ok`.

### 5. Zainstaluj skrypt czatu i podłącz serwer

1. W Tampermonkey zaimportuj plik `czat/OGame_MT_Czat.user.js` (Narzędzia → Importuj z pliku).
2. W grze kliknij dymek **💬** w prawym dolnym rogu (z MultiToolem także: Narzędzia → 💬 Czat) → **⚙**.
3. Wklej adres serwera, kliknij **losuj** przy kodzie czatu, wpisz swój nick i **Zapisz i połącz**.
4. Osobom, z którymi chcesz rozmawiać, podaj **ten sam adres serwera i ten sam kod czatu** (najlepiej prywatnie). Każdy wpisuje własny nick.

Przy pierwszym połączeniu Tampermonkey zapyta o zgodę na połączenie z `workers.dev` — wybierz „Zawsze zezwalaj”.

### Aktualizacja serwera

Jeśli plik `worker.js` się zmieni, wystarczy w tym folderze ponownie wpisać
`npx wrangler deploy`. Adres pozostaje ten sam.

---

## Darmowy plan Cloudflare — limity (orientacyjnie)

- **Workers:** ok. 100 000 żądań dziennie. Każde odświeżenie czatu (poll) i każda
  wysłana wiadomość to jedno żądanie. Klient odpytujący serwer co kilka sekund
  zużywa kilka–kilkanaście tysięcy żądań dziennie na osobę, gdy czat jest otwarty.
- **Durable Objects (SQLite):** darmowy plan obejmuje ograniczoną liczbę żądań
  i czasu działania dziennie oraz do 5 GB danych — dla małej grupy znajomych w
  zupełności wystarcza.
- Po przekroczeniu limitu dziennego serwer przestaje odpowiadać do północy UTC
  (nic nie jest naliczane, dopóki nie włączysz planu płatnego).

Aktualne limity: <https://developers.cloudflare.com/workers/platform/pricing/>.

## Co przechowuje serwer

- Zaszyfrowane wiadomości (maks. 1000 najnowszych na pokój, nie starsze niż 7 dni).
- Zaszyfrowane nicki, losowe identyfikatory uczestników i czas ostatniej aktywności
  (do 7 dni).
- Nazwa pokoju to skrót (hash) — serwer nie zna hasła pokoju.
- Ograniczenie: maks. 30 wiadomości na minutę na uczestnika.

## Test (dla programistów)

Z folderu `gh-multitool`: `node tools/czat-worker/test.mjs` (Node 22.13+; wypisuje `OK`).
