'use strict';
// Panel boczny: pokazuje migawkę stanu z karty gry (zapisaną przez tło) i odlicza czasy lokalnie.
const api = globalThis.browser || globalThis.chrome;
const $ = (id) => document.getElementById(id);
const sess = api.storage.session || api.storage.local;
const ORDER = [['floty', 'Floty', '#5b9dff'], ['ekspe', 'Ekspedycje', '#5b9dff'], ['budowa', 'W budowie', '#63e0a1'], ['cele', 'Cele', '#ff9f5a'], ['zwrot', 'Zwrot', '#63e0a1'],
  ['anom', 'Anomalie', '#e879f9'], ['imperium', 'Imperium', '#3fd8ea'], ['punkty', 'Punkty', '#a97bff'], ['wydarz', 'Wydarzenia', '#f2c14e']];
const ICONS = {
  floty: '<path d="M1.5 8h4l1.5-3.5L9 11.5 10.5 8h4"/>', cele: '<circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="2.5"/>', zwrot: '<path d="M13 8a5 5 0 1 1-1.5-3.5M13 2.5v3h-3"/>',
  ekspe: '<path d="M8 1.5c2 2 2.6 4.6 2.2 7.5L8 11 5.8 9C5.4 6.1 6 3.5 8 1.5z"/><circle cx="8" cy="6" r="1"/><path d="M5.8 9.5 3.5 12M10.2 9.5 12.5 12M8 11v3"/>',
  anom: '<circle cx="8" cy="8" r="2"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M12.6 3.4l-1.4 1.4M4.8 11.2l-1.4 1.4"/>',
  imperium: '<circle cx="8" cy="8" r="2.5"/><ellipse cx="8" cy="8" rx="6.5" ry="2.5" transform="rotate(-25 8 8)"/>', punkty: '<path d="M2 13V9M6 13V5M10 13V7M14 13V2"/>',
  wydarz: '<rect x="2" y="3" width="12" height="11" rx="1.5"/><path d="M2 6.5h12M5 1.5v3M11 1.5v3"/>', budowa: '<path d="M2 14l5.5-5.5M9 3l4 4-2 2-4-4z"/><path d="M6.5 7.5 8 9"/>'
};
const left = (s) => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? h + ':' + String(m).padStart(2, '0') + ':' + String(x).padStart(2, '0') : m + ':' + String(x).padStart(2, '0'); };
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let rec = null;

function render() {
  const tiles = $('tiles'), snap = rec && rec.snap;
  document.documentElement.dataset.st = (snap && snap.st) || 'default';
  const age = rec ? (Date.now() - rec.at) / 1000 : Infinity;
  const st = $('status');
  if (!snap) { st.textContent = 'Czekam na kartę gry… Otwórz grę z włączoną wtyczką.'; st.className = 'status'; tiles.textContent = ''; $('alert').hidden = true; return; }
  const stale = age > 30;
  st.textContent = stale ? 'Brak świeżych danych (' + Math.round(age) + ' s) — wróć do karty gry' : 'Na żywo' + (snap.planet ? ' · ' + snap.planet : '');
  st.className = 'status ' + (stale ? 'stale' : 'ok');
  $('ver').textContent = snap.ver ? 'v' + snap.ver : '';
  const el = (Date.now() - snap.t) / 1000;
  const al = $('alert');
  if (snap.hostile) { al.hidden = false; al.innerHTML = '<b>Wroga flota' + (snap.hostile.n > 1 ? ' (' + snap.hostile.n + ')' : '') + '</b><span class="n">za ' + left(snap.hostile.in - el) + '</span><span>' + esc(snap.hostile.s) + '</span>'; }
  else al.hidden = true;
  const key = JSON.stringify(ORDER.map((o) => snap.tiles[o[0]]).map((t) => t && [t.v, t.s, t.w]));
  if (tiles._key !== key) {
    tiles._key = key;
    tiles.innerHTML = ORDER.filter((o) => snap.tiles[o[0]]).map((o) => { const t = snap.tiles[o[0]];
      return '<div class="tile" data-k="' + o[0] + '"><div class="h" style="color:' + o[2] + '"><svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[o[0]] + '</svg>' + o[1] + '</div><div class="v"' + (t.w ? ' style="color:' + esc(t.w) + '"' : '') + '>' + esc(t.v) + '</div><div class="s">' + esc(t.s) + '</div></div>'; }).join('');
  }
  tiles.querySelectorAll('.tile').forEach((d) => { const t = snap.tiles[d.getAttribute('data-k')]; if (t && t.in != null) { const v = d.querySelector('.v'), txt = left(t.in - el); if (v.textContent !== txt) v.textContent = txt; } });
  $('foot').textContent = snap.slots && snap.slots.e ? 'Sloty ekspedycji: ' + snap.slots.e[0] + '/' + snap.slots.e[1] + (snap.slots.f ? ' · floty ' + snap.slots.f[0] + '/' + snap.slots.f[1] : '') : '';
}
async function load() { try { rec = (await sess.get('snap')).snap || null; } catch (_) { rec = null; } render(); }
load();
try { api.storage.onChanged.addListener((ch, area) => { if (ch.snap) { rec = ch.snap.newValue || null; render(); } }); } catch (_) {}
setInterval(render, 1000);
