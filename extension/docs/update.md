# Aktualizacja wtyczki

## Jak wtyczka sprawdza aktualizacje

Okienko wtyczki pyta GitHub o **najnowsze wydanie**. Jeśli jest nowsze niż Twoje, pokaże komunikat „dostępna nowa wersja” i link do pobrania. Wtyczka **nie instaluje** niczego sama. To Ty pobierasz nowe wydanie i podmieniasz pliki.

Zapytanie dotyczy tylko numeru wersji. Nie są wysyłane żadne dane o Tobie.

## Jak zaktualizować ręcznie

**Chrome, Edge, Brave, Opera**
1. Pobierz i rozpakuj najnowsze wydanie.
2. Nadpisz pliki w dotychczasowym folderze wtyczki.
3. Na `chrome://extensions` kliknij **Odśwież** przy MultiTool.

**Firefox**
- Wersja tymczasowa: wczytaj nowy `manifest.json` w `about:debugging`.
- Podpisany `.xpi`: zainstaluj nowy podpisany plik na wierzch starego.

**Kiwi (Android)**
- Dodaj nowy `.zip` tą samą drogą co poprzednio.

**Safari**
- Zbuduj projekt Xcode ponownie z nowej paczki i uruchom.

## Co z moimi danymi

Nic się nie traci:
- **Dane gry i ustawienia panelu** są w pamięci strony (`localStorage`). Aktualizacja wtyczki ich nie rusza.
- **Ustawienia wtyczki i konto synchronizacji** są w pamięci rozszerzenia (`chrome.storage`). Zostają po aktualizacji.
- Dane zginą tylko wtedy, gdy **usuniesz** wtyczkę lub wyczyścisz dane przeglądarki.

## Automatyczne aktualizacje (opcje)

| Droga | Aktualizuje się samo | Koszt / uwagi |
|---|---|---|
| Ręcznie z GitHub Releases | nie (wtyczka tylko powiadamia) | za darmo; działa dziś |
| Firefox: podpisany `.xpi` z `update_url` na GitHubie | tak | podpis w AMO (tryb „unlisted”, za darmo) + plik `updates.json` w repozytorium |
| Chrome Web Store (wpis „niepubliczny”) | tak, także w Kiwi, Edge i Operze GX | jednorazowo ok. 5 USD, przegląd przy każdej wersji |
| Edge Add-ons, Opera Add-ons | tak | za darmo; osobne zgłoszenie |
| Safari (App Store / TestFlight) | tak | płatne konto Apple |

Chrome nie pozwala na samoaktualizację rozszerzeń spoza sklepu, więc dla Chrome i Kiwi jedyną w pełni automatyczną drogą jest sklep.
