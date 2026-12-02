# Testy live 55.193 (s281-pl, Chrome, 02.12.2026) — zmiany z dzisiaj (55.188–55.193)

## OK
- Wersja v55.193 załadowana; brak błędów w konsoli (strona główna, galaktyka, ranking, wiadomości).
- Ikony pinów (55.188): w galaktyce klik w pinezkę → paleta 9 ikon + „×”, mieści się na ekranie; wybór „czaszka” zapisuje `{t,f:'skull'}`, przycisk dostaje klasy `on fl` i kolor ikony, tytuł „Czaszka (wróg)…”; ponowne otwarcie zaznacza aktualną ikonę, „×” odpina (zapis usunięty). Ranking (Statystyki): 100 przycisków, paleta 9 ikon, „gwiazdka” → żółty pasek, odpięcie działa.
- Strzałki lotów po przeładowaniu (55.189): po załadowaniu wszystkie 17 wierszy kolumny lotów ma ustawione `top` (12 z lotami), brak stłoczenia.
- Enter we flocie (55.190/191): z fokusem w polu liczby statków klawisz Enter przeszedł z kroku 1 do kroku 2 (#fleet2 widoczny).
- Mini-statystyki (55.192): `#ogc-mini` w `#links`, na końcu menu pod przyciskami (MultiTool / OGame Tracker), 164×~120 px, przewija się ze stroną; data + 6 pól.
- Artefakty (55.193): po otwarciu Wiadomości → Ekspedycje zapisano 2 raporty (typ 61, discoverytype=artifacts) w `ogc_expe_art`; zwykłe raporty „formy życia” bez artefaktów pominięte.

## Do zweryfikowania / uwagi
- W tej sesji gry OGLight nie rysuje swojego kafelka (brak `.ogl_miniStats`) — ukrywanie kafelka OGLight sprawdzone tylko na makiecie.
- Oba raporty artefaktów mają 0 (magazyny pełne) — dodatnia suma tylko na makiecie.
- Suma „dziś” u nas (np. 282 M metalu) różni się od OGLight (381 M) — nasze liczy z historii zebranych raportów.
- Kafelek mini pojawia się ~0,9 s po załadowaniu (lekkie „wskoczenie”).
- Ekspedycje (55.189, ślad wysyłki 10 min): nie da się sprawdzić bez wysyłki — pokryte testem makietowym.

## Błędy
1. Mini-statystyki: pole „MSU” — przyrostek jednostki (M) łamie się do trzeciej linii (wysokość 36 px zamiast 12), wygląda ciasno.

   -> Naprawione w 55.194 (przyrostek w polu MSU w jednej linii, kafelek od razu po załadowaniu).
