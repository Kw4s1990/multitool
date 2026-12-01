// Składa instrukcję MultiTool: styl z poradnika czatu + body.html; {{nazwa}} → obraz z img/nazwa.png (jeśli plik jest), inaczej znika.
const fs = require('fs'), path = require('path');
const css = (fs.readFileSync(path.join(__dirname, '..', '..', 'ogame-mt-czat', 'poradnik', 'szablon.html'), 'utf8').match(/<style>[\s\S]*?<\/style>/) || [''])[0];
let body = fs.readFileSync(path.join(__dirname, 'body.html'), 'utf8'), used = [], missing = [];
body = body.replace(/\{\{(\w+)\}\}/g, (_, k) => { const f = path.join(__dirname, 'img', k + '.png'); if (!fs.existsSync(f)) { missing.push(k); return ''; } used.push(k); return '<img src="data:image/png;base64,' + fs.readFileSync(f).toString('base64') + '" alt="' + k.replace(/^mt_/, '').replace(/_/g, ' ') + '">'; });
const html = '<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MultiTool – poradnik krok po kroku</title>\n' + css + '</head><body><div class="w">\n' + body + '\n</div></body></html>';
fs.writeFileSync(path.join(__dirname, 'MultiTool_poradnik.html'), html);
console.log('zapisano', html.length, 'B; obrazy:', used.length, 'brak:', missing.join(', ') || '—');
