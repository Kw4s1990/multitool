    // ============================================================
    // FEATURES — logika pobierania i przetwarzania danych gry
    //   Sync      — odczyt lotów z DOM
    //   Passive   — odczyt surowców / danych imperialnych
    //   Calendar  — kalendarz eventów
    // ============================================================
        App.Features = {
        Sync: {
            doSync: function() {
                let rows = Array.from(document.querySelectorAll('.eventFleet')).filter(r => !r.classList.contains('ogc-mtrow') && !(r.closest && r.closest('#ogc-evt-mtlist')));   // [55.017] tylko wiersze gry — wiersze 📋 Listy MT (te same klasy) liczyły każdy lot drugi raz (W locie / Imperium / MSU ×2)
                if (rows.length === 0) return;
                let absoluteNow = Math.floor(Date.now() / 1000) + App.State.serverUnixOffset;
                let oldFlights = App.Storage.get('ogame_live_flights_v35', []);
                let flights = [];

                rows.forEach(row => {
                    if (window.getComputedStyle(row).display === 'none') return;
                    let arrival = parseInt(row.getAttribute('data-arrival-time') || 0);
                    if (!arrival) return;

                    let isReturn = row.getAttribute('data-return-flight') === 'true' || row.getAttribute('data-return-flight') === '1';
                    let mT = row.getAttribute('data-mission-type') || '0';
                    let hasRecallButton = !!row.querySelector('.reversal, .icon_reverse, [class*="reversal"], [class*="reverse"]');

                    // [v54.780] themeKey PRZED isOwn — wróg wracający ma data-return-flight="true"
                    //   ale NIE jest naszą flotą; bez themeKey lądował jako isOwn i jego zasoby
                    //   trafiały do "W locie" podwajając stan konta.
                    let themeKey = 'default';
                    if (row.classList.contains('friendly') || row.querySelector('.friendly')) themeKey = 'friendly';
                    else if (row.classList.contains('hostile') || row.querySelector('.hostile')) themeKey = 'hostile';
                    else if (row.classList.contains('neutral') || row.querySelector('.neutral')) themeKey = 'neutral';
                    else if (row.classList.contains('alliance') || row.querySelector('.alliance')) themeKey = 'alliance';

                    // isOwn: tylko nasze floty (friendly/alliance) lub bez klasy (default = własna noga powrotna)
                    let isOwn = (isReturn || hasRecallButton) && (themeKey === 'friendly' || themeKey === 'alliance' || themeKey === 'default');
                    if (!isOwn && String(mT) === '20' && themeKey !== 'hostile') isOwn = true;   // [55.058] misja 20 = flota wracająca z anomalii (gra daje jej klasę „neutral” i nie oznacza jako powrót) — to nasza flota z łupem

                    // [v54.624] Id floty do zawrocenia — klikniecie naszego przycisku odpala
                    //   natywny link OGame a.recallFleet[data-fleet-id] (OGame robi recall + token + potwierdzenie).
                    let recallId = '';
                    if (!isReturn && hasRecallButton) {
                        let _rb = row.querySelector('.recallFleet[data-fleet-id]') || row.querySelector('.reversal[ref]');
                        if (_rb) recallId = _rb.getAttribute('data-fleet-id') || _rb.getAttribute('ref') || '';
                    }

                    // [v54.618] Pokazujemy tez noge "do celu" ekspedycji (wczesniej pomijana,
                    //   bo brak przycisku zawroc). Dedup sparuje obie nogi po origin+dest+statki.
                    let mName = App.Config.missionNames[mT] || 'Inna misja';
                    let imgEl = row.querySelector('.missionFleet img, .icon_movement img, img[src*="mission"]');
                    let iconUrl = imgEl ? imgEl.getAttribute('src') : '';

                    let originText = row.querySelector('.originFleet')?.innerText.trim().replace(/\s+/g, ' ') || '';
                    let originCoordsFull = row.querySelector('.coordsOrigin')?.innerText.trim() || row.querySelector('.originCoords')?.innerText.trim() || '';
                    let destText = row.querySelector('.destFleet')?.innerText.trim().replace(/\s+/g, ' ') || '';

                    let coords = '[?:?:?]', pNameOnly = 'Planeta';
                    if (isReturn) {
                        coords = row.querySelector('.coordsOrigin')?.innerText.trim() || row.querySelector('.originCoords')?.innerText.trim() || '[?:?:?]';
                        pNameOnly = row.querySelector('.originFleet')?.innerText.trim().replace(/\s+/g, ' ') || 'Planeta';
                    } else {
                        coords = row.querySelector('.destCoords')?.innerText.trim() || '[?:?:?]';
                        pNameOnly = row.querySelector('.destFleet')?.innerText.trim().replace(/\s+/g, ' ') || 'Planeta';
                    }

                    let destCoordsFull = row.querySelector('.destCoords')?.innerText.trim() || '';
                    let fleetIdMatch = row.getAttribute('id') ? row.getAttribute('id').match(/\d+/) : null;
                    if (!fleetIdMatch) fleetIdMatch = row.getAttribute('data-fleet-id') ? row.getAttribute('data-fleet-id').match(/\d+/) : null;
                    let flightUid = fleetIdMatch ? (fleetIdMatch[0] + (isReturn ? '_R' : '_O')) : (mT + '_' + arrival + '_' + coords.replace(/\D/g, ''));

                    let fStart = 0;
                    let extFlight = oldFlights.find(f => f.uid === flightUid);
                    if (!extFlight && !fleetIdMatch) extFlight = oldFlights.find(f => f.missionType === mT && f.isReturn === isReturn && f.coordsOnly === coords && Math.abs(f.arrival - arrival) <= 3);
                    if (extFlight && extFlight.startTime > 0) fStart = extFlight.startTime;

                    if (fStart === 0) {
                        try {
                            const _w = (typeof unsafeWindow !== 'undefined' ? unsafeWindow : window);
                            if (fleetIdMatch && _w?.fleetDispatcher?.fleetEvents) {
                                let ev = _w.fleetDispatcher.fleetEvents.find(e => e.id == fleetIdMatch[0]);
                                if (ev?.startTime) fStart = parseInt(ev.startTime);
                            }
                        } catch(e) {}
                    }

                    if (fStart === 0 && !isReturn && hasRecallButton) {
                        let recallBtn = row.querySelector('.recallFleet') || row.querySelector('.reversal a') || row.querySelector('.icon_reverse');
                        let recallTooltip = recallBtn ? (recallBtn.getAttribute('data-tooltip-title') || recallBtn.getAttribute('title') || '') : '';
                        let ttMatch = recallTooltip.match(/(\d{2})\.(\d{2})\.(\d{4}).*?(\d{2}):(\d{2}):(\d{2})/);
                        if (ttMatch) {
                            let tDate = new Date(ttMatch[3], ttMatch[2]-1, ttMatch[1], ttMatch[4], ttMatch[5], ttMatch[6]);
                            fStart = (2 * absoluteNow) - Math.floor(tDate.getTime() / 1000);
                        }
                    }

                    let fM = 0, fC = 0, fD = 0, ttParsed = false, fleetDetails = "";
                    let tt = row.querySelector('.icon_movement span[data-tooltip-title], .icon_movement span[title], .icon_movement_reserve span[data-tooltip-title], .icon_movement_reserve span[title]');

                    if (tt) {
                        let titleContent = tt.getAttribute('data-tooltip-title') || tt.getAttribute('title') || '';
                        if (titleContent) {
                            let txt = document.createElement("textarea");
                            txt.innerHTML = titleContent;
                            let decoded = txt.value.replace(/&nbsp;/g, ' ');

                            let mMatch = decoded.match(/(?:Metal|Méta)[^\d]*([\d\.\,\s]+)/i);
                            let cMatch = decoded.match(/(?:Kryształ|Kryszt|Cryst|Crist)[^\d]*([\d\.\,\s]+)/i);
                            let dMatch = decoded.match(/(?:Deuter)[^\d]*([\d\.\,\s]+)/i);

                            if (mMatch || cMatch || dMatch) {
                                fM = mMatch ? parseInt(mMatch[1].replace(/[^\d]/g, '')) || 0 : 0;
                                fC = cMatch ? parseInt(cMatch[1].replace(/[^\d]/g, '')) || 0 : 0;
                                fD = dMatch ? parseInt(dMatch[1].replace(/[^\d]/g, '')) || 0 : 0;
                                ttParsed = true;
                            }

                            let tempDiv = document.createElement('div');
                            tempDiv.innerHTML = decoded;
                            let detailsArr = [];
                            tempDiv.querySelectorAll('tr').forEach(tr => {
                                let cells = tr.querySelectorAll('td');
                                if (cells.length === 2) {
                                    let name = cells[0].textContent.trim().replace(/:+\s*$/, '');
                                    let valText = cells[1].textContent.trim();
                                    if (name && valText && !name.toLowerCase().includes('metal') && !name.toLowerCase().includes('kryszt') && !name.toLowerCase().includes('deuter') && !name.toLowerCase().includes('pożywien') && !name.toLowerCase().includes('pozywien')) {
                                        detailsArr.push(`${name}: ${valText}`);
                                    }
                                }
                            });
                            if(detailsArr.length > 0) fleetDetails = detailsArr.join('\n');
                        }
                    }

                    if (!ttParsed && extFlight && extFlight.res) {
                        fM = extFlight.res.m || 0;
                        fC = extFlight.res.c || 0;
                        fD = extFlight.res.d || 0;
                    }
                    if (!fleetDetails && extFlight && extFlight.details) fleetDetails = extFlight.details;

                    // [v54.604] Brak blankietowego zerowania zwrotow misji 3/15 — wracajaca
                    //   ekspedycja z lupem (res na nodze powrotnej) ma sie liczyc do "w locie".
                    //   Podwojne liczenie nog rozwiazuje ponizszy dedup (zostaw noge z lupem).

                    // [v54.590] Łączna liczba statków wprost z kolumny .detailsFleet (zawsze obecna,
                    // pewniejsza niż sumowanie z tooltipa). Fallback: suma z fleetDetails.
                    let shipsTotal = 0;
                    let dfEl = row.querySelector('.detailsFleet span') || row.querySelector('.detailsFleet');
                    if (dfEl) shipsTotal = parseInt((dfEl.textContent || '').replace(/[^\d]/g, '')) || 0;
                    if (shipsTotal === 0 && fleetDetails) fleetDetails.split('\n').forEach(line => { let i = line.lastIndexOf(':'); if (i >= 0) shipsTotal += (parseInt(line.slice(i + 1).replace(/[^\d]/g, '')) || 0); });
                    if (shipsTotal === 0 && extFlight && extFlight.shipsTotal) shipsTotal = extFlight.shipsTotal;

                    flights.push({
                        uid: flightUid, startTime: fStart, arrival: arrival, themeKey: themeKey,
                        isReturn: isReturn, isOwn: isOwn, missionType: mT, missionName: mName,
                        iconUrl: iconUrl, origin: originText + ' ' + originCoordsFull,
                        dest: destText + ' ' + destCoordsFull, coordsOnly: coords, oMoon: !!row.querySelector('.originFleet figure.moon, .originFleet .planetIcon.moon'), dMoon: !!row.querySelector('.destFleet figure.moon, .destFleet .planetIcon.moon'),   // [55.023] cel = księżyc
                        destNameOnly: pNameOnly, res: { m: fM, c: fC, d: fD }, details: fleetDetails,
                        shipsTotal: shipsTotal, recallId: recallId,
                        _rawId: fleetIdMatch ? parseInt(fleetIdMatch[0]) : 0,
                        _expKey: (mT === '15' && isReturn) ? ((fleetIdMatch && parseInt(fleetIdMatch[0]) > 0) ? '15R_' + parseInt(fleetIdMatch[0]) : ((destCoordsFull || coords) + '|' + shipsTotal)) : ''   // [55.065] klucz = id zdarzenia (jednoznaczny) — dawny klucz cel+liczba statków zlewał różne ekspedycje z jednej planety
                    });
                });

                // [v54.780] Dedup dwóch nóg tej samej floty — żeby zasoby nie były liczone x2.
                //   Styl OGLight: gdy widać nogę wylotową (id=N), noga powrotna (id=N+1) jest
                //   pomijana — liczymy zasoby WYLOTU. Gdy jest tylko powrót (wylot już dotarł
                //   i zniknął), liczymy powrót normalnie (łup ekspedycji etc.).
                //   Fallback: coordsOnly (gdy IDs nie są N/N+1 — np. brak eventRow-id).
                //   Zastępuje oba stare bloki (origin/dest + baseId), które nie działały
                //   bo origin↔dest są odwrócone dla nogi powrotnej.
                const _resSum = f => (f.res ? (f.res.m || 0) + (f.res.c || 0) + (f.res.d || 0) : 0);
                const _outboundIds = new Set(flights.filter(f => !f.isReturn && f._rawId > 0).map(f => f._rawId));
                let _usedFwd = new Set();
                flights.forEach(R => {
                    if (!R.isReturn) return;
                    // Priorytet: id-based (OGLight style) — jeśli wylot id=N jest w liście,
                    //   pomijamy powrót id=N+1 i liczymy tylko wylot.
                    if (R._rawId > 0 && _outboundIds.has(R._rawId - 1)) {
                        R._dupLeg = true;
                        return;
                    }
                    // Fallback: coordsOnly — obie nogi wskazują ten sam "daleki koniec" trasy
                    //   (destCoords wylotu = coordsOrigin powrotu).
                    let O = flights.find(f => !f.isReturn && !_usedFwd.has(f)
                        && f.missionType === R.missionType
                        && f.coordsOnly === R.coordsOnly
                        && (f.shipsTotal || 0) === (R.shipsTotal || 0));
                    if (!O) return;
                    _usedFwd.add(O);
                    if (_resSum(R) >= _resSum(O)) O._dupLeg = true;
                    else R._dupLeg = true;
                });

                // [v54.677] Licznik ekspedycji „dziś" — zapasowe źródło: własne nogi wylotowe misji 15
                //   (każdą wysyłkę raz, klucz origin+arrival). Pewne źródło to raporty z zakładki Wiadomości.
                try {
                    let ec = App.Features.Passive._expeLoad();
                    flights.forEach(f => {
                        if (f.isOwn && !f.isReturn && f.missionType === '15') {
                            let k = (f.origin || '') + '|' + (f.arrival || f.uid || '');
                            if (!ec.legKeys[k]) ec.legKeys[k] = 1;
                        }
                    });
                    App.Storage.set('ogc_expe_count', ec);
                    App.Features.Passive._expeUpdateBadge(ec);
                } catch (eEC) {}

                // [v54.651] Wykrywanie opóźnień/przyspieszeń ekspedycji metodą WŁASNEGO ID + czasu bazowego.
                //   Dla każdego powrotu ekspedycji budujemy stabilny klucz (_expKey = coords celu + liczba
                //   statków), NIEZALEŻNY od czasu dolotu. Przy pierwszym ujrzeniu zapisujemy jego dolot jako
                //   "bazę" (czas planowy). Jeśli przy kolejnym renderze TEN SAM klucz ma dolot późniejszy o
                //   > próg => LATE (czarna dziura wydłużyła powrót), wcześniejszy => FAST. Bazy trzymamy w
                //   storage, więc przeżywają reload; klucze niewidziane > 12h czyścimy. Gdy dolot odbiega od
                //   bazy o > okno (1h) => to nowy cykl ekspedycji => baza zerowana.
                //   Fallback (gdy bazy jeszcze nie ma — strona otwarta już po opóźnieniu): mediana fali.
                (function detectExpeditionAnomalies() {
                    if (!App.State.expBaselines) App.State.expBaselines = App.Storage.get('ogame_exp_baselines_v1', {}) || {};
                    let store = App.State.expBaselines;
                    const THR = 30;      // s odchylenia względem bazy => flaga
                    const WINDOW = 3600; // s — poza tym oknem traktujemy jako nowy cykl ekspedycji
                    let exps = flights.filter(f => f.missionType === '15' && f.isReturn && !f._dupLeg && f.arrival > 0);
                    let fresh = [];
                    exps.forEach(f => {
                        let key = f._expKey || ('15R_' + f.arrival);
                        let rec = store[key];
                        if (!rec || Math.abs(f.arrival - rec.base) > WINDOW) {
                            store[key] = { base: f.arrival, seen: absoluteNow };
                            fresh.push(f); // brak historii — kandydat do fallbacku falowego
                        } else {
                            rec.seen = absoluteNow;
                            let dev = f.arrival - rec.base;
                            if (dev > THR) {
                                f._delay = true; f._delaySec = Math.round(dev); f._delayType = 'late';
                                // [v54.854] Powiadomienie systemowe — tylko anomalia potwierdzona względem BAZY (nie fallback falowy),
                                //   najwyżej raz na 10 min dla tej samej ekspedycji; znacznik trzymany w bazie, więc przeżywa reload.
                                if (App.Storage.getBool('ogc_notif_exp_anomaly', true) && (!rec.notified || absoluteNow - rec.notified >= 600)) {
                                    rec.notified = absoluteNow;
                                    const mm = Math.floor(dev / 60), ss = Math.round(dev % 60);
                                    App.UI.notify('OGame — opóźniona ekspedycja', 'Powrót do ' + (f.coordsOnly || '?') + ' później o ' + (mm > 0 ? mm + ' min ' : '') + ss + ' s niż czas bazowy (możliwa czarna dziura).', 'ogc-exp-' + key);
                                }
                            }
                            else if (dev < -THR) { f._delay = true; f._delaySec = Math.round(-dev); f._delayType = 'early'; }
                        }
                    });

                    // Fallback dla świeżych (jeszcze bez bazy) — outlier względem mediany fali (mediana+MAD).
                    if (fresh.length >= 3) {
                        fresh.sort((a, b) => a.arrival - b.arrival);
                        const GAP = 300;
                        let waves = [], cur = [fresh[0]];
                        for (let i = 1; i < fresh.length; i++) {
                            if (fresh[i].arrival - fresh[i - 1].arrival > GAP) { waves.push(cur); cur = []; }
                            cur.push(fresh[i]);
                        }
                        waves.push(cur);
                        let main = waves.reduce((a, b) => (b.length > a.length ? b : a), waves[0]);
                        if (main.length >= 3) {
                            let arr = main.map(f => f.arrival).sort((a, b) => a - b);
                            let med = arr[Math.floor(arr.length / 2)];
                            let devs = arr.map(a => Math.abs(a - med)).sort((a, b) => a - b);
                            let mad = devs[Math.floor(devs.length / 2)];
                            let thr = Math.max(60, mad * 4);
                            main.forEach(f => {
                                if (f._delay) return;
                                let d = f.arrival - med;
                                if (d > thr) { f._delay = true; f._delaySec = Math.round(d); f._delayType = 'late'; }
                                else if (d < -thr) { f._delay = true; f._delaySec = Math.round(-d); f._delayType = 'early'; }
                            });
                        }
                    }

                    // Czyszczenie nieaktualnych baz (niewidziane > 12h).
                    Object.keys(store).forEach(k => { if (store[k].seen && store[k].seen < absoluteNow - 43200) delete store[k]; });
                    App.Storage.set('ogame_exp_baselines_v1', store);
                })();

                // [v54.706] Faza C: dokładna kotwica „następnej pełnej fali" z listy ruchu floty.
                //   Bierzemy powroty ekspedycji (mT=15, isReturn) w PRZYSZŁOŚCI, klastrujemy po dolocie
                //   (przerwa > 5 min = nowa fala) i zapisujemy NAJBLIŻSZĄ falę: jej maks. dolot = moment,
                //   w którym cały zestaw slotów jest w domu → wtedy można wysłać kolejną pełną falę.
                try {
                    let rets = flights.filter(f => f.missionType === '15' && f.isReturn && !f._dupLeg && f.arrival > absoluteNow)
                        .map(f => f.arrival).sort((a, b) => a - b);
                    if (rets.length) {
                        let cluster = [rets[0]];
                        for (let i = 1; i < rets.length; i++) {
                            if (rets[i] - cluster[cluster.length - 1] > 300) break; // tylko najbliższa fala
                            cluster.push(rets[i]);
                        }
                        App.Storage.set('ogc_expe_next_return', {
                            ts: cluster[cluster.length - 1], // sekundy serwera; pełny zestaw w domu
                            count: cluster.length,
                            savedAt: Math.floor(Date.now() / 1000)
                        });
                    }
                } catch (_) {}

                try { if (App.GoalPlus && App.GoalPlus.recordDurations) App.GoalPlus.recordDurations(flights); } catch (_) { /* przypominajka zwózki — dodatek */ }   // [55.028]
                App.Storage.set('ogame_live_flights_v35', flights);
                App.Storage.setRaw('ogc_flights_sync_ts', String(Date.now()));   // [v54.908] kiedy ostatnio przeczytano listę zdarzeń (Cele: „wysłane przed chwilą”)
                App.Core.engine(true);
            }
        },
        Passive: {
            readFromOGLight: function() {
                const _w = (typeof unsafeWindow !== 'undefined' ? unsafeWindow : window);
                const ogl = _w?.ogl;
                if (!ogl?.db?.myPlanets || !ogl?.account?.planets) {
                    // [v55.115] OGLight jest, ale ma inną strukturę (zmiana wersji dodatku) → jeden wpis diagnostyczny na sesję, odczyt pomijamy
                    if (ogl && !App.Features.Passive._oglShapeWarned) { App.Features.Passive._oglShapeWarned = true; try { App.Logger.warn('readFromOGLight: nieoczekiwana struktura window.ogl (brak db.myPlanets / account.planets) — pomijam odczyt', { db: !!ogl.db, myPlanets: !!ogl.db?.myPlanets, account: !!ogl.account, planets: !!ogl.account?.planets }); } catch (_) {} }
                    return false;
                }
                const stored = App.Storage.get('ogc_planet_resources', {});
                let count = 0;
                // [55.023] lastRefresh bywa Date, liczbą albo napisem (JSON) — getTime?.() dawał 0 i strażnik „starszy stan” nie działał
                const _oglToMs = v => v instanceof Date ? (v.getTime() || 0) : (+v || Date.parse(v) || 0);

                ogl.account.planets.forEach(planet => {
                    if (!planet.coords) return;
                    let isMoon = planet.isMoon || planet.type === 3 || planet.type === 'moon';
                    // [v54.55] OGLight moze zwracac coords z lub bez nawiasow
                    let rawCoords = String(planet.coords).replace(/^\[|\]$/g, '');
                    let key = isMoon ? `[${rawCoords}]m` : `[${rawCoords}]`;
                    const pData = ogl.db.myPlanets[planet.id];
                    if (pData && (pData.metal !== undefined || pData.crystal !== undefined || pData.deut !== undefined)) {
                        let prev = stored[key] || {};
                        const oTs = _oglToMs(pData.lastRefresh), older =!!(oTs && prev.ts && prev.ts > oTs + 1000);   // [55.018] starszy stan z OGLight nie nadpisuje nowszego odczytu MT (np. „Wyślij braki”)
                        // [v54.874] FIX: zachowaj pozostałe pola (bld: roboty/nanity/laboratorium, lfb, temp, nazwa…) — wcześniej odczyt z OGLight je kasował
                        if (!older) stored[key] = Object.assign({}, prev, {
                            m: Math.floor(pData.metal || 0), c: Math.floor(pData.crystal || 0), d: Math.floor(pData.deut || 0),
                            prodM: prev.prodM || 0, prodC: prev.prodC || 0, prodD: prev.prodD || 0,
                            ts: oTs || prev.ts || 0, isMoon: isMoon   // [55.023] nieznany wiek danych OGLight → zostaw poprzedni ts (nie stempluj jako świeże)
                        });
                        count++;
                    }
                    if (!isMoon && planet.moonID && planet.moonID > -1) {
                        const moonData = ogl.db.myPlanets[planet.moonID];
                        if (moonData && (moonData.metal !== undefined || moonData.crystal !== undefined || moonData.deut !== undefined)) {
                            let mKey = `[${rawCoords}]m`;   // [v54.871] bez podwójnych nawiasów „[[1:2:3]]m” (drugi wpis tego samego księżyca)
                            let prevMoon = stored[mKey] || {};
                            const omTs = _oglToMs(moonData.lastRefresh); if (omTs && prevMoon.ts && prevMoon.ts > omTs + 1000) return;   // [55.018] j.w.
                            stored[mKey] = Object.assign({}, prevMoon, {   // [v54.874] bez kasowania pozostałych pól
                                m: Math.floor(moonData.metal || 0), c: Math.floor(moonData.crystal || 0), d: Math.floor(moonData.deut || 0),
                                prodM: prevMoon.prodM || 0, prodC: prevMoon.prodC || 0, prodD: prevMoon.prodD || 0,
                                ts: omTs || prevMoon.ts || 0, isMoon: true   // [55.023] j.w.
                            });
                        }
                    }
                });

                let prodM = 0, prodC = 0, prodD = 0;
                try {
                    prodM = Math.floor((_w?.resourcesBar?.resources?.metal?.production || 0) * 3600);
                    prodC = Math.floor((_w?.resourcesBar?.resources?.crystal?.production || 0) * 3600);
                    prodD = Math.floor((_w?.resourcesBar?.resources?.deuterium?.production || 0) * 3600);
                } catch(e) {}
                // [v54.855] Zapas: dymek kafelka surowca w pasku gry („…produkcja: +N" na godzinę), gdy resourcesBar nie podaje produkcji.
                if (prodM <= 0) prodM = App.Utils.tooltipProd('metal_box');
                if (prodC <= 0) prodC = App.Utils.tooltipProd('crystal_box');
                if (prodD <= 0) prodD = App.Utils.tooltipProd('deuterium_box');

                let coordEl = document.querySelector('.smallplanet.hightlightPlanet .planet-koords') || document.querySelector('.smallplanet.hightlightMoon .planet-koords') || document.querySelector('.planetlink.active .planet-koords') || document.querySelector('#selectedPlanet .planet-koords') || document.querySelector('.planetlink.selected .planet-koords');
                if (coordEl) {
                    let coords = coordEl.textContent.trim().replace(/\s+/g, '');
                    let isMoon = false;
                    let metaType = document.querySelector('meta[name="ogame-planet-type"]');
                    if (metaType && metaType.getAttribute('content') === 'moon') isMoon = true;
                    else if (document.querySelector('.smallplanet.hightlightMoon')) isMoon = true;
                    let storageKey = isMoon ? coords + 'm' : coords;
                    if (stored[storageKey]) {
                        stored[storageKey].prodM = prodM > 0 ? prodM : (stored[storageKey].prodM || 0);
                        stored[storageKey].prodC = prodC > 0 ? prodC : (stored[storageKey].prodC || 0);
                        stored[storageKey].prodD = prodD > 0 ? prodD : (stored[storageKey].prodD || 0);
                    }
                }
                if (!count) return false;
                App.Storage.set('ogc_planet_resources', stored);
                App.Features.Passive.rebuildEmpireTotals(stored);
                return count;
            },
            // [v54.821] Mapowanie współrzędne → ID planety, do budowy linków bezpośrednio na planetę
            //   (np. z kafelka "W budowie"). Pasek boczny (#myPlanets) jest widoczny na KAŻDEJ stronie gry,
            //   więc to w pełni pasywne — czyta się samo przy zwykłym przeglądaniu, bez żadnej dedykowanej wizyty.
            //   Struktura potwierdzona na realnym zrzucie: <div class="smallplanet" id="planet-33763019">
            //   ...<span class="planet-koords">[3:214:15]</span>.
            // [v54.914] Zapisy skryptu trzymane POD WSPÓŁRZĘDNYMI Twoich planet (klucze „[g:s:p]” / „[g:s:p]m”, na wierzchu albo o jeden poziom niżej,
            //   np. ogc_amort_lft.byPlanet). Za „zapis o Twoich planetach” uznajemy tylko taki, w którym choć jeden klucz to Twoja OBECNA planeta
            //   (żeby nie ruszać zapisów o cudzych planetach). Cele i „W budowie” — osobno (współrzędne w polach, nie w kluczach).
            _CO_RX: /^\[\d+:\d+:\d+\]m?$/,
            _coordStores: function(ownSet) {
                const out = [], SKIP = { ogc_planet_ids: 1, ogc_goals: 1, ogc_in_production_v1: 1 };
                for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k || k.indexOf('ogc_') !== 0 || SKIP[k]) continue;
                    let o; try { const raw = localStorage.getItem(k); if (!raw || raw.charAt(0) !== '{') continue; o = JSON.parse(raw); } catch (_) { continue; } if (!o || typeof o !== 'object') continue;
                    const holders = []; const look = (h, path) => { const ks = Object.keys(h); if (ks.some(x => this._CO_RX.test(x)) && ks.some(x => ownSet[x.replace(/m$/, '')])) holders.push(path); };
                    look(o, null); Object.keys(o).forEach(sub => { const v = o[sub]; if (v && typeof v === 'object' && !Array.isArray(v) && !this._CO_RX.test(sub)) look(v, sub); });
                    if (holders.length) out.push({ key: k, obj: o, holders: holders }); }
                return out;
            },
            // Planeta przeniesiona (to samo id, nowe współrzędne): dane przechodzą pod nowe współrzędne — w każdym zapisie o Twoich planetach, w celach i „W budowie”; także jej księżyc (+'m').
            migratePlanet: function(oldC, newC) {
                if (!oldC || !newC || oldC === newC) return;
                const own = {}; own[oldC] = 1; own[newC] = 1; Object.keys(App.Storage.get('ogc_planet_ids', {}) || {}).forEach(k => { own[k.replace(/m$/, '')] = 1; });
                this._coordStores(own).forEach(st => { let ch = false; st.holders.forEach(path => { const h = path ? st.obj[path] : st.obj;
                    [oldC, oldC + 'm'].forEach(k => { if (h[k] !== undefined) { h[k === oldC ? newC : newC + 'm'] = h[k]; delete h[k]; ch = true; } }); });
                    if (ch) App.Storage.set(st.key, st.obj); });
                const goals = App.Storage.get('ogc_goals', []); if (Array.isArray(goals)) { let ch = false; const fx = v => v === oldC ? newC : v === oldC + 'm' ? newC + 'm' : v;
                    goals.forEach(g => { if (!g) return; if (g.planet && fx(g.planet) !== g.planet) { g.planet = fx(g.planet); ch = true; } if (g.roi && g.roi.p && fx(g.roi.p) !== g.roi.p) { g.roi.p = fx(g.roi.p); ch = true; } if (g.tile && g.tile.p && fx(g.tile.p) !== g.tile.p) { g.tile.p = fx(g.tile.p); ch = true; } });
                    if (ch) App.Storage.set('ogc_goals', goals); }
                const ip = App.Storage.get(this.IN_PROD_KEY, null); if (ip && ip.items) { let ch = false; Object.keys(ip.items).forEach(k => { const it = ip.items[k]; if (it && (it.coords === oldC || it.coords === oldC + 'm')) { it.coords = it.coords === oldC ? newC : newC + 'm'; ch = true; } }); if (ch) App.Storage.set(this.IN_PROD_KEY, ip); }
                App.Logger.info('Planeta przeniesiona: ' + oldC + ' → ' + newC + ' — dane przepisane');
            },
            // Dane współrzędnych, których już nie masz (relokacja sprzed tej wersji, porzucenie) — usuwane ze wszystkich zapisów o Twoich planetach.
            //   Woła się samo po odczycie listy planet (najwyżej raz na 10 min) i przy „⟳ odśwież”.
            prunePlanets: function() {
                const ids = App.Storage.get('ogc_planet_ids', {}) || {}, own = {}; Object.keys(ids).forEach(k => { own[k.replace(/m$/, '')] = 1; }); if (!Object.keys(own).length) return 0; let n = 0;
                this._coordStores(own).forEach(st => { let ch = false; st.holders.forEach(path => { const h = path ? st.obj[path] : st.obj;
                    Object.keys(h).forEach(k => { if (this._CO_RX.test(k) && !own[k.replace(/m$/, '')]) { delete h[k]; ch = true; n++; } }); });
                    if (ch) App.Storage.set(st.key, st.obj); });
                const ip = App.Storage.get(this.IN_PROD_KEY, null); if (ip && ip.items) { let ch = false; Object.keys(ip.items).forEach(k => { const it = ip.items[k]; if (it && it.coords && this._CO_RX.test(it.coords) && !own[it.coords.replace(/m$/, '')]) { delete ip.items[k]; ch = true; n++; } }); if (ch) App.Storage.set(this.IN_PROD_KEY, ip); }
                if (n) { App.Logger.info('Usunięto dane ' + n + ' starych pozycji planet'); try { this.rebuildEmpireTotals(); } catch (_) { /* sumy */ } }
                return n;
            },
            readPlanetIdMap: function() {
                try {
                    let nodes = document.querySelectorAll('.smallplanet[id^="planet-"], .smallplanet[id^="moon-"]');
                    if (!nodes.length) return false;
                    let map = App.Storage.get('ogc_planet_ids', {}) || {};
                    let changed = false, seen = {};
                    const byId = {}; Object.keys(map).forEach(k => { byId[map[k] + (/m$/.test(k) ? 'm' : '')] = k; });   // [v54.914] id → stare współrzędne (przenosiny planet)
                    nodes.forEach(el => {
                        let idAttr = el.id || '';
                        let isMoon = idAttr.startsWith('moon-');
                        let planetId = idAttr.replace(/^(planet|moon)-/, '');
                        if (!planetId) return;
                        let koordEl = el.querySelector('.planet-koords');
                        let coords = koordEl ? koordEl.textContent.replace(/\s+/g, '').trim() : '';
                        if (!/^\[\d+:\d+:\d+\]$/.test(coords)) return;
                        if (isMoon) coords += 'm'; // spójne z konwencją coords+'m' używaną gdzie indziej w skrypcie
                        const was = byId[planetId + (isMoon ? 'm' : '')]; if (!isMoon && was && was !== coords) { try { App.Features.Passive.migratePlanet(was, coords); } catch (eMg) { App.Logger.error('migratePlanet', eMg); } }
                        if (map[coords] !== planetId) { map[coords] = planetId; changed = true; }
                        seen[coords] = 1;
                    });
                    // [v54.864] Pasek planet to PEŁNA lista Twoich planet — usuń stare współrzędne (porzucone / przeniesione planety),
                    //   inaczej np. Zwrot liczył „brak rozkładu dla 10 planet”, których już nie masz. Księżyc znika razem ze swoją planetą
                    //   (pasek nie zawsze ma osobne węzły księżyców, więc księżyc istniejącej planety zostaje).
                    //   [55.065] kasujemy dopiero, gdy DWA kolejne odczyty paska zgadzają się co do listy „zniknęłych” — częściowo wczytany pasek nie kasuje już danych żywych planet
                    let skipPrune = false;
                    if (Object.keys(seen).some(k => !/m$/.test(k))) { const gone = Object.keys(map).filter(k => !seen[k.replace(/m$/, '')]).sort(), sg = gone.join('|');
                        if (gone.length && App.State._goneSig !== sg) { App.State._goneSig = sg; skipPrune = true; }
                        else { App.State._goneSig = ''; gone.forEach(k => { delete map[k]; changed = true; }); } }
                    if (changed) App.Storage.set('ogc_planet_ids', map);
                    try { const last = parseInt(App.Storage.getRaw('ogc_prune_ts', '0'), 10) || 0; if (!skipPrune && (changed || Date.now() - last > 600000)) { App.Storage.setRaw('ogc_prune_ts', String(Date.now())); this.prunePlanets(); } } catch (ePr) { App.Logger.error('prunePlanets', ePr); }   // [v54.914]
                    return changed;
                } catch (e) { App.Logger.error('readPlanetIdMap', e); return false; }
            },
            readCurrentPlanetResources: function() {
                const _w = (typeof unsafeWindow !== 'undefined' ? unsafeWindow : window);
                let parseRes = (id) => {
                    try {
                        const keyMap = { 'resources_metal':'metal', 'resources_crystal':'crystal', 'resources_deuterium':'deuterium' };
                        const amount = _w?.resourcesBar?.resources?.[keyMap[id]]?.amount;
                        if (amount !== undefined) return Math.floor(amount);
                    } catch(e) {}
                    let el = document.getElementById(id);
                    if (!el) return 0;
                    let raw = el.getAttribute('data-real-value') || el.getAttribute('data-value');
                    if (raw !== null && raw !== '') return parseInt(raw) || 0;
                    return parseInt(el.innerText.replace(/[\s\u00a0]/g,'').replace(/\./g,'').replace(/,\d*$/,'')) || 0;
                };
                let m = parseRes('resources_metal'), c = parseRes('resources_crystal'), d = parseRes('resources_deuterium');
                if (m === 0 && c === 0 && d === 0) return false;

                let prodM = 0, prodC = 0, prodD = 0;
                try {
                    prodM = Math.floor((_w?.resourcesBar?.resources?.metal?.production || 0) * 3600);
                    prodC = Math.floor((_w?.resourcesBar?.resources?.crystal?.production || 0) * 3600);
                    prodD = Math.floor((_w?.resourcesBar?.resources?.deuterium?.production || 0) * 3600);
                } catch(e) {}
                // [v54.855] Zapas: dymek kafelka surowca w pasku gry („…produkcja: +N" na godzinę), gdy resourcesBar nie podaje produkcji.
                if (prodM <= 0) prodM = App.Utils.tooltipProd('metal_box');
                if (prodC <= 0) prodC = App.Utils.tooltipProd('crystal_box');
                if (prodD <= 0) prodD = App.Utils.tooltipProd('deuterium_box');

                let isMoon = false;
                let metaType = document.querySelector('meta[name="ogame-planet-type"]');
                if (metaType && metaType.getAttribute('content') === 'moon') isMoon = true;
                else if (document.querySelector('.smallplanet.hightlightMoon')) isMoon = true;

                let coordEl = document.querySelector('.smallplanet.hightlightPlanet .planet-koords') || document.querySelector('.smallplanet.hightlightMoon .planet-koords') || document.querySelector('.planetlink.active .planet-koords') || document.querySelector('#selectedPlanet .planet-koords') || document.querySelector('.planetlink.selected .planet-koords');
                if (!coordEl) return false;

                let coords = coordEl.textContent.trim().replace(/\s+/g, '');
                if (!coords.match(/\[\d+:\d+:\d+\]/)) return false;
                let storageKey = isMoon ? coords + 'm' : coords;

                let stored = App.Storage.get('ogc_planet_resources', {});
                let prev = stored[storageKey] || {};
                // [v54.946] Uzupełniamy zapis planety, a nie zastępujemy — wcześniej wejście na planetę gubiło poziomy budynków (magazyny),
                //   pojemność, nazwę, temperaturę, obronę i FŻ z Imperium (paski magazynów znikały, Cele / Zwrot traciły poziomy).
                stored[storageKey] = Object.assign({}, prev, {
                    m, c, d,
                    prodM: prodM > 0 ? prodM : (prev.prodM || 0), prodC: prodC > 0 ? prodC : (prev.prodC || 0), prodD: prodD > 0 ? prodD : (prev.prodD || 0),
                    ts: Date.now(), isMoon: isMoon
                });
                App.Storage.set('ogc_planet_resources', stored);
                App.Features.Passive.rebuildEmpireTotals(stored);
                return true;
            },
            rebuildEmpireTotals: function(stored) {
                if (!stored) stored = App.Storage.get('ogc_planet_resources', {});
                let totalM = 0, totalC = 0, totalD = 0, latestTs = 0;
                let totalProdM = 0, totalProdC = 0, totalProdD = 0;
                // [v54.871] FIX „MSU konta ×2”: liczymy tylko planety (i ich księżyce) z AKTUALNEJ listy planet gry.
                //   Wcześniej sumowane było wszystko, co kiedykolwiek trafiło do magazynu — porzucone / przeniesione planety
                //   zostawały w sumie na zawsze. Bez listy planet (pierwsze uruchomienie) liczymy jak dawniej.
                const ids = App.Storage.get('ogc_planet_ids', {}) || {}, known = Object.keys(ids).some(k => !/m$/.test(k));
                let nP = 0, nM = 0, skipped = 0;
                for (let k in stored) {
                    if (!stored[k]) continue;
                    if (known && !ids[String(k).replace(/m$/, '')]) { skipped++; continue; }
                    if (/m$/.test(k)) nM++; else nP++;
                    totalM += stored[k].m || 0; totalC += stored[k].c || 0; totalD += stored[k].d || 0;
                    totalProdM += stored[k].prodM || 0; totalProdC += stored[k].prodC || 0; totalProdD += stored[k].prodD || 0;
                    if ((stored[k].ts || 0) > latestTs) latestTs = stored[k].ts;
                }
                if (latestTs === 0) return;
                App.Storage.set('ogc_empire_split', {
                    planets: { m: totalM, c: totalC, d: totalD, prodM: totalProdM, prodC: totalProdC, prodD: totalProdD },
                    moons:   { m: 0,      c: 0,      d: 0      },
                    ts: latestTs, nP: nP, nM: nM, skipped: skipped
                });
            },
            // [v54.6] Surowce w locie — sumuje res z wlasnych flot (isOwn).
            //   res lotow powrotnych jest juz zerowany gdy istnieje pasujacy lot "tam",
            //   wiec brak podwojnego liczenia. Uzywane do realnej sumy imperium.
            sumFlightResources: function() {
                let flights = App.Storage.get('ogame_live_flights_v35', []);
                let m = 0, c = 0, d = 0;
                const nowSrv = Date.now() / 1000 + (App.State.serverUnixOffset || 0);   // [55.023] loty już wylądowane (trzymane do 300 s) nie są „w locie”
                if (Array.isArray(flights)) {
                    flights.forEach(f => {
                        if (!f || !f.isOwn || f._dupLeg || !(f.arrival > nowSrv)) return;
                        let r = f.res || {};
                        m += r.m || 0; c += r.c || 0; d += r.d || 0;
                    });
                }
                return { m, c, d };
            },
            // [v54.675] Flota w locie rozbita na typy — z ogame_live_flights_v35 (details "Nazwa: ilość").
            //   Mapujemy nazwy na ID przez App.Config.costs[id].name. Tylko własne loty, bez duplikatów nóg.
            _shipNameMap: null,
            fleetInFlightShips: function() {
                let out = {};
                try {
                    let flights = App.Storage.get('ogame_live_flights_v35', []);
                    if (!Array.isArray(flights) || !flights.length) return out;
                    if (!App.Features.Passive._shipNameMap) {
                        let map = {};
                        ['202', '203', '204', '205', '206', '207', '215', '211', '213', '214', '218', '219', '208', '209', '210'].forEach(id => {
                            let c = App.Config.costs[id];
                            if (c && c.name) map[c.name.trim().toLowerCase()] = id;
                        });
                        App.Features.Passive._shipNameMap = map;
                    }
                    let nm = App.Features.Passive._shipNameMap;
                    flights.forEach(f => {
                        if (!f || !f.isOwn || f._dupLeg || !f.details) return;
                        String(f.details).split('\n').forEach(line => {
                            let i = line.lastIndexOf(':');
                            if (i < 0) return;
                            let name = line.slice(0, i).trim().toLowerCase();
                            let cnt = parseInt(line.slice(i + 1).replace(/[^\d]/g, '')) || 0;
                            let id = nm[name];
                            if (id && cnt > 0) out[id] = (out[id] || 0) + cnt;
                        });
                    });
                } catch (e) {}
                return out;
            },
            // Łączna flota = stacjonarna (ogc_fleet, z ⟳) + w locie (loty). Bez podwójnego liczenia
            //   (statki w locie nie są na planecie, więc nie ma ich w snapshocie imperium).
            fleetTotalShips: function() {
                let st = (App.Storage.get('ogc_fleet', { ships: {} }).ships) || {};
                let fl = App.Features.Passive.fleetInFlightShips();
                let out = {};
                Object.keys(st).forEach(id => out[id] = (out[id] || 0) + (st[id] || 0));
                Object.keys(fl).forEach(id => out[id] = (out[id] || 0) + (fl[id] || 0));
                return out;
            },
            // [v54.825] Pasywny odczyt stacjonującej floty (planeta LUB księżyc) ze strony Flota → Wysyłka.
            //   Endpoint JSON (component=empire, ajax=1) zwracający statki jest martwy od 13.0.0-r12 (HTTP 405,
            //   patrz fetchEmpireResources) i nie ma dla niego zamiennika w DOM Imperium — Imperium w ogóle nie
            //   pokazuje liczby statków. Strona Wysyłki floty natomiast osadza gotową, już sparsowaną tablicę
            //   JS `var shipsOnPlanet = [{"id":202,"number":0}, ...]` oraz `var currentPlanet = {galaxy,system,
            //   position,type,name}` wprost w inline <script> — dokładnie to, co widać na aktualnej planecie/
            //   księżycu (type: 1=planeta, 3=księżyc). Zbieramy to PER PLANETA (ogc_fleet_by_planet) i sumujemy
            //   do ogc_fleet (ten sam klucz, którego już używają fleetTotalShips()/„Sklep złomu" — nic więcej
            //   nie trzeba tam zmieniać, zaczną działać automatycznie).
            readFleetOnPlanet: function() {
                try {
                    if (!/component=fleetdispatch/i.test(window.location.href)) return false;
                    let scripts = document.querySelectorAll('script:not([src])');
                    let shipsRaw = null, planetRaw = null;
                    for (let i = 0; i < scripts.length; i++) {
                        let t = scripts[i].textContent;
                        if (!shipsRaw) { let m = t.match(/var\s+shipsOnPlanet\s*=\s*(\[[^\]]*\])\s*;/); if (m) shipsRaw = m[1]; }
                        if (!planetRaw) { let m = t.match(/var\s+currentPlanet\s*=\s*(\{[^}]*\})\s*[;,]/); if (m) planetRaw = m[1]; }
                        if (shipsRaw && planetRaw) break;
                    }
                    if (!shipsRaw || !planetRaw) return false;
                    let shipsArr = JSON.parse(shipsRaw);
                    let planet = JSON.parse(planetRaw);
                    if (!planet || !planet.galaxy || !planet.system) return false;
                    let coords = '[' + planet.galaxy + ':' + planet.system + ':' + planet.position + ']' + (planet.type === 3 ? 'm' : '');
                    let shipMap = {};
                    shipsArr.forEach(s => { if (s && s.number > 0) shipMap[String(s.id)] = s.number; });
                    let byPlanet = App.Storage.get('ogc_fleet_by_planet', {});
                    let changed = JSON.stringify(byPlanet[coords] || {}) !== JSON.stringify(shipMap);
                    if (changed) {
                        byPlanet[coords] = shipMap;
                        App.Storage.set('ogc_fleet_by_planet', byPlanet);
                        let total = {};
                        Object.keys(byPlanet).forEach(c => {
                            let m = byPlanet[c];
                            Object.keys(m).forEach(sid => { total[sid] = (total[sid] || 0) + m[sid]; });
                        });
                        App.Storage.set('ogc_fleet', { ships: total, ts: Date.now() });
                    }
                    return changed;
                } catch (e) { App.Logger.error('readFleetOnPlanet', e); return false; }
            },
            // [v54.845] Dopalacze (buffs) z eksportu konta: ten sam item bywa na KAŻDEJ planecie/księżycu (34×) — dedup po itemUuid.
            //   Zostają tylko CZASOWE (z datą końca); stałe (np. „Pola Planety") są pomijane, tylko liczone.
            _extractBuffs: function(acc) {
                const objs = Object.values((acc && acc.planets) || {}).concat(Object.values((acc && acc.moons) || {}));
                const map = {}; let permanent = 0;
                objs.forEach(o => (o.buffs || []).forEach(b => {
                    if (!b || !b.itemUuid) return;
                    const end = b.effectEnd || b.buffEnd;
                    if (!end) { permanent++; return; }
                    const m = map[b.itemUuid] || (map[b.itemUuid] = { uuid: b.itemUuid, name: String(b.name || '').replace(/\s*\(#amount#%\)/g, '').replace(/\s+/g, ' ').trim(), rarity: b.rarity || '', end: +end, n: 0 });
                    m.n++;
                }));
                return { objects: objs.length, permanent: permanent, items: Object.values(map).sort((a, b) => a.end - b.end) };
            },
            _fmtRemain: function(ms) {
                const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
                if (d >= 2) return d + 'd ' + h + 'g';
                if (d >= 1 || h >= 1) return (d * 24 + h) + 'g ' + m + 'min';
                return m + 'min ' + sec + 's';
            },
            _buffColor: function(ms) { return ms <= 0 ? '#5d7188' : ms < 86400000 ? '#ff6b7a' : ms < 3 * 86400000 ? '#ff9f5a' : ms < 7 * 86400000 ? '#f2c14e' : '#8298af'; },
            // Kafelek „Dopalacze": najbliżej wygasające na górze, żywe odliczanie (.ogc-buff-countdown, patrz updateCountdowns).
            buffsRenderBox: function() {
                const st = App.Storage.get('ogc_buffs', null);
                if (!st || !Array.isArray(st.items)) return '';
                const nowMs = this._srvNowMs();
                const items = st.items.filter(b => b.end * 1000 > nowMs);
                if (!items.length) return '';
                const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
                const RC = { common: '#9aa7b5', uncommon: '#5fcf80', rare: '#5b9dff', epic: '#b87bff' };
                const open = App.Storage.getBool('ogc_buffs_open', false), SHOW = 3;
                const list = open ? items : items.slice(0, SHOW);
                const soon = items.filter(b => b.end * 1000 - nowMs < 3 * 86400000).length;
                const rows = list.map(b => {
                    const ms = b.end * 1000 - nowMs, col = this._buffColor(ms);
                    const when = new Date(b.end * 1000).toLocaleString('pl-PL');
                    return `<div style="display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:9px; border-bottom:1px solid rgba(255,255,255,0.03); padding:3px 0;">
                        <span style="color:#8298af; flex:1; min-width:0; white-space:normal; word-break:break-word; line-height:1.3;" title="${esc(b.name)} — do ${esc(when)}"><span style="color:${RC[b.rarity] || '#9aa7b5'}; margin-right:5px;">●</span>${esc(b.name)}${(st.objects && b.n < st.objects) ? ` <span style="color:#5d7188;">(${b.n} pl.)</span>` : ''}</span>
                        <span class="ogc-buff-countdown" data-end="${b.end}" data-col="${col}" style="font-family:monospace; font-weight:700; white-space:nowrap; color:${col};">${this._fmtRemain(ms)}</span>
                    </div>`;
                }).join('');
                const _ageS = st.ts ? Math.max(0, Math.floor((Date.now() - st.ts) / 1000)) : -1;
                const ageTxt = _ageS < 0 ? '' : (_ageS < 5 ? 'stan: przed chwilą' : 'stan ' + App.Utils.formatElapsed(_ageS) + ' temu');
                const more = items.length > SHOW ? `<div class="ogc-buffs-toggle" style="cursor:pointer; margin-top:4px; font-size:9px; color:#5b9dff; user-select:none;">${open ? '▾ zwiń' : '▸ pokaż wszystkie (' + items.length + ')'}</div>` : '';
                return `<div class="ogc-buffs" style="margin-top:8px; padding:7px 9px; border:1px solid rgba(184,123,255,0.22); border-radius:6px; background:rgba(184,123,255,0.04);">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                        <span style="font-size:10px; text-transform:uppercase; letter-spacing:0.05em; font-weight:700; color:#b87bff;">🧪 Dopalacze <span style="color:#5d7188; font-weight:400;">(${items.length})</span></span>
                        <span style="font-size:8px; color:${soon ? '#ff9f5a' : '#5d7188'};" title="Dane z ostatniego odświeżenia ⟳ (eksport konta). Nowo aktywowane dopalacze pojawią się po kolejnym ⟳.">${soon ? '⚠ ' + soon + ' wygasa < 3 dni · ' : ''}${ageTxt}</span>
                    </div>
                    ${rows}${more}
                </div>`;
            },
            // [v54.840] Bieżący czas wg zegara SERWERA gry (ms). finishAt (z data-end) jest w czasie serwera, a Date.now()
            //   w czasie przeglądarki — realnie różnią się nawet o kilka minut (u użytkownika serwer wyprzedzał PC o ~2,5 min,
            //   więc partia 7-sekundowa pokazywała „2 min 30 s"). serverUnixOffset (z meta ogame-timestamp) zna to
            //   przesunięcie i jest już używany przy lotach — tu brakowało go przy „W budowie".
            _srvNowMs: function() { return Date.now() + (App.State.serverOffsetMs || (App.State.serverUnixOffset || 0) * 1000); },
            // [v54.829] Sidebar "kolejka budowy" (widoczny na KAŻDEJ stronie gry, prawa kolumna) —
            //   dokładny czas zakończenia dla aktualnie przetwarzanej pozycji. Dwa formaty:
            //   BUDYNKI/BADANIA: <time class="countdown buildingCountdown" data-end="UNIXSEC">, obok link
            //     onclick="cancelbuilding(RAWID, PLANETID, '...do poziomu N?')" — daje RAWID+PLANETID+toLevel.
            //   STOCZNIA/OBRONA: <time class="countdown shipyardCountdown" datetime="PTxHyMzS"> (czas trwania,
            //     nie unix) + <time class="ogl_timeBox" data-time-server="UNIXMS"> (referencja) w tym samym
            //     boksie, plus RAWID w sąsiednim <script> (new CountdownTimerUnit('shipyardCountdownUnit',...,RAWID,...)).
            //   Nie tworzymy tu NOWYCH pozycji — tylko dopisujemy finishAt do już istniejących (z readEmpire),
            //   żeby włączyć żywe odliczanie i auto-usuwanie dokładnie w momencie zakończenia (patrz garbageCollector).
            readSidebarBuildQueue: function() {
                try {
                    let ipStore = App.Storage.get(this.IN_PROD_KEY, { updatedAt: 0, items: {} });
                    let changed = false;
                    // [v54.831] FIX: v54.830 traktował 2. argument onclick="cancelbuilding(rawId, X, ...)"
                    //   jako ID planety i próbował je mapować — ale X to w rzeczywistości „listId" (ID pozycji
                    //   w kolejce budowy, patrz szablon funkcji na stronie: cancelbuilding(id, listId, question)),
                    //   CAŁKOWICIE INNA liczba niż prawdziwe ID planety. Potwierdzone na realnym zrzucie:
                    //   listId=8278582, a <meta name="ogame-planet-id" content="33763009"> dla tej samej planety
                    //   w tym samym momencie. Stąd żadne dopasowanie nigdy nie mogło się udać.
                    //   Naprawione: strona ma WPROST <meta name="ogame-planet-coordinates" content="2:450:15">
                    //   i <meta name="ogame-planet-type" content="planet|moon"> dla BIEŻĄCEJ planety — a licznik
                    //   w pasku bocznym zawsze dotyczy właśnie bieżącej planety, więc żadne mapowanie ID→coords
                    //   w ogóle nie jest tu potrzebne.
                    const currentCoords = () => {
                        let cm = document.querySelector('meta[name="ogame-planet-coordinates"]');
                        if (!cm) return null;
                        let tm = document.querySelector('meta[name="ogame-planet-type"]');
                        return '[' + cm.getAttribute('content') + ']' + ((tm && tm.getAttribute('content') === 'moon') ? 'm' : '');
                    };
                    const applyFinish = (coords, rawId, endMs, startMs) => {   // [55.095] startMs (data-start) = początek budowy → postęp obwódki planety na mapie
                        if (!coords) return;
                        for (let k in ipStore.items) {
                            let it = ipStore.items[k];
                            if (it && it.coords === coords && String(it.id) === String(rawId)) {
                                if (it.finishAt !== endMs) { it.finishAt = endMs; changed = true; }
                                if (startMs > 0 && it.startAt !== startMs) { it.startAt = startMs; changed = true; }
                                return true;
                            }
                        }
                        return false;
                    };

                    document.querySelectorAll('time.countdown.buildingCountdown[data-end]').forEach(t => {
                        let endSec = parseInt(t.getAttribute('data-end'), 10); if (!endSec) return;
                        let table = t.closest('table.construction'); if (!table) return;
                        let cancelEl = table.querySelector('a[onclick*="cancelbuilding"], a[onclick*="cancelresearch"]');
                        if (!cancelEl) return;
                        let onclick = cancelEl.getAttribute('onclick') || '';
                        let m = onclick.match(/cancel(?:building|research)\((\d+)/);
                        if (!m) return;
                        // Badania są account-wide (bez współrzędnych) — dla nich readEmpire zapisuje coords='[konto]'.
                        let isResearch = onclick.includes('cancelresearch');
                        applyFinish(isResearch ? '[konto]' : currentCoords(), m[1], endSec * 1000, (parseInt(t.getAttribute('data-start'), 10) || 0) * 1000);
                    });

                    // [v54.840] USUNIĘTY odczyt kolejki STOCZNI z paska bocznego (time.countdown.shipyardCountdown). Miał dwie wady:
                    //   (1) brał data-time-server z <time class="ogl_timeBox"> za „teraz" i dodawał do niego czas pozostały — a to
                    //   element dodawany przez OGLight (nie natywna gra) i zawiera KONIEC wpisu (potwierdzone: równy data-end), więc
                    //   wynik był spóźniony o cały czas pozostały; (2) „czas całkowity" paska to cała kolejka, nie aktywna partia.
                    //   Dokładny koniec aktywnej partii statków/obrony daje natywny data-end na <li ... data-status="active"> —
                    //   obsługuje go blok poniżej (i zostaje w magazynie, więc działa też na innych stronach).

                    // [v54.833] FIX/ROZSZERZENIE: powyższe dwa bloki obsługują tylko boczny pasek kolejki
                    //   (widoczny na KAŻDEJ stronie, ale tylko dla budynków i „zwykłej" stoczni/obrony).
                    //   Odkryty uniwersalny wzorzec działa identycznie na stronach: Surowce, Stacja, Badania,
                    //   Badania FŻ, Budynki FŻ, Stocznia i Stocznia mechów — <li data-technology="ID"
                    //   data-status="active" data-end="UNIXSEK"> wprost na liście technologii tej strony.
                    //   Dużo prostsze i solidniejsze niż liczenie z <time>: data-end jest już gotowym,
                    //   bezwzględnym znacznikiem czasu, bez potrzeby doliczania czasu trwania do referencji.
                    //   Badania (NIE badania FŻ) są jedyne account-wide — dla nich coords='[konto]'
                    //   (tak samo jak zapisuje je readEmpire()); reszta jest per-planeta.
                    let isAccountWideResearch = /component=research\b/i.test(window.location.href) && !/component=lfresearch/i.test(window.location.href);
                    document.querySelectorAll('li[data-technology][data-status="active"][data-end]').forEach(li => {
                        let rawId = li.getAttribute('data-technology');
                        let endSec = parseInt(li.getAttribute('data-end'), 10); if (!endSec) return;
                        applyFinish(isAccountWideResearch ? '[konto]' : currentCoords(), rawId, endSec * 1000, (parseInt(li.getAttribute('data-start'), 10) || 0) * 1000);
                    });

                    // [v54.860] Pusta skrzynka budowy na stronie (np. Podgląd: „nie budujesz obecnie żadnych budynków”, komórka .idle) =
                    //   kolejka tego rodzaju na BIEŻĄCEJ planecie (badania: na koncie) jest pusta → pozycje z niej są ukończone. Tylko odczyt strony.
                    const IDLE = { productionboxbuildingcomponent: ['supplies', 'facilities'], productionboxresearchcomponent: ['research'], productionboxlfbuildingcomponent: ['lfbuildings'], productionboxlfresearchcomponent: ['lfresearch'] };
                    Object.keys(IDLE).forEach(id => {
                        const box = document.getElementById(id); if (!box || !box.querySelector('.idle') || box.querySelector('time.countdown, [data-end]')) return;
                        const co = id === 'productionboxresearchcomponent' ? '[konto]' : currentCoords(); if (!co) return;
                        Object.keys(ipStore.items).forEach(k => { const it = ipStore.items[k]; if (it && it.toLevel && it.coords === co && IDLE[id].indexOf(it.component) >= 0) { delete ipStore.items[k]; changed = true; } });
                    });
                    if (changed) { ipStore.updatedAt = Date.now(); App.Storage.set(this.IN_PROD_KEY, ipStore); }
                    return changed;
                } catch (e) { App.Logger.error('readSidebarBuildQueue', e); return false; }
            },
            // [v54.677] Licznik ekspedycji „dziś". Dwa źródła w jednym rekordzie ogc_expe_count:
            //   msgIds  — z zakładki Wiadomości→Ekspedycje (raporty z dzisiejszą datą; PEWNE, dedup po data-msg-id)
            //   legKeys — z trackera lotów (własne nogi wylotowe misji 15; zapas/„na żywo", przybliżone)
            //   Wyświetlamy msgIds gdy są (kompletne dla przejrzanych stron), inaczej legKeys.
            _expeToday: function() {
                let d = new Date();
                return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
            },
            _expeLoad: function() {
                let today = App.Features.Passive._expeToday();
                let ec = App.Storage.get('ogc_expe_count', null);
                if (!ec || ec.day !== today) ec = { day: today, msgIds: {}, legKeys: {} };
                if (!ec.msgIds) ec.msgIds = {};
                if (!ec.legKeys) ec.legKeys = {};
                return ec;
            },
            _expeCount: function(ec) {
                let m = Object.keys(ec.msgIds || {}).length;
                return m > 0 ? m : Object.keys(ec.legKeys || {}).length;
            },
            _expeUpdateBadge: function(ec) {
                let el = document.getElementById('ogc-expe-count');
                if (!el) return;
                let n = App.Features.Passive._expeCount(ec);
                el.textContent = '🛰️ ' + n + (n === 1 ? ' ekspedycja dziś' : ' ekspedycji dziś');
            },
            // Skan zakładki Wiadomości→Ekspedycje: zlicza raporty (data-raw-messagetype=41) z dzisiejszą
            //   datą lokalną, dedup po data-msg-id. Pasywne — czyta tylko to, co jest w DOM (bez fetch).
            //   Dodatkowo zapisuje HISTORIĘ (flota+surowce+wynik) do ogc_expe_history (twardy limit okna 180 dni).
            tallyExpeditionMessages: function() {
                try {
                    // [v54.817] FIX: selektor szukał .rawMessageData GDZIEKOLWIEK w całym dokumencie, bez
                    //   sprawdzenia skąd pochodzi. Panel "Komunikacja" (rozwijany z górnego paska, może być
                    //   otwarty NA WIERZCHU dowolnej strony, niezależnie od URL) używa TEJ SAMEJ struktury
                    //   znaczników dla własnego podglądu ekspedycji — więc każda duża ekspedycja widoczna w
                    //   tym panelu wliczała się do historii DRUGI RAZ (raz z właściwej zakładki Wiadomości,
                    //   raz stąd), a jeśli user zamknął Wiadomości i tylko przeglądał Komunikację, potrafiła
                    //   wejść i tak. Zawężone do .messagesHolder — jedynego potwierdzonego kontenera
                    //   właściwej zakładki Wiadomości → Ekspedycje (zweryfikowane na realnym zrzucie strony).
                    let holder = document.querySelector('.messagesHolder');
                    if (!holder) return false;
                    let nodes = holder.querySelectorAll('.rawMessageData[data-raw-messagetype="41"][data-raw-timestamp]');
                    if (!nodes.length) return false;
                    let ec = App.Features.Passive._expeLoad();
                    let todayKey = ec.day;
                    let added = false;
                    let hist = App.Storage.get('ogc_expe_history', {});
                    let histAdded = false;
                    nodes.forEach(rd => {
                        let ts = parseInt(rd.getAttribute('data-raw-timestamp'));
                        if (!ts) return;
                        let msg = rd.closest('.msg[data-msg-id]');
                        let id = msg ? msg.getAttribute('data-msg-id') : null;
                        if (!id) return;
                        // [v54.818] FIX: .messagesHolder NIE jest unikalny dla zakładki Wiadomości → Ekspedycje —
                        //   panel "Komunikacja → Ekspedycje" (własny feed dużych znalezisk, w tym UDOSTĘPNIONYCH
                        //   PRZEZ INNYCH graczy sojuszu) też go używa. Prawdziwy, jednoznaczny znacznik to napis
                        //   "Udostępnione przez [Nick]" w .msgHeadItem.delActions — występuje WYŁĄCZNIE w tym
                        //   panelu, nigdy w zwykłej, osobistej wiadomości z Wiadomości → Ekspedycje. Pomijamy
                        //   takie wpisy CAŁKOWICIE (nawet gdy to Twój własny udostępniony raport — i tak trafi
                        //   do historii normalnie przez właściwą zakładkę, więc to i tak byłby duplikat).
                        if (msg.querySelector('.msgHeadItem.delActions') && /Udostępnione przez/i.test(msg.textContent)) return;
                        let dd = new Date(ts * 1000);
                        let dKey = dd.getFullYear() + '-' + String(dd.getMonth() + 1).padStart(2, '0') + '-' + String(dd.getDate()).padStart(2, '0');
                        if (dKey === todayKey && !ec.msgIds[id]) { ec.msgIds[id] = 1; added = true; }
                        // Historia (raz na msg-id)
                        if (!hist[id]) {
                            let res = {}, tech = {};
                            try { res = JSON.parse(rd.getAttribute('data-raw-resourcesgained') || '{}'); } catch (e) {}
                            try { tech = JSON.parse(rd.getAttribute('data-raw-technologiesgained') || '{}'); } catch (e) {}
                            let ships = {}, lost = {}, lr = {};
                            Object.keys(tech).forEach(sid => { let a = (tech[sid] && tech[sid].amount) || 0; if (a) ships[sid] = a; });
                            // [v54.884] Straty statków na ekspedycji (czarna dziura, walka) — gra podaje je w data-raw-shipslost ({id: liczba} albo {id: {amount}})
                            try { lr = JSON.parse(rd.getAttribute('data-raw-shipslost') || '{}') || {}; } catch (e) {}
                            Object.keys(lr).forEach(sid => { let v = lr[sid], a = typeof v === 'object' && v ? (v.amount || 0) : (Number(v) || 0); if (a > 0) lost[sid] = a; });
                            hist[id] = {
                                ts: ts,
                                coords: rd.getAttribute('data-raw-coords') || '',
                                result: rd.getAttribute('data-raw-expeditionresult') || '',
                                m: res.metal || 0, c: res.crystal || 0, d: res.deuterium || 0, dm: res.darkMatter || 0,
                                ships: ships, lost: lost
                            };
                            histAdded = true;
                        }
                    });
                    if (added) App.Storage.set('ogc_expe_count', ec);
                    if (histAdded) {
                        // [v54.793] Zapis + twardy limit okna 180 dni (historia nie rośnie w nieskończoność).
                        //   Pełna historia pozostaje w zewnętrznym trackerze; baza ROI = ø/dzień (override).
                        App.Storage.set('ogc_expe_history', hist);
                        App.Features.Passive._pruneExpeHistory();
                        if (App.Storage.getBool('ogc_expe_autoincome', false)) App.Features.Passive.applyExpeIncome(false);
                    }
                    App.Features.Passive._expeUpdateBadge(ec);
                    return added;
                } catch (e) { return false; }
            },
            // Statystyki z historii ekspedycji. windowDays=null => całość. Surowce vs flota liczone osobno.
            // [v54.687] Łączy wpisy historii należące do TEJ SAMEJ ekspedycji (ten sam powrót: ts+koord.).
            //   OGame potrafi wystawić 2 wiadomości na 1 ekspedycję (np. raport walki + łup) — OGL liczy to
            //   jako jedną ekspedycję. Sumujemy łup/flotę, wynik = najważniejszy (walka > AM > … > nic).
            _RES_PRIORITY: ['combatPirates', 'combatAliens', 'darkmatter', 'item', 'items', 'shipwrecks', 'trader', 'ressources', 'navigation', 'early', 'delay', 'nothing'],
            _mergeResult: function(a, b) {
                if (!a) return b || ''; if (!b) return a || '';
                let P = App.Features.Passive._RES_PRIORITY;
                let ia = P.indexOf(a), ib = P.indexOf(b);
                if (ia < 0) return b; if (ib < 0) return a;
                return ia <= ib ? a : b;
            },
            _dedupHist: function(hist) {
                let bySig = {}, order = [];
                Object.keys(hist).forEach(k => {
                    let e = hist[k]; if (!e) return;
                    let sig = (e.ts || 0) + '|' + (e.coords || '');
                    if (!bySig[sig]) { bySig[sig] = { ts: e.ts, coords: e.coords || '', result: e.result || '', m: 0, c: 0, d: 0, dm: 0, ships: {}, lost: {} }; order.push(sig); }
                    if (e.lost) Object.keys(e.lost).forEach(sid => { bySig[sig].lost[sid] = (bySig[sig].lost[sid] || 0) + e.lost[sid]; });   // [v54.884]
                    let t = bySig[sig];
                    t.m += e.m || 0; t.c += e.c || 0; t.d += e.d || 0; t.dm += e.dm || 0;
                    if (e.ships) Object.keys(e.ships).forEach(sid => { t.ships[sid] = (t.ships[sid] || 0) + e.ships[sid]; });
                    t.result = App.Features.Passive._mergeResult(t.result, e.result || '');
                });
                return order.map(s => bySig[s]);
            },
            // [v54.689] Usuwa osierocone wpisy historii ze starych schematów kluczy (klucz != czysty msg-id),
            //   które powodowały podwójne liczenie obok wpisów msg-id. Bieżący parser zapisuje wyłącznie msg-id.
            // [v54.759] Import ekspedycji z eksportu OGame Tracker (account.expeditions[]).
            //   OGT id = msg-id OGame → ten sam klucz co „live" (brak duplikatów). Mapuje typ→result,
            //   resources→m/c/d, darkMatter→dm, fleet→ships. coords='#id' = unikalna sygnatura dla _dedupHist.
            // [v54.798] BUGFIX: import z OGT dedupował WYŁĄCZNIE po `id` (zakładając, że id z eksportu OGT
            //   pokrywa się 1:1 z prawdziwym data-msg-id z OGame — patrz komentarz niżej "ten sam klucz co live").
            //   To założenie bywa fałszywe (OGT może mieć własne wewnętrzne id inne niż msg-id gry) — wtedy
            //   TA SAMA ekspedycja zarejestrowana wcześniej „live" (pod prawdziwym msg-id) trafiała do historii
            //   DRUGI raz pod innym kluczem z importu OGT → duplikat w statystykach (w tym fałszywe +1 znalezisko
            //   antymaterii, gdy ten konkretny wpis akurat miał dm>0). Dokładamy DRUGI, niezależny od id test:
            //   ten sam ts + ten sam wynik + te same m/c/d/dm = z bardzo dużym prawdopodobieństwem to ta sama
            //   ekspedycja (dwie różne ekspedycje trafiające dokładnie w tę samą sekundę I z identycznym co do
            //   grosza łupem to praktycznie zerowe prawdopodobieństwo) → pomijamy import takiego wpisu.
            _ogtIsDuplicateByContent: function(hist, x, mappedResult) {
                let ts = Math.floor((x.date || 0) / 1000);
                let r = x.resources || {};
                let m = r.metal || 0, c = r.crystal || 0, d = r.deuterium || 0, dm = x.darkMatter || 0;
                for (let k in hist) {
                    let e = hist[k]; if (!e || e.ts !== ts) continue;
                    if ((e.result || '') !== (mappedResult || '')) continue;
                    if ((e.m || 0) === m && (e.c || 0) === c && (e.d || 0) === d && (e.dm || 0) === dm) return true;
                }
                return false;
            },
            _ogtTypeMap: { resources: 'ressources', fleet: 'shipwrecks', nothing: 'nothing', darkMatter: 'darkmatter', trader: 'trader', item: 'item', delay: 'delay', early: 'early', combat: 'combatPirates', lostFleet: 'lostFleet' },
            importOgtExpeditions: function(expeditions) {
                let hist = App.Storage.get('ogc_expe_history', {});
                let map = App.Features.Passive._ogtTypeMap, added = 0, skipped = 0;
                (expeditions || []).forEach(x => {
                    let id = String(x.id || ''); if (!id) return;
                    if (hist[id]) { skipped++; return; }                      // już mamy pod tym samym id (np. z live) — nie nadpisuj
                    let mappedResult = map[x.type] || x.type || '';
                    if (App.Features.Passive._ogtIsDuplicateByContent(hist, x, mappedResult)) { skipped++; return; }  // [v54.798] ten sam wpis pod INNYM id — pomiń
                    let r = x.resources || {};
                    let o = { ts: Math.floor((x.date || 0) / 1000), result: mappedResult };
                    if (r.metal) o.m = r.metal; if (r.crystal) o.c = r.crystal; if (r.deuterium) o.d = r.deuterium;  // pomijaj zera (oszczędność localStorage)
                    if (x.darkMatter) o.dm = x.darkMatter;
                    if (x.fleet && Object.keys(x.fleet).length) o.ships = x.fleet;
                    o.coords = '#' + id;                                      // unikalna sygnatura (OGT nie ma koordów)
                    hist[id] = o; added++;
                });
                if (added) {
                    try { App.Storage.set('ogc_expe_history', hist); }
                    catch (e) { return { added: 0, skipped: skipped, total: Object.keys(hist).length - added, error: (e && e.name === 'QuotaExceededError') ? 'quota' : (e && e.message) || 'storage' }; }
                    // [v54.793] Egzekwuj twardy limit okna (180 dni) także po imporcie OGT — spójne z „live".
                    try { App.Features.Passive._pruneExpeHistory(); } catch (e) {}
                }
                let _keptHist = App.Storage.get('ogc_expe_history', {});
                return { added: added, skipped: skipped, total: Object.keys(_keptHist).length };
            },
            // Parsuje plik eksportu OGT i zwraca listę kont z ekspedycjami (do wyboru przy imporcie).
            _ogtAccounts: function(data) {
                return (data && Array.isArray(data.accounts) ? data.accounts : []).map((a, i) => ({
                    i: i, serverId: a.serverId, lang: a.language, name: a.playerName || ('konto ' + i),
                    exp: (a.expeditions || []), n: (a.expeditions || []).length
                })).filter(a => a.n > 0);
            },
            // [v54.793] Utrzymanie historii ekspedycji: (1) usuwa osierocone wpisy ze starych schematów kluczy
            //   (klucz != czysty msg-id — powodowały podwójne liczenie), (2) egzekwuje TWARDY LIMIT OKNA
            //   180 dni — starsze wpisy (oraz bez ts) są kasowane, więc localStorage nie rośnie w nieskończoność.
            //   Idempotentne: ponowne uruchomienie na przyciętej historii nic nie zmienia. Pełna historia
            //   pełna historia żyje w zewnętrznym trackerze; baza ROI dla pełnej historii = ręczne ø/dzień (override).
            // [v54.798] Jednorazowe czyszczenie DUPLIKATÓW już zapisanych w historii (np. z importów OGT
            //   sprzed tej poprawki, gdzie id z OGT nie pokrywało się z prawdziwym msg-id gry). Grupuje po
            //   ts+wynik+m+c+d+dm (identyczna treść = ta sama ekspedycja) i zostawia JEDEN wpis na grupę —
            //   priorytet ma wpis z prawdziwymi koordynatami ("live") nad syntetycznym "#id" z importu OGT.
            //   Użycie w konsoli: App.Features.Passive.dedupeExpeHistory()
            dedupeExpeHistory: function() {
                let hist = App.Storage.get('ogc_expe_history', {});
                let groups = {};
                Object.keys(hist).forEach(k => {
                    let e = hist[k]; if (!e) return;
                    let ck = (e.ts || 0) + '|' + (e.result || '') + '|' + (e.m || 0) + '|' + (e.c || 0) + '|' + (e.d || 0) + '|' + (e.dm || 0);
                    (groups[ck] = groups[ck] || []).push(k);
                });
                let removed = 0, removedDm = 0;
                Object.keys(groups).forEach(ck => {
                    let keys = groups[ck]; if (keys.length < 2) return;
                    // Zostaw wpis z prawdziwymi koordynatami (nie zaczyna się od "#"), jeśli taki jest w grupie.
                    let keep = keys.find(k => hist[k].coords && hist[k].coords[0] !== '#') || keys[0];
                    keys.forEach(k => {
                        if (k === keep) return;
                        if (hist[k] && hist[k].dm) removedDm++;
                        delete hist[k]; removed++;
                    });
                });
                if (removed) {
                    App.Storage.set('ogc_expe_history', hist);
                    App.Logger.info('Historia ekspedycji: usunięto ' + removed + ' duplikatów (w tym ' + removedDm + ' z antymaterią).');
                }
                return { removed: removed, removedDm: removedDm, kept: Object.keys(hist).length };
            },
            _pruneExpeHistory: function() {
                try {
                    let hist = App.Storage.get('ogc_expe_history', {});
                    let KEEP_DAYS = 180;
                    let cutoff = Math.floor(Date.now() / 1000) - KEEP_DAYS * 86400;
                    let removedOrphan = 0, removedOld = 0;
                    Object.keys(hist).forEach(k => {
                        if (!/^\d+$/.test(k)) { delete hist[k]; removedOrphan++; return; }   // stary schemat kluczy
                        let ts = (hist[k] && hist[k].ts) || 0;
                        if (!ts || ts < cutoff) { delete hist[k]; removedOld++; }             // starsze niż okno lub bez ts
                    });
                    let removed = removedOrphan + removedOld;
                    if (removed) {
                        App.Storage.set('ogc_expe_history', hist);
                        App.Logger.info('Historia ekspedycji: usunięto ' + removed + ' wpisów (' + removedOld + ' starszych niż ' + KEEP_DAYS + ' dni, ' + removedOrphan + ' osieroconych).');
                    }
                    return { removedOld: removedOld, removedOrphan: removedOrphan, kept: Object.keys(hist).length };
                } catch (e) { return { removedOld: 0, removedOrphan: 0, kept: 0 }; }
            },
            // [v54.688] Diagnostyka: rozbicie dnia po wynikach + wykrycie tych samych koord blisko w czasie.
            //   Użycie w konsoli: App.Features.Passive.expeDebug('2026-06-24')
            expeDebug: function(day) {
                let hist = App.Storage.get('ogc_expe_history', {});
                let rows = Object.keys(hist).map(k => Object.assign({ id: k }, hist[k]))
                    .filter(e => { let d = new Date((e.ts || 0) * 1000); let dk = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); return !day || dk === day; })
                    .sort((a, b) => a.ts - b.ts);
                let byRes = {}; rows.forEach(e => byRes[e.result || '?'] = (byRes[e.result || '?'] || 0) + 1);
                let byCoord = {}; rows.forEach(e => { (byCoord[e.coords] = byCoord[e.coords] || []).push(e); });
                let close = [];
                Object.keys(byCoord).forEach(c => {
                    let arr = byCoord[c].sort((a, b) => a.ts - b.ts);
                    for (let i = 1; i < arr.length; i++) {
                        let dt = arr[i].ts - arr[i - 1].ts;
                        if (dt <= 600) close.push({ coords: c, dt_s: dt, a: { id: arr[i - 1].id, res: arr[i - 1].result, t: new Date(arr[i - 1].ts * 1000).toLocaleString() }, b: { id: arr[i].id, res: arr[i].result, t: new Date(arr[i].ts * 1000).toLocaleString() } });
                    }
                });
                console.log('%c=== Ekspedycje debug ' + (day || '(całość)') + ' ===', 'color:#5b9dff;font-weight:bold');
                console.log('RAZEM wpisów (po dacie lokalnej):', rows.length);
                console.table(byRes);
                if (close.length) { console.warn('TE SAME KOORD ≤600s od siebie (możliwe 2 wiadomości = 1 ekspedycja): ' + close.length); console.table(close.map(x => ({ coords: x.coords, dt_s: x.dt_s, a_res: x.a.res, b_res: x.b.res, a_id: x.a.id, b_id: x.b.id }))); }
                else console.log('Brak bliskich duplikatów koordów.');
                return { total: rows.length, byResult: byRes, close: close };
            },
            // [55.027] Wartość floty znalezionej na ekspedycjach (% kosztu) — jak „Ships found value (%)” w OGLight. Ustawienie w oknie Ekspedycji
            //   (ogc_expe_ship_pct); bez niego — stawka złomu z „Flota jako złom” (domyślnie 81%).
            expeShipRate: function() {
                const raw = App.Storage.getRaw('ogc_expe_ship_pct', ''), v = parseFloat(String(raw).replace(',', '.').replace(/[^0-9.]/g, ''));
                if (String(raw) !== '' && isFinite(v)) return Math.max(0, Math.min(100, v)) / 100;
                const sc = App.Storage.get('ogc_scrap', {}) || {}; return (typeof sc.rate === 'number' && sc.rate >= 0 && sc.rate <= 1) ? sc.rate : 0.81;
            },
            expeStats: function(windowDays, fromTsOverride, toTsOverride) {
                let hist = App.Storage.get('ogc_expe_history', {});
                let list = App.Features.Passive._dedupHist(hist);
                let now = Math.floor(Date.now() / 1000);
                let from = (fromTsOverride != null) ? fromTsOverride : (windowDays ? (now - windowDays * 86400) : 0);
                let to = (toTsOverride != null) ? toTsOverride : Infinity;
                let s = { n: 0, m: 0, c: 0, d: 0, dm: 0, fM: 0, fC: 0, fD: 0, lM: 0, lC: 0, lD: 0, lost: {}, days: {}, byResult: {}, ships: {}, minTs: 0, maxTs: 0 };
                let costs = App.Config.costs;
                list.forEach(e => {
                    if (!e || (e.ts || 0) < from || (e.ts || 0) > to) return;
                    s.n++;
                    s.m += e.m || 0; s.c += e.c || 0; s.d += e.d || 0; s.dm += e.dm || 0;
                    if (e.ships) Object.keys(e.ships).forEach(sid => { let cst = costs[sid]; s.ships[sid] = (s.ships[sid] || 0) + e.ships[sid]; if (cst) { let a = e.ships[sid]; s.fM += a * (cst.bM || 0); s.fC += a * (cst.bC || 0); s.fD += a * (cst.bD || 0); } });
                    if (e.lost) Object.keys(e.lost).forEach(sid => { let cst = costs[sid], a = e.lost[sid]; s.lost[sid] = (s.lost[sid] || 0) + a; if (cst) { s.lM += a * (cst.bM || 0); s.lC += a * (cst.bC || 0); s.lD += a * (cst.bD || 0); } });   // [v54.884] straty
                    let dd = new Date((e.ts || 0) * 1000);
                    s.days[dd.getFullYear() + '-' + (dd.getMonth() + 1) + '-' + dd.getDate()] = 1;
                    s.byResult[e.result || '?'] = (s.byResult[e.result || '?'] || 0) + 1;
                    if (!s.minTs || e.ts < s.minTs) s.minTs = e.ts;
                    if (e.ts > s.maxTs) s.maxTs = e.ts;
                });
                s.dayCount = Object.keys(s.days).length || 0;
                s.resMSU = App.Utils.msu(s.m, s.c, s.d);   // [55.023] kurs z Handlu (było 3:2:1 na sztywno)
                s.fleetMSU = App.Utils.msu(s.fM, s.fC, s.fD);
                // [v54.816] FIX: dzielnik brał WYŁĄCZNIE dni z faktycznymi wpisami w historii (s.dayCount),
                //   ignorując żądane okno (windowDays, np. 7). Zakładka Wiadomości→Ekspedycje pokazuje tylko
                //   ostatnie wpisy (nie całe 7 dni na raz) — gdy historia jest niepełna (np. tylko dzisiejsze
                //   50 wpisów z jednego dnia), dayCount=1 zamiast 7, więc CAŁY dzisiejszy łup dzielił się przez
                //   1 zamiast przez 7 → „średnia dzienna" zawyżona nawet 7×. Dla STAŁEGO okna (windowDays>0)
                //   dzielimy teraz przez WIĘKSZĄ z dwóch wartości: realną liczbę dni z danymi, albo żądane okno —
                //   to zapobiega zawyżeniu, gdy historia jest niepełna, bez psucia trybu „cała historia" (null).
                let dc = windowDays ? Math.max(s.dayCount, windowDays) : (s.dayCount || 1);
                s.avgDay = { m: Math.round(s.m / dc), c: Math.round(s.c / dc), d: Math.round(s.d / dc) };
                s.avgExpoMSU = s.n ? Math.round(s.resMSU / s.n) : 0;
                return s;
            },
            // Wpisuje średnią dzienną SUROWCÓW z ekspedycji (bez floty, bez antymaterii) do ogc_custom_income
            //   (ETA traktuje to jako dochód /24 na godzinę). Okno wg ogc_expe_income_win (domyślnie 7 dni).
            //   FLOTA świadomie pomijana — liczona osobno w 🛠️ CELE → złom.
            // [v54.760] Zapisuje dochód ETA WPROST z podanego avgDay (to, co widać w pudełku — także dla
            //   trybu „miesiąc" i zaznaczonych dni, których applyExpeIncome nie umiał policzyć).
            setExpeIncome: function(avgDay, rerender) {
                if (!avgDay) return false;
                App.Storage.set('ogc_custom_income', { m: avgDay.m || 0, c: avgDay.c || 0, d: avgDay.d || 0 });
                if (rerender && App.UI && App.UI.renderStats) App.UI.renderStats();
                return true;
            },
            applyExpeIncome: function(rerender, winArg) {
                let win = winArg || App.Storage.getRaw('ogc_expe_income_win', '7');
                let st;
                if (win === 'all') st = App.Features.Passive.expeStats(null);
                else if (win === '1') { let d = new Date(); d.setHours(0, 0, 0, 0); st = App.Features.Passive.expeStats(1, Math.floor(d.getTime() / 1000)); }
                else st = App.Features.Passive.expeStats(parseInt(win) || 7);
                if (!st.n) return false;
                App.Storage.set('ogc_custom_income', { m: st.avgDay.m, c: st.avgDay.c, d: st.avgDay.d });
                if (rerender && App.UI && App.UI.renderStats) App.UI.renderStats();
                return true;
            },
            // [v54.6] Samodzielny odczyt surowcow calego imperium — bez OGLight.
            //   Endpoint OGame: page=ajax&component=empire&asJson=1&planetType=0|1
            //   Zwraca { mergedArray:"<json>" }, w srodku { planets:[ {id,metal,crystal,
            //   deuterium,coordinates:"[g:s:p]",production:{hourly:[m,c,d]}}, ... ] }.
            //   planetType=0 -> planety, planetType=1 -> ksiezyce.
            _empireFetching: false,
            // [v54.850] ⟳: eksport konta → productionqueue (kolejki wszystkich planet) → Imperium (ilości) → uzgodnienie „W budowie".
            fetchEmpireResources: async function(force) {
                let r = false;
                try { r = await this._fetchEmpireCore(force); }
                finally { try { this.applyProductionQueue(); } catch (eAp) { App.Logger.error('applyProductionQueue', eAp); } }
                if (force) { try { const A = App.Features.Amort; if (A && A.refreshAllRs) A.refreshAllRs(); } catch (eRs) { App.Logger.error('refreshAllRs', eRs); } }   // [55.022] ⟳ → dane Zwrotu wszystkich planet w tle
                return r;
            },
            _fetchEmpireCore: async function(force) {
                if (App.Features.Passive._empireFetching) return false;
                const now = Date.now();
                const last = App.Storage.get('ogc_last_empire_fetch', 0);
                if (!force && now - last < 180000) return false;   // throttle 3 min

                // [v54.836] Najpierw oficjalny eksport konta (accountInfo): statki wszystkich planet i księżyców,
                //   produkcja z Crawlerami, poziomy badań/FŻ. Poniższe ścieżki (odczyt/pobranie strony Imperium)
                //   zostają — tylko one wykrywają kolejki budowy („X(Y)", aktywna obrona) dla „W budowie".
                let aiOk = false;
                App.Features.Passive._empireFetching = true;
                try { aiOk = await App.Features.Passive.fetchAccountInfo(); } catch (eAi) {} finally { App.Features.Passive._empireFetching = false; }
                try { await App.Features.Passive.refreshProductionQueue(); } catch (ePq) {}   // [v54.850] kolejki wszystkich planet (przed Imperium — chroni wpisy przed błędnym usunięciem)

                // [v54.812] FIX: endpoint page=ajax&component=empire&ajax=1&planetType=X&asJson=1 zwraca HTTP 405
                //   od wersji gry 13.0.0-r12 (potwierdzone w konsoli usera). Ta funkcja jest wołana z 4 różnych
                //   miejsc w skrypcie (auto-akcja „go", dwa przyciski odświeżania, panel ROI) — każde dawało
                //   ten sam błąd w konsoli, bo poprzedni fix (v54.811) objął tylko JEDNO z nich. Scentralizowane
                //   tutaj, u źródła: (1) jeśli user jest akurat na stronie Podglądu Imperium, użyj darmowego
                //   odczytu DOM (readEmpire — potwierdzone działa na 13.0.0-r12) zamiast martwej sieci;
                //   (2) jeśli nie, nie bij więcej głową w ten sam 405 w kółko — „circuit breaker" na 30 minut,
                //   z automatycznym ponownym sprawdzeniem później na wypadek, gdyby gra naprawiła endpoint.
                // [v54.813] FIX: „circuit breaker" siedział w App.State (pamięć RAM), a OGame przy zwykłej
                //   nawigacji między stronami robi PEŁNE przeładowanie (to nie SPA) — więc pamięć czyściła się
                //   przy każdym kliknięciu linku w grze, i każda kolejna strona znów raz obrywała tym samym 405,
                //   zanim blokada zdążyła zadziałać. Przeniesione do App.Storage (localStorage) — przetrwa
                //   nawigację, więc po JEDNYM niepowodzeniu w całej karcie przeglądarki, kolejne 30 minut
                //   żadna strona już nie strzeli w martwy endpoint.
                if (/component=empire/i.test(window.location.href) && document.getElementById('empire')) {
                    App.Features.Passive.readEmpire();
                    App.State._empireRefreshError = false;
                    return true;
                }
                // [v54.815] NOWOŚĆ: zamiast razu przechodzić do martwego JSON-a, spróbuj pobrać w tle SAMĄ
                //   STRONĘ Imperium (zwykłe page=standalone&component=empire) — to normalne żądanie GET
                //   strony, NIE to samo co zepsuty endpoint page=ajax&...&asJson=1, więc nie powinno dostać 405.
                //   Sparsuj przez DOMParser i przepuść przez już zweryfikowane readEmpire() na tym dokumencie
                //   (zamiast na żywym document). Pokrywa surowce/budynki/badania/FŻ tak samo jak ręczna wizyta —
                //   NIE pokrywa statków (tych nie ma nigdzie w HTML tej strony, tylko w martwym JSON-ie).
                try {
                    const htmlDeadUntil = App.Storage.getRaw('ogc_empire_html_dead_until', 0);
                    if (!htmlDeadUntil || now >= htmlDeadUntil) {
                        const empireUrl = location.origin + location.pathname.replace(/index\.php.*/, '') + 'index.php?page=standalone&component=empire';
                        const rHtml = await App.Features.Diagnostics.fetch('empireHtml', empireUrl, { credentials: 'same-origin' });
                        if (rHtml.ok) {
                            const html = await rHtml.text();
                            const doc = new DOMParser().parseFromString(html, 'text/html');
                            // [55.023] tabela planet jest rysowana skryptem gry — w dokumencie z DOMParser zwykle jej nie ma; bez wierszy .values to NIE sukces
                            if (doc.getElementById('empire') && doc.querySelector('.planet[id]:not(#planet0) .values')) {
                                App.Features.Passive.readEmpire(doc);
                                App.Storage.set('ogc_last_empire_fetch', Date.now());
                                App.State._empireRefreshError = false;
                                return true;
                            }
                        } else {
                            App.Storage.setRaw('ogc_empire_html_dead_until', Date.now() + 30 * 60 * 1000);
                        }
                    }
                } catch (eHtml) { App.Logger.error('fetchEmpireResources.htmlFallback', eHtml); }

                if (aiOk) { App.State._empireRefreshError = false; return true; }   // [v54.836] accountInfo wystarczył
                // [v54.851] USUNIĘTA ścieżka „stary JSON" (page=ajax&component=empire&asJson=1): gra zwraca na nią 405 od 13.0.0, więc po
                //   tym, jak zawiodły eksport konta i strona Imperium, były to tylko dwa zbędne żądania. Zostaje jawna podpowiedź
                //   „wejdź na Imperium" — readEmpire zbiera dane z otwartej strony (hook passive.empire).
                App.State._empireRefreshError = 'nav';
                return false;
            },
            // [v54.836] Wspólny zapis danych konta (planety + księżyce) do magazynów skryptu. Wejście w „starym"
            //   formacie płaskim (data.planets[] z p.coordinates, p.production.hourly, p['202'], p['1'] itd.) —
            //   tak samo zasilany jest z dawnego JSON-a (martwy od 13.0.0) i z accountInfo (patrz adapter niżej).
            _ingestEmpireData: function(planetsData, moonsData) {
                const now = Date.now();
                // [v54.673] Auto-odczyt floty (statki) z tego samego JSON-a — klucze = id statku.
                const SHIP_IDS = ['202', '203', '204', '205', '206', '207', '215', '211', '213', '214', '218', '219', '208', '209', '210'];
                const BLD_IDS = ['1', '2', '3', '4', '12', '14', '15', '21', '22', '23', '24', '31', '33', '34', '36', '44', '41', '42', '43'];
                const DEF_IDS = ['401', '402', '403', '404', '405', '406', '407', '408', '502', '503'];
                const TECH_IDS = ['106', '108', '109', '110', '111', '113', '114', '115', '117', '118', '120', '121', '122', '123', '124', '125', '199'];
                let fleetSum = {};
                let techMax = {};
                let lfResMax = {};   // [v54.738] badania FŻ (1x2xx) — MAX po planetach, do ogc_lf_research
                let lfActiveCnt = { 1: 0, 2: 0, 3: 0, 4: 0 }, lfActiveFound = false;  // [v54.739] aktywna rasa per-planeta (gdy JSON ma pole lifeform)
                let lfActiveTech = {}, lfActiveTechFound = false;  // [v54.746] AKTYWNE sloty badań FŻ (obecny build)
                let lfXP = null;  // [v54.751] doświadczenie form życia (do mnożnika poziomu badań)
                let stored = App.Storage.get('ogc_planet_resources', {});
                let count = 0;
                const amFresh = {};   // [v54.858] świeże poziomy per planeta dla Amortyzacji
                const ingest = (data, isMoon) => {
                    if (!data || !Array.isArray(data.planets)) return;
                    // [v54.751] doświadczenie FŻ — zwykle na poziomie empire (różne nazwy pól)
                    let xp = data.lifeformExperience || data.lifeformExperiences || data.lifeformXp || null;
                    if (xp && typeof xp === 'object') lfXP = xp;
                    // [55.032] pola zabudowy: nazwa pola w JSON-ie Imperium bywa różna („fieldUsed/fieldMax”, „fields”: "301/410" / [301,410] / {used,max}, „usedFields”…) — bierzemy pierwsze pasujące
                    const fieldsOf = p => { const two = v => { if (v == null) return null; if (Array.isArray(v)) return v.length >= 2 ? [parseInt(v[0], 10) || 0, parseInt(v[1], 10) || 0] : null;
                            if (typeof v === 'object') { const u = [v.used, v.current, v.fieldUsed, v.built, v.occupied].find(x => x != null), m = [v.max, v.total, v.fieldMax, v.maximum].find(x => x != null); return u != null && m != null ? [parseInt(u, 10) || 0, parseInt(m, 10) || 0] : null; }
                            const n = String(v).match(/(\d+)\s*[\/\\]\s*(\d+)/); return n ? [+n[1], +n[2]] : null; };
                        const pr = [['fieldUsed', 'fieldMax'], ['fieldsUsed', 'fieldsMax'], ['usedFields', 'maxFields'], ['fieldCurrent', 'fieldMax'], ['used_fields', 'max_fields']];
                        for (const q of pr) if (p[q[0]] != null && p[q[1]] != null) { const u = parseInt(p[q[0]], 10), m = parseInt(p[q[1]], 10); if (m > 0) return [u || 0, m]; }
                        for (const k of ['fields', 'field', 'fieldCount', 'planetFields']) { const r = two(p[k]); if (r && r[1] > 0) return r; }
                        for (const k in p) if (/field/i.test(k)) { const r = two(p[k]); if (r && r[1] > 0) return r; }
                        return null; };
                    data.planets.forEach(p => {
                        let cm = String(p.coordinates || '').match(/(\d+):(\d+):(\d+)/);
                        if (!cm) return;
                        let key = `[${cm[1]}:${cm[2]}:${cm[3]}]` + (isMoon ? 'm' : '');
                        let prev = stored[key] || {};
                        let h = (p.production && p.production.hourly) || null;
                        let bld = {}; BLD_IDS.forEach(id => { let v = parseInt(p[id]) || 0; if (v) bld[id] = v; });
                        let def = {}; DEF_IDS.forEach(id => { let v = parseInt(p[id]) || 0; if (v) def[id] = v; });
                        let lfb = {}; for (let k in p) { if (/^1[1-4]1\d\d$/.test(k)) { let v = parseInt(p[k]) || 0; if (v) lfb[k] = v; } }
                        for (let k in p) { if (/^1[1-4]2\d\d$/.test(k)) { let v = parseInt(p[k]) || 0; if (v > (lfResMax[k] || 0)) lfResMax[k] = v; } }
                        let alf = parseInt((p.lifeform != null ? p.lifeform : p.activeLifeform)) || 0;
                        if (alf >= 1 && alf <= 4) { lfActiveCnt[alf]++; lfActiveFound = true; }
                        // [v54.746] aktywne sloty badań FŻ z bieżącego buildu (nazwa pola bywa różna)
                        let actT = p.activeLifeformTechnologies || p.activeLfTechnologies || p.lifeformTechnologiesActive || p.activeLifeformResearch || null;
                        if (Array.isArray(actT)) { actT.forEach(t => { let n = parseInt(t); if (n) { lfActiveTech[n] = true; lfActiveTechFound = true; } }); }
                        // [v54.785] FIX temperatury: Podgląd Imperium podaje ją TEKSTEM ("od -144 °C do -104 °C").
                        //   parseInt("od …") = NaN → wcześniej default 40 °C i baza deut zaniżona ~1,45× (zwrot Syntezatora zawyżony).
                        //   OGame: T_max = T_min + 40 → z pola bierzemy NAJWIĘKSZĄ liczbę = temperatura maksymalna (wzór deut używa T_max).
                        let _traw = (p.temperature != null) ? p.temperature : (p.maxTemperature != null ? p.maxTemperature : (p.temperatureMax != null ? p.temperatureMax : null));
                        if (_traw != null && typeof _traw === 'object' && !Array.isArray(_traw)) {
                            _traw = (_traw.max != null ? _traw.max : (_traw.maxTemperature != null ? _traw.maxTemperature : null));
                        }
                        let tmpN = null;
                        if (_traw != null) {
                            // [v54.785] normalizuj minus/pauzy Unicode (−, –, —, ‐, ‑) na ASCII "-" zanim wyłuskamy liczby
                            let _ts = Array.isArray(_traw) ? _traw : (String(_traw).replace(/[\u2212\u2013\u2014\u2010\u2011]/g, '-').match(/-?\d+/g) || []);
                            let _tn = _ts.map(Number).filter(x => !isNaN(x));
                            if (_tn.length) tmpN = Math.max.apply(null, _tn);
                        }
                        if (tmpN == null || isNaN(tmpN)) tmpN = (prev.temp != null ? prev.temp : null);
                        stored[key] = Object.assign({}, prev, {   // [55.023] scalanie — pełna podmiana kasowała cap/capTs i inne pola spoza importu
                            m: parseInt(p.metal) || 0,
                            c: parseInt(p.crystal) || 0,
                            d: parseInt(p.deuterium) || 0,
                            // [v54.855] Zero/brak z importu NIE nadpisuje znanej produkcji (np. accountInfo z innym kształtem pola production
                            //   dawał [0,0,0] i po każdym ⟳ zerował wszystkie planety → stały komunikat „Brak produkcji").
                            prodM: (h && h[0] > 0) ? Math.floor(h[0]) : (prev.prodM || 0),
                            prodC: (h && h[1] > 0) ? Math.floor(h[1]) : (prev.prodC || 0),
                            prodD: (h && h[2] > 0) ? Math.floor(h[2]) : (prev.prodD || 0),
                            bld: bld, def: def, lfb: lfb, temp: tmpN,
                            fields: fieldsOf(p) || prev.fields || null,   // [v54.929] pola (Podsumowanie konta)
                            crawlers: parseInt(p['217']) || 0,   // [v54.752] pełzacze (limit 8×suma kopalń → efekt krzyżowy w ROI)
                            sats: parseInt(p['212']) || 0,
                            name: p.name || prev.name || '',
                            ts: now, isMoon: isMoon
                        });
                        if (!isMoon) { const mn = {}, lt = {}; ['1', '2', '3'].forEach(id => { if (p[id] != null && !isNaN(parseInt(p[id]))) mn[id] = parseInt(p[id]); });
                            for (let k in p) { if (/^1[1-4]2\d\d$/.test(k)) { let v = parseInt(p[k]); if (!isNaN(v)) lt[k] = v; } }
                            amFresh[key] = { mines: mn, lfb: lfb, lft: lt }; if (p['217'] != null) amFresh[key].crawl = parseInt(p['217']) || 0;
                            // [v54.871] Anomalie: skaner (45) i budynki centrum kontroli (4001–4007) z Podglądu imperium — wszystkie planety naraz
                            const an = {}; ['45', '4001', '4002', '4003', '4004', '4005', '4006', '4007'].forEach(id => { if (p[id] != null && !isNaN(parseInt(p[id]))) an[id] = parseInt(p[id]); });
                            if (Object.keys(an).length) amFresh[key].anom = an; }
                        SHIP_IDS.forEach(sid => { let n = parseInt(p[sid]) || 0; if (n > 0) fleetSum[sid] = (fleetSum[sid] || 0) + n; });
                        TECH_IDS.forEach(id => { let v = parseInt(p[id]) || 0; if (v > (techMax[id] || 0)) techMax[id] = v; });
                        count++;
                    });
                };
                ingest(planetsData, false);
                ingest(moonsData, true);
                try { if (App.Features.Amort) App.Features.Amort.noteFresh(amFresh); } catch (eAf) {}
                if (!count) { App.State._empireRefreshError = true; return false; }
                // [v54.871] Imperium = pełna lista planet i księżyców → usuń z magazynu obiekty, których już nie ma (porzucone, przeniesione).
                try {
                    const seen = {}; [[planetsData, ''], [moonsData, 'm']].forEach(([d, s]) => { ((d && d.planets) || []).forEach(p => { const cm = String(p.coordinates || '').match(/(\d+):(\d+):(\d+)/); if (cm) seen[`[${cm[1]}:${cm[2]}:${cm[3]}]` + s] = 1; }); });
                    if (Object.keys(seen).some(k => !/m$/.test(k))) Object.keys(stored).forEach(k => { if (!seen[k]) delete stored[k]; });
                } catch (ePr) {}

                // Badania są account-wide — odśwież ogc_research_levels z Imperium (pasywnie, przy ⟳).
                const RES_MAP = { '113': 'energy_tech', '120': 'laser_tech', '121': 'ion_tech', '114': 'hyper_tech', '122': 'plasma_tech', '106': 'espionage', '108': 'computer', '124': 'astro', '123': 'irn', '199': 'gravity', '115': 'comb_drive', '117': 'imp_drive', '118': 'hyper_drive', '109': 'weapons', '110': 'shields', '111': 'armor', '125': 'expedition' };
                let rl = App.Storage.get('ogc_research_levels', {}), rlCh = false;
                for (let id in techMax) { let nm = RES_MAP[id]; if (nm && rl[nm] !== techMax[id]) { rl[nm] = techMax[id]; rlCh = true; } }
                if (rlCh) App.Storage.set('ogc_research_levels', rl);

                // [v54.738] Badania FŻ z Imperium (per-planeta MAX) → ogc_lf_research, by ROI miał je po jednym ⟳.
                //   Nadpisuje wartości z Imperium (źródło kompletne: wszystkie planety), zachowuje ewentualne dodatkowe klucze.
                if (Object.keys(lfResMax).length) {
                    let lfr = App.Storage.get('ogc_lf_research', {});
                    let changedLfr = false;
                    for (let k in lfResMax) { if (lfr[k] !== lfResMax[k]) { lfr[k] = lfResMax[k]; changedLfr = true; } }
                    if (changedLfr) App.Storage.set('ogc_lf_research', lfr);
                }

                // [v54.739] Aktywne rasy z JSON (jeśli niesie pole lifeform). Inaczej zostaje wartość
                //   z pasywnego odczytu Podglądu Imperium (HTML, sygnał doUpgrade).
                if (lfActiveFound) {
                    let ar = []; for (let k = 1; k <= 4; k++) if (lfActiveCnt[k] > 0) ar.push(k);
                    if (ar.length) {
                        let prevAR = App.Storage.get('ogc_lf_active_races', []);
                        if (JSON.stringify(prevAR) !== JSON.stringify(ar)) App.Storage.set('ogc_lf_active_races', ar);
                    }
                }
                if (lfActiveTechFound) {  // [v54.746] aktywne sloty badań FŻ (obecny build)
                    let at = Object.keys(lfActiveTech).map(Number).sort((a, b) => a - b);
                    let prevAT = App.Storage.get('ogc_lf_active_tech', []);
                    if (JSON.stringify(prevAT) !== JSON.stringify(at)) App.Storage.set('ogc_lf_active_tech', at);
                }
                if (lfXP) {  // [v54.751] poziom rasy z XP (Total XP = 450·n(n+1) → n) → mnożnik badań FŻ
                    const lvlFromXP = (xp) => { xp = parseFloat(xp) || 0; if (xp <= 0) return 0; return Math.floor((Math.sqrt(1 + 4 * xp / 450) - 1) / 2); };
                    const SP2RACE = { humans: 1, rocktal: 2, mechas: 3, mechs: 3, kaelesh: 4 };
                    let lv = {};
                    for (let sp in lfXP) { let r = SP2RACE[String(sp).toLowerCase()]; if (r) lv[r] = lvlFromXP(lfXP[sp]); }
                    if (Object.keys(lv).length) { let prevLv = App.Storage.get('ogc_lf_levels', {}); if (JSON.stringify(prevLv) !== JSON.stringify(lv)) App.Storage.set('ogc_lf_levels', lv); }
                }

                App.Storage.set('ogc_planet_resources', stored);
                App.Storage.set('ogc_fleet', { ships: fleetSum, ts: now });
                App.Storage.set('ogc_last_empire_fetch', now);
                App.Features.Passive.rebuildEmpireTotals(stored);
                return count;
            },
            // [v54.836] accountInfo — oficjalny eksport danych konta, udostępniany przez samą grę:
            //   index.php?page=componentOnly&component=externaldataexport&action=accountInfo&asJson=1
            //   (ten sam endpoint, którego używa skrypt RiV-a „OGame Expedition Tracker"). Jeden GET zwraca
            //   CAŁE konto: badania oraz, per planeta i księżyc, budynki, STATKI, obronę, budynki/badania FŻ,
            //   zasoby i godzinową PRODUKCJĘ (już z Crawlerami). Zastępuje martwy page=ajax&component=empire
            //   (HTTP 405 od 13.0.0) i jest jedynym pasywnym źródłem statków wszystkich planet naraz —
            //   Imperium ich nie pokazuje. Wołany wyłącznie na żądanie (⟳), tak jak reszta odświeżania.
            //   Adapter przekłada format zagnieżdżony (buildings/ships/defenses/speciesBuildings…) na dawny
            //   format płaski, żeby cała istniejąca logika zapisu (_ingestEmpireData) działała bez zmian.
            _accountInfoToLegacy: function(acc) {
                const num = (v) => (typeof v === 'number' && isFinite(v)) ? v : (parseFloat(v) || 0);
                // [v54.855] Produkcja może przyjść jako liczba, napis albo obiekt ({ hourly | perHour | production | value }) — bierzemy pierwszą sensowną.
                const prodNum = (v) => {
                    if (v && typeof v === 'object') { for (const k of ['hourly', 'perHour', 'hour', 'production', 'value', 'amount']) { if (v[k] != null) return prodNum(v[k]); } return 0; }
                    return num(v);
                };
                const flat = (o, isMoon) => {
                    let pr = o.production || {}, rs = o.resources || {};
                    if (pr && pr.hourly && typeof pr.hourly === 'object') pr = pr.hourly;   // { hourly: { metal, crystal, deuterium } }
                    let f = {
                        coordinates: o.galaxy + ':' + o.system + ':' + o.position,
                        metal: num(rs.metal), crystal: num(rs.crystal), deuterium: num(rs.deuterium),
                        production: { hourly: [prodNum(pr.metal), prodNum(pr.crystal), prodNum(pr.deuterium != null ? pr.deuterium : pr.deut)] }
                    };
                    Object.assign(f, o.buildings || {}, o.ships || {}, o.defenses || {}, o.speciesBuildings || {}, o.speciesResearches || {}, acc.researches || {});
                    if (!isMoon && o.selectedSpeciesId) f.lifeform = (parseInt(o.selectedSpeciesId, 10) || 0) - 700;   // 701..704 → rasa 1..4
                    // aktywne sloty badań FŻ = tylko ID badań (1x2xx); lista z gry zawiera też budynki gatunku (1x1xx)
                    if (!isMoon && Array.isArray(o.selectedSpeciesTechnologyIds)) f.activeLifeformTechnologies = o.selectedSpeciesTechnologyIds.filter(id => /^1[1-4]2\d\d$/.test(String(id)));
                    return f;
                };
                return {
                    planetsData: { planets: Object.keys(acc.planets || {}).map(k => flat(acc.planets[k], false)) },
                    moonsData: { planets: Object.keys(acc.moons || {}).map(k => flat(acc.moons[k], true)) }
                };
            },
            ingestAccountInfo: function(acc) {
                if (!acc || typeof acc.planets !== 'object' || acc.planets === null || !Object.keys(acc.planets).length) return false;
                try { App.Features.Diagnostics.sampleAccountInfo(acc); } catch (eS) {}   // [v54.846] skrócona próbka do diagnostyki (tylko przy nagrywaniu)
                const P = App.Features.Passive;
                const legacy = P._accountInfoToLegacy(acc);
                if (!P._ingestEmpireData(legacy.planetsData, legacy.moonsData)) return false;
                // Statki PER planeta/księżyc — ta sama lista typów co „flota jako złom" (bez satelit i pełzaczy).
                // Zastępuje cały magazyn, bo accountInfo jest kompletną migawką; odczyt strony Flota nadal
                // aktualizuje pojedynczy wpis (readFleetOnPlanet) i przelicza sumę z kompletnego magazynu.
                const SHIP_IDS = ['202', '203', '204', '205', '206', '207', '215', '211', '213', '214', '218', '219', '208', '209', '210'];
                let byPlanet = {}, ids = App.Storage.get('ogc_planet_ids', {}), idsCh = false;
                const eat = (obj, isMoon) => {
                    let coords = '[' + obj.galaxy + ':' + obj.system + ':' + obj.position + ']' + (isMoon ? 'm' : '');
                    let m = {};
                    SHIP_IDS.forEach(sid => { let n = parseInt((obj.ships || {})[sid], 10) || 0; if (n > 0) m[sid] = n; });
                    byPlanet[coords] = m;
                    // dokładne ID planety/księżyca (dla linków z „W budowie") — pewniejsze niż odczyt paska bocznego
                    if (obj.id != null && ids[coords] !== String(obj.id)) { ids[coords] = String(obj.id); idsCh = true; }
                };
                Object.keys(acc.planets).forEach(k => eat(acc.planets[k], false));
                Object.keys(acc.moons || {}).forEach(k => eat(acc.moons[k], true));
                // [v54.864] Eksport konta = pełna lista planet i księżyców → usuń współrzędne, których już nie ma
                if (Object.keys(acc.planets).length) Object.keys(ids).forEach(k => { if (!byPlanet.hasOwnProperty(k)) { delete ids[k]; idsCh = true; } });
                App.Storage.set('ogc_fleet_by_planet', byPlanet);
                if (idsCh) App.Storage.set('ogc_planet_ids', ids);
                try { App.Storage.set('ogc_buffs', Object.assign({ ts: Date.now() }, P._extractBuffs(acc))); } catch (eB) { App.Logger.error('ingestAccountInfo.buffs', eB); }   // [v54.845]
                return true;
            },
            fetchAccountInfo: async function() {
                try {
                    const deadUntil = App.Storage.getRaw('ogc_accountinfo_dead_until', 0);
                    if (deadUntil && Date.now() < deadUntil) return false;
                    const base = location.origin + location.pathname.replace(/index\.php.*/, '');
                    const r = await App.Features.Diagnostics.fetch('accountInfo', base + 'index.php?page=componentOnly&component=externaldataexport&action=accountInfo&asJson=1',
                        { headers: { 'X-Requested-With': 'XMLHttpRequest' }, credentials: 'same-origin' });
                    if (!r.ok) {
                        App.Storage.setRaw('ogc_accountinfo_dead_until', Date.now() + 30 * 60 * 1000);   // nie powtarzaj przez 30 min
                        App.Logger.error('fetchAccountInfo', new Error('HTTP ' + r.status));
                        return false;
                    }
                    return App.Features.Passive.ingestAccountInfo(await r.json());
                } catch (e) { App.Logger.error('fetchAccountInfo', e); return false; }
            },
            // ═══ [v54.850] PRODUCTIONQUEUE — kolejki WSZYSTKICH planet i księżyców jednym żądaniem (to samo, co sama gra odpytuje) ═══
            //   Odpowiedź (HTML): globalny blok „Badania" + .planetProduction (17 planet) + .moonProduction (17 księżyców); w każdym
            //   .planetQueues pięć kolejek (Budynki, Budynek form życia, Rozwój form życia, Stocznia, Stocznia mechów). Aktywny wpis to
            //   .production z .productionName i time.countdown[data-end] (koniec AKTYWNEJ partii — identyczny z data-end na zakładce obrony).
            //   NIE zawiera liczby sztuk (ilości dalej daje Imperium / strona stoczni). Służy do: (1) czasu zakończenia dla KAŻDEJ planety,
            //   (2) wiarygodnego usuwania ukończonych/anulowanych partii, (3) pokazania partii, o których Imperium nie dało ilości.
            _pqNorm: function(s) { return App.Utils.removeDiacritics(String(s || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim()).toLowerCase(); },
            _pqKey: function(b) { return b.coords + (b.moon ? 'm' : ''); },
            // [55.022] Nazwa z kolejki gry → id budynku / badania / FŻ (nazwy z gry, konfiguracji i listy nazw FŻ; bez sufiksów „(R)”).
            _pqLevelNames: function() {
                const map = {}, put = (nm, id) => { const k = this._pqNorm(String(nm || '').replace(/\s*\([LRMK]\)$/, '')); if (k && !map[k]) map[k] = { id: String(id), name: String(nm).replace(/\s*\([LRMK]\)$/, '') }; };
                const idOf = {}; Object.keys(this._ipIdToKey || {}).forEach(id => { idOf[this._ipIdToKey[id]] = id; });
                try { Object.keys(App.Config.lfNames || {}).forEach(id => put(App.Config.lfNames[id], id)); } catch (_) { /* brak */ }
                Object.keys(App.Config.costs || {}).forEach(k => { const c = App.Config.costs[k]; if (!c || !c.name || c.type === 'ship' || c.type === 'defense') return; const id = /^[0-9]+$/.test(k) ? k : idOf[k]; if (id) put(c.name, id); });
                try { const G = id => App.Utils.gameName(id); ['1','2','3','4','12','14','15','21','22','23','24','31','33','34','36','41','42','43','44','106','108','109','110','111','113','114','115','117','118','120','121','122','123','124','199'].forEach(id => { const n = G && G(id); if (n) put(n, id); }); } catch (_) { /* brak */ }
                return map;
            },
            _pqUnitNames: function() {
                const map = {};
                Object.keys(App.Config.costs).forEach(id => { const c = App.Config.costs[id]; if (c && c.name && (c.type === 'ship' || c.type === 'defense')) map[this._pqNorm(c.name)] = { id: String(id), type: c.type, name: c.name }; });
                return map;
            },
            parseProductionQueue: function(html) {
                try {
                    const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
                    const KIND = { 'budynki': 'buildings', 'budynek form zycia': 'lfbuildings', 'rozwoj form zycia': 'lfresearch', 'stocznia': 'shipyard', 'stocznia mechow': 'mech' };
                    // [v54.852] Wpisy budynków/FŻ mają w nazwie <span class="productionLevel">(23)</span> — bez niego nazwa pasuje do magazynu.
                    //   Uwaga: poziom z nawiasu jest DOCELOWY dla budynku FŻ (22→23 → „(23)"), ale BIEŻĄCY dla badania FŻ (15→16 → „(15)"),
                    //   więc służy tylko diagnostyce (lvl), nie do obliczeń.
                    const entriesOf = (root) => Array.from(root.querySelectorAll('.production')).map(p => {
                        const nmEl = p.querySelector('.productionName'), t = p.querySelector('time.countdown[data-end]'); let name = '', lvl = null;
                        if (nmEl) { const c = nmEl.cloneNode(true), lv = c.querySelector('.productionLevel'); if (lv) { const m = (lv.textContent || '').match(/(\d+)/); lvl = m ? parseInt(m[1], 10) : null; lv.remove(); } name = c.textContent.replace(/\s+/g, ' ').trim(); }
                        return { name: name, end: t ? (parseInt(t.getAttribute('data-end'), 10) || 0) : 0, lvl: lvl };
                    }).filter(e => e.name);
                    const blocks = [];
                    const scan = (container, moon) => {
                        if (!container) return;
                        container.querySelectorAll('.planetQueues').forEach(b => {
                            const co = b.querySelector('.planetCoods'), nm = b.querySelector('.planetName'); if (!co) return;
                            const coords = co.textContent.replace(/\s+/g, ''); if (!/^\[\d+:\d+:\d+\]$/.test(coords)) return;
                            const urlEl = b.querySelector('[data-target-url*="cp="]'); let cpm = urlEl ? (urlEl.getAttribute('data-target-url') || '').match(/cp=(\d+)/) : null;
                            // [v54.853] Blok AKTUALNIE wybranej planety/księżyca nie ma w linkach parametru cp= (gra go pomija) — bierzemy id z meta strony.
                            if (!cpm) { try { const mC = document.querySelector('meta[name="ogame-planet-coordinates"]'), mT = document.querySelector('meta[name="ogame-planet-type"]'), mI = document.querySelector('meta[name="ogame-planet-id"]');
                                const curMoon = !!(mT && /^(moon|3)$/.test(mT.getAttribute('content') || ''));
                                if (mC && mI && '[' + (mC.getAttribute('content') || '') + ']' === coords && curMoon === !!moon && /^\d+$/.test(mI.getAttribute('content') || '')) cpm = [null, mI.getAttribute('content')]; } catch (_) {} }
                            const queues = { buildings: [], lfbuildings: [], lfresearch: [], shipyard: [], mech: [] }; let hasShipyard = false;
                            b.querySelectorAll('.singleQueueWithTitle').forEach(sq => {
                                const tt = sq.querySelector('.boxTitle'), kind = tt ? KIND[this._pqNorm(tt.textContent)] : null; if (!kind) return;
                                if (kind === 'shipyard') hasShipyard = true;
                                queues[kind] = queues[kind].concat(entriesOf(sq));
                            });
                            blocks.push({ name: nm ? nm.textContent.replace(/\s+/g, ' ').trim() : '', coords: coords, cp: cpm ? cpm[1] : null, moon: !!moon, queues: queues, hasShipyard: hasShipyard });
                        });
                    };
                    scan(doc.querySelector('.planetProduction'), false); scan(doc.querySelector('.moonProduction'), true);
                    if (blocks.length < 3) return null;     // nie ta struktura — nie ufamy
                    const rs = doc.querySelector('.planetQueues.research');
                    return { planets: blocks, research: rs ? entriesOf(rs) : [], hasResearch: !!rs, nPlanets: blocks.filter(b => !b.moon).length, nMoons: blocks.filter(b => b.moon).length };
                } catch (e) { App.Logger.error('parseProductionQueue', e); return null; }
            },
            refreshProductionQueue: async function() {
                try {
                    const dead = parseInt(App.Storage.getRaw('ogc_pq_dead_until', '0'), 10) || 0;
                    if (dead && Date.now() < dead) return null;
                    const url = location.origin + location.pathname.replace(/index\.php.*/, '') + 'index.php?page=ajax&component=productionqueue&ajax=1';
                    const r = await App.Features.Diagnostics.fetch('productionqueue', url, { headers: { 'X-Requested-With': 'XMLHttpRequest' }, credentials: 'same-origin' });
                    if (!r.ok) { App.Storage.setRaw('ogc_pq_dead_until', String(Date.now() + 30 * 60 * 1000)); return null; }
                    const pq = this.parseProductionQueue(await r.text());
                    if (!pq) return null;
                    pq.ts = Date.now(); App.State._pq = pq; return pq;
                } catch (e) { App.Logger.error('refreshProductionQueue', e); return null; }
            },
            // Czy gra POTWIERDZA, że ta pozycja jest aktywna (ten sam obiekt, ta sama nazwa produktu w kolejce stoczni)?
            _pqConfirms: function(it) {
                const pq = App.State._pq; if (!pq || Date.now() - pq.ts > 600000 || !it) return false;
                const blk = pq.planets.find(b => this._pqKey(b) === it.coords); if (!blk) return false;
                const nm = this._pqNorm(it.name);
                return blk.queues.shipyard.concat(blk.queues.mech).some(e => this._pqNorm(e.name) === nm);
            },
            // Uzgadnia „W budowie" (statki/obrona) z odpowiedzią gry: ustawia czas zakończenia, usuwa niepotwierdzone (ukończone/anulowane)
            //   i dodaje aktywne partie bez ilości (noCount) — ilość uzupełni Imperium (⟳) albo wejście na stronę stoczni/obrony tej planety.
            applyProductionQueue: function() {
                const pq = App.State._pq; if (!pq || Date.now() - pq.ts > 600000) return false;
                const P = this, store = App.Storage.get(P.IN_PROD_KEY, { updatedAt: 0, items: {} }); if (!store.items) store.items = {};
                const byKey = {}; pq.planets.forEach(b => { byKey[P._pqKey(b)] = b; });
                const units = P._pqUnitNames(); let changed = false, removed = 0, timed = 0, added = 0, active = 0;
                Object.keys(store.items).forEach(k => {
                    const it = store.items[k]; if (!it || (it.component !== 'ship' && it.component !== 'defense')) return;
                    const blk = byKey[it.coords]; if (!blk || !blk.hasShipyard) return;          // brak obiektu w odpowiedzi → nie ruszamy
                    const nm = P._pqNorm(it.name), m = blk.queues.shipyard.concat(blk.queues.mech).find(e => P._pqNorm(e.name) === nm);
                    if (!m) { delete store.items[k]; removed++; changed = true; return; }
                    if (m.end && it.finishAt !== m.end * 1000) { it.finishAt = m.end * 1000; timed++; changed = true; }
                });
                // [v54.852] Czas zakończenia także dla budynków, budynków FŻ, badań FŻ i badań (account-wide). TYLKO ustawiamy finishAt pozycjom,
                //   które PASUJĄ nazwą do aktywnego wpisu gry — bez usuwania i bez dodawania: nazwy zwykłych budynków/badań w tej odpowiedzi
                //   nie były jeszcze widziane, a ukończone usuwa reconcileInProduction (poziomy). Brak czasu miał np. budynek FŻ, którego
                //   wpis powstał z Imperium PO opuszczeniu jego strony (czas z li[data-end] zapisuje się tylko dla już istniejących wpisów).
                const TIMED = { supplies: 'buildings', facilities: 'buildings', lfbuildings: 'lfbuildings', lfresearch: 'lfresearch' };
                Object.keys(store.items).forEach(k => {
                    const it = store.items[k]; if (!it) return;
                    let entries = null;
                    if (it.component === 'research') entries = pq.research;
                    else if (TIMED[it.component]) { const blk = byKey[it.coords]; entries = blk ? blk.queues[TIMED[it.component]] : null; }
                    if (!entries || !entries.length) return;
                    const nm = P._pqNorm(it.name), m = entries.find(e => P._pqNorm(e.name) === nm);
                    if (m && m.end && it.finishAt !== m.end * 1000) { it.finishAt = m.end * 1000; timed++; changed = true; }
                });
                // [v54.860] Ukończone budynki / badania: gdy kolejka tego rodzaju na tej planecie (badania: na koncie) jest w odpowiedzi gry PUSTA,
                //   pozycja na pewno się skończyła (albo ją anulowano) — usuwamy. Wcześniej zostawały do kolejnej wizyty na stronie albo do 7 dni,
                //   bo tu tylko dopisywaliśmy czasy, a pozycje czekające w kolejce nie miały czasu zakończenia. Niepusta kolejka → nic nie ruszamy.
                Object.keys(store.items).forEach(k => {
                    const it = store.items[k]; if (!it || !it.toLevel) return;
                    let entries = null;
                    if (it.component === 'research') entries = pq.hasResearch ? pq.research : null;
                    else if (TIMED[it.component]) { const blk = byKey[it.coords]; entries = blk ? blk.queues[TIMED[it.component]] : null; }
                    if (entries && !entries.length) { delete store.items[k]; removed++; changed = true; }
                });
                pq.planets.forEach(b => {
                    const ck = P._pqKey(b);
                    b.queues.shipyard.concat(b.queues.mech).forEach(e => {
                        active++;
                        const u = units[P._pqNorm(e.name)]; if (!u) return;
                        const key = ck + '|' + u.type + '|' + u.id; if (store.items[key]) return;
                        store.items[key] = { component: u.type, id: u.id, kind: u.type, coords: ck, name: u.name, fromLevel: 0, toLevel: 0, count: 0, m: 0, c: 0, d: 0, points: 0, noCount: true, seenAt: Date.now() };
                        if (e.end) store.items[key].finishAt = e.end * 1000;
                        added++; changed = true;
                    });
                });
                // [55.022] Budynki, budynki FŻ, badania FŻ i badania z kolejek WSZYSTKICH planet (ta sama pasywna odpowiedź GET) — także
                //   bez wchodzenia na strony planet i bez Imperium. Nazwa → id z nazw gry / konfiguracji; poziom „od” z zapisanych poziomów,
                //   a gdy nieznany — z nawiasu (budynki / FŻ: docelowy, badanie FŻ: bieżący). Kilka poziomów tego samego w kolejce → do najwyższego.
                try {
                    const nameMap = P._pqLevelNames(), pr = App.Storage.get('ogc_planet_resources', {}) || {}, fresh = App.Storage.get('ogc_amort_fresh', {}) || {}, rl = App.Storage.get('ogc_research_levels', {}) || {};
                    const SUP = { '1': 1, '2': 1, '3': 1, '4': 1, '12': 1, '22': 1, '23': 1, '24': 1 };
                    const want = {};   // key → { component, id, coords, from, to, end, name }
                    const add = (coords, kind, e) => {
                        const hit = nameMap[P._pqNorm(e.name)]; if (!hit) return;
                        const id = hit.id; let comp, cur = null;
                        if (kind === 'research') { if (!(+id >= 100 && +id < 200)) return; comp = 'research'; const ck = P._ipResolveKey(id); cur = ck && rl[ck] != null ? parseInt(rl[ck], 10) : null; }
                        else if (kind === 'buildings') { if (!(+id < 100)) return; comp = SUP[id] ? 'supplies' : 'facilities'; const r = pr[coords] || {}; cur = r.bld && r.bld[id] != null ? +r.bld[id] : null; }
                        else if (kind === 'lfbuildings') { if (!/^1[1-4]1[0-9][0-9]$/.test(id)) return; comp = 'lfbuildings'; const r = pr[coords] || {}, F = fresh[coords] || {}; cur = F.lfb && F.lfb[id] != null ? +F.lfb[id] : (r.lfb && r.lfb[id] != null ? +r.lfb[id] : null); }
                        else if (kind === 'lfresearch') { if (!/^1[1-4]2[0-9][0-9]$/.test(id)) return; comp = 'lfresearch'; const F = fresh[coords] || {}; cur = F.lft && F.lft[id] != null ? +F.lft[id] : null; }
                        else return;
                        let from, to; const L = e.lvl;
                        // poziom z nawiasu jest pewny: budynki / FŻ — docelowy, badanie FŻ — bieżący; zapisany poziom tylko gdy nawiasu brak
                        if (kind === 'lfresearch') { from = L != null ? L : cur; to = from != null ? from + 1 : null; }
                        else if (kind !== 'research') { to = L != null ? L : (cur != null ? cur + 1 : null); from = to != null ? to - 1 : null; }
                        else { to = L != null ? Math.max(L, cur != null ? cur + 1 : L) : (cur != null ? cur + 1 : null); from = cur != null && cur < to ? cur : (to != null ? to - 1 : null); }
                        if (from == null || to == null || !(to > from)) return;
                        const co2 = comp === 'research' ? '[konto]' : coords, key = co2 + '|' + comp + '|' + id, w = want[key];   // badania: '[konto]' jak w reszcie kodu
                        if (!w) want[key] = { component: comp, id: id, coords: co2, from: from, to: to, end: e.end || 0, name: hit.name };
                        else { w.to = Math.max(w.to, to); w.from = Math.min(w.from, from); if (e.end && (!w.end || e.end < w.end)) w.end = e.end; }
                    };
                    pq.planets.forEach(b => { const ck = P._pqKey(b); ['buildings', 'lfbuildings', 'lfresearch'].forEach(kd => (b.queues[kd] || []).forEach(e => add(ck, kd, e))); });
                    (pq.research || []).forEach(e => add('[konto]', 'research', e));
                    Object.keys(want).forEach(key => {
                        const w = want[key], ex = store.items[key]; if (ex && ex.toLevel >= w.to) return;
                        const from = ex && ex.fromLevel != null ? Math.min(ex.fromLevel, w.from) : w.from;   // koszt liczony od tego samego poziomu, który zapisujemy
                        const ckey = P._ipResolveKey(w.id); if (!ckey) return; const cost = P.ipCostLevels(ckey, from, w.to); if (!cost) return;
                        store.items[key] = Object.assign({}, ex || {}, { component: w.component, id: w.id, kind: w.component === 'research' || w.component === 'lfresearch' ? 'research' : 'building', coords: w.coords, name: w.name,
                            fromLevel: from, toLevel: w.to, count: 0, m: cost.m, c: cost.c, d: cost.d, points: P.ipPoints(cost.m, cost.c, cost.d), seenAt: (ex && ex.seenAt) || Date.now() });
                        if (w.end && !store.items[key].finishAt) store.items[key].finishAt = w.end * 1000;
                        added++; changed = true;
                    });
                } catch (eLv) { App.Logger.error('applyProductionQueue.levels', eLv); }
                if (changed) { store.updatedAt = Date.now(); App.Storage.set(P.IN_PROD_KEY, store); App.State._ipNeedsRerender = true; }
                try { App.Features.Diagnostics.log('pq', { obiektow: pq.planets.length, aktywnychPartii: active, usuniete: removed, zCzasem: timed, dodaneBezIlosci: added }); } catch (_) {}
                return changed;
            },
            // [v54.801] Porównuje pozycje „W budowie" (IN_PROD_KEY — zapisane w momencie wrzucenia do
            //   kolejki: component/id/coords/toLevel) ze ŚWIEŻYM stanem Imperium i usuwa te, które już
            //   osiągnęły cel. `stored` = coords -> {bld, lfb} (per-planeta, raw id -> poziom),
            //   `techMax` = raw id -> poziom (badania, KONTOWE — jedna kolejka na całe konto),
            //   `lfResMax` = raw id -> poziom (fallback account-wide, gdy brak danych per-planeta),
            //   `lfResPerPlanet` = coords -> {raw id -> poziom} (badania FŻ są PER-PLANETA — użyj w
            //   pierwszej kolejności, inaczej planeta z niższym poziomem zostanie fałszywie uznana za
            //   ukończoną, bo inna planeta ma wyżej).
            reconcileInProduction: function(stored, techMax, lfResMax, lfResPerPlanet) {
                let store = App.Storage.get(this.IN_PROD_KEY, { updatedAt: 0, items: {} });
                if (!store.items) return false;
                let changed = false, checked = 0, dbg = [];
                for (let k in store.items) {
                    let it = store.items[k];
                    if (!it || !it.toLevel) continue;   // tylko pozycje poziomowe (budynki/badania/FŻ) — statki/obrona pomijamy
                    checked++;
                    let cur = null, via = '';
                    if (it.component === 'research') { cur = techMax ? techMax[it.id] : null; via = 'techMax[konto]'; }
                    else if (it.component === 'lfresearch') {
                        let pp = lfResPerPlanet ? lfResPerPlanet[it.coords] : null;
                        if (pp && pp[it.id] !== undefined) { cur = pp[it.id]; via = 'lfRes per-planeta'; }
                        else { cur = lfResMax ? lfResMax[it.id] : null; via = 'lfRes MAX (fallback, brak per-planeta)'; }
                    } else if (it.component === 'supplies' || it.component === 'facilities') {
                        let p = stored[it.coords]; cur = (p && p.bld) ? p.bld[it.id] : null; via = 'bld per-planeta';
                    } else if (it.component === 'lfbuildings') {
                        let p = stored[it.coords]; cur = (p && p.lfb) ? p.lfb[it.id] : null; via = 'lfb per-planeta';
                    }
                    let done = (cur != null && cur >= it.toLevel);
                    dbg.push({ id: it.id, component: it.component, coords: it.coords, toLevel: it.toLevel, cur: cur, via: via, done: done });
                    if (done) { delete store.items[k]; changed = true; }
                }
                if (App.Storage.getBool('ogc_debug', false) || (typeof unsafeWindow !== 'undefined' && unsafeWindow.OGC_DEBUG)) {
                    console.log('[OGC reconcileInProduction] sprawdzono:', checked, 'usunięto:', dbg.filter(x=>x.done).length);
                    console.table(dbg);
                }
                if (changed) { store.updatedAt = Date.now(); App.Storage.set(this.IN_PROD_KEY, store); }
                return changed;
            },
            // [v54.704] Migawka punktów konta NA ŻĄDANIE (przycisk ⟳). Czyta własne ID z meta strony
            //   i pobiera publiczne highscore.xml (cache godzinowy serwera). Zero pobierania w tle.
            //   Zapis do ogc_points_log = [{ts,day,total,eco,res,mil}] — 1 wpis/dzień (nadpisywany).
            snapshotPoints: async function() {
                if (App.Features.Passive._pointsFetching) return { busy: true };
                const meta = document.querySelector('meta[name="ogame-player-id"]');
                const pid = meta ? (meta.getAttribute('content') || '').trim() : '';
                if (!pid) return { error: 'no-id' };
                App.Features.Passive._pointsFetching = true;
                const host = location.host;
                const grab = async (type) => {
                    try {
                        const r = await App.Features.Diagnostics.fetch('highscore', `https://${host}/api/highscore.xml?category=1&type=${type}`, { credentials: 'same-origin' });
                        if (!r.ok) return null;
                        const txt = await r.text();
                        const doc = new DOMParser().parseFromString(txt, 'application/xml');
                        const el = doc.querySelector(`player[id="${pid}"]`);
                        return el ? { s: parseInt(el.getAttribute('score')) || 0, p: parseInt(el.getAttribute('position')) || 0 } : null;
                    } catch (e) { return null; }
                };
                const grabTotal = async () => {
                    try {
                        const r = await App.Features.Diagnostics.fetch('highscore', `https://${host}/api/highscore.xml?category=1&type=0`, { credentials: 'same-origin' });
                        if (!r.ok) return null;
                        const txt = await r.text();
                        const doc = new DOMParser().parseFromString(txt, 'application/xml');
                        const el = doc.querySelector(`player[id="${pid}"]`);
                        if (!el) return null;
                        const p = parseInt(el.getAttribute('position')) || 0, s = parseInt(el.getAttribute('score')) || 0;
                        let aboveS = 0;
                        if (p > 1) { const ab = doc.querySelector(`player[position="${p - 1}"]`); if (ab) aboveS = parseInt(ab.getAttribute('score')) || 0; }
                        // [v54.951] wyniki graczy wokół Ciebie (−60%…+40%) → Rozkład punktów: „ile miejsc po utracie floty / po ukończeniu kolejek”
                        try { const lo = Math.floor(s * 0.4), hi = Math.ceil(s * 1.4), sc = [];
                            doc.querySelectorAll('player').forEach(x => { if (x.getAttribute('id') === pid) return; const v = parseInt(x.getAttribute('score')) || 0; if (v >= lo && v <= hi && sc.length < 6000) sc.push(v); });
                            App.Storage.set('ogc_hs_near', { ts: Date.now(), s: s, lo: lo, hi: hi, sc: sc }); } catch (eN) {}
                        return { s, p, aboveS };
                    } catch (e) { return null; }
                };
                let total = null, eco = null, res = null, mil = null, lfb = null, lfr = null;
                try {
                    [total, eco, res, mil, lfb, lfr] = await Promise.all([grabTotal(), grab(1), grab(2), grab(3), grab(9), grab(10)]);
                } finally { App.Features.Passive._pointsFetching = false; }
                if (total == null) return { error: 'not-found' };
                const now = Date.now();
                const d = new Date(now);
                const day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
                let log = App.Storage.get('ogc_points_log', []);
                if (!Array.isArray(log)) log = [];
                const entry = {
                    ts: now, day,
                    total: (total && total.s) || 0, eco: (eco && eco.s) || 0, res: (res && res.s) || 0, mil: (mil && mil.s) || 0,
                    rTot: (total && total.p) || 0, rEco: (eco && eco.p) || 0, rRes: (res && res.p) || 0, rMil: (mil && mil.p) || 0,
                    lfB: (lfb && lfb.s) || 0, lfR: (lfr && lfr.s) || 0, rLfB: (lfb && lfb.p) || 0, rLfR: (lfr && lfr.p) || 0,
                    aboveScore: (total && total.aboveS) || 0
                };
                if (log.length && log[log.length - 1].day === day) log[log.length - 1] = entry; else log.push(entry);
                if (log.length > 400) log = log.slice(-400);
                App.Storage.set('ogc_points_log', log);
                App.Storage.set('ogc_last_points_snapshot', now);
                return { ok: true, entry };
            },
            readLFBonuses: function() {
                let headings = document.querySelectorAll('inner-bonus-item-heading');
                if (headings.length === 0) return false;
                let bonuses = { 'Surowce': [], 'Statki': [], 'Obrona': [], 'Formy Życia': [], 'Inne': [] };
                // [v54.835] Redukcja kosztów per-technologia (kategoria "costreduction" — kolumna
                //   "Redukcja kosztów", OSOBNA od "Redukcja czasu"). Potwierdzone na realnym zrzucie:
                //   np. Technologia plazmowa → 27,51% (widoczne też opisowo przy budynkach FŻ). Zapisujemy
                //   PO RAW ID (np. "122"=plasma_tech), także 0% (dosłowne "-" w grze) — jednoznaczny
                //   „brak" różny od „jeszcze nieodczytane". Stosowane w calcLevelCost/calcRangeCost.
                let costReduction = {};

                headings.forEach(heading => {
                    // [v54.816] FIX: kategoria brana WYŁĄCZNIE z data-toggable liścia (np. "metal"), a nie
                    //   z nadrzędnej sekcji gry. Realna struktura strony (potwierdzona na świeżym zrzucie):
                    //   <bonus-item-heading data-toggable="resources">Bonus surowców</bonus-item-heading>
                    //   <bonus-item-content data-toggable-target="resources"><inner-bonus-item-heading
                    //     data-toggable="metal">...</inner-bonus-item-heading>...</bonus-item-content>
                    //   Metal/Kryształ/Deuter/Magazyn mają WŁASNY data-toggable ("metal"/"crystal"/…), który
                    //   nie zawiera "resource" ani "supply" — więc zawsze lądowały w „Inne" zamiast „Surowce".
                    //   Sprawdzamy teraz kategorię NADRZĘDNĄ (najbliższy przodek z data-toggable-target) —
                    //   dokładnie to, czym gra faktycznie grupuje te pozycje.
                    let outerContent = heading.closest('[data-toggable-target]');
                    let toggable = outerContent ? (outerContent.getAttribute('data-toggable-target') || '') : (heading.getAttribute('data-toggable') || '');
                    let catName = 'Inne';
                    if (toggable.toLowerCase().includes('ship')) catName = 'Statki';
                    else if (toggable.toLowerCase().includes('defense')) catName = 'Obrona';
                    else if (toggable.toLowerCase().includes('resource') || toggable.toLowerCase().includes('supply')) catName = 'Surowce';
                    else if (toggable.toLowerCase().includes('lifeform')) catName = 'Formy Życia';

                    let titleEl = heading.querySelector('.subCategoryTitle');
                    let title = titleEl ? (titleEl.innerText.trim() || titleEl.getAttribute('aria-label')) : 'Nieznane';
                    if (/\[\d+\s*:\s*\d+\s*:\s*\d+\]/.test(title)) return;

                    // [v54.835] Wyłuskaj % redukcji kosztów dla tej pozycji (pierwsza kolumna bonus-item
                    //   w kategorii "costreduction" — druga to redukcja czasu, celowo pomijana tutaj).
                    if (toggable === 'costreduction') {
                        let rawId = heading.getAttribute('data-toggable');
                        let bonusElsCR = heading.querySelectorAll('bonus-item');
                        if (rawId && /^\d+$/.test(rawId) && bonusElsCR.length >= 1) {
                            let costText = bonusElsCR[0].innerText.trim();
                            let pct = 0;
                            let mm = costText.match(/([\d.,]+)\s*%/);
                            if (mm) pct = parseFloat(mm[1].replace(/\s/g, '').replace(',', '.'));
                            if (!isNaN(pct)) costReduction[rawId] = pct;
                        }
                    }

                    // [v54.613] Bonusy stylu gry FŻ (Odkrywca/Generał/Zbieracz) oraz
                    //   Telekinetyczna Wiązka Holownicza nalezą do Surowców — wymuszamy kategorie.
                    let _tLow = (title || '').toLowerCase();
                    if (_tLow.includes('odkrywca') || _tLow.includes('generał') || _tLow.includes('general')
                        || _tLow.includes('zbieracz') || _tLow.includes('telekinetyczna')) {
                        catName = 'Surowce';
                    }
                    // [v54.826] Na życzenie: bonusy ekspedycyjne (znalezienie antymaterii/surowców,
                    //   wraki statków) też do Surowców — z sekcji "expedition", która inaczej ląduje w „Inne".
                    if (_tLow.includes('bonus przy znalezieniu antymaterii')
                        || _tLow.includes('bonus przy znalezieniu surowców')
                        || _tLow.includes('bonus do liczby wraków statków')) {
                        catName = 'Surowce';
                    }

                    let iconHtml = '';
                    let imgEl = heading.querySelector('img');
                    if (imgEl && imgEl.src) { iconHtml = `<img src="${imgEl.src}" style="width:16px; height:16px; border-radius:2px; vertical-align:middle;">`; }
                    else {
                        let techIcon = heading.querySelector('technology-icon');
                        if (techIcon) { let iconUrl = techIcon.getAttribute('icon'); if (iconUrl) iconHtml = `<img src="${iconUrl}" style="width:16px; height:16px; border-radius:2px; vertical-align:middle;">`; }
                    }

                    let validBonuses = [];
                    let bonusEls = heading.querySelectorAll('bonus-item');
                    if (bonusEls.length > 0) {
                        bonusEls.forEach(b => { let text = b.innerText.trim(); if (text !== '-' && text !== '') validBonuses.push(text); });
                    } else {
                        let singleBonus = heading.querySelector('.subCategoryBonus');
                        if (singleBonus) { let text = singleBonus.innerText.trim(); if (text !== '-' && text !== '') validBonuses.push(text); }
                    }

                    // [v54.673] Wyłuskaj aktualny bonus „Rozmiar planet" (wartość „Z bonusem: X%")
                    //   → ogc_lf_planet_bonus, używany przez tick w popupie Kolonizacji.
                    if (/rozmiar\s*planet/i.test(title || '') && validBonuses.length) {
                        let _joined = validBonuses.join(' ');
                        let _mm = _joined.match(/Z bonusem:\s*([\d.,]+)\s*%/i) || _joined.match(/([\d.,]+)\s*%/);
                        if (_mm) {
                            let _pct = parseFloat(_mm[1].replace(/\s/g, '').replace(',', '.'));
                            if (!isNaN(_pct) && _pct >= 0 && _pct < 500) App.Storage.setRaw('ogc_lf_planet_bonus', String(_pct));
                        }
                    }

                    if (validBonuses.length > 0 && !bonuses[catName].some(b => b.name === title)) {
                        bonuses[catName].push({ name: title, vals: validBonuses, icon: iconHtml });
                    }
                });

                let hasAny = false;
                for (let k in bonuses) {
                    if (bonuses[k].length === 0) delete bonuses[k];
                    else hasAny = true;
                }
                if (Object.keys(costReduction).length > 0) App.Storage.set('ogc_cost_reduction', costReduction);
                if (hasAny) { App.Storage.set('ogc_lf_bonuses_v2', bonuses); return true; }
                return false;
            },
            readLifeformBuildings: function() {
                // [v54.732] Strona Budynków FŻ ładowana AJAX-em → wykrywaj po DOM (id budynków 1x1xx),
                //   nie po URL. Wyklucz stronę Badań FŻ (kontenery tierów), która też ma lifeformTech.
                if (document.querySelector('.tier1Container, .tier2Container, .tier3Container')) return false;
                let allEls = document.querySelectorAll('li.technology[class*="lifeformTech"][data-technology]');
                let buildingEls = [];
                allEls.forEach(el => { if (/^1[1-4]1\d\d$/.test(el.getAttribute('data-technology') || '')) buildingEls.push(el); });
                if (buildingEls.length === 0) return false;

                let activeLfEl = document.querySelector('.lifeform-item-icon.small[class*="lifeform"]');
                let activeLF = 0;
                if (activeLfEl) { let match = activeLfEl.className.match(/lifeform(\d+)/); if (match) activeLF = parseInt(match[1]); }

                let buildings = {};
                buildingEls.forEach(el => {
                    let id = el.getAttribute('data-technology');
                    let levelEl = el.querySelector('.level');
                    if (id && levelEl) { buildings[id] = parseInt(levelEl.getAttribute('data-value')) || 0; }
                });

                if (Object.keys(buildings).length > 0 || activeLF > 0) {
                    // bieżąca planeta (z meta) → zapis per-planeta, by ROI znał dokładnie co jest gdzie
                    let cM = document.querySelector('meta[name="ogame-planet-coordinates"]');
                    let tM = document.querySelector('meta[name="ogame-planet-type"]');
                    let coords = cM ? (cM.getAttribute('content') || '') : '';
                    let key = coords ? '[' + coords + ']' + (tM && (tM.getAttribute('content') === 'moon' || tM.getAttribute('content') === '3') ? 'm' : '') : '';   // [55.023] meta zwraca 'moon' — samo '3' nie pasowało
                    let store = App.Storage.get('ogc_lf_buildings', { activeLF: 0, buildings: {}, byPlanet: {} });
                    if (!store.byPlanet) store.byPlanet = {};
                    if (key) store.byPlanet[key] = { lf: activeLF, b: buildings, ts: Date.now() };
                    // MAX na koncie (fallback dla agregatu)
                    let maxB = store.buildings || {};
                    for (let id in buildings) { if ((buildings[id] || 0) > (maxB[id] || 0)) maxB[id] = buildings[id]; }
                    store.buildings = maxB;
                    if (activeLF > 0) store.activeLF = activeLF;
                    App.Storage.set('ogc_lf_buildings', store);
                    return true;
                }
                return false;
            },
            readResearches: function() {
                let url = window.location.href;
                // [v54.732] Strona Badań FŻ ładuje się AJAX-em — URL nie zawiera 'lfresearch'.
                //   Wykrywamy ją po DOM (kontenery tierów), inaczej snapshot nigdy się nie zapisze.
                let isLfRes = !!document.querySelector('.tier1Container, .tier2Container, .tier3Container');
                if (!url.includes('component=research') && !url.includes('component=supplies') && !url.includes('component=facilities') && !url.includes('component=shipyard') && !url.includes('component=defenses') && !url.includes('component=lfresearch') && !url.includes('component=lfbuildings') && !isLfRes) return false;

                const goalMap = {
                    '113': 'energy_tech', '120': 'laser_tech', '121': 'ion_tech', '114': 'hyper_tech', '122': 'plasma_tech',
                    '115': 'comb_drive', '117': 'imp_drive', '118': 'hyper_drive', '106': 'espionage', '108': 'computer',
                    '111': 'armor', '109': 'weapons', '110': 'shields', '123': 'irn', '124': 'astro', '125': 'expedition', '199': 'gravity',
                    '1': 'm_mine', '2': 'c_mine', '3': 'd_synth', '4': 'solar', '12': 'fusion', '22': 'm_store', '23': 'c_store', '24': 'd_store',
                    '14': 'robo', '15': 'nanite', '21': 'shipyard', '31': 'lab', '33': 'terra', '44': 'silo', '41': 'lunar_base', '42': 'phalanx', '43': 'jump_gate',
                    '202': '202', '203': '203', '204': '204', '205': '205', '206': '206', '207': '207', '215': '215', '211': '211', '213': '213', '214': '214', '218': '218', '219': '219', '208': '208', '209': '209', '210': '210',
                    '401': '401', '402': '402', '403': '403', '404': '404', '405': '405', '406': '406', '407': '407', '408': '408', '502': '502', '503': '503'
                };

                let elements = document.querySelectorAll('li[data-technology], .researchList li, .buildingList li');
                let stored = App.Storage.get('ogc_research_levels', {});
                let changed = false;

                elements.forEach(el => {
                    let id = el.getAttribute('data-technology');
                    if (!id) return;
                    let mappedId = goalMap[id];
                    if (!mappedId && id.length === 5 && id.startsWith('1')) { mappedId = 'lf_' + id; }
                    if (!mappedId) return;
                    let amountEl = el.querySelector('.amount, .level, .value');
                    if (amountEl) {
                        let lvl = parseInt(amountEl.getAttribute('data-value') || amountEl.innerText.trim());
                        if (!isNaN(lvl) && stored[mappedId] !== lvl) {
                            stored[mappedId] = lvl;
                            changed = true;
                        }
                    }
                });

                if (changed) App.Storage.set('ogc_research_levels', stored);

                // [v54.732] Badania FŻ: snapshot z listy (pełna podmiana) — wyzwalany obecnością kontenerów
                //   tierów (strona FŻ ładowana AJAX-em, URL bywa bez 'lfresearch'). ROI bierze z tego badania.
                if (isLfRes) {
                    // [v54.747] Strona „Badania FŻ" (#technologies, tier 1/2/3) zawiera DOKŁADNIE
                    //   aktywne sloty buildu. To jedyne pewne źródło aktywnych badań (empire-JSON tej
                    //   flagi nie niesie). Przy okazji bierzemy nazwy żywcem z gry (aria-label).
                    let snap = {};
                    let active = [];
                    let names = App.Storage.get('ogc_lf_names', {});
                    let namesChanged = false;
                    let scope = document.getElementById('technologies') || document;
                    scope.querySelectorAll('li.technology[data-technology]').forEach(el => {
                        let id = el.getAttribute('data-technology');
                        if (!/^1[1-4]2\d\d$/.test(id || '')) return;
                        let lvlEl = el.querySelector('.level');
                        snap[id] = lvlEl ? (parseInt(lvlEl.getAttribute('data-value')) || 0) : 0;
                        active.push(parseInt(id));
                        let nm = (el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
                        if (nm && names[id] !== nm) { names[id] = nm; namesChanged = true; }
                    });
                    if (Object.keys(snap).length) App.Storage.set('ogc_lf_research', snap);
                    if (active.length) {
                        active.sort((a, b) => a - b);
                        let prevAT = App.Storage.get('ogc_lf_active_tech', []);
                        if (JSON.stringify(prevAT) !== JSON.stringify(active)) App.Storage.set('ogc_lf_active_tech', active);
                    }
                    if (namesChanged) App.Storage.set('ogc_lf_names', names);
                }
                return changed;
            },
            // ============================================================
            // [v54.796] „W BUDOWIE" — punkty z aktywnych kolejek budowy.
            //   Autorska metoda wykrywania: poziomy z listy
            //   #technologies (li[data-technology], .targetlevel = cel kolejki vs .level),
            //   jednostki z pudełka produkcji stoczni (hash miniatury → id jednostki).
            //   Punkty = (m+c+d)/1000 (jak w grze). 100% pasywne: tylko odczyt
            //   DOM + localStorage, zero żądań sieciowych.
            // ============================================================
            IN_PROD_KEY: 'ogc_in_production_v1',
            // OGame id → klucz App.Config.costs (TYLKO budynki + technologie).
            //   Statki 202–219, obrona 401–503 oraz FŻ 11xxx–14xxx mają klucz = numeryczne id.
            _ipIdToKey: {
                '1':'m_mine','2':'c_mine','3':'d_synth','4':'solar','12':'fusion','22':'m_store','23':'c_store','24':'d_store',
                '14':'robo','15':'nanite','21':'shipyard','31':'lab','33':'terra','44':'silo','41':'lunar_base','42':'phalanx','43':'jump_gate','45':'msa','4001':'anom4001','4002':'anom4002','4003':'anom4003','4004':'anom4004','4005':'anom4005','4006':'anom4006','4007':'anom4007',
                '113':'energy_tech','120':'laser_tech','121':'ion_tech','114':'hyper_tech','122':'plasma_tech',
                '115':'comb_drive','117':'imp_drive','118':'hyper_drive','106':'espionage','108':'computer',
                '111':'armor','109':'weapons','110':'shields','123':'irn','124':'astro','125':'expedition','199':'gravity'
            },
            // hash miniatury (src.substring(32,62)) → id jednostki (mapa własna).
            _ipUnitMini: {
                '60555c3c87b9eb3b5ddf76780b5712':202,'9e24203ce8e9723008272d51786780':202,
                'fdbcc505474e3e108d10a3ed4a19f4':203,'f38c9fcab7e958698a7f8013b3cc3e':203,
                '9ed5c1b6aea28fa51f84cdb8cb1e7e':204,'9091972f8d216eb9ab0b01b31065ff':204,
                '8266a2cbae5ad630c5fedbdf270f3e':205,'a5931e3e4a1609da1bfe4ea7984758':205,
                'b7ee4f9d556a0f39dae8d2133e05b7':206,'26d5b34d33384155d541f8e3a56bd0':206,
                '3f4a081f4d15662bed33473db53d5b':207,'04ae451ca1bbf437b04dcb1689e7ac':207,
                '41a21e4253d2231f8937ddef1ba43e':208,'875d71d6af78f83966b16fc806f398':208,
                '6246eb3d7fa67414f6b818fa79dd9b':209,'6bf35a0f61e69a466a0a4691a8e089':209,
                '347821e80cafc52aec04f27c3a2a4d':210,'4b46516da39af486f25103faacaeae':210,
                '4d55a520aed09d0c43e7b962f33e27':211,'da0705b3be831864ffa2b5a91d630d':211,
                '665c65072887153d44a6684ec276e9':212,'5f3ca7e91fc0a9b1ee014c3c01ea41':212,
                'c2b9fedc9c93ef22f2739c49fbac52':213,'6ba84c9dfcfff57452dcaf77d8f722':213,
                '155e9e24fc1d34ed4660de8d428f45':214,'6be8cd7c88e3c5510e8a9d8ca64daa':214,
                '24f511ec14a71e2d83fd750aa0dee2':215,'07f6bd1320f406d474639b7f1f499c':215,
                '28e8d79a5b489dc795cc47f3adf165':217,'a31e24320e2814bc93a4ebef8f55b4':217,
                '12d016c8bb0d71e053b901560c17cc':218,'1febaddff40e056ce9bf0c1ac930f8':218,
                'b8d8d18f2baf674acedb7504c7cc83':219,'56a8934f9a63b45d1294eea63767e5':219,
                '4c4fbd313bc449e16f5212f23d6311':401,'b5d139528cdf1233e61bd58184e1c5':401,
                '68e11c389f7f62134def76575b27e5':402,'34b3f95bf2d4e3355fed09a3e1877e':402,
                '3adede7d38b3ecfc7457375a4cd2a5':403,'9d88c2d9b8e5872bef32a7f8659695':403,
                '2e7227f88e3601612093ee2e9101e0':404,'0fc6c29d06858b5b9ca0b0a4d1532e':404,
                '2add2bd4bf0cbcf07f779bf85d43cc':405,'4dd51eeb4ab03af617828169bffd5b':405,
                'ceed170b2583498228e9ab6b087af1':406,'ea3e0adf01fb3cf64e1938a7c55dfb':406,
                '58390eb6945e04861c99eb311366cc':407,'4d20894a828929ff5a61f62c757149':407,
                '1c77121b235b5a9e9591c7c78883d3':408,'533c32ff26f4db6857e3e41c09d443':408,
                'fb4e438cabd12ef1b0500a0f41abc1':502,'40a392214240328e42014108815526':502,
                '36221e9493458b9fcc776bf350983e':503,'2cf0473c0bb2e5cf3135358ccc4edf':503
            },
            // punkty OGame z kosztu: 1 pkt / 1000 surowców (m+c+d). [selftest: kotwica]
            ipPoints: function(m, c, d) { return Math.floor(((m || 0) + (c || 0) + (d || 0)) / 1000); },
            // koszt rozbudowy poziomowej fromLevel→toLevel (włącznie) — suma calcLevelCost.
            ipCostLevels: function(costKey, fromLevel, toLevel) {
                let cfg = App.Config.costs[costKey]; if (!cfg) return null;
                let m = 0, c = 0, d = 0;
                for (let L = fromLevel + 1; L <= toLevel; L++) { let x = App.Utils.calcLevelCost(cfg, L); m += x.m; c += x.c; d += x.d; }
                return { m: m, c: c, d: d };
            },
            // koszt partii jednostek: id × count (statki/obrona mają stały koszt bazowy, f=1).
            // [v54.835] Przekierowane na calcRangeCost — dzięki temu automatycznie dostaje redukcję
            //   kosztów z Form Życia (getCostReductionPct), zamiast liczyć osobno bez niej.
            ipCostUnits: function(id, count) {
                let cfg = App.Config.costs[String(id)]; if (!cfg) return null;
                let n = Math.max(0, count | 0);
                return App.Utils.calcRangeCost(cfg, 0, n);
            },
            _ipResolveKey: function(id) {
                id = String(id);
                if (App.Config.costs[id]) return id;                 // statki/obrona/FŻ (numeryczne)
                if (this._ipIdToKey[id]) return this._ipIdToKey[id]; // budynki/technologie
                return null;
            },
            _ipName: function(id) {
                let ck = this._ipResolveKey(id);
                let cfg = ck ? App.Config.costs[ck] : null;
                return (cfg && cfg.name) || ('#' + id);
            },
            _ipIcon: function(kind) {
                return kind === 'tech' ? '🔬' : kind === 'lf_build' ? '🧬' : kind === 'lf_tech' ? '🧪'
                     : kind === 'ship' ? '🚀' : kind === 'defense' ? '🛡️' : '🏗️';
            },
            // Odczyt bieżącej strony budowy → aktualizacja migawki (podmiana per coords+kubełek).
            readInProduction: function() {
                try {
                    let comp = '';
                    try { comp = new URLSearchParams(window.location.search).get('component') || ''; } catch (e) { comp = ''; }
                    let isLfRes = !!document.querySelector('.tier1Container, .tier2Container, .tier3Container');
                    // kubełki, które ta strona może wyczyścić+zapełnić (nawet gdy kolejka pusta)
                    let buckets = {};
                    let levelBucket = null;
                    if (comp === 'supplies' || comp === 'facilities' || comp === 'research' || comp === 'lfbuildings' || comp === 'lfresearch') { buckets[comp] = 1; levelBucket = comp; }
                    if (isLfRes) { buckets['lfresearch'] = 1; if (!levelBucket) levelBucket = 'lfresearch'; }
                    // Statki i obrona = OSOBNE kubełki wg typu; strona czyści TYLKO własny typ
                    //   (stocznia → 'ship', obrona → 'defense'), by wizyta na jednej nie kasowała drugiej.
                    let unitOwned = {};
                    // [55.089] Stocznia i Obrona dzielą jedną kolejkę (statki i obrona wymieszane) — z każdej z tych stron liczymy całość, nie tylko własny typ.
                    //   Pudełko kolejki stoczni jest też na Podglądzie i Surowcach — tam też je czytamy (tylko gdy jest na stronie; pusta kolejka = brak pudełka → nie kasujemy).
                    const isUnitComp = (comp === 'shipyard' || comp === 'defenses');
                    let unitsPage = isUnitComp || !!document.getElementById('productionboxshipyardcomponent');
                    if (unitsPage) { unitOwned['ship'] = 1; buckets['ship'] = 1; unitOwned['defense'] = 1; buckets['defense'] = 1; }
                    // [55.089] Pudełka produkcji (Budynki / Badania / Budynek FŻ / Badania FŻ): Podgląd planety i strona Orion (Centrum kontrolne / MSA) pokazują aktywną budowę
                    //   (nazwa, „Poziom N”, odliczanie) — wcześniej te strony nie były czytane, więc budowa z nich nie wchodziła do „W budowie”.
                    //   Kubełki pudełka czyścimy tylko gdy ono jest na stronie (jest też przy pustej kolejce).
                    const BOXES = comp === 'orion' ? [['productionboxbuildingcomponent', ['orion']]]
                        : comp === 'overview' ? [['productionboxbuildingcomponent', ['supplies', 'facilities', 'orion']], ['productionboxresearchcomponent', ['research']], ['productionboxlfbuildingcomponent', ['lfbuildings']], ['productionboxlfresearchcomponent', ['lfresearch']]] : [];
                    const boxes = BOXES.map(b => ({ el: document.getElementById(b[0]), bk: b[1] })).filter(b => b.el);
                    boxes.forEach(b => b.bk.forEach(k => { buckets[k] = 1; }));
                    if (!Object.keys(buckets).length) return false;

                    let cM = document.querySelector('meta[name="ogame-planet-coordinates"]');
                    let tM = document.querySelector('meta[name="ogame-planet-type"]');
                    if (!cM) return false;
                    let coords = '[' + (cM.getAttribute('content') || '') + ']' + (tM && (tM.getAttribute('content') === 'moon' || tM.getAttribute('content') === '3') ? 'm' : '');   // [v54.850] meta zwraca 'planet'/'moon' — samo '3' nigdy nie pasowało (wpisy księżyców lądowały pod współrzędnymi planety)
                    // Standardowe badania są KONTOWE (jedna globalna kolejka) — klucz niezależny od planety,
                    //   inaczej wejście z innej planety podwoiłoby wpis lub nie wyczyściło ukończonego.
                    let coordsFor = (component) => (component === 'research') ? '[konto]' : coords;

                    let scraped = [];
                    // 1) poziomowe: budynki / technologie / FŻ (li[data-technology], .targetlevel = cel kolejki)
                    if (levelBucket) {
                        document.querySelectorAll('li[data-technology]').forEach(el => {
                            let id = el.getAttribute('data-technology'); if (!id) return;
                            let tgtEl = el.querySelector('.targetlevel'); if (!tgtEl) return;
                            let toLevel = parseInt(tgtEl.getAttribute('data-value')); if (!toLevel || isNaN(toLevel)) return;
                            let curEl = el.querySelector('.level, .amount');
                            let fromLevel = curEl ? (parseInt(curEl.getAttribute('data-value')) || 0) : 0;
                            if (toLevel <= fromLevel) return;
                            let ck = this._ipResolveKey(id); if (!ck) return;
                            let cfg = App.Config.costs[ck];
                            let cost = this.ipCostLevels(ck, fromLevel, toLevel); if (!cost) return;
                            scraped.push({ component: levelBucket, id: id, kind: cfg.type, fromLevel: fromLevel, toLevel: toLevel, count: 0,
                                m: cost.m, c: cost.c, d: cost.d, points: this.ipPoints(cost.m, cost.c, cost.d) });
                        });
                    }
                    // 1b) [55.089] pudełka produkcji: nazwa → id (po nazwie z App.Config.costs), „Poziom N” = cel, czas z odliczania; kubełek wg typu pozycji
                    boxes.forEach(bx => {
                        const tb = bx.el.querySelector('table.construction.active'), th = tb && tb.querySelector('th'), nm = th ? th.textContent.trim() : '';
                        if (!nm) return;
                        let ck = null, oid = null;
                        Object.keys(this._ipIdToKey).some(i => { const k0 = this._ipIdToKey[i], c0 = App.Config.costs[k0]; if (c0 && c0.name === nm) { ck = k0; oid = i; return true; } return false; });
                        if (!ck) Object.keys(App.Config.costs).some(k0 => { const c0 = App.Config.costs[k0]; if (/^\d+$/.test(k0) && c0 && c0.name === nm) { ck = k0; oid = k0; return true; } return false; });
                        if (!ck) return;
                        const cfg0 = App.Config.costs[ck], ty = cfg0.type, SUP = ['1', '2', '3', '4', '12', '22', '23', '24'];
                        const compOf = ty === 'tech' ? 'research' : ty === 'lf_build' ? 'lfbuildings' : ty === 'lf_tech' ? 'lfresearch' : (+oid >= 4001 && +oid <= 4007) ? 'orion' : SUP.indexOf(oid) >= 0 ? 'supplies' : 'facilities';
                        if (bx.bk.indexOf(compOf) < 0) return;
                        const lv = tb.querySelector('.level'), toL = lv ? parseInt(String(lv.textContent).replace(/[^\d]/g, ''), 10) : 0;
                        if (!(toL > 0)) return;
                        const cost = this.ipCostLevels(ck, toL - 1, toL); if (!cost) return;
                        const tm = tb.querySelector('time.countdown, .countdown'), tx = tm ? String(tm.textContent) : '', g = re => { const m = tx.match(re); return m ? parseInt(m[1], 10) : 0; };
                        const ms = ((g(/(\d+)\s*d/i) * 24 + g(/(\d+)\s*g/i)) * 60 + g(/(\d+)\s*min/i)) * 60000 + g(/(\d+)\s*sek/i) * 1000;
                        const srvNow = this._srvNowMs ? this._srvNowMs() : Date.now(), it0 = { component: compOf, id: oid, kind: ty, fromLevel: toL - 1, toLevel: toL, count: 0, m: cost.m, c: cost.c, d: cost.d, points: this.ipPoints(cost.m, cost.c, cost.d) };
                        if (ms > 0) it0.finishAt = srvNow + ms;
                        { const ds = parseInt(tm && tm.getAttribute('data-start'), 10), de = parseInt(tm && tm.getAttribute('data-end'), 10); if (de > 0) it0.finishAt = de * 1000; if (ds > 0) it0.startAt = ds * 1000; }   // [55.095] dokładny początek i koniec z <time data-start / data-end>
                        scraped.push(it0);
                    });
                    // 2) jednostki: statki/obrona z pudełka produkcji stoczni (hash miniatury → id).
                    //   Selektory pudełek produkcji; boxy obrony dołożone defensywnie (superset).
                    if (unitsPage) {
                        let counts = {};
                        document.querySelectorAll('#productionboxshipyardcomponent, #productionboxextendedshipyardcomponent, #productionboxdefensecomponent, #productionboxextendeddefensecomponent').forEach(box => {
                            box.querySelectorAll('.first, .queue td').forEach(td => {
                                let img = td.querySelector('img'); if (!img) return;
                                let src = img.src || '';
                                let uid = this._ipUnitMini[src.substring(32, 62)];
                                if (!uid) { let mm = src.match(/[0-9a-f]{30}/i); if (mm) uid = this._ipUnitMini[mm[0]]; }
                                if (!uid) return;
                                // Liczność: pierwszy token przed spacją/dwukropkiem (odcina zegar) + usunięcie
                                //   separatora tysięcy (PL: kropka/spacja), inaczej „1.234" → 1.
                                let tok = String(td.textContent || '').trim().split(/[\s:\u00a0]/)[0];
                                let cnt = parseInt(tok.replace(/[^\d]/g, ''), 10); if (!cnt || isNaN(cnt)) return;
                                counts[uid] = (counts[uid] || 0) + cnt;
                            });
                        });
                        for (let uid in counts) {
                            let cfg = App.Config.costs[String(uid)];
                            let bkt = (cfg && cfg.type) ? cfg.type : 'ship';   // 'ship' | 'defense'
                            if (!unitOwned[bkt]) continue;                       // na tej stronie zbieramy tylko własny typ
                            let cost = this.ipCostUnits(uid, counts[uid]); if (!cost) continue;
                            scraped.push({ component: bkt, id: String(uid), kind: bkt, fromLevel: 0, toLevel: 0, count: counts[uid],
                                m: cost.m, c: cost.c, d: cost.d, points: this.ipPoints(cost.m, cost.c, cost.d) });
                        }
                        // [v54.834] Zapasowy odczyt wprost z aktywnej pozycji listy (<li data-technology data-status="active">),
                        //   gdy powyższe dopasowanie po hash miniatury nie rozpozna jednostki (np. nowy typ statku/obrony).
                        // [v54.839] FIX: liczbę sztuk brałem z data-total — a to jest CZAS TRWANIA wpisu w SEKUNDACH
                        //   (potwierdzone na realnych stronach: Gwiazda Śmierci data-total=67 przy data-end−data-start=67, a to
                        //   1 sztuka; Lekkie działo laserowe 20 s = 18 sztuk). Dla Małych transporterów (1 s/szt.) wychodziło
                        //   przypadkiem dobrze, dla reszty absurdalnie (67 DS = 670 000 pkt zamiast 10 000). Prawdziwa liczba
                        //   sztuk w partii to stan docelowy − obecny: .targetamount[data-value] − .amount[data-value].
                        if (isUnitComp) document.querySelectorAll('li[data-technology][data-status="active"]').forEach(el => {
                            let uid = el.getAttribute('data-technology'); if (!uid || counts[uid] !== undefined) return;
                            let tgtEl = el.querySelector('.targetamount'), curEl = el.querySelector('.amount');
                            let n = (tgtEl && curEl) ? (parseInt(tgtEl.getAttribute('data-value'), 10) - parseInt(curEl.getAttribute('data-value'), 10)) : NaN;
                            if (!(n > 0)) return;                              // brak danych → nie zgadujemy
                            let cfg = App.Config.costs[String(uid)];
                            let bkt = (cfg && cfg.type) ? cfg.type : 'ship';
                            if (!unitOwned[bkt]) return;
                            let cost = this.ipCostUnits(uid, n); if (!cost) return;
                            scraped.push({ component: bkt, id: String(uid), kind: bkt, fromLevel: 0, toLevel: 0, count: n,
                                m: cost.m, c: cost.c, d: cost.d, points: this.ipPoints(cost.m, cost.c, cost.d) });
                        });
                    }

                    let store = App.Storage.get(this.IN_PROD_KEY, { updatedAt: 0, items: {} });
                    if (!store.items) store.items = {};
                    let now = Date.now();
                    let before = JSON.stringify(store.items);   // detekcja zmiany (także przy samym usunięciu)
                    // podmiana: usuń stare wpisy dla odczytanych kubełków, dopasowując właściwe coords
                    //   (badania kontowe → '[konto]', reszta → coords planety). Bez podwójnego liczenia.
                    for (let k in store.items) {
                        let it = store.items[k];
                        if (!it) { delete store.items[k]; continue; }
                        if (buckets[it.component] && it.coords === coordsFor(it.component)) delete store.items[k];
                    }
                    scraped.forEach(s => {
                        let sc = coordsFor(s.component);
                        let key = sc + '|' + s.component + '|' + s.id;
                        store.items[key] = Object.assign({ coords: sc, name: this._ipName(s.id), seenAt: now }, s);
                    });
                    // GC: usuń wpisy starsze niż 7 dni (kolejka i tak znika przy ponownym wejściu na stronę)
                    let MAXAGE = 7 * 86400 * 1000;
                    for (let k in store.items) {
                        let it = store.items[k];
                        if (!it || (it.seenAt && (now - it.seenAt) > MAXAGE)) delete store.items[k];
                    }
                    let changed = JSON.stringify(store.items) !== before;
                    if (changed) { store.updatedAt = now; App.Storage.set(this.IN_PROD_KEY, store); }
                    return changed;   // true także gdy zmiana to tylko usunięcie ukończonej/anulowanej pozycji
                } catch (e) { return false; }
            },
            // Render kafla „W budowie" do sekcji Imperium Surowce (zwraca HTML lub '').
            ipRenderBox: function(opts) {
                opts = opts || {};
                let store = App.Storage.get(this.IN_PROD_KEY, { updatedAt: 0, items: {} });
                let items = store.items ? Object.keys(store.items).map(k => store.items[k]).filter(Boolean) : [];
                let now = Date.now(), MAXAGE = 7 * 86400 * 1000;
                items = items.filter(it => !(it.seenAt && (now - it.seenAt) > MAXAGE));
                if (!items.length) {
                    if (!opts.showEmpty) return '';
                    return `<div style="margin-top:8px; padding:7px 9px; border:1px dashed rgba(99,224,161,0.25); border-radius:6px; background:rgba(99,224,161,0.04);">
                        <div style="font-size:10px; text-transform:uppercase; letter-spacing:0.05em; font-weight:700; color:#63e0a1;">🛠️ W budowie</div>
                        <div style="font-size:9px; color:#5d7188; margin-top:3px; line-height:1.35;">Brak danych. Wejdź na Surowce / Budynki / Badania / Stocznię / Obronę planety, a policzę punkty z kolejki.</div>
                    </div>`;
                }
                items.sort((a, b) => (b.points || 0) - (a.points || 0));
                let totalPts = items.reduce((s, it) => s + (it.points || 0), 0);
                // [v54.821] Klikalne przejście wprost do właściwej planety/zakładki — mapowanie
                //   coords→ID budowane pasywnie z paska bocznego (readPlanetIdMap, na każdej stronie).
                const compMap = { ship: 'shipyard', defense: 'defenses' };
                let planetIds = App.Storage.get('ogc_planet_ids', {});
                let rows = items.map(it => {
                    let icon = this._ipIcon(it.kind);
                    let sub = it.noCount ? '×?' : ((it.count > 0) ? ('×' + App.Utils.fmtNumber(it.count)) : ('poz. ' + it.fromLevel + '→' + it.toLevel));
                    let gameComp = compMap[it.component] || it.component;
                    let planetId = (it.coords && it.coords !== '[konto]') ? planetIds[it.coords] : null;
                    let url = App.Checklist._baseUrl() + gameComp + (planetId ? ('&cp=' + planetId) : '');
                    let coordsHtml = it.coords
                        ? `<a href="${url}" title="Przejdź na tę planetę → ${gameComp}" style="color:#3d4d63; text-decoration:none; border-bottom:1px dotted #3d4d63;" onmouseover="this.style.color='#63e0a1';this.style.borderColor='#63e0a1';" onmouseout="this.style.color='#3d4d63';this.style.borderColor='#3d4d63';">${it.coords}</a>`
                        : '';
                    // [v54.832] Żywy, tykający element (.ogc-ip-countdown, patrz syncToolbar) zamiast statycznie
                    //   wyliczonego tekstu — inaczej pokazany czas "zastyga" aż do kolejnego pełnego renderu.
                    let timeHtml = it.finishAt
                        ? `<span class="ogc-ip-countdown" data-finish="${it.finishAt}" style="color:#f2c14e; font-weight:600; margin-left:6px;" title="Kończy się o ${new Date(it.finishAt).toLocaleTimeString()}"></span>`
                        : '';
                    return `<div style="display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:9px; border-bottom:1px solid rgba(255,255,255,0.03); padding:3px 0;">
                        <span style="color:#8298af; flex:1; min-width:0; white-space:normal; word-break:break-word; line-height:1.3;" title="${it.name}"><span style="margin-right:5px;">${icon}</span>${it.name} <span style="color:#5d7188;">${sub}</span> ${coordsHtml}${timeHtml}</span>
                        <span style="color:#63e0a1; font-weight:bold; text-align:right; flex-shrink:0; white-space:nowrap;">${it.noCount ? '<span title="Gra potwierdza, że ta partia trwa, ale ilość jest nieznana — odśwież Imperium ⟳ albo wejdź na Stocznię/Obronę tej planety.">?&nbsp;pkt</span>' : '+' + App.Utils.fmtNumber(it.points) + ' pkt'}</span>
                    </div>`;
                }).join('');
                const _noCnt = items.filter(it => it.noCount).length;
                return `<div style="margin-top:8px; padding:7px 9px; border:1px solid rgba(99,224,161,0.18); border-radius:6px; background:rgba(99,224,161,0.04);">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                        <span style="font-size:10px; text-transform:uppercase; letter-spacing:0.05em; font-weight:700; color:#63e0a1;">🛠️ W budowie</span>
                        <span style="font-size:11px; font-weight:800; color:#63e0a1; font-family:monospace;">+${App.Utils.fmtNumber(totalPts)} pkt</span>
                    </div>
                    ${rows}
                    ${_noCnt ? `<div style="margin-top:4px; font-size:8px; color:#5d7188; line-height:1.4;">ⓘ ${_noCnt} ${_noCnt === 1 ? 'partia' : 'partie'} bez ilości (×?) — nie liczone do punktów. Odśwież Imperium ⟳ albo wejdź na Stocznię/Obronę tej planety.</div>` : ''}
                </div>`;
            },
            // [v54.662] Pasywny odczyt całego Podglądu Imperium (page=standalone&component=empire).
            //   Jedna strona zamiast trzech: BADANIA (account-wide z wiersza „Suma" #planet0),
            //   POZIOMY BUDYNKÓW (per-planeta → MAX na koncie), FŻ-BUDYNKI i FŻ-BADANIA
            //   (per-planeta → MAX). Zasila checklistę i prefill kalkulatora celów.
            //   100% pasywne — wyłącznie odczyt DOM, zero żądań.
            // [v54.815] externalDoc: opcjonalny sparsowany dokument (np. z fetch() strony Imperium w tle) —
            //   pozwala użyć TEJ SAMEJ, już zweryfikowanej logiki parsowania DOM bez faktycznej nawigacji.
            //   Gdy podany, pomijamy sprawdzanie window.location.href (bo to nie jest bieżąca strona).
            readEmpire: function(externalDoc) {
                if (!externalDoc && !/component=empire/i.test(window.location.href)) return false;
                let root = (externalDoc || document).getElementById('empire');
                if (!root) return false;
                // [55.021] Strona Imperium dorysowuje tabelę planet skryptem gry — odczyt bywał wywołany PRZED nią i już się nie powtarzał
                //   („W budowie” puste mimo kolejek, poziomy / produkcja z Imperium nieświeże). Pusta tabela → ponów co 0,7 s (do ~15 s).
                if (!externalDoc && !root.querySelector('.planet[id]:not(#planet0) .values')) {
                    const P = this; P._empRetry = (P._empRetry || 0) + 1;
                    if (P._empRetry <= 22 && !P._empRetryT) P._empRetryT = setTimeout(() => { P._empRetryT = null; App.Core.guard('passive.readEmpireRetry', () => { if (P.readEmpire()) { try { App.UI.renderStats(); } catch (_) { /* odśw. */ } } }); }, 700);
                    return false;
                }
                this._empRetry = 0;

                const RES_MAP = {
                    '113':'energy_tech','120':'laser_tech','121':'ion_tech','114':'hyper_tech','122':'plasma_tech',
                    '106':'espionage','108':'computer','124':'astro','123':'irn','199':'gravity',
                    '115':'comb_drive','117':'imp_drive','118':'hyper_drive','109':'weapons','110':'shields','111':'armor'
                };
                const BUILD_MAP = {
                    '1':'m_mine','2':'c_mine','3':'d_synth','4':'solar','12':'fusion','22':'m_store','23':'c_store','24':'d_store',
                    '14':'robo','15':'nanite','21':'shipyard','31':'lab','33':'terra','44':'silo',
                    '41':'lunar_base','42':'phalanx','43':'jump_gate'   // [v54.669] budynki księżycowe (zakładka Księżyce)
                };

                const cellId  = (el) => ((el.className || '').trim().split(/\s+/)[0] || '');
                const cellVal = (el) => {
                    let raw = (el.textContent || '').replace(/\u00a0/g, ' ').trim();
                    if (/^ø/i.test(raw)) return NaN;                 // wiersz „Suma" budynków = średnia, pomijamy
                    // [v54.822] FIX: gdy budynek ma aktywną kolejkę, gra pokazuje "43(44)" — obecny(docelowy).
                    //   Dawny strip non-digit zlepiał to w jedną liczbę "4344" (poziom budynku raczej nigdy nie
                    //   przekracza kilkudziesięciu, więc to nie kwestia separatora tysięcy — level-cell zawsze
                    //   ma tu małą liczbę). Bierzemy TYLKO wiodącą liczbę, czyli poziom OBECNY, nie docelowy.
                    let m = raw.match(/^-?\d+/);
                    let n = m ? parseInt(m[0], 10) : NaN;
                    return isNaN(n) ? NaN : n;
                };

                let storedRes = App.Storage.get('ogc_research_levels', {});
                let lfStore   = App.Storage.get('ogc_lf_buildings', { activeLF: 0, buildings: {} });
                if (!lfStore.buildings) lfStore.buildings = {};
                let changed = false;

                // [v54.799] Wyciąga koordynaty planety z bloku `.planet` (kilka wariantów DOM, bo Empire
                //   bywa różnie renderowany między patchami). Zwraca np. "[1:322:15]" (+ "m" dla księżyca)
                //   albo null jeśli się nie uda — wtedy po prostu pomijamy tę planetę w rekoncyliacji
                //   „W budowie" (reszta funkcji — maxy na koncie — działa jak dotychczas, bez regresji).
                const coordsOfPlanet = (p) => {
                    try {
                        let el = p.querySelector('.planet-koords') || p.querySelector('[class*="koords"]');
                        let txt = el ? el.textContent : '';
                        if (!txt) txt = p.getAttribute('data-coords') || p.getAttribute('data-planet-coordinates') || '';
                        if (!txt) { let m = (p.textContent || '').match(/\[(\d{1,2}:\d{1,4}:\d{1,3})\]/); if (m) txt = m[0]; }
                        let cm = txt.match(/(\d{1,2}):(\d{1,4}):(\d{1,3})/);
                        if (!cm) return null;
                        let isMoon = /moon/i.test(p.className || '') || /moon/i.test(txt);
                        return '[' + cm[1] + ':' + cm[2] + ':' + cm[3] + ']' + (isMoon ? 'm' : '');
                    } catch (e) { return null; }
                };

                // 1) BADANIA (account-wide) — z wiersza Suma (#planet0) to realne poziomy.
                let techMaxRaw = {};   // [v54.799] raw id -> poziom, do rekoncyliacji „W budowie"
                let sumNode = root.querySelector('#planet0 .values.research.groupresearch')
                           || root.querySelector('.values.research.groupresearch');
                if (sumNode) {
                    sumNode.querySelectorAll(':scope > div').forEach(d => {
                        let rawId = cellId(d);
                        let key = RES_MAP[rawId]; if (!key) return;
                        let v = cellVal(d); if (isNaN(v)) return;
                        if (storedRes[key] !== v) { storedRes[key] = v; changed = true; }
                        techMaxRaw[rawId] = v;
                    });
                }

                // [v54.669] 1b) PRODUKCJA GODZINOWA (total) — z tooltipów wiersza Suma w sekcji Surowce.
                //   data-tooltip-title zawiera „Godzinne wydobycie: N". id 1=metal, 2=kryształ, 3=deuter.
                //   Metal/kryształ to jedyne źródła → dokładne. Deuter = BRUTTO (bez zużycia fuzji).
                //   Zapisujemy do ogc_empire_prod {m,c,d,ts} — kalkulator preferuje to nad nieświeżym snapshotem.
                try {
                    let supRoot = root.querySelector('#planet0 .values.supply.groupsupply');
                    if (supRoot) {
                        const hourlyOf = (cls) => {
                            // [v54.802] FIX: ':scope > div.' + cls generuje nieprawidłowy selektor CSS,
                            //   gdy cls zaczyna się cyfrą (np. "div.1") — przeglądarka rzuca SyntaxError
                            //   (łapany wyżej przez catch, więc błąd był całkowicie cichy, produkcja
                            //   godzinowa z Imperium nigdy się nie zapisywała). Uwaga: w wierszu Suma
                            //   (#planet0) komórki metal/kryształ/deuter mają DODATKOWĄ klasę
                            //   "tooltipRight" PRZED numerem id (np. class="tooltipRight 1 even"),
                            //   więc nie można też polegać na pierwszym tokenie className (cellId) —
                            //   używamy classList.contains(), który przyjmuje dowolny token (także
                            //   zaczynający się cyfrą) i nie jest selektorem CSS.
                            let el = null;
                            for (let i = 0; i < supRoot.children.length; i++) {
                                let c = supRoot.children[i];
                                if (c.classList && c.classList.contains(cls)) { el = c; break; }
                            }
                            if (!el) return 0;
                            let tip = el.getAttribute('data-tooltip-title') || '';
                            let m = tip.match(/Godzinne wydobycie:[^\d]*([\d.\u00a0 ]+)/);
                            if (!m) return 0;
                            let n = parseInt(m[1].replace(/[^\d]/g, ''), 10);
                            return isNaN(n) ? 0 : n;
                        };
                        let pm = hourlyOf('1'), pc = hourlyOf('2'), pd = hourlyOf('3');
                        if (pm > 0 || pc > 0 || pd > 0) {
                            App.Storage.set('ogc_empire_prod', { m: pm, c: pc, d: pd, ts: Date.now() });
                            App.Logger.info('readEmpire.prod', { m: pm, c: pc, d: pd });
                        }
                    }
                } catch (ePr) {}

                // Planety bez wiersza Suma.
                let planets = Array.prototype.filter.call(
                    root.querySelectorAll('.planet'),
                    p => p.id && p.id !== 'planet0'
                );

                // 2) BUDYNKI (per-planeta) — MAX poziom na całym koncie (najlepiej rozwinięta planeta).
                let buildMax = {};
                let buildPerPlanet = {};   // [v54.799] coords -> {rawId: poziom}, do rekoncyliacji „W budowie"
                // [v54.823] Imperium pokazuje "43(44)" dla budynku z aktywną kolejką (obecny(docelowy)).
                //   Zbieramy to tutaj, żeby po pętli DODAĆ/ZAKTUALIZOWAĆ wpis w „W budowie" dla KAŻDEJ
                //   planety naraz — bez potrzeby osobnego wejścia na Surowce/Stocznię tej planety.
                //   Usuwanie ukończonych pozycji nadal robi reconcileInProduction() (bez zmian, niżej).
                let inProgressBuild = []; // {coords, rawId, fromLevel, toLevel}
                // [v54.828] Obrona ("defence"/"groupdefence" — pisownia brytyjska w DOM gry!) pokazuje
                //   aktualną liczbę + osobny <span class="active"> z ilością W TOKU budowy (nie "X(Y)" jak
                //   budynki). Format: <div class="401 even">725.547<img ...><span class="active">47749</span></div>.
                //   Zbieramy PEŁNY aktualny stan produkcji obrony na WSZYSTKICH planetach — dzięki temu możemy
                //   nie tylko DODAWAĆ nowe pozycje, ale i USUWAĆ ukończone (czego reconcileInProduction nie
                //   robi dla obrony/statków, bo są liczone sztukami, nie poziomami).
                let activeDefense = {}; // coords -> {rawId: ilość w toku}
                planets.forEach(p => {
                    let coords = coordsOfPlanet(p);
                    let perP = coords ? (buildPerPlanet[coords] = buildPerPlanet[coords] || {}) : null;
                    p.querySelectorAll('.values.supply.groupsupply > div, .values.station.groupstation > div').forEach(d => {
                        let rawId = cellId(d);
                        let key = BUILD_MAP[rawId]; if (!key) return;
                        let v = cellVal(d); if (isNaN(v)) return;
                        if (buildMax[key] === undefined || v > buildMax[key]) buildMax[key] = v;
                        if (perP) perP[rawId] = v;
                        if (coords) {
                            let rawTxt = (d.textContent || '').replace(/\s+/g, ' ').trim();
                            let pm = rawTxt.match(/^\d+\((\d+)\)/);
                            if (pm) {
                                let toLvl = parseInt(pm[1], 10);
                                if (toLvl > v) inProgressBuild.push({ coords: coords, rawId: rawId, fromLevel: v, toLevel: toLvl });
                            }
                        }
                    });
                    if (coords) {
                        p.querySelectorAll('.values.defence.groupdefence > div').forEach(d => {
                            let rawId = cellId(d);
                            let activeSpan = d.querySelector('span.active');
                            if (!activeSpan) return;
                            let qty = parseInt((activeSpan.textContent || '').replace(/[^\d]/g, ''), 10);
                            if (qty > 0) {
                                activeDefense[coords] = activeDefense[coords] || {};
                                activeDefense[coords][rawId] = qty;
                            }
                        });
                    }
                });
                try {
                    let ipStoreD = App.Storage.get(App.Features.Passive.IN_PROD_KEY, { updatedAt: 0, items: {} });
                    let ipChangedD = false;
                    // [v54.838] FIX: v54.828 zapisywał obronę pod component 'defenses' (l.mn.), a odczyt strony Obrony
                    //   (readInProduction) używa 'defense' (l.poj., = cfg.type). Ta sama partia trafiała do „W budowie"
                    //   DWA razy (podwójne punkty), a finishAt dostawał tylko pierwszy wpis. Teraz Imperium używa tego
                    //   samego klucza co strona, a stare wpisy 'defenses' (v54.828-836) są tu przenoszone na 'defense'.
                    Object.keys(ipStoreD.items).forEach(k => {
                        let it = ipStoreD.items[k];
                        if (it && it.component === 'defenses') {
                            let nk = it.coords + '|defense|' + it.id;
                            if (!ipStoreD.items[nk]) { it.component = 'defense'; ipStoreD.items[nk] = it; }
                            delete ipStoreD.items[k]; ipChangedD = true;
                        }
                    });
                    let allCoordsSeen = {}; planets.forEach(p => { let c = coordsOfPlanet(p); if (c) allCoordsSeen[c] = 1; });
                    // Usuń wpisy obrony dla planet, które właśnie widzimy w Imperium, jeśli już nie są aktywne (ukończone/anulowane).
                    Object.keys(ipStoreD.items).forEach(k => {
                        let it = ipStoreD.items[k];
                        if (it && it.component === 'defense' && allCoordsSeen[it.coords]) {
                            let stillActive = activeDefense[it.coords] && activeDefense[it.coords][it.id] > 0;
                            if (!stillActive && !App.Features.Passive._pqConfirms(it)) { delete ipStoreD.items[k]; ipChangedD = true; }   // [v54.850] jeśli gra potwierdza partię, brak w Imperium nie znaczy „ukończona"
                        }
                    });
                    // Dodaj/zaktualizuj aktywne.
                    Object.keys(activeDefense).forEach(coords => {
                        Object.keys(activeDefense[coords]).forEach(rawId => {
                            let qty = activeDefense[coords][rawId];
                            let ck = App.Features.Passive._ipResolveKey(rawId); if (!ck) return;
                            let cfg = App.Config.costs[ck]; if (!cfg) return;
                            let cost = App.Features.Passive.ipCostUnits(rawId, qty); if (!cost) return;
                            let mapKey = coords + '|defense|' + rawId;
                            let ex = ipStoreD.items[mapKey];
                            if (!ex || ex.count !== qty) {
                                ipStoreD.items[mapKey] = {
                                    component: 'defense', id: rawId, kind: 'defense', coords: coords,
                                    name: cfg.name || ('#' + rawId), fromLevel: 0, toLevel: 0, count: qty,
                                    m: cost.m, c: cost.c, d: cost.d,
                                    points: App.Features.Passive.ipPoints(cost.m, cost.c, cost.d)
                                };
                                ipChangedD = true;
                            }
                        });
                    });
                    if (ipChangedD) { ipStoreD.updatedAt = Date.now(); App.Storage.set(App.Features.Passive.IN_PROD_KEY, ipStoreD); changed = true; }
                } catch (eDef) { App.Logger.error('readEmpire.activeDefense', eDef); }
                if (inProgressBuild.length) {
                    try {
                        const SUPPLIES_IDS = { '1':1,'2':1,'3':1,'4':1,'12':1,'22':1,'23':1,'24':1 };
                        const FACILITIES_IDS = { '14':1,'15':1,'21':1,'31':1,'33':1,'41':1,'42':1,'43':1,'44':1 };
                        let ipStore = App.Storage.get(App.Features.Passive.IN_PROD_KEY, { updatedAt: 0, items: {} });
                        let ipChanged = false;
                        inProgressBuild.forEach(ib => {
                            let ck = App.Features.Passive._ipResolveKey(ib.rawId); if (!ck) return;
                            let cfg = App.Config.costs[ck]; if (!cfg) return;
                            let cost = App.Features.Passive.ipCostLevels(ck, ib.fromLevel, ib.toLevel); if (!cost) return;
                            let component = SUPPLIES_IDS[ib.rawId] ? 'supplies' : (FACILITIES_IDS[ib.rawId] ? 'facilities' : null);
                            if (!component) return;
                            let mapKey = ib.coords + '|' + component + '|' + ib.rawId;
                            let ex = ipStore.items[mapKey];
                            if (!ex || ex.toLevel !== ib.toLevel || ex.fromLevel !== ib.fromLevel) {
                                ipStore.items[mapKey] = {
                                    component: component, id: ib.rawId, kind: 'building', coords: ib.coords,
                                    name: cfg.name || ('#' + ib.rawId), fromLevel: ib.fromLevel, toLevel: ib.toLevel, count: 0,
                                    m: cost.m, c: cost.c, d: cost.d,
                                    points: App.Features.Passive.ipPoints(cost.m, cost.c, cost.d)
                                };
                                ipChanged = true;
                            }
                        });
                        if (ipChanged) { ipStore.updatedAt = Date.now(); App.Storage.set(App.Features.Passive.IN_PROD_KEY, ipStore); changed = true; }
                    } catch (eIb) { App.Logger.error('readEmpire.inProgressBuild', eIb); }
                }
                Object.keys(buildMax).forEach(k => {
                    if (storedRes[k] !== buildMax[k]) { storedRes[k] = buildMax[k]; changed = true; }
                });

                // 3) FŻ-BADANIA (per-planeta) — MAX → ogc_research_levels['lf_<id>'].
                let lfResMaxRaw = {};      // [v54.799] raw id -> max poziom (fallback)
                let lfResPerPlanet = {};   // [v54.801] coords -> {raw id -> poziom} — badania FŻ SĄ per-planeta
                let lfRes0PerPlanet = {};  // [v54.858] coords -> {raw id: 1} — odblokowane na poziomie 0 (Amortyzacja)
                planets.forEach(p => {
                    let coords = coordsOfPlanet(p);
                    let perP = coords ? (lfResPerPlanet[coords] = lfResPerPlanet[coords] || {}) : null;
                    p.querySelectorAll('[class*="grouplifeform"][class*="research"] > div').forEach(d => {
                        let id = cellId(d); if (!/^1\d{4}$/.test(id)) return;
                        let v = cellVal(d); if (isNaN(v)) return;
                        let key = 'lf_' + id;
                        if (v === 0 && coords && d.querySelector('a[onclick*="doUpgrade"], a[href*="upgrade"]')) (lfRes0PerPlanet[coords] = lfRes0PerPlanet[coords] || {})[id] = 1;   // [v54.858]
                        if (storedRes[key] === undefined || v > storedRes[key]) { storedRes[key] = v; changed = true; }
                        if (lfResMaxRaw[id] === undefined || v > lfResMaxRaw[id]) lfResMaxRaw[id] = v;
                        if (perP) perP[id] = v;
                    });
                });

                // 4) FŻ-BUDYNKI (per-planeta) — MAX → ogc_lf_buildings.buildings[<id>].
                //    [v54.739] AKTYWNA rasa per-planeta = grupa budynków z KLIKALNYM <a doUpgrade>
                //    (nieaktywne rasy = <span class="disabled">). Zbieramy zbiór aktywnych ras konta,
                //    żeby ROI pokazywał tylko obecny build, nie pozostałości po starych rasach.
                let lfGroupTotals = { 1: 0, 2: 0, 3: 0, 4: 0 };
                let activeRaceCnt = { 1: 0, 2: 0, 3: 0, 4: 0 };
                let lfbPerPlanet = {};   // [v54.799] coords -> {rawId: poziom}, do rekoncyliacji „W budowie"
                planets.forEach(p => {
                    let planetActive = {};
                    let coords = coordsOfPlanet(p);
                    let perP = coords ? (lfbPerPlanet[coords] = lfbPerPlanet[coords] || {}) : null;
                    p.querySelectorAll('[class*="grouplifeform"][class*="buildings"] > div').forEach(d => {
                        let id = cellId(d); if (!/^1\d{4}$/.test(id)) return;
                        let lfNum = parseInt(id[1], 10);
                        if (lfNum >= 1 && lfNum <= 4 && d.querySelector('a[onclick*="doUpgrade"]')) planetActive[lfNum] = true;
                        let v = cellVal(d); if (isNaN(v)) return;
                        if (lfNum >= 1 && lfNum <= 4) lfGroupTotals[lfNum] += v;
                        if (lfStore.buildings[id] === undefined || v > lfStore.buildings[id]) { lfStore.buildings[id] = v; changed = true; }
                        if (perP) perP[id] = v;
                    });
                    for (let k in planetActive) activeRaceCnt[k]++;
                });
                // Zbiór aktywnych ras = klikalny budynek na ≥1 planecie. Brak sygnału → fallback po sumie poziomów.
                let activeRaces = [];
                for (let k = 1; k <= 4; k++) if (activeRaceCnt[k] > 0) activeRaces.push(k);
                let domLF = 0;
                if (activeRaces.length) {
                    let domC = -1; for (let k = 1; k <= 4; k++) { if (activeRaceCnt[k] > domC) { domC = activeRaceCnt[k]; domLF = k; } }
                } else {
                    let domVal = -1; for (let k = 1; k <= 4; k++) { if (lfGroupTotals[k] > domVal) { domVal = lfGroupTotals[k]; domLF = k; } }
                    if (domVal > 0) activeRaces = [domLF];
                }
                if (activeRaces.length) {
                    let prevAR = App.Storage.get('ogc_lf_active_races', []);
                    if (JSON.stringify(prevAR) !== JSON.stringify(activeRaces)) App.Storage.set('ogc_lf_active_races', activeRaces);
                }
                if (domLF > 0 && lfStore.activeLF !== domLF) { lfStore.activeLF = domLF; changed = true; }

                if (changed) {
                    App.Storage.set('ogc_research_levels', storedRes);
                    App.Storage.set('ogc_lf_buildings', lfStore);
                }

                // [v54.799] Rekoncyliacja „W budowie" — CAŁKOWICIE PASYWNA (dane już wyciągnięte wyżej
                //   z odczytu DOM strony Imperium, zero dodatkowych żądań). Uruchamia się automatycznie
                //   za każdym razem, gdy naturalnie odwiedzasz Imperium — usuwa z kolejki pozycje, które
                //   w międzyczasie się wybudowały, bez potrzeby klikania ⟳ ani wchodzenia na każdą planetę.
                // [v54.858] Amortyzacja: świeże poziomy per planeta (kopalnie, budynki FŻ, badania FŻ) z tego samego odczytu Imperium.
                try {
                    const fm = {}, put = (c, k, v) => { if (c && v && Object.keys(v).length) (fm[c] = fm[c] || {})[k] = v; };
                    Object.keys(buildPerPlanet).forEach(c => { const b = buildPerPlanet[c] || {}, mn = {}; ['1', '2', '3'].forEach(id => { if (b[id] != null) mn[id] = b[id]; }); put(c, 'mines', mn); });
                    Object.keys(lfbPerPlanet).forEach(c => put(c, 'lfb', lfbPerPlanet[c]));
                    Object.keys(lfResPerPlanet).forEach(c => put(c, 'lft', lfResPerPlanet[c]));
                    Object.keys(lfRes0PerPlanet).forEach(c => put(c, 'lft0', lfRes0PerPlanet[c]));
                    if (App.Features.Amort) App.Features.Amort.noteFresh(fm);
                } catch (eAf) { App.Logger.error('readEmpire.amortFresh', eAf); }
                try {   // [v54.889] poziomy magazynów (22/23/24) → lista planet MT (pojemność magazynów każdej planety)
                    const R = App.Storage.get('ogc_planet_resources', {}) || {}; let ch = false;
                    Object.keys(buildPerPlanet).forEach(c => { const b = buildPerPlanet[c] || {}; ['22', '23', '24'].forEach(id => { if (b[id] != null && R[c]) { R[c].bld = Object.assign({}, R[c].bld || {}); if (R[c].bld[id] !== b[id]) { R[c].bld[id] = b[id]; ch = true; } } }); });
                    if (ch) App.Storage.set('ogc_planet_resources', R);
                } catch (eSt) { App.Logger.error('readEmpire.storage', eSt); }
                try {   // [v54.952] PEŁNE poziomy budynków + liczba obrony każdej planety / księżyca → Rozkład punktów (ogc_empire_bld).
                    //   Osobny klucz, nie ogc_planet_resources — tam wpis bez stanu surowców dałby fałszywe paski magazynów (0%).
                    const EB = App.Storage.get('ogc_empire_bld', {}) || {}, now = Date.now();
                    planets.forEach(p => {
                        const c = coordsOfPlanet(p); if (!c || !buildPerPlanet[c]) return; const def = {};
                        p.querySelectorAll('.values.defence.groupdefence > div').forEach(d => {   // stan = pierwszy węzeł tekstowy („725.547”), bez <span class="active"> (w toku)
                            // [55.002] cały tekst komórki bez znaczników „w toku” (.active) — same węzły tekstowe gubiły cyfry schowane w <span> (100 222 → 200)
                            const id = cellId(d), cl = d.cloneNode(true); cl.querySelectorAll('.active, .undermark, .overmark').forEach(x => x.remove()); const tn = (cl.textContent || '').trim().split(/\s+/)[0] || '', n = parseInt(String(tn).replace(/[^\d]/g, ''), 10);
                            if (id && n > 0) def[id] = n; });
                        EB[c] = { bld: Object.assign({}, buildPerPlanet[c]), lfb: Object.assign({}, lfbPerPlanet[c] || {}), def: def, ts: now };
                    });
                    App.Storage.set('ogc_empire_bld', EB);
                } catch (eEb) { App.Logger.error('readEmpire.empireBld', eEb); }
                try {
                    let storedLike = {};
                    let allCoords = {};
                    Object.keys(buildPerPlanet).forEach(c => allCoords[c] = true);
                    Object.keys(lfbPerPlanet).forEach(c => allCoords[c] = true);
                    Object.keys(allCoords).forEach(c => { storedLike[c] = { bld: buildPerPlanet[c] || {}, lfb: lfbPerPlanet[c] || {} }; });
                    if (App.Features.Passive.reconcileInProduction(storedLike, techMaxRaw, lfResMaxRaw, lfResPerPlanet)) changed = true;
                } catch (eRec) { App.Logger.error('readEmpire.reconcile', eRec); }

                App.Logger.info('readEmpire', {
                    builds: Object.keys(buildMax).length,
                    lfBuild: Object.keys(lfStore.buildings).length,
                    activeLF: lfStore.activeLF, changed: changed
                });
                return changed;
            },
            _watchPageContent: function() {
                const cnt = document.getElementById('cnt') || document.getElementById('content') || document.getElementById('middle');
                if (!cnt) return false;
                let _lastRead = 0;
                const obs = new MutationObserver(App.Utils.debounce(() => {
                    setTimeout(() => App.Core.guard('passive.pageContent', () => {
                        if (Date.now() - _lastRead < 2000) return;
                        _lastRead = Date.now();
                        let updated = false;
                        if (App.Features.Passive.readCurrentPlanetResources()) updated = true;
                        if (App.Features.Passive.readLFBonuses()) updated = true;
                        if (App.Features.Passive.readLifeformBuildings()) updated = true;
                        if (App.Features.Passive.readResearches()) updated = true;
                        if (App.Features.Passive.readInProduction()) updated = true;
                        if (App.Features.Passive.readEmpire()) updated = true;
                        if (updated) { App.UI.renderStats(); if (App.Checklist) App.Checklist.updateButton(); }
                    }), 600);
                }, 500));
                obs.observe(cnt, { childList: true, subtree: true });
                App.State.observers.push(obs);
                return true;
            },
            _waitAndSetup: function(selector, setupFn) {
                if (document.querySelector(selector) || document.getElementById(selector.replace('#',''))) { setupFn(); return; }
                const waiter = new MutationObserver(App.Utils.debounce(() => { if (document.querySelector(selector)) { waiter.disconnect(); setupFn(); } }, 200));
                waiter.observe(document.body, { childList: true, subtree: true });
                App.State.observers.push(waiter);
            },
            setup: function() {
                // Render z cache NATYCHMIAST (bez okresowego auto-refreshu). Odświeżanie surowców
                //   imperium: przycisk ⟳ (na żądanie) + bieżąca planeta z natywnego DOM. Brak fetcha w tle.
                App.Features.Passive._waitAndSetup('#cnt', App.Features.Passive._watchPageContent);

                document.addEventListener('click', (e) => {
                    if (e.target.closest('.smallplanet, .planetlink, #planetList a, .planet-name, [id^="planet-"]')) {
                        // tylko aktualna planeta z natywnego DOM (bez sieci, bez fetcha imperium)
                        setTimeout(() => { if (App.Features.Passive.readCurrentPlanetResources()) App.UI.renderStats(); }, 800);
                    }
                }, { capture: true, passive: true });

                setTimeout(() => {
                    App.Features.Passive.readCurrentPlanetResources();
                    App.Features.Passive.readLFBonuses();
                    App.Features.Passive.readLifeformBuildings();
                    App.Features.Passive.readResearches();         // [v54.733] także na starcie — strony FŻ ładują się bez mutacji #cnt
                    App.Features.Passive.readInProduction();        // [v54.796] kolejki budowy → kafel „W budowie"
                    App.Features.Passive.rebuildEmpireTotals();   // z cache
                    App.UI.renderStats();                          // pokaz natychmiast (cache)

                    // [v54.654] Imperium TYLKO NA ŻĄDANIE — bez automatycznego fetcha sieciowego na starcie.
                    //   Na starcie korzystamy z cache (rebuildEmpireTotals wyżej) + pasywnego odczytu OGLight
                    //   (window.ogl.db — bez sieci). Świeże dane z serwera pobiera użytkownik przyciskiem ⟳.
                    App.Features.Passive.readFromOGLight();
                    App.UI.renderStats();
                }, 300);

                // [v54.733] Strony FŻ (lfresearch/lfbuildings) bywają renderowane z opóźnieniem — ponów odczyt raz.
                setTimeout(() => {
                    let u = false;
                    if (App.Features.Passive.readLifeformBuildings()) u = true;
                    if (App.Features.Passive.readResearches()) u = true;
                    if (App.Features.Passive.readInProduction()) u = true;
                    if (u) App.UI.renderStats();
                }, 1600);

                // [v54.662] Podgląd Imperium (page=standalone&component=empire) nie ma #cnt — własny hook.
                //   Pasywnie zbiera budynki/badania/FŻ ze wszystkich planet w jednym przejściu.
                if (/component=empire/i.test(window.location.href)) {
                    App.Features.Passive._waitAndSetup('#empire', function() {
                        App.Core.guard('passive.empire', function() {
                            if (App.Features.Passive.readEmpire()) {
                                App.UI.renderStats();
                                if (App.Checklist) App.Checklist.updateButton();
                            }
                        });
                    });
                }
            }
        }
    };
