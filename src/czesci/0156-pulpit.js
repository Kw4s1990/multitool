// ============================================================
// [v54.989] PULPIT — etap 2 reorganizacji panelu (makieta „B — Pulpit z kafelkami”).
//   Kafelki w zakładce Teraz: skrót na żywo z danych, które skrypt już ma (zero zapytań do gry).
//   Klik w kafelek otwiera to samo, co dotychczasowy przycisk (Zwrot, Ekspedycje, Analiza konta…) — nic nie znika.
//   Wroga flota → czerwony pasek nad kafelkami. „Układ” = chowanie / pokazywanie kafelków (ogc_dash_hidden).
//   Wyłącznik w Opcjach: „Pulpit z kafelkami” (ogc_dash).
// ============================================================
App.Dash = {
    KEY: 'ogc_dash', HID_KEY: 'ogc_dash_hidden',
    TILES: [['floty', 'Floty', '#5b9dff'], ['cele', 'Cele', '#ff9f5a'], ['zwrot', 'Zwrot', '#63e0a1'], ['ekspe', 'Ekspedycje', '#5b9dff'], ['anom', 'Anomalie', '#e879f9'],
        ['imperium', 'Imperium', '#3fd8ea'], ['punkty', 'Punkty', '#a97bff'], ['wydarz', 'Wydarzenia', '#f2c14e'], ['budowa', 'W budowie', '#63e0a1']],   // [55.022] W budowie — na całą szerokość
    // [55.148] Własny zestaw ikon pulpitu: jedna kreska 1,4 px, kolor = kolor nagłówka kafelka (currentColor)
    ICONS: {
        floty: '<path d="M1.5 8h4l1.5-3.5L9 11.5 10.5 8h4"/>', cele: '<circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="2.5"/>', zwrot: '<path d="M13 8a5 5 0 1 1-1.5-3.5M13 2.5v3h-3"/>',
        ekspe: '<path d="M8 1.5c2 2 2.6 4.6 2.2 7.5L8 11 5.8 9C5.4 6.1 6 3.5 8 1.5z"/><circle cx="8" cy="6" r="1"/><path d="M5.8 9.5 3.5 12M10.2 9.5 12.5 12M8 11v3"/>',
        anom: '<circle cx="8" cy="8" r="2"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M12.6 3.4l-1.4 1.4M4.8 11.2l-1.4 1.4"/>',
        imperium: '<circle cx="8" cy="8" r="2.5"/><ellipse cx="8" cy="8" rx="6.5" ry="2.5" transform="rotate(-25 8 8)"/>', punkty: '<path d="M2 13V9M6 13V5M10 13V7M14 13V2"/>',
        wydarz: '<rect x="2" y="3" width="12" height="11" rx="1.5"/><path d="M2 6.5h12M5 1.5v3M11 1.5v3"/>', budowa: '<path d="M2 14l5.5-5.5M9 3l4 4-2 2-4-4z"/><path d="M6.5 7.5 8 9"/>',
        rakieta: '<path d="M8 1.5c2 2 2.6 4.6 2.2 7.5L8 11 5.8 9C5.4 6.1 6 3.5 8 1.5z"/><circle cx="8" cy="6" r="1"/><path d="M5.8 9.5 3.5 12M10.2 9.5 12.5 12M8 11v3"/>', magnes: '<path d="M3 3v5a5 5 0 0 0 10 0V3h-3v5a2 2 0 0 1-4 0V3z"/><path d="M3 5.5h3M10 5.5h3"/>'
    },
    ico: function(k) { return '<svg class="ic" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (this.ICONS[k] || '') + '</svg>'; },
    on: function() { return App.Storage.getRaw(this.KEY, 'true') !== 'false'; },
    hidden: function() { const h = App.Storage.get(this.HID_KEY, []); return Array.isArray(h) ? h : []; },
    _c: {},   // pamięć podręczna wolniejszych kafelków (Zwrot, Ekspedycje)
    _cached: function(k, ms, fn) { const c = this._c[k]; if (c && Date.now() - c.t < ms) return c.v; let v = null; try { v = fn(); } catch (e) { App.Logger.error('Dash.' + k, e); } this._c[k] = { t: Date.now(), v: v }; return v; },
    _k: function(n) { return App.GoalPlus && App.GoalPlus._kk ? App.GoalPlus._kk(n) : String(Math.round(+n || 0)); },
    _left: function(s) { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? h + ':' + String(m).padStart(2, '0') + ':' + String(x).padStart(2, '0') : m + ':' + String(x).padStart(2, '0'); },
    _e: function(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); },
    _now: function() { return Date.now() / 1000 + (App.State.serverUnixOffset || 0); },   // [55.023] czas serwera w s (arrival = sekundy serwera)
    flights: function() { const now = this._now(); return (App.Storage.get('ogame_live_flights_v35', []) || []).filter(f => f && f.arrival > now && !f._dupLeg).sort((a, b) => a.arrival - b.arrival); },
    // [55.075] Sloty floty / ekspedycji: pasek #slots istnieje tylko na stronie Flota, więc zapis (ogc_slots) starzał się i panel pokazywał np. „ekspedycje 12/12”
    //   przy trzech lotach. Gdy odczyt jest starszy niż 90 s — zajęte sloty liczymy na żywo z listy zdarzeń (własne loty / własne ekspedycje), a maksimum zostaje z odczytu.
    slots: function() {
        const SL = App.Storage.get('ogc_slots', null); if (!SL || !SL.f || !SL.e) return SL;
        if (Date.now() - (SL.ts || 0) < 90000) return SL;
        const own = this.flights().filter(f => f.themeKey !== 'hostile' && f.themeKey !== 'neutral' && String(f.missionType) !== '20'), ex = own.filter(f => String(f.missionType) === '15');
        return { f: [own.length, SL.f[1]], e: [ex.length, SL.e[1]], ts: SL.ts, live: true };
    },
    // ── dane kafelków: { v: duża liczba, s: opis, warn: kolor ostrzeżenia } ──
    data: function() {
        const now = this._now(), F = this.flights(), own = F.filter(f => f.themeKey !== 'hostile'), hos = F.filter(f => f.themeKey === 'hostile'), D = {};
        const nx = own[0];
        D.floty = own.length ? { v: this._left(nx.arrival - now), arr: nx.arrival, s: own.length + ' w locie · ' + String(nx.missionName || 'lot') + (nx.isReturn ? ' (powrót)' : '') + ' → ' + String(nx.dest || nx.coordsOnly || '').replace(/\s+/g, ' ').trim() } : { v: '—', s: 'brak lotów (lista zdarzeń gry)' };
        D.hostile = hos.length ? { n: hos.length, arr: hos[0].arrival, s: String(hos[0].dest || hos[0].coordsOnly || '').replace(/\s+/g, ' ').trim() } : null;
        D.cele = this._cached('cele', 4000, () => { let r;
        try { const G = App.GoalPlus, S = G ? G.summary() : []; if (S.length) { const T = G.totals(S), miss = S.filter(x => x.miss.m + x.miss.c + x.miss.d > 0), n = S.reduce((a, x) => a + x.n, 0);
            r = { v: T.ok ? '✔' : '✖', warn: T.ok ? '' : '#ff6b7a', s: n + ' celów · ' + (T.ok ? 'starczy na wszystkie' : 'nie starczy na wszystkie') + (miss.length ? ' · brak na ' + miss.length + ' planet' + (miss.length === 1 ? 'zie' : 'ach') : '') }; }
            else r = { v: '0', s: 'brak celów — dodaj w Rozwój › Cele' }; } catch (e) { r = { v: '—', s: 'brak danych' }; } return r; });
        D.zwrot = this._cached('zwrot', 60000, () => { const A = App.Features.Amort; if (!A || !A.model) return null; const st = A.model(); if (!Object.keys(st.planets || {}).length) return { v: '—', s: 'otwórz Imperium i ⟳' };
            const b = A.calc.rank(st, A.opts()).filter(x => isFinite(x.days))[0]; return b ? { v: A.fmtDays(b.days), s: A.name(b) + ' ' + b.from + '→' + (b.to || b.from + 1) + ' · ' + (b.p || 'konto') } : { v: '—', s: 'brak kroków' }; }) || { v: '—', s: 'brak danych' };
        D.ekspe = this._cached('ekspe', 30000, () => { const P = App.Features.Passive; if (!P || !P.expeStats) return null; const d0 = new Date(); d0.setHours(0, 0, 0, 0); const s = P.expeStats(null, Math.floor(d0.getTime() / 1000));
            // [55.001] jak „Razem MSU” w oknie Ekspedycji: surowce w MSU (K×1,5, D×3) + złom floty × stawka złomu — wcześniej zwykła suma M+K+D (6,2 mld zamiast 8,52 mld)
            const rate = P.expeShipRate(), msu = (s.resMSU || 0) + (s.fleetMSU || 0) * rate;
            return { v: s.n ? '+' + this._k(msu) + ' MSU' : '0', s: 'dziś · ' + s.n + ' wynik' + (s.n === 1 ? '' : s.n > 1 && s.n < 5 ? 'i' : 'ów') + (s.dm ? ' · ' + Math.round(s.dm).toLocaleString('pl-PL') + ' AM' : '') }; }) || { v: '—', s: 'brak danych' };
        // [55.054] Anomalie: własne misje „Inna misja” (typ 14) z listy zdarzeń gry — ile w drodze, najbliższa, ile wraca; + lit/dobę ze skanera (poziomy z Anomalii)
        try { const AN = F.filter(f => f.isOwn && /^(14|20)$/.test(String(f.missionType))), isB = f => f.isReturn || String(f.missionType) === '20', out = AN.filter(f => !isB(f)), back = AN.filter(isB), nA = out[0] || back[0];
            let li = 0, sc = 0; try { const A = App.Features.Amort, lv = App.Features.Anom.levels(), sp = A.speed(); Object.keys(lv).forEach(c => { const l = +(lv[c].lv || {})['45'] || 0; li += A.calc.lithium(l, sp) * 24; sc = Math.max(sc, l); }); } catch (_) { /* brak poziomów */ }
            const lab = f => { const nm = String(f.destNameOnly || f.dest || '').replace(/(\.\.\.|…)$/, '').trim(); let full = nm; try { full = App.Features.Anom.fullName(f.coordsOnly, nm) || nm; } catch (_) { /* nazwa z listy */ } return full + ' ' + (f.coordsOnly || ''); } /* [55.066] pełna nazwa anomalii z MSA */, ships = f => (f.shipsTotal ? ' · ' + this._k(f.shipsTotal) + ' szt.' : '');
            D.anom = AN.length ? { v: this._left(nA.arrival - now), arr: nA.arrival, s: (out.length ? out.length + ' do celu' : '') + (out.length && back.length ? ' · ' : '') + (back.length ? back.length + ' wraca' : '') + ' · najbliższa: ' + lab(nA).trim() + (li ? ' · lit ' + this._k(li) + '/d' : ''),
                    tip: AN.slice(0, 12).map(f => '• ' + (isB(f) ? '↩ ' : '→ ') + lab(f).trim() + ' za ' + this._left(f.arrival - now) + ships(f)).join('\n') + (li ? '\nLit ze skanera: ' + this._k(li) + ' / dobę (skaner do poz. ' + sc + ')' : '') }
                : { v: '—', s: 'brak misji w locie' + (li ? ' · lit ' + this._k(li) + '/d' : '') + (sc ? ' · skaner ' + sc : '') }; } catch (e) { D.anom = { v: '—', s: 'brak danych' }; }
        // [55.060] łup z ostatniej doby (dziennik nagród z kart misji w MSA › Przegląd misji)
        try { const An = App.Features.Anom, st = An && An.logStats ? An.logStats(1) : null, d = D.anom;
            if (d) { if (st && st.n) { const pr = [['M', st.m], ['K', st.c], ['D', st.d], ['lit', st.li]].filter(x => x[1] > 0).map(x => x[0] + ' ' + this._k(x[1])), sh = Object.keys(st.ships || {}).reduce((a, k) => a + st.ships[k], 0);
                    d.s2 = 'łup 24 h: ' + (pr.join(' · ') || 'brak surowców') + (sh ? ' · statki ' + this._k(sh) : '') + ' · ' + st.n + ' misji'; d.tip = (d.tip ? d.tip + '\n' : '') + 'Łup z ostatniej doby (' + st.n + ' misji): ' + (pr.join(', ') || 'brak surowców') + (sh ? ', statki ' + sh : ''); }
                else d.s2 = 'łup 24 h: otwórz MSA › Przegląd misji, żeby zapisać nagrody'; } } catch (e) { /* brak dziennika */ }
        D.imperium = this._cached('imperium', 4000, () => { let r; const PL = App.PlanetList;
        try { const R = App.Storage.getMemo('ogc_planet_resources', {}) || {}, t ={ m: 0, c: 0, d: 0 }; let full = 0; if (PL) PL._Rc = R;
            const ids = App.Storage.get('ogc_planet_ids', {}) || {}, known = Object.keys(ids).some(k => !/m$/.test(k));   // [v54.990] tylko planety z aktualnej listy (jak suma Imperium)
            Object.keys(R).forEach(k => { if (!/^\[\d+:\d+:\d+\]m?$/.test(k) || (known && !ids[k.replace(/m$/, '')])) return; const r0 = R[k] || {}, r = (PL && PL._res && r0.ts > 0 ? PL._res(r0) : null) || r0; ['m', 'c', 'd'].forEach(x => { t[x] += +r[x] || 0; });   // [v55.000] stan TERAZ (zapis + produkcja od zapisu, do pojemności) — jak Stan; wcześniej sam zapis
                if (App.PlanetList && App.PlanetList._store && ['m', 'c', 'd'].some(x => { const s = App.PlanetList._store(k, x, null, true); return s && s.f >= 0.999; })) full++; });   // [55.023] liczba planet z pełnym magazynem (raz na planetę), nie liczba surowców
            // [v54.999] + surowce w locie (własne floty, bez drugiej nogi tej samej misji, tylko jeszcze nie dolecone) — jak „MSU konta” w Stanie i suma OGLight
            const fl = { m: 0, c: 0, d: 0 }, nowS = this._now();   // [55.023] czas serwera
            (App.Storage.get('ogame_live_flights_v35', []) || []).forEach(f => { if (!f || !f.isOwn || f._dupLeg || !(+f.arrival > nowS)) return; const x = f.res || {}; ['m', 'c', 'd'].forEach(k => { fl[k] += +x[k] || 0; }); });
            ['m', 'c', 'd'].forEach(k => { t[k] += fl[k]; });
            const q = App.Storage.get('ogc_trade_ratio', { m: 3, c: 2, d: 1 }) || {}, rm = +q.m || 3, val = o => o.m + o.c * rm / (+q.c || 2) + o.d * rm / (+q.d || 1), msu = val(t), flV = val(fl);   // [v54.990] MSU wg kursu z Handlu (3:2:1 → K×1,5, D×3)
            r = { v: (msu >= 1e9 ? (msu / 1e9).toFixed(2).replace('.', ',') + ' mld' : this._k(msu)) + ' MSU',   // [v55.000] „mld” zamiast „G”   // [v54.996] 2 miejsca jak w Imperium surowce (2,97G, a nie 3,0G)
                 warn: full ? '#f2c14e' : '', s: 'M ' + this._k(t.m) + ' · K ' + this._k(t.c) + ' · D ' + this._k(t.d) + (flV > 0 ? ' · w locie ' + this._k(flV) + ' MSU' : '') + (full ? ' · pełne magazyny: ' + full : '') }; } catch (e) { r = { v: '—', s: 'brak danych' }; } finally { if (PL) PL._Rc = null; } return r; });
        try { const log = App.Storage.get('ogc_points_log', []) || [], c = log[log.length - 1], p = log[log.length - 2];
            const pd = c && p && c.ts > p.ts ? (c.total - p.total) / ((c.ts - p.ts) / 864e5) : 0;
            D.punkty = c ? { v: c.rTot ? '#' + c.rTot : this._k(c.total), s: this._k(c.total) + ' pkt' + (pd ? ' · ' + (pd > 0 ? '+' : '') + this._k(pd) + '/d' : '') } : { v: '—', s: 'otwórz Analizę konta (migawka punktów)' }; } catch (e) { D.punkty = { v: '—', s: 'brak danych' }; }
        D.wydarz = this._cached('wydarz', 5000, () => this._events()) || { v: '—', s: 'brak danych' };
        try {   // [55.022] W budowie: suma punktów z kolejek (jak w Stanie), liczba pozycji, najbliższe zakończenie
            const st = App.Storage.get('ogc_in_production_v1', null) || {}, it = st.items || {}, now = Date.now(), P = App.Features.Passive, srv = P && P._srvNowMs ? P._srvNowMs() : now;
            const L = Object.keys(it).map(k => it[k]).filter(x => x && !(x.seenAt && now - x.seenAt > 7 * 86400000));
            const pts = L.reduce((a, x) => a + (+x.points || 0), 0), nx = L.filter(x => x.finishAt > srv).sort((a, b) => a.finishAt - b.finishAt)[0];
            const nm = x => (x.name || '') + (x.toLevel ? ' ' + x.toLevel : x.count ? ' ×' + x.count : '') + (x.coords && x.coords !== '[konto]' ? ' ' + x.coords : '');   // [55.023] badania: bez „[konto]”
            D.budowa = L.length ? { v: '+' + this._k(pts) + ' pkt', s: L.length + ' w kolejkach' + (nx ? ' · najbliżej: ' + nm(nx) + ' — ' : ''), sArr: nx ? Math.floor(nx.finishAt / 1000) : 0,   // [55.023] odliczanie w osobnym spanie data-arr (s serwera) — podpis pulpitu stały, bez przebudowy co sekundę
                tip: L.map(x => '• ' + nm(x) + (x.points ? ' · +' + this._k(x.points) + ' pkt' : '')).join('\n') } : { v: '0', s: 'brak kolejek — ⟳ Imperium albo wejdź na planetę' };
        } catch (e) { D.budowa = { v: '—', s: 'brak danych' }; }
        return D;
    },
    // [v54.990] Wydarzenia z zapisanego harmonogramu (ogc_forum_events / ogc_forum_news) — także przy zwiniętej sekcji.
    //   Duża liczba = ile zostało do końca najszybciej kończącego się trwającego wydarzenia; opis = jego nazwa + ile trwa / wkrótce.
    _dur: function(ms) { const m = Math.max(0, Math.round(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); return d ? d + 'd ' + h + 'g' : h ? h + 'g ' + (m % 60) + 'min' : (m % 60) + 'min'; },
    _events: function() {
        const now = Date.now(), ev = App.Storage.getBool('ogc_hide_forum_events', false) ? null : App.Storage.get('ogc_forum_events', null), nw = App.Storage.getBool('ogc_hide_news', false) ? null : App.Storage.get('ogc_forum_news', null);
        let on = [], soon = [];
        if (ev && Array.isArray(ev.all)) { on = ev.all.filter(e => now >= e.startTs && now <= e.endTs); soon = ev.all.filter(e => e.startTs > now && e.startTs - now <= 3 * 864e5); }
        else if (ev) { on = (ev.ongoing || []).slice(); soon = (ev.upcoming || []).slice(); }
        const dis = App.Storage.get('ogc_dismissed_hot', []) || [];   // [55.136] news usunięty z listy (✕) znika też z kafelka
        if (nw && Array.isArray(nw.items)) nw.items.forEach(n => { if (n && n.endTs > now && (!n.startTs || n.startTs <= now) && dis.indexOf(n.title) < 0) on.push(n); });
        on = on.filter(e => e && e.endTs).sort((a, b) => a.endTs - b.endTs); soon.sort((a, b) => a.startTs - b.startTs);
        if (!on.length) return soon.length ? { v: 'wkrótce ' + soon.length, s: String(soon[0].title || '') + ' · start za ' + this._dur(soon[0].startTs - now) } : { v: '0', s: 'brak trwających wydarzeń' };
        const f = on[0], left = f.endTs - now;
        return { v: 'za ' + this._dur(left), warn: left < 864e5 ? '#f2c14e' : '', s: String(f.title || '').replace(/\s+/g, ' ').trim() + ' · trwa ' + on.length + (soon.length ? ' · wkrótce ' + soon.length : ''),
            tip: on.map(e => '• ' + e.title + ' — koniec za ' + this._dur(e.endTs - now)).join('\n') };
    },
    // ── klik w kafelek: to samo, co dotychczasowe przyciski ──
    _btn: function(id) { const b = document.getElementById(id); if (b) b.click(); return !!b; },
    _toGroup: function(g) { if (App.TbGroups && App.TbGroups.on()) { App.Storage.setRaw(App.TbGroups.TAB_KEY, g); App.TbGroups.apply(); } },
    // [v54.990] Kafelek = przełącznik: klik otwiera, drugi klik zamyka (Floty, Wydarzenia, Zwrot, Ekspedycje, Punkty).
    //   Cele / Imperium przechodzą do zakładki Rozwój i pokazują swoją sekcję (tam zamyka je ten sam przycisk Cele / Stan).
    isOpen: function(k) {
        const vis = el => !!(el && el.style.display !== 'none' && el.style.display !== '');
        if (k === 'floty' || k === 'hostile') return !App.Storage.getBool('ogc_hide_fleet', false);
        if (k === 'wydarz') { const eb = App.State.ui && App.State.ui.eventBadge; return !!(eb && eb.style.display !== 'none' && !App.Storage.getBool('ogc_events_hidden', false)); }
        if (k === 'zwrot') return !!(App.Features.Amort && App.Features.Amort.isOpen());
        if (k === 'anom') return !!(App.Features.Anom && App.Features.Anom.isOpen());
        if (k === 'ekspe') return vis(document.getElementById('ogc-expe-popup'));
        if (k === 'punkty') { const x = document.getElementById('ogc-acct-popup'); return !!(x && x.style.display === 'block'); }
        return false;
    },
    // ── [55.046] Akcje na dole pulpitu: 🚀 Wyślij ekspedycje i 🧲 Zbierz (cel wybierasz w panelu planet z prawej strony gry) ──
    _pl: function() {   // planety w kolejności panelu planet gry
        const ids = App.Storage.get('ogc_planet_ids', {}) || {}, out = [];
        document.querySelectorAll('#planetList .smallplanet').forEach(el => { const m = /(\d+):(\d+):(\d+)/.exec((el.querySelector('.planet-koords') || {}).textContent || ''); if (!m) return; const k = '[' + m[1] + ':' + m[2] + ':' + m[3] + ']'; if (ids[k]) out.push({ k: k, id: ids[k], name: ((el.querySelector('.planet-name') || {}).textContent || k).trim(), moon: ids[k + 'm'] || '' }); });
        if (!out.length) Object.keys(ids).filter(k => !/m$/.test(k)).forEach(k => out.push({ k: k, id: ids[k], name: k, moon: ids[k + 'm'] || '' }));
        return out;
    },
    _modal: function(html, onClick) {
        let m = document.getElementById('ogc-dash-dlg'); if (m) m.remove();
        if (!document.getElementById('ogc-dash-dlg-css')) { const st = document.createElement('style'); st.id = 'ogc-dash-dlg-css'; st.textContent = '#ogc-dash-dlg{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:100000;width:min(780px,94vw);max-height:88vh;overflow:auto;background:#0a1830;border:1px solid #3fd8ea;border-radius:12px;padding:12px 16px;color:#dce9f6;font:13px Arial,sans-serif;box-shadow:0 0 30px rgba(0,0,0,.7)}#ogc-dash-dlg h4{margin:0 0 8px;font-size:15px;color:#7fd8ff}#ogc-dash-dlg .row{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin:8px 0}#ogc-dash-dlg .grid2{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:3px 14px}#ogc-dash-dlg label{display:block;cursor:pointer}#ogc-dash-dlg select{background:#0a1830;color:#dce9f6;border:1px solid #2f6fb5;border-radius:6px;padding:2px 6px}#ogc-dash-dlg .b{cursor:pointer;display:inline-block;border:1px solid #2f6fb5;border-radius:999px;padding:3px 12px;background:#10203a;color:#dce9f6}#ogc-dash-dlg .b.on{background:#1a4a7a;border-color:#3fd8ea}#ogc-dash-dlg small{color:#8298af}#ogc-dash-dlg .x{float:right}'
            + '#ogc-dash-dlg:has(.cs){width:min(500px,94vw);padding:16px 18px 14px}#ogc-dash-dlg .cs h4{display:flex;align-items:center;gap:8px;margin:0 0 14px;padding-right:36px;font-size:16px}#ogc-dash-dlg .cs h4 i{font-style:normal;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:8px;background:#12304f;font-size:16px}'
            + '#ogc-dash-dlg .cs .x{position:absolute;right:12px;top:12px;float:none;width:28px;height:28px;padding:0;display:flex;align-items:center;justify-content:center;border-radius:8px}'
            + '#ogc-dash-dlg .cs .g{display:grid;grid-template-columns:1fr 1fr;gap:12px}#ogc-dash-dlg .cs .f{display:flex;flex-direction:column;gap:5px;min-width:0}#ogc-dash-dlg .cs .f.w{grid-column:1/-1}#ogc-dash-dlg .cs .f>span:first-child{font-size:11px;color:#8298af;letter-spacing:.3px;text-transform:uppercase}'
            + '#ogc-dash-dlg .cs select{width:100%;box-sizing:border-box;height:34px;padding:0 8px;font-size:13px;background:#0c1d36;border-color:#24507f}#ogc-dash-dlg .cs select:focus{outline:0;border-color:#3fd8ea}'
            + '#ogc-dash-dlg .cs .tr{display:flex;gap:8px}#ogc-dash-dlg .cs .tr select{flex:1}#ogc-dash-dlg .cs .tr .b{flex:none;height:34px;box-sizing:border-box;display:inline-flex;align-items:center;border-radius:8px}'
            + '#ogc-dash-dlg .cs .ft{display:flex;justify-content:flex-end;gap:8px;margin-top:16px;padding-top:12px;border-top:1px solid #1b3350}#ogc-dash-dlg .cs .ft .b{height:34px;box-sizing:border-box;display:inline-flex;align-items:center;border-radius:8px;padding:0 16px}#ogc-dash-dlg .cs small{display:block;margin-top:12px;line-height:1.5;font-size:11.5px}'
            + '@media(max-width:520px){#ogc-dash-dlg .cs .g{grid-template-columns:1fr}#ogc-dash-dlg .cs .tr{flex-direction:column}}'; document.head.appendChild(st); }
        m = document.createElement('div'); m.id = 'ogc-dash-dlg'; m.innerHTML = html; document.body.appendChild(m);
        m.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (!b) return; const a = b.getAttribute('data-a'); if (a === 'x') m.remove(); else onClick(a, m, b); });
        return m;
    },
    // [55.109] Kafelek wysyła od razu wg zapisanych ustawień; ⚙ otwiera okno ustawień (pierwszy raz — okno)
    expRun: function() {
        const G = App.GoalPlus, sv = App.Storage.get(G.EXP_PL_KEY, null); if (!sv) { this.expDialog(); return; }
        const known = this._pl().map(p => p.k), ks = sv.filter(k => known.indexOf(k) >= 0); if (!ks.length) { this.expDialog(); return; }
        const sh = +App.Storage.get(G.EXP_SHIP_KEY, 203) || 203, es = String(App.Storage.get(G.EXP_ESC_KEY, 'auto')), per = +App.Storage.get('ogc_exp_per', 1) || 1;
        G.startExpeditions(ks, sh, es, per);
    },
    expDialog: function() {
        const G = App.GoalPlus, sv = App.Storage.get(G.EXP_PL_KEY, null), ship = +App.Storage.get(G.EXP_SHIP_KEY, 203), esc = String(App.Storage.get(G.EXP_ESC_KEY, 'auto')), per = +App.Storage.get('ogc_exp_per', 1) || 1, pl = this._pl(), e = this._e.bind(this);
        const opt = (v, t, cur) => '<option value="' + v + '"' + (String(cur) === String(v) ? ' selected' : '') + '>' + t + '</option>';
        this._modal('<span class="b x" data-a="x">✕</span><h4>🚀 Ekspedycje z planet</h4><div class="row"><span>Statek: <select id="ogc-ex-ship">' + opt(203, 'DT', ship) + opt(202, 'MT', ship) + opt(219, 'Pionier', ship) + '</select></span><span>Statek bojowy: <select id="ogc-ex-esc">'
            + [['auto', 'auto'], ['none', 'bez statku bojowego'], ['204', 'Lekki myśliwiec'], ['205', 'Ciężki myśliwiec'], ['206', 'Krążownik'], ['207', 'Okręt wojenny'], ['215', 'Pancernik'], ['213', 'Niszczyciel'], ['211', 'Bombowiec'], ['218', 'Rozpruwacz']].map(x => opt(x[0], x[1], esc)).join('')
            + '</select></span><span>Ekspedycji z planety: <select id="ogc-ex-per">' + opt(1, '1', per) + opt(2, '2', per) + opt(3, '3', per) + '</select></span><span class="b" data-a="all">wszystkie</span><span class="b" data-a="none">żadne</span></div><div class="grid2">'
            + pl.map(p => '<label><input type="checkbox" class="ogc-ex-c" data-k="' + e(p.k) + '"' + (!sv || sv.indexOf(p.k) >= 0 ? ' checked' : '') + '> ' + e(p.name) + ' <small>' + e(p.k) + '</small></label>').join('') + '</div>'
            + '<div class="row"><span class="b on" data-a="go">💾 Zapisz i wyślij</span></div><small>Skład liczony z top1, klasy, dopalaczy i ładowności + sonda i Pionier (zawsze, jeśli są) + wybrany statek bojowy. Ustawienia są zapamiętywane. Przy 1 ekspedycji z planety planety z lecącą ekspedycją są pomijane; przy 2 / 3 wysyła kolejne z tej samej planety ze statków, które na niej zostały (do limitu slotów). „Dalej” i „Wyślij” klikasz sam.</small>',
            (a, m) => { if (a === 'all' || a === 'none') m.querySelectorAll('.ogc-ex-c').forEach(c => { c.checked = a === 'all'; });
                else if (a === 'go' || a === 'go2' || a === 'go3') { const ks = Array.from(m.querySelectorAll('.ogc-ex-c')).filter(c => c.checked).map(c => c.getAttribute('data-k')), sh = +m.querySelector('#ogc-ex-ship').value, es = m.querySelector('#ogc-ex-esc').value; if (!ks.length) return; App.Storage.set(G.EXP_PL_KEY, ks); App.Storage.set(G.EXP_SHIP_KEY, sh); App.Storage.set(G.EXP_ESC_KEY, es); const pr = +m.querySelector('#ogc-ex-per').value || 1; App.Storage.set('ogc_exp_per', pr); m.remove(); G.startExpeditions(ks, sh, es, pr); } });
    },
    collectPick: function(setOnly) {   // klik w planetę (albo jej księżyc) w panelu planet gry = cel zbierania (setOnly: tylko zapisuje cel domyślny)
        if (this._pickOff) { this._pickOff(); return; }
        const bar = document.createElement('div'); bar.id = 'ogc-pick-bar'; bar.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:99999;background:#0a1830;border:1px solid #3fd8ea;border-radius:10px;padding:6px 14px;color:#dce9f6;font:12px Arial,sans-serif;box-shadow:0 0 16px rgba(63,216,234,.4)';
        bar.innerHTML = '<b style="color:#7fd8ff">🧲 Zbierz</b> — kliknij planetę docelową w panelu planet po prawej (ikonka księżyca = cel na księżycu) · <span data-x="1" style="cursor:pointer;border:1px solid #ff5a5a;color:#ff9a9a;border-radius:6px;padding:1px 8px">Anuluj</span>'; document.body.appendChild(bar);
        const off = () => { document.removeEventListener('click', onc, true); document.removeEventListener('keydown', onk, true); bar.remove(); this._pickOff = null; };
        const onc = ev => { if (ev.target.closest('#ogc-pick-bar [data-x]')) { off(); return; } const el = ev.target.closest && ev.target.closest('#planetList .smallplanet'), rp = !el && ev.target.closest && ev.target.closest('#ogc-pp .r[data-co], #ogc-pp .tile[data-co]'); if (!el && !(rp && !ev.target.closest('.fx, .otb, [data-oa]'))) return; ev.preventDefault(); ev.stopPropagation();   // [55.200] celownik działa też w naszym panelu planet (gdy ukrywa listę z gry) — wcześniej klik przechodził na planetę i wybór ginął
            let k, moon; if (el) { const m = /(\d+):(\d+):(\d+)/.exec((el.querySelector('.planet-koords') || {}).textContent || ''); if (!m) return; k = '[' + m[1] + ':' + m[2] + ':' + m[3] + ']'; moon = !!ev.target.closest('.moonlink, .moon'); } else { k = rp.getAttribute('data-co'); moon = !!ev.target.closest('.zr, .omo, .mo, .tm'); } if (!/^\[\d+:\d+:\d+\]$/.test(k || '')) return; off(); const to = k + (moon ? 'm' : ''); if (setOnly) { const c = this.colCfg(); c.target = to; App.Storage.set(this.COL_KEY, c); const bx = document.getElementById('ogc-dash'); if (bx) bx._sig = null; this.render(); this.colDialog(); } else this.colStart(to); };
        const onk = ev => { if (ev.key === 'Escape') off(); };
        document.addEventListener('click', onc, true); document.addEventListener('keydown', onk, true); this._pickOff = off;
    },
    // [55.178] Zbierz: ustawienia pod ⚙ (statek, misja, cel domyślny). Z celem: 1 klik = start; bez celu: klik → celownik → wybór planety = start
    COL_KEY: 'ogc_col_cfg',
    colCfg: function() { const c = App.Storage.get(this.COL_KEY, null) || {}; return { ship: +c.ship || +App.Storage.get('ogc_map_ship', 0) || 203, mission: c.mission === 4 ? 4 : 3, target: String(c.target || ''), prio: /^(?!.*(.).*\1)[mcd]{3}$/.test(String(c.prio || '')) ? String(c.prio) : 'dcm', nofood: !!c.nofood }; },   // [55.201] nofood = nie dokładaj jedzenia do ładunku; [55.200] prio = kolejność pakowania ładunku (m = metal, c = kryształ, d = deuter)
    colStart: function(to) { const c = this.colCfg(); try { App.GoalPlus.startCollect(to, c.mission, c.ship); } catch (err) { App.Logger.error('Dash.colStart', err); } },
    colRun: function() {
        if (this._pickOff) { this._pickOff(); return; }
        const c = this.colCfg(), base = c.target.replace(/m$/, ''), known = this._pl().some(p => p.k === base);
        if (c.target && known) { setTimeout(() => this.colStart(c.target), 250); return; }
        this.collectPick();
    },
    colDialog: function() {
        const c = this.colCfg(), e = this._e.bind(this), pl = this._pl(), opt = (v, t, cur) => '<option value="' + v + '"' + (String(cur) === String(v) ? ' selected' : '') + '>' + t + '</option>';
        const tg = ['<option value="">— brak (wybieram celownikiem) —</option>'].concat(pl.reduce((a, p) => { a.push(opt(p.k, e(p.name) + ' ' + e(p.k), c.target)); if (p.moon) a.push(opt(p.k + 'm', '🌙 ' + e(p.name) + ' ' + e(p.k), c.target)); return a; }, [])).join('');
        this._modal('<div class="cs"><span class="b x" data-a="x">✕</span><h4><i>🧲</i>Zbierz — ustawienia</h4><div class="g"><label class="f"><span>Statek do transportu</span><select id="ogc-cs-ship">' + opt(203, 'Duży transporter (DT)', c.ship) + opt(202, 'Mały transporter (MT)', c.ship) + opt(219, 'Pionier', c.ship) + opt(209, 'Recykler', c.ship) + '</select></label><label class="f"><span>Misja</span><select id="ogc-cs-mis">' + opt(3, 'Transport', c.mission) + opt(4, 'Stacjonuj', c.mission) + '</select></label>'
            + '<label class="f w"><span>Kolejność pakowania, gdy brakuje statków</span><select id="ogc-cs-prio">' + [['dcm', 'Deuter → Kryształ → Metal (jak w grze)'], ['mdc', 'Metal → Deuter → Kryształ'], ['mcd', 'Metal → Kryształ → Deuter'], ['dmc', 'Deuter → Metal → Kryształ'], ['cmd', 'Kryształ → Metal → Deuter'], ['cdm', 'Kryształ → Deuter → Metal']].map(x => opt(x[0], x[1], c.prio)).join('') + '</select></label>'
            + '<label class="f w" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="ogc-cs-nofood"' + (c.nofood ? ' checked' : '') + '><span>Ignoruj jedzenie (nie dodawaj do transportu / stacjonuj)</span></label>'
            + '<div class="f w"><span>Planeta docelowa (zawsze tu)</span><div class="tr"><select id="ogc-cs-to">' + tg + '</select><span class="b" data-a="pick">🎯 Wybierz celownikiem</span></div></div></div>'
            + '<div class="ft"><span class="b" data-a="go">🧲 Zapisz i zbierz</span><span class="b on" data-a="save">💾 Zapisz</span></div><small>Z ustawioną planetą docelową jeden klik w „Zbierz” od razu przechodzi do floty. Bez planety: klik → celownik → klik w planetę w panelu po prawej. Statki dobierane są pod zawartość każdej planety, ładunek maksymalny; „Dalej” i „Wyślij” klikasz sam.</small></div>',
            (a, m) => { const sv =() => { const cf = { ship: +m.querySelector('#ogc-cs-ship').value, mission: +m.querySelector('#ogc-cs-mis').value === 4 ? 4 : 3, target: m.querySelector('#ogc-cs-to').value, prio: m.querySelector('#ogc-cs-prio').value, nofood: !!m.querySelector('#ogc-cs-nofood').checked }; App.Storage.set(this.COL_KEY, cf); App.Storage.set('ogc_map_ship', cf.ship); const bx = document.getElementById('ogc-dash'); if (bx) bx._sig = null; this.render(); return cf; };
                if (a === 'save') { sv(); m.remove(); } else if (a === 'pick') { sv(); m.remove(); this.collectPick(true); } else if (a === 'go') { const cf = sv(); m.remove(); if (cf.target) this.colStart(cf.target); else this.collectPick(); } });
    },
    collectDialog: function(to) {
        const G = App.GoalPlus, base = to.replace(/m$/, ''), pl = this._pl().find(x => x.k === base), nm = (pl ? pl.name : base) + (/m$/.test(to) ? ' 🌙' : ''), e = this._e.bind(this), cur = String(App.Storage.get('ogc_map_ship', '') || G.ship()[0]);
        this._modal('<span class="b x" data-a="x">✕</span><h4>🧲 Zbierz do: ' + e(nm) + ' <small>' + e(to) + '</small></h4><div class="row"><span>Statek: <select id="ogc-co-ship">' + [['203', 'Duży transporter (DT)'], ['202', 'Mały transporter (MT)'], ['219', 'Pionier'], ['209', 'Recykler']].map(s => '<option value="' + s[0] + '"' + (cur === s[0] ? ' selected' : '') + '>' + s[1] + '</option>').join('') + '</select></span></div>'
            + '<div class="row"><span class="b on" data-a="m3">🚚 Transportuj</span><span class="b on" data-a="m4">🏠 Stacjonuj</span></div><small>Ze wszystkich pozostałych planet, po kolei: statki dobrane pod zawartość planety, ładunek maksymalny. „Dalej” i „Wyślij” klikasz sam; po wysyłce skrypt przechodzi do następnej planety.</small>',
            (a, m) => { if (a !== 'm3' && a !== 'm4') return; const sh = +m.querySelector('#ogc-co-ship').value; App.Storage.set('ogc_map_ship', sh); m.remove(); try { G.startCollect(to, a === 'm4' ? 4 : 3, sh); } catch (err) { App.Logger.error('Dash.collect', err); } });
    },
    go: function(k) {
        if (k === 'a_expcfg') { this.expDialog(); return; } if (k === 'a_exp') { this.expRun(); return; } if (k === 'a_col') { this.colRun(); return; } if (k === 'a_colcfg') { this.colDialog(); return; }
        if (k === 'hostile') { if (!this.isOpen('floty')) this._btn('ogc-fleet-toolbar-btn'); const h = document.getElementById('ogc-fleet-header'); if (h) h.scrollIntoView({ block: 'nearest' }); return; }
        const open = this.isOpen(k);
        if (k === 'floty') { this._btn('ogc-fleet-toolbar-btn'); if (!open) { const h = document.getElementById('ogc-fleet-header'); if (h) h.scrollIntoView({ block: 'nearest' }); } }
        else if (k === 'wydarz') this._btn('ogc-news-toolbar-btn');
        else if (k === 'zwrot') this._btn('ogc-amort-btn-tb');
        else if (k === 'anom') this._btn('ogc-anom-btn-tb');
        else if (k === 'ekspe') this._btn('ogc-expe-btn-tb');
        else if (k === 'punkty') { if (App.UI.openAccountPopup) App.UI.openAccountPopup(); }
        else if (k === 'budowa') k = 'imperium';   // [55.022] W budowie jest w sekcji Imperium surowce (Stan)
        if (k === 'cele' || k === 'imperium') {
            const sec = k === 'cele' ? 'cele' : 'imperium_surowce', TG = App.TbGroups;
            if (TG && TG.on()) { App.Storage.setRaw(TG.SUB_KEY, sec); App.Storage.setRaw('ogc_sec_' + sec + '_collapsed', 'false'); this._toGroup('rozwoj'); }
            if (!App.State.isStatsOpen) this._btn(k === 'cele' && TG && TG.on() ? 'ogc-goal-btn-tb' : 'ogc-stats-btn-tb');   // [55.102] w grupach klik „Stan” przełączał na Imperium zamiast zostać na Celach
            const hd = document.querySelector('.ogc-section-header[data-section="' + sec + '"]'), body = hd && hd.nextElementSibling;
            if (body && body.classList.contains('collapsed')) { body.classList.remove('collapsed'); const tg = hd.querySelector('.ogc-section-toggle'); if (tg) tg.innerHTML = '▼'; }
            if (hd) hd.scrollIntoView({ block: 'nearest' }); if (TG) TG.apply();
        }
    },
    css: '#ogc-dash{padding:7px 7px 3px;border-bottom:1px solid var(--sep,#0f1c2e);flex:1 1 auto;min-height:0;overflow-y:auto}#ogc-dash .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}'
        + '#ogc-dash .tile{all:unset;box-sizing:border-box;display:block;cursor:pointer;min-height:66px;padding:7px 9px;border-radius:8px;border:1px solid #13233a;background:#0b1524;color:#cbdcf0;font-family:Arial,sans-serif}'
        + '#ogc-dash .tile:hover{border-color:#2a4a72}#ogc-dash .tile.on{border-color:#3f6ea3;background:#10203a}#ogc-dash .tile:focus-visible{outline:2px solid #3fd8ea}#ogc-dash .tile.wide{grid-column:1 / -1}#ogc-dash .tile .h{display:flex;align-items:center;gap:6px;font-size:10px;font-weight:700}'
        + '#ogc-dash .tile .v{display:block;margin-top:3px;font:800 15px/1.2 monospace;color:#fff}#ogc-dash .tile .s{display:block;margin-top:2px;font-size:9.5px;color:#9fb4ca;line-height:1.35;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
        + '#ogc-dash .alert{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:8px;width:100%;cursor:pointer;margin-bottom:6px;padding:8px 10px;border-radius:8px;background:rgba(255,107,122,.12);border:1px solid rgba(255,107,122,.5);font-family:Arial,sans-serif}'
        + '#ogc-dash .alert b{color:#ff6b7a;font-size:11px}#ogc-dash .alert span{color:#e7b9bf;font-size:10px}#ogc-dash .alert i{width:10px;height:10px;border-radius:3px;background:#ff6b7a;flex-shrink:0}'
        + '#ogc-dash .tile .h svg{flex:none}.mt-fonts #ogc-dash .tile .h{font-family:"MT Orbitron",Arial,sans-serif;font-weight:500;font-size:9.5px;letter-spacing:.05em;text-transform:uppercase}.mt-fonts #ogc-dash .tile .v{font-family:"MT JetBrains Mono",monospace;font-weight:500;font-feature-settings:"zero" 1,"tnum" 1}.mt-fonts #ogc-dash .tile .s{font-family:"MT Rajdhani",Arial,sans-serif;font-weight:500;font-size:11px}'
        + '#ogc-dash .gear{float:right;font-size:15px;line-height:1;padding:2px 4px;cursor:pointer}'
        + '@media (pointer:coarse),(max-width:700px){#ogc-dash .grid.act .tile{min-height:92px;padding:12px 12px}#ogc-dash .grid.act .tile .h{font-size:13px}#ogc-dash .grid.act .tile .s{font-size:12px;white-space:normal;margin-top:5px}#ogc-dash .grid.act .gear{font-size:24px;padding:10px 12px;margin:-8px -8px 0 6px;border-radius:10px;background:rgba(63,216,234,.1)}}'
        + '#ogc-dash .foot{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-top:5px;font-size:9px;color:#8fa3b8}#ogc-dash .foot button{all:unset;cursor:pointer;padding:2px 7px;border-radius:10px;border:1px solid #13233a;color:#9fb4ca;font:9px Arial,sans-serif}'
        + '#ogc-dash .foot button.off{border-style:dashed;color:#6f8399}#ogc-dash .foot button.lay{margin-left:auto}',
    html: function() {
        const D = this.data(), hid = this.hidden(), lay = !!this._layout;
        let h = '';
        if (D.hostile) h += '<button type="button" class="alert" data-dk="hostile"><i></i><b>Wroga flota' + (D.hostile.n > 1 ? ' (' + D.hostile.n + ')' : '') + ' → ' + this._e(D.hostile.s) + '</b><span data-pre="za " data-arr="' + D.hostile.arr + '">za ' + this._left(D.hostile.arr - this._now()) + '</span></button>';
        const vis = this.TILES.filter(t => hid.indexOf(t[0]) < 0), nrm = vis.filter(x => x[0] !== 'floty' && x[0] !== 'budowa');   // [55.022] floty i W budowie zawsze na szerokość
        const hostLen = h.length;   // [55.110] przyciski akcji wstawiane nad kafelki (pod alarm wrogiej floty)
        h += '<div class="grid">' + vis.map((t, i) => { const d = D[t[0]] || { v: '—', s: '' };
            return '<button type="button" class="tile' + (this.isOpen(t[0]) ? ' on' : '') + (t[0] === 'floty' || t[0] === 'budowa' || (t === nrm[nrm.length - 1] && nrm.length % 2) ? ' wide' : '') + '" data-dk="' + t[0] + '" title="' + this._e(t[1] + ': ' + (d.tip || d.s)) + '"><span class="h" style="color:' + t[2] + '">' + this.ico(t[0]) + t[1] + '</span>'
                + '<span class="v"' + (d.warn ? ' style="color:' + d.warn + '"' : '') + (d.arr ? ' data-arr="' + d.arr + '"' : '') + '>' + this._e(d.v) + '</span><span class="s">' + this._e(d.s) + (d.sArr ? '<span data-pre="za " data-arr="' + d.sArr + '">za ' + this._left(d.sArr - this._now()) + '</span>' : '') + '</span>' + (d.s2 ? '<span class="s">' + this._e(d.s2) + '</span>' : '') + '</button>'; }).join('') + '</div>';
        const SL = this.slots(), slS = SL && SL.e ? 'sloty ekspedycji ' + (SL.live ? '~' : '') + SL.e[0] + '/' + SL.e[1] + (SL.f ? ' · floty ' + (SL.live ? '~' : '') + SL.f[0] + '/' + SL.f[1] : '') : 'wybór planet i statku';   // [55.046] sloty na kafelku
        const cc = this.colCfg(), colS = (cc.target ? '→ ' + ((this._pl().find(p => p.k === cc.target.replace(/m$/, '')) || {}).name || cc.target) + (/m$/.test(cc.target) ? ' 🌙' : '') : 'cel: celownik') + ' · ' + ({ 203: 'DT', 202: 'MT', 219: 'Pionier', 209: 'Recykler' }[cc.ship] || cc.ship) + ' · ' + (cc.mission === 4 ? 'stacjonuj' : 'transport');
        const act = '<div class="grid act" style="margin-bottom:6px"><button type="button" class="tile" data-dk="a_exp" title="Wyślij ekspedycje według zapisanych ustawień (⚙ — zmień ustawienia)"><span class="gear" data-dk="a_expcfg" title="Ustawienia ekspedycji">⚙</span><span class="h" style="color:#5b9dff">🚀 Wyślij ekspedycje</span><span class="s"' + (SL && SL.e && SL.e[0] >= SL.e[1] ? ' style="color:#f2c14e"' : '') + '>' + this._e(slS) + '</span></button><button type="button" class="tile' + (this._pickOff ? ' on' : '') + '" data-dk="a_col" title="Zbierz surowce ze wszystkich planet do planety docelowej (⚙ — statek, misja, cel)"><span class="gear" data-dk="a_colcfg" title="Ustawienia zbierania (statek, misja, cel)">⚙</span><span class="h" style="color:#3fd8ea">🧲 Zbierz</span><span class="s">' + this._e(colS) + '</span></button></div>';
        h = h.slice(0, hostLen) + act + h.slice(hostLen);
        h += '<div class="foot">' + (lay ? '<span>Pokaż / ukryj:</span>' + this.TILES.map(t => '<button type="button" data-dt="' + t[0] + '" class="' + (hid.indexOf(t[0]) >= 0 ? 'off' : '') + '">' + (hid.indexOf(t[0]) >= 0 ? '+ ' : '✓ ') + t[1] + '</button>').join('') : '')
            + '<button type="button" class="lay" data-dlay="1">' + (lay ? 'Gotowe' : 'Układ') + '</button></div>';
        return h;
    },
    render: function() {
        const panel = document.getElementById('customOgamePanelFull'), tb = panel && panel.querySelector('.ogc-toolbar'); let box = document.getElementById('ogc-dash');
        if (!this.on() || !tb) { if (box) box.remove(); return; }
        if (!document.getElementById('ogc-dash-css')) { const st = document.createElement('style'); st.id = 'ogc-dash-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); }
        if (!box) { box = document.createElement('div'); box.id = 'ogc-dash'; box.setAttribute('data-tbg', 'teraz'); box.addEventListener('click', e => this._click(e)); }
        const after = document.getElementById('ogc-tbg-hint') || tb; if (box.previousElementSibling !== after) after.parentNode.insertBefore(box, after.nextSibling);
        if (box.offsetParent === null && box.innerHTML) return;   // zakładka nieaktywna / panel zwinięty — nie licz na darmo
        const h = this.html(), sig = h.replace(/data-arr="(\d+)">[^<]*</g, 'data-arr="$1"><').replace(/ title="[^"]*"/g, '');
        if (box._sig !== sig) { box._sig = sig; box.innerHTML = h; }
        else { const now = this._now(); box.querySelectorAll('[data-arr]').forEach(el => { const txt = (el.getAttribute('data-pre') || '') + this._left(+el.getAttribute('data-arr') - now); if (el.textContent !== txt) el.textContent = txt; }); }   // [55.023] czas serwera; przedrostek z data-pre („za ” — alarm, W budowie)
    },
    _click: function(e) {
        const t = e.target.closest('[data-dk],[data-dt],[data-dlay]'); if (!t) return; e.stopPropagation();
        if (t.hasAttribute('data-dlay')) { this._layout = !this._layout; }
        else if (t.hasAttribute('data-dt')) { const k = t.getAttribute('data-dt'), h = this.hidden(), i = h.indexOf(k); if (i >= 0) h.splice(i, 1); else h.push(k); App.Storage.set(this.HID_KEY, h); }
        else this.go(t.getAttribute('data-dk'));
        const box = document.getElementById('ogc-dash'); if (box) box._sig = null; this.render();
    },
    setup: function() {
        try { this.render(); setInterval(() => { if (!document.hidden) { try { this.render(); } catch (e) { App.Logger.error('Dash.render', e); } } }, 1000); }
        catch (e) { App.Logger.error('Dash.setup', e); }
    }
};
