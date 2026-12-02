// ============================================================
// [55.179] TAGI PLANET W GALAKTYCE (jak w OGLight): lewy klik w kółko przy nazwie planety / w rogu księżyca → paleta 12 kolorów; kolor barwi kafelek.
//   Zapis u nas (ogc_gal_tags = { '[g:s:p]': { c: idKoloru, t: czas, n: gracz }, '[g:s:p]m': … }) + synchronizacja. Przypięci gracze: ogc_gal_pins = { nick: { t } }.
//   Belka nad planetami: przycisk „Tagi” (zamiast mapy) otwiera historię: filtr koloru i zakresu galaktyk / układów, lista, przypięci gracze.
// ============================================================
App.GalTags = {
    KEY: 'ogc_gal_tags', PIN_KEY: 'ogc_gal_pins', PIN_SVG: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4h6l-1 6 3 3v2H7v-2l3-3z"/><path d="M12 15v6"/></svg>',
    COLORS: [['red', '#e8474c'], ['orange', '#f07a3a'], ['amber', '#f2b84a'], ['lime', '#8fd14a'], ['green', '#2fbf6a'], ['cyan', '#3fb8e8'], ['blue', '#4a6ff0'], ['violet', '#9a5ae8'], ['rose', '#e8508a'], ['pink', '#f59ad2'], ['brown', '#a0704c'], ['steel', '#6d93b3']],
    // [55.188] ikony przypiętego gracza jak w OGLight (pinezka / serce / błyskawica / ostrzeżenie / czaszka / książka / gwiazda / paliwo / euro): zapis ogc_gal_pins[nick] = { t, f }
    FLAGS: [['pin', '#f2c14e', 'Pinezka', '<path d="M9 4h6l-1 6 3 3v2H7v-2l3-3z"/><path d="M12 15v6"/>'], ['heart', '#e8508a', 'Serce (przyjaciel)', '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'], ['bolt', '#f2b84a', 'Błyskawica', '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>'], ['warn', '#f07a3a', 'Uwaga', '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.01"/>'], ['skull', '#cfd8e3', 'Czaszka (wróg)', '<path d="M12 3a7 7 0 0 0-7 7c0 2.4 1.2 4 3 5v3h8v-3c1.8-1 3-2.6 3-5a7 7 0 0 0-7-7z"/><path d="M9.5 11h.01M14.5 11h.01M11 16v2M13 16v2"/>'], ['book', '#3fb8e8', 'Książka (notatka)', '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>'], ['star', '#f2c14e', 'Gwiazdka', '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'], ['fuel', '#8fd14a', 'Paliwo (rozkładany)', '<path d="M5 20V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v15M4 20h12M7 8h6M15 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V9l-2-2"/>'], ['euro', '#2fbf6a', 'Euro (farma)', '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5a4.5 4.5 0 1 0 0 7M7 11h6M7 13.5h6"/>']],
    flag: function(id) { return this.FLAGS.find(x => x[0] === id) || this.FLAGS[0]; },
    flagSvg: function(id) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + this.flag(id)[3] + '</svg>'; },
    // wygląd przycisku: pinezka szara (nieprzypięty) albo wybrana ikona w jej kolorze
    _pinLook: function(pn, rec) {
        const f = rec ? this.flag(rec.f || 'pin') : null, id = f ? f[0] : '';
        if (pn.getAttribute('data-f') !== id) { pn.setAttribute('data-f', id); pn.innerHTML = f ? this.flagSvg(id) : this.PIN_SVG; pn.title = f ? f[2] + ' — kliknij, by zmienić lub odpiąć' : 'Przypnij gracza (wybierz ikonę)'; }
        pn.classList.toggle('on', !!f); pn.classList.toggle('fl', !!f && id !== 'pin'); if (f) pn.style.setProperty('--fc', f[1]); else pn.style.removeProperty('--fc');
        return f ? f[1] : '';
    },
    all: function() { return App.Storage.get(this.KEY, null) || {}; },
    pins: function() { return App.Storage.get(this.PIN_KEY, null) || {}; },
    hex: function(id) { const c = this.COLORS.find(x => x[0] === id); return c ? c[1] : ''; },
    _e: function(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); },
    setTag: function(key, id, name) {
        const o = this.all(); if (!id || (o[key] && o[key].c === id)) delete o[key]; else o[key] = { c: id, t: Date.now(), n: name || (o[key] && o[key].n) || '' };
        App.Storage.set(this.KEY, o); this.decorate();
    },
    togglePin: function(name) { const o = this.pins(); if (o[name]) delete o[name]; else o[name] = { t: Date.now() }; App.Storage.set(this.PIN_KEY, o); this.decorate(); },
    setPin: function(name, f) { const o = this.pins(); if (!f) delete o[name]; else o[name] = { t: (o[name] && o[name].t) || Date.now(), f: f }; App.Storage.set(this.PIN_KEY, o); this.decorate(); },
    flagPal: function(btn) {
        this.closePalette(); const name = btn.getAttribute('data-n'), cur = (this.pins()[name] || {}).f || (this.pins()[name] ? 'pin' : ''), r = btn.getBoundingClientRect();
        const p = document.createElement('div'); p.id = 'ogc-tagpal'; p.className = 'fp';
        p.innerHTML = this.FLAGS.map(c => '<button type="button" data-f="' + c[0] + '" class="fi' + (cur === c[0] ? ' cur' : '') + '" style="--c:' + c[1] + '" title="' + c[2] + '">' + this.flagSvg(c[0]) + '</button>').join('') + (cur ? '<button type="button" class="clr" data-f="" title="Odepnij gracza">×</button>' : '');
        document.body.appendChild(p); const w = p.offsetWidth; p.style.left = Math.max(6, Math.min(window.innerWidth - w - 6, r.left - 20)) + 'px'; p.style.top = (r.bottom + 6) + 'px';
        p.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; this.setPin(name, b.getAttribute('data-f')); this.closePalette(); });
        setTimeout(() => { this._off = ev => { if (!ev.target.closest || !ev.target.closest('#ogc-tagpal')) this.closePalette(); }; document.addEventListener('mousedown', this._off, true); document.addEventListener('keydown', this._ek = ev => { if (ev.key === 'Escape') this.closePalette(); }, true); }, 0);
    },
    _sys: function() { const g = document.getElementById('galaxy_input'), s = document.getElementById('system_input'); return g && s ? { g: parseInt(g.value, 10) || 0, s: parseInt(s.value, 10) || 0 } : null; },
    _pname: function(cell) { const sp = cell && cell.querySelector('.playerName'); if (!sp) return ''; const c = sp.cloneNode(true); c.querySelectorAll('.htmlTooltip, .status_abbr_vacation').forEach(n => n.remove()); return (c.textContent || '').replace(/\s+/g, ' ').trim(); },
    css: '#galaxyContent .ogl_tagPicker{display:none!important}'
        + '.ogc-tag{all:unset;box-sizing:border-box;cursor:pointer;width:16px;height:16px;border-radius:50%;border:2px solid #4a5a6c;background:repeating-linear-gradient(135deg,#2a3340 0 3px,#3a4656 3px 6px);flex:none;margin-left:auto;margin-right:6px;transition:transform .12s}'
        + '.ogc-tag:hover{transform:scale(1.25);border-color:#9fc4e8}.ogc-tag.on{border-color:var(--c);background:repeating-linear-gradient(135deg,var(--c) 0 3px,color-mix(in srgb,var(--c) 70%,#000) 3px 6px);box-shadow:0 0 6px var(--c)}'
        + '.ogc-tag.m{position:absolute;right:2px;bottom:2px;width:11px;height:11px;margin:0;opacity:.0}.cellMoon:hover .ogc-tag.m,.ogc-tag.m.on{opacity:1}.cellMoon{position:relative}'
        + '.ogc-tint{box-shadow:inset 0 0 0 1px var(--c),inset 0 0 16px -4px var(--c)!important;background:linear-gradient(90deg,color-mix(in srgb,var(--c) 38%,transparent),color-mix(in srgb,var(--c) 6%,transparent))!important}'
        + '.cellPlanetName{display:flex;align-items:center}'
        + '.ogc-ptint{box-shadow:inset 0 -2px 0 var(--pc)!important}.ogc-ptint .playerName{text-shadow:0 0 6px var(--pc)}'
        + '.ogc-pin{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;margin-left:4px;color:#6f8399;flex:none}.ogc-pin svg{width:14px;height:14px;display:block}.ogc-pin:hover{color:#cfe0f0}.ogc-pin.on{color:#f2c14e}.ogc-pin.on:not(.fl) svg{fill:currentColor}.ogc-pin.fl{color:var(--fc)}.ogc-pinned{box-shadow:inset 3px 0 0 var(--pbar,#f2c14e)}'
        + '#ogc-tagpal.fp button.fi{width:26px;height:26px;border-radius:6px;background:#1a2330;border:1px solid #243246;color:var(--c);display:inline-flex;align-items:center;justify-content:center}#ogc-tagpal.fp button.fi svg{width:16px;height:16px}#ogc-tagpal.fp button.fi:hover,#ogc-tagpal.fp button.fi.cur{border-color:#fff}#ogc-tagpal.fp button.clr{width:26px;height:26px;border-radius:6px;line-height:22px;font-size:15px}#ogc-tagpal.fp{flex-wrap:wrap;max-width:min(300px,calc(100vw - 12px))}'
        + '#ogc-tagpal{position:fixed;z-index:2147483000;display:flex;gap:6px;padding:8px 10px;background:#10161f;border:1px solid #2a3c4f;border-radius:8px;box-shadow:0 6px 24px rgba(0,0,0,.6)}'
        + '#ogc-tagpal button{all:unset;cursor:pointer;width:18px;height:18px;border-radius:50%;border:2px solid transparent;background:repeating-linear-gradient(135deg,var(--c) 0 3px,color-mix(in srgb,var(--c) 70%,#000) 3px 6px)}#ogc-tagpal button:hover,#ogc-tagpal button.cur{border-color:#fff}#ogc-tagpal button.clr{background:#3a4656;color:#cfe0f0;font:12px/14px Arial,sans-serif;text-align:center;border-color:#4a5a6c}'
        + '#ogc-tags-dlg{position:fixed;inset:0;z-index:2147483000;background:rgba(2,6,14,.62);display:flex;align-items:center;justify-content:center;font-family:Arial,sans-serif}'
        + '#ogc-tags-dlg .tb{width:min(620px,calc(100vw - 16px));max-height:calc(100vh - 30px);display:flex;flex-direction:column;background:linear-gradient(#10161f,#0b1018);border:1px solid #2a3c4f;border-radius:10px;color:#dce9f6;overflow:hidden;box-shadow:0 8px 40px rgba(0,0,0,.7)}'
        + '#ogc-tags-dlg .th{padding:12px 16px 8px;text-align:center;font-size:16px;color:#7fa6cf;position:relative}#ogc-tags-dlg .th button.x{position:absolute;right:10px;top:8px;background:none;border:0;color:#8fa3b8;font-size:18px;cursor:pointer}'
        + '#ogc-tags-dlg .tt{display:flex;gap:6px;justify-content:center;padding:0 12px 8px}#ogc-tags-dlg .tt button,#ogc-tags-dlg .otf button.go{cursor:pointer;font:12px Arial,sans-serif;color:#9fb4c9;background:#10203a;border:1px solid #1b3350;border-radius:6px;padding:4px 12px}#ogc-tags-dlg .tt button.on{color:#3fd8ea;border-color:#3fd8ea}'
        + '#ogc-tags-dlg .otf{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;justify-content:center;border:0;outline:0;box-shadow:none;background:none;padding:6px 16px 12px;border-bottom:1px solid #1b2636;font-size:11px;color:#8fa3b8}#ogc-tags-dlg .otf input{box-sizing:border-box;width:54px;background:#0c1118;border:1px solid #1f2d3b;color:#e6f1fb;padding:4px 6px;font:12px Arial,sans-serif;text-align:center}'
        + '#ogc-tags-dlg .osw{display:flex;gap:6px;flex:0 0 100%;justify-content:center;border:0;padding:0}#ogc-tags-dlg .osw i{display:block;width:16px;height:16px;border-radius:50%;cursor:pointer;border:2px solid transparent;background:repeating-linear-gradient(135deg,var(--c) 0 3px,color-mix(in srgb,var(--c) 70%,#000) 3px 6px)}#ogc-tags-dlg .osw i.on{border-color:#fff}#ogc-tags-dlg .osw i.all{background:#3a4656;color:#cfe0f0;font:normal 9px/12px Arial,sans-serif;text-align:center;border-color:#4a5a6c}#ogc-tags-dlg .osw i.all.on{border-color:#fff}'
        + '#ogc-tags-dlg .tl{overflow-y:auto;padding:8px 16px 14px}#ogc-tags-dlg .tr{display:flex;align-items:center;gap:10px;padding:5px 8px;margin-bottom:3px;background:linear-gradient(90deg,#1a2330,#121a24);border-radius:2px;font-size:12px}'
        + '#ogc-tags-dlg .tr a{color:#9fd0ff;text-decoration:none;font-family:monospace;min-width:84px}#ogc-tags-dlg .tr a:hover{text-decoration:underline}#ogc-tags-dlg .tr .n{flex:1;color:#cdd9e6;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ogc-tags-dlg .tr .d{color:#6f8399;font-size:11px}'
        + '#ogc-tags-dlg .tr a.ib{display:inline-flex;align-items:center;justify-content:center;width:28px;height:24px;min-width:0;border-radius:4px;background:#1a2330;border:1px solid #243246;color:#8fb4d8;flex:none}#ogc-tags-dlg .tr a.ib:hover{color:#3fd8ea;border-color:#3fd8ea;text-decoration:none}#ogc-tags-dlg .tr .dot{width:14px;height:14px;border-radius:50%;background:var(--c)}#ogc-tags-dlg .tr button{all:unset;cursor:pointer;color:#8fa3b8;padding:0 4px}#ogc-tags-dlg .tr .pf{display:inline-flex;vertical-align:middle;margin-right:6px}#ogc-tags-dlg .tr .pf svg{width:15px;height:15px}#ogc-tags-dlg .none{padding:18px;text-align:center;color:#6f8399;font-size:12px}',
    _css: function() { if (!document.getElementById('ogc-gt-css')) { const st = document.createElement('style'); st.id = 'ogc-gt-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); } },
    // ── galaktyka: kółka, kolory, pinezki ──
    decorate: function() {
        try { this.decorateHs(); } catch (eh) { App.Logger.error('GalTags.decorateHs', eh); }
        const root = document.getElementById('galaxyContent'), sy = this._sys(); if (!root || !sy || !sy.g) return;
        this._css(); const T = this.all(), P = this.pins();
        root.querySelectorAll('.ctContentRow').forEach(r => {
            const c = r.children, pos = parseInt((c[0] && c[0].textContent) || '', 10); if (!pos || !c[2] || !c[1] || !c[1].querySelector('.microplanet')) return;
            const base = '[' + sy.g + ':' + sy.s + ':' + pos + ']', name = this._pname(c[6]);
            const one = (cell, key, moon) => { if (!cell) return; let b = cell.querySelector(':scope > .ogc-tag'); if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'ogc-tag' + (moon ? ' m' : ''); b.title = 'Tag koloru (lewy klik)'; cell.appendChild(b); }
                const tg = T[key]; b.setAttribute('data-k', key); if (tg && this.hex(tg.c)) { b.classList.add('on'); b.style.setProperty('--c', this.hex(tg.c)); cell.classList.add('ogc-tint'); cell.style.setProperty('--c', this.hex(tg.c)); } else { b.classList.remove('on'); b.style.removeProperty('--c'); cell.classList.remove('ogc-tint'); cell.style.removeProperty('--c'); } };
            one(c[2], base, false); if (c[3] && c[3].querySelector('.micromoon')) one(c[3], base + 'm', true);
            if (c[6]) { const pcn = (App.GalCard && App.GalCard.pcol()[name]) || null, hx = pcn && this.hex(pcn.c); c[6].classList.toggle('ogc-ptint', !!hx); if (hx) c[6].style.setProperty('--pc', hx); else c[6].style.removeProperty('--pc'); }
            if (name && c[6]) { let pn = c[6].querySelector(':scope > .ogc-pin'); if (!pn) { pn = document.createElement('button'); pn.type = 'button'; pn.className = 'ogc-pin'; c[6].appendChild(pn); }
                pn.setAttribute('data-n', name); const on = !!P[name], pb = this._pinLook(pn, P[name]); c[6].classList.toggle('ogc-pinned', on); if (pb) c[6].style.setProperty('--pbar', pb); else c[6].style.removeProperty('--pbar'); }
        });
    },
    // [55.183] Statystyki (ranking graczy): 📌 przy nicku, kolor gracza i pasek przypiętego — jak w galaktyce
    decorateHs: function() {
        const tb = document.getElementById('ranks'); if (!tb) return; this._css(); const P = this.pins(), PC = (App.GalCard && App.GalCard.pcol()) || {};
        tb.querySelectorAll('tbody tr').forEach(tr => {
            const td = tr.querySelector('td.name'), sp = td && td.querySelector('.playername'), h = td && td.querySelector('.highscoreNameHolder'); if (!sp || !h) return;
            const name = (sp.textContent || '').replace(/\s+/g, ' ').trim(); if (!name) return;
            let pn = h.querySelector(':scope > .ogc-pin'); if (!pn) { pn = document.createElement('button'); pn.type = 'button'; pn.className = 'ogc-pin'; h.appendChild(pn); }
            pn.setAttribute('data-n', name); const on = !!P[name], pb = this._pinLook(pn, P[name]); td.classList.toggle('ogc-pinned', on); if (pb) td.style.setProperty('--pbar', pb); else td.style.removeProperty('--pbar');
            const hx = PC[name] && this.hex(PC[name].c); td.classList.toggle('ogc-ptint', !!hx); if (hx) td.style.setProperty('--pc', hx); else td.style.removeProperty('--pc');
        });
    },
    // [55.186] 👁 w historii tagów: sonda szpiegowska jak w OGLight — używa funkcji gry z galaktyki (sendShips), liczba sond z ustawień gry.
    //   Nie jesteś w tym układzie → ustawia układ w galaktyce (albo przechodzi do galaktyki i dokańcza po załadowaniu).
    _spyKey: 'ogc_spy_pending',
    spy: function(g, s, p, type) {
        const W = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window, gal = document.getElementById('galaxyContent');
        if (!gal) { try { sessionStorage.setItem(this._spyKey, JSON.stringify({ g: g, s: s, p: p, t: type, ts: Date.now() })); } catch (_) { /* brak sessionStorage */ } location.href = location.origin + location.pathname.replace(/index\.php.*/, '') + 'index.php?page=ingame&component=galaxy&galaxy=' + g + '&system=' + s; return; }
        const find = () => { const row = [...gal.querySelectorAll('.ctContentRow')].find(r => parseInt((r.children[0] || {}).textContent, 10) === p), a = row && row.querySelector('.espionage'), m = a && /sendShips\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/.exec(a.getAttribute('onclick') || ''); return m && +m[2] === g && +m[3] === s && +m[4] === p ? { a: a, n: +m[6] } : null; };
        const fire = f => { try { if (type === 3 && W.sendShips) W.sendShips(6, g, s, p, 3, f.n); else f.a.click(); } catch (e) { App.Logger.error('GalTags.spy', e); } };
        let f = find(); if (f) { fire(f); return; }
        const gi = document.getElementById('galaxy_input'), si = document.getElementById('system_input'), go = document.querySelector('#galaxyHeader .btn_blue[onclick^="submitForm"]');
        if (!gi || !si || !go) return; gi.value = g; si.value = s; go.click();
        let n = 0; const iv = setInterval(() => { f = find(); if (f) { clearInterval(iv); fire(f); } else if (++n > 30) clearInterval(iv); }, 300);
    },
    spyPending: function() {
        try { const raw = sessionStorage.getItem(this._spyKey); if (!raw) return; sessionStorage.removeItem(this._spyKey); const o = JSON.parse(raw); if (!o || Date.now() - o.ts > 60000) return;
            let n = 0; const iv = setInterval(() => { if (document.querySelector('#galaxyContent .espionage') || ++n > 40) { clearInterval(iv); if (n <= 40) this.spy(o.g, o.s, o.p, o.t); } }, 300); } catch (_) { /* brak oczekującej akcji */ }
    },
    palette: function(btn) { const row = btn.closest('.ctContentRow'); this.paletteAt(btn, btn.getAttribute('data-k'), row ? this._pname(row.children[6]) : '', null); },
    paletteAt: function(btn, key, name, cb) {   // [55.180] także z karty gracza (cb = odśwież kartę)
        this.closePalette(); const cur = (this.all()[key] || {}).c, r = btn.getBoundingClientRect();
        const p = document.createElement('div'); p.id = 'ogc-tagpal'; p.innerHTML = this.COLORS.map(c => '<button type="button" data-c="' + c[0] + '" class="' + (cur === c[0] ? 'cur' : '') + '" style="--c:' + c[1] + '" title="' + c[0] + '"></button>').join('') + '<button type="button" class="clr" data-c="" title="Usuń tag">×</button>';
        document.body.appendChild(p); const w = p.offsetWidth; p.style.left = Math.max(6, Math.min(window.innerWidth - w - 6, r.left - 20)) + 'px'; p.style.top = (r.bottom + 6) + 'px';
        p.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; this.setTag(key, b.getAttribute('data-c'), name); this.closePalette(); if (cb) cb(); });
        setTimeout(() => { this._off = ev => { if (!ev.target.closest || !ev.target.closest('#ogc-tagpal')) this.closePalette(); }; document.addEventListener('mousedown', this._off, true); document.addEventListener('keydown', this._ek = ev => { if (ev.key === 'Escape') this.closePalette(); }, true); }, 0);
    },
    closePalette: function() { const p = document.getElementById('ogc-tagpal'); if (p) p.remove(); if (this._off) { document.removeEventListener('mousedown', this._off, true); this._off = null; } if (this._ek) { document.removeEventListener('keydown', this._ek, true); this._ek = null; } },
    // ── historia (belka nad planetami) ──
    _f: null,
    openList: function() {
        let m = document.getElementById('ogc-tags-dlg'); if (m) { m.remove(); return; }
        this._css(); this._f = this._f || { tab: 'tags', c: '', g1: '', g2: '', s1: '', s2: '' };
        m = document.createElement('div'); m.id = 'ogc-tags-dlg'; document.body.appendChild(m);
        m.addEventListener('click', ev => this._lclick(ev)); m.addEventListener('input', ev => { const i = ev.target; if (i && i.getAttribute && i.getAttribute('data-f')) { this._f[i.getAttribute('data-f')] = i.value.replace(/\D/g, ''); this._rows(); } });
        m.addEventListener('keydown', ev => { if (ev.key === 'Escape') { ev.stopPropagation(); m.remove(); } }, true); this._draw();
    },
    _draw: function() {
        const m = document.getElementById('ogc-tags-dlg'); if (!m) return; const F = this._f, inp = (k, ph) => '<input type="text" inputmode="numeric" data-f="' + k + '" placeholder="' + ph + '" value="' + this._e(F[k]) + '">';
        m.innerHTML = '<div class="tb" role="dialog" aria-label="Tagi planet"><div class="th">Tagi planet<button type="button" class="x" data-x="1" aria-label="Zamknij">✕</button></div>'
            + '<div class="tt"><button type="button" data-tab="tags" class="' + (F.tab === 'tags' ? 'on' : '') + '">Otagowane planety</button><button type="button" data-tab="pins" class="' + (F.tab === 'pins' ? 'on' : '') + '">Przypięci gracze</button></div>'
            + (F.tab === 'tags' ? '<div class="otf"><div class="osw"><i class="all' + (F.c ? '' : ' on') + '" data-col="" title="Wszystkie kolory">∗</i>' + this.COLORS.map(c => '<i data-col="' + c[0] + '" class="' + (F.c === c[0] ? 'on' : '') + '" style="--c:' + c[1] + '" title="' + c[0] + '"></i>').join('') + '</div><span>galaktyka</span>' + inp('g1', 'od') + inp('g2', 'do') + '<span>układ</span>' + inp('s1', 'od') + inp('s2', 'do') + '</div>' : '')
            + '<div class="tl" id="ogc-tags-list"></div></div>';
        this._rows();
    },
    _ago: function(t) { const s = Math.max(0, (Date.now() - t) / 1000); return s < 3600 ? Math.max(1, Math.floor(s / 60)) + ' min temu' : s < 86400 ? Math.floor(s / 3600) + ' h temu' : Math.floor(s / 86400) + ' d temu'; },
    _rows: function() {
        const box = document.getElementById('ogc-tags-list'); if (!box) return; const F = this._f, e = s => this._e(s);
        if (F.tab === 'pins') { const P = this.pins(), ks = Object.keys(P).sort((a, b) => P[b].t - P[a].t); box.innerHTML = ks.length ? ks.map(k => '<div class="tr"><span class="n"><i class="pf" style="color:' + this.flag(P[k].f || 'pin')[1] + '">' + this.flagSvg(P[k].f || 'pin') + '</i>' + e(k) + '</span><span class="d">' + this._ago(P[k].t) + '</span><button type="button" data-unpin="' + e(k) + '" title="Odepnij">✕</button></div>').join('') : '<div class="none">Brak przypiętych graczy — kliknij pinezkę przy graczu w galaktyce.</div>'; return; }
        const T = this.all(), n = v => v === '' ? null : parseInt(v, 10), g1 = n(F.g1), g2 = n(F.g2), s1 = n(F.s1), s2 = n(F.s2);
        const L = Object.keys(T).map(k => { const m = /^\[(\d+):(\d+):(\d+)\](m?)$/.exec(k); return m ? { k: k, g: +m[1], s: +m[2], p: +m[3], moon: !!m[4], d: T[k] } : null; }).filter(x => x && (!F.c || x.d.c === F.c) && (g1 == null || x.g >= g1) && (g2 == null || x.g <= g2) && (s1 == null || x.s >= s1) && (s2 == null || x.s <= s2)).sort((a, b) => b.d.t - a.d.t);
        const base = location.origin + location.pathname.replace(/index\.php.*/, '');
        box.innerHTML = L.length ? L.map(x => '<div class="tr"><a href="' + base + 'index.php?page=ingame&component=galaxy&galaxy=' + x.g + '&system=' + x.s + '" title="Przejdź do układu">' + x.g + ':' + x.s + ':' + x.p + '</a><span class="n">' + e(x.d.n || '') + '</span>' + (() => { const gi = n => (App.GalCard ? App.GalCard._svg(n) : ''); return '<a class="ib" href="' + base + 'index.php?page=ingame&component=fleetdispatch&galaxy=' + x.g + '&system=' + x.s + '&position=' + x.p + '&type=' + (x.moon ? 3 : 1) + '&mission=6" data-spy="' + x.g + ':' + x.s + ':' + x.p + ':' + (x.moon ? 3 : 1) + '" title="Szpieguj: wysyła sondy (liczba z ustawień gry) na tę ' + (x.moon ? 'księżyc' : 'planetę') + '">' + gi('eye') + '</a><a class="ib" href="' + base + 'index.php?page=ingame&component=galaxy&galaxy=' + x.g + '&system=' + x.s + '&position=' + x.p + '" title="Pokaż w galaktyce">' + gi('globe') + '</a>'; })() + (x.moon ? '<span title="Księżyc">🌙</span>' : '') + '<span class="d">' + this._ago(x.d.t) + '</span><i class="dot" style="--c:' + this.hex(x.d.c) + '"></i><button type="button" data-untag="' + e(x.k) + '" title="Usuń tag">✕</button></div>').join('') : '<div class="none">Brak otagowanych planet w tym zakresie.</div>';
    },
    _lclick: function(ev) {
        const t = ev.target, m = document.getElementById('ogc-tags-dlg'); if (t === m || (t.closest && t.closest('[data-x]'))) { m.remove(); return; }
        const q = s => t.closest && t.closest(s); let b;
        if ((b = q('[data-tab]'))) { this._f.tab = b.getAttribute('data-tab'); this._draw(); }
        else if ((b = q('[data-col]'))) { this._f.c = b.getAttribute('data-col'); this._draw(); }
        else if ((b = q('[data-untag]'))) { const o = this.all(); delete o[b.getAttribute('data-untag')]; App.Storage.set(this.KEY, o); this.decorate(); this._rows(); }
        else if ((b = q('[data-unpin]'))) { const o = this.pins(); delete o[b.getAttribute('data-unpin')]; App.Storage.set(this.PIN_KEY, o); this.decorate(); this._rows(); }
    },
    setup: function() {
        try {
            document.addEventListener('click', ev => { const t = ev.target; if (!t || !t.closest) return; const sp = t.closest('a[data-spy]'); if (sp && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey) { ev.preventDefault(); ev.stopPropagation(); const q = sp.getAttribute('data-spy').split(':').map(Number); this.spy(q[0], q[1], q[2], q[3]); return; } const b = t.closest('.ogc-tag'); if (b) { ev.preventDefault(); ev.stopPropagation(); this.palette(b); return; } const pn = t.closest('.ogc-pin'); if (pn) { ev.preventDefault(); ev.stopPropagation(); this.flagPal(pn); } }, true);
            if (document.getElementById('galaxyContent')) this.spyPending();
            const root = document.getElementById('galaxyContent') || (document.getElementById('ranks') && (document.getElementById('contentWrapper') || document.getElementById('content') || document.body)); if (!root) return;
            this.decorate(); let pend = false; new MutationObserver(() => { if (pend) return; pend = true; setTimeout(() => { pend = false; try { this.decorate(); } catch (e) { App.Logger.error('GalTags.decorate', e); } }, 80); }).observe(root, { childList: true, subtree: true });
            window.addEventListener('storage', ev => { if (ev.key === this.KEY || ev.key === this.PIN_KEY) this.decorate(); });
        } catch (e) { App.Logger.error('GalTags.setup', e); }
    }
};
