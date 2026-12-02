# Najczęstsze pytania

**Czy wtyczka jest szybsza od skryptu?**
Nie. Obciążenie było i jest bardzo małe. Wtyczka daje niezależność od Tampermonkey i własną ikonę, nie przyspieszenie.

**Czy mogę mieć jednocześnie skrypt i wtyczkę?**
Nie. Wyłącz jedno z nich. Wtyczka zostawia na stronie znacznik, żeby skrypt nie ruszył drugi raz, ale najlepiej mieć włączone tylko jedno.

**Czy dane z Tampermonkey się przeniosą?**
Dane gry i ustawienia panelu zapisane w `localStorage` strony: tak, wtyczka widzi te same dane. Magazyn skryptu Tampermonkey (np. konto synchronizacji) jest osobny i trzeba się zalogować ponownie.

**Czy wtyczka coś klika lub wysyła w grze?**
Nie. Jest pasywna: tylko czyta stronę i wyświetla panel.

**Dokąd wtyczka wysyła dane?**
Tylko do workera synchronizacji (jeśli go włączysz), forum OGame oraz do Greasy Fork i GitHuba przy sprawdzaniu wersji. Zobacz [README](../README.md).

**Dlaczego Chrome pokazuje komunikat o trybie deweloperskim?**
Bo wtyczka jest wczytana z folderu, nie ze sklepu. Można go zamknąć.

**Wtyczka znikła po restarcie Firefoksa.**
Tak działa wersja tymczasowa. Użyj podpisanego `.xpi`. Zobacz [install-firefox.md](install-firefox.md).

**Gdzie zgłosić błąd?**
W zakładce Issues repozytorium: https://github.com/Kw4s1990/multitool/issues
