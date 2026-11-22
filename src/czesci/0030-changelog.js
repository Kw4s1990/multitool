    // ============================================================
    // CHANGELOG — [v54.947] tylko bieżąca wersja (pełna historia zmian jest w repozytorium / PR-ach)
    // ============================================================
    App.Changelog = `
<div style="font-family: Arial, sans-serif; font-size: 13px; color: #cbdcf0; line-height: 1.55;">
    <h3 style="color: #63e0a1; margin-top: 0; border-bottom: 1px solid #1c3450; padding-bottom: 6px; margin-bottom: 10px;">
        Co nowego — v55.025
    </h3>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>💬 Czat MT — osobny skrypt</b> (osobne repozytorium ogame-mt-czat): szyfrowany end-to-end czat graczy z tym samym kodem — lista podłączonych z boku (● online / ● offline), prywatne wiadomości, udostępnianie współrzędnych, lotów i celów ze Zwrotu, pływający dymek z podglądem. Działa sam; z MultiToolem dostaje przycisk 💬 w Narzędziach, „🎯 cel ze Zwrotu” i „+ do Celów”. MT sam nie łączy się z serwerem czatu. Serwer i instrukcja: w repozytorium czatu.</li>
        <li style="margin-bottom: 5px;"><b>⇄ Zwrot — podsumowanie wymiany</b> (zwijane, pamięta stan): pod listą w Rankingu i Kolejnych krokach, gdy są kroki z ⇄ — łącznie co na co wymienić, co zostanie w Imperium, rozbicie na kroki, „Otwórz Handlarza”, „Kopiuj ilości” i czego brakuje przy pierwszym ✖. Przy okazji: kolejka Zwrotu nie liczy się od nowa przy każdym odczycie strony gry.</li>
        <li style="margin-bottom: 5px;"><b>🔍 Audyt (5 agentów) — poprawki</b>: lista zdarzeń MT przerysowywała się bez końca (także w tle) · odliczania w czasie serwera · jedno MSU wg kursu z Handlu (panel, kafelki, ekspedycje) · Zwrot: kurs ze spacjami („3 2 1”), pamięć kolejki nie gubi zmian (np. CBM), czas Astrofizyki w Planie bez budowy planety · W budowie: wielopoziomowe pozycje nie znikają po pierwszym poziomie · Cele: księżyce, starsza flota nie kasuje „wysłane”, faktycznie załadowane surowce, powrót na planetę, pojemność magazynu · ręczna ładowność DT działa · temperatura planet trafia do szacunków · zawrócenia czyszczą się · Imperium z ⟳ nie gubi pojemności magazynów · OGLight nie oznacza starych danych jako świeżych.</li>
        <li style="margin-bottom: 5px;"><b>⟳ Wszystko w tle</b>: odświeżenie pobiera pasywnie (GET, jak OGLight) kolejki <b>wszystkich planet</b> — budynki, budynki FŻ, badania FŻ, badania i stocznię — do „W budowie” bez wchodzenia na planety, oraz dane Zwrotu: <b>Ustawienia surowców każdej planety</b> (starsze niż 1 h) i <b>Bonusy FŻ</b>; na koniec wraca na Twoją planetę.</li>
        <li style="margin-bottom: 5px;"><b>🥧 Analiza konta → Rozkład punktów → zakładka „W budowie”</b>: wszystkie kolejki — planeta, element, poziomy / sztuki, punkty, czas do końca.</li>
        <li style="margin-bottom: 5px;"><b>🏗️ Pulpit — kafelek „W budowie”</b> na całą szerokość: punkty z kolejek, liczba pozycji, najbliższe zakończenie (dymek: lista).</li>
        <li style="margin-bottom: 5px;"><b>🛠️ W budowie z Imperium</b>: strona Imperium dorysowuje tabelę planet chwilę po załadowaniu, a MT czytał ją za wcześnie (pustą) i już nie ponawiał — „W budowie: +0, brak kolejek” mimo kolejek budynków / obrony na planetach, nieświeża produkcja i poziomy z Imperium. Teraz odczyt czeka na tabelę.</li>
        <li style="margin-bottom: 5px;"><b>🎯 Cele — produkcja do przylotu</b>: gdy surowce lecą, reszta braku, którą planeta wyprodukuje zanim flota doleci, nie jest już pokazywana jako brak ani „Dowieź”.</li>
        <li style="margin-bottom: 5px;"><b>🎯 Cele — zawrócona flota</b>: „wysłane przed chwilą” znika, gdy lista zdarzeń odczytana ≥ 60 s po wysyłce nie ma tego lotu (zawrócony / doleciał) — wcześniej wisiało do 30 min. Przy wpisie ✕ usuwa go ręcznie.</li>
        <li style="margin-bottom: 5px;"><b>🎯 Cele — resztki braku po „Wyślij braki”</b>: stan planety liczony „na teraz” (odczyt + produkcja od chwili odczytu, do pojemności magazynu), a starszy stan z OGLight nie nadpisuje już nowszego odczytu MT. Wcześniej zostawał „brak” równy produkcji z 1–2 minut.</li>
        <li style="margin-bottom: 5px;"><b>🐞 W locie liczone podwójnie</b>: przy włączonej 📋 Liście MT jej wiersze (te same klasy co wiersze gry) trafiały do odczytu lotów — każdy lot liczył się 2× w „W locie”, „Imperium”, „MSU konta” i „w drodze” w Celach. Teraz tylko wiersze gry.</li>
        <li style="margin-bottom: 5px;"><b>🔍 Audyt</b>: okna, ramki i lista zdarzeń nie odświeżają się w kartach w tle (mniej pracy procesora, ważne na tablecie); powiadomienia 🔔 o przylocie działają dalej. Lista zdarzeń dociągana później — po pojawieniu się obserwowana zamiast sprawdzania co 2 s bez końca.</li>
        <li style="margin-bottom: 5px;"><b>🪙 Zwrot — „stać z wymianą ⇄”</b>: opcja obok „bez oficerów” — nadwyżka jednego surowca pokrywa brak innego po kursie wymiany (pole obok; puste = kurs Zwrotu). Dymek: co i ile wymienić.</li>
        <li style="margin-bottom: 5px;"><b>🪙 Zwrot — „stać Cię?”</b>: w Rankingu i Kolejnych krokach przy elemencie: <b>✔</b> surowce są na planecie, <b>🚚</b> starczy z Imperium (dowieź), <b>✖</b> brakuje. Zapas = to samo co wiersz <b>IMPERIUM</b> w panelu (Imperium + surowce w locie). W kolejce po kolei — koszt każdego kroku odejmowany od zapasu, od pierwszego ✖ dalej bez znaczków. Dymek: ile zostanie / ile dowieźć / ile brakuje.</li>
        <li style="margin-bottom: 5px;"><b>🪙 Zwrot — Ranking jak OGame Tracker</b>: domyślnie <b>kolejka</b> — każdy krok liczony po zbudowaniu poprzednich (jak lista OGT). Przełącznik „od stanu obecnego” przywraca dawny ranking.</li>
        <li style="margin-bottom: 5px;"><b>🪙 Kolejne kroki / Ranking — wpływ na dalsze kroki</b>: w panelu wybranego kroku, które następne kroki zwrócą się szybciej ▲ / wolniej ▼ (liczone od stanu po poprzednich krokach) i jaki jest następny krok kolejki.</li>
        <li style="margin-bottom: 5px;"><b>🧬 Strategie FŻ → Badania (Buildy)</b>: badania znów w kolorze rasy, z której pochodzą (Ludzie niebieski, Rock'tal pomarańczowy, Mechy fioletowy, Kaeleshowie turkusowy).</li>
        <li style="margin-bottom: 5px;"><b>(55.009–55.011)</b> Zwrot zgodny 1:1 z OGT przy kursie 3:2:1 (lista gotowych kursów z podglądem), pakiet zniżek CBM / Megalit / centrum badań, „bez przedmiotów / oficerów”, bonus klasy z Bonusów FŻ; Cele bez dubli, „Wyślij braki” ze świeżym stanem planety; 👁 w Liście MT.</li>
    </ul>
    <div style="margin-top: 12px; font-size: 11px; color: #8298af; text-align: right;">
        <i>Dobrego lotu! ~ Wujek Kwas</i>
    </div>
</div>
`;

