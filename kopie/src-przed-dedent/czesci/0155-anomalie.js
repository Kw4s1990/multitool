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
            '4002': '+0,2% / poziom szansy na zwrot litu przy odbiorze nagród misji',
            '4003': '+0,2% / poziom metalu z anomalii',
            '4004': '+0,2% / poziom kryształu z anomalii',
            '4005': '+0,2% / poziom artefaktów i doświadczenia FŻ z misji',
            '4006': '+0,2% / poziom deuteru z anomalii',
            '4007': '−0,05% / poziom kosztu przekształcania surowców w lit'
        },
        // ── KALKULATOR MISJI (szacunek wg przewodnika społeczności; czysto lokalny) ─────────────────────
        CALC_KEY: 'ogc_anom_calc',
        MISSIONS: [
            ['chaos', 'Chaos', 32, ''], ['flagship', 'Okręt flagowy obcych (Alien Flagship)', 20, ''], ['hideout', 'Kryjówka piratów (Pirate Hideout)', 20, ''],
            ['ambush', 'Zasadzka piratów (Pirate Ambush)', 20, ''], ['merchant', 'Specjalny kupiec (Special Merchant)', 20, ''], ['squadron', 'Eskadra myśliwców (Fighter Squadron)', 20, ''],
            ['alien', 'Spotkanie z obcymi (Alien Encounter)', 18, ''], ['smallpirate', 'Małe spotkanie z piratami (Small Pirate Encounter)', 18, ''],
            ['patrol', 'Patrol myśliwców (Fighter Patrol)', 16, ''], ['lost', 'Zgubione dostawy (Lost Deliveries)', 14, ''], ['medpirate', 'Średnie spotkanie z piratami (Medium Pirate Encounter)', 14, ''],
            ['dm', 'Dostawa: metal (Small Resource Delivery)', 13, '4003'], ['dc', 'Dostawa: kryształ (Small Resource Delivery)', 13, '4004'], ['dd', 'Dostawa: deuter (Small Resource Delivery)', 13, '4006'],
            ['cloud', 'Mgławica (Cloud Nebula)', 13, ''], ['rescombat', 'Walka o zasoby (Resource Combat)', 13, ''], ['medalien', 'Średnie spotkanie z obcymi (Medium Alien Encounter)', 13, ''],
            ['smallalien', 'Małe spotkanie z obcymi (Small Alien Encounter)', 12, ''], ['valuable', 'Cenna dostawa (Valuable Delivery)', 11, ''],
            ['rescue', 'Ratunek (Rescue)', 10, ''], ['wreck', 'Zgubiony wrak (Lost Wreckage)', 10, ''], ['lfrescue', 'Ratunek formy życia (Lifeform Rescue & Discovery)', 9.75, ''], ['defend', 'Obrona (Defend)', 9, '']
        ],
        calcDef: function() { return { open: false, lit: 1000000, mission: 'chaos', waves: 10, pvp: false, cls: 'general', mecha: 0, high: true, bonus: '' }; },
        calcState: function() {
            let c = {}; try { c = App.Storage.get(this.CALC_KEY, {}) || {}; } catch (_) { c = {}; }
            const d = Object.assign(this.calcDef(), c), num = (v, lo, hi, dv) => { const x = parseFloat(String(v).replace(/\s/g, '').replace(',', '.')); return isFinite(x) ? Math.min(hi, Math.max(lo, x)) : dv; };
            d.lit = num(d.lit, 0, 1e15, 0); d.waves = Math.round(num(d.waves, 1, 10, 10)); d.mecha = num(d.mecha, 0, 50, 0); d.pvp = !!d.pvp; d.high = !!d.high; d.open = !!d.open;
            if (['general', 'explorer', 'collector'].indexOf(d.cls) < 0) d.cls = 'general';
            if (!this.MISSIONS.some(m => m[0] === d.mission)) d.mission = 'chaos';
            d.bonus = String(d.bonus == null ? '' : d.bonus).trim() === '' ? '' : num(d.bonus, 0, 1000, 0);
            return d;
        },
        // Budżet MSU = lit · 0,306 · (fale+50)/51 · mnożnik misji · mnożnik sektora · rzut, potem · (1 + premie).
        calcMission: function(p, bonusPct) {
            const m = this.MISSIONS.filter(x => x[0] === p.mission)[0] || this.MISSIONS[0], b = (p.cls === 'general' ? (p.mecha || 0) : 0) / 100;
            const sector = p.cls === 'general' ? (p.pvp ? 4 + 2 * b : 1.5 + 0.5 * b) : (p.pvp ? 2 : 1);
            const wave = (p.waves + 50) / 51, raw = p.lit * 0.306 * wave * m[2] * sector * (p.high ? 1 : 0.375);
            const bon = bonusPct || 0, fin = raw * (1 + bon / 100);
            return { raw: raw, bonusPct: bon, final: fin, ratio: p.lit > 0 ? fin / p.lit : 0, wave: wave, mult: m[2], sector: sector, bid: m[3] };
        },
        calcBonusAuto: function(bid) {
            const lv = this.levels(), tot = id => Object.keys(lv).reduce((a, c) => a + (lv[c].lv[id] || 0), 0);
            return 0.2 * (bid ? tot(bid) : (tot('4003') + tot('4004') + tot('4006')) / 3);
        },
        calcScanCost: function() {
            const A = this.A(), lv = this.levels(), sp = A.speed(); let h = 0; Object.keys(lv).forEach(c => { h += A.calc.lithium(lv[c].lv['45'] || 0, sp); }); return h / 2;
        },
        calcReadForm: function() {
            const root = this.el, q = k => root.querySelector('[data-cc="' + k + '"]'); if (!q('lit')) return null;
            const st = this.calcState(); st.lit = q('lit').value; st.mission = q('mission').value; st.waves = q('waves').value; st.pvp = q('sector').value === 'pvp';
            st.cls = q('cls').value; st.mecha = q('mecha').value; st.high = q('roll').value === 'high'; st.bonus = q('bonus').value;
            st.open = !!(root.querySelector('#an-calc') || {}).open;
            return st;
        },
        calcResultHtml: function(st) {
            const fm = v => Math.round(v).toLocaleString('pl-PL'), r0 = this.calcMission(st, 0);
            const auto = this.calcBonusAuto(r0.bid), bon = st.bonus === '' ? auto : st.bonus, r = this.calcMission(st, bon), scan = this.calcScanCost();
            return '<table><tr><td>Budżet surowy (bez premii)</td><td class="num" data-an-raw="' + r.raw + '">' + fm(r.raw) + ' MSU</td></tr>'
                + '<tr><td>Premie budynków</td><td class="num">+' + String(Math.round(bon * 100) / 100).replace('.', ',') + '%' + (st.bonus === '' ? ' (z poziomów)' : ' (ręcznie)') + '</td></tr>'
                + '<tr><td style="color:#dce9f6; font-weight:700">Oczekiwany łup po premiach</td><td class="num" style="color:#63e0a1; font-weight:700" data-an-final="' + r.final + '">' + fm(r.final) + ' MSU</td></tr>'
                + '<tr><td>MSU / lit</td><td class="num" data-an-ratio="' + r.ratio + '">' + (Math.round(r.ratio * 100) / 100).toLocaleString('pl-PL') + '</td></tr>'
                + '<tr><td>Koszt skanu na maksimum (30 min produkcji litu)</td><td class="num" data-an-scan="' + scan + '">' + (scan > 0 ? fm(scan) + ' lit' : '<span style="opacity:.5">brak poziomów skanera</span>') + '</td></tr></table>'
                + '<div class="am-hint" style="margin-top:4px">Czynnik fal ' + (Math.round(r.wave * 1000) / 1000).toLocaleString('pl-PL') + ' · mnożnik misji ' + String(r.mult).replace('.', ',') + ' · mnożnik sektora ' + String(Math.round(r.sector * 10000) / 10000).replace('.', ',') + ' · rzut ' + (st.high ? '100%' : '37,5%') + '.</div>';
        },
        calcSection: function() {
            const e = this._esc, st = this.calcState(), mis = this.MISSIONS;
            const sel = (k, opts, cur) => '<select data-cc="' + k + '" class="an-cc">' + opts.map(o => '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + e(o[1]) + '</option>').join('') + '</select>';
            const inp = (k, v, w) => '<input type="text" inputmode="decimal" data-cc="' + k + '" class="an-cc" value="' + e(String(v).replace('.', ',')) + '" style="width:' + w + 'px; text-align:right">';
            return '<div class="am-sec"><details id="an-calc"' + (st.open ? ' open' : '') + '><summary class="am-sec-t" style="cursor:pointer">Kalkulator misji</summary>'
                + '<table style="margin-top:6px">'
                + '<tr><td>Lit (wydany na skan)</td><td class="num">' + inp('lit', st.lit, 110) + '</td></tr>'
                + '<tr><td>Typ misji</td><td class="num">' + sel('mission', mis.map(m => [m[0], m[1] + ' ×' + String(m[2]).replace('.', ',')]), st.mission) + '</td></tr>'
                + '<tr><td>Fale (1–10)</td><td class="num">' + inp('waves', st.waves, 50) + '</td></tr>'
                + '<tr><td>Sektor</td><td class="num">' + sel('sector', [['pve', 'PvE'], ['pvp', 'PvP']], st.pvp ? 'pvp' : 'pve') + '</td></tr>'
                + '<tr><td>Klasa</td><td class="num">' + sel('cls', [['explorer', 'Odkrywca'], ['collector', 'Zbieracz'], ['general', 'Generał']], st.cls) + '</td></tr>'
                + '<tr><td>Mecha Tech 18 % (0–50, tylko Generał)</td><td class="num">' + inp('mecha', st.mecha, 50) + '</td></tr>'
                + '<tr><td>Rzut</td><td class="num">' + sel('roll', [['high', 'wysoki (100%)'], ['low', 'niski (37,5%)']], st.high ? 'high' : 'low') + '</td></tr>'
                + '<tr><td>Premie budynków % (puste = z poziomów)</td><td class="num">' + inp('bonus', st.bonus, 60) + '</td></tr></table>'
                + '<div id="an-cc-res" style="margin-top:6px">' + this.calcResultHtml(st) + '</div>'
                + '<div class="am-hint" style="margin-top:6px">Szacunek wg przewodnika społeczności (ogame-orion-guide.pages.dev), niezweryfikowany na Twoich danych. Wzór: lit × 0,306 × (fale+50)/51 × mnożnik misji × mnożnik sektora × rzut × (1 + premie). Obliczenia lokalne — nic nie jest wysyłane do gry.</div>'
                + '</details></div>';
        },
        calcUpdate: function() {
            try { const st = this.calcReadForm(); if (!st) return; App.Storage.set(this.CALC_KEY, st); const r = this.el.querySelector('#an-cc-res'); if (r) r.innerHTML = this.calcResultHtml(this.calcState()); }
            catch (err) { App.Logger.error('Anom.calcUpdate', err); }
        },
        el: null,
        A: function() { return App.Features.Amort; },
        cfg: function() { const c = (App.Storage.get(this.A().CFG_KEY, {}) || {}).anom || {}; return Object.assign({ on: false, li: 0, loot: {}, win: 30, manual: false }, c, { loot: Object.assign({}, c.loot || {}) }); },
        saveCfg: function(a) { const A = this.A(), cfg = App.Storage.get(A.CFG_KEY, {}) || {}; cfg.anom = a; App.Storage.set(A.CFG_KEY, cfg); A._stepsCache = null; },
        levels: function() {
            const fresh = App.Storage.get(this.A().FRESH_KEY, {}) || {}, ids = App.Storage.get('ogc_planet_ids', {}) || {}, out = {};
            const known = Object.keys(ids).filter(c => !/m$/.test(c));
            Object.keys(fresh).forEach(c => { const a = fresh[c] && fresh[c].anom; if (a && Object.keys(a).length && (!known.length || ids[c])) out[c] = { lv: a, ts: fresh[c].anomTs || 0, lock: fresh[c].anomLock || {} }; });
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
        // [55.066] pełne nazwy anomalii: lista zdarzeń ucina je („Cenna dos…”), a karta misji w MSA ma całą nazwę — zapamiętujemy nazwa ↔ współrzędne celu
        NAMES_KEY: 'ogc_anom_names',
        scanNames: function(doc) {
            try {
                doc = doc || document; const cards = doc.querySelectorAll('.anomalyMission'); if (!cards.length) return 0;
                const map = App.Storage.get(this.NAMES_KEY, {}) || {}; let ch = 0, now = Date.now();
                Array.prototype.forEach.call(cards, c => {
                    const n = c.querySelector('.missionNameText'), cs = c.querySelectorAll('.nodeCoords'); if (!n || !cs.length) return;
                    const nm = String(n.textContent || '').replace(/\s+/g, ' ').trim(), co = String(cs[cs.length - 1].textContent || '').replace(/\s+/g, '').replace(/^\[?/, '[').replace(/\]?$/, ']');
                    if (!nm || !/^\[\d+:\d+:\d+\]$/.test(co)) return; if (!map[co] || map[co].n !== nm) { map[co] = { n: nm, ts: now }; ch++; } else if (now - (map[co].ts || 0) > 36e5) { map[co].ts = now; ch++; } });
                if (ch) { Object.keys(map).forEach(k => { if (now - (map[k].ts || 0) > 3 * 864e5) delete map[k]; }); App.Storage.set(this.NAMES_KEY, map); }
                return ch;
            } catch (e) { App.Logger.error('Anom.scanNames', e); return 0; }
        },
        // pełna nazwa anomalii dla współrzędnych celu „[g:s:p]”; gdy nieznana → nazwa z listy zdarzeń (ucięta bez „…”)
        fullName: function(coords, fallback) {
            try { const m = App.Storage.get(this.NAMES_KEY, {}) || {}, k = String(coords || '').replace(/\s+/g, ''), r = m[k]; if (r && r.n) return r.n; } catch (_) { /* brak mapy nazw */ }
            return fallback;
        },
        // [55.070] RANKING KART SKANERA (zakładka Skaner → „Zeskanowane anomalie”, .scannerResultCard): odznaka z opłacalnością karty.
        //   Nagrody na karcie są rozbite na surowce (≈ metal / kryształ / deuter / lit / statki …) — wyceniamy je po kursie z Celów (A.val) i stawce złomu statków,
        //   lit po wartości z Ustawień. Koszt = „Koszty nagrody” w licie. Ranking: wartość nagrody ÷ koszt; najlepsza karta ma 🏆 i zieloną ramkę.
        cardInfo: function(card) {
            const A = this.A(), v = A.val(), C = App.Config.costs, li = Number(this.cfg().li) || 0, tx = el => String((el && el.textContent) || '').replace(/\s+/g, ' ').trim();
            const row = card.querySelector('.scannerResultRow:not(.header)'), cells = row ? row.children : [];
            const cost = cells[6] ? this._amount(cells[6]) : 0, dm = cells[2] ? tx(cells[2]).match(/(?:(\d+)\s*d\s*)?(\d+)\s*h\s*(\d+)\s*m/i) : null;
            const hours = dm ? (+(dm[1] || 0)) * 24 + (+dm[2]) + (+dm[3]) / 60 : 0, box = card.querySelector('.scannerResultRewardsList'), r = box ? this.parseRewards(box) : null;
            let value = 0, ships = 0;
            if (r) {
                value = ((r.m || 0) * v.m + (r.c || 0) * v.c + (r.d || 0) * v.d) / (v.m || 1) + (r.li || 0) * li;
                const rate = App.Features.Passive.expeShipRate(); Object.keys(r.ships || {}).forEach(sid => { const c = C[sid] || {}; ships += r.ships[sid] * ((c.bM || 0) * v.m + (c.bC || 0) * v.c + (c.bD || 0) * v.d) * rate / (v.m || 1); });
                value += ships;
            }
            return { cost: cost, reward: value, hours: hours, waves: cells[3] ? parseInt(tx(cells[3]), 10) || 0 : 0, name: tx(card.querySelector('.scannerResultName')), pvp: !!card.querySelector('.scannerResultTypeIcon.pvp'), li: li, extra: r ? (r.xp || 0) + (r.art || 0) : 0 };
        },
        decorate: function(doc) {
            try {
                doc = doc || document; const cards = doc.querySelectorAll('.scannerResultCard'), fmt = this.A().fmt.bind(this.A());
                const rows = Array.prototype.map.call(cards, c => ({ c: c, i: this.cardInfo(c) })).filter(r => r.i.cost > 0 && r.i.reward > 0); if (!rows.length) return 0;
                rows.forEach(r => { r.q = r.i.reward / r.i.cost; }); const order = rows.slice().sort((a, b) => b.q - a.q), n = order.length, li = Number(this.cfg().li) || 0;
                order.forEach((r, k) => {
                    const col = k < Math.ceil(n / 3) ? '#63e0a1' : (k < Math.ceil(2 * n / 3) ? '#ffd24d' : '#ff7a7a'), q = li > 0 ? r.q / li : r.q;
                    const txt = (k === 0 ? '🏆 ' : '') + '#' + (k + 1) + '/' + n + ' · ' + (li > 0 ? q.toFixed(q >= 10 ? 0 : 1).replace('.', ',') + '× zwrotu' : fmt(r.q) + ' metalu / lit');
                    const ttl = 'Wartość nagrody ≈ ' + fmt(r.i.reward) + ' (w metalu, po kursie z Celów' + (li > 0 ? '' : '; lit z nagród nie liczony — wpisz wartość 1 litu w Anomaliach') + ') ÷ koszt odbioru ' + fmt(r.i.cost) + ' lit'
                        + (r.i.hours > 0 ? ' · ≈ ' + fmt(r.i.reward / r.i.hours) + ' / h misji' : '') + (r.i.waves > 0 ? ' · fal: ' + r.i.waves : '')
                        + (li > 0 ? ' · zysk netto ≈ ' + fmt(r.i.reward - r.i.cost * li) + ' (1 lit = ' + li + ' metalu)' : '')
                        + (r.i.pvp ? ' · PvP: potrzebna flota wojenna i ryzyko strat' : '') + (r.i.extra ? ' · plus artefakty / doświadczenie (nie wyceniane)' : '') + '. Ranking tylko wśród widocznych kart.';
                    let b = r.c.querySelector(':scope > .ogc-an-badge');
                    if (!b) { b = (doc.ownerDocument || doc).createElement('div'); b.className = 'ogc-an-badge'; r.c.insertBefore(b, r.c.firstChild); if (getComputedStyle(r.c).position === 'static') r.c.style.position = 'relative'; }
                    const css = 'position:absolute; right:10px; top:8px; z-index:3; padding:1px 8px; border-radius:9px; font:700 11px/1.5 sans-serif; background:rgba(10,16,24,.9); pointer-events:auto; color:' + col + '; border:1px solid ' + col;
                    if (b.getAttribute('data-k') !== txt + '|' + col) { b.textContent = txt; b.setAttribute('data-k', txt + '|' + col); b.style.cssText = css; }
                    if (b.title !== ttl) b.title = ttl;
                    const ol = k === 0 ? '1px solid #63e0a1' : ''; if (r.c.style.outline !== ol) r.c.style.outline = ol; });
                return n;
            } catch (e) { App.Logger.error('Anom.decorate', e); return 0; }
        },
        scanLog: function(doc) {
            try { this.scanNames(doc); this.decorate(doc);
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
            const rate = App.Features.Passive.expeShipRate();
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
            return Object.assign({}, c, { fromLog: true, loot: { m: s.per.m / b('4003'), c: s.per.c / b('4004'), d: s.per.d / b('4006'), s: s.per.s / b('4001'), li: s.per.li / b('4002'), art: Number((c.loot || {}).art) || 0, conv: Number((c.loot || {}).conv) || 0 } });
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
                const SEL = '.orionTabContent, .anomalyMission, .scannerResultCard, .orionCollectRewards, .rewardsCell, #scannerResultHolder';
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
            el.addEventListener('input', (e) => { if (e.target.classList && e.target.classList.contains('an-cc')) this.calcUpdate(); });
            el.addEventListener('change', (e) => { if (e.target.classList && e.target.classList.contains('an-cc')) this.calcUpdate(); });
            el.addEventListener('toggle', (e) => { if (e.target && e.target.id === 'an-calc') this.calcUpdate(); }, true);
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
                    h += '<div style="overflow:auto"><table><tr><th>Planeta</th>' + this.IDS.map(id => '<th class="num" title="' + e(this.name(id)) + ' — ' + e(this.INFO[id]) + '" style="white-space:normal;min-width:70px;max-width:110px;font-size:10px;line-height:1.2">' + e(this.name(id)) + '</th>').join('') + '<th class="num">Lit / dobę</th></tr>';
                    pls.forEach(c => { const a = lv[c].lv, lk = lv[c].lock || {}, li = A.calc.lithium(a['45'] || 0, sp) * 24; liTot += li;
                        this.IDS.forEach(id => { tot[id] += a[id] || 0; });
                        h += '<tr><td>' + link(c, '45', e(c)) + '</td>' + this.IDS.map(id => '<td class="num">' + (lk[id] ? '<span style="opacity:.55" title="Zablokowany — odblokuje misja anomalii poziomu ' + lk[id] + '+">🔒' + lk[id] + '</span>' : a[id] != null ? a[id] : '<span style="opacity:.4">?</span>') + '</td>').join('') + '<td class="num" style="color:#dce9f6">' + A.fmt(li) + '</td></tr>'; });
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
                   + '<tr><td>— deuter</td><td class="num">' + inp('d', eff.d, '0', auto) + '</td></tr><tr><td>— lit</td><td class="num">' + inp('lil', eff.li, '0', auto) + '</td></tr><tr><td>— statki (wartość w metalu)</td><td class="num">' + inp('s', eff.s, '0', auto) + '</td></tr>'
                   + '<tr><td title="Ile metalu jest dla Ciebie warte to, co dają artefakty i doświadczenie FŻ z misji, na dobę. Napędza Centrum Analiz Anomalii (+0,2% na poziom).">Artefakty i doświadczenie / dobę (w metalu, ręcznie)</td><td class="num">' + inp('art', lo.art, '0 = nie liczę') + '</td></tr>'
                   + '<tr><td title="Ile metalu (po kursie) wydajesz na przekształcanie surowców w lit na dobę. Napędza Katalizator Konwersji (−0,05% kosztu na poziom).">Wydatek na przekształcanie w lit / dobę (w metalu, ręcznie)</td><td class="num">' + inp('conv', lo.conv, '0 = nie liczę') + '</td></tr></table>'
                   + '<div class="am-hint" style="margin-top:6px">Lit nie ma kursu w Handlu — wpisz, ile metalu jest dla Ciebie wart 1 lit (0 = skaner i lit nie wchodzą do zwrotu). Łup: na dobę z całego konta, z premiami budynków, które już masz.</div></div>';
                // ── zwrot
                const R = this.rank(), list = R.list; A._goalItems = [];
                h += '<div class="am-sec"><div class="am-sec-t">Zwrot kolejnych poziomów</div>';
                if (!list.length) h += '<div class="am-hint">Brak kroków do policzenia — potrzebne są poziomy budynków (wyżej) i wartość litu albo łup z anomalii.</div>';
                else h += '<table><tr><th>Budynek</th><th>Planeta</th><th class="num">Poziom</th><th class="num">Koszt</th><th class="num">+ / dobę</th><th class="num">Zwrot</th></tr>'
                    + list.map(x => '<tr><td style="color:#dce9f6">' + e(this.name(x.id)) + A._goalBtn(x) + '</td><td>' + link(x.p, x.id, e(x.p)) + '</td><td class="num">' + x.from + '→' + (x.from + 1) + '</td><td class="num">' + A.fmt(x.costV) + '</td><td class="num">+' + A.fmt(x.gainH * 24) + '</td><td class="num" style="color:' + A.dayColor(x.days) + '; font-weight:700">' + A.fmtDays(x.days) + '</td></tr>').join('') + '</table>'
                    + '<div class="am-hint" style="margin-top:6px">Koszt po kursie Handlu; koszt poziomu = baza × 1,5^(poziom−1). Premie budynków są na całe imperium, więc opłaca się podnosić poziom na planecie z najniższym poziomem (najtańszy krok). Centrum Analiz Anomalii i Katalizator Konwersji pojawią się w rankingu dopiero po wpisaniu ich wartości w Ustawieniach.</div>';
                if (list.length) { const ok = list.filter(x => isFinite(x.days) && x.days > 0); if (ok.length) { const b = ok.reduce((m, x) => (x.days < m.days ? x : m), ok[0]); h += '<div class="am-hint" style="margin-top:4px; color:#63e0a1">Najszybszy zwrot: <b>' + e(this.name(b.id)) + '</b> na ' + e(b.p) + ' (' + b.from + '→' + (b.from + 1) + ') — ' + A.fmtDays(b.days) + '.</div>'; } }
                h += '</div>';
                h += this.calcSection();
                body.innerHTML = h;
            } catch (err) { App.Logger.error('Anom.render', err); body.innerHTML = '<div class="am-warn">Błąd: ' + e(err && err.message) + '</div>'; }
        }
    };
