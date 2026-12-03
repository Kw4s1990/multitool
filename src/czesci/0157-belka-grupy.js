// ============================================================
// [v54.992] ROZPOZNANIE URZĄDZENIA (jak w Cache Helperze): telefon / tablet = ekran dotykowy albo okno węższe niż 800 px.
//   Znaczek „📱 Telefon” / „💻 PC” w nagłówku panelu; klasa html.ogc-mobile włącza większe pola do stuknięcia.
// ============================================================
App.Env = (function() {
    let m = false; try { m = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.innerWidth < 800); } catch (_) { /* brak window */ }
    try { document.documentElement.classList.toggle('ogc-mobile', m); } catch (_) { /* brak DOM */ }
    // [55.256] Android: tło gry jest „fixed” + powtarzane (kafel ~1350 px, tylko na szerokość strony) — przy przewijaniu / szerszej stronie widać szew i białe pasy. Na telefonie z Androidem: tło przewijane razem ze stroną, jeden obraz rozciągnięty na całość (cover), ciemny kolor pod spodem.
    try { if (/Android/i.test(navigator.userAgent) && !document.getElementById('ogc-android-bg')) { const st = document.createElement('style'); st.id = 'ogc-android-bg'; st.textContent = 'html.ogc-mobile body{background-attachment:scroll!important;background-size:cover!important;background-repeat:no-repeat!important;background-position:center top!important;background-color:#040912!important}'; (document.head || document.documentElement).appendChild(st); } } catch (_) { /* bez poprawki tła */ }
    return { isMobile: m, badge: function() { return '<span id="ogc-env-badge" title="' + (m ? 'Telefon / tablet (ekran dotykowy) — większe przyciski, okna przesuwane palcem' : 'Komputer (mysz)') + '" style="display:inline-block; margin-left:6px; padding:1px 6px; border-radius:9px; font-size:9px; font-weight:700; vertical-align:1px; '
        + (m ? 'background:rgba(255,159,90,.15); color:#ff9f5a; border:1px solid rgba(255,159,90,.45);' : 'background:rgba(255,255,255,.04); color:#9fb4ca; border:1px solid #1d3550;') + '">' + (m ? '📱 Telefon' : '💻 PC') + '</span>'; } };
})();
// ============================================================
// [v54.987] BELKA W GRUPACH — etap 1 reorganizacji panelu (makieta „A — 4 zakładki”).
//   Zamiast 13 ikon naraz: 4 zakładki Teraz / Rozwój / Flota / Narzędzia, a pod nimi tylko przyciski wybranej.
//   Przyciski są TE SAME (przenoszone, nie tworzone od nowa) — każdy robi dokładnie to co wcześniej,
//   więc żadna funkcja ani opcja nie znika. Opcje (⚙) widoczne zawsze. Nieznane przyciski — zawsze widoczne.
//   Kropka na zakładce: coś z tej grupy jest otwarte; pomarańczowa — Start (brakuje konfiguracji).
//   Wyłącznik w Opcjach: „Belka w grupach” (ogc_tb_groups) — wyłączony = stara belka z 13 ikonami.
// ============================================================
App.TbGroups = {
    KEY: 'ogc_tb_groups', TAB_KEY: 'ogc_tb_group',
    GROUPS: [
        ['teraz', 'Teraz', '#63e0a1', ['ogc-fleet-toolbar-btn', 'ogc-news-toolbar-btn', 'ogc-map-btn-tb']],
        ['rozwoj', 'Rozwój', '#ff9f5a', ['ogc-stats-btn-tb', 'ogc-goal-btn-tb', 'ogc-amort-btn-tb', 'ogc-strat-open-btn']],
        ['flota', 'Flota', '#5b9dff', ['ogc-expe-btn-tb', 'ogc-anom-btn-tb', 'ogc-rem-btn-tb', 'ogc-lim-btn-tb']],   // [v54.990] Anomalie → Flota, Księżyc i Kolonie → Narzędzia
        ['narz', 'Narzędzia', '#cbdcf0', ['ogc-trade-btn-tb', 'ogc-moon-btn-tb', 'ogc-colo-btn-tb', 'ogc-checklist-btn', 'ogc-settings-btn']]   // [55.002] ⚙ Opcje tylko w Narzędziach
    ],
    ALWAYS: [],   // [55.002] Opcje były w każdej zakładce — teraz tylko w Narzędziach
    // [v54.990] Rozwój: Stan / Cele / FŻ pokazują po JEDNEJ sekcji (Imperium surowce / Cele / Formy życia). Drugi klik tego samego = zamknij.
    //   Okna „Ustaw cel” i „Strategie FŻ” zostają — przyciski „+ Cel” i „Strategie” w nagłówkach tych sekcji.
    SUB_KEY: 'ogc_tb_sub', SUB: { 'ogc-stats-btn-tb': 'imperium_surowce', 'ogc-goal-btn-tb': 'cele', 'ogc-strat-open-btn': 'lf' },
    sub: function() { return App.Storage.getRaw(this.SUB_KEY, 'imperium_surowce'); },
    // [v54.990] W każdej zakładce otwarta tylko JEDNA rzecz: otwarcie przycisku zamyka inne otwarte z tej samej grupy
    //   (Teraz: Floty / Wydarzenia · Rozwój: Stan-Cele-FŻ / Zwrot · Flota: Ekspedycje / Anomalie · Narzędzia: Handel / Księżyc / Kolonie).
    _item: function(id) { return this.SUB[id] ? 'stats' : id; },
    _isOn: function(id) { if (this.SUB[id]) return !!App.State.isStatsOpen; const b = document.getElementById(id); return !!(b && b.classList.contains('is-on')); },
    _close: function(id) { const b = document.getElementById(this.SUB[id] ? 'ogc-stats-btn-tb' : id); if (!b) return; this._pass = true; try { b.click(); } finally { this._pass = false; } },
    _excl: function(e) {
        if (!this.on()) return; const b = e.target.closest && e.target.closest('button[id]'); if (!b) return; const id = b.id, g = this.groupOf(id);
        if (!g || this.ALWAYS.indexOf(id) >= 0 || id === 'ogc-checklist-btn' || id === 'ogc-settings-btn') return;   // Opcje nie zamykają narzędzi
        setTimeout(() => { try {
            if (App.UI.syncToolbar) App.UI.syncToolbar(); if (!this._isOn(id)) return;
            const G = this.GROUPS.find(x => x[0] === g), done = {}; done[this._item(id)] = 1;
            G[3].forEach(o => { const it = this._item(o); if (done[it] || o === 'ogc-checklist-btn' || o === 'ogc-settings-btn') return; done[it] = 1; if (this._isOn(o)) this._close(o); });   // [55.002] narzędzie nie zamyka Opcji
            if (App.UI.syncToolbar) App.UI.syncToolbar(); this.apply();
        } catch (er) { App.Logger.error('TbGroups.excl', er); } }, 80);
    },
    _subClick: function(e) {
        if (!this.on()) return; const b = e.target.closest && e.target.closest('button[id]'); if (!b || !this.SUB[b.id]) return;
        e.stopPropagation(); e.preventDefault();
        const want = this.SUB[b.id], st = App.State.ui && App.State.ui.statsContainer, open = !!(st && st.style.display === 'block');
        const sb = document.getElementById('ogc-stats-btn-tb'), clickStats = () => setTimeout(() => { if (sb) { this._pass = true; try { sb.click(); } finally { this._pass = false; } } this.apply(); }, 0);   // odłożone: przeglądarka ignoruje .click() na przycisku, którego kliknięcie właśnie trwa (Stan)
        if (open && this.sub() === want) { clickStats(); this.apply(); return; }   // ten sam przycisk drugi raz → zamknij
        App.Storage.setRaw(this.SUB_KEY, want); App.Storage.setRaw('ogc_sec_' + want + '_collapsed', 'false');
        if (!open) clickStats();
        const hd = st && st.querySelector('.ogc-section-header[data-section="' + want + '"]'), body = hd && hd.nextElementSibling;
        if (body && body.classList.contains('collapsed')) { body.classList.remove('collapsed'); const tg = hd.querySelector('.ogc-section-toggle'); if (tg) tg.innerHTML = '▼'; }
        this.apply();
    },
    on: function() { return App.Storage.getRaw(this.KEY, 'true') !== 'false'; },
    cur: function() { const t = App.Storage.getRaw(this.TAB_KEY, 'teraz'); return this.GROUPS.some(g => g[0] === t) ? t : 'teraz'; },
    groupOf: function(id) { const g = this.GROUPS.find(x => x[3].indexOf(id) >= 0); return g ? g[0] : ''; },
    css: '#ogc-tbg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px;padding:5px 6px 4px;background:var(--bg1,#0b1524);border-bottom:1px solid var(--sep2,#0f1c2e);flex-shrink:0}'
        + '#ogc-tbg button{position:relative;min-height:30px;padding:0 4px;border-radius:6px;border:1px solid transparent;background:transparent;color:#9fb4ca;font:700 11px/1 Arial,sans-serif;cursor:pointer;letter-spacing:.02em}'
        + '#ogc-tbg button:hover{background:rgba(255,255,255,.03);color:#dce9f6}#ogc-tbg button.cur{background:#13233a;border-color:#2a4a72;color:#fff}'
        + '#ogc-tbg button i{position:absolute;top:4px;right:5px;width:6px;height:6px;border-radius:50%;display:none}#ogc-tbg button i.open{display:block}#ogc-tbg button i.alert{display:block;background:#ff9f5a!important}'
        + '#customOgamePanelFull .ogc-toolbar.ogc-tbg-on > button.ogc-tbg-off{display:none!important}'
        // [v54.996] przyciski zakładki równo pośrodku; kwadracik stanu przy lewej krawędzi (wcześniej zajmował całą pierwszą kolumnę → puste miejsce)
        + '#customOgamePanelFull .ogc-toolbar.ogc-tbg-on{display:flex!important;justify-content:center!important;position:relative!important}'
        // [v54.997] jeden rząd: Rozwój (5) i Narzędzia (6 przycisków) zawijały się do drugiego rzędu — przyciski się zwężają (bez zawijania)
        + '#customOgamePanelFull .ogc-toolbar.ogc-tbg-on{flex-wrap:nowrap!important;padding-left:22px!important;padding-right:6px!important}'
        + '#customOgamePanelFull .ogc-toolbar.ogc-tbg-on > button{flex:0 1 92px!important;min-width:0!important;overflow:hidden!important}'
        + '#customOgamePanelFull .ogc-toolbar.ogc-tbg-on > button .ogc-tab-lbl{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}'
        // [v54.997] Rozwój: Stan podświetlony tylko przy widoku Stanu — przy Celach / FŻ były zaznaczone dwa przyciski naraz (Stan = otwarty kontener)
        + '#customOgamePanelFull[data-tbg-cur="rozwoj"]:not([data-tbg-sub="imperium_surowce"]) .ogc-toolbar > #ogc-stats-btn-tb.is-on{background:transparent!important;border-bottom-color:transparent!important;opacity:.55!important}'
        + '#customOgamePanelFull[data-tbg-cur="rozwoj"]:not([data-tbg-sub="imperium_surowce"]) .ogc-toolbar > #ogc-stats-btn-tb.is-on .ogc-tab-lbl{color:var(--t1,#8298af)!important}'
        + '#customOgamePanelFull.ogc-rolled-up > .ogc-toolbar.ogc-tbg-on{display:none!important}'   // zwinięty panel = sam nagłówek
        + '#customOgamePanelFull .ogc-toolbar.ogc-tbg-on > #ogc-state-sq{position:absolute!important;left:8px;top:50%;margin:-4px 0 0 0!important}'
        // [v54.988] motyw panelu nadpisywał styl zakładek (#customOgamePanelFull button {…!important}) — mocniejsze reguły
        + '#customOgamePanelFull #ogc-tbg button{background:transparent!important;border:1px solid transparent!important;color:#9fb4ca!important;box-shadow:none!important}'
        + '#customOgamePanelFull #ogc-tbg button:hover{background:rgba(255,255,255,.04)!important;color:#dce9f6!important}'
        + '#customOgamePanelFull #ogc-tbg button.cur{background:#13233a!important;border-color:#3f6ea3!important;color:#fff!important;box-shadow:inset 0 -2px 0 var(--g-c,#3fd8ea)!important}'
        // mniej przycisków naraz → podpisy zawsze widoczne
        + '#customOgamePanelFull .ogc-toolbar.ogc-tbg-on .ogc-tab-lbl{display:block!important}'
        // [v54.988] zawartość panelu wg zakładki (sekcje przeniesione do osobnych okien nie są w panelu — nie dotyczy ich)
        + ['teraz', 'rozwoj', 'flota', 'narz'].map(g => '#customOgamePanelFull[data-tbg-cur="' + g + '"] [data-tbg]:not([data-tbg="' + g + '"])').join(',') + '{display:none!important}'
        + ['imperium_surowce', 'cele', 'lf'].map(x => '#customOgamePanelFull[data-tbg-cur="rozwoj"][data-tbg-sub="' + x + '"] #ogc-stats-container div:has(> .ogc-section-header[data-section]:not([data-section="' + x + '"]))').join(',') + '{display:none!important}'
        + ['imperium_surowce', 'cele', 'lf'].map(x => '#customOgamePanelFull[data-tbg-cur="rozwoj"][data-tbg-sub="' + x + '"] #ogc-stats-container .ogc-dt-ph:not([data-dtph="' + x + '"])').join(',') + '{display:none!important}'
        + '#customOgamePanelFull[data-tbg-cur="rozwoj"] .ogc-toolbar > button.ogc-tbg-sub{opacity:1!important;border-bottom-color:var(--tab-c,#3fd8ea)!important;background:linear-gradient(180deg,transparent,color-mix(in srgb,var(--tab-c,#3fd8ea) 14%,transparent))!important}'
        + '#ogc-tbg-hint{display:none;padding:10px 12px;font-size:11px;color:#8fa3b8;line-height:1.5;border-bottom:1px solid var(--sep,#0f1c2e)}#ogc-tbg-hint.show{display:block}#ogc-tbg-hint b{color:#dce9f6}',
    // sekcje panelu → zakładka (Teraz: Wydarzenia + Floty, Rozwój: Stan = Imperium / Cele / FŻ, Narzędzia: Handel)
    _tagSections: function(panel) {
        const T = [[document.getElementById('ogc-event-badge'), 'teraz'], [document.getElementById('ogc-fleet-header'), 'teraz'], [App.State.ui && App.State.ui.content, 'teraz'],
            [document.getElementById('ogc-stats-container'), 'rozwoj'], [document.getElementById('ogc-trade-calc'), 'narz'], [document.getElementById('ogc-dash'), 'teraz']];
        T.forEach(([el, g]) => { if (!el) return; if (el.parentNode === panel && el.getAttribute('data-tbg') !== g) el.setAttribute('data-tbg', g); if (el.parentNode !== panel && el.hasAttribute('data-tbg')) el.removeAttribute('data-tbg');
            // [v54.988] sekcja z innej zakładki właśnie się rozwinęła (przycisk, przypięte okno, skrót) → przejdź na jej zakładkę, żeby nie była ukryta
            if (!panel.classList.contains('ogc-rolled-up')) {
                const shown = el.style.display !== 'none';
                if (el._tbgShown === false && shown && el.parentNode === panel && g !== this.cur()) App.Storage.setRaw(this.TAB_KEY, g);
                el._tbgShown = shown;
            }
            if (!el._tbgObs) { el._tbgObs = new MutationObserver(() => { try { this.apply(); } catch (_) {} }); el._tbgObs.observe(el, { attributes: true, attributeFilter: ['style'] }); } });
        return T;
    },
    // [v54.995] dodatkowe przyciski: 📋 Eksport (Opcje → karta Eksportu konta) i 🗔 Układy (zapisane układy okien); klik w kwadracik stanu → zakładka Teraz
    _extras: function(tb) {
        const mk = (id, ic, lbl, title, fn) => { if (document.getElementById(id)) return; const b = document.createElement('button'); b.type = 'button'; b.id = id; b.title = title;
            b.innerHTML = ic + '<span class="ogc-tab-lbl">' + lbl + '</span>'; b.style.setProperty('--tab-c', '#cbdcf0'); b.style.cssText += 'cursor:pointer; position:relative; color:#cbdcf0;'; b.addEventListener('click', e => { e.stopPropagation(); fn(b); });
            const set = document.getElementById('ogc-settings-btn'); tb.insertBefore(b, set && set.parentNode === tb ? set : null); };
        { const o = document.getElementById('ogc-export-btn-tb'); if (o) o.remove(); }   // [55.125] Eksport konta tylko w Opcjach → Narzędzia
        // [55.111] Układy i Zmiany przeniesione z paska Narzędzi do Opcji (karta „Układy okien i zmiany”)
        ['ogc-layout-btn-tb', 'ogc-changelog-btn-tb'].forEach(id => { const o = document.getElementById(id); if (o) o.remove(); });
        if (!this._optBound) { this._optBound = true; document.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('#ogc-set-layouts, #ogc-set-changelog, #ogc-set-keys'); if (!b) return; e.preventDefault(); e.stopPropagation();
            if (b.id === 'ogc-set-layouts') { if (App.Layouts) App.Layouts.toggle(b); } else if (b.id === 'ogc-set-keys') { if (App.Keys) App.Keys.open(); } else App.UI.dialog(App.Changelog, '📜 Zmiany w wersji v' + SCRIPT_VERSION, '#63e0a1'); }, true); }
        const sq = document.getElementById('ogc-state-sq'); if (sq && !sq._tbg) { sq._tbg = true; sq.style.cursor = 'pointer'; sq.addEventListener('click', e => { e.stopPropagation(); if (this.on()) { App.Storage.setRaw(this.TAB_KEY, 'teraz'); this.apply(); } }); }
    },
    apply: function() {
        const tb = document.querySelector('#customOgamePanelFull .ogc-toolbar'); if (!tb) return;
        this._extras(tb);
        let bar = document.getElementById('ogc-tbg');
        if (!this.on()) {   // stara belka: wszystko widoczne
            if (bar) bar.remove(); tb.classList.remove('ogc-tbg-on'); tb.querySelectorAll('.ogc-tbg-off').forEach(b => b.classList.remove('ogc-tbg-off'));
            const pn = document.getElementById('customOgamePanelFull'); if (pn) { pn.removeAttribute('data-tbg-cur'); pn.removeAttribute('data-tbg-sub'); } tb.querySelectorAll('.ogc-tbg-sub').forEach(b => b.classList.remove('ogc-tbg-sub')); const hn = document.getElementById('ogc-tbg-hint'); if (hn) hn.remove(); return;
        }
        if (!document.getElementById('ogc-tbg-css')) { const st = document.createElement('style'); st.id = 'ogc-tbg-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); }
        if (!bar) {
            bar = document.createElement('div'); bar.id = 'ogc-tbg'; bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', 'Działy Multitoola');
            bar.innerHTML = this.GROUPS.map(g => '<button type="button" role="tab" data-g="' + g[0] + '" style="--g-c:' + g[2] + '" title="' + g[1] + ': ' + g[3].map(id => this._label(id)).filter(Boolean).join(', ') + '">' + g[1] + '<i style="background:' + g[2] + '"></i></button>').join('');
            bar.addEventListener('click', e => { const b = e.target.closest('button[data-g]'); if (!b) return; e.stopPropagation(); App.Storage.setRaw(this.TAB_KEY, b.getAttribute('data-g')); this.apply(); });
            tb.parentNode.insertBefore(bar, tb);
        } else if (bar.nextElementSibling !== tb) tb.parentNode.insertBefore(bar, tb);
        tb.classList.add('ogc-tbg-on');
        const panel = document.getElementById('customOgamePanelFull'), T = panel ? this._tagSections(panel) : [], cur = this.cur();
        if (panel) { if (panel.getAttribute('data-tbg-cur') !== cur) panel.setAttribute('data-tbg-cur', cur);
            const sb = this.sub(); if (panel.getAttribute('data-tbg-sub') !== sb) panel.setAttribute('data-tbg-sub', sb);
            const so = !!(App.State.isStatsOpen); Object.keys(this.SUB).forEach(id => { const x = document.getElementById(id); if (x) x.classList.toggle('ogc-tbg-sub', so && this.SUB[id] === sb); });
            if (!tb._tbgSub) { tb._tbgSub = true; tb.addEventListener('click', e => { if (!this._pass) { this._excl(e); this._subClick(e); } }, true); }
            // podpowiedź, gdy w zakładce nic nie jest rozwinięte (np. Flota, albo Rozwój przy zamkniętym Stanie)
            let hint = document.getElementById('ogc-tbg-hint'); if (!hint) { hint = document.createElement('div'); hint.id = 'ogc-tbg-hint'; }
            if (hint.previousElementSibling !== tb) tb.parentNode.insertBefore(hint, tb.nextSibling);
            // [55.150] w Teraz pulpit powstaje chwilę po starcie (≈175 ms) — przy przeładowaniu podpowiedź mignęła/zostawała między przyciskami a kafelkami; gdy pulpit jest włączony, nie pokazujemy jej wcale
            const anyShown = T.some(([el, g]) => el && g === cur && el.parentNode === panel && el.style.display !== 'none') || (cur === 'teraz' && !!App.Dash && App.Dash.on());
            // [v54.997] tylko przyciski widoczne na belce, w ich kolejności (wcześniej lista z GROUPS: ukryty „Start” i inna kolejność niż na belce)
            const G = this.GROUPS.find(g => g[0] === cur), inG = id => G[3].indexOf(id) >= 0 && this.ALWAYS.indexOf(id) < 0;
            const names = Array.prototype.filter.call(tb.children, b => b.tagName === 'BUTTON' && inG(b.id) && b.style.display !== 'none').map(b => this._label(b.id)).filter(Boolean);
            const txt = '<b>' + G[1] + '</b>: ' + (names.length ? names.join(' · ') : '') + ' — wybierz przycisk powyżej.';
            if (hint.innerHTML !== txt) hint.innerHTML = txt; hint.classList.toggle('show', !anyShown);
        }
        Array.prototype.forEach.call(tb.children, b => {
            if (b.tagName === 'BUTTON' && b.id !== 'ogc-checklist-btn' && b.style.display === 'none') b.style.display = '';   // [55.086] nic poza Startem nie bywa ukryte inline — ukrycie przez inną kopię skryptu migało ikonami
            if (b.tagName !== 'BUTTON') return; const g = this.groupOf(b.id), hide = !!g && g !== cur && this.ALWAYS.indexOf(b.id) < 0;
            if (b.classList.contains('ogc-tbg-off') !== hide) b.classList.toggle('ogc-tbg-off', hide);
        });
        this.GROUPS.forEach(g => {
            const btn = bar.querySelector('button[data-g="' + g[0] + '"]'); if (!btn) return; const dot = btn.querySelector('i');
            if (btn.classList.contains('cur') !== (g[0] === cur)) { btn.classList.toggle('cur', g[0] === cur); btn.setAttribute('aria-selected', String(g[0] === cur)); }
            const open = g[3].some(id => { const x = document.getElementById(id); return !!(x && x.classList.contains('is-on') && id !== 'ogc-fleet-toolbar-btn' && id !== 'ogc-news-toolbar-btn' && !this.SUB[id]); });
            const cl = document.getElementById('ogc-checklist-btn'), alert = g[0] === 'narz' && !!(cl && cl.style.display !== 'none' && cl.classList.contains('ogc-checklist-alert'));
            const cls = alert ? 'alert' : open ? 'open' : ''; if (dot && dot.className !== cls) dot.className = cls;
        });
    },
    _label: function(id) { const b = document.getElementById(id), l = b && b.querySelector('.ogc-tab-lbl'); return l ? l.textContent : ''; },
    setup: function() {
        try { this.apply(); setInterval(() => { if (!document.hidden) { try { this.apply(); } catch (e) { App.Logger.error('TbGroups.apply', e); } } }, 1000); }
        catch (e) { App.Logger.error('TbGroups.setup', e); }
    }
};
// [55.080] Przyciski cudzych zakładek chowa CSS wprost wg zakładki panelu (data-tbg-cur) — nie zależy od klasy ustawianej co sekundę na każdym przycisku (na nagraniu w Narzędziach migały Przypom. i Mapa).
App.TbGroups.css += App.TbGroups.GROUPS.map(g => App.TbGroups.GROUPS.filter(o => o !== g).map(o => o[3].filter(id => id !== 'ogc-checklist-btn').map(id => '#customOgamePanelFull[data-tbg-cur="' + g[0] + '"] .ogc-toolbar.ogc-tbg-on > #' + id).join(',')).join(',')).join(',') + '{display:none!important}';
// [55.086] i odwrotnie: przyciski AKTYWNEJ zakładki pokazuje CSS wprost (wyższa specyficzność niż klasa .ogc-tbg-off) — gdy drugi egzemplarz skryptu (np. stara kopia w menedżerze) przestawia klasy co sekundę, ikony nie migają
App.TbGroups.css += App.TbGroups.GROUPS.map(g => g[3].filter(id => id !== 'ogc-checklist-btn').map(id => '#customOgamePanelFull[data-tbg-cur="' + g[0] + '"] .ogc-toolbar.ogc-tbg-on > #' + id).join(',')).join(',') + '{display:flex!important}';
