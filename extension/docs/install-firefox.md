# Instalacja w Firefoksie (komputer)

Wymagany jest **Firefox 128 lub nowszy**. Sprawdzisz to w menu → Pomoc → O Firefoksie.

## Wersja tymczasowa (najprostsza)

1. Pobierz plik `.zip` dla Firefoksa z **najnowszego wydania**: https://github.com/Kw4s1990/multitool/releases
2. Rozpakuj go do folderu.
3. Wpisz w pasku adresu `about:debugging`.
4. Kliknij **Ten Firefox**, potem **Wczytaj tymczasowy dodatek**.
5. Wskaż plik `manifest.json` z rozpakowanego folderu.

⚠ Dodatek **znika po zamknięciu Firefoksa**. Po każdym uruchomieniu trzeba wczytać go od nowa.

## Wersja trwała (podpisany .xpi)

Zwykły Firefox przyjmuje na stałe tylko dodatki **podpisane** przez Mozillę. Są dwie drogi.

**A. Podpis w AMO jako „unlisted” (bezpłatnie)**
1. Załóż konto na https://addons.mozilla.org i wejdź do panelu autora.
2. Wyślij paczkę jako dodatek **„na własnej dystrybucji” (unlisted)**. Nie będzie widoczny w sklepie.
3. Po automatycznej kontroli pobierzesz podpisany plik `.xpi`.
4. W Firefoksie otwórz ten plik (przeciągnij go do okna) i zatwierdź instalację.

To samo można zrobić z linii poleceń narzędziem `web-ext sign` (potrzebne klucze API z konta AMO).

**B. Firefox bez wymogu podpisu**
Wersje ESR, Developer Edition i Nightly pozwalają wyłączyć ten wymóg:
1. Wpisz `about:config` i potwierdź ostrzeżenie.
2. Znajdź `xpinstall.signatures.required` i ustaw na `false`.
3. Zainstaluj niepodpisany `.xpi`.

Zwykłe wydanie Firefoksa ignoruje to ustawienie.

## Typowe problemy

- **„Dodatek nie może zostać zainstalowany, bo jest uszkodzony”.** Plik nie jest podpisany. Użyj wersji tymczasowej lub podpisu.
- **Panel się nie pojawia.** Sprawdź wersję Firefoksa (minimum 128) i odśwież stronę gry.
- **Aktualizacja.** Zobacz [update.md](update.md).
