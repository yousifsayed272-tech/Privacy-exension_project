// ===============================
// Helpers
// ===============================

function getRootDomain(domain) {
  return domain.replace(/^www\./, "").split('.').slice(-2).join('.');
}

function getCookieType(cookieDomain, currentRoot) {
  const clean = cookieDomain.replace(/^\./, "");
  const root = getRootDomain(clean);
  return root === currentRoot ? "First-Party" : "Third-Party";
}

function isRelated(cookie, currentRoot) {
  const d = cookie.domain.replace(/^\./, "");
  return d.includes(currentRoot);
}

function classifyCookie(name) {
  const lower = name.toLowerCase();

  if (["fr", "_ga", "_gid", "_fbp", "__gads"].includes(lower)) return "Tracking";
  if (["datr", "sb"].includes(lower)) return "Security";

  if (lower.includes("track") || lower.includes("ads")) return "Tracking";
  if (lower.includes("sess")) return "Session";

  return "Normal";
}

// ===============================
// Cookies
// ===============================

function renderCookies(cookies, root, url) {
  const list = document.getElementById("cookieList");
  if (!list) return;

  list.innerHTML = "";

  cookies.forEach(cookie => {
    if (!isRelated(cookie, root)) return;

    const type = getCookieType(cookie.domain, root);
    const category = classifyCookie(cookie.name);

    const li = document.createElement("li");
    li.textContent = `${cookie.name} (${type} - ${category})`;

    const btn = document.createElement("button");
    btn.textContent = "Delete";

    btn.onclick = () => {
      chrome.cookies.remove({ url: url, name: cookie.name }, () => {
        li.remove();
      });
    };

    li.appendChild(btn);
    list.appendChild(li);
  });
}

function handleCookies() {
  chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
    const tab = tabs[0];
    if (!tab) return;

    const root = getRootDomain(new URL(tab.url).hostname);

    chrome.cookies.getAll({}, cookies => {
      renderCookies(cookies, root, tab.url);
    });
  });
}

// ===============================
// Counters
// ===============================

function updateCounts() {
  chrome.runtime.sendMessage({ type: "GET_COUNTS" }, (data) => {
    if (!data) return;

    document.getElementById("detectedCount").textContent = data.detected;
    document.getElementById("blockedCount").textContent = data.blocked;
  });
}

// ===============================
// Trackers
// ===============================

function showList(data) {
  const list = document.getElementById("trackerList");
  if (!list) return;

  list.innerHTML = "";

  data.forEach(item => {
    const li = document.createElement("li");
    li.textContent = item;
    list.appendChild(li);
  });

  updateCounts();
}

function handleDetected() {
  chrome.runtime.sendMessage({ type: "GET_TRACKERS" }, showList);
}

function handleBlocked() {
  chrome.runtime.sendMessage({ type: "GET_BLOCKED" }, showList);
}

function clearAll() {
  chrome.runtime.sendMessage({ type: "CLEAR_TRACKERS" });

  const list = document.getElementById("trackerList");
  if (list) list.innerHTML = "";

  updateCounts();
}

// ===============================
// Toggle Blocking + Reload
// ===============================

const toggleBtn = document.getElementById("toggleBlocking");

function updateButton(enabled) {
  if (!toggleBtn) return;

  toggleBtn.textContent = enabled
    ? "Disable Blocking ❌"
    : "Enable Blocking ✅";
}

chrome.storage.local.get("blockingEnabled", (data) => {
  updateButton(data.blockingEnabled || false);
});

if (toggleBtn) {
  toggleBtn.addEventListener("click", () => {
    chrome.storage.local.get("blockingEnabled", (data) => {
      const newState = !(data.blockingEnabled || false);

      chrome.runtime.sendMessage({
        type: "TOGGLE_BLOCKING",
        enabled: newState
      });

      updateButton(newState);

      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) chrome.tabs.reload(tabs[0].id);
      });
    });
  });
}

// ===============================
// SMART NLP (FIXED)
// ===============================

function hasPositive(text, keyword) {
  const idx = text.indexOf(keyword);
  if (idx === -1) return false;

  const window = text.substring(Math.max(0, idx - 25), idx);
  const negations = ["not", "do not", "does not", "never", "no"];

  if (negations.some(n => window.includes(n))) return false;

  return true;
}

function analyzeText(text) {
  const lower = text.toLowerCase();

  return {
    collects: hasPositive(lower, "collect") || hasPositive(lower, "information"),
    shares: hasPositive(lower, "share") || hasPositive(lower, "third party"),
    sells: hasPositive(lower, "sell")
  };
}

function analyzeDomain(host) {
  const lower = host.toLowerCase();

  return (
    lower.includes("ads") ||
    lower.includes("track") ||
    lower.includes("analytics")
  );
}

// ===============================
// MAIN ANALYSIS (FINAL)
// ===============================

