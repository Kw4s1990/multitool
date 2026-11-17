    // ============================================================
    // [v54.895] TABELA RAPORTÓW SZPIEGOWSKICH (Tryb Pro, etap 3 — własne wykonanie w stylu MT, bez kodu OGLight):
    //   Wiadomości → Szpieguj: nad listą raportów tabela — wiek (licznik), aktywność, współrzędne (🌙 księżyc), gracz ze statusem,
    //   łup, MT / DT potrzebne na łup (liczby z dymka gry, zapas: ładowność z Opcji), flota, obrona; sortowanie klikiem w nagłówek; suma łupu.
    //   Dane wyłącznie z raportów na stronie (div.rawMessageData). Linki: „⚔” i liczby MT / DT = zwykłe linki gry do Floty
    //   (gra sama wpisuje statki z am202 / am203) — skrypt niczego nie wysyła. Zapis „kiedy szpiegowano” (ogc_spy_seen) do Galaktyki.
    //   Włączenie: Opcje → „Tabela raportów szpiegowskich MT” (zastępuje tabelę OGLight, jeśli jest).
    // ============================================================
    App.SpyTable = {
        KEY: 'ogc_spy_mt', SEEN_KEY: 'ogc_spy_seen', SORT_KEY: 'ogc_spy_sort',
        on: function() { return App.Storage.getBool(this.KEY, false); },
        _json: function(s, d) { try { return s ? JSON.parse(s) : d; } catch (_) { return d; } },
        _now: function() { const P = App.Features && App.Features.Passive; return (P && P._srvNowMs && P._srvNowMs()) || Date.now(); },
        // Raporty z bieżącej strony wiadomości.
        reports: function() {
            const out = []; document.querySelectorAll('.messagesHolder .msg[data-msg-id], #messages .msg[data-msg-id]').forEach(m => {
                const r = m.querySelector('.rawMessageData'); if (!r || !r.hasAttribute('data-raw-resources') || !r.hasAttribute('data-raw-loot')) return;
                const g = k => r.getAttribute('data-raw-' + k), n = k => parseFloat(g(k)) || 0, co = String(g('coordinates') || ''), moon = g('targetplanettype') === '3';
                const res = n('resources'), lootPct = n('loot'), loot = Math.floor(res * lootPct / 100);
                const tip = String((m.querySelector('.resourcesTotal') || { getAttribute: () => '' }).getAttribute('data-tooltip-title') || '');
                const am = k => { const x = new RegExp('am' + k + '=(\\d+)').exec(tip); return x ? +x[1] : null; };
                const st = this._json(g('playerstatus'), []);
                out.push({ id: m.getAttribute('data-msg-id'), coords: co, moon: moon, name: g('playername') || '', st: Array.isArray(st) ? st : [], ts: n('timestamp') * 1000, act: n('activity'),
                    res: res, lootPct: lootPct, loot: loot, m: n('metal'), c: n('crystal'), d: n('deuterium'), fleet: n('fleetvalue'), def: n('defensevalue'), counter: n('counterespionagechance'),
                    mt: am(202), dt: am(203), hidden: g('hiddenships') === '1' || g('hiddendef') === '1' });
            });
            return out;
        },
        // MT / DT na łup: z dymka gry, a gdy go brak — z ładowności (DT z Opcji, MT = DT / 5).
        ships: function(r) {
            const dt = parseInt(String(localStorage.getItem('ogc_dt_cap') || '').replace(/\D/g, ''), 10) || 25000;
            return { mt: r.mt != null ? r.mt : Math.ceil(r.loot / Math.round(dt / 5)), dt: r.dt != null ? r.dt : Math.ceil(r.loot / dt) };
        },
        _remember: function(list) {
            try { const S = App.Storage.get(this.SEEN_KEY, {}) || {}; let ch = false; const old = Date.now() - 7 * 86400000;
                list.forEach(r => { const k = r.coords + (r.moon ? 'm' : ''); if (!S[k] || S[k] < r.ts) { S[k] = r.ts; ch = true; } });
                Object.keys(S).forEach(k => { if (S[k] < old) { delete S[k]; ch = true; } }); if (ch) App.Storage.set(this.SEEN_KEY, S); } catch (_) { /* dodatek */ }
        },
        _f: function(v) { v = Math.max(0, v || 0); return v >= 1e9 ? (v / 1e9).toFixed(2) + 'G' : v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(1) + 'k' : String(Math.floor(v)); },
        _age: function(ts) { const s = Math.max(0, Math.floor((this._now() - ts) / 1000)), m = Math.floor(s / 60); return m >= 1440 ? Math.floor(m / 1440) + 'd' : m >= 60 ? Math.floor(m / 60) + 'g ' + (m % 60) + 'm' : m >= 1 ? m + 'm' : s + 's'; },
        _sort: function() { const s = App.Storage.get(this.SORT_KEY, null); return s && s.k ? s : { k: 'loot', dir: -1 }; },
        render: function() {
            try {
                const holder = document.querySelector('.messagesHolder'); let el = document.getElementById('ogc-spy');
                const list = holder ? this.reports() : [];
                if (!this.on() || !list.length) { if (el) el.remove(); document.body.classList.remove('ogc-spy-mt'); return; }
                this._remember(list); document.body.classList.add('ogc-spy-mt');
                if (!el) { el = document.createElement('div'); el.id = 'ogc-spy'; el.addEventListener('click', e => { const h = e.target.closest && e.target.closest('[data-sk]'); if (!h) return; const s = this._sort(), k = h.getAttribute('data-sk');
                    App.Storage.set(this.SORT_KEY, { k: k, dir: s.k === k ? -s.dir : (k === 'coords' || k === 'name' ? 1 : -1) }); this.render(); }); }
                if (el.nextElementSibling !== holder) holder.parentNode.insertBefore(el, holder);
                const S = this._sort(), key = { loot: r => r.loot, age: r => -r.ts, fleet: r => r.fleet, def: r => r.def, coords: r => r.coords.split(':').map(x => String(x).padStart(3, '0')).join(''), name: r => r.name.toLowerCase(), act: r => r.act < 0 ? 999 : r.act }[S.k] || (r => r.loot);
                list.sort((a, b) => { const x = key(a), y = key(b); return (x > y ? 1 : x < y ? -1 : 0) * S.dir; });
                const base = location.origin + location.pathname.replace(/index\.php.*/, ''), esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
                const ST = { longinactive: ['I', '#7d8b99', 'nieaktywny 28+ dni'], inactive: ['i', '#a9b6c3', 'nieaktywny 7+ dni'], honorableTarget: ['ph', '#f2c14e', 'zacny cel (+50% łupu)'], vacation: ['u', '#7fb4ff', 'urlop'], noob: ['n', '#63e0a1', 'słaby gracz'], strong: ['s', '#ff6b6b', 'silny gracz'], outlaw: ['o', '#ff6b6b', 'wyjęty spod prawa'], banned: ['b', '#ff6b6b', 'zbanowany'] };
                const H = (k, t, cls) => '<th data-sk="' + k + '" class="' + (cls || '') + '">' + t + (S.k === k ? (S.dir > 0 ? ' ▲' : ' ▼') : '') + '</th>';
                let sum = 0;
                const rows = list.map((r, i) => { sum += r.loot; const [g, s, p] = r.coords.split(':'), sh = this.ships(r), t = r.moon ? 3 : 1;
                    const fl = 'index.php?page=ingame&component=fleetdispatch&galaxy=' + g + '&system=' + s + '&position=' + p + '&type=' + t + '&mission=1';
                    const stH = r.st.map(x => ST[x] ? '<span title="' + ST[x][2] + '" style="color:' + ST[x][1] + '">' + ST[x][0] + '</span>' : '').join(' ');
                    const nmCol = r.st.indexOf('longinactive') >= 0 ? '#7d8b99' : r.st.indexOf('inactive') >= 0 ? '#a9b6c3' : '#dce9f6';
                    return '<tr><td class="n">' + (i + 1) + '</td><td data-ts="' + r.ts + '" title="' + esc(new Date(r.ts).toLocaleString('pl-PL')) + '">' + this._age(r.ts) + '</td>'
                        + '<td style="color:' + (r.act >= 0 && r.act <= 15 ? '#ff6b6b' : r.act > 15 ? '#f2c14e' : '#5d7188') + '">' + (r.act >= 0 ? (r.act <= 15 ? '*' : r.act + 'm') : '—') + '</td>'
                        + '<td><a href="' + base + 'index.php?page=ingame&component=galaxy&galaxy=' + g + '&system=' + s + '&position=' + p + '">' + esc(r.coords) + '</a>' + (r.moon ? ' 🌙' : '') + '</td>'
                        + '<td><span style="color:' + nmCol + '">' + esc(r.name) + '</span> ' + stH + '</td>'
                        + '<td class="r lo" title="' + esc('Surowce ' + this._f(r.res) + ' × ' + r.lootPct + '% — metal ' + this._f(r.m) + ', kryształ ' + this._f(r.c) + ', deuter ' + this._f(r.d)) + '">' + this._f(r.loot) + '</td>'
                        + '<td class="r"><a href="' + base + fl + '&am202=' + sh.mt + '" title="Flota z ' + sh.mt + ' MT (gra wpisze statki)">' + sh.mt + '</a> / <a href="' + base + fl + '&am203=' + sh.dt + '" title="Flota z ' + sh.dt + ' DT (gra wpisze statki)">' + sh.dt + '</a></td>'
                        + '<td class="r" style="color:' + (r.fleet > 0 ? '#ff9f6b' : '#5d7188') + '">' + this._f(r.fleet) + '</td><td class="r" style="color:' + (r.def > 0 ? '#ff9f6b' : '#5d7188') + '">' + this._f(r.def) + '</td>'
                        + '<td class="c"><a href="' + base + fl + '" title="Atakuj (Flota z celem)">⚔</a></td></tr>'; }).join('');
                el.innerHTML = '<style>body.ogc-spy-mt .ogl_spytable{display:none!important}#ogc-spy{margin:6px 0 8px;border:1px solid #1c3450;border-radius:8px;background:#0d1520;color:#cbdcf0;font:12px Arial,sans-serif;overflow-x:auto}'
                    + '#ogc-spy table{width:100%;border-collapse:collapse}#ogc-spy th{color:#8298af;font-weight:600;font-size:11px;padding:5px 6px;text-align:left;cursor:pointer;white-space:nowrap;border-bottom:1px solid #1c3450}#ogc-spy th.r,#ogc-spy td.r{text-align:right}#ogc-spy td.c,#ogc-spy th.c{text-align:center}'
                    + '#ogc-spy td{padding:3px 6px;border-bottom:1px solid #132235;white-space:nowrap;font-variant-numeric:tabular-nums}#ogc-spy tr:hover td{background:#13233a}#ogc-spy td.n{color:#5d7188}#ogc-spy td.lo{color:#63e0a1;font-weight:700}#ogc-spy a{color:#8fe9f3;text-decoration:none}#ogc-spy a:hover{text-decoration:underline}'
                    + '#ogc-spy .sum td{border:0;color:#f2c14e;font-weight:700}</style>'
                    + '<table><tr><th>#</th>' + H('age', '⏱ wiek') + H('act', 'akt.') + H('coords', 'współrzędne') + H('name', 'gracz') + H('loot', 'łup', 'r') + '<th class="r" title="Ile MT / DT na łup — klik otwiera Flotę z wpisanymi statkami">MT / DT</th>' + H('fleet', 'flota', 'r') + H('def', 'obrona', 'r') + '<th class="c"></th></tr>'
                    + rows + '<tr class="sum"><td></td><td colspan="4">Suma łupu (' + list.length + ' raportów)</td><td class="r">' + this._f(sum) + '</td><td colspan="4"></td></tr></table>';
            } catch (e) { App.Logger.error('SpyTable.render', e); }
        },
        _tick: function() { const el = document.getElementById('ogc-spy'); if (!el) return; el.querySelectorAll('[data-ts]').forEach(x => { x.textContent = this._age(+x.getAttribute('data-ts')); }); },
        setup: function() {
            try { if (!/component=messages/i.test(location.href)) return;
                const box = document.getElementById('messagescomponent') || document.body; let busy = false;
                new MutationObserver(App.Utils.debounce(() => { if (busy) return; busy = true; try { this.render(); } finally { setTimeout(() => { busy = false; }, 50); } }, 300)).observe(box, { childList: true, subtree: true });
                this.render(); setInterval(() => { if (!document.hidden) this._tick(); }, 15000);
            } catch (e) { App.Logger.error('SpyTable.setup', e); }
        }
    };
