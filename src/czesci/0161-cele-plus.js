    // ============================================================
    // [v54.882] CELE PLUS (lista zadań jak w OGLight)
    //   1. „+ cel” na kafelkach gry (Surowce, Stacja, Badania, Budynki FŻ, Badania FŻ, Stocznia, Obrona): wybór, do którego poziomu
    //      (1–4 naraz) albo ile sztuk; koszt jak w Celach (ze znanymi zniżkami). Cel pamięta planetę → grupowanie i odhaczanie.
    //   2. Nad listą Celów: braki według planet (cele planety − surowce na planecie) i „Konto” dla badań.
    //   3. Łańcuch: kilka poziomów naraz to jeden cel (np. 28→31); kolejność — przeciąganie ⠿ w liście Celów (jak dotąd).
    //   4. Transport: dla planety z brakami — skąd dowieźć (planeta z nadmiarem) i ile dużych transporterów;
    //      „📦 wypełnij wysyłkę” otwiera Flotę na planecie-dawcy z celem i misją Transport w adresie oraz wpisuje statki
    //      i ładunek. WYSYŁA GRACZ — skrypt niczego nie klika (jak OGLight).
    // ============================================================
    App.GoalPlus = {
        PAGES: /component=(supplies|facilities|research|lfbuildings|lfresearch|shipyard|defenses)\b/i,
        FILL_KEY: 'ogc_fill_dispatch',
        _goals: function() { return App.Storage.get('ogc_goals', []) || []; },
        _esc: function(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); },
        _fmt: function(v) { return App.Utils.formatPretty ? App.Utils.formatPretty(Math.round(v)) : Math.round(v).toLocaleString('pl-PL'); },
        _key: function(id) { const P = App.Features.Passive; return P && P._ipResolveKey ? P._ipResolveKey(id) : null; },
        _isUnits: function(key) { const c = App.Config.costs[key]; return !!c && (c.type === 'ship' || c.type === 'defense'); },
        _cp: function() { const A = App.Features.Amort; return A && A._curPlanet ? A._curPlanet(document) : null; },
        _roiType: function(id) { id = String(id); return /^[123]$/.test(id) ? 'mine' : /^1[1-4]1\d\d$/.test(id) ? 'lfb' : /^1[1-4]2\d\d$/.test(id) ? 'tech' : id === '122' ? 'plasma' : ''; },
        _account: function(id) { const n = +id; return n >= 100 && n < 200; },   // badania (bez FŻ) — na całe konto
        _level: function(li) { const t = li.querySelector('.targetlevel[data-value]'), l = li.querySelector('.level[data-value]'); const v = t || l; return v ? (parseInt(v.getAttribute('data-value'), 10) || 0) : 0; },
        _count: function(li) { const a = li.querySelector('.amount[data-value]'); return a ? (parseInt(a.getAttribute('data-value'), 10) || 0) : 0; },
        planetOf: function(g) { return (g && (g.planet || (g.roi && g.roi.p))) || ''; },
        // [v54.901] Przejście do budynku / badania celu — na PLANECIE celu (badania konta: bieżąca planeta).
        goGoal: function(g) { const A = App.Features.Amort; if (!A) return false; const t = A.goalTarget(g); if (!t) return false;
            if (!t.p && !/^(research|lfresearch)$/.test(t.comp)) t.p = this.planetOf(g) || (g.tile && g.tile.p) || ''; return A.goTo(t); },
        has: function(id, coords) { return this._goals().some(g => g && g.tile && String(g.tile.id) === String(id) && (g.tile.p || '') === (coords || '')); },
        cost: function(key, from, to, units) {
            const P = App.Features.Passive; if (units) return P.ipCostUnits(key, units) || { m: 0, c: 0, d: 0 };
            return P.ipCostLevels(key, from, to) || { m: 0, c: 0, d: 0 };
        },
        add: function(o) {   // o = { id, key, from, to, units, coords }
            const C = App.Config.costs[o.key]; if (!C) return false;
            const x = this.cost(o.key, o.from, o.to, o.units), acct = this._account(o.id), p = acct ? '' : o.coords, rt = this._roiType(o.id);
            const nm = (App.Utils.gameName && App.Utils.gameName(o.id)) || C.name || ('#' + o.id);
            const g = { m: Math.round(x.m || 0), c: Math.round(x.c || 0), d: Math.round(x.d || 0), preset: o.key, lF: o.units ? 0 : o.from, lT: o.units ? 0 : o.to, multiplier: 1,
                name: o.units ? nm + ' ×' + o.units + (p ? ' ' + p : '') : nm + ' (Poz. ' + o.from + '→' + o.to + ')' + (p ? ' ' + p : ''), planet: p, tile: { id: String(o.id), p: p } };
            if (rt && !o.units) g.roi = { key: rt + '|' + (rt === 'plasma' ? '' : p) + '|' + o.id + '|' + o.to, type: rt, p: rt === 'plasma' ? '' : p, id: String(o.id), to: o.to };
            const goals = this._goals(); goals.push(g); App.Storage.set('ogc_goals', goals);
            try { App.UI.renderStats(); } catch (_) { /* panel */ }
            return true;
        },
        // ── 1. kafelki gry ──
        decorateTiles: function() {
            try {
                if (!this.PAGES.test(location.href)) return; const cp = this._cp(); if (!cp) return; const coords = cp.coords + (cp.moon ? 'm' : '');
                document.querySelectorAll('li[data-technology]').forEach(li => {
                    const id = li.getAttribute('data-technology'), key = this._key(id); if (!key) return;
                    const p = this._account(id) ? '' : coords, on = this.has(id, p);
                    let b = li.querySelector(':scope > .ogc-goal-add');
                    if (!b) { if (getComputedStyle(li).position === 'static') li.style.position = 'relative';
                        b = document.createElement('span'); b.className = 'ogc-goal-add';
                        b.style.cssText = 'position:absolute; left:2px; bottom:2px; z-index:6; cursor:pointer; padding:0 5px; border-radius:5px; font:700 10px/15px Arial,sans-serif; background:rgba(6,12,22,.88);';
                        b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); this.popover(li, id, key, coords); });
                        b.addEventListener('mousedown', e => e.stopPropagation());
                        li.appendChild(b); }
                    const txt = on ? '✔ cel' : '+ cel', col = on ? '#63e0a1' : '#ff9f5a';
                    if (b.textContent !== txt) { b.textContent = txt; b.style.border = '1px solid ' + col; b.style.color = col; b.title = on ? 'Już w Celach — kliknij, żeby dodać kolejne' : 'Dodaj do Celów (Multitool)'; }
                });
            } catch (e) { App.Logger.error('GoalPlus.tiles', e); }
        },
        popover: function(li, id, key, coords) {
            const old = document.getElementById('ogc-goal-pop'); if (old) old.remove();
            const units = this._isUnits(key), C = App.Config.costs[key], nm = (App.Utils.gameName && App.Utils.gameName(id)) || C.name, L = units ? this._count(li) : this._level(li), e = this._esc.bind(this);
            const pop = document.createElement('div'); pop.id = 'ogc-goal-pop';
            pop.style.cssText = 'position:absolute; z-index:1000002; min-width:260px; max-width:340px; background:#0f1c2e; border:1px solid #ff9f5a; border-radius:8px; padding:9px 10px; color:#dce9f6; font:11px/1.45 "Segoe UI",system-ui,sans-serif; box-shadow:0 10px 30px rgba(0,0,0,.7);';
            const opts = units ? [10, 50, 100] : [1, 2, 3, 4];
            pop.innerHTML = '<div style="display:flex; align-items:center; gap:6px"><b>' + e(nm) + '</b><span style="color:#8298af">' + (units ? L.toLocaleString('pl-PL') + ' szt. → dobudować' : 'poz. ' + L + ' →') + '</span><span data-x style="margin-left:auto; cursor:pointer; color:#8298af">✕</span></div>'
                + '<div style="display:flex; gap:5px; flex-wrap:wrap; margin-top:7px">' + opts.map((n, i) => '<span class="ogc-gp-opt" data-n="' + n + '" style="cursor:pointer; border:1px solid ' + (i === 0 ? '#ff9f5a' : 'rgba(70,210,235,.4)') + '; color:' + (i === 0 ? '#ff9f5a' : '#8fe9f3') + '; border-radius:5px; padding:1px 8px">' + (units ? '+' + n : (L + n)) + '</span>').join('')
                + (units ? '<input type="text" inputmode="numeric" class="ogc-gp-in" placeholder="ile?" style="width:60px; background:#13233a; border:1px solid rgba(70,210,235,.4); color:#dce9f6; border-radius:5px; padding:1px 5px">' : '') + '</div>'
                + '<div class="ogc-gp-cost" style="color:#8298af; margin-top:7px"></div>'
                + '<div style="display:flex; justify-content:flex-end; margin-top:7px"><span class="ogc-gp-add" style="cursor:pointer; border:1px solid #ff9f5a; color:#ff9f5a; background:rgba(255,159,90,.1); border-radius:5px; padding:2px 10px">+ dodaj do celów</span></div>';
            document.body.appendChild(pop);
            const r = li.getBoundingClientRect(); pop.style.left = Math.max(4, Math.min(window.scrollX + r.left, window.scrollX + window.innerWidth - 350)) + 'px'; pop.style.top = (window.scrollY + r.bottom + 6) + 'px';
            let n = opts[0];
            const upd = () => { const x = units ? this.cost(key, 0, 0, n) : this.cost(key, L, L + n); const t = (x.m || 0) + (x.c || 0) + (x.d || 0);
                pop.querySelector('.ogc-gp-cost').textContent = (units ? n.toLocaleString('pl-PL') + ' szt.' : n + (n === 1 ? ' poziom' : ' poziomy') + ' (' + L + '→' + (L + n) + ')') + ' · ' + this._fmt(t) + ' (M ' + this._fmt(x.m || 0) + ' · K ' + this._fmt(x.c || 0) + ' · D ' + this._fmt(x.d || 0) + ')';
                pop.querySelectorAll('.ogc-gp-opt').forEach(o => { const on = +o.dataset.n === n; o.style.borderColor = on ? '#ff9f5a' : 'rgba(70,210,235,.4)'; o.style.color = on ? '#ff9f5a' : '#8fe9f3'; }); };
            pop.addEventListener('click', ev => { ev.stopPropagation();
                const o = ev.target.closest('.ogc-gp-opt'); if (o) { n = +o.dataset.n; upd(); return; }
                if (ev.target.closest('[data-x]')) { pop.remove(); return; }
                if (ev.target.closest('.ogc-gp-add')) { if (!(n > 0)) return; this.add({ id: id, key: key, from: L, to: L + n, units: units ? n : 0, coords: coords }); pop.remove(); this.decorateTiles(); } });
            const inp = pop.querySelector('.ogc-gp-in'); if (inp) inp.addEventListener('input', () => { const v = parseInt(inp.value.replace(/\D/g, ''), 10); if (v > 0) { n = v; upd(); } });
            upd();
            setTimeout(() => { const off = ev => { if (!pop.contains(ev.target)) { pop.remove(); document.removeEventListener('mousedown', off, true); } }; document.addEventListener('mousedown', off, true); }, 0);
        },
        // [v54.904] Surowce w drodze NA planetę: własne floty Transport / Stacjonuj lecące do niej i powroty na nią (lista zdarzeń gry),
        //   plus świeżo wysłane przez „📦 Wyślij surowce” (ogc_gp_sent — do czasu, aż lot pojawi się na liście zdarzeń, max 30 min).
        SENT_KEY: 'ogc_gp_sent',
        inbound: function(coords) {
            // [55.023] czas serwera (arrival jest w czasie serwera); księżyc = '[x:y:z]m' (lot z dMoon); zapis „wysłane” kasuje tylko lot z TYM SAMYM ładunkiem
            const out = { m: 0, c: 0, d: 0, arr: 0, n: 0 }, now = Math.floor(Date.now() / 1000) + (App.State.serverUnixOffset || 0), seen = [], base = coords.replace(/m$/, ''), fk = f => (f.coordsOnly || '') + (f.dMoon ? 'm' : '');
            (App.Storage.get('ogame_live_flights_v35', []) || []).forEach(f => {
                const tot = f && f.res ? (+f.res.m || 0) + (+f.res.c || 0) + (+f.res.d || 0) : 0;
                const fid = f ? String(f._rawId || f.uid || '') : '';
                if (f && f.isOwn && f.isReturn && (String(f.origin || '') + ' ' + String(f.dest || '')).indexOf(base) >= 0 && (f.missionType === '3' || f.missionType === '4')) seen.push({ id: fid, tot: tot, ret: 1 });   // powrót (doleciał / zawrócony)
                if (!f || !f.isOwn || f._dupLeg || fk(f) !== coords || !(f.arrival > now)) return;
                if (!(f.isReturn || f.missionType === '3' || f.missionType === '4')) return;
                const r = f.res || {}; if (!((r.m || 0) + (r.c || 0) + (r.d || 0) > 0)) return;
                out.m += r.m || 0; out.c += r.c || 0; out.d += r.d || 0; out.n++; if (!out.arr || f.arrival < out.arr) out.arr = f.arrival;
                if (!f.isReturn) seen.push({ id: fid, tot: (r.m || 0) + (r.c || 0) + (r.d || 0) });   // lot na tę planetę widoczny na liście zdarzeń
            });
            const S = (App.Storage.get(this.SENT_KEY, []) || []).filter(x => x && Date.now() - x.ts < 30 * 60000);
            const syncTs = parseInt(App.Storage.getRaw('ogc_flights_sync_ts', '0'), 10) || 0;   // [v54.908] lista zdarzeń przeczytana PO wysyłce → lot jest na niej albo już doleciał
            // [v55.009] „wysłane przed chwilą” liczy się, dopóki lot na tę planetę nie pojawi się na liście zdarzeń (max 30 min).
            //   Wcześniej znikało przy pierwszym odczycie listy po wysyłce, nawet gdy lotu na niej jeszcze nie było → „Dowieź” wracał i wysyłka się dublowała.
            //   [55.019] …ale gdy lista zdarzeń była odczytana ≥ 60 s po wysyłce i lotu na niej nie ma (zawrócony / doleciał) — zapis znika.
            // lot TEJ wysyłki: nowy (nie było go na liście w chwili „Wyślij”) albo z tym samym ładunkiem (±2%); powrót starszej floty nie kasuje zapisu
            const same = x => { const t = (x.m || 0) + (x.c || 0) + (x.d || 0), pre = x.pre || null; return seen.some(v => (pre && v.id && pre.indexOf(v.id) < 0) || (!v.ret && Math.abs(v.tot - t) <= Math.max(1000, t * 0.02))); };
            S.forEach(x => { if (x.to !== coords || same(x) || syncTs > x.ts + 60000) return; out.m += x.m || 0; out.c += x.c || 0; out.d += x.d || 0; out.n++; out.pending = true; });
            return out;
        },
        _noteSent: function() {
            const f = this._sentCand; if (!f || Date.now() - f.ts > 10 * 60000) return; this._sentCand = null;
            try { const v = s => { const e = document.querySelector(s); return e ? parseInt(String(e.value || '').replace(/[^0-9]/g, ''), 10) : NaN; }, M = v('#metal'), C = v('#crystal'), D = v('#deuterium');   // [55.023] faktycznie załadowane (gracz mógł zmienić)
                if (isFinite(M) || isFinite(C) || isFinite(D)) { f.m = isFinite(M) ? M : 0; f.c = isFinite(C) ? C : 0; f.d = isFinite(D) ? D : 0; } } catch (_) { /* zostaje plan */ }
            const S = (App.Storage.get(this.SENT_KEY, []) || []).filter(x => x && Date.now() - x.ts < 30 * 60000 && !(x.to === f.to && Date.now() - x.ts < 5000)); const pre = (App.Storage.get('ogame_live_flights_v35', []) || []).filter(x => x && x.isOwn).map(x => String(x._rawId || x.uid || '')).filter(Boolean);   // [55.023] loty istniejące w chwili wysyłki
            S.push({ to: f.to, m: f.m || 0, c: f.c || 0, d: f.d || 0, ts: Date.now(), pre: pre }); App.Storage.set(this.SENT_KEY, S);
        },
        // [v54.909] Statek do transportu („Dowieź” / „📦 Wyślij surowce”): DT, MT, Pionier, Sonda. Ładowność z pojemności DT z Opcji
        //   (te same mnożniki technologii): MT = DT / 5, Pionier = DT · 2 / 5, Sonda = 0 (nie przewozi) — chyba że ładowność danego statku jest odczytana z gry (ogc_ship_caps: szczegóły statku / okienko „Technika”). Wybór: „🚚 Transport ⚙” nad listą planet MT i nad Celami.
        SHIP_KEY: 'ogc_gp_ship', SHIPS: [['203', 'DT', 'Duży transp.', 25000], ['202', 'MT', 'Mały transp.', 5000], ['219', 'Pionier', 'Pionier', 10000], ['210', 'Sonda', 'Sonda szpieg.', 0], ['209', 'Recykler', 'Recykler', 20000]],
        shipCap: function(id) { const own = (App.Storage.get('ogc_ship_caps', {}) || {})[String(id)]; if (String(id) !== '203' && own >= 0 && own != null) return own;   // [v54.909] odczyt z gry (szczegóły statku / okienko Technika); 0 = nie przewozi
            const dt = parseInt(String(localStorage.getItem('ogc_dt_cap') || '25000').replace(/\D/g, ''), 10) || 25000, S = this.SHIPS.find(x => x[0] === String(id)) || this.SHIPS[0];
            return Math.round(dt * S[3] / 25000); },
        ship: function() { const v = String(App.Storage.getRaw(this.SHIP_KEY, '203') || '203').replace(/"/g, ''); const S = this.SHIPS.find(x => x[0] === v); return S && this.shipCap(S[0]) > 0 ? S : this.SHIPS[0]; },
        setShip: function(id) { App.Storage.setRaw(this.SHIP_KEY, String(id)); this._shipOpen = false; try { if (App.UI && App.UI.renderStats) App.UI.renderStats(); if (App.PlanetList && App.PlanetList.decorate) App.PlanetList.decorate(); } catch (_) { /* odświeżenie */ } },
        shipPickerHtml: function() {
            const cur = this.ship(), e = this._esc.bind(this);
            return '<span class="ogc-gp-ship" style="display:inline-flex; align-items:center; gap:4px; flex-wrap:wrap; font-size:10px"><span data-gpship="toggle" title="Statek do transportu surowców (Dowieź / Wyślij surowce)" style="cursor:pointer; border:1px solid rgba(255,159,90,.45); color:#ff9f5a; background:#13233a; border-radius:5px; padding:1px 6px; white-space:nowrap">🚚 Transport: <b>' + cur[1] + '</b> ⚙</span>'
                + (this._shipOpen ? this.SHIPS.map(x => { const cap = this.shipCap(x[0]), off = !(cap > 0), known = (App.Storage.get('ogc_ship_caps', {}) || {})[x[0]] != null || x[0] === '203';
                    return '<span ' + (off ? '' : 'data-gpship="' + x[0] + '" ') + 'title="' + e(off ? x[2] + ' — ładowność 0 (' + (known ? 'odczyt z gry' : 'nieznana — otwórz szczegóły statku w grze') + '): nie przewiezie surowców' : x[2] + ' — ładowność ' + cap.toLocaleString('pl-PL') + ' / szt.' + (known ? ' (z gry)' : ' (szacunek z DT — otwórz szczegóły statku w grze, by odczytać)')) + '" style="' + (off ? 'cursor:not-allowed; opacity:.4; ' : 'cursor:pointer; ') + 'border:1px solid ' + (x[0] === cur[0] ? '#ff9f5a' : 'rgba(70,210,235,.35)') + '; color:' + (x[0] === cur[0] ? '#ff9f5a' : '#8fe9f3') + '; border-radius:5px; padding:1px 6px">' + x[1] + '</span>'; }).join('') : '') + '</span>';
        },
        // [v54.910] Ile ZOSTAŁO do zapłacenia za cel: poziomy od max(obecny, budowany) do docelowego. Poziom w budowie jest już opłacony
        //   (surowce zeszły z planety). Gdy w budowie jest ostatni poziom celu → building: true, koszt 0 („🏗️ w budowie”).
        //   Cele „sztuk” (statki / obrona) i bez znanych poziomów — pełny zapisany koszt jak dotąd.
        remaining: function(g) {
            const full = { m: g.m || 0, c: g.c || 0, d: g.d || 0, building: false, partial: false };
            try {
                const A = App.Features.Amort, P = App.Features.Passive; if (!A || !P || g.units) return full;
                const to = (g.roi && g.roi.to) || g.lT, from = g.lF || 0; if (!(to > from)) return full;
                const t = A.goalTarget(g), id = t && t.id, key = (g.preset && g.preset !== 'custom' && App.Config.costs[g.preset]) ? g.preset : (id && P._ipResolveKey ? P._ipResolveKey(id) : null); if (!key) return full;
                let cur = A.goalLevel(g); cur = cur == null ? from : Math.max(from, cur);
                const pl = this.planetOf(g), ip = ((App.Storage.get('ogc_in_production_v1', null) || {}).items) || {}; let bld = 0;
                Object.keys(ip).forEach(k => { const it = ip[k]; if (it && it.toLevel > 0 && id && String(it.id) === String(id) && (!pl || it.coords === pl || it.component === 'research')) bld = Math.max(bld, it.toLevel); });
                const start = Math.max(cur, bld); if (start >= to) return { m: 0, c: 0, d: 0, building: bld >= to, partial: true, bld: bld };
                if (start <= from) return full;
                const x = P.ipCostLevels(key, start, to) || {}; return { m: Math.round(x.m || 0), c: Math.round(x.c || 0), d: Math.round(x.d || 0), building: false, partial: true, bld: bld };
            } catch (e) { return full; }
        },
        // ── 2 + 4. braki według planet i transport ──
        _planetName: function(c) { const r = (App.Storage.get('ogc_planet_resources', {}) || {})[c] || {}; return r.name || ''; },
        // [55.018] Stan planety „na teraz”: zapisany odczyt + produkcja od chwili odczytu (do pojemności magazynu). Bez tego Cele pokazywały
        //   „brak” równy produkcji z kilku minut (zapis starszy niż odczyt przy wysyłce).
        _live: function(r) {
            r = r || {}; const out = { m: +r.m || 0, c: +r.c || 0, d: +r.d || 0 }, ts = +r.ts || 0; if (!ts) return out;
            const h = Math.min(24, Math.max(0, (Date.now() - ts) / 3.6e6)), P = { m: +r.prodM || 0, c: +r.prodC || 0, d: +r.prodD || 0 }, cap = r.cap || {};
            ['m', 'c', 'd'].forEach(k => { if (!(P[k] > 0) || !(h > 0)) return; const cp = +cap[k] || Infinity; if (out[k] >= cp) return; out[k] = Math.min(cp, out[k] + P[k] * h); });
            return out;
        },
        summary: function() {
            const goals = this._goals(), pr0 = App.Storage.get('ogc_planet_resources', {}) || {}, pr = {}, groups = {};
            Object.keys(pr0).forEach(k => { pr[k] = Object.assign({}, pr0[k], this._live(pr0[k])); });
            goals.forEach((g, gi) => { if (!g) return; const p = this.planetOf(g); const k = p || '(konto)'; const G = groups[k] = groups[k] || { p: p, n: 0, need: { m: 0, c: 0, d: 0 } };
                try { if (App.Features.Amort && App.Features.Amort.goalDone(g)) return; } catch (_) { /* brak modelu */ }
                const rm = this.remaining(g); if (rm.building && App.Storage.get('ogc_goal_autoremove', true) !== false) return;   // [v54.911] ostatni poziom w budowie — cel znika (także znaczek)
                if (G.gi == null) G.gi = gi; G.n++; if (rm.building) { G.bld = (G.bld || 0) + 1; return; }   // [v54.910] w budowie — opłacone
                G.need.m += rm.m; G.need.c += rm.c; G.need.d += rm.d; });
            const R = ['m', 'c', 'd'], out = [];
            Object.keys(groups).forEach(k => { const G = groups[k]; if (!G.n) return;
                const have = G.p ? (pr[G.p] || {}) : (() => { const s = App.Storage.get('ogc_empire_split', null) || {}; const a = s.planets || {}, b = s.moons || {}; return { m: (a.m || 0) + (b.m || 0), c: (a.c || 0) + (b.c || 0), d: (a.d || 0) + (b.d || 0) }; })();
                G.have = { m: have.m || 0, c: have.c || 0, d: have.d || 0 }; G.inb = G.p ? this.inbound(G.p) : null;
                G.miss = {}; R.forEach(r => { G.miss[r] = Math.max(0, G.need[r] - G.have[r] - (G.inb ? G.inb[r] : 0)); });
                // [55.020] Do przylotu floty planeta jeszcze produkuje — mała reszta, którą pokryje produkcja do przylotu, nie jest brakiem (bez „Dowieź”).
                if (G.p && G.inb && G.inb.n && G.inb.arr > 0) { const P0 = pr0[G.p] || {}, nowS = Date.now() / 1000 + (App.State.serverUnixOffset || 0), h = Math.max(0, (G.inb.arr - nowS) / 3600), PR = { m: +P0.prodM || 0, c: +P0.prodC || 0, d: +P0.prodD || 0 }, cap = P0.cap || {};
                    R.forEach(r => { const room = (+cap[r] || Infinity) - G.have[r]; G.miss[r] = Math.max(0, G.miss[r] - Math.max(0, Math.min(PR[r] * h, room))); }); }   // [55.023] czas serwera, do pojemności magazynu
                G.byFlight = !!(G.inb && G.inb.n && R.some(r => G.need[r] > G.have[r])); out.push(G); });
            // nadmiar planet = surowce − potrzeby ich własnych celów
            const surplus = {}; Object.keys(pr).forEach(c => { if (/m$/.test(c) && !pr[c]) return; const r = pr[c] || {}, G = groups[c]; surplus[c] = {}; R.forEach(x => { surplus[c][x] = Math.max(0, (r[x] || 0) - (G && G.n ? G.need[x] : 0)); }); });
            out.forEach(G => { if (!G.p || !(G.miss.m + G.miss.c + G.miss.d > 0)) return;
                let best = null; Object.keys(surplus).forEach(c => { if (c === G.p) return; const s = surplus[c], cov = R.reduce((a, x) => a + Math.min(s[x], G.miss[x]), 0); if (cov > 0 && (!best || cov > best.cov)) best = { c: c, cov: cov }; });
                if (!best) return; const s = surplus[best.c], amt = {}, all = {}; R.forEach(x => { amt[x] = Math.floor(Math.min(s[x], G.miss[x]));
                    all[x] = Math.floor(Math.min(s[x], G.need[x])); });   // [v54.913] „całość” = cały koszt celów tej planety (bez jej surowców i bez tego, co leci)
                const sh = this.ship(), cap = this.shipCap(sh[0]), n = a => Math.ceil((a.m + a.c + a.d) / cap);
                G.tr = { from: best.c, amt: amt, ships: n(amt), cap: cap, ship: sh[0], shipName: sh[2], all: all, allShips: n(all) };
                R.forEach(x => { surplus[best.c][x] -= amt[x]; }); });
            return out.sort((a, b) => (a.p ? 0 : 1) - (b.p ? 0 : 1) || (b.miss.m + b.miss.c + b.miss.d) - (a.miss.m + a.miss.c + a.miss.d));
        },
        // [v54.983] Wszystkie cele razem: wymagane / posiadane na koncie (planety + księżyce + surowce w locie) — czy starczy na pokrycie.
        totals: function(S) {
            const R = ['m', 'c', 'd'], need = { m: 0, c: 0, d: 0 }, have = { m: 0, c: 0, d: 0 }, pr = App.Storage.get('ogc_planet_resources', {}) || {};
            (S || this.summary()).forEach(G => { R.forEach(r => { need[r] += G.need[r] || 0; }); });
            Object.keys(pr).forEach(k => { const x = pr[k]; if (!x || !/^\[\d+:\d+:\d+\]m?$/.test(k)) return; R.forEach(r => { have[r] += +x[r] || 0; }); });
            const P = App.Features.Passive, fl = P && P.sumFlightResources ? P.sumFlightResources() : { m: 0, c: 0, d: 0 }; R.forEach(r => { have[r] += fl[r] || 0; });
            return { need: need, have: have, ok: R.every(r => have[r] >= need[r]) };
        },
        // [v54.984] Kreski jak przy magazynach: cała kreska = to, co masz (konto + księżyce + w locie), wypełnienie = ile zjedzą cele.
        //   Zielona — starczy, żółta — cele biorą ≥ 90%, czerwona — brakuje. Liczby: k / kk / G, jedno miejsce po przecinku.
        _kk: function(n) { n = +n || 0; const a = Math.abs(n), d = x => x.toFixed(1).replace('.', ','); return a >= 1e9 ? d(n / 1e9) + ' mld' : a >= 1e6 ? d(n / 1e6) + ' mln' : a >= 1e3 ? d(n / 1e3) + ' tys.' : String(Math.round(n)); },   // [v55.000] mln / mld jak w Zwrocie i oknach (było „kk” / „G”)
        totalsHtml: function(S) {
            const T = this.totals(S), k = this._kk.bind(this), NM = { m: 'Metal', c: 'Kryształ', d: 'Deuter' };
            const row = r => { const need = T.need[r], have = T.have[r]; if (!(need > 0)) return '';
                const f = have > 0 ? need / have : 2, pct = Math.min(100, Math.round(f * 100)), col = f > 1 ? '#ff6b7a' : f >= 0.9 ? '#f2c14e' : '#63e0a1';
                const tip = NM[r] + ': cele ' + k(need) + ' / masz ' + k(have) + (f > 1 ? ' — brakuje ' + k(need - have) : ' — zostanie ' + k(have - need)) + ' (' + Math.round(f * 100) + '%)';
                return '<div class="ogc-gp-tr2" title="' + this._esc(tip) + '" style="display:grid; grid-template-columns:12px minmax(40px,1fr) auto; gap:6px; align-items:center">'
                    + '<b style="color:#8298af; font-size:10px">' + ({ m: 'M', c: 'K', d: 'D' })[r] + '</b>'
                    + '<i style="display:block; height:5px; background:rgba(255,255,255,.08); border-radius:3px; overflow:hidden"><b style="display:block; height:100%; width:' + pct + '%; background:' + col + '; border-radius:3px"></b></i>'
                    + '<span style="font-family:monospace; font-size:10px; white-space:nowrap; color:' + (f > 1 ? '#ff6b7a' : '#dbe8f6') + '">' + k(need) + ' / ' + k(have) + '</span></div>'; };
            const rows = ['m', 'c', 'd'].map(row).filter(Boolean); if (!rows.length) return '';
            return '<div class="ogc-gp-tot" title="Wszystkie cele razem: kreska = surowce na koncie (planety, księżyce i w locie), wypełnienie = ile zużyją cele." style="flex:1 1 100%; display:flex; flex-direction:column; gap:3px; padding:5px 8px; border:1px solid ' + (T.ok ? 'rgba(99,224,161,.35)' : 'rgba(255,107,122,.4)') + '; border-radius:6px; background:#0b1524">'
                + '<span style="font-size:10px; color:' + (T.ok ? '#63e0a1' : '#ff6b7a') + '">' + (T.ok ? '✔ starczy na wszystkie cele' : '✖ nie starczy na wszystkie cele') + ' <span style="color:#5d7188">(cele / masz)</span></span>' + rows.join('') + '</div>';
        },
        summaryHtml: function() {
            const S = this.summary(); if (!S.length) return ''; const e = this._esc.bind(this), f = this._fmt.bind(this);
            const miss = G => { const t = G.miss.m + G.miss.c + G.miss.d; return t > 0 ? '<span style="color:#ff6b7a">brak: ' + ['m', 'c', 'd'].filter(r => G.miss[r] > 0).map(r => ({ m: 'M', c: 'K', d: 'D' })[r] + ' ' + f(G.miss[r])).join(' · ') + '</span>' : (G.byFlight ? '<span style="color:#7fb4ff">surowce w drodze ✈</span>' : G.bld && G.bld === G.n ? '<span style="color:#f2c14e">🏗️ w budowie</span>' : '<span style="color:#63e0a1">surowce są ✔</span>' + (G.bld ? ' <span style="color:#f2c14e">· 🏗️ ' + G.bld + '</span>' : '')); };
            return '<div class="ogc-gp-sum" style="margin:4px 0 8px"><div style="margin-bottom:5px; display:flex; flex-wrap:wrap; align-items:center; gap:5px 8px">' + this.shipPickerHtml() + this.totalsHtml(S) + '</div>' + S.map(G => {
                const nm = G.p ? (this._planetName(G.p) || '') : 'Konto';
                const ok = !(G.miss.m + G.miss.c + G.miss.d > 0) && !G.byFlight, act = G.tr ? 'fill' : (ok && G.gi != null ? 'go' : '');   // [v54.901] klik w wiersz: surowce są → cel; brak + dowóz → wypełnij wysyłkę
                let h = '<div style="border:1px solid rgba(70,210,235,.22); border-radius:7px; margin-bottom:6px; overflow:hidden"><div class="ogc-gp-row' + (act ? ' act' : '') + '" data-act="' + act + '" data-gi="' + (G.gi != null ? G.gi : '') + '"' + (G.tr ? ' data-to="' + e(G.p) + '" data-from="' + e(G.tr.from) + '" data-m="' + G.tr.amt.m + '" data-c="' + G.tr.amt.c + '" data-d="' + G.tr.amt.d + '" data-n="' + G.tr.ships + '" data-ship="' + G.tr.ship + '"' : '')
                    + ' title="' + (act === 'go' ? 'Surowce są — klik: przejdź do budynku / badania na planecie' : act === 'fill' ? 'Klik: wypełnij wysyłkę brakujących surowców' : '') + '" style="display:flex; align-items:center; gap:6px; padding:5px 8px; background:#0b1524; font-size:10px' + (act ? '; cursor:pointer' : '') + '">'
                    + '<b style="color:#dce9f6">' + e(nm || G.p) + '</b><span style="color:#5d7188">' + e(G.p ? G.p : '(badania)') + ' · celów: ' + G.n + '</span><span style="margin-left:auto; font-family:monospace">' + miss(G) + '</span></div>';
                if (G.inb && G.inb.n) h += '<div style="padding:4px 8px; font-size:10px; color:#7fb4ff; background:rgba(127,180,255,.06); border-top:1px dashed rgba(127,180,255,.3)">✈ w drodze: <b>' + ['m', 'c', 'd'].filter(r => G.inb[r] > 0).map(r => ({ m: 'M', c: 'K', d: 'D' })[r] + ' ' + f(G.inb[r])).join(' · ') + '</b>'
                    + (G.inb.arr ? ' · przylot ' + new Date(G.inb.arr * 1000).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }) : '') + (G.inb.pending ? ' <span class="ogc-gp-unsent" data-to="' + e(G.p) + '" title="Usuń zapis „wysłane przed chwilą” (np. flota zawrócona)" style="cursor:pointer;color:#ff6b7a;font-weight:700;margin-left:4px">✕</span>' : '') + (G.inb.pending ? ' · <span style="color:#8298af">wysłane przed chwilą</span>' : '') + '</div>';
                if (G.tr) { const da = ' data-to="' + e(G.p) + '" data-from="' + e(G.tr.from) + '" data-m="' + G.tr.amt.m + '" data-c="' + G.tr.amt.c + '" data-d="' + G.tr.amt.d + '" data-n="' + G.tr.ships + '" data-ship="' + G.tr.ship + '"';   // [v54.902] cały pasek klikalny, przycisk w prawym dolnym rogu
                    h += '<div class="ogc-gp-fill ogc-gp-tr"' + da + ' title="Klik: Flota na planecie-dawcy z celem, misją Transport, statkami i ładunkiem — „Wyślij” w grze klikasz sam" style="cursor:pointer; display:flex; flex-wrap:wrap; align-items:flex-end; gap:4px 8px; padding:5px 8px; font-size:10px; color:#dce9f6; background:rgba(255,159,90,.06); border-top:1px dashed rgba(255,159,90,.35)">'
                    + '<span style="flex:1 1 auto; min-width:0">🚚 Dowieź <b style="color:#ff9f5a">' + ['m', 'c', 'd'].filter(r => G.tr.amt[r] > 0).map(r => ({ m: 'M', c: 'K', d: 'D' })[r] + ' ' + f(G.tr.amt[r])).join(' · ') + '</b> z <b style="color:#ff9f5a">' + e(this._planetName(G.tr.from) || G.tr.from) + ' ' + e(G.tr.from) + '</b> — ' + G.tr.ships + ' × ' + (G.tr.shipName || 'Duży transp.') + '</span>'
                    + '<span style="margin-left:auto; flex:0 0 auto; display:inline-flex; gap:5px; flex-wrap:wrap; justify-content:flex-end">'
                    + '<span class="ogc-gp-fill"' + da + ' title="Wyślij braki: tyle, ile brakuje na planecie celu (licząc jej surowce i to, co już leci) — ' + G.tr.ships + ' × ' + e(G.tr.shipName || '') + '" style="white-space:nowrap; border:1px solid #ff9f5a; color:#ff9f5a; background:rgba(255,159,90,.12); border-radius:5px; padding:1px 8px; font-weight:600">📦 Wyślij braki</span>'
                    + ('<span class="ogc-gp-fill" data-kind="all" data-to="' + e(G.p) + '" data-from="' + e(G.tr.from) + '" data-m="' + G.tr.all.m + '" data-c="' + G.tr.all.c + '" data-d="' + G.tr.all.d + '" data-n="' + G.tr.allShips + '" data-ship="' + G.tr.ship + '" title="' + e('Wyślij całość: cały koszt celów tej planety (bez liczenia jej surowców i tego, co leci): ' + ['m', 'c', 'd'].filter(r => G.tr.all[r] > 0).map(r => ({ m: 'M', c: 'K', d: 'D' })[r] + ' ' + f(G.tr.all[r])).join(' · ') + ' — ' + G.tr.allShips + ' × ' + (G.tr.shipName || '')) + '" style="white-space:nowrap; border:1px solid #f2c14e; color:#f2c14e; background:rgba(242,193,78,.1); border-radius:5px; padding:1px 8px; font-weight:600">📦 Wyślij całość</span>')
                    + '</span></div>'; }
                return h + '</div>'; }).join('') + '</div>';
        },
        // Po każdym przerysowaniu Celów (przed odpięciem sekcji): podsumowanie nad listą.
        // [v54.905] Znaczki przy planetach (lista gry / OGLight i lista MT): 🎯 N = cele „to do” tej planety (zielony — surowce są,
        //   pomarańczowy — brak, niebieski — brakujące lecą). Tylko informacja (dymek).
        planetBadges: function() {
            const out = {}, goals = this._goals(), f = this._fmt.bind(this), hm = t => new Date(t * 1000).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
            let S = []; try { S = this.summary(); } catch (_) { S = []; }
            S.forEach(G => { if (!G.p) return; const names = goals.filter(g => g && this.planetOf(g) === G.p && !(App.Features.Amort && App.Features.Amort.goalDone(g))).map(g => '• ' + String(g.name || 'cel'));
                const miss = G.miss.m + G.miss.c + G.miss.d > 0, allB = G.bld && G.bld === G.n, col = G.byFlight ? '#7fb4ff' : miss ? '#ff9f5a' : allB ? '#f2c14e' : '#63e0a1';
                out[G.p] = { goal: '<span class="ogc-gpb" style="color:' + col + '" title="' + this._esc('Cele (' + G.n + '): ' + (G.byFlight ? 'surowce w drodze' : miss ? 'brakuje surowców' : allB ? 'w budowie' : 'surowce są' + (G.bld ? ', w budowie: ' + G.bld : '')) + '\n' + names.join('\n')) + '">🎯' + G.n + '</span>' }; });
            // [v54.983] ✈ przy planetach usunięty (decyzja użytkownika) — „w drodze” widać w podsumowaniu Celów
            return out;
        },
        decoratePlanetList: function() {
            try {
                const B = this.planetBadges();
                if (!document.getElementById('ogc-gpb-css')) { const st = document.createElement('style'); st.id = 'ogc-gpb-css';
                    st.textContent = '.ogc-gpb{font:700 10px/1 Arial,sans-serif;cursor:help;text-shadow:0 0 2px #000,0 0 3px #000}#planetList .smallplanet{position:relative}#planetList .ogc-gpb-box{position:absolute;left:1px;bottom:1px;z-index:5;display:flex;gap:2px;pointer-events:auto}#planetList.ogc-gpb-ogl .ogc-gpb-box{left:100%;bottom:3px;margin-left:4px;padding:1px 3px;border-radius:4px;background:rgba(13,21,32,.85);white-space:nowrap}#planetList.ogc-gpb-ogl .ogc-gpb{font-size:11px}';
                    document.head.appendChild(st); }
                const pl = document.getElementById('planetList');   // [v54.906] OGLight przerobił listę → znaczki obok księżyca, za prawą krawędzią (jak wskaźniki OGL)
                if (pl) pl.classList.toggle('ogc-gpb-ogl', !!pl.querySelector('[class*="ogl_"]'));
                document.querySelectorAll('#planetList .smallplanet').forEach(sp => {
                    const ko = sp.querySelector('.planet-koords'), co = ko ? (String(ko.textContent).match(/\d+:\d+:\d+/) || [''])[0] : ''; let box = sp.querySelector('.ogc-gpb-box');
                    const b = co && B['[' + co + ']'], h = b ? (b.goal || '') : '';
                    if (!h) { if (box) box.remove(); return; } if (!box) { box = document.createElement('span'); box.className = 'ogc-gpb-box'; sp.appendChild(box); } if (box.innerHTML !== h) box.innerHTML = h; });
                return B;
            } catch (e) { App.Logger.error('GoalPlus.planetBadges', e); return {}; }
        },
        decorateGoals: function(sc) {
            try { const hd = sc.querySelector('.ogc-section-header[data-section="cele"]'), body = hd && hd.nextElementSibling; if (!body) return;
                const h = this.summaryHtml(); if (h) body.insertAdjacentHTML('afterbegin', h); } catch (e) { App.Logger.error('GoalPlus.goals', e); }
            this.decoratePlanetList();
        },
        // ── 4. wypełnij wysyłkę ──
        // [v55.009] „Wyślij braki”: przed wysyłką świeży odczyt surowców planety celu (strona planety pobrana w tle, jak OGLight),
        //   potem braki liczone od nowa: koszt celów − to, co planeta ma TERAZ − to, co już leci. Gdy nic nie brakuje — bez wysyłki.
        freshRes: async function(coords) {
            const ids = App.Storage.get('ogc_planet_ids', {}) || {}, id = ids[coords]; if (!id) return null;
            const base = location.origin + location.pathname.replace(/index.php.*/, '');
            const r = await fetch(base + 'index.php?page=ingame&component=resourcesettings&cp=' + encodeURIComponent(id), { credentials: 'same-origin' }); if (!r.ok) return null;
            const d = new DOMParser().parseFromString(await r.text(), 'text/html'), co = ((d.querySelector('meta[name="ogame-planet-coordinates"]') || {}).content || '');
            if ('[' + co + ']' !== coords.replace(/m$/, '')) return null;
            const v = k => { const e = d.querySelector('#resources_' + k); const n = e ? parseFloat(e.getAttribute('data-raw') || String(e.textContent).replace(/D/g, '')) : NaN; return isFinite(n) ? Math.floor(n) : null; };
            const res = { m: v('metal'), c: v('crystal'), d: v('deuterium') }; if (res.m == null || res.c == null || res.d == null) return null;
            const pr = App.Storage.get('ogc_planet_resources', {}) || {}; pr[coords] = Object.assign({}, pr[coords] || {}, res, { ts: Date.now() }); App.Storage.set('ogc_planet_resources', pr);
            try { const cur = (document.querySelector('meta[name="ogame-planet-id"]') || {}).content; if (cur && cur !== String(id)) await fetch(base + 'index.php?page=ingame&component=overview&cp=' + encodeURIComponent(cur), { credentials: 'same-origin' }); } catch (_) { /* powrót na planetę */ }   // [55.023] GET z cp= zmienia planetę w grze — wracamy
            return res;
        },
        sendMissing: async function(to, btn) {
            if (this._busy) return; this._busy = true; const old = btn ? btn.innerHTML : '';
            try {
                if (btn) btn.innerHTML = '⟳ sprawdzam planetę…';
                let fresh = null; try { fresh = await this.freshRes(to); } catch (_) { fresh = null; }
                const G = this.summary().find(x => x.p === to);
                if (!G || !(G.miss.m + G.miss.c + G.miss.d > 0) || !G.tr) {
                    if (btn) { btn.innerHTML = fresh ? '✔ nic nie brakuje' : '✔ brak braków'; btn.title = 'Planeta celu ma już surowce (albo lecą) — nic nie wysyłam'; }
                    try { if (App.UI && App.UI.renderStats) setTimeout(() => App.UI.renderStats(), 1200); } catch (_) { /* odśw. */ }
                    return 'none';
                }
                this.startFill({ from: G.tr.from, to: G.p, m: G.tr.amt.m, c: G.tr.amt.c, d: G.tr.amt.d, n: G.tr.ships, ship: G.tr.ship, fresh: !!fresh });
                return 'fill';
            } finally { this._busy = false; if (btn && btn.innerHTML.indexOf('⟳') === 0) btn.innerHTML = old; }
        },
        startFill: function(o) {
            const ids = App.Storage.get('ogc_planet_ids', {}) || {}, cp = ids[o.from]; const m = /\[(\d+):(\d+):(\d+)\]/.exec(o.to); if (!m) return;
            App.Storage.set(this.FILL_KEY, { ts: Date.now(), to: o.to, m: o.m, c: o.c, d: o.d, n: o.n, ship: o.ship || this.ship()[0] });
            const base = location.origin + location.pathname.replace(/index\.php.*/, '');
            location.href = base + 'index.php?page=ingame&component=fleetdispatch' + (cp ? '&cp=' + cp : '') + '&galaxy=' + m[1] + '&system=' + m[2] + '&position=' + m[3] + '&type=' + (/m$/.test(o.to) ? 3 : 1) + '&mission=3';   // [55.023] cel na księżycu → type=3
        },
        _setVal: function(el, v) { if (!el) return false; const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); if (d && d.set) d.set.call(el, String(v)); else el.value = String(v);
            ['input', 'keyup', 'change'].forEach(t => el.dispatchEvent(new Event(t, { bubbles: true }))); return true; },
        fillTick: function() {
            const f = App.Storage.get(this.FILL_KEY, null); if (!f || Date.now() - (f.ts || 0) > 10 * 60000) { if (f) App.Storage.set(this.FILL_KEY, null); return; }
            if (!/component=fleetdispatch/i.test(location.href)) return;
            if (!f.shipsDone) { const inp = document.querySelector('li[data-technology="' + f.ship + '"] input, input[name="am' + f.ship + '"], input[name="ship_' + f.ship + '"]');
                if (inp && this._setVal(inp, f.n)) { f.shipsDone = true; App.Storage.set(this.FILL_KEY, f); } }
            const mt = document.querySelector('#metal, input[name="metal"]'), cr = document.querySelector('#crystal, input[name="crystal"]'), de = document.querySelector('#deuterium, input[name="deuterium"]');
            if (!f.resDone && mt && mt.offsetParent !== null) { this._setVal(mt, f.m || 0); this._setVal(cr, f.c || 0); this._setVal(de, f.d || 0); f.resDone = true; App.Storage.set(this.FILL_KEY, f); }
            if (f.shipsDone && f.resDone) { App.Storage.set(this.FILL_KEY, null); this._sentCand = { to: f.to, m: f.m, c: f.c, d: f.d, ts: Date.now() }; }   // gotowe — resztę (Dalej / Wyślij) klikasz sam; [v54.904] zapamiętaj do „w drodze”
        },
        setup: function() {
            try {
                setTimeout(() => this.decoratePlanetList(), 1500); setInterval(() => { if (!document.hidden) this.decoratePlanetList(); }, 20000);   // [v54.905] znaczki przy planetach
                document.addEventListener('click', ev => { if (this._sentCand && ev.target.closest && ev.target.closest('#sendFleet, .send_fleet, [data-action="send"]')) this._noteSent(); }, true);   // [v54.904] Twoje „Wyślij” po wypełnieniu
                document.addEventListener('click', ev => { const r = ev.target.closest && !ev.target.closest('.ogc-gp-fill') && ev.target.closest('.ogc-gp-row.act');   // [v54.901] klikalne wiersze podsumowania
                    if (r) { ev.preventDefault(); ev.stopPropagation(); if (r.dataset.act === 'go') { const g = this._goals()[+r.dataset.gi]; if (g) this.goGoal(g); }
                        else if (r.dataset.act === 'fill') this.sendMissing(r.dataset.to, null); } }, true);
                document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-gpship]'); if (!b) return; ev.preventDefault(); ev.stopPropagation();   // [v54.909] wybór statku do transportu
                    const v = b.getAttribute('data-gpship'); if (v === 'toggle') { this._shipOpen = !this._shipOpen; try { if (App.UI && App.UI.renderStats) App.UI.renderStats(); if (App.PlanetList && App.PlanetList.decorate) App.PlanetList.decorate(); } catch (_) { /* */ } } else this.setShip(v); }, true);
                document.addEventListener('click', ev => { const u = ev.target.closest && ev.target.closest('.ogc-gp-unsent'); if (!u) return; ev.preventDefault(); ev.stopPropagation();   // [55.019] ręczne usunięcie „wysłane przed chwilą”
                    App.Storage.set(this.SENT_KEY, (App.Storage.get(this.SENT_KEY, []) || []).filter(x => x && x.to !== u.dataset.to)); try { if (App.UI && App.UI.renderStats) App.UI.renderStats(); } catch (_) { /* odśw. */ } }, true);
                document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('.ogc-gp-fill'); if (!b) return; ev.preventDefault(); ev.stopPropagation();
                    if (b.dataset.kind !== 'all') { this.sendMissing(b.dataset.to, b.classList.contains('ogc-gp-tr') ? null : b); return; }   // [v55.009] braki — ze świeżym stanem planety
                    this.startFill({ from: b.dataset.from, to: b.dataset.to, m: +b.dataset.m, c: +b.dataset.c, d: +b.dataset.d, n: +b.dataset.n, ship: b.dataset.ship }); }, true);
                if (this.PAGES.test(location.href)) { this.decorateTiles(); new MutationObserver(App.Utils.debounce(() => this.decorateTiles(), 400)).observe(document.body, { childList: true, subtree: true }); }
                if (/component=fleetdispatch/i.test(location.href) && App.Storage.get(this.FILL_KEY, null)) { this.fillTick(); const iv = setInterval(() => { this.fillTick(); if (!App.Storage.get(this.FILL_KEY, null)) clearInterval(iv); }, 500); setTimeout(() => clearInterval(iv), 120000); }
            } catch (e) { App.Logger.error('GoalPlus.setup', e); }
        }
    };
