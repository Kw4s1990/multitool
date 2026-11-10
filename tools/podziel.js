#!/usr/bin/env node
// Jednorazowy podział skryptu na części wg nagłówków sekcji najwyższego poziomu:
//   // ============   ← linia otwierająca (wcięcie ≤ 4 spacje)
//   // TYTUŁ — opis
//   // ============
// Tnie wyłącznie na granicach linii, więc złożenie części (tools/zbuduj.js) daje plik identyczny bajt w bajt.
// Użycie: node tools/podziel.js plik.user.js katalog_docelowy
const fs = require('fs'), path = require('path');
const [, , src, dir] = process.argv;
const lines = fs.readFileSync(src, 'utf8').split(/(?<=\n)/);
const BAR = /^ {0,4}\/\/ ?={20,}\s*$/, TITLE = /^ {0,4}\/\/ ?(?!={4})\s*(\S.*?)\s*$/;
const PL = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z' };
const slug = (s) => s.toLowerCase().replace(/[ąćęłńóśźż]/g, (c) => PL[c]).replace(/\[v[\d.]+\]\s*/g, '').split(/\s[—–-]\s|\(|:/)[0].replace(/[„”"']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40).replace(/-$/, '') || 'czesc';
const parts = []; let cur = { name: 'naglowek', lines: [] };
for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    // początek sekcji: kreska, a pod nią tytuł (nie kreska) — poprzednia linia NIE jest kreską (to byłaby kreska zamykająca)
    if (i > 0 && BAR.test(l) && !BAR.test(lines[i - 1]) && lines[i + 1] && TITLE.test(lines[i + 1]) && !BAR.test(lines[i + 1])) {
        parts.push(cur); cur = { name: slug(TITLE.exec(lines[i + 1])[1]), lines: [] };
    }
    cur.lines.push(l);
}
parts.push(cur);
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const used = {};
parts.forEach((p, i) => {
    let n = p.name; used[n] = (used[n] || 0) + 1; if (used[n] > 1) n += '-' + used[n];
    const file = `${String((i + 1) * 10).padStart(4, '0')}-${n}.js`;
    fs.writeFileSync(path.join(dir, file), p.lines.join(''));
    console.log(file.padEnd(56), String(p.lines.length).padStart(5), 'linii');
});
