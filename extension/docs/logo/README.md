# Logo MultiTool

Planeta z pierścieniem (mapa planet) i złotą strzałką floty na ciemnym zaokrąglonym kwadracie („Nebula Command”).

## Kolory
- tło `#060c16` / `#0b1524`, planeta cyjan `#3fd8ea`, pierścień fiolet `#a97bff` → cyjan, flota złoto `#f2c14e`.

## Pliki (`extension/src/icons/`)
- `icon.svg` — główne logo (128×128, gładkie gradienty) → PNG 48, 128, 256, 512.
- `icon-small.svg` — uproszczone, grube kształty, bez gradientów → PNG 16 i 32.
- `icon-mono.svg` — jednokolorowe (czarne, przezroczyste tło); do pasków, Safari, kontekstów monochromatycznych (kolor ustaw filtrem/maską).
- `icon-16/32/48/128/256/512.png`, `icon-mono-128.png` — wygenerowane.

## Zasady użycia
Zachowaj margines min. 1/8 szerokości, nie rozciągaj, nie zmieniaj kolorów; poniżej 48 px używaj `icon-small`; na jasnym tle logo ma własne ciemne tło, więc nie wymaga obwódki.

## Generowanie PNG i podglądu
Z katalogu głównego repo: `node extension/tools/icons/render-icons.js` (Playwright + Chromium; zapisuje PNG oraz `docs/logo/podglad.png`).
