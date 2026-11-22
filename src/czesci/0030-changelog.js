    // ============================================================
    // CHANGELOG — [v54.947] tylko bieżąca wersja (pełna historia zmian jest w repozytorium / PR-ach)
    // ============================================================
    App.Changelog = `
<div style="font-family: Arial, sans-serif; font-size: 13px; color: #cbdcf0; line-height: 1.55;">
    <h3 style="color: #63e0a1; margin-top: 0; border-bottom: 1px solid #1c3450; padding-bottom: 6px; margin-bottom: 10px;">
        Co nowego — v55.009
    </h3>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🪙 Zwrot jak OGame Tracker — pakiet zniżek</b>: do kopalni doliczane są poziomy Centrum Badań Minerałów (i Megalitu), do budynków FŻ Rock'tal Megalit, do badań FŻ centrum badań — gdy razem wychodzi taniej niż sam krok. W rankingu widać „+ CBM 0→4”.</li>
        <li style="margin-bottom: 5px;"><b>🪙 Zwrot — własny kurs</b>: pole „Kurs” (np. 3:2:1) w oknie Zwrotu; puste = kurs z modułu Handel.</li>
        <li style="margin-bottom: 5px;"><b>🪙 Zwrot — bonus klasy z Bonusów FŻ</b>: „Zbieracz — Łącznie: 37,4%” odczytywany sam (wcześniej parser go gubił).</li>
        <li style="margin-bottom: 5px;"><b>🎯 Cele — bez dubli</b>: wysłane surowce liczą się jako „w drodze”, dopóki lot nie pojawi się na liście zdarzeń (wcześniej znikały przy pierwszym odczycie listy → „Dowieź” wracał). <b>📦 Wyślij braki</b> czyta przed wysyłką aktualne surowce planety celu i wysyła tylko różnicę; gdy nic nie brakuje — nie wysyła.</li>
        <li style="margin-bottom: 5px;"><b>📋 Lista MT</b>: 👁 Szpieguj (link gry) zamiast nieużywanego 🔔, kolumny dopasowane, wszystko się mieści.</li>
    </ul>
    <div style="margin-top: 12px; font-size: 11px; color: #8298af; text-align: right;">
        <i>Dobrego lotu! ~ Wujek Kwas</i>
    </div>
</div>
`;

