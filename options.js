const DEFAULTS = {
  endpoint: "http://localhost:1234/v1/chat/completions",
  model: "local-model",
  temperature: 0.7
};

const endpointEl = document.getElementById("endpoint");
const modelEl = document.getElementById("model");
const temperatureEl = document.getElementById("temperature");
const savedMsgEl = document.getElementById("savedMsg");
const saveBtn = document.getElementById("saveBtn");

async function load() {
  const settings = await chrome.storage.local.get(DEFAULTS);
  endpointEl.value = settings.endpoint;
  modelEl.value = settings.model;
  temperatureEl.value = settings.temperature;
}

async function save() {
  const settings = {
    endpoint: endpointEl.value.trim() || DEFAULTS.endpoint,
    model: modelEl.value.trim() || DEFAULTS.model,
    temperature: Number(temperatureEl.value) || DEFAULTS.temperature
  };
  await chrome.storage.local.set(settings);
  savedMsgEl.textContent = "Saved.";
  setTimeout(() => { savedMsgEl.textContent = ""; }, 1500);
}

saveBtn.addEventListener("click", save);
load();
