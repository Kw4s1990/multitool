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
    PAGES: /component=(supplies|facilities|research|lfbuildings|lfresearch|shipyard|defenses|orion)\b/i,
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
    // [55.073] Ochrona przed dublowaniem: ta sama pozycja (id) na tej samej planecie z różnymi poziomami docelowymi → zostaje WIĘKSZY cel, mniejszy znika.
    //   Cel mniejszy jest zbędny, gdy większy obejmuje go poziomami (większy.lF ≤ mniejszy.lF i większy.lT ≥ mniejszy.lT). Cele ze „sztukami” i ręczne pomijamy.
    _gid: function(g) { return String((g.tile && g.tile.id) || (g.roi && g.roi.id) || ''); },
    _gpl: function(g) { return String(g.planet || (g.roi && g.roi.p) || (g.tile && g.tile.p) || ''); },
    _lvlGoal: function(g) { return !!g && !g.units && g.lT > g.lF && (!g.multiplier || g.multiplier === 1) && g.preset !== 'custom' && !!this._gid(g); },
    supersede: function(goals, n) {   // n = { id, p, lF, lT } → { skip: istnieje większy cel, goals: lista bez zastąpionych, removed: ile usunięto }
        let skip = false; const out = goals.filter(g => {
            if (!this._lvlGoal(g) || this._gid(g) !== String(n.id) || this._gpl(g) !== String(n.p || '')) return true;
            if (g.lF <= n.lF && g.lT >= n.lT) { skip = true; return true; }   // istniejący obejmuje nowy
            if (n.lF <= g.lF && n.lT >= g.lT) return false;                   // nowy obejmuje istniejący → stary znika
            return true; });
        return { skip: skip, goals: out, removed: goals.length - out.length };
    },
    _toast: function(txt) {
        try { const el = document.createElement('div'); el.textContent = txt; el.className = 'ogc-toast warn'; el.style.cssText = 'position:fixed; left:50%; bottom:18px; transform:translateX(-50%); z-index:1000002; max-width:min(620px, calc(100vw - 24px));'; document.body.appendChild(el); setTimeout(() => el.remove(), 5000); } catch (_) { /* brak DOM */ }
    },
    dedupeGoals: function(goals) {   // sprzątanie już zapisanych duplikatów; zwraca true, gdy coś usunięto
        let ch = false;
        for (let i = goals.length - 1; i >= 0; i--) { const g = goals[i]; if (!this._lvlGoal(g)) continue;
            const big = goals.some((h, j) => j !== i && this._lvlGoal(h) && this._gid(h) === this._gid(g) && this._gpl(h) === this._gpl(g) && h.lF <= g.lF && h.lT >= g.lT && (h.lT > g.lT || h.lF < g.lF || j < i));
            if (big) { goals.splice(i, 1); ch = true; } }
        return ch;
    },
    add: function(o) {   // o = { id, key, from, to, units, coords }
        const C = App.Config.costs[o.key]; if (!C) return false;
        const x = this.cost(o.key, o.from, o.to, o.units), acct = this._account(o.id), p = acct ? '' : o.coords, rt = this._roiType(o.id);
        const nm = (App.Utils.gameName && App.Utils.gameName(o.id)) || C.name || ('#' + o.id);
        const g = { m: Math.round(x.m || 0), c: Math.round(x.c || 0), d: Math.round(x.d || 0), preset: o.key, lF: o.units ? 0 : o.from, lT: o.units ? 0 : o.to, multiplier: 1,
            name: o.units ? nm + ' ×' + o.units + (p ? ' ' + p : '') : nm + ' (Poz. ' + o.from + '→' + o.to + ')' + (p ? ' ' + p : ''), planet: p, tile: { id: String(o.id), p: p } };
        if (rt && !o.units) g.roi = { key: rt + '|' + (rt === 'plasma' ? '' : p) + '|' + o.id + '|' + o.to, type: rt, p: rt === 'plasma' ? '' : p, id: String(o.id), to: o.to };
        let goals = this._goals();
        if (!o.units && rt) { const r = this.supersede(goals, { id: o.id, p: p, lF: o.from, lT: o.to });
            if (r.skip) { this._toast('Cel „' + nm + '” (poz. ' + o.from + '→' + o.to + ') nie został dodany — masz już większy cel dla tej pozycji.'); return false; }
            if (r.removed) { goals = r.goals; this._toast('Cel „' + nm + '” zastąpiony większym (do poz. ' + o.to + ') — poprzedni usunięty.'); } }
        goals.push(g); App.Storage.set('ogc_goals', goals);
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
                    b.style.cssText = 'position:absolute; left:2px; bottom:2px; z-index:6;';   // [55.277] wygląd z App.GameStyle (.ogc-goal-add / .on)
                    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); this.popover(li, id, key, coords); });
                    b.addEventListener('mousedown', e => e.stopPropagation());
                    li.appendChild(b); }
                const txt = on ? '✔ cel' : '+ cel', col = on ? '#63e0a1' : '#ff9f5a';
                if (b.textContent !== txt) { b.textContent = txt; b.classList.toggle('on', on); b.title = on ? 'Już w Celach — kliknij, żeby dodać kolejne' : 'Dodaj do Celów (Multitool)'; }
            });
        } catch (e) { App.Logger.error('GoalPlus.tiles', e); }
    },
    popover: function(li, id, key, coords) {
        const old = document.getElementById('ogc-goal-pop'); if (old) old.remove();
        const units = this._isUnits(key), C = App.Config.costs[key], nm = (App.Utils.gameName && App.Utils.gameName(id)) || C.name, L = units ? this._count(li) : this._level(li), e = this._esc.bind(this);
        const pop = document.createElement('div'); pop.id = 'ogc-goal-pop';
        pop.style.cssText = 'position:absolute; z-index:1000002; min-width:260px; max-width:340px; border-radius:8px; padding:9px 10px; font:11px/1.45 "Segoe UI",system-ui,sans-serif; box-shadow:0 10px 30px rgba(0,0,0,.7);';
        const opts = units ? [10, 50, 100] : [1, 2, 3, 4];
        pop.innerHTML = '<div style="display:flex; align-items:center; gap:6px"><b>' + e(nm) + '</b><span style="color:#8298af">' + (units ? L.toLocaleString('pl-PL') + ' szt. → dobudować' : 'poz. ' + L + ' →') + '</span><span data-x style="margin-left:auto; cursor:pointer; color:#8298af">✕</span></div>'
            + '<div style="display:flex; gap:5px; flex-wrap:wrap; margin-top:7px">' + opts.map((n, i) => '<span class="ogc-gp-opt" data-n="' + n + '" style="cursor:pointer; border:1px solid ' + (i === 0 ? '#ff9f5a' : 'rgba(70,210,235,.4)') + '; color:' + (i === 0 ? '#ff9f5a' : '#8fe9f3') + '; border-radius:5px; padding:1px 8px">' + (units ? '+' + n : (L + n)) + '</span>').join('')
            + '<input type="text" inputmode="numeric" class="ogc-gp-in" placeholder="' + (units ? 'ile?' : 'do poz.') + '" title="' + (units ? 'Wpisz liczbę sztuk' : 'Wpisz poziom docelowy (np. ' + (L + 7) + ') — Enter dodaje do Celów') + '" style="width:' + (units ? 60 : 66) + 'px; background:#13233a; border:1px solid rgba(70,210,235,.4); color:#dce9f6; border-radius:5px; padding:1px 5px">' + '</div>'
            + '<div class="ogc-gp-cost" style="color:#8298af; margin-top:7px"></div>'
            + '<div style="display:flex; justify-content:flex-end; margin-top:7px"><span class="ogc-gp-add" style="cursor:pointer; border:1px solid #ff9f5a; color:#ff9f5a; background:rgba(255,159,90,.1); border-radius:5px; padding:2px 10px">+ dodaj do celów</span></div>';
        document.body.appendChild(pop);
        const r = li.getBoundingClientRect(); pop.style.left = Math.max(4, Math.min(window.scrollX + r.left, window.scrollX + window.innerWidth - 350)) + 'px'; pop.style.top = (window.scrollY + r.bottom + 6) + 'px';
        let n = opts[0];
        const upd = () => { const x = units ? this.cost(key, 0, 0, n) : this.cost(key, L, L + n); const t = (x.m || 0) + (x.c || 0) + (x.d || 0);
            pop.querySelector('.ogc-gp-cost').textContent = (units ? n.toLocaleString('pl-PL') + ' szt.' : n + (n === 1 ? ' poziom' : ' poziomy') + ' (' + L + '→' + (L + n) + ')') + ' · ' + this._fmt(t) + ' (M ' + this._fmt(x.m || 0) + ' · K ' + this._fmt(x.c || 0) + ' · D ' + this._fmt(x.d || 0) + ')';
            pop.querySelectorAll('.ogc-gp-opt').forEach(o => { const on = +o.dataset.n === n; o.style.borderColor = on ? '#ff9f5a' : 'rgba(70,210,235,.4)'; o.style.color = on ? '#ff9f5a' : '#8fe9f3'; }); };
        pop.addEventListener('click', ev => { ev.stopPropagation();
            const o = ev.target.closest('.ogc-gp-opt'); if (o) { n = +o.dataset.n; const fi = pop.querySelector('.ogc-gp-in'); if (fi) fi.value = ''; upd(); return; }
            if (ev.target.closest('[data-x]')) { pop.remove(); return; }
            if (ev.target.closest('.ogc-gp-add')) { if (!(n > 0)) return; this.add({ id: id, key: key, from: L, to: L + n, units: units ? n : 0, coords: coords }); pop.remove(); this.decorateTiles(); } });
        const inp = pop.querySelector('.ogc-gp-in');   // [55.071] pole „do poz.”: własny poziom docelowy (budynki, badania, MSA); dla sztuk — ile dobudować
        if (inp) {
            inp.addEventListener('input', () => { const v = parseInt(inp.value.replace(/\D/g, ''), 10), k = units ? v : v - L;
                if (k > 0 && k <= (units ? 1e9 : 500)) { n = k; upd(); }   // [55.276] sztuki: limit 500 dotyczył poziomów — 500 000 sztuk obrony nie dało się dodać (komunikat o „poziomie”, przycisk bez reakcji)
                else if (v > 0) { n = 0; pop.querySelector('.ogc-gp-cost').textContent = units ? 'Podaj liczbę sztuk do dobudowania (1 – 1 000 000 000).' : 'Poziom docelowy musi być wyższy niż obecny (' + L + ').'; pop.querySelectorAll('.ogc-gp-opt').forEach(o => { o.style.borderColor = 'rgba(70,210,235,.4)'; o.style.color = '#8fe9f3'; }); } });
            inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); const a = pop.querySelector('.ogc-gp-add'); if (a) a.click(); } });
            inp.addEventListener('mousedown', ev => ev.stopPropagation());
        }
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
    // [55.051] Megalit (Rock'tal 12108, „Monument Skalny”): −1% kosztu budynków FŻ Rock'tal za każdy poziom (max 50%), osobno dla każdej planety.
    //   Wzór jak w Zwrocie (poziom Megalitu z danych planety w modelu); bez tego cele FŻ miały koszt wyższy niż w grze, a „Dowieź braki” wysyłało za dużo.
    //   Jeśli gra już podała zniżkę tego budynku w Bonusach FŻ (ogc_cost_reduction) — nie liczymy drugi raz.
    // [55.051] Koszt z gry: gdy otwarty jest panel szczegółów budynku / badania, odczytuję jego prawdziwy koszt (li.resource[data-value]) i porównuję z naszym wzorem dla tego poziomu —
    //   współczynnik (gra ÷ wzór) zapamiętuję dla budynku na tej planecie (ogc_cost_cal) i stosuję w celach. Łapie każdą zniżkę (Megalit, FŻ, przedmioty), nie tylko znane wzory.
    readGameCost: function() {
        try { const w = document.querySelector('#technologydetails_wrapper'), ul = w && w.querySelector('.costs ul'), b = w && w.querySelector('button[data-technology]'); if (!ul || !b) return;
            const id = b.getAttribute('data-technology'), mm = /poziomu\s+(\d+)/.exec(((w.querySelector('.costs p') || {}).textContent) || ''); if (!id || !mm) return; const L = +mm[1]; if (!(L > 1)) return;
            const v = k => { const e = ul.querySelector('li.resource.' + k + '[data-value]'); return e ? +e.getAttribute('data-value') : 0; }, act = { m: v('metal'), c: v('crystal'), d: v('deuterium') };
            const P = App.Features.Passive, key = P && P._ipResolveKey ? P._ipResolveKey(id) : null; if (!key) return; const f = P.ipCostLevels(key, L - 1, L); if (!f) return;
            const k = ['m', 'c', 'd'].sort((a, b2) => f[b2] - f[a])[0]; if (!(f[k] > 1000) || !(act[k] > 0)) return;
            let r = act[k] / f[k]; r = Math.abs(r - 1) < 0.005 ? 1 : Math.round(r * 10000) / 10000; if (r > 1.2 || r < 0.3) return;
            const cp = this._cp(), pk = this._account(id) ? '' : (cp ? cp.coords + (cp.moon ? 'm' : '') : null); if (pk == null) return;
            const cal = App.Storage.get('ogc_cost_cal', {}) || {}, ck = id + '|' + pk; if (!cal[ck] || cal[ck].r !== r || cal[ck].L !== L) { cal[ck] = { r: r, L: L, ts: Date.now() }; App.Storage.set('ogc_cost_cal', cal); this._rp = 0; }
        } catch (_) { /* brak panelu */ }
    },
    _megaF: function(id, planet) {
        try { id = String(id || ''); const cal = (App.Storage.get('ogc_cost_cal', {}) || {})[id + '|' + (planet || '')]; if (cal && Date.now() - cal.ts < 14 * 864e5) return cal.r;   // koszt prawdziwy, z gry
            if (!/^121\d\d$/.test(id) || id === '12108' || !planet) return 1;
            const P = App.Features.Passive, A = App.Features.Amort, key = P && P._ipResolveKey ? P._ipResolveKey(id) : null, cfg = key ? App.Config.costs[key] : null;
            if (cfg && App.Utils.getCostReductionPct(cfg) > 0) return 1;
            if (!A || !A.model) return 1; if (!this._mdl || Date.now() - this._mdl.t > 20000) this._mdl = { t: Date.now(), v: A.model() };
            const pp = ((this._mdl.v || {}).planets || {})[String(planet).replace(/m$/, '')]; return pp && pp.meg > 0 ? 1 - Math.min(0.5, 0.01 * pp.meg) : 1;
        } catch (_) { return 1; }
    },
    // Zapisane koszty celów FŻ Rock'tal przeliczane ze zniżką Megalitu tej planety (tylko gdy zniżka > 0 — reszta celów bez zmian)
    repriceGoals: function() {
        try { const goals = this._goals(); let ch = this.dedupeGoals(goals);   // [55.073] stare duplikaty (np. 9→13 i 9→23) → zostaje większy
            goals.forEach(g => { if (!g || g.units || g.preset === 'custom' || !(g.lT > g.lF) || (g.multiplier && g.multiplier !== 1) || !App.Config.costs[g.preset]) return;
                const f = this._megaF((g.tile && g.tile.id) || '', this.planetOf(g)); if (Math.abs(f - 1) < 0.005) return;
                const x = this.cost(g.preset, g.lF, g.lT), m = Math.round((x.m || 0) * f), c = Math.round((x.c || 0) * f), d = Math.round((x.d || 0) * f);
                if (m !== g.m || c !== g.c || d !== g.d) { g.m = m; g.c = c; g.d = d; ch = true; } });
            if (ch) { App.Storage.set('ogc_goals', goals); try { App.UI.renderStats(); } catch (_) { /* panel */ } }
        } catch (e) { App.Logger.error('GoalPlus.reprice', e); }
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
            const x = P.ipCostLevels(key, start, to) || {}, mf = this._megaF(id, pl); return { m: Math.round((x.m || 0) * mf), c: Math.round((x.c || 0) * mf), d: Math.round((x.d || 0) * mf), building: false, partial: true, bld: bld };
        } catch (e) { return full; }
    },
    // ── 2 + 4. braki według planet i transport ──
    _planetName: function(c) { const r = (App.Storage.get('ogc_planet_resources', {}) || {})[c] || {}; if (r.name) return r.name;
        try { const cc = String(c).replace(/[\[\]m]/g, ''), sp = [...document.querySelectorAll('#planetList .smallplanet')].find(s => { const k = s.querySelector('.planet-koords'); return k && String(k.textContent).replace(/[\[\]\s]/g, '') === cc; });   // [55.100] brak nazwy w zapisie → z listy planet na stronie
            const n = sp && sp.querySelector('.planet-name'); return n ? String(n.textContent).trim() : ''; } catch (_) { return ''; } },
    // [55.018] Stan planety „na teraz”: zapisany odczyt + produkcja od chwili odczytu (do pojemności magazynu). Bez tego Cele pokazywały
    //   „brak” równy produkcji z kilku minut (zapis starszy niż odczyt przy wysyłce).
    _live: function(r) {
        r = r || {}; const out = { m: +r.m || 0, c: +r.c || 0, d: +r.d || 0 }, ts = +r.ts || 0; if (!ts) return out;
        const h = Math.min(24, Math.max(0, (Date.now() - ts) / 3.6e6)), P = { m: +r.prodM || 0, c: +r.prodC || 0, d: +r.prodD || 0 }, cap = r.cap || {};
        ['m', 'c', 'd'].forEach(k => { if (!(P[k] > 0) || !(h > 0)) return; const cp = +cap[k] || Infinity; if (out[k] >= cp) return; out[k] = Math.min(cp, out[k] + P[k] * h); });
        return out;
    },
    summary: function() {
        if (!this._rp || Date.now() - this._rp > 30000) { this._rp = Date.now(); this.repriceGoals(); }   // [55.051]
        const goals = this._goals(), pr0 = App.Storage.get('ogc_planet_resources', {}) || {}, pr = {}, groups = {};
        Object.keys(pr0).forEach(k => { pr[k] = Object.assign({}, pr0[k], this._live(pr0[k])); });
        goals.forEach((g, gi) => { if (!g) return; const p = this.planetOf(g); const k = p || '(konto)'; const G = groups[k] = groups[k] || { p: p, n: 0, need: { m: 0, c: 0, d: 0 } };
            try { if (App.Features.Amort && App.Features.Amort.goalDone(g)) return; } catch (_) { /* brak modelu */ }
            const rm = this.remaining(g); if (rm.building && App.Storage.get('ogc_goal_autoremove', true) !== false) return;   // [v54.911] ostatni poziom w budowie — cel znika (także znaczek)
            if (G.gi == null) G.gi = gi; G.n++; if (rm.building) { G.bld = (G.bld || 0) + 1; return; }   // [v54.910] w budowie — opłacone
            G.need.m += rm.m; G.need.c += rm.c; G.need.d += rm.d; (G.parts = G.parts || []).push({ n: String(g.name || 'cel'), m: rm.m, c: rm.c, d: rm.d }); });   // [55.050] części — rozbicie „ile potrzeba” na cele
        const R = ['m', 'c', 'd'], out = [];
        Object.keys(groups).forEach(k => { const G = groups[k]; if (!G.n) return;
            const have = G.p ? (pr[G.p] || {}) : (() => { const s = App.Storage.get('ogc_empire_split', null) || {}; const a = s.planets || {}, b = s.moons || {}; return { m: (a.m || 0) + (b.m || 0), c: (a.c || 0) + (b.c || 0), d: (a.d || 0) + (b.d || 0) }; })();
            G.have = { m: have.m || 0, c: have.c || 0, d: have.d || 0 }; G.inb = G.p ? this.inbound(G.p) : null;
            G.miss = {}; R.forEach(r => { G.miss[r] = Math.max(0, G.need[r] - G.have[r] - (G.inb ? G.inb[r] : 0)); });
            // [55.020] Do przylotu floty planeta jeszcze produkuje — mała reszta, którą pokryje produkcja do przylotu, nie jest brakiem (bez „Dowieź”).
            if (G.p && G.inb && G.inb.n && G.inb.arr > 0) { const P0 = pr0[G.p] || {}, nowS = Date.now() / 1000 + (App.State.serverUnixOffset || 0), h = Math.max(0, (G.inb.arr - nowS) / 3600), PR = { m: +P0.prodM || 0, c: +P0.prodC || 0, d: +P0.prodD || 0 }, cap = P0.cap || {};
                R.forEach(r => { const room = (+cap[r] || Infinity) - G.have[r]; G.miss[r] = Math.max(0, G.miss[r] - Math.max(0, Math.min(PR[r] * h, room))); }); }   // [55.023] czas serwera, do pojemności magazynu
            R.forEach(r => { if (G.miss[r] < 1) G.miss[r] = 0; });   // [55.074] ułamek surowca (po odliczeniu lotu i produkcji) to nie brak — bez „brak K 0” i bez dowozu „0 × transp.”
            G.byFlight = !!(G.inb && G.inb.n && R.some(r => G.need[r] > G.have[r])); out.push(G); });
        // nadmiar planet = surowce − potrzeby ich własnych celów
        const surplus = {}; Object.keys(pr).forEach(c => { if (/m$/.test(c) && !pr[c]) return; const r = pr[c] || {}, G = groups[c]; surplus[c] = {}; R.forEach(x => { surplus[c][x] = Math.max(0, (r[x] || 0) - (G && G.n ? G.need[x] : 0)); }); });
        const hereXYZ = (document.querySelector('meta[name="ogame-planet-coordinates"]') || {}).content, hereT = (document.querySelector('meta[name="ogame-planet-type"]') || {}).content;
        const here = hereXYZ ? '[' + hereXYZ + ']' + (/moon|3/.test(String(hereT || '')) ? 'm' : '') : '';   // gdzie jesteś teraz
        // [55.072] stan planety, na której jesteś. [55.078] NA ŻYWO z paska surowców gry (resourcesBar) — zapis w ogc_planet_resources bywa starszy (np. księżyc po wejściu),
        //   przez co dawca „nie miał” kryształu, który realnie był. Bez paska (inna strona / test) — zapis jak dotąd.
        const hereLive = (() => { try { const w = (typeof unsafeWindow !== 'undefined' ? unsafeWindow : window), r = w.resourcesBar && w.resourcesBar.resources, f = x => Math.floor(+(r && r[x] && r[x].amount) || 0);
            return r && r.metal && r.crystal && r.deuterium ? { m: f('metal'), c: f('crystal'), d: f('deuterium') } : null; } catch (_) { return null; } })();
        const hereStock = here ? (hereLive || (pr[here] ? { m: +pr[here].m || 0, c: +pr[here].c || 0, d: +pr[here].d || 0 } : null)) : null;
        out.forEach(G => { if (!G.p || !(G.miss.m + G.miss.c + G.miss.d > 0)) return;
            let best = null;
            // [55.072] Dawca = planeta / księżyc, na którym JESTEŚ (Ty wybierasz, skąd wysyłać). Gdy nie ma wolnych surowców — brak dowozu i podpowiedź (nie szukamy
            //   sami innej planety). Automatyczny wybór dawcy tylko wtedy, gdy jesteś na samej planecie celu albo poza planetą (np. strona bez meta planety).
            //   Dawca bierze ZAWSZE pełny stan surowców tej planety (hereStock), także tych zarezerwowanych na jej własne cele — to Ty decydujesz, skąd wysyłać.
            if (here && here !== G.p && hereStock) { const s = hereStock, cov = R.reduce((a, x) => a + Math.min(s[x], G.miss[x]), 0); if (cov > 0) best = { c: here, cov: cov }; else { G.trNone = here; G.trHave = { m: Math.floor(s.m), c: Math.floor(s.c), d: Math.floor(s.d) }; } }   // [55.077] stan dawcy do podpowiedzi
            else Object.keys(surplus).forEach(c => { if (c === G.p) return; const s = surplus[c], cov = R.reduce((a, x) => a + Math.min(s[x], G.miss[x]), 0); if (cov > 0 && (!best || cov > best.cov)) best = { c: c, cov: cov }; });
            if (!best) return; const s = (best.c === here && hereStock) ? hereStock : surplus[best.c], amt = {}, all = {}; R.forEach(x => { amt[x] = Math.floor(Math.min(s[x], G.miss[x]));
                all[x] = Math.floor(Math.min(s[x], G.need[x])); });   // [v54.913] „całość” = cały koszt celów tej planety (bez jej surowców i bez tego, co leci)
            if (!(amt.m + amt.c + amt.d > 0)) return;   // [55.074] nic do wysłania → bez wiersza „Dowieź”
            const sh = this.ship(), cap = this.shipCap(sh[0]), n = a => Math.ceil((a.m + a.c + a.d) / cap);
            G.tr = { from: best.c, amt: amt, ships: n(amt), cap: cap, ship: sh[0], shipName: sh[2], all: all, allShips: n(all) };
            G.trLack = R.filter(x => G.miss[x] - amt[x] >= 1).map(x => ({ m: 'M', c: 'K', d: 'D' })[x] + ' ' + Math.floor(G.miss[x] - amt[x]).toLocaleString('pl-PL')).join(' · ');   // [55.079] czego dawcy zabrakło do pełnego uzupełnienia
            R.forEach(x => { if (!(best.c === here && hereStock)) surplus[best.c][x] -= amt[x]; }); });   // [55.079] dawca „tu, gdzie jesteś” NIE jest pomniejszany między celami — każdy cel liczony od pełnego stanu (klikasz je po kolei, stan i tak się odświeża)
        // [55.258] „Wyślij całość” zawsze pod ręką: także gdy na planecie celu surowców NIE brakuje (albo nic nie da się dowieźć na braki) — cały koszt celów, jakby planeta nie miała nic; dawca = planeta / księżyc, na którym jesteś
        out.forEach(G => { if (!G.p || G.tr || !here || here === G.p || !hereStock || !(G.need.m + G.need.c + G.need.d > 0)) return;
            const all = {}; R.forEach(x => { all[x] = Math.floor(Math.min(hereStock[x], G.need[x])); }); if (!(all.m + all.c + all.d > 0)) return;
            const sh = this.ship(), cap = this.shipCap(sh[0]); G.trAll = { from: here, all: all, allShips: Math.ceil((all.m + all.c + all.d) / cap), ship: sh[0], shipName: sh[2] }; });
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
        const allBtn = (T, p) => '<span class="ogc-gp-fill" data-kind="all" data-to="' + e(p) + '" data-from="' + e(T.from) + '" data-m="' + T.all.m + '" data-c="' + T.all.c + '" data-d="' + T.all.d + '" data-n="' + T.allShips + '" data-ship="' + T.ship + '" title="' + e('Wyślij całość: cały koszt celów tej planety (bez liczenia jej surowców i tego, co leci): ' + ['m', 'c', 'd'].filter(r => T.all[r] > 0).map(r => ({ m: 'M', c: 'K', d: 'D' })[r] + ' ' + f(T.all[r])).join(' · ') + ' — ' + T.allShips + ' × ' + (T.shipName || '')) + '" style="display:inline-block; white-space:nowrap; cursor:pointer; border:1px solid #f2c14e; color:#f2c14e; background:rgba(242,193,78,.1); border-radius:5px; padding:1px 8px; font-weight:600">📦 Wyślij całość</span>';
        const miss = G => { const t = G.miss.m + G.miss.c + G.miss.d; return t > 0 ? '<span style="color:' + (G.inb && G.inb.n ? '#5aa9ff' : '#ff6b7a') + '"><b>' + (G.inb && G.inb.n ? 'Wysłano część, brakuje:' : 'Brakuje:') + '</b> ' + ['m', 'c', 'd'].filter(r => G.miss[r] > 0).map(r => '<span style="white-space:nowrap">' + ({ m: 'Metal', c: 'Kryształ', d: 'Deuter' })[r] + ' <b>' + f(G.miss[r]) + '</b></span>').join(' &nbsp;·&nbsp; ') + '</span>' : (G.byFlight ? '<span style="color:#7fb4ff">surowce w drodze ✈</span>' : G.bld && G.bld === G.n ? '<span style="color:#f2c14e">🏗️ w budowie</span>' : '<span style="color:#63e0a1">surowce są ✔</span>' + (G.bld ? ' <span style="color:#f2c14e">· 🏗️ ' + G.bld + '</span>' : '')); };
        return '<div class="ogc-gp-sum" style="margin:4px 0 8px"><div style="margin-bottom:5px; display:flex; flex-wrap:wrap; align-items:center; gap:5px 8px">' + this.shipPickerHtml() + this.totalsHtml(S) + '</div>' + S.map(G => {
            const nm = G.p ? (this._planetName(G.p) || '') : 'Konto', sel = !!(G.p && this._selP() === G.p.replace(/m$/, ''));   // [55.098] sel = ramka wybranego celu
            const NMR = { m: 'Metal', c: 'Kryształ', d: 'Deuter' }, plx = c => { const n = this._planetName(c); return '<b style="color:#ff9f5a">' + (n ? e(n) + '</b> <span style="color:#8fa3b8">' + e(c) + '</span>' : e(c) + '</b>'); };   // nazwa + współrzędne bez dublowania
            const ok = !(G.miss.m + G.miss.c + G.miss.d > 0) && !G.byFlight, act = G.tr ? 'fill' : (ok && G.gi != null ? 'go' : '');   // [v54.901] klik w wiersz: surowce są → cel; brak + dowóz → wypełnij wysyłkę
            let h = '<div class="ogc-gp-card' + (sel ? ' ogc-gp-hl' : '') + '" data-p="' + e((G.p || '').replace(/m$/, '')) + '" style="border:1px solid rgba(70,210,235,.22); border-radius:7px; margin-bottom:8px; overflow:hidden"><div class="ogc-gp-row' + (act ? ' act' : '') + '" data-act="' + act + '" data-gi="' + (G.gi != null ? G.gi : '') + '"' + (G.tr ? ' data-to="' + e(G.p) + '" data-from="' + e(G.tr.from) + '" data-m="' + G.tr.amt.m + '" data-c="' + G.tr.amt.c + '" data-d="' + G.tr.amt.d + '" data-n="' + G.tr.ships + '" data-ship="' + G.tr.ship + '"' : '')
                + ' title="' + (act === 'go' ? 'Surowce są — klik: przejdź do budynku / badania na planecie' : act === 'fill' ? 'Klik: wypełnij wysyłkę brakujących surowców' : '') + '" style="display:flex; flex-direction:column; gap:4px; padding:7px 9px; background:#0b1524; font-size:11px; cursor:pointer">'
                + '<div style="display:flex; align-items:baseline; flex-wrap:wrap; gap:2px 8px"><span style="font-size:13px; font-weight:800; color:#eaf3ff">🪐 ' + e(nm || (G.p ? G.p : 'Badania')) + '</span>' + (G.p && nm ? '<span style="color:#8fa3b8; font-weight:600">' + e(G.p) + '</span>' : '') + (G.p ? '' : '<span style="color:#8fa3b8">(badania — cała Imperium)</span>') + '<span style="margin-left:auto; padding:0 7px; border-radius:9px; background:rgba(255,159,90,.14); color:#ff9f5a; font-weight:700; white-space:nowrap">🎯 ' + G.n + ' ' + (G.n === 1 ? 'cel' : G.n < 5 ? 'cele' : 'celów') + '</span></div>'
                + '<div style="line-height:1.55">' + miss(G) + '</div>' + (act === 'go' || (G.trAll && !G.tr) ? '<div style="text-align:right; display:flex; flex-wrap:wrap; justify-content:flex-end; gap:5px">' + (act === 'go' ? '<span class="ogc-gp-go" data-gi="' + G.gi + '" title="Przejdź do budynku / badania na planecie" style="display:inline-block; cursor:pointer; border:1px solid #63e0a1; color:#63e0a1; background:rgba(99,224,161,.1); border-radius:5px; padding:1px 8px; font-weight:600">→ Przejdź do budowy</span>' : '') + (G.trAll && !G.tr ? allBtn(G.trAll, G.p) : '') + '</div>' : '') + '</div>';
            if (G.inb && G.inb.n) h += '<div style="padding:4px 8px; font-size:10px; color:#7fb4ff; background:rgba(127,180,255,.06); border-top:1px dashed rgba(127,180,255,.3)">✈ w drodze: <b>' + ['m', 'c', 'd'].filter(r => G.inb[r] > 0).map(r => ({ m: 'M', c: 'K', d: 'D' })[r] + ' ' + f(G.inb[r])).join(' · ') + '</b>'
                + (G.inb.arr ? ' · przylot ' + new Date(G.inb.arr * 1000).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }) : '') + (G.inb.pending ? ' <span class="ogc-gp-unsent" data-to="' + e(G.p) + '" title="Usuń zapis „wysłane przed chwilą” (np. flota zawrócona)" style="cursor:pointer;color:#ff6b7a;font-weight:700;margin-left:4px">✕</span>' : '') + (G.inb.pending ? ' · <span style="color:#8298af">wysłane przed chwilą</span>' : '') + '</div>';
            if (!G.tr && G.trNone) h += '<div style="padding:4px 8px; font-size:10px; color:#8298af; border-top:1px dashed rgba(255,159,90,.25)" title="Dowóz bierze surowce z planety, na której jesteś. Przejdź na planetę z surowcami, żeby zobaczyć „Wyślij braki”.">🚚 Na <b>' + e(this._planetName(G.trNone) || G.trNone) + ' ' + e(G.trNone) + '</b> (gdzie jesteś) nie ma tego, czego brakuje (' + ['m', 'c', 'd'].filter(r => G.miss[r] > 0).map(r => ({ m: 'M', c: 'K', d: 'D' })[r] + ' ' + f(G.miss[r])).join(' · ') + ') — ma: ' + ['m', 'c', 'd'].map(r => ({ m: 'M', c: 'K', d: 'D' })[r] + ' ' + f((G.trHave || {})[r] || 0)).join(' · ') + '. Stan księżyca / planety odświeża się po wejściu na nią.</div>';
            if (G.tr) { const da = ' data-to="' + e(G.p) + '" data-from="' + e(G.tr.from) + '" data-m="' + G.tr.amt.m + '" data-c="' + G.tr.amt.c + '" data-d="' + G.tr.amt.d + '" data-n="' + G.tr.ships + '" data-ship="' + G.tr.ship + '"';   // [v54.902] cały pasek klikalny, przycisk w prawym dolnym rogu
                h += '<div class="ogc-gp-fill ogc-gp-tr"' + da + ' style="display:flex; flex-wrap:wrap; align-items:flex-end; gap:4px 8px; padding:5px 8px; font-size:10px; color:#dce9f6; background:rgba(255,159,90,.06); border-top:1px dashed rgba(255,159,90,.35)">'
                + '<span style="flex:1 1 100%; min-width:0; line-height:1.6">🚚 <b>Dowóz</b> z ' + plx(G.tr.from) + ' <b>→</b> ' + plx(G.p) + '<br><span style="color:#dce9f6">' + ['m', 'c', 'd'].filter(r => G.tr.amt[r] > 0).map(r => '<span style="white-space:nowrap">' + NMR[r] + ' <b style="color:#ff9f5a">' + f(G.tr.amt[r]) + '</b></span>').join(' &nbsp;·&nbsp; ') + '</span><br><span style="color:#8fa3b8">' + G.tr.ships + ' × ' + (G.tr.shipName || 'Duży transp.') + '</span>' + (G.trLack ? '<br><b style="color:#ff6b7a">⚠ Dawcy brakuje: ' + G.trLack + '</b>' : '') + '</span>'
                + '<span style="margin-left:auto; flex:0 0 auto; display:inline-flex; gap:5px; flex-wrap:wrap; justify-content:flex-end">'
                + '<span class="ogc-gp-fill"' + da + ' title="Wyślij braki: tyle, ile brakuje na planecie celu (licząc jej surowce i to, co już leci) — ' + G.tr.ships + ' × ' + e(G.tr.shipName || '') + '" style="white-space:nowrap; border:1px solid #ff9f5a; color:#ff9f5a; background:rgba(255,159,90,.12); border-radius:5px; padding:1px 8px; font-weight:600">📦 Wyślij braki</span>'
                + ('<span class="ogc-gp-fill" data-kind="all" data-to="' + e(G.p) + '" data-from="' + e(G.tr.from) + '" data-m="' + G.tr.all.m + '" data-c="' + G.tr.all.c + '" data-d="' + G.tr.all.d + '" data-n="' + G.tr.allShips + '" data-ship="' + G.tr.ship + '" title="' + e('Wyślij całość: cały koszt celów tej planety (bez liczenia jej surowców i tego, co leci): ' + ['m', 'c', 'd'].filter(r => G.tr.all[r] > 0).map(r => ({ m: 'M', c: 'K', d: 'D' })[r] + ' ' + f(G.tr.all[r])).join(' · ') + ' — ' + G.tr.allShips + ' × ' + (G.tr.shipName || '')) + '" style="white-space:nowrap; border:1px solid #f2c14e; color:#f2c14e; background:rgba(242,193,78,.1); border-radius:5px; padding:1px 8px; font-weight:600">📦 Wyślij całość</span>')
                + '</span></div>';
                // [55.050] skąd wzięła się kwota: potrzeba (suma celów planety) − masz − w drodze = brakuje; każdy cel osobno
                h += '<div style="padding:3px 8px 5px; font-size:9.5px; color:#8fa3b8; background:rgba(255,159,90,.03); line-height:1.5">Potrzeba <b>' + ['m', 'c', 'd'].filter(r => G.need[r] > 0).map(r => ({ m: 'M', c: 'K', d: 'D' })[r] + ' ' + f(G.need[r])).join(' · ') + '</b> (' + (G.parts || []).filter(x => x.m + x.c + x.d > 0).map(x => e(x.n.replace(/\s*\[[^\]]*\]\s*$/, '')) + ' ' + f(x.m + x.c + x.d)).join(' + ') + ') − masz <b>' + ['m', 'c', 'd'].map(r => ({ m: 'M', c: 'K', d: 'D' })[r] + ' ' + f(G.have[r])).join(' · ') + '</b>' + (G.inb && G.inb.n ? ' − w drodze <b>' + ['m', 'c', 'd'].map(r => ({ m: 'M', c: 'K', d: 'D' })[r] + ' ' + f(G.inb[r])).join(' · ') + '</b>' : '') + '</div>'; }
            return h + '</div>'; }).join('') + '</div>';
    },
    // Po każdym przerysowaniu Celów (przed odpięciem sekcji): podsumowanie nad listą.
    // [v54.905] Znaczki przy planetach (lista gry / OGLight i lista MT): 🎯 N = cele „to do” tej planety (zielony — surowce są,
    //   pomarańczowy — brak, niebieski — wysłane tylko częściowo, zielony — wszystko wysłane / jest). Tylko informacja (dymek).
    planetBadges: function() {
        const out = {}, goals = this._goals(), f = this._fmt.bind(this), hm = t => new Date(t * 1000).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
        let S = []; try { S = this.summary(); } catch (_) { S = []; }
        S.forEach(G => { if (!G.p) return; const names = goals.filter(g => g && this.planetOf(g) === G.p && !(App.Features.Amort && App.Features.Amort.goalDone(g))).map(g => '• ' + String(g.name || 'cel'));
            const miss = G.miss.m + G.miss.c + G.miss.d > 0, allB = G.bld && G.bld === G.n, part = miss && !!(G.inb && G.inb.n), col = part ? '#5aa9ff' : miss ? '#ff9f5a' : G.byFlight ? '#63e0a1' : allB ? '#f2c14e' : '#63e0a1';
            out[G.p] = { goal: '<span class="ogc-gpb" data-p="' + this._esc(G.p.replace(/m$/, '')) + '" style="color:' + col + '" title="' + this._esc('Cele (' + G.n + '): ' + (miss ? (part ? 'część surowców wysłana, ale nie całość — brakuje jeszcze' : 'brakuje surowców') + (G.byFlight && !part ? ' (część w drodze)' : '') : G.byFlight ? 'surowce w drodze' : allB ? 'w budowie' : 'surowce są' + (G.bld ? ', w budowie: ' + G.bld : '')) + '\n' + names.join('\n') + '\n\nKlik: przejdź do tego celu na liście Cele') + '">🎯' + G.n + '</span>' }; });
        // [v54.983] ✈ przy planetach usunięty (decyzja użytkownika) — „w drodze” widać w podsumowaniu Celów
        return out;
    },
    // [55.098] Wybrany cel ↔ planeta: klik w wiersz celu zaznacza planetę na liście, klik w 🎯 przy planecie przewija do celu i daje mu ramkę.
    _selP: function() { try { return App.Storage.get('ogc_gp_sel', '') || ''; } catch (_) { return ''; } },
    selectP: function(p, scroll) {
        try { p = String(p || '').replace(/m$/, ''); App.Storage.set('ogc_gp_sel', p);
            document.querySelectorAll('.ogc-gp-card').forEach(c => c.classList.toggle('ogc-gp-hl', !!p && c.dataset.p === p));
            this.decoratePlanetList(); try { if (App.PlanetPanel && App.PlanetPanel.apply) App.PlanetPanel.apply(); } catch (_) { /* panel jeszcze nie gotowy */ }
            if (scroll === 'planet') { const sp = [...document.querySelectorAll('#planetList .smallplanet')].find(s => s.classList.contains('ogc-gp-sel')); if (sp && sp.scrollIntoView) sp.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
            if (scroll === 'cardsoft') { const c = [...document.querySelectorAll('.ogc-gp-card')].find(x => x.dataset.p === p && x.offsetParent !== null); if (c) c.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
            if (scroll === 'card') { const find = () => [...document.querySelectorAll('.ogc-gp-card')].find(c => c.dataset.p === p && c.offsetParent !== null);
                let c = find(); if (!c) { try { if (App.Dash && App.Dash.go) App.Dash.go('cele'); } catch (_) { /* zakładka Rozwój → Cele + panel */ }   // [55.102] panel / zakładka / sekcja Cele otwierane jak z kafelka Pulpitu
                    [350, 900, 1700].forEach(ms => setTimeout(() => { const c2 = find(); if (c2) { document.querySelectorAll('.ogc-gp-card').forEach(x => x.classList.toggle('ogc-gp-hl', x.dataset.p === p)); c2.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }, ms)); }
                else c.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
        } catch (e) { App.Logger.error('GoalPlus.selectP', e); } },
    // [55.153] Czy lista planet jest/będzie z OGLight — znaczki celów stoją od razu w docelowym miejscu (wcześniej: najpierw przy planecie, po wstawieniu listy przez OGL skok za prawą krawędź).
    //   Pamiętamy, że OGL tu był; jeśli przez 8 s się nie pojawi (usunięty) — zapominamy.
    _oglList: function() {
        const h = App.Utils.hasOGL(); let seen = false; try { seen = localStorage.getItem('ogc_ogl_seen') === '1'; } catch (_) { /* brak pamięci */ }
        const late = (window.performance && performance.now() > 8000);
        if (h !== seen && (h || late)) { try { localStorage.setItem('ogc_ogl_seen', h ? '1' : '0'); } catch (_) { /* brak pamięci */ } seen = h; }
        return h || seen;
    },
    decoratePlanetList: function() {
        try {
            const B = this.planetBadges();
            if (!document.getElementById('ogc-gpb-css')) { const st = document.createElement('style'); st.id = 'ogc-gpb-css';
                st.textContent = '.ogc-gpb{font:800 15px/1 Arial,sans-serif;cursor:pointer;padding:3px 7px;border-radius:9px;background:rgba(13,21,32,.92);border:1px solid currentColor;text-shadow:0 0 2px #000;transition:transform .12s}.ogc-gpb:hover{transform:scale(1.12)}#planetList .smallplanet{position:relative}#planetList .ogc-gpb-box{position:absolute;left:1px;bottom:1px;z-index:5;display:flex;gap:2px;pointer-events:auto}#planetList.ogc-gpb-ogl .ogc-gpb-box{left:100%;bottom:3px;margin-left:4px;white-space:nowrap}#planetList .smallplanet.ogc-gp-sel{outline:2px solid #ffd24a;outline-offset:-2px;border-radius:8px;box-shadow:0 0 10px rgba(255,210,74,.55)}.ogc-gp-card.ogc-gp-hl{border:2px solid #ffd24a !important;box-shadow:0 0 12px rgba(255,210,74,.45)}.ogc-gp-row:hover{background:#10203a !important}';
                document.head.appendChild(st); }
            const pl = document.getElementById('planetList');   // [v54.906] OGLight przerobił listę → znaczki obok księżyca, za prawą krawędzią (jak wskaźniki OGL)
            if (pl) pl.classList.toggle('ogc-gpb-ogl', this._oglList());
            document.querySelectorAll('#planetList .smallplanet').forEach(sp => {
                const ko = sp.querySelector('.planet-koords'), co = ko ? (String(ko.textContent).match(/\d+:\d+:\d+/) || [''])[0] : ''; let box = sp.querySelector('.ogc-gpb-box');
                const b = co && B['[' + co + ']'], h = b ? (b.goal || '') : '';
                sp.classList.toggle('ogc-gp-sel', !!h && '[' + co + ']' === this._selP());   // [55.098] zaznaczona planeta wybranego celu (tylko taka, która ma cele)
                if (!h) { if (box) box.remove(); return; } if (!box) { box = document.createElement('span'); box.className = 'ogc-gpb-box'; sp.appendChild(box); } if (box.innerHTML !== h) box.innerHTML = h; });
            return B;
        } catch (e) { App.Logger.error('GoalPlus.planetBadges', e); return {}; }
    },
    decorateGoals: function(sc) {
        try { const hd = sc.querySelector('.ogc-section-header[data-section="cele"]'), body = hd && hd.nextElementSibling; if (!body) return;
            const h = this.summaryHtml();
            if (h) body.insertAdjacentHTML('afterbegin', h); } catch (e) { App.Logger.error('GoalPlus.goals', e); }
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
        const mis = o.mission === 4 ? 4 : o.mission === 15 ? 15 : 3;   // [55.032] 3 = transport, 4 = stacjonuj, [55.043] 15 = ekspedycja; all = cała zawartość planety (jak „collect” w OGLight)
        App.Storage.set(this.FILL_KEY, { exp: !!o.exp, escort: o.escort == null ? 'auto' : o.escort, ts: Date.now(), to: o.to, m: o.all ? 1e15 : o.m, c: o.all ? 1e15 : o.c, d: o.all ? 1e15 : o.d, n: o.n, ship: o.ship || this.ship()[0], all: !!o.all, allShips: !!o.allShips, mission: mis });   // [55.042] allShips = ratowanie floty: wszystkie statki z planety
        const base = location.origin + location.pathname.replace(/index\.php.*/, '');
        location.href = base + 'index.php?page=ingame&component=fleetdispatch' + (cp ? '&cp=' + cp : '') + '&galaxy=' + m[1] + '&system=' + m[2] + '&position=' + m[3] + '&type=' + (/m$/.test(o.to) ? 3 : 1) + '&mission=' + mis;   // [55.023] cel na księżycu → type=3
    },
    // [55.032] Zbieranie ze wszystkich planet (jak „collect” w OGLight): kolejno każda planeta → cel; statki dobrane pod zawartość planety, ładunek „maks”, misja transport / stacjonuj.
    //   Wysyłasz sam (Dalej / Wyślij); po udanej wysyłce skrypt przechodzi do następnej planety. Pasek na górze: Pomiń ▶ / ✕ Przerwij.
    CHAIN_KEY: 'ogc_gp_chain',
    DONE_KEY: 'ogc_col_done',
    // [55.281] kolejność jak na liście planet w grze (od pierwszej)
    _ord: function(keys) { const dom = [...document.querySelectorAll('#planetList .smallplanet')].map(e => { const m = /(\d+:\d+:\d+)/.exec((e.querySelector('.planet-koords') || {}).textContent || ''); return m ? '[' + m[1] + ']' : ''; }), ix = k => { const i = dom.indexOf(k); return i < 0 ? 1e6 : i; }; return keys.map((k, j) => [k, j]).sort((a, b) => ix(a[0]) - ix(b[0]) || a[1] - b[1]).map(x => x[0]); },
    startCollect: function(to, mission, ship, only, fresh) {   // [55.281] zawsze od pierwszej planety z listy (poza celem) — bez pamięci poprzedniego przebiegu
        fresh = true;   // [55.139] only = lista planet źródłowych (zaznaczone na mapie); brak = wszystkie
        const ids = App.Storage.get('ogc_planet_ids', {}) || {}, t = String(to).replace(/m$/, ''); let q = this._ord(Object.keys(ids).filter(k => !/m$/.test(k) && (/m$/.test(to) || k !== t) && (!only || only.indexOf(k) >= 0))).map(k => ({ k: k })); if (!q.length) return;
        // [55.207] pamięć zbierania: planety, z których już wysłano na ten cel (do 3 h temu), są pomijane — po przerwaniu (brak slotów, odświeżenie) „Zbierz” nie zaczyna od pierwszej planety. „↺ Od nowa” na pasku zaczyna wszystko.
        let resumed = 0; const D = App.Storage.get(this.DONE_KEY, null);
        if (!fresh && D && D.to === to && Date.now() - (D.ts || 0) < 3 * 3600000 && Array.isArray(D.done) && D.done.length) { const rest = q.filter(x => D.done.indexOf(x.k) < 0); if (rest.length && rest.length < q.length) { resumed = q.length - rest.length; q = rest; } else if (!rest.length) App.Storage.set(this.DONE_KEY, null); }
        else App.Storage.set(this.DONE_KEY, null);
        if (resumed) this._note('🧲 Kontynuuję zbieranie: pominięto ' + resumed + ' planet(y), z których już wysłano. Przycisk „↺ Od nowa” na pasku zaczyna od pierwszej.');
        App.Storage.set(this.CHAIN_KEY, { ts: Date.now(), to: to, mission: mission === 4 ? 4 : 3, ship: ship || this.ship()[0], q: q, i: 0, pend: false, resumed: resumed, only: only || null }); this.chainStep();
    },
    // [55.207] ręczne przejście na inną planetę (skrót „następna planeta”, klik w panelu) w trakcie zbierania: kolejka nie ginie — na bieżącej planecie statki i ładunek są dobierane od razu, a postęp ustawia się na niej
    chainFollow: function() {
        const C = App.Storage.get(this.CHAIN_KEY, null); if (!C || C.exp || C.pend || !/component=fleetdispatch/i.test(location.href) || App.Storage.get(this.FILL_KEY, null)) return;
        const meta = n => (document.querySelector('meta[name="' + n + '"]') || {}).content || '', m = /(\d+):(\d+):(\d+)/.exec(meta('ogame-planet-coordinates')); if (!m || meta('ogame-planet-type') === 'moon') return;
        const key = '[' + m[1] + ':' + m[2] + ':' + m[3] + ']';
        if ((C.sks || []).indexOf(key) >= 0 || C.q.some(x => x.k === key && x.sk)) return;   // [55.217] planeta pominięta w tym cyklu — nic na niej nie wypełniam
        if (key === C.to) return;   // [55.211] planeta będąca celem — nie ma po co z niej zbierać
        { const q = new URLSearchParams(location.search), g = q.get('galaxy'); if (g && ('[' + g + ':' + q.get('system') + ':' + q.get('position') + ']' + (q.get('type') === '3' ? 'm' : '')) !== C.to) return; }   // [55.214] strona floty z innym celem (np. atak z galaktyki) to ręczna wysyłka — nie nadpisuj jej celem zbierania
        // [55.214] postęp kolejki (C.i) zostaje na swoim kroku — planeta wybrana ręcznie jest tylko wypełniana, a po wysyłce zapisywana jako zebrana (chainAdvance); pominięte wcześniej planety nie giną
        if (!/[?&]galaxy=/.test(location.search)) { this.startFill({ from: key, to: C.to, mission: C.mission === 4 ? 4 : 3, all: true, ship: C.ship || this.ship()[0] }); return; }   // [55.213] po ręcznej zmianie planety strona floty ma za cel własną planetę i brak misji (ładowanie samych statków nie ustawia celu) — wczytaj ją z celem i misją w adresie, jak zwykły krok kolejki
        App.Storage.set(this.FILL_KEY, { exp: false, escort: 'auto', ts: Date.now(), to: C.to, m: 1e15, c: 1e15, d: 1e15, n: undefined, ship: C.ship || this.ship()[0], all: true, allShips: false, mission: C.mission === 4 ? 4 : 3 });
    },
    // [55.043] 🚀 Ekspedycje z wybranych planet (algorytm jak „L/S/F” w OGLight): z każdej planety 1 ekspedycja na pozycję 16 własnego układu, skład liczony z top1 / klasy / ładowności
    EXP_PL_KEY: 'ogc_exp_planets', EXP_SHIP_KEY: 'ogc_exp_ship', EXP_ESC_KEY: 'ogc_exp_escort',
    // dopalacze „surowce z ekspedycji” (przedmioty z paska #buffBar, UUID → bonus; tabela jak w OGLight), zapamiętywane przy każdej stronie
    EXP_ITEMS: {"83e5d5b5e3e6ba16eb73edd6731a25ed1feff8a1":0.1,"f2f1bf68ded681adf6b45b24a8084b3861a5ce94":0.15,"d831a85f8f53defc3e51b7551401b21fb98c28ad":0.2,"fd38bf4fa0e07377c2a18556424eee14a6700654":0.25,"7e05baae79bde905f5b2c89bb881d7ff04e8fa73":0.3,"23c859c9f8b4ea7c562719ac829bfc9799250b33":0.35,"a5ab323cadd8c172957451f8ddd9950f1c101966":0.4,"78c03b86bd4a77a1fd61c0541438f1d65f53f834":0.3,"6c482898a61fa9ad20e9ce330975f07aa1f76520":0.15,"335efdb763687e956dfe6a330ceddd32f174d753":0.2,"75154767d49fc6867c9d7465a095371993377c88":0.25,"b9d9a0d57544363a4ac5531fa01f4b0b17256e24":0.3,"edd5cb7bfed46a64d4351fa6f4ef2076dc305e10":0.35,"505fa6275e34b816d5059e26632dcaa8c18bde9a":0.4,"586b20cfd60ef85c6670b62435ca2f44f1071bd8":0.1,"e4b33192361f45f4c61691844d0e8ec95fa5a231":0.15,"03ece11ef535f5ef49b203ff50a0466fda5a76e2":0.2,"0049d2538081bea1dc5264a2899a194fe79107f1":0.25,"5e42748915b5cab0ca7fd8e58e842ae9abb12745":0.3,"2466f93d624ef96ffcc9e36f8c953699f525a5eb":0.35,"3876b353a7f99b28520a82df01cd86c31b4cbfe0":0.4,"be998009fff22d7eea987cf974a25cacc06d330c":0.1,"93eab867affae30157fc660899d9eac7d3b4f971":0.15,"01c49a959ed989bd1b86abf0526f91ac0b716bfe":0.2,"4cfd5bef27f891a1608b0d1e595cf8bf8cb144c0":0.25,"9c069cb845b9225f9bb191f15d4f6abb0e7e144e":0.3,"1b709fc34003e171528ec345430cbb2e3aa090e5":0.35,"b0f6477d68c9683170cb8d32be2df1177669c5a0":0.4},
    expItemBoost: function() {
        try { const b = document.querySelector('#buffBar'); if (b) { let v = 1; b.querySelectorAll('[data-uuid]').forEach(e => { const x = this.EXP_ITEMS[e.getAttribute('data-uuid')]; if (x) v += x; }); App.Storage.set('ogc_exp_item', { v: v, ts: Date.now() }); return v; } } catch (_) { /* brak paska */ }
        const c = App.Storage.get('ogc_exp_item', null); return c && c.v > 0 && Date.now() - c.ts < 6 * 3600000 ? c.v : 1;
    },
    expTop: function() { return App.Storage.get('ogc_topscore', null); },
    expTopFetch: async function() {   // top1 punktów z publicznego API serwera (OGLight: /api/serverData.xml → topScore), odświeżane co 1 h
        const c = this.expTop(); if (c && Date.now() - c.ts < 3600000) return c.v;
        try { const r = await fetch(location.origin + '/api/serverData.xml', { credentials: 'omit' }), t = await r.text(), m = /<topScore>\s*(\d+(?:[.,]\d+)?)\s*<\/topScore>/i.exec(t); if (m && parseFloat(m[1].replace(',', '.')) > 0) { const v = Math.floor(parseFloat(m[1].replace(',', '.'))); App.Storage.set('ogc_topscore', { v: v, ts: Date.now() }); return v; } } catch (_) { /* spróbuj z OGLight */ }   // [55.104] serwery zwracają topScore z ułamkiem (3291000950522.1) — wcześniej wynik 0 → skład liczony jak dla malutkiego serwera (37 DT zamiast 4214)
        try { const W = (typeof unsafeWindow !== 'undefined' ? unsafeWindow : window), v = W.ogl && W.ogl.db && W.ogl.db.serverData && +W.ogl.db.serverData.topScore; if (v > 0) return Math.floor(v); } catch (_) { /* brak OGLight */ }
        return c ? c.v : 0;
    },
    // czysta kalkulacja: maks. znalezisko i liczba statków (testowalne). Tabela progów jak w OGLight calcExpeditionMax.
    expPlan: function(o) {
        const T = [[1e4, 10, 4e4], [1e5, 125, 5e5], [1e6, 300, 1.2e6], [5e6, 450, 1.8e6], [2.5e7, 600, 2.4e6], [5e7, 750, 3e6], [7.5e7, 900, 3.6e6], [1e8, 1050, 4.2e6], [Infinity, 1250, 5e6]];
        const top = Math.max(0, +o.top || 0), row = T.find(r => top <= r[0]) || T[T.length - 1], eco = Math.max(1, +o.eco || 1);
        const max = Math.round(row[2] * (o.explorer ? 3 : 2) * eco * (1 + (+o.lfClass || 0) / 100) * (1 + (+o.lfExp || 0) / 100) * (+o.item || 1));
        const F = { 202: 1, 203: 3, 219: 5.75 }[o.ship] || 1, cap = Math.max(1, +o.cap || 1);
        return { max: max, base: row[1], n: Math.max(Math.ceil(row[1] / F), Math.ceil(max / cap)) };
    },
    // bonusy form życia do ekspedycji: gotowe sumy z gry (speciesBonuses): klasa Odkrywcy (603) i „zwiększenie wyniku ekspedycji” — w %
    expLfFetch: async function() {
        const c = App.Storage.get('ogc_exp_lf', null); if (c && Date.now() - c.ts < 600000) return c;
        try { const r = await fetch(location.origin + location.pathname.replace(/index\.php.*/, '') + 'index.php?page=componentOnly&component=externaldataexport&action=speciesBonuses&asJson=1', { credentials: 'same-origin', headers: { 'X-Requested-With': 'XMLHttpRequest' } }), j = await r.json(), d = j && j.data;
            const cl = d && d.characterclasses && d.characterclasses['603'] && d.characterclasses['603'].totalBonus && d.characterclasses['603'].totalBonus.characterClass, ex = d && d.expedition && d.expedition.ResultBooster && d.expedition.ResultBooster.totalBonus && d.expedition.ResultBooster.totalBonus.ResultBooster;
            if (cl != null || ex != null) { const o = { c: (+cl || 0) * 100, e: (+ex || 0) * 100, ts: Date.now() }; App.Storage.set('ogc_exp_lf', o); return o; } } catch (_) { /* zapas: dane z Bonusów FŻ / OGLight */ }
        const t = App.Storage.get('ogc_amort_lft', null); if (t && ((t.totals && t.totals.er != null) || (t.cls && t.cls.discoverer != null))) return { c: +(t.cls && t.cls.discoverer) || 0, e: +(t.totals && t.totals.er) || 0, ts: 0 };
        return c || null;
    },
    startExpeditions: async function(keys, ship, escort, per) {
        per = Math.max(1, Math.min(3, per | 0 || 1));   // [55.092] po 1 / 2 / 3 ekspedycje z planety (kolejne z tej samej planety biorą statki, które na niej zostały)
        const ids = App.Storage.get('ogc_planet_ids', {}) || {}, q0 = this._ord((keys || []).filter(k => ids[k] && !/m$/.test(k))), q = []; q0.forEach(k => { for (let r = 0; r < per; r++) q.push({ k: k }); }); if (!q.length) return;
        await this.expTopFetch(); await this.expLfFetch();
        let cap = 0; try { const SL = App.Dash && App.Dash.slots && App.Dash.slots(); if (SL && SL.e) cap = Math.max(0, (+SL.e[1] || 0) - (+SL.e[0] || 0)); } catch (_) { cap = 0; }   // [55.207] wolne sloty ekspedycji: tyle da się wysłać (licznik na pasku to „wysłane / min(planety, wolne sloty)”, nie „planeta w kolejce / wszystkie planety”)
        App.Storage.set(this.CHAIN_KEY, { ts: Date.now(), exp: true, per: per, mission: 15, to: '', ship: ship || 203, escort: escort == null ? 'auto' : escort, q: q, i: 0, pend: false, cap: cap, n: 0 }); this.chainStep();
    },
    fillExpedition: function(f, fd) {
        const ship = +f.ship || 203, sel = id => ((fd.shipsToSend || []).find(s => String(s.id) === String(id)) || {}).number || 0, onP = id => ((fd.shipsOnPlanet || []).find(s => String(s.id) === String(id)) || {}).number || 0;
        if (fd.maxExpeditionCount > 0 && fd.expeditionCount >= fd.maxExpeditionCount) { App.Storage.set(this.FILL_KEY, null); this.chainStop(); this._note('🚀 Brak wolnych slotów ekspedycji (' + fd.expeditionCount + '/' + fd.maxExpeditionCount + ') — kolejka przerwana.'); return; }
        const sd = fd.fleetHelper && fd.fleetHelper.shipsData && fd.fleetHelper.shipsData[ship], cap = sd ? (sd.cargoCapacity || sd.baseCargoCapacity || 0) : 0, top = this.expTop();
        const cls = document.querySelector('#characterclass .sprite, #characterclass [class*="explorer"]'), eco = parseInt(((document.querySelector('meta[name="ogame-universe-speed"]') || {}).content) || '1', 10) || 1;
        let lfC = 0, lfE = 0; { const lf = App.Storage.get('ogc_exp_lf', null) || (() => { const t = App.Storage.get('ogc_amort_lft', null); return t ? { c: +(t.cls && t.cls.discoverer) || 0, e: +(t.totals && t.totals.er) || 0 } : null; })(); if (lf) { lfC = +lf.c || 0; lfE = +lf.e || 0; } }
        const explorer = !!(cls && /explorer/i.test(cls.className + ' ' + (cls.parentElement ? cls.parentElement.className : ''))), pl = this.expPlan({ top: top ? top.v : 0, eco: eco, explorer: explorer, lfClass: explorer ? lfC : 0, lfExp: lfE, item: this.expItemBoost(), ship: ship, cap: cap });
        if (!(top && top.v > 0)) { App.Storage.set(this.FILL_KEY, null); this.chainStop(); this._note('🚀 Nie znam punktów top1 serwera — skład ekspedycji byłby błędny, więc nic nie wypełniam. Odśwież stronę i spróbuj jeszcze raz.'); return; }   // [55.104] zamiast liczyć dla top1 = 0
        if (!(onP(ship) > 0) || !cap) { App.Storage.set(this.FILL_KEY, null); if (App.Storage.get(this.CHAIN_KEY, null)) setTimeout(() => this.chainAdvance(), 1200); return; }   // brak statku na tej planecie → następna
        const filler = (f.escort === 'none' || String(f.escort) === '219') ? 0 : (f.escort && f.escort !== 'auto') ? (onP(+f.escort) > 0 && +f.escort !== ship ? +f.escort : 0) : [218, 213, 211, 215, 207, 206, 205, 204].filter(x => [204, 205, 206, 207, 215].includes(x)).find(x => x !== ship && onP(x) > 0) || 0;   // eskorta: auto = jak OGLight, „none” = bez, albo konkretny statek
        const want = {}; want[ship] = Math.min(pl.n, onP(ship)); if (filler) want[filler] = 1; if (onP(210) > 0) want[210] = 1; if (ship !== 219 && onP(219) > 0) want[219] = 1;   // Pionier zawsze w składzie podstawowym (zbiera pole zniszczeń); „bez statku bojowego” go nie wyłącza
        Object.keys(want).forEach(id => { if (sel(id) < want[id]) { try { fd.selectShip(+id, want[id]); } catch (_) { /* OGLight */ } if (sel(id) < want[id]) { const inp = document.querySelector('li[data-technology="' + id + '"] input'); if (inp) this._setVal(inp, want[id]); } } });
        if (!Object.keys(want).every(id => sel(id) >= want[id]) && (f.tries = (f.tries || 0) + 1) < 80) { App.Storage.set(this.FILL_KEY, f); return; }
        App.Storage.set(this.FILL_KEY, null);
        try { fd.selectMission(15); fd.expeditionTime = 1; if (typeof fd.updateExpeditionTime === 'function') fd.updateExpeditionTime(); if (typeof fd.refresh === 'function') fd.refresh(); } catch (_) { /* misję i czas ustawisz ręcznie */ }
    },
    // [55.044] czy z tej planety już leci ekspedycja (lot w tamtą stronę, stacjonowanie albo powrót) — wtedy w kolejce pomijamy planetę
    expBusy: function(k) {
        const sent = App.Storage.get('ogc_exp_sent', {}) || {}; if (sent[k] && Date.now() - sent[k] < 10 * 60000) return true;   // [55.188] ślad wysyłki trzyma planetę tylko chwilę (zanim lot pojawi się na liście) — wcześniej 75 min: ekspedycja wraca po ~70 min, a planeta nadal była pomijana, więc skrypt skakał na dalsze planety, choć pierwsza z listy miała już wolne statki
        return (App.Storage.get('ogame_live_flights_v35', []) || []).some(f => f && f.isOwn && String(f.missionType) === '15' && !f.oMoon && String(f.origin || '').indexOf(k) >= 0);   // [55.106] planeta z lecącą / wracającą ekspedycją jest pomijana — idziemy na pierwszą z wolnymi statkami i bez ekspedycji w drodze (to zachowanie jest celowe)
    },
    chainStep: function() {
        const C = App.Storage.get(this.CHAIN_KEY, null); if (!C) return; C.pend = false;
        if (C.exp && !(C.per > 1)) { let sk = 0; while (C.i < C.q.length && !C.q[C.i].late && this.expBusy(C.q[C.i].k)) { C.q.push({ k: C.q[C.i].k, late: true }); C.i++; sk++; }   // [55.117] planety z lecącą ekspedycją idą na koniec kolejki — gdy po pierwszym przejściu zostają wolne sloty, wysyłamy z nich kolejne (do limitu slotów)
        if (sk) { C.skipped = (C.skipped || 0) + sk; App.Storage.set(this.CHAIN_KEY, C); this._note('🚀 ' + sk + ' planet(y) z ekspedycją w drodze — wrócę do nich, jeśli zostaną wolne sloty.'); } }
        if (!C.exp) while (C.i < C.q.length && (C.q[C.i].ok || C.q[C.i].sk)) C.i++;   // [55.211] planety wysłane ręcznie w trakcie zbierania są pomijane
        if (!C.exp && C.i >= C.q.length) { const w = C.q.findIndex(x => !x.ok && !x.sk); if (w >= 0) C.i = w; }   // [55.279] po końcu kolejki wracamy tylko do planet jeszcze nieobsłużonych (nie pominiętych)
        if (C.i >= C.q.length) { App.Storage.set(this.CHAIN_KEY, null); App.Storage.set(this.FILL_KEY, null); if (!C.exp) App.Storage.set(this.DONE_KEY, null); location.href = location.origin + location.pathname.replace(/index\.php.*/, '') + 'index.php?page=ingame&component=overview'; return; }
        if (C.exp) { const m = /\[(\d+):(\d+):\d+\]/.exec(C.q[C.i].k); if (!m) { this.chainAdvance(); return; } C.ts = Date.now(); App.Storage.set(this.CHAIN_KEY, C); this.startFill({ from: C.q[C.i].k, to: '[' + m[1] + ':' + m[2] + ':16]', mission: 15, exp: true, ship: C.ship, escort: C.escort }); return; }
        C.ts = Date.now(); App.Storage.set(this.CHAIN_KEY, C); this.startFill({ from: C.q[C.i].k, to: C.to, mission: C.mission, all: true, ship: C.ship });
    },
    chainAdvance: function(sent) {   // po udanej wysyłce (albo „Pomiń”): zapamiętaj postęp, a następny krok wykona się tu albo po załadowaniu następnej strony
        const C = App.Storage.get(this.CHAIN_KEY, null); if (!C || C.pend) return;
        if (!C.exp && C.q[C.i] && /component=fleetdispatch/i.test(location.href)) {   // [55.211] wysyłka z planety innej niż bieżący krok kolejki (ręczna zmiana planety): zapamiętaj ją jako zebraną i wróć do bieżącego kroku, nie przesuwając kolejki
            const mt = n => (document.querySelector('meta[name="' + n + '"]') || {}).content || '', mm = /(\d+):(\d+):(\d+)/.exec(mt('ogame-planet-coordinates')), mo = mt('ogame-planet-type') === 'moon', cur = mm ? '[' + mm[1] + ':' + mm[2] + ':' + mm[3] + ']' : '';
            if (!sent && cur && !mo && cur !== C.q[C.i].k) { const ix = C.q.findIndex(x => x.k === cur); if (ix >= 0) { C.q.splice(ix, 1); (C.sks = C.sks || []).push(cur); if (ix < C.i) C.i--; } C.pend = true; C.ts = Date.now(); App.Storage.set(this.CHAIN_KEY, C); setTimeout(() => this.chainStep(), 120); return; }   // [55.279] pominięcie planety wybranej ręcznie (dalej w kolejce) nie cofa do planety sprzed pominięcia — kolejka idzie od niej dalej; [55.217] „Pomiń” na ręcznie wybranej planecie = nie wysyłaj z niej w tym cyklu (kolejka wraca do swojego kroku, tej planety już nie odwiedza)
            if (sent && cur && (mo || cur !== C.q[C.i].k)) { if (!mo) { const e = C.q.find(x => x.k === cur); if (e) e.ok = 1; const D = App.Storage.get(this.DONE_KEY, null), d = D && D.to === C.to ? D : { to: C.to, done: [], ts: 0 }; if (d.done.indexOf(cur) < 0) d.done.push(cur); d.ts = Date.now(); App.Storage.set(this.DONE_KEY, d); }   // [55.214] wysyłka z księżyca nie zalicza planety; „Pomiń” (sent puste) zawsze przesuwa kolejkę
                C.pend = true; C.ts = Date.now(); App.Storage.set(this.CHAIN_KEY, C); setTimeout(() => this.chainStep(), 120); return; } }
        if (sent && C.exp && C.q[C.i]) { const m = App.Storage.get('ogc_exp_sent', {}) || {}; m[C.q[C.i].k] = Date.now(); App.Storage.set('ogc_exp_sent', m); }
        if (sent && C.exp) { C.n = (C.n || 0) + 1; if (C.cap > 0 && C.n >= C.cap) { App.Storage.set(this.CHAIN_KEY, null); App.Storage.set(this.FILL_KEY, null); this._note('🚀 Wysłano ' + C.n + ' ekspedycji — wszystkie wolne sloty zajęte, kolejka zakończona.'); setTimeout(() => { location.href = location.origin + location.pathname.replace(/index\.php.*/, '') + 'index.php?page=ingame&component=overview'; }, 1500); return; } }   // [55.207] koniec przy komplecie slotów
        if (sent && !C.exp && C.q[C.i]) { C.q[C.i].ok = 1; const D = App.Storage.get(this.DONE_KEY, null), d = D && D.to === C.to ? D : { to: C.to, done: [], ts: 0 }; if (d.done.indexOf(C.q[C.i].k) < 0) d.done.push(C.q[C.i].k); d.ts = Date.now(); App.Storage.set(this.DONE_KEY, d); }   // [55.207] zapamiętaj, skąd już wysłano
        if (!sent && C.q[C.i]) { (C.sks = C.sks || []).push(C.q[C.i].k); C.q.splice(C.i, 1); C.i--; }   // [55.281] 
        C.i++; C.pend = true; C.ts = Date.now(); App.Storage.set(this.CHAIN_KEY, C); setTimeout(() => this.chainStep(), 120);   // [55.037] od razu na następną planetę (bez czekania na przeładowanie strony przez grę)
    },
    chainStop: function() { App.Storage.set(this.CHAIN_KEY, null); App.Storage.set(this.FILL_KEY, null); const b = document.getElementById('ogc-gp-chain'); if (b) b.remove(); },
    // [55.283] pasek pokazuje planetę, na której faktycznie jesteś (np. po skrócie „następna planeta”), a nie tylko krok kolejki
    _curKey: function(C) { const base = C.q[Math.min(C.i, C.q.length - 1)].k; try { if (/component=fleetdispatch/i.test(location.href)) { const mt = n => (document.querySelector('meta[name="' + n + '"]') || {}).content || '', mm = /(\d+):(\d+):(\d+)/.exec(mt('ogame-planet-coordinates')); if (mm && mt('ogame-planet-type') !== 'moon') return '[' + mm[1] + ':' + mm[2] + ':' + mm[3] + ']'; } } catch (_) { /* krok kolejki */ } return base; },
    chainBanner: function() {
        const C = App.Storage.get(this.CHAIN_KEY, null); if (!C || Date.now() - (C.ts || 0) > 3600000) return; let b = document.getElementById('ogc-gp-chain');
        if (!b) { b = document.createElement('div'); b.id = 'ogc-gp-chain'; b.className = 'ogc-toast'; b.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:99999;display:flex;gap:10px;align-items:center'; document.body.appendChild(b);
            b.addEventListener('change', ev => { const s = ev.target; if (!s || !s.hasAttribute || !s.hasAttribute('data-chship')) return; const C2 = App.Storage.get(this.CHAIN_KEY, null); if (!C2) return; C2.ship = +s.value || 203; if (!C2.exp) this.setShip(C2.ship); App.Storage.set(this.CHAIN_KEY, C2); s.blur(); setTimeout(() => this.chainStep(), 150); });   // [55.281] zmiana rodzaju statku w trakcie zbierania / ekspedycji — od razu dla bieżącej planety i dalszych
            b.addEventListener('click', ev => { const a = ev.target.closest && ev.target.closest('[data-ch]'); if (!a) return; if (a.dataset.ch === 'stop') this.chainStop(); else if (a.dataset.ch === 'skip') this.chainAdvance(); else if (a.dataset.ch === 'fresh') { const C1 = App.Storage.get(this.CHAIN_KEY, null); if (C1 && !C1.exp) this.startCollect(C1.to, C1.mission, C1.ship, C1.only || null, true); } }); }
        const nm = k => ((App.Storage.get('ogc_planet_resources', {}) || {})[k] || {}).name || k;
        if (document.activeElement && document.activeElement.tagName === 'SELECT' && b.contains(document.activeElement)) return;   // [55.281] nie przebudowuj paska, gdy lista statków jest otwarta
        const shipSel = '<select data-chship="1" title="Rodzaj statku do zbierania / wysyłania — zmiana działa od razu" style="background:#10203a;color:#e6f6ff;border:1px solid #2f6fb5;border-radius:6px;padding:1px 4px;font:12px Arial,sans-serif">' + this.SHIPS.filter(x => x[0] !== '210').map(x => '<option value="' + x[0] + '"' + (String(C.ship) === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select>';
        b.innerHTML = '<b style="color:#7fd8ff">' + (C.exp ? '🚀 Ekspedycje' : C.mission === 4 ? '🏠 Stacjonowanie' : '🚚 Zbieranie') + ' ' + (C.exp ? Math.min((C.n || 0) + 1, C.cap > 0 ? Math.min(C.q.length, C.cap) : C.q.length) + '/' + (C.cap > 0 ? Math.min(C.q.length, C.cap) : C.q.length) : Math.min(C.i + 1, C.q.length) + '/' + C.q.length) + '</b><span>' + this._esc(this._curKey(C)) + (C.exp ? ' → pozycja 16' : ' → ' + this._esc(nm(String(C.to).replace(/m$/, ''))) + (/m$/.test(C.to) ? ' 🌙' : '')) + '</span>' + shipSel + '<span data-ch="skip" style="cursor:pointer;border:1px solid #2f6fb5;border-radius:6px;padding:1px 8px">Pomiń ▶</span>' + (!C.exp && C.resumed ? '<span data-ch="fresh" title="Zacznij od pierwszej planety (zapomnij, skąd już wysłano)" style="cursor:pointer;border:1px solid #f2c14e;color:#f2e6b8;border-radius:6px;padding:1px 8px">↺ Od nowa</span>' : '') + '<span data-ch="stop" style="cursor:pointer;border:1px solid #ff5a5a;color:#ff9a9a;border-radius:6px;padding:1px 8px">✕ Przerwij</span>';
    },
    _note: function(t) { try { const d = document.createElement('div'); d.textContent = t; d.className = 'ogc-toast warn'; d.style.cssText = 'position:fixed;top:48px;left:50%;transform:translateX(-50%);z-index:99999;max-width:min(720px,calc(100vw - 24px))'; document.body.appendChild(d); setTimeout(() => d.remove(), 9000); } catch (_) { /* komunikat */ } },
    _setVal: function(el, v) { if (!el) return false; const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); if (d && d.set) d.set.call(el, String(v)); else el.value = String(v);
        ['input', 'keyup', 'change'].forEach(t => el.dispatchEvent(new Event(t, { bubbles: true }))); return true; },
    // [55.026] Wypełnienie przez obiekt gry (jak OGLight prefillTodolistCargo): selectShip + cargo* + refresh. Wcześniej wpisywaliśmy wartości w pola DOM —
    //   surowce w ogóle nie trafiały do floty, dopóki gracz sam nie przeszedł do kroku 2, a liczba statków nie była pilnowana (ładowność z gry, dostępne sztuki, zasób dawcy).
    _fd: function() { const w = (typeof unsafeWindow !== 'undefined' ? unsafeWindow : window); return w.fleetDispatcher || null; },
    // czysta kalkulacja: co faktycznie da się załadować z planety-dawcy (testowalne)
    planFill: function(f, st) {
        const have = { m: Math.max(0, +st.metal || 0), c: Math.max(0, +st.crystal || 0), d: Math.max(0, +st.deuterium || 0) };
        let m = Math.min(Math.max(0, +f.m || 0), have.m), c = Math.min(Math.max(0, +f.c || 0), have.c), d = Math.min(Math.max(0, +f.d || 0), have.d);
        const cap = +st.cap > 0 ? +st.cap : 0, avail = Math.max(0, +st.avail || 0), tot = m + c + d;
        let n = cap ? Math.ceil(tot / cap) : Math.max(0, +f.n || 0); if (tot > 0 && n < 1) n = 1;
        const capped = n > avail; if (capped) n = avail;
        if (cap && tot > n * cap) { let room = n * cap; const q = { m: m, c: c, d: d }, o = {}; String(st.prio || 'mcd').split('').forEach(k => { o[k] = Math.min(q[k], room); room -= o[k]; }); m = o.m || 0; c = o.c || 0; d = o.d || 0; }   // za mało statków → ładunek do ich pojemności
        return { n: n, m: m, c: c, d: d, short: capped };
    },
    // [55.262] limity „ile zostawić” dla bieżącej planety / księżyca: { res: { m, c, d }, ship: ile statków wybranego typu zostawić }; przełączniki jak na stronie floty
    _limFor: function(ship) { const o = { res: {}, ship: 0 }; try { const L = App.Limiters; if (!L) return o; const v = L.get()[L._type()] || {}; if (L.on(L.RES_KEY)) ['m', 'c', 'd'].forEach(k => { o.res[k] = L._n(v[k]); }); if (L.on(L.SH_KEY)) o.ship = L._n((v.s || {})[ship]); } catch (_) { /* bez limitów */ } return o; },
    _limClamp: function(fd, lim) { const M = { m: ['cargoMetal', 'metalOnPlanet'], c: ['cargoCrystal', 'crystalOnPlanet'], d: ['cargoDeuterium', 'deuteriumOnPlanet'] }; let ch = false; Object.keys(M).forEach(k => { if (!(lim.res[k] > 0)) return; const mx = Math.max(0, (+fd[M[k][1]] || 0) - lim.res[k] - (k === 'd' ? (App.Limiters ? App.Limiters.fuel(fd) : 0) : 0)); if (+fd[M[k][0]] > mx) { fd[M[k][0]] = mx; ch = true; } }); if (ch && typeof fd.refresh === 'function') { try { fd.refresh(); } catch (_) { /* odświeży się samo */ } } },
    // [55.200] kolejność pakowania ładunku (Zbierz › ustawienia): gdy statków brakuje, najpierw ładuje się surowiec z początku listy. Domyślnie jak w grze: deuter → kryształ → metal.
    //   Gra sama pilnuje pojemności i paliwa (selectMaxDeuterium / Crystal / Metal biorą wolne miejsce), więc wołamy je w wybranej kolejności zamiast selectMaxAll.
    _maxAll: function(fd) {
        let pr = 'dcm', nf = false; try { const c = App.Dash && App.Dash.colCfg(); if (c && c.prio) pr = c.prio; nf = !!(c && c.nofood); } catch (_) { /* domyślna kolejność */ }
        if ((pr === 'dcm' && !nf) || typeof fd.selectMaxMetal !== 'function' || typeof fd.selectMaxCrystal !== 'function' || typeof fd.selectMaxDeuterium !== 'function') { fd.selectMaxAll(); return; }
        fd.cargoMetal = 0; fd.cargoCrystal = 0; fd.cargoDeuterium = 0; const fn = { m: 'selectMaxMetal', c: 'selectMaxCrystal', d: 'selectMaxDeuterium' };
        pr.split('').forEach(k => { try { fd[fn[k]](); } catch (_) { /* kolejny surowiec */ } });
        try { if (nf) fd.cargoFood = 0; else if (document.getElementById('food_box') && typeof fd.selectMaxFood === 'function') { fd.cargoFood = 0; fd.selectMaxFood(); } } catch (_) { /* bez żywności */ }
        if (nf && typeof fd.refresh === 'function') { try { fd.refresh(); } catch (_) { /* odświeży się samo */ } }
    },    // [55.042] 🛟 Ratuj flotę: wszystkie latające statki z planety + surowce do pojemności; „Dalej” i „Wyślij” klikasz sam
    fillAllShips: function(f, fd) {
        const own = (fd.shipsOnPlanet || []).filter(s => s.number > 0 && String(s.id) !== '212' && String(s.id) !== '217');
        if (!own.length) { App.Storage.set(this.FILL_KEY, null); return; }
        const sel = id => ((fd.shipsToSend || []).find(s => String(s.id) === String(id)) || {}).number || 0;
        own.forEach(s => { if (sel(s.id) < s.number) { try { fd.selectShip(s.id, s.number); } catch (_) { /* OGLight */ } if (sel(s.id) < s.number) { const inp = document.querySelector('li[data-technology="' + s.id + '"] input'); if (inp) this._setVal(inp, s.number); } } });
        if (own.every(s => sel(s.id) >= s.number) || (f.tries = (f.tries || 0) + 1) >= 80) {
            App.Storage.set(this.FILL_KEY, null);
            try { if (typeof fd.selectMaxAll === 'function') { this._maxAll(fd); if (typeof fd.refresh === 'function') fd.refresh(); }
                if (!([fd.cargoMetal, fd.cargoCrystal, fd.cargoDeuterium].every(x => Number.isFinite(+x)) && (+fd.cargoMetal + +fd.cargoCrystal + +fd.cargoDeuterium) > 0)) {
                    const SD = (fd.fleetHelper && fd.fleetHelper.shipsData) || {}; let room = (fd.shipsToSend || []).reduce((a, s) => a + ((SD[s.id] && (SD[s.id].cargoCapacity || SD[s.id].baseCargoCapacity)) || 0) * s.number, 0);
                    const t = (have) => { const v = Math.min(Math.max(0, +have || 0), room); room -= v; return v; };
                    fd.cargoMetal = t(fd.metalOnPlanet); fd.cargoCrystal = t(fd.crystalOnPlanet); fd.cargoDeuterium = t(fd.deuteriumOnPlanet); if (!Number.isFinite(+fd.cargoFood)) fd.cargoFood = 0; if (typeof fd.refresh === 'function') fd.refresh(); } } catch (_) { /* ładunek ustawisz ręcznie */ }
        } else App.Storage.set(this.FILL_KEY, f);
    },
    fillViaGame: function(f, fd) {
        if (f.exp) return this.fillExpedition(f, fd);
        if (f.allShips) return this.fillAllShips(f, fd);
        const sd = fd.fleetHelper && fd.fleetHelper.shipsData && fd.fleetHelper.shipsData[f.ship], cap = sd ? (sd.cargoCapacity || sd.baseCargoCapacity || 0) : 0;
        const own = (fd.shipsOnPlanet || []).find(s => String(s.id) === String(f.ship));
        let pq = ''; try { pq = (App.Dash.colCfg() || {}).prio || ''; } catch (_) { pq = ''; }
        // [55.262] Limiter (jak na stronie floty: ogc_limiters + przełączniki „Limit zasobów” / „Limit statków”) obowiązuje też przy Zbierz — na planecie zostaje tyle, ile ustawiono
        const lim = this._limFor(f.ship), mx = (have, k) => Math.max(0, (+have || 0) - (lim.res[k] || 0));
        const p = this.planFill(f, { metal: mx(fd.metalOnPlanet, 'm'), crystal: mx(fd.crystalOnPlanet, 'c'), deuterium: mx(fd.deuteriumOnPlanet, 'd'), cap: cap, avail: Math.max(0, (own ? own.number : 0) - lim.ship), prio: pq });
        if (!(p.n > 0)) { App.Storage.set(this.FILL_KEY, null); try { App.Logger.warn && App.Logger.warn('GoalPlus: na planecie-dawcy brak statku ' + f.ship); } catch (_) { /* log */ } if (App.Storage.get(this.CHAIN_KEY, null)) setTimeout(() => this.chainAdvance(), 1200); return; }   // w trybie zbierania: planeta bez surowców / statków → następna
        fd.selectShip(f.ship, p.n);
        // [55.033] OGLight bywa, że selectShip nie robi nic (brak jego pola) — wtedy wpisuję liczbę w pole statku na stronie (to działa zawsze)
        if (Array.isArray(fd.shipsToSend) && !((fd.shipsToSend.find(s => String(s.id) === String(f.ship)) || {}).number > 0)) { const inp = document.querySelector('li[data-technology="' + f.ship + '"] input'); if (inp) { this._setVal(inp, p.n); f.domTried = (f.domTried || 0) + 1; } }
        // [55.032] OGLight podmienia selectShip i do czasu zbudowania swojego interfejsu nic nie robi (cicho wychodzi) — wcześniej zadanie kasowało się po pierwszej próbie i statki zostawały puste. Ponawiam, aż statki faktycznie są wybrane.
        if (Array.isArray(fd.shipsToSend) && !((fd.shipsToSend.find(s => String(s.id) === String(f.ship)) || {}).number > 0) && (f.tries = (f.tries || 0) + 1) < 80) { App.Storage.set(this.FILL_KEY, f); return; }
        App.Storage.set(this.FILL_KEY, null);
        if (f.all && typeof fd.selectMaxAll === 'function') { try { this._maxAll(fd); this._limClamp(fd, lim); if (typeof fd.refresh === 'function') fd.refresh(); } catch (_) { /* nic */ }   // [55.032] „wszystko”: ładunek maks. liczy gra (z paliwem), jak w OGLight
            // [55.038] bywa, że gra wylicza NaN (np. brak żywności na planecie) i ładunek zostaje pusty — wtedy ustawiam ładunek sam wg planu (do pojemności statków)
            if (!([fd.cargoMetal, fd.cargoCrystal, fd.cargoDeuterium].every(x => Number.isFinite(+x)) && (+fd.cargoMetal + +fd.cargoCrystal + +fd.cargoDeuterium) > 0)) { fd.cargoMetal = p.m; fd.cargoCrystal = p.c; fd.cargoDeuterium = p.d; if (!Number.isFinite(+fd.cargoFood)) fd.cargoFood = 0; if (typeof fd.refresh === 'function') fd.refresh(); } }
        else if (fd.shipsToSend && fd.shipsToSend.length > 0) { fd.cargoMetal = p.m; fd.cargoCrystal = p.c; fd.cargoDeuterium = p.d; if (typeof fd.refresh === 'function') fd.refresh(); }
        this._sentCand = { to: f.to, m: p.m, c: p.c, d: p.d, ts: Date.now() };
    },
    fillTick: function() {
        const f = App.Storage.get(this.FILL_KEY, null); if (!f || Date.now() - (f.ts || 0) > 10 * 60000) { if (f) App.Storage.set(this.FILL_KEY, null); return; }
        if (!/component=fleetdispatch/i.test(location.href)) return;
        { const bl = document.getElementById('fleet1'), tx = bl ? bl.innerText.replace(/\s+/g, ' ') : '', mm = /Nie można wysłać floty\s*(.{0,140}?[!.])/i.exec(tx);   // [55.105] gra sama blokuje wysyłkę (np. tryb urlopowy) — jasny komunikat zamiast „cichego” braku wypełnienia
            if (mm || /W czasie urlopu/i.test(tx)) { this.chainStop(); this._note('🏖 Gra nie pozwala teraz wysyłać floty: ' + (mm ? mm[1] : 'tryb urlopowy') + ' Kolejka przerwana — sloty są wolne, ale konto jest zablokowane przez grę.'); return; } }
        if (!this._fillT0) this._fillT0 = Date.now();
        const fd = this._fd();
        if (fd && typeof fd.selectShip === 'function' && Array.isArray(fd.shipsOnPlanet) && fd.fleetHelper && fd.metalOnPlanet != null) { try { this.fillViaGame(f, fd); return; } catch (e) { App.Logger.error('GoalPlus.fillViaGame', e); } }
        else if (Date.now() - this._fillT0 < (fd ? 6000 : 1500)) return;   // obiekt gry jeszcze się nie zainicjował — dopiero potem zapasowe wpisywanie w pola
        if (!f.shipsDone) { const inp = document.querySelector('li[data-technology="' + f.ship + '"] input, input[name="am' + f.ship + '"], input[name="ship_' + f.ship + '"]');
            if (inp && this._setVal(inp, f.n)) { f.shipsDone = true; App.Storage.set(this.FILL_KEY, f); } }
        const mt = document.querySelector('#metal, input[name="metal"]'), cr = document.querySelector('#crystal, input[name="crystal"]'), de = document.querySelector('#deuterium, input[name="deuterium"]');
        if (!f.resDone && mt && mt.offsetParent !== null) { this._setVal(mt, f.m || 0); this._setVal(cr, f.c || 0); this._setVal(de, f.d || 0); f.resDone = true; App.Storage.set(this.FILL_KEY, f); }
        if (f.shipsDone && f.resDone) { App.Storage.set(this.FILL_KEY, null); this._sentCand = { to: f.to, m: f.m, c: f.c, d: f.d, ts: Date.now() }; }   // gotowe — resztę (Dalej / Wyślij) klikasz sam; [v54.904] zapamiętaj do „w drodze”
    },
    // ── [55.028] ⏰ Przypominajka zwózki ──
    //   „Na 20:00 chcę mieć surowce z wszystkich planet na planecie X” → MT liczy czas lotu Transportu z każdej planety (zapamiętany z Twoich lotów
    //   misji Transport; gdy brak — szacunek z odległości względem znanego lotu) i przypomina o godzinie = cel − najdłuższy lot − zapas.
    DUR_KEY: 'ogc_tr_dur', REM_KEY: 'ogc_tr_remind',
    _xyz: function(s) { const m = /\[(\d+):(\d+):(\d+)\]/.exec(String(s || '')); return m ? [+m[1], +m[2], +m[3]] : null; },
    _dist: function(a, b) { if (a[0] !== b[0]) return 20000 * Math.abs(a[0] - b[0]); if (a[1] !== b[1]) return 2700 + 95 * Math.abs(a[1] - b[1]); if (a[2] !== b[2]) return 1000 + 5 * Math.abs(a[2] - b[2]); return 5; },
    _durKey: function(a, b) { return '[' + a.join(':') + ']>[' + b.join(':') + ']'; },
    recordDurations: function(flights) {
        const M = App.Storage.get(this.DUR_KEY, {}) || {}; let ch = false;
        (flights || []).forEach(f => { if (!f || !f.isOwn || f.isReturn || String(f.missionType) !== '3' || !(f.startTime > 0) || !(f.arrival > f.startTime)) return;
            const a = this._xyz(f.origin), b = this._xyz(f.dest); if (!a || !b) return; const k = this._durKey(a, b), s = Math.round(f.arrival - f.startTime);
            if (s < 5 || s > 14 * 86400) return; const o = M[k]; if (o && Math.abs(o.s - s) <= Math.max(2, o.s * 0.01)) return; M[k] = { s: s, d: this._dist(a, b), ts: Date.now() }; ch = true; });
        if (ch) { const ks = Object.keys(M); if (ks.length > 300) ks.sort((x, y) => (M[x].ts || 0) - (M[y].ts || 0)).slice(0, ks.length - 300).forEach(k => delete M[k]); App.Storage.set(this.DUR_KEY, M); }
    },
    flightSec: function(from, to) {   // → { s, est } albo null
        const a = this._xyz(from), b = this._xyz(to); if (!a || !b) return null; const M = App.Storage.get(this.DUR_KEY, {}) || {}, ex = M[this._durKey(a, b)]; if (ex) return { s: ex.s, est: false };
        let best = null; Object.keys(M).forEach(k => { const x = M[k]; if (x && x.d > 5 && (!best || (x.ts || 0) > (best.ts || 0))) best = x; });
        const d = this._dist(a, b); return best ? { s: Math.round(best.s * Math.sqrt(d / best.d)), est: true } : null;
    },
    remindPlan: function() {
        const rem = App.Storage.get(this.REM_KEY, null); if (!rem || !rem.at || !rem.to) return null; const to = rem.to.replace(/m$/, ''), lead = (rem.lead != null ? rem.lead : 5) * 60;
        const ids = App.Storage.get('ogc_planet_ids', {}) || {}, rows = []; let max = 0, none = 0, far = null;
        Object.keys(ids).forEach(k => { if (/m$/.test(k) || k === to) return; const r = this.flightSec(k, to); if (!r) { none++; rows.push({ p: k, s: null }); return; } rows.push({ p: k, s: r.s, est: r.est }); if (r.s > max) { max = r.s; far = rows[rows.length - 1]; } });
        const assumed = !(max > 0); if (assumed) max = 3600;
        return { rem: rem, rows: rows, max: max, far: far, none: none, assumed: assumed, lead: lead, sendAt: rem.at - (max + lead) * 1000 };
    },
    _hm: function(ms) { return new Date(ms).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }); },
    _dur: function(s) { const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return (h ? h + ' h ' : '') + m + ' min'; },
    remindHtml: function() {
        const e = this._esc.bind(this), P = this.remindPlan(), ids = App.Storage.get('ogc_planet_ids', {}) || {};
        const box = 'margin:0 0 6px; padding:5px 8px; border:1px solid rgba(255,159,90,.4); border-radius:7px; background:rgba(255,159,90,.06); font-size:10px; color:#dce9f6; display:flex; flex-wrap:wrap; align-items:center; gap:5px 8px';
        if (P) { const far = P.far;
            const when = P.rem.fired ? '<b style="color:#63e0a1">✔ przypomniano o ' + this._hm(P.sendAt) + '</b>' : '<b style="color:#ff9f5a">wyślij najpóźniej o ' + this._hm(P.sendAt) + '</b>';
            return '<div class="ogc-gp-rem" style="' + box + '"><span>⏰ Zwózka na <b>' + this._hm(P.rem.at) + '</b> → <b>' + e(this._planetName(P.rem.to) || P.rem.to) + '</b> · ' + when
                + ' <span style="color:#8298af">(najdalsza ' + (far ? e(this._planetName(far.p) || far.p) + ' ' + this._dur(far.s) + (far.est ? ' ~' : '') : P.assumed ? 'brak danych — zakładam 1 h; wyślij raz Transport z planet, zapamiętam czas' : '') + ' + zapas ' + (P.lead / 60) + ' min'
                + (P.none && !P.assumed ? '; ' + P.none + ' planet bez danych' : '') + ')</span></span><span data-gprem="off" title="Anuluj przypomnienie" style="margin-left:auto; cursor:pointer; color:#ff6b7a; font-weight:700">✕ anuluj</span></div>'; }
        const opts = Object.keys(ids).filter(k => !/m$/.test(k)).map(k => '<option value="' + e(k) + '">' + e((this._planetName(k) ? this._planetName(k) + ' ' : '') + k) + '</option>').join(''); if (!opts) return '';
        return '<div class="ogc-gp-rem" style="' + box + '"><span title="Surowce z wszystkich planet mają być zebrane na wybranej planecie o tej godzinie — przypomnę o wysyłce, licząc czas lotu najdalszej planety.">⏰ Przypomnij o zwózce: zebrane na</span>'
            + '<select id="ogc-gprem-to" style="background:#0b1524; color:#dce9f6; border:1px solid rgba(96,170,224,.3); border-radius:5px; font-size:10px; max-width:150px">' + opts + '</select><span>o</span>'
            + '<input type="time" id="ogc-gprem-time" style="background:#0b1524; color:#dce9f6; border:1px solid rgba(96,170,224,.3); border-radius:5px; font-size:10px; padding:1px 3px">'
            + '<span data-gprem="set" style="cursor:pointer; border:1px solid #ff9f5a; color:#ff9f5a; border-radius:5px; padding:1px 8px; font-weight:600">Ustaw</span></div>';
    },
    remSet: function(to, hhmm, lead) {
        const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '')); if (!m || !to) return false; const d = new Date(); d.setHours(+m[1], +m[2], 0, 0); if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
        App.Storage.set(this.REM_KEY, { at: d.getTime(), to: to, lead: lead != null ? lead : 5, fired: false }); this.remArm(); return true;
    },
    // baner jak szturchnięcie w Czacie MT: wisi z przyciskiem OK, aż go klikniesz (także po przeładowaniu strony)
    remBanner: function(P) {
        if (document.getElementById('ogc-gp-rem-banner')) return; const e = this._esc.bind(this);
        const el = document.createElement('div'); el.id = 'ogc-gp-rem-banner';
        el.style.cssText = 'position:fixed; left:50%; top:16px; transform:translateX(-50%); z-index:2147483000; width:min(420px, calc(100vw - 24px)); padding:12px 16px; border-radius:12px; font:13px/1.45 Arial,sans-serif; background:#0b1524; border:2px solid #ff9f5a; color:#ffd1a8; box-shadow:0 10px 34px rgba(0,0,0,.8)';
        el.innerHTML = '<div style="font-weight:700; font-size:15px; margin-bottom:4px">⏰ Czas na zwózkę!</div><div style="color:#dce9f6">Wyślij Transport ze wszystkich planet na <b>' + e(this._planetName(P.rem.to) || P.rem.to) + '</b> — cel o <b>' + this._hm(P.rem.at) + '</b> (najdłuższy lot ' + this._dur(P.max) + ').</div>'
            + '<div style="text-align:right; margin-top:8px"><button id="ogc-gp-rem-ok" style="cursor:pointer; border:1px solid #ff9f5a; background:#ff9f5a; color:#1a1005; font-weight:700; border-radius:7px; padding:4px 22px; font-size:13px">OK</button></div>';
        el.querySelector('#ogc-gp-rem-ok').onclick = () => { el.remove(); this.remRender(); const r = App.Storage.get(this.REM_KEY, null); if (r) { r.ack = true; App.Storage.set(this.REM_KEY, r); } try { if (App.UI && App.UI.renderStats) App.UI.renderStats(); } catch (_) { /* odśw. */ } };
        document.body.appendChild(el);
    },        remFire: function(P) {
        const msg = 'Czas na zwózkę! Wyślij Transport ze wszystkich planet na ' + (this._planetName(P.rem.to) || P.rem.to) + ' — cel o ' + this._hm(P.rem.at) + ' (najdłuższy lot ' + this._dur(P.max) + ').';
        try { App.UI.notify('OGame — zwózka surowców', msg, 'ogc-gp-rem'); } catch (_) { /* powiadomienie */ }
        this.remBanner(P);
        try { const A = window.AudioContext || window.webkitAudioContext, c = new A(), o = c.createOscillator(), g = c.createGain(); o.connect(g); g.connect(c.destination); o.frequency.value = 880; g.gain.value = 0.08; o.start(); setTimeout(() => { o.stop(); c.close(); }, 600); } catch (_) { /* dźwięk */ }
    },
    remArm: function() {   // zegar dokładnie na godzinę wysyłki (przeliczany po każdym ticku / zmianie przypomnienia)
        try { clearTimeout(this._remT); const P = this.remindPlan(); if (!P || P.rem.fired) return; const ms = P.sendAt - Date.now(); if (ms > 0 && ms < 2147000000) this._remT = setTimeout(() => this.remTick(), ms + 200); } catch (_) { /* zegar */ }
    },
    remTick: function() {
        this.remArm();
        try { const P = this.remindPlan(); if (!P) return; const now = Date.now();
            if (P.rem.fired && !P.rem.ack) { this.remBanner(P); return; }   // przypomnienie czeka na OK (także po przeładowaniu)
            if (now > P.rem.at + 3600000) { App.Storage.set(this.REM_KEY, null); try { if (App.UI && App.UI.renderStats) App.UI.renderStats(); } catch (_) { /* odśw. */ } return; }
            if (!P.rem.fired && now >= P.sendAt) { P.rem.fired = true; App.Storage.set(this.REM_KEY, P.rem); this.remFire(P); this.remRender(); try { if (App.UI && App.UI.renderStats) App.UI.renderStats(); } catch (_) { /* odśw. */ } }
        } catch (e) { App.Logger.error('GoalPlus.remTick', e); }
    },
    // ── [55.030] Okno „⏰ Przypomnienia” (zakładka Flota, osobny przycisk) ──
    remOpen: function() { return !!(this.remEl && this.remEl.style.display === 'flex'); },
    remRender: function() {
        if (!this.remEl) return; const b = this.remEl.querySelector('#rem-body'); if (!b) return; const e = this._esc.bind(this), P = this.remindPlan();
        const times = P ? '<div class="am-sec"><div class="am-sec-t">Czasy lotu Transportu → ' + e(this._planetName(P.rem.to) || P.rem.to) + '</div><table><tr><th>Planeta</th><th class="num">Lot</th><th>Źródło</th></tr>'
            + P.rows.map(r => '<tr><td>' + e((this._planetName(r.p) ? this._planetName(r.p) + ' ' : '') + r.p) + '</td><td class="num">' + (r.s ? this._dur(r.s) : '—') + '</td><td>' + (r.s ? (r.est ? '~ szacunek z odległości' : 'z Twojego lotu') : 'brak — wyślij raz Transport') + '</td></tr>').join('') + '</table></div>' : '';
        b.innerHTML = '<div class="am-sec"><div class="am-sec-t">🚚 Zwózka surowców</div>' + (this.remindHtml() || '<div class="am-hint">Brak znanych planet — odśwież listę planet (⟳).</div>')
            + '<div class="am-hint" style="margin-top:6px">Wybierasz planetę i godzinę, na którą surowce z wszystkich planet mają być zebrane. Przypomnę o wysyłce: godzina celu − najdłuższy lot Transportu − 5 min zapasu. Karta z przyciskiem OK wisi, aż ją potwierdzisz. Czasy lotów zapamiętuję z Twoich wysyłek (misja Transport). Działa przy otwartej karcie z grą.</div></div>' + times;
    },
    remBuild: function() {
        if (this.remEl) return this.remEl; const A = App.Features.Amort; A.injectCss();
        const el = document.createElement('div'); el.id = 'ogc-rem'; el.style.width = 'min(520px, calc(100vw - 16px))';
        el.innerHTML = '<div class="am-head"><span>⏰ Przypomnienia</span><small>Flota</small><button type="button" class="am-x am-close" title="Zamknij (Esc)" style="margin-left:auto">✕</button></div><div class="am-body" id="rem-body"></div>';
        document.body.appendChild(el); this.remEl = el; el.querySelector('.am-close').addEventListener('click', () => this.remClose()); try { A._winSetup(el, 'rem'); } catch (_) { /* rozmiar */ }
        document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && this.remOpen()) this.remClose(); });
        try { App.UI.makeDraggable(el, el.querySelector('.am-head'), { ignore: '.am-x', onEnd: () => A._winSave(el, 'rem') }); } catch (_) { /* przesuwanie */ }
        return el;
    },
    remShow: function() {
        const A = App.Features.Amort; this.remBuild(); this.remEl.style.display = 'flex'; this.remRender(); A._winOpen('rem', true);
        if (!A._winRestore(this.remEl, 'rem')) { const w = this.remEl.offsetWidth || 520, pn = document.getElementById('customOgamePanelFull'), pr = pn && pn.style.display !== 'none' ? pn.getBoundingClientRect() : null;
            if (pr && pr.width && pr.right + 12 + w <= window.innerWidth - 6) { this.remEl.style.left = Math.round(pr.right + 12) + 'px'; this.remEl.style.top = Math.max(6, Math.round(pr.top)) + 'px'; }
            else { this.remEl.style.left = Math.max(6, Math.round((window.innerWidth - w) / 2)) + 'px'; this.remEl.style.top = '80px'; } }
        try { App.UI.syncToolbar(); } catch (_) { /* pasek */ }
    },
    remClose: function() { try { App.Features.Amort._winOpen('rem', false); } catch (_) { /* stan */ } if (this.remEl) this.remEl.style.display = 'none'; try { App.UI.syncToolbar(); } catch (_) { /* pasek */ } },
    remToggle: function() { this.remOpen() ? this.remClose() : this.remShow(); },
    remButton: function() {
        const tb = document.querySelector('#customOgamePanelFull .ogc-toolbar'); if (!tb || document.getElementById('ogc-rem-btn-tb')) return;
        const b = document.createElement('button'); b.id = 'ogc-rem-btn-tb'; b.type = 'button'; b.title = 'Przypomnienia — np. o zwózce surowców na wybraną godzinę'; b.textContent = '⏰'; b.style.cssText = 'cursor:pointer; position:relative; color:#ff9f5a;';
        b.addEventListener('click', ev => { ev.stopPropagation(); this.remToggle(); }); const s = document.createElement('span'); s.className = 'ogc-tab-lbl'; s.textContent = 'Przypom.'; b.appendChild(s);
        tb.insertBefore(b, document.getElementById('ogc-settings-btn') || null);
    },        setup: function() {
        try {
            this.remButton(); if (App.Storage.getRaw('ogc_rem_open', 'false') === 'true') setTimeout(() => this.remShow(), 600);
            setInterval(() => this.remTick(), 15000); setTimeout(() => this.remTick(), 2500);   // [55.028] przypominajka zwózki
            // [55.031] Karta w tle: przeglądarka spowalnia zegary ukrytych kart (≈ 1 raz na minutę), przez co przypomnienie spóźniało się.
            //   Dodatkowo: tykanie z Web Workera (nie jest dławione), natychmiast po powrocie na kartę i zegar ustawiony dokładnie na godzinę wysyłki.
            try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(function(){postMessage(1)},5000)'], { type: 'text/javascript' }))); w.onmessage = () => this.remTick(); } catch (_) { /* CSP — zostają zegary strony */ }
            document.addEventListener('visibilitychange', () => { if (!document.hidden) this.remTick(); }); window.addEventListener('focus', () => this.remTick());
            this.remArm();
            document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-gprem]'); if (!b) return; ev.preventDefault(); ev.stopPropagation();
                if (b.dataset.gprem === 'off') App.Storage.set(this.REM_KEY, null);
                else { const to = (document.getElementById('ogc-gprem-to') || {}).value, tm = (document.getElementById('ogc-gprem-time') || {}).value; if (!this.remSet(to, tm)) return; }
                try { if (App.UI && App.UI.renderStats) App.UI.renderStats(); } catch (_) { /* odśw. */ } this.remRender(); }, true);
            { const slots = () => { try { const el = document.querySelector('#slots'), t = el ? el.textContent.replace(/\s+/g, ' ') : '', f = t.match(/Floty:\s*(\d+)\s*\/\s*(\d+)/), x = t.match(/Ekspedycje:\s*(\d+)\s*\/\s*(\d+)/); if (f && x) App.Storage.set('ogc_slots', { f: [+f[1], +f[2]], e: [+x[1], +x[2]], ts: Date.now() }); } catch (_) { /* brak paska slotów */ } }; setTimeout(slots, 1800); setInterval(() => { slots(); this.readGameCost(); }, 3000); setTimeout(() => this.expItemBoost(), 2000); }   // [55.042] sloty floty/ekspedycji dla mapy
            setTimeout(() => this.decoratePlanetList(), 1500); setInterval(() => { if (!document.hidden) this.decoratePlanetList(); }, 20000);   // [v54.905] znaczki przy planetach
            this.decoratePlanetList(); setTimeout(() => this.decoratePlanetList(), 300);   // [55.153] od razu (klasa z pamięci) i po pierwszym przebudowaniu listy przez OGL
            { const pl = document.getElementById('planetList'); if (pl) { let pend = false; new MutationObserver(() => { if (pend) return; pend = true; setTimeout(() => { pend = false; this.decoratePlanetList(); }, 120); }).observe(pl, { childList: true, subtree: true }); } }   // [55.153] OGL przebudowuje wiersze — znaczki wracają od razu, nie po 20 s
            document.addEventListener('click', ev => { if (this._sentCand && ev.target.closest && ev.target.closest('#sendFleet, .send_fleet, [data-action="send"]')) this._noteSent(); }, true);   // [v54.904] Twoje „Wyślij” po wypełnieniu
            // [55.098] 🎯 przy planecie → do celu. [55.103] Telefon: dotyk daje touchstart/touchend + mouse* + click, a gra (lub OGLight) przechodzi na planetę już
            //   przy mouseup/touchend — dlatego wszystkie te zdarzenia na znaczku są przechwytywane, a akcja odpala raz (touchend albo click).
            { let last = 0; ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click'].forEach(tp => document.addEventListener(tp, ev => {
                const b = ev.target && ev.target.closest && ev.target.closest('.ogc-gpb'); if (!b) return; ev.preventDefault(); ev.stopPropagation(); if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
                if ((tp === 'click' || tp === 'touchend') && Date.now() - last > 500) { last = Date.now(); this.selectP(b.dataset.p, 'card'); } }, { capture: true, passive: false })); }
            document.addEventListener('click', ev => { const T = ev.target; if (!T || !T.closest || !ev.isTrusted) return; if (T.closest('.ogc-gpb')) return;   // programowe kliknięcia (np. rozwinięcie sekcji przez skrypt) nie zdejmują zaznaczenia
                const r = !T.closest('.ogc-gp-fill') && T.closest('.ogc-gp-row'), c = r && r.closest('.ogc-gp-card'); if (c && c.dataset.p) return this.selectP(c.dataset.p, 'planet');   // [55.098] klik w cel → zaznacz planetę
                const sp = T.closest('#planetList .smallplanet'); if (sp) { const ko = sp.querySelector('.planet-koords'), co = ko ? (String(ko.textContent).match(/\d+:\d+:\d+/) || [''])[0] : '';   // klik w planetę → jej cel (ramka); planeta bez celów zdejmuje zaznaczenie
                    return this.selectP(co && sp.querySelector('.ogc-gpb') ? '[' + co + ']' : '', 'cardsoft'); }
                if (T.closest('.ogc-gp-card') || T.closest('.ogc-gp-sum')) return;
                if (this._selP()) this.selectP('', null); }, true);   // klik gdziekolwiek indziej zdejmuje podświetlenie
            document.addEventListener('click', ev => { const r = ev.target.closest && ev.target.closest('.ogc-gp-go');   // [55.101] klik w wiersz tylko podświetla; przejście do budowy — przyciskiem
                if (r) { ev.preventDefault(); ev.stopPropagation(); const g = this._goals()[+r.dataset.gi]; if (g) this.goGoal(g); } }, true);
            document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-gpship]'); if (!b) return; ev.preventDefault(); ev.stopPropagation();   // [v54.909] wybór statku do transportu
                const v = b.getAttribute('data-gpship'); if (v === 'toggle') { this._shipOpen = !this._shipOpen; try { if (App.UI && App.UI.renderStats) App.UI.renderStats(); if (App.PlanetList && App.PlanetList.decorate) App.PlanetList.decorate(); } catch (_) { /* */ } } else this.setShip(v); }, true);
            document.addEventListener('click', ev => { const u = ev.target.closest && ev.target.closest('.ogc-gp-unsent'); if (!u) return; ev.preventDefault(); ev.stopPropagation();   // [55.019] ręczne usunięcie „wysłane przed chwilą”
                App.Storage.set(this.SENT_KEY, (App.Storage.get(this.SENT_KEY, []) || []).filter(x => x && x.to !== u.dataset.to)); try { if (App.UI && App.UI.renderStats) App.UI.renderStats(); } catch (_) { /* odśw. */ } this.remRender(); }, true);
            document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('.ogc-gp-fill'); if (!b || b.classList.contains('ogc-gp-tr')) return; ev.preventDefault(); ev.stopPropagation();
                if (b.dataset.kind !== 'all') { this.sendMissing(b.dataset.to, b.classList.contains('ogc-gp-tr') ? null : b); return; }   // [v55.009] braki — ze świeżym stanem planety
                this.startFill({ from: b.dataset.from, to: b.dataset.to, m: +b.dataset.m, c: +b.dataset.c, d: +b.dataset.d, n: +b.dataset.n, ship: b.dataset.ship }); }, true);
            if (this.PAGES.test(location.href)) { this.decorateTiles(); new MutationObserver(App.Utils.debounce(() => this.decorateTiles(), 400)).observe(document.body, { childList: true, subtree: true }); }
            // [55.032] zbieranie ze wszystkich planet: wznowienie po przejściu strony, pasek postępu i wykrycie udanej wysyłki (ajaxSuccess gry)
            try { const C0 = App.Storage.get(this.CHAIN_KEY, null);
                if (C0 && Date.now() - (C0.ts || 0) > 3600000) App.Storage.set(this.CHAIN_KEY, null);
                else if (C0) { if (C0.pend) setTimeout(() => this.chainStep(), 30);
                    if (/component=fleetdispatch/i.test(location.href)) { this.chainBanner(); const W = (typeof unsafeWindow !== 'undefined' ? unsafeWindow : window), jq = W.jQuery || W.$;
                        if (jq) jq(document).on('ajaxSuccess', (ev, xhr, st) => { try { if (/action=sendFleet/i.test(String((st && st.url) || '')) && JSON.parse(xhr.responseText).success === true) { const C1 = App.Storage.get(this.CHAIN_KEY, null), dd = String((st && st.data) || ''), g = k => (new RegExp('(?:^|&)' + k + '=(\\d+)').exec(dd) || [])[1]; if (C1 && !C1.exp && g('galaxy') && ('[' + g('galaxy') + ':' + g('system') + ':' + g('position') + ']' + (g('type') === '3' ? 'm' : '')) !== C1.to) return; this.chainAdvance(true); }   /* [55.214] wysyłka na inny cel niż zbierania nie przesuwa kolejki */ } catch (_) { /* inna odpowiedź */ } }); } } } catch (e) { App.Logger.error('GoalPlus.chain', e); }
            // [55.224] po każdej udanej wysyłce ze strony floty od razu odejmij wysłany ładunek od zapisanego stanu planety źródłowej (panel planet, kafelki i lista pokazywały stare stany aż do odświeżenia Imperium)
            try { if (/component=fleetdispatch/i.test(location.href)) { const W2 = (typeof unsafeWindow !== 'undefined' ? unsafeWindow : window), jq2 = W2.jQuery || W2.$;
                if (jq2) jq2(document).on('ajaxSuccess', (ev, xhr, st) => { try { if (!/action=sendFleet/i.test(String((st && st.url) || '')) || JSON.parse(xhr.responseText).success !== true) return; const dd = String((st && st.data) || ''), g = k => +((new RegExp('(?:^|&)' + k + '=(\\d+)').exec(dd) || [])[1] || 0), m = /(\d+):(\d+):(\d+)/.exec(((document.querySelector('meta[name="ogame-planet-coordinates"]') || {}).content) || ''); if (!m) return;
                    const key = '[' + m[1] + ':' + m[2] + ':' + m[3] + ']' + ((((document.querySelector('meta[name="ogame-planet-type"]') || {}).content) || '') === 'moon' ? 'm' : ''), pr = App.Storage.get('ogc_planet_resources', {}) || {}, r = pr[key]; if (!r) return;
                    [['m', 'metal'], ['c', 'crystal'], ['d', 'deuterium']].forEach(z => { const v = g(z[1]); if (v > 0 && isFinite(+r[z[0]])) r[z[0]] = Math.max(0, +r[z[0]] - v); }); r.ts = Date.now(); App.Storage.set('ogc_planet_resources', pr);
                    try { if (App.PlanetPanel) App.PlanetPanel.apply(); } catch (_) { /* panel odświeży się sam */ } try { App.UI.renderStats(); } catch (_) { /* bez odświeżenia */ } } catch (_) { /* inna odpowiedź */ } }); } } catch (eS) { App.Logger.error('GoalPlus.sentRes', eS); }            try { this.chainFollow(); } catch (eF) { App.Logger.error('GoalPlus.chainFollow', eF); }
            if (/component=fleetdispatch/i.test(location.href) && App.Storage.get(this.FILL_KEY, null)) { this.fillTick(); const iv = setInterval(() => { this.fillTick(); if (!App.Storage.get(this.FILL_KEY, null)) clearInterval(iv); }, 120); /* [55.037] statki ustawiane od razu po starcie strony */ setTimeout(() => clearInterval(iv), 120000); }
        } catch (e) { App.Logger.error('GoalPlus.setup', e); }
    }
};
