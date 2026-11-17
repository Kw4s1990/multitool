    // ============================================================
    // [v54.893] FLOTA PLUS (Tryb Pro, etap 2 — własne wykonanie w stylu MT, bez kodu OGLight):
    //   pasek nad listą statków na stronie Floty: „📦 Zabierz wszystko” — ile małych / dużych transporterów / Pionierów
    //   potrzeba na wszystkie surowce planety (po odjęciu limitów), klik = wpisanie statków, a w kroku 2 wpisanie ładunku.
    //   ⚙ Limity: ile metalu / kryształu / deuteru i ile transporterów zostaje na planecie; domyślny transporter.
    //   Skrypt NICZEGO nie wysyła — „Dalej” i „Wyślij” klikasz sam (jedno kliknięcie = jedna akcja).
    // ============================================================
    App.FleetPlus = {
        CFG_KEY: 'ogc_fp_cfg', SHIPS: ['202', '203', '219'],
        cfg: function() { const c = App.Storage.get(this.CFG_KEY, null) || {}, n = v => Math.max(0, parseInt(v, 10) || 0);
            return { ship: this.SHIPS.indexOf(String(c.ship)) >= 0 ? String(c.ship) : '203', keep: { m: n((c.keep || {}).m), c: n((c.keep || {}).c), d: n((c.keep || {}).d) }, keepShips: { 202: n((c.keepShips || {})[202]), 203: n((c.keepShips || {})[203]), 219: n((c.keepShips || {})[219]) } }; },
        save: function(c) { App.Storage.set(this.CFG_KEY, c); },
        on: function() { return /component=fleetdispatch/i.test(location.href) && !!document.querySelector('li[data-technology="203"], li[data-technology="202"]'); },
        _raw: function(id) { const e = document.getElementById(id); return e ? (parseInt(e.getAttribute('data-raw'), 10) || 0) : 0; },
        _avail: function(id) { const a = document.querySelector('li[data-technology="' + id + '"] .amount[data-value]'); return a ? (parseInt(a.getAttribute('data-value'), 10) || 0) : 0; },
        // Ładowność 1 szt.: z danych strony (shipsOnPlanet[].cargoCapacity), inaczej z pojemności DT z Opcji (MT = DT/5, Pionier = DT·2/5 — te same mnożniki technologii).
        caps: function() {
            const out = {}; try { const sc = Array.prototype.find.call(document.querySelectorAll('script:not([src])'), s => /var\s+shipsOnPlanet\s*=/.test(s.textContent));
                const m = sc && sc.textContent.match(/var\s+shipsOnPlanet\s*=\s*(\[[\s\S]*?\])\s*;/); if (m) JSON.parse(m[1]).forEach(s => { if (s && s.cargoCapacity > 0) out[String(s.id)] = +s.cargoCapacity; }); } catch (_) { /* zapas niżej */ }
            const dt = parseInt(String(localStorage.getItem('ogc_dt_cap') || '').replace(/\D/g, ''), 10) || 25000;
            if (!out['203']) out['203'] = dt; if (!out['202']) out['202'] = Math.round(out['203'] / 5); if (!out['219']) out['219'] = Math.round(out['203'] * 2 / 5);
            return out;
        },
        // Ile do zabrania i ile statków każdego typu.
        plan: function() {
            const c = this.cfg(), r = { m: Math.max(0, this._raw('resources_metal') - c.keep.m), c: Math.max(0, this._raw('resources_crystal') - c.keep.c), d: Math.max(0, this._raw('resources_deuterium') - c.keep.d) };
            const tot = r.m + r.c + r.d, caps = this.caps(), ships = {};
            this.SHIPS.forEach(id => { const need = caps[id] > 0 ? Math.ceil(tot / caps[id]) : 0, have = Math.max(0, this._avail(id) - (c.keepShips[id] || 0)); ships[id] = { need: need, have: have, cap: caps[id] }; });
            return { res: r, tot: tot, ships: ships, cfg: c };
        },
        _nm: function(id) { return ({ 202: 'MT', 203: 'DT', 219: 'Pionier' })[id]; },
        render: function() {
            try {
                if (!this.on()) return; const list = document.querySelector('li[data-technology="203"], li[data-technology="202"]'), ul = list && list.closest('ul, #technologies, .technologies') || (list && list.parentNode);
                let el = document.getElementById('ogc-fp'); if (!el) { el = document.createElement('div'); el.id = 'ogc-fp'; el.addEventListener('click', e => this._click(e)); el.addEventListener('change', e => this._change(e)); }
                const host = document.getElementById('fleet1') || (ul && ul.parentNode); if (!host) return; if (el.parentNode !== host) host.insertBefore(el, host.firstChild);
                const P = this.plan(), f = v => App.UI && App.UI.formatNumber ? App.UI.formatNumber(v) : v.toLocaleString('pl-PL');
                const order = [P.cfg.ship].concat(this.SHIPS.filter(x => x !== P.cfg.ship));
                const btn = id => { const s = P.ships[id], ok = s.need > 0 && s.have > 0, short = s.have < s.need;
                    return '<span class="ogc-fp-b' + (id === P.cfg.ship ? ' def' : '') + (ok ? '' : ' off') + '" data-fp="all:' + id + '" title="' + (ok ? 'Wpisz ' + Math.min(s.need, s.have) + ' × ' + this._nm(id) + ' (ładowność ' + f(s.cap) + ' / szt.)' + (short ? ' — za mało statków, zabierze ' + f(Math.min(s.need, s.have) * s.cap) : '') : s.need ? 'Brak statków tego typu (po limicie)' : 'Nic do zabrania') + '">'
                        + this._nm(id) + ' <b>' + f(Math.min(s.need, s.have)) + '</b>' + (short && s.need ? '<i>/' + f(s.need) + '</i>' : '') + '</span>'; };
                el.innerHTML = '<style>#ogc-fp{margin:6px 0;padding:6px 8px;border:1px solid #1c3450;border-radius:8px;background:#0d1520;color:#cbdcf0;font:12px Arial,sans-serif}#ogc-fp .r{display:flex;align-items:center;gap:6px;flex-wrap:wrap}'
                    + '#ogc-fp .ogc-fp-b{cursor:pointer;padding:2px 8px;border-radius:6px;border:1px solid rgba(70,210,235,.35);background:#13233a;color:#8fe9f3}#ogc-fp .ogc-fp-b.def{border-color:#63e0a1;color:#63e0a1}#ogc-fp .ogc-fp-b.off{opacity:.45;cursor:default}#ogc-fp .ogc-fp-b i{font-style:normal;color:#ff6b6b}'
                    + '#ogc-fp .g{margin-left:auto;cursor:pointer;color:' + (this._cfgOpen ? '#f2c14e' : '#8298af') + '}#ogc-fp .s{color:#5d7188;font-size:11px}#ogc-fp input{width:80px;background:#13233a;border:1px solid rgba(70,210,235,.35);color:#dce9f6;border-radius:4px;padding:1px 4px;text-align:right}#ogc-fp select{background:#13233a;color:#dce9f6;border:1px solid rgba(70,210,235,.35);border-radius:4px}'
                    + '#ogc-fp .cf{display:grid;grid-template-columns:auto auto auto auto;gap:4px 10px;margin-top:6px;padding-top:6px;border-top:1px solid #1c3450;align-items:center;font-size:11px}</style>'
                    + '<div class="r"><b style="color:#63e0a1">📦 Zabierz wszystko</b>' + order.map(btn).join('') + '<span class="s">' + f(P.tot) + ' surowców' + (P.cfg.keep.m || P.cfg.keep.c || P.cfg.keep.d ? ' (po limitach)' : '') + '</span>' + (App.Collect && App.Collect.cfg().target && String(App.Collect.cfg().target.id) !== App.Collect._meta('ogame-planet-id') ? '<span class="ogc-fp-b" data-fp="collect" style="border-color:#f2c14e;color:#f2c14e" title="Cel zbiórki, misja Transport, statki i ładunek — Wyślij klikasz sam">🎯 Zbiórka → ' + App.Collect.label(App.Collect.cfg().target) + '</span>' : '') + '<span class="g" data-fp="cfg" title="Limity i domyślny transporter">⚙</span></div>'
                    + (this._msg ? '<div class="s" style="margin-top:4px;color:#f2c14e">' + this._msg + '</div>' : '')
                    + (this._cfgOpen ? '<div class="cf"><span>Zostaw metal</span><input data-fk="keep.m" value="' + (P.cfg.keep.m || '') + '" placeholder="0"><span>Zostaw MT</span><input data-fk="keepShips.202" value="' + (P.cfg.keepShips[202] || '') + '" placeholder="0">'
                        + '<span>Zostaw kryształ</span><input data-fk="keep.c" value="' + (P.cfg.keep.c || '') + '" placeholder="0"><span>Zostaw DT</span><input data-fk="keepShips.203" value="' + (P.cfg.keepShips[203] || '') + '" placeholder="0">'
                        + '<span>Zostaw deuter</span><input data-fk="keep.d" value="' + (P.cfg.keep.d || '') + '" placeholder="0"><span>Zostaw Pionierów</span><input data-fk="keepShips.219" value="' + (P.cfg.keepShips[219] || '') + '" placeholder="0">'
                        + '<span>Domyślny transporter</span><select data-fk="ship">' + this.SHIPS.map(id => '<option value="' + id + '"' + (id === P.cfg.ship ? ' selected' : '') + '>' + this._nm(id) + '</option>').join('') + '</select></div>' : '');
            } catch (e) { App.Logger.error('FleetPlus.render', e); }
        },
        _change: function(e) {
            const k = e.target.getAttribute && e.target.getAttribute('data-fk'); if (!k) return; const c = this.cfg(), v = e.target.value;
            if (k === 'ship') c.ship = v; else { const [a, b] = k.split('.'); c[a][b] = Math.max(0, parseInt(String(v).replace(/\D/g, ''), 10) || 0); }
            this.save(c); this.render();
        },
        _set: function(el, v) { if (App.GoalPlus && App.GoalPlus._setVal) return App.GoalPlus._setVal(el, v); el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return true; },
        _click: function(e) {
            const b = e.target.closest && e.target.closest('[data-fp]'); if (!b) return; e.preventDefault(); e.stopPropagation(); const v = b.getAttribute('data-fp');
            if (v === 'cfg') { this._cfgOpen = !this._cfgOpen; this.render(); return; }
            if (v === 'collect') { if (App.Collect) App.Collect.start(); return; }
            if (/^all:/.test(v)) { const id = v.slice(4), P = this.plan(), s = P.ships[id], n = Math.min(s.need, s.have); if (!(n > 0)) return;
                const inp = document.querySelector('li[data-technology="' + id + '"] input'); if (!inp) return; this._set(inp, n);
                this._pending = { m: P.res.m, c: P.res.c, d: P.res.d, ts: Date.now() };
                this._msg = '✔ Wpisano ' + n + ' × ' + this._nm(id) + (s.have < s.need ? ' (za mało na wszystko)' : '') + '. Kliknij „Dalej” — ładunek wpiszę w kroku 2; „Wyślij” klikasz sam.'; this.render(); this._watchCargo(); }
        },
        // Krok 2: gdy pola ładunku są widoczne — wpisz zaplanowane ilości (gra sama przytnie do ładowności i paliwa).
        _watchCargo: function() {
            clearInterval(this._iv); const t0 = Date.now();
            this._iv = setInterval(() => { const p = this._pending; if (!p || Date.now() - t0 > 120000) { clearInterval(this._iv); return; }
                const mt = document.querySelector('#metal, input[name="metal"]'); if (!mt || mt.offsetParent === null) return;
                this._set(mt, p.m); this._set(document.querySelector('#crystal, input[name="crystal"]'), p.c); this._set(document.querySelector('#deuterium, input[name="deuterium"]'), p.d);
                this._pending = null; clearInterval(this._iv); }, 400);
        },
        setup: function() {
            try { if (!/component=fleetdispatch/i.test(location.href)) return; this.render(); let n = 0; const iv = setInterval(() => { if (document.getElementById('ogc-fp') || ++n > 20) clearInterval(iv); else this.render(); }, 500); }
            catch (e) { App.Logger.error('FleetPlus.setup', e); }
        }
    };
