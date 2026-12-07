# Select to AI

Chrome extension: highlight text on any page, right-click → **Send to AI**, and
chat with a local LM Studio model about it in a floating panel.

## Load it in Chrome

1. Open `chrome://extensions`.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select this folder.

## Use LM Studio

1. In LM Studio, load a model and start the local server (Developer tab,
   default `http://localhost:1234`).
2. Click the extension's toolbar icon to open settings and confirm the
   endpoint URL (`http://localhost:1234/v1/chat/completions` by default) and
   model name match LM Studio.

## Use it

1. Select text on any webpage.
2. Right-click → **Send to AI**.
3. A panel appears with the selected text pre-filled (editable), a
   conversation area, and a message box.
4. Type a message (optional) and click **Submit** — the response streams
   back into the panel. Keep chatting; each reply is added to the
   conversation history.
