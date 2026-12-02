// ============================================================
// NETWORK — komunikacja z forum (eventy, newsy) i sprawdzanie aktualizacji
// Dodawanie nowych źródeł HOT: szukaj "fetchForumEvents" i dodaj nowy blok if(needXxx)
// ============================================================
App.Network = {
    // [v54.661] URL-e aktualizacji bierzemy z headera (GM_info.script), aby in-app pokrywał się
    // z natywnym auto-update Tampermonkey. Fallback na bieżący skrypt Greasy Fork (581640).
    _metaUrl: function() {
        let s = (typeof GM_info !== 'undefined' && GM_info.script) ? GM_info.script : {};
        return s.updateURL || 'https://update.greasyfork.org/scripts/581640/OGame%20-%20Live%20Monitor%20Zdarze%C5%84%20PRO%20%28100%25%20Passive%29%20Stable.meta.js';
    },
    _dlUrl: function() {
        let s = (typeof GM_info !== 'undefined' && GM_info.script) ? GM_info.script : {};
        return s.downloadURL || 'https://update.greasyfork.org/scripts/581640/OGame%20-%20Live%20Monitor%20Zdarze%C5%84%20PRO%20%28100%25%20Passive%29%20Stable.user.js';
    },
    checkUpdate: function(manual = false, btnEl = null) {
        let currentVersion = SCRIPT_VERSION;
        let lastCheck = App.Storage.get('ogc_last_update_check', 0);
        let now = Date.now();
        if (!manual && (now - lastCheck < 43200000)) {
            let savedUpdate = App.Storage.getRaw('ogc_update_available');
            if (savedUpdate && savedUpdate !== currentVersion) {
                let settingsBtn = document.getElementById('ogc-settings-btn');
                if (settingsBtn && !settingsBtn.innerHTML.includes('red-dot')) {
                    settingsBtn.innerHTML += '<span class="red-dot" style="position:absolute; top:-3px; right:-3px; background:#ff6b7a; color:#fff; font-size:8px; font-weight:bold; border-radius:50%; padding:1px 4px; box-shadow:0 0 4px #000;">!</span>';
                }
            }
            return;
        }
        if (btnEl) { btnEl.innerText = '⏳...'; btnEl.style.color = '#8298af'; btnEl.style.borderColor = '#8298af'; }

        App.Features.Diagnostics.gm('update', {
            method: 'GET',
            url: App.Network._metaUrl() + '?' + now,
            onload: function(res) {
                App.Storage.set('ogc_last_update_check', now);
                let match = res.responseText.match(/@version\s+([^\s]+)/);
                if (match) {
                    let remoteVersion = match[1];
                    if (parseFloat(remoteVersion) > parseFloat(currentVersion)) {
                        App.Storage.setRaw('ogc_update_available', remoteVersion);
                        if (btnEl) {
                            btnEl.innerText = '⬇️ Pobierz (' + remoteVersion + ')';
                            btnEl.style.color = '#63e0a1'; btnEl.style.borderColor = '#63e0a1'; btnEl.style.background = 'rgba(99,224,161,0.1)';
                            btnEl.onclick = () => window.open(App.Network._dlUrl(), '_blank', 'noopener');
                        } else {
                            let settingsBtn = document.getElementById('ogc-settings-btn');
                            if (settingsBtn && !settingsBtn.innerHTML.includes('red-dot')) {
                                settingsBtn.innerHTML += '<span class="red-dot" style="position:absolute; top:-3px; right:-3px; background:#ff6b7a; color:#fff; font-size:8px; font-weight:bold; border-radius:50%; padding:1px 4px; box-shadow:0 0 4px #000;">!</span>';
                            }
                        }
                    } else {
                        App.Storage.setRaw('ogc_update_available', '');
                        if (btnEl) {
                            btnEl.innerText = 'Aktualny ✓';
                            btnEl.style.color = '#8298af'; btnEl.style.borderColor = '#0f1c2e';
                            setTimeout(() => { btnEl.innerText = 'Sprawdź aktualizacje'; btnEl.style.color = '#5b9dff'; btnEl.style.borderColor = '#5b9dff'; }, 3000);
                        }
                    }
                }
            },
            onerror: function() {
                if (btnEl) { btnEl.innerText = 'Błąd połączenia'; setTimeout(() => { btnEl.innerText = 'Sprawdź aktualizacje'; btnEl.style.color = '#5b9dff'; btnEl.style.borderColor = '#5b9dff'; }, 3000); }
            }
        });
    },
    _getEventContainer: function() { return document.getElementById('eventContent') || document.querySelector('.eventListWrap') || document.getElementById('eventboxContent') || document.querySelector('.eventBox') || document.body; },
    _observeEvents: function() {
        const container = App.Network._getEventContainer();
        const observer = new MutationObserver(
            App.Utils.debounce((mutations) => {
                try { const relevant = mutations.some(m => m.type === 'childList' || (m.type === 'attributes' && (m.attributeName === 'data-arrival-time' || m.attributeName === 'data-mission-type' || m.attributeName === 'data-return-flight'))); if (relevant) App.Features.Sync.doSync(); } catch(e) {}
            }, 300)
        );
        observer.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-arrival-time', 'data-mission-type', 'data-return-flight'] });
        App.State.observers.push(observer);
    },
    _waitForEventContainer: function() {
        const existing = App.Network._getEventContainer();
        if (existing && existing !== document.body) { App.Network._observeEvents(); return; }
        const bodyObserver = new MutationObserver(App.Utils.debounce(() => { const found = document.getElementById('eventContent') || document.querySelector('.eventListWrap') || document.getElementById('eventboxContent') || document.querySelector('.eventBox'); if (found) { bodyObserver.disconnect(); App.Network._observeEvents(); App.Features.Sync.doSync(); } }, 200));
        bodyObserver.observe(document.body, { childList: true, subtree: true });
        App.State.observers.push(bodyObserver);
    },
    setupMutationObserver: function() {
        App.Network._waitForEventContainer();
        App.Features.Passive.setup();
    // Launcher setup — po initUI żeby panel już istniał
    setTimeout(() => App.Features.Launcher.setup(), 100);
    setTimeout(() => { try { App.Features.Amort.setup(); } catch (eAm) { App.Logger.error('Amort.setup', eAm); } }, 150);   // [v54.855]
    setTimeout(() => { try { App.Features.Anom.setup(); } catch (eAn) { App.Logger.error('Anom.setup', eAn); } }, 160);    // [v54.870] moduł Anomalie
    setTimeout(() => { try { App.Sync.setup(); } catch (eSy) { App.Logger.error('Sync.setup', eSy); } }, 165);    // [55.119] synchronizacja między urządzeniami
    setTimeout(() => { try { App.Features.Amort.planSetup(); } catch (ePl) { App.Logger.error('Amort.planSetup', ePl); } }, 170);   // [v54.874] czasy budowy z gry
    setTimeout(() => { try { App.TbGroups.setup(); } catch (eTg) { App.Logger.error('TbGroups.setup', eTg); } }, 170);   // [v54.987] belka w grupach
    setTimeout(() => { try { if (App.DevApi) App.DevApi.setup(); } catch (eDv) { App.Logger.error('DevApi.setup', eDv); } }, 260);   // [v55.000] tryb diagnostyczny
    setTimeout(() => { try { App.Dash.setup(); } catch (eDs) { App.Logger.error('Dash.setup', eDs); } }, 175);   // [v54.989] pulpit z kafelkami
    setTimeout(() => { try { App.PlanetPanel.setup(); } catch (ePp) { App.Logger.error('PlanetPanel.setup', ePp); } }, 140);   // [55.154] własny panel planet (opcja)
    setTimeout(() => { try { App.Keys.setup(); } catch (eKy) { App.Logger.error('Keys.setup', eKy); } }, 120);   // [55.151] skróty klawiszowe
    setTimeout(() => { try { App.GalTags.setup(); } catch (eGt) { App.Logger.error('GalTags.setup', eGt); } }, 900);   // [55.179] tagi planet w galaktyce (dane galaktyki dochodzą po starcie)
    setTimeout(() => { try { App.GalCard.setup(); } catch (eGc) { App.Logger.error('GalCard.setup', eGc); } }, 950);   // [55.180] karta gracza (API gry)
    setTimeout(() => { try { App.GalMap.setup(); } catch (eGm) { App.Logger.error('GalMap.setup', eGm); } }, 800);   // [55.195] widok galaktyki w mapie planet
    setTimeout(() => { try { App.ExpeMark.setup(); } catch (eEm) { App.Logger.error('ExpeMark.setup', eEm); } }, 400);   // [55.201] oznaczenia wysokich wyników w wiadomościach
    setTimeout(() => { try { App.CostPanel.setup(); } catch (eCp) { App.Logger.error('CostPanel.setup', eCp); } }, 300);   // [55.199] panel kosztów i braków w oknie budowy
    setTimeout(() => { try { App.MiniStats.setup(); } catch (eMs) { App.Logger.error('MiniStats.setup', eMs); } }, 150);   // [55.192] mini-statystyki dnia w lewym menu
    setTimeout(() => { try { App.Gate.setup(); } catch (eGt2) { App.Logger.error('Gate.setup', eGt2); } }, 700);   // [55.185] odliczanie teleportera przy księżycu
    setTimeout(() => { try { App.Limiters.setup(); } catch (eLm) { App.Logger.error('Limiters.setup', eLm); } }, 300);   // [55.178] limity jak w OGLight
    setTimeout(() => { try { App.Ext.setup(); } catch (eEx) { App.Logger.error('Ext.setup', eEx); } }, 600);   // [55.148] migawka stanu dla wtyczki (tylko w wersji wtyczkowej)
    setTimeout(() => { try { App.WinPin.setup(); } catch (eWp) { App.Logger.error('WinPin.setup', eWp); } }, 180);   // [v54.879] przypinanie okien
    setTimeout(() => { try { App.WinFrame.setup(); } catch (eWf) { App.Logger.error('WinFrame.setup', eWf); } }, 185);   // [v54.991] wspólna ramka okien (📌 / ✕)
    setTimeout(() => { try { App.StratTabs.setup(); } catch (eSt) { App.Logger.error('StratTabs.setup', eSt); } }, 186);   // [v54.995] Strategie + Bonusy FŻ
    setTimeout(() => { try { App.Detach.setup(); } catch (eDt) { App.Logger.error('Detach.setup', eDt); } }, 190);   // [v54.880] odpinanie sekcji panelu
    setTimeout(() => { try { App.PlanetMap.setup(); } catch (eMp) { App.Logger.error('PlanetMap.setup', eMp); } }, 230);   // [55.088] przycisk Mapa od razu z resztą belki (było 900 ms → doskakiwał po starcie)
    setTimeout(() => { try { if (App._panelReveal) App._panelReveal(); } catch (_) { /* panel i tak pokaże się po 1,5 s */ } }, 450);   // [55.088] panel pokazany, gdy belka, zakładki i pulpit są gotowe
    setTimeout(() => { try { App.GoalPlus.setup(); } catch (eGp) { App.Logger.error('GoalPlus.setup', eGp); } }, 200);   // [v54.882] + cel na kafelkach, transport
    setTimeout(() => { try { App.PlanetList.setup(); } catch (ePl) { App.Logger.error('PlanetList.setup', ePl); } }, 210);   // [v54.888] lista planet w stylu MT
    try { ['ogc_hide_expe_mini', 'ogc_expe_mini_pos', 'ogc_expe_ship_pct', 'ogc_expe_ign_lost', 'ogc_expe_ign_fuel', 'ogc_expe_fuel', 'ogc_expe_send_cfg', 'ogc_expe_send_fill', 'ogc_expe_send_next', 'ogc_expe_cls', 'ogc_expe_items', 'ogc_top1'].forEach(k => localStorage.removeItem(k)); } catch (_) { /* [v54.887] sprzątanie po usuniętym mini podsumowaniu / wysyłaniu ekspedycji */ }
    },

    // NOWE: Wrapper asynchroniczny do głębokiego skanowania
    _fetchAsync: function(url) {
        return new Promise((resolve) => {
            // [55.064] tylko https i forum gry (adres bywa złożony z linku wyczytanego ze strony forum); do tego limit czasu, żeby zawieszone połączenie nie blokowało kolejki
            try { const uo = new URL(String(url)); if (uo.protocol !== 'https:' || !/^forum\.([a-z]{2}\.)?(ogame|origin\.ogame)\.gameforge\.com$/i.test(uo.hostname)) { resolve({ responseText: '' }); return; } } catch (_) { resolve({ responseText: '' }); return; }
            App.Features.Diagnostics.gm('forum', { method: "GET", url: url, timeout: 20000, onload: resolve, onerror: () => resolve({responseText: ''}), ontimeout: () => resolve({responseText: ''}) });
        });
    },


    // ── [v54.837] EVENTY FORUM — nowy format ──────────────────────────────────────────────────────────────
    //   Od 1.10.2026 forum PL nie zakłada osobnych wątków per event (z datami w tytule), tylko JEDEN wątek
    //   tygodniowy „Wydarzenia OGame: 05-11.10.2026"; właściwe eventy są w TABELI w pierwszym poście
    //   (kolumny: zakres dat z polską nazwą miesiąca | nazwa eventu). Poniższe funkcje zamieniają taki wiersz
    //   na { title, startTs, endTs }. Wyświetlany tytuł dostaje zakres dat w starym formacie „(05.10-09.10.2026)"
    //   — na nim opiera się _ieEventEnded (wygasanie dzwonka Import/Export), więc nie wolno go pomijać.
    _PL_MONTHS: [['stycz', 1], ['lut', 2], ['mar', 3], ['kwiet', 4], ['maj', 5], ['czerw', 6], ['lip', 7], ['sierp', 8], ['wrze', 9], ['paźdz', 10], ['pazdz', 10], ['listop', 11], ['grud', 12]],
    _plMonthNum: function(word) {
        let w = String(word || '').toLowerCase();
        for (let i = 0; i < this._PL_MONTHS.length; i++) { if (w.startsWith(this._PL_MONTHS[i][0])) return this._PL_MONTHS[i][1]; }
        return 0;
    },
    // Godziny z tekstu: „od godziny 18:00", „do 22:00", „18:00-22:00"; Event Systemu Nagród = 14:00 start i koniec.
    _timesFromText: function(text) {
            let sH = 0, sMin = 0, eH = 23, eMin = 59, eSec = 59;
            let low = text.toLowerCase();
            const rangeRx = /(?:od\s+(?:godzin[ay]?\s+|godz\.\s*)?(?=\d)|godzin[ay]?\s+|godz\.\s*)(\d{1,2}):(\d{2})\s*(?:[-\u2013]|do\s+(?:godzin[ay]?\s+|godz\.\s*)?)(\d{1,2}):(\d{2})/i;
            let rm = rangeRx.exec(text);
            if (rm) {
                sH = parseInt(rm[1]); sMin = parseInt(rm[2]); eH = parseInt(rm[3]); eMin = parseInt(rm[4]); eSec = 0;
            } else {
                // Pojedyncza godzina startu „od (godziny) HH:MM" — NIE ustawia końca.
                let sm = /od\s+(?:godzin[ay]?\s+|godz\.\s*)?(\d{1,2}):(\d{2})/i.exec(text);
                if (sm) { sH = parseInt(sm[1]); sMin = parseInt(sm[2]); }
                // Pojedyncza godzina końca „do (godziny) HH:MM".
                let em = /do\s+(?:godzin[ay]?\s+|godz\.\s*)?(\d{1,2}):(\d{2})/i.exec(text);
                if (em) { eH = parseInt(em[1]); eMin = parseInt(em[2]); eSec = 0; }
            }
            if (low.includes('event systemu nagród') || low.includes('system nagród')) {
                sH = 14; sMin = 0; eH = 14; eMin = 0; eSec = 0;
            }
        return { sH, sMin, eH, eMin, eSec };
    },
    // Wiersz tabeli → { startTs, endTs } albo null. Obsługuje: „5-7 października 2026", „5 - 9  października 2026",
    //   „30 września - 2 października 2026", pojedynczy dzień, „5 do 7 października", zapis liczbowy „05.10-07.10.2026",
    //   brak roku (bieżący), przełom roku, godziny z obu komórek oraz adnotację „rozpoczęty 2 października"
    //   (kontynuacja — prawdziwy start jest wcześniej niż początek tygodnia).
    _parseRowDates: function(dateText, nameText, refYear) {
        let t = String(dateText || '').replace(/[\u00a0\u2007\u2009\u202f]/g, ' ').replace(/[\u2010-\u2015\u2212]/g, '-').replace(/\s+do\s+/gi, ' - ').replace(/\s+/g, ' ').trim();
        let sD = 0, sM = 0, eD = 0, eM = 0, yr = 0, m;
        const WORD = '[a-ząćęłńóśźż]{3,}';
        if ((m = new RegExp('(?<!\\d)(\\d{1,2})(?:\\s*(' + WORD + ')(?:\\s+(\\d{4}))?)?\\s*-\\s*(\\d{1,2})\\s+(' + WORD + ')(?:\\s+(\\d{4}))?', 'i').exec(t))) {
            sD = +m[1]; eD = +m[4]; eM = this._plMonthNum(m[5]); sM = m[2] ? this._plMonthNum(m[2]) : eM; yr = +(m[6] || m[3] || 0);
        } else if ((m = new RegExp('(?<!\\d)(\\d{1,2})\\s+(' + WORD + ')(?:\\s+(\\d{4}))?', 'i').exec(t))) {
            sD = eD = +m[1]; sM = eM = this._plMonthNum(m[2]); yr = +(m[3] || 0);
        } else {
            let expanded = t.replace(/(\d{1,2})\.?\s*(?:-|do)\s*(\d{1,2})\.(\d{1,2})/gi, '$1.$3 - $2.$3');
            let vd = [];
            for (let mm of expanded.matchAll(/(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?/g)) {
                let d = +mm[1], mo = +mm[2];
                if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12) vd.push({ d, mo, y: mm[3] ? +mm[3] : 0 });
            }
            if (!vd.length) return null;
            sD = vd[0].d; sM = vd[0].mo; eD = vd[vd.length - 1].d; eM = vd[vd.length - 1].mo; yr = vd[vd.length - 1].y || vd[0].y || 0;
        }
        if (!(sD >= 1 && sD <= 31 && eD >= 1 && eD <= 31 && sM >= 1 && sM <= 12 && eM >= 1 && eM <= 12)) return null;
        let nowD = new Date(), y = yr || refYear || nowD.getFullYear(), sY = y, eY = y;
        if (new Date(y, sM - 1, sD) > new Date(y, eM - 1, eD)) {            // przełom roku
            if (yr) sY = y - 1; else if (nowD.getMonth() === 11) eY = y + 1; else sY = y - 1;
        }
        let tm = this._timesFromText(t + ' ' + String(nameText || ''));
        let startTs = new Date(sY, sM - 1, sD, tm.sH, tm.sMin, 0).getTime();
        let endTs = new Date(eY, eM - 1, eD, tm.eH, tm.eMin, tm.eSec).getTime();
        let om = /rozpocz[ęe]ty\s+(\d{1,2})\s+([a-ząćęłńóśźż]{3,})/i.exec(String(nameText || ''));
        if (om) {
            let oM = this._plMonthNum(om[2]), oD = +om[1];
            if (oM && oD >= 1 && oD <= 31) {
                let ots = new Date(oM > sM ? sY - 1 : sY, oM - 1, oD, tm.sH, tm.sMin, 0).getTime();
                if (ots < startTs) startTs = ots;
            }
        }
        if (endTs < startTs) return null;
        return { startTs, endTs };
    },
    // Nazwa eventu bez adnotacji „(kontynuacja, rozpoczęty 2 października)" i zbędnej interpunkcji.
    _cleanEventName: function(raw) {
        let n = String(raw || '').replace(/[\u00a0\u2007\u2009\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
        n = n.replace(/\s*\((?=[^)]*(?:kontynuacj|rozpocz[ęe]ty))[^)]*\)\s*/gi, ' ').replace(/\s+/g, ' ').trim();
        return n.replace(/[\s:;,\-–—]+$/, '').trim();
    },
    // Zakres w starym formacie tytułów: „05.10-09.10.2026" (jeden dzień: „05.10.2026").
    _fmtRange: function(startTs, endTs) {
        const p = (n) => String(n).padStart(2, '0');
        let s = new Date(startTs), e = new Date(endTs);
        let sTxt = p(s.getDate()) + '.' + p(s.getMonth() + 1), eDay = p(e.getDate()) + '.' + p(e.getMonth() + 1);
        let eTxt = eDay + '.' + e.getFullYear();
        return (sTxt === eDay && s.getFullYear() === e.getFullYear()) ? eTxt : sTxt + '-' + eTxt;
    },
    // Pierwszy post wątku tygodniowego → lista eventów. Podstawowo tabela (wiersze „data | nazwa"); gdy
    //   forum zmieni formę na zwykłe linie tekstu — zapas: linia z datą + następna niepusta linia jako nazwa.
    _parseWeeklyPost: function(doc, refYear, link) {
        const extract = (post) => {
            let pairs = [];
            post.querySelectorAll('tr').forEach(tr => {
                let cells = tr.querySelectorAll('td, th');
                if (cells.length >= 2) pairs.push([cells[0].textContent, cells[1].textContent]);
            });
            if (pairs.length === 0) {
                let lines = (post.textContent || '').split(/\r?\n/).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
                for (let i = 0; i < lines.length - 1; i++) {
                    if (this._parseRowDates(lines[i], lines[i + 1], refYear)) { pairs.push([lines[i], lines[i + 1]]); i++; }
                }
            }
            let out = [];
            pairs.forEach(pr => {
                let dt = this._parseRowDates(pr[0], pr[1], refYear), name = pr[1];
                if (!dt) { dt = this._parseRowDates(pr[1], pr[0], refYear); name = pr[0]; }   // odwrócone kolumny
                if (!dt) return;
                let clean = this._cleanEventName(name);
                if (!clean) return;
                out.push({ title: clean + ' (' + this._fmtRange(dt.startTs, dt.endTs) + ')', name: clean, startTs: dt.startTs, endTs: dt.endTs, link: link });
            });
            return out;
        };
        // Pierwszy post (zwykle .messageText); gdy układ strony jest inny i nic tam nie znajdziemy — cała strona.
        let first = doc.querySelector('.messageText') || doc.querySelector('.messageBody') || doc.querySelector('article');
        let out = first ? extract(first) : [];
        if (out.length === 0 && doc.body) out = extract(doc.body);
        return out;
    },
    // Ten sam event z dwóch wątków tygodniowych (np. kontynuacja) → jeden wpis z sumą zakresów.
    _mergeEventItems: function(items) {
        const key = (it) => String(it.name || '').toLowerCase().replace(/\s+/g, ' ').trim();
        const GAP = 36 * 3600 * 1000;
        let out = [];
        items.slice().sort((a, b) => a.startTs - b.startTs).forEach(it => {
            let prev = out.find(o => key(o) === key(it) && it.startTs <= o.endTs + GAP && it.endTs >= o.startTs - GAP);
            if (prev) {
                prev.startTs = Math.min(prev.startTs, it.startTs); prev.endTs = Math.max(prev.endTs, it.endTs);
                prev.title = prev.name + ' (' + this._fmtRange(prev.startTs, prev.endTs) + ')';
            } else out.push(Object.assign({}, it));
        });
        return out;
    },

    fetchForumEvents: async function(force = false, callback = null) {
        let cachedEvents = App.Storage.get('ogc_forum_events', null);
        let cachedNews = App.Storage.get('ogc_forum_news', { items: [], ts: 0 });
        let now = Date.now();
        let isOldCache = cachedEvents && (!Array.isArray(cachedEvents.ongoing) || cachedEvents.last !== undefined || !Array.isArray(cachedEvents.all));   // [v54.837] cache sprzed pełnego harmonogramu → pobierz ponownie

        let needEvents = force || isOldCache || !cachedEvents || (now - cachedEvents.ts >= 14400000);
        let needNews = force || (now - cachedNews.ts >= 14400000);

        if (!needEvents && !needNews) {
            App.UI.updateEventBadge();
            if (callback) callback();
            return;
        }

        let currentYear = new Date().getFullYear();

        // [v54.591] Wspólny parser harmonogramu z tytułu: zakres dat + godziny.
        // Obsługuje też pojedynczą godzinę startu „od godziny 18:00" i końca „do godziny 22:00".
        // Zwraca {startTs, endTs} albo null gdy w tytule nie ma dat.
        const _parseTitleSchedule = (title) => {
            let expanded = title.replace(/(\d{1,2})\.?\s*(?:-|do)\s*(\d{1,2})\.(\d{1,2})/gi, "$1.$3 - $2.$3");
            let vd = [];
            for (let mm of expanded.matchAll(/(\d{1,2})\.(\d{1,2})/g)) {
                let d = parseInt(mm[1]), m = parseInt(mm[2]);
                if (d >= 1 && d <= 31 && m >= 1 && m <= 12) vd.push({ d, m });
            }
            if (vd.length === 0) return null;
            let sD = vd[0].d, sM = vd[0].m, eD = vd[vd.length - 1].d, eM = vd[vd.length - 1].m;
            // [v54.837] logika godzin wydzielona do _timesFromText (wspólna dla tytułów i wierszy tabeli tygodniowej)
            let _tm = App.Network._timesFromText(title);
            let sH = _tm.sH, sMin = _tm.sMin, eH = _tm.eH, eMin = _tm.eMin, eSec = _tm.eSec;
            let sTs = new Date(currentYear, sM - 1, sD, sH, sMin, 0).getTime();
            let eTs = new Date(currentYear, eM - 1, eD, eH, eMin, eSec).getTime();
            if (sTs > eTs) {
                if (new Date().getMonth() === 11) eTs = new Date(currentYear + 1, eM - 1, eD, eH, eMin, eSec).getTime();
                else sTs = new Date(currentYear - 1, sM - 1, sD, sH, sMin, 0).getTime();
            }
            return { startTs: sTs, endTs: eTs };
        };

        // --- 1. EVENTY (Dział 3) ---
        // [v54.837] Od 1.10.2026 forum PL ma JEDEN wątek tygodniowy „Wydarzenia OGame: 05-11.10.2026", a eventy
        //   (z własnymi datami) są w tabeli w jego pierwszym poście. Parsowanie samego tytułu dawało jeden
        //   „event" na cały tydzień. Teraz: wątki tygodniowe czytamy z pierwszego posta (max 2 — bieżący i
        //   następny, publikowany z wyprzedzeniem), a stare wątki pojedyncze (daty w tytule) nadal po tytule.
        //   W cache trzymamy PEŁNY harmonogram (all) — „trwa / wkrótce / koniec" liczy updateEventBadge w
        //   momencie wyświetlania, więc zmiana stanu nie czeka na kolejne pobranie z forum.
        if (needEvents) {
            try {
                let res = await App.Network._fetchAsync("https://forum.pl.ogame.gameforge.com/forum/board/3-eventy-p%C5%82atne-udogodnienia-antymateria/"); // [v54.55]
                let doc = new DOMParser().parseFromString(res.responseText || '', "text/html");
                let linkEls = Array.from(doc.querySelectorAll('.messageGroupLink'));
                if (linkEls.length === 0) throw new Error('pusta lista wątków (forum niedostępne?)');

                let weekly = [], singles = [];
                linkEls.forEach(a => {
                    let href = a.getAttribute('href') || ''; if (!href) return;
                    let link = href.startsWith('http') ? href : 'https://forum.pl.ogame.gameforge.com' + href;
                    let title = (a.textContent || '').trim();
                    if (/wydarzenia\s+ogame/i.test(title)) weekly.push({ title, link, sched: _parseTitleSchedule(title) });
                    else singles.push({ title, link });
                });

                let weeksToRead = weekly.filter(w => !w.sched || w.sched.endTs >= now - 86400000)
                    .sort((x, y) => ((y.sched && y.sched.startTs) || 0) - ((x.sched && x.sched.startTs) || 0))
                    .slice(0, 2);
                let evItems = [], failedLinks = [];
                for (const w of weeksToRead) {
                    let rw = await App.Network._fetchAsync(w.link);
                    let items = App.Network._parseWeeklyPost(new DOMParser().parseFromString(rw.responseText || '', 'text/html'), currentYear, w.link);
                    if (items.length === 0) failedLinks.push(w.link);
                    items.forEach(it => { it.src = w.link; evItems.push(it); });
                }
                evItems = App.Network._mergeEventItems(evItems);

                // Stary format: osobne wątki z datami w tytule.
                singles.slice(0, 12).forEach(s => {
                    let sched = _parseTitleSchedule(s.title);
                    if (sched) evItems.push({ title: s.title, link: s.link, startTs: sched.startTs, endTs: sched.endTs });
                });

                // Nie udało się odczytać wątku tygodniowego (sieć/zmiana układu) → zachowaj jego poprzednie wpisy.
                if (failedLinks.length && cachedEvents && Array.isArray(cachedEvents.all)) {
                    cachedEvents.all.filter(it => it.src && failedLinks.includes(it.src)).forEach(it => evItems.push(it));
                }

                evItems = evItems.filter(ev => ev.endTs >= now - 86400000);
                let ongoing  = evItems.filter(ev => now >= ev.startTs && now <= ev.endTs).map(ev => ({ title: ev.title, link: ev.link, endTs: ev.endTs }));
                let upcoming = evItems.filter(ev => now < ev.startTs).map(ev => ({ title: ev.title, link: ev.link, startTs: ev.startTs }));
                cachedEvents = { ongoing, upcoming, all: evItems, ts: now };
                App.Storage.set('ogc_forum_events', cachedEvents);
            } catch(eEv) {
                // Awaria: nie nadpisuj dobrego cache pustką; ponów za ~15 min zamiast przy każdym wczytaniu strony.
                if (cachedEvents && Array.isArray(cachedEvents.all)) {
                    cachedEvents.ts = now - 14400000 + 900000;
                    App.Storage.set('ogc_forum_events', cachedEvents);
                }
            }
        }


        // --- 2. NOWOŚCI I OGŁOSZENIA (Dział 2 - najnowszy post + posty "sezon"/"uniwersum" jako HOT) ---
        if (needNews) {
            try {
                let resNews = await App.Network._fetchAsync("https://forum.pl.ogame.gameforge.com/forum/board/2-wydarzenia-i-og%C5%82oszenia/"); // [v54.55]
                let parser = new DOMParser();
                let doc = parser.parseFromString(resNews.responseText, "text/html");
                let allLinks = doc.querySelectorAll('.messageGroupLink');
                let newsItems = [];
                let regularNewsAdded = false;
                const TEN_DAYS = 10 * 24 * 3600 * 1000;   // [v54.663] HOT widoczne 10 dni od daty posta

                // Pomijamy pierwsze 5 linków (przypięte na stałe), max 35 kolejnych
                for (let i = 5; i < Math.min(35, allLinks.length); i++) {
                    let linkEl = allLinks[i];
                    let link = linkEl.getAttribute('href');
                    if (!link.startsWith('http')) link = 'https://forum.pl.ogame.gameforge.com' + link;
                    let title = linkEl.innerText.trim();
                    if (!title) continue;

                    let parentRow = linkEl.closest('li, article, .messageGroup, tr');
                    let timeEl = parentRow ? parentRow.querySelector('time[datetime], time.datetime') : null;
                    let postTs = timeEl ? new Date(timeEl.getAttribute('datetime')).getTime() : now;
                    let postAge = now - postTs;

                    // HOT: "sezon"/"anarchia" — widoczny 10 dni od daty posta
                    if (/sezon|anarchi/.test(title.toLowerCase()) && postAge <= TEN_DAYS) {
                        let endTs = postTs + TEN_DAYS;
                        if (endTs > now) newsItems.push({ title, link, endTs, isHot: true, postTs });
                        continue;
                    }

                    // NEWS: 1 najnowszy zwykły post — koniec z dat w tytule (np. antymateria
                    // „13.06.- 14.06"), a gdy brak dat — do końca bieżącego dnia.
                    if (!regularNewsAdded) {
                        let sched = _parseTitleSchedule(title);
                        let endTs;
                        if (sched) endTs = sched.endTs;
                        else { let today = new Date(); endTs = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59).getTime(); }
                        if (endTs > now) { newsItems.push({ title, link, endTs, isHot: false }); regularNewsAdded = true; }
                    }
                }

                // HOT: Dział 2 z filtrem labelIDs[1]=4 — "Uniwersum", widoczny 10 dni od daty posta
                try {
                    let resLabel = await App.Network._fetchAsync("https://forum.pl.ogame.gameforge.com/forum/board/2-wydarzenia-i-og%C5%82oszenia/?labelIDs%5B1%5D=4"); // [v54.55]
                    let docLabel = new DOMParser().parseFromString(resLabel.responseText, "text/html");
                    let labelLinks = docLabel.querySelectorAll('.messageGroupLink');

                    for (let i = 0; i < Math.min(20, labelLinks.length); i++) {
                        let linkEl2 = labelLinks[i];
                        let title2 = linkEl2.innerText.trim();
                        if (!title2.toLowerCase().includes('uniwersum')) continue;

                        let link2 = linkEl2.getAttribute('href');
                        if (!link2.startsWith('http')) link2 = 'https://forum.pl.ogame.gameforge.com' + link2;

                        let parentRow2 = linkEl2.closest('li, article, .messageGroup, tr');
                        let timeEl2 = parentRow2 ? parentRow2.querySelector('time[datetime], time.datetime') : null;
                        let postTs2 = timeEl2 ? new Date(timeEl2.getAttribute('datetime')).getTime() : now;
                        let postAge2 = now - postTs2;

                        if (postAge2 > TEN_DAYS) continue;
                        let endTs2 = postTs2 + TEN_DAYS;
                        if (endTs2 <= now) continue;
                        if (newsItems.some(n => n.title === title2)) continue;

                        newsItems.push({ title: title2, link: link2, endTs: endTs2, isHot: true, postTs: postTs2 });
                    }
                } catch(e2) {}

                cachedNews = { items: newsItems, ts: now };
                App.Storage.set('ogc_forum_news', cachedNews);
            } catch(e) {}
        }

        App.UI.updateEventBadge();
        if (callback) callback();
    }
};
