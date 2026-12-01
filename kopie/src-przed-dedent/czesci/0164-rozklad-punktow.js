    // ============================================================
    // [v54.951] ROZKŁAD PUNKTÓW — sekcja w oknie „Analiza konta” (Imperium › Surowce › ANALIZA).
    //   Pomysł z InfoCompte (rozkład punktów + wykres kołowy), kod własny. Trzy widoki: Konto / Planety / Flota.
    //   Tylko dane już zapisane przez skrypt (zero dodatkowych zapytań):
    //     • ranking (migawka punktów, ogc_points_log): suma, badania, budynki FŻ, badania FŻ — dokładne,
    //     • Imperium (⟳, ogc_planet_resources): poziomy kopalń/budynków, obrona, budynki FŻ → koszt ÷ 1000,
    //     • flota: ogc_fleet / ogc_fleet_by_planet + loty (fleetInFlightShips),
    //     • statki w widoku Konto = suma − pozostałe kategorie (jak w InfoCompte),
    //     • W budowie: ogc_in_production_v1, miejsca w rankingu: ogc_hs_near (z migawki).
    // ============================================================
    App.PointsSplit = {
        VIEW_KEY: 'ogc_pts_split_view', COL_KEY: 'ogc_pts_split_col',
        // budynki: id → [metal, kryształ, deuter, mnożnik] (koszt poziomu L = baza × f^(L−1)) — bez zniżek, jak liczy ranking
        BLD: { '1': [60, 15, 0, 1.5], '2': [48, 24, 0, 1.6], '3': [225, 75, 0, 1.5], '4': [75, 30, 0, 1.5], '12': [900, 360, 180, 1.8],
            '14': [400, 120, 200, 2], '15': [1000000, 500000, 100000, 2], '21': [400, 200, 100, 2], '22': [1000, 0, 0, 2], '23': [1000, 500, 0, 2],
            '24': [1000, 1000, 0, 2], '31': [200, 400, 200, 2], '33': [0, 50000, 100000, 2], '34': [20000, 40000, 0, 2], '36': [200, 0, 50, 5],
            '44': [20000, 20000, 1000, 2], '41': [20000, 40000, 20000, 2], '42': [20000, 40000, 20000, 2], '43': [2000000, 4000000, 2000000, 2] },
        SHIPS: ['202', '203', '204', '205', '206', '207', '215', '211', '213', '214', '218', '219', '208', '209', '210', '212', '217'],
        CATS: [['mines', 'Kopalnie', '#ff9f5a'], ['bld', 'Budynki planet', '#5b9dff'], ['moon', 'Budynki księżyców', '#8298af'], ['lfb', 'Budynki FŻ', '#3fd8ea'],
            ['lfr', 'Badania FŻ', '#f2c14e'], ['res', 'Badania', '#a97bff'], ['ships', 'Statki', '#ff6b7a'], ['def', 'Obrona', '#63e0a1'],
            ['unk', 'Bez danych (budynki?)', '#3a4a5c']],   // [v54.952] ranking − znane kategorie, gdy brak poziomów budynków ze wszystkich planet
        // [v54.952] liczba planet konta: z listy planet (gdy jest na stronie), inaczej ostatnio zapamiętana
        planetCount: function() {
            const n = document.querySelectorAll('#planetList .smallplanet').length;
            if (n) { App.Storage.set('ogc_pl_count', n); return n; }
            return +App.Storage.get('ogc_pl_count', 0) || 0;
        },
        // [v54.952] nazwa planety z listy planet gry (gdy Imperium jej nie zapisało)
        _plName: function(c) {
            const p = App.PlanetList && App.PlanetList.planets ? App.PlanetList.planets().find(x => x.coords === c) : null;
            return p ? p.name : '';
        },
        // punkty z poziomów 1..L (suma kosztów ÷ 1000); lf = koszt FŻ (× poziom)
        lvlPts: function(b, L, lf) {
            if (!b || !(L > 0)) return 0; let s = 0;
            for (let k = 1; k <= Math.min(L, 200); k++) { const p = Math.pow(b[3], k - 1) * (lf ? k : 1); s += Math.floor(b[0] * p) + Math.floor(b[1] * p) + Math.floor(b[2] * p); }
            return s / 1000;
        },
        unitPts: function(id, n) { const c = App.Config.costs[String(id)] || (String(id) === '217' ? { bM: 2000, bC: 2000, bD: 1000 } : null); return c && n > 0 ? (c.bM + c.bC + c.bD) * n / 1000 : 0; },
        _lfCost: function(id) { const c = App.Config.costs[String(id)]; return c && c.type === 'lf_build' ? [c.bM, c.bC, c.bD, c.f] : null; },
        _body: function(r) {
            const o = { mines: 0, bld: 0, lfb: 0, def: 0 }, b = (r && r.bld) || {};
            Object.keys(b).forEach(id => { const v = this.lvlPts(this.BLD[id], +b[id] || 0); if (/^[123]$/.test(id)) o.mines += v; else o.bld += v; });
            Object.keys((r && r.lfb) || {}).forEach(id => { o.lfb += this.lvlPts(this._lfCost(id), +r.lfb[id] || 0, true); });
            Object.keys((r && r.def) || {}).forEach(id => { o.def += this.unitPts(id, +r.def[id] || 0); });
            return o;
        },
        // [v54.952] Poziomy: ogc_planet_resources + świeże poziomy kopalń / budynków FŻ z Amortyzacji (ogc_amort_fresh —
        //   zapisywane z Imperium, Zaopatrzenia, Budynków FŻ dla każdej planety). Wcześniej Rozkład widział tylko magazyny jednej planety.
        _levels: function() {
            const R0 = App.Storage.get('ogc_planet_resources', {}) || {}, F = App.Storage.get('ogc_amort_fresh', {}) || {}, EB = App.Storage.get('ogc_empire_bld', {}) || {}, R = {};
            Object.keys(R0).forEach(k => { R[k] = R0[k]; });
            // pełny odczyt Imperium (wszystkie budynki, FŻ i obrona planet / księżyców) — najpełniejsze źródło
            Object.keys(EB).forEach(k => { const e = EB[k] || {}; if (!/^\[\d+:\d+:\d+\]m?$/.test(k)) return; const r = Object.assign({}, R[k] || {});
                r.bld = Object.assign({}, r.bld || {}, e.bld || {}); if (e.lfb && Object.keys(e.lfb).length) r.lfb = Object.assign({}, r.lfb || {}, e.lfb); if (e.def && Object.keys(e.def).length && !(r.def && Object.keys(r.def).length)) r.def = Object.assign({}, e.def); R[k] = r; });   // [55.002] obrona: dokładne liczby z danych Imperium (JSON) mają pierwszeństwo — odczyt z tekstu komórek gubił cyfry (100 222 → 200, 2 064 106 → 2)
            Object.keys(F).forEach(c => {
                const f = F[c] || {}; if (!/^\[\d+:\d+:\d+\]$/.test(c) || !(f.mines || f.lfb)) return;
                const r = Object.assign({}, R[c] || {}); r.bld = Object.assign({}, r.bld || {}, f.mines || {});
                if (f.lfb && Object.keys(f.lfb).length) r.lfb = Object.assign({}, r.lfb || {}, f.lfb);
                R[c] = r;
            });
            return R;
        },
        last: function() { const log = App.Storage.get('ogc_points_log', []); return Array.isArray(log) && log.length ? log[log.length - 1] : null; },
        compute: function(cur) {
            cur = cur || this.last();
            const R = this._levels(), planets = {}, v = { mines: 0, bld: 0, moon: 0, lfb: 0, lfr: 0, res: 0, ships: 0, def: 0, unk: 0 };
            let haveLv = false, haveMoon = false, moons = 0, withMines = 0;
            Object.keys(R).forEach(k => {
                const r = R[k]; if (!r || !/^\[\d+:\d+:\d+\]m?$/.test(k)) return; const moon = /m$/.test(k), c = k.replace(/m$/, ''), o = this._body(r);
                if (moon) moons++;
                if (r.bld && Object.keys(r.bld).length) { haveLv = true; if (moon) haveMoon = true; }
                // [v54.952] same magazyny (z dymków surowców) albo same kopalnie (Amortyzacja) to za mało — planeta z pełnymi poziomami
                //   = kopalnie + budynki stacji (fabryka robotów), czyli odczyt Imperium. Inaczej brakujące budynki szły do „statków”.
                if (!moon && r.bld && r.bld['1'] != null && r.bld['14'] != null) withMines++;
                const P = planets[c] = planets[c] || { c: c, n: '', moon: false, mines: 0, bld: 0, lfb: 0, def: 0 };
                if (moon) P.moon = true; else P.n = r.name || P.n;
                P.mines += o.mines; P.bld += o.bld; P.lfb += o.lfb; P.def += o.def;
                v.mines += o.mines; v[moon ? 'moon' : 'bld'] += o.bld; v.lfb += o.lfb; v.def += o.def;
            });
            const lfbCalc = v.lfb;
            if (cur && cur.lfB) v.lfb = cur.lfB;
            v.lfr = (cur && cur.lfR) || 0; v.res = (cur && cur.res) || 0;
            const fl = this.fleet(), total = (cur && cur.total) || 0;
            const rest = v.mines + v.bld + v.moon + v.lfb + v.lfr + v.res + v.def;
            // [v54.952] „statki = suma − reszta” tylko przy pełnych poziomach budynków. Bez nich reszta rankingu to głównie
            //   brakujące budynki (wcześniej trafiały do statków: np. 46M zamiast 4,7M) — statki z floty, różnica jako „Bez danych”.
            const nAll = this.planetCount(), lvFull = withMines > 0 && (!nAll || withMines >= nAll);
            if (total && lvFull) v.ships = Math.max(0, total - rest);
            else { v.ships = fl.pts; if (total) v.unk = Math.max(0, total - rest - fl.pts); }
            const sum = total || (rest + v.ships), ip = this.inProd(), near = App.Storage.get('ogc_hs_near', null);
            const indes = Math.max(0, sum - v.ships - v.def);
            return { cur: cur, v: v, sum: sum, fromRank: !!total, haveLv: haveLv, lvFull: lvFull, withMines: withMines, nAll: nAll, moonMissing: moons > 0 && !haveMoon, lfbCalc: lfbCalc,
                planets: Object.keys(planets).map(k => planets[k]).map(p => Object.assign(p, { t: p.mines + p.bld + p.lfb + p.def })),
                fleet: fl, indes: indes, ip: ip,
                lose: this.places(near, cur, sum - v.ships - v.def), gain: this.places(near, cur, sum + ip) };
        },
        fleet: function() {
            const P = App.Features.Passive || {}, st = (App.Storage.get('ogc_fleet', { ships: {} }).ships) || {}, fl = P.fleetInFlightShips ? P.fleetInFlightShips() : {};
            const R = App.Storage.get('ogc_planet_resources', {}) || {}, extra = { '212': 0, '217': 0 };
            Object.keys(R).forEach(k => { const r = R[k] || {}; extra['212'] += +r.sats || 0; extra['217'] += +r.crawlers || 0; });
            const rows = []; let pts = 0;
            this.SHIPS.forEach(id => {
                const home = (+st[id] || 0) || (extra[id] || 0), air = +fl[id] || 0, n = home + air; if (!n) return;
                const p = this.unitPts(id, n); pts += p;
                rows.push({ id: id, name: (App.Utils.gameName ? App.Utils.gameName(id) : '') || (App.Config.costs[id] && App.Config.costs[id].name) || (id === '217' ? 'Pełzacz' : id), home: home, air: air, n: n, p: p });
            });
            rows.sort((a, b) => b.p - a.p);
            return { rows: rows, pts: pts, ts: (App.Storage.get('ogc_fleet', {}) || {}).ts || 0 };
        },
        inProd: function() {
            const st = App.Storage.get('ogc_in_production_v1', null) || {}, it = st.items || {}, now = Date.now(); let s = 0;
            Object.keys(it).forEach(k => { const x = it[k]; if (x && !(x.seenAt && now - x.seenAt > 7 * 86400000)) s += +x.points || 0; });
            return s;
        },
        // miejsca w rankingu przy hipotetycznej sumie (lista wyników graczy wokół Ciebie z ostatniej migawki)
        places: function(near, cur, hyp) {
            if (!near || !Array.isArray(near.sc) || !cur || !cur.rTot || !(near.s > 0)) return null;
            const s = near.s; let d = 0;
            if (hyp < s) { near.sc.forEach(x => { if (x < s && x > hyp) d++; }); return { d: -d, to: cur.rTot + d, cut: hyp < near.lo }; }
            near.sc.forEach(x => { if (x > s && x < hyp) d++; }); return { d: d, to: Math.max(1, cur.rTot - d), cut: hyp > near.hi };
        },
        _f: function(n) { n = +n || 0; const a = Math.abs(n); return a >= 1e9 ? (n / 1e9).toFixed(2).replace('.', ',') + 'G' : a >= 1e6 ? (n / 1e6).toFixed(2).replace('.', ',') + 'M' : a >= 1e3 ? (n / 1e3).toFixed(1).replace('.', ',') + 'K' : String(Math.round(n)); },
        _full: function(n) { return Math.round(+n || 0).toLocaleString('pl-PL'); },
        _pct: function(a, b) { return b > 0 ? (a / b * 100).toFixed(1).replace('.', ',') + '%' : '—'; },
        _e: function(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); },
        _donut: function(parts, sum, label) {
            const C = 2 * Math.PI * 38; let cum = 0, h = '';
            parts.forEach(p => { if (!(p.v > 0) || !(sum > 0)) return; const len = p.v / sum * C; h += '<circle cx="50" cy="50" r="38" fill="none" stroke="' + p.col + '" stroke-width="16" stroke-dasharray="' + len.toFixed(2) + ' ' + (C - len).toFixed(2) + '" stroke-dashoffset="' + (-cum).toFixed(2) + '"></circle>'; cum += len; });
            return '<svg class="ogc-ps-pie" viewBox="0 0 100 100" role="img" aria-label="Wykres rozkładu punktów"><circle cx="50" cy="50" r="38" fill="none" stroke="#0b1524" stroke-width="16"></circle><g transform="rotate(-90 50 50)">' + h + '</g>'
                + '<text x="50" y="49" text-anchor="middle" font-size="10" font-weight="700" fill="#fff" font-family="Arial">' + this._f(sum) + '</text><text x="50" y="60" text-anchor="middle" font-size="6" fill="#9fb4ca" font-family="Arial">' + label + '</text></svg>';
        },
        css: '#ogc-ps{margin-bottom:10px;border-radius:8px;border:1px solid #13233a;background:#060c16;padding:9px 11px}#ogc-ps .hd{display:flex;align-items:center;gap:8px;cursor:pointer}#ogc-ps .hd b{color:#dbe8f6;font-size:11px;flex:1}#ogc-ps .tabs{display:flex;border:1px solid #13233a;border-radius:6px;overflow:hidden}#ogc-ps .tabs span{padding:4px 10px;font-size:10px;color:#9fb4ca;cursor:pointer}#ogc-ps .tabs span.on{background:#13233a;color:#fff;font-weight:700}'
            + '#ogc-ps .bd{display:flex;gap:12px;align-items:flex-start;margin-top:9px}#ogc-ps .tb{flex:1;min-width:0}#ogc-ps .r{display:grid;grid-template-columns:10px minmax(0,1fr) 64px 46px;gap:6px;align-items:center;padding:4px 3px;border-bottom:1px solid #0b1524;font-size:10px}#ogc-ps .r i{width:9px;height:9px;border-radius:50%}#ogc-ps .r em{color:#7d93ab;font-size:8px;font-style:normal}#ogc-ps .r b{color:#fff;text-align:right;font-family:monospace}#ogc-ps .r .pc{color:#9fb4ca;text-align:right;font-family:monospace}'
            + '#ogc-ps .ogc-ps-pie{width:140px;height:140px;flex-shrink:0}#ogc-ps .kf{display:flex;gap:7px;margin-top:9px;flex-wrap:wrap}#ogc-ps .kf>div{flex:1;min-width:150px;border-radius:7px;padding:7px 9px}#ogc-ps .kf .t{font-size:8px;font-weight:700;text-transform:uppercase}#ogc-ps .kf .v{color:#fff;font-family:monospace;font-size:14px;font-weight:800;margin-top:2px}#ogc-ps .kf .v span{color:#9fb4ca;font-size:9px}#ogc-ps .kf .s{color:#9fb4ca;font-size:9px;margin-top:2px}'
            + '#ogc-ps .g.h .srt{cursor:pointer;user-select:none}#ogc-ps .g.h .srt:hover{color:#dce9f6}#ogc-ps .g.h .srt.on{color:#3fd8ea}'   // [55.003] sortowanie
            + '#ogc-ps .gt{overflow-x:auto;margin-top:9px}#ogc-ps .g{display:grid;gap:4px;padding:5px 3px;font-size:10px;border-bottom:1px solid #0b1524;align-items:center;min-width:430px}#ogc-ps .g.h{font-size:8px;color:#7d93ab;text-transform:uppercase;font-weight:700;border-bottom-color:#13233a}#ogc-ps .g>*{text-align:right;font-family:monospace}#ogc-ps .g>:nth-child(-n+2){text-align:left;font-family:Arial,sans-serif}#ogc-ps .g a{color:#9fc4e8;text-decoration:none}#ogc-ps .ft{color:#7d93ab;font-size:9px;margin-top:8px;line-height:1.45}#ogc-ps .ft b{color:#f2c14e;font-weight:400}',
        html: function(cur) {
            const D = this.compute(cur), view = App.Storage.get(this.VIEW_KEY, 'acc') || 'acc', col = App.Storage.getRaw(this.COL_KEY, 'false') === 'true';
            const tab = (k, n) => '<span data-ps-view="' + k + '" class="' + (view === k ? 'on' : '') + '">' + n + '</span>';
            let h = '<style>' + this.css + '</style><div id="ogc-ps"><div class="hd" data-ps-col="1"><span style="color:#3fd8ea;font-size:10px">' + (col ? '▸' : '▾') + '</span><b>🥧 Rozkład punktów</b>'
                + '<div class="tabs">' + tab('acc', 'Konto') + tab('pl', 'Planety') + tab('fl', 'Flota') + tab('bud', 'W budowie') + '</div></div>';
            if (col) return h + '</div>';
            if (view === 'pl') h += this._plHtml(D); else if (view === 'fl') h += this._flHtml(D); else if (view === 'bud') h += this._budHtml(D); else h += this._accHtml(D);
            return h + '</div>';
        },
        _accHtml: function(D) {
            // [v54.952] procenty w <span class="pc"> zamiast <s> — CSS Imperium gry rysuje na <s> czerwone przekreślenie (s::before)
            const v = D.v, sum = D.sum, parts = this.CATS.filter(c => c[0] !== 'unk' || v.unk > 0).map(c => ({ k: c[0], n: c[1], col: c[2], v: v[c[0]] }));
            const src = { lfb: D.cur && D.cur.lfB ? 'ranking' : 'Imperium', lfr: 'ranking', res: 'ranking', ships: D.fromRank && D.lvFull ? 'reszta' : 'z floty', unk: 'ranking − reszta' };
            let t = parts.map(p => '<div class="r"><i style="background:' + p.col + '"></i><span>' + p.n + (src[p.k] ? ' <em>· ' + src[p.k] + '</em>' : '') + '</span><b title="' + this._full(p.v) + '">' + this._f(p.v) + '</b><span class="pc">' + this._pct(p.v, sum) + '</span></div>').join('');
            t += '<div class="r" style="border:0;font-weight:700"><span></span><span style="color:#dbe8f6">Suma' + (D.fromRank ? ' (ranking)' : '') + '</span><b style="color:#5b9dff" title="' + this._full(sum) + '">' + this._f(sum) + '</b><span class="pc">100%</span></div>';
            const pl = (x, w) => x ? (x.d === 0 ? 'bez zmiany miejsca (#' + x.to + ')' : (x.d > 0 ? '+' : '−') + Math.abs(x.d) + ' ' + (Math.abs(x.d) === 1 ? 'miejsce' : 'miejsc') + (x.cut ? ' lub więcej' : '') + ' (#' + D.cur.rTot + ' → #' + x.to + ')') : 'miejsca: zrób migawkę punktów' + w;
            let h = '<div class="bd"><div class="tb">' + t + '</div>' + this._donut(parts, sum, 'punktów') + '</div>'
                + '<div class="kf"><div style="background:rgba(99,224,161,.08);border:1px solid rgba(99,224,161,.3)"><div class="t" style="color:#63e0a1">Niezniszczalne</div><div class="v">' + this._f(D.indes) + ' <span>' + this._pct(D.indes, sum) + '</span></div><div class="s">po utracie floty i obrony: ' + pl(D.lose, '') + '</div></div>'
                + '<div style="background:rgba(242,193,78,.08);border:1px solid rgba(242,193,78,.3)"><div class="t" style="color:#f2c14e">W budowie</div><div class="v">+' + this._f(D.ip) + ' <span>' + this._pct(D.ip, sum) + '</span></div><div class="s">po ukończeniu kolejek: ' + (D.ip > 0 ? pl(D.gain, '') : 'brak kolejek') + '</div></div></div>';
            let warn = '';
            if (!D.haveLv || !D.withMines) warn = ' <b>Brak poziomów budynków — otwórz Imperium i kliknij ⟳. Do tego czasu statki liczone z floty.</b>';
            else if (!D.lvFull) warn = ' <b>Poziomy budynków tylko z ' + D.withMines + ' z ' + D.nAll + ' planet — otwórz Imperium i kliknij ⟳. Do tego czasu statki liczone z floty.</b>';
            else if (D.moonMissing) warn = ' <b>Księżyce: brak danych — otwórz Imperium › Księżyce.</b>';
            if (!D.fromRank) warn += ' <b>Brak migawki punktów — statki liczone z floty, badania = 0.</b>';
            return h + '<div class="ft">Źródła: ranking (dokładne) · Imperium ⟳ (poziomy → koszt ÷ 1000) · statki = suma − reszta.' + warn + '</div>';
        },
        // [55.002] kolejność planet jak w panelu planet gry: z listy na stronie (zapisywana), inaczej ostatnio zapamiętana
        planetOrder: function() {
            const live = Array.prototype.map.call(document.querySelectorAll('#planetList .smallplanet'), el => { const m = /\d+:\d+:\d+/.exec((el.querySelector('.planet-koords') || {}).textContent || ''); return m ? '[' + m[0] + ']' : ''; }).filter(Boolean);
            if (live.length) { const old = App.Storage.get('ogc_planet_order', []) || []; if (JSON.stringify(old) !== JSON.stringify(live)) App.Storage.set('ogc_planet_order', live); return live; }
            const st = App.Storage.get('ogc_planet_order', []); return Array.isArray(st) ? st : [];
        },
        SORT_KEY: 'ogc_ps_sort',
        sortCfg: function() { const s = App.Storage.get(this.SORT_KEY, null); return s && s.k ? s : { k: 'game', dir: 'desc' }; },
        _plHtml: function(D) {
            const gc = 'grid-template-columns:70px minmax(70px,1fr) 58px 58px 58px 54px 62px';
            // [55.002] kolejność jak panel planet w grze (zapamiętana przy każdym widoku listy); planety spoza listy — na końcu, wg sumy
            const ord = this.planetOrder(), pos = c => { const i = ord.indexOf(c); return i < 0 ? 1e9 : i; };
            // [55.003] sortowanie: klik w nagłówek kolumny (drugi klik odwraca), „Koord.” = kolejność z gry; zapamiętane
            const S = this.sortCfg(), dir = S.dir === 'asc' ? 1 : -1, nm = p => String(p.n || this._plName(p.c) || '').toLowerCase();
            const val = { mines: p => p.mines, bld: p => p.bld, lfb: p => p.lfb, def: p => p.def, t: p => p.t };
            const P = D.planets.slice().sort((a, b) => S.k === 'name' ? dir * nm(a).localeCompare(nm(b), 'pl') || (pos(a.c) - pos(b.c))
                : val[S.k] ? dir * (val[S.k](a) - val[S.k](b)) || (pos(a.c) - pos(b.c)) : (pos(a.c) - pos(b.c)) || (b.t - a.t));
            if (!P.length) return '<div class="ft"><b>Brak danych planet — otwórz Imperium i kliknij ⟳.</b></div>';
            const gal = c => { const m = c.match(/(\d+):(\d+):(\d+)/); return m ? 'index.php?page=ingame&component=galaxy&galaxy=' + m[1] + '&system=' + m[2] + '&position=' + m[3] : '#'; };
            const hd = (k, t) => '<span data-ps-sort="' + k + '" class="srt' + (S.k === k ? ' on' : '') + '" title="Sortuj' + (k === 'game' ? ' jak panel planet w grze' : '') + '">' + t + (S.k === k && k !== 'game' ? (S.dir === 'asc' ? ' ▲' : ' ▼') : '') + '</span>';
            let h = '<div class="gt"><div class="g h" style="' + gc + '">' + hd('game', 'Koord.') + hd('name', 'Planeta') + hd('mines', 'Kopalnie') + hd('bld', 'Budynki') + hd('lfb', 'FŻ') + hd('def', 'Obrona') + hd('t', 'Suma') + '</div>';
            P.forEach(p => { h += '<div class="g" style="' + gc + '"><a href="' + gal(p.c) + '">' + p.c + '</a><span>' + this._e(p.n || this._plName(p.c) || '—') + (p.moon ? ' <em style="color:#7d93ab;font-size:8px;font-style:normal">+ księżyc</em>' : '') + '</span>'
                + '<span style="color:#ff9f5a">' + this._f(p.mines) + '</span><span style="color:#5b9dff">' + this._f(p.bld) + '</span><span style="color:#3fd8ea">' + this._f(p.lfb) + '</span><span style="color:#63e0a1">' + this._f(p.def) + '</span><b style="color:#fff" title="' + this._full(p.t) + '">' + this._f(p.t) + '</b></div>'; });
            // [v54.952] ostrzeżenie, gdy Imperium zapisało poziomy tylko z części planet
            const miss = D.nAll && D.withMines < D.nAll ? ' <b>Poziomy budynków tylko z ' + D.withMines + ' z ' + D.nAll + ' planet — otwórz Imperium i kliknij ⟳.</b>' : '';
            return h + '</div><div class="ft">' + (miss ? miss.trim() + '<br>' : '') + 'Punkty planety razem z jej księżycem, z poziomów w Imperium (koszt ÷ 1000). Badania i flota są wspólne dla konta — patrz Konto / Flota.</div>';
        },
        // [55.022] Zakładka „W budowie”: wszystkie pozycje z kolejek (budynki, FŻ, badania, stocznia) — planeta, element, poziomy / sztuki, punkty, koniec.
        _budHtml: function(D) {
            const st = App.Storage.get('ogc_in_production_v1', null) || {}, it = st.items || {}, now = Date.now(), P = App.Features.Passive, srv = P && P._srvNowMs ? P._srvNowMs() : now;
            const L = Object.keys(it).map(k => it[k]).filter(x => x && !(x.seenAt && now - x.seenAt > 7 * 86400000)).sort((a, b) => (b.points || 0) - (a.points || 0));
            if (!L.length) return '<div class="ft"><b>Brak kolejek — kliknij ⟳ Imperium (pobiera kolejki wszystkich planet) albo wejdź na Budynki / Badania / Stocznię planety.</b></div>';
            const R = App.Storage.get('ogc_planet_resources', {}) || {}, acc = c => !c || c === '[konto]', nm = c => !acc(c) ? (R[c] || {}).name || '' : 'konto (badania)';   // [55.023] badania mają coords „[konto]” — bez „[konto] [konto]”
            const left = ms => { const sec = Math.max(0, Math.round(ms / 1000)), d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60); return d ? d + 'd ' + h + 'h' : h ? h + 'h ' + m + 'm' : m + 'm'; };
            const KIND = { supplies: 'Budynek', facilities: 'Budynek', lfbuildings: 'Budynek FŻ', lfresearch: 'Badanie FŻ', research: 'Badanie', ship: 'Statki', defense: 'Obrona' };
            const sum = L.reduce((a, x) => a + (+x.points || 0), 0), gc = 'grid-template-columns:minmax(70px,1fr) minmax(90px,1.4fr) 62px 66px 52px';
            let h = '<div class="tb gt" style="margin:0"><div class="g h" style="' + gc + '"><span>Planeta</span><span>Element</span><span>Poziom</span><span>Punkty</span><span>Koniec</span></div>';
            L.forEach(x => { h += '<div class="g" style="' + gc + '"><span title="' + this._e(acc(x.coords) ? 'konto (badania)' : x.coords) + '">' + this._e(nm(x.coords) || x.coords) + (acc(x.coords) ? '' : ' <span style="color:#5d7188">' + this._e(x.coords) + '</span>') + '</span>'
                + '<span><span style="color:#8298af">' + this._e(KIND[x.component] || '') + '</span> ' + this._e(x.name || ('#' + x.id)) + '</span>'
                + '<span>' + (x.toLevel ? x.fromLevel + '→' + x.toLevel : x.count ? '×' + this._full(x.count) : '—') + '</span>'
                + '<span style="color:#63e0a1">' + (x.points ? '+' + this._f(x.points) : '—') + '</span><span>' + (x.finishAt > srv ? left(x.finishAt - srv) : '—') + '</span></div>'; });
            return h + '</div><div class="ft">Razem w kolejkach: <span style="color:#63e0a1">+' + this._f(sum) + ' pkt</span> · ' + L.length + ' pozycji · źródło: kolejki gry (⟳ Imperium) i strony planet.</div>';
        },
        _flHtml: function(D) {
            const F = D.fleet; if (!F.rows.length) return '<div class="ft"><b>Brak danych floty — otwórz Imperium i kliknij ⟳ (albo wejdź na Flotę na każdej planecie).</b></div>';
            const pal = ['#ff6b7a', '#ff9f5a', '#f2c14e', '#63e0a1', '#3fd8ea', '#5b9dff', '#a97bff', '#8298af'];
            const parts = F.rows.map((r, i) => ({ v: r.p, col: pal[Math.min(i, pal.length - 1)] }));
            const gc = 'grid-template-columns:10px minmax(80px,1fr) 62px 54px 62px 56px 44px';
            let h = '<div class="bd"><div class="tb gt" style="margin:0"><div class="g h" style="' + gc + '"><span></span><span>Statek</span><span>Na planetach</span><span>W locie</span><span>Razem</span><span>Punkty</span><span>%</span></div>';
            F.rows.forEach((r, i) => { h += '<div class="g" style="' + gc + '"><i style="width:9px;height:9px;border-radius:50%;background:' + parts[i].col + '"></i><span>' + this._e(r.name) + '</span><span>' + this._full(r.home) + '</span><span style="color:' + (r.air ? '#3fd8ea' : '#3a5a72') + '">' + (r.air ? this._full(r.air) : '—') + '</span><b style="color:#fff">' + this._full(r.n) + '</b><span>' + this._f(r.p) + '</span><span style="color:#9fb4ca">' + this._pct(r.p, F.pts) + '</span></div>'; });
            h += '</div>' + this._donut(parts, F.pts, 'pkt floty') + '</div>';
            // [v54.952] porównanie z rankingiem tylko przy pełnych poziomach budynków — inaczej różnica to brakujące budynki, nie flota
            const cmp = D.fromRank && D.lvFull, diff = cmp ? D.v.ships - F.pts : 0;
            return h + '<div class="ft">Policzone z floty: <span style="color:#fff">' + this._f(F.pts) + '</span>' + (D.fromRank && !D.lvFull ? ' · porównanie z rankingiem po wczytaniu poziomów budynków ze wszystkich planet (Imperium ⟳)' : '') + (cmp ? ' · wg rankingu (reszta): <span style="color:#fff">' + this._f(D.v.ships) + '</span>' + (Math.abs(diff) > Math.max(1000, F.pts * 0.03) ? ' <b>— różnica ' + this._f(diff) + ': część floty nieodczytana (wejdź na Flotę na planetach/księżycach albo ⟳ w Imperium).</b>' : '') : '')
                + '<br>Na planetach: ⟳ Imperium / strona Floty · w locie: lista zdarzeń.</div>';
        },
        // podpięcie kliknięć po każdym renderze okna (render = przerysowanie okna Analizy konta)
        bind: function(root, render) {
            const box = root && root.querySelector('#ogc-ps'); if (!box) return;
            box.addEventListener('click', e => {
                const t = e.target.closest('[data-ps-view]');
                if (t) { e.stopPropagation(); App.Storage.set(this.VIEW_KEY, t.getAttribute('data-ps-view')); App.Storage.setRaw(this.COL_KEY, 'false'); render(); return; }
                const so = e.target.closest('[data-ps-sort]');   // [55.003] sortowanie planet
                if (so) { e.stopPropagation(); const k = so.getAttribute('data-ps-sort'), cur = this.sortCfg(); App.Storage.set(this.SORT_KEY, { k: k, dir: cur.k === k ? (cur.dir === 'asc' ? 'desc' : 'asc') : (k === 'name' ? 'asc' : 'desc') }); render(); return; }
                if (e.target.closest('[data-ps-col]')) { App.Storage.setRaw(this.COL_KEY, App.Storage.getRaw(this.COL_KEY, 'false') === 'true' ? 'false' : 'true'); render(); }
            });
        }
    };
