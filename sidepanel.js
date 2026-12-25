// SpacePort — side panel UI.
// Spaces = Chromium tab groups in the current window. Favorites and the
// archive live in chrome.storage.local. Nothing leaves the browser.

const GROUP_COLORS = {
  grey: '#9aa0aa', blue: '#5b8cff', red: '#ff6b6b', yellow: '#ffd75e',
  green: '#51cf66', pink: '#f783ac', purple: '#b197fc', cyan: '#3bc9db',
  orange: '#ffa94d'
};
const COLOR_ORDER = Object.keys(GROUP_COLORS);
const DEFAULT_SETTINGS = { archiveEnabled: true, archiveHours: 12 };

let winId = null;
let renderQueued = false;

const $ = (sel) => document.querySelector(sel);

function faviconFor(tab) {
  // Only the favicon the browser already has — no external favicon
  // service, so the extension makes zero network calls.
  return tab.favIconUrl || '';
}

function scheduleRender() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => { renderQueued = false; render(); });
}

async function getStore() {
  const data = await chrome.storage.local.get(['favorites', 'archive', 'settings']);
  return {
    favorites: data.favorites || [],
    archive: data.archive || [],
    settings: Object.assign({}, DEFAULT_SETTINGS, data.settings || {})
  };
}

async function render() {
  if (winId == null) {
    const w = await chrome.windows.getCurrent();
    winId = w.id;
  }
  const [tabs, groups, store] = await Promise.all([
    chrome.tabs.query({ windowId: winId }),
    chrome.tabGroups.query({ windowId: winId }),
    getStore()
  ]);
  const activeTab = tabs.find(t => t.active);
  const activeGroup = activeTab ? groups.find(g => g.id === activeTab.groupId) : null;
  document.documentElement.style.setProperty(
    '--accent-space',
    activeGroup ? (GROUP_COLORS[activeGroup.color] || '#7c8cff') : '#7c8cff'
  );

  const q = $('#search').value.trim().toLowerCase();
  const match = (t) => !q || (t.title || '').toLowerCase().includes(q) || (t.url || '').toLowerCase().includes(q);

  renderFavorites(store.favorites);
  renderSpaces(tabs, groups, match);
  renderArchive(store.archive, match);

  $('#archive-enabled').checked = store.settings.archiveEnabled;
  $('#archive-hours').value = store.settings.archiveHours;
}

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function tabRow(tab) {
  const row = el('div', 'tab' + (tab.active ? ' is-active' : '') + (tab.audible ? ' audible' : ''));
  row.draggable = true;
  row.title = tab.url || '';
  const img = document.createElement('img');
  img.src = faviconFor(tab); img.alt = '';
  img.onerror = () => { img.style.visibility = 'hidden'; };
  const title = el('span', 'tab-title', tab.title || tab.url || 'New Tab');
  const x = el('span', 'tab-x', '×');
  x.title = 'Close tab';
  x.addEventListener('click', (e) => { e.stopPropagation(); chrome.tabs.remove(tab.id); });
  row.append(img, title, x);
  row.addEventListener('click', async () => {
    await chrome.tabs.update(tab.id, { active: true });
    await chrome.windows.update(winId, { focused: true });
  });
  row.addEventListener('dragstart', (e) => {
    e.dataTransfer.setData('text/tab-id', String(tab.id));
    e.dataTransfer.effectAllowed = 'move';
  });
  return row;
}

function renderSpaces(tabs, groups, match) {
  const main = $('#spaces');
  main.innerHTML = '';
  const byGroup = new Map();
  for (const t of tabs) {
    const key = t.groupId;
    if (!byGroup.has(key)) byGroup.set(key, []);
    byGroup.get(key).push(t);
  }

  const orderedGroups = groups.slice().sort((a, b) => {
    const ai = Math.min(...(byGroup.get(a.id) || [1e9]).map(t => t.index));
    const bi = Math.min(...(byGroup.get(b.id) || [1e9]).map(t => t.index));
    return ai - bi;
  });

  for (const g of orderedGroups) {
    const list = (byGroup.get(g.id) || []).filter(match);
    main.appendChild(spaceBlock(g, list, byGroup.get(g.id) || []));
  }

  const loose = (byGroup.get(-1) || []);
  const looseShown = loose.filter(match);
  if (loose.length) {
    const block = el('div', 'space');
    block.style.setProperty('--space-color', '#8a8f98');
    const head = el('div', 'space-head');
    head.append(el('span', 'space-name', 'Loose tabs'), el('span', 'space-count', String(loose.length)));
    const add = el('button', 'space-add', '＋');
    add.title = 'New tab';
    add.addEventListener('click', (e) => { e.stopPropagation(); chrome.tabs.create({ windowId: winId }); });
    head.appendChild(add);
    enableDrop(head, -1);
    block.appendChild(head);
    for (const t of looseShown) block.appendChild(tabRow(t));
    main.appendChild(block);
  }
}

