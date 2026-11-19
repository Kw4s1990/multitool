    // ============================================================
    // CHANGELOG — [v54.947] tylko bieżąca wersja (pełna historia zmian jest w repozytorium / PR-ach)
    // ============================================================
    App.Changelog = `
<div style="font-family: Arial, sans-serif; font-size: 13px; color: #cbdcf0; line-height: 1.55;">
    <h3 style="color: #63e0a1; margin-top: 0; border-bottom: 1px solid #1c3450; padding-bottom: 6px; margin-bottom: 10px;">
        Co nowego — v54.986
    </h3>
    <ul style="padding-left: 18px; margin-top: 6px; margin-bottom: 10px;">
        <li style="margin-bottom: 5px;"><b>🟥 Kwadracik stanu na belce</b> zapala się przy wrogiej flocie w drodze (wcześniej nie reagował na atak).</li><li style="margin-bottom: 5px;"><b>🧹 Porządki</b>: usunięty martwy CSS (stare wiersze lotów, lista planet MT) i nieużywane klucze pamięci (stary tryb panelu, znacznik skanu Wymiany).</li><li style="margin-bottom: 5px;"><b>📦 Magazyny z OGLight</b>: paski liczone na żywo z naszego zapisu stanu i wydobycia (bez zapytań do gry) zamiast z liczb OGL — liczba OGL tylko, gdy nie mamy własnego stanu planety. Odświeżanie co 2 s, jeden odczyt pamięci na całe rysowanie.</li>
    </ul>
    <div style="margin-top: 12px; font-size: 11px; color: #8298af; text-align: right;">
        <i>Dobrego lotu! ~ Wujek Kwas</i>
    </div>
</div>
`;

