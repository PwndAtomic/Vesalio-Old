# UNVERIFIED.md - what is not verified (OsteoAtlas)

Nothing below has been confirmed by a human expert. Where something is not marked, it was still produced by the assistant, not by a medical or terminology authority.

## 1. Terminology check against Terminologia Anatomica 2 (TA2)

The official TA2.csv from Z-Anatomy was **not** available here, so the data was **not** compared with it. What was done: one spot check of the official TA2 PDF (FIPAT, second edition 2019) for the names whose form was most doubtful. Results:

| Item | What TA2 says (seen in the PDF) | What the data had | Action |
|---|---|---|---|
| Metacarpals | "Os metacarpi", ordinal forms such as "Os tertium metacarpi" (synonym "Os III metacarpi") | "Os metacarpale I-V" | Changed: the ordinal form is now first, the old form stays in brackets and is still accepted in the quiz. Ordinals other than "tertium" are by pattern, not each seen |
| Metatarsals | "Os metatarsi", "Os primum metatarsi" (synonym "Os I metatarsi"), "ossis quinti metatarsi" | "Os metatarsale I-V" | Changed in the same way |
| First rib | "Costa prima", with "Costa I" as Latin synonym | "Costa I" | Not changed: "Costa I" is a listed TA2 synonym. Ribs II-XII were not checked; the official forms are probably "Costa secunda" and so on |
| Phalanges | TA2 has "Phalanx proximalis manus" / "pedis" (no digit in the term); digits are separate terms (e.g. "Digitus primus manus") | "Phalanx proximalis digiti I manus" and similar | Not changed. These 28 names (56 structures with sides) are this app's descriptive scheme, not TA2 wording |
| Everything else | not checked | | UNVERIFIED |

