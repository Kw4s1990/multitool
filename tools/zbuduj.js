#!/usr/bin/env node
// Składa skrypt z części w src/czesci/ (kolejność = nazwy plików) do OGame_Live_Monitor_PRO.user.js w katalogu głównym.
// Bez minifikacji i bez przekształceń: zwykłe sklejenie tekstu (wymóg Greasy Fork — kod czytelny).
// Użycie: node tools/zbuduj.js            — buduje
//         node tools/zbuduj.js --sprawdz  — tylko sprawdza, czy zbudowany plik jest aktualny (kod 1, gdy nie)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'src', 'czesci'), OUT = path.join(ROOT, 'OGame_Live_Monitor_PRO.user.js');
const files = fs.readdirSync(DIR).filter((f) => /^\d{4}-.+\.js$/.test(f)).sort();
const parts = files.map((f) => fs.readFileSync(path.join(DIR, f), 'utf8'));
parts.forEach((p, i) => { if (p && !p.endsWith('\n') && i < parts.length - 1) { console.error(`✖ ${files[i]} nie kończy się znakiem nowej linii`); process.exit(1); } });
const out = parts.join('');
// @version w nagłówku = wersja zapasowa w SCRIPT_VERSION (gdy menedżer skryptów nie poda GM_info)
const v = (/^\/\/ @version\s+(\S+)/m.exec(out) || [])[1], sv = (/const SCRIPT_VERSION = [^;]*'([^']+)';/.exec(out) || [])[1];
if (v !== sv) { console.error(`✖ @version (${v}) ≠ wersja zapasowa w SCRIPT_VERSION (${sv})`); process.exit(1); }
if (process.argv.includes('--sprawdz')) {
    const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
    if (cur !== out) { console.error('✖ OGame_Live_Monitor_PRO.user.js nie odpowiada częściom w src/czesci/ — uruchom: node tools/zbuduj.js'); process.exit(1); }
    console.log(`✔ zbudowany plik aktualny (${v}, ${files.length} części)`); process.exit(0);
}
fs.writeFileSync(OUT, out);
console.log(`✔ zbudowano ${path.basename(OUT)}: wersja ${v}, ${files.length} części, ${out.split('\n').length - 1} linii`);
