    // ============================================================
    // CHANGELOG — [v54.947] tylko bieżąca wersja (pełna historia zmian jest w repozytorium / PR-ach)
    // ============================================================
    App.Changelog = `
<div style="font-family: Arial, sans-serif; font-size: 13px; color: #cbdcf0; line-height: 1.55;">
    <h3 style="color: #63e0a1; margin-top: 0; border-bottom: 1px solid #1c3450; padding-bottom: 6px; margin-bottom: 10px;">
        Co nowego — v55.007
    </h3>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>📋 Lista zdarzeń MT</b>: godzina przylotu i współrzędne mniejszą czcionką (9 px) — mieszczą się w całości; reszta wiersza 10 px także tam, gdzie gra wymusza 11 px.</li>
        <li style="margin-bottom: 5px;"><b>📋 Lista zdarzeń MT</b>: boczne krawędzie ramki ciągną się od nagłówka do stopki jak w liście gry (tło środka ramki z gry); szersza kolumna odliczania — „23g 59m 59s” się mieści.</li>
        <li style="margin-bottom: 5px;"><b>📋 Lista zdarzeń MT</b>: bez pustego paska u góry (nad pierwszą grupą) i u dołu (nad stopką ramki) — przylega jak lista gry.</li>
        <li style="margin-bottom: 5px;"><b>📋 Lista zdarzeń MT</b>: bez przerw między grupami lotów i z ciemnym tłem komórek — jak lista zdarzeń gry.</li>
        <li style="margin-bottom: 5px;"><b>📋 Lista zdarzeń MT</b>: mieści się w ramce gry (10 px marginesu jak w grze, wcześniej wchodziła na ramkę), czcionka 10 px, węższe stałe kolumny — więcej miejsca na nazwy.</li>
        <li style="margin-bottom: 5px;"><b>🥧 Rozkład punktów — sortowanie Planet</b>: klik w nagłówek kolumny (Planeta, Kopalnie, Budynki, FŻ, Obrona, Suma) sortuje, drugi klik odwraca (▲/▼), „Koord.” wraca do kolejności z panelu planet gry. Wybór jest zapamiętany.</li>
        <li style="margin-bottom: 5px;"><b>🥧 Rozkład punktów — obrona</b>: liczona z dokładnych danych Imperium. Odczyt z tekstu tabeli gubił cyfry (2 064 106 wyrzutni → 2), przez co obrona planety wychodziła np. 1,0K zamiast ~6 mln pkt.</li>
        <li style="margin-bottom: 5px;"><b>🥧 Rozkład punktów — Planety</b>: w kolejności panelu planet w grze (nie według sumy).</li>
        <li style="margin-bottom: 5px;"><b>📋 Lista zdarzeń MT</b>: ⚙ otwiera kalkulator zawrócenia (FS) od razu, także przy schowanej sekcji Floty; ustawione zawrócenie widać pod misją („⚠ ZAWRÓĆ O … 🛬 …”, ✕ usuwa).</li>
        <li style="margin-bottom: 5px;"><b>🪐 Lista planet</b>: znaczek na księżycu, na którym stacjonują statki (liczba, w dymku skład; ostatni znany stan ze strony Floty księżyca / eksportu konta).</li>
        <li style="margin-bottom: 5px;"><b>Belka</b>: ⚙ Opcje tylko w zakładce Narzędzia (były w każdej zakładce).</li>
        <li style="margin-bottom: 5px;"><b>Kafelek Ekspedycje (Teraz)</b>: zysk dnia w MSU jak „Razem MSU” w oknie Ekspedycji — surowce (K×1,5, D×3) + złom zdobytej floty × stawka złomu. Wcześniej zwykła suma M+K+D bez floty (np. 6,2 mld zamiast 8,52 mld).</li>
        <li style="margin-bottom: 5px;"><b>📈 Zwrot: Wzmocnienie Odkrywcy Kaeleshów</b> (badanie FŻ 14218) w rankingu — +0,2% / poziom znalezisk surowców i statków z ekspedycji (× bonus poziomu FŻ i wzmacniacze planety), jak w OGameNexus. Tylko klasa Odkrywca, gdy liczysz ekspedycje.</li>
        <li style="margin-bottom: 5px;"><b>Jednostki</b>: kafelki i Cele piszą „mln / mld / tys.” jak Zwrot (było „kk” i „G”), np. „2,99 mld MSU”.</li>
        <li style="margin-bottom: 5px;"><b>Kafelek Imperium</b>: stan surowców TERAZ (zapis + produkcja od zapisu, do pojemności magazynu) — tak samo jak sekcja Stan; wcześniej sam zapis, więc liczby się różniły.</li>
        <li style="margin-bottom: 5px;"><b>📋 Lista zdarzeń MT</b>: węższa kolumna odliczania (krótki zapis) → więcej miejsca na nazwy planet / celu.</li>
        <li style="margin-bottom: 5px;"><b>🔧 Tryb diagnostyczny</b> (⚙ Opcje, domyślnie wyłączony): w konsoli przeglądarki obiekt <code>window.__MT</code> — ranking Zwrotu, model, zapisy MT, Imperium. Tylko odczyt.</li>
        <li style="margin-bottom: 5px;"><b>Kafelek Imperium (Teraz)</b>: MSU całego konta liczy też surowce w locie — własne floty jeszcze w drodze (transport, stacjonowanie, powroty z ładunkiem), każda misja raz, bez wrogich flot; w opisie „w locie … MSU”. Wcześniej tylko surowce na planetach i księżycach.</li>
        <li style="margin-bottom: 5px;"><b>📋 Lista zdarzeń MT</b>: duże liczby statków nie tracą już pierwszych cyfr na telefonie (było „05 276” zamiast 105 276), od miliona skrót „1,11 mln” z pełną liczbą w dymku; krótsze odliczanie w wierszu („49m 41s”, „23g 59m 59s”) — długie „49min. 41sek.” się nie mieściło.</li>
        <li style="margin-bottom: 5px;"><b>📈 Zwrot: Kolektorowe Wzmocnienie Rock'talów</b> (badanie FŻ 12218) w rankingu — +0,2% / poziom do bonusów klasy Zbieracz (+25% kopalń i +50% bonusu pełzaczy na wszystkich planetach), × bonus poziomu FŻ i wzmacniacze planety. Liczone dla klasy Zbieracz, gdy badanie jest odblokowane na planecie.</li>
        <li style="margin-bottom: 5px;"><b>Belka</b>: Rozwój (5 przycisków) i Narzędzia (6) mieszczą się w jednym rzędzie — wcześniej Zwrot / Opcje spadały do drugiego rzędu.</li>
        <li style="margin-bottom: 5px;"><b>Belka</b>: przy Celach / FŻ nie świeci się już dodatkowo Stan; Układy podświetlone, gdy ich okienko jest otwarte; podpowiedź pod belką wymienia tylko widoczne przyciski, w tej samej kolejności.</li>
        <li style="margin-bottom: 5px;"><b>🎯 Cele</b>: pusta lista pokazuje podpowiedź „+ CEL” zamiast pustego miejsca.</li>
    </ul>
    <div style="margin-top: 12px; font-size: 11px; color: #8298af; text-align: right;">
        <i>Dobrego lotu! ~ Wujek Kwas</i>
    </div>
</div>
`;

