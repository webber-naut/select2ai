const MENU_ID = "select-to-ai";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: 'Send to AI',
    contexts: ["selection"]
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_ID || !tab || !tab.id) return;
  const selectedText = info.selectionText || "";

  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
    await chrome.tabs.sendMessage(tab.id, { type: "SELECT_AI_SHOW_PANEL", text: selectedText });
  } catch (err) {
    console.error("Select to AI: failed to open panel", err);
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message && message.type === "SELECT_AI_CHAT_REQUEST") {
    handleChatRequest(message.payload).then(sendResponse).catch((err) => {
      sendResponse({ ok: false, error: String(err && err.message ? err.message : err) });
    });
    return true;
  }
  if (message && message.type === "SELECT_AI_OPEN_OPTIONS") {
    chrome.runtime.openOptionsPage();
  }
});

async function handleChatRequest(payload) {
  const settings = await chrome.storage.local.get({
    endpoint: "http://localhost:1234/v1/chat/completions",
    model: "local-model",
    temperature: 0.7
  });

  const body = {
    model: settings.model,
    messages: payload.messages,
    temperature: Number(settings.temperature) || 0.7,
    stream: false
  };

  const res = await fetch(settings.endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`LM Studio returned ${res.status}: ${text || res.statusText}`);
  }

  const data = await res.json();
  const content = data && data.choices && data.choices[0] && data.choices[0].message
    ? data.choices[0].message.content
    : JSON.stringify(data);

  return { ok: true, content };
}
