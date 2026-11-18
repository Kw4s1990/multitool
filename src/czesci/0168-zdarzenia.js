    // ============================================================
    // [v54.936] LISTA ZDARZEŃ W STYLU MT (odpowiednik wyglądu z OGLight, własne style).
    //   Wiersze listy zdarzeń gry (#eventboxContent) jako zwarta siatka: odliczanie · przylot · misja · [skąd] nazwa · statki · ➜ · nazwa [dokąd] · akcje.
    //   Kolor misji: pasek z lewej, poświata wiersza i liczba statków; powroty przygaszone. 🔔 przy wierszu — przypomnienie o przylocie
    //   (komunikat w grze i powiadomienie przeglądarki, jeśli pozwolisz). Wyłącznik w ⚙ Opcjach belki.
    // ============================================================
    App.EventList = {
        ON_KEY: 'ogc_evt_mt', BELL_KEY: 'ogc_evt_bell',
        // kolory misji (r,g,b): 1 atak · 2 ZW · 3 transport · 4 stacjonuj · 5 zatrzymaj · 6 szpieguj · 7 kolonizuj · 8 recykling · 9 niszcz · 10 rakiety · 15 ekspedycja · 17 handel · 18 odkrycie
        MC: { 1: '255,107,122', 2: '255,159,90', 3: '99,224,161', 4: '63,216,234', 5: '242,193,78', 6: '232,201,92', 7: '143,233,243', 8: '72,199,120', 9: '255,80,80', 10: '151,176,195', 15: '91,157,255', 17: '126,172,181', 18: '169,123,255' },
        on: function() { return !!(App.PlanetList && App.PlanetList.on()) && App.Storage.getRaw(this.ON_KEY, 'true') !== 'false'; },   // [v54.937] tylko w trybie MT
        css: function() {
            const S = 'body.ogc-evt-mt #eventboxContent';
            return S + ' .eventFleet,' + S + ' .allianceAttack{--mc:130,152,175;display:grid;grid-template-columns:94px 68px 23px 70px 87px minmax(44px,1fr) 19px 87px 70px 22px 21px 22px;align-items:center;gap:2px;margin:0;padding:1px 0;box-shadow:inset 0 -1px 0 rgba(0,0,0,.45);white-space:nowrap;'
                    + 'background:linear-gradient(90deg,#0d1520,rgba(var(--mc),.20),#0d1520)!important;border-left:3px solid rgb(var(--mc));border-radius:0;font-size:11px}'
                + Object.keys(this.MC).map(k => S + ' .eventFleet[data-mission-type="' + k + '"],' + S + ' .allianceAttack[data-mission-type="' + k + '"]{--mc:' + this.MC[k] + '}').join('')
                + S + ' .eventFleet>td,' + S + ' .allianceAttack>td{display:flex;align-items:center;min-width:0;overflow:hidden;padding:3px 4px;border:0;background-color:rgba(13,21,32,.55);border-radius:3px;height:100%;box-sizing:border-box;color:#cbdcf0;grid-row:1}'
                + S + ' .eventFleet>td.countDown{grid-column:1;font-weight:700}' + S + ' .eventFleet>td.arrivalTime{grid-column:2;justify-content:center;color:#8298af}'
                + S + ' .eventFleet>td.missionFleet{grid-column:3;justify-content:center;background-color:transparent}' + S + ' .eventFleet>td.coordsOrigin{grid-column:4;justify-content:center}'
                + S + ' .eventFleet>td.originFleet{grid-column:5}' + S + ' .eventFleet>td.detailsFleet{grid-column:6;justify-content:flex-end;color:rgb(var(--mc));font-weight:700}'
                + S + ' .eventFleet>td.icon_movement,' + S + ' .eventFleet>td.icon_movement_reserve{grid-column:7;justify-content:center;background-color:transparent;overflow:visible;padding:0}'
                // [v54.939] strzałka lotu to obrazek gry (tło komórki / spanu) — nie nadpisujemy tła, tylko kolor; span dostaje rozmiar
                + S + ' .eventFleet>td.icon_movement>span,' + S + ' .eventFleet>td.icon_movement_reserve>span{display:block!important;width:16px;min-width:16px;height:16px}'
                + S + ' .eventFleet>td.destFleet{grid-column:8}' + S + ' .eventFleet>td.destCoords{grid-column:9;justify-content:center}'
                + S + ' .eventFleet>td.sendMail{grid-column:10;background-color:transparent;justify-content:center}' + S + ' .eventFleet>td.sendProbe{grid-column:11;background-color:transparent;justify-content:center}'
                // [v54.938] gra daje DWIE komórki sendMail (zawróć w pierwszej, druga pusta) — druga zasłaniała przycisk zawrócenia
                + S + ' .eventFleet>td.sendMail~td.sendMail{display:none}' + S + ' .eventFleet figure.planetIcon{margin:0 3px 0 0;flex:0 0 auto}'
                + S + ' .eventFleet>td.sendProbe span,' + S + ' .eventFleet>td.sendMail span{display:flex!important;flex:0 0 auto}'
                + S + ' .eventFleet>td.countDown,' + S + ' .eventFleet>td.originFleet,' + S + ' .eventFleet>td.destFleet{text-overflow:ellipsis}'
                + S + ' .eventFleet>td:empty{background-color:transparent}' + S + ' .eventFleet a{text-decoration:none!important;color:#9fc4e8!important}' + S + ' .eventFleet a:hover{color:#8fe9f3!important}'
                + S + ' .eventFleet[data-return-flight="true"]>td{opacity:.5}' + S + ' .eventFleet[data-return-flight="true"]{border-left-color:rgba(var(--mc),.55)}'
                + S + ' .ogc-bell{grid-column:12;display:flex;align-items:center;justify-content:center;height:100%;cursor:pointer;font-size:12px;filter:grayscale(1);opacity:.45;border-radius:3px;background:rgba(13,21,32,.55)}'
                + S + ' .ogc-bell:hover{opacity:.9}' + S + ' .ogc-bell.on{filter:none;opacity:1;box-shadow:inset 0 0 0 1px #f2c14e}';
        },
        apply: function() {
            const on = this.on(); document.body.classList.toggle('ogc-evt-mt', on);
            if (on && !document.getElementById('ogc-evt-css')) { const st = document.createElement('style'); st.id = 'ogc-evt-css'; st.textContent = this.css(); (document.head || document.documentElement).appendChild(st); }
            if (!on) return;
            const B = App.Storage.get(this.BELL_KEY, {}) || {};
            document.querySelectorAll('#eventboxContent tr.eventFleet').forEach(tr => {
                const id = String(tr.id || '').replace(/\D/g, ''); if (!id) return;
                let b = tr.querySelector(':scope > .ogc-bell');
                if (!b) { b = document.createElement('td'); b.className = 'ogc-bell'; b.textContent = '🔔'; b.setAttribute('data-evt', id); tr.appendChild(b); }
                b.classList.toggle('on', !!B[id]); b.title = B[id] ? 'Przypomnienie o przylocie włączone — kliknij, aby wyłączyć' : 'Przypomnij o przylocie tej floty';
            });
        },
        // [v54.940] Przełącznik w okienku „Zdarzenia”: 📋 Lista MT (lista lotów Multitoola przeniesiona tutaj) / 🎮 Gra (lista gry z zawracaniem i 🔔).
        VIEW_KEY: 'ogc_evt_view',
        view: function() { return App.Storage.getRaw(this.VIEW_KEY, 'mt') === 'game' ? 'game' : 'mt'; },
        tabsCss: '#ogc-evt-tabs{display:flex;gap:4px;margin:4px 0 6px;font:11px Arial,sans-serif}#ogc-evt-tabs.inhead{position:absolute;left:8px;top:50%;transform:translateY(-50%);margin:0;z-index:5}#ogc-evt-tabs.inhead span{padding:1px 8px;font-size:10px}#eventHeader{position:relative}#ogc-evt-tabs span{cursor:pointer;padding:3px 10px;border:1px solid #1c3450;border-radius:6px;background:#111c2a;color:#8298af}#ogc-evt-tabs span.on{background:#13233a;color:#8fe9f3;border-color:rgba(70,210,235,.45)}'
            + '#ogc-evt-mtlist{font:12px Arial,sans-serif;color:#cbdcf0;box-sizing:border-box;margin:0 0 6px;background:#0d1520;border:1px solid #1c3450;border-radius:8px;padding:4px;max-height:60vh;overflow:auto}#ogc-evt-mtlist>*{display:block}#ogc-evt-mtlist *{box-sizing:border-box}#ogc-evt-mtlist .ogc-evt-hint{padding:10px;text-align:center;color:#8298af;font:11px Arial,sans-serif}',
        // [v54.941] 📋 Lista MT — lista lotów Multitoola z grupami (jak w panelu MT), ale niezależna od panelu: okienko pokazuje jej kopię
        //   odświeżaną co sekundę (działa też przy zminimalizowanym / zwiniętym panelu). Kliknięcia w kopii (↩, FS, Pierwsza/Ostatnia…)
        //   są przekazywane do tego samego miejsca w oryginale, więc działają jak w panelu.
        _path: function(root, el) { const p = []; while (el && el !== root) { const par = el.parentNode; if (!par) return null; p.unshift(Array.prototype.indexOf.call(par.children, el)); el = par; } return el === root ? p : null; },
        _at: (root, p) => p.reduce((n, i) => n && n.children[i], root),
        renderMT: function(hold) {
            const c = App.State && App.State.ui && App.State.ui.content;
            if (App.Storage.getBool('ogc_hide_fleet', false) || !c) { const h = '<div class="ogc-evt-hint">Lista lotów jest wyłączona w Opcjach Multitoola („Ukryj panel: Floty”) — włącz ją albo użyj 🎮 Gra.</div>'; if (hold._h !== h) { hold.innerHTML = h; hold._h = h; } return; }
            if (!c.innerHTML.trim() && App.Core && App.Core.engine && !this._forced) { this._forced = true; try { App.Core.engine(true); } catch (e) { /* ignore */ } }
            const h = c.innerHTML.trim() ? c.innerHTML : '<div class="ogc-evt-hint">Brak lotów.</div>';
            if (hold._h !== h) { const st = hold.scrollTop; hold.innerHTML = h; hold._h = h; hold.scrollTop = st; }
            if (!hold._fw) { hold._fw = true; hold.addEventListener('click', e => { const cc = App.State.ui.content, p = this._path(hold, e.target), tgt = p && cc ? this._at(cc, p) : null;
                if (!tgt || tgt === cc) return; e.preventDefault(); e.stopPropagation(); tgt.click(); hold._h = null; setTimeout(() => this.renderMT(hold), 50); }); }
        },
        applyView: function() {
            const box = document.getElementById('eventboxContent'), tbl = box && box.querySelector('#eventContent'), mtOn = !!(App.PlanetList && App.PlanetList.on());
            let tabs = document.getElementById('ogc-evt-tabs'), hold = document.getElementById('ogc-evt-mtlist');
            if (!mtOn || !box || !tbl) { if (tbl) tbl.style.display = ''; if (hold) hold.remove(); if (tabs && !mtOn) tabs.remove(); return; }
            if (!document.getElementById('ogc-evt-tabs-css')) { const st = document.createElement('style'); st.id = 'ogc-evt-tabs-css'; st.textContent = this.tabsCss; (document.head || document.documentElement).appendChild(st); }
            if (!tabs) { tabs = document.createElement('div'); tabs.id = 'ogc-evt-tabs'; tabs.innerHTML = '<span data-ev="mt">📋 Lista MT</span><span data-ev="game">🎮 Gra</span>'; const head = box.querySelector('#eventHeader') || (box.querySelector('h2') || {}).parentNode; if (head && head !== tbl.parentNode && head.contains && !head.contains(tbl)) { tabs.classList.add('inhead'); head.appendChild(tabs); } else tbl.parentNode.insertBefore(tabs, tbl);
                tabs.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-ev]'); if (!t) return; e.preventDefault(); e.stopPropagation(); App.Storage.setRaw(this.VIEW_KEY, t.getAttribute('data-ev')); this.applyView(); }); }
            if (!hold) { hold = document.createElement('div'); hold.id = 'ogc-evt-mtlist'; tbl.parentNode.insertBefore(hold, tbl); }
            const v = this.view();
            tabs.querySelectorAll('[data-ev]').forEach(t => t.classList.toggle('on', t.getAttribute('data-ev') === v));
            if (v === 'mt') { hold.style.display = ''; tbl.style.display = 'none'; this.renderMT(hold); }
            else { hold.style.display = 'none'; tbl.style.display = ''; }
        },
        onClick: function(e) {
            const b = e.target.closest && e.target.closest('#eventboxContent .ogc-bell'); if (!b) return; e.preventDefault(); e.stopPropagation();
            const id = b.getAttribute('data-evt'), tr = b.closest('tr'), B = App.Storage.get(this.BELL_KEY, {}) || {};
            if (B[id]) delete B[id];
            else {
                const at = (parseInt(tr.getAttribute('data-arrival-time'), 10) || 0) * 1000, dc = ((tr.querySelector('.destCoords') || {}).textContent || '').trim(), dn = ((tr.querySelector('.destFleet') || {}).textContent || '').trim();
                if (!at) return; B[id] = { at: at, to: (dn ? dn + ' ' : '') + dc, back: tr.getAttribute('data-return-flight') === 'true' };
                try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (er) { /* ignore */ }
            }
            App.Storage.set(this.BELL_KEY, B); this.apply();
        },
        tick: function() {
            const B = App.Storage.get(this.BELL_KEY, {}) || {}, now = Date.now(); let ch = false;
            Object.keys(B).forEach(id => { const x = B[id]; if (!x || !(x.at <= now)) return; delete B[id]; ch = true;
                const msg = '🔔 ' + (x.back ? 'Flota wróciła' : 'Flota doleciała') + ': ' + (x.to || '');
                try { App.Features.Amort.toast(msg, true, 8000); } catch (er) { /* ignore */ }
                try { if (window.Notification && Notification.permission === 'granted') new Notification('OGame', { body: msg }); } catch (er) { /* ignore */ } });
            if (ch) { App.Storage.set(this.BELL_KEY, B); this.apply(); }
        },
        setup: function() {
            try {
                document.addEventListener('click', e => this.onClick(e), true);
                const go = () => { try { this.apply(); this.applyView(); } catch (e) { App.Logger.error('EventList.apply', e); } };
                go(); const box = document.getElementById('eventboxContent');
                if (box) new MutationObserver(App.Utils.debounce ? App.Utils.debounce(go, 150) : go).observe(box, { childList: true, subtree: true });
                else setInterval(go, 2000);   // lista zdarzeń dociągana później — sprawdzamy co 2 s
                setInterval(() => { try { this.tick(); this.applyView(); } catch (e) { App.Logger.error('EventList.tick', e); } }, 1000);
            } catch (e) { App.Logger.error('EventList.setup', e); }
        }
    };
    try { App.EventList.setup(); } catch (eEv) { /* ignore */ }

