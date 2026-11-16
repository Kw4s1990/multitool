    // ============================================================
    // [v54.870] ANOMALIE (Projekt Orion) — osobny moduł z przyciskiem 🌀 na belce.
    //   • Poziomy skanera anomalii (Stacja, id 45) i budynków centrum kontroli (4001, 4003, 4004, 4006) na każdej planecie —
    //     czytane pasywnie ze stron gry, które sam otwierasz (Amort._captureLevels → ogc_amort_fresh[coords].anom).
    //   • Produkcja litu ze skanera: 15,36 · prędkość ekonomii · poziom · 1,1^poziom na godzinę.
    //   • Ustawienia wartości litu i średniego łupu z anomalii (te same, z których korzysta Zwrot: ogc_amort_cfg.anom).
    //   • Zwrot kolejnych poziomów tych budynków (ten sam silnik co 📈 Zwrot, tylko kroki „Anomalie”).
    //   Nic nie jest wysyłane do gry — tylko odczyt DOM i obliczenia.
    // ============================================================
    App.Features.Anom = {
        IDS: ['45', '4001', '4003', '4004', '4006'],
        INFO: {
            '45': 'produkuje lit (15,36 · prędkość · poziom · 1,1^poziom / h)',
            '4001': '+0,2% / poziom statków zdobywanych w anomaliach',
            '4003': '+0,2% / poziom metalu z anomalii',
            '4004': '+0,2% / poziom kryształu z anomalii',
            '4006': '+0,2% / poziom deuteru z anomalii'
        },
        el: null,
        A: function() { return App.Features.Amort; },
        cfg: function() { const c = (App.Storage.get(this.A().CFG_KEY, {}) || {}).anom || {}; return Object.assign({ on: false, li: 0, loot: {} }, c, { loot: Object.assign({}, c.loot || {}) }); },
        saveCfg: function(a) { const A = this.A(), cfg = App.Storage.get(A.CFG_KEY, {}) || {}; cfg.anom = a; App.Storage.set(A.CFG_KEY, cfg); A._stepsCache = null; },
        levels: function() {
            const fresh = App.Storage.get(this.A().FRESH_KEY, {}) || {}, ids = App.Storage.get('ogc_planet_ids', {}) || {}, out = {};
            const known = Object.keys(ids).filter(c => !/m$/.test(c));
            Object.keys(fresh).forEach(c => { const a = fresh[c] && fresh[c].anom; if (a && Object.keys(a).length && (!known.length || ids[c])) out[c] = { lv: a, ts: fresh[c].anomTs || 0 }; });
            return out;
        },
        name: function(id) { return App.Utils.gameName(id) || (this.A().ANOM[id] || {}).n || ('#' + id); },
        _esc: function(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]); },
        setup: function() {
            try {
                const tb = document.querySelector('#customOgamePanelFull .ogc-toolbar'); if (!tb || document.getElementById('ogc-anom-btn-tb')) return;
                const b = document.createElement('button'); b.id = 'ogc-anom-btn-tb'; b.type = 'button'; b.title = 'Anomalie (Projekt Orion) — skaner, lit, budynki centrum kontroli i ich zwrot';
                b.textContent = '🌀'; b.style.cssText = 'cursor:pointer; position:relative; color:#e879f9;';
                b.addEventListener('click', (e) => { e.stopPropagation(); this.toggle(); });
                const s = document.createElement('span'); s.className = 'ogc-tab-lbl'; s.textContent = 'Anomalie'; b.appendChild(s);
                const set = document.getElementById('ogc-settings-btn'); tb.insertBefore(b, set || null);
            } catch (e) { App.Logger.error('Anom.setup', e); }
        },
        build: function() {
            if (this.el) return this.el;
            this.A().injectCss();
            const el = document.createElement('div'); el.id = 'ogc-anom';
            el.innerHTML = '<div class="am-head"><span>🌀 Anomalie</span><small>Projekt Orion</small><button type="button" class="am-x" title="Zamknij (Esc)">✕</button></div><div class="am-body" id="an-body"></div>';
            document.body.appendChild(el); this.el = el;
            el.querySelector('.am-x').addEventListener('click', () => this.close());
            el.addEventListener('change', (e) => this.onChange(e));
            el.addEventListener('click', (e) => {
                const pl = e.target.closest('a.an-plink'); if (pl) { e.stopPropagation(); App.Storage.set('ogc_amort_focus', { id: pl.getAttribute('data-fid'), p: pl.getAttribute('data-fp') || '', ts: Date.now() }); return; }
                const g = e.target.closest('.am-goalbtn[data-goal]'); if (g) { e.stopPropagation(); const x = (this.A()._goalItems || [])[+g.getAttribute('data-goal')]; if (x) { this.A().addGoal(x); this.render(); } }
            });
            document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.isOpen()) this.close(); });
            try { App.UI.makeDraggable(el, el.querySelector('.am-head'), { ignore: '.am-x' }); } catch (_) {}
            return el;
        },
        isOpen: function() { return !!(this.el && this.el.style.display === 'flex'); },
        open: function() {
            this.build(); this.el.style.display = 'flex'; this.render();
            const w = this.el.offsetWidth || 640, h = this.el.offsetHeight || 400;
            const pn = document.getElementById('customOgamePanelFull'), pr = pn && pn.style.display !== 'none' ? pn.getBoundingClientRect() : null;
            if (pr && pr.width && pr.right + 12 + w <= window.innerWidth - 6) { this.el.style.left = Math.round(pr.right + 12) + 'px'; this.el.style.top = Math.max(6, Math.round(pr.top)) + 'px'; }
            else if (pr && pr.width && pr.left - 12 - w >= 6) { this.el.style.left = Math.round(pr.left - 12 - w) + 'px'; this.el.style.top = Math.max(6, Math.round(pr.top)) + 'px'; }
            else { this.el.style.left = Math.max(6, Math.round((window.innerWidth - w) / 2)) + 'px'; this.el.style.top = Math.max(6, Math.round((window.innerHeight - h) / 3)) + 'px'; }
            try { App.UI.syncToolbar(); } catch (_) {}
        },
        close: function() { if (this.el) this.el.style.display = 'none'; try { App.UI.syncToolbar(); } catch (_) {} },
        toggle: function() { this.isOpen() ? this.close() : this.open(); },
        onChange: function(e) {
            const t = e.target, a = this.cfg();
            if (t.id === 'an-on') a.on = !!t.checked;
            else if (t.classList.contains('an-in')) { const k = t.getAttribute('data-k'), v = parseFloat(String(t.value).replace(/\s/g, '').replace(',', '.')), n = isFinite(v) && v > 0 ? v : 0; if (k === 'li') a.li = n; else a.loot[k] = n; }
            else return;
            this.saveCfg(a); this.render(); try { if (this.A().isOpen()) this.A().render(); } catch (_) {}
        },
        // Ranking kroków „Anomalie” — liczony zawsze (także gdy wyłączone w Zwrocie), żeby było widać, ile dają.
        rank: function() {
            const A = this.A(), st = A.model(), o = A.opts(), cfg = this.cfg();
            st.anomCfg = Object.assign({}, cfg, { on: true });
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
                if (!pls.length) h += '<div class="am-hint">Brak odczytu. Otwórz <a href="index.php?page=ingame&component=facilities">Stację</a> (skaner anomalii) i stronę centrum kontroli anomalii na planetach — poziomy zapiszą się same.</div>';
                else {
                    h += '<table><tr><th>Planeta</th>' + this.IDS.map(id => '<th class="num" title="' + e(this.name(id)) + ' — ' + e(this.INFO[id]) + '">' + e(this.name(id).split(' ').slice(0, 2).join(' ')) + '</th>').join('') + '<th class="num">Lit / dobę</th></tr>';
                    pls.forEach(c => { const a = lv[c].lv, li = A.calc.lithium(a['45'] || 0, sp) * 24; liTot += li;
                        this.IDS.forEach(id => { tot[id] += a[id] || 0; });
                        h += '<tr><td>' + link(c, '45', e(c)) + '</td>' + this.IDS.map(id => '<td class="num">' + (a[id] != null ? a[id] : '<span style="opacity:.4">?</span>') + '</td>').join('') + '<td class="num" style="color:#dce9f6">' + A.fmt(li) + '</td></tr>'; });
                    h += '<tr><td style="color:#dce9f6; font-weight:700">Razem</td>' + this.IDS.map(id => '<td class="num" style="color:#dce9f6">' + tot[id] + '</td>').join('') + '<td class="num" style="color:#e879f9; font-weight:700">' + A.fmt(liTot) + '</td></tr></table>';
                    const bon = id => (0.2 * tot[id]).toFixed(1).replace('.', ',') + '%';
                    h += '<div class="am-hint" style="margin-top:6px">Premie z budynków centrum kontroli (suma poziomów × 0,2%): statki +' + bon('4001') + ' · metal +' + bon('4003') + ' · kryształ +' + bon('4004') + ' · deuter +' + bon('4006') + '. Prędkość ekonomii: ' + sp + '×.</div>';
                }
                h += '</div>';
                // ── ustawienia
                const inp = (k, v, ph) => '<input type="text" inputmode="decimal" class="an-in" data-k="' + k + '" value="' + (v > 0 ? String(v).replace('.', ',') : '') + '" placeholder="' + ph + '" style="width:110px; text-align:right">';
                h += '<div class="am-sec"><div class="am-sec-t">Ustawienia</div>'
                   + '<label style="display:flex; gap:6px; align-items:center; cursor:pointer"><input type="checkbox" id="an-on"' + (cfg.on ? ' checked' : '') + '> pokazuj budynki anomalii także w rankingu 📈 Zwrot</label>'
                   + '<table style="margin-top:6px"><tr><td>Wartość 1 litu (w metalu)</td><td class="num">' + inp('li', cfg.li, '0 = bez skanera') + '</td></tr>'
                   + '<tr><td>Średni łup z anomalii / dobę — metal</td><td class="num">' + inp('m', lo.m, '0') + '</td></tr><tr><td>— kryształ</td><td class="num">' + inp('c', lo.c, '0') + '</td></tr>'
                   + '<tr><td>— deuter</td><td class="num">' + inp('d', lo.d, '0') + '</td></tr><tr><td>— statki (wartość w metalu)</td><td class="num">' + inp('s', lo.s, '0') + '</td></tr></table>'
                   + '<div class="am-hint" style="margin-top:6px">Lit nie ma kursu w Handlu — wpisz, ile metalu jest dla Ciebie wart 1 lit (0 = skaner nie trafi do zwrotu). Łup: średnia na dobę z całego konta, bez premii z budynków.</div></div>';
                // ── zwrot
                const R = this.rank(), list = R.list; A._goalItems = [];
                h += '<div class="am-sec"><div class="am-sec-t">Zwrot kolejnych poziomów</div>';
                if (!list.length) h += '<div class="am-hint">Brak kroków do policzenia — potrzebne są poziomy budynków (wyżej) i wartość litu albo średni łup z anomalii.</div>';
                else h += '<table><tr><th>Budynek</th><th>Planeta</th><th class="num">Poziom</th><th class="num">Koszt</th><th class="num">+ / dobę</th><th class="num">Zwrot</th></tr>'
                    + list.map(x => '<tr><td style="color:#dce9f6">' + e(this.name(x.id)) + A._goalBtn(x) + '</td><td>' + link(x.p, x.id, e(x.p)) + '</td><td class="num">' + x.from + '→' + (x.from + 1) + '</td><td class="num">' + A.fmt(x.costV) + '</td><td class="num">+' + A.fmt(x.gainH * 24) + '</td><td class="num" style="color:' + A.dayColor(x.days) + '; font-weight:700">' + A.fmtDays(x.days) + '</td></tr>').join('') + '</table>'
                    + '<div class="am-hint" style="margin-top:6px">Koszt po kursie Handlu (' + e(A.val().base === 'm' ? 'w metalu' : 'w jednostce bazowej') + '); koszt poziomu = baza × 1,5^(poziom−1).</div>';
                h += '</div>';
                body.innerHTML = h;
            } catch (err) { App.Logger.error('Anom.render', err); body.innerHTML = '<div class="am-warn">Błąd: ' + e(err && err.message) + '</div>'; }
        }
    };
