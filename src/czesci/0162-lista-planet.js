    // ============================================================
    // [v54.888] LISTA PLANET — STYL MT (makieta B): zamiast listy planet gry (także tej przerobionej przez OGLight)
    //   nasza lista: nazwa, współrzędne, metal / kryształ / deuter z paskami zapełnienia magazynów
    //   (żółty od 90%, czerwony pełny), budowa w toku, księżyc, floty w locie, suma surowców + produkcja/dobę + MSU,
    //   ⏱ aktywność: czas od ostatniej wizyty na planecie / księżycu (ogc_planet_visits).
    //   Przełącznik: Opcje → „Lista planet w stylu MT” (wyłączone = styl gry / OGLight, nic nie zmieniamy).
    //   Lista gry zostaje w stronie (tylko ukryta) — OGLight i gra dalej na niej działają; my czytamy z niej planety i linki.
    //   Klik = zwykły link gry do planety / księżyca (niczego nie wysyła). Dane: ogc_planet_resources (Imperium, odwiedzone planety).
    // ============================================================
    App.PlanetList = {
        KEY: 'ogc_planet_style_mt', WARN: 0.9, VISIT_KEY: 'ogc_planet_visits',
        // [v54.888] Aktywność: kiedy ostatnio była otwarta dana planeta / księżyc (zapis przy każdym wejściu na stronę gry).
        _visit: function() {
            try { const co = (document.querySelector('meta[name="ogame-planet-coordinates"]') || {}).content, ty = (document.querySelector('meta[name="ogame-planet-type"]') || {}).content; if (!co) return;
                const v = App.Storage.get(this.VISIT_KEY, {}) || {}; v['[' + co + ']' + (ty === 'moon' ? 'm' : '')] = Date.now(); App.Storage.set(this.VISIT_KEY, v); } catch (_) { /* dodatek */ }
        },
        // [v54.889] Pojemność magazynów bieżącej planety / księżyca z dymków surowców gry („Pojemność magazynu” = 2. wiersz).
        _capture: function() {
            try { const co = (document.querySelector('meta[name="ogame-planet-coordinates"]') || {}).content, ty = (document.querySelector('meta[name="ogame-planet-type"]') || {}).content; if (!co) return;
                const cap = {}; let any = false;
                [['m', 'metal_box'], ['c', 'crystal_box'], ['d', 'deuterium_box']].forEach(([k, id]) => { const el = document.getElementById(id); if (!el) return;
                    const t = String(el.getAttribute('data-tooltip-title') || el.getAttribute('title') || ''), nums = [];
                    t.replace(/<td[^>]*>(?:\s*<[^>]+>)*\s*([+\-]?[\d.,\s\u00a0]+)/g, (_, n) => { nums.push(parseInt(String(n).replace(/[^\d]/g, ''), 10) || 0); return _; });
                    if (nums.length >= 3 && nums[1] > 0) { cap[k] = nums[1]; any = true; } });
                if (!any) return; const key = '[' + co + ']' + (ty === 'moon' ? 'm' : ''), R = App.Storage.get('ogc_planet_resources', {}) || {};
                R[key] = Object.assign({}, R[key] || {}, { cap: cap, capTs: Date.now() }); if (ty === 'moon') R[key].isMoon = true; App.Storage.set('ogc_planet_resources', R);
            } catch (e) { App.Logger.error('PlanetList.capture', e); }
        },
        // [v54.889] ⟳ Odśwież: to samo co ⟳ w panelu (eksport konta, kolejki, strona Imperium) — jedno kliknięcie = jedno odświeżenie.
        refresh: async function() {
            if (this._busy) return; this._busy = true; this._msg = '⏳ pobieram…'; this.render();
            let ok = false; try { ok = await App.Features.Passive.fetchEmpireResources(true); } catch (e) { App.Logger.error('PlanetList.refresh', e); }
            this._busy = false; this._msg = ok ? '✔ ' + new Date().toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }) : '✖ nie udało się — otwórz Imperium'; this.render();
            try { if (App.UI && App.UI.renderStats) App.UI.renderStats(); } catch (_) { /* dodatek */ }
        },
        _ago: function(ts) {
            if (!ts) return { t: '—', c: '#3a4a5c' }; const m = Math.max(0, Math.floor((Date.now() - ts) / 60000));
            const t = m < 60 ? m + 'm' : m < 1440 ? Math.floor(m / 60) + 'g ' + String(m % 60).padStart(2, '0') + 'm' : Math.floor(m / 1440) + 'd ' + Math.floor((m % 1440) / 60) + 'g';
            return { t: t, c: m < 15 ? '#63e0a1' : m < 60 ? '#f2c14e' : '#5d7188' };
        },
        _tick: function() {
            const el = document.getElementById('ogc-planets'); if (!el) return; const v = App.Storage.get(this.VISIT_KEY, {}) || {};
            el.querySelectorAll('[data-vk]').forEach(x => { const a = this._ago(v[x.getAttribute('data-vk')]); x.textContent = '⏱' + a.t; x.style.color = a.c; });
        },
        on: function() { return App.Storage.getBool(this.KEY, false); },
        _cap: function(lvl) { return 5000 * Math.floor(2.5 * Math.exp(20 * (+lvl || 0) / 33)); },   // pojemność magazynu (wzór gry)
        _f: function(v) { v = Math.max(0, v || 0); return v >= 1e9 ? (v / 1e9).toFixed(2) + 'G' : v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(1) + 'k' : String(Math.floor(v)); },
        _css: function() {
            if (document.getElementById('ogc-pl-css')) return; const st = document.createElement('style'); st.id = 'ogc-pl-css';
            st.textContent = 'body.ogc-pl-mt #planetList,body.ogc-pl-mt #planetbarcomponent>[class*="ogl_"]{display:none!important}'
                + '#ogc-planets .hd{display:flex;align-items:center;gap:6px;margin:0 2px 5px;font-size:10px;color:#5d7188}#ogc-planets .rf{cursor:pointer;color:#8fe9f3;border:1px solid rgba(70,210,235,.35);border-radius:5px;padding:1px 6px;font-size:11px;background:#13233a}#ogc-planets .rf:hover{background:#1d4a7a}'
                + '#ogc-planets{width:252px;background:#0d1520;border:1px solid #1c3450;border-radius:8px;padding:5px;font:12px Arial,sans-serif;color:#cbdcf0;box-sizing:border-box;position:relative;z-index:5}'
                + '#ogc-planets .row{display:flex;gap:3px;margin-bottom:3px;position:relative}#ogc-planets .pl{flex:1;min-width:0;display:flex;align-items:stretch;gap:5px;padding:3px;border-radius:6px;background:#111c2a;position:relative;text-decoration:none!important;color:inherit}'
                + '#ogc-planets .pl:hover{background:#16263a}#ogc-planets .pl.cur{background:linear-gradient(90deg,#1d4a7a,#13243a)}'
                + '#ogc-planets .pi{width:36px;height:36px;border-radius:50%;flex:none;margin-top:2px;object-fit:cover}'
                + '#ogc-planets .nm{flex:1;min-width:0}#ogc-planets .nm b{display:block;color:#e8f1fb;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#ogc-planets .nm i{font-style:normal;color:#8fe9f3;font-size:12px;font-weight:600}'
                + '#ogc-planets .bd{font-size:10.5px;color:#f2c14e}'
                + '#ogc-planets .rs{text-align:right;font:600 12px/1.25 monospace;width:70px}#ogc-planets .m{color:#c9d3df}#ogc-planets .c{color:#7fb4ff}#ogc-planets .d{color:#63e0a1}#ogc-planets .full{color:#ff6b6b!important}#ogc-planets .warn{color:#f2c14e!important}'
                + '#ogc-planets .sb{display:flex;gap:2px;margin-top:2px}#ogc-planets .sb span{height:3px;flex:1;border-radius:2px;background:#22324a;overflow:hidden}#ogc-planets .sb span i{display:block;height:100%}'
                + '#ogc-planets .mn{width:38px;flex:none;text-decoration:none!important;display:flex;align-items:center;justify-content:center;border-radius:6px;background:#111c2a}#ogc-planets .mn.no{background:transparent}#ogc-planets .mn img{width:30px;height:30px;border-radius:50%;object-fit:cover}#ogc-planets .mn.cur{background:#1d4a7a}'
                + '#ogc-planets .ev{position:absolute;right:-28px;top:9px;font-size:11px;font-weight:700;color:#f2c14e}'
                + '#ogc-planets .tot{border-top:1px solid #1c3450;margin-top:5px;padding:5px 3px 1px;font:600 11.5px/1.6 monospace}#ogc-planets .tot div{display:flex;justify-content:space-between;gap:4px}#ogc-planets .tot em{font-style:normal;color:#63e0a1}'
                + '#ogc-planets .vt{font:600 10.5px/1.25 monospace;white-space:nowrap}#ogc-planets .mn{flex-direction:column;gap:1px}#ogc-planets .mn .vt{font-size:9.5px}'
                + '#ogc-planets .age{color:#5d7188;font:9px Arial;text-align:center;margin-top:2px}';
            document.head.appendChild(st);
        },
        // Planety z listy gry (kolejność, nazwy, linki, obrazki, budowa, księżyce).
        planets: function() {
            const out = []; document.querySelectorAll('#planetList .smallplanet').forEach(sp => {
                const a = sp.querySelector('a.planetlink'), ko = sp.querySelector('.planet-koords'), nm = sp.querySelector('.planet-name'), img = sp.querySelector('img.planetPic, .planetPic'), ml = sp.querySelector('a.moonlink');
                const co = ko ? (String(ko.textContent).match(/\[?\d+:\d+:\d+\]?/) || [''])[0].replace(/^\[?/, '[').replace(/\]?$/, ']') : ''; if (!a || !co) return;
                const mi = ml && ml.querySelector('img');
                out.push({ id: (sp.id || '').replace(/\D/g, ''), coords: co, name: nm ? nm.textContent.trim() : co, href: a.getAttribute('href'), img: img ? img.getAttribute('src') : '',
                    cur: sp.classList.contains('hightlightPlanet'), build: !!sp.querySelector('.constructionIcon'),
                    moon: ml ? { href: ml.getAttribute('href'), img: mi ? mi.getAttribute('src') : '', cur: sp.classList.contains('hightlightMoon'), build: !!(ml.querySelector('.constructionIcon') || sp.querySelector('.moonlink + .constructionIcon')) } : null });
            });
            return out;
        },
        // Floty w locie wg współrzędnych startu (lista zdarzeń gry, jeśli jest na stronie).
        _fleets: function() {
            // [v54.889] Tylko floty POWRACAJĄCE (data-return-flight="true") — gra pokazuje każdą flotę dwa razy (tam i z powrotem).
            const n = {}, seen = {}; document.querySelectorAll('#eventContent tr.eventFleet[data-return-flight="true"], #eventContent .eventFleet[data-return-flight="true"]').forEach(r => {
                const id = r.id || r.getAttribute('data-id') || ''; if (id) { if (seen[id]) return; seen[id] = 1; }
                const o = r.querySelector('.coordsOrigin'), t = o ? (String(o.textContent).match(/\[\d+:\d+:\d+\]/) || [''])[0] : ''; if (t) n[t] = (n[t] || 0) + 1; });
            return n;
        },
        // Stan surowców planety teraz: zapis + produkcja od zapisu, nie ponad magazyn.
        _res: function(r) {
            if (!r) return null; const h = Math.max(0, (Date.now() - (r.ts || Date.now())) / 3600000), b = r.bld || {}, out = {};
            [['m', 'prodM', '22'], ['c', 'prodC', '23'], ['d', 'prodD', '24']].forEach(([k, pk, sid]) => {
                const cap = (r.cap && +r.cap[k] > 0) ? +r.cap[k] : b[sid] != null ? this._cap(b[sid]) : 0, v0 = +r[k] || 0, v = cap && v0 < cap ? Math.min(cap, v0 + (+r[pk] || 0) * h) : v0 + (cap ? 0 : (+r[pk] || 0) * h);
                out[k] = v; out[k + 'f'] = cap ? v / cap : null; });
            return out;
        },
        render: function() {
            try {
                const host = document.getElementById('planetList'); let el = document.getElementById('ogc-planets');
                if (!this.on() || !host) { document.body.classList.remove('ogc-pl-mt'); if (el) el.remove(); return; }
                this._css(); document.body.classList.add('ogc-pl-mt');
                if (!el) { el = document.createElement('div'); el.id = 'ogc-planets'; el.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-pl="refresh"]'); if (b) { e.preventDefault(); this.refresh(); } }); }
                if (el.previousElementSibling !== host) host.parentNode.insertBefore(el, host.nextSibling);
                const R = App.Storage.get('ogc_planet_resources', {}) || {}, fl = this._fleets(), W = this.WARN; let tm = 0, tc = 0, td = 0, pm = 0, pc = 0, pd = 0, oldest = 0;
                const add = (r, raw) => { if (!r) return; tm += r.m; tc += r.c; td += r.d; pm += +raw.prodM || 0; pc += +raw.prodC || 0; pd += +raw.prodD || 0; if (raw.ts && (!oldest || raw.ts < oldest)) oldest = raw.ts; };
                const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
                const rows = this.planets().map(p => {
                    const raw = R[p.coords], r = this._res(raw), rm = p.moon ? R[p.coords + 'm'] : null; add(r, raw || {}); if (rm) add(this._res(rm), rm);
                    const cls = f => f == null ? '' : f >= 0.999 ? ' full' : f >= W ? ' warn' : '';
                    const res = r ? ['m', 'c', 'd'].map(k => '<div class="' + k + cls(r[k + 'f']) + '">' + this._f(r[k]) + '</div>').join('')
                        + '<div class="sb">' + ['m', 'c', 'd'].map((k, j) => { const f = r[k + 'f']; return '<span>' + (f != null ? '<i style="width:' + Math.round(Math.min(1, f) * 100) + '%;background:' + (f >= 0.999 ? '#ff6b6b' : f >= W ? '#f2c14e' : ['#c9d3df', '#7fb4ff', '#63e0a1'][j]) + '"></i>' : '') + '</span>'; }).join('') + '</div>'
                        : '<div style="color:#5d7188;font:9.5px Arial;text-align:center">otwórz<br>Imperium</div>';
                    return '<div class="row"><a class="pl' + (p.cur ? ' cur' : '') + '" href="' + esc(p.href) + '" title="' + esc(p.name + ' ' + p.coords) + '">'
                        + (p.img ? '<img class="pi" src="' + esc(p.img) + '" alt="">' : '<span class="pi" style="background:#22324a"></span>')
                        + '<span class="nm"><b>' + esc(p.name) + '</b><i>' + esc(p.coords.replace(/[[\]]/g, '')) + '</i>' + (p.build ? '<div class="bd">🏗️ budowa</div>' : '') + '<div class="vt" data-vk="' + esc(p.coords) + '" title="Ostatnia wizyta na planecie"></div></span>'
                        + '<span class="rs">' + res + '</span></a>'
                        + (p.moon ? '<a class="mn' + (p.moon.cur ? ' cur' : '') + '" href="' + esc(p.moon.href) + '" title="Księżyc ' + esc(p.coords) + '">' + (p.moon.img ? '<img src="' + esc(p.moon.img) + '" alt="">' : '🌙') + '<span class="vt" data-vk="' + esc(p.coords + 'm') + '"></span></a>' : '<span class="mn no"></span>')
                        + (fl[p.coords] ? '<span class="ev" title="Floty wracające na tę planetę / księżyc">➤' + fl[p.coords] + '</span>' : '') + '</div>';
                }).join('');
                const msu = (m, c, d) => m + c * 1.5 + d * 3;
                const last = App.Storage.get('ogc_last_empire_fetch', 0);
                const head = '<div class="hd"><span class="rf" data-pl="refresh" title="Pobierz surowce, magazyny i kolejki wszystkich planet (eksport konta + strona Imperium)">' + (this._busy ? '⏳' : '⟳') + ' odśwież</span><span>' + (this._msg || (last ? 'dane: ' + this._ago(last).t + ' temu' : 'dane z odwiedzonych planet')) + '</span></div>';
                el.innerHTML = head + rows + '<div class="tot"><div><span class="m">Metal</span><span>' + this._f(tm) + ' <em>+' + this._f(pm * 24) + '</em></span></div><div><span class="c">Kryształ</span><span>' + this._f(tc) + ' <em>+' + this._f(pc * 24) + '</em></span></div>'
                    + '<div><span class="d">Deuter</span><span>' + this._f(td) + ' <em>+' + this._f(pd * 24) + '</em></span></div><div><b>MSU</b><span>' + this._f(msu(tm, tc, td)) + ' <em>+' + this._f(msu(pm, pc, pd) * 24) + '</em></span></div></div>'
                    + '<div class="age">⏱ ostatnia wizyta: <span style="color:#63e0a1">&lt;15 min</span> · <span style="color:#f2c14e">&lt;1 g</span></div>'
                    + (oldest ? '<div class="age">najstarszy odczyt: ' + new Date(oldest).toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + ' · produkcja na dobę</div>' : '');
                this._tick();
            } catch (e) { App.Logger.error('PlanetList.render', e); }
        },
        setup: function() {
            try {
                this._visit(); this._capture(); this.render(); const host = document.getElementById('planetList');
                if (host) new MutationObserver(App.Utils.debounce(() => { if (this.on()) this.render(); }, 300)).observe(host, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
                setInterval(() => { if (!document.hidden && this.on()) this.render(); }, 30000);
                setInterval(() => { if (!document.hidden && this.on()) this._tick(); }, 10000);   // licznik czasu od wizyty
            } catch (e) { App.Logger.error('PlanetList.setup', e); }
        }
    };
    // [v54.889] Od razu przy starcie skryptu (bez czekania na resztę modułów): lista gry / OGL znika, nasza staje w jej miejscu — bez mignięcia dwóch list.
    try { if (App.PlanetList.on()) { App.PlanetList._css(); document.body.classList.add('ogc-pl-mt'); App.PlanetList._capture(); App.PlanetList.render(); } } catch (ePl0) { /* setup() spróbuje ponownie */ }
