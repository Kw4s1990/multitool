#!/usr/bin/env node
// Buduje JEDNĄ uniwersalną wtyczkę (Chrome/Edge/Brave/Kiwi, Firefox >=128, Safari przez konwerter): extension/dist-ext/universal/ + multitool-<wersja>.zip
// Użycie: node extension/tools/build-ext.js [--test] [--no-zip]
//   --test : dodatkowo buduje dist-ext/chrome-test (host_permissions += http://127.0.0.1/*) tylko do testów.
// Userscript (OGame_Live_Monitor_PRO.user.js) jest tylko czytany — na początku kopiowany do pamięci.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), cp = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const EXT = path.join(ROOT, 'extension');
const SRC = path.join(EXT, 'src');
const OUT = path.join(EXT, 'dist-ext');
const args = new Set(process.argv.slice(2));

// 1) kopia userscriptu (jednorazowy odczyt do pamięci)
const raw = fs.readFileSync(path.join(ROOT, 'OGame_Live_Monitor_PRO.user.js'), 'utf8');
const hdr = /\/\/ ==UserScript==[\s\S]*?\/\/ ==\/UserScript==\r?\n?/.exec(raw);
if (!hdr) throw new Error('brak bloku ==UserScript==');
const meta = (k) => { const m = new RegExp('^//\\s*@' + k + '\\s+(.+?)\\s*$', 'm').exec(hdr[0]); return m ? m[1] : ''; };
const version = meta('version');
if (!/^\d+(\.\d+){0,3}$/.test(version)) throw new Error('zła @version: ' + version);
const body = raw.replace(hdr[0], '');

