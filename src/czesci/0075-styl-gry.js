// ============================================================
// [55.277] JEDEN STYL dla elementów wstrzykiwanych do strony gry (Carbon + Topaz Glow): przyciski, bloki informacyjne, karty planet, mikro-paski.
//   Nie dotyczy okna / panelu samego skryptu (#customOgamePanelFull i jego okna) — one zostają bez zmian. Selektory z przedrostkiem „html ”, żeby wygrywały ze starszymi regułami.
// ============================================================
App.GameStyle = {
    DOTS: 'radial-gradient(rgba(255,255,255,.08) 1px,transparent 0),radial-gradient(rgba(255,255,255,.08) 1px,transparent 0)',
    btn: function() {
        return 'box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:4px;min-height:24px;padding:3px 7px;border-radius:6px;border:1px solid rgba(56,189,248,.45);outline:none;cursor:pointer;user-select:none;text-decoration:none;white-space:nowrap;'
            + 'font:700 11px/1.15 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#e6f6ff;background-color:#121a24;'
            + 'background-image:' + this.DOTS + ',linear-gradient(180deg,rgba(28,46,68,.92) 0%,rgba(12,18,27,.96) 100%);background-size:6px 6px,6px 6px,100% 100%;background-position:0 0,3px 3px,0 0;'
            + 'box-shadow:0 0 6px rgba(56,189,248,.22),inset 0 1px 0 rgba(255,255,255,.16),inset 0 -1px 2px rgba(0,0,0,.65);transition:border-color .15s ease,box-shadow .15s ease,transform .08s ease,color .15s ease;';
    },
    HOVER: 'color:#fff;border-color:#38bdf8;box-shadow:0 0 12px rgba(56,189,248,.48),0 0 3px rgba(56,189,248,.8),inset 0 1px 0 rgba(255,255,255,.26),inset 0 -1px 2px rgba(0,0,0,.65);',
    PRESS: 'transform:translateY(1px);background-color:#0e151e;box-shadow:0 0 6px rgba(56,189,248,.35),inset 0 2px 5px rgba(0,0,0,.75);',
    ON: 'color:#d9ffe6;border-color:#2fae6a;background-color:#11241c;background-image:radial-gradient(rgba(255,255,255,.06) 1px,transparent 0),radial-gradient(rgba(255,255,255,.06) 1px,transparent 0),linear-gradient(180deg,rgba(24,92,58,.92) 0%,rgba(11,26,19,.96) 100%);box-shadow:0 0 9px rgba(47,174,106,.42),inset 0 1px 0 rgba(255,255,255,.16),inset 0 -1px 2px rgba(0,0,0,.65);',
    info: function() {
        return 'box-sizing:border-box;border-radius:6px;border:1px solid rgba(56,189,248,.34);color:#dcebf7;background-color:#101720;'
            + 'background-image:radial-gradient(rgba(255,255,255,.05) 1px,transparent 0),radial-gradient(rgba(255,255,255,.05) 1px,transparent 0),linear-gradient(180deg,rgba(22,35,52,.88) 0%,rgba(11,16,24,.95) 100%);background-size:6px 6px,6px 6px,100% 100%;background-position:0 0,3px 3px,0 0;'
            + 'box-shadow:0 0 8px rgba(56,189,248,.14),inset 0 1px 0 rgba(255,255,255,.1),inset 0 -1px 2px rgba(0,0,0,.65);';
    },
    card: function() {
        return 'background-color:#121a24;background-image:radial-gradient(rgba(255,255,255,.07) 1px,transparent 0),radial-gradient(rgba(255,255,255,.07) 1px,transparent 0),linear-gradient(180deg,rgba(25,41,61,.9) 0%,rgba(11,17,25,.96) 100%);background-size:6px 6px,6px 6px,100% 100%;background-position:0 0,3px 3px,0 0;'
            + 'border:1px solid rgba(56,189,248,.28);border-radius:8px;box-shadow:0 0 8px rgba(56,189,248,.1),inset 0 1px 0 rgba(255,255,255,.12);transition:border-color .15s ease,box-shadow .15s ease;';
    },
    css: function() {
        const B = this.btn(), H = this.HOVER, P = this.PRESS, O = this.ON;
        const btns = ['html .ogc-goal-add', 'html #ogc-keys-bar button', 'html #ogc-pp .otb a', 'html #ogc-pp .gb .ogc-gpb', 'html #technologydetails .ogc-act i'];
        return btns.map(s => s + '{' + B + '}').join('')
            + btns.map(s => s + ':hover{' + H + '}').join('') + btns.map(s => s + ':active{' + P + '}').join('')
            + 'html .ogc-goal-add.on,html #ogc-pp .otb a.on{' + O + '}'
            // warianty rozmiarów (zachowują dotychczasowy układ)
            + 'html #ogc-keys-bar button{flex-direction:column;gap:2px;min-width:64px;max-width:120px;padding:6px 10px}'
            + 'html #ogc-pp .otb a{min-height:0;padding:0;gap:0}'
            + 'html #ogc-pp .gb .ogc-gpb{min-height:0;padding:1px 5px;font-size:11px}'
            + 'html #technologydetails .ogc-act i{min-height:0;padding:0;border-radius:6px;height:22px;box-shadow:0 0 5px rgba(56,189,248,.2),inset 0 1px 0 rgba(255,255,255,.14)}html #technologydetails .ogc-act i.on{' + O + '}html #technologydetails .ogc-act i.off{opacity:.3}'
            // bloki informacyjne
            + 'html #ogc-cp,html #ogc-goal-pop{' + this.info() + '}'
            + 'html #ogc-cp .c,html #ogc-cp .f span,html #ogc-cp .hc{background:rgba(15,23,42,.55);border:1px solid rgba(148,163,184,.14)}'
            // karty planet i księżyców (panel planet, tryb o) + kafle
            + 'html #ogc-pp .r.o .zl,html #ogc-pp .r.o .zr,html #ogc-pp .tile{' + this.card() + '}'
            + 'html #ogc-pp .r.o .zl:hover,html #ogc-pp .r.o a.zr:hover,html #ogc-pp .tile:hover,html #ogc-pp .r.o .zl:has(.opl.on),html #ogc-pp .tile.cur{border-color:#38bdf8;box-shadow:0 0 14px rgba(56,189,248,.38),inset 0 1px 0 rgba(255,255,255,.22)}'
            + 'html #ogc-pp .r.o .zr:has(.omo.on),html #ogc-pp .r.o .zl:has(.omo.on){border:1px solid #2fae6a;background-color:#10241b;background-image:linear-gradient(180deg,rgba(24,92,58,.92) 0%,rgba(11,26,19,.97) 100%);box-shadow:0 0 12px rgba(47,174,106,.48),inset 0 1px 0 rgba(255,255,255,.18)}'
            // panel kosztów: większe, równe komórki i czytelne odstępy
            + 'html #ogc-cp{padding:8px 8px 7px}html #ogc-cp .h,html #ogc-cp .r{grid-template-columns:34px repeat(3,minmax(0,1fr));gap:4px}html #ogc-cp .r{margin-top:4px}html #ogc-cp .h{margin-bottom:5px}'
            + 'html #ogc-cp .c,html #ogc-cp .hc{height:24px;border-radius:6px;font-size:12px}html #ogc-cp .hc{font-weight:800;color:#bfe9ff;background:rgba(56,189,248,.1);border-color:rgba(56,189,248,.28)}'
            + 'html #ogc-cp .r:last-of-type{margin-top:7px;padding-top:6px;border-top:1px solid rgba(148,163,184,.2)}html #ogc-cp .ic{height:24px}'
            + 'html #ogc-cp .f{gap:5px;margin-top:8px}html #ogc-cp .f span{height:24px;padding:0 10px;border-radius:6px;font-size:12px}'
            + 'html #ogc-cp .f .w{flex:1 1 100%;justify-content:center;background:rgba(251,191,36,.1);border-color:rgba(251,191,36,.45);color:#fde9b0}'
            // księżyce w panelu planet: stała szerokość (bez poszerzania przy statkach / surowcach)
            + 'html #ogc-pp .r.o .zr{width:78px;min-width:78px;max-width:78px;overflow:hidden}'
            // kafel statystyk dnia pod menu i podsumowanie konta pod planetami
            + 'html #ogc-mini,html #ogc-pp .rcp{' + this.info() + '}html #ogc-mini:hover{border-color:#38bdf8;box-shadow:0 0 14px rgba(56,189,248,.38),inset 0 1px 0 rgba(255,255,255,.18)}'
            + 'html #ogc-mini .t,html #ogc-pp .rcp .rr{background:rgba(15,23,42,.55);border:1px solid rgba(148,163,184,.14);border-radius:5px}html #ogc-pp .rcp .rr{padding:0 6px}'
            + 'html #ogc-mini h3{color:#7dd3fc}'
            // komunikaty (toasty / paski informacyjne) — pozycja zostaje inline, wygląd stąd
            + 'html .ogc-toast{' + this.info() + 'padding:8px 14px;border-radius:8px;border-color:rgba(56,189,248,.5);color:#e6f6ff;font:700 12px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 0 14px rgba(56,189,248,.35),0 6px 24px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.14)}'
            + 'html .ogc-toast.warn{border-color:rgba(251,191,36,.6);color:#fde9b0;box-shadow:0 0 14px rgba(251,191,36,.32),0 6px 24px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.14)}'
            + 'html .ogc-toast.ok{border-color:#2fae6a;color:#d9ffe6;box-shadow:0 0 14px rgba(47,174,106,.4),0 6px 24px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.14)}'
            + 'html .ogc-toast.bad{border-color:rgba(248,113,113,.6);color:#ffd5d5;box-shadow:0 0 14px rgba(248,113,113,.32),0 6px 24px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.14)}'
            // pasek ładowania panelu planet
            + 'html #ogc-pp .opg{height:3px;background:rgba(15,23,42,.9);border-radius:999px;box-shadow:0 0 0 1px rgba(148,163,184,.14)}html #ogc-pp .opg u{background:linear-gradient(90deg,#38bdf8,#7dd3fc);box-shadow:0 0 8px rgba(56,189,248,.7);border-radius:999px}'
            // mikro-paski surowców
            + 'html #ogc-pp .r.o .ores i,html #ogc-pp .res i{border-radius:999px;overflow:hidden;background:rgba(15,23,42,.9);box-shadow:0 0 0 1px rgba(148,163,184,.14)}html #ogc-pp .r.o .ores u,html #ogc-pp .res u{border-radius:999px}';
    },
    // [55.279] kolory znaczników lotów przy panelu planet = kolory z listy zdarzeń gry (friendly / neutral / hostile), jeśli gra je ma na stronie; inaczej wartości domyślne gry
    fx: function() {
        const rd = (sel, def) => { try { const e = document.querySelector(sel); const c = e && getComputedStyle(e).color; return c && c !== 'rgba(0, 0, 0, 0)' ? c : def; } catch (_) { return def; } };
        const fr = rd('#eventContent .friendly, #eventContent .eventFleet .friendly, .eventFleet .friendly', '#99cc00'), ne = rd('#eventContent .neutral, .eventFleet .neutral', '#f48406'), ho = rd('#eventContent .hostile, .eventFleet .hostile', '#ff3b3b');
        return 'html #ogc-pp .ag.o,html #ogc-pp .ag.b{color:' + fr + '}html #ogc-pp .ag.t{color:' + ne + '}html #ogc-pp .ag.h{color:' + ho + '}';
    },
    inject: function() {
        try { let st = document.getElementById('ogc-gs-css'); const c = this.css() + this.fx(); if (!st) { st = document.createElement('style'); st.id = 'ogc-gs-css'; (document.head || document.documentElement).appendChild(st); } if (st.textContent !== c) st.textContent = c; } catch (_) { /* bez ujednoliconego stylu */ }
    }
};
App.GameStyle.inject(); setInterval(() => App.GameStyle.inject(), 6000);
