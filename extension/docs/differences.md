# Skrypt Tampermonkey a wtyczka

| Temat | Skrypt (Tampermonkey) | Wtyczka |
|---|---|---|
| Instalacja | Jedno kliknięcie na Greasy Fork | Ręcznie: pobranie `.zip` z GitHuba i wczytanie folderu |
| Wymaga Tampermonkey | Tak | Nie |
| Aktualizacje | Automatyczne (Tampermonkey) | Ręczne; okienko pokazuje, że jest nowa wersja |
| Uprawnienia | Prosi Tampermonkey | Tylko dostęp do OGame, forum, workera synchronizacji, Greasy Fork i GitHuba |
| Świat wykonania | Piaskownica, z obejściem `unsafeWindow` | Środowisko strony (MAIN); `unsafeWindow` to po prostu `window` |
| Funkcje `GM_*` | Dostarcza Tampermonkey | Zastępuje je mały „shim” wbudowany we wtyczkę |
| Zapytania sieciowe (`GM_xmlhttpRequest`) | Tampermonkey | Przez tło wtyczki; tylko dozwolone hosty |
| Pamięć GM (konto synchronizacji) | W Tampermonkey | W `chrome.storage` wtyczki |
| Dane gry (`localStorage`) | Strona | Strona (te same) |
| Synchronizacja | Działa | Działa tak samo; hasło trzymane w pamięci wtyczki |
| Ikona i okienko na pasku | Nie | Tak |
| Szybkość | Praktycznie ta sama | Praktycznie ta sama |
| Co nie działa | — | Zaawansowane pola `GM_xmlhttpRequest` (obsługiwane są tylko te, których używa skrypt); komunikat o aktualizacji kieruje na GitHub, nie Greasy Fork |

## Bezpieczeństwo (uczciwie)

- Wtyczka działa w **świecie strony (MAIN)**, jak skrypt bez piaskownicy. Skrypt widzi te same obiekty co strona, ale też kod strony (reklamy, inne skrypty) ma dostęp do wszystkiego, co jest w tym świecie.
- Dane zapisane przez `GM_setValue` (w tym klucz konta synchronizacji) **nie płyną publicznymi zdarzeniami ani `window.postMessage` z danymi**. Loader (świat izolowany) i skrypt w świecie strony łączą się prywatnym kanałem `MessageChannel`. Port jest tylko w domknięciu skryptu, a jedyny widoczny sygnał to „hello” bez żadnych danych oraz komunikat z samym portem, zatrzymywany zanim zobaczy go kod strony. Test `tests/ext-chrome.js` sprawdza, że testowy sekret nie pojawia się w żadnym zdarzeniu ani komunikacie.
- To ochrona przed zwykłym podsłuchem, **nie przed złośliwym skryptem, który ruszy przed wtyczką** i podmieni wbudowane obiekty (np. `JSON`, `MessagePort`, `EventTarget`). Taki kod mógłby dane podsłuchać. Wtyczka startuje na `document_start`, więc w praktyce jest pierwsza, ale nie ma gwarancji względem innych rozszerzeń.
- Hasło synchronizacji wpisane w okno jest **w DOM strony** w chwili wpisywania, więc widzi je kod strony.
- Dla wysokiej ochrony użyj skryptu Tampermonkey z piaskownicą albo **nie włączaj synchronizacji**.

Nie uruchamiaj obu naraz. Zobacz [faq.md](faq.md).
