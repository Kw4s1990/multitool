// MultiTool — tło (service worker w Chrome/Safari, event page w Firefoksie).
// 1) proxy xhr dla GM_xmlhttpRequest (tylko hosty z host_permissions),
// 2) sprawdzanie najnowszego wydania na GitHubie (alarm co 6 h + na żądanie z okienka).
'use strict';
const api = globalThis.browser || globalThis.chrome;

// TODO: build-ext.js zapisuje config.json z repo ustalonym z `git remote get-url origin`;
// to jest wartość zapasowa, gdy się nie udało.
const FALLBACK_REPO = 'Kw4s1990/multitool';
const UPDATE_ALARM = 'mt-update';
const UPDATE_EVERY_MIN = 360;

// ---------- whitelista hostów (z manifestu) ----------
function patternToRegex(p) {
  const m = /^(\*|https?):\/\/([^/]+)(\/.*)$/.exec(p);
  if (!m) return null;
  const scheme = m[1] === '*' ? 'https?' : m[1];
  const host = m[2] === '*' ? '[^/]+' : m[2].startsWith('*.') ? '(?:[^/]+\\.)?' + m[2].slice(2).replace(/[.+?^${}()|[\]\\]/g, '\\$&') : m[2].replace(/[.+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('^' + scheme + '://' + host + '(?::\\d+)?/');
}
const ALLOWED = (api.runtime.getManifest().host_permissions || []).map(patternToRegex).filter(Boolean);
const isAllowed = (url) => ALLOWED.some((re) => re.test(url));

// ---------- xhr ----------
async function doXhr(o) {
  let url;
  try { url = new URL(o.url).href; } catch (_) { return { error: 'zły adres URL' }; }
  if (!isAllowed(url)) return { error: 'host niedozwolony: ' + new URL(url).hostname };
  const ctl = new AbortController();
  let timedOut = false;
  const t = o.timeout > 0 ? setTimeout(() => { timedOut = true; ctl.abort(); }, o.timeout) : 0;
  try {
    const method = (o.method || 'GET').toUpperCase();
    const init = { method, headers: o.headers || {}, signal: ctl.signal, credentials: 'omit', cache: 'no-store' };
    if (o.data != null && method !== 'GET' && method !== 'HEAD') init.body = o.data;
    const r = await fetch(url, init);
    const text = await r.text();
    let hdr = '';
    r.headers.forEach((v, k) => { hdr += k + ': ' + v + '\r\n'; });
    return { status: r.status, statusText: r.statusText, responseText: text, responseHeaders: hdr, finalUrl: r.url || url };
  } catch (e) {
    if (timedOut) return { timeout: true };
    return { error: String((e && e.message) || e) };
  } finally { if (t) clearTimeout(t); }
}

// ---------- aktualizacje ----------
async function getConfig() {
  try { return await (await fetch(api.runtime.getURL('config.json'))).json(); } catch (_) { return { repo: FALLBACK_REPO }; }
}
const verParts = (s) => (String(s).match(/\d+/g) || []).map(Number);
function isNewer(a, b) {   // czy a > b
  const x = verParts(a), y = verParts(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; }
  return false;
}
async function checkUpdate() {
  const cfg = await getConfig();
  const current = api.runtime.getManifest().version;
  const out = { checked: Date.now(), current, repo: cfg.repo };
  try {
    const r = await fetch('https://api.github.com/repos/' + cfg.repo + '/releases/latest', { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    const tag = j.tag_name || '';
    out.latest = tag; out.url = j.html_url || ('https://github.com/' + cfg.repo + '/releases');
    out.newer = isNewer(tag, current);
  } catch (e) { out.error = String((e && e.message) || e); }
  await api.storage.local.set({ update: out });
  return out;
}


// ---------- migawka stanu z karty gry: odznaka na ikonie + dane dla panelu bocznego ----------
const SNAP_KEY = 'snap';
const sess = api.storage.session || api.storage.local;
function applyBadge(snap) {
  try {
    let text = '', color = '#378ADD';
    if (snap && snap.hostile) { text = '!'; color = '#E24B4A'; }
    else if (snap && snap.slots && snap.slots.e) { const free = snap.slots.e[1] - snap.slots.e[0]; if (free > 0) text = String(free); }
    api.action.setBadgeText({ text });
    if (text) api.action.setBadgeBackgroundColor({ color });
    if (api.action.setBadgeTextColor) api.action.setBadgeTextColor({ color: '#FFFFFF' });
    api.action.setTitle({ title: 'MultiTool' + (snap && snap.hostile ? ' — wroga flota!' : text ? ' — wolne sloty ekspedycji: ' + text : '') });
  } catch (_) {}
}
async function onSnap(snap, tabId) {
  const rec = { snap, tabId: tabId == null ? -1 : tabId, at: Date.now() };
  try { await sess.set({ [SNAP_KEY]: rec }); } catch (_) {}
  applyBadge(snap);
}
if (api.tabs && api.tabs.onRemoved) api.tabs.onRemoved.addListener(async (id) => {
  try { const r = (await sess.get(SNAP_KEY))[SNAP_KEY]; if (r && r.tabId === id) { await sess.remove(SNAP_KEY); applyBadge(null); } } catch (_) {}
});
// ---------- wiadomości ----------
api.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || typeof msg !== 'object') return false;
  if (msg.type === 'mt-xhr') { doXhr(msg.opts || {}).then(sendResponse, (e) => sendResponse({ error: String(e) })); return true; }
  if (msg.type === 'mt-snap') { onSnap(msg.snap, _sender && _sender.tab ? _sender.tab.id : null); return false; }
  if (msg.type === 'mt-check-update') { checkUpdate().then(sendResponse, (e) => sendResponse({ error: String(e) })); return true; }
  return false;
});

// ---------- alarm ----------
async function ensureAlarm() {
  try { const a = await api.alarms.get(UPDATE_ALARM); if (!a) api.alarms.create(UPDATE_ALARM, { delayInMinutes: 1, periodInMinutes: UPDATE_EVERY_MIN }); } catch (_) {}
}
api.alarms.onAlarm.addListener((a) => { if (a.name === UPDATE_ALARM) checkUpdate(); });
api.runtime.onInstalled.addListener(ensureAlarm);
api.runtime.onStartup.addListener(ensureAlarm);
ensureAlarm();
