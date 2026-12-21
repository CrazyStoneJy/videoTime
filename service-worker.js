const LIVE_KEY = 'liveVideos';
const WATCHED_KEY = 'watchedSeconds';
const HISTORY_KEY = 'watchHistory';

// Serialize read/modify/write operations so simultaneous tabs cannot overwrite each other.
let pending = Promise.resolve();
function enqueue(operation) {
  const result = pending.then(operation);
  pending = result.catch(() => {});
  return result;
}
async function getState() {
  return chrome.storage.local.get({ [LIVE_KEY]: {}, [WATCHED_KEY]: {}, [HISTORY_KEY]: null });
}
function localDay(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function historyFor(state) {
  // Old totals have no date information. Preserve them as a lifetime total.
  return state[HISTORY_KEY] || { total: Object.values(state[WATCHED_KEY]).reduce((sum, n) => sum + (Number(n) || 0), 0), days: {} };
}
function recordTime(history, seconds, end, site) {
  if (!Number.isFinite(seconds) || seconds <= 0 || !Number.isFinite(end)) return;
  history.total += seconds;
  history.sites ||= {};
  const siteHistory = history.sites[site] ||= { total: 0, days: {} };
  siteHistory.total += seconds;
  let cursor = end - seconds * 1000;
  while (cursor < end) {
    const date = new Date(cursor);
    const midnight = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
    const next = Math.min(end, midnight);
    const day = localDay(date);
    history.days[day] = (history.days[day] || 0) + (next - cursor) / 1000;
    siteHistory.days[day] = (siteHistory.days[day] || 0) + (next - cursor) / 1000;
    cursor = next;
  }
}
async function removeTab(tabId) {
  const state = await getState();
  delete state[LIVE_KEY][tabId];
  await chrome.storage.local.set({ [LIVE_KEY]: state[LIVE_KEY] });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'VIDEO_SNAPSHOT' && sender.tab?.id != null && sender.frameId === 0) {
    enqueue(async () => {
      const tabId = String(sender.tab.id);
      const state = await getState();
      const history = historyFor(state);
      let site = '未知站点';
      try {
        site = new URL(sender.url || message.url).hostname.replace(/^www\./, '') || site;
      } catch {}
      const previous = new Map((state[LIVE_KEY][tabId]?.items || []).map(item => [item.id, item.watchedSeconds || 0]));
      const items = (message.items || []).map(item => {
        const delta = Number.isFinite(item.watchedDelta) ? Math.max(0, Math.min(15, item.watchedDelta)) : 0;
        recordTime(history, delta, Number.isFinite(message.timestamp) ? message.timestamp : Date.now(), site);
        return { ...item, watchedSeconds: (previous.get(item.id) || 0) + delta };
      });
      state[LIVE_KEY][tabId] = { url: message.url, items, updatedAt: Date.now() };
      await chrome.storage.local.set({ [LIVE_KEY]: state[LIVE_KEY], [HISTORY_KEY]: history });
      return { ok: true };
    }).then(sendResponse, () => sendResponse({ ok: false }));
    return true;
  }
  if (message?.type === 'GET_DASHBOARD') {
    enqueue(async () => {
      const [state, tabs] = await Promise.all([getState(), chrome.tabs.query({})]);
      const openTabs = new Map(tabs.map(tab => [String(tab.id), tab]));
      const videos = [];
      for (const [id, entry] of Object.entries(state[LIVE_KEY])) {
        if (!openTabs.has(id) || openTabs.get(id).url !== entry.url) {
          delete state[LIVE_KEY][id];
          continue;
        }
        videos.push(...(entry.items || []));
      }
      await chrome.storage.local.set({ [LIVE_KEY]: state[LIVE_KEY] });
      const history = historyFor(state);
      await chrome.storage.local.set({ [HISTORY_KEY]: history });
      return { videos, history };
    }).then(sendResponse, () => sendResponse({ videos: [] }));
    return true;
  }
});

chrome.tabs.onRemoved.addListener(tabId => { enqueue(() => removeTab(tabId)); });
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === 'loading' || changeInfo.url) enqueue(() => removeTab(tabId));
});
chrome.runtime.onInstalled.addListener(async () => {
  const tabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] });
  for (const tab of tabs) {
    if (tab.id == null) continue;
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
    } catch {
      // Some tabs cannot be injected into.
    }
  }
});