function spaceBlock(group, shownTabs, allTabs) {
  const block = el('div', 'space');
  const head = el('div', 'space-head');
  const color = GROUP_COLORS[group.color] || '#888';
  block.style.setProperty('--space-color', color);

  const dot = el('span', 'space-dot');
  dot.title = 'Cycle colour';
  dot.addEventListener('click', (e) => {
    e.stopPropagation();
    const next = COLOR_ORDER[(COLOR_ORDER.indexOf(group.color) + 1) % COLOR_ORDER.length];
    chrome.tabGroups.update(group.id, { color: next });
  });

  const name = el('span', 'space-name', group.title || 'Space');
  name.title = 'Double-click to rename';
  name.addEventListener('dblclick', (e) => {
    e.stopPropagation();
    const v = prompt('Rename Space', group.title || '');
    if (v != null) chrome.tabGroups.update(group.id, { title: v.trim() });
  });

  const count = el('span', 'space-count', String(allTabs.length));
  const add = el('button', 'space-add', '＋');
  add.title = 'New tab in this Space';
  add.addEventListener('click', async (e) => {
    e.stopPropagation();
    const t = await chrome.tabs.create({ windowId: winId });
    await chrome.tabs.group({ tabIds: t.id, groupId: group.id });
    await chrome.tabs.update(t.id, { active: true });
  });

  head.append(dot, name, count, add);
  head.addEventListener('click', () => focusSpace(group.id));
  enableDrop(head, group.id);
  block.appendChild(head);
  for (const t of shownTabs) block.appendChild(tabRow(t));
  return block;
}

function enableDrop(node, groupId) {
  node.addEventListener('dragover', (e) => { e.preventDefault(); node.classList.add('dragover'); });
  node.addEventListener('dragleave', () => node.classList.remove('dragover'));
  node.addEventListener('drop', async (e) => {
    e.preventDefault();
    node.classList.remove('dragover');
    const raw = e.dataTransfer.getData('text/tab-id');
    if (!raw) return;
    const tabId = Number(raw);
    if (groupId === -1) await chrome.tabs.ungroup(tabId);
    else await chrome.tabs.group({ tabIds: tabId, groupId });
    scheduleRender();
  });
}

async function focusSpace(groupId) {
  const groups = await chrome.tabGroups.query({ windowId: winId });
  for (const g of groups) {
    await chrome.tabGroups.update(g.id, { collapsed: g.id !== groupId });
  }
  const tabs = await chrome.tabs.query({ windowId: winId, groupId });
  if (tabs.length) await chrome.tabs.update(tabs[0].id, { active: true });
}

function renderFavorites(favorites) {
  const wrap = $('#favorites');
  wrap.innerHTML = '';
  if (!favorites.length) {
    wrap.appendChild(el('div', 'empty', 'No favorites yet — ★ adds the active tab. Shared across all Spaces, like Arc.'));
    return;
  }
  for (const fav of favorites) {
    const n = el('div', 'fav');
    n.title = fav.title + '\n' + fav.url + '\n(right-click or × to remove)';
    const img = document.createElement('img');
    img.src = fav.favIconUrl || ''; img.alt = '';
    img.onerror = () => { img.style.visibility = 'hidden'; };
    const x = el('span', 'fav-x', '×');
    x.addEventListener('click', async (e) => { e.stopPropagation(); removeFavorite(fav.url); });
    n.append(img, x);
    n.addEventListener('click', () => openFavorite(fav));
    n.addEventListener('contextmenu', (e) => { e.preventDefault(); removeFavorite(fav.url); });
    wrap.appendChild(n);
  }
}

async function openFavorite(fav) {
  // Favorites are global, so look in every window first: if the tab is
  // already open elsewhere, focus that window instead of duplicating it.
  const tabs = await chrome.tabs.query({});
  const existing = tabs.find(t => t.url === fav.url && t.windowId === winId)
    || tabs.find(t => t.url === fav.url);
  if (existing) {
    await chrome.tabs.update(existing.id, { active: true });
    if (existing.groupId !== -1) {
      await chrome.tabGroups.update(existing.groupId, { collapsed: false });
    }
    if (existing.windowId !== winId) {
      await chrome.windows.update(existing.windowId, { focused: true });
    }
  } else {
    await chrome.tabs.create({ windowId: winId, url: fav.url });
  }
}

async function removeFavorite(url) {
  const { favorites = [] } = await chrome.storage.local.get('favorites');
  await chrome.storage.local.set({ favorites: favorites.filter(f => f.url !== url) });
}

