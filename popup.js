document.addEventListener('DOMContentLoaded', () => {
    const ipAddressInput = document.getElementById('ipAddress');
    const portInput = document.getElementById('port');
    const characterVoiceInput = document.getElementById('characterVoice');
    const languageSelect = document.getElementById('language');
    const speedInput = document.getElementById('speed');
    const speedValue = document.getElementById('speedValue');
    const saveButton = document.getElementById('save');
    const buyCoffeeButton = document.getElementById('buyCoffee');

    // Load saved settings
    chrome.storage.sync.get(['ipAddress', 'port', 'characterVoice', 'language', 'speed'], (data) => {
        ipAddressInput.value = data.ipAddress || '100.114.83.72';
        portInput.value = data.port || '8880';
        if (data.characterVoice) characterVoiceInput.value = data.characterVoice;
        if (data.language) languageSelect.value = data.language;
        if (data.speed) {
            speedInput.value = data.speed;
            speedValue.textContent = data.speed;
        }
    });

    // Update speed value display
    speedInput.addEventListener('input', () => {
        speedValue.textContent = speedInput.value;
    });

    // Save settings
    saveButton.addEventListener('click', () => {
        const ipAddress = ipAddressInput.value;
        const port = portInput.value;
        const characterVoice = characterVoiceInput.value;
        const language = languageSelect.value;
        const speed = speedInput.value;

        chrome.storage.sync.set({
            ipAddress: ipAddress,
            port: port,
            characterVoice: characterVoice,
            language: language,
            speed: speed
        }, () => {
            console.log('Settings saved');
            // Notify background script to update settings (optional but good practice)
            chrome.runtime.sendMessage({ action: "settingsUpdated" });

            // Visual feedback (optional)
            saveButton.textContent = 'Saved!';
            setTimeout(() => {
                saveButton.textContent = 'Save';
            }, 1000);
        });
    });

    // Buy me a coffee button - Open Stripe checkout
    buyCoffeeButton.addEventListener('click', () => {
        // Replace with your actual Stripe checkout URL
        const stripeCheckoutUrl = 'https://buy.stripe.com/test_8wM8xd1onfwNbh63cc';
        window.open(stripeCheckoutUrl, '_blank');
    });
});
