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
        // [v54.891] Kolejki planet do listy: { key: { b, lb, lr, s: {end ms, name} }, _research: {end, name} }.
        //   Źródła: ⟳ (productionqueue — wszystkie planety i księżyce) i skrzynki budowy na Podglądzie bieżącej planety (bez zapytań).
        QKEY: 'ogc_pl_queues',
        saveQueues: function(pq) {
            try { if (!pq || !pq.planets) return; const Q = {}, now = Date.now(), first = a => (a || []).find(e => e.end * 1000 > now), last = a => (a || []).filter(e => e.end * 1000 > now).pop();
                const pk = (e, nm) => e ? { end: e.end * 1000, name: e.name || nm } : null;
                pq.planets.forEach(b => { const q = b.queues || {}; Q[b.coords + (b.moon ? 'm' : '')] = { b: pk(first(q.buildings)), lb: pk(first(q.lfbuildings)), lr: pk(first(q.lfresearch)), s: pk(last((q.shipyard || []).concat(q.mech || []))), ts: now }; });
                if (pq.hasResearch) Q._research = pk(first(pq.research)); else { const old = App.Storage.get(this.QKEY, {}) || {}; if (old._research) Q._research = old._research; }
                App.Storage.set(this.QKEY, Q);
            } catch (e) { App.Logger.error('PlanetList.saveQueues', e); }
        },
        _captureBoxes: function() {
            try { const co = (document.querySelector('meta[name="ogame-planet-coordinates"]') || {}).content, ty = (document.querySelector('meta[name="ogame-planet-type"]') || {}).content; if (!co) return;
                const B = { productionboxbuildingcomponent: 'b', productionboxlfbuildingcomponent: 'lb', productionboxlfresearchcomponent: 'lr', productionboxshipyardcomponent: 's', productionboxresearchcomponent: 'r' };
                const Q = App.Storage.get(this.QKEY, {}) || {}, key = '[' + co + ']' + (ty === 'moon' ? 'm' : ''); let any = false; Q[key] = Object.assign({}, Q[key] || {});
                Object.keys(B).forEach(id => { const box = document.getElementById(id); if (!box) return; any = true;
                    const ends = Array.prototype.map.call(box.querySelectorAll('[data-end]'), x => parseInt(x.getAttribute('data-end'), 10) || 0).filter(x => x > 0);
                    const im = box.querySelector('img[alt]'), lk = box.querySelector('a[title], .queuePic'), nm = (im && im.getAttribute('alt')) || (lk && lk.getAttribute('title')) || '';
                    const v = ends.length ? { end: (B[id] === 's' ? Math.max.apply(null, ends) : Math.min.apply(null, ends)) * 1000, name: String(nm).replace(/<[^>]+>/g, '').trim() } : null;
                    if (B[id] === 'r') Q._research = v; else Q[key][B[id]] = v; });
                if (any) { Q[key].ts = Date.now(); App.Storage.set(this.QKEY, Q); }
            } catch (e) { App.Logger.error('PlanetList.boxes', e); }
        },
        _left: function(endMs) { const s = Math.max(0, Math.floor((endMs - Date.now()) / 1000)), m = Math.floor(s / 60);
            return m >= 1440 ? Math.floor(m / 1440) + 'd ' + Math.floor((m % 1440) / 60) + 'g' : m >= 60 ? Math.floor(m / 60) + 'g ' + String(m % 60).padStart(2, '0') + 'm' : m >= 1 ? m + 'm' : s + 's'; },
        // Jedna linia: ikonki aktywnych kolejek + czas do NAJBLIŻSZEGO końca; w dymku każda kolejka z nazwą i czasem. short = bez czasu (księżyc).
        _chips: function(q, esc, fallbackBuild, short) {
            const I = { b: ['🏗️', 'Budynek'], lb: ['🌿', 'Budynek FŻ'], lr: ['🧬', 'Badanie FŻ'], s: ['🚀', 'Stocznia'] }, now = Date.now();
            const act = Object.keys(I).filter(k => q && q[k] && q[k].end > now); if (!act.length) return fallbackBuild ? '<span class="qc" title="Budowa (z listy gry)">🏗️</span>' : '';
            const soon = Math.min.apply(null, act.map(k => q[k].end)), tip = act.map(k => I[k][1] + (q[k].name ? ': ' + q[k].name : '') + ' — ' + this._left(q[k].end)).join('\n');
            if (short) return '<span class="qc" title="' + esc(tip) + '">' + act.map(k => I[k][0]).join('') + '</span>';
            // [v54.916] światełka (jak w OGLight): kreska na kolejkę — budynek / budynek FŻ / badanie FŻ / stocznia; nazwy i czasy w dymku
            return '<span class="qc lts" title="' + esc(tip) + '">' + act.map(k => '<i class="lt lt-' + k + '"></i>').join('') + '<span class="ltt" data-qend="' + soon + '">' + this._left(soon) + '</span></span>';
        },
        // [v54.889] ⟳ Odśwież: to samo co ⟳ w panelu (eksport konta, kolejki, strona Imperium) — jedno kliknięcie = jedno odświeżenie.
        refresh: async function() {
            if (this._busy) return; this._busy = true; this._msg = '⏳ pobieram…'; this.render();
            let pruned = 0; try { const P = App.Features.Passive; P.readPlanetIdMap(); pruned = P.prunePlanets(); } catch (e) { App.Logger.error('PlanetList.prune', e); }   // [v54.914] lista planet od nowa
            let ok = false; try { ok = await App.Features.Passive.fetchEmpireResources(true); } catch (e) { App.Logger.error('PlanetList.refresh', e); }
            this._busy = false; this._msg = (ok ? '✔ ' + new Date().toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }) : '✖ nie udało się — otwórz Imperium') + (pruned ? ' · usunięto dane ' + pruned + ' starych pozycji' : ''); this.render();
            try { if (App.UI && App.UI.renderStats) App.UI.renderStats(); } catch (_) { /* dodatek */ }
        },
        // [v54.918] 🚀 N — statki stojące na księżycu (łącznie, bez satelitów i pełzaczy), skład w dymku.
        _moonFleet: function(ships, esc) {
            if (!ships) return ''; const ids = Object.keys(ships).filter(id => +ships[id] > 0 && id !== '212' && id !== '217'); if (!ids.length) return '';
            const n = ids.reduce((a, id) => a + (+ships[id] || 0), 0), nm = id => (App.Utils.gameName && App.Utils.gameName(id)) || ((App.Config.costs[id] || {}).name) || id;
            const tip = 'Flota na księżycu (' + n.toLocaleString('pl-PL') + '):\n' + ids.sort((a, b) => ships[b] - ships[a]).map(id => (+ships[id]).toLocaleString('pl-PL') + ' × ' + nm(id)).join('\n');
            return '<span class="mfl" title="' + esc(tip) + '">🚀 ' + (n >= 1e4 ? this._f(n) : n) + '</span>';
        },
        // [v54.919] Menu OGLight (pasek ikon nad jego listą planet) — przeniesione do naszego panelu, nad „⟳ odśwież”; działa jak w OGL (to jego element).
        //   Rozpoznanie: element z klasą „ogl_…” obok listy planet (w #planetbarcomponent / #rechts), stojący PRZED #planetList, z co najmniej 3 ikonami.
        //   slot = null → odłożenie menu na jego miejsce (lista MT wyłączona).
        _oglMenu: function(slot) {
            try {
                if (!slot) { const m = this._oglM; if (m && m.el && m.parent && m.el.parentNode !== m.parent) { m.parent.insertBefore(m.el, m.next && m.next.parentNode === m.parent ? m.next : null); m.el.classList.remove('ogc-oglm-in'); } return; }
                if (this._oglM && this._oglM.el && document.contains(this._oglM.el)) { if (this._oglM.el.parentNode !== slot) slot.appendChild(this._oglM.el); slot.style.display = ''; if (!this._oglCover) setTimeout(() => this._oglHit(), 400); return; }
                const pl = document.getElementById('planetList'); if (!pl) return;
                // [v54.921] Pasek ikon OGLight to „.ogl_topbar”, który OGL wstawia na początek #planetList (dlatego znikał razem z listą gry).
                const cand = pl.querySelector(':scope > .ogl_topbar');
                if (!cand) { slot.style.display = 'none'; return; }
                this._oglM = { el: cand, parent: cand.parentNode, next: cand.nextSibling }; cand.classList.add('ogc-oglm-in'); slot.appendChild(cand); slot.style.display = '';
                setTimeout(() => this._oglHit(), 400);
            } catch (e) { App.Logger.error('PlanetList.oglMenu', e); }
        },
        // [v54.924] Przyciski paska OGL w naszym panelu nie reagowały: sprawdzamy, czy coś z gry / OGL nie leży NAD nimi (przejmuje kliknięcia).
        //   Jeśli tak — podnosimy nasz panel nad tę warstwę i zapisujemy, co zasłaniało (Diagnostyka).
        _oglHit: function() {
            try {
                const m = this._oglM && this._oglM.el, panel = document.getElementById('ogc-planets'); if (!m || !panel || !panel.contains(m)) return;
                const ic = Array.prototype.filter.call(m.children, x => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
                const cover = []; ic.forEach(x => { const r = x.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (h && !x.contains(h)) cover.push(h); });
                if (!cover.length) return;
                const h = cover[0], d = (h.id ? '#' + h.id : h.tagName.toLowerCase()) + (typeof h.className === 'string' && h.className ? '.' + h.className.trim().split(/\s+/).slice(0, 3).join('.') : '');
                panel.style.zIndex = '10000'; this._oglCover = d;
                App.Logger.warn('PlanetList.oglMenu: pasek OGL zasłonięty przez ' + d + ' — panel podniesiony');
            } catch (e) { App.Logger.error('PlanetList.oglHit', e); }
        },
        // [v54.925] OGLight „Zbieranie surowców” / wybór celu: po kliknięciu ikony OGL (body.ogl_destinationPicker) OGL czeka na kliknięcie
        //   planety w SWOJEJ liście (.smallplanet .planetlink / .moonlink). Nasza lista ma własne linki, więc zwykłe kliknięcie tylko
        //   przeładowywało stronę. W tym trybie przekazujemy kliknięcie do odpowiadającego linku z (ukrytej) listy gry — OGL sam
        //   przechodzi do Floty i wpisuje surowce. Skrypt niczego nie wysyła: to ten sam ruch, który OGL robi po kliknięciu w swoją listę.
        _oglPick: function(e) {
            try {
                if (!document.body.classList.contains('ogl_destinationPicker')) return;
                const a = e.target.closest && e.target.closest('#ogc-planets a.pl, #ogc-planets a.mn'); if (!a) return;
                const moon = a.classList.contains('mn'), href = a.getAttribute('href'), cpOf = h => (String(h || '').match(/[?&]cp=(\d+)/) || [])[1] || '';
                const orig = Array.prototype.find.call(document.querySelectorAll('#planetList .smallplanet ' + (moon ? 'a.moonlink' : 'a.planetlink')), x => x.getAttribute('href') === href || (cpOf(href) && cpOf(x.getAttribute('href')) === cpOf(href)));
                // [v54.926] Zbieranie surowców: od razu adres Floty w trybie OGL (te same parametry, które OGL ustawia po kliknięciu w swoją listę) —
                //   nie zależy od odczytu ukrytej listy gry (na telefonie kliknięcie przekazane do niej nic nie robiło). Formularz wypełnia OGL; nic nie jest wysyłane.
                if (document.body.classList.contains('ogl_initHarvest')) {
                    const co = ((orig && orig.closest('.smallplanet') && orig.closest('.smallplanet').querySelector('.planet-koords')) || {}).textContent || a.getAttribute('title') || '';
                    const m = String(co).match(/(\d+):(\d+):(\d+)/), dest = cpOf(href), meta = n => (document.querySelector('meta[name="' + n + '"]') || {}).content || '';
                    const src = meta('ogame-planet-id') || (String(location.search).match(/[?&]cp=(\d+)/) || [])[1] || '';
                    if (m && dest && src) {
                        e.preventDefault(); e.stopPropagation();
                        document.body.classList.remove('ogl_destinationPicker', 'ogl_initHarvest');
                        const t = moon ? 3 : 1;
                        location.href = 'https://' + location.host + '/game/index.php?page=ingame&component=fleetdispatch&galaxy=' + m[1] + '&system=' + m[2] + '&position=' + m[3] + '&type=' + t
                            + '&oglmode=1&ogldestinationid=' + dest + '&oglfirstsourceid=' + src + '&ogldestinationtype=' + (moon ? 'moon' : 'planet');
                        return;
                    }
                }
                if (!orig) return;
                // Inny wybór celu OGL (np. cel floty na stronie Floty): kliknięcie trafia do linku z listy gry. Na tę chwilę lista jest „wyświetlona”
                //   poza ekranem (OGL czyta z niej tekst współrzędnych — z ukrytej listy dostawał go w innej postaci).
                e.preventDefault(); e.stopPropagation();
                const pl = document.getElementById('planetList'); if (pl) { pl.classList.add('ogc-pick'); void pl.offsetHeight; }
                try { orig.click(); } finally { if (pl) setTimeout(() => pl.classList.remove('ogc-pick'), 0); }
            } catch (err) { App.Logger.error('PlanetList.oglPick', err); }
        },
        _ago: function(ts) {
            if (!ts) return { t: '—', c: '#3a4a5c' }; const m = Math.max(0, Math.floor((Date.now() - ts) / 60000));
            const t = m < 60 ? m + 'm' : m < 1440 ? Math.floor(m / 60) + 'g ' + String(m % 60).padStart(2, '0') + 'm' : Math.floor(m / 1440) + 'd ' + Math.floor((m % 1440) / 60) + 'g';
            return { t: t, c: m < 15 ? '#63e0a1' : m < 60 ? '#f2c14e' : '#5d7188' };
        },
        _tick: function() {
            const el = document.getElementById('ogc-planets'); if (!el) return; const v = App.Storage.get(this.VISIT_KEY, {}) || {};
            el.querySelectorAll('[data-qend]').forEach(x => { const e = +x.getAttribute('data-qend'); x.textContent = e > Date.now() ? this._left(e) : '✔'; });
            el.querySelectorAll('[data-vk]').forEach(x => { const a = this._ago(v[x.getAttribute('data-vk')]); x.setAttribute('data-ago', a.t); x.title = (/m$/.test(x.getAttribute('data-vk')) ? 'Księżyc' : 'Planeta') + ' — ostatnia wizyta: ' + (a.t === '—' ? 'brak' : a.t + ' temu'); x.style.background = a.c; });   // [v54.916] kropka
        },
        on: function() { return App.Storage.getBool(this.KEY, false); },
        _cap: function(lvl) { return 5000 * Math.floor(2.5 * Math.exp(20 * (+lvl || 0) / 33)); },   // pojemność magazynu (wzór gry)
        _f: function(v) { v = Math.max(0, v || 0); return v >= 1e9 ? (v / 1e9).toFixed(2) + 'G' : v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(1) + 'k' : String(Math.floor(v)); },
        _css: function() {
            if (document.getElementById('ogc-pl-css')) return; const st = document.createElement('style'); st.id = 'ogc-pl-css';
            st.textContent = 'body.ogc-pl-mt #planetList,body.ogc-pl-mt #planetbarcomponent>[class*="ogl_"]{display:none!important}'
                + '#ogc-planets .hd{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 2px 5px;font-size:10px;color:#5d7188}#ogc-planets .rf{cursor:pointer;color:#8fe9f3;border:1px solid rgba(70,210,235,.35);border-radius:5px;padding:1px 6px;font-size:11px;background:#13233a}#ogc-planets .rf:hover{background:#1d4a7a}'
                + '#ogc-planets{width:254px;background:#0d1520;border:1px solid #1c3450;border-radius:8px;padding:5px;font:12px Arial,sans-serif;color:#cbdcf0;box-sizing:border-box;position:relative;z-index:5}'
                + '#ogc-planets .row{display:flex;gap:2px;margin-bottom:2px;position:relative}#ogc-planets .pl{flex:1;min-width:0;display:flex;align-items:center;gap:4px;padding:2px 3px;border-radius:6px;background:#111c2a;position:relative;text-decoration:none!important;color:inherit}'
                + '#ogc-planets .pl:hover{background:#16263a}#ogc-planets .pl.cur{background:linear-gradient(90deg,#1d4a7a,#13243a)}'
                + '#ogc-planets .pi{width:34px;height:34px;border-radius:50%;flex:none;object-fit:cover}'
                + '#ogc-planets .nm{flex:1;min-width:0}#ogc-planets .nm b{display:block;color:#e8f1fb;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#ogc-planets .nm i{font-style:normal;color:#8fe9f3;font-size:12px;font-weight:600}'
                + '#ogc-planets .rs{text-align:right;font:600 12px/1.2 monospace;flex:none;margin-left:auto}#ogc-planets .m{color:#c9d3df}#ogc-planets .c{color:#7fb4ff}#ogc-planets .d{color:#63e0a1}#ogc-planets .full{color:#ff6b6b!important}#ogc-planets .warn{color:#f2c14e!important}'
                + '#ogc-planets .mn{width:34px;flex:none;text-decoration:none!important;display:flex;align-items:center;justify-content:center;border-radius:6px;background:#111c2a}#ogc-planets .mn.no{background:transparent}#ogc-planets .mn img{width:28px;height:28px;border-radius:50%;object-fit:cover}#ogc-planets .mn.cur{background:#1d4a7a}'
                + '#ogc-planets .ev{position:absolute;right:-24px;top:50%;transform:translateY(-50%);font-size:11px;font-weight:700;color:#f2c14e}'
                + '#ogc-planets .tot{border-top:1px solid #1c3450;margin-top:5px;padding:5px 3px 1px;font:600 11.5px/1.6 monospace}#ogc-planets .tot div{display:flex;justify-content:space-between;gap:4px}#ogc-planets .tot em{font-style:normal;color:#63e0a1}#ogc-planets .tot .fly{color:#7fb4ff;border-top:1px dashed rgba(127,180,255,.25);margin-top:2px;padding-top:2px}#ogc-planets .tot .fly b{font-weight:600;font-size:10px;margin-left:3px}#ogc-planets .tot .fly b.m{color:#c9d3df}#ogc-planets .tot .fly b.c{color:#7fb4ff}#ogc-planets .tot .fly b.d{color:#63e0a1}'
                + '#ogc-planets .vt{font:600 10.5px/1.25 monospace;white-space:nowrap}#ogc-planets .mn{flex-direction:column;gap:1px}#ogc-planets .mn .vt{font-size:9.5px}'
                + '#ogc-planets .qs{display:flex;flex-wrap:wrap;align-items:center;gap:0 5px}#ogc-planets .qc{font:600 10px/1.25 monospace;color:#f2c14e;white-space:nowrap}#ogc-planets .qc span{margin-left:0}#ogc-planets .mn .qc{font-size:9px}'
                + '#ogc-planets .rl{display:flex;align-items:center;justify-content:flex-end;gap:3px}#ogc-planets .vb{width:4px;height:11px;border-radius:2px;background:#22324a;display:flex;flex-direction:column;justify-content:flex-end;overflow:hidden;flex:none}#ogc-planets .vb i{display:block;width:100%}'
                + '#ogc-planets .ms{font:600 9px/1.2 monospace;color:#c9d3df;white-space:nowrap}#ogc-planets .rsch{font:600 10.5px Arial;color:#c99bff;margin:0 3px 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
                + '#ogc-planets .ogc-gpb-out{position:absolute;left:100%;bottom:2px;margin-left:4px;display:flex;gap:3px;padding:1px 3px;border-radius:4px;background:rgba(13,21,32,.85);white-space:nowrap;z-index:6}#ogc-planets .ogc-gpb-out .ogc-gpb{font-size:11px}#ogc-planets .ev{top:2px!important;right:auto!important;left:100%;margin-left:4px;transform:none!important;display:flex;flex-direction:column;align-items:flex-start;line-height:1.15}#ogc-planets .ev i{font-style:normal}#ogc-planets .ev .evo{color:#f2c14e}#ogc-planets .ev .evb{color:#63e0a1}'
                + '#ogc-planets .pl{flex-direction:column;align-items:stretch;gap:4px;padding:5px 6px;border-radius:8px}#ogc-planets .row{margin-bottom:4px}#ogc-planets .top{display:flex;align-items:center;gap:6px;min-width:0}'
                + '#ogc-planets .pi{width:26px;height:26px}#ogc-planets .nm{display:flex;align-items:baseline;gap:6px;min-width:0}#ogc-planets .nm b{display:inline;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ogc-planets .nm i{font:600 11px monospace;white-space:nowrap}'
                + '#ogc-planets .pills{display:flex;gap:3px}#ogc-planets .pill{flex:1;min-width:0;position:relative;height:16px;border-radius:4px;background:#1a2738;overflow:hidden;justify-content:center}'
                + '#ogc-planets .pill .vb{position:absolute;left:0;top:0;bottom:0;right:0;width:auto;height:auto;background:transparent;display:block;border-radius:0}#ogc-planets .pill .vb i{display:block;height:100%}'
                + '#ogc-planets .pill .v{position:relative;font:600 10.5px/16px monospace;white-space:nowrap}#ogc-planets .pills .none{flex:1;text-align:center;color:#5d7188;font:9.5px/16px Arial}'
                + '#ogc-planets .qs{gap:3px 4px}#ogc-planets .qc,#ogc-planets .pl .vt{font:600 9.5px/14px monospace;border-radius:4px;padding:0 4px}#ogc-planets .qc{background:rgba(242,193,78,.12)}#ogc-planets .pl .vt{background:rgba(99,224,161,.1)}'
                + '#ogc-planets .mn{width:28px;border-radius:8px}#ogc-planets .mn img{width:22px;height:22px}'
                + '#ogc-planets .pl{flex-direction:row!important;align-items:center!important;gap:5px!important;padding:4px 4px!important}#ogc-planets .row{margin-bottom:3px!important}#ogc-planets .top{flex:1;min-width:0;align-items:center}#ogc-planets .pi{width:30px!important;height:30px!important}'
                + '#ogc-planets .nm{display:flex!important;flex-direction:column;align-items:flex-start!important;gap:0!important;min-width:0}#ogc-planets .nm b{font-size:12px!important;max-width:100%}#ogc-planets .nm i{font-size:10.5px!important}'
                + '#ogc-planets .pills{flex-direction:column;gap:2px;width:58px;flex:none}#ogc-planets .pill{flex:none;height:14px}#ogc-planets .pill .v{font:600 10px/14px monospace!important}#ogc-planets .pills .none{font:9px/1.2 Arial;white-space:normal}'
                + '#ogc-planets .qs{display:flex;align-items:center;gap:4px;margin-top:2px;min-height:6px}#ogc-planets .qc.lts{background:none!important;padding:0!important;display:inline-flex;align-items:center;gap:2px;cursor:help}'
                + '#ogc-planets .lt{display:inline-block;width:10px;height:3px;border-radius:2px}#ogc-planets .lt-b{background:#ff9f5a}#ogc-planets .lt-lb{background:#63e0a1}#ogc-planets .lt-lr{background:#c99bff}#ogc-planets .lt-s{background:#7fb4ff}#ogc-planets .ltt{font:600 9px monospace;color:#8298af;margin-left:2px}'
                + '#ogc-planets .vt{display:inline-block;width:6px;height:6px;border-radius:50%;padding:0!important;background:#3a4a5c;cursor:help;flex:none}#ogc-planets .mn .vt{width:5px;height:5px}'
                + '#ogc-planets .mn{width:56px!important;padding:3px 2px;gap:2px!important;justify-content:center}#ogc-planets .mn .mt{display:flex;align-items:center;gap:3px}#ogc-planets .mn .mt img{width:24px!important;height:24px!important}'
                + '#ogc-planets .mn .mx{display:flex;flex-direction:column;align-items:center;gap:3px}#ogc-planets .mn .mr{display:flex;flex-direction:column;align-items:center;font:600 9px/1.15 monospace}#ogc-planets .mn .mr b{font-weight:600}'
                + '#ogc-planets .mn .mfl{margin-top:2px;font:600 9.5px/14px monospace;color:#ff9f5a;background:rgba(255,159,90,.12);border-radius:4px;padding:0 4px;white-space:nowrap;cursor:help}'
                + '#ogc-planets .oglm{margin:0 0 6px}#ogc-planets .tb{display:flex;gap:3px;margin:0 0 5px;padding:3px;background:#111c2a;border:1px solid #1c3450;border-radius:7px}#ogc-planets .tbb{flex:1;display:flex;flex-direction:column;align-items:center;gap:1px;padding:3px 0 2px;border-radius:5px;cursor:pointer;color:#8298af;border:1px solid transparent;background:none}#ogc-planets .tbb i{font-style:normal;font-size:15px;line-height:1}#ogc-planets .tbb em{font-style:normal;font-size:8.5px;letter-spacing:.2px}#ogc-planets .tbb:hover{background:#13233a;color:#8fe9f3;border-color:rgba(70,210,235,.3)}#ogc-planets .tbb.on{background:#2a2414;color:#f2c14e;border-color:#6a5420}#ogc-planets .tb .rf{padding:3px 0 2px;font-size:inherit;border:1px solid transparent;background:none;color:#8298af}#ogc-planets .tb .rf:hover{background:#13233a;color:#8fe9f3;border-color:rgba(70,210,235,.3)}body.ogc-pl-mt #planetList.ogc-pick{display:block!important;position:fixed!important;left:-10000px!important;top:0!important;opacity:0!important;pointer-events:none!important}body.ogl_destinationPicker #ogc-planets{box-shadow:0 0 0 2px #f2c14e,0 0 18px rgba(242,193,78,.45)}body.ogl_destinationPicker #ogc-planets a.pl,body.ogl_destinationPicker #ogc-planets a.mn{cursor:crosshair}#ogc-planets .oglm:empty{display:none}#ogc-planets .oglm .ogc-oglm-in{display:flex!important;width:auto!important;margin:0!important}'
                + '#ogc-planets .age{color:#5d7188;font:9px Arial;text-align:center;margin-top:2px}';
            document.head.appendChild(st);
        },
        // Planety z listy gry (kolejność, nazwy, linki, obrazki, budowa, księżyce).
        planets: function() {
            const out = []; document.querySelectorAll('#planetList .smallplanet').forEach(sp => {
                const a = sp.querySelector('a.planetlink'), ko = sp.querySelector('.planet-koords'), nm = sp.querySelector('.planet-name'), img = sp.querySelector('img.planetPic, .planetPic'), ml = sp.querySelector('a.moonlink');
                const co = ko ? (String(ko.textContent).match(/\[?\d+:\d+:\d+\]?/) || [''])[0].replace(/^\[?/, '[').replace(/\]?$/, ']') : ''; if (!a || !co) return;
                const mi = ml && ml.querySelector('img');
                // [v54.924] Ikona budowy: gra stawia ikonę PLANETY za linkiem księżyca, więc „następna po księżycu” to nie znaczy „księżyc”.
                //   Księżyc = ikona z klasą „moon” albo prowadząca do księżyca (cp = id księżyca); każda inna = planeta.
                const cpOf = h => (String(h || '').match(/[?&]cp=(\d+)/) || [])[1] || '', mcp = ml ? cpOf(ml.getAttribute('href')) : '', bld = { p: false, m: false };
                sp.querySelectorAll('.constructionIcon').forEach(ci => { if (ml && (ci.classList.contains('moon') || ml.contains(ci) || (mcp && cpOf(ci.getAttribute('href')) === mcp))) bld.m = true; else bld.p = true; });
                out.push({ id: (sp.id || '').replace(/\D/g, ''), coords: co, name: nm ? nm.textContent.trim() : co, href: a.getAttribute('href'), img: img ? img.getAttribute('src') : '',
                    cur: sp.classList.contains('hightlightPlanet'), build: bld.p,
                    moon: ml ? { href: ml.getAttribute('href'), img: mi ? mi.getAttribute('src') : '', cur: sp.classList.contains('hightlightMoon'), build: bld.m } : null });
            });
            return out;
        },
        // Floty w locie wg współrzędnych startu (lista zdarzeń gry, jeśli jest na stronie).
        // [v54.907] Floty z planety (lista zdarzeń gry): out = jeszcze lecą do celu (wylot), back = już wracają (powrót, którego wylot zniknął).
        //   Każda flota raz — gra daje nogom kolejne id (wylot N, powrót N+1).
        _fleets: function() {
            const out = {}, back = {}, rows = Array.prototype.slice.call(document.querySelectorAll('#eventContent tr.eventFleet, #eventContent .eventFleet'));
            const id = r => parseInt(String(r.id || '').replace(/\D/g, ''), 10) || 0, co = r => { const o = r.querySelector('.coordsOrigin'); return o ? (String(o.textContent).match(/\[\d+:\d+:\d+\]/) || [''])[0] : ''; };
            const isRet = r => r.getAttribute('data-return-flight') === 'true' || r.getAttribute('data-return-flight') === '1';
            const outIds = new Set(rows.filter(r => !isRet(r)).map(id).filter(Boolean)), seen = new Set();
            rows.forEach(r => { const k = id(r); if (k && seen.has(k)) return; if (k) seen.add(k); const c = co(r); if (!c) return;
                if (!isRet(r)) out[c] = (out[c] || 0) + 1; else if (!(k && outIds.has(k - 1))) back[c] = (back[c] || 0) + 1; });
            return { out: out, back: back };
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
                if (!this.on() || !host) { document.body.classList.remove('ogc-pl-mt'); this._oglMenu(null); if (el) el.remove(); return; }
                this._css(); document.body.classList.add('ogc-pl-mt');
                if (!el) { el = document.createElement('div'); el.id = 'ogc-planets'; el.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-pl="refresh"]'); if (b) { e.preventDefault(); this.refresh(); return; } const tb = e.target.closest && e.target.closest('[data-tb]'); if (tb) { e.preventDefault(); const k = tb.getAttribute('data-tb'); if (k === 'account' && App.AccountView) App.AccountView.open(); if (k === 'settings') { if (App.Collect && App.Collect.toggleOpt) App.Collect.toggleOpt(); else { const sb = document.getElementById('ogc-settings-btn'); if (sb) sb.click(); } } return; } if (App.Collect && App.Collect.onClick(e)) return; this._oglPick(e); }); }
                if (el.previousElementSibling !== host) host.parentNode.insertBefore(el, host.nextSibling);
                const FB = App.Storage.get('ogc_fleet_by_planet', {}) || {};   // [v54.918] flota stacjonująca (Flota księżyca / ⟳)
                const GB = App.GoalPlus && App.GoalPlus.planetBadges ? App.GoalPlus.planetBadges() : {};   // [v54.905] 🎯 cele / ✈ transport
                const Q = App.Storage.get(this.QKEY, {}) || {}, R = App.Storage.get('ogc_planet_resources', {}) || {}, fl = this._fleets(), W = this.WARN; let tm = 0, tc = 0, td = 0, pm = 0, pc = 0, pd = 0, oldest = 0;
                const add = (r, raw) => { if (!r) return; tm += r.m; tc += r.c; td += r.d; pm += +raw.prodM || 0; pc += +raw.prodC || 0; pd += +raw.prodD || 0; if (raw.ts && (!oldest || raw.ts < oldest)) oldest = raw.ts; };
                const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
                const rows = this.planets().map(p => {
                    const raw = R[p.coords], r = this._res(raw), rm = p.moon ? R[p.coords + 'm'] : null, rmR = rm ? this._res(rm) : null, rmS = rmR ? rmR.m + rmR.c + rmR.d : 0; add(r, raw || {}); if (rm) add(rmR, rm);
                    const mq = p.moon ? this._chips(Q[p.coords + 'm'], esc, p.moon.build, true) : '';
                    const cls = f => f == null ? '' : f >= 0.999 ? ' full' : f >= W ? ' warn' : '';
                    // [v54.915] Wariant D: pigułki = liczba + zapełnienie magazynu (tło), kolejki i ⏱ jako plakietki.
                    const FILL = ['rgba(201,211,223,.22)', 'rgba(127,180,255,.25)', 'rgba(99,224,161,.22)'];
                    const res = r ? '<div class="pills">' + ['m', 'c', 'd'].map((k, j) => { const f = r[k + 'f'], bg = f == null ? 'transparent' : f >= 0.999 ? 'rgba(255,107,107,.35)' : f >= W ? 'rgba(242,193,78,.32)' : FILL[j];
                        return '<div class="rl pill ' + k + cls(f) + '" title="' + ({ m: 'Metal', c: 'Kryształ', d: 'Deuter' })[k] + (f != null ? ' — magazyn ' + Math.round(f * 100) + '%' : ' — pojemność magazynu nieznana (wejdź na planetę albo ⟳)') + '"><span class="vb"><i style="width:' + (f != null ? Math.round(Math.min(1, f) * 100) : 0) + '%;background:' + bg + '"></i></span><span class="v">' + this._f(r[k]) + '</span></div>'; }).join('') + '</div>'
                        : '<div class="pills"><div class="none">brak odczytu — otwórz Imperium albo ⟳</div></div>';
                    return '<div class="row"><a class="pl' + (p.cur ? ' cur' : '') + '" href="' + esc(p.href) + '" title="' + esc(p.name + ' ' + p.coords) + '">'
                        + '<div class="top">' + (p.img ? '<img class="pi" src="' + esc(p.img) + '" alt="">' : '<span class="pi" style="background:#22324a"></span>')
                        + '<span class="nm"><b>' + esc(p.name) + '</b><i>' + esc(p.coords.replace(/[[\]]/g, '')) + '</i>'
                        + '<div class="qs">' + this._chips(Q[p.coords], esc, p.build) + '<span class="vt" data-vk="' + esc(p.coords) + '"></span></div></span></div>' + res
                        + '</a>'
                        + (p.moon ? '<a class="mn' + (p.moon.cur ? ' cur' : '') + '" href="' + esc(p.moon.href) + '" title="' + esc('Księżyc ' + p.coords + (rmR ? ' — metal ' + this._f(rmR.m) + ', kryształ ' + this._f(rmR.c) + ', deuter ' + this._f(rmR.d) : '')) + '">' + '<span class="mt">' + (p.moon.img ? '<img src="' + esc(p.moon.img) + '" alt="">' : '🌙') + '<span class="mx">' + (mq ? '<span class="qs">' + mq + '</span>' : '') + '<span class="vt" data-vk="' + esc(p.coords + 'm') + '"></span></span></span>'   // [v54.917] szerszy kafelek: obrazek + budowa + wizyta, pod spodem surowce księżyca
                            + (rmR && rmS > 0 ? '<span class="mr"><b class="m">' + this._f(rmR.m) + '</b><b class="c">' + this._f(rmR.c) + '</b><b class="d">' + this._f(rmR.d) + '</b></span>' : '') + this._moonFleet(FB[p.coords + 'm'], esc) + '</a>' : '<span class="mn no"></span>')
                        + (GB[p.coords] ? '<span class="ogc-gpb-out">' + (GB[p.coords].goal || '') + (GB[p.coords].fly || '') + '</span>' : '')   // [v54.907] obok księżyca, jak przy OGL
                        + (fl.out[p.coords] || fl.back[p.coords] ? '<span class="ev">' + (fl.out[p.coords] ? '<i class="evo" title="Floty z tej planety lecące do celu">' + fl.out[p.coords] + '➤</i>' : '') + (fl.back[p.coords] ? '<i class="evb" title="Floty wracające na tę planetę">◀' + fl.back[p.coords] + '</i>' : '') + '</span>' : '') + '</div>';
                }).join('');
                const msu = (m, c, d) => m + c * 1.5 + d * 3;
                // [v54.914] Metal / Kryształ / Deuter = planety (i księżyce); „✈ W locie” osobno pod nimi; MSU = całość (planety + w locie).
                let fr = { m: 0, c: 0, d: 0 }; try { fr = App.Features.Passive.sumFlightResources() || fr; } catch (_) { /* brak lotów */ }
                const frS = (fr.m || 0) + (fr.c || 0) + (fr.d || 0);
                const flyRow = '<div class="fly" title="Surowce na pokładach Twoich flot (lista zdarzeń gry): metal · kryształ · deuter — wliczone do MSU"><span>✈ W locie</span><span>' + (frS > 0 ? '<b class="m">' + this._f(fr.m) + '</b> <b class="c">' + this._f(fr.c) + '</b> <b class="d">' + this._f(fr.d) + '</b>' : '<b style="color:#5d7188">—</b>') + '</span></div>';
                const last = App.Storage.get('ogc_last_empire_fetch', 0);
                // [v54.929] Belka MT (odpowiednik paska OGL): zbieranie, planeta↔księżyc, podsumowanie konta, opcje, odświeżenie danych.
                const run = App.Collect && App.Collect.st(), tbB = (k, i, l, t, on) => '<span class="tbb' + (on ? ' on' : '') + '" ' + k + ' title="' + t + '"><i>' + i + '</i><em>' + l + '</em></span>';
                const head = '<div class="tb">' + (App.Collect ? tbB('data-pl="collect"', '📦', run && !run.link ? 'Zbieranie' : 'Zbierz', 'Zbierz surowce ze wszystkich planet na jedną (Flota wypełniana po kolei, Wyślij klikasz Ty)', run && !run.link)
                        + tbB('data-pl="link"', '🔗', 'Księżyc', 'Planeta ↔ księżyc: z każdej planety na jej księżyc (albo z księżyców na planety, gdy jesteś na księżycu)', run && run.link) : '')
                    + (App.AccountView ? tbB('data-tb="account"', '🏛', 'Konto', 'Podsumowanie konta: punkty, produkcja, budynki, statki, obrona', false) : '')
                    + tbB('data-tb="settings"', '⚙', 'Opcje', 'Opcje belki: statek i misja dla Zbierz / Księżyc', !!(App.Collect && App.Collect.optOpen))
                    + '<span class="tbb rf" data-pl="refresh" title="Pobierz surowce, magazyny i kolejki wszystkich planet (eksport konta + strona Imperium)"><i>' + (this._busy ? '⏳' : '⟳') + '</i><em>Odśwież</em></span></div>'
                    + '<div class="hd"><span>' + (this._msg || (last ? 'dane: ' + this._ago(last).t + ' temu' : 'dane z odwiedzonych planet')) + '</span></div>';
                const rq = Q._research && Q._research.end > Date.now() ? '<div class="rsch" title="Badanie (wspólne dla konta)">🔬 ' + esc(Q._research.name || 'Badanie') + ' · <span data-qend="' + Q._research.end + '">' + this._left(Q._research.end) + '</span></div>' : '';
                let body = el.querySelector(':scope > .plb'); if (!body) { el.innerHTML = '<div class="oglm"></div><div class="plb"></div>'; body = el.querySelector(':scope > .plb'); }   // [v54.919] stały slot na menu OGLight
                this._oglMenu(null);   // [v54.928] pasek OGL nad planetami ukryty (zbieranie jest własne: 📦 Zbierz) — zostaje w ukrytej liście gry / OGL
                body.innerHTML = head + (App.Collect ? App.Collect.barHtml() : '') + rq + rows + '<div class="tot"><div><span class="m">Metal</span><span>' + this._f(tm) + ' <em>+' + this._f(pm * 24) + '</em></span></div><div><span class="c">Kryształ</span><span>' + this._f(tc) + ' <em>+' + this._f(pc * 24) + '</em></span></div>'
                    + '<div><span class="d">Deuter</span><span>' + this._f(td) + ' <em>+' + this._f(pd * 24) + '</em></span></div>' + flyRow + '<div><b>MSU</b><span>' + this._f(msu(tm + (fr.m || 0), tc + (fr.c || 0), td + (fr.d || 0))) + ' <em>+' + this._f(msu(pm, pc, pd) * 24) + '</em></span></div></div>'
                    ;   // [v54.919] bez legendy i „najstarszego odczytu” pod MSU (opisy w dymkach)
                this._tick();
            } catch (e) { App.Logger.error('PlanetList.render', e); }
        },
        setup: function() {
            try {
                this._visit(); this._capture(); this._captureBoxes(); this.render(); const host = document.getElementById('planetList');
                if (host) new MutationObserver(App.Utils.debounce(() => { if (this.on()) this.render(); }, 300)).observe(host, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
                setInterval(() => { if (!document.hidden && this.on()) this.render(); }, 30000);
                setInterval(() => { if (!document.hidden && this.on()) this._tick(); }, 10000);   // licznik czasu od wizyty
            } catch (e) { App.Logger.error('PlanetList.setup', e); }
        }
    };
    // [v54.889] Od razu przy starcie skryptu (bez czekania na resztę modułów): lista gry / OGL znika, nasza staje w jej miejscu — bez mignięcia dwóch list.
    try { if (App.PlanetList.on()) { App.PlanetList._css(); document.body.classList.add('ogc-pl-mt'); App.PlanetList._capture(); App.PlanetList._captureBoxes(); App.PlanetList.render(); } } catch (ePl0) { /* setup() spróbuje ponownie */ }
