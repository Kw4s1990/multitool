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
            ['planet_next', 'Następna planeta', 'Planety', 'O', planet(1)], ['planet_prev', 'Poprzednia planeta', 'Planety', 'I', planet(-1)], ['moon_toggle', 'Planeta ↔ księżyc', 'Planety', '', () => this.toggleMoon()],
            ['g_overview', 'Przegląd', 'Gra', '', go('overview')], ['g_supplies', 'Surowce', 'Gra', '', go('supplies')], ['g_facilities', 'Budynki', 'Gra', '', go('facilities')], ['g_research', 'Badania', 'Gra', '', go('research')],
            ['g_shipyard', 'Stocznia', 'Gra', '', go('shipyard')], ['g_defenses', 'Obrona', 'Gra', '', go('defenses')], ['g_fleet', 'Flota (wysyłanie)', 'Gra', '', go('fleetdispatch')], ['g_galaxy', 'Galaktyka', 'Gra', '', go('galaxy')],
            ['g_empire', 'Imperium', 'Gra', '', () => { location.href = App.Checklist._empireUrl(); }], ['g_lfb', 'Formy życia: budynki', 'Gra', '', go('lfbuildings')], ['g_lfr', 'Formy życia: badania', 'Gra', '', go('lfresearch')],
            ['g_messages', 'Wiadomości', 'Gra', '', go('messages')], ['g_alliance', 'Sojusz', 'Gra', '', go('alliance')], ['g_trader', 'Handlarz', 'Gra', '', go('traderOverview')], ['g_highscore', 'Statystyki', 'Gra', '', go('highscore')],
            ['o_enter', 'Enter (dalej / wyślij)', 'Flota', '', () => this.enter()], ['f_all', 'Zaznacz wszystkie statki / surowce', 'Flota', 'A', () => this.fleetAll()], ['f_reset', 'Wyzeruj zaznaczenie', 'Flota', '', () => this.fleetClick('#resetall')], ['f_invert', 'Odwróć zaznaczenie statków / ładunku', 'Flota', 'R', () => this.fleetInvert()],
            ['f_prev', 'Wybierz statki z ostatnio wysłanej floty', 'Flota', 'P', () => this.fleetPrev()], ['f_cargo', 'Tyle DT, by zabrać wszystkie surowce', 'Flota', 'Q', () => this.fleetCargo()],
            ['x_dt', 'Ekspedycja DT z tej planety', 'Flota', '', () => this.expHere(203)], ['x_mt', 'Ekspedycja MT z tej planety', 'Flota', '', () => this.expHere(202)], ['x_pf', 'Ekspedycja Pionierem z tej planety', 'Flota', '', () => this.expHere(219)],
            ['q_collect', 'Szybkie zbieranie z tej planety (do celu ze Zbierz)', 'Flota', '', () => this.collectHere()], ['q_save', 'Fleetsave (cała flota i surowce)', 'Flota', 'E', () => this.fleetsave()],
            ['f_split', 'Podziel statki / ładunek na 2–9 części (0 = zeruj)', 'Flota', '2-9', (n) => this.fleetSplit(n)],
            ['x_prep_mt', 'Przygotuj ekspedycję MT (bez wysyłania)', 'Flota', 'S', () => this.expPrep(202)], ['x_prep_dt', 'Przygotuj ekspedycję DT (bez wysyłania)', 'Flota', 'L', () => this.expPrep(203)], ['x_prep_pf', 'Przygotuj ekspedycję Pionierem (bez wysyłania)', 'Flota', 'F', () => this.expPrep(219)],
            ['gal_gn', 'Następna galaktyka', 'Galaktyka', 'W', () => this.galClick('.galaxy_icons.next[onclick*="ArrowUp"]')], ['gal_gp', 'Poprzednia galaktyka', 'Galaktyka', 'S', () => this.galClick('.galaxy_icons.prev[onclick*="ArrowDown"]')],
            ['gal_sn', 'Następny układ', 'Galaktyka', 'D', () => this.galClick('.galaxy_icons.next[onclick*="ArrowRight"]')], ['gal_sp', 'Poprzedni układ', 'Galaktyka', 'A', () => this.galClick('.galaxy_icons.prev[onclick*="ArrowLeft"]')],
            ['gal_reload', 'Odśwież galaktykę', 'Galaktyka', 'F', () => this.galClick('#galaxyHeader .btn_blue[onclick^="submitForm"]')], ['gal_spy', 'Szpieguj układ', 'Galaktyka', 'R', () => this.galClick('#galaxyHeader a.spysystemlink')], ['gal_disc', 'Wyślij odkrycie', 'Galaktyka', 'U', () => this.galClick('#discoverSystemBtn')],
            ['mv_first', 'Zawróć pierwszą flotę (ruch floty)', 'Ruch floty', 'F', () => this.mvBack(false)], ['mv_last', 'Zawróć ostatnią flotę (ruch floty)', 'Ruch floty', 'L', () => this.mvBack(true)],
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
    ctxOk: function(id, onFleet, onGal, onMv) { return /^(o_|f_|x_|q_)/.test(id) ? onFleet : /^gal_/.test(id) ? onGal : /^mv_/.test(id) ? !!onMv : true; },
    // [55.248] kontekst skrótu (jak w OGLight): akcje floty działają na stronie floty, galaktyki w galaktyce, ruchu floty w ruchu floty — ten sam klawisz może mieć różne akcje w różnych miejscach
    ctx: function(id) { return /^(o_|f_|x_|q_)/.test(id) ? 'fleet' : /^gal_/.test(id) ? 'gal' : /^mv_/.test(id) ? 'mv' : '*'; },
    pageCtx: function() { const q = location.search; return /component=fleetdispatch/.test(q) ? 'fleet' : /component=galaxy/.test(q) ? 'gal' : /component=movement/.test(q) ? 'mv' : ''; },
    _clash: function(a, b) { const x = this.ctx(a), y = this.ctx(b); return x === '*' || y === '*' || x === y; },
    PREV_KEY: 'ogc_fleet_prev',
    btnOn: function(id, key) { const o = App.Storage.get(this.BTN_KEY, null); return o && Object.prototype.hasOwnProperty.call(o, id) ? !!o[id] : !!key; },
    setBtn: function(id, v) { const o = Object.assign({}, App.Storage.get(this.BTN_KEY, null) || {}); o[id] = !!v; App.Storage.set(this.BTN_KEY, o); this.bar(); },
    BAR_KEY: 'ogc_hotkeys_bar',   // [55.152] czy pokazywać przyciski ekranowe (domyślnie tak)
    _list: null,
    list: function() { return this._list || (this._list = this.ACTIONS.call(this)); },
    map: function() { const v = App.Storage.get(this.KEY, null), o = {}; this.list().forEach(a => { o[a[0]] = (v && Object.prototype.hasOwnProperty.call(v, a[0])) ? String(v[a[0]] || '') : a[3]; }); return o; },
    set: function(id, combo) {   // przypisanie; ten sam klawisz zabierany innej akcji (żeby jedna kombinacja nie odpalała dwóch rzeczy)
        const m = this.map(); if (combo) Object.keys(m).forEach(k => { if (k !== id && m[k] === combo && this._clash(k, id)) m[k] = ''; }); m[id] = combo || ''; App.Storage.set(this.KEY, m); this._cache = null; this.bar();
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
            const onFleet = /component=fleetdispatch/.test(location.search), onGal = /component=galaxy/.test(location.search), onMv = /component=movement/.test(location.search), items = this.list().filter(a => this.btnOn(a[0], map[a[0]]) && this.ctxOk(a[0], onFleet, onGal, onMv));
            if (!this.barOn() || !document.body) { if (el) el.remove(); return; }   // [55.177] przycisk Enter jest stały (jak w OGLight), nawet bez przypisanych klawiszy
            if (!document.getElementById('ogc-keys-bar-css')) { const st = document.createElement('style'); st.id = 'ogc-keys-bar-css'; st.textContent = this.barCss; (document.head || document.documentElement).appendChild(st); }
            if (!el) { el = document.createElement('div'); el.id = 'ogc-keys-bar'; document.body.appendChild(el); const fire = (b, ev) => { if (b.getAttribute('data-kb') === '__enter') { if (Date.now() - (this._entTs || 0) < 600) return; this._entTs = Date.now(); } if (ev) ev.preventDefault(); return true; };
                el.addEventListener('pointerup', ev => { const b = ev.target.closest && ev.target.closest('button[data-kb="__enter"]'); if (!b || ev.pointerType === 'mouse') return; if (fire(b, ev)) { this._ptTs = Date.now(); this.enter(); } });   // [55.271] dotyk: Enter od razu po puszczeniu palca (iOS gubił stuknięcie, gdy gra zmieniała stronę między dotknięciem a puszczeniem)
            el.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('button[data-kb]'); if (!b) return; ev.preventDefault(); if (b.getAttribute('data-kb') === '__enter' && Date.now() - (this._ptTs || 0) < 700) return; if (b.getAttribute('data-kb') === '__enter' && !fire(b, null)) return; if (b.getAttribute('data-kb') === '__enter') { this.enter(); return; } if (b.getAttribute('data-kb') === '__lim') { if (App.Limiters) App.Limiters.open(); return; } const a = this.list().find(x => x[0] === b.getAttribute('data-kb')); if (a) { try { a[4](); } catch (er) { App.Logger.error('Keys.bar.' + a[0], er); } } }); }
            const e = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
            el.innerHTML = items.map(a => '<button type="button" data-kb="' + a[0] + '" data-tip="' + e(a[1]) + (map[a[0]] ? ' (' + e(this.pretty(map[a[0]])) + ')' : '') + '"><b>' + (map[a[0]] ? e(this.pretty(map[a[0]])) : '▶') + '</b><span>' + e(this._short(a)) + '</span></button>').join('') + (onFleet ? '<button type="button" data-kb="__lim" data-tip="Limiter — ile zostawić na planecie / księżycu (statki, surowce)"><b>⚙</b><span>Limiter</span></button><button type="button" data-kb="__enter" class="ent" data-tip="Enter — dalej / wyślij"><b>↵</b><span>Enter</span></button>' : '');
        } catch (er) { App.Logger.error('Keys.bar', er); }
    },
    enter: function() {   // [55.177] jak Enter w OGLight: „Dalej” / „Wyślij” na stronach floty — klika pierwszy aktywny przycisk, a gdy go nie ma, wysyła Enter do strony
        try { const ok = n => n && n.offsetParent !== null && !n.classList.contains('off') && !n.disabled; const b = ['#sendFleet', '#continueToFleet3', '#continueToFleet2'].map(q => document.querySelector(q)).find(ok);
            if (b) { b.click(); return; }
            ['keydown', 'keyup'].forEach(t => document.dispatchEvent(new KeyboardEvent(t, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true })));
        } catch (er) { App.Logger.error('Keys.enter', er); }
    },
    barCss: '#ogc-keys-bar{position:fixed;left:0;right:0;bottom:6px;z-index:2147482000;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;padding:0 8px;pointer-events:none;font-family:Arial,sans-serif}'
        + '#ogc-keys-bar button{pointer-events:auto;touch-action:manipulation;-webkit-tap-highlight-color:transparent;cursor:pointer;min-width:64px;max-width:120px;padding:6px 10px;display:flex;flex-direction:column;align-items:center;gap:2px;background:rgba(14,24,40,.88);border:1px solid #2a4a72;border-radius:10px;color:#dce9f6;box-shadow:0 2px 8px rgba(0,0,0,.45)}'
        + '#ogc-keys-bar button:hover{border-color:#3fd8ea;background:rgba(20,40,64,.95)}#ogc-keys-bar button:active{transform:translateY(1px)}'
        + '#ogc-keys-bar b{font:700 14px monospace;color:#3fd8ea}#ogc-keys-bar span{font-size:10px;color:#9fb4c9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}'
        // telefon: większe przyciski, wyżej (nad paskiem przeglądarki), przy wielu zawijane w rzędy rosnące w górę
        + 'html.ogc-mobile #ogc-keys-bar{bottom:calc(64px + env(safe-area-inset-bottom,0px));flex-wrap:wrap-reverse;gap:8px;padding:0 6px}'
        + 'html.ogc-mobile #ogc-keys-bar button{min-width:76px;min-height:58px;max-width:none;flex:1 1 76px;padding:10px 8px;border-radius:12px}'
        + 'html.ogc-mobile #ogc-keys-bar b{font-size:19px}html.ogc-mobile #ogc-keys-bar span{font-size:12px}'
        // [55.211] komputer: same klawisze bez opisów; opis w dymku dopiero po najechaniu
        + 'html:not(.ogc-mobile) #ogc-keys-bar button{position:relative;min-width:34px;padding:6px 9px}#ogc-keys-bar span{display:none}'
        + 'html:not(.ogc-mobile) #ogc-keys-bar button::after{content:attr(data-tip);position:absolute;left:50%;bottom:calc(100% + 8px);transform:translateX(-50%);background:#0b1522;border:1px solid #3fd8ea;color:#dce9f6;font:12px Arial,sans-serif;padding:5px 9px;border-radius:7px;white-space:nowrap;pointer-events:none;opacity:0;visibility:hidden;transition:opacity .12s}'
        + 'html:not(.ogc-mobile) #ogc-keys-bar button:hover::after{opacity:1;visibility:visible}html.ogc-zoomed #ogc-keys-bar{display:none!important}',
    // ── kombinacja z zdarzenia ──
    combo: function(e) {
        const c = e.code || ''; if (!c || /^(Control|Shift|Alt|Meta|OS)(Left|Right)?$/.test(c) || c === 'ContextMenu') return '';
        const k = c === 'NumpadEnter' ? 'Enter' : /^Key([A-Z])$/.test(c) ? c.slice(3) :   // [55.255] Enter z klawiatury numerycznej = zwykły Enter (przypisanie „Enter” działa z obu)
 /^Digit(\d)$/.test(c) ? c.slice(5) : /^Numpad(\d)$/.test(c) ? 'Num' + c.slice(6) : c;
        return (e.ctrlKey ? 'Ctrl+' : '') + (e.altKey ? 'Alt+' : '') + (e.shiftKey ? 'Shift+' : '') + (e.metaKey ? 'Meta+' : '') + k;
    },
    pretty: function(c) { return c ? c.replace(/Arrow(Up|Down|Left|Right)/, (m, d) => ({ Up: '↑', Down: '↓', Left: '←', Right: '→' }[d])).replace('Comma', ',').replace('Period', '.').replace('Slash', '/').replace('Backquote', '`') : ''; },
    // ── akcje pomocnicze ──
    // [55.248] jak w OGLight: przejście na inną planetę zostawia bieżący komponent i parametry adresu (np. cel floty galaxy/system/position/type)
    _go: function(href) { try { const u = new URL(href, location.href), cur = new URLSearchParams(location.search); cur.forEach((v, k) => { if (k === 'page' || k === 'cp') return; if (k === 'component') { u.searchParams.set(k, v); return; } if (!u.searchParams.has(k)) u.searchParams.set(k, v); }); location.href = u.href; } catch (_) { location.href = href; } },
    stepPlanet: function(d) {
        const L = Array.prototype.slice.call(document.querySelectorAll('#planetList .smallplanet')); if (L.length < 2) return;
        const cur = (document.querySelector('meta[name="ogame-planet-id"]') || {}).content, ix = L.findIndex(sp => (sp.id || '').replace('planet-', '') === cur || (cur && sp.querySelector('a.moonlink[href*="cp=' + cur + '"]'))),
            type = (document.querySelector('meta[name="ogame-planet-type"]') || {}).content;
        if (type === 'moon') {   // [55.164] na księżycu skok idzie po księżycach (planety bez księżyca są pomijane)
            for (let i = 1; i < L.length; i++) { const sp = L[((ix < 0 ? 0 : ix) + d * i + L.length * i) % L.length], m = sp && sp.querySelector('a.moonlink'); if (m) { this._go(m.href); return; } }
            return;
        }
        const nx = L[((ix < 0 ? 0 : ix) + d + L.length) % L.length], a = nx && nx.querySelector('a.planetlink'); if (a) this._go(a.href);
    },
    toggleMoon: function() {
        const cur = (document.querySelector('meta[name="ogame-planet-id"]') || {}).content, type = (document.querySelector('meta[name="ogame-planet-type"]') || {}).content, sp = cur && (document.getElementById('planet-' + cur) || document.querySelector('#planetList .smallplanet a.moonlink[href*="cp=' + cur + '"]'));
        const box = sp && (sp.classList && sp.classList.contains('smallplanet') ? sp : sp.closest('.smallplanet')); if (!box) return;
        const a = type === 'moon' ? box.querySelector('a.planetlink') : box.querySelector('a.moonlink'); if (a) this._go(a.href);
    },
    // ── [55.178] akcje jak w OGLight (flota, galaktyka) ──
    _vis: function(sel) { const n = document.querySelector(sel); return n && n.offsetParent !== null && !n.classList.contains('off') ? n : null; },
    fleetClick: function(sel) { const n = this._vis(sel); if (n) n.click(); return !!n; },
    galClick: function(sel) { const n = document.querySelector(sel); if (n) n.click(); },
    fleetAll: function() {
        { const fd = this._fk(); if (fd && fd.currentPage === 'fleet1' && typeof fd.selectAllShips === 'function') { try { fd.selectAllShips(); if (typeof fd.refresh === 'function') fd.refresh(); try { if (App.Limiters && App.Limiters.on(App.Limiters.SH_KEY)) App.Limiters.clampShips(); } catch (_) { /* bez limitu */ }   // [55.265] limit statków także przy skrócie A
                this._focusGo(fd); return; } catch (_) { /* przyciski gry */ } } }   // [55.248] krok 1: wszystkie statki jak w OGLight
        if (this.fleetClick('#sendall')) return;
        // [55.203] „Ignoruj jedzenie” (ustawienia Zbierz) obowiązuje też przy ręcznym skrócie: zamiast przycisku gry (bierze i jedzenie) pakujemy własną funkcją
        try { const c = App.Dash && App.Dash.colCfg && App.Dash.colCfg(), fd = App.GoalPlus._fd(); if (c && c.nofood && fd && document.getElementById('allresources') && typeof fd.selectMaxAll === 'function') { App.GoalPlus._maxAll(fd); if (typeof fd.refresh === 'function') fd.refresh(); try { if (App.Limiters && App.Limiters.on(App.Limiters.RES_KEY)) App.Limiters.clampRes(); } catch (_) { /* bez limitu */ } return; } } catch (e) { App.Logger.error('Keys.fleetAll', e); }
        this.fleetClick('#allresources');
    },
    fleetInvert: function() {
        { const fd = this._fk(); if (fd && fd.currentPage === 'fleet2' && typeof fd.getFreeCargoSpace === 'function') { [['cargoMetal', 'metalOnPlanet'], ['cargoCrystal', 'crystalOnPlanet'], ['cargoDeuterium', 'deuteriumOnPlanet'], ['cargoFood', 'foodOnPlanet']].forEach(z => { if (fd[z[1]] == null) return; fd[z[0]] = Math.max(0, Math.min((+fd[z[1]] || 0) - (+fd[z[0]] || 0), fd.getFreeCargoSpace())); }); if (typeof fd.refresh === 'function') fd.refresh(); return; } }   // [55.248] krok 2: odwróć ładunek (to, czego nie wybrano, jak w OGLight)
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
    // [55.263] cel floty ma być „trzymany” aż do wysyłki: po przeładowaniu strony floty (np. dwuklik w planetę przeszedł na nią) i po kliknięciu gdzieś indziej gra potrafi wyzerować cel — przywracamy zaznaczony. Ręczna zmiana celu w formularzu gry (pola, przyciski planeta / księżyc / szybki wybór) przesuwa zaznaczenie na nowy cel.
    _hold: function() {
        if (!/component=fleetdispatch/i.test(location.search)) return;
        const mk = () => { let m = App.Storage.get(this.MARK_KEY, null); if (m && (!m.k || Date.now() - (m.ts || 0) > 7200000)) m = null; const r = m && /(\d+):(\d+):(\d+)/.exec(m.k); return r ? { g: +r[1], s: +r[2], p: +r[3], t: m.t === 3 ? 3 : 1 } : null; };
        const same = (tp, M) => tp && +tp.galaxy === M.g && +tp.system === M.s && +tp.position === M.p && (+tp.type === 3 ? 3 : 1) === M.t;
        let touched = 0; const tch = ev => { const e = ev.target; if (e && e.closest && e.closest('#galaxy,#system,#position,#pbutton,#mbutton,#dbutton,#shortcuts,.shortcuts,.targetpicker,#targetPlanetShortcuts')) touched = Date.now(); };
        document.addEventListener('click', tch, true); document.addEventListener('input', tch, true); document.addEventListener('keydown', tch, true);
        const tick = () => { try { const M = mk(), fd = this._fk(); if (!M || !fd || !fd.targetPlanet || Date.now() - touched < 2500) return; const a = document.activeElement; if (a && /^(galaxy|system|position)$/.test(a.id || '')) return;
            if (same(fd.targetPlanet, M)) return;
            if (touched > 0 && touched >= (App.Storage.get(this.MARK_KEY, null) || {}).ts) { const tp = fd.targetPlanet; if (+tp.galaxy > 0) this.markTarget(+tp.galaxy, +tp.system, +tp.position, +tp.type === 3 ? 3 : 1); return; }   // użytkownik sam zmienił cel w formularzu → zaznaczenie podąża
            this._setTarget(fd, M.g, M.s, M.p, M.t); } catch (_) { /* bez przywracania */ } };
        setTimeout(tick, 400); setInterval(tick, 1000);
    },    // [55.267] misja domyślna: ręczne wysyłanie (bez Zbierz / ekspedycji z kafelka) — na kroku 2 sama zaznacza się misja z ustawień Zbierz (Transport / Stacjonuj), o ile gra ją dopuszcza i nic jeszcze nie wybrano; raz na wejście w krok 2
    _defMission: function(fd) {
        fd = fd || this._fk(); if (!fd) return false; if (fd.currentPage !== 'fleet2') { this._dmDone = false; return false; } if (this._dmDone) return false;
        if (+fd.mission > 0) { this._dmDone = true; return false; }
        if (App.Storage.get('ogc_gp_chain', null) || App.Storage.get('ogc_gp_fill', null) || App.Storage.get(App.GoalPlus && App.GoalPlus.FILL_KEY, null)) return false;
        let m = 0; try { m = +((App.Dash.colCfg() || {}).mission) || 0; } catch (_) { m = 0; } if (m !== 3 && m !== 4) m = 3;
        if (fd.orders && !fd.orders[m]) return false;
        if (typeof fd.selectMission !== 'function') return false;
        this._dmDone = true; try { fd.selectMission(m); if (typeof fd.refresh === 'function') fd.refresh(); } catch (_) { return false; } return true;
    },
    clearTarget: function() { try { App.Storage.set(this.MARK_KEY, null); } catch (_) { /* bez zapisu */ } this.markCss(); },
    markCss: function() {
        try {
            let st = document.getElementById('ogc-tgtmark-css'), m = App.Storage.get(this.MARK_KEY, null); if (m && (!m.k || Date.now() - (m.ts || 0) > 7200000)) m = null;
            // [55.250] zabezpieczenie „w każdym przypadku”: gdy na liście lotów jest już lot na zaznaczony cel, wysłany po zaznaczeniu (wysyłka Enterem, przez grę, z innej karty…), zaznaczenie znika
            if (m) { try { const fl = App.Storage.get('ogame_live_flights_v35', []) || []; if (fl.some(x => x && !x.isReturn && x.isOwn !== false && String((x.dest || '') + ' ' + (x.destCoords || '') + ' ' + (x.coordsOnly || '')).indexOf(m.k) >= 0 && (+x.startTime || 0) * 1000 >= (m.ts || 0) - 30000)) { App.Storage.set(this.MARK_KEY, null); m = null; } } catch (_) { /* bez zabezpieczenia */ } }
            if (!m) { if (st) st.remove(); return; } if (!st) { st = document.createElement('style'); st.id = 'ogc-tgtmark-css'; (document.head || document.documentElement).appendChild(st); }
            const q = String(m.k).replace(/[\\"]/g, ''), r = '#ogc-pp .r[data-co="' + q + '"]', ring = 'box-shadow:0 0 0 2px #ffd60b,0 0 12px 1px rgba(255,214,11,.55)!important;border-radius:6px';
            st.textContent = m.t === 3 ? r + ' .zr,' + r + ' .zr .pl{' + ring + '}' : r + ' .zl,' + r + ' .zl .pl{' + ring + '}';
        } catch (_) { /* bez ramki */ }
    },
    PREV2_KEY: 'ogc_fleet_prev2',
    _fk: function() { return App.GoalPlus && App.GoalPlus._fd ? App.GoalPlus._fd() : null; },
    _focusGo: function(fd) { try { if (fd && typeof fd.focusSubmitFleet1 === 'function') fd.focusSubmitFleet1(); } catch (_) { /* bez fokusu */ } },
    _setTarget: function(fd, g, s, p, t) {   // jak w grze: pola #galaxy/#system/#position → updateTarget(), typ przez setTargetType, refreshTarget()
        [['galaxy', g], ['system', s], ['position', p]].forEach(z => { const i = document.getElementById(z[0]); if (i) i.value = z[1]; });
        if (typeof fd.setTargetType === 'function') fd.setTargetType(t || 1, true); else if (fd.targetPlanet) fd.targetPlanet.type = t || 1;
        if (typeof fd.updateTarget === 'function') fd.updateTarget();
        if (fd.targetPlanet) { fd.targetPlanet.galaxy = g; fd.targetPlanet.system = s; fd.targetPlanet.position = p; fd.targetPlanet.type = t || 1; }
        if (typeof fd.refreshTarget === 'function') fd.refreshTarget();
    },
    // [55.248] P jak w OGLight (fleetRepeat): zapis po UDANEJ wysyłce (statki, prędkość, cel, misja, czas ekspedycji, ładunek); odtworzenie = wyzerowanie statków, wybór, cel, misja, ładunek, prędkość, czas ekspedycji; działa na kroku 1 i 2; na końcu fokus na „Dalej”
    _snap: function() {
        const fd = this._fk(); if (!fd) return null; const ships = (fd.shipsToSend || []).filter(x => x.number > 0).map(x => ({ id: x.id, number: x.number })); if (!ships.length) return null; const tp = fd.targetPlanet || {};
        return { ships: ships, sp: +fd.speedPercent || 0, t: { g: +tp.galaxy || 0, s: +tp.system || 0, p: +tp.position || 0, ty: +tp.type || 1 }, m: +fd.mission || 0, x: +fd.expeditionTime || 0, cm: +fd.cargoMetal || 0, cc: +fd.cargoCrystal || 0, cd: +fd.cargoDeuterium || 0, cf: +fd.cargoFood || 0, ts: Date.now() };
    },
    commitPrev: function(o) {
        o = o || this._pend; this._pend = null; if (!o) return; App.Storage.set(this.PREV2_KEY, o); App.Storage.set(this.PREV_KEY, o.ships);
        if (o.t && o.t.g > 0) App.Storage.set(this.TGT_KEY, { g: o.t.g, s: o.t.s, p: o.t.p, t: o.t.ty, m: o.m });
    },
    _prevObj: function() {
        const o = App.Storage.get(this.PREV2_KEY, null); if (o && Array.isArray(o.ships) && o.ships.length) return o;
        const a = App.Storage.get(this.PREV_KEY, null); if (Array.isArray(a) && a.length) { const T = App.Storage.get(this.TGT_KEY, null); return { ships: a, t: T ? { g: T.g, s: T.s, p: T.p, ty: T.t } : null, m: T ? T.m : 0 }; }
        return null;
    },
    fleetPrev: function() {
        if (!/component=fleetdispatch/i.test(location.href)) return;
        const P = this._prevObj(), note = t => { try { App.GoalPlus._note(t); } catch (_) { /* bez komunikatu */ } };
        if (!P) { note('⌨ P: nie mam jeszcze zapamiętanej floty — wyślij raz flotę, a skrót odtworzy jej skład, cel, misję i ładunek.'); return; }
        this._fdReady(fd => {
            const onP = id => ((fd.shipsOnPlanet || []).find(x => String(x.id) === String(id)) || {}).number || 0, pg = fd.currentPage || 'fleet1'; let miss = 0;
            if (pg === 'fleet1') {
                if (typeof fd.resetShips === 'function') { try { fd.resetShips(); } catch (_) { /* dalej */ } }
                let set = 0; P.ships.forEach(x => { const want = +x.number || 0, n = Math.min(want, onP(x.id)); if (n > 0) { this._selShip(fd, x.id, n); set++; } if (n < want) miss++; });
                if (!set) { note('⌨ P: na tej planecie nie ma statków z ostatnio wysłanej floty.'); return; }
            }
            const T = P.t; try {
                if (T && T.g > 0 && fd.targetPlanet) { this._setTarget(fd, T.g, T.s, T.p, T.ty || 1); this.markTarget(T.g, T.s, T.p, T.ty || 1); }
                if (P.m && typeof fd.selectMission === 'function') { try { fd.selectMission(P.m); } catch (_) { /* misję wybierzesz ręcznie */ } }
                if (P.cm != null) { fd.cargoMetal = P.cm; fd.cargoCrystal = P.cc; fd.cargoDeuterium = P.cd; if (P.cf != null && fd.cargoFood != null) fd.cargoFood = P.cf; }
                if (P.sp > 0) { fd.realSpeedPercent = P.sp; fd.speedPercent = P.sp; if (typeof fd.setFleetPercent === 'function') fd.setFleetPercent(P.sp); try { const el = document.querySelector('#speedPercentage'), ins = el && Object.values(el)[0]; if (ins && ins.percentageBarInstance) ins.percentageBarInstance.setValue(P.sp); } catch (_) { /* suwak ustawi się sam */ } }
                if (+fd.mission === 15 && P.x > 0) { const inp = document.querySelector('#fleet2 #expeditiontime'); if (inp) inp.value = P.x; const dd = document.querySelector('#fleet2 #expeditiontimeline .dropdown a'); if (dd) dd.innerText = P.x; fd.expeditionTime = P.x; if (typeof fd.updateExpeditionTime === 'function') fd.updateExpeditionTime(); }
                if (pg === 'fleet2' && typeof fd.fetchTargetPlayerData === 'function') fd.fetchTargetPlayerData();
            } catch (_) { /* cel i resztę ustawisz ręcznie */ }
            if (typeof fd.refresh === 'function') { try { fd.refresh(); } catch (_) { /* odświeży się samo */ } }
            this._focusGo(fd);
            if (miss) note('⌨ P: część statków z ostatniej floty jest poza tą planetą — zaznaczono dostępne.');
        });
    },
    // [55.248] s / l / f jak w OGLight: skład ekspedycji (statek + eskorta + sonda + Pionier według obliczeń Cele+), cel = pozycja 16 w bieżącym układzie, misja 15, czas 1 h — tylko przygotowanie, wysyłasz sam
    expPrep: function(ship) {
        if (!/component=fleetdispatch/i.test(location.href)) return;
        this._fdReady(async fd => {
            try {
                if (fd.currentPage && fd.currentPage !== 'fleet1') return; const GP = App.GoalPlus;
                await GP.expTopFetch(); await GP.expLfFetch();
                if (typeof fd.resetShips === 'function') fd.resetShips(); if (typeof fd.resetCargo === 'function') fd.resetCargo();
                const cp = fd.currentPlanet || {}; this._setTarget(fd, +cp.galaxy, +cp.system, 16, 1);
                GP.fillExpedition({ ship: ship, escort: 'auto' }, fd); App.Storage.set(GP.FILL_KEY, null);
                if (typeof fd.refresh === 'function') fd.refresh(); this._focusGo(fd);
            } catch (e) { App.Logger.error('Keys.expPrep', e); }
        });
    },
    // [55.248] 2–9 jak w OGLight: krok 1 — każdego statku 1/n (zaokrąglone w górę), krok 2 — 1/n ładunku; 0 zeruje; wywołanie bez cyfry (przycisk) kolejno 2, 3, … 9
    fleetSplit: function(n) {
        this._fdReady(fd => {
            const pg = fd.currentPage || 'fleet1', auto = n == null || n === ''; this._k1 = this._k1 || 0; this._k2 = this._k2 || 0;
            if (pg === 'fleet1') {
                const k = auto ? 2 + this._k1 : +n; this._k2 = this._k1; this._k1++; if (this._k1 > 7) this._k1 = 0;
                if (k === 0) { if (typeof fd.resetShips === 'function') fd.resetShips(); } else (fd.shipsOnPlanet || []).forEach(x => this._selShip(fd, x.id, Math.ceil(x.number / k)));
                if (typeof fd.refresh === 'function') fd.refresh(); this._focusGo(fd);
            } else if (pg === 'fleet2') {
                const k = auto ? 2 + this._k2 : +n; this._k2++; if (this._k2 > 7) this._k2 = 0;
                if (typeof fd.resetCargo === 'function') fd.resetCargo();
                if (k !== 0) { const ins = document.querySelectorAll('#fleet2 #resources .res_wrap input'); [['cargoMetal', 'metalOnPlanet'], ['cargoCrystal', 'crystalOnPlanet'], ['cargoDeuterium', 'deuteriumOnPlanet']].forEach((z, i) => { let mx = +fd[z[1]] || 0; if (i === 2 && typeof fd.getConsumption === 'function') mx -= fd.getConsumption(); mx = Math.min(mx / k, typeof fd.getFreeCargoSpace === 'function' ? fd.getFreeCargoSpace() : Infinity); fd[z[0]] = Math.max(Math.ceil(mx), 0); if (ins[i]) ins[i].value = fd[z[0]]; }); }
                if (typeof fd.refresh === 'function') fd.refresh();
            }
        });
    },
    // [55.248] ruch floty: f / l — zawróć pierwszą / ostatnią flotę z listy (jak backFirstFleet / backLastFleet w OGLight; potwierdza gra)
    mvBack: function(last) {
        const l = Array.prototype.slice.call(document.querySelectorAll('#movementcomponent .reversal a')).filter(a => a.offsetParent !== null), a = last ? l[l.length - 1] : l[0];
        if (a) a.click(); else { try { App.GoalPlus._note('⌨ Ruch floty: brak floty do zawrócenia.'); } catch (_) { /* bez komunikatu */ } }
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
    notePrev: function() { try { this._pend = this._snap(); if (this._pend && !this._hooked) this.commitPrev(); return; } catch (_) { /* bez zapisu */ } try { const fd = App.GoalPlus && App.GoalPlus._fd(), v = fd && (fd.shipsToSend || []).filter(s => s.number > 0).map(s => ({ id: s.id, number: s.number })); if (v && v.length) { App.Storage.set(this.PREV_KEY, v); const tp = fd.targetPlanet; if (tp && +tp.galaxy > 0) App.Storage.set(this.TGT_KEY, { g: +tp.galaxy, s: +tp.system, p: +tp.position, t: +tp.type || 1, m: +fd.mission || 0 }); } } catch (_) { /* bez zapisu */ } },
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
        const c = this.combo(e); if (!c) return; const raw = App.Storage.getRaw(this.KEY, ''); if (!this._cache || this._raw !== raw) { this._raw = raw; this._cache = {}; const m = this.map(); Object.keys(m).forEach(k => { if (m[k]) (this._cache[m[k]] = this._cache[m[k]] || []).push(k); }); }
        const pc = this.pageCtx(), okc = k => { const x = this.ctx(k); return x === '*' || x === pc; };   // [55.248] klawisz może mieć kilka akcji w różnych kontekstach (strona floty / galaktyki / ruchu floty)
        let id = (this._cache[c] || []).find(okc), dig;
        if (!id && /^(Num)?\d$/.test(c)) { id = (this._cache['2-9'] || []).find(okc); if (id) dig = c.replace('Num', ''); }   // 2-9: cyfra jako dzielnik (jak OGLight)
        if (!id) return; const a = this.list().find(x => x[0] === id); if (!a) return;
        e.preventDefault(); e.stopPropagation(); if (e.repeat) return;
        try { a[4](dig); } catch (er) { App.Logger.error('Keys.' + id, er); }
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
    // [55.248] nowe klawisze domyślne (jak w OGLight) dla osób, które mają już zapisaną mapę klawiszy: uzupełniamy tylko puste i niekolidujące (raz)
    NEWDEF: { planet_next: 'O', planet_prev: 'I', f_all: 'A', f_invert: 'R', q_save: 'E', f_split: '2-9', x_prep_mt: 'S', x_prep_dt: 'L', x_prep_pf: 'F', gal_gn: 'W', gal_gp: 'S', gal_sn: 'D', gal_sp: 'A', gal_reload: 'F', gal_spy: 'R', gal_disc: 'U', mv_first: 'F', mv_last: 'L' },
    migrate: function() {
        try { if (App.Storage.getRaw('ogc_hotkeys_ver', '') === '2') return; App.Storage.setRaw('ogc_hotkeys_ver', '2'); const v = App.Storage.get(this.KEY, null); if (!v) return; const m = this.map(); let ch = false;
            Object.keys(this.NEWDEF).forEach(id => { if (m[id]) return; const c = this.NEWDEF[id]; if (Object.keys(m).some(k => k !== id && m[k] === c && this._clash(k, id))) return; m[id] = c; ch = true; });
            if (ch) { App.Storage.set(this.KEY, m); this._cache = null; }
        } catch (_) { /* bez migracji */ }
    },
    setup: function() {
        document.addEventListener('keydown', (e) => { try { this.handle(e); } catch (er) { App.Logger.error('Keys.handle', er); } }, true);
        window.addEventListener('storage', (e) => { if (e.key === this.KEY || e.key === this.BAR_KEY || e.key === this.BTN_KEY) { this._cache = null; this.bar(); } });
        document.addEventListener('click', ev => { if (ev.target.closest && ev.target.closest('#sendFleet') && /component=fleetdispatch/.test(location.search)) { this.notePrev(); this.clearTarget(); } }, true); this.markCss();   // [55.196] zapamiętaj skład floty przy „Wyślij”
        try { const W = (typeof unsafeWindow !== 'undefined' ? unsafeWindow : window), jq = W.jQuery || W.$; if (jq && /component=fleetdispatch/i.test(location.search)) { this._hooked = true; jq(document).on('ajaxSuccess', (ev, xhr, st) => { try { if (!/action=sendFleet/i.test(String((st && st.url) || '')) || JSON.parse(xhr.responseText).success !== true) return; this.commitPrev(); this.clearTarget(); } catch (_) { /* odpowiedź nie jest JSON-em */ } }); } } catch (_) { /* bez zapisu po sukcesie */ }   // [55.248] zapis floty i zdjęcie ramki celu dopiero po udanej wysyłce
        try { const vv = window.visualViewport; if (vv) { let zt = 0; const zf = () => { const z = vv.scale > 1.03; if (document.documentElement.classList.contains('ogc-zoomed') !== z) document.documentElement.classList.toggle('ogc-zoomed', z); }; vv.addEventListener('resize', zf); zf(); } } catch (_) { /* bez wykrywania zbliżenia */ }   // [55.252] przy zbliżeniu (telefon) pasek przycisków skrótów jest ukryty — przyklejony do dołu „skakał” razem z ekranem
        this.migrate(); try { this._hold(); } catch (_) { /* bez trzymania celu */ } try { if (/component=fleetdispatch/i.test(location.search)) setInterval(() => { try { this._defMission(); } catch (_) { /* bez misji domyślnej */ } }, 700); } catch (_) { /* bez misji domyślnej */ } try { if (!/component=fleetdispatch/i.test(location.search)) { if (App.Storage.get(this.MARK_KEY, null)) this.clearTarget(); } else document.addEventListener('keydown', e => { if (e.key === 'Escape' && App.Storage.get(this.MARK_KEY, null) && !e.target.closest('input,textarea,select')) this.clearTarget(); }, true); } catch (_) { /* bez zdejmowania ramki */ }   // [55.264] ramka celu znika poza zakładką Flota i po Esc
        setInterval(() => this.markCss(), 3000); window.addEventListener('storage', e => { if (e.key === this.MARK_KEY) this.markCss(); });   // [55.250] ramka celu odświeża się też po wysyłce z innej karty / przez inny mechanizm  ([55.270] ta linia ginęła w komentarzu od 55.264)
        // [55.209] NAPRAWA: rysowanie paska na starcie ginęło w komentarzu od wersji 55.196 (scalona linia) — przyciski na dole ekranu pojawiały się dopiero po zmianie ustawień
        const draw = () => this.bar(); if (document.body) draw(); else document.addEventListener('DOMContentLoaded', draw); setTimeout(draw, 1500); setTimeout(draw, 5000);   // powtórka po dociągnięciu zsynchronizowanych ustawień
    }
};
