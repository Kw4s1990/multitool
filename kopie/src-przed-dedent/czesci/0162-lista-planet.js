    // ============================================================
    // [v54.943] MAGAZYNY NA LIŚCIE PLANET (OGLight albo gra) — zamiast własnej listy planet MT.
    //   Lista planet zostaje z OGL (wszystkie jego funkcje) albo z gry. Multitool dokłada tylko magazyny w swoim stylu:
    //   pod liczbą metalu / kryształu / deuteru OGL cienki pasek zapełnienia magazynu (żółty od 90 %, czerwony przy pełnym),
    //   w dymku stan / pojemność i za ile się zapełni. Bez OGL — mały wiersz trzech pasków pod nazwą planety.
    //   Pojemność: dymki surowców gry (bieżąca planeta / księżyc) albo poziom magazynu z Imperium (wzór gry).
    //   Stan: liczba wyświetlana przez OGL (gdy jest), inaczej zapis Multitoola + produkcja od zapisu.
    // ============================================================
    App.PlanetList = {
        ON_KEY: 'ogc_pl_store', WARN: 0.9,
        on: function() { return App.Storage.getRaw(this.ON_KEY, 'true') !== 'false'; },
        // Pojemność magazynów bieżącej planety / księżyca z dymków surowców gry („Pojemność magazynu” = 2. wiersz).
        _capture: function() {
            try { const co = (document.querySelector('meta[name="ogame-planet-coordinates"]') || {}).content, ty = (document.querySelector('meta[name="ogame-planet-type"]') || {}).content; if (!co) return;
                // [55.032] pola zabudowy z przeglądu planety (#diameterContentField: „11.912km (301/410)”) — drugie źródło obok JSON-a Imperium
                try { const df = document.getElementById('diameterContentField'), fm = df && /(\d+)\s*\/\s*(\d+)/.exec(df.textContent || ''); if (fm && +fm[2] > 0) { const fk = '[' + co + ']' + (ty === 'moon' ? 'm' : ''), FR = App.Storage.get('ogc_planet_resources', {}) || {}, cur = (FR[fk] || {}).fields;
                    if (!cur || cur[0] !== +fm[1] || cur[1] !== +fm[2]) { FR[fk] = Object.assign({}, FR[fk] || {}, { fields: [+fm[1], +fm[2]] }); App.Storage.set('ogc_planet_resources', FR); } } } catch (_) { /* brak pola na tej stronie */ }
                const cap = {}; let any = false;
                [['m', 'metal_box'], ['c', 'crystal_box'], ['d', 'deuterium_box']].forEach(([k, id]) => { const el = document.getElementById(id); if (!el) return;
                    const t = String(el.getAttribute('data-tooltip-title') || el.getAttribute('title') || ''), nums = [];
                    t.replace(/<td[^>]*>(?:\s*<[^>]+>)*\s*([+\-]?[\d.,\s ]+)/g, (_, n) => { nums.push(parseInt(String(n).replace(/[^\d]/g, ''), 10) || 0); return _; });
                    if (nums.length >= 3 && nums[1] > 0) { cap[k] = nums[1]; any = true; } });
                if (!any) return; const key = '[' + co + ']' + (ty === 'moon' ? 'm' : ''), R = App.Storage.get('ogc_planet_resources', {}) || {};
                R[key] = Object.assign({}, R[key] || {}, { cap: cap, capTs: Date.now() }); if (ty === 'moon') R[key].isMoon = true; App.Storage.set('ogc_planet_resources', R);
            } catch (e) { App.Logger.error('PlanetList.capture', e); }
        },
        // Planety z listy gry (także przerobionej przez OGL): id, współrzędne, nazwa, linki, księżyc, budowa.
        planets: function() {
            const out = []; document.querySelectorAll('#planetList .smallplanet').forEach(sp => {
                const a = sp.querySelector('a.planetlink'), ko = sp.querySelector('.planet-koords'), nm = sp.querySelector('.planet-name'), img = sp.querySelector('img.planetPic, .planetPic'), ml = sp.querySelector('a.moonlink');
                const co = ko ? (String(ko.textContent).match(/\[?\d+:\d+:\d+\]?/) || [''])[0].replace(/^\[?/, '[').replace(/\]?$/, ']') : ''; if (!a || !co) return;
                const mi = ml && ml.querySelector('img');
                // Ikona budowy: gra stawia ikonę PLANETY za linkiem księżyca — księżyc = ikona z klasą „moon” albo prowadząca do księżyca.
                const cpOf = h => (String(h || '').match(/[?&]cp=(\d+)/) || [])[1] || '', mcp = ml ? cpOf(ml.getAttribute('href')) : '', bld = { p: false, m: false };
                sp.querySelectorAll('.constructionIcon').forEach(ci => { if (ml && (ci.classList.contains('moon') || ml.contains(ci) || (mcp && cpOf(ci.getAttribute('href')) === mcp))) bld.m = true; else bld.p = true; });
                out.push({ id: (sp.id || '').replace(/\D/g, ''), coords: co, name: nm ? nm.textContent.trim() : co, href: a.getAttribute('href'), img: img ? img.getAttribute('src') : '',
                    cur: sp.classList.contains('hightlightPlanet'), build: bld.p,
                    moon: ml ? { href: ml.getAttribute('href'), img: mi ? mi.getAttribute('src') : '', cur: sp.classList.contains('hightlightMoon'), build: bld.m } : null });
            });
            return out;
        },
        _capOf: lvl => 5000 * Math.floor(2.5 * Math.exp(20 * (+lvl || 0) / 33)),   // pojemność magazynu (wzór gry)
        _f: function(v) { v = Math.max(0, v || 0); return v >= 1e9 ? (v / 1e9).toFixed(2).replace('.', ',') + ' mld' : v >= 1e6 ? (v / 1e6).toFixed(1).replace('.', ',') + ' mln' : v >= 1e3 ? Math.round(v / 1e3) + ' tys.' : String(Math.round(v)); },
        // Liczba z OGL: <span class="ogl_unit"><span>1.6</span><span class="ogl_suffix">G</span></span>
        _oglNum: function(el) {
            const u = el && el.querySelector('.ogl_unit'); if (!u) return null; const sp = u.querySelectorAll('span'); if (!sp.length) return null;
            const n = parseFloat(String(sp[0].textContent).replace(',', '.')); if (!isFinite(n)) return null;
            const s = String((sp[1] || {}).textContent || '').trim().toUpperCase(), mul = { K: 1e3, M: 1e6, G: 1e9, B: 1e9, T: 1e12, MLD: 1e9, MLN: 1e6 }[s] || 1; return n * mul;
        },
        // Stan, pojemność i produkcja magazynu (k = m / c / d) planety albo księżyca.
        // [v54.986] own = przy OGLight licz z naszego zapisu stanu i wydobycia (bez zapytań); liczba OGL tylko gdy nie mamy własnego stanu
        _store: function(key, k, shown, own) {
            const R = this._Rc || App.Storage.get('ogc_planet_resources', {}) || {}, r = R[key]; if (!r) return null;
            const sid = { m: '22', c: '23', d: '24' }[k], pk = { m: 'prodM', c: 'prodC', d: 'prodD' }[k], b = r.bld || {};
            const cap = (r.cap && +r.cap[k] > 0) ? +r.cap[k] : b[sid] != null ? this._capOf(b[sid]) : 0; if (!(cap > 0)) return null;
            const prod = +r[pk] || 0, h = Math.max(0, (Date.now() - (r.ts || Date.now())) / 3600000);
            // [v54.952] stan ponad pojemnością (np. dowóz flotą) zostaje jak jest — wcześniej dymek pokazywał samą pojemność
            const mine = own && r[k] != null && isFinite(+r[k]) && r.ts > 0;
            const v0 = +r[k] || 0, v = shown != null && !mine ? shown : v0 >= cap ? v0 : Math.min(cap, v0 + prod * h);
            return { v: v, cap: cap, f: v / cap, prod: prod };
        },
        // Stan surowców planety teraz (dla Celów): zapis + produkcja od zapisu, nie ponad magazyn.
        _res: function(r) {
            if (!r) return null; const h = Math.max(0, (Date.now() - (r.ts || Date.now())) / 3600000), b = r.bld || {}, out = {};
            [['m', 'prodM', '22'], ['c', 'prodC', '23'], ['d', 'prodD', '24']].forEach(([k, pk, sid]) => {
                const cap = (r.cap && +r.cap[k] > 0) ? +r.cap[k] : b[sid] != null ? this._capOf(b[sid]) : 0, v0 = +r[k] || 0, v = cap && v0 < cap ? Math.min(cap, v0 + (+r[pk] || 0) * h) : v0 + (cap ? 0 : (+r[pk] || 0) * h);
                out[k] = v; out[k + 'f'] = cap ? v / cap : null; });
            return out;
        },
        _tip: function(nm, s) {
            const left = s.prod > 0 && s.v < s.cap ? (s.cap - s.v) / s.prod : 0, hh = Math.floor(left), mm = Math.round((left - hh) * 60);
            return nm + ': ' + this._f(s.v) + ' / ' + this._f(s.cap) + ' (' + Math.round(s.f * 100) + '%)' + (s.f > 1.001 ? ' — ponad pojemność magazynu' : s.f >= 0.999 ? ' — magazyn pełny' : left > 0 ? ' · pełny za ' + (hh >= 24 ? Math.floor(hh / 24) + 'd ' + (hh % 24) + 'g' : hh + 'g ' + mm + 'min') : '');
        },
        _bar: function(s) { const cl = s.f >= 0.999 ? ' full' : s.f >= this.WARN ? ' warn' : ''; return '<i class="ogc-sb' + cl + '"><b style="width:' + Math.min(100, Math.round(s.f * 100)) + '%"></b></i>'; },
        css: '.ogc-sb{display:block;height:3px;margin-top:1px;background:rgba(255,255,255,.08);border-radius:2px;overflow:hidden;pointer-events:none}.ogc-sb b{display:block;height:100%;background:#4f8fc9;border-radius:2px}'
            + '.ogc-sb.warn b{background:#f2c14e}.ogc-sb.full b{background:#ff5a5a}.ogl_metal .ogc-sb b{background:#a9b4c2}.ogl_crystal .ogc-sb b{background:#6fa8ff}.ogl_deut .ogc-sb b{background:#4fd18f}'
            + '.ogl_metal .ogc-sb.warn b,.ogl_crystal .ogc-sb.warn b,.ogl_deut .ogc-sb.warn b{background:#f2c14e}.ogl_metal .ogc-sb.full b,.ogl_crystal .ogc-sb.full b,.ogl_deut .ogc-sb.full b{background:#ff5a5a}'
            + '.ogc-sb.none{background:repeating-linear-gradient(90deg,rgba(255,255,255,.18) 0 3px,transparent 3px 6px)}.ogc-store{display:flex;gap:2px;width:100%;margin-top:1px}.ogc-store .ogc-sb{flex:1}'
            // [v54.944] OGL ma sztywne 39 px na wiersz planety — z paskami pod trzema liczbami potrzeba więcej
            + 'body.ogc-pl-store #planetList .smallplanet{height:48px!important}body.ogc-pl-store #planetList .smallplanet .ogl_available{row-gap:1px}'
            // [55.002] znaczek na księżycu, gdy stacjonują tam statki (ostatni znany stan: strona Floty księżyca / eksport konta)
            + '#planetList a.moonlink{position:relative}#planetList .ogc-moonfleet{position:absolute;right:-3px;top:-3px;z-index:3;min-width:12px;height:12px;padding:0 2px;box-sizing:border-box;border-radius:6px;background:#1f6f43;border:1px solid #63e0a1;color:#fff;font:700 8px/10px Arial,sans-serif;text-align:center;pointer-events:auto;cursor:help;box-shadow:0 0 0 1px rgba(0,0,0,.6)}',
        decorate: function() {
            const hasOgl = App.Utils.hasOGL() && !!document.querySelector('#planetList .ogl_available'); document.body.classList.toggle('ogc-pl-store', this.on() && hasOgl);   // [v55.115] sztywne 48 px tylko gdy OGL faktycznie wstawił paski .ogl_available (bez nich — tryb „bez OGL”)
            if (!this.on()) { document.querySelectorAll('.ogc-sb, .ogc-store, .ogc-moonfleet').forEach(x => x.remove()); return; }
            if (!document.getElementById('ogc-store-css')) { const st = document.createElement('style'); st.id = 'ogc-store-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); }
            const NM = { m: 'Metal', c: 'Kryształ', d: 'Deuter' }, OGL = { m: 'ogl_metal', c: 'ogl_crystal', d: 'ogl_deut' };
            this._Rc = App.Storage.get('ogc_planet_resources', {}) || {};
            const FB = App.Storage.get('ogc_fleet_by_planet', {}) || {}, C = App.Config.costs || {};   // [v54.986] jeden odczyt pamięci na całe rysowanie (było 6 na planetę)
            try {
            document.querySelectorAll('#planetList .smallplanet').forEach(sp => {
                const ko = sp.querySelector('.planet-koords'), co = ko ? (String(ko.textContent).match(/\d+:\d+:\d+/) || [''])[0] : ''; if (!co) return;
                {   // [55.002] statki stacjonujące na księżycu → znaczek z liczbą statków (dymek: skład)
                    const ml = sp.querySelector('a.moonlink'), ships = FB['[' + co + ']m'] || {}, ids = Object.keys(ships).filter(id => +ships[id] > 0), n = ids.reduce((a, id) => a + (+ships[id] || 0), 0);
                    let mb = ml && ml.querySelector(':scope > .ogc-moonfleet');
                    if (!ml || !n) { if (mb) mb.remove(); }
                    else { const txt = n >= 1e6 ? Math.round(n / 1e5) / 10 + 'M' : n >= 1e3 ? Math.round(n / 100) / 10 + 'k' : String(n), tip = 'Na księżycu stacjonuje ' + n.toLocaleString('pl-PL') + ' statków (ostatni znany stan):\n' + ids.map(id => ((C[id] && C[id].name) || id) + ': ' + (+ships[id]).toLocaleString('pl-PL')).join('\n');
                        if (!mb) { mb = document.createElement('span'); mb.className = 'ogc-moonfleet'; ml.appendChild(mb); } if (mb.textContent !== txt) mb.textContent = txt; if (mb.title !== tip) mb.title = tip; }
                }
                [['a.planetlink', ''], ['a.moonlink', 'm']].forEach(([sel, suf]) => {
                    const link = sp.querySelector(sel); if (!link) return; const key = '[' + co + ']' + suf, av = link.querySelector('.ogl_available');
                    if (av) {   // OGL: pasek pod jego liczbą
                        ['m', 'c', 'd'].forEach(k => { const el = av.querySelector('.' + OGL[k]); if (!el) return; const s = this._store(key, k, this._oglNum(el), true); let bar = el.querySelector(':scope > .ogc-sb');
                            if (suf && (!s || !(s.v > 0))) { if (bar) bar.remove(); el.removeAttribute('title'); return; }   // [v54.984] księżyc: pasek dopiero, gdy jest tam ten surowiec   // [v54.946] księżyc bez znanej pojemności — bez paska (zwykle same zera)
                            if (!s) { const h0 = '<i class="ogc-sb none"></i>'; if (!bar || bar.outerHTML !== h0) { if (bar) bar.remove(); el.insertAdjacentHTML('beforeend', h0); } el.title = NM[k] + ': brak pojemności magazynu — otwórz raz Podgląd imperium (wszystkie planety) albo tę planetę'; return; }   // [v54.945]
                            const h = this._bar(s); if (!bar || bar.outerHTML !== h) { if (bar) bar.remove(); el.insertAdjacentHTML('beforeend', h); } el.title = this._tip(NM[k], s); });
                    } else if (!suf) {   // gra bez OGL: trzy paski pod nazwą planety
                        const S = ['m', 'c', 'd'].map(k => this._store(key, k)); let box = link.querySelector('.ogc-store');
                        if (!S.some(Boolean)) { if (box) box.remove(); return; }
                        const h = '<span class="ogc-store" title="' + S.map((s, i) => s ? this._tip(NM['mcd'[i]], s) : '').filter(Boolean).join('\n') + '">' + S.map(s => s ? this._bar(s) : '<i class="ogc-sb"></i>').join('') + '</span>';
                        if (!box || box.outerHTML !== h) { if (box) box.remove(); link.insertAdjacentHTML('beforeend', h); }
                    }
                });
            });
            } finally { this._Rc = null; }
        },
        setup: function() {
            try {
                this._capture(); this.decorate();
                const pl = document.getElementById('planetList');
                // [v54.945] OGL odświeża liczby i liczniki w wierszach co sekundę — opóźnianie (debounce) nigdy by nie ruszyło, więc
                //   zamiast tego najpóźniej 300 ms po zmianie dorysowujemy paski (bez zmian = bez ruszania DOM, więc bez pętli).
                let pend = false; const run = () => { pend = false; try { this.decorate(); } catch (e) { App.Logger.error('PlanetList.decorate', e); } };
                if (pl) new MutationObserver(() => { if (!pend) { pend = true; setTimeout(run, 300); } }).observe(pl, { childList: true, subtree: true, characterData: true });
                setInterval(() => { if (!document.hidden) run(); }, 2000);   // [v54.986] paski z naszego wydobycia — co 2 s
            } catch (e) { App.Logger.error('PlanetList.setup', e); }
        }
    };

