// SpacePort — background service worker.
// Owns NO page data: it only reads tab metadata (title/URL/lastAccessed)
// to auto-archive stale tabs. No host permissions, no network calls.

const DEFAULT_SETTINGS = { archiveEnabled: true, archiveHours: 12 };
const ARCHIVE_CAP = 200;

chrome.runtime.onInstalled.addListener(async () => {
  try {
    await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  } catch (e) { /* sidePanel unavailable in this Chromium build */ }
  const { settings } = await chrome.storage.local.get('settings');
  if (!settings) await chrome.storage.local.set({ settings: DEFAULT_SETTINGS });
  chrome.alarms.create('autoArchive', { periodInMinutes: 30 });
});

chrome.runtime.onStartup.addListener(async () => {
  try {
    await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  } catch (e) { /* ignore */ }
  chrome.alarms.create('autoArchive', { periodInMinutes: 30 });
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== 'autoArchive') return;
  const { settings, archive = [] } = await chrome.storage.local.get(['settings', 'archive']);
  const s = Object.assign({}, DEFAULT_SETTINGS, settings || {});
  if (!s.archiveEnabled) return;

  const cutoff = Date.now() - s.archiveHours * 60 * 60 * 1000;
  const tabs = await chrome.tabs.query({});
  const stale = tabs.filter(t =>
    !t.pinned &&
    !t.active &&
    !t.audible &&
    t.lastAccessed &&
    t.lastAccessed < cutoff &&
    t.url &&
    !t.url.startsWith('chrome://') &&
    !t.url.startsWith('brave://') &&
    !t.url.startsWith('chrome-extension://')
  );
  if (!stale.length) return;

  const fresh = stale.map(t => ({
    url: t.url,
    title: t.title || t.url,
    favIconUrl: t.favIconUrl || '',
    closedAt: Date.now()
  }));
  const seen = new Set(archive.map(a => a.url + '|' + new Date(a.closedAt).toDateString()));
  const merged = fresh.filter(a => !seen.has(a.url + '|' + new Date(a.closedAt).toDateString())).concat(archive);
  await chrome.storage.local.set({ archive: merged.slice(0, ARCHIVE_CAP) });
  await chrome.tabs.remove(stale.map(t => t.id));
});
