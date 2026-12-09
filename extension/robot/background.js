// R∞ Robot — background: schedules the nightly run and catches up if the Mac was asleep.
// The actual work runs in robot.html (opened in a background tab), which closes itself when done.

const RUN_HOUR = 3, RUN_MIN = 15;          // 3:15 AM local time
const STALE_MS = 3 * 60 * 60 * 1000;        // a "running" flag older than 3 h is considered dead

function today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

function nextRunTime() {
  const d = new Date(); d.setHours(RUN_HOUR, RUN_MIN, 0, 0);
  if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
  return d.getTime();
}

async function schedule() {
  await chrome.alarms.clearAll();
  chrome.alarms.create('nightly', { when: nextRunTime(), periodInMinutes: 1440 });
  chrome.alarms.create('catchup', { delayInMinutes: 2, periodInMinutes: 30 });
}

async function maybeRun(reason) {
  const s = await chrome.storage.local.get(['lastOkDay', 'running', 'token']);
  if (!s.token) return;                                          // not configured yet
  if (s.lastOkDay === today()) return;                           // already done today
  if (new Date().getHours() < RUN_HOUR) return;                  // too early
  if (s.running && Date.now() - s.running < STALE_MS) return;    // a run is in progress
  await chrome.storage.local.set({ running: Date.now(), runReason: reason });
  chrome.tabs.create({ url: chrome.runtime.getURL('robot.html?auto=1&why=' + encodeURIComponent(reason)), active: false, pinned: true });
}

chrome.runtime.onInstalled.addListener(async () => { await schedule(); chrome.tabs.create({ url: chrome.runtime.getURL('robot.html') }); });
chrome.runtime.onStartup.addListener(async () => { await schedule(); setTimeout(() => maybeRun('chrome-start'), 60000); });
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'nightly') maybeRun('3:15'); if (a.name === 'catchup') maybeRun('catch-up'); });
chrome.action.onClicked.addListener(() => chrome.tabs.create({ url: chrome.runtime.getURL('robot.html') }));

// robot.html asks the background to fetch a page through a real tab when Encuentra24 blocks plain fetch()
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg && msg.cmd === 'tabFetch') { tabFetch(msg.url).then(html => reply({ ok: true, html }), e => reply({ ok: false, err: String(e) })); return true; }
  if (msg && msg.cmd === 'reschedule') { schedule().then(() => reply({ ok: true })); return true; }
});

async function tabFetch(url) {
  const tab = await chrome.tabs.create({ url, active: false });
  try {
    await new Promise((res, rej) => {
      const t = setTimeout(() => { chrome.tabs.onUpdated.removeListener(fn); rej('timeout'); }, 45000);
      function fn(id, info) { if (id === tab.id && info.status === 'complete') { clearTimeout(t); chrome.tabs.onUpdated.removeListener(fn); res(); } }
      chrome.tabs.onUpdated.addListener(fn);
    });
    await new Promise(r => setTimeout(r, 2500));   // let late content render
    const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => document.documentElement.outerHTML });
    return r.result;
  } finally { chrome.tabs.remove(tab.id).catch(() => {}); }
}
