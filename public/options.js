(async () => {
    const checkbox = document.querySelector('#show-native-controls');
    const status = document.querySelector('#status');

    try {
        const { showNativeControls = true } = await chrome.storage.local.get('showNativeControls');
        checkbox.checked = showNativeControls;
        checkbox.disabled = false;
    } catch {
        status.textContent = 'Could not load your setting.';
        return;
    }

    checkbox.addEventListener('change', async () => {
        checkbox.disabled = true;
        try {
            await chrome.storage.local.set({ showNativeControls: checkbox.checked });
            status.textContent = 'Saved.';
        } catch {
            checkbox.checked = !checkbox.checked;
            status.textContent = 'Could not save your setting.';
        } finally {
            checkbox.disabled = false;
        }
    });
})();
