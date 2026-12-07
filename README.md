# Only Video

[![CI](https://github.com/<OWNER>/<REPO>/actions/workflows/ci.yml/badge.svg)](https://github.com/<OWNER>/<REPO>/actions/workflows/ci.yml)

Chrome extension to hide everything except video elements. On pages without a direct video, Only Video can expand a fullscreen-capable embedded player to fill the tab. It follows same-origin player frames to the video when it can, covering surrounding overlays without removing or reloading the frames. Click the extension again to restore the embed layout. This does not block ad requests or skip ads in the video stream.

## Options

Right-click the Only Video toolbar icon and choose **Options** to toggle **Show native video controls** (on by default). The setting adds or removes the HTML `controls` attribute the next time you activate Only Video on a direct or same-origin nested video. Cross-origin players keep their own controls.

See the [privacy policy](PRIVACY.md) for how Only Video uses the Chrome `storage` permission.

## Prerequisites

This project uses the latest Node.js LTS release (v22). The repository includes
an `.nvmrc` file, so running `nvm use` will automatically select the correct
version.

The extension source code is written in **TypeScript**, which is compiled during
the build process.

## Installing from Releases

Automated GitHub releases include a prebuilt copy of the extension and an auto-generated changelog describing the changes.
To install:

1. Visit the [releases page](../../releases) and download the `only-video.zip` file from the latest release.
2. Extract the archive to a folder on your computer.
3. Open `chrome://extensions` in Chrome and enable **Developer mode**.
4. Choose **Load unpacked** and select the extracted folder.
Updates will also be available from the same releases page.

Chrome will load the extension from that directory.

## Building Locally

Run the following commands to build the extension yourself:

```bash
npm install
npm run build
```

The compiled extension will be in the `dist/` directory.

## Incrementing the Version

Run `npm version <patch|minor|major>` to bump the project version. The `version` script will automatically update `public/manifest.json` so its version matches `package.json`.

## Updating the Chrome Web Store listing

Bump the version above the latest version uploaded to the listing. Rebuild,
then zip the contents of `dist/` (with `manifest.json` at the root). Upload
that ZIP to the existing item in the Chrome Web Store Developer Dashboard and
submit it for review. A GitHub release does not publish to the Chrome Web Store.

