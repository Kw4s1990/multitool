# Plan: MultiTool jako wtyczka przeglądarki

Cel: ten sam skrypt (`OGame_Live_Monitor_PRO.user.js`, budowany z `src/czesci/*.js`) uruchamiany jako **wtyczka** — do pobrania i ręcznego wgrania w Chrome, Firefox, Kiwi (Android) i Safari — z jednym źródłem kodu na GitHubie. Skrypt użytkownika (Greasy Fork) zostaje równolegle, bez zmian.

## 1. Co to daje, a czego nie
**Daje:** niezależność od Tampermonkey; własna ikona i okienko na pasku przeglądarki (wersja, stan synchronizacji, linki, wyłącznik); możliwość powiadomień systemowych i alarmów w tle także przy uśpionej karcie (osobny etap); dystrybucja przez GitHub Releases (a później opcjonalnie sklepy); wspólny kod dla wszystkich przeglądarek.
**Nie daje:** istotnego przyspieszenia. Wcześniej zmierzone obciążenie to poniżej 1% procesora, a wolne były obejścia piaskownicy Tampermonkey (poprawione w 55.130). Wtyczka w trybie MAIN działa praktycznie tak szybko jak skrypt.
**Koszty:** ręczna instalacja i aktualizacja (bez sklepu), osobne ograniczenia każdej przeglądarki (zwłaszcza Firefox Android i Safari/iOS), więcej do utrzymania (manifest, build, testy na 3 silnikach).

## 2. Architektura (decyzja)
Skrypt czyta obiekty strony: `fleetDispatcher`, `resourcesBar`, `ogl` (OGLight), `jQuery` i sam wystawia stronie `OGC_App` / `TMPlanetMap` (17 miejsc z `unsafeWindow`). Odczyt jest synchroniczny, więc **nie da się** go zrobić z izolowanego świata wtyczki. Dlatego:

```
┌ document_start ┐  ISOLATED  loader.js    czyta chrome.storage.local (całe GM-storage) → CustomEvent do MAIN
│                │  MAIN      shim.js      GM_* + unsafeWindow=window, czeka na dane z loadera
│ document_end   │  MAIN      mt-core.js   ten sam kod co userscript (bez nagłówka ==UserScript==)
└                ┘  BACKGROUND (service worker / event page): xhr-proxy (GM_xmlhttpRequest), zapis storage, sprawdzanie aktualizacji
```
- **Świat MAIN** (`"world": "MAIN"` w `content_scripts`) = to samo, co skrypt bez piaskownicy; `unsafeWindow = window`.
- **GM_getValue/SetValue/DeleteValue** — synchroniczne w skrypcie, więc shim ma **pamięć podręczną wczytaną przed startem**, a zapisy idą do niej od razu i asynchronicznie do `chrome.storage.local` (przez loader). Dane gry (`localStorage` strony) zostają jak są — wtyczka widzi ten sam `localStorage`, więc **nic nie trzeba migrować**.
- **GM_xmlhttpRequest** — MAIN nie ma `chrome.*`, więc shim wysyła `postMessage` do loadera → `runtime.sendMessage` → service worker robi `fetch` (z `host_permissions`) i odsyła odpowiedź. Obsługiwane są tylko pola, których skrypt używa (`method`, `url`, `data`, `headers`, `timeout`, `onload/onerror/ontimeout`, `responseText`, `status`). Lista dozwolonych hostów = obecne `@connect`: `forum.pl.ogame.gameforge.com`, `update.greasyfork.org`, `mt-czat.wujekkwas.workers.dev`.
- **GM_info** — z manifestu (`script.version`, `name`, URL-e aktualizacji).
- **Pasywność zostaje:** wtyczka nie dodaje żadnych własnych zapytań do gry; `host_permissions` tylko dla hostów wyżej plus `*.ogame.gameforge.com`.

Bezpieczeństwo: skrypt działa w tym samym świecie co strona (jak przy `@grant none`). Klucz synchronizacji trzymany jest w pamięci podręcznej shimu (domknięcie), nie w `localStorage` strony; widok `OGC_App` nadal ukrywa moduł `Sync` (55.135). Zostaje to udokumentowane w README. (Wariant „ISOLATED + most do obiektów strony” odrzucony: wymagałby asynchronicznego przepisania ~17 miejsc.)

## 3. Przeglądarki
| Cel | Format | Uwagi |
|---|---|---|
| Chrome / Edge / Brave / Opera (komputer) | MV3, service worker | „Załaduj rozpakowane” z folderu albo przeciągnięcie `.zip` → zalecany folder; `world: MAIN` od Chrome 111 |
| Firefox (komputer) | MV3, `background.scripts` (event page) + `browser_specific_settings.gecko.id` | `world: MAIN` od Firefoksa 128; instalacja: `about:debugging` (tymczasowo) albo podpisany `.xpi` (AMO „unlisted”, bezpłatnie) |
| Kiwi Browser (Android) | ta sama paczka co Chrome (`.zip`/`.crx`) | Kiwi ma tryb deweloperski; sprawdzić wersję silnika (czy ma `world: MAIN`) — jeśli nie, fallback ze wstrzyknięciem `<script>` (zob. ryzyka) |
| Firefox Android | `.xpi` | tylko podpisany; ręczna instalacja z pliku wymaga Nightly/własnej kolekcji AMO |
| Safari (macOS/iOS) | MV3 → projekt Xcode (`xcrun safari-web-extension-converter`) | wymaga Maca + Xcode; na iOS podpis kontem deweloperskim Apple (płatne) lub TestFlight; opisane osobno, **po** Chrome/Firefox |

