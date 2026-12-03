// ============================================================
// CHANGELOG — [v54.947] tylko bieżąca wersja (pełna historia zmian jest w repozytorium / PR-ach)
// ============================================================
App.Changelog = `
<div style="font-family: Arial, sans-serif; font-size: 13px; color: #cbdcf0; line-height: 1.55;">
    <h3 style="color: #63e0a1; margin-top: 0; border-bottom: 1px solid #1c3450; padding-bottom: 6px; margin-bottom: 10px;">
        Co nowego — v55.247
    </h3>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🟡 Ramka na celu floty</b>: po użyciu P (albo kliknięciu planety w panelu przy wybranych statkach) planeta lub księżyc docelowy dostaje złotą ramkę w panelu planet — do czasu wysłania floty (albo 2 h).</li>
        <li style="margin-bottom: 5px;"><b>⌨ P: odtwarza ostatnio wysłaną flotę</b>: skrót pamięta skład, cel (współrzędne i typ) oraz rodzaj misji z ostatniego „Wyślij”, działa po zmianie planety (także klawiszami i / o) — czeka, aż strona floty się wczyta, i mówi, gdy nie ma zapisu albo statków.</li>
        <li style="margin-bottom: 5px;"><b>↩ Zawracanie floty bez podwójnego pytania</b>: usunięty nasz monit „Zawrócić tę flotę?” — potwierdzenie pokazuje już sama gra.</li>
        <li style="margin-bottom: 5px;"><b>🛡 Mapa planet › Galaktyka: sojusz przy nicku</b>: jeśli gracz ma sojusz, jego tag pojawia się obok nicku (dane z publicznego API gry; po aktualizacji dane odświeżą się jednorazowo).</li>
        <li style="margin-bottom: 5px;"><b>⏱ Panel kosztów: czas budowy wyższego poziomu</b>: po wybraniu strzałką wyższego poziomu docelowego koszty się przeliczały, ale czas budowy zostawał z poziomu bieżącego. Teraz czas jest przeliczany razem z kosztem (także gdy gra nie podaje go liczbowo).</li>
        <li style="margin-bottom: 5px;"><b>📋 Braki w panelu kosztów są klikalne</b>: klik w czerwoną liczbę (ile brakuje) kopiuje do schowka pełną brakującą ilość surowca — wygodne do wpisania w wysyłkę / handel.</li>
        <li style="margin-bottom: 5px;"><b>✨ Panel kosztów już nie mruga</b>: gdy gra odświeża kartę budowy / badania, nasz panel jest odtwarzany natychmiast (przed narysowaniem klatki), więc nie widać przez chwilę oryginalnych kosztów gry. Opis trzeciej kolumny (globus) to teraz „Ile brakuje na tej planecie”.</li>
        <li style="margin-bottom: 5px;"><b>🎨 Mini-kafelek: widoczne MSU</b>: kafelek MSU miał puste miejsce na ikonę, przez co wartość spadała do ukrytego drugiego wiersza i zostawały puste ramki. Teraz MSU jest w jednym wierszu na całą szerokość.</li>
        <li style="margin-bottom: 5px;"><b>🎨 Mini-kafelek: MSU mieści się w ramce</b>: kafelek MSU zajmuje całą szerokość, a każdy wynik (metal, kryształ, deuter, antymateria, artefakty) ma delikatną ramkę rozdzielającą.</li>
        <li style="margin-bottom: 5px;"><b>🧮 Panel kosztów i braków znów widoczny</b>: okno szczegółów budowy w grze ma stałą wysokość i obcinało nasz panel (bez OGLight nie było go widać). Teraz panel pojawia się pod oknem szczegółów (koszt, ile masz, ile brakuje, MSU, czas z produkcji, ostrzeżenie o magazynie).</li>
        <li style="margin-bottom: 5px;"><b>🧭 Nowe ustawienia domyślne i ikony mini-kafelka</b>: panel planet domyślnie w trybie „MultiTool — jak OGLight” (z kolumną lotów po prawej, wygląd „Nowoczesny”; wybór „Gra” nadal możliwy). Mini-kafelek ekspedycji w lewym menu ma ikony surowców z gry (jak w ramkach ekspedycji w wiadomościach).</li>
        <li style="margin-bottom: 5px;"><b>🔄 Synchronizacja z GitHubem</b>: nowe wersje trafiają na Greasy Fork automatycznie z repozytorium (webhook), bez ręcznego wgrywania.</li>
        <li style="margin-bottom: 5px;"><b>🖼 Wtyczka: ikona</b>: paczki z GitHuba miały zastępczą ikonę, bo pliki PNG nie trafiały do repozytorium. Teraz ikony MultiTool są w repozytorium i w każdej paczce.</li>
        <li style="margin-bottom: 5px;"><b>⏭ Zbierz: „Pomiń” to „nie wysyłaj z tej planety”</b>: pominięta planeta (także wybrana ręcznie skrótem) jest oznaczana w kolejce i nie wraca w tym cyklu — kolejka przechodzi dalej, a po przejściu wszystkich planet kończy się, nie wracając do pominiętych. Na pominiętej planecie skrypt niczego nie wypełnia.</li>
        <li style="margin-bottom: 5px;"><b>🌐 Aktualizacje przez GitHub</b>: wydania na GitHubie zawierają skrypt z adresem aktualizacji „najnowsze wydanie” (Tampermonkey sprawdza wersje sam) oraz paczkę wtyczki. Wersja z Greasy Fork działa jak dotąd.</li>
        <li style="margin-bottom: 5px;"><b>⚡ Wydajność: panel planet i ramki ekspedycji</b>: panel planet porównuje się co sekundę tanim podpisem (pełny zapis do pamięci tylko po zmianie), a ikony są budowane raz. Ramki wyników: własne zmiany nie wywołują drugiego przebiegu, błąd w jednym raporcie nie psuje reszty (po kilku błędach wracają oryginały), a reguła ukrywająca oryginały nie zostaje poza wiadomościami.</li>
        <li style="margin-bottom: 5px;"><b>🔍 Audyt: poprawki Zbierz i skrótów</b>: ręczna zmiana planety nie przestawia już kolejki (pominięte planety nie giną, „Pomiń” zawsze pomija); wysyłka z księżyca albo na inny cel nie zalicza planety; strona floty z innym celem (np. atak z galaktyki) nie jest nadpisywana celem zbierania; kolejka po uśpieniu komputera nie wisi; „↺ Od nowa” pamięta wybór planet; przy celu na księżycu planeta-matka też jest zbierana. Skróty: Enter nie zapętla się i nie klika „Wyślij” z innych przycisków, ponowne otwarcie okna skrótów w trakcie nagrywania nie blokuje klawiszy, ekspedycja z księżyca daje komunikat.</li>
        <li style="margin-bottom: 5px;"><b>🧲 Zbierz: po ręcznej zmianie planety strona floty miała cel = własna planeta i brak misji</b>: skrypt dobierał statki i ładunek, ale nie ustawiał celu ani misji (robi to adres strony). Teraz po przejściu na inną planetę strona ładuje się od razu z celem zbierania i misją (transport / stacjonuj).</li>
        <li style="margin-bottom: 5px;"><b>🚚 Zbieranie + ręczna zmiana planety</b>: gdy skrótem wchodzisz na planetę spoza kolejki albo już zebraną, strona floty nie jest pusta — cel i statki są wypełniane jak przy zwykłym kroku, a postęp kolejki zostaje. Wysyłka z takiej planety jest zapamiętywana, a kolejka wraca do swojego kroku (zebrane ręcznie planety są pomijane).</li>
        <li style="margin-bottom: 5px;"><b>🔘 Przyciski skrótów zależne od strony</b>: akcje floty (Enter, zaznacz/odwróć/wyzeruj, P, Q, ekspedycje z planety, zbieranie, fleetsave) widać tylko na stronie wysyłania floty, akcje galaktyki tylko w galaktyce; nawigacja, planety i MultiTool są wszędzie. Przyciski pokazują same klawisze (bez opisów, także na telefonie — rozmiar bez zmian), a na komputerze opis wyskakuje w dymku po najechaniu.</li>
    </ul>
    <div style="margin-top: 12px; font-size: 11px; color: #8298af; text-align: right;">
        <i>Dobrego lotu! ~ Wujek Kwas</i>
    </div>
</div>
`;

