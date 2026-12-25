# OsteoAtlas

3D human anatomy atlas for Windows (Electron, TypeScript, Three.js, React). Latin (Terminologia Anatomica 2) and Dutch names; Dutch interface by default, English optional. **For education, not for diagnosis or treatment.**

Version 1.7.0. **Honest status:** the Z-Anatomy export (version 1.1.0) ran on a real PC and showed the models, the Latin names and the landmarks. Version 1.7.0 changes the zoom, visibility, labels, landmark positions, layers and the Dutch name box, and has not been run yet; read UNVERIFIED.md. The 3D files are made by you from the Z-Anatomy Blender file and are not in the ZIP.## Build the installer and the portable app
1. Export the Z-Anatomy files (below) and copy all of them into `models\z-anatomy\` in this folder.
2. Put the folder on a local drive with at least 5 GB free (Windows 10 22H2 or Windows 11, x64).
3. Double-click `BUILD_INSTALLER.bat`. It checks Windows, disk space and winget, installs Node.js LTS with winget if missing, installs the npm packages, generates the icon, downloads the official license texts, collects credits, checks that the Z-Anatomy files are present, generates the anatomy data from them, validates the data, runs the logic tests and the name, import and secret checks, type-checks, builds, packages, runs a smoke test and opens `release`.
4. Results in `release/`: `OsteoAtlas-Perplexity-Setup-<version>.exe` and `OsteoAtlas-Perplexity-Portable-<version>.exe`. Expect about 150 MB of models inside.
5. Everything is logged to `build.log`; if a step fails, paste the last 80 lines. A failed smoke test does not delete the installers.

Network use happens **only in the build script**: winget (Node.js, only if missing), the npm registry, the GitHub downloads of `electron` and `electron-builder`, and creativecommons.org for license texts. The installed app makes no network connections.

## The 3D model: Z-Anatomy, exported by you
Source: https://www.z-anatomy.com/ (Blender file `Startup.blend`, CC BY-SA 4.0, built on BodyParts3D). The Blender file holds the 3D models, a `Translations` table with the Latin (Terminologia Anatomica) names, Wikipedia definitions, and text labels with pin lines that mark small features such as the spinous process. Eight files are made from it with the scripts you ran in `zexport`:
- `skeleton.glb`, `joints.glb` (joints, ligaments, discs, menisci), `muscles.glb`, `vessels.glb`, `nerves.glb` (also brain structures and eye/ear parts), `organs.glb`, `lymphoid.glb` (shown in the Organs layer): uncompressed, full quality, modifiers applied, curves converted to meshes.
- `structures.json`, `translations.csv`, `definitions.json`, `landmarks.json`: from `export_lexicon.py`.
`npm run build-data` (run by the build) turns them into `data/*.json`: Latin names from the table (the English name is shown where the table has none), definitions (Wikipedia, CC BY-SA 3.0, shortened), regions from the Z-Anatomy groups, difficulty levels from a rough rule, and about 780 landmark positions. There are **no Dutch names**: the Dutch field repeats the Latin name. The report is `models/z-anatomy/data-report.md`.
- **Layers:** Skeleton, Joints (capsules, discs, menisci), Ligaments (all ligaments, membranes and retinacula, taken from the same joints file), Muscles, Vessels (arteries, veins, lymph vessels), Nerves (also the brain and sense organs), Organs (also the lymphoid organs). Layers are shown in their own colours from the model.
- **Regions** are the Z-Anatomy groups; groups with fewer than six structures are merged into their parent group, and the category of a structure is its region, so there are no duplicate or tiny categories.
- **Dutch names:** the info panel has a box "Nederlandse naam": type a name and press Opslaan. It is saved on this PC (`%LOCALAPPDATA%\\OsteoAtlas\\data\\dutch-names.json`) and shown instead of the Latin name when the display is set to Dutch. The search index picks it up after a restart.
- **Clicking on empty space** only drops the selection; the camera stays where it is.
- **Structures inside other structures** (nerve branches, liver segments) are moved to the top level when the model loads, so each can be selected on its own.
- **Landmarks** (about 760) are markers for the selected structure (all of them at the closest zoom). The build puts each marker on the vertex of the structure that is nearest to the label's pin line, trying both ends of the pin and keeping the end that lies closer to the surface; landmarks that only repeat the name of their structure are dropped. Shift+click in landmark edit mode moves one.
- **Possibly non-commercial parts:** a third party reports the kidney (CC BY-NC) and the inner ear (CC BY-NC-SA) in the Z-Anatomy data as non-commercial. I could not verify this. They are listed in the data report. Think about it before you share the installer.

## Privacy and security
- No telemetry, no automatic updates (`publish: null`), no remote content. Every http/https/ws/ftp request is cancelled by the main process. Chromium's background networking is switched off, and the page has a strict Content Security Policy (`default-src 'self'`).
- Electron hardening: `contextIsolation` on, `nodeIntegration` off, renderer sandboxed, DevTools off in the packaged app, webviews and new windows denied, navigation limited to the app's own `osteo://` protocol, all permission requests denied (except copying to the clipboard), model files served only from fixed folders with a file-name whitelist, and all IPC input validated.
- No secrets in the app, installer, ZIP or logs; `npm run check-secrets` fails the build if a key-like value appears.
- Your data stays in `%LOCALAPPDATA%\OsteoAtlas` (see below). The About page states all of this.

## Licenses and credits
Credits are in `CREDITS.json` / `CREDITS.md`; the app shows them in **About > Credits**, the installer shows them on its license page, and `THIRD_PARTY_LICENSES.txt` plus the `LICENSES` folder hold the texts (About > Licenses). Required attributions:
- Z-Anatomy - The libre 3D atlas of anatomy, CC BY-SA 4.0
- BodyParts3D, (c) The Database Center for Life Science licensed under CC Attribution-Share Alike 2.1 Japan
- Wikipedia - CC-BY-SA 3.0

**Share-alike, in plain words:** you may use and adapt the model, also commercially, but you must keep these credits, say what you changed (the export steps are listed in CREDITS.json), and anything you distribute that contains the model, such as the installer, the portable build or an edited model file, must offer the model parts under the same license. The app's own program code is separate. This is a summary, not legal advice.

## More from the Z-Anatomy file: joints and muscle attachments
Two extra files come from one more Blender script, `scripts/blender/export_extra.py` (copy it to `zexport`):
```
"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b "C:\Users\hasna\Downloads\Compressed\Z-Anatomy\Z-Anatomy\Startup.blend" -P export_extra.py -- "C:\Users\hasna\Desktop\z-anatomy-export"
```
It writes `joints-tree.json` (the joint collections of the file and the meshes in each), `insertions.glb` (muscle attachment areas), `regions.glb` (regions of the body), `reference.glb` (reference lines, planes and movements) and `cross-sections.json` (names and positions of the 3 cross section planes, for information only: they have no faces). Copy the first four to `models\\z-anatomy\\` with the other files. Without them the build still works: there are no joint entries and the Muscle attachments layer is empty.
- **Joints** (about 45 to 60 entries, left and right separate) are *virtual*: a joint has no shape of its own. Selecting it lights up the bones that form it and the capsule and ligaments the file has for it, and the camera frames them. Which bones form a joint is written in `data/joint-bones.json` (by Z-Anatomy name); you can add to it. Joints cannot be clicked in the 3D view and are not used in the quiz.
- **Muscle attachments** is a separate layer (off by default) with the attachment areas on the bones, in the colours of the model.
- **Regions of the body** and **Reference lines, planes and movements** are two more layers (off by default, 40 % opaque). Each is selectable and has a Latin name where the translations table has one.
- The build report (`models/z-anatomy/data-report.md`) lists the joint collections that were skipped because no part could be found.

## Body parts, loading and camera (1.7.0)
- **Body part:** Tools > Lichaamsdeel shows only one part of the body: head, neck, thorax, abdomen, pelvis, upper limb or lower limb (Caput, Collum, Thorax, Abdomen, Pelvis, Membrum superius, Membrum inferius). The build assigns every structure to a part: first by its name and the groups above it in the Z-Anatomy file, otherwise by its position against planes taken from the bones (bottom of the atlas, top of T1, bottom of T12, top of the sacrum, bottom of the hip bone). The counts are in `data-report.md`. To correct a structure, add `["regex of the English name", "part"]` to `data/body-part-overrides.json` and build again.
- **Loading bar:** after the skeleton has appeared, all other layers are loaded in the background behind a progress bar and drawn once into a hidden target, so that switching a layer on later is instant. Not in Eco quality. Everything stays in memory during the session; after a restart the files are read and processed again (a few seconds behind the bar).
- **Camera:** clicking a structure goes straight to that structure and never zooms out (it only moves in or sideways); a second click zooms in; clicking on empty space leaves the camera alone. The box around the body ignores far-away strays and hidden layers. Tools > "Zoom to the selection automatically" switches the automatic movement off; lists, search and the "Back to body" button always move the camera.
- **Labels:** with a structure selected only that structure (or the parts of a selected joint) is named; labels fade while you drag and when the pointer is over or next to them.
- **Quiz:** after a wrong click the right structure is switched on, framed and stays green until the next question.
- **Canvas size:** the drawing buffer is capped (High 6 million pixels, Balanced 3.5, Low 1.6, Eco 0.9) so a big window does not cost more than it needs.
- `npm run inspect-model` writes `models/z-anatomy/inspect-report.md` with vertices, triangles, materials, textures, normals, UVs and compression per GLB.

## Version 1.7.0: quiz camera, labels, Anatomy Standard, options
- **Quiz camera:** the camera no longer jumps at every question. Click questions frame the body or region once and then leave the camera to you; after a wrong answer the right structure is shown and the view you had comes back at the next question. Type questions frame their structure (never closer than half a metre).
- **Labels:** names show on the part under the pointer; after a click the clicked part (and the parts of a joint) is labelled.
- **Quality:** High is the default (older saved settings are moved to High once), and the quality is never lowered automatically; the message is gone. Everything is loaded once at the start behind the progress bar (Settings > "Load everything at start"); layers stay in memory, so nothing loads later. The files are not cached between sessions: reading them is fast, the time goes into processing.
- **Build:** the smoke test is skipped (run `npm run smoke-test` by hand if you want it).
- **Interface:** new buttons, switches, sliders and settings headings; Tools has Shadows and an Experimental group (brightness, field of view, slow turntable, wireframe).
- **Anatomy Standard** (anatomystandard.com, CC BY-NC 4.0, **non-commercial**): at build time `scripts/fetch-anatomy-standard.mjs` downloads the Latin-English term lists next to their illustrations once (needs internet; `npm run fetch-anatomy-standard` repeats it). The info panel shows the page, caption and neighbouring terms for a structure with the same Latin name, and the Quiz panel has an Anatomy Standard tab (Latin to name, name to Latin, mixed; per body part). Images and their interactive widgets are not used. Delete `data/anatomy-standard.json` to remove it all.

## iPhone (1.7.0)
See `IOS.md`. The same renderer runs in a Capacitor web view; the GitHub workflow `.github/workflows/build-ipa.yml` builds an unsigned IPA on a macOS runner (no Mac needed). `src/renderer/ios/osteoShim.ts` replaces the Electron main process (settings, progress and quizzes are kept in the web view, data and models are read from the app bundle). Panels slide over the 3D view on narrow screens and layers load on demand.

## Using the app
- **Explore:** layers with opacity, region fly-to with breadcrumbs, labels (Latin only, no overlap), x-ray, clipping, explode view, landmarks, screenshots, presentation mode (F11).
- **Search:** `Ctrl+F` search bar (Latin, Dutch, synonyms, typos) and `Ctrl+K` command palette. **Info panel:** names, location, articulations or attachments, description, clinical note, mnemonic, source line, favorites, learned tracker, offline pronunciation with a local Windows voice.
- **Quiz:** type the name, click the named part, timed mode, muscle questions (origin, insertion, action, innervation, once muscle data exists), hints, "I don't know", review with PDF/PNG export, statistics, resume after restart, reset per quiz or everything.
- **Lab (experimental, clearly marked):** guided tour, x-ray scan animation, spaced-repetition flashcards. Offline voice search is **not available** (see UNVERIFIED.md).
- **Polish:** subtle parallax, a glow that follows the cursor, structure of the day, optional haptic-style sounds (muted by default). All can be switched off in Settings; "reduce motion" switches off animation, parallax and glow.
- **Low-resource mode:** Settings > Quality > **Eco** draws into a canvas buffer at 70 % size (stretched to the window), caps at 30 frames per second, switches off shadows and ambient occlusion, always uses the lighter mesh level (about 154k instead of 255k triangles for the skeleton; the shapes are the same model) and, because the window is throttled when hidden, uses no power while minimized. Rendering only happens when something changes. Eco also starts by itself when the battery is below 20 % and when the frame rate stays low (High, Medium, Low, then Eco). Not measured on real hardware.
- **Performance:** quality Eco/Low/Medium/High; if the frame rate drops, the app automatically lowers effects (ambient occlusion, shadows, render resolution) first and never reduces the shape detail of the models; low battery lowers quality. Optional FPS counter in Settings.
- **Shortcuts:** press `?`.

## Where your data lives
`%LOCALAPPDATA%\OsteoAtlas`: `settings`, `progress` (progress, session, quiz; each with three automatic backups and recovery from corruption), `cache` (thumbnails, capped at 200 MB), `temp` (cleaned at start and exit), `logs` (rotating, 1 MB x 5), `models` (your models), `data` (optional overrides). Settings > Data: clear cache, clear history, reset app (keeps models and landmark positions), export/import progress as JSON. The uninstaller asks whether to keep or delete this folder; the portable build uses the same folder.

## Folder structure
See ARCHITECTURE.md for the architecture and the full file tree.

## Commands
`npm run build-data`, `inspect-model`, `validate-data`, `test-logic`, `check-name`, `check-imports`, `check-secrets`, `generate-legal`, `fetch-licenses`, `optimize-models`, `split-mesh -- <file.glb>`, `typecheck`, `build`, `dist`, `smoke-test`, `start`.

## Troubleshooting
- **"Node.js was installed but is not yet on PATH"**: close the window and run the .bat again.
- **winget not found**: install "App Installer" from the Microsoft Store, or install Node.js LTS from nodejs.org.
- **npm cannot find a package version**: the pinned versions are UNVERIFIED; paste the error from build.log.
- **TypeScript errors in `npm run typecheck`**: expected possibility, because the code was never compiled; the messages name the file and line.
- **electron-builder "Cannot create symbolic link" (winCodeSign)**: enable Windows Developer Mode or run the .bat as administrator.
- **Smoke test fails without a GPU**: software rendering is tried; remote desktop sessions can still fail.
- **Validation stops with "mesh(es) not mapped"**: fixed in 0.9.0 (it is a warning now). Run `npm run map-meshes` and read `models/skeleton/mapping-report.txt`; see ADDING_MODELS.md.
- **"Electron failed to install correctly"**: newer npm versions can skip install scripts. The build script now downloads the Electron binary itself; if it still fails, run `node node_modules\electron\install.js` and read the message.
- **A license download warning**: harmless; a link file replaces the text. Re-run later with `npm run fetch-licenses -- --force`.

## SmartScreen warning ("Windows protected your PC")
The installer is not code-signed, so SmartScreen warns about unknown publishers. Because you built it yourself from this readable source you can click **More info > Run anyway**; do not do that for files from other sources. To sign later, buy a code-signing certificate (OV, or EV for immediate reputation) or use Azure Trusted Signing and set `CSC_LINK` and `CSC_KEY_PASSWORD` before `npm run dist`.

## App name
The full name "OsteoAtlas" comes from `app.config.json` (modelName "Perplexity"; the AI model version was not verified, so none is claimed). `npm run check-name` verifies it in package.json, electron-builder (product name, shortcuts, Add/Remove Programs entry, installer and portable file names, installer license page), the docs, the splash screen, the page title and the About page. The short name "OsteoAtlas" is used only where space is limited.
