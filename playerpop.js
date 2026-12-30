import { StreamPlayer } from "./stream-player.js";

// Extract the voice name and selected text from the query parameters
const params = new URLSearchParams(window.location.search);
const voiceName = params.get("title");
const selectedText = params.get("text");

if (voiceName) {
  document.title = voiceName;
  document.getElementById(
    "voiceName"
  ).textContent = `Playing Voice: ${voiceName}`;
}

const selectedTextElement = document.getElementById("selectedText");
if (selectedText) {
  selectedTextElement.textContent = `Selected Text: "${selectedText}"`;
} else {
  selectedTextElement.textContent = "No text selected.";
}

const audioPlayer = document.getElementById("audioPlayer");
const streamPlayer = new StreamPlayer(audioPlayer);

const requestData = {
  input: selectedText,
  voice: voiceName,
  model: "kokoro",
  response_format: "mp3",
  stream: true,
};

chrome.storage.sync.get(['ipAddress', 'port', 'speed'], (data) => {
  const ip = data.ipAddress || '100.114.83.72';
  const port = data.port || '8880';
  const speed = parseFloat(data.speed) || 1.0;

  // Add speed to request data
  requestData.speed = speed;

  const apiUrl = `http://${ip}:${port}/v1/audio/speech`;

  const fetchPromise = fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestData),
  });

  streamPlayer.play(fetchPromise);
});
