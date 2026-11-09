    // ============================================================
    // I18N — tłumaczenia i etykiety UI
    // ============================================================
    App.I18N = {
        _d: {
            setFade: '🌑 Auto-opacity panelu (5s)', setHideP: '👁️ Ukryj panel: Imperium Surowce', setHideL: '👁️ Ukryj panel: Bonus F. Życia', setHideLfTooltips: '👁️ Ukryj dymki z opisem F. Życia',
            setHideF: '👁️ Ukryj panel: Floty', setHideC: '👁️ Ukryj zegarek', setCache: '🗑️ Cache zasobów planet',
            sSave: 'Zapisz', sCancel: 'Anuluj', sClear: 'Wyczyść', sCopy: '📋 Kopiuj', sCleared: '✓ Wyczyszczono', sTurnOn: 'Włącz', sBlocked: '✗ Zablokowane', sOn: '✓ Włączone',
            trTitle: '⚖️ Kalkulator Handlu (3:2:1)', trSell: 'Sprzedaję', trBuy: 'Kupuję',
            statsTitle: '📊 Statystyki Imperium', goalMainTitle: '🎯 Ustaw Cel (Auto-Kalkulator)', stratMainTitle: '🧬 Strategie i Buildy Form Życia',
            btnFull: '🔳 FULL', btnMini: '🔲 MINI',
            gcTitle: 'Dodaj Nowy Cel 🎯', gcSearch: '🔍 Szukaj... (np. krazownik)', gcCurrent: 'Obecny Poziom (od):', gcTarget: 'Docelowy Poziom (do):', gcAmount: 'Podaj ilość:',
            gcPlanets: 'Planety (x):', gcPreview: 'Podgląd kosztu', gcSum: 'SUMA', gcAdd: '➕ Dodaj Cel do Listy', gcAdded: '✅ Dodano pomyślnie!',
            gcExists: 'Ten cel jest już na liście! Usuń poprzedni wpis z tym budynkiem/badaniem.', gcExistsTitle: '⚠️ Cel już istnieje',
            gcZero: 'Koszt celu wynosi 0. Sprawdź wartości.', costM: 'Koszt MET 💎', costC: 'Koszt KRY 💎', costD: 'Koszt DEU 💎',
            pProd: '📈 Wydobycie Konta (Planety)', pHour: 'Na godzinę:', pDay: 'Na dobę (24h):', pExp: '+ Ekspedycje/Farma (24h):',
            pLf: '🧬 Formy Życia (Bonus Globalny)', pMiss: 'Brakuje:', pEta: '📅 ETA do celu:', pEtaFail: '⚠️ Zbyt niskie wydobycie!', pEtaDone: '✅ Cel osiągnięty!', pIn: 'za', pDays: 'dni',
            warnPass: '📡 PASYWNY ODCZYT<br>Odwiedź każdą planetę — dane zbierane automatycznie.', warnStale: '⚠️ DANE STARSZE NIŻ 1H<br>Odwiedź planety — skrypt zaktualizuje automatycznie.',
            warnEmpty: '⚠️ BRAK ZESKANOWANYCH FLOT<br>Rozwiń Zdarzenia w grze.',
            gDone: 'Zakończone',
            lfReqMet: 'Wymagania slota spełnione', lfNext: 'Twój kolejny krok', pin: '📌 Przypnij', unpin: '📍 Odepnij', settingsTitle: '⚙️ Ustawienia', coloTitle: '🌍 Kolonizacja', moonTitle: '🌙 Księżyc',
            satCalc: '🛰️ Kalkulator Energii:', sat1: '1 Satelita =', satPlanet: 'Energia Planety:', satBuild: 'Zbuduj:', satPcs: 'szt.'
        },
        t: function(key) { return this._d[key] || key; }
    };

