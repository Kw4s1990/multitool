// Renderuje PNG z SVG: node extension/tools/icons/render-icons.js
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, process.cwd()] }));
const icons = path.join(__dirname, '..', '..', 'src', 'icons');
const docs = path.join(__dirname, '..', '..', 'docs', 'logo');
const svg = f => fs.readFileSync(path.join(icons, f), 'utf8');
const jobs = [ // [plik svg, rozmiar, wyjście]
  ['icon-small.svg', 16, 'icon-16.png'], ['icon-small.svg', 32, 'icon-32.png'],
  ['icon.svg', 48, 'icon-48.png'], ['icon.svg', 128, 'icon-128.png'],
  ['icon.svg', 256, 'icon-256.png'], ['icon.svg', 512, 'icon-512.png'],
  ['icon-mono.svg', 128, 'icon-mono-128.png'],
];
async function shot(page, markup, size, out, bg) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:${bg || 'transparent'}"><div id="x" style="width:${size}px;height:${size}px">${markup}</div></body></html>`);
  await page.evaluate(s => { const e = document.querySelector('#x svg'); e.setAttribute('width', s); e.setAttribute('height', s); }, size);
  await page.locator('#x').screenshot({ path: out, omitBackground: true });
}
(async () => {
  const b = await chromium.launch(); const page = await b.newPage({ deviceScaleFactor: 1 });
  for (const [f, s, o] of jobs) await shot(page, svg(f), s, path.join(icons, o));
  // arkusz podglądowy
  const cell = (bg, fg, label, items) => `<div style="background:${bg};padding:16px 20px;color:${fg};font:12px sans-serif"><div style="margin-bottom:8px">${label}</div><div style="display:flex;align-items:flex-end;gap:20px">${items}</div></div>`;
  const im = (f, s, extra='') => `<img src="data:image/png;base64,${fs.readFileSync(path.join(icons, f)).toString('base64')}" width="${s}" height="${s}" style="${extra}">`;
  const row = bgc => [16,32,48,128].map(s => im(`icon-${s}.png`, s)).join('') + im('icon-mono-128.png', 128, bgc==='#fff'?'':'filter:invert(1)');
  const zoom = [16,32].map(s => im(`icon-${s}.png`, s*8, 'image-rendering:pixelated')).join('');
  const html = `<body style="margin:0;display:inline-block">${cell('#f3f5f8','#222','Jasne tło: 16 / 32 / 48 / 128 / mono',row('#fff'))}${cell('#060c16','#9fb',"Ciemne tło: 16 / 32 / 48 / 128 / mono",row('#000'))}${cell('#2a2f3a','#ccc','16 px i 32 px powiększone x8',`<div style="display:flex;gap:20px;align-items:flex-end">${zoom}</div>`)}</body>`;
  await page.setViewportSize({ width: 900, height: 900 });
  await page.setContent(html);
  await page.locator('body').screenshot({ path: path.join(docs, 'podglad.png') });
  await b.close(); console.log('OK');
})();
