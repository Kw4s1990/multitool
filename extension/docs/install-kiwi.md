# Instalacja na Androidzie (Kiwi Browser)

⚠ Ta instrukcja jest **do weryfikacji**. Nie sprawdzono jej jeszcze na prawdziwym telefonie.

## Kiwi Browser

1. Zainstaluj Kiwi Browser ze sklepu Google Play.
2. Pobierz plik `.zip` dla Chrome z **najnowszego wydania**: https://github.com/Kw4s1990/multitool/releases
3. W Kiwi otwórz menu (trzy kropki) → **Extensions** (Rozszerzenia).
4. Włącz **Developer mode** (tryb deweloperski).
5. Dotknij **+ (from .zip/.crx/.user.js)** i wskaż pobrany plik.
6. Otwórz OGame i sprawdź, czy panel się pojawia.

## Uwagi

- Wtyczka potrzebuje funkcji przeglądarki zwanej „światem MAIN” (Chrome 111 lub nowszy). Starsza wersja silnika w Kiwi może jej nie mieć. Wtedy panel się nie pokaże.
- Plan na ten przypadek: wersja zapasowa, w której wtyczka wstrzykuje skrypt inaczej. Może ją zablokować polityka bezpieczeństwa strony i trzeba to sprawdzić na `ogame.gameforge.com`. Jeśli to Twój przypadek, użyj skryptu Tampermonkey.
- Kiwi nie jest już aktywnie rozwijany. Zachowanie może się różnić między wersjami.

## Firefox na Androidzie

Zwykły Firefox na Androidzie przyjmuje tylko dodatki **podpisane** lub ze sklepu AMO. Ręczna instalacja z pliku wymaga wersji Nightly albo własnej kolekcji dodatków w AMO. Wersja podpisana: patrz [install-firefox.md](install-firefox.md). To ścieżka dla zaawansowanych.

## Aktualizacja

Pobierz nowe wydanie i zainstaluj je jeszcze raz tą samą drogą. Zobacz [update.md](update.md).

## Jedna paczka dla wszystkich

Kiwi używa tej samej uniwersalnej paczki `multitool-<wersja>.zip` co Chrome, Opera GX, Edge i Brave. W Kiwi: menu → Rozszerzenia → włącz Tryb dewelopera → „+ (z .zip/.crx/.user.js)” i wskaż pobrany plik. Jeśli Kiwi ma starszy silnik bez obsługi `world: MAIN`, panel się nie pojawi — wtedy dodamy zapasowy sposób wstrzykiwania.
