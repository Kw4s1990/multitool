    // ============================================================
    // [v54.932] PANEL MT NA STRONIE FLOTY (krok 1): „Potrzebne statki” i „Zostaw na planecie”.
    //   • Potrzebne statki — ile DT / MT / Pionierów / Recyklerów zabierze surowce tej planety (po limicie); klik ustawia ten statek.
    //   • Zostaw na planecie — osobno dla każdej planety i księżyca: ile statków każdego typu i ile metalu / kryształu / deuteru
    //     ma zawsze zostać. Uwzględniają to skróty (A, R, 2–9, Q, S/L/F, P), 📦 Zbierz i 🔗 Księżyc.
    // ============================================================
    App.FleetBox = {
        OPEN_KEY: 'ogc_fleetbox_keep_open',
        SHIP_N: { 202: 'MT', 203: 'DT', 204: 'LM', 205: 'CM', 206: 'Krąż.', 207: 'OW', 215: 'Panc.', 211: 'Bomb.', 213: 'Niszcz.', 214: 'GŚ', 218: 'Rozpr.', 219: 'Pionier', 208: 'Kolon.', 209: 'Recykl.', 210: 'Sonda' },
        _k: function(v) { v = +v || 0; return v >= 1e6 ? (v / 1e6).toFixed(2).replace('.', ',') + ' mln' : v >= 1e3 ? Math.round(v / 1e3) + ' tys.' : String(Math.round(v)); },
        css: '#ogc-fleetbox{margin:6px 0 8px;padding:7px 9px;background:#0d1520;border:1px solid #1c3450;border-radius:8px;font:12px Arial,sans-serif;color:#cbdcf0}'
            + '#ogc-fleetbox .t{font-size:10px;text-transform:uppercase;letter-spacing:.6px;color:#8298af;margin:0 0 4px;display:flex;gap:6px;align-items:center}#ogc-fleetbox .t .tg{margin-left:auto;cursor:pointer;color:#5b9dff;text-transform:none;letter-spacing:0}'
            + '#ogc-fleetbox .r{display:flex;flex-wrap:wrap;gap:5px;align-items:center}#ogc-fleetbox .ch{padding:3px 8px;border:1px solid #1c3450;border-radius:6px;background:#111c2a;cursor:pointer;white-space:nowrap}#ogc-fleetbox .ch b{color:#fff}#ogc-fleetbox .ch:hover{background:#13233a;color:#8fe9f3}#ogc-fleetbox .ch.off{opacity:.45;cursor:default}'
            + '#ogc-fleetbox .sub{font-size:10px;color:#5d7188;margin-top:3px}#ogc-fleetbox .kp{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:4px 8px;margin-top:4px}#ogc-fleetbox .kp label{display:flex;align-items:center;justify-content:space-between;gap:4px;font-size:11px;color:#8298af}'
            + '#ogc-fleetbox .kp input{width:58px;background:#0b1118;color:#cbdcf0;border:1px solid #1c3450;border-radius:4px;font-size:11px;padding:1px 3px;text-align:right}#ogc-fleetbox .kp input.set{border-color:#6a5420;color:#f2c14e}#ogc-fleetbox .sec{margin-top:7px;padding-top:6px;border-top:1px solid #15243a}',
        html: function() {
            const K = App.Keys, G = App.GoalPlus; if (!K || !G) return '';
            const R = K.resOnPlanet(), tot = R[0] + R[1] + R[2], S = K.ships(), kp = K.keep(), open = App.Storage.getRaw(this.OPEN_KEY, 'false') === 'true';
            const need = G.SHIPS.filter(x => x[0] !== '210').map(x => { const cap = G.shipCap(x[0]), n = cap > 0 ? Math.ceil(tot / cap) : 0, have = S[x[0]] ? S[x[0]].avail : 0;
                return '<span class="ch' + (cap > 0 && have > 0 ? '' : ' off') + '"' + (cap > 0 && have > 0 ? ' data-fb="need:' + x[0] + '"' : '') + ' title="' + x[2] + ': ' + n + ' potrzeba, ' + have + ' dostępnych' + (cap > 0 ? '' : ' (ładowność nieznana)') + '">' + x[1] + ' <b>' + (cap > 0 ? n.toLocaleString('pl-PL') : '—') + '</b></span>'; }).join('');
            const nk = Object.keys(kp.ships || {}).filter(i => kp.ships[i] > 0).length + (kp.res || []).filter(v => v > 0).length;
            let h = '<div class="t">Potrzebne statki</div><div class="r">' + need + '</div><div class="sub">na ' + this._k(tot) + ' surowców planety' + (nk ? ' (po limicie)' : '') + ' · klik ustawia statek</div>';
            h += '<div class="sec"><div class="t">Zostaw na tej planecie' + (nk ? ' · ' + nk : '') + '<span class="tg" data-fb="toggle">' + (open ? '▾ zwiń' : '▸ ustaw') + '</span></div>';
            if (open) {
                const ids = Object.keys(S).filter(id => this.SHIP_N[id]);
                h += '<div class="kp">' + ids.map(id => { const v = +((kp.ships || {})[id]) || 0; return '<label>' + this.SHIP_N[id] + '<input type="number" min="0" data-fbk="s:' + id + '" value="' + (v || '') + '" placeholder="0"' + (v ? ' class="set"' : '') + '></label>'; }).join('')
                    + ['Metal', 'Kryształ', 'Deuter'].map((n, i) => { const v = +((kp.res || [])[i]) || 0; return '<label>' + n + '<input type="number" min="0" step="100000" data-fbk="r:' + i + '" value="' + (v || '') + '" placeholder="0"' + (v ? ' class="set"' : '') + '></label>'; }).join('') + '</div>';
            } else if (nk) {
                h += '<div class="sub">' + Object.keys(kp.ships || {}).filter(i => kp.ships[i] > 0).map(i => (this.SHIP_N[i] || i) + ' ' + kp.ships[i]).concat((kp.res || []).map((v, i) => v > 0 ? ['M', 'K', 'D'][i] + ' ' + this._k(v) : '').filter(Boolean)).join(' · ') + '</div>';
            }
            return h + '</div>';
        },
        render: function() {
            if (!/component=fleetdispatch/i.test(location.href) || !App.Keys) return;
            if (!(App.PlanetList && App.PlanetList.on())) { const old = document.getElementById('ogc-fleetbox'); if (old) old.remove(); return; }   // [v54.937] tryb MT wyłączony
            const f1 = document.getElementById('fleet1'); if (!f1) return;
            let el = document.getElementById('ogc-fleetbox');
            if (!el) {
                if (!document.getElementById('ogc-fleetbox-css')) { const st = document.createElement('style'); st.id = 'ogc-fleetbox-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); }
                el = document.createElement('div'); el.id = 'ogc-fleetbox';
                const tech = f1.querySelector('#technologies') || f1.firstElementChild; if (tech && tech.parentNode) tech.parentNode.insertBefore(el, tech); else f1.insertBefore(el, f1.firstChild);
                el.addEventListener('click', e => this.onClick(e)); el.addEventListener('change', e => this.onChange(e));
            }
            if (el.contains(document.activeElement)) return;   // nie przerywaj wpisywania
            const h = this.html(); if (el._h !== h) { el.innerHTML = h; el._h = h; }
        },
        onClick: function(e) {
            const b = e.target.closest && e.target.closest('[data-fb]'); if (!b) return; e.preventDefault();
            const a = b.getAttribute('data-fb');
            if (a === 'toggle') { App.Storage.setRaw(this.OPEN_KEY, App.Storage.getRaw(this.OPEN_KEY, 'false') === 'true' ? 'false' : 'true'); }
            else if (a.indexOf('need:') === 0) { const id = a.slice(5), K = App.Keys, S = K.ships(), R = K.resOnPlanet(), cap = App.GoalPlus.shipCap(id); if (S[id] && cap > 0) K._set(S[id].input, Math.min(S[id].avail, Math.ceil((R[0] + R[1] + R[2]) / cap))); }
            const el = document.getElementById('ogc-fleetbox'); if (el) el._h = null; this.render();
        },
        onChange: function(e) {
            const t = e.target, k = t && t.getAttribute && t.getAttribute('data-fbk'); if (!k) return;
            const K = App.Keys, cp = K._cpNow(), cur = K.keep(cp), nk = { ships: Object.assign({}, cur.ships || {}), res: (cur.res || [0, 0, 0]).slice() }, v = Math.max(0, parseInt(String(t.value).replace(/\D/g, ''), 10) || 0);
            if (k[0] === 's') { if (v) nk.ships[k.slice(2)] = v; else delete nk.ships[k.slice(2)]; } else nk.res[+k.slice(2)] = v;
            K.setKeep(cp, nk); t.classList.toggle('set', v > 0);
        },
        setup: function() { try { setInterval(() => { try { this.render(); } catch (e) { App.Logger.error('FleetBox.render', e); } }, 1000); } catch (e) { App.Logger.error('FleetBox.setup', e); } }
    };
    try { App.FleetBox.setup(); } catch (eFb) { /* ignore */ }

