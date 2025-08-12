// Reuse the same logic as MV3 popup
// Helpers to use callback-based browser.* APIs with Promises
const storageGet = (keys) => browser.storage.local.get(keys);
const storageSet = (items) => browser.storage.local.set(items);
const tabsQuery = (queryInfo) => browser.tabs.query(queryInfo);
const sendMessage = (msg) => browser.runtime.sendMessage(msg);

const toggleEl = document.getElementById('toggle');
const statusEl = document.getElementById('status');

function setStatus(on) {
  statusEl.textContent = on ? 'On' : 'Off';
  statusEl.classList.toggle('on', on);
}

async function getCurrentTabId() {
  const tabs = await tabsQuery({ active: true, currentWindow: true });
  return tabs?.[0]?.id;
}

async function refreshToggleState() {
  const tabId = await getCurrentTabId();
  if (!tabId) return;
  const { nosinkEnabled = {} } = await storageGet('nosinkEnabled');
  const enabled = !!nosinkEnabled[tabId];
  toggleEl.checked = enabled;
  setStatus(enabled);
}

toggleEl.addEventListener('change', async (e) => {
  const on = e.target.checked;
  setStatus(on);
  const tabId = await getCurrentTabId();
  if (!tabId) return;
  await sendMessage({ type: 'NOSINK_TOGGLE', tabId, on });
});

document.addEventListener('DOMContentLoaded', refreshToggleState);
browser.tabs.onActivated.addListener(refreshToggleState);
browser.tabs.onUpdated.addListener(refreshToggleState);
