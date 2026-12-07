jest.useFakeTimers();

const getStorage = jest.fn();
global.chrome = {
  i18n: { getMessage: jest.fn().mockReturnValue('no videos') },
  storage: { local: { get: getStorage } }
} as unknown as typeof chrome;

const mockLayout = (element: HTMLElement, width: number, height = 400) => {
  const doc = element.ownerDocument;
  doc.adoptedStyleSheets = [];
  doc.defaultView!.CSSStyleSheet.prototype.replaceSync = jest.fn();
  element.showPopover = jest.fn();
  element.hidePopover = jest.fn();
  element.checkVisibility = () => !element.hidden;
  element.getBoundingClientRect = () => ({ width, height } as DOMRect);
};

const activate = async () => {
  await import('./foreground');
  await jest.advanceTimersByTimeAsync(0);
};

describe('foreground script', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    jest.clearAllTimers();
    jest.resetModules();
    getStorage.mockReset().mockResolvedValue({});
  });

  test('adds native controls by default to a single video', async () => {
    document.body.innerHTML = '<video></video>';
    await activate();
    const container = document.querySelector('.only-video-single-container');
    expect(container).not.toBeNull();
    expect(container?.querySelector('video')?.hasAttribute('controls')).toBe(true);
  });

  test.each([1, 2])('removes native controls when disabled (%i videos)', async count => {
    getStorage.mockResolvedValue({ showNativeControls: false });
    document.body.innerHTML = '<video controls></video>'.repeat(count);
    await activate();

    expect(document.querySelectorAll('.only-video-video')).toHaveLength(count);
    expect(document.querySelector('video[controls]')).toBeNull();

    if (count > 1) {
      document.querySelector('video')!.click();
      expect(document.querySelector('.only-video-single-container video')!.hasAttribute('controls')).toBe(false);
    }
  });

  test('expands the largest visible fullscreen embed in place and restores it on a second click', async () => {
    document.body.innerHTML = `
      <section><iframe id="player" allow="autoplay; fullscreen"></iframe></section>
      <iframe id="preview" allowfullscreen></iframe>
      <iframe id="chat"></iframe>
      <iframe id="hidden" allowfullscreen hidden></iframe>
    `;
    const player = document.querySelector<HTMLIFrameElement>('#player')!;
    const parent = player.parentElement;
    for (const frame of document.querySelectorAll('iframe')) {
      mockLayout(frame, frame.id === 'preview' ? 300 : frame.id === 'player' ? 640 : 800);
    }
    Object.defineProperty(player, 'contentDocument', { value: null });

    await activate();

    expect(document.querySelectorAll('iframe.only-video-embed')).toHaveLength(1);
    expect(player.getAttribute('popover')).toBe('manual');
    expect(player.parentElement).toBe(parent);
    expect(player.showPopover).toHaveBeenCalledTimes(1);
    expect(document.querySelector('.only-video-no-videos')).toBeNull();

    jest.resetModules();
    await activate();

    expect(player.hidePopover).toHaveBeenCalledTimes(1);
    expect(player.hasAttribute('popover')).toBe(false);
    expect(document.querySelector('iframe.only-video-embed')).toBeNull();
    expect(player.parentElement).toBe(parent);
    expect(document.querySelectorAll('iframe')).toHaveLength(4);
  });

  test('expands same-origin frames down to the video and restores each document', async () => {
    document.body.innerHTML = '<aside>Chat</aside><iframe allowfullscreen></iframe>';
    const outer = document.querySelector('iframe')!;
    const wrapper = outer.contentDocument!;
    wrapper.body.innerHTML = '<aside>Wrapper overlay</aside><iframe allowfullscreen></iframe>';
    const inner = wrapper.querySelector('iframe')!;
    const player = inner.contentDocument!;
    player.body.innerHTML = '<section><video></video><aside>Player overlay</aside></section>';
    const video = player.querySelector('video')!;
    const parent = video.parentElement;
    const path = [outer, inner, video];
    for (const element of path) mockLayout(element, 640);

    await activate();

    for (const element of path) {
      expect(element.showPopover).toHaveBeenCalledTimes(1);
      expect(element.ownerDocument.adoptedStyleSheets).toHaveLength(1);
    }
    expect(video.controls).toBe(true);
    expect(video.parentElement).toBe(parent);
    expect(player.querySelector('aside')).not.toBeNull();

    jest.resetModules();
    await activate();

    for (const element of path) {
      expect(element.hidePopover).toHaveBeenCalledTimes(1);
      expect(element.hasAttribute('popover')).toBe(false);
      expect(element.ownerDocument.adoptedStyleSheets).toHaveLength(0);
    }
    expect(video.controls).toBe(false);
    expect(video.parentElement).toBe(parent);
  });

  test('handles no videos when the only iframe is chat', async () => {
    document.body.innerHTML = '<iframe title="Live chat"></iframe>';
    await activate();
    const notice = document.querySelector('.only-video-no-videos');
    expect(notice).not.toBeNull();
    jest.runAllTimers();
    expect(document.querySelector('.only-video-no-videos')).toBeNull();
  });
});
