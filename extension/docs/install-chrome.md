# Instalacja w Chrome, Edge, Brave i Operze

Instrukcja dotyczy komputera. Przeglądarki oparte na Chromium działają tak samo. W Edge zamiast `chrome://extensions` wpisz `edge://extensions`, w Brave `brave://extensions`, w Operze `opera://extensions`.

## Instalacja

1. Wejdź na https://github.com/Kw4s1990/multitool/releases i pobierz plik `.zip` dla Chrome z **najnowszego wydania**.
2. Rozpakuj go do **stałego folderu**, np. `Dokumenty\MultiTool`. Nie usuwaj go później. Przeglądarka czyta pliki wtyczki prosto z tego folderu.
3. Otwórz `chrome://extensions`.
4. Włącz **Tryb dewelopera** (przełącznik w prawym górnym rogu).
5. Kliknij **Załaduj rozpakowane** i wskaż rozpakowany folder (ten, w którym leży plik `manifest.json`).
6. Otwórz OGame. Panel MultiTool powinien się pojawić.

## Przypięcie ikony

1. Kliknij ikonę puzzla na pasku przeglądarki.
2. Znajdź MultiTool i kliknij pinezkę obok niego.

## Aktualizacja

1. Pobierz i rozpakuj najnowsze wydanie.
2. Podmień pliki w dotychczasowym folderze (ten sam folder, nadpisz wszystko).
3. Na `chrome://extensions` kliknij przy MultiTool ikonę **Odśwież** (strzałka w kółku).

Więcej w [update.md](update.md).

## Typowe problemy

- **Komunikat o trybie deweloperskim po uruchomieniu przeglądarki.** To normalne przy wtyczkach wczytanych z folderu. Zamknij okienko. Nic się nie psuje.
- **Wtyczka zniknęła lub jest wyłączona.** Prawdopodobnie przeniesiono lub usunięto folder. Przywróć folder w tym samym miejscu albo wczytaj go ponownie.
- **Nie mogę usunąć folderu.** Przeglądarka go używa. Najpierw usuń wtyczkę na `chrome://extensions`, potem folder.
- **Panel się nie pojawia.** Odśwież stronę gry (F5). Sprawdź, czy nie masz włączonego skryptu Tampermonkey z MultiTool (patrz [faq.md](faq.md)).
- **Brak przycisku „Załaduj rozpakowane”.** Włącz Tryb dewelopera.

## Opera GX i Opera

1. Rozpakuj `multitool-<wersja>.zip` do stałego folderu.
2. Wpisz w pasku adresu `opera://extensions` (Opera GX: ikona kostki → „Zarządzaj rozszerzeniami”).
3. Włącz **Tryb dewelopera** (przełącznik w prawym górnym rogu).
4. Kliknij „Załaduj rozpakowane” i wskaż rozpakowany folder.
5. Odśwież stronę gry. Opera i Opera GX to silnik Chromium, więc działa ta sama paczka co w Chrome (wersja oparta na Chromium 111 lub nowszym).
