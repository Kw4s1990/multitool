// ============================================================
// TRYB MINI — [55.147] naprawdę mały: panel 340 px, czcionki 8–10 px, niższe sekcje i kafelki.
// Klasa .ogc-mini na panelu (z App.State.isMiniView) + własny arkusz. Wersja i znaczek PC/Telefon zostają widoczne.
// ============================================================
App.Mini = {
    P: '#customOgamePanelFull.ogc-mini',
    css: function() {
        const P = this.P;
        return ''
        + P + '{--sec-h:26px;--sec-pad:0 6px}'
        + P + ' #ogc-header{height:34px!important;gap:5px!important}'
        + P + ' .ogc-t-name{font-size:11px!important}' + P + ' .ogc-t-ver{font-size:9px!important;opacity:.6!important;margin-left:3px!important}'
        + P + ' #ogc-env-badge{margin-left:3px!important;padding:0 4px!important;font-size:8px!important;line-height:14px!important}'
        + P + ' #ogc-server-time{font-size:9px!important;margin-left:4px!important;padding:1px 4px!important}'
        + P + ' #ogc-header-right{gap:3px!important}' + P + ' #ogc-header-right button{padding:0 5px!important;font-size:9px!important;min-height:0!important}'
        + P + ' #ogc-header-right button:last-child{padding:0!important;width:22px}'
        + P + ' #ogc-tbg{padding:3px 4px 2px;gap:2px}' + P + ' #ogc-tbg button{min-height:22px;font-size:9px}'
        + P + ' .ogc-toolbar{gap:2px;padding:2px 4px}' + P + ' .ogc-toolbar button{padding:1px 4px;font-size:9px;min-width:0}'
        + P + ' .ogc-toolbar.ogc-tbg-on > button{flex-basis:70px!important;font-size:9px!important;padding-left:3px!important;padding-right:3px!important}'
        + P + ' #ogc-dash{padding:4px 4px 2px}' + P + ' #ogc-dash .grid{gap:3px}'
        + P + ' #ogc-dash .tile{min-height:0;padding:3px 6px}' + P + ' #ogc-dash .tile .h{font-size:9px;gap:4px}'
        + P + ' #ogc-dash .tile .v{font-size:14px;margin-top:1px}' + P + ' #ogc-dash .tile .s{font-size:8px;margin-top:1px;line-height:1.25}' + P + ' #ogc-dash .tile .s+.s{display:none}'
        + P + ' #ogc-dash .alert{padding:4px 6px;margin-bottom:3px}' + P + ' #ogc-dash .alert b{font-size:9px}' + P + ' #ogc-dash .alert span{font-size:8px}' + P + ' #ogc-dash .foot{margin-top:3px;font-size:8px}'
        + P + ' .ogc-section-header,' + P + ' .group-header{font-size:10px!important;padding-top:3px!important;padding-bottom:3px!important}'
        + P + ' table,' + P + ' td,' + P + ' th,' + P + ' input,' + P + ' select,' + P + ' label,' + P + ' .ogc-section-body{font-size:9px!important}'
        + P + ' td,' + P + ' th{padding-top:1px!important;padding-bottom:1px!important}'
        + P + ' input,' + P + ' select{padding:1px 3px!important;min-height:0!important;height:20px!important}';
    },
    apply: function(panel) {
        panel = panel || document.getElementById('customOgamePanelFull'); if (!panel) return;
        panel.classList.toggle('ogc-mini', !!App.State.isMiniView);
        if (!document.getElementById('ogc-mini-style')) { const st = document.createElement('style'); st.id = 'ogc-mini-style'; st.textContent = this.css(); (document.head || document.documentElement).appendChild(st); }
    }
};