function handleAnalysis() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    const host = new URL(tab.url).hostname;

    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => document.body.innerText
    }, (results) => {

      const textData = analyzeText(results[0].result);

     
      chrome.runtime.sendMessage({ type: "GET_TRACKERS" }, (trackers) => {

        let score = 100;

        if (textData.collects) score -= 15;
        if (textData.shares) score -= 25;
        if (textData.sells) score -= 35;

        const trackerPenalty = Math.min(trackers.length * 1.2, 30);
        score -= trackerPenalty;

        if (analyzeDomain(host)) score -= 10;

        if (score < 0) score = 0;

        let level = "🟢 Safe";
        if (score < 70) level = "🟡 Medium";
        if (score < 40) level = "🔴 Risky";

        document.getElementById("analysisResult").innerHTML = `
          <b>Smart Privacy Analysis:</b><br><br>

          Collects Data: ${textData.collects ? "Yes" : "No"}<br>
          Shares Data: ${textData.shares ? "Yes" : "No"}<br>
          Sells Data: ${textData.sells ? "Yes" : "No"}<br><br>

          Detected Trackers: ${trackers.length}<br>
          Suspicious Domain: ${analyzeDomain(host) ? "Yes" : "No"}<br><br>

          <b>Score:</b> ${Math.round(score)}/100 ${level}
        `;
      });
    });
  });
}

// ===============================
// Events
// ===============================

document.getElementById("getCookies")?.addEventListener("click", handleCookies);
document.getElementById("getTrackers")?.addEventListener("click", handleDetected);
document.getElementById("getBlocked")?.addEventListener("click", handleBlocked);
document.getElementById("clearTrackers")?.addEventListener("click", clearAll);
document.getElementById("analyzePolicy")?.addEventListener("click", handleAnalysis);

updateCounts();

// ===============================
// GDPR Generator
// ===============================

function getCurrentDomain(callback) {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const url = new URL(tabs[0].url);
    callback(url.hostname);
  });
}
// ===============================
// Extract Website Emails
// ===============================

function extractEmails(text) {

  const regex =
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-z]{2,}/g;

  const matches = text.match(regex);

  return matches || [];
}

// Access Request
function generateAccessRequest() {

  const name =
    document.getElementById("userName").value || "User";

  const email =
    document.getElementById("userEmail").value || "your@email.com";

  getCurrentDomain((domain) => {

    const text = `
Subject: Data Access Request (GDPR)

Dear ${domain},

I am writing to request access to all personal data you hold about me under Article 15 of the GDPR.

Please provide details on:
- What data you collect
- How it is used
- Who it is shared with

My details:
Name: ${name}
Email: ${email}

Please respond within the legally required timeframe.

Regards,
${name}
`;

    document.getElementById("gdprOutput").value = text.trim();
  });
}

// Delete Request
function generateDeleteRequest() {

  const name =
    document.getElementById("userName").value || "User";

  const email =
    document.getElementById("userEmail").value || "your@email.com";

  getCurrentDomain((domain) => {

    const text = `
Subject: Data Deletion Request (GDPR)

Dear ${domain},

I request the deletion of all personal data related to me under Article 17 of the GDPR (Right to Erasure).

My details:
Name: ${name}
Email: ${email}

Please confirm once my data has been deleted.

Regards,
${name}
`;

    document.getElementById("gdprOutput").value = text.trim();
  });
}

// Copy
function copyGDPR() {

  const textarea =
    document.getElementById("gdprOutput");

  textarea.select();

  document.execCommand("copy");
}

// ===============================
// Send Email
// ===============================

function sendEmail() {

  chrome.tabs.query(
    { active: true, currentWindow: true },
    (tabs) => {

      chrome.scripting.executeScript({
        target: { tabId: tabs[0].id },
        func: () => document.body.innerText
      }, (results) => {

        const text = results[0].result;

        const emails = extractEmails(text);

        // نحاول نجيب privacy email
        let targetEmail = "";

        const priority = [
          "privacy",
          "gdpr",
          "dpo",
          "support",
          "contact"
        ];

        for (let p of priority) {

          const found = emails.find(e =>
            e.toLowerCase().includes(p)
          );

          if (found) {
            targetEmail = found;
            break;
          }
        }

        // fallback
        if (!targetEmail && emails.length > 0) {
          targetEmail = emails[0];
        }

        const content =
          document.getElementById("gdprOutput").value;

        const body =
          encodeURIComponent(content);

        const subject =
          encodeURIComponent("GDPR Request");

        const gmailURL =
          `https://mail.google.com/mail/?view=cm&fs=1&to=${targetEmail}&su=${subject}&body=${body}`;

        chrome.tabs.create({
          url: gmailURL
        });
      });
    }
  );
}

// Events
document
  .getElementById("generateAccess")
  ?.addEventListener("click", generateAccessRequest);

document
  .getElementById("generateDelete")
  ?.addEventListener("click", generateDeleteRequest);

document
  .getElementById("copyGDPR")
  ?.addEventListener("click", copyGDPR);

document
  .getElementById("sendGDPR")
  ?.addEventListener("click", sendEmail);