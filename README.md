# Vesalio

A free 3D human anatomy atlas for study: skeleton, joints, ligaments, muscles, vessels, nerves and organs, with Latin (Terminologia Anatomica) and Dutch names, quizzes, flashcards, an atlas section and a course. Dutch interface by default, English optional. **For education, not for diagnosis or treatment.**

Vesalio is named after Andreas Vesalius (1514-1564), the anatomist whose *De humani corporis fabrica* laid the basis of modern anatomy. It was called OsteoAtlas before version 1.7.0.

Version 1.7.0. Runs as a website (GitHub Pages), as a Windows app (Electron), and as an iPhone and Android app (Capacitor, same renderer).

## Builds
- **Website:** the workflow "Browser version (GitHub Pages)" builds `scripts/web-prepare.mjs` after every push to `main`. Settings > Pages > Source must be "GitHub Actions". Address: `https://pwndatomic.github.io/Vesalio/`.
- **Windows:** `BUILD_INSTALLER.bat` (or `npm run dist`) makes the installer and the portable app in `release/`.
- **iPhone and Android:** `scripts/ios-prepare.mjs` builds the web part; the workflows `build-ipa.yml` and `build-apk.yml` wrap it with Capacitor. Artifacts: `Vesalio-ipa` (unsigned) and `Vesalio-apk` (debug-signed).
- The phone and website builds apply the scripts `scripts/ios-patch*.mjs` and `scripts/web-patch*.mjs` to the shared source before building.

## Data and sources
- 3D models and Latin names: Z-Anatomy (CC BY-SA 4.0), built on BodyParts3D. Descriptions: Wikipedia (CC BY-SA 3.0). The separate BodyParts3D model is also available.
- Anatomy Standard (CC BY-NC 4.0, non-commercial): pages, term lists and pictures live in the public data repository `osteoatlas-anatomystandard`; the app reads them from jsDelivr or GitHub. The workflow "Anatomy Standard import" refreshes `data-as/`.
- Course, CT slices and ear model from Anatomy Studio; structure notes and nerve maps from Live Anatomy Atlas. See `NOTICE.md` for the licences and `CREDITS.md` for the credit lines. The app shows them under About > Sources and Licences.

## Privacy
No account and no advertising. The website and phone apps count users anonymously (random session code that exists only in memory, platform, kind of screen, theme, language, version, browser and system classes, country and province from the network) through the Cloudflare Worker in the repository `osteoatlas-stats`; this can be switched off in Settings > Progress and privacy. The Windows app makes no network connections. Progress, favourites and settings stay on your device.

## Controls
Mouse: drag to turn, scroll to zoom, right-drag to move, click to select, click away or Esc to go back to the whole body. Touch: drag, pinch, two-finger drag, tap. Keyboard: arrows, Z Q S D, A / E, Home, Ctrl+K, `?` for the full list. All buttons and keys are explained in About > Controls.

## Licence
The program code is MIT (`LICENSE`). Models, data, texts and pictures keep their own licences (`NOTICE.md`). Anything that contains the Z-Anatomy model must offer those parts under CC BY-SA 4.0, and Anatomy Standard material is non-commercial.

## Commands
`npm run build-data`, `validate-data`, `test-logic`, `check-name`, `check-imports`, `check-secrets`, `generate-legal`, `fetch-licenses`, `optimize-models`, `typecheck`, `build`, `dist`, `start`.
