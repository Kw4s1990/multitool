# Testy live 55.187 (s281-pl, Chrome, 02.12.2026)

## OK
- Wersja v55.187 widoczna w nagłówku panelu.
- Belka nad planetami: tags, acc, expcfg, lim, ref + licznik 17/17; natywny `#countColonies` ukryty (display none); panel u góry.
- Księżyce: stan "000" stały przez 25 s (brak wzrostu); szerokość pola księżyca 60 px (zawartość).
- Galaktyka: karta gracza po najechaniu (nazwa, #pozycja, paleta 12 kolorów, 6 ikon, statystyki z kolorami kategorii, lista planet z linkami); dane z API zgodne z rankingiem.
- Ranking (Statystyki): 100 przycisków pinu z własną ikoną (SVG, 18x18), karta po najechaniu na nick pokazuje poprawne punkty (Maxkolonko #104 = pozycja w tabeli).
- Okno „Tagi planet": position fixed, filtry wyśrodkowane, przy tagu 2 przyciski (👁 data-spy="7:295:8:1", 🌐).
- Okno „Zbierz — ustawienia": nowy układ, „Recykler" bez dopisku, przyciski u dołu.
- Teleporter na księżycu: 1 zapytanie component=jumpgate po wejściu; brama gotowa → brak znaczka, brak zapisu (zgodnie z założeniem).

## Do zweryfikowania / uwagi
- Lista tagów: 1 wpis (7:295:8); wcześniej na zrzucie użytkownika były 2 (3:233:7 OddamSzybko) — czy użytkownik usunął, czy synchronizacja/aktualizacja nadpisała?
- Karta: pozycja rankingowa z cache API (TTL 1 h) bywa o 1 stara względem bieżącego API (2380 vs 2379 w galaktyce).
- Odliczanie teleportera przy aktywnym odpoczynku — nie da się sprawdzić bez wykonania skoku.
- Szpiegowanie z tagów — nie testowane na żywo (realna akcja).
- „wykonano" w Liście MT: czeka na dotarcie pierwszej floty (test w toku).

## Błędy
(uzupełniane)
