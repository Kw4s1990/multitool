    // ============================================================
    // CHANGELOG
    // ============================================================
    App.Changelog = `
<div style="font-family: Arial, sans-serif; font-size: 13px; color: #cbdcf0; line-height: 1.55;">
    <h3 style="color: #63e0a1; margin-top: 0; border-bottom: 1px solid #1c3450; padding-bottom: 6px; margin-bottom: 10px;">
        Co nowego — v54.946
    </h3>

    <strong style="color: #fff;">v54.946:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>Naprawa: wejście na planetę kasowało dane z Imperium.</b> Odczyt surowców bieżącej planety zastępował cały jej zapis — znikały poziomy budynków (magazyny), pojemność, nazwa, temperatura, obrona i FŻ. Przez to paski magazynów po przeskakiwaniu planet zamieniały się w przerywane, a Cele / Zwrot mogły tracić poziomy. Teraz zapis jest uzupełniany.</li>
        <li style="margin-bottom: 5px;">📦 Księżyce bez znanej pojemności magazynów — bez przerywanego paska (zwykle same zera).</li>
    </ul>

    <strong style="color: #fff;">v54.945:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📦 Magazyny na liście OGL — paski zostają:</b> OGL co sekundę przerysowuje liczby i liczniki w wierszach planet, a Multitool czekał na „ciszę”, której nie było — paski migały i znikały. Teraz wracają najpóźniej po 0,3 s. Planeta bez znanej pojemności magazynów ma szary, przerywany pasek z podpowiedzią: wystarczy raz otworzyć Podgląd imperium (odczyt wszystkich planet naraz) albo wejść na tę planetę.</li>
    </ul>

    <strong style="color: #fff;">v54.944:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📋 Lista MT bez dubli:</b> grupy budowane z wierszy listy zdarzeń gry (dokładnie te loty, które gra pokazuje) — koniec zawyżonych liczników i powtórzonych grup; ładunek i skład floty z dymka gry, odliczanie w kolorze misji.</li>
        <li style="margin-bottom: 5px;"><b>🎮 Gra przy OGL:</b> gdy OGL jest włączony, lista gry zostaje w jego stylu (nasza siatka i 🔔 tylko w 📋 Lista MT) — koniec nakładania się stylów i pustych komórek.</li>
        <li style="margin-bottom: 5px;"><b>📦 Magazyny na liście OGL:</b> wiersze planet wyższe (48 px zamiast 39 px), żeby liczby z paskami się mieściły.</li>
    </ul>

    <strong style="color: #fff;">v54.943:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>Lista planet zostaje z OGLight (albo gry):</b> usunięty „Tryb MT zamiast OGL” — lista planet MT z belką (Zbierz, Księżyc, Konto, Opcje belki), skróty klawiszowe i pasek skrótów oraz panel na Flocie (potrzebne statki, limity, ekspedycje po kolei). Te funkcje daje OGL.</li>
        <li style="margin-bottom: 5px;"><b>📦 Magazyny na liście planet:</b> pod liczbą metalu / kryształu / deuteru OGL cienki pasek zapełnienia magazynu — żółty od 90 %, czerwony przy pełnym; w dymku stan / pojemność i za ile się zapełni. Bez OGL — trzy paski pod nazwą planety. Pojemność z dymków surowców gry albo poziomu magazynów z Imperium. Wyłącznik w Opcjach: „📦 Magazyny na liście planet”.</li>
        <li style="margin-bottom: 5px;">Lista zdarzeń w stylu MT (📋 Lista MT / 🎮 Gra, 🔔) zostaje i działa niezależnie.</li>
    </ul>

    <strong style="color: #fff;">v54.942:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📋 Lista MT w okienku „Zdarzenia” w stylu gry:</b> nagłówki grup misji (np. TRANSPORT – POWRÓT (6) · pierwsza / ostatnia za…, klik zwija), pod nimi loty w jednej linii jak w liście gry: odliczanie, przylot, misja, skąd, statki, ➜ / ←, dokąd, 📦 ładunek (szczegóły M / K / D i skład floty w dymku), ↩ zawróć, ⚙ FS, 🔔. Wszystko mieści się w szerokości okienka. Dane z lotów zapisanych przez Multitool — niezależnie od panelu.</li>
        <li style="margin-bottom: 5px;"><b>🎮 Gra:</b> szersza kolumna przylotu, liczba statków odsunięta od strzałki lotu (nic nie nachodzi).</li>
    </ul>

    <strong style="color: #fff;">v54.941:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📋 Lista MT w okienku „Zdarzenia” — niezależna od panelu:</b> lista lotów z grupami misji (jak w panelu MT) pokazuje się w okienku Zdarzenia także przy zminimalizowanym albo zwiniętym panelu — odświeżana co sekundę, przyciski ↩, FS, Pierwsza / Ostatnia działają jak w panelu. Przyciski 📋 Lista MT / 🎮 Gra przeniesione do paska tytułu „Zdarzenia”.</li>
    </ul>

    <strong style="color: #fff;">v54.940:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>Lista lotów MT w okienku „Zdarzenia”:</b> nad listą zdarzeń przełącznik 📋 Lista MT / 🎮 Gra. Lista MT to lista lotów Multitoola (grupy misji, odliczanie, pierwsza / ostatnia, statki, powroty) przeniesiona w to miejsce; 🎮 Gra to lista gry w stylu MT z zawracaniem i 🔔. Wybór jest zapamiętany. Działa w trybie MT (Opcje).</li>
    </ul>

    <strong style="color: #fff;">v54.939:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>Lista zdarzeń:</b> pasek koloru misji z lewej jest ciągły — wiersze bez odstępów (oddziela je cienka linia), powroty z bledszym, ale pełnym paskiem zamiast kreskowanego. Szersza kolumna odliczania („6min. 21sek.” nie nachodzi na godzinę przylotu).</li>
    </ul>

    <strong style="color: #fff;">v54.938:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>Lista zdarzeń — dopasowanie do prawdziwego HTML gry:</b> gra ma w wierszu dwie komórki „sendMail” (zawróć w pierwszej, druga pusta) — pusta zasłaniała przycisk zawrócenia; teraz jest ukryta, a zawróć ma własną kolumnę. Szersza kolumna godziny przylotu („08:18:51 Czas”), ikona planety / księżyca przy nazwie bez przesunięć. Wraca znaczek lotu z gry (strzałka ze statkami między „skąd” a „dokąd”) — styl MT nie zasłania już obrazków gry.</li>
    </ul>

    <strong style="color: #fff;">v54.937:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>Jeden przełącznik „Tryb MT zamiast OGL”</b> (Opcje, dawniej „Lista planet w stylu MT”): włączony — lista planet MT z belką (Zbierz, Księżyc, Konto, Opcje), skróty klawiszowe i pasek skrótów, panel na Flocie (potrzebne statki, limity), ekspedycje po kolei i lista zdarzeń w stylu MT. Wyłączony — nic z tego nie działa, wszystko jak w grze / OGLight, bez podwójnych skrótów i stylów.</li>
        <li style="margin-bottom: 5px;"><b>Lista zdarzeń — poprawiony układ:</b> kolumny jak w OGL (pełne odliczanie, nazwy o stałej szerokości, liczba statków w rozciąganej kolumnie, widoczna strzałka i przycisk zawrócenia).</li>
    </ul>

    <strong style="color: #fff;">v54.936:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>Lista zdarzeń w stylu MT</b> (zamiast wyglądu z OGL): każdy lot w jednej zwartej linii — odliczanie · przylot · misja · [skąd] nazwa · statki · ➜ · nazwa [dokąd] · akcje. Kolor misji na pasku z lewej, w poświacie wiersza i przy liczbie statków (transport zielony, stacjonuj turkusowy, ekspedycja niebieska, atak czerwony…); powroty przygaszone.</li>
        <li style="margin-bottom: 5px;"><b>🔔 przy każdym locie:</b> przypomnienie o przylocie — komunikat w grze i powiadomienie przeglądarki (jeśli pozwolisz). W ⚙ Opcjach belki: „Lista zdarzeń: styl MT / jak w grze”.</li>
    </ul>

    <strong style="color: #fff;">v54.935:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📦 Zbierz / 🔗 Księżyc — przebieg z Enterem:</b> skrypt ustawia liczbę statków → Ty Enter (Dalej) → skrypt ładuje surowce → Ty Enter (Wyślij) → następna planeta. Skrypt sam nie klika już „Dalej”. Podpowiedź w pasku postępu.</li>
    </ul>

    <strong style="color: #fff;">v54.934:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📦 Zbierz — surowce się ładują:</b> na kroku 2 skrypt sprawdza, czy „Wszystkie surowce” coś wpisało (gra liczy ładowność chwilę po wejściu), ponawia do 3 razy, a potem wpisuje surowce sam — tyle, ile zmieszczą wybrane statki, deuter pomniejszony o zużycie paliwa z odprawy. To samo dla skrótu A na kroku 2.</li>
    </ul>

    <strong style="color: #fff;">v54.933:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📦 Zbierz / 🔗 Księżyc jak w OGL:</b> na każdej planecie skrypt sam ustawia statki, przechodzi na krok 2 (Dalej) i ładuje maksimum surowców — zostaje tylko Twoje Enter albo Wyślij, potem następna planeta już załadowana.</li>
        <li style="margin-bottom: 5px;">Skróty: Enter na kroku 2 Floty nie jest już przechwytywany przez Multitool — działa jak w grze.</li>
    </ul>

    <strong style="color: #fff;">v54.932:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>Panel MT na stronie Floty:</b> „Potrzebne statki” — ile DT / MT / Pionierów / Recyklerów zabierze surowce planety (klik ustawia statek) i „Zostaw na tej planecie” — osobno dla każdej planety i księżyca: ile statków każdego typu i ile metalu / kryształu / deuteru ma zostać. Limity uwzględniają skróty (A, R, 2–9, Q, S/L/F, P), 📦 Zbierz i 🔗 Księżyc.</li>
        <li style="margin-bottom: 5px;"><b>Ekspedycje jak w OGL:</b> losowy układ w zasięgu ±N (⚙ Opcje belki, 0 = bieżący) i „po Wyślij następna planeta” — po Twoim wysłaniu skrypt otwiera Flotę następnej planety (księżyca, gdy zaczynasz na księżycu) i od razu ustawia ekspedycję tym samym statkiem. Kończy po okrążeniu planet albo gdy sloty ekspedycji są zajęte; Esc zatrzymuje.</li>
    </ul>

    <strong style="color: #fff;">v54.931:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>Skróty klawiszowe (jak w OGL, bez OGL):</b> I / O — poprzednia / następna planeta (ta sama strona). Na Flocie: A — wszystkie statki / maksimum surowców, R — odwróć wybór, 2–9 — 1/n statków lub surowców (0 — wyzeruj), Q — statki transportowe na wszystkie surowce, P — powtórz ostatnią flotę (cel, misja, statki, ładunek), S / L / F — ekspedycja MT / DT / Pionierami (ilość jak w OGL: wg TOP1 serwera, klasy Odkrywca i bonusów FŻ; +1 sonda, +1 Pionier, +1 duży okręt; pozycja 16, misja Ekspedycja), Enter — Dalej (tylko krok 1). Wyślij zawsze klikasz sam.</li>
        <li style="margin-bottom: 5px;"><b>Pasek skrótów na telefonie:</b> na stronie Floty rząd przycisków na dole ekranu (I, O, A, R, ½…, Q, P, S, L, F, Dalej). W ⚙ Opcjach belki: klawiatura wł./wył. i pasek auto / zawsze / nigdy (gdy masz też OGL, wyłącz skróty w jednym z nich).</li>
    </ul>

    <strong style="color: #fff;">v54.930:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>⚙ Opcje na belce — mini okienko:</b> Statek (DT / MT / Pionier / Sonda / Recykler — ten sam wybór co „Dowieź” w Celach), Misja (Transportuj / Stacjonuj) dla 📦 Zbierz i 🔗 Księżyc, opcje zbierania (też z księżyców, pomijanie małych planet) i link do wszystkich ustawień Multitoola. Recykler dostępny także w Celach (ładowność odczytywana ze szczegółów statku w grze).</li>
    </ul>

    <strong style="color: #fff;">v54.929:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>Belka MT nad listą planet</b> (zamiast paska OGLight, w stylu MT): 📦 Zbierz · 🔗 Księżyc · 🏛 Konto · ⚙ Opcje · ⟳ Odśwież.</li>
        <li style="margin-bottom: 5px;"><b>🔗 Planeta ↔ księżyc:</b> z każdej planety na jej księżyc (albo z księżyców na planety, gdy zaczynasz na księżycu) — Flota po kolei jak przy 📦 Zbierz, Wyślij klikasz Ty.</li>
        <li style="margin-bottom: 5px;"><b>🏛 Podsumowanie konta:</b> okno z zakładkami — Imperium (punkty i miejsca, udział kategorii, kopalnie, produkcja, kluczowe badania, bonusy FŻ), Produkcja (tabela planet: pola, temperatura, kopalnie, produkcja na dobę), Planety i Księżyce (budynki, statki, obrona). Pola planet zapisywane z Imperium.</li>
    </ul>

    <strong style="color: #fff;">v54.928:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>Lista planet MT bez paska OGLight:</b> pasek ikon OGL nad planetami jest ukryty (zbieranie surowców jest teraz własne — 📦 Zbierz). Po wyłączeniu listy MT pasek OGL wraca jak zwykle.</li>
    </ul>

    <strong style="color: #fff;">v54.927:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📦 Zbierz — własne zbieranie surowców (bez OGL):</b> przycisk obok „odśwież” na liście planet MT. Stukasz planetę docelową, a skrypt po kolei otwiera Flotę każdej planety (od bieżącej, bez celu): cel i Transport wpisane, statki z wyboru 🚚 w Celach na wszystkie surowce, na drugim kroku maksimum surowców (przycisk gry — deuter na paliwo zostaje). Dalej i Wyślij klikasz Ty; po wysłaniu skrypt sam przechodzi do następnej planety. Pasek postępu w panelu (➜ Flota, ⏭ pomiń, ✖ koniec), na końcu podsumowanie. Opcje: także z księżyców, pomijanie planet poniżej X mln surowców. Wysłane ładunki od razu widać „w drodze” do celu.</li>
    </ul>

    <strong style="color: #fff;">v54.926:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>OGLight „Zbieranie surowców” — naprawa:</b> na telefonie kliknięcie planety w trybie zbierania nic nie robiło. Teraz kliknięcie planety lub księżyca w liście MT od razu otwiera Flotę w trybie OGL (cel = kliknięta planeta, źródło = bieżąca planeta) — dalej formularz wypełnia OGL, nic nie jest wysyłane. Inne wybory celu OGL (np. na stronie Floty) dostają listę gry w postaci, którą OGL umie odczytać.</li>
        <li style="margin-bottom: 5px;">Lista lotów: lot bez nazwy misji nie przerywa już startu skryptu.</li>
    </ul>

    <strong style="color: #fff;">v54.925:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>OGLight „Zbieranie surowców” z listą planet MT:</b> po kliknięciu ikony zbierania w pasku OGL panel MT świeci na żółto, a kliknięcie planety lub księżyca w naszej liście trafia do OGL (jak w jego liście) — OGL przechodzi do Floty i wpisuje surowce, zamiast przeładowania strony.</li>
    </ul>

    <strong style="color: #fff;">v54.924:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>Lista planet MT — budowa na planecie, nie na księżycu:</b> gra stawia ikonę budowy planety za linkiem księżyca, przez co znaczek budowy pokazywał się na kafelku księżyca. Teraz budowa księżyca to tylko ikona księżyca (klasa „moon” albo link do księżyca), reszta to planeta.</li>
        <li style="margin-bottom: 5px;"><b>Pasek OGLight w panelu MT — kliknięcia:</b> skrypt sprawdza, czy coś ze strony nie leży nad przyciskami paska OGL (wtedy kliknięcia trafiały w tę warstwę). Jeśli tak, podnosi panel MT nad nią i zapisuje w Diagnostyce, co zasłaniało.</li>
    </ul>

    <strong style="color: #fff;">v54.923:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>Eksport konta — tylko całe konto:</b> bez rozbijania na planety. Kopalnie: średni poziom i suma poziomów (planeta bez danych, np. po relokacji, nie zaniża średniej), pełzacze razem. Wzmocnienia FŻ: suma konta, ekspedycje, klasy. Budynki i badania FŻ: dla każdego średni i najwyższy poziom oraz na ilu planetach. Nazwy badań i form życia jak w grze (zapamiętane ze stron gry), gdy skrypt je zna. Poziomy kopalń także ze stron budowy, gdy Imperium ich nie podało.</li>
    </ul>

    <strong style="color: #fff;">v54.922:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>Eksport konta (Ustawienia → 📋 Eksport konta):</b> gotowy tekst o koncie do wklejenia na Discord albo forum (BBCode): planety z kopalniami (i średnią) i temperaturą, produkcja na dobę, punkty z miejscami, wszystkie badania, wzmocnienia form życia (suma konta z Bonusów FŻ, ekspedycje, klasy, bonus każdej planety), opcjonalnie budynki i badania FŻ każdej planety. Sekcje do wyboru, przycisk „Kopiuj do schowka” i podgląd tekstu (na telefonie można skopiować ręcznie). Tylko dane, które skrypt już zebrał — nic nie jest pobierane ani wysyłane.</li>
    </ul>

    <strong style="color: #fff;">v54.921:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>Menu OGLight nad listą planet — dokładnie:</b> pasek ikon OGL (ten, który OGL wstawia na górę listy planet) jest przenoszony do panelu MT nad „odśwież”. 54.920 łapało zły element (ramkę ze statystykami) — to naprawione; inne elementy OGL zostają na swoim miejscu. Po wyłączeniu listy MT pasek wraca do OGL.</li>
    </ul>

    <strong style="color: #fff;">v54.920:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>Menu OGLight nad listą planet — szersze szukanie:</b> pasek ikon OGL jest szukany w całej stronie (element OGL z co najmniej 4 ikonami, stojący przed listą planet; najbliższy liście), a nie tylko tuż obok listy.</li>
    </ul>

    <strong style="color: #fff;">v54.919:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>Menu OGLight nad listą planet MT:</b> pasek ikon OGLight (stojący nad jego listą planet) jest przenoszony do naszego panelu, nad „⟳ odśwież” — to oryginalny element OGL, działa tak samo. Po wyłączeniu listy MT wraca na swoje miejsce. Bez OGLight — nic się nie zmienia.</li>
        <li style="margin-bottom: 5px;">Pod MSU listy planet bez legendy i „najstarszego odczytu” — opisy kropek i kresek są w dymkach.</li>
    </ul>

    <strong style="color: #fff;">v54.918:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🚀 Flota na księżycu</b> w kafelku księżyca (lista planet MT): znaczek „🚀 N” — liczba statków stojących na księżycu (bez satelitów i pełzaczy), pełny skład w dymku. Dane z wizyty na stronie Flota księżyca i z ⟳ odśwież.</li>
    </ul>

    <strong style="color: #fff;">v54.917:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🌙 Szerszy kafelek księżyca</b> (×2) w liście planet MT: obrazek, budowa i kropka wizyty u góry, pod spodem surowce księżyca w trzech kolorowych liniach (metal / kryształ / deuter), gdy są znane. Lista szersza o tyle, by wiersze planet się nie zwęziły.</li>
    </ul>

    <strong style="color: #fff;">v54.916:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🪐 Lista planet MT — zwarciej (jak w OGLight):</b> pigułki metal / kryształ / deuter (liczba + tło magazynu) jedna pod drugą po prawej; pod nazwą i współrzędnymi <b>światełka</b> — cienkie kreski kolejek (pomarańczowa: budynek, zielona: budynek FŻ, fioletowa: badanie FŻ, niebieska: stocznia) z czasem do najbliższego końca; ostatnia wizyta jako <b>kropka</b> (zielona do 15 min, żółta do 1 g, szara dawniej). Szczegóły w dymkach. Wiersz wyraźnie niższy.</li>
    </ul>

    <strong style="color: #fff;">v54.915:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🪐 Lista planet MT — nowy wygląd</b> (wariant D z makiety): u góry obrazek, nazwa i współrzędne w jednej linii; pod nimi metal / kryształ / deuter jako „pigułki” — liczba z tłem pokazującym zapełnienie magazynu (żółte od 90%, czerwone pełne); niżej kolejki i ⏱ wizyty jako plakietki. Luźniej i czytelniej, bez łamania długich czasów.</li>
    </ul>

    <strong style="color: #fff;">v54.914:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>Suma pod listą planet MT — nowy układ:</b> Metal / Kryształ / Deuter = planety (z produkcją na dobę), pod nimi „✈ W locie” (metal · kryształ · deuter w jednej linii), na dole <b>MSU całości</b> (planety + w locie).</li>
        <li style="margin-bottom: 5px;"><b>🪐 Przeniesione planety:</b> gdy ta sama planeta ma nowe współrzędne, jej dane przechodzą pod nowe same (przy zwykłym przeglądaniu gry) — surowce, kolejki, wizyty, ustawienia surowców, flota, cele, „W budowie”, także jej księżyc. Dane współrzędnych, których już nie masz (np. po relokacji sprzed tej wersji — „15 planet zamiast 12”), są usuwane same przy przeglądaniu gry (raz na 10 min) ze wszystkich zapisów o Twoich planetach; „⟳ odśwież” robi to od razu, potem pobiera Imperium i kolejki (poziomy budynków i badań).</li>
    </ul>

    <strong style="color: #fff;">v54.913:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🚚 Dowieź — dwa przyciski</b> zamiast „Wyślij surowce”: <b>„📦 Wyślij braki”</b> — tyle, ile brakuje na planecie celu (licząc jej surowce i to, co już leci), oraz <b>„📦 Wyślij całość”</b> — cały koszt celów tej planety (bez liczenia jej surowców i lotów). Oba zawsze widoczne; ilości i liczba statków w dymkach. Klik w sam pasek = braki. Oba nie biorą od dawcy więcej, niż ten może oddać po swoich celach.</li>
    </ul>

    <strong style="color: #fff;">v54.912:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>✈ Surowce w locie w sumie listy planet MT:</b> suma Metal / Kryształ / Deuter / MSU pod listą obejmuje teraz też ładunek Twoich flot w locie (jak „Stan konta”; obie nogi tej samej floty liczone raz), a nad nią linia „✈ w locie: M · K · D”.</li>
    </ul>

    <strong style="color: #fff;">v54.911:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🎯 Cel znika, gdy rusza budowa:</b> gdy budowa / badanie ostatniego poziomu celu wystartowała, cel sam znika z listy Celów, z podsumowania i znaczek 🎯 przy planecie (komunikat „Budowa ruszyła — cel usunięty z listy”). Cel budowany częściowo (np. poziom 28 z 30) zostaje — z kosztem tylko pozostałych poziomów. Wyłączane tym samym przełącznikiem co usuwanie osiągniętych celów (Zwrot → Dane → Cele).</li>
    </ul>

    <strong style="color: #fff;">v54.910:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🎯 Cele w budowie:</b> poziom, który się buduje, jest już opłacony — cel liczy tylko koszt POZOSTAŁYCH poziomów (od obecnego / budowanego do docelowego). Gdy w budowie jest ostatni poziom celu: „🏗️ w budowie” (podsumowanie, karta, żółty znaczek przy planecie) — bez braków i bez propozycji dowozu. Wcześniej po starcie budowy cel liczył pełny koszt jeszcze raz i proponował ogromne dowozy.</li>
        <li style="margin-bottom: 5px;">„🚚 Transport” tylko w Celach (usunięty znad listy planet MT).</li>
    </ul>

    <strong style="color: #fff;">v54.909:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🚚 Transport: wybór statku</b> — „🚚 Transport: DT ⚙” obok „⟳ odśwież” nad listą planet MT oraz nad Celami: DT, MT, Pionier albo Sonda. „Dowieź” / „📦 Wyślij surowce” liczą liczbę sztuk dla wybranego statku i wpisują go w wysyłkę.</li>
        <li style="margin-bottom: 5px;"><b>Ładowność z gry:</b> MT, Pioniera, Sondy (i DT) czytana z okienka szczegółów statku w Stoczni i z okienka „Technika” (drzewo technologii) na każdej stronie. Statek rozpoznawany po numerze (Pionier ≠ Żniwiarz, choć baza ta sama). Gdy ładowność nieznana — szacunek z DT (w dymku). Sonda z ładownością 0 jest wyszarzona.</li>
    </ul>

    <strong style="color: #fff;">v54.908:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>✈ Poprawka „w drodze”:</b> zapis „wysłane przed chwilą” znika, gdy tylko skrypt przeczyta listę zdarzeń po Twojej wysyłce (lot jest wtedy liczony z listy albo już doleciał) — wcześniej trzymał się do 30 min, także po dolocie, gdy na liście została tylko noga powrotna.</li>
    </ul>

    <strong style="color: #fff;">v54.907:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🎯 / ✈ w liście planet MT obok księżyca</b> — tak jak przy liście OGLight: za prawą krawędzią wiersza, przy dole, na ciemnym tle; ➤ floty nad nimi.</li>
        <li style="margin-bottom: 5px;"><b>Floty przy planetach (lista MT):</b> dwa wskaźniki jeden pod drugim — <b style="color:#f2c14e">N➤</b> floty z tej planety, które jeszcze lecą do celu, i <b style="color:#63e0a1">◀N</b> floty, które już wracają. Każda flota liczona raz (wcześniej był jeden licznik z wierszy powrotów).</li>
    </ul>

    <strong style="color: #fff;">v54.906:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🎯 / ✈ przy liście OGLight:</b> gdy lista planet jest przerobiona przez OGLight, znaczki stoją obok księżyca — za prawą krawędzią wiersza, przy dole (jak wskaźniki OGL), na ciemnym tle, zamiast w rogu kafelka, gdzie zasłaniały je liczby OGL. Bez OGL — bez zmian.</li>
    </ul>

    <strong style="color: #fff;">v54.905:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🎯 / ✈ znaczki przy planetach</b> (lista planet gry, także z OGLight, i lista MT): <b>🎯 N</b> — cele „to do” tej planety (zielony: surowce są, pomarańczowy: brak, niebieski: brakujące lecą; w dymku nazwy celów), <b>✈</b> — transport z surowcami w drodze na planetę (w dymku ładunek i przylot). Tylko informacja.</li>
    </ul>

    <strong style="color: #fff;">v54.904:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>✈ Surowce w drodze w Celach:</b> surowce lecące na planetę celu (Transport / Stacjonuj z listy zdarzeń gry, z ładunkiem z dymka floty, oraz powroty na planetę) liczą się do celu. Wiersz pokazuje „✈ w drodze: … · przylot hh:mm”; gdy to pokrywa braki — „surowce w drodze ✈” zamiast „Dowieź” i bez przycisku, więc nie wyślesz drugi raz.</li>
        <li style="margin-bottom: 5px;">Zaraz po Twoim „Wyślij” (po „📦 Wyślij surowce”) wysyłka liczy się od razu jako „wysłane przed chwilą” — do czasu, aż lot pojawi się na liście zdarzeń (max 30 min). Karta celu: „📅 surowce w drodze ✈ — przylot …”.</li>
    </ul>

    <strong style="color: #fff;">v54.903:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🎯 Poprawka Celów:</b> cel przypisany do planety liczy teraz surowce <b>tej planety</b> (z produkcją od odczytu, do pojemności magazynu; kolejne cele tej planety dzielą jej surowce). Wcześniej karta brała wspólną pulę konta i pokazywała 100% / „surowce są”, choć na planecie brakowało (np. kryształu). Badania konta nadal liczą wspólną pulę.</li>
        <li style="margin-bottom: 5px;">„✅ Cel osiągnięty!” (gdy tylko surowce wystarczały) → <b>„✅ Surowce są”</b>. Gdy na koncie surowce są, ale nie na planecie celu: „📅 surowce na koncie — dowieź na [planeta]” (pomarańczowe, bez przejścia).</li>
    </ul>

    <strong style="color: #fff;">v54.902:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🚚 Dowieź — cały pasek klikalny:</b> klik w pasek „Dowieź …” otwiera Flotę na planecie-dawcy z celem, misją Transport, statkami i ładunkiem. Przycisk ma nazwę <b>„📦 Wyślij surowce”</b> i stoi zawsze w prawym dolnym rogu paska. „Wyślij” w grze klikasz sam.</li>
    </ul>

    <strong style="color: #fff;">v54.901:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🎯 Cele — klikalne:</b> „surowce są ✔” w podsumowaniu nad listą Celów, „📅 surowce są” i „✅ Cel osiągnięty!” na karcie celu przenoszą od razu do budynku / badania na planecie celu. Wiersz planety z brakami, dla którego jest podpowiedź dowozu, po kliknięciu wypełnia wysyłkę (jak „📦 wypełnij wysyłkę”).</li>
    </ul>

    <strong style="color: #fff;">v54.900:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>↩️ Powrót do wersji 54.892</b> (nowy numer, żeby Tampermonkey zaktualizował): usunięte dodatki z 54.893–54.899 — Flota plus (zabierz wszystko, limity), skróty klawiszowe, tabela raportów szpiegowskich MT, Galaktyka plus, Tryb Pro, historia aktywności, zbiórka surowców. Reszta działa jak w 54.892.</li>
    </ul>

    <strong style="color: #fff;">v54.892:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🪐 Ciaśniejsza lista planet MT:</b> węższa (226 px), mniejsze odstępy, liczby bliżej nazwy, licznik wizyty w jednej linii z kolejkami — wiersz planety jest niższy, ➤ bliżej listy.</li>
    </ul>

    <strong style="color: #fff;">v54.891:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🪐 Wszystkie kolejki przy planecie:</b> 🏗️ budynki, 🌿 budynki FŻ, 🧬 badania FŻ, 🚀 stocznia — w jednej linii z czasem do najbliższego końca (licznik), w dymku każda kolejka z nazwą i czasem. Nad listą 🔬 badanie konta. Dane z ⟳ (kolejki wszystkich planet) i ze skrzynek budowy na Podglądzie.</li>
        <li style="margin-bottom: 5px;"><b>🌙 Surowce na księżycu:</b> suma pod ikoną księżyca, w dymku metal / kryształ / deuter; przy księżycu też jego budowa.</li>
        <li style="margin-bottom: 5px;"><b>Paski magazynów obok liczb</b> (pionowe, przy każdym surowcu) zamiast osobnego wiersza — lista jest niższa.</li>
    </ul>

    <strong style="color: #fff;">v54.890:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🌙 Większa ikona księżyca i większe cyfry</b> na liście planet MT (surowce, współrzędne, nazwy, liczniki wizyt, suma).</li>
    </ul>

    <strong style="color: #fff;">v54.889:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🪐 Magazyny działają:</b> pojemność magazynów z dymka surowców gry („Pojemność magazynu”) przy każdym wejściu na planetę / księżyc, a dla pozostałych — z poziomów magazynów odczytanych z Imperium.</li>
        <li style="margin-bottom: 5px;"><b>Bez mignięcia dwóch list:</b> lista MT pojawia się od razu przy starcie skryptu, lista gry / OGLight (i dodatki OGL obok niej) jest od razu ukryta.</li>
        <li style="margin-bottom: 5px;"><b>⟳ odśwież</b> nad listą: pobiera surowce, magazyny i kolejki wszystkich planet — to samo co ⟳ w panelu (eksport konta, kolejki budowy, strona Imperium). Jedno kliknięcie = jedno odświeżenie.</li>
        <li style="margin-bottom: 5px;"><b>➤ Floty:</b> tylko floty wracające (wcześniej każda flota liczyła się dwa razy — tam i z powrotem).</li>
    </ul>

    <strong style="color: #fff;">v54.888:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🪐 Lista planet w stylu MT</b> (Opcje → „Lista planet w stylu MT”): zamiast listy planet gry (także przerobionej przez OGLight) lista Multitoola — metal / kryształ / deuter każdej planety z paskami zapełnienia magazynów (żółty od 90%, czerwony pełny), budowa w toku, księżyc, floty w locie (➤), na dole suma surowców z produkcją na dobę i MSU.</li>
        <li style="margin-bottom: 5px;">Wyłączone (domyślnie) = styl gry / OGLight bez zmian. Lista gry zostaje w stronie, tylko ukryta — gra i OGLight dalej na niej działają. Klik w planetę lub księżyc to zwykły link gry. Surowce: z Imperium i odwiedzonych planet, doliczana produkcja od odczytu (nie ponad magazyn).</li>
        <li style="margin-bottom: 5px;"><b>⏱ Aktywność:</b> przy każdej planecie i księżycu czas od Twojej ostatniej wizyty (licznik odświeża się sam; zielony do 15 min, żółty do 1 godz.). Zapis przy każdym wejściu na planetę / księżyc.</li>
    </ul>

    <strong style="color: #fff;">v54.887:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🛰️ Usunięte:</b> mini podsumowanie ekspedycji pod menu gry (z ⚙ i przesuwaniem) oraz „Wypełnij ekspedycję” / skład ekspedycji (v54.883–54.886). Zapisane ustawienia tych funkcji są czyszczone. Moduł 🛰️ Ekspedycje w panelu i lista Celów („+ cel”, braki, 📦 wypełnij wysyłkę) zostają bez zmian.</li>
    </ul>

    <strong style="color: #fff;">v54.886:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🧮 Skład ekspedycji liczony jak w Cache Helper</b> (wzór gry / OGLight): maksymalne znalezisko z progu punktów gracza nr 1 × klasa (Odkrywca ×3 × prędkość ekonomii, inni ×2) × bonus FŻ do ekspedycji × bonus FŻ klasy Odkrywca × aktywne przedmioty. Liczba DT = znalezisko / ładowność DT z gry, ale nie mniej niż minimum progu.</li>
        <li style="margin-bottom: 5px;"><b>Skąd dane — bez nowych zapytań do gry:</b> gracz nr 1 z migawki punktów (okno Statystyk), klasa z ikonki klasy, bonusy z Formy życia → Bonusy, przedmioty z paska na Podglądzie. W ⚙ można wpisać punkty gracza nr 1 ręcznie, a wartość ekspedycji jako liczbę albo procent (np. 80%).</li>
        <li style="margin-bottom: 5px;"><b>Pionier:</b> jeśli jest na planecie, leci 1 szt. (podwaja znalezisko); opcja „Bez Pioniera na planecie: połowa DT”. ⚙ pokazuje, z czego wyszedł wynik.</li>
    </ul>

    <strong style="color: #fff;">v54.885:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🛰️ Wysyłanie ekspedycji</b> (jak w OGLight): na stronie Flota w mini podsumowaniu przycisk „🛰️ Wypełnij ekspedycję” — skrypt liczy duże transportery z wartości ekspedycji (ładowność z Opcji), dokłada 1 największy dozwolony statek i 1 sondę, ustawia cel: Twoja galaktyka, układ ± losowo, pozycja 16, misja Ekspedycja. „Dalej” i „Wyślij” klikasz <b>sam</b> — skrypt niczego nie wysyła.</li>
        <li style="margin-bottom: 5px;"><b>➡️ Następna planeta / księżyc:</b> po Twoim „Wyślij” (opcja) — przejście na następną pozycję z listy planet z gotowym wypełnieniem.</li>
        <li style="margin-bottom: 5px;"><b>⚙ Ustawienia ekspedycji w okienku:</b> zębatka w nagłówku mini podsumowania — wartość znalezionych statków (%), pomijanie strat i paliwa, wartość ekspedycji (puste = auto: największe znalezisko z 30 dni), losowy układ ±N, następna planeta, dozwolone największe statki. Usunięte z Opcji.</li>
        <li style="margin-bottom: 5px;"><b>📌 Mini podsumowanie przykleja się do strony:</b> po przesunięciu przewija się razem z grą (nie wisi nad innymi rzeczami); położenie pamiętane.</li>
    </ul>

    <strong style="color: #fff;">v54.884:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🛰️ Mini podsumowanie — przesuwanie:</b> przeciągnij za nagłówek (myszą lub palcem) w dowolne miejsce — zostaje tam także po odświeżeniu; dwuklik nagłówka odstawia je pod menu gry.</li>
        <li style="margin-bottom: 5px;"><b>🛰️ Straty i paliwo:</b> statki stracone na ekspedycjach (czarne dziury, walki — z raportów gry) i paliwo zużyte na ekspedycje (odczytane z formularza wysyłki przy kliknięciu „Wyślij” na pozycję 16) są odejmowane od MSU dnia i widoczne w podsumowaniu (💥, ⛽).</li>
        <li style="margin-bottom: 5px;"><b>⚙️ Opcje → Ekspedycje</b> (jak w OGLight): wartość znalezionych statków w % (domyślnie stawka złomu), pomijanie strat i pomijanie paliwa.</li>
    </ul>

    <strong style="color: #fff;">v54.883:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🛰️ Mini podsumowanie ekspedycji</b> w lewej kolumnie gry pod menu (jak w OGLight): metal, kryształ, deuter, antymateria, wartość znalezionych statków i MSU z danego dnia; ◀ ▶ zmienia dzień, klik w liczby otwiera moduł Ekspedycje. Ukryjesz je w Opcjach.</li>
    </ul>

    <strong style="color: #fff;">v54.882:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🎯 „+ cel” na kafelkach gry</b> (Surowce, Stacja, Badania, Budynki i Badania FŻ, Stocznia, Obrona): wybierasz, do którego poziomu (1–4 naraz) albo ile sztuk dobudować — koszt i cel trafiają do Celów z przypisaną planetą; kafelek pokazuje „✔ cel”. Kilka poziomów to jeden cel (np. 28→31), który sam się odhacza.</li>
        <li style="margin-bottom: 5px;"><b>🎯 Cele według planet:</b> nad listą Celów — ile brakuje surowców na każdej planecie do jej celów (i „Konto” dla badań).</li>
        <li style="margin-bottom: 5px;"><b>🚚 Podpowiedź transportu:</b> skąd dowieźć brakujące surowce (planeta z nadmiarem) i ile dużych transporterów; „📦 wypełnij wysyłkę” otwiera Flotę na planecie-dawcy z celem, misją Transport, statkami i ładunkiem. <b>Wysyłasz sam</b> — skrypt niczego nie klika (jak w OGLight).</li>
    </ul>

    <strong style="color: #fff;">v54.881:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🪟 Okna bez pinezki — jak odpięte sekcje:</b> Zwrot, Anomalie, Ekspedycje, Strategie FŻ, Kolonie, Księżyc, Opcje, Analiza konta, Flota jako złom i Dane zawsze pamiętają położenie (i rozmiar, gdzie da się rozciągać). Okno otwarte zostaje otwarte także po odświeżeniu strony — w tym samym miejscu — dopóki go nie zamkniesz (przycisk na belce, ✕ albo Esc).</li>
    </ul>

    <strong style="color: #fff;">v54.880:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>⇱ Odpinanie sekcji panelu</b> — Imperium surowce, Cele, Formy życia, Floty oraz Wydarzenia i newsy mają w nagłówku ⇱: sekcja przenosi się do osobnego okna, które przeciągasz w dowolne miejsce i rozciągasz uchwytem w rogu. Okno działa i odświeża się jak w panelu, zostaje na stałe (także po odświeżeniu strony, w tym samym miejscu i rozmiarze), a ⇲ w oknie przypina sekcję z powrotem do panelu.</li>
    </ul>

    <strong style="color: #fff;">v54.879:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📌 Przypinanie okien</b> — Kolonie, Księżyc, Opcje, Analiza konta, Flota jako złom i Dane mają 📌 w nagłówku: okno przeciągasz w dowolne miejsce, a przypięte zostaje tam na stałe — po odświeżeniu strony wraca otwarte w tym samym miejscu (jeśli było otwarte) i nie zamyka się po kliknięciu obok. Ekspedycje, Strategie FŻ, Zwrot i Anomalie mają własne 📌 jak dotąd.</li>
    </ul>

    <strong style="color: #fff;">v54.878:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🏆 Znaczki Zwrotu na kafelkach</b> (miejsce w rankingu na tej planecie) są teraz w prawym górnym rogu — w lewym zasłaniały przycisk ulepszenia.</li>
        <li style="margin-bottom: 5px;"><b>🟨 Ramka podświetlenia</b> po przejściu ze Zwrotu / Celów do kafelka obejmuje cały kafelek — wcześniej dolna część obrazka była poza ramką.</li>
    </ul>

    <strong style="color: #fff;">v54.877:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📅 Plan — surowce w locie:</b> ładunek własnych flot (ekspedycje, transporty) trafia do puli w chwili przylotu — wcześniej Plan liczył tylko surowce leżące na planetach i księżycach, więc przy dużym ładunku w locie kroki niepotrzebnie czekały na surowce.</li>
        <li style="margin-bottom: 5px;"><b>📅 Plan — za drogie kroki pomijane:</b> gdy najlepszy krok z rankingu (np. Astrofizyka z nową planetą) nie mieści się w wybranym zakresie, Plan bierze kolejny zamiast kończyć się na kilku krokach; pominięte są wypisane pod listą.</li>
    </ul>

    <strong style="color: #fff;">v54.876:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📈 Zwrot → Klasa — poprawka ekspedycji:</b> porównanie klas zostawiało ekspedycje bez zmian. Teraz przy zmianie na Odkrywcę znaleziska surowców rosną ×1,5 × prędkość ekonomii i dochodzą 2 sloty ekspedycji, a przy zmianie z Odkrywcy — odwrotnie (wcześniej Odkrywca wychodził za słabo, a Zbieracz zamiast Odkrywcy za dobrze). Domyślna liczba slotów u Odkrywcy obejmuje jego +2.</li>
    </ul>

    <strong style="color: #fff;">v54.875:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📈 Okno Zwrotu (i 🌀 Anomalii) — rozciąganie i przypinanie:</b> uchwyt w prawym dolnym rogu zmienia rozmiar okna (myszą i palcem), rozmiar jest pamiętany. Przycisk 📌 w nagłówku przypina okno: zostaje w tym miejscu i rozmiarze i samo wraca po odświeżeniu strony.</li>
    </ul>

    <strong style="color: #fff;">v54.874:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>⏱️ Plan — poprawne czasy:</b> odczyt z OGLight kasował zapisane poziomy fabryki robotów, nanitów i laboratorium (stąd np. Magma 21,9 h zamiast minut) — naprawione. Do tego Plan uczy się czasów z gry: gdy otworzysz w grze szczegóły budynku lub badania, odczytuje pokazany czas budowy (ze skróceniami z Form Życia, klasy, technokraty) i dopasowuje czasy na tej planecie. Czas bez takiej poprawki ma gwiazdkę *.</li>
        <li style="margin-bottom: 5px;"><b>📅 Plan — widok dnia:</b> wybierasz dzień (Dziś, wt, śr…), oś czasu pokazuje godziny 00–24 tego dnia (Dziś — najbliższe 24 h od bieżącej godziny, minione godziny znikają, odświeżane co 2 min), a lista — kroki, które się wtedy zaczynają. Nic już nie ucieka w bok.</li>
        <li style="margin-bottom: 5px;"><b>🎯 Przycisk celu</b> zawsze obok nazwy kroku (długa nazwa skracana „…”, pełna w dymku).</li>
    </ul>

    <strong style="color: #fff;">v54.873:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📅 Plan — tabela mieści się w oknie:</b> stałe kolumny liczb, długie nazwy kroków się zawijają, bez przewijania w bok.</li>
        <li style="margin-bottom: 5px;"><b>🏷️ Nazwy z gry — poprawka:</b> przy badaniach FŻ zamiast nazwy zapisywał się napis przycisku („Dodaj … do kolejki budowania”). Teraz czytana jest sama nazwa, a już zapisane nazwy i cele są poprawiane automatycznie.</li>
    </ul>

    <strong style="color: #fff;">v54.872:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📅 Plan rozbudowy</b> — nowa zakładka „Plan” w 📈 Zwrot: kolejne kroki rozpisane w czasie. Dla każdego kroku: kiedy konto uzbiera surowce, kiedy zwolni się kolejka (to, co już się buduje, też się liczy), kiedy budowa się skończy. Oś czasu z paskiem dla każdej planety i badań, lista kroków po dniach, zakres 3–30 dni.</li>
        <li style="margin-bottom: 5px;"><b>📅 Daty przy celach:</b> cel dodany ze Zwrotu pokazuje w panelu „surowce ok. wt 06:10 · koniec czw 09:30” (z ostatniego Planu).</li>
        <li style="margin-bottom: 5px;"><b>⏱️ Czasy budowy wzorami gry:</b> budynki (roboty, nanity, niskie poziomy), badania (sieć laboratoriów), Formy Życia (dane czasu dla wszystkich 120 budynków i badań FŻ).</li>
        <li style="margin-bottom: 5px;"><b>📈 Koszty:</b> Enklawa Medytacji i Kondensator Antymaterii mnożnik ×1,20, Klonoratorium 5000 deuteru (potwierdzone drugim, niezależnym źródłem danych gry). Zakładki okna Zwrotu mieszczą się w jednym rzędzie.</li>
    </ul>

    <strong style="color: #fff;">v54.871:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>💰 Poprawka „MSU konta” ~2× za dużo:</b> suma Imperium liczyła także planety, których już nie masz (porzucone, przeniesione) — zostawały w pamięci na zawsze. Teraz liczą się tylko planety z aktualnej listy i ich księżyce; po odświeżeniu Imperium stare wpisy są usuwane. Dymek nad sumą pokazuje, ile planet i księżyców weszło do sumy.</li>
        <li style="margin-bottom: 5px;"><b>🌀 Dziennik misji anomalii:</b> nagrody ukończonych misji (metal, kryształ, deuter, lit, statki, artefakty, doświadczenie) i koszt odbioru w licie zapisują się same, gdy oglądasz misje w grze. Średni łup na dobę (7 / 30 dni / całość) trafia automatycznie do Zwrotu budynków anomalii — ręczne wartości nadal można włączyć.</li>
        <li style="margin-bottom: 5px;"><b>🌀 Wszystkie 7 budynków centrum kontroli</b> (doszły: laboratorium elektrolizy litu, centrum analizy anomalii, konwerter katalityczny), poziomy czytane z Podglądu imperium — dla wszystkich planet naraz.</li>
        <li style="margin-bottom: 5px;"><b>📈 Zwrot — poprawki obliczeń:</b> premia pełzaczy ma limit 50% (jak w grze); zniżka centrum badań liczy tylko centrum aktywnej rasy planety (cofnięte z v54.870) i ma limit 50%; Megalit tylko na planecie Rock'tal; domyślne % Masowej Produkcji Chipów (0,4) i Wysokowydajnościowego Transformatora (0,3).</li>
    </ul>

    <strong style="color: #fff;">v54.870:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🌀 Nowy moduł Anomalie</b> (przycisk na belce): poziomy skanera anomalii i budynków centrum kontroli na każdej planecie, produkcja litu na dobę, premie do łupu z anomalii i zwrot kolejnych poziomów. Tu ustawiasz wartość litu i średni łup — i czy te budynki mają być w rankingu Zwrotu.</li>
        <li style="margin-bottom: 5px;"><b>🏷️ Nazwy prosto z gry:</b> nazwy budynków, badań, statków i obrony są czytane ze stron gry (w języku serwera) i używane wszędzie — w Zwrocie, Celach, „W budowie”, Handlu.</li>
        <li style="margin-bottom: 5px;"><b>📈 Zwrot — poprawione koszty:</b> 48 pozycji Form Życia miało złe koszty bazowe albo mnożnik (m.in. Kuźnia Magmy, Kuźnia Run, Oriktorium, Fabryka Recyklingu i większość badań FŻ). Teraz zgodne z danymi gry.</li>
        <li style="margin-bottom: 5px;"><b>📈 Zwrot w wybranym surowcu:</b> nad rankingiem wybierzesz „zwrot w metalu / krysztale / deuterze” — liczy się przyrost tylko tego surowca.</li>
        <li style="margin-bottom: 5px;"><b>📈 Planety bez Ustawień surowców:</b> zamiast pomijać, Zwrot szacuje ich produkcję ze wzorów gry (poziomy kopalń z Imperium, temperatura, pozycja, prędkość uniwersum) — wiersze oznaczone ≈. Dokładny odczyt nadal po wejściu w Ustawienia surowców.</li>
        <li style="margin-bottom: 5px;"><b>📈 Megalit</b> obniża koszt budynków FŻ Rock'tal (−1% / poziom), gdy gra nie pokazuje już tej zniżki w Bonusach; zniżka centrów badań liczy wszystkie rasy na planecie.</li>
    </ul>

    <strong style="color: #fff;">v54.869:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>⏳ Zwrot pamięta, co jest w budowie:</b> kopalnie, budynki i badania FŻ oraz plazma z „W budowie” liczą się jak zrobione — ranking proponuje kolejny poziom (przy wierszu ⏳), a nie ten, który już się buduje.</li>
        <li style="margin-bottom: 5px;"><b>🎯 Osiągnięte cele znikają same:</b> cel jest osiągnięty, gdy poziom już jest albo budowa / badanie właśnie ruszyło (surowce wydane) — usuwa się z listy z krótkim komunikatem. Wyłączysz w Zwrot → Dane → Cele (wtedy zostaje z ✅ i przyciskiem „usuń”).</li>
    </ul>

    <strong style="color: #fff;">v54.868:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🎯 Klik w nazwę celu → karta gry:</b> cel dodany z Zwrotu przenosi na swoją planetę i kartę (kopalnie → Surowce, FŻ → Budynki / Badania FŻ, plazma → Badania), a budynek / badanie dostaje złotą ramkę. Cele dodane ręcznie otwierają właściwą kartę (Surowce, Stacja, Badania, Stocznia, Obrona, FŻ) na bieżącej planecie. Działa też na celach z ✅ „osiągnięty”.</li>
    </ul>

    <strong style="color: #fff;">v54.867:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🏆 Znaczki na stronach gry — co podnieść NA TEJ PLANECIE:</b> na Surowcach (kopalnie), Budynkach FŻ, Badaniach FŻ i Badaniach (plazma) kafelki dostają 🏆 1, 2, 3… (do 5) według zwrotu tylko wśród elementów otwartej planety na tej karcie. W dymku: zwrot w dniach i miejsce w całym koncie. Wcześniej znaczki pokazywały tylko czołówkę całego konta, więc na wielu planetach nie było żadnego.</li>
    </ul>

    <strong style="color: #fff;">v54.866:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📈 Zwrot — współrzędne jako link:</b> w Rankingu, Kolejnych krokach i Klasie kliknij współrzędne planety — przejdziesz na tę planetę, na kartę z danym elementem (kopalnie → Surowce, budynki FŻ → Budynki FŻ, badania FŻ → Badania FŻ, plazma → Badania), a sam budynek / badanie dostanie złotą ramkę i przewinie się do widoku.</li>
    </ul>

    <strong style="color: #fff;">v54.865:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🎯 Zwinięte cele zostają zwinięte</b> po usunięciu lub przeciągnięciu innego celu (wcześniej zwijał się cel, który wskoczył na tę pozycję).</li>
        <li style="margin-bottom: 5px;"><b>📈 Zwrot:</b> odczyty planet, których już nie ma na liście planet (porzucone / przeniesione), nie wchodzą do rankingu.</li>
    </ul>

    <strong style="color: #fff;">v54.864:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🪐 Lista planet bez starych współrzędnych:</b> skrypt pamiętał planety porzucone / przeniesione (np. „masz 12 z 22 planet” przy 12 planetach). Teraz pasek planet gry i eksport konta zastępują listę — znikają współrzędne, których już nie masz (razem z ich księżycami). Ostrzeżenie w Zwrocie i linki „W budowie” liczą tylko obecne planety.</li>
    </ul>

    <strong style="color: #fff;">v54.863:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📈 Ustawienia surowców — widoczny wynik odczytu:</b> po wejściu na stronę pojawia się komunikat „✔ zapisano rozkład produkcji [x:y:z] — masz X z Y planet (brakuje: …)” albo „✖ nie zapisano — powód” (np. brak miejsca w pamięci przeglądarki, brak tabeli, zerowa produkcja). Odczyt działa też przy adresie strony w wariancie page=resourceSettings.</li>
    </ul>

    <strong style="color: #fff;">v54.862:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📈 Zwrot → Dane:</b> „Wzmacniacze badań FŻ” pokazują tylko budynki, które masz — nie trzeba nic wpisywać przy budynkach innych ras.</li>
        <li style="margin-bottom: 5px;"><b>📈 Ostrzeżenie o brakującym rozkładzie produkcji</b> wymienia planety z linkami prosto do ich Ustawień surowców.</li>
    </ul>

    <strong style="color: #fff;">v54.861:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📈 Zwrot: zniżka Centrum Badań Minerałów liczona raz:</b> koszt kopalń dostawał −0,5%/poziom CBM planety ORAZ ten sam % z Bonusów FŻ (podwójnie — kopalnie wychodziły za tanio). Teraz liczy się poziom CBM tej planety (także ze strony Budynków FŻ / Imperium), a % z Bonusów FŻ tylko zapasowo, gdy poziomu nie znamy.</li>
        <li style="margin-bottom: 5px;"><b>⠿ Imperium Surowce — przeciąganie bloków:</b> podsumowanie surowców, „W budowie” i „Dopalacze” ustawisz w dowolnej kolejności, jak grupy lotów we Flotach (myszą za blok albo uchwyt ⠿; na telefonie przytrzymaj i przesuń). Kolejność jest zapamiętana.</li>
        <li style="margin-bottom: 5px;"><b>⚡ Dymek energii</b> mówi wprost, że koszt elektrowni/satelitów nie jest wliczony w zwrot.</li>
    </ul>

    <strong style="color: #fff;">v54.860:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🎯 „cel” w Zwrocie:</b> przy kopalniach, budynkach i badaniach FŻ, wzmacniaczach i plazmie (Ranking i Kolejne kroki) — jeden klik dodaje następny poziom do Celów, z kosztem po redukcjach, jak w rankingu. Drugi raz się nie doda (✔ cel).</li>
        <li style="margin-bottom: 5px;"><b>✅ Cel sam się odhacza:</b> gdy Imperium albo strona budynków/badań pokaże, że poziom już jest — cel dostaje ✅ „osiągnięty”, nie liczy się do sum i ETA; usuwasz go jednym kliknięciem. Działa dla celów z Zwrotu i dla badań dodanych ręcznie.</li>
        <li style="margin-bottom: 5px;"><b>🏆 Znaczki zwrotu na stronach gry:</b> na Surowcach, Badaniach, Budynkach FŻ i Badaniach FŻ kafelki z czołowej 10 rankingu Zwrotu dostają „🏆 1” / „#3” (dymek: ile dni zwrotu). Sam napis, nic nie klika; wyłączysz w Zwrot → Dane.</li>
        <li style="margin-bottom: 5px;"><b>🛠️ „W budowie” usuwa ukończone:</b> ⟳ (kolejka produkcji gry) usuwa teraz także ukończone budynki i badania, gdy kolejka tej planety jest pusta, a pusta skrzynka budowy na Podglądzie czyści bieżącą planetę. Wcześniej pozycje bez czasu zakończenia (np. czekające w kolejce) wisiały do kolejnej wizyty na stronie albo do 7 dni.</li>
    </ul>

    <strong style="color: #fff;">v54.859:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🟥 Kwadracik stanu na belce zamiast migania:</b> gorące wydarzenia, niebezpieczne wiersze, „dziś koniec”, checklista, handel i najlepsza paczka nie migają już bez końca (mniej pracy przeglądarki, zwłaszcza na tablecie). Mały kwadracik przy przyciskach mówi: czerwony — coś pilnego, pomarańczowy — brakuje konfiguracji, zielony — handel gotowy, szary — spokój. Po najechaniu widać, co dokładnie.</li>
    </ul>

    <strong style="color: #fff;">Najważniejsze zmiany od v54.824:</strong>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🎯 Czytelniejsze Cele:</b> karta „Plan celu” — kliknij Czekać / Handel / Paczki, żeby zobaczyć plan: ile czego zbierzesz, transakcje u kupca krok po kroku albo ile dostaniesz z paczek (np. metalu) i jak go wymienić. Poprawione też „Wymagane DT” dla celów z mnożnikiem.</li>
        <li style="margin-bottom: 5px;"><b>🔔 Naprawione przypomnienie Import/Eksport:</b> skrypt rozpoznaje nowy adres Kupca, a po odebraniu oferty („Wróć jutro”) przypomnienie nie wraca po godzinie. Linki „Przejdź do kupca” wskazują nowy adres.</li>
        <li style="margin-bottom: 5px;"><b>💾 Pamięć przeglądarki:</b> historia ekspedycji jest teraz bezstratnie kompresowana (ok. 10× mniej miejsca, pełna historia zostaje). Wcześniej zajmowała ~70% limitu, który dzielisz z grą i dodatkami; w Ustawieniach widać zajętość pamięci.</li>
        <li style="margin-bottom: 5px;"><b>🧪 Dopalacze z odliczaniem:</b> kafelek pod „W budowie” pokazuje aktywne dopalacze i sloty — najbliżej wygasające na górze, kolor rośnie z pilnością (dane z ostatniego ⟳).</li>
        <li style="margin-bottom: 5px;"><b>🛠️ „W budowie” odświeża się przyciskiem ⟳:</b> kolejki statków i obrony ze WSZYSTKICH planet i księżyców (czas do końca każdej partii, ukończone znikają, nieznana ilość = ×?) oraz czasy do końca budynków, FŻ i badań.</li>
        <li style="margin-bottom: 5px;"><b>🚀 Przycisk ⟳ czyta oficjalny eksport konta:</b> statki ze wszystkich planet i księżyców oraz produkcja z Crawlerami — tylko na Twoje kliknięcie.</li>
        <li style="margin-bottom: 5px;"><b>📅 Eventy z wątku tygodniowego forum:</b> stan „trwa / wkrótce / koniec” liczony na bieżąco, nadchodzące do 3 dni naprzód; teksty z forum są escapowane.</li>
        <li style="margin-bottom: 5px;"><b>🧬 Redukcja kosztów z Form Życia</b> w celach i „W budowie”, bonusy ekspedycyjne w Surowcach, a w dymku Antymaterii przelicznik paczek.</li>
        <li style="margin-bottom: 5px;"><b>🩺 Diagnostyka z nagrywaniem:</b> w Ustawieniach włącz ⏺ Nagrywaj, pograj po zakładkach, potem Zapisz diagnostykę — plik ma strukturę stron, zdarzenia, błędy i (po kliknięciu 🔬) próbki endpointów gry. Wszystko lokalnie.</li>
    </ul>

    <div style="margin-top: 12px; font-size: 11px; color: #8298af; text-align: right;">
        <i>Dobrego lotu! ~ Wujek Kwas</i>
    </div>
</div>
`;