function renderArchive(archive, match) {
  const wrap = $('#archive');
  wrap.innerHTML = '';
  const shown = archive.filter(a => match({ title: a.title, url: a.url }));
  if (!shown.length) {
    wrap.appendChild(el('div', 'empty', archive.length ? 'No archive entries match.' : 'Nothing archived yet.'));
    return;
  }
  for (const a of shown.slice(0, 50)) {
    const row = el('div', 'arch-item');
    row.title = a.url + '\nArchived ' + new Date(a.closedAt).toLocaleString();
    const img = document.createElement('img');
    img.src = a.favIconUrl || ''; img.alt = '';
    img.onerror = () => { img.style.visibility = 'hidden'; };
    const x = el('span', 'tab-x', '×');
    x.title = 'Remove from archive';
    x.addEventListener('click', async (e) => {
      e.stopPropagation();
      const { archive: cur = [] } = await chrome.storage.local.get('archive');
      await chrome.storage.local.set({ archive: cur.filter(i => !(i.url === a.url && i.closedAt === a.closedAt)) });
    });
    row.append(img, el('span', 'tab-title', a.title || a.url), x);
    row.addEventListener('click', () => chrome.tabs.create({ windowId: winId, url: a.url }));
    wrap.appendChild(row);
  }
}

// ---- header / footer wiring ----
$('#search').addEventListener('input', scheduleRender);
$('#search').addEventListener('keydown', async (e) => {
  if (e.key !== 'Enter') return;
  const first = document.querySelector('.tab');
  if (first) first.click();
});
$('#fav-add').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, windowId: winId });
  if (!tab || !tab.url || tab.url.startsWith('chrome') || tab.url.startsWith('brave://')) return;
  const { favorites = [] } = await chrome.storage.local.get('favorites');
  if (favorites.some(f => f.url === tab.url)) return;
  favorites.push({ url: tab.url, title: tab.title || tab.url, favIconUrl: faviconFor(tab) });
  await chrome.storage.local.set({ favorites });
});
$('#new-space').addEventListener('click', async () => {
  const name = prompt('Name the new Space', 'New Space');
  if (name == null) return;
  const t = await chrome.tabs.create({ windowId: winId });
  const color = COLOR_ORDER[Math.floor(Math.random() * COLOR_ORDER.length)];
  await chrome.tabs.group({ tabIds: t.id, createProperties: { windowId: winId } })
    .then((gid) => chrome.tabGroups.update(gid, { title: name.trim() || 'Space', color }));
  await chrome.tabs.update(t.id, { active: true });
});
$('#archive-clear').addEventListener('click', () => chrome.storage.local.set({ archive: [] }));

// ---- export / import ----
// Your data lives only in chrome.storage.local. Export downloads it as a
// plain JSON file you own; import restores it. Still zero network calls —
// the file moves only where you move it.
function backupStatus(msg) {
  const n = $('#backup-status');
  n.textContent = msg;
  setTimeout(() => { if (n.textContent === msg) n.textContent = ''; }, 4000);
}
$('#export').addEventListener('click', async () => {
  const store = await getStore();
  const payload = {
    app: 'SpacePort', format: 1, exportedAt: new Date().toISOString(),
    favorites: store.favorites, archive: store.archive, settings: store.settings
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'spaceport-backup.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  backupStatus('Exported ✓');
});
$('#import').addEventListener('click', () => $('#import-file').click());
$('#import-file').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!data || !Array.isArray(data.favorites) || !Array.isArray(data.archive)) {
      throw new Error('not a SpacePort backup');
    }
    const cleanTabs = (list) => list
      .filter(i => i && typeof i.url === 'string' && /^https?:\/\//.test(i.url))
      .map(i => ({
        url: i.url,
        title: typeof i.title === 'string' ? i.title : i.url,
        favIconUrl: typeof i.favIconUrl === 'string' ? i.favIconUrl : '',
        ...(typeof i.closedAt === 'number' ? { closedAt: i.closedAt } : {})
      }));
    if (!confirm('Import replaces your current Favorites and Archive. Continue?')) return;
    await chrome.storage.local.set({
      favorites: cleanTabs(data.favorites),
      archive: cleanTabs(data.archive),
      settings: Object.assign({}, DEFAULT_SETTINGS, data.settings || {})
    });
    backupStatus('Imported ✓');
    scheduleRender();
  } catch (err) {
    backupStatus('Import failed — not a SpacePort backup file.');
  }
});
$('#bmc').addEventListener('click', () => chrome.tabs.create({ url: 'https://buymeacoffee.com/gonelf' }));
async function saveSettings() {
  const hours = Math.min(168, Math.max(1, Number($('#archive-hours').value) || 12));
  await chrome.storage.local.set({ settings: { archiveEnabled: $('#archive-enabled').checked, archiveHours: hours } });
}
$('#archive-enabled').addEventListener('change', saveSettings);
$('#archive-hours').addEventListener('change', saveSettings);

// ---- live updates ----
for (const ev of ['onCreated', 'onRemoved', 'onUpdated', 'onActivated', 'onMoved', 'onAttached']) {
  if (chrome.tabs[ev]) chrome.tabs[ev].addListener(scheduleRender);
}
for (const ev of ['onCreated', 'onUpdated', 'onRemoved', 'onMoved']) {
  if (chrome.tabGroups[ev]) chrome.tabGroups[ev].addListener(scheduleRender);
}
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local') scheduleRender();
});

render();
