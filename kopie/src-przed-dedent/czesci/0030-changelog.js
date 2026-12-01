    // ============================================================
    // CHANGELOG — [v54.947] tylko bieżąca wersja (pełna historia zmian jest w repozytorium / PR-ach)
    // ============================================================
    App.Changelog = `
<div style="font-family: Arial, sans-serif; font-size: 13px; color: #cbdcf0; line-height: 1.55;">
    <h3 style="color: #63e0a1; margin-top: 0; border-bottom: 1px solid #1c3450; padding-bottom: 6px; margin-bottom: 10px;">
        Co nowego — v55.114
    </h3>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>✨ Zwrot: kroki wskakują płynnie</b>: kolejka i lista kroków dopisuje wiersze jeden po drugim (z krótkim pojawieniem się) zamiast przerysowywać całą kartę; pozycja przewinięcia i pola wpisywania nie są ruszane.</li>
        <li style="margin-bottom: 5px;"><b>⚡ Zwrot (Amortyzacja) nie blokuje już gry</b>: kolejka kroków liczy się porcjami i pojawia się krok po kroku, zamiast zamrażać kartę na kilkanaście sekund przy otwarciu. Dodatkowo lista rankingu nie jest liczona w zakładkach, które jej nie używają; na telefonie porcje są krótsze, a w karcie w tle liczenie czeka.</li>
        <li style="margin-bottom: 5px;"><b>⚙ Opcje w zakładkach</b>: okno Opcji podzielone na zakładki — Wygląd, Moduły, Narzędzia (układy okien, eksport konta) oraz Dane i pomoc (diagnostyka, aktualizacje, kopia ustawień). Wybrana zakładka jest zapamiętywana.</li>
        <li style="margin-bottom: 5px;"><b>⚙ Układy i Zmiany w Opcjach</b>: przyciski „Układy” i „Zmiany” zniknęły z paska Narzędzia — są w Opcjach, w karcie „Układy okien i zmiany”.</li>
        <li style="margin-bottom: 5px;"><b>🧭 Pulpit „Teraz”</b>: przyciski „Wyślij ekspedycje” i „Zbierz” przeniesione na górę, nad kafelek Floty.</li>
        <li style="margin-bottom: 5px;"><b>🚀 Kafelek „Wyślij ekspedycje”</b>: kliknięcie od razu rusza wysyłkę według zapisanych ustawień (planety, statek, statek bojowy, liczba z planety); zębatka ⚙ na kafelku otwiera okno ustawień (pierwszy raz kafelek otwiera to okno sam).</li>
        <li style="margin-bottom: 5px;"><b>🚀 Okno „Ekspedycje z planet” jako ustawienia</b>: wybierasz planety, statek, statek bojowy i liczbę ekspedycji z planety (1/2/3) z listy; jeden przycisk Start przenosi do floty i wypełnia wysyłkę według tych ustawień (zapamiętywane).</li>
        <li style="margin-bottom: 5px;"><b>🎯 Kolor znaczka celu przy planecie</b>: zielony, gdy planeta ma już surowce na cel albo leci tam wystarczająco dużo (wcześniej lecące były niebieskie); pomarańczowy — nadal brakuje; żółty — wszystko w budowie.</li>
        <li style="margin-bottom: 5px;"><b>🚀 Ekspedycje: planety z lecącą / wracającą ekspedycją znów pomijane</b>: „Start po 1” idzie na pierwszą planetę, która ma statki i z której nic nie leci na ekspedycję (cofnięta zmiana z 55.105). Zostają poprawki: top1 serwera z ułamkiem i komunikat przy blokadzie wysyłki przez grę (np. urlop).</li>
        <li style="margin-bottom: 5px;"><b>🏖 Wysyłka zablokowana przez grę</b>: gdy gra odmawia wysłania floty (np. tryb urlopowy: „W czasie urlopu nie mogą zostać wysłane żadne floty!”), kolejka ekspedycji / dowozu przerywa się z jasnym komunikatem zamiast „cichego” braku wypełnienia. Sloty 0/6 pokazują tylko liczniki — przy urlopie gra i tak nie pozwala wysłać.</li>
        <li style="margin-bottom: 5px;"><b>🚀 Ekspedycje: błędny skład (37 DT zamiast 4214)</b>: serwer podaje punkty top1 z ułamkiem (np. 3291000950522.1), a skrypt czytał tylko liczby całkowite — wychodziło 0 i skład liczony jak dla malutkiego serwera. Poprawione; gdy top1 nadal nie da się ustalić (także z OGLight), skrypt niczego nie wypełnia i pokazuje komunikat.</li>
        <li style="margin-bottom: 5px;"><b>📱 Telefon: tarcza 🎯 nie przeładowuje strony</b>: dotyk znaczka przy planecie przechwytuje całą serię zdarzeń dotyku i myszy (gra przechodziła na planetę już przy puszczeniu palca), a akcja odpala raz.</li>
        <li style="margin-bottom: 5px;"><b>🎯 Tarcza przy planecie otwiera Cele</b>: klik w znaczek 🎯 obok planety otwiera panel, zakładkę Rozwój → Cele (gdy były zamknięte), przewija do celu tej planety i daje mu ramkę.</li>
        <li style="margin-bottom: 5px;"><b>🎯 Cele: klik w cel tylko podświetla</b>: do Floty przenoszą wyłącznie przyciski Wyślij braki / Wyślij całość. Klik w wiersz celu i w pasek dowozu tylko zaznacza planetę; przejście do budynku / badania (gdy surowce są) to osobny przycisk Przejdź do budowy.</li>
        <li style="margin-bottom: 5px;"><b>🎯 Cele: nazwa planety zawsze obok współrzędnych</b>: gdy skrypt nie ma zapisanej nazwy planety, bierze ją z listy planet na stronie (dotyczy nagłówka celu i dowozu).</li>
    </ul>
    <div style="margin-top: 12px; font-size: 11px; color: #8298af; text-align: right;">
        <i>Dobrego lotu! ~ Wujek Kwas</i>
    </div>
</div>
`;

