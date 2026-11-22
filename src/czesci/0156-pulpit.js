    // ============================================================
    // [v54.989] PULPIT — etap 2 reorganizacji panelu (makieta „B — Pulpit z kafelkami”).
    //   Kafelki w zakładce Teraz: skrót na żywo z danych, które skrypt już ma (zero zapytań do gry).
    //   Klik w kafelek otwiera to samo, co dotychczasowy przycisk (Zwrot, Ekspedycje, Analiza konta…) — nic nie znika.
    //   Wroga flota → czerwony pasek nad kafelkami. „Układ” = chowanie / pokazywanie kafelków (ogc_dash_hidden).
    //   Wyłącznik w Opcjach: „Pulpit z kafelkami” (ogc_dash).
    // ============================================================
    App.Dash = {
        KEY: 'ogc_dash', HID_KEY: 'ogc_dash_hidden',
        TILES: [['floty', 'Floty', '#5b9dff'], ['cele', 'Cele', '#ff9f5a'], ['zwrot', 'Zwrot', '#63e0a1'], ['ekspe', 'Ekspedycje', '#5b9dff'],
            ['imperium', 'Imperium', '#3fd8ea'], ['punkty', 'Punkty', '#a97bff'], ['wydarz', 'Wydarzenia', '#f2c14e'], ['budowa', 'W budowie', '#63e0a1']],   // [55.022] W budowie — na całą szerokość
        on: function() { return App.Storage.getRaw(this.KEY, 'true') !== 'false'; },
        hidden: function() { const h = App.Storage.get(this.HID_KEY, []); return Array.isArray(h) ? h : []; },
        _c: {},   // pamięć podręczna wolniejszych kafelków (Zwrot, Ekspedycje)
        _cached: function(k, ms, fn) { const c = this._c[k]; if (c && Date.now() - c.t < ms) return c.v; let v = null; try { v = fn(); } catch (e) { App.Logger.error('Dash.' + k, e); } this._c[k] = { t: Date.now(), v: v }; return v; },
        _k: function(n) { return App.GoalPlus && App.GoalPlus._kk ? App.GoalPlus._kk(n) : String(Math.round(+n || 0)); },
        _left: function(s) { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? h + ':' + String(m).padStart(2, '0') + ':' + String(x).padStart(2, '0') : m + ':' + String(x).padStart(2, '0'); },
        _e: function(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); },
        _now: function() { return Date.now() / 1000 + (App.State.serverUnixOffset || 0); },   // [55.023] czas serwera w s (arrival = sekundy serwera)
        flights: function() { const now = this._now(); return (App.Storage.get('ogame_live_flights_v35', []) || []).filter(f => f && f.arrival > now && !f._dupLeg).sort((a, b) => a.arrival - b.arrival); },
        // ── dane kafelków: { v: duża liczba, s: opis, warn: kolor ostrzeżenia } ──
        data: function() {
            const now = this._now(), F = this.flights(), own = F.filter(f => f.themeKey !== 'hostile'), hos = F.filter(f => f.themeKey === 'hostile'), D = {};
            const nx = own[0];
            D.floty = own.length ? { v: this._left(nx.arrival - now), arr: nx.arrival, s: own.length + ' w locie · ' + String(nx.missionName || 'lot') + (nx.isReturn ? ' (powrót)' : '') + ' → ' + String(nx.dest || nx.coordsOnly || '').replace(/\s+/g, ' ').trim() } : { v: '—', s: 'brak lotów (lista zdarzeń gry)' };
            D.hostile = hos.length ? { n: hos.length, arr: hos[0].arrival, s: String(hos[0].dest || hos[0].coordsOnly || '').replace(/\s+/g, ' ').trim() } : null;
            D.cele = this._cached('cele', 4000, () => { let r;
            try { const G = App.GoalPlus, S = G ? G.summary() : []; if (S.length) { const T = G.totals(S), miss = S.filter(x => x.miss.m + x.miss.c + x.miss.d > 0 && !x.byFlight), n = S.reduce((a, x) => a + x.n, 0);
                r = { v: T.ok ? '✔' : '✖', warn: T.ok ? '' : '#ff6b7a', s: n + ' celów · ' + (T.ok ? 'starczy na wszystkie' : 'nie starczy na wszystkie') + (miss.length ? ' · brak na ' + miss.length + ' planet' + (miss.length === 1 ? 'zie' : 'ach') : '') }; }
                else r = { v: '0', s: 'brak celów — dodaj w Rozwój › Cele' }; } catch (e) { r = { v: '—', s: 'brak danych' }; } return r; });
            D.zwrot = this._cached('zwrot', 60000, () => { const A = App.Features.Amort; if (!A || !A.model) return null; const st = A.model(); if (!Object.keys(st.planets || {}).length) return { v: '—', s: 'otwórz Imperium i ⟳' };
                const b = A.calc.rank(st, A.opts()).filter(x => isFinite(x.days))[0]; return b ? { v: A.fmtDays(b.days), s: A.name(b) + ' ' + b.from + '→' + (b.to || b.from + 1) + ' · ' + (b.p || 'konto') } : { v: '—', s: 'brak kroków' }; }) || { v: '—', s: 'brak danych' };
            D.ekspe = this._cached('ekspe', 30000, () => { const P = App.Features.Passive; if (!P || !P.expeStats) return null; const d0 = new Date(); d0.setHours(0, 0, 0, 0); const s = P.expeStats(null, Math.floor(d0.getTime() / 1000));
                // [55.001] jak „Razem MSU” w oknie Ekspedycji: surowce w MSU (K×1,5, D×3) + złom floty × stawka złomu — wcześniej zwykła suma M+K+D (6,2 mld zamiast 8,52 mld)
                const sc = App.Storage.get('ogc_scrap', {}), rate = (sc && typeof sc.rate === 'number') ? sc.rate : 0.81, msu = (s.resMSU || 0) + (s.fleetMSU || 0) * rate;
                return { v: s.n ? '+' + this._k(msu) + ' MSU' : '0', s: 'dziś · ' + s.n + ' wynik' + (s.n === 1 ? '' : s.n > 1 && s.n < 5 ? 'i' : 'ów') + (s.dm ? ' · ' + Math.round(s.dm).toLocaleString('pl-PL') + ' AM' : '') }; }) || { v: '—', s: 'brak danych' };
            D.imperium = this._cached('imperium', 4000, () => { let r; const PL = App.PlanetList;
            try { const R = App.Storage.get('ogc_planet_resources', {}) || {}, t = { m: 0, c: 0, d: 0 }; let full = 0; if (PL) PL._Rc = R;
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
            if (nw && Array.isArray(nw.items)) nw.items.forEach(n => { if (n && n.endTs > now && (!n.startTs || n.startTs <= now)) on.push(n); });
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
            if (k === 'ekspe') return vis(document.getElementById('ogc-expe-popup'));
            if (k === 'punkty') { const x = document.getElementById('ogc-acct-popup'); return !!(x && x.style.display === 'block'); }
            return false;
        },
        go: function(k) {
            if (k === 'hostile') { if (!this.isOpen('floty')) this._btn('ogc-fleet-toolbar-btn'); const h = document.getElementById('ogc-fleet-header'); if (h) h.scrollIntoView({ block: 'nearest' }); return; }
            const open = this.isOpen(k);
            if (k === 'floty') { this._btn('ogc-fleet-toolbar-btn'); if (!open) { const h = document.getElementById('ogc-fleet-header'); if (h) h.scrollIntoView({ block: 'nearest' }); } }
            else if (k === 'wydarz') this._btn('ogc-news-toolbar-btn');
            else if (k === 'zwrot') this._btn('ogc-amort-btn-tb');
            else if (k === 'ekspe') this._btn('ogc-expe-btn-tb');
            else if (k === 'punkty') { if (App.UI.openAccountPopup) App.UI.openAccountPopup(); }
            else if (k === 'budowa') k = 'imperium';   // [55.022] W budowie jest w sekcji Imperium surowce (Stan)
            if (k === 'cele' || k === 'imperium') {
                const sec = k === 'cele' ? 'cele' : 'imperium_surowce', TG = App.TbGroups;
                if (TG && TG.on()) { App.Storage.setRaw(TG.SUB_KEY, sec); App.Storage.setRaw('ogc_sec_' + sec + '_collapsed', 'false'); this._toGroup('rozwoj'); }
                if (!App.State.isStatsOpen) this._btn('ogc-stats-btn-tb');
                const hd = document.querySelector('.ogc-section-header[data-section="' + sec + '"]'), body = hd && hd.nextElementSibling;
                if (body && body.classList.contains('collapsed')) { body.classList.remove('collapsed'); const tg = hd.querySelector('.ogc-section-toggle'); if (tg) tg.innerHTML = '▼'; }
                if (hd) hd.scrollIntoView({ block: 'nearest' }); if (TG) TG.apply();
            }
        },
        css: '#ogc-dash{padding:7px 7px 3px;border-bottom:1px solid var(--sep,#0f1c2e)}#ogc-dash .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}'
            + '#ogc-dash .tile{all:unset;box-sizing:border-box;display:block;cursor:pointer;min-height:66px;padding:7px 9px;border-radius:8px;border:1px solid #13233a;background:#0b1524;color:#cbdcf0;font-family:Arial,sans-serif}'
            + '#ogc-dash .tile:hover{border-color:#2a4a72}#ogc-dash .tile.on{border-color:#3f6ea3;background:#10203a}#ogc-dash .tile:focus-visible{outline:2px solid #3fd8ea}#ogc-dash .tile.wide{grid-column:1 / -1}#ogc-dash .tile .h{display:flex;align-items:center;gap:6px;font-size:10px;font-weight:700}'
            + '#ogc-dash .tile .v{display:block;margin-top:3px;font:800 15px/1.2 monospace;color:#fff}#ogc-dash .tile .s{display:block;margin-top:2px;font-size:9.5px;color:#9fb4ca;line-height:1.35;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
            + '#ogc-dash .alert{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:8px;width:100%;cursor:pointer;margin-bottom:6px;padding:8px 10px;border-radius:8px;background:rgba(255,107,122,.12);border:1px solid rgba(255,107,122,.5);font-family:Arial,sans-serif}'
            + '#ogc-dash .alert b{color:#ff6b7a;font-size:11px}#ogc-dash .alert span{color:#e7b9bf;font-size:10px}#ogc-dash .alert i{width:10px;height:10px;border-radius:3px;background:#ff6b7a;flex-shrink:0}'
            + '#ogc-dash .foot{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-top:5px;font-size:9px;color:#8fa3b8}#ogc-dash .foot button{all:unset;cursor:pointer;padding:2px 7px;border-radius:10px;border:1px solid #13233a;color:#9fb4ca;font:9px Arial,sans-serif}'
            + '#ogc-dash .foot button.off{border-style:dashed;color:#6f8399}#ogc-dash .foot button.lay{margin-left:auto}',
        html: function() {
            const D = this.data(), hid = this.hidden(), lay = !!this._layout;
            let h = '';
            if (D.hostile) h += '<button type="button" class="alert" data-dk="hostile"><i></i><b>Wroga flota' + (D.hostile.n > 1 ? ' (' + D.hostile.n + ')' : '') + ' → ' + this._e(D.hostile.s) + '</b><span data-pre="za " data-arr="' + D.hostile.arr + '">za ' + this._left(D.hostile.arr - this._now()) + '</span></button>';
            const vis = this.TILES.filter(t => hid.indexOf(t[0]) < 0), nrm = vis.filter(x => x[0] !== 'floty' && x[0] !== 'budowa');   // [55.022] floty i W budowie zawsze na szerokość
            h += '<div class="grid">' + vis.map((t, i) => { const d = D[t[0]] || { v: '—', s: '' };
                return '<button type="button" class="tile' + (this.isOpen(t[0]) ? ' on' : '') + (t[0] === 'floty' || t[0] === 'budowa' || (t === nrm[nrm.length - 1] && nrm.length % 2) ? ' wide' : '') + '" data-dk="' + t[0] + '" title="' + this._e(t[1] + ': ' + (d.tip || d.s)) + '"><span class="h" style="color:' + t[2] + '">' + t[1] + '</span>'
                    + '<span class="v"' + (d.warn ? ' style="color:' + d.warn + '"' : '') + (d.arr ? ' data-arr="' + d.arr + '"' : '') + '>' + this._e(d.v) + '</span><span class="s">' + this._e(d.s) + (d.sArr ? '<span data-pre="za " data-arr="' + d.sArr + '">za ' + this._left(d.sArr - this._now()) + '</span>' : '') + '</span></button>'; }).join('') + '</div>';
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
            const h = this.html(), sig = h.replace(/data-arr="(\d+)">[^<]*</g, 'data-arr="$1"><');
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
