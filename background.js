// Maintain per-tab enabled state in local storage
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  // Handle toggle requests from popup
  if (msg?.type === 'NOSINK_TOGGLE') {
    (async () => {
      const { tabId, on } = msg;
      const { nosinkEnabled = {} } = await chrome.storage.local.get('nosinkEnabled');
      nosinkEnabled[tabId] = on;
      await chrome.storage.local.set({ nosinkEnabled });
      if (tabId) chrome.tabs.sendMessage(tabId, { type: 'NOSINK_APPLY', on });
      sendResponse({ ok: true });
    })();
    return true; // keep channel open for async response
  }

  // Provide tabId to content scripts (sender contains tab info)
  if (msg?.type === 'NOSINK_GET_TAB_ID') {
    sendResponse({ tabId: sender?.tab?.id });
    return false;
  }
});

// Clean up when tab is closed
chrome.tabs.onRemoved.addListener(async (tabId) => {
  const { nosinkEnabled = {} } = await chrome.storage.local.get('nosinkEnabled');
  if (tabId in nosinkEnabled) {
    delete nosinkEnabled[tabId];
    await chrome.storage.local.set({ nosinkEnabled });
  }
});
