    // ============================================================
    // SHOP — nakładka na stronę sklepu OGame
    //   setup   — uruchamia observer na stronę sklepu
    //   inject  — wstrzykuje badge z ilością surowca + ostrzeżenie magazynu
    // ============================================================
    App.Features.Shop = {

        // URL do konkretnej paczki surowca w sklepie OGame.
        // Używane przez badge "📦 N×" w panelu (liczenie paczek + przekierowanie do sklepu).
        _shopUrl: function(uuid) {
            let base = window.location.origin + window.location.pathname.replace(/index\.php.*/, '');
            return `${base}index.php?page=ingame&component=shop#category=d8d49c315fa620d9c7f1f19963970dea59a0e3be&item=${uuid}&page=shop&panel1-1=`;
        },

        _shopUrls: {
            metal:   '859d82d316b83848f7365d21949b3e1e63c7841f',
            crystal: 'bb2f6843226ef598f0b567b92c51b283de90aa48',
            deuter:  'cb72ed207dd871832a850ee29f1c1f83aa3f4f36',
        },
    };

    // CSS dla badge paczek w panelu (podświetlenie najlepszej paczki)
    (function() {
        const s = document.createElement('style');
        s.textContent = `
            @keyframes ogc-shop-best-pulse {
                0%,100% { box-shadow: 0 0 4px var(--ogc-best-c,#fff), 0 0 8px var(--ogc-best-c,#fff); }
                50%      { box-shadow: 0 0 7px var(--ogc-best-c,#fff), 0 0 16px var(--ogc-best-c,#fff); }
            }
        `;
        document.head.appendChild(s);
    })();