A third-party audit (a project that reuses Z-Anatomy's TA2.csv) reports that the CSV itself contains misspellings; so even comparing against that CSV is not enough. Use the official TA2 (https://ifaa.net or the TA2 Viewer, https://ta2viewer.openanatomy.org/) as the reference.

All 206 entries in `data/skeleton.json` keep `"verification": "UNVERIFIED"`. The Dutch names are common Dutch textbook usage as remembered; none were compared with a Dutch source. The app shows an "unverified" marker next to them.

## 2. Every Dutch term in the data (all UNVERIFIED)

| # | Latin (as in the data) | Dutch term (UNVERIFIED) | Dutch synonyms (UNVERIFIED) |
|---|---|---|---|
| 1 | Calcaneus | Hielbeen | - |
| 2 | Clavicula | Sleutelbeen | - |
| 3 | Concha nasalis inferior | Onderste neusschelp | - |
| 4 | Costa I | Eerste rib | Costa |
| 5 | Costa II | Tweede rib | Costa |
| 6 | Costa III | Derde rib | Costa |
| 7 | Costa IV | Vierde rib | Costa |
| 8 | Costa IX | Negende rib | Costa |
| 9 | Costa V | Vijfde rib | Costa |
| 10 | Costa VI | Zesde rib | Costa |
| 11 | Costa VII | Zevende rib | Costa |
| 12 | Costa VIII | Achtste rib | Costa |
| 13 | Costa X | Tiende rib | Costa |
| 14 | Costa XI | Elfde rib | Costa |
| 15 | Costa XII | Twaalfde rib | Costa |
| 16 | Femur | Dijbeen | Os femoris |
| 17 | Fibula | Kuitbeen | - |
| 18 | Humerus | Opperarmbeen | Humerus |
| 19 | Incus | Aambeeld | - |
| 20 | Malleus | Hamer | - |
| 21 | Mandibula | Onderkaak | Mandibula, Onderkaaksbeen |
| 22 | Maxilla | Bovenkaak | Bovenkaaksbeen |
| 23 | Os capitatum | Hoofdbeen | - |
| 24 | Os coccygis | Staartbeen | Coccyx |
| 25 | Os coxae | Heupbeen | Bekkenbeen |
| 26 | Os cuboideum | Dobbelsteenbeen | - |
| 27 | Os cuneiforme intermedium | Tussenste wigbeen | - |
| 28 | Os cuneiforme laterale | Lateraal wigbeen | - |
| 29 | Os cuneiforme mediale | Mediaal wigbeen | - |
| 30 | Os ethmoidale | Zeefbeen | Ethmoïd |
| 31 | Os frontale | Voorhoofdsbeen | Frontaalbeen |
| 32 | Os hamatum | Haakbeen | - |
| 33 | Os hyoideum | Tongbeen | Hyoïd |
| 34 | Os lacrimale | Traanbeen | - |
| 35 | Os lunatum | Maanbeen | - |
| 36 | Os nasale | Neusbeen | - |
| 37 | Os naviculare | Bootbeen (voet) | - |
| 38 | Os occipitale | Achterhoofdsbeen | Occipitaalbeen |
| 39 | Os palatinum | Gehemeltebeen | Palatinum |
| 40 | Os parietale | Wandbeen | Pariëtaalbeen |
| 41 | Os pisiforme | Erwtbeen | - |
| 42 | Os primum metacarpi (Os metacarpale I) | Middenhandsbeen I (duim) | - |
| 43 | Os primum metatarsi (Os metatarsale I) | Middenvoetsbeen I | - |
| 44 | Os quartum metacarpi (Os metacarpale IV) | Middenhandsbeen IV (ringvinger) | - |
| 45 | Os quartum metatarsi (Os metatarsale IV) | Middenvoetsbeen IV | - |
| 46 | Os quintum metacarpi (Os metacarpale V) | Middenhandsbeen V (pink) | - |
| 47 | Os quintum metatarsi (Os metatarsale V) | Middenvoetsbeen V | - |
| 48 | Os sacrum | Heiligbeen | Sacrum |
| 49 | Os scaphoideum | Bootbeen (hand) | Scafoïd |
| 50 | Os secundum metacarpi (Os metacarpale II) | Middenhandsbeen II (wijsvinger) | - |
| 51 | Os secundum metatarsi (Os metatarsale II) | Middenvoetsbeen II | - |
| 52 | Os sphenoidale | Wiggenbeen | Sphenoïd |
| 53 | Os temporale | Slaapbeen | Temporaalbeen |
| 54 | Os tertium metacarpi (Os metacarpale III) | Middenhandsbeen III (middelvinger) | - |
| 55 | Os tertium metatarsi (Os metatarsale III) | Middenvoetsbeen III | - |
| 56 | Os trapezium | Groot veelhoekig been | - |
| 57 | Os trapezoideum | Klein veelhoekig been | - |
| 58 | Os triquetrum | Driehoekbeen | - |
| 59 | Os zygomaticum | Jukbeen | Zygomaticum |
| 60 | Patella | Knieschijf | Patella |
| 61 | Phalanx distalis digiti I manus | Distale falanx van de duim (hand) | - |
| 62 | Phalanx distalis digiti I pedis | Distale falanx van de grote teen | - |
| 63 | Phalanx distalis digiti II manus | Distale falanx van de wijsvinger (hand) | - |
| 64 | Phalanx distalis digiti II pedis | Distale falanx van de tweede teen | - |
| 65 | Phalanx distalis digiti III manus | Distale falanx van de middelvinger (hand) | - |
| 66 | Phalanx distalis digiti III pedis | Distale falanx van de derde teen | - |
| 67 | Phalanx distalis digiti IV manus | Distale falanx van de ringvinger (hand) | - |
| 68 | Phalanx distalis digiti IV pedis | Distale falanx van de vierde teen | - |
| 69 | Phalanx distalis digiti V manus | Distale falanx van de pink (hand) | - |
| 70 | Phalanx distalis digiti V pedis | Distale falanx van de vijfde teen | - |
| 71 | Phalanx media digiti II manus | Middelste falanx van de wijsvinger (hand) | - |
| 72 | Phalanx media digiti II pedis | Middelste falanx van de tweede teen | - |
| 73 | Phalanx media digiti III manus | Middelste falanx van de middelvinger (hand) | - |
| 74 | Phalanx media digiti III pedis | Middelste falanx van de derde teen | - |
| 75 | Phalanx media digiti IV manus | Middelste falanx van de ringvinger (hand) | - |
| 76 | Phalanx media digiti IV pedis | Middelste falanx van de vierde teen | - |
| 77 | Phalanx media digiti V manus | Middelste falanx van de pink (hand) | - |
| 78 | Phalanx media digiti V pedis | Middelste falanx van de vijfde teen | - |
| 79 | Phalanx proximalis digiti I manus | Proximale falanx van de duim (hand) | - |
| 80 | Phalanx proximalis digiti I pedis | Proximale falanx van de grote teen | - |
| 81 | Phalanx proximalis digiti II manus | Proximale falanx van de wijsvinger (hand) | - |
| 82 | Phalanx proximalis digiti II pedis | Proximale falanx van de tweede teen | - |
| 83 | Phalanx proximalis digiti III manus | Proximale falanx van de middelvinger (hand) | - |
| 84 | Phalanx proximalis digiti III pedis | Proximale falanx van de derde teen | - |
| 85 | Phalanx proximalis digiti IV manus | Proximale falanx van de ringvinger (hand) | - |
| 86 | Phalanx proximalis digiti IV pedis | Proximale falanx van de vierde teen | - |
| 87 | Phalanx proximalis digiti V manus | Proximale falanx van de pink (hand) | - |
| 88 | Phalanx proximalis digiti V pedis | Proximale falanx van de vijfde teen | - |
| 89 | Radius | Spaakbeen | - |
| 90 | Scapula | Schouderblad | Scapula |
| 91 | Stapes | Stijgbeugel | - |
| 92 | Sternum | Borstbeen | Os sternum |
| 93 | Talus | Sprongbeen | - |
| 94 | Tibia | Scheenbeen | - |
| 95 | Ulna | Ellepijp | Elleboogsbeen |
| 96 | Vertebra cervicalis I (Atlas) | Atlas (eerste halswervel) | Atlas |
| 97 | Vertebra cervicalis II (Axis) | Axis (tweede halswervel) | Axis |
| 98 | Vertebra cervicalis III | Derde halswervel | - |
| 99 | Vertebra cervicalis IV | Vierde halswervel | - |
| 100 | Vertebra cervicalis V | Vijfde halswervel | - |
| 101 | Vertebra cervicalis VI | Zesde halswervel | - |
| 102 | Vertebra cervicalis VII (Vertebra prominens) | Zevende halswervel (vertebra prominens) | Vertebra prominens |
| 103 | Vertebra lumbalis I | Eerste lendenwervel | - |
| 104 | Vertebra lumbalis II | Tweede lendenwervel | - |
| 105 | Vertebra lumbalis III | Derde lendenwervel | - |
| 106 | Vertebra lumbalis IV | Vierde lendenwervel | - |
| 107 | Vertebra lumbalis V | Vijfde lendenwervel | - |
| 108 | Vertebra thoracica I | Eerste borstwervel | - |
| 109 | Vertebra thoracica II | Tweede borstwervel | - |
| 110 | Vertebra thoracica III | Derde borstwervel | - |
| 111 | Vertebra thoracica IV | Vierde borstwervel | - |
| 112 | Vertebra thoracica IX | Negende borstwervel | - |
| 113 | Vertebra thoracica V | Vijfde borstwervel | - |
| 114 | Vertebra thoracica VI | Zesde borstwervel | - |
| 115 | Vertebra thoracica VII | Zevende borstwervel | - |
| 116 | Vertebra thoracica VIII | Achtste borstwervel | - |
| 117 | Vertebra thoracica X | Tiende borstwervel | - |
| 118 | Vertebra thoracica XI | Elfde borstwervel | - |
| 119 | Vertebra thoracica XII | Twaalfde borstwervel | - |
| 120 | Vomer | Ploegschaarbeen | - |

Left and right bones share one row. Dutch side words (rechts, links) are added by the app.

## 3. Models and licenses
- The 3D model is **not in the ZIP**; the build script puts it in place from the npm package (section 3b). Everything else in this section is about the licenses.
- The Sketchfab skeletons (l.kuzyakin, 1-3D.com, Dinendra Neyo) are not used any more; their license entries in CREDITS.json are marked "Not used".
- Because the installer now contains a CC BY-SA 4.0 model, share-alike duties apply to whoever distributes the installer (README.md explains them). Whether those duties are met by what the installer shows (license page, About page, optimized `.glb` files in the resources folder) was not checked by a lawyer.
- License texts for Creative Commons and the font license are **downloaded by the build script** (`npm run fetch-licenses`). They are not in the ZIP. If the download fails, a link file replaces the text. In your first build the CC BY-SA 2.1 Japan text came from the Japanese legal code page after the English page returned 404.
- Versions in package.json (for example `@fontsource-variable/inter` 5.1.0, three 0.170.0, electron 33.2.0) were pinned from memory; your first build installed them without error (502 packages), so they exist. Keep the lockfile that was created.

## 3b. The 3D model: Z-Anatomy export (version 1.7.0)
- **Version 1.0.0 worked on your PC** (the figure was visible). It used open-anatomy-3d, which is removed in 1.7.0 because you moved to Z-Anatomy. The loading code for the Z-Anatomy files is new and has **never been run**.
- **What I saw of the real files:** `names.txt` (every mesh node name of the seven GLB files), `discovery.txt` and `export-report.txt` that you sent. They show: a `Translations` table with 7,284 English terms and Latin names; Latin names found for 159 of 159 skeleton, 203 of 204 joint, 328 of 337 muscle, 402 of 420 vessel, 104 of 106 lymphoid, 288 of 317 nerve and 101 of 101 organ names; 3,817 definition texts; 786 landmark labels (780 with a two-point pin line); and peripheral nerves, arteries and veins in the re-exported files.
- **What I did not see:** the data files themselves (`structures.json`, `translations.csv`, `definitions.json`, `landmarks.json`), the generated data, or the app showing these models. The data script and the data validator were tested on small invented files only.
- **Names in three.js:** three.js removes dots and brackets and changes spaces to underscores in node names (`Femur.l` becomes `Femurl`). The data uses that spelling (`meshName`). If another three.js version changes this, structures stay unlabelled; the validator warns about unmapped meshes.
- **Left and right:** `.l` is taken as left (sinister) and `.r` as right (dexter). A name without suffix next to only one suffixed partner is taken as the other side (a few Z-Anatomy names miss the suffix).
- **Latin names:** from the Z-Anatomy table, not checked against TA2 here. Where the table has none, the English name is shown (flagged `latinSource`). No Dutch names exist: the Dutch field repeats the Latin name.
- **Descriptions:** the first paragraph of the Wikipedia text in the Z-Anatomy file, shortened. English only; the Dutch interface shows the same English text.
- **Difficulty levels** are a rough rule on the names (large well-known structures: beginner; branches, bursae, fasciae, small bones: expert). Not checked.
- **Landmark positions:** the marker is placed at the first point of the pin line. From five examples (foramen magnum, mandibular symphysis, pyramidal lobe, supra-orbital notch, pancreatic impression of the spleen) the first point lies at the feature, but I did not check all 780. The conversion to the local space of each structure uses the node matrices in the GLB and was only tested on invented matrices.
- **No muscle origin, insertion, innervation or nerve course** data exists; those fields stay empty and quiz questions that need them are not generated.
- **Non-commercial parts:** a third party reports the kidney and the inner ear of the Z-Anatomy data as non-commercial (CC BY-NC and CC BY-NC-SA). Not verified. They are in the models and listed in `models/z-anatomy/data-report.md`.
- **Size and speed:** the models are 154 MB uncompressed; vessels alone is 58 MB. Loading time and memory use on a weak PC are unknown. Eco mode only lowers the drawing cost.
- **Landmarks and curves:** the export script converts Blender curves to meshes. Tube thickness comes from the file; it was not checked.

## 3c. Changes in 1.7.0 (after your first look at the Z-Anatomy models)
Your feedback: auto-zoom too far away, model too transparent and low quality, labels badly placed (some pointed into the air), labels hard to read, Dutch name box, triangle counts, duplicate categories, ligaments. None of the fixes below has been run.
- **Zoom:** clicking on empty space no longer moves the camera; zooming to a structure or region uses a tighter fit. The cause of the far zoom was a guess (the region fit); if it still zooms away, tell me which click does it.
- **Visibility:** structures around the selected one are drawn at 62 % instead of 18 %. Colours now come from the model. Default quality is High, with supersampling (1.5 to 2.5 times the screen resolution); an older saved setting (Medium) stays until you change it in Settings.
- **Label anchors:** labels of structures sit on the surface (the vertex nearest to the middle of the box) instead of in the middle, which lay in the air for rings such as vertebrae. Label font, size and spacing are larger; at most 12 to 30 labels depending on zoom. Long names are cut at 270 px with an ellipsis (the full name shows when you hover).
- **Landmark positions:** the screenshot showed markers floating in the air: the first pin end was the wrong end for many labels. The build now tests both ends, moves each to the nearest vertex of the structure and keeps the end that lies closer to it (`data-report.md` counts how many were farther than 3 cm). Not tested on the real files.
- **Regions and categories:** merged (see README); the numbers are in `data-report.md`.
- **Ligaments** are a separate layer, split from the joints file by name (ligament, membrane, retinaculum, raphe, syndesmosis, tendinous arch). The split is by English name only and may put a few items in the wrong layer.
- **Dutch name box:** the name is written to `dutch-names.json` and added to the structure when the app starts; the search index does not see a new name until the next start. Quiz answers in Dutch also use it only after a restart.
- **Not done:** muscle origins and insertions (the "Muscular insertions" collection of the Blender file has 705 marker meshes that are not exported yet), the body regions, reference planes and cross sections, and joints as named structures (Articulationes: only capsules, discs and menisci exist as meshes).

## 3d. Joints and muscle attachments (version 1.7.0)
- **What I saw:** `collections.txt` (the full collection tree of the Blender file, including the 127 joint collections of "Arthrology" with their counts) and `names.txt` (all mesh names). The tree shows that several joints have no objects at all (for example the atlanto-occipital, median atlanto-axial, cricothyroid and sacrococcygeal joints and the ankle joint itself).
- **What I did not see:** which meshes sit in which joint collection (that is what `joints-tree.json` will contain), the names of the 705 muscle attachment meshes, and the app running with virtual joints. The joint generator was run on the real bone names with the tree but without meshes: the curated bones resolve for the joints in `data/joint-bones.json`. The Latin names of the joints depend on the translations table and were not checked.
- **Bones per joint** (`data/joint-bones.json`) are my own list for 48 joints, written from general anatomy knowledge and not checked against a reference. A joint is shown through its parts only; there is no shape for the joint space.
- **Virtual joints in the viewer** are new code (no mesh of its own, parts lit together, the layers of the parts are switched on). Possible problems: camera framing when a part's layer is still loading, thumbnails of joints, selection from lists while a layer is hidden.
- **Group collections** such as "Joints of lower limb" also become entries when they hold up to 80 parts; larger groups are skipped.
- **Muscle attachments** come out of the file without names being known to me; Latin names appear only where the translations table has them, otherwise the English name is shown. They are not linked to the muscles.
- **export_extra.py** was syntax-checked but never run in Blender. The glTF export options are the ones of Blender 4.x; Blender 5.3 may call one of them differently.

## 3e. Changes in 1.7.0 (none of them has been run)
- **Auto zoom:** I could not reproduce the far zoom-out. Three causes are now removed: a click used to fit the structure's whole region, the body box included every loaded structure (also hidden layers and strays), and the fit had no upper limit. If it still happens, tell me what you clicked and what the camera did.
- **GLB quality:** the exports are already uncompressed: the extension lists in `names.txt` hold only material extensions (specular, ior, clearcoat, anisotropy), no Draco or meshopt. So there is nothing to gain from "less compression". Whether the models have textures, UV coordinates and smooth normals is not known to me; `npm run inspect-model` reports it. The materials now get a small clearcoat (bone, cartilage) and sheen (muscle, tendon) and a higher environment reflection.
- **Body parts:** rules and planes are mine and not checked by an anatomist. Border cases (tongue, trapezius, hip joint, the diaphragm, the great vessels) can land in the neighbouring part. The planes need the bones Atlas (C1), Vertebra T1, Vertebra T12, Sacrum and Hip bone; when one is missing the build uses names only and says so in the report.
- **Loading bar and warm-up:** all layers in memory at once means a lot of memory (the models are 154 MB as files). On a weak PC use Eco quality (no preload). The warm-up draws each layer once into an 8x8 target: untested.
- **Labels:** choosing "selection only" is a design decision; if you want the neighbours named as well, say so. Landmark labels that are still wrong depend on the pin end that the build picked (see 3c).
- **"3D view box":** I read it as the size of the drawing canvas (see README). If you meant another box, tell me which.
- **Quiz reveal:** new code, not run.

## 3f. Regions and reference layers (1.7.0)
- Taken from `collections.txt`: "9: Regions of human body" (299 meshes, 257 with faces), "Reference lines, reference planes, movements" (54 objects, 51 with faces) and "Cross section planes" (3 objects, no faces). I have not seen the mesh names, shapes or colours of these, so I do not know how they look in the viewer (the regions may overlap the other layers). They are shown at 40 % opacity by default.
- The cross section planes are written to `cross-sections.json` only; the app does not use them (it has its own cross-section tool).
- Not run: the export script for these collections, and the two layers in the viewer.

## 3g. Version 1.7.0 (nothing here has been run)
- **Quiz camera:** the cause I found: every click question re-framed the whole body or region, so the camera went back out each time. Now it frames once and restores your view after an answer. Not tested in the quiz.
- **Anatomy Standard:** I saw only the text of a few of their pages (term lists such as "Aditus orbitalis - Orbital aditus", the terms of use, the licence CC BY-NC 4.0). I did not see their HTML or their interactive widgets, so the page parser (`scripts/lib/anatomystandard.mjs`) is written for the text pattern "Latin - English" and tested only on a page I wrote myself. If the download finds nothing, it says so and changes nothing. Their content is non-commercial: do not distribute the app commercially with `data/anatomy-standard.json`. The "interactive widget" quiz is not possible without their widget data; the quiz uses the term lists only. The body part of each section comes from my rules (English names and captions), not from them.
- **Matching** structures to terms is by the normalised Latin name (no accents, no text in brackets). Names that differ (for example "ossis" forms) do not match.
- **Caching:** nothing is cached between sessions (except thumbnails, as before). Whether 60 fps holds depends on your PC; High quality with all layers visible can be heavy. The preload draws each layer once into a hidden target; untested.
- **Interface and experimental options** are new CSS and controls; the look was not reviewed on screen. Brightness, field of view, turntable and wireframe are applied to the engine without testing.
- **Settings:** two new fields (preloadAll, qualityDefaultV2). The one-time move to High quality runs on the first start after the update.

## 3h. iPhone build (1.7.0) - nothing here has been run
- **Never built or run:** I have no Mac or iPhone. The Capacitor project is created by the workflow at build time (`npx cap add ios`), the latest Capacitor versions are installed then, and the build uses unsigned `xcodebuild` (CODE_SIGNING_ALLOWED=NO). The workflow, the Info.plist edits and the IPA packing are written from public recipes and may need a fix after the first run: send me the log.
- **Memory:** the models are about 154 MB as files; parsed in a web view on a 6 GB iPhone they can be heavy, and iOS ends a web view that uses too much. Layers load on demand and the preload is off. If the app restarts by itself when you switch on many layers, use quality Balanced or fewer layers.
- **GPU and cores:** a web view uses the GPU and several cores by itself. 120 Hz: the key CADisableMinimumFrameDurationOnPhone is set, but a web view may still draw at 60 Hz. "Full performance" cannot be forced from the app.
- **Storage:** settings, progress and quizzes sit in the web view's localStorage; iOS can delete that under storage pressure and when the app is re-signed or reinstalled. There is no backup except the JSON export (copied to the clipboard).
- **Not on the phone:** PDF export, thumbnails between sessions, hover names (tap instead), keyboard shortcuts.
- **Layout:** the phone layout (panels over the 3D view, bigger touch targets) was written from the CSS only and not looked at on a screen.
- **Free Apple ID:** the app expires after 7 days and must be signed again; at most 3 sideloaded apps.

## 4. Never run
The code was never compiled with TypeScript, never run in Electron, never rendered on a GPU and never packaged. All claims about speed (startup under 2 seconds, 60 to 120 fps), look, accessibility with screen readers, PDF export, speech and sound are unverified. What was run: the logic tests (`npm run test-logic`), the data validator, the import/secret/name checks and syntax parsing.

## 5. Not built
- **Offline voice search** (Lab): not implemented. Chromium's speech recognition uses a cloud service, which would break the no-network rule; offline recognition needs a bundled speech model and a WebAssembly recognizer, which was not feasible here.
- **Web workers** beyond the Draco/Meshopt decoder workers of the glTF loader: not added. Heavy work (mesh decoding) is asynchronous; thumbnails, search indexing and statistics run on the main thread.
- **Startup under 2 seconds** is a design goal (lazy layer loading, code splitting, splash screen), not a measurement. The app logs `startup:` lines in `%LOCALAPPDATA%\OsteoAtlas\logs` so you can read the real numbers.
- **Muscle questions, other layers**: no data or model exists for muscles, nerves, vessels, organs, joints or ligaments.
- **Descriptions** are templates (`descriptionSource: "template"`), clinical notes exist for few bones, mnemonics only for the carpals.
- Quiz scoring and typo thresholds are design choices, not from a source.

## 6. Technical notes from the earlier parts

- The license of the l.kuzyakin skeleton is UNVERIFIED (see MODEL_SOURCES.md). Triangle count 814.4k comes from the model page.
- BodyParts3D and Z-Anatomy licenses are believed, not verified.
- No model for joints, ligaments, muscles, nerves, vessels or organs has been sourced; those layers are "not available".

## Dependencies
- The exact versions in package.json were NOT checked against the npm registry from this environment, and no package-lock.json could be produced offline. The first `npm install` (done by BUILD_INSTALLER.bat) creates the lockfile; if a version does not exist, npm reports it in build.log.
- The gltf-transform option names (simplify, textureCompress, meshopt) and the `gltf-transform uastc` flags were written from memory against version 4.x, UNVERIFIED.
- Native Windows features (Mica via `backgroundMaterial`, `titleBarOverlay`, NSIS macros) were not run on Windows here.

## Not tested here
See the report at the end of the Part 2 answer.

## Part 3 additions
- data/landmarks.json: 58 landmark names (Latin and Dutch) are UNVERIFIED. No landmark positions are shipped; they must be placed on the real model.
- Three.js APIs used from memory and not run: GTAOPass (updateGtaoMaterial options), THREE.LOD, RGBADepthPacking readback, KTX2Loader, EXT_meshopt decoding.
- The viewer engine, UI and label code were never compiled with tsc or run in a GPU browser. Frame rates, label quality, picking and the clip plane direction are untested.
- The Meshopt decode, scene construction and material setup run on the main thread (time-sliced). Only Draco/KTX2 decoding and image decoding use workers.

## Part 4 additions
- `@fontsource-variable/inter` 5.1.0 was not checked against the npm registry; the pin may need a different version.
- Speech synthesis (`speechSynthesis` with local voices), CSS `linear()` easing, `backdrop-filter` blur cost and the 120 fps goal were not tested on real hardware or in Electron here. Blur over a live 3D view can cost GPU time on integrated graphics.
- Thumbnails are rendered into an sRGB render target without tone mapping, so they look slightly flatter than the main view.
- The thumbnail cache is keyed by the model files' size and modification time; there is no separate model cache. Models are read straight from disk; Chromium's own cache (shaders, code) sits in the cache folder and is cleared by "Clear cache".
- Contrast was verified for text and accent colours against sampled worst-case backgrounds, not for every pixel the 3D view can produce behind a glass panel.
- Screen-reader behaviour (ARIA roles for combobox, tabs, dialogs, separators) was written to the ARIA patterns but not tested with NVDA or Narrator.

## Part 5 additions
- The quiz screens, 3D highlighting and green/red glow, countdown bar, PDF export (Electron `printToPDF` of a script-free HTML page) and PNG export (canvas) were never run in Electron.
- Muscle attribute questions were tested only with synthetic muscle data; there is no muscle model or muscle data in the project yet.
- Typo tolerance thresholds (0 / 1 / 2 typos by answer length) and the scoring (100 points, -20 per hint, -25 per extra attempt, up to +50 time bonus) are design choices, not taken from a source.
- "Both" as answer language means either the Latin or the Dutch name is accepted.
- Quiz data is not part of the JSON progress export from Settings; it has its own file `quiz.json`.

