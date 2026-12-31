# Anatavio

<img src="public/logo.svg" width="72" height="72" alt="Anatavio logo">

Free 3D human anatomy atlas for study: skeleton, joints, ligaments, muscles, vessels, nerves and organs, with Latin and Dutch names, quiz, flashcards, atlas and course. Dutch by default, English optional. **Education only, not for diagnosis.**

See current release for the version.

## Use it
- **Website:** https://pwndatomic.github.io/anatavio/ (landing page; [open the atlas](https://pwndatomic.github.io/anatavio/app/), [downloads](https://pwndatomic.github.io/anatavio/#downloads)).
- **Windows, iPhone, Android:** run the workflow "Release" (Actions tab) for all three, or "Release Windows" for the EXE only. They are attached to a GitHub Release.
- **Controls:** all buttons and keys are listed in the app under About > Controls.
- **Extra (the + button, or Ctrl+Shift+E):** share link, ruler, drawing with PNG, peeling the layers, saved views with a slideshow, turntable, clean view, brightness.
- **Study+ (Ctrl+Shift+L):** spaced repetition, weak spots, streak and daily goal, exam, notes, backup.

## Study and reference
- Every structure has an identification deck and additional cards where data exists. Open a deck directly from the information panel, or filter by layer, anatomical sublayer, side, region, text and question type. Each visual card renders the existing highlighted 3D geometry, with optional neighbouring anatomy and four viewing angles; no AI-generated anatomical images. Reviews keep their own due dates; only the current layer is loaded for a 3D card.
- The reference library contains 2,519 human-linked Uberon concepts (CC BY 3.0), with synonyms, FMA IDs and ontology relationships. Text-only concepts do not claim a 3D mesh.
- Bilingual function summaries cite NCI SEER training sections; Wikidata (CC0) supplies available muscle and nerve fields.
- Responsive phone and tablet study panels, search, tools, quick actions and accessible controls.

- Anatomical sublayers: independently show, hide or solo classified vessels, nerves, tendons, fascia, cartilage, organs and more. BodyParts3D has a separately exported skin layer (Cutis); existing structure IDs and flashcard progress are retained. Classifications based on model terminology are not medically verified.

## One build for everything
The Windows app is the same build as the website (`scripts/web-prepare.mjs` makes `www-web/`), packed with a small Electron shell (`desktop/main.cjs`) that serves it as `vesalio://app/`. So the PC layout, Anatomy Standard, statistics and the update check are identical. The shell only allows the network hosts the app needs.

```
npm install
npm run dist      # installer and portable app in release/ (also: BUILD_INSTALLER.bat)
npm start         # run the Windows app from the source
```
The phone and website builds apply `scripts/ios-patch*.mjs` and `scripts/web-patch*.mjs` to the shared source before building.

## Checks
- A failed website build opens an issue automatically.
- `Smoke test (browser)` opens the built site in Chromium at desktop and phone size, checks for crashes, that the Extra menu fits the window and that the switches in Settings sit on the same line as their text. Screenshots are saved in the run (Artifacts > smoke-screenshots).
- The Extra menu has a button that copies build id, browser and the latest errors, for a problem report.

## Sources and licences
Models and Latin names: Z-Anatomy (CC BY-SA 4.0) on BodyParts3D. Descriptions: Wikipedia (CC BY-SA 3.0). Anatomy Standard pages and pictures (CC BY-NC 4.0, non-commercial). Course, CT and ear from Anatomy Studio; notes and nerve maps from Live Anatomy Atlas. Program code: MIT. Details in `NOTICE.md` and `CREDITS.md`.

## Privacy
No account, no advertising. All builds count users anonymously (coarse classes only, no name or address); switch it off in Settings. The apps also look for a newer version. Progress stays on your device.

## Atlas Labs

Open Atlas → Labs on mobile, tablet or desktop: spinal-root sensory and motor learning cards with anatomical context, isolated schematic elbow/knee motion, on-demand HRA female reference anatomy, an external pathology-model reference, and downloadable regional GLB snapshots from Z-Anatomy. Exported snapshots can be opened locally in the Labs viewer; this does not change the app's layer-based offline cache. Compatible WebXR devices can view a loaded reference or local file in AR; iOS/browser support varies. All resources are educational, not diagnostic. See [CREDITS.md](CREDITS.md).

### Expanded visual study and dissection

Atlas → Labs now includes 20 individually credited source images (radiographs, CT, MRI, real cryosections and dissections, and neuroanatomy), active-recall cards with local progress, a daily practice entry point, image zoom and radiology contrast controls, and related Z-Anatomy selections. Specimen photographs are opt-in. The regional 3D dissection preview can peel selected tissue-system groups without changing the main model. Seven schematic joint demonstrations use isolated Z-Anatomy bone meshes; associated muscles can be opened in the main viewer. The reference viewer accepts local GLB, STL and OBJ files. External reference libraries remain separate. These are educational previews, not registered medical imaging volumes or clinical simulations. No pronunciation additions. See [CREDITS.md](CREDITS.md) for per-image sources.

### Mobile workspace maintenance (2026-12-30)

Unified search and filters, direct learning-module navigation, keyboard-aware panels, measured camera insets, safer grouped movement and improved sublayer rows. See the [source review and remaining verification](docs/AUDIT-2026-12-30.md).
