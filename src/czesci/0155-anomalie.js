    // ============================================================
    // [v54.870] ANOMALIE (Projekt Orion) — osobny moduł z przyciskiem 🌀 na belce.
    //   • Poziomy skanera anomalii (Stacja, id 45) i budynków centrum kontroli (4001–4007) na każdej planecie —
    //     z Podglądu imperium [v54.871] i ze stron gry, które sam otwierasz (ogc_amort_fresh[coords].anom).
    //   • Produkcja litu ze skanera: 15,36 · prędkość ekonomii · poziom · 1,1^poziom na godzinę.
    //   • [v54.871] Dziennik misji anomalii: nagrody zapisywane same z kart misji / okna odbioru → średni łup na dobę dla Zwrotu.
    //   • Ustawienia wartości litu i łupu (te same, z których korzysta Zwrot: ogc_amort_cfg.anom).
    //   • Zwrot kolejnych poziomów tych budynków (ten sam silnik co 📈 Zwrot, tylko kroki „Anomalie”).
    //   Nic nie jest wysyłane do gry — tylko odczyt DOM i obliczenia.
    // ============================================================
    App.Features.Anom = {
        IDS: ['45', '4001', '4002', '4003', '4004', '4005', '4006', '4007'],
        INFO: {
            '45': 'produkuje lit (15,36 · prędkość · poziom · 1,1^poziom / h)',
            '4001': '+0,2% / poziom statków zdobywanych w anomaliach',
            '4002': '+0,2% / poziom litu z misji anomalii',
            '4003': '+0,2% / poziom metalu z anomalii',
            '4004': '+0,2% / poziom kryształu z anomalii',
            '4005': '+0,2% / poziom doświadczenia FŻ i artefaktów z anomalii',
            '4006': '+0,2% / poziom deuteru z anomalii',
            '4007': '−0,05% / poziom kosztu zamiany litu na surowce'
        },
        el: null,
        A: function() { return App.Features.Amort; },
        cfg: function() { const c = (App.Storage.get(this.A().CFG_KEY, {}) || {}).anom || {}; return Object.assign({ on: false, li: 0, loot: {}, win: 30, manual: false }, c, { loot: Object.assign({}, c.loot || {}) }); },
        saveCfg: function(a) { const A = this.A(), cfg = App.Storage.get(A.CFG_KEY, {}) || {}; cfg.anom = a; App.Storage.set(A.CFG_KEY, cfg); A._stepsCache = null; },
        levels: function() {
            const fresh = App.Storage.get(this.A().FRESH_KEY, {}) || {}, ids = App.Storage.get('ogc_planet_ids', {}) || {}, out = {};
            const known = Object.keys(ids).filter(c => !/m$/.test(c));
            Object.keys(fresh).forEach(c => { const a = fresh[c] && fresh[c].anom; if (a && Object.keys(a).length && (!known.length || ids[c])) out[c] = { lv: a, ts: fresh[c].anomTs || 0 }; });
            return out;
        },
        name: function(id) { return App.Utils.gameName(id) || (this.A().ANOM[id] || {}).n || ('#' + id); },
        _esc: function(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); },

        // ── [v54.871] DZIENNIK MISJI ANOMALII ─────────────────────────────────────────────────────
        //   Pasywnie: karta misji z ZDOBYTYMI nagrodami ([data-space-object-id] … .rewardsCell .rewardLine) albo okno odbioru
        //   nagród (.orionCollectRewards[data-space-object-id]) → zapis nagród misji po jej id: metal, kryształ, deuter, lit, statki,
        //   artefakty, doświadczenie FŻ i koszt odbioru w licie. Ta sama misja widziana ponownie → zostaje odczyt z większymi nagrodami.
        LOG_KEY: 'ogc_anom_log', LOG_MAX: 500,
        SHIP_ATTR: { transportersmall: '202', transporterlarge: '203', fighterlight: '204', fighterheavy: '205', cruiser: '206', battleship: '207', colonyship: '208',
                     recycler: '209', espionageprobe: '210', bomber: '211', solarsatellite: '212', destroyer: '213', deathstar: '214', interceptor: '215', crawler: '217', reaper: '218', explorer: '219', pathfinder: '219' },
        _amount: function(el) {
            if (!el) return 0; const A = this.A();
            for (const raw of [el.getAttribute('data-tooltip-title'), el.getAttribute('title'), el.textContent]) {
                const t = String(raw || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;| /g, ' ').trim(); if (!t) continue;
                const ab = A._abbr(t.split(/\s+/)[0]); if (ab != null) return Math.round(ab);
                const m = t.match(/\d{1,3}(?:[.\s]\d{3})+|\d+/); if (m) return parseInt(m[0].replace(/[^\d]/g, ''), 10) || 0;
            }
            return 0;
        },
        _shipId: function(line, name) {
            const ic = line.querySelector('technology-icon'); if (ic) for (const k of Object.keys(this.SHIP_ATTR)) if (ic.hasAttribute(k)) return this.SHIP_ATTR[k];
            const n = String(name || '').toLowerCase().trim(); if (!n) return null; const C = App.Config.costs;
            return Object.keys(C).find(id => C[id] && C[id].type === 'ship' && String(C[id].name || '').toLowerCase() === n) || null;
        },
        parseRewards: function(box) {
            const r = { m: 0, c: 0, d: 0, li: 0, art: 0, xp: 0, ships: {} }; let any = false;
            Array.prototype.forEach.call(box.querySelectorAll('.rewardLine'), line => {
                if (line.classList.contains('rewardLineEmpty')) return;
                const name = ((line.querySelector('.rewardName') || {}).textContent || '').trim(), n = name.toLowerCase(), amt = this._amount(line.querySelector('.rewardAmount')); if (!(amt > 0)) return;
                const has = c => !!line.querySelector('.' + c + ', [class*="' + c + '"]');
                if (has('metal') || /metal/.test(n)) r.m += amt;
                else if (has('crystal') || /kryszta|crystal/.test(n)) r.c += amt;
                else if (has('deuterium') || /deuter/.test(n)) r.d += amt;
                else if (has('lithium') || /\blit(u|hium)?\b/.test(n)) r.li += amt;
                else { const sid = this._shipId(line, name);
                    if (sid) r.ships[sid] = (r.ships[sid] || 0) + amt;
                    else if (has('artefact') || has('artifact') || /artefakt|artifact/.test(n)) r.art += amt;
                    else if (has('speciesExperience') || /do[sś]wiadcz|experience|\bxp\b/.test(n)) r.xp += amt;
                    else return; }
                any = true;
            });
            return any ? r : null;
        },
        _lithiumCost: function(box) { const el = box.querySelector('.rewardCostsValue, .missionCompletedCost'); return el ? this._amount(el) : 0; },
        _sum: function(x) { return (x.m || 0) + (x.c || 0) + (x.d || 0) + (x.li || 0) + (x.art || 0) + (x.xp || 0) + Object.keys(x.ships || {}).reduce((a, k) => a + x.ships[k], 0); },
        scanLog: function(doc) {
            try {
                doc = doc || document; const log = App.Storage.get(this.LOG_KEY, {}) || {}; let ch = 0;
                Array.prototype.forEach.call(doc.querySelectorAll('[data-space-object-id]'), el => {
                    const id = String(el.getAttribute('data-space-object-id') || ''); if (!/^\d+$/.test(id)) return;
                    const src = el.classList.contains('orionCollectRewards') ? el : el.querySelector('.rewardsCell'); if (!src) return;   // tylko ZDOBYTE nagrody, nie „możliwe”
                    const r = this.parseRewards(src); if (!r) return;
                    const old = log[id], nv = Object.assign({ ts: old ? old.ts : Date.now(), seen: Date.now(), cost: this._lithiumCost(el) || (old && old.cost) || 0 }, r);
                    if (old && this._sum(old) >= this._sum(nv)) return;
                    log[id] = nv; ch++;
                });
                if (ch) {
                    const ids = Object.keys(log).sort((a, b) => (log[a].ts || 0) - (log[b].ts || 0)); while (ids.length > this.LOG_MAX) delete log[ids.shift()];
                    App.Storage.set(this.LOG_KEY, log); this.A()._stepsCache = null; if (this.isOpen()) this.render();
                }
                return ch;
            } catch (e) { App.Logger.error('Anom.scanLog', e); return 0; }
        },
        // Statystyki z okna dni (0 = całość). Statki → wartość w jednostkach metalu po stawce złomu z Celów (jak ekspedycje).
        logStats: function(days) {
            const log = App.Storage.get(this.LOG_KEY, {}) || {}, now = Date.now(), from = days > 0 ? now - days * 864e5 : 0, v = this.A().val(), C = App.Config.costs;
            const sc = App.Storage.get('ogc_scrap', {}) || {}, rate = (typeof sc.rate === 'number' && sc.rate > 0 && sc.rate <= 1) ? sc.rate : 0.81;
            const t = { n: 0, m: 0, c: 0, d: 0, li: 0, art: 0, xp: 0, cost: 0, shipV: 0, ships: {}, first: 0, rate: rate };
            Object.keys(log).forEach(id => { const x = log[id]; if (!x || (x.ts || 0) < from) return; t.n++; if (!t.first || x.ts < t.first) t.first = x.ts;
                ['m', 'c', 'd', 'li', 'art', 'xp', 'cost'].forEach(k => { t[k] += x[k] || 0; });
                Object.keys(x.ships || {}).forEach(sid => { const n = x.ships[sid], c = C[sid] || {}; t.ships[sid] = (t.ships[sid] || 0) + n;
                    t.shipV += n * ((c.bM || 0) * v.m + (c.bC || 0) * v.c + (c.bD || 0) * v.d) * rate / (v.m || 1); }); });
            // dni: pełne okno (gdy dziennik starszy niż okno), inaczej od pierwszej misji
            const span = t.first ? Math.max(1, Math.min(days > 0 ? days : Infinity, (now - t.first) / 864e5)) : (days || 1);
            t.days = span; t.per = { m: t.m / span, c: t.c / span, d: t.d / span, li: t.li / span, s: t.shipV / span };
            return t;
        },
        // Ustawienia dla Zwrotu: łup na dobę z dziennika (gdy są misje i nie wybrano wartości ręcznych).
        effCfg: function() {
            const c = this.cfg(); if (c.manual) return c;
            const s = this.logStats(parseInt(c.win, 10) || 0); if (!s.n) return c;
            // dziennik zawiera już premie posiadanych budynków → łup bazowy = zapis / (1 + 0,2% · suma poziomów); kolejne poziomy dokładają 0,2% bazy
            const lv = this.levels(), tot = id => Object.keys(lv).reduce((a, p) => a + (lv[p].lv[id] || 0), 0), b = id => 1 + 0.002 * tot(id);
            return Object.assign({}, c, { fromLog: true, loot: { m: s.per.m / b('4003'), c: s.per.c / b('4004'), d: s.per.d / b('4006'), s: s.per.s / b('4001'), li: s.per.li / b('4002') } });
        },

        setup: function() {
            try {
                const tb = document.querySelector('#customOgamePanelFull .ogc-toolbar');
                if (tb && !document.getElementById('ogc-anom-btn-tb')) {
                    const b = document.createElement('button'); b.id = 'ogc-anom-btn-tb'; b.type = 'button'; b.title = 'Anomalie (Projekt Orion) — skaner, lit, budynki centrum kontroli, dziennik misji i zwrot';
                    b.textContent = '🌀'; b.style.cssText = 'cursor:pointer; position:relative; color:#e879f9;';
                    b.addEventListener('click', (e) => { e.stopPropagation(); this.toggle(); });
                    const s = document.createElement('span'); s.className = 'ogc-tab-lbl'; s.textContent = 'Anomalie'; b.appendChild(s);
                    const set = document.getElementById('ogc-settings-btn'); tb.insertBefore(b, set || null);
                }
            } catch (e) { App.Logger.error('Anom.setup', e); }
            try {   // [v54.871] dziennik: obserwujemy tylko strony z misjami anomalii
                const SEL = '.orionTabContent, .anomalyMission, .orionCollectRewards, .rewardsCell, #scannerResultHolder';
                const go = () => { if (document.querySelector(SEL)) this.scanLog(document); };
                if (document.querySelector(SEL) || /orion|anomal/i.test(location.href)) {
                    go(); const mo = new MutationObserver(App.Utils.debounce(go, 600)); mo.observe(document.body, { childList: true, subtree: true });
                }
            } catch (e) { App.Logger.error('Anom.logSetup', e); }
        },
        build: function() {
            if (this.el) return this.el;
            this.A().injectCss();
            const el = document.createElement('div'); el.id = 'ogc-anom';
            el.innerHTML = '<div class="am-head"><span>🌀 Anomalie</span><small>Projekt Orion</small><button type="button" class="am-x am-close" title="Zamknij (Esc)" style="margin-left:auto">✕</button></div><div class="am-body" id="an-body"></div>';
            document.body.appendChild(el); this.el = el;
            el.querySelector('.am-close').addEventListener('click', () => this.close());
            this.A()._winSetup(el, 'anom');   // [v54.875] przypinanie + rozciąganie
            el.addEventListener('change', (e) => this.onChange(e));
            el.addEventListener('click', (e) => {
                const pl = e.target.closest('a.an-plink'); if (pl) { e.stopPropagation(); App.Storage.set('ogc_amort_focus', { id: pl.getAttribute('data-fid'), p: pl.getAttribute('data-fp') || '', ts: Date.now() }); return; }
                const g = e.target.closest('.am-goalbtn[data-goal]'); if (g) { e.stopPropagation(); const x = (this.A()._goalItems || [])[+g.getAttribute('data-goal')]; if (x) { this.A().addGoal(x); this.render(); } return; }
                const clr = e.target.closest('[data-an-clear]'); if (clr) { e.stopPropagation(); if (window.confirm('Wyczyścić dziennik misji anomalii?')) { App.Storage.set(this.LOG_KEY, {}); this.A()._stepsCache = null; this.render(); } }
            });
            document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.isOpen()) this.close(); });
            try { App.UI.makeDraggable(el, el.querySelector('.am-head'), { ignore: '.am-x', onEnd: () => this.A()._winSave(el, 'anom') }); } catch (_) {}   // [v54.881] położenie zawsze zapamiętane
            return el;
        },
        isOpen: function() { return !!(this.el && this.el.style.display === 'flex'); },
        open: function() {
            this.build(); this.el.style.display = 'flex'; this.render();
            this.A()._winOpen('anom', true);
            if (this.A()._winRestore(this.el, 'anom')) { try { App.UI.syncToolbar(); } catch (_) {} return; }   // [v54.881] zapamiętane położenie
            const w = this.el.offsetWidth || 640, h = this.el.offsetHeight || 400;
            const pn = document.getElementById('customOgamePanelFull'), pr = pn && pn.style.display !== 'none' ? pn.getBoundingClientRect() : null;
            if (pr && pr.width && pr.right + 12 + w <= window.innerWidth - 6) { this.el.style.left = Math.round(pr.right + 12) + 'px'; this.el.style.top = Math.max(6, Math.round(pr.top)) + 'px'; }
            else if (pr && pr.width && pr.left - 12 - w >= 6) { this.el.style.left = Math.round(pr.left - 12 - w) + 'px'; this.el.style.top = Math.max(6, Math.round(pr.top)) + 'px'; }
            else { this.el.style.left = Math.max(6, Math.round((window.innerWidth - w) / 2)) + 'px'; this.el.style.top = Math.max(6, Math.round((window.innerHeight - h) / 3)) + 'px'; }
            try { App.UI.syncToolbar(); } catch (_) {}
        },
        close: function() { this.A()._winOpen('anom', false); if (this.el) this.el.style.display = 'none'; try { App.UI.syncToolbar(); } catch (_) {} },
        toggle: function() { this.isOpen() ? this.close() : this.open(); },
        onChange: function(e) {
            const t = e.target, a = this.cfg();
            if (t.id === 'an-on') a.on = !!t.checked;
            else if (t.id === 'an-manual') a.manual = !!t.checked;
            else if (t.id === 'an-win') a.win = parseInt(t.value, 10) || 0;
            else if (t.classList.contains('an-in')) {
                const k = t.getAttribute('data-k'), v = parseFloat(String(t.value).replace(/\s/g, '').replace(',', '.')), n = isFinite(v) && v > 0 ? v : 0;
                if (k === 'li') a.li = n; else if (k === 'lil') a.loot.li = n; else a.loot[k] = n;
            } else return;
            this.saveCfg(a); this.render(); try { if (this.A().isOpen()) this.A().render(); } catch (_) {}
        },
        // Ranking kroków „Anomalie” — liczony zawsze (także gdy wyłączone w Zwrocie), żeby było widać, ile dają.
        rank: function() {
            const A = this.A(), st = A.model(), o = A.opts();
            st.anomCfg = Object.assign({}, this.effCfg(), { on: true });
            return { st: st, list: A.calc.rank(st, o).filter(x => x.type === 'anom') };
        },
        render: function() {
            if (!this.el) return; const body = this.el.querySelector('#an-body'), A = this.A(), e = this._esc;
            try {
                const cfg = this.cfg(), lv = this.levels(), sp = A.speed(), pls = Object.keys(lv).sort(), lo = cfg.loot;
                let h = '';
                // ── poziomy
                let liTot = 0; const tot = {}; this.IDS.forEach(id => { tot[id] = 0; });
                const link = (c, id, txt) => { const href = A._planetLink(c, 'facilities'); return id === '45' ? '<a class="an-plink" href="' + e(href) + '" data-fid="45" data-fp="' + e(c) + '" style="color:#e879f9">' + txt + '</a>' : txt; };
                h += '<div class="am-sec"><div class="am-sec-t">Poziomy na planetach</div>';
                if (!pls.length) h += '<div class="am-hint">Brak odczytu. Odśwież Imperium (⟳ w panelu) albo otwórz <a href="index.php?page=ingame&component=facilities">Stację</a> i stronę centrum kontroli anomalii — poziomy zapiszą się same.</div>';
                else {
                    h += '<div style="overflow:auto"><table><tr><th>Planeta</th>' + this.IDS.map(id => '<th class="num" title="' + e(this.name(id)) + ' — ' + e(this.INFO[id]) + '">' + (id === '45' ? 'Skaner' : id) + '</th>').join('') + '<th class="num">Lit / dobę</th></tr>';
                    pls.forEach(c => { const a = lv[c].lv, li = A.calc.lithium(a['45'] || 0, sp) * 24; liTot += li;
                        this.IDS.forEach(id => { tot[id] += a[id] || 0; });
                        h += '<tr><td>' + link(c, '45', e(c)) + '</td>' + this.IDS.map(id => '<td class="num">' + (a[id] != null ? a[id] : '<span style="opacity:.4">?</span>') + '</td>').join('') + '<td class="num" style="color:#dce9f6">' + A.fmt(li) + '</td></tr>'; });
                    h += '<tr><td style="color:#dce9f6; font-weight:700">Razem</td>' + this.IDS.map(id => '<td class="num" style="color:#dce9f6">' + tot[id] + '</td>').join('') + '<td class="num" style="color:#e879f9; font-weight:700">' + A.fmt(liTot) + '</td></tr></table></div>';
                    const bon = (id, k) => ((k || 0.2) * tot[id]).toFixed(2).replace(/0$/, '').replace('.', ',') + '%';
                    h += '<div class="am-hint" style="margin-top:6px">Premie (suma poziomów): statki +' + bon('4001') + ' · lit +' + bon('4002') + ' · metal +' + bon('4003') + ' · kryształ +' + bon('4004')
                       + ' · doświadczenie i artefakty +' + bon('4005') + ' · deuter +' + bon('4006') + ' · koszt zamiany litu −' + bon('4007', 0.05) + '. Prędkość ekonomii: ' + sp + '×. Najedź na nagłówek kolumny, żeby zobaczyć nazwę budynku.</div>';
                }
                h += '</div>';
                // ── dziennik
                const win = parseInt(cfg.win, 10) || 0, S = this.logStats(win), fmt = A.fmt.bind(A);
                h += '<div class="am-sec"><div class="am-sec-t">Dziennik misji <span style="margin-left:auto; font-weight:500; text-transform:none; letter-spacing:0"><select id="an-win">'
                   + [[7, '7 dni'], [30, '30 dni'], [0, 'całość']].map(o => '<option value="' + o[0] + '"' + (win === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></span></div>';
                if (!S.n) h += '<div class="am-hint">Jeszcze nic. Otwórz w grze misje anomalii (Projekt Orion) — nagrody ukończonych misji i okno odbioru nagród zapiszą się same.</div>';
                else {
                    const sh = Object.keys(S.ships).sort((x, y) => S.ships[y] - S.ships[x]).map(sid => e(((App.Config.costs[sid] || {}).name) || sid) + ' ' + fmt(S.ships[sid])).join(', ');
                    h += '<table><tr><th></th><th class="num">Razem</th><th class="num">Na dobę</th><th class="num">Na misję</th></tr>'
                       + [['Metal', S.m, S.per.m], ['Kryształ', S.c, S.per.c], ['Deuter', S.d, S.per.d], ['Lit', S.li, S.per.li], ['Statki (wartość, ' + Math.round(S.rate * 100) + '% złomu)', S.shipV, S.per.s]]
                           .map(r => '<tr><td>' + r[0] + '</td><td class="num" style="color:#dce9f6">' + fmt(r[1]) + '</td><td class="num">' + fmt(r[2]) + '</td><td class="num">' + fmt(r[1] / S.n) + '</td></tr>').join('')
                       + (S.art || S.xp ? '<tr><td>Artefakty · doświadczenie FŻ</td><td class="num" style="color:#dce9f6">' + fmt(S.art) + ' · ' + fmt(S.xp) + '</td><td></td><td></td></tr>' : '')
                       + (S.cost ? '<tr><td>Koszt odbioru (lit)</td><td class="num" style="color:#ff9f5a">−' + fmt(S.cost) + '</td><td class="num">−' + fmt(S.cost / S.days) + '</td><td class="num">−' + fmt(S.cost / S.n) + '</td></tr>' : '')
                       + '</table><div class="am-hint" style="margin-top:6px">Misji: ' + S.n + ' · okres: ' + S.days.toFixed(1).replace('.', ',') + ' dni' + (sh ? ' · statki: ' + sh : '') + ' · <a href="#" data-an-clear="1">wyczyść dziennik</a></div>';
                }
                h += '</div>';
                // ── ustawienia
                const inp = (k, v, ph, dis) => '<input type="text" inputmode="decimal" class="an-in" data-k="' + k + '" value="' + (v > 0 ? String(Math.round(v * 100) / 100).replace('.', ',') : '') + '" placeholder="' + ph + '" style="width:110px; text-align:right"' + (dis ? ' disabled' : '') + '>';
                const auto = !cfg.manual && S.n > 0, eff = auto ? this.effCfg().loot : lo;
                h += '<div class="am-sec"><div class="am-sec-t">Ustawienia</div>'
                   + '<label style="display:flex; gap:6px; align-items:center; cursor:pointer"><input type="checkbox" id="an-on"' + (cfg.on ? ' checked' : '') + '> pokazuj budynki anomalii także w rankingu 📈 Zwrot</label>'
                   + '<label style="display:flex; gap:6px; align-items:center; cursor:pointer; margin-top:4px"><input type="checkbox" id="an-manual"' + (cfg.manual ? ' checked' : '') + '> wpisuję łup ręcznie (zamiast średniej z dziennika)</label>'
                   + '<table style="margin-top:6px"><tr><td>Wartość 1 litu (w metalu)</td><td class="num">' + inp('li', cfg.li, '0 = bez litu') + '</td></tr>'
                   + '<tr><td>Łup z anomalii / dobę — metal' + (auto ? ' <span style="color:#63e0a1">(z dziennika)</span>' : '') + '</td><td class="num">' + inp('m', eff.m, '0', auto) + '</td></tr><tr><td>— kryształ</td><td class="num">' + inp('c', eff.c, '0', auto) + '</td></tr>'
                   + '<tr><td>— deuter</td><td class="num">' + inp('d', eff.d, '0', auto) + '</td></tr><tr><td>— lit</td><td class="num">' + inp('lil', eff.li, '0', auto) + '</td></tr><tr><td>— statki (wartość w metalu)</td><td class="num">' + inp('s', eff.s, '0', auto) + '</td></tr></table>'
                   + '<div class="am-hint" style="margin-top:6px">Lit nie ma kursu w Handlu — wpisz, ile metalu jest dla Ciebie wart 1 lit (0 = skaner i lit nie wchodzą do zwrotu). Łup: na dobę z całego konta, z premiami budynków, które już masz.</div></div>';
                // ── zwrot
                const R = this.rank(), list = R.list; A._goalItems = [];
                h += '<div class="am-sec"><div class="am-sec-t">Zwrot kolejnych poziomów</div>';
                if (!list.length) h += '<div class="am-hint">Brak kroków do policzenia — potrzebne są poziomy budynków (wyżej) i wartość litu albo łup z anomalii.</div>';
                else h += '<table><tr><th>Budynek</th><th>Planeta</th><th class="num">Poziom</th><th class="num">Koszt</th><th class="num">+ / dobę</th><th class="num">Zwrot</th></tr>'
                    + list.map(x => '<tr><td style="color:#dce9f6">' + e(this.name(x.id)) + A._goalBtn(x) + '</td><td>' + link(x.p, x.id, e(x.p)) + '</td><td class="num">' + x.from + '→' + (x.from + 1) + '</td><td class="num">' + A.fmt(x.costV) + '</td><td class="num">+' + A.fmt(x.gainH * 24) + '</td><td class="num" style="color:' + A.dayColor(x.days) + '; font-weight:700">' + A.fmtDays(x.days) + '</td></tr>').join('') + '</table>'
                    + '<div class="am-hint" style="margin-top:6px">Koszt po kursie Handlu; koszt poziomu = baza × 1,5^(poziom−1). Laboratorium elektrolizy litu, Centrum analizy anomalii i Konwerter katalityczny nie mają jeszcze znanych kosztów — są tylko w tabeli poziomów.</div>';
                h += '</div>';
                body.innerHTML = h;
            } catch (err) { App.Logger.error('Anom.render', err); body.innerHTML = '<div class="am-warn">Błąd: ' + e(err && err.message) + '</div>'; }
        }
    };
