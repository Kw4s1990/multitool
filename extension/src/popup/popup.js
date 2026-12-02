'use strict';
const api = globalThis.browser || globalThis.chrome;
const $ = (id) => document.getElementById(id);
const GAME = /^https:\/\/[^/]*\.ogame\.gameforge\.com\/game\//;
const FALLBACK_REPO = 'Kw4s1990/multitool';

function renderUpdate(u) {
  const box = $('upd'); box.textContent = '';
  if (!u) { box.textContent = 'Jeszcze nie sprawdzano.'; return; }
  if (u.error) { box.textContent = 'Nie udało się sprawdzić (' + u.error + ').'; return; }
  if (u.newer) {
    box.append('Dostępna nowsza wersja: ' + u.latest + ' — ');
    const a = document.createElement('a'); a.href = u.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'pobierz'; box.append(a);
  } else box.textContent = 'Masz aktualną wersję (' + u.current + ').';
}

(async function () {
  const ver = api.runtime.getManifest().version;
  $('ver').textContent = 'wersja ' + ver;
  let repo = FALLBACK_REPO;
  try { repo = (await (await fetch(api.runtime.getURL('config.json'))).json()).repo || repo; } catch (_) {}
  $('repo').href = 'https://github.com/' + repo;
  $('docs').href = 'https://github.com/' + repo + '/tree/main/extension#readme';

  try {
    const tabs = await api.tabs.query({ active: true, currentWindow: true });
    const on = !!(tabs[0] && tabs[0].url && GAME.test(tabs[0].url));
    $('state').textContent = on ? 'Aktywna na tej karcie' : 'Nie na stronie gry';
    $('state').classList.toggle('on', on);
  } catch (_) { $('state').textContent = 'Nie na stronie gry'; }


  // panel boczny: Chrome/Edge/Opera (sidePanel) lub Firefox (sidebarAction); w Safari go nie ma
  if ((api.sidePanel && api.sidePanel.open) || (api.sidebarAction && api.sidebarAction.open)) {
    $('side').hidden = false;
    $('side').addEventListener('click', async () => {
      try {
        if (api.sidebarAction && api.sidebarAction.open) await api.sidebarAction.open();
        else { const w = await api.windows.getCurrent(); await api.sidePanel.open({ windowId: w.id }); }
        window.close();
      } catch (e) { $('upd').textContent = 'Nie udało się otworzyć panelu: ' + String((e && e.message) || e); }
    });
  }
  try { const ss = api.storage.session || api.storage.local, r = (await ss.get('snap')).snap; if (r && r.snap && r.snap.st) document.documentElement.dataset.st = r.snap.st; } catch (_) {}   // styl wybrany w grze (Wygląd skryptu)
  try { renderUpdate((await api.storage.local.get('update')).update); } catch (_) {}
  $('check').addEventListener('click', async () => {
    const b = $('check'); b.disabled = true; $('upd').textContent = 'Sprawdzam…';
    try { renderUpdate(await api.runtime.sendMessage({ type: 'mt-check-update' })); }
    catch (e) { renderUpdate({ error: String((e && e.message) || e) }); }
    b.disabled = false;
  });
})();
