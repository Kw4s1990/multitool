# OGame – Live Monitor Zdarzeń PRO (100% Passive)

Skrypt Tampermonkey: monitor zdarzeń, kalkulator celów, formy życia i handel 3:2:1. W 100% pasywny.
Greasy Fork: https://greasyfork.org/pl/scripts/581640 · licencja MIT.

## Układ repozytorium

| Ścieżka | Co tam jest |
|---|---|
| `src/czesci/` | **Kod źródłowy** podzielony na 18 części wg sekcji skryptu — edytuj tutaj |
| `OGame_Live_Monitor_PRO.user.js` | Gotowy skrypt złożony z części (`npm run zbuduj`) — ten plik instalujesz / wgrywasz na Greasy Fork. Nie edytuj go ręcznie |
| `tools/zbuduj.js` | Składa części w jeden plik (zwykłe sklejenie, bez minifikacji); `--sprawdz` tylko porównuje |
| `tools/podziel.js` | Narzędzie użyte raz do podziału pliku na części |
| `tools/wydanie.sh` | Wydanie: budowanie, kontrola numerów wersji, testy, paczki w `dist/` (ZIP + 2 części .txt) |
| `tests/run.js` | Wszystkie testy jednym poleceniem |
| `tests/browser/smoke.js` | Start skryptu na 5 udawanych stronach gry: panel się buduje, brak błędów JS i błędów loggera, brak zapytań POST do gry (pasywność) |
| `tests/eslint.json` | Reguły analizy statycznej (ESLint 8) — test wymaga 0 błędów |

## Instalacja i aktualizacje przez GitHub (bez Greasy Fork)

Każde wydanie (tag `v<wersja>`) buduje GitHub Actions i dodaje do **Releases** trzy rzeczy: skrypt, jego nagłówek (`.meta.js`) i paczkę wtyczki.

- **Skrypt Tampermonkey / Violentmonkey:** otwórz  
  `https://github.com/Kw4s1990/multitool/releases/latest/download/OGame_Live_Monitor_PRO.user.js`  
  — menedżer skryptów zaproponuje instalację i potem sam sprawdza nową wersję po `@updateURL` (nagłówek wskazuje na „najnowsze wydanie”). Wersja z Greasy Fork nadal istnieje, ale nie mieszaj obu: zainstaluj jedną.
- **Wtyczka przeglądarki:** pobierz `multitool-<wersja>.zip` z najnowszego wydania ([instrukcja](extension/docs/install-chrome.md)); okienko wtyczki samo pokazuje, że jest nowsza wersja.
- Wariant GitHub powstaje poleceniem `node tools/wariant-github.js` (katalog `dist-gh/`, nie jest w repozytorium) — to ten sam kod co plik z Greasy Fork, zmieniają się tylko `@updateURL` / `@downloadURL`. Limit 2 MB Greasy Fork go nie dotyczy.
- **Wydanie:** podbij wersję (`0010-naglowek.js` ×2), `npm run wydanie`, potem `git tag v<wersja> && git push origin v<wersja>`. Workflow odrzuci tag, który nie zgadza się z `@version`.
## Testy

Wymagania: Node.js 18+, raz `npm install` i `npx playwright install chromium`.

```bash
npm test                 # wszystko
npm run test:szybko      # bez przeglądarki (budowanie, składnia, ESLint)
```

## Jak wydać nową wersję

1. Zmień odpowiednią część w `src/czesci/` (mapa niżej).
2. Podbij numer w dwóch miejscach w `0010-naglowek.js`: `// @version` i wersję zapasową w `const SCRIPT_VERSION = … : '…';`. Opis „Co nowego” jest w `0030-changelog.js`.
3. `npm run wydanie` — zbuduje skrypt, sprawdzi numery, puści testy i zrobi paczki w `dist/`.

## Zasady pracy

- **Większe funkcje** (nowe okno, zmiana listy planet, kopiowanie zachowania innego dodatku) — na osobnej gałęzi i przez PR, z wyłącznikiem w ⚙ Opcjach (domyślnie włączony albo wyłączony — zależnie od ryzyka). Scalaj dopiero po sprawdzeniu na żywym koncie. Cofnięcie 54.953–54.981 do 54.952 pokazało, że łatwiej wyłączyć funkcję niż cofać 30 wersji.
- **Małe poprawki** (jeden błąd, test do niego) — można prosto na `main`, ale zawsze z podbiciem wersji i wpisem w „Co nowego”.
- **Każda poprawka błędu dostaje test**, który bez poprawki nie przechodzi.
- **Tryb diagnostyczny** (⚙ Opcje → „🔧 Tryb diagnostyczny”) udostępnia stronie `window.__MT` — wyniki Zwrotu, model, magazyny MT — do sprawdzania na żywym koncie w konsoli przeglądarki. Domyślnie wyłączony.
- **Końcówki linii**: `.gitattributes` wymusza LF; po sklonowaniu na Windowsie nic nie trzeba ustawiać.

## Mapa części (`src/czesci/`)

Części to fragmenty jednego skryptu (wspólny zasięg zmiennych), a nie osobne moduły JavaScript — dlatego złożenie daje dokładnie ten sam kod.
Kolejność wyznacza numer w nazwie; odstęp co 10 pozwala wstawić nową część między istniejące.

| Plik | Linii |
|---|---|
| `0010-naglowek.js` | 52 |
| `0020-spis-modulow.js` | 161 |
| `0030-changelog.js` | 28 |
| `0040-i18n.js` | 26 |
| `0050-config.js` | 346 |
| `0060-state.js` | 19 |
| `0070-storage.js` | 157 |
| `0080-utils.js` | 322 |
| `0090-network.js` | 416 |
| `0100-features.js` | 2364 |
| `0110-shop.js` | 33 |
| `0120-launcher.js` | 107 |
| `0130-dm-tooltip.js` | 61 |
| `0140-diagnostyka.js` | 78 |
| `0150-amortyzacja.js` | 1559 |
| `0160-ui.js` | 5769 |
| `0170-core.js` | 720 |
| `0180-init.js` | 230 |

Test „zbudowany plik = części” pilnuje, żeby nie wydać pliku, który nie odpowiada częściom.

## Wtyczka przeglądarki

Ten sam skrypt jest dostępny także jako wtyczka (Chrome, Edge, Brave, Firefox, Kiwi, Safari) — bez Tampermonkey. Opis, instalacja i różnice: [extension/README.md](extension/README.md).
