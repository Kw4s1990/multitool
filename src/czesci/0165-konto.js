    // ============================================================
    // [v54.929] 🏛 KONTO — podsumowanie konta z belki listy planet MT (odpowiednik „Account summary” z OGLight, w stylu MT).
    //   Zakładki: Imperium (punkty i miejsca, udział kategorii, kopalnie, produkcja, kluczowe badania), Produkcja (tabela planet),
    //   Planety i Księżyce (budynki / statki / obrona). Tylko dane, które skrypt już ma — „⟳ Odśwież” na belce pobiera Imperium.
    // ============================================================
    App.AccountView = {
        TAB_KEY: 'ogc_acc_tab',
        BLD: { 1: 'Metal', 2: 'Kryszt.', 3: 'Deuter', 4: 'El. słon.', 12: 'Fuzja', 14: 'Roboty', 15: 'Nanity', 21: 'Stocznia', 22: 'Mag. M', 23: 'Mag. K', 24: 'Zb. D', 31: 'Lab.', 33: 'Terraf.', 34: 'Depozyt', 36: 'Dok', 44: 'Silos' },
        MBLD: { 14: 'Roboty', 21: 'Stocznia', 22: 'Mag. M', 23: 'Mag. K', 24: 'Zb. D', 41: 'Baza', 42: 'Falanga', 43: 'Brama' },
        SHIPS: { 202: 'MT', 203: 'DT', 204: 'LM', 205: 'CM', 206: 'Krąż.', 207: 'OW', 215: 'Panc.', 211: 'Bomb.', 213: 'Niszcz.', 214: 'GŚ', 218: 'Rozpr.', 219: 'Pionier', 208: 'Kolon.', 209: 'Recykl.', 210: 'Sonda', 212: 'Sat.', 217: 'Pełz.' },
        DEF: { 401: 'WR', 402: 'LL', 403: 'CL', 404: 'Gauss', 405: 'Jon.', 406: 'Plazm.', 407: 'MPO', 408: 'DPO', 502: 'Antyr.', 503: 'Rak. MP' },
        _esc: s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])),
        _k: function(v) { v = +v || 0; const a = Math.abs(v); return a >= 1e9 ? (v / 1e9).toFixed(2) + 'G' : a >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : a >= 1e3 ? Math.round(v / 1e3) + 'k' : String(Math.round(v)); },
        _n: v => Math.round(+v || 0).toLocaleString('pl-PL'),
        _gn: function(id, fb) { return (App.Utils.gameName && App.Utils.gameName(id)) || fb; },
        css: '#ogc-acc{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:100001;width:min(680px,96vw);max-height:86vh;display:flex;flex-direction:column;background:#0d1520;border:1px solid #1c3450;border-radius:10px;box-shadow:0 10px 40px rgba(0,0,0,.7);font:12px Arial,sans-serif;color:#cbdcf0}'
            + '#ogc-acc .ah{display:flex;align-items:center;gap:8px;padding:9px 12px;border-bottom:1px solid #1c3450;font-weight:700;color:#5b9dff}#ogc-acc .ah .x{margin-left:auto;cursor:pointer;color:#8298af;font-size:16px}'
            + '#ogc-acc .at{display:flex;flex-wrap:wrap;gap:4px;padding:8px 12px 0}#ogc-acc .at span{cursor:pointer;padding:4px 9px;border:1px solid #1c3450;border-radius:6px;color:#8298af;font-size:11px}#ogc-acc .at span.on{background:#13233a;color:#8fe9f3;border-color:rgba(70,210,235,.45)}'
            + '#ogc-acc .ab{padding:10px 12px 12px;overflow:auto}#ogc-acc .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}'
            + '#ogc-acc .card{background:#111c2a;border:1px solid #1c3450;border-radius:8px;padding:8px 10px}#ogc-acc .card .t{color:#8298af;font-size:10px;text-transform:uppercase;letter-spacing:.5px}#ogc-acc .card .v{font-size:16px;font-weight:700;color:#fff;margin-top:2px}#ogc-acc .card .r{color:#f2c14e;font-size:11px}'
            + '#ogc-acc .bars{display:flex;align-items:flex-end;gap:8px;height:70px;margin:12px 0 4px;padding:0 4px;border-bottom:1px solid #1c3450}#ogc-acc .bars div{flex:1;background:linear-gradient(#5b9dff,#2a5a9a);border-radius:4px 4px 0 0;position:relative;min-height:2px}'
            + '#ogc-acc .bars div b{position:absolute;top:-15px;left:0;right:0;text-align:center;font-size:10px;color:#cbdcf0}#ogc-acc .bl{display:flex;gap:8px;padding:0 4px;font-size:10px;color:#8298af}#ogc-acc .bl span{flex:1;text-align:center}'
            + '#ogc-acc h4{margin:14px 0 6px;color:#8fe9f3;font-size:11px;text-transform:uppercase;letter-spacing:.5px}#ogc-acc .chips{display:flex;flex-wrap:wrap;gap:5px}#ogc-acc .chips span{background:#111c2a;border:1px solid #1c3450;border-radius:5px;padding:3px 7px;font-size:11px}#ogc-acc .chips b{color:#fff}'
            + '#ogc-acc table{border-collapse:collapse;width:100%;font-size:11px;white-space:nowrap}#ogc-acc th{position:sticky;top:0;background:#13233a;color:#8298af;font-weight:400;padding:4px 6px;text-align:right}#ogc-acc th:first-child,#ogc-acc td:first-child{text-align:left}'
            + '#ogc-acc td{padding:3px 6px;text-align:right;border-bottom:1px solid #15243a}#ogc-acc td.z{color:#3a4a5c}#ogc-acc tr.sum td{color:#fff;font-weight:700;border-top:1px solid #1c3450}#ogc-acc .m{color:#c9d3df}#ogc-acc .c{color:#7fb4ff}#ogc-acc .d{color:#63e0a1}#ogc-acc .hint{color:#5d7188;font-size:10px;margin-top:8px}',
        planets: function() { return App.Features.AccountExport && App.Features.AccountExport.planets ? App.Features.AccountExport.planets() : []; },
        open: function(tab) {
            try {
                if (!document.getElementById('ogc-acc-css')) { const st = document.createElement('style'); st.id = 'ogc-acc-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); }
                let el = document.getElementById('ogc-acc');
                if (!el) { el = document.createElement('div'); el.id = 'ogc-acc'; document.body.appendChild(el);
                    el.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-at], .x'); if (!t) return; if (t.classList.contains('x')) { el.remove(); return; } this.open(t.getAttribute('data-at')); }); }
                tab = tab || App.Storage.getRaw(this.TAB_KEY, 'empire') || 'empire'; App.Storage.setRaw(this.TAB_KEY, tab);
                const T = [['empire', '🏛 Imperium'], ['prod', '🏭 Produkcja'], ['pb', '🪐 Planety: budynki'], ['ps', '🚀 Planety: statki'], ['pd', '🛡 Planety: obrona'], ['mb', '🌙 Księżyce: budynki'], ['ms', '🌙 Księżyce: statki']];
                const body = tab === 'prod' ? this.prod() : /^[pm][bsd]$/.test(tab) ? this.grid(tab) : this.empire();
                el.innerHTML = '<div class="ah">🏛 Podsumowanie konta<span class="x" title="Zamknij">✖</span></div><div class="at">' + T.map(x => '<span data-at="' + x[0] + '"' + (x[0] === tab ? ' class="on"' : '') + '>' + x[1] + '</span>').join('') + '</div><div class="ab">' + body + '</div>';
            } catch (e) { App.Logger.error('AccountView.open', e); }
        },
        empire: function() {
            const log = App.Storage.get('ogc_points_log', []) || [], e = Array.isArray(log) && log.length ? log[log.length - 1] : null, P = this.planets();
            let h = '';
            if (e) {
                const C = [['Ogółem', e.total, e.rTot], ['Ekonomia', e.eco, e.rEco], ['Badania', e.res, e.rRes], ['Wojsko', e.mil, e.rMil], ['FŻ budynki', e.lfB, e.rLfB], ['FŻ badania', e.lfR, e.rLfR]].filter(x => x[1]);
                h += '<div class="cards">' + C.map(x => '<div class="card"><div class="t">' + x[0] + '</div><div class="v">' + this._k(x[1]) + '</div><div class="r">' + (x[2] ? '#' + this._n(x[2]) : '') + '</div></div>').join('') + '</div>';
                const parts = [['Ekon.', e.eco], ['Bad.', e.res], ['Wojsko', e.mil], ['FŻ', (e.lfB || 0) + (e.lfR || 0)]].filter(x => x[1] > 0), tot = parts.reduce((a, x) => a + x[1], 0) || 1;
                h += '<div class="bars">' + parts.map(x => '<div style="height:' + Math.max(3, Math.round(x[1] / tot * 100)) + '%"><b>' + Math.round(x[1] / tot * 100) + '%</b></div>').join('') + '</div><div class="bl">' + parts.map(x => '<span>' + x[0] + '</span>').join('') + '</div>';
            } else h += '<div class="hint">Brak migawki punktów — otwórz Analizę konta, skrypt sam ją zrobi.</div>';
            const kn = P.filter(p => p.known), avg = k => kn.length ? (kn.reduce((a, p) => a + p[k], 0) / kn.length).toFixed(1) : '—', sum = k => P.reduce((a, p) => a + (p[k] || 0), 0);
            h += '<h4>Kopalnie i produkcja (' + P.length + ' planet)</h4><div class="chips"><span class="m">Metal śr. <b>' + avg('m') + '</b></span><span class="c">Kryształ śr. <b>' + avg('c') + '</b></span><span class="d">Deuter śr. <b>' + avg('d') + '</b></span>'
                + '<span class="m">+' + this._k(sum('pm')) + ' / dobę</span><span class="c">+' + this._k(sum('pc')) + ' / dobę</span><span class="d">+' + this._k(sum('pd')) + ' / dobę</span></div>';
            const rl = App.Storage.get('ogc_research_levels', {}) || {}, R = (App.Features.AccountExport && App.Features.AccountExport.RESEARCH) || [];
            const pick = keys => R.filter(x => keys.indexOf(x[0]) >= 0 && rl[x[0]] != null).map(x => '<span>' + this._esc(this._gn(x[1], x[2])) + ' <b>' + rl[x[0]] + '</b></span>').join('');
            const eco = pick(['energy_tech', 'plasma_tech', 'astro', 'irn']), mil = pick(['weapons', 'shields', 'armor', 'comb_drive', 'imp_drive', 'hyper_drive']);
            if (eco) h += '<h4>Gospodarka</h4><div class="chips">' + eco + '</div>';
            if (mil) h += '<h4>Wojsko i napędy</h4><div class="chips">' + mil + '</div>';
            const L = App.Storage.get('ogc_amort_lft', null) || {}, Tt = L.totals || {};
            if (Tt.m != null || Tt.c != null || Tt.d != null) { const pc = v => '+' + (Math.round((+v || 0) * 100) / 100) + '%'; h += '<h4>Formy życia — bonusy produkcji</h4><div class="chips"><span class="m">Metal <b>' + pc(Tt.m) + '</b></span><span class="c">Kryształ <b>' + pc(Tt.c) + '</b></span><span class="d">Deuter <b>' + pc(Tt.d) + '</b></span></div>'; }
            return h + '<div class="hint">Dane: Imperium (⟳ Odśwież na belce), Analiza konta, Badania, Formy życia → Bonusy.</div>';
        },
        prod: function() {
            const P = this.planets(), pr = App.Storage.get('ogc_planet_resources', {}) || {}; if (!P.length) return '<div class="hint">Brak danych — ⟳ Odśwież na belce.</div>';
            let h = '<table><tr><th>Planeta</th><th>Pola</th><th>T°C</th><th class="m">M</th><th class="c">K</th><th class="d">D</th><th class="m">M / dobę</th><th class="c">K / dobę</th><th class="d">D / dobę</th></tr>';
            const t = { pm: 0, pc: 0, pd: 0 };
            P.forEach(p => { const f = (pr[p.coords] || {}).fields; t.pm += p.pm; t.pc += p.pc; t.pd += p.pd;
                h += '<tr><td>' + this._esc(p.coords) + ' ' + this._esc(p.name) + '</td><td>' + (f ? f[0] + '/' + f[1] : '—') + '</td><td>' + (p.temp != null ? p.temp : '—') + '</td><td class="m">' + (p.known ? p.m : '—') + '</td><td class="c">' + (p.known ? p.c : '—') + '</td><td class="d">' + (p.known ? p.d : '—') + '</td>'
                    + '<td class="m">' + this._k(p.pm) + '</td><td class="c">' + this._k(p.pc) + '</td><td class="d">' + this._k(p.pd) + '</td></tr>'; });
            return h + '<tr class="sum"><td>Razem</td><td></td><td></td><td></td><td></td><td></td><td class="m">' + this._k(t.pm) + '</td><td class="c">' + this._k(t.pc) + '</td><td class="d">' + this._k(t.pd) + '</td></tr></table>';
        },
        grid: function(tab) {
            const moon = tab[0] === 'm', kind = tab[1], P = this.planets(), pr = App.Storage.get('ogc_planet_resources', {}) || {}, fb = App.Storage.get('ogc_fleet_by_planet', {}) || {};
            const MAP = kind === 'b' ? (moon ? this.MBLD : this.BLD) : kind === 's' ? this.SHIPS : this.DEF;
            const rows = P.map(p => { const key = p.coords + (moon ? 'm' : ''), r = pr[key] || {}; if (moon && !pr[key] && !fb[key]) return null;
                const src = kind === 'b' ? (r.bld || {}) : kind === 'd' ? (r.def || {}) : (fb[key] || {}); return { p: p, v: src }; }).filter(Boolean);
            if (!rows.length) return '<div class="hint">Brak danych' + (moon ? ' o księżycach' : '') + ' — ⟳ Odśwież na belce (Imperium)' + (kind === 's' ? ' albo otwórz Flotę planet' : '') + '.</div>';
            const ids = Object.keys(MAP).filter(id => rows.some(x => (+x.v[id] || 0) > 0)); if (!ids.length) return '<div class="hint">Nic do pokazania.</div>';
            const tot = {}; let h = '<table><tr><th>' + (moon ? 'Księżyc' : 'Planeta') + '</th>' + ids.map(id => '<th title="' + this._esc(this._gn(id, MAP[id])) + '">' + MAP[id] + '</th>').join('') + '</tr>';
            rows.forEach(x => { h += '<tr><td>' + this._esc(x.p.coords) + ' ' + this._esc(x.p.name) + '</td>' + ids.map(id => { const v = +x.v[id] || 0; tot[id] = (tot[id] || 0) + v; return '<td' + (v ? '' : ' class="z"') + '>' + (kind === 'b' ? v : this._n(v)) + '</td>'; }).join('') + '</tr>'; });
            return h + (kind === 'b' ? '' : '<tr class="sum"><td>Razem</td>' + ids.map(id => '<td>' + this._n(tot[id]) + '</td>').join('') + '</tr>') + '</table>';
        }
    };

