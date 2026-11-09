    // ============================================================
    // LAUNCHER — tryb uruchamiania i pozycji panelu
    //   Tryb BUBBLE (domyślny): panel fixed+draggable, minimize → bubble
    //   Tryb MENU:  przycisk w #menuTable; panel wstrzykiwany do #middle
    //               (654px, normalny flow DOM)
    // ============================================================
    App.Features.Launcher = {

        setup: function() {
            App.Features.Launcher.applyMode();
        },

        applyMode: function() {
            // Panel zawsze latający; minimalizacja (bubble/menu) niezależna. Migracja starego stanu.
            App.Storage.setRaw('ogc_panel_pos', 'floating');
            App.Storage.setRaw('ogc_launcher_mode', false);

            let minMode = App.Storage.getRaw('ogc_minimize_mode', 'bubble'); // 'bubble' | 'menu'
            let panel   = document.getElementById('customOgamePanelFull');
            let bubble  = App.State.ui && App.State.ui.bubble;

            App.State.isMiniView = App.Storage.getBool('ogame_panel_mini_view');
            if (panel) {
                let _minBtn = panel.querySelector('button[title="Minimalizuj do przycisku"]');
                if (_minBtn) _minBtn.style.display = '';
                let _vBtn = panel.querySelector('#ogc-header-right button:first-child');
                if (_vBtn) { _vBtn.style.display = ''; _vBtn.innerText = App.State.isMiniView ? App.I18N.t('btnFull') : App.I18N.t('btnMini'); }
                panel.style.minWidth = App.State.isMiniView ? 'min(320px, calc(100vw - 12px))' : 'min(400px, calc(100vw - 12px))';
                if (!panel.style.width || panel.style.width === '100%' || panel.style.width.indexOf('%') !== -1) {
                    panel.style.width = App.State.isMiniView ? 'min(400px, calc(100vw - 12px))' : 'min(580px, calc(100vw - 12px))';
                }
            }
            if (minMode === 'bubble') {
                let sz = parseInt(App.Storage.getRaw('ogc_bubble_size', '42')) || 42;
                App.Features.Launcher.applyBubbleSize(sz);
            } else if (bubble) {
                bubble.style.display = 'none';
            }

            // Przycisk "MultiTool" w menu — tylko gdy minimalizacja do menu
            if (minMode === 'menu') App.Features.Launcher.injectMenuButton();
            else App.Features.Launcher.removeMenuButton();

            if (App.State.ui && App.State.ui.content && App.Core && App.Core.engine) {
                App.Core.engine(true);
            }
        },

        applyBubbleSize: function(sz) {
            let bubble = App.State.ui && App.State.ui.bubble;
            if (!bubble) return;
            bubble.style.width    = sz + 'px';
            bubble.style.height   = sz + 'px';
            bubble.style.fontSize = Math.max(8, Math.round(sz * 0.24)) + 'px';
        },

        // Wstrzyknij <li> do #menuTable
        injectMenuButton: function() {
            if (document.getElementById('ogc-menu-li')) return;
            let menuTable = document.querySelector('#menuTable');
            if (!menuTable) return;

            let li = document.createElement('li');
            li.id  = 'ogc-menu-li';
            li.innerHTML = `
                <span class="menu_icon">
                    <div id="ogc-menu-icon"
                         style="width:27px;height:27px;display:flex;align-items:center;justify-content:center;
                                cursor:pointer;background:linear-gradient(to bottom,#0b1524 50%,#000 50%);
                                border-radius:4px;color:#5b9dff;font-size:13px;font-weight:700;
                                transition:color 0.15s,box-shadow 0.15s;"
                         title="MultiTool — pokaż/ukryj panel">MT</div>
                </span>
                <a class="menubutton" href="javascript:void(0);" style="cursor:pointer;">
                    <span class="textlabel" style="font-size:10px;">MultiTool</span>
                </a>`;

            let icon = li.querySelector('#ogc-menu-icon');
            icon.onmouseover = () => { icon.style.color = '#f2c14e'; icon.style.boxShadow = '0 0 6px rgba(242,193,78,0.5)'; };
            icon.onmouseout  = () => { icon.style.color = '#5b9dff'; icon.style.boxShadow = 'none'; };

            li.addEventListener('click', (e) => {
                e.stopPropagation();
                let panel = document.getElementById('customOgamePanelFull');
                if (!panel) return;
                let visible = panel.style.display !== 'none';
                panel.style.display = visible ? 'none' : 'flex';
                App.Storage.setRaw('ogame_panel_minimized', visible ? 'true' : 'false');
                icon.style.color = visible ? '#5d7188' : '#5b9dff';
            });

            menuTable.appendChild(li);

            // Sync ikony z aktualnym stanem
            if (App.Storage.getRaw('ogame_panel_minimized') === 'true') {
                let panel = document.getElementById('customOgamePanelFull');
                if (panel) panel.style.display = 'none';
                icon.style.color = '#5d7188';
            }
        },

        removeMenuButton: function() {
            let li = document.getElementById('ogc-menu-li');
            if (li) li.remove();
        }
    };

