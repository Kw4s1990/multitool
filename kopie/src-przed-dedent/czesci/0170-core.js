    // ============================================================
    // CORE — główna pętla silnika, kalkulator satelit, garbage collector
    //   engine          — tick co 1s: renderowanie lotów, aktualizacja zegara
    //   updateSatCalc   — kalkulator satelit solarnych (działa niezależnie od ukrycia floty)
    //   parseLifeformsData — odczyt danych Lifeforms
    //   garbageCollector— czyszczenie wygasłych wpisów z localStorage
    // ============================================================
    App.Core = {
        // Bezpieczne wykonanie — łapie wyjątki, loguje i zwraca fallback,
        // żeby błąd jednego parsera nie zatrzymywał timerów ani nie psuł panelu.
        guard: function(label, fn, fallback) {
            try { return fn(); }
            catch (e) { App.Logger.error(label, e); return fallback; }
        },
        engine: function(forceRender = false) {
            if (App.State.isGroupDragging) return;
            if (!forceRender && document.hidden) return;
            if (!App.State._sqAt || Date.now() - App.State._sqAt > 2000) { App.State._sqAt = Date.now(); try { App.UI.syncStateSquare(); } catch (e) { /* kwadracik to dodatek */ } }
            let absoluteNowUnix = Math.floor(Date.now() / 1000) + App.State.serverUnixOffset;
            if (App.State.ui.serverTimeSpan) App.State.ui.serverTimeSpan.innerText = App.Utils.formatClock(absoluteNowUnix);
            document.title = App.State._origTitle || document.title; // [v54.55]

            // [v54.677] Zliczaj ekspedycje z zakładki Wiadomości→Ekspedycje (pewne źródło), niezależnie od lotów.
            App.Features.Passive.tallyExpeditionMessages();

            // [v54.829] Sidebar "kolejka budowy" — dokładny czas zakończenia (widoczny na każdej stronie).
            //   Lekki DOM-query co sekundę (tylko gdy sidebar box faktycznie istnieje, patrz selektor w środku).
            if (App.Features.Passive.readSidebarBuildQueue()) App.State._ipNeedsRerender = true;
            try { App.Features.Diagnostics.tick(); } catch (eDg) {}   // [v54.846] różnice w kolejce → oś czasu nagrania
            // Auto-usuń pozycje "W budowie", których finishAt już minął — bez czekania na kolejne
            // odświeżenie Imperium. Tanie porównanie liczb, więc bezpieczne co sekundę.
            try {
                let ipStore = App.Storage.get(App.Features.Passive.IN_PROD_KEY, { updatedAt: 0, items: {} });
                let now = App.Features.Passive._srvNowMs(), removedAny = false;   // [v54.840] finishAt jest w czasie serwera
                Object.keys(ipStore.items).forEach(k => {
                    let it = ipStore.items[k];
                    if (!(it && it.finishAt && now >= it.finishAt)) return;
                    // [55.023] pozycja poziomowa obejmująca kilka poziomów/partii (np. Magma 23→25): finishAt = koniec AKTYWNEGO wpisu —
                    //   nie kasujemy całości, tylko zdejmujemy ukończony poziom (fromLevel+1), przeliczamy koszt/punkty i czyścimy finishAt (odświeży go następny odczyt kolejki)
                    let fL = parseInt(it.fromLevel, 10), tL = parseInt(it.toLevel, 10);
                    if (!(+it.count > 0) && isFinite(fL) && isFinite(tL) && tL - fL > 1) {
                        const P = App.Features.Passive, ck = P._ipResolveKey(it.id), cost = ck ? P.ipCostLevels(ck, fL + 1, tL) : null;
                        it.fromLevel = fL + 1; delete it.finishAt;
                        if (cost) { it.m = cost.m; it.c = cost.c; it.d = cost.d; it.points = P.ipPoints(cost.m, cost.c, cost.d); }
                        removedAny = true; return;
                    }
                    delete ipStore.items[k]; removedAny = true;
                });
                if (removedAny) { ipStore.updatedAt = Date.now(); App.Storage.set(App.Features.Passive.IN_PROD_KEY, ipStore); App.State._ipNeedsRerender = true; }
            } catch (eExp) {}
            if (App.State._ipNeedsRerender) { App.State._ipNeedsRerender = false; App.UI.renderStats(); }

            if (App.Storage.getBool('ogc_hide_fleet', false)) {
                if (App.State.lastRenderedHTML !== "" || forceRender) { App.State.ui.content.innerHTML = ""; App.State.lastRenderedHTML = ""; App.State.lastStructSig = ""; }
                // Kalkulator satelit działa niezależnie od ukrycia floty
                App.Core.updateSatCalc();
                return;
            }

            let savedFlights = App.Storage.get('ogame_live_flights_v35', []);

            if (savedFlights.length === 0) {
                const emptyMsg = `<div style="padding:15px; margin:10px; text-align:center; color:#ff9f5a; border:1px dashed #ff9f5a; border-radius:4px; background:rgba(255,159,90,0.05); font-size:11px; line-height:1.5;"><div style="font-size:14px; margin-bottom:6px;">${App.I18N.t('warnEmpty')}</div>`;
                if (App.State.lastRenderedHTML !== emptyMsg || forceRender) { App.State.ui.content.innerHTML = emptyMsg; App.State.lastRenderedHTML = emptyMsg; App.State.lastStructSig = ""; }
                return;
            }

            let groups = {};
            savedFlights.forEach(f => {
                let mt = f.missionType || '0', key = mt + '_' + f.themeKey + '_' + (f.isReturn ? 'ret' : 'to');
                if (!groups[key]) {
                    let suffix = ''; if (mt !== '4' && f.themeKey !== 'hostile') suffix = f.isReturn ? ' - POWRÓT' : ' - DO CELU'; else if (mt === '4') suffix = f.isReturn ? ' - POWRÓT' : '';
                    groups[key] = { name: String(f.missionName || '').toUpperCase() + suffix, mt: mt, themeKey: f.themeKey, flights: [], totalCount: 0, completedCount: 0, maxArrival: 0, minArrival: Infinity };
                }
                groups[key].totalCount++;
                if (f.arrival >= absoluteNowUnix) {
                    groups[key].flights.push(f);
                    if (f.arrival > groups[key].maxArrival) groups[key].maxArrival = f.arrival;
                    if (f.arrival < groups[key].minArrival) groups[key].minArrival = f.arrival;
                } else { groups[key].completedCount++; }
            });

            let savedOrder = App.Storage.get('ogame_group_order', []), groupKeys = Object.keys(groups), orderChanged = false;
            // [v54.690] Sortowanie grup flot: pilność → typ misji → czas dolotu
            //   Kolejność: wróg (atak>szpieg>inne) → własny atak → szpieg →
            //   zbieraj → transport → stacjonuj → ekspedycja → kolonizuj → FŻ → reszta.
            //   W ramach jednej grupy loty posortowane wg czasu dolotu (najszybciej wracające pierwsze).
            const MISSION_PRIORITY = { '1':1,'6':2,'2':3,'9':4,'8':5,'3':6,'4':7,'15':8,'7':9,'17':10,'18':10 };
            let newKeys = groupKeys.filter(k => !savedOrder.includes(k));
            newKeys.sort((a, b) => {
                let gA = groups[a], gB = groups[b];
                // 1. Wrogie zawsze pierwsze
                if (gA.themeKey === 'hostile' && gB.themeKey !== 'hostile') return -1;
                if (gB.themeKey === 'hostile' && gA.themeKey !== 'hostile') return 1;
                // 2. Własne powroty przed wylotami w tej samej misji
                let retA = a.endsWith('_ret'), retB = b.endsWith('_ret');
                if (retA && !retB && gA.mt === gB.mt) return -1;
                if (retB && !retA && gA.mt === gB.mt) return 1;
                // 3. Priorytet misji
                let pA = MISSION_PRIORITY[gA.mt] || 50, pB = MISSION_PRIORITY[gB.mt] || 50;
                if (pA !== pB) return pA - pB;
                // 4. Wcześniejszy minArrival wyżej
                return gA.minArrival - gB.minArrival;
            });
            newKeys.forEach(k => { if (groups[k].themeKey === 'hostile') savedOrder.unshift(k); else savedOrder.push(k); orderChanged = true; });
            // Sortuj loty wewnątrz każdej grupy wg czasu dolotu (najszybciej pierwsze)
            groupKeys.forEach(k => { groups[k].flights.sort((a, b) => a.arrival - b.arrival); });
            if (orderChanged) App.Storage.set('ogame_group_order', savedOrder);
            groupKeys.sort((a, b) => savedOrder.indexOf(a) - savedOrder.indexOf(b));

            // ── Lekki podpis struktury ─────────────────────────────────────────
            // Jeśli nic strukturalnie się nie zmieniło (te same floty/grupy/zwinięcia/
            // recall), pomijamy budowę całego HTML i aktualizujemy tylko liczniki.
            // To odciąża telefon — ciężki render leci tylko przy realnej zmianie.
            let _colPrefix = App.State.isMiniView ? 'ogame_mini_col_' : 'ogame_live_col_';
            let _sig = (App.State.isMiniView ? 'M' : 'F') + '|' + new Date(absoluteNowUnix * 1000).getDate() + '|';
            groupKeys.forEach(k => {
                let g = groups[k];
                let col = App.Storage.getRaw(_colPrefix + k) === 'true' ? '1' : '0';
                _sig += k + ':' + g.flights.length + ',' + g.completedCount + ',' + g.totalCount + ',' + col + ',' + (g.maxArrival > absoluteNowUnix ? 1 : 0) + ';';
                g.flights.forEach(f => {
                    let r = App.State.recallTargets[f.uid];
                    if (typeof r === 'number') r = { clickUnix: r, targetUnix: 0 };
                    let rt = r ? (r.clickUnix + '/' + (r.targetUnix || 0) + '/' + (r.clickUnix > absoluteNowUnix ? 1 : 0)) : '';
                    _sig += f.uid + '|' + f.arrival + '|' + (f.isReturn ? 1 : 0) + '|' + (f.missionType || '') + '|' + f.themeKey + '|' + ((!f.isReturn && f.startTime > 0) ? 'g' : '') + '|' + (f._delay ? (f._delayType || 'D') : '') + '|' + rt + '#';
                });
            });

            if (_sig === App.State.lastStructSig && !forceRender) {
                App.Core.updateCountdowns(absoluteNowUnix);
                App.Core.updateSatCalc();
                return;
            }
            App.State.lastStructSig = _sig;

            let html = '';
            // [v54.629] Wariant B — wspólny builder wierszy flot dla FULL i MINI.
            // Dwie linie na lot: (1) odliczanie | trasa | godzina dolotu, (2) statki + surowce
            // + akcje (kopiuj/zawróć/FS). Kolorowy pasek po lewej = typ misji. Jeden builder
            // gwarantuje identyczne działanie funkcji w obu widokach.
            const buildRowsB = (flightsList, isMini) => {
                const sz = isMini
                    ? { cd: 12, cdw: 50, route: 10, clock: 10, info: 8, icon: 11, p1: '4px 8px 1px 8px', p2: '0 8px 4px 8px', ind: 50, sm: 7 }
                    : { cd: 13, cdw: 64, route: 11, clock: 11, info: 9, icon: 13, p1: '5px 10px 1px 9px', p2: '1px 10px 5px 9px', ind: 62, sm: 8 };
                let rowsHtml = `<table class="${isMini ? 'ogc-fleet-table-mini' : 'ogc-fleet-table'}" style="width:100%; border-collapse:collapse; table-layout:fixed;">`;
                flightsList.forEach(f => {
                    let theme = App.Config.themes[f.themeKey] || App.Config.themes['default'];
                    let detailsAttr = f.details ? f.details.replace(/"/g, '&quot;') : (f.missionName + (f.isReturn ? ' (Powrót)' : ''));
                    let iconHtml = f.iconUrl ? `<img src="${f.iconUrl}" title="${detailsAttr}" style="width:${sz.icon}px; height:${sz.icon}px; vertical-align:middle; margin-right:5px; border-radius:2px; cursor:help; ${f.isReturn ? 'filter:brightness(0.6)' : ''}">` : '';
                    let ogc = App.Utils.ogColor(f.missionType, f.themeKey);
                    let rowBg = App.Utils.ogBg(f.missionType, f.themeKey);
                    let clockColor = ogc;
                    let accent = ogc, borderL = `border-left:3px solid ${accent};`;
                    let dirArrow = f.isReturn ? '⟵' : '➔', arrowColor = f.isReturn ? 'rgba(255,255,255,0.4)' : ogc;
                    let rowOp = f.isReturn ? '0.72' : '1.0';
                    let originHtml = App.Utils.makeCoordsClickable(f.origin), destHtml = App.Utils.makeCoordsClickable(f.dest);

                    // ── Linia 2 (statki + surowce) — policz wcześniej, by ustalić dolną krawędź ──
                    let leftParts = [];
                    if (App.Storage.getBool('ogc_show_fleet_info', true)) {
                        let totalShips = f.shipsTotal || 0;
                        if (totalShips === 0 && f.details) f.details.split('\n').forEach(line => { let i = line.lastIndexOf(':'); if (i >= 0) totalShips += (parseInt(line.slice(i + 1).replace(/[^\d]/g, '')) || 0); });
                        let r = f.res || { m: 0, c: 0, d: 0 }, hasRes = (r.m + r.c + r.d) > 0;
                        if (totalShips > 0 || hasRes) {
                            let _copyTxt = (f.details || '');
                            if (hasRes) { let _rs = []; if (r.m > 0) _rs.push('Metal: ' + App.Utils.fmtNumber(r.m)); if (r.c > 0) _rs.push('Kryształ: ' + App.Utils.fmtNumber(r.c)); if (r.d > 0) _rs.push('Deuter: ' + App.Utils.fmtNumber(r.d)); _copyTxt += (_copyTxt ? '\n\n' : '') + _rs.join('\n'); }
                            let _copyEsc = _copyTxt.replace(/"/g, '&quot;').replace(/\n/g, '&#10;');
                            if (totalShips > 0) leftParts.push(`<span class="ogc-copy-fleet" data-copy="${_copyEsc}" title="${detailsAttr} — kliknij, by skopiować" style="color:#cbdcf0; cursor:pointer;">🚀 ${App.Utils.formatPretty(totalShips)} <span style="opacity:0.5; font-size:${sz.sm}px;">📋</span></span>`);
                            if (hasRes) {
                                let rp = [];
                                if (r.m > 0) rp.push(`<span style="color:#cbdcf0;">${App.Utils.fmtNumber(r.m)}</span>`);
                                if (r.c > 0) rp.push(`<span style="color:#5b9dff;">${App.Utils.fmtNumber(r.c)}</span>`);
                                if (r.d > 0) rp.push(`<span style="color:#3fd8ea;">${App.Utils.fmtNumber(r.d)}</span>`);
                                leftParts.push(`<span style="color:#5d7188;">📦</span> ${rp.join('<span style="color:#1c3450;"> / </span>')}`);
                            }
                        }
                    }
                    let actionParts = [];
                    if (f.recallId) actionParts.push(`<span class="ogc-recall-fleet" data-recall-id="${f.recallId}" title="Zawróć flotę" style="cursor:pointer; color:#ff9f5a; font-size:13px; line-height:1; display:inline-flex; align-items:center;">↩️</span>`);
                    if (!f.isReturn && f.startTime > 0) actionParts.push(`<span class="ogc-icon-btn ogame-recall-setup-btn" data-fuid="${f.uid}" data-fstart="${f.startTime}" data-farrival="${f.arrival}" title="Kalkulator zawracania / FS" style="cursor:pointer; color:#cbdcf0; font-size:13px; line-height:1; display:inline-flex; align-items:center;">⚙️<span style="font-size:9px; opacity:0.8; margin-left:1px;">FS</span></span>`);

                    let recallData = App.State.recallTargets[f.uid];
                    if (typeof recallData === 'number') recallData = { clickUnix: recallData, targetUnix: 0 };
                    let hasRecall = !!(recallData && recallData.clickUnix > absoluteNowUnix);
                    // [v54.651] Znacznik LATE/FAST ekspedycji — na POCZĄTKU linii 2 (przed 🚀), full+mini.
                    if (f._delay) {
                        let ds = f._delaySec || 0;
                        let dtxt = ds >= 3600 ? Math.floor(ds / 3600) + 'g ' + Math.floor((ds % 3600) / 60) + 'm' : ds >= 60 ? Math.floor(ds / 60) + 'm ' + (ds % 60) + 's' : ds + 's';
                        let early = f._delayType === 'early';
                        let col = early ? '#63e0a1' : '#ff6b7a';
                        let lbl = early ? 'FAST −' : 'LATE +';
                        let bg = early ? 'rgba(99,224,161,0.16)' : 'rgba(255,107,122,0.16)';
                        let bd = early ? 'rgba(99,224,161,0.5)' : 'rgba(255,107,122,0.5)';
                        let tip = early ? `Powrót szybszy o ${dtxt} niż czas bazowy` : `Powrót opóźniony o ${dtxt} względem czasu bazowego (możliwa czarna dziura)`;
                        leftParts.unshift(`<span title="${tip}" style="flex-shrink:0; font-size:${isMini ? 8 : 9}px; font-weight:700; color:${col}; background:${bg}; border:1px solid ${bd}; border-radius:3px; padding:0 5px; white-space:nowrap; letter-spacing:.04em;">${lbl}${dtxt}</span>`);
                    }

                    let hasLine2 = leftParts.length > 0 || actionParts.length > 0;

                    let bb = 'border-bottom:1px solid rgba(255,255,255,0.06);';
                    let l1b = (!hasRecall && !hasLine2) ? bb : '';
                    let rcb = (hasRecall && !hasLine2) ? bb : '';
                    let l2b = hasLine2 ? bb : '';

                    // ── Linia 1: odliczanie | trasa | godzina dolotu ──
                    rowsHtml += `<tr style="opacity:${rowOp};"><td style="${borderL}${l1b} padding:${sz.p1}; background:${rowBg};"><div style="display:flex; align-items:center; gap:8px;">`
                        + `<span class="ogc-cd" data-arr="${f.arrival}" style="font-family:monospace; font-size:${sz.cd}px; font-weight:600; color:${accent}; min-width:${sz.cdw}px; flex-shrink:0;"></span>`
                        + `<span style="flex:1; min-width:0; font-size:${sz.route}px; color:${theme.text}; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${iconHtml}<span style="color:#8298af;">${originHtml}</span> <span style="color:${arrowColor};">${dirArrow}</span> <span style="color:#dce9f6;">${destHtml}</span></span>`
                        + `<span style="font-family:monospace; font-size:${sz.clock}px; color:${clockColor}; flex-shrink:0;">${App.Utils.formatClock(f.arrival, absoluteNowUnix)}</span>`
                        + `</div></td></tr>`;

                    // ── Wiersz alertu zawracania (czerwony) ──
                    if (hasRecall) {
                        rowsHtml += `<tr style="opacity:${rowOp};"><td style="${borderL}${rcb} background-color:#13233a; padding:3px 9px;"><div style="display:flex; justify-content:space-between; align-items:center; color:#ff6b7a; font-weight:bold; font-size:${isMini ? 9 : 10}px;">`
                            + `<span style="display:flex; align-items:center;">⚠️ ZAWRÓĆ O: <span style="color:#fff; font-family:monospace; background:rgba(0,0,0,0.4); padding:1px 5px; border-radius:2px; margin:0 4px;">${App.Utils.formatDateAndClock(recallData.clickUnix)}</span><span style="color:#ff6b7a; font-weight:normal; font-size:${isMini ? 8 : 9}px;">(za <span class="ogc-cd" data-arr="${recallData.clickUnix}"></span>)</span>`
                            + `<span class="ogame-recall-delete-btn" data-fuid="${f.uid}" style="cursor:pointer; color:#fff; background:#ff6b7a; border:1px solid #ff6b7a; border-radius:3px; padding:0px 5px; margin-left:6px; font-size:${isMini ? 8 : 9}px;">❌</span></span>`
                            + `<span style="color:#63e0a1;">🛬 ${recallData.targetUnix > 0 ? App.Utils.formatDateAndClock(recallData.targetUnix) : 'Brak'}</span>`
                            + `</div></td></tr>`;
                    }

                    // ── Linia 2: statki + surowce (lewa) ... akcje (prawa) ──
                    if (hasLine2) {
                        let leftHtml = leftParts.join('<span style="margin:0 6px; color:#1c3450;">•</span>');
                        let actHtml = actionParts.length ? `<span style="margin-left:auto; display:flex; align-items:center; gap:9px; padding-left:8px; flex-shrink:0;">${actionParts.join('')}</span>` : '';
                        rowsHtml += `<tr style="opacity:${rowOp};"><td style="${borderL}${l2b} padding:${sz.p2}; background:${rowBg};"><div style="display:flex; align-items:center; flex-wrap:wrap; font-size:${sz.info}px; color:#8298af; line-height:1.5; padding-left:${sz.ind}px;">${leftHtml}${actHtml}</div></td></tr>`;
                    }
                });
                return rowsHtml + '</table>';
            };
            const generateFullRows = (flightsList) => buildRowsB(flightsList, false);
            const generateMiniRows = (flightsList) => buildRowsB(flightsList, true);

let groupList = [];
            groupKeys.forEach(k => {
                let group = groups[k]; group.flights.sort((a, b) => a.arrival - b.arrival);
                let theme = App.Config.themes[group.themeKey] || App.Config.themes['default'], isCollapsed = App.Storage.getRaw(App.State.isMiniView ? 'ogame_mini_col_' + k : 'ogame_live_col_' + k) === 'true', toggleIcon = isCollapsed ? '▶' : '▼';
                let headerLeftHtml = `<span style="color:${theme.arrow}; display:flex; align-items:center; gap:6px;"><span style="font-size:7px; color:${theme.arrow};">${toggleIcon}</span><span>${group.name}</span><span style="color:var(--t2); font-size:9px;">(${group.flights.length})</span></span>`;
                let completedHtml = group.completedCount > 0 ? `<span style="color:#8298af; font-size:10px; font-weight:normal; margin-right:8px; border-right:1px solid #0f1c2e; padding-right:8px;">${App.I18N.t('gDone')}: <span style="color:#63e0a1">${group.completedCount}</span> / ${group.totalCount}</span>` : '';

                // --- NOWA LOGIKA: PIERWSZA / OSTATNIA FLOTA ---
                let activeArrivals = group.flights.map(f => f.arrival).filter(a => a > absoluteNowUnix);
                let minArrival = activeArrivals.length > 0 ? Math.min(...activeArrivals) : group.maxArrival;

                let timeMode = localStorage.getItem('ogc_fleet_time_mode_' + k) || 'last';
                let displayArrival = timeMode === 'first' ? minArrival : group.maxArrival;
                let toggleIconText = timeMode === 'first' ? '⏳ Pierwsza' : '🔄 Ostatnia';

                let maxTimeHtml = displayArrival > absoluteNowUnix && displayArrival !== Infinity
                    ? `<span class="ogc-fleet-time-toggle" data-key="${k}" title="Kliknij, aby przełączyć (Pierwsza/Ostatnia)" style="cursor:pointer; color:#63e0a1; font-weight:600; font-family:monospace; font-size:10px; background:rgba(99,224,161,0.08); border:1px solid rgba(99,224,161,0.18); border-radius:4px; padding:2px 8px; white-space:nowrap; display:flex; align-items:center; gap:5px;"><span style="font-size:8px; color:rgba(255,255,255,0.4); text-transform:uppercase;">${toggleIconText}</span> 🛬 <span class="ogc-cd" data-arr="${displayArrival}"></span></span>`
                    : '';
                let gHtml = `<div class="flight-group" data-group-key="${k}" draggable="true">`;
                if (App.State.isMiniView) {
                    if (group.flights.length > 0 || group.completedCount < group.totalCount) {
                        gHtml += `<div class="group-header" data-key="${k}" style="border-left-color:${theme.arrow}; padding:5px 12px;">${headerLeftHtml}${maxTimeHtml || `<span style="color:rgba(255,255,255,0.3);font-size:9px;">${App.I18N.t('gDone')}</span>`}</div>`;
                        if (!isCollapsed) gHtml += group.flights.length > 0 ? generateMiniRows(group.flights) : `<div style="padding:4px 12px; color:rgba(255,255,255,0.2); font-size:9px;">${App.I18N.t('gDone')}</div>`;
                    }
                } else {
                    gHtml += `<div class="group-header" data-key="${k}" style="border-left-color:${theme.arrow}; padding:6px 12px;">${headerLeftHtml}<div style="display:flex; align-items:center;">${maxTimeHtml}${completedHtml}</div></div>`;
                    if (!isCollapsed) gHtml += group.flights.length > 0 ? generateFullRows(group.flights) : `<div style="padding:8px 12px; color:rgba(255,255,255,0.2); font-size:9px;">${App.I18N.t('gDone')}</div>`;
                }
                gHtml += `</div>`;
                groupList.push({ key: k, html: gHtml });
                html += gHtml;
            });

            // [v54.573] #6 krok 2: rekoncyliacja per-grupa.
            // Zamiast przebudowywać CAŁY content.innerHTML przy każdej zmianie struktury,
            // aktualizujemy tylko te grupy, których HTML faktycznie się zmienił; niezmienione
            // zostają nietknięte w DOM (mniej churn, brak migotania, zachowany stan/scroll).
            // Bezpieczne, bo handlery flot są delegowane na `content`, nie na grupy —
            // mutacja dzieci `content` ich nie odpina. Awaryjnie: pełna podmiana innerHTML.
            if (App.State.lastRenderedHTML !== html || forceRender) {
                let cont = App.State.ui.content, _sc = cont.scrollTop;
                try {
                    let children = Array.from(cont.children);
                    let allGroups = children.length > 0 && children.every(c => c.dataset && c.dataset.groupKey);
                    if (!allGroups) {
                        // Poprzedni stan to pusty kontener / komunikat — jednorazowa pełna podmiana.
                        cont.innerHTML = groupList.map(g => g.html).join('');
                        let m = {}; groupList.forEach(g => { m[g.key] = g.html; });
                        App.State.fleetGroupHtml = m;
                    } else {
                        let prevMap = App.State.fleetGroupHtml || {};
                        let existing = {}; children.forEach(c => { existing[c.dataset.groupKey] = c; });
                        let wanted = {}; groupList.forEach(g => { wanted[g.key] = true; });
                        // Usuń grupy, których już nie ma.
                        children.forEach(c => { if (!wanted[c.dataset.groupKey]) cont.removeChild(c); });
                        let tmp = document.createElement('div'), newMap = {};
                        // Utwórz/zaktualizuj tylko grupy zmienione względem poprzedniego renderu.
                        groupList.forEach(g => {
                            let el = existing[g.key];
                            if (!(el && prevMap[g.key] === g.html)) {
                                tmp.innerHTML = g.html;
                                let fresh = tmp.firstElementChild;
                                if (el) cont.replaceChild(fresh, el); else cont.appendChild(fresh);
                                existing[g.key] = fresh;
                            }
                            newMap[g.key] = g.html;
                        });
                        // Ustaw kolejność DOM zgodnie z groupList (obsługa drag&drop / sortowania).
                        let ref = cont.firstChild;
                        groupList.forEach(g => {
                            let el = existing[g.key];
                            if (!el) return;
                            if (el === ref) { ref = el.nextSibling; }
                            else { cont.insertBefore(el, ref); }
                        });
                        App.State.fleetGroupHtml = newMap;
                    }
                } catch (e) {
                    App.Logger.error('reconcile flota', e);
                    cont.innerHTML = html; // awaryjna pełna podmiana
                    let m = {}; groupList.forEach(g => { m[g.key] = g.html; });
                    App.State.fleetGroupHtml = m;
                }
                App.State.lastRenderedHTML = html;
                if (_sc > 0) cont.scrollTop = _sc;
            }

            // Aktualizuj liczniki bez przebudowy DOM (kluczowe dla mobile — nie gubi kliknięć)
            App.Core.updateCountdowns(absoluteNowUnix);

            App.Core.updateSatCalc();
        },
        // Aktualizuje WYŁĄCZNIE tekst liczników .ogc-cd (data-arr = docelowy unix).
        // Dzięki temu raz na sekundę nie przepisujemy całego innerHTML — elementy DOM
        // pozostają te same, więc kliknięcia/dotknięcia na telefonie nie znikają.
        updateCountdowns: function(nowUnix) {
            let now = nowUnix || (Math.floor(Date.now() / 1000) + App.State.serverUnixOffset);
            let content = App.State.ui && App.State.ui.content;
            if (!content) return;
            let nodes = content.querySelectorAll('.ogc-cd');
            for (let i = 0; i < nodes.length; i++) {
                let el = nodes[i];
                let arr = parseInt(el.getAttribute('data-arr'), 10);
                if (!arr) continue;
                let txt = App.Utils.formatTimeLeft(arr - now);
                if (el.textContent !== txt) el.textContent = txt;
            }
            // [v54.658] Licznik „od ostatniego odświeżenia" (.ogc-since, data-since = unix pobrania w MS).
            //   Liczymy z realnego zegara lokalnego (Date.now), bo to czas RZECZYWISTY od pobrania —
            //   niezależny od serverUnixOffset. ts jest w milisekundach (jak ogc_last_empire_fetch).
            let root = document.getElementById('customOgamePanelFull') || content;
            let sinceNodes = root.querySelectorAll('.ogc-since');
            for (let i = 0; i < sinceNodes.length; i++) {
                let el = sinceNodes[i];
                let ts = parseInt(el.getAttribute('data-since'), 10);
                let stxt = App.Utils.formatElapsed(ts > 0 ? Math.floor((Date.now() - ts) / 1000) : 0);
                if (el.textContent !== stxt) el.textContent = stxt;
            }
            // [v54.832] FIX: „ile zostało" w kafelku „W budowie" liczyło się TYLKO przy pełnym
            //   renderze (gdy coś się zmieniło) — bez własnego tykania. Efekt zgłoszony przez usera:
            //   pokazywany czas „zastygał" na wartości sprzed wielu minut, aż coś innego wymusiło
            //   ponowny render. Ten sam wzorzec co .ogc-since — żywa aktualizacja tekstu co sekundę,
            //   bez przebudowy całego panelu.
            let ipCountdownNodes = root.querySelectorAll('.ogc-ip-countdown');
            for (let i = 0; i < ipCountdownNodes.length; i++) {
                let el = ipCountdownNodes[i];
                let finishAt = parseInt(el.getAttribute('data-finish'), 10);
                let remainMs = finishAt - App.Features.Passive._srvNowMs();   // [v54.840] czas serwera, nie przeglądarki
                let label;
                if (!finishAt || remainMs <= 0) { label = ''; }
                else {
                    let totalSec = Math.floor(remainMs / 1000);
                    let hh = Math.floor(totalSec / 3600), mm = Math.floor((totalSec % 3600) / 60), ss = totalSec % 60;
                    label = '⏱ ' + (hh > 0 ? `${hh}g ${mm}min` : (mm > 0 ? `${mm}min ${ss}s` : `${ss}s`));
                }
                if (el.textContent !== label) el.textContent = label;
            }
            // [v54.845] Odliczanie dopalaczy (kolor rośnie z pilnością: < 7 dni, < 3 dni, < 24 h).
            let buffNodes = root.querySelectorAll('.ogc-buff-countdown');
            for (let i = 0; i < buffNodes.length; i++) {
                let el = buffNodes[i];
                let ms = parseFloat(el.getAttribute('data-end')) * 1000 - App.Features.Passive._srvNowMs();
                let lbl = ms <= 0 ? 'wygasł' : App.Features.Passive._fmtRemain(ms), col = App.Features.Passive._buffColor(ms);
                if (el.textContent !== lbl) el.textContent = lbl;
                if (el.getAttribute('data-col') !== col) { el.setAttribute('data-col', col); el.style.color = col; }
            }
            App.UI.syncToolbar();
        },
        // [v54.584] Energia 1 satelity słonecznego.
        // Najpewniejsze źródło to wartość policzona przez OGame na stoczni — ma już w sobie
        // bonusy klasy konta, form życia i mechanika. OGame (i OGLight) NIE wliczają tam
        // +2% sztabu dowodzenia (wszyscy oficerowie) — to dokładnie różnica 48→49 / 71→72,
        // więc dodajemy ją sami. Gdy stoczni nie odwiedzono: zgrubny fallback z temperatury.
        getPlanetMaxTemp: function() {
            let coordMeta = document.querySelector('meta[name="ogame-planet-coordinates"]');
            let coords = coordMeta ? coordMeta.getAttribute('content') : null;
            // [55.023] czytelnicy (estimateRs, eksport konta) używają klucza '[g:s:p]' (+ 'm' dla księżyca) — meta daje 'g:s:p' bez nawiasów
            if (coords) { const typeMeta = document.querySelector('meta[name="ogame-planet-type"]'), isMoon = !!typeMeta && typeMeta.getAttribute('content') === 'moon'; coords = '[' + String(coords).replace(/[\[\]]/g, '') + ']' + (isMoon ? 'm' : ''); }
            let cache = App.Storage.get('ogc_planet_temp_cache', {});
            let tEl = document.getElementById('temperatureContentField');
            if (tEl) {
                let nums = (tEl.textContent.match(/-?\d+/g) || []).map(Number);
                if (nums.length >= 2) {
                    let maxT = nums[nums.length - 1];
                    if (coords) { cache[coords] = maxT; App.Storage.set('ogc_planet_temp_cache', cache); }
                    return maxT;
                }
            }
            if (coords && cache[coords] !== undefined) return cache[coords];
            try {
                const _w = (typeof unsafeWindow !== 'undefined' ? unsafeWindow : window);
                let metaId = document.querySelector('meta[name="ogame-planet-id"]');
                if (_w && _w.ogl && _w.ogl.db && _w.ogl.db.myPlanets && metaId) {
                    let p = _w.ogl.db.myPlanets[metaId.getAttribute('content')];
                    if (p && p.tempMax !== undefined && p.tempMax !== null) return p.tempMax;
                }
            } catch (e) {}
            return null;
        },
        allOfficersActive: function() {
            // Sztab dowodzenia = wszyscy oficerowie aktywni (+2% energii). Cache, bo menu
            // #officers jest na każdej stronie ingame, ale nie zawsze w danym kontekście.
            let off = document.getElementById('officers');
            if (off) {
                let all = ['commander', 'admiral', 'engineer', 'geologist', 'technocrat']
                    .every(c => off.querySelector('.' + c + '.on'));
                App.Storage.setRaw('ogc_all_officers', all ? '1' : '0');
                return all;
            }
            return App.Storage.getRaw('ogc_all_officers', '0') === '1';
        },
        // [v54.652] Liczba satelitów potrzebna do pokrycia deficytu energii.
        //   OGame wyświetla energię/satelitę ZAOKRĄGLONĄ (np. 34 przy realnych ~33,6 — sklep pokazuje 33),
        //   a sumę energii liczy z wartości UŁAMKOWEJ. Dzielenie przez zaokrąglone 34 zaniżało zalecenie
        //   (160 zamiast potrzebnych ~163), więc po dobudowaniu energia zostawała na minusie. Dzielimy więc
        //   przez DOLNĄ granicę (perSat-0.5), żeby zalecenie ZAWSZE pokryło deficyt (kosztem ≤1-2 satelitów).
        satNeededFor: function(energyDeficit, perSat) {
            if (!(perSat > 0) || !(energyDeficit > 0)) return 0;
            return Math.ceil(energyDeficit / Math.max(1, perSat - 0.5));
        },
        satEnergyPerUnit: function() {
            let coordMeta = document.querySelector('meta[name="ogame-planet-coordinates"]');
            let coords = coordMeta ? coordMeta.getAttribute('content') : null;
            let domCache = App.Storage.get('ogc_sat_dom_cache', {});
            // 1) Per-satelitę PROSTO z OGame: .energy_production .value .bonus (data-value).
            //    OGame: .value = łączna energia wszystkich satelitów, .bonus = na 1 satelitę.
            //    Ta liczba jest FINALNA — zawiera już bonusy form życia, klasy i oficerów.
            let bonusEl = document.querySelector('#technologydetails[data-technology-id="212"] .energy_production .value .bonus, li.technology[data-technology="212"] .energy_production .value .bonus');
            let perSat = bonusEl ? (parseInt(bonusEl.getAttribute('data-value')) || 0) : 0;
            // 1b) Fallback z opisu: „...produkują N energii na tej planecie."
            if (perSat <= 0) {
                let descEl = document.querySelector('#technologydetails[data-technology-id="212"] .description .text');
                if (descEl) { let m = descEl.textContent.match(/produkuj[ąa]\s+(\d[\d\s.\u00a0]*)\s+energii/i); if (m) perSat = parseInt(m[1].replace(/[^\d]/g, '')) || 0; }
            }
            if (perSat > 0) {
                App.State._satCalibrated = true;
                if (coords) { domCache[coords] = perSat; App.Storage.set('ogc_sat_dom_cache', domCache); }
                return perSat; // finalne — bez dodatkowych mnożników
            }
            // 2) Cache wcześniej odczytanej wartości OGame (skalibrowane).
            if (coords && domCache[coords]) { App.State._satCalibrated = true; return domCache[coords]; }
            // 3) Fallback z temperatury (baza + mechanik + sztab; bez FŻ/klasy — przybliżenie).
            let maxTemp = App.Core.getPlanetMaxTemp();
            if (maxTemp === null) { App.State._satCalibrated = false; return 0; }
            let base = Math.floor((maxTemp + 140) / 6);
            if (base <= 0) { App.State._satCalibrated = false; return 0; }
            let bonus = 0;
            if (document.querySelector('#officers .engineer.on')) bonus += 0.10;
            if (App.Core.allOfficersActive()) bonus += 0.02;
            App.State._satCalibrated = false;
            return Math.floor(base * (1 + bonus));
        },
        updateSatCalc: function() {
            let url = window.location.href, isShipyard = url.includes('component=shipyard'), isResearch = url.includes('component=research'), isSupplies = url.includes('component=supplies');
            let energyEl = document.getElementById('resources_energy'), currentEnergy = energyEl ? parseInt(energyEl.getAttribute('data-raw')) : 0;

            if ((currentEnergy < 0 || isShipyard || isResearch || isSupplies) && App.State.ui.satCalcBox) {
                let coordMeta = document.querySelector('meta[name="ogame-planet-coordinates"]'), coords = coordMeta ? coordMeta.getAttribute('content') : '[0:0:0]';
                let satCache = App.Storage.get('ogc_sat_prod_cache', {});
                let satProd = App.Core.satEnergyPerUnit() || satCache[coords] || 0;
                if (satProd > 0) { satCache[coords] = satProd; App.Storage.set('ogc_sat_prod_cache', satCache); }

                if (satProd > 0) {
                    let calib = App.State._satCalibrated;
                    let calibBadge = calib
                        ? `<span title="Odczytane wprost z OGame (produkcja na 1 satelitę) — zawiera już wszystkie bonusy: formy życia, klasę i oficerów" style="color:#63e0a1; cursor:help; margin-left:3px;">✓</span>`
                        : `<span title="Szacowane ze wzoru (temperatura + oficerowie), BEZ bonusów form życia/klasy. Wejdź na stocznię tej planety i kliknij Satelitę słonecznego, by skalibrować dokładną wartość." style="color:#f2c14e; cursor:help; margin-left:3px;">≈</span>`;
                    let satNeededPlanet = currentEnergy < 0 ? App.Core.satNeededFor(Math.abs(currentEnergy), satProd) : 0, colorPlanet = currentEnergy < 0 ? '#ff6b7a' : '#63e0a1';
                    let htmlCalc = `
                        <div style="display:flex; justify-content:space-between; align-items:center;"><span style="color:#f2c14e; font-weight:bold;">${App.I18N.t('satCalc')}</span><span style="color:#8298af;">${App.I18N.t('sat1')} <span style="color:#f2c14e;">${satProd} ⚡</span>${calibBadge}</span></div>
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:6px;"><span style="color:#8298af;">${App.I18N.t('satPlanet')} <span style="color:${colorPlanet}; font-weight:bold;">${App.Utils.fmtNumber(currentEnergy)}</span></span><span style="color:#8298af;">${App.I18N.t('satBuild')} <span style="color:${satNeededPlanet > 0 ? '#ff6b7a' : '#63e0a1'}; font-weight:bold; font-size:11px; background:rgba(0,0,0,0.4); padding:2px 6px; border-radius:3px; border:1px solid rgba(${satNeededPlanet > 0 ? '212,54,53' : '153,204,0'},0.3); margin-left:4px;">${satNeededPlanet} ${App.I18N.t('satPcs')}</span></span></div>
                    `;
                    App.State.ui.satCalcBox.innerHTML = htmlCalc; App.State.ui.satCalcBox.style.display = 'block';
                } else { App.State.ui.satCalcBox.style.display = 'none'; }
            } else if (App.State.ui.satCalcBox) { App.State.ui.satCalcBox.style.display = 'none'; }
        },
        parseLifeformsData: function() {
            const urlParams = new URLSearchParams(window.location.search);
            const component = urlParams.get('component');
            if (component !== 'lfbuildings' && component !== 'lfresearch') return;

            let storageKey = 'ogc_lf_buildings';
            let storedData = App.Storage.get(storageKey, { activeLF: 0, buildings: {} });
            let techElements = document.querySelectorAll('li.technology');

            if (techElements.length > 0) {
                let itemsUpdated = 0;
                techElements.forEach(el => {
                    let techId = el.getAttribute('data-technology');
                    let levelSpan = el.querySelector('.level');
                    if (techId && levelSpan) {
                        let level = parseInt(levelSpan.getAttribute('data-value'), 10) || 0;
                        // [55.023] tylko budynki FŻ (1x1xx) — badania (1x2xx) nie trafiają do buildings; trzymamy max(stary, nowy), bo zapis jest wspólny dla wszystkich planet
                        if (/^1[1-4]1\d\d$/.test(techId)) {
                            let prevLvl = parseInt(storedData.buildings[techId], 10) || 0;
                            if (level > prevLvl) { storedData.buildings[techId] = level; itemsUpdated++; }
                        }
                        if (storedData.activeLF === 0 && component === 'lfbuildings') {
                            let prefix = techId.substring(0, 2);
                            if (prefix === '11') storedData.activeLF = 1;
                            if (prefix === '12') storedData.activeLF = 2;
                            if (prefix === '13') storedData.activeLF = 3;
                            if (prefix === '14') storedData.activeLF = 4;
                            if (storedData.activeLF !== 0) itemsUpdated++;
                        }
                    }
                });
                if (itemsUpdated > 0) App.Storage.set(storageKey, storedData);
            }
        },
        // [v54.578] Zwraca produkcję energii pojedynczego satelity słonecznego na BIEŻĄCEJ
        // planecie. [v54.582] Liczone przez App.Core.satEnergyPerUnit() — poprawny wzór
        // OGLight + bonusy oficerów (mechanik +10%, sztab +2%). Używane przez cel grawitonu.
        getCurrentSatProd: function() {
            let result = { perSat: 0, temp: null, coords: null };
            try {
                let coordMeta = document.querySelector('meta[name="ogame-planet-coordinates"]');
                result.coords = coordMeta ? coordMeta.getAttribute('content') : null;
                // satEnergyPerUnit ma własny, poprawny cache (.bonus z OGame) + fallback z temperatury.
                result.perSat = App.Core.satEnergyPerUnit() || 0;
            } catch (e) { App.Logger.error('getCurrentSatProd', e); }
            return result;
        },
        // ── [v54.660] Import/Eksport: pasywny odczyt realnego stanu nagrody + monit ──
        // Strona kupca: [v54.848] w grze 13.0.x adres to component=trader&action=importexport (wcześniej traderOverview + hash
        //   #page=traderImportExport) — stary regex nie pasował, więc skan stanu NIGDY się nie wykonywał. Obsługujemy oba.
        // Stan czytany z .bargain_overlay:
        //   • link .bargain.take / .bargain.change BEZ klasy 'hidden'  -> NAGRODA DO ODEBRANIA
        //   • linki ukryte + .bargain_text "Wróć o godz. HH:MM"        -> ODEBRANE (liczymy do HH:MM)
        scanImportExportClaim: function() {
            try {
                let url = window.location.href;
                if (!/component=trader/i.test(url) && !/traderImportExport/i.test(url)) return;   // pokrywa też stary component=traderOverview
                let overlay = document.querySelector('.bargain_overlay');
                if (!overlay) return; // zakładka import/eksport jeszcze nie otwarta
                let take   = overlay.querySelector('.bargain.take, .import_bargain.take');
                let change = overlay.querySelector('.bargain.change, .import_bargain.change');
                let actionVisible = (take && !take.classList.contains('hidden')) ||
                                    (change && !change.classList.contains('hidden'));
                if (actionVisible) {
                    // jest co odebrać / wymienić → dostępne TERAZ
                    App.Storage.setRaw('ogc_ie_claimed_until', '0');
                    return;
                }
                // brak akcji → odebrane; wyznacz czas następnej oferty z "Wróć o godz. HH:MM"
                let txt = (overlay.querySelector('.bargain_text') || {}).textContent || '';
                let m = txt.match(/(\d{1,2}):(\d{2})/);
                if (m) {
                    let now = new Date();
                    let next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), +m[1], +m[2], 0, 0);
                    if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1); // godzina już minęła → jutro
                    App.Storage.setRaw('ogc_ie_claimed_until', next.getTime().toString());
                } else if (/jutro/i.test(txt)) {
                    // [v54.848] „Dzisiaj nie ma już więcej ofert. Wróć jutro." — oferta dzienna, więc odebrane do północy
                    //   (wcześniej +1 h → przypomnienie wracało po godzinie, choć następna oferta jest dopiero jutro).
                    let now = new Date();
                    App.Storage.setRaw('ogc_ie_claimed_until', new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0).getTime().toString());
                } else {
                    // overlay bez akcji i bez godziny → traktuj jako odebrane na ~1h (bezpieczny bufor)
                    App.Storage.setRaw('ogc_ie_claimed_until', (Date.now() + 3600000).toString());
                }
            } catch (e) { App.Logger.error('scanIE', e); }
        },
        // Monit pojawia się i wraca aż do AKCEPTACJI lub wykrycia odebrania nagrody.
        fireImportExportReminder: function(titles) {
            let msg = "<div style='font-size:12px; margin-bottom:12px; color:#dce9f6;'>Nagroda / darmowe losowanie wygląda na <b style='color:#63e0a1;'>NIEODEBRANE</b>. Pamiętaj o odebraniu dla:</div>";
            titles.forEach(r => msg += `<div style='color:#f2c14e; font-weight:bold; margin-bottom:6px; font-size:13px; text-shadow:0 0 3px rgba(242,193,78,0.5);'>👉 ${r}</div>`);
            msg += "<div style='margin-top:6px; font-size:11px; color:#8298af;'>Monit wraca, dopóki nie klikniesz Zaakceptuj lub nie odbierzesz nagrody u kupca.</div>";
            msg += "<div style='margin-top:12px; display:flex; gap:8px; flex-wrap:wrap;'>"
                +  "<button id='ogc-ie-ack' style='background:rgba(99,224,161,0.12); color:#63e0a1; border:1px solid #63e0a1; border-radius:3px; padding:5px 14px; cursor:pointer; font-weight:bold; font-size:11px;'>✅ Zaakceptuj (ukryj do następnej)</button>"
                +  "<button id='ogc-ie-goto' style='background:rgba(242,193,78,0.12); color:#f2c14e; border:1px solid #f2c14e; border-radius:3px; padding:5px 14px; cursor:pointer; font-weight:bold; font-size:11px;'>➡ Idź do kupca</button>"
                +  "</div>";
            App.UI.dialog(msg, '🔔 Przypomnienie: Import/Eksport', '#f2c14e');
            // tag, by importExportTick mógł rozpoznać i auto-zamknąć WŁAŚNIE ten monit
            if (App.State.ui.dialogBox) App.State.ui.dialogBox.setAttribute('data-ogc-kind', 'ie');

            // powiadomienie systemowe — throttle 30 min, by nie spamować przy ponownych wyświetleniach
            let nowMs = Date.now();
            let lastNotif = parseInt(App.Storage.getRaw('ogc_ie_last_notif', '0')) || 0;
            if (nowMs - lastNotif >= 1800000) {
                App.UI.notify('OGame — Import/Eksport', 'Odbierz nagrodę / darmowe losowanie u kupca!');
                App.Storage.setRaw('ogc_ie_last_notif', nowMs.toString());
            }

            let ack = document.getElementById('ogc-ie-ack');
            if (ack) ack.onclick = () => {
                App.Storage.setRaw('ogc_ie_ack', '1');
                let box = App.State.ui.dialogBox; if (box) box.style.display = 'none';
            };
            let goto = document.getElementById('ogc-ie-goto');
            if (goto) goto.onclick = () => {
                let base = window.location.origin + window.location.pathname.replace(/index\.php.*/, '');
                window.location.href = base + 'index.php?page=ingame&component=trader&action=importexport';   // [v54.848] nowy adres (wcześniej traderOverview + hash)
            };
        },
        // Jeden przebieg logiki Import/Eksport: skan stanu → pokaż / odśwież / ZAMKNIJ monit.
        importExportTick: function() {
            try {
                this.scanImportExportClaim();
                let box = App.State.ui.dialogBox;
                let ieOpen = box && box.style.display !== 'none' && box.getAttribute('data-ogc-kind') === 'ie';

                let all = App.Storage.get('ogc_reminders', []);
                let ieAll = all.filter(r => r.toLowerCase().includes('import') && r.toLowerCase().includes('export'));

                // [v54.661] Usuń ZAKOŃCZONE eventy (data końca z tytułu już minęła) — koniec spamu po evencie
                let ended = ieAll.filter(t => this._ieEventEnded(t));
                if (ended.length > 0) {
                    App.Storage.set('ogc_reminders', all.filter(r => !ended.includes(r)));
                    if (App.UI && typeof App.UI.updateEventBadge === 'function') App.UI.updateEventBadge();
                }
                let ieActive = ieAll.filter(t => !this._ieEventEnded(t));

                if (ieActive.length === 0) {
                    // brak aktywnego eventu IE → wyczyść stan i zamknij ewentualny monit
                    if (App.Storage.getRaw('ogc_ie_ack', '0') !== '0') App.Storage.setRaw('ogc_ie_ack', '0');
                    if (ieOpen) box.style.display = 'none';
                    return;
                }

                let claimedUntil = parseInt(App.Storage.getRaw('ogc_ie_claimed_until', '0')) || 0;
                let available = Date.now() >= claimedUntil; // 0 lub cooldown minął → do odebrania

                if (!available) {
                    // ODEBRANE / trwa cooldown → skasuj akceptację na następne okno i ZAMKNIJ otwarty monit
                    if (App.Storage.getRaw('ogc_ie_ack', '0') !== '0') App.Storage.setRaw('ogc_ie_ack', '0');
                    if (ieOpen) box.style.display = 'none';
                    return;
                }
                // NIEODEBRANE → pokaż monit, jeśli nie zaakceptowany i okno aktualnie zamknięte
                if (App.Storage.getRaw('ogc_ie_ack', '0') === '1') return;
                let boxHidden = !box || box.style.display === 'none';
                if (boxHidden) this.fireImportExportReminder(ieActive);
            } catch (e) { App.Logger.error('ieTick', e); }
        },
        // [v54.661] Czy event z tytułu już się zakończył? Czyta ostatnią datę DD.MM(.RRRR) w tytule
        // (np. „Import / Export x6 (18.06–21.06.2026)") i porównuje koniec tego dnia z teraz.
        _ieEventEnded: function(title) {
            try {
                let yr = new Date().getFullYear(), dates = [], rx = /(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?/g, m;
                while ((m = rx.exec(title)) !== null) {
                    let d = +m[1], mo = +m[2], y = m[3] ? +m[3] : yr;
                    if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12) dates.push(new Date(y, mo - 1, d, 23, 59, 59, 999).getTime());
                }
                if (dates.length === 0) return false; // brak daty w tytule → nie wnioskujemy o końcu
                return Date.now() > Math.max.apply(null, dates);
            } catch (e) { return false; }
        },
        // ── [v54.660] Auto-pobranie pojemności DT (Duży Transporter) z Stoczni/Floty ──
        // Czyta realną ładowność z wiersza technicznego: tr.cargo_capacity span[data-value],
        // identyfikując Duży Transporter po data-base-value="25000" (Mały=5000, Recykler=20000...).
        _dtLastScan: 0,
        _dtCaptured: false,
        // [55.023] ogc_dt_cap_manual zapisywany przez setRaw jako 'true'/'false' (ustawienia) — dawniej czytany jako === '1', więc tryb ręczny nigdy nie działał; akceptujemy oba zapisy
        _dtCapManual: function() { return App.Storage.getBool('ogc_dt_cap_manual', false) || localStorage.getItem('ogc_dt_cap_manual') === '1'; },
        scanDtCapacity: function() {
            try {
                if (!/component=shipyard/i.test(location.href)) return;
                if (App.Core._dtCapManual()) return; // tryb ręczny — nie nadpisuj
                let now = Date.now();
                if (now - this._dtLastScan < 800) return; // lekki throttle (mouseover)
                this._dtLastScan = now;

                this.scanShipCaps();   // [v54.909]
                let el = document.querySelector('tr.cargo_capacity span[data-base-value="25000"][data-value]');
                if (!el) {
                    el = Array.prototype.slice.call(document.querySelectorAll('.cargo_capacity span[data-value]'))
                        .find(s => s.getAttribute('data-base-value') === '25000');
                }
                if (!el) return;
                let val = parseInt((el.getAttribute('data-value') || '').replace(/[^0-9]/g, ''), 10);
                if (!val || val < 1) return;
                this._dtCaptured = true; // znaleziono detal — observer może się rozłączyć

                let cur = parseInt((localStorage.getItem('ogc_dt_cap') || '').replace(/[^0-9]/g, ''), 10) || 0;
                if (val !== cur) {
                    localStorage.setItem('ogc_dt_cap', String(val));
                    localStorage.setItem('ogc_dt_cap_set', '1');   // ukrywa migającą podpowiedź
                    localStorage.setItem('ogc_dt_cap_auto', '1');  // znacznik: wartość z gry
                    if (App.UI && typeof App.UI.renderStats === 'function') App.UI.renderStats();
                    App.Checklist.updateButton();
                    App.Logger.info('DT auto: pojemność =', val);
                }
            } catch (e) { App.Logger.error('scanDtCap', e); }
        },
        // [v54.909] Ładowność statków transportowych z okienek gry: szczegóły w Stoczni i okienko „Technika” (drzewo technologii, na każdej stronie).
        //   Statek po numerze z linków okienka (technologyId=…) albo z klasy (explorer / transporterSmall / transporterLarge / espionageProbe);
        //   MT także po samej bazie 5000. Zapis: ogc_ship_caps { '202': 11524, '219': 18000, '210': 0 }; DT dodatkowo do ogc_dt_cap (gdy nie ręczny).
        scanShipCaps: function() {
            try {
                const CLS = { explorer: '219', transporterSmall: '202', transporterLarge: '203', espionageProbe: '210', recycler: '209' }, caps = App.Storage.get('ogc_ship_caps', {}) || {}; let ch = false;
                document.querySelectorAll('.cargo_capacity span[data-value][data-base-value]').forEach(sp => {
                    let tid = ''; const box = sp.closest('[data-technology-id]'); if (box) tid = String(box.getAttribute('data-technology-id'));
                    if (!tid) { const tt = sp.closest('#technologytree, .ui-dialog, .overlayDiv'); if (tt) { const a = tt.querySelector('a[href*="technologyId="]'), m = a && /technologyId=(\d+)/.exec(a.getAttribute('href') || ''); if (m) tid = m[1];
                        if (!tid) { const c = tt.querySelector('.content.technologyinformation'); if (c) { const k = Object.keys(CLS).find(x => c.classList.contains(x)); if (k) tid = CLS[k]; } } } }
                    if (!tid && sp.getAttribute('data-base-value') === '5000') tid = '202';
                    if (['202', '203', '219', '210'].indexOf(tid) < 0) return; const v = parseInt((sp.getAttribute('data-value') || '').replace(/[^0-9]/g, ''), 10); if (!(v >= 0)) return;
                    if (caps[tid] !== v) { caps[tid] = v; ch = true; }
                    if (tid === '203' && v > 0 && !App.Core._dtCapManual() &&String(v) !== localStorage.getItem('ogc_dt_cap')) { localStorage.setItem('ogc_dt_cap', String(v)); localStorage.setItem('ogc_dt_cap_set', '1'); localStorage.setItem('ogc_dt_cap_auto', '1'); }
                });
                if (ch) App.Storage.set('ogc_ship_caps', caps);
            } catch (e) { App.Logger.error('scanShipCaps', e); }
        },
        garbageCollector: function() {
            let absoluteNowUnix = Math.floor(Date.now() / 1000) + App.State.serverUnixOffset;
            try { App.UI.updateEventBadge(true); } catch (eEvtBadge) {}   // [v54.837] przelicz trwa/wkrótce bez pobierania z forum
            let savedFlightsText = App.Storage.getRaw('ogame_live_flights_v35');
            if (savedFlightsText) {
                try {
                    let flights = JSON.parse(savedFlightsText);
                    let originalLength = flights.length;
                    flights = flights.filter(f => f.arrival >= absoluteNowUnix - 300);
                    if (flights.length !== originalLength) App.Storage.set('ogame_live_flights_v35', flights);
                } catch(e) {}
            }
            let recalls = App.Storage.get('ogame_recall_timers', {});
            let recallsChanged = false;
            for (let fUid in recalls) {
                // [55.023] uid ma postać np. '12345_O' — parseInt(split[1]) dawał NaN i nic nie było usuwane; liczymy z targetUnix / clickUnix wpisu (sekundy serwera)
                let r = recalls[fUid], rT = typeof r === 'number' ? r : (r ? (+r.targetUnix || +r.clickUnix || 0) : 0);
                if (!r || (rT && rT < absoluteNowUnix - 3600)) { delete recalls[fUid]; recallsChanged = true; }
            }
            if (recallsChanged) { App.State.recallTargets = recalls; App.Storage.set('ogame_recall_timers', recalls); }

            // ── [v54.660] Import/Eksport: monit wraca aż do akceptacji LUB odebrania nagrody ──
            App.Core.importExportTick();
            // ── [v54.661] Checklista: pokaż/ukryj migający przycisk wg braków ──
            App.Checklist.updateButton();
            // ── [v54.660] Auto-pojemność DT ze Stoczni/Floty ──
            App.Core.scanDtCapacity();

            // [v54.55] Czyścimy dismissed tylko gdy cache jest zaladowany i ma posty
            try {
                let cachedNews = App.Storage.get('ogc_forum_news', { items: [], ts: 0 });
                let nowGc = Date.now();
                if (cachedNews && cachedNews.ts > 0 && Array.isArray(cachedNews.items) && cachedNews.items.length > 0) {
                    let activeAnyTitles = cachedNews.items.filter(n => n.endTs > nowGc).map(n => n.title);
                    let dismissed = App.Storage.get('ogc_dismissed_hot', []);
                    let cleaned = dismissed.filter(t => activeAnyTitles.includes(t));
                    if (cleaned.length !== dismissed.length) App.Storage.set('ogc_dismissed_hot', cleaned);
                }
            } catch(e) {}
        }
    };

