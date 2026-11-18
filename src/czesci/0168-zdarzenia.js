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
        tabsCss: '#ogc-evt-tabs{display:flex;gap:4px;margin:4px 0 6px;font:11px Arial,sans-serif}#ogc-evt-tabs span{cursor:pointer;padding:3px 10px;border:1px solid #1c3450;border-radius:6px;background:#111c2a;color:#8298af}#ogc-evt-tabs span.on{background:#13233a;color:#8fe9f3;border-color:rgba(70,210,235,.45)}'
            + '#ogc-evt-mtlist{margin:0}#ogc-evt-mtlist .ogc-mttable{width:100%;border-collapse:collapse}#ogc-evt-mtlist .ogc-evt-hint{padding:10px;text-align:center;color:#8298af;font:11px Arial,sans-serif}'
            + 'body.ogc-evt-mt #eventboxContent .eventFleet>td.ogc-dir{grid-column:7;justify-content:center;background-color:transparent;color:rgb(var(--mc));font-weight:700}#ogc-evt-mtlist .eventFleet>td.missionFleet img{width:18px;height:18px}',
        // [v54.941] 📋 Lista MT — niezależna od panelu MT: własna tabela z zapisanych lotów Multitoola (ogame_live_flights_v35),
        //   w tym samym układzie i stylu co lista gry (wiersze .eventFleet). Panel MT zostaje nietknięty.
        _esc: s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])),
        _left: function(sec) {
            sec = Math.max(0, Math.floor(sec)); if (sec <= 0) return 'wykonano';
            const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
            return d ? d + 'd ' + h + 'g ' + m + 'min.' : h ? h + 'g ' + m + 'min. ' + s + 'sek.' : m ? m + 'min. ' + s + 'sek.' : s + 'sek.';
        },
        _split: s => { const m = /^(.*?)\s*(\[\d+:\d+:\d+\])\s*$/.exec(String(s || '').trim()); return m ? { n: m[1].trim(), c: m[2] } : { n: String(s || '').trim(), c: '' }; },
        mtRows: function() {
            const now = Math.floor(Date.now() / 1000), F = (App.Storage.get('ogame_live_flights_v35', []) || []).filter(f => f && f.arrival >= now - 2).sort((x, y) => x.arrival - y.arrival), E = this._esc;
            return F.map(f => {
                const o = this._split(f.origin), d = this._split(f.dest), r = f.res || {}, t = new Date(f.arrival * 1000), hh = n => String(n).padStart(2, '0');
                const tip = (f.details ? f.details + '\n' : '') + ((r.m || r.c || r.d) ? 'Metal: ' + (r.m || 0).toLocaleString('pl-PL') + '\nKryształ: ' + (r.c || 0).toLocaleString('pl-PL') + '\nDeuter: ' + (r.d || 0).toLocaleString('pl-PL') : '');
                return '<tr class="eventFleet ogc-mtrow" id="ogc-mtrow-' + String(f.uid || f._rawId || f.arrival).replace(/\W/g, '') + '" data-mission-type="' + E(f.missionType || '') + '" data-return-flight="' + (f.isReturn ? 'true' : 'false') + '" data-arrival-time="' + f.arrival + '">'
                    + '<td class="countDown"><span class="' + (f.isOwn === false ? 'hostile' : 'friendly') + ' textBeefy">' + this._left(f.arrival - now) + '</span></td>'
                    + '<td class="arrivalTime">' + hh(t.getHours()) + ':' + hh(t.getMinutes()) + ':' + hh(t.getSeconds()) + '</td>'
                    + '<td class="missionFleet">' + (f.iconUrl ? '<img src="' + E(f.iconUrl) + '" title="' + E(f.missionName || '') + (f.isReturn ? ' (R)' : '') + '" alt="">' : '') + '</td>'
                    + '<td class="originFleet">' + E(o.n) + '</td><td class="coordsOrigin">' + E(o.c) + '</td>'
                    + '<td class="detailsFleet" title="' + E(tip) + '"><span>' + (+f.shipsTotal || 0).toLocaleString('pl-PL') + '</span></td>'
                    + '<td class="ogc-dir">' + (f.isReturn ? '←' : '➜') + '</td>'
                    + '<td class="destFleet">' + E(d.n || f.destNameOnly || '') + '</td><td class="destCoords">' + E(d.c || f.coordsOnly || '') + '</td></tr>';
            }).join('');
        },
        renderMT: function(hold) {
            const html = this.mtRows(), sig = html.replace(/<td class="countDown">.*?<\/td>/g, '');
            if (hold._sig !== sig) { hold._sig = sig; hold.innerHTML = html ? '<table class="ogc-mttable"><tbody>' + html + '</tbody></table>' : '<div class="ogc-evt-hint">Brak lotów zapisanych przez Multitool.</div>'; this.apply(); }
            const now = Math.floor(Date.now() / 1000);
            hold.querySelectorAll('tr.ogc-mtrow').forEach(tr => { const sp = tr.querySelector('.countDown span'); if (sp) sp.textContent = this._left((parseInt(tr.getAttribute('data-arrival-time'), 10) || 0) - now); });
        },
        applyView: function() {
            const box = document.getElementById('eventboxContent'), tbl = box && box.querySelector('#eventContent'), mtOn = !!(App.PlanetList && App.PlanetList.on());
            let tabs = document.getElementById('ogc-evt-tabs'), hold = document.getElementById('ogc-evt-mtlist');
            if (!mtOn || !box || !tbl) { if (tbl) tbl.style.display = ''; if (hold) hold.remove(); if (tabs && !mtOn) tabs.remove(); return; }
            if (!document.getElementById('ogc-evt-tabs-css')) { const st = document.createElement('style'); st.id = 'ogc-evt-tabs-css'; st.textContent = this.tabsCss; (document.head || document.documentElement).appendChild(st); }
            if (!tabs) { tabs = document.createElement('div'); tabs.id = 'ogc-evt-tabs'; tabs.innerHTML = '<span data-ev="mt">📋 Lista MT</span><span data-ev="game">🎮 Gra</span>'; tbl.parentNode.insertBefore(tabs, tbl);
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

