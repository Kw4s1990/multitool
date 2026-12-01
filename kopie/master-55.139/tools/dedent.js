#!/usr/bin/env node
// Narzędzie jednorazowe: zdejmuje jeden poziom wcięcia (4 spacje) z kodu wewnątrz opakowania (function(){ … })() w src/czesci.
// Parser acorn wskazuje wieloliniowe stringi, szablony (`…`) i komentarze blokowe — ICH LINII NIE RUSZA (treść HTML/CSS zostaje bajt w bajt).
// Użycie: node tools/dedent.js --sprawdz   (pokazuje, ile bajtów zyska)    node tools/dedent.js --wykonaj
const fs = require('fs'), path = require('path'), acorn = require(path.join(__dirname, '..', 'node_modules', 'acorn'));
const DIR = path.join(__dirname, '..', 'src', 'czesci'), files = fs.readdirSync(DIR).filter(f => /^\d{4}-.+\.js$/.test(f)).sort();
const parts = files.map(f => fs.readFileSync(path.join(DIR, f), 'utf8')), all = parts.join(''), starts = []; { let o = 0; parts.forEach(p => { starts.push(o); o += p.length; }); }
const prot = [];   // [start, end) fragmenty zawierające znak nowej linii — linie zaczynające się W ŚRODKU takiego fragmentu są nietykalne
acorn.parse(all, { ecmaVersion: 'latest', allowHashBang: true, onToken: t => { if (t.end - t.start > 1 && all.slice(t.start, t.end).includes('\n')) prot.push([t.start, t.end]); }, onComment: (b, tx, s, e) => { if (all.slice(s, e).includes('\n')) prot.push([s, e]); } });
prot.sort((a, b) => a[0] - b[0]);
const inProt = (() => { let i = 0; return off => { while (i < prot.length && prot[i][1] <= off) i++; for (let j = i; j < prot.length && prot[j][0] < off; j++) if (off > prot[j][0] && off < prot[j][1]) return true; return false; }; })();
let saved = 0, lines = 0; const out = parts.map((p, i) => { let o = 0; return p.split('\n').map((ln, k, arr) => { const off = starts[i] + o; o += ln.length + 1;
    if (ln.startsWith('    ') && !inProt(off)) { saved += 4; lines++; return ln.slice(4); } return ln; }).join('\n'); });
console.log('linii: ' + lines + ', oszczędność: ' + Math.round(saved / 1024) + ' KB');
// Dowód równoważności: strumień tokenów (typ + wartość, w tym treść szablonów i stringów) i tekst komentarzy muszą być IDENTYCZNE przed i po
const sig = code => { const tk = [], cc = []; acorn.parse(code, { ecmaVersion: 'latest', allowHashBang: true, onToken: t => tk.push(t.type.label + '\u0001' + (t.value === undefined ? '' : (t.value && t.value.raw) || String(t.value))), onComment: (b, tx) => cc.push(tx) }); return tk.join('\u0002') + '\u0003' + cc.join('\u0002'); };
const same = sig(all) === sig(out.join('')); console.log('tokeny i komentarze identyczne po zmianie: ' + same); if (!same) { console.error('✖ NIE zapisuję'); process.exit(1); }if (process.argv.includes('--wykonaj')) { out.forEach((t, i) => { if (t !== parts[i]) fs.writeFileSync(path.join(DIR, files[i]), t); }); console.log('zapisano'); }
