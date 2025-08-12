// Helpers to use callback-based chrome.* APIs with Promises
const storageGet = (keys) => new Promise((resolve) => chrome.storage.local.get(keys, resolve));
const storageSet = (items) => new Promise((resolve) => chrome.storage.local.set(items, resolve));
const tabsQuery = (queryInfo) => new Promise((resolve) => chrome.tabs.query(queryInfo, resolve));
const sendMessage = (msg) => new Promise((resolve) => chrome.runtime.sendMessage(msg, resolve));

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
chrome.tabs.onActivated.addListener(refreshToggleState);
chrome.tabs.onUpdated.addListener(refreshToggleState);
