(() => {
  if (window.__selectAiReady) {
    return;
  }
  window.__selectAiReady = true;

  let panelHost = null;
  let shadow = null;
  let els = {};
  let history = []; // {role, content}
  let dragState = null;

  function ensurePanel() {
    if (panelHost) return;

    panelHost = document.createElement("div");
    panelHost.id = "select-ai-host";
    panelHost.style.position = "fixed";
    panelHost.style.top = "0";
    panelHost.style.left = "0";
    panelHost.style.zIndex = "2147483647";
    document.documentElement.appendChild(panelHost);

    shadow = panelHost.attachShadow({ mode: "open" });

    const style = document.createElement("style");
    style.textContent = `
      * { box-sizing: border-box; }
      .panel {
        position: fixed;
        top: 80px;
        right: 24px;
        width: 380px;
        max-height: 80vh;
        display: flex;
        flex-direction: column;
        background: #1e1f22;
        color: #e8e8ea;
        border-radius: 12px;
        box-shadow: 0 12px 40px rgba(0,0,0,0.45);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        font-size: 13px;
        overflow: hidden;
        border: 1px solid #333;
      }
      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 12px;
        background: #2a2b2f;
        cursor: move;
        user-select: none;
        border-bottom: 1px solid #333;
      }
      .title { font-weight: 600; font-size: 13px; display: flex; align-items: center; gap: 6px; }
      .title .dot { width: 8px; height: 8px; border-radius: 50%; background: #5ec26a; display: inline-block; }
      .header-btns { display: flex; gap: 4px; }
      .icon-btn {
        background: transparent;
        border: none;
        color: #b7b8bd;
        cursor: pointer;
        padding: 4px 6px;
        border-radius: 6px;
        font-size: 14px;
        line-height: 1;
      }
      .icon-btn:hover { background: #3a3b40; color: #fff; }
      .body { padding: 12px; overflow-y: auto; flex: 1; display: flex; flex-direction: column; gap: 10px; }
      label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: #9a9ba0; margin-bottom: 4px; display: block; }
      textarea {
        width: 100%;
        background: #141518;
        color: #e8e8ea;
        border: 1px solid #35363b;
        border-radius: 8px;
        padding: 8px;
        font-family: inherit;
        font-size: 12.5px;
        resize: vertical;
        min-height: 54px;
      }
      textarea:focus { outline: none; border-color: #5a7dff; }
      #selectedText { min-height: 70px; max-height: 160px; }
      .section { display: flex; flex-direction: column; }
      .conversation {
        display: flex;
        flex-direction: column;
        gap: 8px;
        max-height: 240px;
        overflow-y: auto;
        padding-right: 2px;
      }
      .bubble {
        padding: 8px 10px;
        border-radius: 10px;
        line-height: 1.4;
        white-space: pre-wrap;
        word-break: break-word;
        font-size: 12.5px;
      }
      .bubble.user { background: #2d3a63; align-self: flex-end; max-width: 90%; }
      .bubble.assistant { background: #26282c; align-self: flex-start; max-width: 90%; border: 1px solid #333; }
      .bubble.error { background: #4a2626; border: 1px solid #7a3b3b; color: #ffb3b3; }
      .bubble .role { display: block; font-size: 10px; text-transform: uppercase; letter-spacing: 0.04em; opacity: 0.6; margin-bottom: 2px; }
      .inputRow { display: flex; gap: 6px; align-items: flex-end; }
      .inputRow textarea { min-height: 42px; flex: 1; }
      button.submit {
        background: #5a7dff;
        color: #fff;
        border: none;
        border-radius: 8px;
        padding: 8px 14px;
        font-weight: 600;
        cursor: pointer;
        font-size: 12.5px;
        white-space: nowrap;
      }
      button.submit:hover { background: #6d8bff; }
      button.submit:disabled { background: #3a3b40; cursor: default; color: #8a8b90; }
      .status { font-size: 11px; color: #9a9ba0; min-height: 14px; }
      .hidden { display: none !important; }
    `;
    shadow.appendChild(style);

    const panel = document.createElement("div");
    panel.className = "panel";
    panel.innerHTML = `
      <div class="header" id="dragHandle">
        <div class="title"><span class="dot"></span>Select to AI</div>
        <div class="header-btns">
          <button class="icon-btn" id="settingsBtn" title="Settings">⚙</button>
          <button class="icon-btn" id="closeBtn" title="Close">✕</button>
        </div>
      </div>
      <div class="body">
        <div class="section">
          <label for="selectedText">Selected text</label>
          <textarea id="selectedText" placeholder="Nothing selected"></textarea>
        </div>
        <div class="section">
          <label>Conversation</label>
          <div class="conversation" id="conversation"></div>
        </div>
        <div class="section">
          <label for="chatInput">Your message</label>
          <div class="inputRow">
            <textarea id="chatInput" placeholder="Ask something about the selected text..."></textarea>
            <button class="submit" id="submitBtn">Submit</button>
          </div>
          <div class="status" id="status"></div>
        </div>
      </div>
    `;
    shadow.appendChild(panel);

    els = {
      panel,
      selectedText: shadow.getElementById("selectedText"),
      conversation: shadow.getElementById("conversation"),
      chatInput: shadow.getElementById("chatInput"),
      submitBtn: shadow.getElementById("submitBtn"),
      status: shadow.getElementById("status"),
      closeBtn: shadow.getElementById("closeBtn"),
      settingsBtn: shadow.getElementById("settingsBtn"),
      dragHandle: shadow.getElementById("dragHandle")
    };

    els.closeBtn.addEventListener("click", hidePanel);
    els.settingsBtn.addEventListener("click", () => {
      chrome.runtime.sendMessage({ type: "SELECT_AI_OPEN_OPTIONS" });
    });
    els.submitBtn.addEventListener("click", submit);
    els.chatInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        submit();
      }
    });

    setupDrag();
  }

  function setupDrag() {
    els.dragHandle.addEventListener("mousedown", (e) => {
      const rect = els.panel.getBoundingClientRect();
      dragState = {
        offsetX: e.clientX - rect.left,
        offsetY: e.clientY - rect.top
      };
      els.panel.style.right = "auto";
      document.addEventListener("mousemove", onDrag);
      document.addEventListener("mouseup", stopDrag);
    });
  }

  function onDrag(e) {
    if (!dragState) return;
    const x = Math.min(Math.max(0, e.clientX - dragState.offsetX), window.innerWidth - 40);
    const y = Math.min(Math.max(0, e.clientY - dragState.offsetY), window.innerHeight - 40);
    els.panel.style.left = `${x}px`;
    els.panel.style.top = `${y}px`;
  }

  function stopDrag() {
    dragState = null;
    document.removeEventListener("mousemove", onDrag);
    document.removeEventListener("mouseup", stopDrag);
  }

  function showPanel(selectedText) {
    ensurePanel();
    panelHost.style.display = "block";
    els.selectedText.value = selectedText || "";
    els.status.textContent = "";
    els.panel.style.display = "flex";
  }

  function hidePanel() {
    if (panelHost) panelHost.style.display = "none";
  }

  function addBubble(role, content) {
    const div = document.createElement("div");
    div.className = `bubble ${role}`;
    const roleLabel = document.createElement("span");
    roleLabel.className = "role";
    roleLabel.textContent = role === "user" ? "You" : role === "error" ? "Error" : "AI";
    div.appendChild(roleLabel);
    const text = document.createElement("span");
    text.textContent = content;
    div.appendChild(text);
    els.conversation.appendChild(div);
    els.conversation.scrollTop = els.conversation.scrollHeight;
  }

  async function submit() {
    const userMessage = els.chatInput.value.trim();
    const context = els.selectedText.value.trim();

    if (!userMessage && !context) {
      els.status.textContent = "Add a message or selected text first.";
      return;
    }

    const effectiveUserMessage = userMessage || "Please help with the selected text above.";
    addBubble("user", effectiveUserMessage);
    els.chatInput.value = "";
    els.submitBtn.disabled = true;
    els.status.textContent = "Thinking...";

    const messages = [];
    if (context) {
      messages.push({
        role: "system",
        content: `The user selected the following text from a webpage. Use it as context for the conversation.\n\n"""\n${context}\n"""`
      });
    }
    for (const turn of history) {
      messages.push({ role: turn.role, content: turn.content });
    }
    messages.push({ role: "user", content: effectiveUserMessage });

    try {
      const response = await chrome.runtime.sendMessage({
        type: "SELECT_AI_CHAT_REQUEST",
        payload: { messages }
      });

      if (!response || !response.ok) {
        throw new Error((response && response.error) || "Unknown error");
      }

      history.push({ role: "user", content: effectiveUserMessage });
      history.push({ role: "assistant", content: response.content });
      addBubble("assistant", response.content);
      els.status.textContent = "";
    } catch (err) {
      addBubble("error", `${err && err.message ? err.message : err}\n\nIs LM Studio running with its local server started? Check the extension settings for the endpoint URL.`);
      els.status.textContent = "";
    } finally {
      els.submitBtn.disabled = false;
    }
  }

  chrome.runtime.onMessage.addListener((message) => {
    if (message && message.type === "SELECT_AI_SHOW_PANEL") {
      showPanel(message.text);
    }
  });
})();
