const trackerDomains = [
  "google-analytics.com",
  "doubleclick.net",
  "facebook.net",
  "googletagmanager.com",
  "googleads"
];

let detectedTrackers = new Set();
let blockedTrackers = new Set();

// Detection
chrome.webRequest.onBeforeRequest.addListener(
  (details) => {
    const url = details.url.toLowerCase();

    if (trackerDomains.some(d => url.includes(d))) {
        const domain = new URL(details.url).hostname;
        detectedTrackers.add(domain);
    }
  },
  { urls: ["<all_urls>"] }
);

// Block tracking
chrome.declarativeNetRequest.onRuleMatchedDebug.addListener((info) => {
  blockedTrackers.add(info.request.url);
});

// Toggle blocking
async function setBlocking(enabled) {
  if (enabled) {
    await chrome.declarativeNetRequest.updateEnabledRulesets({
      enableRulesetIds: ["tracker_rules"]
    });
  } else {
    await chrome.declarativeNetRequest.updateEnabledRulesets({
      disableRulesetIds: ["tracker_rules"]
    });
  }

  await chrome.storage.local.set({ blockingEnabled: enabled });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ blockingEnabled: false });
});

// Messages
chrome.runtime.onMessage.addListener((req, sender, sendResponse) => {

  if (req.type === "GET_TRACKERS") {
    sendResponse(Array.from(detectedTrackers));
  }

  if (req.type === "GET_BLOCKED") {
    sendResponse(Array.from(blockedTrackers));
  }

  if (req.type === "GET_COUNTS") {
    sendResponse({
      detected: detectedTrackers.size,
      blocked: blockedTrackers.size
    });
  }

  if (req.type === "CLEAR_TRACKERS") {
    detectedTrackers.clear();
    blockedTrackers.clear();
  }

  if (req.type === "TOGGLE_BLOCKING") {
    setBlocking(req.enabled);
  }

  return true;
});