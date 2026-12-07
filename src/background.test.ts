jest.useFakeTimers();

const addListener = jest.fn();
global.chrome = {
  action: { onClicked: { addListener } },
  scripting: {
    executeScript: jest.fn().mockResolvedValue([]),
    insertCSS: jest.fn().mockResolvedValue(undefined),
  },
  i18n: { getMessage: jest.fn().mockReturnValue('no videos') },
  storage: { local: { get: jest.fn().mockResolvedValue({}) } },
} as unknown as typeof chrome;

beforeAll(async () => {
  await import('./background');
});

describe('background onClicked', () => {
  test('injects foreground script and css', async () => {
    const handler = addListener.mock.calls[0][0];
    await handler({ id: 1 });
    expect(chrome.scripting.executeScript).toHaveBeenCalledWith({
      target: { tabId: 1 },
      files: ['foreground.js'],
    });
    expect(chrome.scripting.insertCSS).toHaveBeenCalledWith({
      target: { tabId: 1 },
      files: ['only-video.css'],
    });
  });
});

describe('foreground multiple videos', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    jest.resetModules();
  });

  test('handles multiple videos', async () => {
    document.body.innerHTML = '<video id="v1"></video><video id="v2"></video>';
    await import('./foreground');
    await jest.advanceTimersByTimeAsync(0);
    const gallery = document.querySelector('.only-video-gallery');
    expect(gallery).not.toBeNull();
    expect(gallery?.querySelectorAll('video[controls]')).toHaveLength(2);
  });

  test('focuses on single video when clicked', async () => {
    document.body.innerHTML = '<video id="v1"></video><video id="v2"></video>';
    await import('./foreground');
    await jest.advanceTimersByTimeAsync(0);
    const video = document.getElementById('v1');
    video?.click();
    const single = document.querySelector('.only-video-single-container');
    expect(single).not.toBeNull();
    expect(single?.querySelectorAll('video').length).toBe(1);
    expect(document.querySelector('.only-video-gallery')).toBeNull();
  });
});
