#!/usr/bin/env node
// Wariant skryptu do aktualizacji przez GitHub (wydania): ten sam kod, tylko @updateURL / @downloadURL wskazują na „najnowsze wydanie”
// w repozytorium zamiast na Greasy Fork. Powstają dwa pliki w dist-gh/:
//   OGame_Live_Monitor_PRO.user.js  — pełny skrypt (to instalujesz; Tampermonkey / Violentmonkey sprawdzają wersję sami)
//   OGame_Live_Monitor_PRO.meta.js  — tylko blok nagłówka (lekkie sprawdzanie wersji)
// Wersja dla Greasy Fork (OGame_Live_Monitor_PRO.user.js w katalogu głównym) zostaje bez zmian — Greasy Fork nie lubi obcych adresów aktualizacji.
// Użycie: node tools/wariant-github.js [owner/repo]   (domyślnie: Kw4s1990/multitool albo zmienna GITHUB_REPOSITORY)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'OGame_Live_Monitor_PRO.user.js'), OUT = path.join(ROOT, 'dist-gh');
const repo = process.argv[2] || process.env.GITHUB_REPOSITORY || 'Kw4s1990/multitool';
const base = `https://github.com/${repo}/releases/latest/download/`;
let s = fs.readFileSync(SRC, 'utf8');
const m = /^\/\/ ==UserScript==[\s\S]*?^\/\/ ==\/UserScript==/m.exec(s);
if (!m) { console.error('✖ brak bloku ==UserScript== w skrypcie'); process.exit(1); }
let head = m[0];
head = head.replace(/^\/\/ @downloadURL.*\n?/m, '').replace(/^\/\/ @updateURL.*\n?/m, '');
head = head.replace(/^\/\/ ==\/UserScript==/m, `// @downloadURL  ${base}OGame_Live_Monitor_PRO.user.js\n// @updateURL    ${base}OGame_Live_Monitor_PRO.meta.js\n// ==/UserScript==`);
// @connect do GitHuba (sprawdzanie wersji w skrypcie) nie jest potrzebne: menedżer skryptów sam pobiera aktualizacje
const full = s.replace(m[0], head);
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'OGame_Live_Monitor_PRO.user.js'), full);
fs.writeFileSync(path.join(OUT, 'OGame_Live_Monitor_PRO.meta.js'), head + '\n');
const v = (/^\/\/ @version\s+(\S+)/m.exec(head) || [])[1];
console.log(`✔ wariant GitHub ${v}: dist-gh/OGame_Live_Monitor_PRO.user.js (${full.length} znaków) + .meta.js — adresy: ${base}…`);
