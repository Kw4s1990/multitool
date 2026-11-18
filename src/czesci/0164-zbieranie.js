    // ============================================================
    // [v54.927] ZBIERANIE SUROWCÓW (własne, bez OGL) — przycisk „📦 Zbierz” na liście planet MT.
    //   Ten sam przebieg co w OGLight: wybierasz planetę docelową, skrypt po kolei otwiera Flotę każdej planety źródłowej
    //   z wpisanym celem i misją Transport, ustawia statki transportowe (wybór 🚚 z Celów) na wszystkie surowce i — na drugim kroku
    //   Floty — maksimum surowców (przycisk gry, który sam zostawia deuter na paliwo). Dalej i Wyślij klikasz Ty.
    //   Po wysłaniu (strona Floty się przeładowuje) skrypt otwiera Flotę następnej planety; cel jest pomijany. Na końcu podsumowanie.
    //   Wysłane ładunki trafiają do „w drodze” celu (ogc_gp_sent), więc Cele i lista planet od razu je widzą.
    // ============================================================
    App.Collect = {
        KEY: 'ogc_collect', CFG_KEY: 'ogc_collect_cfg', LOAD: Math.random().toString(36).slice(2),
        cfg: function() { return Object.assign({ moons: false, min: 0, mission: 3 }, App.Storage.get(this.CFG_KEY, {}) || {}); },
        // [v54.930] ⚙ Opcje belki (mini okienko w panelu): statek (wspólny z „Dowieź” w Celach) i misja (Transportuj / Stacjonuj) dla 📦 Zbierz i 🔗 Księżyc.
        optOpen: false,
        toggleOpt: function() { this.optOpen = !this.optOpen; this._rerender(); },
        optHtml: function() {
            const c = this.cfg(), G = App.GoalPlus, cur = G && G.ship ? G.ship()[0] : '203';
            const ships = (G && G.SHIPS ? G.SHIPS : []).map(x => { const cap = G.shipCap(x[0]), off = !(cap > 0);
                return '<span class="ch' + (x[0] === cur ? ' on' : '') + (off ? ' off' : '') + '"' + (off ? '' : ' data-cl="ship:' + x[0] + '"') + ' title="' + this._esc(x[2] + (off ? ' — ładowność 0 (otwórz szczegóły statku w grze, żeby odczytać)' : ' — ładowność ' + cap.toLocaleString('pl-PL'))) + '">' + this._esc(x[1]) + '</span>'; }).join('');
            const mis = [[3, 'Transportuj'], [4, 'Stacjonuj']].map(x => '<span class="ch' + ((+c.mission || 3) === x[0] ? ' on' : '') + '" data-cl="mis:' + x[0] + '">' + x[1] + '</span>').join('');
            return '<div class="clb opt"><span class="x" data-cl="optx" title="Zamknij">✖</span><div class="ot">Statek</div><div class="chs">' + ships + '</div><div class="ot">Misja</div><div class="chs">' + mis + '</div>'
                + '<div class="ot">Zbieranie</div><label><input type="checkbox" data-cl="moons"' + (c.moons ? ' checked' : '') + '> też z księżyców</label><label>pomiń poniżej <input type="number" data-cl="min" min="0" step="1" value="' + (c.min || 0) + '"> mln</label>'
                + (App.Keys && App.Keys.expeCfg ? (ec => '<div class="ot">Ekspedycje (S / L / F)</div><label>układ ± <input type="number" data-cl="erange" min="0" step="1" value="' + (ec.range || 0) + '"> (0 = bieżący)</label><label><input type="checkbox" data-cl="echain"' + (ec.chain ? ' checked' : '') + '> po Wyślij następna planeta</label>')(App.Keys.expeCfg()) : '')
                + (App.EventList ? '<div class="ot">Lista zdarzeń</div><div class="chs">' + [['evt:true', 'styl MT'], ['evt:false', 'jak w grze']].map(x => '<span class="ch' + ((App.EventList.on() ? 'evt:true' : 'evt:false') === x[0] ? ' on' : '') + '" data-cl="' + x[0] + '">' + x[1] + '</span>').join('') + '</div>' : '')
                + '<div class="ot">Skróty (jak w OGL)</div><div class="chs">' + [['keys:true', 'Klawiatura wł.'], ['keys:false', 'wył.']].map(x => '<span class="ch' + ((App.Storage.getRaw('ogc_keys_on', 'true') === 'false') === (x[0] === 'keys:false') ? ' on' : '') + '" data-cl="' + x[0] + '">' + x[1] + '</span>').join('') + '</div>'
                + '<div class="chs" style="margin-top:4px">' + [['kbar:auto', 'Pasek na Flocie: auto'], ['kbar:true', 'zawsze'], ['kbar:false', 'nigdy']].map(x => '<span class="ch' + (App.Storage.getRaw('ogc_keys_bar', 'auto') === x[0].slice(5) ? ' on' : '') + '" data-cl="' + x[0] + '">' + x[1] + '</span>').join('') + '</div>'
                + '<div class="oa"><span data-cl="allset">⚙ Wszystkie ustawienia Multitoola</span></div></div>';
        },
        st: function() { const s = App.Storage.get(this.KEY, null); return s && s.queue && Date.now() - (s.ts || 0) < 3 * 3600000 ? s : null; },
        save: function(s) { s.ts = Date.now(); App.Storage.set(this.KEY, s); },
        picking: false,
        _cp: h => (String(h || '').match(/[?&]cp=(\d+)/) || [])[1] || '',
        _co: s => { const m = /(\d+):(\d+):(\d+)/.exec(String(s || '')); return m ? '[' + m[1] + ':' + m[2] + ':' + m[3] + ']' : ''; },
        _f: function(v) { v = +v || 0; return v >= 1e9 ? (v / 1e9).toFixed(2) + 'G' : v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? Math.round(v / 1e3) + 'k' : String(Math.round(v)); },
        _esc: s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])),
        _rerender: function() { try { if (App.PlanetList && App.PlanetList.render) App.PlanetList.render(); } catch (e) { /* ignore */ } },
        // Pasek w panelu: tryb wyboru celu albo postęp zbierania.
        barHtml: function() {
            if (this.optOpen) return this.optHtml() + this._barMain();
            return this._barMain();
        },
        _barMain: function() {
            const s = this.st(), c = this.cfg(), E = this._esc;
            if (this.picking) return '<div class="clb pick">📦 Stuknij planetę <b>docelową</b>'
                + '<label><input type="checkbox" data-cl="moons"' + (c.moons ? ' checked' : '') + '> też z księżyców</label>'
                + '<label>pomiń poniżej <input type="number" data-cl="min" min="0" step="1" value="' + (c.min || 0) + '"> mln</label><span class="x" data-cl="stop" title="Anuluj">✖</span></div>';
            if (!s) return '';
            const cur = s.queue[s.i], tot = s.sent.reduce((a, x) => { a.m += x.m; a.c += x.c; a.d += x.d; return a; }, { m: 0, c: 0, d: 0 });
            return '<div class="clb run">' + (s.link ? '🔗' : '📦') + ' → <b>' + E(s.tname || s.target) + '</b> · ' + Math.min(s.i + 1, s.queue.length) + ' / ' + s.queue.length + (cur ? ' · teraz: <b>' + E(cur.name || cur.coords) + (cur.moon ? ' 🌙' : '') + '</b>' : '')
                + '<div class="sm">statki ustawia skrypt · Enter = Dalej (skrypt ładuje surowce) · Enter = Wyślij</div>'
                + (s.sent.length ? '<div class="sm">wysłano z ' + s.sent.length + ': M ' + this._f(tot.m) + ' · K ' + this._f(tot.c) + ' · D ' + this._f(tot.d) + '</div>' : '')
                + '<div class="bt">' + (cur ? '<span data-cl="go" title="Otwórz Flotę tej planety">➜ Flota</span><span data-cl="skip" title="Pomiń tę planetę">⏭ pomiń</span>' : '') + '<span data-cl="stop" title="Zakończ zbieranie">✖ koniec</span></div></div>';
        },
        css: '#ogc-planets .clb{margin:0 0 6px;padding:5px 7px;border:1px solid #6a5420;border-radius:7px;background:#1d1a10;color:#f2c14e;font-size:11px;line-height:1.45}'
            + '#ogc-planets .clb label{display:inline-flex;align-items:center;gap:3px;margin:3px 8px 0 0;color:#cbdcf0;font-size:10px}#ogc-planets .clb input[type=number]{width:44px;background:#0d1520;color:#cbdcf0;border:1px solid #1c3450;border-radius:3px;font-size:10px}'
            + '#ogc-planets .clb .x{float:right;cursor:pointer;color:#8298af}#ogc-planets .clb .sm{color:#cbdcf0;font-size:10px}#ogc-planets .clb .bt{display:flex;gap:6px;margin-top:4px}'
            + '#ogc-planets .clb .bt span{cursor:pointer;padding:2px 7px;border:1px solid #6a5420;border-radius:4px;color:#f2c14e}#ogc-planets .clb .bt span:hover{background:#2a2414}'
            + '#ogc-planets .clb.opt{color:#cbdcf0;border-color:#1c3450;background:#111c2a}#ogc-planets .clb .ot{color:#8298af;font-size:9px;text-transform:uppercase;letter-spacing:.5px;margin:5px 0 3px}#ogc-planets .clb .ot:first-of-type{margin-top:0}'
            + '#ogc-planets .clb .chs{display:flex;flex-wrap:wrap;gap:4px}#ogc-planets .clb .ch{cursor:pointer;padding:2px 7px;border:1px solid #1c3450;border-radius:5px;color:#8298af;font-size:10.5px}#ogc-planets .clb .ch.on{background:#13233a;color:#8fe9f3;border-color:rgba(70,210,235,.45)}#ogc-planets .clb .ch.off{opacity:.4;cursor:default}'
            + '#ogc-planets .clb .oa{margin-top:6px;border-top:1px solid #1c3450;padding-top:5px}#ogc-planets .clb .oa span{cursor:pointer;color:#5b9dff;font-size:10px}'
            + 'body.ogc-collect-pick #ogc-planets{box-shadow:0 0 0 2px #f2c14e,0 0 18px rgba(242,193,78,.45)}body.ogc-collect-pick #ogc-planets a.pl,body.ogc-collect-pick #ogc-planets a.mn{cursor:crosshair}',
        // Kliknięcia w panelu (zwraca true, gdy obsłużone).
        onClick: function(e) {
            const t = e.target; if (!t || !t.closest) return false;
            const b = t.closest('[data-pl="collect"], [data-pl="link"], [data-cl]');
            if (b) {
                const act = b.getAttribute('data-cl') || (b.getAttribute('data-pl') === 'link' ? 'link' : 'toggle');
                if (act === 'moons' || act === 'min' || act === 'erange' || act === 'echain') return true;   // pola formularza — zmiana w onChange
                e.preventDefault();
                if (act === 'toggle') { if (this.st()) { this.go(); return true; } this.picking = !this.picking; document.body.classList.toggle('ogc-collect-pick', this.picking); this._rerender(); }
                else if (act === 'stop') this.stop();
                else if (act === 'skip') this.skip();
                else if (act === 'go') this.go();
                else if (act === 'link') { if (this.st()) this.go(); else this.startLink(); }
                else if (act === 'optx') { this.optOpen = false; this._rerender(); }
                else if (act === 'allset') { this.optOpen = false; this._rerender(); const sb = document.getElementById('ogc-settings-btn'); if (sb) sb.click(); }
                else if (act.indexOf('ship:') === 0) { App.Storage.setRaw(App.GoalPlus.SHIP_KEY, act.slice(5)); this._rerender(); }
                else if (act.indexOf('evt:') === 0) { App.Storage.setRaw('ogc_evt_mt', act.slice(4)); if (App.EventList) App.EventList.apply(); this._rerender(); }
                else if (act.indexOf('keys:') === 0) { App.Storage.setRaw('ogc_keys_on', act.slice(5)); this._rerender(); }
                else if (act.indexOf('kbar:') === 0) { App.Storage.setRaw('ogc_keys_bar', act.slice(5)); this._rerender(); }
                else if (act.indexOf('mis:') === 0) { const c = this.cfg(); c.mission = act.slice(4) === '4' ? 4 : 3; App.Storage.set(this.CFG_KEY, c); this._rerender(); }
                return true;
            }
            if (this.picking) { const a = t.closest('#ogc-planets a.pl, #ogc-planets a.mn'); if (a) { e.preventDefault(); e.stopPropagation(); this.pick(a); return true; } }
            return false;
        },
        onChange: function(e) {
            const t = e.target, k = t && t.getAttribute && t.getAttribute('data-cl'); if (!k) return;
            if ((k === 'erange' || k === 'echain') && App.Keys) { const ec = App.Keys.expeCfg(); if (k === 'erange') ec.range = Math.max(0, parseInt(t.value, 10) || 0); else ec.chain = !!t.checked; App.Storage.set(App.Keys.EXPE_KEY, ec); return; }
            const c = this.cfg(); if (k === 'moons') c.moons = !!t.checked; if (k === 'min') c.min = Math.max(0, parseFloat(String(t.value).replace(',', '.')) || 0); App.Storage.set(this.CFG_KEY, c);
        },
        // Wybór celu → kolejka źródeł: wszystkie planety (i księżyce, jeśli zaznaczone) z listy gry, od bieżącej, bez celu.
        pick: function(a) {
            const moon = a.classList.contains('mn'), cp = this._cp(a.getAttribute('href')), P = App.PlanetList.planets(), c = this.cfg();
            const tp = P.find(p => moon ? (p.moon && this._cp(p.moon.href) === cp) : this._cp(p.href) === cp); if (!tp) return;
            const q = []; P.forEach(p => { q.push({ coords: p.coords, name: p.name, cp: this._cp(p.href), moon: false }); if (c.moons && p.moon) q.push({ coords: p.coords, name: p.name, cp: this._cp(p.moon.href), moon: true }); });
            const queue0 = q.filter(x => x.cp && x.cp !== cp), meta = (document.querySelector('meta[name="ogame-planet-id"]') || {}).content || '';
            const k = Math.max(0, queue0.findIndex(x => x.cp === meta)), queue = queue0.slice(k).concat(queue0.slice(0, k));
            this.picking = false; document.body.classList.remove('ogc-collect-pick');
            if (!queue.length) { this._rerender(); return; }
            const S = App.GoalPlus && App.GoalPlus.ship ? App.GoalPlus.ship() : ['203'];
            this.save({ target: tp.coords, tmoon: moon, tcp: cp, tname: tp.name + (moon ? ' 🌙' : ''), queue: queue, i: 0, sent: [], ship: S[0], mission: this.cfg().mission === 4 ? 4 : 3, min: c.min || 0, started: Date.now() });
            this.go();
        },
        // [v54.929] 🔗 Planeta ↔ księżyc (jak „Sibling planet / moon” w OGL): z każdej planety na jej księżyc — albo z księżyców na planety,
        //   gdy startujesz z księżyca. Tylko planety z księżycem; ta sama Flota po kolei, Wyślij klikasz Ty.
        startLink: function() {
            const P = App.PlanetList.planets().filter(p => p.moon), meta = (document.querySelector('meta[name="ogame-planet-id"]') || {}).content || '';
            const fromMoon = ((document.querySelector('meta[name="ogame-planet-type"]') || {}).content || '') === 'moon';
            const q0 = P.map(p => ({ coords: p.coords, name: p.name, cp: this._cp(fromMoon ? p.moon.href : p.href), moon: fromMoon, tgt: { coords: p.coords, moon: !fromMoon } })).filter(x => x.cp);
            if (!q0.length) { try { App.Features.Amort.toast('🔗 Żadna planeta nie ma księżyca'); } catch (e) { /* ignore */ } return; }
            const k = Math.max(0, q0.findIndex(x => x.cp === meta)), queue = q0.slice(k).concat(q0.slice(0, k));
            this.picking = false; document.body.classList.remove('ogc-collect-pick');
            const S = App.GoalPlus && App.GoalPlus.ship ? App.GoalPlus.ship() : ['203'];
            this.save({ link: true, target: '', tmoon: !fromMoon, tname: fromMoon ? 'planety (z księżyców)' : 'księżyce (z planet)', queue: queue, i: 0, sent: [], ship: S[0], mission: this.cfg().mission === 4 ? 4 : 3, min: this.cfg().min || 0, started: Date.now() });
            this.go();
        },
        go: function() {
            const s = this.st(); if (!s) return; const cur = s.queue[s.i]; if (!cur) { this.finish(); return; }
            const tc = cur.tgt ? cur.tgt.coords : s.target, tm = cur.tgt ? cur.tgt.moon : s.tmoon;
            const m = /\[(\d+):(\d+):(\d+)\]/.exec(tc); if (!m) return;
            s.filled = null; s.sentLoad = null; this.save(s);
            const base = location.origin + location.pathname.replace(/index\.php.*/, '');
            location.href = base + 'index.php?page=ingame&component=fleetdispatch&cp=' + cur.cp + '&galaxy=' + m[1] + '&system=' + m[2] + '&position=' + m[3] + '&type=' + (tm ? 3 : 1) + '&mission=' + (s.mission === 4 ? 4 : 3);
        },
        skip: function() { const s = this.st(); if (!s) return; s.i++; this.save(s); if (s.i >= s.queue.length) this.finish(); else this.go(); },
        stop: function() { this.picking = false; document.body.classList.remove('ogc-collect-pick'); App.Storage.set(this.KEY, null); this._rerender(); },
        finish: function() {
            const s = this.st(); App.Storage.set(this.KEY, null); this._rerender(); if (!s) return;
            const t = s.sent.reduce((a, x) => { a.m += x.m; a.c += x.c; a.d += x.d; return a; }, { m: 0, c: 0, d: 0 });
            const msg = (s.link ? '🔗 Przenoszenie zakończone → ' : '📦 Zbieranie zakończone → ') + (s.tname || s.target) + ': wysłano z ' + s.sent.length + ' planet · M ' + this._f(t.m) + ' · K ' + this._f(t.c) + ' · D ' + this._f(t.d);
            try { if (App.Features.Amort && App.Features.Amort.toast) App.Features.Amort.toast(msg); else App.Logger.info(msg); } catch (e) { /* ignore */ }
        },
        _num: el => { if (!el) return 0; const r = el.getAttribute('data-raw'); return Math.floor(parseFloat(r != null ? r : String(el.textContent).replace(/\D/g, '')) || 0); },
        _setVal: function(el, v) { if (App.GoalPlus && App.GoalPlus._setVal) return App.GoalPlus._setVal(el, v); el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); return true; },
        // Na stronie Floty planety źródłowej: statki (krok 1) i maksimum surowców (krok 2). Wywoływane co sekundę.
        tick: function() {
            const s = this.st(); if (!s || !(App.PlanetList && App.PlanetList.on())) return;   // [v54.937] tylko w trybie MT
            // Po Twoim „Wyślij” strona się przeładowała (Flota albo inna strona gry) → następna planeta.
            if (s.sentLoad && s.sentLoad !== this.LOAD) { s.i++; s.sentLoad = null; this.save(s); if (s.i >= s.queue.length) this.finish(); else this.go(); return; }
            if (!/component=fleetdispatch/i.test(location.href)) return;
            const meta = (document.querySelector('meta[name="ogame-planet-id"]') || {}).content || '', cur = s.queue[s.i];
            if (!cur || cur.cp !== meta) return;
            const m = this._num(document.getElementById('resources_metal')), c = this._num(document.getElementById('resources_crystal')), d = this._num(document.getElementById('resources_deuterium'));
            if (!s.filled) {
                if (s.min > 0 && m + c + d < s.min * 1e6) { s.skipped = (s.skipped || 0) + 1; this.save(s); this.skip(); return; }
                const cap = App.GoalPlus && App.GoalPlus.shipCap ? App.GoalPlus.shipCap(s.ship) : 25000; if (!(cap > 0)) return;
                const inp = document.querySelector('li[data-technology="' + s.ship + '"] input, input[name="am' + s.ship + '"], input[name="ship_' + s.ship + '"]'); if (!inp) return;
                const kr = App.Keys && App.Keys.keep ? (App.Keys.keep().res || []) : [], left = Math.max(0, m - (+kr[0] || 0)) + Math.max(0, c - (+kr[1] || 0)) + Math.max(0, d - (+kr[2] || 0));   // [v54.932] limity
                this._setVal(inp, Math.max(1, Math.ceil(left / cap))); s.filled = 'ships'; this.save(s);
            }
            if (s.filled === 'ships') {
                const mt = document.querySelector('#metal, input[name="metal"]');
                // [v54.935] Krok 1: statki ustawione — Dalej (Enter) naciskasz Ty; po wejściu na krok 2 skrypt ładuje surowce, Wyślij (Enter) znowu Ty.
                if (!(mt && mt.offsetParent !== null)) return;
                // [v54.934] Surowce: przycisk gry „Wszystkie surowce” — ale gra liczy ładowność chwilę po wejściu na krok 2, więc sprawdzamy wynik
                //   i ponawiamy; po 3 próbach wpisujemy sami (ładowność = statki × ładowność, deuter minus zużycie paliwa z odprawy).
                if (mt && mt.offsetParent !== null && (!s.resAt || Date.now() - s.resAt > 900)) {
                    const K = App.Keys, loaded = () => (K ? K.resInputs() : []).reduce((a, el) => a + (el ? parseInt(String(el.value).replace(/\D/g, ''), 10) || 0 : 0), 0);
                    if (loaded() > 0) { if (K && K.clampRes) K.clampRes(); s.filled = 'res'; this.save(s); return; }
                    s.resTry = (s.resTry || 0) + 1; s.resAt = Date.now(); this.save(s);
                    if (s.resTry <= 3) { const all = document.querySelector('#allresources, .allornonewrap .send_all a, .allornonewrap .send_all, a.send_all'); if (all) all.click(); }
                    else if (K && K.fillResManual) { K.fillResManual(s.ship); if (loaded() > 0) { s.filled = 'res'; this.save(s); } }
                }
            }
        },
        // Twoje „Wyślij” na Flocie planety źródłowej: zapis ładunku (do „w drodze” celu i podsumowania); przejście nastąpi po przeładowaniu.
        onSend: function(ev) {
            const s = this.st(); if (!s || !ev.target.closest || !ev.target.closest('#sendFleet, .send_fleet, [data-action="send"]')) return;
            const meta = (document.querySelector('meta[name="ogame-planet-id"]') || {}).content || '', cur = s.queue[s.i]; if (!cur || cur.cp !== meta) return;
            const v = sel => { const el = document.querySelector(sel); return el ? (parseInt(String(el.value).replace(/\D/g, ''), 10) || 0) : 0; };
            const load = { from: cur.coords, moon: cur.moon, m: v('#metal'), c: v('#crystal'), d: v('#deuterium'), ts: Date.now() };
            s.sent = s.sent.filter(x => !(x.from === load.from && x.moon === load.moon)); s.sent.push(load); s.sentLoad = this.LOAD; this.save(s);
            const tTo = cur.tgt ? cur.tgt.coords : s.target, tMoon = cur.tgt ? cur.tgt.moon : s.tmoon;
            if (!tMoon && tTo && (load.m || load.c || load.d) && App.GoalPlus && App.GoalPlus.SENT_KEY) {
                const K = App.GoalPlus.SENT_KEY, S = (App.Storage.get(K, []) || []).filter(x => x && Date.now() - x.ts < 30 * 60000); S.push({ to: tTo, m: load.m, c: load.c, d: load.d, ts: Date.now() }); App.Storage.set(K, S);
            }
        },
        setup: function() {
            try {
                if (!document.getElementById('ogc-collect-css')) { const st = document.createElement('style'); st.id = 'ogc-collect-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); }
                document.addEventListener('click', ev => this.onSend(ev), true);
                document.addEventListener('change', ev => { if (ev.target && ev.target.closest && ev.target.closest('#ogc-planets .clb')) this.onChange(ev); }, true);
                setInterval(() => { try { this.tick(); } catch (e) { App.Logger.error('Collect.tick', e); } }, 1000);
            } catch (e) { App.Logger.error('Collect.setup', e); }
        }
    };
    try { App.Collect.setup(); } catch (eCo) { /* ignore */ }

