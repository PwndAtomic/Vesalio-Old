# Vesalio

Free 3D human anatomy atlas for study: skeleton, joints, ligaments, muscles, vessels, nerves and organs, with Latin and Dutch names, quiz, flashcards, atlas and course. Dutch by default, English optional. **Education only, not for diagnosis.**

Named after Andreas Vesalius, founder of modern anatomy. Version 1.7.0.

## Use it
- **Website:** https://pwndatomic.github.io/Vesalio-Old/ (built by GitHub Actions on every push).
- **Windows, iPhone, Android:** run the workflow "Release" (Actions tab): it builds the EXE, IPA and APK and attaches them to a GitHub Release.
- **Controls:** all buttons and keys are listed in the app under About > Controls.

## Build
```
npm install
npm run dist        # Windows installer and portable app in release/
node scripts/web-prepare.mjs   # website in www-web/
```
The phone and website builds apply `scripts/ios-patch*.mjs` and `scripts/web-patch*.mjs` to the shared source before building.

## Sources and licences
Models and Latin names: Z-Anatomy (CC BY-SA 4.0) on BodyParts3D. Descriptions: Wikipedia (CC BY-SA 3.0). Anatomy Standard pages and pictures (CC BY-NC 4.0, non-commercial). Course, CT and ear from Anatomy Studio; notes and nerve maps from Live Anatomy Atlas. Program code: MIT. Details in `NOTICE.md` and `CREDITS.md`.

## Privacy
No account, no advertising. The website and phone apps count users anonymously (coarse classes only, no name or address); switch it off in Settings. The Windows app makes no network connections. Progress stays on your device.
