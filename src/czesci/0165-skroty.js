// ============================================================
// [55.151] SKRÓTY KLAWISZOWE — jak w OGLight, ale bez przycisków: każdej akcji można przypisać klawisz (Opcje › „Skróty klawiszowe”).
//   Zapis: ogc_hotkeys = { idAkcji: 'Shift+F' } (puste = brak klawisza). [55.152] Dla przypisanych klawiszy pojawiają się przyciski na dole ekranu (wyłącznik: ogc_hotkeys_bar). Klawisze nie działają, gdy piszesz w polu tekstowym.
//   Kombinacja = Ctrl/Alt/Shift/Meta + kod fizycznego klawisza (litera/cyfra/strzałka/F1…), więc działa tak samo przy każdym układzie klawiatury.
// ============================================================
App.Keys = {
    KEY: 'ogc_hotkeys',
    // [id, nazwa, grupa, klawisz domyślny, funkcja]
    ACTIONS: function() {
        const go = (c) => () => { const id = (document.querySelector('meta[name="ogame-planet-id"]') || {}).content; location.href = App.Checklist._baseUrl() + c + (id ? '&cp=' + id : ''); };
        const planet = (d) => () => this.stepPlanet(d), tab = (g) => () => { if (App.TbGroups && App.TbGroups.on()) { App.Storage.setRaw(App.TbGroups.TAB_KEY, g); App.TbGroups.apply(); } };
        const dash = (k) => () => { if (App.Dash) App.Dash.go(k); };
        return [
            ['planet_next', 'Następna planeta', 'Planety', '', planet(1)], ['planet_prev', 'Poprzednia planeta', 'Planety', '', planet(-1)], ['moon_toggle', 'Planeta ↔ księżyc', 'Planety', '', () => this.toggleMoon()],
            ['g_overview', 'Przegląd', 'Gra', '', go('overview')], ['g_supplies', 'Surowce', 'Gra', '', go('supplies')], ['g_facilities', 'Budynki', 'Gra', '', go('facilities')], ['g_research', 'Badania', 'Gra', '', go('research')],
            ['g_shipyard', 'Stocznia', 'Gra', '', go('shipyard')], ['g_defenses', 'Obrona', 'Gra', '', go('defenses')], ['g_fleet', 'Flota (wysyłanie)', 'Gra', '', go('fleetdispatch')], ['g_galaxy', 'Galaktyka', 'Gra', '', go('galaxy')],
            ['g_empire', 'Imperium', 'Gra', '', () => { location.href = App.Checklist._empireUrl(); }], ['g_lfb', 'Formy życia: budynki', 'Gra', '', go('lfbuildings')], ['g_lfr', 'Formy życia: badania', 'Gra', '', go('lfresearch')],
            ['g_messages', 'Wiadomości', 'Gra', '', go('messages')], ['g_alliance', 'Sojusz', 'Gra', '', go('alliance')], ['g_trader', 'Handlarz', 'Gra', '', go('traderOverview')], ['g_highscore', 'Statystyki', 'Gra', '', go('highscore')],
            ['o_enter', 'Enter (dalej / wyślij)', 'Flota', '', () => this.enter()], ['f_all', 'Zaznacz wszystkie statki / surowce', 'Flota', '', () => this.fleetAll()], ['f_reset', 'Wyzeruj zaznaczenie', 'Flota', '', () => this.fleetClick('#resetall')], ['f_invert', 'Odwróć zaznaczenie statków', 'Flota', '', () => this.fleetInvert()],
            ['f_prev', 'Wybierz statki z ostatnio wysłanej floty', 'Flota', 'P', () => this.fleetPrev()], ['f_cargo', 'Tyle DT, by zabrać wszystkie surowce', 'Flota', 'Q', () => this.fleetCargo()],
            ['x_dt', 'Ekspedycja DT z tej planety', 'Flota', '', () => this.expHere(203)], ['x_mt', 'Ekspedycja MT z tej planety', 'Flota', '', () => this.expHere(202)], ['x_pf', 'Ekspedycja Pionierem z tej planety', 'Flota', '', () => this.expHere(219)],
            ['q_collect', 'Szybkie zbieranie z tej planety (do celu ze Zbierz)', 'Flota', '', () => this.collectHere()], ['q_save', 'Fleetsave (cała flota i surowce)', 'Flota', '', () => this.fleetsave()],
            ['gal_gn', 'Następna galaktyka', 'Galaktyka', '', () => this.galClick('.galaxy_icons.next[onclick*="ArrowUp"]')], ['gal_gp', 'Poprzednia galaktyka', 'Galaktyka', '', () => this.galClick('.galaxy_icons.prev[onclick*="ArrowDown"]')],
            ['gal_sn', 'Następny układ', 'Galaktyka', '', () => this.galClick('.galaxy_icons.next[onclick*="ArrowRight"]')], ['gal_sp', 'Poprzedni układ', 'Galaktyka', '', () => this.galClick('.galaxy_icons.prev[onclick*="ArrowLeft"]')],
            ['gal_reload', 'Odśwież galaktykę', 'Galaktyka', '', () => this.galClick('#galaxyHeader .btn_blue[onclick^="submitForm"]')], ['gal_spy', 'Szpieguj układ', 'Galaktyka', '', () => this.galClick('#galaxyHeader a.spysystemlink')], ['gal_disc', 'Wyślij odkrycie', 'Galaktyka', '', () => this.galClick('#discoverSystemBtn')],
            ['pp_cycle', 'Kolejny wygląd panelu planet', 'Planety', '', () => this.cyclePanel()],
            ['mt_panel', 'MultiTool: pokaż / ukryj panel', 'MultiTool', 'Shift+F', () => { const p = App.State.ui && App.State.ui.panel; if (p) p.style.visibility = (p.style.visibility === 'hidden') ? 'visible' : 'hidden'; }],
            ['mt_roll', 'MultiTool: zwiń / rozwiń panel', 'MultiTool', '', () => { const h = App.State.ui && App.State.ui.header; if (h) h.click(); }],
            ['mt_mini', 'MultiTool: Full ↔ Mini', 'MultiTool', '', () => { const b = document.querySelector('#customOgamePanelFull #ogc-header-right button:first-child'); if (b) b.click(); }],
            ['mt_tags', 'MultiTool: tagi planet (historia)', 'MultiTool', '', () => { if (App.GalTags) App.GalTags.openList(); }],
            ['mt_map', 'MultiTool: mapa planet', 'MultiTool', '', () => { const b = document.getElementById('ogc-map-btn-tb'); if (b) b.click(); else if (App.PlanetMap) App.PlanetMap.show(); }],
            ['mt_t_teraz', 'MultiTool: zakładka Teraz', 'MultiTool', '', tab('teraz')], ['mt_t_rozwoj', 'MultiTool: zakładka Rozwój', 'MultiTool', '', tab('rozwoj')], ['mt_t_flota', 'MultiTool: zakładka Flota', 'MultiTool', '', tab('flota')], ['mt_t_narz', 'MultiTool: zakładka Narzędzia', 'MultiTool', '', tab('narz')],
            ['mt_floty', 'MultiTool: lista flot', 'MultiTool', '', dash('floty')], ['mt_exp', 'MultiTool: wyślij ekspedycje', 'MultiTool', '', dash('a_exp')], ['mt_col', 'MultiTool: zbierz surowce', 'MultiTool', '', dash('a_col')],
            ['mt_ekspe', 'MultiTool: okno ekspedycji', 'MultiTool', '', dash('ekspe')], ['mt_ekspe_w', 'MultiTool: wyniki ekspedycji (Przegląd)', 'MultiTool', '', () => this.expeTab('overview')], ['mt_ekspe_a', 'MultiTool: analiza ekspedycji', 'MultiTool', '', () => this.expeTab('analysis')], ['mt_zwrot', 'MultiTool: zwrot inwestycji', 'MultiTool', '', dash('zwrot')], ['mt_cele', 'MultiTool: cele', 'MultiTool', '', dash('cele')], ['mt_imperium', 'MultiTool: Imperium (stan)', 'MultiTool', '', dash('imperium')]
        ];
    },
    BTN_KEY: 'ogc_hotkeys_btn',   // [55.196] które akcje pokazywać jako przyciski na ekranie: { id: true/false }; bez wpisu = tak, gdy akcja ma klawisz
    // [55.211] przyciski tylko tam, gdzie się przydają: akcje floty — na stronie wysyłania floty, akcje galaktyki — w galaktyce, reszta wszędzie
    ctxOk: function(id, onFleet, onGal) { return /^(o_|f_|x_|q_)/.test(id) ? onFleet : /^gal_/.test(id) ? onGal : true; },
    PREV_KEY: 'ogc_fleet_prev',
    btnOn: function(id, key) { const o = App.Storage.get(this.BTN_KEY, null); return o && Object.prototype.hasOwnProperty.call(o, id) ? !!o[id] : !!key; },
    setBtn: function(id, v) { const o = Object.assign({}, App.Storage.get(this.BTN_KEY, null) || {}); o[id] = !!v; App.Storage.set(this.BTN_KEY, o); this.bar(); },
    BAR_KEY: 'ogc_hotkeys_bar',   // [55.152] czy pokazywać przyciski ekranowe (domyślnie tak)
    _list: null,
    list: function() { return this._list || (this._list = this.ACTIONS.call(this)); },
    map: function() { const v = App.Storage.get(this.KEY, null), o = {}; this.list().forEach(a => { o[a[0]] = (v && Object.prototype.hasOwnProperty.call(v, a[0])) ? String(v[a[0]] || '') : a[3]; }); return o; },
    set: function(id, combo) {   // przypisanie; ten sam klawisz zabierany innej akcji (żeby jedna kombinacja nie odpalała dwóch rzeczy)
        const m = this.map(); if (combo) Object.keys(m).forEach(k => { if (k !== id && m[k] === combo) m[k] = ''; }); m[id] = combo || ''; App.Storage.set(this.KEY, m); this._cache = null; this.bar();
    },
    reset: function() { App.Storage.set(this.KEY, {}); this._cache = null; this.bar(); },
    clearAll: function() { const o = {}; this.list().forEach(a => { o[a[0]] = ''; }); App.Storage.set(this.KEY, o); this._cache = null; this.bar(); },
    // ── [55.152] przyciski na ekranie (jak w OGLight): tylko dla akcji z przypisanym klawiszem, tylko gdy użytkownik coś przypisał; wyłącznik w oknie skrótów ──
    barOn: function() { return App.Storage.get(this.BAR_KEY, true) !== false; },
    setBar: function(v) { App.Storage.set(this.BAR_KEY, !!v); this.bar(); },
    _short: function(a) { return String(a[1]).replace(/^MultiTool:\s*/, '').replace('Następna planeta', 'Planeta →').replace('Poprzednia planeta', '← Planeta').replace('Planeta ↔ księżyc', 'Planeta/Księżyc').replace('pokaż / ukryj panel', 'Panel').replace('zwiń / rozwiń panel', 'Zwiń').replace('Flota (wysyłanie)', 'Wyślij flotę').replace('zakładka ', '').replace('Formy życia: ', 'FŻ ').replace('wyślij ekspedycje', 'Wyślij ekspedycje').replace('zbierz surowce', 'Zbierz'); },
    bar: function() {
        try {
            let el = document.getElementById('ogc-keys-bar'); const map = this.map();
            const onFleet = /component=fleetdispatch/.test(location.search), onGal = /component=galaxy/.test(location.search), items = this.list().filter(a => this.btnOn(a[0], map[a[0]]) && this.ctxOk(a[0], onFleet, onGal));
            if (!this.barOn() || !document.body) { if (el) el.remove(); return; }   // [55.177] przycisk Enter jest stały (jak w OGLight), nawet bez przypisanych klawiszy
            if (!document.getElementById('ogc-keys-bar-css')) { const st = document.createElement('style'); st.id = 'ogc-keys-bar-css'; st.textContent = this.barCss; (document.head || document.documentElement).appendChild(st); }
            if (!el) { el = document.createElement('div'); el.id = 'ogc-keys-bar'; document.body.appendChild(el); el.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('button[data-kb]'); if (!b) return; ev.preventDefault(); if (b.getAttribute('data-kb') === '__enter') { this.enter(); return; } const a = this.list().find(x => x[0] === b.getAttribute('data-kb')); if (a) { try { a[4](); } catch (er) { App.Logger.error('Keys.bar.' + a[0], er); } } }); }
            const e = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
            el.innerHTML = items.map(a => '<button type="button" data-kb="' + a[0] + '" data-tip="' + e(a[1]) + (map[a[0]] ? ' (' + e(this.pretty(map[a[0]])) + ')' : '') + '"><b>' + (map[a[0]] ? e(this.pretty(map[a[0]])) : '▶') + '</b><span>' + e(this._short(a)) + '</span></button>').join('') + (onFleet ? '<button type="button" data-kb="__enter" class="ent" data-tip="Enter — dalej / wyślij"><b>↵</b><span>Enter</span></button>' : '');
        } catch (er) { App.Logger.error('Keys.bar', er); }
    },
    enter: function() {   // [55.177] jak Enter w OGLight: „Dalej” / „Wyślij” na stronach floty — klika pierwszy aktywny przycisk, a gdy go nie ma, wysyła Enter do strony
        try { const ok = n => n && n.offsetParent !== null && !n.classList.contains('off') && !n.disabled; const b = ['#sendFleet', '#continueToFleet3', '#continueToFleet2'].map(q => document.querySelector(q)).find(ok);
            if (b) { b.click(); return; }
            ['keydown', 'keyup'].forEach(t => document.dispatchEvent(new KeyboardEvent(t, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true })));
        } catch (er) { App.Logger.error('Keys.enter', er); }
    },
    barCss: '#ogc-keys-bar{position:fixed;left:0;right:0;bottom:6px;z-index:2147482000;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;padding:0 8px;pointer-events:none;font-family:Arial,sans-serif}'
        + '#ogc-keys-bar button{pointer-events:auto;cursor:pointer;min-width:64px;max-width:120px;padding:6px 10px;display:flex;flex-direction:column;align-items:center;gap:2px;background:rgba(14,24,40,.88);border:1px solid #2a4a72;border-radius:10px;color:#dce9f6;box-shadow:0 2px 8px rgba(0,0,0,.45)}'
        + '#ogc-keys-bar button:hover{border-color:#3fd8ea;background:rgba(20,40,64,.95)}#ogc-keys-bar button:active{transform:translateY(1px)}'
        + '#ogc-keys-bar b{font:700 14px monospace;color:#3fd8ea}#ogc-keys-bar span{font-size:10px;color:#9fb4c9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}'
        // telefon: większe przyciski, wyżej (nad paskiem przeglądarki), przy wielu zawijane w rzędy rosnące w górę
        + 'html.ogc-mobile #ogc-keys-bar{bottom:calc(64px + env(safe-area-inset-bottom,0px));flex-wrap:wrap-reverse;gap:8px;padding:0 6px}'
        + 'html.ogc-mobile #ogc-keys-bar button{min-width:76px;min-height:58px;max-width:none;flex:1 1 76px;padding:10px 8px;border-radius:12px}'
        + 'html.ogc-mobile #ogc-keys-bar b{font-size:19px}html.ogc-mobile #ogc-keys-bar span{font-size:12px}'
        // [55.211] komputer: same klawisze bez opisów; opis w dymku dopiero po najechaniu
        + 'html:not(.ogc-mobile) #ogc-keys-bar button{position:relative;min-width:34px;padding:6px 9px}#ogc-keys-bar span{display:none}'
        + 'html:not(.ogc-mobile) #ogc-keys-bar button::after{content:attr(data-tip);position:absolute;left:50%;bottom:calc(100% + 8px);transform:translateX(-50%);background:#0b1522;border:1px solid #3fd8ea;color:#dce9f6;font:12px Arial,sans-serif;padding:5px 9px;border-radius:7px;white-space:nowrap;pointer-events:none;opacity:0;visibility:hidden;transition:opacity .12s}'
        + 'html:not(.ogc-mobile) #ogc-keys-bar button:hover::after{opacity:1;visibility:visible}',
    // ── kombinacja z zdarzenia ──
    combo: function(e) {
        const c = e.code || ''; if (!c || /^(Control|Shift|Alt|Meta|OS)(Left|Right)?$/.test(c) || c === 'ContextMenu') return '';
        const k = /^Key([A-Z])$/.test(c) ? c.slice(3) : /^Digit(\d)$/.test(c) ? c.slice(5) : /^Numpad(\d)$/.test(c) ? 'Num' + c.slice(6) : c;
        return (e.ctrlKey ? 'Ctrl+' : '') + (e.altKey ? 'Alt+' : '') + (e.shiftKey ? 'Shift+' : '') + (e.metaKey ? 'Meta+' : '') + k;
    },
    pretty: function(c) { return c ? c.replace(/Arrow(Up|Down|Left|Right)/, (m, d) => ({ Up: '↑', Down: '↓', Left: '←', Right: '→' }[d])).replace('Comma', ',').replace('Period', '.').replace('Slash', '/').replace('Backquote', '`') : ''; },
    // ── akcje pomocnicze ──
    stepPlanet: function(d) {
        const L = Array.prototype.slice.call(document.querySelectorAll('#planetList .smallplanet')); if (L.length < 2) return;
        const cur = (document.querySelector('meta[name="ogame-planet-id"]') || {}).content, ix = L.findIndex(sp => (sp.id || '').replace('planet-', '') === cur || (cur && sp.querySelector('a.moonlink[href*="cp=' + cur + '"]'))),
            type = (document.querySelector('meta[name="ogame-planet-type"]') || {}).content;
        if (type === 'moon') {   // [55.164] na księżycu skok idzie po księżycach (planety bez księżyca są pomijane)
            for (let i = 1; i < L.length; i++) { const sp = L[((ix < 0 ? 0 : ix) + d * i + L.length * i) % L.length], m = sp && sp.querySelector('a.moonlink'); if (m) { location.href = m.href; return; } }
            return;
        }
        const nx = L[((ix < 0 ? 0 : ix) + d + L.length) % L.length], a = nx && nx.querySelector('a.planetlink'); if (a) location.href = a.href;
    },
    toggleMoon: function() {
        const cur = (document.querySelector('meta[name="ogame-planet-id"]') || {}).content, type = (document.querySelector('meta[name="ogame-planet-type"]') || {}).content, sp = cur && (document.getElementById('planet-' + cur) || document.querySelector('#planetList .smallplanet a.moonlink[href*="cp=' + cur + '"]'));
        const box = sp && (sp.classList && sp.classList.contains('smallplanet') ? sp : sp.closest('.smallplanet')); if (!box) return;
        const a = type === 'moon' ? box.querySelector('a.planetlink') : box.querySelector('a.moonlink'); if (a) location.href = a.href;
    },
    // ── [55.178] akcje jak w OGLight (flota, galaktyka) ──
    _vis: function(sel) { const n = document.querySelector(sel); return n && n.offsetParent !== null && !n.classList.contains('off') ? n : null; },
    fleetClick: function(sel) { const n = this._vis(sel); if (n) n.click(); return !!n; },
    galClick: function(sel) { const n = document.querySelector(sel); if (n) n.click(); },
    fleetAll: function() {
        if (this.fleetClick('#sendall')) return;
        // [55.203] „Ignoruj jedzenie” (ustawienia Zbierz) obowiązuje też przy ręcznym skrócie: zamiast przycisku gry (bierze i jedzenie) pakujemy własną funkcją
        try { const c = App.Dash && App.Dash.colCfg && App.Dash.colCfg(), fd = App.GoalPlus._fd(); if (c && c.nofood && fd && document.getElementById('allresources') && typeof fd.selectMaxAll === 'function') { App.GoalPlus._maxAll(fd); if (typeof fd.refresh === 'function') fd.refresh(); return; } } catch (e) { App.Logger.error('Keys.fleetAll', e); }
        this.fleetClick('#allresources');
    },
    fleetInvert: function() {
        document.querySelectorAll('#fleet1 li[data-technology]').forEach(li => { const a = li.querySelector('.amount'), i = li.querySelector('input'); if (!a || !i) return; const have = +a.getAttribute('data-value') || 0, cur = parseInt(String(i.value).replace(/\D/g, ''), 10) || 0, nv = Math.max(0, have - cur); i.value = nv ? String(nv) : ''; ['input', 'keyup', 'change'].forEach(t => i.dispatchEvent(new Event(t, { bubbles: true }))); });
    },
    _here: function() { const g = n => (document.querySelector('meta[name="' + n + '"]') || {}).content || '', c = g('ogame-planet-coordinates'), m = /(\d+):(\d+):(\d+)/.exec(c); return m ? { k: '[' + m[1] + ':' + m[2] + ':' + m[3] + ']', moon: g('ogame-planet-type') === 'moon' } : null; },
    expHere: function(ship) { const h = this._here(); if (!h || !App.GoalPlus) return; if (h.moon) { try { App.GoalPlus._note('⌨ Ekspedycje z księżyca nie są obsługiwane — przejdź na planetę.'); } catch (_) { /* bez komunikatu */ } return; }   // [55.214] wcześniej ruszały po cichu z planety
        Promise.resolve(App.GoalPlus.startExpeditions([h.k], ship, String(App.Storage.get(App.GoalPlus.EXP_ESC_KEY, 'auto')), 1)).catch(er => App.Logger.error('Keys.expHere', er)); },
    collectHere: function() {
        const h = this._here(), c = App.Dash && App.Dash.colCfg(); if (!h || !c || !c.target) { if (App.Dash && App.Dash.colDialog) App.Dash.colDialog(); return; }   // brak celu — otwórz ustawienia Zbierz
        const from = h.k + (h.moon ? 'm' : ''); if (from === c.target) return; App.GoalPlus.startFill({ from: from, to: c.target, all: true, ship: c.ship, mission: c.mission });
    },
    fleetsave: function() {
        const h = this._here(), c = App.Dash && App.Dash.colCfg(); if (!h || !c) return; const from = h.k + (h.moon ? 'm' : ''), pl = App.Dash._pl();
        let to = c.target && c.target !== from ? c.target : ''; if (!to) { const i = pl.findIndex(p => p.k === h.k), nx = pl[(i + 1) % pl.length]; to = nx && nx.k !== h.k ? nx.k : ''; } if (!to) return;
        App.GoalPlus.startFill({ from: from, to: to, all: true, allShips: true, ship: c.ship, mission: 4 });
    },
    // [55.196] P: statki jak w ostatnio wysłanej flocie (zapamiętane przy „Wyślij”); Q: tyle DT, by zabrać wszystkie surowce z planety
    _selShip: function(fd, id, n) {
        try { fd.selectShip(id, n); } catch (_) { /* OGLight */ }
        const cur = ((fd.shipsToSend || []).find(s => String(s.id) === String(id)) || {}).number || 0;
        if (cur !== n) { const inp = document.querySelector('li[data-technology="' + id + '"] input'); if (inp && App.GoalPlus && App.GoalPlus._setVal) App.GoalPlus._setVal(inp, n); }
    },
    // [55.246] P: skład (oraz cel i rodzaj misji) z ostatnio wysłanej floty — czeka na gotowość strony floty (także po zmianie planety klawiszami i / o), ustawia statki dostępne na tej planecie, cel i misję; bez zapisu / statków mówi dlaczego
    TGT_KEY: 'ogc_fleet_prev_tgt', MARK_KEY: 'ogc_fleet_tgt_mark',
    // [55.247] ramka na planecie / księżycu docelowym w panelu planet: po P (albo kliknięciu planety przy wybranych statkach) do czasu wysłania floty (wygasa po 2 h)
    markTarget: function(g, s, p, t) { try { App.Storage.set(this.MARK_KEY, { k: '[' + g + ':' + s + ':' + p + ']', t: t === 3 ? 3 : 1, ts: Date.now() }); } catch (_) { /* bez zapisu */ } this.markCss(); },
    clearTarget: function() { try { App.Storage.set(this.MARK_KEY, null); } catch (_) { /* bez zapisu */ } this.markCss(); },
    markCss: function() {
        try {
            let st = document.getElementById('ogc-tgtmark-css'), m = App.Storage.get(this.MARK_KEY, null); if (m && (!m.k || Date.now() - (m.ts || 0) > 7200000)) m = null;
            if (!m) { if (st) st.remove(); return; } if (!st) { st = document.createElement('style'); st.id = 'ogc-tgtmark-css'; (document.head || document.documentElement).appendChild(st); }
            const q = String(m.k).replace(/[\\"]/g, ''), r = '#ogc-pp .r[data-co="' + q + '"]', ring = 'box-shadow:0 0 0 2px #ffd60b,0 0 12px 1px rgba(255,214,11,.55)!important;border-radius:6px';
            st.textContent = m.t === 3 ? r + ' .zr,' + r + ' .zr .pl{' + ring + '}' : r + ' .zl,' + r + ' .zl .pl{' + ring + '}';
        } catch (_) { /* bez ramki */ }
    },
    fleetPrev: function() {
        if (!/component=fleetdispatch/i.test(location.href)) return;
        const prev = App.Storage.get(this.PREV_KEY, null), note = t => { try { App.GoalPlus._note(t); } catch (_) { /* bez komunikatu */ } };
        if (!Array.isArray(prev) || !prev.length) { note('⌨ P: nie mam jeszcze zapamiętanej floty — wyślij raz flotę, a skrót odtworzy jej skład.'); return; }
        this._fdReady(fd => {
            const onP = id => ((fd.shipsOnPlanet || []).find(s => String(s.id) === String(id)) || {}).number || 0; let set = 0, miss = 0;
            prev.forEach(s => { const want = +s.number || 0, n = Math.min(want, onP(s.id)); if (n > 0) { this._selShip(fd, s.id, n); set++; } if (n < want) miss++; });
            if (!set) { note('⌨ P: na tej planecie nie ma statków z ostatnio wysłanej floty.'); return; }
            const T = App.Storage.get(this.TGT_KEY, null);
            if (T && T.g > 0 && fd.targetPlanet) { try { this.markTarget(T.g, T.s, T.p, T.t || 1);
                [['galaxy', T.g], ['system', T.s], ['position', T.p]].forEach(z => { const i = document.getElementById(z[0]); if (i) i.value = z[1]; });
                if (typeof fd.setTargetType === 'function') fd.setTargetType(T.t || 1, true); else fd.targetPlanet.type = T.t || 1;
                if (typeof fd.updateTarget === 'function') fd.updateTarget(); fd.targetPlanet.type = T.t || 1; if (typeof fd.refreshTarget === 'function') fd.refreshTarget();
                if (T.m && typeof fd.selectMission === 'function') { try { fd.selectMission(T.m); } catch (_) { /* misję wybierzesz ręcznie */ } }
            } catch (_) { /* cel ustawisz ręcznie */ } }
            if (typeof fd.refresh === 'function') { try { fd.refresh(); } catch (_) { /* odświeży się samo */ } }
            if (miss) note('⌨ P: część statków z ostatniej floty jest poza tą planetą — zaznaczono dostępne.');
        });
    },
    // [55.208] Q i P czekają (do 4 s), aż gra zbuduje obiekt floty (zaraz po wczytaniu strony skrót nie robił nic i nie mówił dlaczego), a przy braku statków / danych pokazują komunikat
    _fdReady: function(fn, tries) {
        const fd = App.GoalPlus && App.GoalPlus._fd(), ok = fd && Array.isArray(fd.shipsOnPlanet) && fd.fleetHelper && fd.fleetHelper.shipsData && fd.metalOnPlanet != null && typeof fd.selectShip === 'function';
        if (ok) { fn(fd); return; } if ((tries || 0) < 16) setTimeout(() => this._fdReady(fn, (tries || 0) + 1), 250); else { try { App.GoalPlus._note('⌨ Skrót floty: gra jeszcze nie wczytała statków na tej planecie — spróbuj ponownie.'); } catch (_) { /* bez komunikatu */ } }
    },
    fleetCargo: function() {
        if (!/component=fleetdispatch/i.test(location.href)) return;
        this._fdReady(fd => {
            const sd = fd.fleetHelper.shipsData[203], cap = sd ? (sd.cargoCapacity || sd.baseCargoCapacity || 0) : 0, note = t => { try { App.GoalPlus._note(t); } catch (_) { /* bez komunikatu */ } };
            const tot = Math.max(0, +fd.metalOnPlanet || 0) + Math.max(0, +fd.crystalOnPlanet || 0) + Math.max(0, +fd.deuteriumOnPlanet || 0), have = ((fd.shipsOnPlanet || []).find(s => String(s.id) === '203') || {}).number || 0;
            if (!cap) { note('⌨ Q: nie znam ładowności Dużego Transportera.'); return; } if (!(tot > 0)) { note('⌨ Q: na tej planecie nie ma surowców do zabrania.'); return; } if (!(have > 0)) { note('⌨ Q: na tej planecie nie ma Dużych Transporterów.'); return; }
            const need = Math.ceil(tot / cap), n = Math.min(have, need); this._selShip(fd, 203, n); if (typeof fd.refresh === 'function') { try { fd.refresh(); } catch (_) { /* odświeży się samo */ } }
            if (n < need) note('⌨ Q: masz tylko ' + n + ' DT, a do zabrania wszystkiego trzeba ' + need + ' — zaznaczono wszystkie.');
        });
    },
    notePrev: function() { try { const fd = App.GoalPlus && App.GoalPlus._fd(), v = fd && (fd.shipsToSend || []).filter(s => s.number > 0).map(s => ({ id: s.id, number: s.number })); if (v && v.length) { App.Storage.set(this.PREV_KEY, v); const tp = fd.targetPlanet; if (tp && +tp.galaxy > 0) App.Storage.set(this.TGT_KEY, { g: +tp.galaxy, s: +tp.system, p: +tp.position, t: +tp.type || 1, m: +fd.mission || 0 }); } } catch (_) { /* bez zapisu */ } },
    expeTab: function(t) {   // [55.196] okno ekspedycji od razu na wybranej zakładce (Przegląd = wyniki / Analiza)
        const clickTab = () => { const b = document.querySelector('.ex-tab[data-tab="' + t + '"]'); if (b) b.click(); return !!b; };
        if (document.getElementById('ogc-expe-close')) { clickTab(); return; } if (App.Dash) App.Dash.go('ekspe'); let n = 0; const iv = setInterval(() => { if (clickTab() || ++n > 20) clearInterval(iv); }, 150);
    },
    cyclePanel: function() { const P = App.PlanetPanel, o = ['gra', 'a', 'b', 'o', 'c', 'd', 'e'], i = o.indexOf(P.mode()); P.setMode(o[(i + 1) % o.length]); },
    _inField: function(t) { return !!(t && t.matches && t.matches('input,textarea,select,[contenteditable],[contenteditable="true"]')); },
    handle: function(e) {
        if (e.key === 'Escape' && !this._rec && document.getElementById('ogc-keys-dlg')) { e.preventDefault(); e.stopPropagation(); this.close(); return; }   // Esc zamyka okno także bez fokusu w nim
        if (e.key === 'Enter' && !this._rec && !e.defaultPrevented && !e.isComposing && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey && /component=fleetdispatch/.test(location.search) && !document.querySelector('#ogc-keys-dlg, [id^="ogc-"][id$="-dlg"], .ui-dialog:not([style*="display: none"])')) {   // [55.190] Enter na stronie floty = „Dalej” / „Wyślij” (także z pola liczby statków); fokus na przycisku / linku / liście zostaje dla nich samych
            const t = e.target; if (e.isTrusted && !(t && t.matches && t.matches('select,textarea,a,button,[role="button"],input[type="checkbox"],input[type="radio"]') && !(t.closest && t.closest('#ogc-keys-bar')))) { /* [55.214] tylko prawdziwy Enter (zdarzenie z enter() nie wraca do obsługi) i nie z przycisków / linków / pól wyboru poza paskiem */ const m = this.map(); if (!m.o_enter) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) this.enter(); return; } }
        }
        if (this._rec || e.defaultPrevented || e.isComposing || this._inField(e.target)) return;
        const c = this.combo(e); if (!c) return; const raw = App.Storage.getRaw(this.KEY, ''); if (!this._cache || this._raw !== raw) { this._raw = raw; this._cache = {}; const m = this.map(); Object.keys(m).forEach(k => { if (m[k]) this._cache[m[k]] = k; }); }
        const id = this._cache[c]; if (!id) return; const a = this.list().find(x => x[0] === id); if (!a) return;
        e.preventDefault(); e.stopPropagation(); if (e.repeat) return;
        try { a[4](); } catch (er) { App.Logger.error('Keys.' + id, er); }
    },
    // ── okno przypisywania ──
    open: function() {
        let m = document.getElementById('ogc-keys-dlg'); if (m) { this.close(); return; }
        if (!document.getElementById('ogc-keys-css')) { const st = document.createElement('style'); st.id = 'ogc-keys-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); }
        m = document.createElement('div'); m.id = 'ogc-keys-dlg'; document.body.appendChild(m);
        m.addEventListener('click', ev => this._click(ev)); m.addEventListener('keydown', ev => this._rkey(ev), true); m.addEventListener('input', ev => this._rin(ev)); this._draw();
    },
    close: function() { this._rec = null; const m = document.getElementById('ogc-keys-dlg'); if (m) m.remove(); },
    css: '#ogc-keys-dlg{position:fixed;inset:0;z-index:2147483000;background:rgba(2,6,14,.62);display:flex;align-items:center;justify-content:center;font-family:Arial,sans-serif}'
        + '#ogc-keys-dlg .kb{width:min(780px,calc(100vw - 16px));max-height:calc(100vh - 30px);display:flex;flex-direction:column;background:linear-gradient(#10161f,#0b1018);border:1px solid #2a3c4f;border-radius:10px;color:#dce9f6;overflow:hidden;box-shadow:0 8px 40px rgba(0,0,0,.7)}'
        + '#ogc-keys-dlg .kh{padding:14px 18px 10px;text-align:center;font-size:16px;color:#7fa6cf;border-bottom:1px solid #1b2636;position:relative}#ogc-keys-dlg .kh span{display:block;margin-top:5px;font-weight:400;font-size:11px;color:#6f8399}#ogc-keys-dlg .kh .cx{position:absolute;right:10px;top:8px;cursor:pointer;color:#8fa3b8;font-size:18px;line-height:1;padding:2px 6px;background:none;border:0}'
        + '#ogc-keys-dlg .kl{overflow-y:auto;padding:8px 14px 12px;display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:minmax(30px,max-content);gap:5px 18px;align-content:start}#ogc-keys-dlg .kg{grid-column:1 / -1;margin:10px 0 0;font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#63e0a1}'
        + '#ogc-keys-dlg .kr{display:flex;align-items:stretch;min-height:30px;height:auto;font-size:12px;background:linear-gradient(90deg,#1a2330,#121a24);border-radius:2px;overflow:hidden}#ogc-keys-dlg .kr .n{flex:1;display:flex;align-items:center;padding:3px 10px;color:#cdd9e6;line-height:1.2}'
        + '#ogc-keys-dlg button{cursor:pointer;font:12px Arial,sans-serif;color:#cbdcf0;background:#10203a;border:1px solid #1b3350;border-radius:6px;padding:4px 10px}#ogc-keys-dlg button:hover{border-color:#3f6ea3}'
        + '#ogc-keys-dlg .kr .k{width:100px;flex:none;border:0;border-radius:0;background:#fff;color:#111;font:700 13px Arial,sans-serif;text-align:center;padding:0 4px}#ogc-keys-dlg .kr .k:hover{background:#dff3ff}#ogc-keys-dlg .kr .k.none{background:#8a9099;color:#2a2f36;font-weight:400}#ogc-keys-dlg .kr .k.rec{background:#fff3c4;color:#6a4b00}#ogc-keys-dlg input.k{box-sizing:border-box;width:100px;border:2px solid #f2c14e;border-radius:0;padding:0 4px;font:700 13px Arial,sans-serif;outline:none;background:#fff3c4;color:#111;text-align:center}'
        + '#ogc-keys-dlg .kr .bt{flex:none;display:flex;align-items:center;gap:3px;padding:0 6px;font-size:10px;color:#8fa3b8;cursor:pointer}#ogc-keys-dlg .kr .x{flex:none;width:26px;padding:0;border:0;border-radius:0;background:#1c2634;color:#8fa3b8}#ogc-keys-dlg .kf{display:flex;gap:8px;align-items:center;padding:8px 14px;border-top:1px solid #1b2636;font-size:11px;color:#8fa3b8}#ogc-keys-dlg .kf .sp{flex:1}'
        + '@media (max-width:640px){#ogc-keys-dlg .kl{grid-template-columns:1fr}}',
    _draw: function() {
        const m = document.getElementById('ogc-keys-dlg'); if (!m) return; const map = this.map(), g = {}; this.list().forEach(a => { (g[a[2]] = g[a[2]] || []).push(a); });
        const e = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
        m.innerHTML = '<div class="kb" role="dialog" aria-label="Skróty klawiszowe"><div class="kh">Skróty klawiszowe<span>klik w klawisz → naciśnij nowy (telefon: wpisz literę lub cyfrę) · Esc anuluje · Backspace czyści</span><button type="button" class="cx" data-kclose="1" aria-label="Zamknij">✕</button></div><div class="kl">'
            + Object.keys(g).map(gr => '<div class="kg">' + e(gr) + '</div>' + g[gr].map(a => { const c = map[a[0]], rec = this._rec === a[0];
                return '<div class="kr"><span class="n">' + e(a[1]) + '</span><label class="bt" title="Wyświetlaj jako przycisk na ekranie"><input type="checkbox" data-kbtn="' + a[0] + '"' + (this.btnOn(a[0], c) ? ' checked' : '') + '>przycisk</label>' + (rec ? '<input type="text" class="k rec" id="ogc-key-in" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" inputmode="text" enterkeyhint="done" maxlength="3" placeholder="naciśnij / wpisz" aria-label="Nowy klawisz">' : '<button type="button" class="k' + (c ? '' : ' none') + '" data-ka="' + a[0] + '">' + (rec ? '' : c ? e(this.pretty(c)) : '— brak —') + '</button>') + '<button type="button" class="x" data-kx="' + a[0] + '" title="Usuń klawisz" aria-label="Usuń klawisz">✕</button></div>'; }).join('')).join('')
            + '</div><div class="kf"><label class="sp" style="cursor:pointer"><input type="checkbox" data-kbar="1"' + (this.barOn() ? ' checked' : '') + '> Pokaż przyciski na ekranie (tylko dla przypisanych klawiszy)</label><button type="button" data-kreset="1">Domyślne</button><button type="button" data-kclear="1">Wyczyść wszystkie</button><button type="button" data-kclose="1">Zamknij</button></div></div>';
        const r = m.querySelector('.k.rec'); if (r) r.focus();
    },
    _click: function(ev) {
        const t = ev.target; if (t.id === 'ogc-keys-dlg') { this.close(); return; }
        if (t.matches && t.matches('input[data-kbar]')) { this.setBar(t.checked); return; }
        if (t.matches && t.matches('input[data-kbtn]')) { this.setBtn(t.getAttribute('data-kbtn'), t.checked); return; }
        const b = t.closest && t.closest('button'); if (!b) return;
        if (b.hasAttribute('data-ka')) { this._rec = b.getAttribute('data-ka'); this._draw(); }
        else if (b.hasAttribute('data-kx')) { this.set(b.getAttribute('data-kx'), ''); this._rec = null; this._draw(); }
        else if (b.hasAttribute('data-kreset')) { this.reset(); this._rec = null; this._draw(); }
        else if (b.hasAttribute('data-kclear')) { this.clearAll(); this._rec = null; this._draw(); }
        else if (b.hasAttribute('data-kclose')) this.close();
    },
    _rin: function(ev) {   // [55.174] telefon: klawiatura ekranowa nie daje zdarzeń klawiszy, tylko znak wpisany w pole
        const t = ev.target; if (!this._rec || !t || t.id !== 'ogc-key-in') return; const ch = String(t.value || '').slice(-1); if (!ch) return;
        const c = /[a-z]/i.test(ch) ? ch.toUpperCase() : /\d/.test(ch) ? ch : ({ ',': 'Comma', '.': 'Period', '/': 'Slash', '`': 'Backquote', ';': 'Semicolon', '-': 'Minus', '=': 'Equal', '[': 'BracketLeft', ']': 'BracketRight' })[ch] || '';
        if (!c) { t.value = ''; return; } this.set(this._rec, c); this._rec = null; this._draw();
    },
    _rkey: function(ev) {
        if (this._rec && (ev.key === 'Unidentified' || ev.keyCode === 229)) return;   // klawiatura ekranowa: znak przyjdzie w zdarzeniu input
        if (!this._rec) { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); this.close(); } return; }
        ev.preventDefault(); ev.stopPropagation();
        if (ev.key === 'Escape') { this._rec = null; this._draw(); return; }
        if (ev.key === 'Backspace' && !ev.ctrlKey && !ev.altKey && !ev.shiftKey && !ev.metaKey) { this.set(this._rec, ''); this._rec = null; this._draw(); return; }
        const c = this.combo(ev); if (!c) return;   // sam modyfikator — czekamy na właściwy klawisz
        this.set(this._rec, c); this._rec = null; this._draw();
    },
    setup: function() {
        document.addEventListener('keydown', (e) => { try { this.handle(e); } catch (er) { App.Logger.error('Keys.handle', er); } }, true);
        window.addEventListener('storage', (e) => { if (e.key === this.KEY || e.key === this.BAR_KEY || e.key === this.BTN_KEY) { this._cache = null; this.bar(); } });
        document.addEventListener('click', ev => { if (ev.target.closest && ev.target.closest('#sendFleet') && /component=fleetdispatch/.test(location.search)) { this.notePrev(); this.clearTarget(); } }, true); this.markCss();   // [55.196] zapamiętaj skład floty przy „Wyślij”
        // [55.209] NAPRAWA: rysowanie paska na starcie ginęło w komentarzu od wersji 55.196 (scalona linia) — przyciski na dole ekranu pojawiały się dopiero po zmianie ustawień
        const draw = () => this.bar(); if (document.body) draw(); else document.addEventListener('DOMContentLoaded', draw); setTimeout(draw, 1500); setTimeout(draw, 5000);   // powtórka po dociągnięciu zsynchronizowanych ustawień
    }
};
