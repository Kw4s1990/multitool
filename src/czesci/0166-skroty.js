    // ============================================================
    // [v54.931] SKRÓTY KLAWISZOWE (jak w OGLight, własna implementacja, tylko na elementach strony gry).
    //   Wszędzie:  I / O — poprzednia / następna planeta (ta sama strona; z księżyca — księżyce).
    //   Flota:     A — wszystkie statki (krok 1) / maksimum surowców (krok 2)
    //              R — odwróć wybór statków (krok 1) / surowców (krok 2)
    //              2–9 — 1/n statków (krok 1) / 1/n surowców (krok 2), 0 — wyzeruj
    //              Q — statki transportowe (wybór 🚚) na wszystkie surowce planety
    //              P — powtórz ostatnią flotę (statki, cel, misja, ładunek)
    //              S / L / F — ekspedycja MT / DT / Pionierami (ilość jak w OGL: wg TOP1 serwera, klasy i bonusów FŻ; +1 sonda, +1 Pionier,
    //                          +1 duży okręt bojowy, jeśli jest; cel: pozycja 16 bieżącego układu, misja Ekspedycja)
    //              Enter — „Dalej” (tylko krok 1). Wyślij zawsze klikasz sam — skrypt nigdy go nie wciska.
    //   Na telefonie (ekran dotykowy) — pasek tych przycisków na dole strony Floty.
    // ============================================================
    App.Keys = {
        LAST_KEY: 'ogc_last_fleet', PEND_KEY: 'ogc_keys_fill', TOP_KEY: 'ogc_server_top',
        CAP_EXPE: { 202: 1, 203: 3, 219: 5.75 },
        THR: [[1e4, 10, 4e4], [1e5, 125, 5e5], [1e6, 300, 12e5], [5e6, 450, 18e5], [25e6, 600, 24e5], [5e7, 750, 3e6], [75e6, 900, 36e5], [1e8, 1050, 42e5], [Infinity, 1250, 5e6]],
        BIG: [215, 207, 206, 205, 204],
        _fleet: () => /component=fleetdispatch/i.test(location.href),
        _step2: function() { const f2 = document.getElementById('fleet2'); return !!(f2 && f2.offsetParent !== null && getComputedStyle(f2).display !== 'none'); },
        _num: el => { if (!el) return 0; const r = el.getAttribute('data-raw') != null ? el.getAttribute('data-raw') : el.getAttribute('data-value'); return Math.floor(parseFloat(r != null ? r : String(el.textContent).replace(/\D/g, '')) || 0); },
        _set: function(el, v) { if (!el) return false; if (App.GoalPlus && App.GoalPlus._setVal) return App.GoalPlus._setVal(el, Math.max(0, Math.floor(v))); el.value = String(Math.max(0, Math.floor(v))); el.dispatchEvent(new Event('input', { bubbles: true })); return true; },
        _toast: function(t) { try { App.Features.Amort.toast(t); } catch (e) { /* ignore */ } },
        // Statki na stronie Floty: { id: { input, avail } }
        ships: function() {
            const out = {};
            document.querySelectorAll('#technologies [data-technology], #fleet1 [data-technology], li.technology[data-technology]').forEach(li => {
                const id = li.getAttribute('data-technology'), inp = li.querySelector('input'); if (!id || !inp || out[id]) return;
                const kp = +((this.keep().ships || {})[id]) || 0;   // [v54.932] limit „zostaw na planecie”
                out[id] = { input: inp, avail: Math.max(0, this._num(li.querySelector('.amount[data-value], .amount')) - kp), keep: kp };
            });
            return out;
        },
        // [v54.932] Limity „zostaw na planecie” — osobno dla każdej planety / księżyca (cp): { ships: { id: n }, res: [m, c, d] }.
        KEEP_KEY: 'ogc_keep',
        _cpNow: () => (document.querySelector('meta[name="ogame-planet-id"]') || {}).content || '',
        keep: function(cp) { const all = App.Storage.get(this.KEEP_KEY, {}) || {}; return all[cp || this._cpNow()] || {}; },
        setKeep: function(cp, k) { const all = App.Storage.get(this.KEEP_KEY, {}) || {}; if (k && ((k.res || []).some(v => v > 0) || Object.keys(k.ships || {}).some(i => k.ships[i] > 0))) all[cp] = k; else delete all[cp]; App.Storage.set(this.KEEP_KEY, all); },
        resOnPlanet: function() { const kr = this.keep().res || []; return ['metal', 'crystal', 'deuterium'].map((r, i) => Math.max(0, this._num(document.getElementById('resources_' + r)) - (+kr[i] || 0))); },
        // [v54.934] Gdy przycisk gry „Wszystkie surowce” nic nie wpisał: sami — ładowność wybranych statków, deuter minus zużycie z odprawy.
        fillResManual: function() {
            const S = this.ships(), G = App.GoalPlus; let cap = 0;
            Object.keys(S).forEach(id => { const n = parseInt(String(S[id].input.value).replace(/\D/g, ''), 10) || 0; if (n > 0 && G && G.shipCap) cap += n * (G.shipCap(id) || 0); });
            let cons = 0; const ce = document.querySelector('#consumption'); if (ce) cons = parseInt(String(ce.textContent).replace(/\D/g, ''), 10) || 0;
            else { const li = Array.prototype.find.call(document.querySelectorAll('#fleet2 li, #fleet2 div, #fleet2 span'), el => /Zużycie|Consumption|Verbrauch/i.test(el.textContent) && el.textContent.length < 80); if (li) { const m = /([\d.,\s]+)\s*(\(|$)/.exec(li.textContent.split(':').pop() || ''); cons = m ? parseInt(m[1].replace(/\D/g, ''), 10) || 0 : 0; } }
            const R = this.resOnPlanet(); R[2] = Math.max(0, R[2] - cons); if (!(cap > 0)) cap = R[0] + R[1] + R[2];
            this.resInputs().forEach((el, i) => { const v = Math.max(0, Math.min(R[i], cap)); cap -= v; this._set(el, v); });
        },
        // Po przycisku gry „maksimum surowców” — przytnij do limitu (gra limitu nie zna).
        clampRes: function() { const kr = this.keep().res || []; if (!kr.some(v => v > 0)) return; const R = this.resOnPlanet(); this.resInputs().forEach((el, i) => { if (el && (parseInt(String(el.value).replace(/\D/g, ''), 10) || 0) > R[i]) this._set(el, R[i]); }); },
        resInputs: () => ['metal', 'crystal', 'deuterium'].map(r => document.querySelector('#fleet2 #' + r + ', #' + r + '[type], input#' + r + ', input[name="' + r + '"]')),
        // ── akcje ──
        selectAll: function() {
            if (this._step2()) { const a = document.querySelector('#allresources'); if (a) a.click(); setTimeout(() => { const sum = this.resInputs().reduce((t, el) => t + (el ? parseInt(String(el.value).replace(/\D/g, ''), 10) || 0 : 0), 0); if (!sum) this.fillResManual(); else this.clampRes(); }, a ? 400 : 0); return; }
            const S0 = this.ships(), anyKeep = Object.keys(S0).some(id => S0[id].keep > 0);
            const a = document.querySelector('#sendall'); if (a && !anyKeep) { a.click(); return; }
            const S = this.ships(); Object.keys(S).forEach(id => this._set(S[id].input, S[id].avail));
        },
        reverse: function() {
            if (this._step2()) { const R = this.resOnPlanet(); this.resInputs().forEach((el, i) => { if (el) this._set(el, R[i] - (parseInt(String(el.value).replace(/\D/g, ''), 10) || 0)); }); return; }
            const S = this.ships(); Object.keys(S).forEach(id => this._set(S[id].input, S[id].avail - (parseInt(String(S[id].input.value).replace(/\D/g, ''), 10) || 0)));
        },
        split: function(n) {
            n = parseInt(n, 10) || 0;
            if (this._step2()) { const R = this.resOnPlanet(); this.resInputs().forEach((el, i) => this._set(el, n ? Math.ceil(R[i] / n) : 0)); return; }
            const S = this.ships(); Object.keys(S).forEach(id => this._set(S[id].input, n ? Math.ceil(S[id].avail / n) : 0));
        },
        quickCollect: function() {
            if (this._step2()) return; const G = App.GoalPlus, id = G && G.ship ? G.ship()[0] : '203', cap = G && G.shipCap ? G.shipCap(id) : 25000; if (!(cap > 0)) return;
            const R = this.resOnPlanet(), S = this.ships(); Object.keys(S).forEach(k => this._set(S[k].input, 0));
            if (S[id]) this._set(S[id].input, Math.ceil((R[0] + R[1] + R[2]) / cap)); else this._toast('Brak statków: ' + (G.SHIPS.find(x => x[0] === id) || [])[2]);
        },
        // Nawigacja: Flota z celem w adresie + zapamiętane wypełnienie (statki od razu, ładunek na kroku 2).
        goFill: function(t, fill) {
            App.Storage.set(this.PEND_KEY, Object.assign({ ts: Date.now() }, fill));
            const base = location.origin + location.pathname.replace(/index\.php.*/, ''), cp = (document.querySelector('meta[name="ogame-planet-id"]') || {}).content || '';
            const url = base + 'index.php?page=ingame&component=fleetdispatch' + (cp ? '&cp=' + cp : '') + '&galaxy=' + t.g + '&system=' + t.s + '&position=' + t.p + '&type=' + (t.t || 1) + '&mission=' + t.m;
            if (location.href === url) this.tick(); else location.href = url;
        },
        tick: function() {
            const f = App.Storage.get(this.PEND_KEY, null); if (!f || !this.mtOn()) return; if (Date.now() - (f.ts || 0) > 5 * 60000 || !this._fleet()) { if (Date.now() - (f.ts || 0) > 5 * 60000) App.Storage.set(this.PEND_KEY, null); return; }
            if (f.ships && !f.shipsDone) { const S = this.ships(); if (!Object.keys(S).length) return; Object.keys(S).forEach(id => this._set(S[id].input, 0)); Object.keys(f.ships).forEach(id => { if (S[id]) this._set(S[id].input, Math.min(f.ships[id], S[id].avail)); }); f.shipsDone = true; App.Storage.set(this.PEND_KEY, f); }
            if (f.res && !f.resDone && this._step2()) { this.resInputs().forEach((el, i) => this._set(el, f.res[i] || 0)); f.resDone = true; }
            if ((!f.ships || f.shipsDone) && (!f.res || f.resDone)) App.Storage.set(this.PEND_KEY, null); else App.Storage.set(this.PEND_KEY, f);
        },
        repeat: function() {
            const L = App.Storage.get(this.LAST_KEY, null); if (!L || !L.t) { this._toast('Brak zapamiętanej floty — wyślij jakąś flotę, a P ją powtórzy'); return; }
            this.goFill(L.t, { ships: L.ships, res: L.res && (L.res[0] || L.res[1] || L.res[2]) ? L.res : null });
        },
        // Zapamiętanie floty przy Twoim „Wyślij” (do P).
        noteSend: function(ev) {
            if (!this._fleet() || !ev.target.closest || !ev.target.closest('#sendFleet, .send_fleet, [data-action="send"]')) return;
            try {
                const S = this.ships(), ships = {}; Object.keys(S).forEach(id => { const v = parseInt(String(S[id].input.value).replace(/\D/g, ''), 10) || 0; if (v > 0) ships[id] = v; });
                const q = new URLSearchParams(location.search), iv = sel => { const el = document.querySelector(sel); return el ? parseInt(String(el.value).replace(/\D/g, ''), 10) || 0 : 0; };
                const sel = document.querySelector('#missions .selected[data-mission], #missions li.selected [data-mission], [id^="missionButton"].selected, #missions a.selected'), selT = document.querySelector('#pbutton.selected, #mbutton.selected, #dbutton.selected');
                const m = (sel && (sel.getAttribute('data-mission') || String(sel.id || '').replace(/\D/g, ''))) || q.get('mission') || '3';
                const tt = selT ? ({ pbutton: 1, dbutton: 2, mbutton: 3 }[selT.id] || 1) : (parseInt(q.get('type'), 10) || 1);
                const t = { g: iv('#galaxy') || q.get('galaxy'), s: iv('#system') || q.get('system'), p: iv('#position') || q.get('position'), t: tt, m: m };
                if (!t.g || !t.s || !t.p || !Object.keys(ships).length) return;
                App.Storage.set(this.LAST_KEY, { t: t, ships: ships, res: this.resInputs().map(el => el ? parseInt(String(el.value).replace(/\D/g, ''), 10) || 0 : 0), ts: Date.now() });
                const ch = App.Storage.get(this.CHAIN_KEY, null); if (ch && String(t.m) === '15' && ch.from === this._cpNow()) { ch.sentLoad = this.LOAD; ch.ts = Date.now(); App.Storage.set(this.CHAIN_KEY, ch); }
            } catch (e) { App.Logger.error('Keys.noteSend', e); }
        },
        // ── ekspedycje (S / L / F) ──
        cls: function() { const sp = document.querySelector('#characterclass .sprite, #characterclass .characterclass'); if (sp) { if (sp.classList.contains('explorer')) return 'discoverer'; if (sp.classList.contains('miner')) return 'collector'; if (sp.classList.contains('warrior')) return 'general'; } return ''; },
        topScore: async function() {
            const c = App.Storage.get(this.TOP_KEY, null); if (c && c.v > 0 && Date.now() - c.ts < 6 * 3600000) return c.v;
            try { const r = await fetch(location.origin + '/api/serverData.xml', { credentials: 'same-origin' }); const x = await r.text(), m = /<topScore>([\d.]+)<\/topScore>/i.exec(x); if (m) { const v = Math.round(parseFloat(m[1])); App.Storage.set(this.TOP_KEY, { v: v, ts: Date.now() }); return v; } } catch (e) { /* offline */ }
            return c && c.v > 0 ? c.v : 0;
        },
        expeMax: function(top) {
            const th = this.THR.find(x => x[0] >= (top || 0)) || this.THR[this.THR.length - 1], sp = parseFloat((document.querySelector('meta[name="ogame-universe-speed"]') || {}).content) || 1;
            const L = App.Storage.get('ogc_amort_lft', null) || {}, T = L.totals || {}, cls = this.cls(), disc = cls === 'discoverer';
            const max = th[2] * (disc ? 3 : 2) * sp * (1 + (disc ? (+((L.cls || {}).discoverer) || 0) : 0) / 100) * (1 + (+T.er || 0) / 100);
            return { base: th[1], max: Math.round(max) };
        },
        expedition: async function(id) {
            if (this._step2()) return;
            const top = await this.topScore(), E = this.expeMax(top), cap = App.GoalPlus && App.GoalPlus.shipCap ? App.GoalPlus.shipCap(String(id)) : 0;
            const n = Math.max(Math.ceil(E.base / this.CAP_EXPE[id]), cap > 0 ? Math.ceil(E.max / cap) : 0), S = this.ships(), ships = {}; ships[id] = n;
            if (S['210'] && S['210'].avail > 0) ships['210'] = 1;
            if (id !== 219 && S['219'] && S['219'].avail > 0) ships['219'] = 1;
            const big = this.BIG.find(b => S[b] && S[b].avail > 0); if (big && big !== id) ships[big] = 1;
            const co = /(\d+):(\d+):(\d+)/.exec((document.querySelector('meta[name="ogame-planet-coordinates"]') || {}).content || ''); if (!co) return;
            if (S[id] && S[id].avail <= 0) { this._toast('🚀 Brak wolnych statków: ' + ({ 202: 'MT', 203: 'DT', 219: 'Pionier' }[id]) + (S[id].keep ? ' (limit: zostaw ' + S[id].keep + ')' : '')); return; }
            // [v54.932] Układ: bieżący albo losowy w zasięgu ±N (⚙ Opcje belki), 1–499 w kółko, nigdy ten sam przy N > 0.
            const c = this.expeCfg(), R = Math.max(0, parseInt(c.range, 10) || 0), s0 = parseInt(co[2], 10); let sys = s0;
            if (R > 0) { do { const off = Math.round(Math.random() * R) * (Math.random() < 0.5 ? 1 : -1); sys = (((s0 + off - 1) % 499) + 499) % 499 + 1; } while (sys === s0); }
            if (c.chain) { const ch = App.Storage.get(this.CHAIN_KEY, null) || {}; App.Storage.set(this.CHAIN_KEY, { ship: id, first: ch.first && Date.now() - (ch.ts || 0) < 30 * 60000 ? ch.first : this._cpNow(), from: this._cpNow(), ts: Date.now() }); }
            this._toast('🚀 Ekspedycja: ' + n + ' × ' + ({ 202: 'MT', 203: 'DT', 219: 'Pionier' }[id]) + ' → [' + co[1] + ':' + sys + ':16]' + (top ? '' : ' (TOP1 nieznany — przybliżenie)'));
            this.goFill({ g: co[1], s: sys, p: 16, t: 1, m: 15 }, { ships: ships });
        },
        // [v54.932] Ekspedycje po kolei (jak „expeditionRedirect” w OGL): po Twoim Wyślij — Flota następnej planety (księżyca, gdy startujesz z księżyca)
        //   i od razu ekspedycja tym samym statkiem, jeśli są wolne sloty. Kończy się po okrążeniu planet, przy zajętych slotach albo Esc.
        CHAIN_KEY: 'ogc_expe_chain', EXPE_KEY: 'ogc_expe_cfg', LOAD: Math.random().toString(36).slice(2),
        expeCfg: function() { return Object.assign({ range: 0, chain: true }, App.Storage.get(this.EXPE_KEY, {}) || {}); },
        expeSlots: function() {
            const box = document.getElementById('slots'); if (!box) return null; let out = null;
            Array.prototype.forEach.call(box.querySelectorAll('div, span, p'), el => { if (out || !/ekspedyc|expedi/i.test(el.textContent)) return; const m = /(\d+)\s*\/\s*(\d+)/.exec(el.textContent); if (m) out = { used: +m[1], max: +m[2] }; });
            return out;
        },
        mtOn: () => !!(App.PlanetList && App.PlanetList.on()),
        chainTick: function() {
            const ch = App.Storage.get(this.CHAIN_KEY, null); if (!ch || !this.mtOn()) return;
            if (Date.now() - (ch.ts || 0) > 30 * 60000) { App.Storage.set(this.CHAIN_KEY, null); return; }
            if (ch.sentLoad && ch.sentLoad !== this.LOAD) {   // po wysłaniu — następna planeta
                const P = App.PlanetList && App.PlanetList.planets ? App.PlanetList.planets() : [], moon = ((document.querySelector('meta[name="ogame-planet-type"]') || {}).content || '') === 'moon';
                const cpOf = h => (String(h || '').match(/[?&]cp=(\d+)/) || [])[1] || '';
                const L = moon ? P.filter(p => p.moon).map(p => cpOf(p.moon.href)) : P.map(p => cpOf(p.href)), i = L.indexOf(ch.from), next = L.length ? L[(i + 1) % L.length] : '';
                if (!next || next === ch.first || next === ch.from) { App.Storage.set(this.CHAIN_KEY, null); this._toast('🚀 Ekspedycje wysłane ze wszystkich planet'); return; }
                ch.sentLoad = null; ch.from = next; ch.auto = true; ch.ts = Date.now(); App.Storage.set(this.CHAIN_KEY, ch);
                const base = location.origin + location.pathname.replace(/index\.php.*/, ''); location.href = base + 'index.php?page=ingame&component=fleetdispatch&cp=' + next; return;
            }
            if (ch.auto && this._fleet() && this._cpNow() === ch.from && !App.Storage.get(this.PEND_KEY, null)) {
                if (!Object.keys(this.ships()).length) return;
                const sl = this.expeSlots(); ch.auto = false; App.Storage.set(this.CHAIN_KEY, ch);
                if (sl && sl.used >= sl.max) { App.Storage.set(this.CHAIN_KEY, null); this._toast('🚀 Wszystkie sloty ekspedycji zajęte (' + sl.used + '/' + sl.max + ') — koniec'); return; }
                this.expedition(ch.ship);
            }
        },
        // ── planety ──
        planet: function(dir) {
            const P = App.PlanetList && App.PlanetList.planets ? App.PlanetList.planets() : []; if (!P.length) return;
            const moon = ((document.querySelector('meta[name="ogame-planet-type"]') || {}).content || '') === 'moon', cp = (document.querySelector('meta[name="ogame-planet-id"]') || {}).content || '';
            const cpOf = h => (String(h || '').match(/[?&]cp=(\d+)/) || [])[1] || '';
            const L = moon ? P.filter(p => p.moon).map(p => cpOf(p.moon.href)) : P.map(p => cpOf(p.href)); if (!L.length) return;
            const i = L.indexOf(cp), next = L[((i < 0 ? 0 : i + dir) % L.length + L.length) % L.length];
            const q = new URLSearchParams(location.search); q.set('cp', next); location.href = location.pathname + '?' + q.toString();
        },
        // ── klawisze ──
        MAP: { i: () => App.Keys.planet(-1), o: () => App.Keys.planet(1) },
        FLEET: { a: k => k.selectAll(), r: k => k.reverse(), q: k => k.quickCollect(), p: k => k.repeat(), s: k => k.expedition(202), l: k => k.expedition(203), f: k => k.expedition(219),
            enter: k => { if (!k._step2()) { const b = document.querySelector('#continueToFleet2'); if (b) b.click(); } } },
        run: function(key) {
            key = String(key || '').toLowerCase();
            if (this.MAP[key]) { this.MAP[key](); return true; }
            if (!this._fleet()) return false;
            if (key === 'enter' && this._step2()) return false;   // [v54.933] krok 2: Enter zostaje dla gry (Wyślij) — skrypt go nie przechwytuje
            if (this.FLEET[key]) { this.FLEET[key](this); return true; }
            if (/^[02-9]$/.test(key)) { this.split(key); return true; }
            return false;
        },
        onKey: function(e) {
            if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
            const a = document.activeElement, tag = a && a.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (a && a.isContentEditable)) return;
            if (!this.mtOn()) return;   // [v54.937] tryb MT wyłączony — skróty OGL działają bez nas
            if (e.key === 'Escape' && App.Storage.get(this.CHAIN_KEY, null)) { App.Storage.set(this.CHAIN_KEY, null); this._toast('🚀 Ekspedycje po kolei — zatrzymane'); return; }
            if (App.Storage.getRaw('ogc_keys_on', 'true') === 'false') return;
            if (this.run(e.key === 'Enter' ? 'enter' : e.key)) { e.preventDefault(); e.stopImmediatePropagation(); }
        },
        // ── pasek na telefonie (Flota) ──
        BAR: [['i', '↑', 'I'], ['o', '↓', 'O'], ['a', '⇈', 'A'], ['r', '◐', 'R'], ['2', '½', '2–9'], ['q', '🚚', 'Q'], ['p', '↻', 'P'], ['s', '🚀', 'S'], ['l', '🚀', 'L'], ['f', '🚀', 'F'], ['enter', '↵', 'Dalej']],
        bar: function() {
            const pref = App.Storage.getRaw('ogc_keys_bar', 'auto'), on = pref === 'true' || pref === 'false' ? pref : (window.matchMedia && window.matchMedia('(pointer: coarse)').matches ? 'true' : 'false');
            let el = document.getElementById('ogc-keys'); if (on !== 'true' || !this._fleet() || !this.mtOn()) { if (el) el.remove(); return; }
            if (el) return;
            if (!document.getElementById('ogc-keys-css')) { const st = document.createElement('style'); st.id = 'ogc-keys-css';
                st.textContent = '#ogc-keys{position:fixed;left:50%;bottom:6px;transform:translateX(-50%);z-index:99990;display:flex;flex-wrap:wrap;justify-content:center;gap:4px;max-width:96vw;padding:5px;background:rgba(13,21,32,.92);border:1px solid #1c3450;border-radius:9px;box-shadow:0 4px 18px rgba(0,0,0,.6)}'
                    + '#ogc-keys span{min-width:38px;padding:4px 6px;border:1px solid #1c3450;border-radius:6px;background:#111c2a;color:#cbdcf0;font:12px Arial,sans-serif;text-align:center;cursor:pointer;user-select:none}#ogc-keys span b{display:block;font-size:8.5px;color:#8298af;font-weight:400}#ogc-keys span:active{background:#13233a;color:#8fe9f3}';
                (document.head || document.documentElement).appendChild(st); }
            el = document.createElement('div'); el.id = 'ogc-keys';
            el.innerHTML = this.BAR.map(b => '<span data-k="' + b[0] + '" title="Skrót ' + b[2] + '">' + b[1] + '<b>' + b[2] + '</b></span>').join('');
            el.addEventListener('click', e => { const s = e.target.closest && e.target.closest('[data-k]'); if (!s) return; e.preventDefault(); let k = s.getAttribute('data-k');
                if (k === '2') { this._splitN = this._splitN >= 9 || !this._splitN ? 2 : this._splitN + 1; k = String(this._splitN); s.querySelector('b').textContent = '1/' + k; } this.run(k); });
            document.body.appendChild(el);
        },
        setup: function() {
            try {
                document.addEventListener('keydown', e => this.onKey(e), true);
                document.addEventListener('click', ev => this.noteSend(ev), true);
                setInterval(() => { try { this.tick(); this.chainTick(); this.bar(); } catch (e) { App.Logger.error('Keys.tick', e); } }, 800);
            } catch (e) { App.Logger.error('Keys.setup', e); }
        }
    };
    try { App.Keys.setup(); } catch (eKy) { /* ignore */ }

