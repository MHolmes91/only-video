global.chrome = {
  storage: {
    local: { get: jest.fn(), set: jest.fn() }
  }
};

beforeEach(() => {
  document.body.innerHTML = '<input type="checkbox" id="show-native-controls" disabled><p id="status"></p>';
  chrome.storage.local.get.mockReset().mockResolvedValue({});
  chrome.storage.local.set.mockReset().mockResolvedValue();
  jest.resetModules();
});

test('loads the default and saves a change to the controls setting', async () => {
  await import('../public/options.js');
  const checkbox = document.querySelector('#show-native-controls');
  expect(checkbox.checked).toBe(true);
  expect(checkbox.disabled).toBe(false);

  checkbox.click();
  await Promise.resolve();

  expect(chrome.storage.local.set).toHaveBeenCalledWith({ showNativeControls: false });
  expect(document.querySelector('#status').textContent).toBe('Saved.');
});

test('restores the saved setting when options reopen', async () => {
  chrome.storage.local.get.mockResolvedValue({ showNativeControls: false });
  await import('../public/options.js');

  expect(document.querySelector('#show-native-controls').checked).toBe(false);
});
