// Event Listener when the extension is installed
// Event Listener when the extension is installed
chrome.runtime.onInstalled.addListener(() => {
  console.log("Extension installed");
  initializeContextMenu();
  chrome.notifications.create({
    type: "basic",
    iconUrl: "images/icon.png",
    title: "TTS Extension Installed",
    message:
      'Right-click on selected text and choose "Play TTS" to use the extension.',
  });
});

// Event Listener when Chrome starts
chrome.runtime.onStartup.addListener(() => {
  console.log("Extension started");
  initializeContextMenu();
});

// Listener for settings updates from popup.js
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "settingsUpdated") {
    console.log("Settings updated, refreshing context menu...");
    initializeContextMenu();
  }
});

function initializeContextMenu() {
  chrome.storage.sync.get(['ipAddress', 'port'], (data) => {
    const ip = data.ipAddress || '100.114.83.72';
    const port = data.port || '8880';
    const apiUrl = `http://${ip}:${port}/v1/audio/voices`;
    createContextMenu(apiUrl);
  });
}

// Function to create the context menus
function createContextMenu(apiUrl) {
  chrome.contextMenus.removeAll(() => {
    // Create the main Play TTS context menu (as a standalone actionable item)
    chrome.contextMenus.create(
      {
        id: "playTTS",
        title: "Play",
        contexts: ["selection"],
      },
      () => {
        if (chrome.runtime.lastError) {
          console.error(
            "Error creating Play TTS menu:",
            chrome.runtime.lastError
          );
        } else {
          console.log("Play TTS menu created");
        }
      }
    );

    // Create the Voices submenu (not an actionable item)
    chrome.contextMenus.create(
      {
        id: "voicesParent",
        title: "Voices",
        contexts: ["selection"],
      },
      () => {
        if (chrome.runtime.lastError) {
          console.error(
            "Error creating Voices submenu:",
            chrome.runtime.lastError
          );
        } else {
          console.log("Voices submenu created");
          // Fetch and create submenu items for voices
          fetchVoicesAndCreateSubmenu(apiUrl);
        }
      }
    );
  });
}

function fetchVoicesAndCreateSubmenu(apiUrl) {
  console.log("Fetching available voices...");
  console.log(`Fetching voices from: ${apiUrl}`);

  fetch(apiUrl)
    .then((response) => {
      if (!response.ok) {
        console.warn("Could not fetch voices. Ensure TTS server is running.");
        return []; // Return empty array to proceed without error
      }
      return response.json();
    })
    .then((data) => {
      console.log("Voices fetched:", data);
      const voiceList = data.voices || data; // Handle if wrapped in object or direct array

      if (!voiceList || !Array.isArray(voiceList) || voiceList.length === 0) {
        console.warn("No voices available.");
        return;
      }

      voiceList.forEach((voice) => {
        const voiceId = voice;
        chrome.contextMenus.create(
          {
            id: voiceId,
            parentId: "voicesParent", // Attach to Voices parent
            title: voice,
            contexts: ["selection"],
          },
          () => {
            if (chrome.runtime.lastError) {
              console.error(
                `Error creating submenu for voice "${voice}" with ID "${voiceId}":`,
                chrome.runtime.lastError
              );
            } else {
              console.log(`Submenu created for voice: ${voice}`);
            }
          }
        );
      });
    })
    .catch((error) => {
      console.error("Error fetching voices:", error);
      chrome.contextMenus.create({
        id: "errorVoices",
        parentId: "voicesParent",
        title: "Unable to fetch voices (Check Connection)",
        enabled: false,
        contexts: ["selection"],
      });
    });
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  const menuItemId = info.menuItemId;
  const selectionText = info.selectionText;

  console.log(`Menu item clicked: ${menuItemId}`);
  console.log(`Selected text: ${selectionText}`);

  if (!selectionText) {
    console.error("No text selected");
    chrome.notifications.create({
      type: "basic",
      iconUrl: "images/icon.png",
      title: "Error",
      message: "No text selected for TTS.",
    });
    return;
  }

  // Retrieve saved default voice
  chrome.storage.sync.get(['characterVoice'], (data) => {
    let characterVoice = data.characterVoice || "female_01.wav"; // Use saved or default

    if (menuItemId !== "playTTS") {
      characterVoice = menuItemId; // Use the voice from the submenu if clicked directly
    }

    console.log("Final characterVoice being used:", characterVoice);

    const requestData = {
      input: selectionText,
      voice: characterVoice,
      model: "kokoro",
      response_format: "mp3",
      stream: true,
    };

    console.log("Request Data:", requestData);

    generateAndPlayTTS(requestData, tab, characterVoice, selectionText);
  });
});

// Function to generate and play TTS
// Function to generate and play TTS
async function generateAndPlayTTS(
  data,
  tab,
  selectedVoice,
  selectionText
) {
  try {
    console.log("Opening player popup for:", data);

    const popupUrl = `playerpop.html?title=${encodeURIComponent(selectedVoice)}&text=${encodeURIComponent(
      selectionText
    )}`;

    chrome.windows.create(
      {
        url: popupUrl,
        type: "popup",
        width: 500,
        height: 500,
        left: 100,
        top: 100,
      },
      function (window) {
        console.log(`Popup window created for voice: ${selectedVoice}`, window);
      }
    );
  } catch (error) {
    console.error("Error creating popup:", error.message);

    chrome.notifications.create({
      type: "basic",
      iconUrl: "images/icon.png",
      title: "Error",
      message:
        "Error opening TTS player. Please try again.",
    });
  }
}
