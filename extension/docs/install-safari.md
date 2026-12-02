# Instalacja w Safari (Mac, iPhone)

⚠ Safari wymaga **komputera Mac z programem Xcode** (bezpłatny w App Store). Bez Maca nie da się tej wtyczki zbudować.

## Mac

1. Zbuduj paczkę ze źródeł (zobacz [README](../README.md)). Powstanie folder `dist-ext/universal`.
2. Otwórz Terminal i wpisz (w głównym folderze repozytorium):
   ```
   xcrun safari-web-extension-converter dist-ext/universal --app-name MultiTool
   ```
3. Xcode otworzy projekt. Uruchom go przyciskiem Play (Run).
4. W Safari: **Safari → Ustawienia → Rozszerzenia**. Włącz MultiTool.
5. Zezwól na dostęp do stron OGame, gdy Safari o to zapyta.
6. Jeśli wtyczka nie jest widoczna: w menu **Rozwijanie** włącz „Zezwalaj na niepodpisane rozszerzenia” (po każdym restarcie Safari trzeba to włączyć ponownie).

## iPhone i iPad

- Instalacja wymaga **konta Apple Developer** (płatne) albo dystrybucji przez **TestFlight**.
- Bez tego wtyczka nie uruchomi się na stałe na urządzeniu.

## Ograniczenia

- Obsługa „świata MAIN” jest w Safari 18 i nowszym. Starsze wersje mogą nie działać.
- Wersja dla Safari będzie testowana po Chrome i Firefoksie.
- Aktualizacja: zbuduj projekt ponownie ze świeżej paczki. Zobacz [update.md](update.md).