// 2) repo GitHub (git remote -> package.json "repository" -> stała)
function detectRepo() {
  const rx = /github\.com[:/]+([^/]+\/[^/]+?)(?:\.git)?\/?$/;
  try { const u = cp.execSync('git remote get-url origin', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); const m = rx.exec(u); if (m) return m[1]; } catch (_) {}
  try { const p = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')); const r = typeof p.repository === 'string' ? p.repository : p.repository && p.repository.url; const m = r && rx.exec(r.replace(/^github:/, 'https://github.com/')); if (m) return m[1]; } catch (_) {}
  return 'Kw4s1990/multitool'; // TODO: ustal właściwe repo, jeśli autodetekcja zawiedzie
}
const repo = detectRepo();

// 3) ikony-zaślepki tylko gdy brak docelowych
function crc32(buf) { let c, crc = ~0; for (let n = 0; n < buf.length; n++) { c = (crc ^ buf[n]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; crc = (crc >>> 8) ^ c; } return ~crc >>> 0; }
function png(size, rgb) {
  const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'ascii'); d.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(size, 0); ih.writeUInt32BE(size, 4); ih[8] = 8; ih[9] = 2;
  const row = Buffer.alloc(1 + size * 3); for (let x = 0; x < size; x++) { row[1 + x * 3] = rgb[0]; row[2 + x * 3] = rgb[1]; row[3 + x * 3] = rgb[2]; }
  const raw = Buffer.concat(Array.from({ length: size }, () => row));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
fs.mkdirSync(path.join(SRC, 'icons'), { recursive: true });
for (const s of [16, 32, 48, 128]) { const f = path.join(SRC, 'icons', `icon-${s}.png`); if (!fs.existsSync(f)) { fs.writeFileSync(f, png(s, [0x3f, 0xd8, 0xea])); console.log('zaślepka ikony', path.basename(f)); } }

// 4) pliki
const readJson = (f) => JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8'));
function merge(a, b) { const o = { ...a }; for (const [k, v] of Object.entries(b)) { if (v === null) delete o[k]; else if (v && typeof v === 'object' && !Array.isArray(v) && o[k] && typeof o[k] === 'object') o[k] = merge(o[k], v); else o[k] = v; } return o; }
function coreFn() {
  return 'function (GM_info, GM_getValue, GM_setValue, GM_deleteValue, GM_xmlhttpRequest, unsafeWindow) {\n' + body + '\n}';
}
function preSrc() { const i = body.indexOf('/*@pre*/'), j = body.indexOf('/*@endpre*/'); if (i < 0 || j < i) throw new Error('userscript: brak znacznika /*@pre*/'); return body.slice(i + 8, j); }
const TESTHOOK = 'window.__MT_TEST__ = { GM_getValue, GM_setValue, GM_deleteValue, GM_xmlhttpRequest };';
function between(s, a, z, repl) { const i = s.indexOf(a), j = s.indexOf(z); if (i < 0 || j < i) throw new Error('main.js: brak znacznika ' + a); return s.slice(0, i) + repl + s.slice(j + z.length); }
function build(name, variant, opts = {}) {
  const dir = path.join(OUT, name);
  fs.rmSync(dir, { recursive: true, force: true });
  let mf = merge(readJson('manifest.base.json'), readJson(`manifest.${variant}.json`));
  mf.version = version;
  if (opts.extraHosts) mf.host_permissions = mf.host_permissions.concat(opts.extraHosts);
  fs.mkdirSync(dir, { recursive: true });
  for (const d of ['content', 'background', 'popup', 'icons', 'sidepanel', 'fonts']) {
    fs.mkdirSync(path.join(dir, d), { recursive: true });
    for (const f of fs.readdirSync(path.join(SRC, d))) if (fs.statSync(path.join(SRC, d, f)).isFile() && !/\.svg$/.test(f)) fs.copyFileSync(path.join(SRC, d, f), path.join(dir, d, f));
  }
  const build = { version, browser: variant, script: { name: meta('name') || 'MultiTool', version, namespace: meta('namespace'), description: meta('description'), author: meta('author') } };
  const mainSrc = fs.readFileSync(path.join(dir, 'content', 'main.js'), 'utf8');
  let outJs = between(mainSrc, '/*@build*/', '/*@end*/', JSON.stringify(build));
  outJs = between(outJs, '/*@pre*/', '/*@endpre*/', preSrc());   // etap „pre” (document-start) z userscriptu
  outJs = between(outJs, '/*@core*/', '/*@endcore*/', coreFn());
  outJs = outJs.replace('/*@testhook*/', () => (opts.testHook ? TESTHOOK : ''));
  fs.rmSync(path.join(dir, 'content', 'main.js'));
  fs.writeFileSync(path.join(dir, 'content', 'mt-main.js'), outJs);
  fs.writeFileSync(path.join(dir, 'config.json'), JSON.stringify({ repo, version }, null, 2));
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(mf, null, 2));
  return dir;
}

// 5) minimalny zapis zip (ścieżki z „/”, deflate) — bez zależności
function zipDir(dir, zipFile) {
  const files = []; (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : files.push(p); } })(dir);
  const parts = [], cen = []; let off = 0;
  for (const f of files) {
    const name = Buffer.from(path.relative(dir, f).split(path.sep).join('/')), data = fs.readFileSync(f), comp = zlib.deflateRawSync(data), crc = crc32(data);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(8, 8); lh.writeUInt16LE(0, 10); lh.writeUInt16LE(0x21, 12);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(name.length, 26);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8); ch.writeUInt16LE(8, 10); ch.writeUInt16LE(0, 12); ch.writeUInt16LE(0x21, 14);
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(name.length, 28); ch.writeUInt32LE(off, 42);
    parts.push(lh, name, comp); cen.push(ch, name); off += 30 + name.length + comp.length;
  }
  const cd = Buffer.concat(cen), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  fs.writeFileSync(zipFile, Buffer.concat([...parts, cd, end]));
}

fs.mkdirSync(OUT, { recursive: true });
for (const v of ['universal']) {
  const dir = build(v, v);
  if (!args.has('--no-zip')) zipDir(dir, path.join(OUT, `multitool-${version}.zip`));
  console.log(`✔ ${v}: ${path.relative(ROOT, dir)}`);
}
if (args.has('--test')) { console.log('✔ chrome-test: ' + path.relative(ROOT, build('chrome-test', 'universal', { extraHosts: ['http://127.0.0.1/*'], testHook: true }))); }
console.log(`wersja ${version}, repo ${repo}`);