## 4. Struktura repozytorium (wspólny kod)
```
extension/
  PLAN.md  README.md
  src/
    manifest.base.json            wspólna baza manifestu
    manifest.chrome.json|firefox.json|safari.json   różnice (background, gecko id…)
    content/loader.js             ISOLATED: storage → MAIN, relay xhr
    content/shim.js               MAIN: GM_*, unsafeWindow
    background/background.js      service worker / event page
    popup/popup.html|js|css       okienko na pasku (wersja, sync, linki, wyłącznik)
    icons/icon.svg  icon-{16,32,48,128}.png  (+ wariant monochromatyczny)
  tools/build-ext.js              userscript → dist-ext/{chrome,firefox,safari}/ + zip
  tests/                          ładowanie wtyczki w Chromium (Playwright), test shim/xhr
  docs/install-chrome.md install-firefox.md install-kiwi.md install-safari.md update.md differences.md
.github/workflows/extension.yml   build + zip jako artefakty / GitHub Release przy tagu
```
Źródło prawdy zostaje `src/czesci/*.js` → `node tools/zbuduj.js` → userscript; `build-ext.js` bierze gotowy userscript, usuwa blok `==UserScript==`, dokłada `shim.js` i składa paczki. Jedna wersja numeru (z `@version`) trafia do manifestu.

## 5. Aktualizacje
Ręczna instalacja nie aktualizuje się sama. Etap 1: okienko wtyczki sprawdza `releases/latest` na GitHubie (przez service worker, host dodany do `host_permissions`) i pokazuje „dostępna wersja X — pobierz”. Etap 2 (opcjonalnie): publikacja w Chrome Web Store / AMO, wtedy aktualizacje są automatyczne. Skrypt ma już własne sprawdzanie aktualizacji z Greasy Fork — w wersji wtyczkowej ten komunikat jest przekierowany na Releases.

## 6. Etapy
1. **Szkielet Chrome** (agent A): manifest, loader, shim, background, build, test ładowania w Chromium; działa jak userscript.
2. **Logo i ikony** (agent B, równolegle): SVG + PNG 16/32/48/128, wariant monochromatyczny dla paska, podgląd.
3. **Dokumentacja i CI** (agent C, równolegle): README, instrukcje dla każdej przeglądarki, GitHub Actions, szablon wydania.
4. **Firefox** — manifest i test ręczny (`web-ext lint`, `web-ext run`).
5. **Okienko (popup)** — wersja, stan sync, link do Releases, wyłącznik.
6. **Kiwi i Safari** — weryfikacja na urządzeniach (po stronie użytkownika), poprawki.
7. (opcjonalnie) powiadomienia o zawróceniu floty / alarmy w tle (`alarms`, `notifications`), sklepy.

## 7. Ryzyka i pytania otwarte
- `world: MAIN` w starszych silnikach (Kiwi, Firefox < 128, Safari < 18): **fallback** — loader wstrzykuje `<script src=chrome-extension://…>` (`web_accessible_resources`); może blokować CSP strony — sprawdzić na `ogame.gameforge.com`.
- Service worker MV3 usypia się: `GM_xmlhttpRequest` musi radzić sobie z „budzeniem” (retry po `sendMessage`).
- Pamięć podręczna GM musi być gotowa **przed** startem skryptu (ładowanie `document_start`, start po zdarzeniu); sprawdzić wyścig z `document_end`.
- Limit `chrome.storage.local` (domyślnie 10 MB; w skrypcie klucz konta i drobne dane — mało) — OK.
- Dwie kopie jednocześnie (Tampermonkey + wtyczka) uruchomią skrypt dwukrotnie: wtyczka ustawia znacznik `window.__MT_EXT__`, a skrypt przy starcie sprawdza i nie startuje drugi raz (do dodania w nagłówku części `0180-init.js` — mała zmiana w skrypcie, wersja podbita).
- Zasady sklepów (Chrome Web Store, AMO): skrypt wykonuje własny kod tylko z paczki (brak `eval`/zdalnego kodu) — spełnione; opis uprawnień i polityka prywatności będą potrzebne tylko przy publikacji w sklepie.

## 8. Test akceptacyjny etapu 1
Wtyczka załadowana w Chromium → na stronie testowej gry panel się pojawia, ustawienia zapisują się po odświeżeniu (storage), synchronizacja loguje się do workera (xhr przez service worker), `OGC_App` widoczne na stronie, `Sync` ukryte, brak błędów w konsoli, skrypt nie startuje drugi raz przy równoległym Tampermonkey.
