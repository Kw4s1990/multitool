// ============================================================
// [55.204] RAMKI WYNIKÓW EKSPEDYCJI w Wiadomości → Ekspedycje (wariant A z makiety, w stylu OGame Trackera).
//   Pod nagłówkiem raportu pojawia się kafelek: sześciokąt + ikona surowca + liczba, w ramce w kolorze poziomu wyniku, a pod nim słupki jak w Trackerze.
//   Poziom = procent Twojego rekordu (największy dotąd wynik tego samego rodzaju z historii ogc_expe_history i z bieżącej strony):
//   ≥ 90 % złoty „blisko maks.”, ≥ 70 % zielony „wysoki”, ≥ 50 % niebieski „dobry”, niżej szary. Oryginalna treść wiadomości jest zwinięta; „Rozwiń” ją pokazuje.
//   Wyłączenia: localStorage ogc_expe_mark = 0 (wszystko), ogc_expe_card = 0 (tylko kafelek: zostaje znaczek z procentem i pasek).
// ============================================================
App.ExpeMark = {
    KEY: 'ogc_expe_mark', CARD: 'ogc_expe_card', _t: 0,
    on: function() { return App.Storage.getRaw(this.KEY, '1') !== '0'; },
    cardOn: function() { return App.Storage.getRaw(this.CARD, '1') !== '0'; },
    TIERS: [[0.9995, '#f2b84a', '🏆 maks.', 3], [0.9, '#f2b84a', '🔥 blisko maks.', 3], [0.7, '#4fd18f', 'wysoki', 3], [0.5, '#5aa9ff', 'dobry', 2]],
    // typy wyniku (data-raw-expeditionresult) → [polska nazwa, ikona]; nazwy jak w OGame Trackerze (combatPirates, navigation…) — dopasowane po przejrzeniu raportów
    RESULT: { nothing: ['Nic nie znaleziono', 'x'], combatpirates: ['Piraci', 'swords'], combataliens: ['Obcy', 'swords'], navigation: ['Zmiana czasu lotu', 'clock'], items: ['Przedmioty', 'box'], trader: ['Handlarz', 'cart'], blackhole: ['Czarna dziura', 'hole'], lostfleet: ['Utrata floty', 'hole'], shipwrecks: ['Wraki statków', 'ship'], ressources: ['Surowce', 'x'], darkmatter: ['Antymateria', 'x'] },
    SVG: { x: '<path d="M6 6l12 12M18 6L6 18"/>', swords: '<path d="M5 19L17 7M14 5l5 0 0 5M19 19L7 7M10 5H5v5"/><path d="M4 20l3-3M20 20l-3-3"/>', clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>', box: '<path d="M4 9h16v11H4zM3 5h18v4H3zM12 5v15"/>', cart: '<path d="M3 5h3l2 10h10l2-7H7"/><circle cx="10" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>', hole: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>', ship: '<path d="M12 3l4 9-4 9-4-9z"/>' },
    _ic: function(n) { return '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (this.SVG[n] || this.SVG.x) + '</svg>'; },
    _hex: function(n, c) {   // sześciokąt z n wypełnionymi z 6 trójkątów (jak „hexagon-slice-N” w Trackerze: im większy wynik, tym pełniejszy)
        const P = i => { const a = (i * 60 - 90) * Math.PI / 180; return (12 + 10 * Math.cos(a)).toFixed(2) + ',' + (12 + 10 * Math.sin(a)).toFixed(2); };
        let s = ''; for (let i = 0; i < 6; i++) s += '<polygon points="12,12 ' + P(i) + ' ' + P(i + 1) + '" fill="' + (i < n ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>';
        return '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" style="color:' + (c || '#4c5b72') + '">' + s + '</svg>';
    },
    // id statku → nazwa ikony w elemencie <technology-icon> (sprawdzone na liście wiadomości; ikony ma sama gra, niezależnie od OGame Trackera)
    SLUG: { 202: 'transportersmall', 203: 'transporterlarge', 204: 'fighterlight', 205: 'fighterheavy', 206: 'cruiser', 207: 'battleship', 208: 'colonyship', 209: 'recycler', 210: 'espionageprobe', 211: 'bomber', 212: 'solarsatellite', 213: 'destroyer', 214: 'deathstar', 215: 'interceptor', 218: 'reaper', 219: 'explorer' },
    PAL: { combatpirates: '#ffd60b', combataliens: '#5ce724', trader: '#ff7d30', blackhole: '#818181', lostfleet: '#818181', items: '#bf6c4d', shipwrecks: '#1dd1a1' },   // [55.225] kolory wyników jak w OGLight
    _kind: function(r) {   // rodzaj i wartość wyniku: surowce → MSU, antymateria → sztuki
        const m = +r.metal || 0, c = +r.crystal || 0, d = +r.deuterium || 0, dm = +r.darkMatter || 0;
        if (m + c + d > 0) return { k: 'res', v: App.Utils.msu(m, c, d) };
        if (dm > 0) return { k: 'dm', v: dm };
        return null;
    },
    _rec: function() {   // rekordy z historii (zapamiętane na 10 s: historia bywa duża, a odświeżanie wiadomości częste)
        if (this._rc && Date.now() - this._rcT < 10000) return { res: this._rc.res, dm: this._rc.dm };
        const rec = { res: 0, dm: 0 }, H = App.Storage.get('ogc_expe_history', {}) || {};
        Object.keys(H).forEach(id => { const h = H[id]; if (!h) return; const x = this._kind({ metal: h.m, crystal: h.c, deuterium: h.d, darkMatter: h.dm }); if (x && x.v > rec[x.k]) rec[x.k] = x.v; });
        this._rc = rec; this._rcT = Date.now(); return { res: rec.res, dm: rec.dm };
    },
    // [55.252] współrzędne klikalne: przenoszą do galaktyki na ten układ i pozycję
    _gl: function(co, ty) { const m = /(\d+):(\d+):(\d+)/.exec(String(co || '')); if (!m) return ''; return '<a class="co" href="index.php?page=ingame&component=galaxy&galaxy=' + m[1] + '&system=' + m[2] + '&position=' + m[3] + '" title="Pokaż w galaktyce">[' + m[1] + ':' + m[2] + ':' + m[3] + ']</a>' + (ty === '3' ? ' 🌙' : ''); },
    _x: function(v) { return String(Math.round(+v || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); },
    _j: function(rd, a) { try { return JSON.parse(rd.getAttribute(a) || '{}') || {}; } catch (_) { return {}; } },
    css: '.msg.ogc-ec-on .ogame-tracker-msg__content{display:none!important}.msg.ogc-ec-on .msgContent,.msg.ogc-ec-on>.content-box{display:none!important}.msg.ogc-ec-on .ogc-ec .tg{display:none!important}'   // [55.283] oryginał gry nigdy nie jest pokazywany (bez przycisku Rozwiń) — tylko nasza karta
        + '.ogc-em{display:inline-block;margin-left:8px;padding:1px 7px;border-radius:9px;font:700 10px Arial,sans-serif;color:#0a1220;background:var(--c);vertical-align:middle;white-space:nowrap}'
        + '.msg.ogc-em-t{box-shadow:inset 3px 0 0 var(--c)}'
        + '.msg.ogc-ec-on:not(.ogc-ec-open) .msgContent,.msg.ogc-ec-on:not(.ogc-ec-open)>.content-box{display:none!important}'
        + 'html.ogc-ec-pre .msg:has(.rawMessageData[data-raw-messagetype="41"], .rawMessageData[data-raw-messagetype="61"]):not(.ogc-ec-open) :is(.msgContent,.content-box){display:none!important}'   // oryginał chowany od razu (bez mignięcia przed narysowaniem kafelka)
        + '.ogc-ec{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 0 2px}'
        + '.ogc-ec .fr{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}'
        + '.ogc-ec .chip{display:flex;align-items:center;gap:10px;padding:6px 12px 6px 8px;border-radius:5px;background:#0a1220;border:1px solid var(--c,#324057);box-shadow:0 0 14px -4px var(--c,transparent)}'
        + '.ogc-ec .hex{width:24px;text-align:center;color:var(--c,#4c5b72);font:22px/1 Arial,sans-serif}'
        + '.ogc-ec .ico{min-width:38px;height:38px;padding:0 4px;border-radius:4px;display:grid;place-items:center;font:700 13px Arial,sans-serif;color:#0a1220;background:linear-gradient(135deg,#c9d3df,#7f8ea3)}'
        + '.ogc-ec .ico.c{background:linear-gradient(135deg,#9fd0ff,#4a86d6)}.ogc-ec .ico.d{background:linear-gradient(135deg,#8cf0c0,#2fa874)}.ogc-ec .ico.s{background:linear-gradient(135deg,#d6c3ff,#8a63d8)}.ogc-ec .ico.l{background:linear-gradient(135deg,#ffb0b0,#d65a5a)}.ogc-ec .ico.x{background:#222d3d;color:#6c7c93}'
        + '.ogc-ec .val{font:700 17px Arial,sans-serif;font-variant-numeric:tabular-nums;color:#ff6a1a;white-space:nowrap}.ogc-ec .val.c{color:#5aa9ff}.ogc-ec .val.d{color:#4fd18f}.ogc-ec .val.s{color:#c7a9ff}.ogc-ec .val.l{color:#ff7a7a}.ogc-ec .val.x{color:#6c7c93;font-size:14px}'
        + '.ogc-ec .sig{display:flex;gap:2px;align-items:flex-end;height:16px}.ogc-ec .sig i{width:4px;background:#22304a;border-radius:1px}.ogc-ec .sig i:nth-child(1){height:6px}.ogc-ec .sig i:nth-child(2){height:11px}.ogc-ec .sig i:nth-child(3){height:16px}.ogc-ec .sig i.on{background:var(--c)}'
        + '.ogc-ec .chip.bat{border-color:#7a4a40}.ogc-ec .ico.bat{color:#f0a58a}.ogc-ec .val.bat{color:#f0a58a}.ogc-ec .ico.x svg{display:block}.ogc-ec .hex svg{display:block}'
        + '.ogc-ec .chip.szh{border-color:#ede07c;box-shadow:0 0 14px -3px #ede07c}.ogc-ec .chip.szb{border-color:#d7d7d7}.ogc-ec .dp{font:700 10px Arial,sans-serif;align-self:flex-start}.ogc-bt{padding:6px 0 2px}.ogc-ec .nm{font:700 12px Arial,sans-serif;color:#dce9f6}.ogc-ec .arw{color:#4c5b72;font-size:13px}.ogc-sum{margin:4px 0 8px}.ogc-bt .chip.w{padding:4px 10px;gap:8px}.ogc-bt .val{font-size:14px}.ogc-bt .lab{font:11px Arial,sans-serif;color:#7f93aa}.ogc-bt .val.z{color:#6c7c93}.ogc-bt .bd{font:700 12px Arial,sans-serif;padding:2px 9px;border-radius:9px;color:#0a1220;background:var(--c)}.ogc-bt .sp{width:30px;height:30px}.msg:has(.ogc-bt) .ogame-tracker-msg__content{display:none!important}.ogc-ec .ri{display:inline-block;zoom:.75;flex:none}.ogc-ec .ri i{display:block}.ogc-ec .ri.art{zoom:1}.ogc-ec .ri.art resource-icon{width:20px!important;height:20px!important;background-size:contain!important;background-repeat:no-repeat!important;background-position:center!important;display:block}'
        + '.ogc-ec .sh{display:flex;flex-direction:column;align-items:center;gap:2px}.ogc-ec .sp{display:block;width:40px;height:40px;overflow:hidden;border-radius:4px}.ogc-ec .sp em{display:grid;place-items:center;height:100%;color:#6c7c93;font-style:normal}.ogc-ec .sh b{font:700 11px Arial,sans-serif;color:#dce9f6;font-variant-numeric:tabular-nums}'
        + '.ogc-ec .sum{font:700 12px Arial,sans-serif;color:#9fb4c9;align-self:center;padding-left:4px;white-space:nowrap}.ogc-ec .chip.sm{padding:4px 10px;gap:8px;background:#0d1522;border-color:#24344a;box-shadow:none}.ogc-ec .chip.sm .val{font-size:14px}.ogc-ec .chip.lost{border-color:#7a3340;box-shadow:none}.ogc-ec .chip.lost .sh b{color:#ff7a7a}'
        + '.ogc-ec .tg{align-self:flex-end;cursor:pointer;color:#9fb4c9;font:11px Arial,sans-serif;user-select:none}.ogc-ec .tg:hover{color:#e6f1fb}.ogc-ec a.co{color:inherit;text-decoration:none;border-bottom:1px dotted #4c5b72}.ogc-ec a.co:hover{color:#3fd8ea;border-bottom-color:#3fd8ea}'
        // [55.251] zakładka Szpieguj: karta w naszym stylu zamiast wiersza tabeli, okno raportu rozwinięte od razu
        + '.msg.ogc-sp-on .msgContent .content-box{display:none!important}.msg.ogc-sp-on>.msgStatus{display:none!important}.msg.ogc-sp-on .msgContent,.msg.ogc-sp-on .msgHead .msgHeadItem:not(.delActions){display:none!important}.msg.ogc-sp-on .msgHead{display:flex;justify-content:flex-end}.ogc-sp a.lootbtn{font:700 11px Arial,sans-serif;padding:2px 10px;border-radius:9px;color:#e6f6ff;background:rgba(56,189,248,.16);border:1px solid rgba(56,189,248,.55);text-decoration:none;cursor:pointer;white-space:nowrap}.ogc-sp a.lootbtn:hover{background:rgba(56,189,248,.32);box-shadow:0 0 8px rgba(56,189,248,.45)}.msg.ogc-sp-on>.msgFilteredHeaderRow{display:none!important}.msg.ogc-sp-on>.messageContentWrapper{display:block!important}.msg.ogc-sp-det .msgContent,.msg.ogc-sp-det .msgHead .underTitle,.msg.ogc-sp-det .msgHead .msgTitle{display:none!important}'
        + 'html.ogc-ec-pre .msg:has(.rawMessageData[data-raw-counterespionagechance])>.msgFilteredHeaderRow{display:none!important}html.ogc-ec-pre .msg:has(.rawMessageData[data-raw-counterespionagechance])>.messageContentWrapper{display:block!important}'
        + '.ogc-sp .sub{font:11px Arial,sans-serif;color:#7f93aa;white-space:nowrap}.ogc-sp .fl{font:700 12px Arial,sans-serif;color:#dce9f6}.ogc-sp .bd{font:700 11px Arial,sans-serif;padding:2px 9px;border-radius:9px;color:#0a1220;background:var(--c)}.ogc-sp .lab{font:11px Arial,sans-serif;color:#7f93aa}.ogc-sp .val.z{color:#6c7c93}',
    _card: function(rd, t, ratio) {   // kafelek wyniku: surowce / antymateria (ikony z gry) / statki (ikonki z liczbą + wartość w surowcach) / straty / brak łupu
        if (rd.getAttribute('data-raw-messagetype') === '61' && rd.getAttribute('data-raw-discoverytype') !== 'artifacts') { const xp = parseInt(rd.getAttribute('data-raw-lifeformgainedexperience'), 10) || 0, tg = '<span class="tg" role="button" tabindex="0">Rozwiń ▾</span>'; return xp > 0 ? '<div class="fr"><div class="chip" style="--c:#d569b8"><span class="val" style="color:#d569b8">+' + this._x(xp) + ' XP formy życia</span></div></div>' + tg : '<div class="fr"><div class="chip"><span class="ico x">' + this._ic('x') + '</span><span class="val x">Nic nie znaleziono</span></div></div>' + tg; }
        if (rd.getAttribute('data-raw-messagetype') === '61') { const n = parseInt(rd.getAttribute('data-raw-artifactsfound'), 10) || 0; return '<div class="fr"><div class="chip" style="--c:#5aa9ff"><span class="ri art"><resource-icon class="artifact"></resource-icon></span><span class="val c" title="Znalezione artefakty">+' + this._x(n) + '</span><span class="sum">artefakty</span></div></div><span class="tg" role="button" tabindex="0">Rozwiń ▾</span>'; }   // [55.225] raport formy życia z artefaktami
        const r = this._j(rd, 'data-raw-resourcesgained'), tech = this._j(rd, 'data-raw-technologiesgained'), lost = this._j(rd, 'data-raw-shipslost'), cs = App.Config && App.Config.costs || {};
        const ri = k => '<span class="ri"><i class="resourceIcon ' + k + '"></i></span>', hex = '<span class="hex" title="Poziom wyniku: ' + Math.round(ratio * 100) + '% rekordu">' + this._hex(ratio > 0 ? Math.max(1, Math.min(6, Math.ceil(ratio * 6))) : 0, t ? t[1] : '') + '</span>';
        const num = (k, v, c) => ri(k) + '<span class="val ' + c + '">' + this._x(v) + '</span>';
        const main = []; [['metal', ''], ['crystal', 'c'], ['deuterium', 'd'], ['darkmatter', 's']].forEach(z => { const v = +r[z[0] === 'darkmatter' ? 'darkMatter' : z[0]] || 0; if (v > 0) main.push(num(z[0], v, z[1])); });
        const ships = (o, cls) => { const ids = Object.keys(o).map(k => [k, typeof o[k] === 'object' && o[k] ? (+o[k].amount || 0) : (+o[k] || 0)]).filter(z => z[1] > 0 && /^\d+$/.test(z[0])); if (!ids.length) return ''; let n = 0; const v = { metal: 0, crystal: 0, deuterium: 0 };
            ids.forEach(z => { n += z[1]; const c = cs[z[0]]; if (c) { v.metal += (+c.bM || 0) * z[1]; v.crystal += (+c.bC || 0) * z[1]; v.deuterium += (+c.bD || 0) * z[1]; } });
            const val = [['metal', ''], ['crystal', 'c'], ['deuterium', 'd']].filter(z => v[z[0]] > 0).map(z => num(z[0], v[z[0]], z[1])).join('');
            return '<div class="fr"><div class="chip ' + cls + '"' + (cls ? '' : t ? ' style="--c:' + t[1] + '"' : '') + '>' + (cls ? '<span class="hex" style="color:#ff7a7a">☠</span>' : '') + ids.map(z => '<span class="sh" title="' + this._x(z[1]) + '"><span class="sp">' + (this.SLUG[z[0]] ? '<technology-icon sq40 regular ' + this.SLUG[z[0]] + '></technology-icon>' : '<em>?</em>') + '</span><b>' + this._x(z[1]) + '</b></span>').join('') + '<span class="sum" title="Razem statków">Σ ' + this._x(n) + '</span></div></div>' + (val ? '<div class="fr"><div class="chip sm" title="Wartość statków w surowcach">' + val + '</div></div>' : ''); };
        const sh = ships(tech, ''), lo = ships(lost, 'lost'), res = String(rd.getAttribute('data-raw-expeditionresult') || '');
        let body = '';
        const sz = String(rd.getAttribute('data-raw-size') || '').toLowerCase(), dpn = parseInt(rd.getAttribute('data-raw-depletion'), 10) || 0, dpc = ['', '#48566c', '#ebb208', '#f58725'][dpn] || '#eb5656', szc = sz === 'huge' ? ' szh' : sz === 'big' ? ' szb' : '';
        if (main.length) body += '<div class="fr"><div class="chip' + szc + '"' + (t ? ' style="--c:' + t[1] + '"' : '') + (szc ? ' title="' + (sz === 'huge' ? 'Wyjątkowo duże znalezisko' : 'Duże znalezisko') + '"' : '') + '>' + hex + main.join('') + (dpn > 0 ? '<span class="dp" style="color:' + dpc + '" title="Wyczerpanie pola: ' + dpn + '">▼' + dpn + '</span>' : '') + '</div></div>';
        body += sh + lo;
        const any = !!body; if (!any) { const rk = res.toLowerCase(), rr = Object.prototype.hasOwnProperty.call(this.RESULT, rk) ? this.RESULT[rk] : [String(res || 'Brak łupu').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), 'x'], bat = rr[1] === 'swords'; let nv = {}; try { nv = JSON.parse(rd.getAttribute('data-raw-navigation') || '{}') || {}; } catch (_) { nv = {}; } const pc = rk === 'navigation' ? ((+nv.returnTimeMultiplier || 1) < 1 ? '#79a2ff' : '#df5252') : this.PAL[rk] || '', pst = pc ? ' style="border-color:' + pc + ';--k:' + pc + '"' : ''; body = '<div class="fr"><div class="chip' + (bat ? ' bat' : '') + '"' + pst + '><span class="ico x' + (bat ? ' bat' : '') + '"' + (pc ? ' style="color:' + pc + '"' : '') + '>' + this._ic(rr[1]) + '</span><span class="val x' + (bat ? ' bat' : '') + '"' + (pc ? ' style="color:' + pc + '"' : '') + '>' + rr[0] + '</span></div></div>'; }
        const lit = t ? t[3] : ratio >= 0.25 ? 1 : 0;
        return body + (any ? '<div class="sig" style="--c:' + (t ? t[1] : '#4c5b72') + '"><i class="' + (lit > 0 ? 'on' : '') + '"></i><i class="' + (lit > 1 ? 'on' : '') + '"></i><i class="' + (lit > 2 ? 'on' : '') + '"></i></div>' : '') + '<span class="tg" role="button" tabindex="0">Rozwiń ▾</span>';
    },
    // [55.227] Raporty wojenne (messagetype 25): własny pasek zamiast paska Trackera — pole zniszczeń (ikony gry), ile statków do zebrania, straty obu stron, wynik. Dane z ukrytego data-raw-result.
    runWar: function(holder) {
        const nodes = holder.querySelectorAll('.rawMessageData[data-raw-messagetype="25"]'); if (!nodes.length) return;
        if (!document.getElementById('ogc-em-css')) { const st = document.createElement('style'); st.id = 'ogc-em-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); }
        const NAMES = { 219: 'Pionier', 209: 'Recykler' }, WIN = { attacker: ['Wygrał agresor', '#ff7a7a'], defender: ['Wygrał obrońca', '#8fdc2e'], none: ['Remis', '#9fb4c9'] };
        nodes.forEach(rd => { try {
            const msg = rd.closest('.msg'), cont = msg && msg.querySelector('.msgContent'); if (!cont) return; const r = this._j(rd, 'data-raw-result'); if (!r || !r.winner) return;
            const D = r.debris || {}, dm = {}; (D.resources || []).forEach(e => { dm[e.resource] = +(e.remaining != null ? e.remaining : e.total) || 0; });
            const ri = k => '<span class="ri"><i class="resourceIcon ' + k + '"></i></span>', cell = (k, v) => ri(k) + '<span class="val ' + (v > 0 ? (k === 'metal' ? '' : k === 'crystal' ? 'c' : 'd') : 'z') + '">' + this._x(v) + '</span>';
            let h = '';
            if (dm.metal > 0 || dm.crystal > 0 || dm.deuterium > 0) {
                const need = (D.totalRequiredShips && D.totalRequiredShips.length ? D.totalRequiredShips : D.requiredShips || []).filter(x => +x.amount > 0);
                h += '<div class="fr"><div class="chip w" style="--c:#4a86d6" title="Pole zniszczeń (do zebrania)"><span class="lab">Pole zniszczeń</span>' + cell('metal', dm.metal || 0) + cell('crystal', dm.crystal || 0) + (dm.deuterium > 0 ? cell('deuterium', dm.deuterium) : '')
                    + need.map(x => '<span class="sh" title="' + (NAMES[x.technologyId] || 'Statki') + ' do zebrania pola"><span class="sp">' + (this.SLUG[x.technologyId] ? '<technology-icon sq40 regular ' + this.SLUG[x.technologyId] + '></technology-icon>' : '') + '</span><b>' + this._x(x.amount) + '</b></span>').join('') + '</div></div>';
            }
            const L = {}; (r.totalValueOfUnitsLost || []).forEach(x => { L[x.side] = +x.value || 0; });
            const w = WIN[r.winner] || WIN.none, mc = r.moonCreation && +r.moonCreation.chance > 0 ? '<span class="bd" style="--c:#c7a9ff" title="Szansa na księżyc">🌙 ' + Math.round(r.moonCreation.chance) + '%</span>' : '';
            h += '<div class="fr"><div class="chip sm"><span class="lab">Straty</span><span class="val ' + (L.attacker > 0 ? 'l' : 'z') + '" title="Agresor">⚔ ' + this._x(L.attacker || 0) + '</span><span class="val ' + (L.defender > 0 ? 'l' : 'z') + '" title="Obrońca">🛡 ' + this._x(L.defender || 0) + '</span><span class="bd" style="--c:' + w[1] + '">' + w[0] + '</span>' + mc + '</div></div>';
            let el = msg.querySelector('.ogc-bt'); if (!el) { el = document.createElement('div'); el.className = 'ogc-ec ogc-bt'; }
            if (el.previousElementSibling !== cont) cont.parentNode.insertBefore(el, cont.nextSibling);
            if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; }
        } catch (e) { App.Logger.error('ExpeMark.war', e); } });
    },
    // [55.227] Związki / transport (33), Inne (34): karta z trasą i ładunkiem; łączna suma dostaw na stronie
    _mount: function(msg, html) {
        const cont = msg.querySelector('.msgContent'); let el = msg.querySelector('.ogc-ec'); if (!this.cardOn()) { if (el) el.remove(); msg.classList.remove('ogc-ec-on', 'ogc-ec-open'); return; } if (!cont) return;
        if (!el) { el = document.createElement('div'); el.className = 'ogc-ec'; el.addEventListener('click', ev => { const g = ev.target.closest('.tg'); if (!g) return; const m = el.closest('.msg'); if (m) { const o = m.classList.toggle('ogc-ec-open'); g.textContent = o ? 'Zwiń ▴' : 'Rozwiń ▾'; } }); }
        if (el.parentNode !== cont.parentNode || el.nextElementSibling !== cont) cont.parentNode.insertBefore(el, cont);
        const open = msg.classList.contains('ogc-ec-open'), sig = html + (open ? '1' : '0'); if (el.dataset.h !== sig) { el.dataset.h = sig; el.innerHTML = html; if (open) { const g = el.querySelector('.tg'); if (g) g.textContent = 'Zwiń ▴'; } }
        msg.classList.add('ogc-ec-on');
    },
    // [55.286] Anomalie (76 nagroda, 77 znikanie): karta w stylu reszty wiadomości, oryginał ukryty
    runAnomaly: function(holder) {
        const nodes = holder.querySelectorAll('.rawMessageData[data-raw-messagetype="76"], .rawMessageData[data-raw-messagetype="77"]'); if (!nodes.length || !this.cardOn()) return;
        if (!document.getElementById('ogc-em-css')) { const st = document.createElement('style'); st.id = 'ogc-em-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); }
        const esc = x => String(x == null ? '' : x).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])), f = v => (App.CostPanel && App.CostPanel._f) ? App.CostPanel._f(v) : this._x(v);
        nodes.forEach(rd => { try {
            const msg = rd.closest('.msg'); if (!msg || (msg.querySelector('.msgHeadItem.delActions') && /Udostępnione przez/i.test(msg.textContent))) return;
            const a = n => rd.getAttribute('data-raw-' + n) || '', ty = a('messagetype'), links = [...msg.querySelectorAll('.msgContent .txt_link')], am = /(\d+:\d+:\d+)/.exec((links[0] || {}).textContent || '') || /(\d+:\d+:\d+)/.exec(a('coords'));
            const an = am ? this._gl(am[1], '1') : '';
            let h;
            if (ty === '77') h = '<div class="fr"><div class="chip w"><span class="lab">🌀 Anomalia znika</span> ' + an + '<span class="lab">— floty wracają do domu</span></div></div>';
            else {
                const tc = a('targetplanetcoordinates') || a('coords'), nm = a('targetplanetname');
                h = '<div class="fr"><div class="chip w"><span class="lab">🌀 Nagroda za anomalię</span> ' + an + ' <span class="arw">→</span> <span class="nm">' + esc(nm || 'Twoja planeta') + '</span> <span class="lab">' + this._gl(tc, a('targetplanettype')) + '</span></div></div>';
                const ic = msg.querySelector('.content-box resource-icon'), am2 = msg.querySelector('.content-box .amount'), kind = ic ? ['metal', 'crystal', 'deuterium'].find(k => ic.classList.contains(k)) : '', n = am2 ? parseInt(String(am2.textContent).replace(/\D/g, ''), 10) || 0 : 0;
                if (kind && n > 0) { const o = { metal: 0, crystal: 0, deuterium: 0 }; o[kind] = n; let msu = 0; try { msu = App.Utils.msu(o.metal, o.crystal, o.deuterium); } catch (_) { msu = 0; } h += '<div class="fr"><div class="chip sm" title="Nagroda"><span class="ri"><i class="resourceIcon ' + kind + '"></i></span><span class="val ' + (kind === 'crystal' ? 'c' : kind === 'deuterium' ? 'd' : '') + '" title="' + this._x(n) + '">' + f(n) + '</span>' + (msu ? '<span class="sum" title="Wartość w MSU">≈ ' + f(msu) + ' MSU</span>' : '') + '</div></div>'; }
            }
            this._mount(msg, h);
        } catch (e1) { App.Logger.error('ExpeMark.runAnomaly', e1); } });
    },
    runOther: function(holder) {
        const nodes = holder.querySelectorAll('.rawMessageData[data-raw-messagetype="33"], .rawMessageData[data-raw-messagetype="34"]'); const old = document.getElementById('ogc-33-sum'); if (!nodes.length) { if (old) old.remove(); return; }
        if (!document.getElementById('ogc-em-css')) { const st = document.createElement('style'); st.id = 'ogc-em-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); }
        const f = v => (App.CostPanel && App.CostPanel._f) ? App.CostPanel._f(v) : this._x(v), ri = k => '<span class="ri"><i class="resourceIcon ' + k + '"></i></span>', tot = { metal: 0, crystal: 0, deuterium: 0 }; let n33 = 0;
        const esc = x => String(x == null ? '' : x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
        nodes.forEach(rd => { try {
            const msg = rd.closest('.msg'); if (!msg) return; if (msg.querySelector('.msgHeadItem.delActions') && /Udostępnione przez/i.test(msg.textContent)) return;
            const a = k => rd.getAttribute('data-raw-' + k) || '', txt = ((msg.querySelector('.msgContent') || {}).textContent || ''), mm = /z planety\s*\[?\s*(\d+:\d+:\d+)/i.exec(txt), sco = a('sourceplanetcoordinates') || (mm ? mm[1] : ''), snm = a('sourceplanetname') || (/:16$/.test(sco) ? 'Ekspedycja' : '');
            const p = (nm, co, ty) => (nm ? '<span class="nm">' + esc(nm) + '</span> ' : '') + (co ? '<span class="lab">' + this._gl(co, ty) + '</span>' : ''), route = p(snm, sco, a('sourceplanettype')) + ' <span class="arw">→</span> ' + p(a('targetplanetname'), a('targetplanetcoordinates'), a('targetplanettype')), tg = '<span class="tg" role="button" tabindex="0">Rozwiń ▾</span>';
            const c = this._j(rd, 'data-raw-cargo'), cells = [['metal', ''], ['crystal', 'c'], ['deuterium', 'd']].filter(z => +c[z[0]] > 0).map(z => ri(z[0]) + '<span class="val ' + z[1] + '" title="' + this._x(c[z[0]]) + '">' + f(c[z[0]]) + '</span>').join(''), msu = App.Utils.msu(+c.metal || 0, +c.crystal || 0, +c.deuterium || 0), is33 = rd.getAttribute('data-raw-messagetype') === '33';
            if (is33) { n33++; ['metal', 'crystal', 'deuterium'].forEach(k => { tot[k] += +c[k] || 0; }); }
            this._mount(msg, '<div class="fr"><div class="chip w"' + (is33 ? ' style="--c:#4a86d6"' : '') + '><span class="lab">' + (is33 ? 'Dostawa' : '↩ Powrót floty') + '</span>' + route + '</div></div>' + (cells ? '<div class="fr"><div class="chip sm" title="Ładunek">' + cells + '<span class="sum" title="Wartość w MSU">≈ ' + f(msu) + ' MSU</span></div></div>' : '') + tg);
        } catch (e) { App.Logger.error('ExpeMark.other', e); } });
        if (old) old.remove();   // [55.230] suma dostaw na stronie usunięta
    },
    // [55.230] Zakładka Ekspedycje: pasek „Wyniki dzisiaj” — surowce, antymateria i artefakty (jeśli były) z bieżącego dnia + wartość w MSU (te same dane co mini-kafelki)
    runToday: function(holder) {
        const has = holder.querySelector('.rawMessageData[data-raw-messagetype="41"]'), old = document.getElementById('ogc-today'); if (!has || !this.cardOn()) { if (old) old.remove(); return; }
        const D = App.MiniStats && App.MiniStats.data ? App.MiniStats.data() : null; if (!D) { if (old) old.remove(); return; }
        if (!document.getElementById('ogc-em-css')) { const st = document.createElement('style'); st.id = 'ogc-em-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); }
        const f = v => (App.CostPanel && App.CostPanel._f) ? App.CostPanel._f(v) : this._x(v), ri = k => '<span class="ri"><i class="resourceIcon ' + k + '"></i></span>', c = (k, cls, v) => ri(k) + '<span class="val ' + cls + '" title="' + this._x(v) + '">' + f(v) + '</span>';
        const h = '<div class="fr"><div class="chip w" style="--c:#4a86d6"><span class="lab">Wyniki dzisiaj:</span>' + c('metal', '', D.m) + c('crystal', 'c', D.c) + c('deuterium', 'd', D.d) + (D.dm > 0 ? c('darkmatter', 's', D.dm) : '') + (D.art > 0 ? '<span class="ri art"><resource-icon class="artifact"></resource-icon></span><span class="val c" title="Artefakty">' + this._x(D.art) + '</span>' : '') + '<span class="sum" title="Razem dziś w MSU (surowce + znalezione statki), ' + D.n + ' ekspedycji">≈ ' + f(D.msu) + ' MSU</span></div></div>';
        let el = old; if (!el) { el = document.createElement('div'); el.id = 'ogc-today'; el.className = 'ogc-ec ogc-sum'; }
        if (el.parentNode !== holder || holder.firstElementChild !== el) holder.insertBefore(el, holder.firstChild); if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; }
    },
    // [55.251] Szpieguj: raporty szpiegowskie (dane z data-raw-*: gracz, współrzędne, aktywność, surowce, flota, obrona, szansa przechwycenia, status) i wykryte obce floty (źródło → cel + szansa)
    _pv: function(x) { const t = String(x == null ? '' : x).replace(/\s/g, ''); if (!t || t === '-') return null; const m = /^([\d.,]+)(Mld|G|M|k|K)?$/.exec(t); if (!m) return null; const u = { Mld: 1e9, G: 1e9, M: 1e6, k: 1e3, K: 1e3 }[m[2]]; return u ? parseFloat(m[1].replace(',', '.')) * u : parseInt(m[1].replace(/\D/g, ''), 10) || 0; },
    runSpy: function(holder) {
        const nodes = holder.querySelectorAll('.msg > .rawMessageData[data-raw-counterespionagechance]'); if (!nodes.length) return false;
        if (!document.getElementById('ogc-em-css')) { const st = document.createElement('style'); st.id = 'ogc-em-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); }
        const f = v => (App.CostPanel && App.CostPanel._f) ? App.CostPanel._f(v) : this._x(v), esc = x => String(x == null ? '' : x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), ri = k => '<span class="ri"><i class="resourceIcon ' + k + '"></i></span>';
        const ST = { v: ['urlop', '#8fb4ff'], i: ['nieaktywny', '#a7b2c0'], I: ['długo nieaktywny', '#a7b2c0'], b: ['zbanowany', '#ff7a7a'], o: ['outlaw', '#ffb04a'] };
        nodes.forEach(rd => { try {
            const msg = rd.parentNode, a = k => rd.getAttribute('data-raw-' + k) || '', cell = k => ((msg.querySelector('.msgFilteredHeaderCell_' + k) || {}).textContent || '').trim();
            const res = this._pv(a('resources')), mv = this._pv(a('metal')), cv = this._pv(a('crystal')), dv = this._pv(a('deuterium')), fv = this._pv(a('fleetvalue')), df = this._pv(a('defensevalue')), act = a('activity'), report = res != null || mv != null || cv != null || dv != null || fv != null || df != null || (act && act !== '-');
            const ce = a('counterespionagechance'), age = cell('reportAge'), date = cell('timestamp'), co = a('coordinates'), tm = (m, x) => m ? ' <span class="lab">' + x + '</span>' : '';
            let h = '';
            if (!report) {   // wykryta obca flota
                const links = [...msg.querySelectorAll('.msgContent .txt_link span')].map(e => (e.textContent || '').trim()), sp = a('sourceplayername'), sc = a('sourceplanetcoordinates'), tc = a('targetplanetcoordinates') || co;
                const nmOf = (txt, fallback) => { const m = /^(.*?)\s*\[/.exec(txt || ''); return m && m[1] ? m[1] : fallback; };
                h += '<div class="fr"><div class="chip w" style="--c:#ff5a5a" title="Wykryto obcą flotę w pobliżu Twojej planety"><span class="lab">👁 Wykryta obca flota</span>' + (sp ? '<span class="nm">' + esc(sp) + '</span>' : '') + (sc ? '<span class="lab">' + esc(nmOf(links[0], '')) + ' ' + this._gl(sc, a('sourceplanettype')) + '</span>' : '') + '<span class="arw">→</span><span class="nm">' + esc(nmOf(links[1], 'Twoja planeta')) + '</span> <span class="lab">' + this._gl(tc, a('targetplanettype')) + '</span></div></div>';
                h += '<div class="fr"><div class="chip sm" title="Szansa na przechwycenie sond"><span class="lab">Szansa przechwycenia sond</span><span class="bd" style="--c:' + (+ce >= 100 ? '#ff9f43' : '#9fb4c9') + '">' + esc(ce) + '%</span><span class="sub">' + esc(age) + (date ? ' · ' + esc(date) : '') + '</span></div></div>';
            } else {   // raport szpiegowski
                let stc = ''; try { (JSON.parse(a('playerstatus') || '[]') || []).forEach(c => { const z = ST[c]; if (z) stc += '<span class="bd" style="--c:' + z[1] + '">' + z[0] + '</span>'; }); } catch (_) { /* bez statusów */ }
                h += '<div class="fr"><div class="chip w" style="--c:#4a86d6" title="Raport szpiegowski"><span class="lab">Raport szpiegowski</span><span class="nm">' + esc(a('playername')) + '</span><span class="lab">' + this._gl(co) + '</span>' + stc + '<span class="sub">' + esc(age) + (date ? ' · ' + esc(date) : '') + '</span></div></div>';
                const cells = [['metal', '', mv], ['crystal', 'c', cv], ['deuterium', 'd', dv]].filter(z => z[2] != null).map(z => ri(z[0]) + '<span class="val ' + z[1] + '" title="' + this._x(z[2]) + '">' + f(z[2]) + '</span>').join(''), msu = (mv != null || cv != null || dv != null) ? App.Utils.msu(mv || 0, cv || 0, dv || 0) : (res != null ? res : null);
                let lb = ''; try { const tt = (msg.querySelector('.resourcesTotal') || {}).getAttribute ? msg.querySelector('.resourcesTotal').getAttribute('data-tooltip-title') || '' : '', mm = /href="([^"]*am203=(\d+)[^"]*)"/.exec(tt); if (mm && +mm[2] > 0) lb = '<a class="lootbtn" href="' + esc(mm[1].replace(/&amp;/g, '&')) + '" title="Atakuj z ' + mm[2] + ' D.transp. (zabierze cały łup)">⚔ Łup: ' + mm[2] + ' DT</a>'; } catch (_) { /* bez przycisku */ }
                if (cells || res != null) h += '<div class="fr"><div class="chip sm" title="Surowce na planecie">' + (cells || ('<span class="val">' + f(res) + '</span>')) + (msu != null ? '<span class="sum" title="Wartość w MSU">≈ ' + f(msu) + ' MSU</span>' : '') + (a('loot') && a('loot') !== '-' ? '<span class="bd" style="--c:#8fdc2e" title="Możliwy łup">łup ' + esc(a('loot')) + '</span>' : '') + lb + '</div></div>';
                const bits = []; if (fv != null) bits.push('<span class="chip sm" title="Wartość floty"><span class="lab">⚔ Flota</span><span class="val' + (fv > 0 ? ' l' : ' z') + '">' + f(fv) + '</span></span>'); if (df != null) bits.push('<span class="chip sm" title="Wartość obrony"><span class="lab">🛡 Obrona</span><span class="val' + (df > 0 ? ' l' : ' z') + '">' + f(df) + '</span></span>');
                if (act && act !== '-') bits.push('<span class="chip sm" title="Aktywność na planecie"><span class="lab">Aktywność</span><span class="val' + (/^\d+$/.test(act) && +act <= 15 ? ' l' : ' c') + '">' + esc(act) + '</span></span>'); if (ce && ce !== '-') bits.push('<span class="chip sm" title="Szansa na przechwycenie sond"><span class="lab">Przechwycenie</span><span class="val' + (+ce > 0 ? ' l' : ' z') + '">' + esc(ce) + '%</span></span>');
                if (bits.length) h += '<div class="fr">' + bits.join('') + '</div>';
            }
            let el = msg.querySelector(':scope > .ogc-sp'); if (!el) { el = document.createElement('div'); el.className = 'ogc-ec ogc-sp'; }
            const hdr = msg.querySelector(':scope > .msgFilteredHeaderRow'); if (hdr && el.nextElementSibling !== hdr) msg.insertBefore(el, hdr); else if (!hdr && el.parentNode !== msg) msg.appendChild(el);
            if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; }
            msg.classList.add('ogc-sp-on'); msg.classList.toggle('ogc-sp-det', !report);
        } catch (e) { App.Logger.error('ExpeMark.spy', e); } });
        return true;
    },
    run: function() {
        try {
            if (!this.on()) return; const holder = document.querySelector('.messagesHolder'); if (!holder) { if (!/component=messages/.test(location.search)) document.documentElement.classList.remove('ogc-ec-pre'); return; }   // [55.215] poza wiadomościami reguła ukrywająca oryginały nie wisi
            try { this.runWar(holder); } catch (eW) { App.Logger.error('ExpeMark.runWar', eW); } try { this.runOther(holder); } catch (eO) { App.Logger.error('ExpeMark.runOther', eO); } try { this.runAnomaly(holder); } catch (eA) { App.Logger.error('ExpeMark.runAnomaly', eA); } try { this.runToday(holder); } catch (eT) { App.Logger.error('ExpeMark.runToday', eT); } try { if (this.cardOn() && this.runSpy(holder)) this._pre(); } catch (eS) { App.Logger.error('ExpeMark.runSpy', eS); }
            const nodes = [...holder.querySelectorAll('.rawMessageData[data-raw-messagetype="41"], .rawMessageData[data-raw-messagetype="61"]')]; if (!nodes.length) return;
            this._pre();
            const rec = this._rec(), items = [], card = this.cardOn();
            nodes.forEach(rd => { const x = this._kind(this._j(rd, 'data-raw-resourcesgained')); items.push({ rd: rd, x: x }); if (x && x.v > rec[x.k]) rec[x.k] = x.v; });
            const one = it => {
                const msg = it.rd.closest('.msg'); if (!msg) return; if (msg.querySelector('.msgHeadItem.delActions') && /Udostępnione przez/i.test(msg.textContent)) { msg.classList.add('ogc-ec-open'); return; }   // cudze (udostępnione) raporty zostają w oryginale
                const max = it.x ? rec[it.x.k] : 0, ratio = it.x && max > 0 ? it.x.v / max : 0, t = it.x ? this.TIERS.find(z => ratio >= z[0]) : null, old = msg.querySelector('.ogc-em');
                // znaczek z procentem w nagłówku
                if (!t) { if (old) old.remove(); msg.classList.remove('ogc-em-t'); }
                else { const pct = Math.round(ratio * 100), txt = t[2] + ' · ' + pct + '%'; if (!old || old.textContent !== txt) { if (old) old.remove(); const host = msg.querySelector('.msgTitle') || msg.querySelector('.msgHead'); if (host) { const b = document.createElement('span'); b.className = 'ogc-em'; b.style.setProperty('--c', t[1]); b.textContent = txt; b.title = 'Wynik to ' + pct + '% Twojego rekordu (' + (it.x.k === 'dm' ? 'antymateria' : 'surowce w MSU') + ')'; host.appendChild(b); } } msg.classList.add('ogc-em-t'); msg.style.setProperty('--c', t[1]); }
                // kafelek (wariant A)
                let el = msg.querySelector('.ogc-ec');
                if (!card) { if (el) el.remove(); msg.classList.remove('ogc-ec-on', 'ogc-ec-open'); return; }
                const html = this._card(it.rd, t, ratio), cont = msg.querySelector('.msgContent'); if (!cont) return;
                if (!el) { el = document.createElement('div'); el.className = 'ogc-ec'; el.addEventListener('click', ev => { const g = ev.target.closest('.tg'); if (!g) return; const m = el.closest('.msg'); if (m) { const o = m.classList.toggle('ogc-ec-open'); g.textContent = o ? 'Zwiń ▴' : 'Rozwiń ▾'; } }); el.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.closest && ev.target.closest('.tg')) { ev.preventDefault(); ev.target.click(); } }); }
                if (el.parentNode !== cont.parentNode || el.nextElementSibling !== cont) cont.parentNode.insertBefore(el, cont);
                const open = msg.classList.contains('ogc-ec-open'), sig = html + (open ? '1' : '0'); if (el.dataset.h !== sig) { el.dataset.h = sig; el.innerHTML = html; if (open) { const g = el.querySelector('.tg'); if (g) g.textContent = 'Zwiń ▴'; } }
                msg.classList.add('ogc-ec-on');
            };
            items.forEach(it => { try { one(it); } catch (e1) { this._bad = (this._bad || 0) + 1; App.Logger.error('ExpeMark.msg', e1); } });   // [55.215] błąd w jednym raporcie nie przerywa reszty
            if (this._obs) this._obs.takeRecords();   // własne zmiany DOM nie wywołują kolejnego przebiegu
            if (this._bad > 3) document.documentElement.classList.remove('ogc-ec-pre');
        } catch (e) { this._bad = 99; document.documentElement.classList.remove('ogc-ec-pre'); App.Logger.error('ExpeMark.run', e); }   // błąd → oryginały znów widoczne
    },
    kick: function() { if (this._t) return; this._t = requestAnimationFrame(() => { this._t = 0; this.run(); }); },   // [55.206] następna klatka zamiast 250 ms zwłoki
    _pre: function() { if (!document.getElementById('ogc-em-css')) { const st = document.createElement('style'); st.id = 'ogc-em-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); } document.documentElement.classList.toggle('ogc-ec-pre', this.on() && this.cardOn() && !(this._bad > 3)); },
    setup: function() {
        try {
            if (!this.on()) return; this._pre(); this.kick();
            this._obs = new MutationObserver(ms => { if (ms.every(m => m.target && m.target.closest && m.target.closest('.ogc-ec, .ogc-em, .ogc-bt, #ogc-33-sum, #ogc-today'))) return; this.kick(); }); this._obs.observe(document.getElementById('content') || document.body, { childList: true, subtree: true });
        } catch (e) { App.Logger.error('ExpeMark.setup', e); }
    }
};
