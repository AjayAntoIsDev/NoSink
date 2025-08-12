// Firefox MV2 background script using browser.* API
console.log('[NoSink] background loaded');

browser.runtime.onMessage.addListener(async (msg, sender) => {
  if (msg?.type === 'NOSINK_TOGGLE') {
    const { tabId, on } = msg;
    console.log('[NoSink] NOSINK_TOGGLE', { tabId, on });
    const { nosinkEnabled = {} } = await browser.storage.local.get('nosinkEnabled');
    nosinkEnabled[tabId] = on;
    await browser.storage.local.set({ nosinkEnabled });
    console.log('[NoSink] Stored state', nosinkEnabled);
    if (tabId) {
      try {
        await browser.tabs.sendMessage(tabId, { type: 'NOSINK_APPLY', on });
        console.log('[NoSink] Sent NOSINK_APPLY to tab', tabId);
      } catch (e) {
        console.warn('[NoSink] Failed to send NOSINK_APPLY to tab', tabId, e);
      }
    }
  }

  if (msg?.type === 'NOSINK_GET_TAB_ID') {
    const id = sender?.tab?.id;
    console.log('[NoSink] NOSINK_GET_TAB_ID ->', id);
    return { tabId: id };
  }
});

browser.tabs.onRemoved.addListener(async (tabId) => {
  const { nosinkEnabled = {} } = await browser.storage.local.get('nosinkEnabled');
  if (tabId in nosinkEnabled) {
    delete nosinkEnabled[tabId];
    await browser.storage.local.set({ nosinkEnabled });
    console.log('[NoSink] Cleaned state for closed tab', tabId);
  }
});
