    // ============================================================
    // [v54.936] LISTA ZDARZEŃ W STYLU MT (odpowiednik wyglądu z OGLight, własne style).
    //   Wiersze listy zdarzeń gry (#eventboxContent) jako zwarta siatka: odliczanie · przylot · misja · [skąd] nazwa · statki · ➜ · nazwa [dokąd] · akcje.
    //   Kolor misji: pasek z lewej, poświata wiersza i liczba statków; powroty przygaszone. 🔔 przy wierszu — przypomnienie o przylocie
    //   (komunikat w grze i powiadomienie przeglądarki, jeśli pozwolisz). Wyłącznik w ⚙ Opcjach belki.
    // ============================================================
    App.EventList = {
        ON_KEY: 'ogc_evt_mt', BELL_KEY: 'ogc_evt_bell',
        // kolory misji (r,g,b): 1 atak · 2 ZW · 3 transport · 4 stacjonuj · 5 zatrzymaj · 6 szpieguj · 7 kolonizuj · 8 recykling · 9 niszcz · 10 rakiety · 15 ekspedycja · 17 handel · 18 odkrycie
        MC: { 14: '232,121,249', 20: '232,121,249', 1: '255,107,122', 2: '255,159,90', 3: '99,224,161', 4: '63,216,234', 5: '242,193,78', 6: '232,201,92', 7: '143,233,243', 8: '72,199,120', 9: '255,80,80', 10: '151,176,195', 15: '91,157,255', 17: '126,172,181', 18: '169,123,255' },
        on: function() { return App.Storage.getRaw(this.ON_KEY, 'true') !== 'false'; },   // [v54.943] niezależnie (tryb MT usunięty)
        css: function() {
            const S = 'body.ogc-evt-mt #eventboxContent';   // [v54.944] reguły wierszy: nasza lista zawsze, lista gry tylko bez OGL (OGL ma swój styl)
            return S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet,' + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .allianceAttack{--mc:130,152,175;display:grid;grid-template-columns:94px 74px 23px 70px 87px minmax(48px,1fr) 22px 87px 70px 22px 21px 22px;align-items:center;gap:2px;margin:0;padding:1px 0;box-shadow:inset 0 -1px 0 rgba(0,0,0,.45);white-space:nowrap;'
                    + 'background:linear-gradient(90deg,#0d1520,rgba(var(--mc),.20),#0d1520)!important;border-left:3px solid rgb(var(--mc));border-radius:0;font-size:11px}'
                + Object.keys(this.MC).map(k => S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet[data-mission-type="' + k + '"],' + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .allianceAttack[data-mission-type="' + k + '"]{--mc:' + this.MC[k] + '}').join('')
                + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet>td,' + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .allianceAttack>td{display:flex;align-items:center;min-width:0;overflow:hidden;padding:3px 4px;border:0;background-color:rgba(13,21,32,.55);border-radius:3px;height:100%;box-sizing:border-box;color:#cbdcf0;grid-row:1}'
                + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet>td.countDown{grid-column:1;font-weight:700}' + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet>td.arrivalTime{grid-column:2;justify-content:center;color:#8298af}'
                + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet>td.missionFleet{grid-column:3;justify-content:center;background-color:transparent}' + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet>td.coordsOrigin{grid-column:4;justify-content:center}'
                + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet>td.originFleet{grid-column:5}' + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet>td.detailsFleet{grid-column:6;justify-content:flex-end;padding-right:6px;color:rgb(var(--mc));font-weight:700}'
                + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet>td.icon_movement,' + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet>td.icon_movement_reserve{grid-column:7;justify-content:center;background-color:transparent;overflow:visible;padding:0}'
                // [v54.939] strzałka lotu to obrazek gry (tło komórki / spanu) — nie nadpisujemy tła, tylko kolor; span dostaje rozmiar
                + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet>td.icon_movement>span,' + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet>td.icon_movement_reserve>span{display:block!important;width:16px;min-width:16px;height:16px}'
                + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet>td.destFleet{grid-column:8}' + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet>td.destCoords{grid-column:9;justify-content:center}'
                + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet>td.sendMail{grid-column:10;background-color:transparent;justify-content:center}' + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet>td.sendProbe{grid-column:11;background-color:transparent;justify-content:center}'
                // [v54.938] gra daje DWIE komórki sendMail (zawróć w pierwszej, druga pusta) — druga zasłaniała przycisk zawrócenia
                + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet>td.sendMail~td.sendMail{display:none}' + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet figure.planetIcon{margin:0 3px 0 0;flex:0 0 auto}'
                + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet>td.sendProbe span,' + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet>td.sendMail span{display:flex!important;flex:0 0 auto}'
                + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet>td.countDown,' + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet>td.originFleet,' + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet>td.destFleet{text-overflow:ellipsis}'
                + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet>td:empty{background-color:transparent}' + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet a{text-decoration:none!important;color:#9fc4e8!important}' + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet a:hover{color:#8fe9f3!important}'
                + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet[data-return-flight="true"]>td{opacity:.5}' + S + ' :is(#ogc-evt-mtlist,#eventContent.ogc-evt-own) .eventFleet[data-return-flight="true"]{border-left-color:rgba(var(--mc),.55)}'
                + S + ' .ogc-bell{grid-column:12;display:flex;align-items:center;justify-content:center;height:100%;cursor:pointer;font-size:12px;filter:grayscale(1);opacity:.45;border-radius:3px;background:rgba(13,21,32,.55)}'
                + S + ' .ogc-bell:hover{opacity:.9}' + S + ' .ogc-bell.on{filter:none;opacity:1;box-shadow:inset 0 0 0 1px #f2c14e}';
        },
        apply: function() {
            const on = this.on(); document.body.classList.toggle('ogc-evt-mt', on);
            if (on && !document.getElementById('ogc-evt-css')) { const st = document.createElement('style'); st.id = 'ogc-evt-css'; st.textContent = this.css(); (document.head || document.documentElement).appendChild(st); }
            if (!on) return;
            // [v54.944] OGL przerabia listę gry po swojemu — wtedy nasz styl i 🔔 tylko w 📋 Lista MT
            const ogl = !!document.querySelector('.ogl_topbar, .ogl_clockNotif, #planetList .ogl_available'), tbl = document.getElementById('eventContent');
            if (tbl) tbl.classList.toggle('ogc-evt-own', !ogl);
            if (ogl) document.querySelectorAll('#eventContent .ogc-bell').forEach(x => x.remove());
            const B = App.Storage.get(this.BELL_KEY, {}) || {};
            document.querySelectorAll('#ogc-evt-mtlist .ogc-bell').forEach(x => x.remove());   // [55.009] w Liście MT bez 🔔 (nieużywany) — miejsce na 👁 Szpieguj
            if (ogl) return;
            document.querySelectorAll('#eventContent tr.eventFleet').forEach(tr => {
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
            + '#ogc-evt-tip{position:fixed;z-index:100002;display:none;min-width:150px;max-width:260px;padding:6px 8px;background:#0d1520;border:1px solid #1c3450;border-radius:7px;box-shadow:0 6px 20px rgba(0,0,0,.6);font:11px Arial,sans-serif;color:#cbdcf0;pointer-events:none}#ogc-evt-tip div{display:flex;justify-content:space-between;gap:10px;line-height:1.5}#ogc-evt-tip b{color:#fff}'
            + '#ogc-evt-mtlist a.ogc-gal{color:#9fc4e8;text-decoration:none}#ogc-evt-mtlist a.ogc-gal:hover{color:#fff;text-decoration:underline}#ogc-evt-mtlist [data-ogc-tip]{cursor:help}#ogc-evt-mtlist .ogc-cd{color:rgb(var(--mc))}#ogc-evt-mtlist{margin:0;padding:0 10px;box-sizing:border-box;background-repeat:repeat-y}#ogc-evt-mtlist .ogc-mttable,#ogc-evt-mtlist .ogc-mttable>tbody{display:block;width:100%;font-size:10px}'
            // [v54.952] statki 48→62 px i odliczanie 86→92 px + „safe” — przy przepełnieniu ucinało PIERWSZĄ cyfrę (844 089 → „44 089”)
            + 'body.ogc-evt-mt #eventboxContent tr.ogc-mtrecall{display:block;margin:0 0 2px;padding:3px 9px;border-left:3px solid #ff6b7a;background:#13233a;font:700 10.5px Arial,sans-serif;color:#ff6b7a}body.ogc-evt-mt #eventboxContent tr.ogc-mtrecall>td{display:block;padding:0;border:0;background:transparent}body.ogc-evt-mt #eventboxContent tr.ogc-mtrecall b{color:#fff;font-family:monospace;background:rgba(0,0,0,.4);padding:1px 5px;border-radius:2px}body.ogc-evt-mt #eventboxContent tr.ogc-mtrecall .in{color:#f2c14e;font-weight:400}body.ogc-evt-mt #eventboxContent tr.ogc-mtrecall .ret{color:#63e0a1}body.ogc-evt-mt #eventboxContent tr.ogc-mtrecall .x{cursor:pointer;color:#fff;background:#ff6b7a;border-radius:3px;padding:0 5px;margin-left:6px}'   // [55.002] pasek zawrócenia pod misją
            + 'body.ogc-evt-mt #eventboxContent .ogc-mtrow>td,body.ogc-evt-mt #eventboxContent .ogc-mtrow>td *{font-size:10px!important}'   // [55.007] gra wymusza na td 11 px Verdana — w liście MT 10 px
            + 'body.ogc-evt-mt #eventboxContent .ogc-mtrow>td.arrivalTime,body.ogc-evt-mt #eventboxContent .ogc-mtrow>td.coordsOrigin,body.ogc-evt-mt #eventboxContent .ogc-mtrow>td.destCoords,body.ogc-evt-mt #eventboxContent .ogc-mtrow>td.coordsOrigin *,body.ogc-evt-mt #eventboxContent .ogc-mtrow>td.destCoords *{font-size:9px!important}'   // [55.007] godzina i współrzędne mniejsze — „01:05:59” i „[5:125:16]” w całości   // [55.006] gra daje odliczaniu 11 px (textBeefy) — w 80 px mieści się „23g 59m 59s”
            + 'body.ogc-evt-mt #eventboxContent tr.ogc-mtgrp{margin-top:0!important}body.ogc-evt-mt #eventboxContent tr.ogc-mtgrp+tr.ogc-mtrow,body.ogc-evt-mt #eventboxContent tr.ogc-mtrow+tr.ogc-mtgrp{border-top:1px solid #05090f}'   // [55.004] bez przerwy między grupami — jak lista gry
            + 'body.ogc-evt-mt #eventboxContent .ogc-mtrow{background:#070c13!important}body.ogc-evt-mt #eventboxContent .ogc-mtrow>td{background-color:rgba(20,31,46,.94)!important}body.ogc-evt-mt #eventboxContent .ogc-mtrow>td:empty{background-color:rgba(20,31,46,.94)!important}'   // [55.004] ciemne tło komórek jak w grze, ciemniejsze szczeliny jako separatory
            + 'body.ogc-evt-mt #eventboxContent .ogc-mtrow{grid-template-columns:80px 48px 18px 58px minmax(40px,1fr) 52px 14px minmax(40px,1fr) 58px 44px 16px 16px 16px!important;gap:1px;font-size:10px!important}'   // [55.003] mieści się w ramce gry, czcionka 10 px
            + 'body.ogc-evt-mt #eventboxContent .ogc-mtrow>td.detailsFleet{justify-content:flex-start!important}body.ogc-evt-mt #eventboxContent .ogc-mtrow>td.detailsFleet>span{margin-left:auto;white-space:nowrap}'   // [v54.998] „safe” bez Safari: przy przepełnieniu widać początek liczby
            + 'body.ogc-evt-mt #eventboxContent .ogc-mtrow i.ogc-fig{margin-right:3px}body.ogc-evt-mt #eventboxContent .ogc-mtrow>td.ogc-dir{grid-column:7;justify-content:center;background-color:transparent;color:rgb(var(--mc));font-weight:700}body.ogc-evt-mt #eventboxContent .ogc-mtrow>td.ogc-res{grid-column:10;justify-content:flex-end;overflow:hidden;white-space:nowrap;font-size:10.5px}body.ogc-evt-mt #eventboxContent .ogc-mtrow>td.ogc-rc{grid-column:11;justify-content:center;background-color:transparent}body.ogc-evt-mt #eventboxContent .ogc-mtrow>td.ogc-fs{grid-column:12;justify-content:center;background-color:transparent}body.ogc-evt-mt #eventboxContent .ogc-mtrow>td.ogc-sp{grid-column:13;justify-content:center;background-color:transparent;padding:0}body.ogc-evt-mt #eventboxContent .ogc-mtrow>td.ogc-sp a{display:flex;align-items:center;justify-content:center;width:16px;height:16px;text-decoration:none;color:#8fe9f3;font-size:11px}'
            + 'body.ogc-evt-mt #eventboxContent .ogc-mtrow .ogc-res i{font-style:normal}body.ogc-evt-mt #eventboxContent .ogc-mtrow .ogc-res .sum{color:#f2c14e}body.ogc-evt-mt #eventboxContent .ogc-mtrow .ogc-res .m{color:#c9d3df}body.ogc-evt-mt #eventboxContent .ogc-mtrow .ogc-res .c{color:#7fb4ff}body.ogc-evt-mt #eventboxContent .ogc-mtrow .ogc-res .d{color:#63e0a1}body.ogc-evt-mt #eventboxContent .ogc-mtrow [data-recall],body.ogc-evt-mt #eventboxContent .ogc-mtrow [data-fs]{cursor:pointer;color:#8fe9f3}body.ogc-evt-mt #eventboxContent .ogc-mtrow [data-recall]:hover,body.ogc-evt-mt #eventboxContent .ogc-mtrow [data-fs]:hover{color:#fff}'
            + 'body.ogc-evt-mt #eventboxContent tr.ogc-mtgrp{--mc:130,152,175;display:flex;justify-content:space-between;align-items:center;gap:8px;padding:4px 8px;margin-top:4px;border-left:3px solid rgb(var(--mc));background:linear-gradient(90deg,rgba(var(--mc),.28),#0d1520 70%);cursor:pointer;font-size:10.5px;font-weight:700;letter-spacing:.4px;color:#fff}'
            + 'body.ogc-evt-mt #eventboxContent tr.ogc-mtgrp td{border:0;padding:0;background:none}body.ogc-evt-mt #eventboxContent tr.ogc-mtgrp em{font-style:normal;color:#8298af;font-weight:400}body.ogc-evt-mt #eventboxContent tr.ogc-mtgrp .gl{font-weight:400;color:#8298af;letter-spacing:0}body.ogc-evt-mt #eventboxContent tr.ogc-mtgrp .gl b{color:rgb(var(--mc))}'
            + Object.keys({1:1,2:1,3:1,4:1,5:1,6:1,7:1,8:1,9:1,10:1,15:1,17:1,18:1}).map(k => 'body.ogc-evt-mt #eventboxContent tr.ogc-mtgrp[data-mission-type="' + k + '"]{--mc:' + ({1:'255,107,122',2:'255,159,90',3:'99,224,161',4:'63,216,234',5:'242,193,78',6:'232,201,92',7:'143,233,243',8:'72,199,120',9:'255,80,80',10:'151,176,195',15:'91,157,255',17:'126,172,181',18:'169,123,255'})[k] + '}').join('')
            + '#ogc-evt-mtlist .ogc-evt-hint{padding:10px;text-align:center;color:#8298af;font:11px Arial,sans-serif}',
        // [v54.942] 📋 Lista MT — w stylu listy gry, z informacjami Multitoola: grupy misji (TRANSPORT – POWRÓT / DO CELU…, liczba lotów,
        //   „ostatnia za…”, zwijanie), w wierszu jak w grze + ładunek M / K / D, ↩ zawróć i FS (kalkulator zawrócenia z panelu MT).
        //   Dane: loty zapisane przez Multitool (ogame_live_flights_v35) — niezależnie od panelu MT.
        COL_KEY: 'ogc_evt_mt_col',
        _esc: s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])),
        _left: function(sec) {
            sec = Math.max(0, Math.floor(sec)); if (sec <= 0) return 'wykonano';
            const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
            return d ? d + 'd ' + h + 'g ' + m + 'min.' : h ? h + 'g ' + m + 'min. ' + s + 'sek.' : m ? m + 'min. ' + s + 'sek.' : s + 'sek.';
        },
        // [v54.998] Krótkie odliczanie w wierszu (kolumna 92 px): „49m 41s”, „23g 59m 59s”, „2d 3g 15m” — pełne „49min. 41sek.” nie mieściło się (na telefonie ucięte).
        _leftS: function(sec) {
            sec = Math.max(0, Math.floor(sec)); if (sec <= 0) return 'wykonano';
            const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
            return d ? d + 'd ' + h + 'g ' + m + 'm' : h ? h + 'g ' + m + 'm ' + s + 's' : m ? m + 'm ' + s + 's' : s + 's';
        },
        // [v54.998] Liczba statków: do 999 999 pełna, od miliona skrót („1,11 mln”) — pełna liczba w dymku floty
        _ships: function(v) { v = +v || 0; return v >= 1e6 ? (v / 1e6).toFixed(v >= 1e8 ? 0 : 2).replace('.', ',') + ' mln' : v.toLocaleString('pl-PL'); },
        _k: v => { v = +v || 0; return v >= 1e9 ? (v / 1e9).toFixed(2) + 'G' : v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(1) + 'k' : String(Math.round(v)); },
        // [v54.949] Współrzędne jako link do Galaktyki (jak w liście gry); dymek floty — własny (działa w okienku gry i na telefonie).
        _gal: function(c, href) { const m = /(\d+):(\d+):(\d+)/.exec(c || ''); if (!m) return this._esc(c || ''); const h = (href && href !== '#') ? href : ('index.php?page=ingame&component=galaxy&galaxy=' + m[1] + '&system=' + m[2] + '&position=' + m[3]);
            return '<a class="ogc-gal" href="' + this._esc(h) + '">' + this._esc(c) + '</a>'; },
        _k1: v => { v = +v || 0; return v >= 1e9 ? (v / 1e9).toFixed(1) + 'G' : v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? Math.round(v / 1e3) + 'k' : String(Math.round(v)); },   // [v54.948] krótko — mieści się w kolumnie ładunku
        _split: s => { const m = /^(.*?)\s*(\[\d+:\d+:\d+\])\s*$/.exec(String(s || '').trim()); return m ? { n: m[1].trim(), c: m[2] } : { n: String(s || '').trim(), c: '' }; },
        // [v54.944] Loty do 📋 Lista MT: wiersze listy gry (dokładnie to, co gra pokazuje — bez duplikatów z zapisu), wzbogacone o dane Multitoola
        //   (start lotu do FS); ładunek i skład z dymka gry. Gdy listy gry nie ma — zapis Multitoola.
        _gameFlights: function() {
            const rows = document.querySelectorAll('#eventContent tr.eventFleet'); if (!rows.length) return null;
            const st = App.Storage.get('ogame_live_flights_v35', []) || [], byRaw = {}; st.forEach(f => { if (f && f._rawId) byRaw[f._rawId] = f; });
            const txt = el => el ? String(el.textContent || '').replace(/\s+/g, ' ').trim() : '', num = x => parseInt(String(x || '').replace(/\D/g, ''), 10) || 0;
            // [v54.952] pełna nazwa z dymka gry (span[data-tooltip-title]) — tekst komórki gra skraca („M Mystery...”)
            const nm = el => { const s = el && el.querySelector(':scope > span[data-tooltip-title], :scope > span[title]'), t = s ? String(s.getAttribute('data-tooltip-title') || s.getAttribute('title') || '').trim() : ''; return t && !/[<>]/.test(t) ? t : txt(el); };
            return Array.prototype.map.call(rows, tr => {
                const id = parseInt(String(tr.id || '').replace(/\D/g, ''), 10) || 0, mt = tr.getAttribute('data-mission-type') || '0', ret = tr.getAttribute('data-return-flight') === 'true';
                const img = tr.querySelector('.missionFleet img'), tt = img ? String(img.getAttribute('data-tooltip-title') || img.getAttribute('title') || '') : '';
                const mName = (tt.split('|').pop() || '').replace(/\(R\)/, '').trim();
                const mv = tr.querySelector('.icon_movement span, .icon_movement_reserve span'), mvt = mv ? String(mv.getAttribute('data-tooltip-title') || mv.getAttribute('title') || '') : '';
                const vals = []; mvt.replace(/class=["']value["'][^>]*>\s*([\d.,\s]+)</g, (_, v) => { vals.push(num(v)); return _; });
                const cargo = vals.length >= 4 ? vals.slice(-4) : [0, 0, 0, 0];
                const details = mvt.replace(/\s+/g, ' ').replace(/&nbsp;/g, ' ').replace(/<\/tr>/g, '\n').replace(/<[^>]+>/g, ' ').replace(/[ \t]+/g, ' ').split('\n').map(x => x.trim()).filter(x => /:\s*[\d.]/.test(x)); const dl = details.length >= 4 ? details.slice(0, -4) : details;   // ostatnie 4 = ładunek (M/K/D/żywność) — osobno
                const rc = tr.querySelector('a.recallFleet[data-fleet-id]'), M = byRaw[id] || {}, oa = tr.querySelector('.coordsOrigin a'), da = tr.querySelector('.destCoords a'), pa = tr.querySelector('td.sendProbe a[href]');
                return { rowId: id, missionType: mt, isReturn: ret, hostile: !!tr.querySelector('.countDown .hostile'), arrival: parseInt(tr.getAttribute('data-arrival-time'), 10) || 0, missionName: mName || M.missionName || '',
                    iconUrl: img ? img.getAttribute('src') : '', oMoon: !!tr.querySelector('.originFleet figure.moon'), dMoon: !!tr.querySelector('.destFleet figure.moon'), origin: nm(tr.querySelector('.originFleet')) + ' ' + txt(tr.querySelector('.coordsOrigin')), dest: nm(tr.querySelector('.destFleet')) + ' ' + txt(tr.querySelector('.destCoords')),
                    shipsTotal: num(txt(tr.querySelector('.detailsFleet'))), res: (cargo[0] || cargo[1] || cargo[2] || !M.res) ? { m: cargo[0], c: cargo[1], d: cargo[2] } : M.res, details: dl.length ? dl.join('\n') : (M.details || ''), recallId: rc ? rc.getAttribute('data-fleet-id') : '', uid: M.uid || ('g' + id), startTime: M.startTime || 0, ownFs: !!M.uid, oHref: oa ? oa.getAttribute('href') : '', dHref: da ? da.getAttribute('href') : '', pHref: pa ? pa.getAttribute('href') : '' };   // [55.009] 👁 Szpieguj (link gry)
            });
        },
        // [v54.997] Oryginalne ikony gry w Liście MT: księżyc (planeta bez ikony) i strzałka lotu (tam / powrót) — wygląd kopiowany z wierszy gry
        _spr: function(sel, tmpCls, fix) {
            this._sprC = this._sprC || {}; if (this._sprC[sel]) return this._sprC[sel];
            let el = document.querySelector('#eventContent ' + sel), tmp = null;
            if (!el && tmpCls) { tmp = document.createElement('figure'); tmp.className = tmpCls; tmp.style.cssText = 'position:absolute;left:-9999px;top:0'; (document.getElementById('eventContent') || document.body).appendChild(tmp); el = tmp; }
            let st = '';
            if (el) { const c = getComputedStyle(el); if (c.backgroundImage && c.backgroundImage !== 'none') st = 'display:inline-block;flex:0 0 auto;vertical-align:middle;background-image:' + c.backgroundImage + ';background-position:' + c.backgroundPosition + ';background-size:' + c.backgroundSize + ';background-repeat:' + c.backgroundRepeat + ';width:' + (fix ? '16px' : c.width) + ';height:' + (fix ? '16px' : c.height); }
            if (tmp) tmp.remove(); if (st) this._sprC[sel] = st; return st;
        },
        mtHtml: function() {
            const now = Math.floor(Date.now() / 1000) + (App.State.serverUnixOffset || 0), E = this._esc, col = App.Storage.get(this.COL_KEY, {}) || {};   // [55.023] czas serwera (arrival = sekundy serwera)
            const G0 = this._gameFlights(), F = G0 || (App.Storage.get('ogame_live_flights_v35', []) || []).filter(f => f && f.arrival >= now - 2 && !f._dupLeg);
            if (!F.length) return '';
            const G = {}; F.forEach(f => { const mt = String(f.missionType || '0'), hos = f.hostile || f.themeKey === 'hostile', k = mt + '_' + (hos ? 'h' : 'o') + '_' + (f.isReturn ? 'ret' : 'to');
                if (!G[k]) { const suf = mt === '4' ? (f.isReturn ? ' – POWRÓT' : '') : (f.isReturn ? ' – POWRÓT' : (hos ? '' : ' – DO CELU')); G[k] = { k: k, mt: mt, ret: !!f.isReturn, hos: hos, name: String(f.missionName || 'Misja').toUpperCase() + suf, fl: [] }; }
                G[k].fl.push(f); });
            const groups = Object.keys(G).map(k => G[k]).map(g => { g.fl.sort((x, y) => x.arrival - y.arrival); g.first = g.fl[0].arrival; g.last = g.fl[g.fl.length - 1].arrival; return g; }).sort((x, y) => x.first - y.first);
            const hh = n => String(n).padStart(2, '0'), tm = a => { const t = new Date(a * 1000); return hh(t.getHours()) + ':' + hh(t.getMinutes()) + ':' + hh(t.getSeconds()); };
            let h = '';
            groups.forEach(g => {
                const c = !!col[g.k];
                h += '<tr class="ogc-mtgrp" data-mission-type="' + E(g.mt) + '" data-return-flight="' + g.ret + '" data-g="' + E(g.k) + '"><td class="gn">' + (c ? '▸ ' : '▾ ') + E(g.name) + ' <em>(' + g.fl.length + ')</em></td>'
                    + '<td class="gl">' + (g.fl.length > 1 ? 'pierwsza <b data-arr="' + g.first + '">' + this._left(g.first - now) + '</b> · ' : '') + 'ostatnia <b data-arr="' + g.last + '">' + this._left(g.last - now) + '</b></td></tr>';
                if (c) return;
                const mn = this._spr('figure.planetIcon.moon', 'planetIcon moon'), mvT = this._spr('td.icon_movement > span') || this._spr('td.icon_movement', null, 1), mvR = this._spr('td.icon_movement_reserve > span') || this._spr('td.icon_movement_reserve', null, 1);
                const mvR2 = mvR || (mvT ? mvT + ';transform:scaleX(-1)' : ''), eye = this._spr('td.sendProbe span.icon_eye');   // brak lotu powrotnego w grze → odwrócona strzałka „tam”
                g.fl.forEach(f => {
                    const o = this._split(f.origin), d = this._split(f.dest), r = f.res || {}, hasR = r.m || r.c || r.d;
                    const tip = (f.details || '') + (hasR ? (f.details ? '\n' : '') + 'Metal: ' + (r.m || 0).toLocaleString('pl-PL') + '\nKryształ: ' + (r.c || 0).toLocaleString('pl-PL') + '\nDeuter: ' + (r.d || 0).toLocaleString('pl-PL') : '');
                    const tipS = (+f.shipsTotal || 0) >= 1e6 ? 'Statki: ' + (+f.shipsTotal).toLocaleString('pl-PL') + (tip ? '\n' : '') + tip : tip;   // [v54.998] skrót „mln” → pełna liczba w dymku
                    const tipA = tip ? ' data-ogc-tip="' + E(tip) + '"' : '', tipSA = tipS ? ' data-ogc-tip="' + E(tipS) + '"' : '';
                    h += '<tr class="eventFleet ogc-mtrow" id="ogc-mtrow-' + String(f.uid || f._rawId || f.arrival).replace(/\D/g, '') + '" data-mission-type="' + E(g.mt) + '" data-return-flight="' + g.ret + '" data-arrival-time="' + f.arrival + '">'
                        + '<td class="countDown"><span class="' + (g.hos ? 'hostile' : 'ogc-cd') + ' textBeefy" data-arr="' + f.arrival + '" data-s="1">' + this._leftS(f.arrival - now) + '</span></td>'
                        + '<td class="arrivalTime">' + tm(f.arrival) + '</td>'
                        + '<td class="missionFleet">' + (f.iconUrl ? '<img src="' + E(f.iconUrl) + '" alt="" title="' + E(f.missionName || '') + (f.isReturn ? ' (R)' : '') + '">' : '') + '</td>'
                        + '<td class="coordsOrigin">' + this._gal(o.c, f.oHref) + '</td><td class="originFleet" title="' + E(o.n) + '">' + (f.oMoon && mn ? '<i class="ogc-fig" style="' + E(mn) + '"></i>' : '') + E(o.n) + '</td>'
                        + '<td class="detailsFleet"' + tipSA + '><span>' + this._ships(f.shipsTotal) + '</span></td>'
                        + '<td class="ogc-dir"' + tipA + '>' + ((g.ret ? mvR2 : mvT) ? '<i class="ogc-mv" style="' + E(g.ret ? mvR2 : mvT) + '"></i>' : (g.ret ? '←' : '➜')) + '</td>'
                        + '<td class="destFleet" title="' + E(d.n || f.destNameOnly || '') + '">' + (f.dMoon && mn ? '<i class="ogc-fig" style="' + E(mn) + '"></i>' : '') + E(d.n || f.destNameOnly || '') + '</td><td class="destCoords">' + this._gal(d.c || f.coordsOnly || '', f.dHref) + '</td>'
                        + '<td class="ogc-res"' + tipA + '>' + (hasR ? '<i class="sum">' + this._k1((+r.m || 0) + (+r.c || 0) + (+r.d || 0)) + '</i>' : '') + '</td>'
                        + '<td class="ogc-rc">' + (f.recallId && !g.ret ? '<span data-recall="' + E(f.recallId) + '" title="Zawróć flotę">↩</span>' : '') + '</td>'
                        + '<td class="ogc-fs">' + (!g.ret && f.startTime > 0 && f.ownFs !== false ? '<span data-fs="' + E(f.uid) + '" data-fst="' + (+f.startTime || 0) + '" data-farr="' + (+f.arrival || 0) + '" title="Kalkulator zawrócenia (FS)">⚙</span>' : '') + '</td>'
                        + '<td class="ogc-sp">' + (f.pHref ? '<a href="' + E(f.pHref) + '" title="Szpieguj">' + (eye ? '<i style="' + E(eye) + ';width:16px;height:16px"></i>' : '👁') + '</a>' : '') + '</td></tr>';
                    // [55.002] ustawione zawrócenie (kalkulator FS) — pasek pod misją, jak w sekcji Floty panelu
                    { let rd = (App.State.recallTargets || {})[f.uid]; if (typeof rd === 'number') rd = { clickUnix: rd, targetUnix: 0 };
                      const nowS = Math.floor(Date.now() / 1000) + (App.State.serverUnixOffset || 0);
                      if (!g.ret && rd && rd.clickUnix > nowS) h += '<tr class="ogc-mtrecall"><td><span class="w">⚠ ZAWRÓĆ O</span> <b>' + E(App.Utils.formatDateAndClock(rd.clickUnix)) + '</b> <span class="in" data-arr="' + rd.clickUnix + '">' + this._left(rd.clickUnix - nowS) + '</span>'
                        + (rd.targetUnix > 0 ? ' <span class="ret">🛬 ' + E(App.Utils.formatDateAndClock(rd.targetUnix)) + '</span>' : '') + ' <span class="x" data-recdel="' + E(f.uid) + '" title="Usuń zawrócenie">✕</span></td></tr>'; }
                });
            });
            return '<table class="ogc-mttable"><tbody>' + h + '</tbody></table>';
        },
        renderMT: function(hold) {
            // [55.006] boki ramki jak w liście gry: tło #eventContent (środek ramki, repeat-y) — ukryta tabela gry go nie rysuje
            if (!hold._frameBg) { const ec = document.getElementById('eventContent'); if (ec) { const s = getComputedStyle(ec); if (s.backgroundImage && s.backgroundImage !== 'none') { hold.style.backgroundImage = s.backgroundImage; hold.style.backgroundPosition = s.backgroundPosition; hold.style.backgroundRepeat = s.backgroundRepeat; hold._frameBg = true; } } }
            const html = this.mtHtml(), sig = html.replace(/data-arr="\d+"[^>]*>[^<]*</g, '');   // [55.023] także data-arr z dalszymi atrybutami (data-s) — inaczej podpis zmieniał się co sekundę
            if (hold._sig !== sig) { hold._sig = sig; hold.innerHTML = html || '<div class="ogc-evt-hint">Brak lotów zapisanych przez Multitool.</div>'; this.apply(); }
            const now = Math.floor(Date.now() / 1000) + (App.State.serverUnixOffset || 0);   // [55.023] czas serwera; zapis tylko przy zmianie (obserwator #eventboxContent nie zapętla renderu)
            hold.querySelectorAll('[data-arr]').forEach(el => { const s = (parseInt(el.getAttribute('data-arr'), 10) || 0) - now, t = el.hasAttribute('data-s') ? this._leftS(s) : this._left(s); if (el.textContent !== t) el.textContent = t; });
            if (!hold._fw) { hold._fw = true; hold.addEventListener('click', e => this.mtClick(e, hold));
                hold.addEventListener('mouseover', e => { const c = e.target.closest && e.target.closest('[data-ogc-tip]'); if (c) this.tipShow(c); });
                hold.addEventListener('mouseout', e => { const c = e.target.closest && e.target.closest('[data-ogc-tip]'); if (c && !c.contains(e.relatedTarget)) { const tp = document.getElementById('ogc-evt-tip'); if (tp) tp.style.display = 'none'; } }); }
        },
        tipShow: function(cell) {
            let tp = document.getElementById('ogc-evt-tip'); const txt = cell && cell.getAttribute('data-ogc-tip'); if (!txt) { if (tp) tp.style.display = 'none'; return; }
            if (!tp) { tp = document.createElement('div'); tp.id = 'ogc-evt-tip'; document.body.appendChild(tp); }
            tp.innerHTML = txt.split('\n').map(l => { const i = l.lastIndexOf(':'); return i > 0 ? '<div><span>' + this._esc(l.slice(0, i)) + '</span><b>' + this._esc(l.slice(i + 1).trim()) + '</b></div>' : '<div>' + this._esc(l) + '</div>'; }).join('');
            tp.style.display = 'block'; tp._for = cell; const r = cell.getBoundingClientRect(), w = tp.offsetWidth, h = tp.offsetHeight;
            tp.style.left = Math.max(4, Math.min(window.innerWidth - w - 4, r.left + r.width / 2 - w / 2)) + 'px'; tp.style.top = (r.top - h - 6 > 4 ? r.top - h - 6 : r.bottom + 6) + 'px';
        },
        mtClick: function(e, hold) {
            const t = e.target; if (!t || !t.closest) return;
            const tc = t.closest('[data-ogc-tip]'); if (tc) { e.preventDefault(); e.stopPropagation(); const tp = document.getElementById('ogc-evt-tip'); if (tp && tp.style.display === 'block' && tp._for === tc && e.pointerType !== 'mouse') { tp.style.display = 'none'; return; } this.tipShow(tc); return; }
            const g = t.closest('tr.ogc-mtgrp'); if (g) { const col = App.Storage.get(this.COL_KEY, {}) || {}, k = g.getAttribute('data-g'); if (col[k]) delete col[k]; else col[k] = 1; App.Storage.set(this.COL_KEY, col); hold._sig = null; this.renderMT(hold); return; }
            const fwd = (sel) => { const c = App.State && App.State.ui && App.State.ui.content, x = c && c.querySelector(sel); if (!x) return false;
                x.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY, pageX: e.pageX, pageY: e.pageY })); return true; };
            const rc = t.closest('[data-recall]'); if (rc) { e.preventDefault(); e.stopPropagation(); const id = rc.getAttribute('data-recall');
                if (!fwd('.ogc-recall-fleet[data-recall-id="' + id + '"]')) { const nat = document.querySelector('a.recallFleet[data-fleet-id="' + id + '"]'); if (nat && confirm('Zawrócić tę flotę?')) nat.click(); } return; }
            const rdel = t.closest('[data-recdel]'); if (rdel) { e.preventDefault(); e.stopPropagation(); const u = rdel.getAttribute('data-recdel'); if (App.State.recallTargets && App.State.recallTargets[u]) { delete App.State.recallTargets[u]; App.Storage.set('ogame_recall_timers', App.State.recallTargets); try { App.Core.engine(true); } catch (_) { /* panel */ } } hold._sig = null; this.renderMT(hold); return; }   // [55.002] ✕ na pasku zawrócenia
            const fs = t.closest('[data-fs]'); if (fs) { e.preventDefault(); e.stopPropagation();   // [55.002] kalkulator otwierany wprost (wcześniej tylko przez przycisk w sekcji Floty panelu — gdy schowana, nic)
                if (App.UI && App.UI.openRecallCalc) App.UI.openRecallCalc(fs.getAttribute('data-fs'), +fs.getAttribute('data-fst'), +fs.getAttribute('data-farr'), e.clientX, e.clientY); else fwd('.ogame-recall-setup-btn[data-fuid="' + fs.getAttribute('data-fs') + '"]'); }
        },
        applyView: function() {
            const box = document.getElementById('eventboxContent'), tbl = box && box.querySelector('#eventContent'), mtOn = this.on();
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
                const goD = App.Utils.debounce ? App.Utils.debounce(go, 150) : go;   // [55.023] mutacje wewnątrz własnej Listy MT / zakładek ignorowane — inaczej render → mutacja → render (pętla)
                const watch = b => new MutationObserver(muts => { if (muts.some(m => { const t = m.target && m.target.nodeType === 1 ? m.target : m.target && m.target.parentElement; return !(t && t.closest && t.closest('#ogc-evt-mtlist, #ogc-evt-tabs')); })) goD(); }).observe(b, { childList: true, subtree: true });
                if (box) watch(box);
                else { const iv = setInterval(() => { if (document.hidden) return; go(); const b = document.getElementById('eventboxContent'); if (b) { clearInterval(iv); watch(b); } }, 2000); }   // [55.016] audyt: lista dociągana później — co 2 s tylko do jej pojawienia się, potem obserwator
                setInterval(() => { try { this.tick(); if (!document.hidden) this.applyView(); } catch (e) { App.Logger.error('EventList.tick', e); } }, 1000);
            } catch (e) { App.Logger.error('EventList.setup', e); }
        }
    };
    try { App.EventList.setup(); } catch (eEv) { /* ignore */ }

