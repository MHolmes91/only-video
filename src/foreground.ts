import { randomDirection, randomAlphaNumStr } from './utils';

declare global {
    var onlyVideoRestoreEmbed: (() => void) | undefined;
}

(async () => {
    const head = document.head;
    const onlyVideoLog = (s: string) => console.log(`[only video] ${s}`);

    const createVideoSwoopAnimation = (video: HTMLVideoElement): void => {
        const animationName = randomAlphaNumStr();
        const randomHeight = randomDirection() * (Math.ceil(Math.random() * 100) + 100);
        const randomWidth = randomDirection() * (Math.ceil(Math.random() * 100) + 100);

        const css = `
            @keyframes ${animationName} {
                from {
                    left: ${randomWidth}vw;
                    top: ${randomHeight}vh;
                }

                to {
                    left: 0;
                    top: 0;
                }
            }
        `;

        const style = document.createElement('style');
        style.type = 'text/css';
        style.appendChild(document.createTextNode(css));
        head?.appendChild(style);

        video.style.animationName = animationName;
    };

    const setVideoStyling = (video: HTMLVideoElement, showNativeControls: boolean, inGallery = false) => {
        video.removeAttribute('height');
        video.removeAttribute('width');
        video.removeAttribute('style');
        video.className = 'only-video-video';
        video.controls = showNativeControls;

        if (inGallery) {
            createVideoSwoopAnimation(video);
            video.classList.add('only-video-gallery-video');
        }
    };

    const onlyVideo = (theChosenOne: HTMLVideoElement, showNativeControls: boolean) => {
        setVideoStyling(theChosenOne, showNativeControls);
        const container = document.createElement('div');
        container.setAttribute('class', 'only-video-single-container');
        container.appendChild(theChosenOne);
        body.innerHTML = '';
        body.appendChild(container);
    };

    const aSetOfVideos = (videos: NodeListOf<HTMLVideoElement>, showNativeControls: boolean) => {
        const container = document.createElement('div');
        container.setAttribute('class', 'only-video-container');

        const gallery = document.createElement('div');
        gallery.setAttribute('class', 'only-video-gallery');
        container.appendChild(gallery);

        videos.forEach(video => {
            setVideoStyling(video, showNativeControls, true);
            video.muted = true;
            video.addEventListener('click', () => {
                onlyVideo(video, showNativeControls);
            });
            gallery.appendChild(video);
        });
        body.innerHTML = '';
        body.appendChild(container);
    };

    const largestVisible = <T extends HTMLElement>(elements: Iterable<T>): T | undefined => {
        let largest: T | undefined;
        let largestArea = 0;
        for (const element of elements) {
            if (!element.showPopover ||
                !element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;

            const { width, height } = element.getBoundingClientRect();
            const area = width * height;
            if (area > largestArea) {
                largestArea = area;
                largest = element;
            }
        }
        return largest;
    };

    // Fullscreen permission is a signal for media embeds, unlike chat or ads.
    const allowsFullscreen = (frame: HTMLIFrameElement) => frame.hasAttribute('allowfullscreen') ||
        frame.getAttribute('allow')?.split(';').some(directive =>
            /^fullscreen(?:\s|$)/.test(directive.trim()) && !/'none'/.test(directive)
        );

    const findEmbeddedPlayer = (): { frames: HTMLIFrameElement[]; video?: HTMLVideoElement } => {
        const frames: HTMLIFrameElement[] = [];
        let doc: Document | null = document;
        while (doc) {
            if (frames.length) {
                const video = largestVisible(doc.querySelectorAll<HTMLVideoElement>('video:not([popover])'));
                if (video) return { frames, video };
            }
            const frame: HTMLIFrameElement | undefined = largestVisible([...doc.querySelectorAll<HTMLIFrameElement>('iframe:not([popover])')]
                .filter(allowsFullscreen));
            if (!frame) break;
            frames.push(frame);
            doc = frame.contentDocument; // Null at a cross-origin boundary.
        }
        return { frames };
    };

    const expandInPlace = (element: HTMLElement): (() => void) => {
        const doc = element.ownerDocument;
        const view = doc.defaultView;
        if (!view) return () => {};
        const sheet = new view.CSSStyleSheet();
        sheet.replaceSync(`
            .only-video-embed:popover-open {
                position: fixed !important;
                inset: 0 !important;
                width: 100vw !important;
                height: 100vh !important;
                max-width: none !important;
                max-height: none !important;
                box-sizing: border-box !important;
                margin: 0 !important;
                padding: 0 !important;
                border: 0 !important;
                background: black !important;
                object-fit: contain !important;
            }
        `);
        doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
        element.classList.add('only-video-embed');
        element.setAttribute('popover', 'manual');
        element.showPopover();

        return () => {
            if (element.isConnected && element.hasAttribute('popover')) element.hidePopover();
            element.removeAttribute('popover');
            element.classList.remove('only-video-embed');
            doc.adoptedStyleSheets = doc.adoptedStyleSheets.filter(existing => existing !== sheet);
        };
    };

    const getShowNativeControls = async (): Promise<boolean> => {
        const { showNativeControls } = await chrome.storage.local.get('showNativeControls');
        return showNativeControls !== false;
    };

    const expandEmbeddedPlayer = async () => {
        const { frames, video } = findEmbeddedPlayer();
        if (!frames.length) return false;

        const showNativeControls = video ? await getShowNativeControls() : true;
        if (globalThis.onlyVideoRestoreEmbed) return true;
        const restore: (() => void)[] = [];
        globalThis.onlyVideoRestoreEmbed = () => {
            globalThis.onlyVideoRestoreEmbed = undefined;
            while (restore.length) restore.pop()?.();
        };

        // Use each document's top layer without reparenting or reloading its player.
        for (const frame of frames) restore.push(expandInPlace(frame));
        if (video) {
            const originalControls = video.controls;
            video.controls = showNativeControls;
            restore.push(() => { video.controls = originalControls; });
            restore.push(expandInPlace(video));
        }
        return true;
    };

    onlyVideoLog('attempting to make the page video only');
    if (globalThis.onlyVideoRestoreEmbed) {
        globalThis.onlyVideoRestoreEmbed();
        return;
    }
    const body = document.body;
    const videos = document.querySelectorAll('video');
    if (videos.length) {
        const showNativeControls = await getShowNativeControls();
        body.classList.add('only-video-body');
        onlyVideoLog('video only!');
        if (videos.length === 1) {
            onlyVideo(videos[0], showNativeControls);
        } else {
            onlyVideoLog('video set');
            aSetOfVideos(videos, showNativeControls);
        }
    } else if (!await expandEmbeddedPlayer()) {
        onlyVideoLog('no videos');
        const noVideos = document.createElement('div');
        noVideos.setAttribute('class', 'only-video-no-videos');

        const noVideosMessage = document.createElement('div');
        noVideosMessage.setAttribute('class', 'only-video-no-videos-message');
        noVideosMessage.innerText = chrome.i18n.getMessage('noVideosFound');
        noVideos.appendChild(noVideosMessage);

        document.body.appendChild(noVideos);
        setTimeout(() => document.body.removeChild(noVideos), 1500);
    }
})();
