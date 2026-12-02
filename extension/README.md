# MultiTool – wtyczka przeglądarki

![Logo MultiTool](src/icons/icon-128.png)

MultiTool to dodatek do gry OGame: monitor zdarzeń, kalkulator celów, formy życia i handel 3:2:1. Ta wersja to **wtyczka do przeglądarki**. Robi to samo, co skrypt Tampermonkey z Greasy Fork, ale nie potrzebuje Tampermonkey.

## Czym różni się od skryptu Tampermonkey

To ten sam kod, tylko w innym opakowaniu. Szczegóły są w [differences.md](docs/differences.md).

**Zalety**
- Nie potrzebujesz Tampermonkey ani innego menedżera skryptów.
- Wtyczka ma własną ikonę i okienko na pasku przeglądarki (wersja, stan synchronizacji, linki, wyłącznik).
- Jest miejsce na powiadomienia systemowe i alarmy w tle (to osobny, późniejszy etap).
- Jeden kod działa w wielu przeglądarkach. Wydania są na GitHubie.

**Wady (uczciwie)**
- **Nie jest szybsza.** Skrypt obciążał procesor poniżej 1%. Wolne były obejścia piaskownicy Tampermonkey i te już poprawiono. Wtyczka działa praktycznie tak samo szybko jak skrypt.
- Instalacja i aktualizacja są ręczne (bez sklepu z dodatkami).
- Każda przeglądarka ma własne ograniczenia, zwłaszcza Firefox na Androidzie i Safari na iPhonie.

Skrypt z Greasy Fork nadal istnieje i jest rozwijany. Nie musisz niczego zmieniać.

## Wymagania

- Przeglądarka z listy poniżej (Chrome 111 lub nowszy; Firefox 128 lub nowszy).
- Konto w OGame. Wtyczka niczego nie instaluje poza przeglądarką.
- Nie używaj jednocześnie wtyczki i skryptu Tampermonkey. Zobacz [faq.md](docs/faq.md).

## Szybki start (3 kroki)

1. Wejdź na stronę **Releases** repozytorium i pobierz plik `.zip` z **najnowszego wydania** (jeden plik multitool-<wersja>.zip działa na wszystkich platformach).
2. Rozpakuj go do stałego folderu, którego potem nie usuniesz.
3. Wczytaj folder w przeglądarce. Chrome, Edge, Brave: `chrome://extensions` → Tryb dewelopera → „Załaduj rozpakowane”. Pełne instrukcje są niżej.

Strona z wydaniami: https://github.com/Kw4s1990/multitool/releases

## Obsługiwane przeglądarki

| Przeglądarka | Status | Instrukcja |
|---|---|---|
| Chrome, Edge, Brave, Opera, **Opera GX** (komputer) | ✅ planowane; testowane w Chromium | [install-chrome.md](docs/install-chrome.md) |
| Firefox (komputer) | ⚠ w przygotowaniu; wymaga wersji 128 lub nowszej | [install-firefox.md](docs/install-firefox.md) |
| Kiwi Browser (Android) | ⚠ do weryfikacji | [install-kiwi.md](docs/install-kiwi.md) |
| Firefox (Android) | ⚠ tylko wersje podpisane (AMO) | [install-kiwi.md](docs/install-kiwi.md) |
| Safari (Mac, iPhone) | ⚠ wymaga Maca i Xcode | [install-safari.md](docs/install-safari.md) |

Status „do weryfikacji” znaczy, że nie sprawdzono tego jeszcze na prawdziwym urządzeniu.

## Jak zbudować ze źródeł

Potrzebujesz Node.js 18 lub nowszego. W głównym folderze repozytorium:

```bash
npm install
node tools/zbuduj.js
node extension/tools/build-ext.js
```

Pierwsze polecenie składa skrypt z części w `src/czesci/`. Drugie robi z niego paczki wtyczki w folderze `dist-ext/` (jeden folder `dist-ext/universal` i jeden plik `multitool-<wersja>.zip` dla wszystkich przeglądarek).

## Struktura katalogów

```
extension/
  PLAN.md  README.md     plan i ten opis
  src/                   kod wtyczki (manifest, loader, shim, tło, okienko, ikony)
  tools/build-ext.js     składa paczki do dist-ext/
  tests/                 testy wtyczki
  docs/                  instrukcje dla użytkownika
.github/workflows/extension.yml   automatyczne budowanie i wydania
```

Architekturę opisuje [PLAN.md](PLAN.md).

## Bezpieczeństwo i prywatność

- Wtyczka jest **pasywna**: nie wysyła własnych zapytań do serwera gry i niczego za Ciebie nie klika.
- Poza przeglądarką wtyczka łączy się tylko z:
  - **workerem synchronizacji** (opcjonalnie, tylko gdy sam włączysz synchronizację),
  - **forum OGame** (`forum.pl.ogame.gameforge.com`),
  - **Greasy Fork** i **GitHub** (tylko sprawdzenie, czy jest nowa wersja).
- **Hasło synchronizacji nigdy nie opuszcza przeglądarki.** Jest trzymane w pamięci wtyczki, nie w danych strony gry. Widok `OGC_App` ukrywa moduł synchronizacji.
- Wtyczka nie zbiera statystyk ani danych o Tobie.
- Skrypt działa w tym samym środowisku co strona gry (tak jak skrypt bez piaskownicy). To konieczne, bo musi czytać dane strony.
- Kod wykonywany jest tylko z paczki. Wtyczka nie pobiera zdalnego kodu.

### Bezpieczeństwo (uczciwie)

- Wtyczka działa w **świecie strony (MAIN)**, jak skrypt bez piaskownicy. Skrypt widzi te same obiekty co strona, ale też kod strony (reklamy, inne skrypty) ma dostęp do wszystkiego, co jest w tym świecie.
- Dane zapisane przez `GM_setValue` (w tym klucz konta synchronizacji) **nie płyną publicznymi zdarzeniami ani `window.postMessage` z danymi**. Loader (świat izolowany) i skrypt w świecie strony łączą się prywatnym kanałem `MessageChannel`. Port jest tylko w domknięciu skryptu, a jedyny widoczny sygnał to „hello” bez żadnych danych oraz komunikat z samym portem, zatrzymywany zanim zobaczy go kod strony. Test `tests/ext-chrome.js` sprawdza, że testowy sekret nie pojawia się w żadnym zdarzeniu ani komunikacie.
- To ochrona przed zwykłym podsłuchem, **nie przed złośliwym skryptem, który ruszy przed wtyczką** i podmieni wbudowane obiekty (np. `JSON`, `MessagePort`, `EventTarget`). Taki kod mógłby dane podsłuchać. Wtyczka startuje na `document_start`, więc w praktyce jest pierwsza, ale nie ma gwarancji względem innych rozszerzeń.
- Hasło synchronizacji wpisane w okno jest **w DOM strony** w chwili wpisywania, więc widzi je kod strony.
- Dla wysokiej ochrony użyj skryptu Tampermonkey z piaskownicą albo **nie włączaj synchronizacji**.

## Licencja

MIT, tak jak cały projekt.
