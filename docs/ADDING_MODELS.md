# ADDING_MODELS.md - OsteoAtlas: add or replace a model without changing code

The app is data-driven: it reads `data/layers.json` and one JSON file per layer, and loads `models/<layer>/<layer>.glb` when it exists.

## 1. Place the model
1. Download the model as GLB (or glTF binary).
2. Save it as `models/<layer>/<layer>-source.glb`, for example `models/muscles/muscles-source.glb`.
   For an installed app you can also place a ready file in `%LOCALAPPDATA%\OsteoAtlas\models\<layer>\<layer>.glb`; this folder wins over the one inside the app.
3. Run `npm run optimize-models`. It writes `models/<layer>/<layer>.glb` and logs triangles before and after in `models/optimization-report.json`. Triangle budgets per layer can be changed in `models/optimize.config.json`, for example `{ "muscles": { "targetTriangles": 600000, "maxTexture": 2048 } }`.

## 2. If the model is one merged mesh
Run `npm run split-mesh -- models/skeleton/skeleton-source.glb`. It welds seam vertices, finds connected components (usually one per bone) and writes `skeleton-source-split.glb`, `skeleton-source-parts.json` (triangles, bounding box and centre of every part) and `mapping.template.json`. Rename `skeleton-source-split.glb` to `skeleton-source.glb`, then identify each part (use its position and size from the parts file; left and right are decided by anatomy, not by screen side) and copy the template to `models/skeleton/mapping.json`, filled in as `"part_0001": "skeleton.humerus.dexter"`. Components that touch (for example fused or articulating bones that were modelled as one surface) cannot be separated automatically and need to be cut in a 3D tool such as Blender.

## 3. Add the data
Edit (or create) `data/<layer>.json`. Each entry in `structures` needs:

| Field | Meaning |
|---|---|
| id, meshName | Unique. meshName must match the GLB node name, or be mapped in `mapping.json`. Sided structures end in `.dexter` or `.sinister` |
| latin, dutch, dutchSynonyms | Terminologia Anatomica 2 name, Dutch preferred name, accepted Dutch synonyms |
| layer, region, category, side | Region must exist in `data/regions.json`. side: dexter, sinister or midline |
| articulations | Latin names of joints. Muscles also need `attachments: { origin, insertion }`. Nerves and vessels need `course` |
| innervation, bloodSupply | Text or null |
| description, clinicalNote | `{ "nl": "...", "en": "..." }` (clinicalNote may be null) |
| mnemonic, mnemonicLanguage | Text and language, or null |
| difficulty | beginner, intermediate or expert |
| verification | Use "UNVERIFIED" for anything you did not check |

Left/right pairs must both exist. Never invent terms: mark doubtful ones UNVERIFIED.

## 4. Switch the layer on
A layer becomes "available" automatically as soon as its GLB exists. Optionally set the layer's `availability` in `data/layers.json` to `"sourced-manual"` so that, while the file is still missing, the app shows "Model missing" with instructions instead of "Not available". Data files can also be overridden without rebuilding by placing a same-named JSON in `%LOCALAPPDATA%\OsteoAtlas\data\`.

## 5. Validate
`npm run validate-data` reports unmapped meshes, missing translations, duplicate names, wrong left/right, unknown regions and (for the skeleton) the counts: 206 bones, 7 cervical, 12 thoracic and 5 lumbar vertebrae, 24 ribs. BUILD_INSTALLER.bat runs it automatically.

Variants that are deliberately not counted (sesamoid bones other than the patella, cervical or lumbar ribs, Wormian bones, transitional vertebrae) are described in `data/skeleton.json` under `variants`.

## Viewer specifics (Part 3)
- **Level of detail:** `npm run optimize-models` also writes `<layer>.lod1.glb` (25% of the triangles). The viewer loads it in the background and switches per structure by camera distance. Node names must match, which the optimizer guarantees.
- **Orientation and scale:** models are normalised automatically (longest axis upright, 1.75 m tall, feet on the floor, using the skeleton's transform for all layers). Override per layer with `models/<layer>/transform.json`, for example `{ "scale": 0.01, "rotationDeg": [-90, 0, 0], "offset": [0, 0, 0] }`.
- **Muscle depth slider:** add `"depthLevel": 1` (most superficial) to 4 or more to muscle entries. Without it the slider stays disabled.
- **Label categories:** the `category` text of each structure is used for the per-category label toggles. Vessels containing "arteri" in latin or category get the artery colour, everything else in that layer the vein colour. Muscle entries with "tendo", "aponeur", "fascia" or "retinacul" get the lighter tendon colour.
- **Landmarks:** `data/landmarks.json` lists landmark names only. Positions depend on your model, so you place each one yourself: open Tools > Place landmarks, choose a landmark, Shift+click on the bone. They are saved in `%LOCALAPPDATA%\OsteoAtlas\data\landmark-anchors.json`.

## Source line in the info panel (Part 4)
The info panel shows who made each layer's model. Add `models/<layer>/source.json` next to the model, for example:
```json
{ "model": "Human Skeleton Highresolution model", "author": "l.kuzyakin", "license": "CC BY 4.0", "url": "https://..." }
```
Only fill in what you verified. Without this file the panel says the source is not specified. Muscle entries can also carry `attachments.action` (the muscle's action) next to `origin` and `insertion`.

## Legal steps when you add a model (required)
1. Read the license on the source page and write it down; if you cannot read it, treat it as UNVERIFIED and do not distribute the build.
2. Add an entry to `CREDITS.json` (name, author, license, license URL, source URL, the exact attribution text, `"bundled": true`). For Z-Anatomy and BodyParts3D keep the attribution texts word for word (they are checked by `npm run generate-legal`).
3. Add `models/<layer>/source.json` (model, author, license, url) so the info panel shows the right source line.
4. Update the layer row in MODEL_SOURCES.md (status, model, source, triangles, license).
5. Run `npm run generate-legal`; it rebuilds CREDITS.md, THIRD_PARTY_LICENSES.txt and the installer license page.
6. For CC BY-SA models: anything you distribute that contains the model (installer, portable build, ZIP) must be offered under the same CC BY-SA terms for the model parts, with the attribution. See the share-alike section of README.md.

## Mapping the mesh names (npm run map-meshes)
Models name their meshes in their own way (for example "Distal phalanx of left big toe"), the data uses ids like `skeleton.phalanx-pedis-1-distalis.sinister`. `npm run map-meshes` (run automatically by the build script) reads the mesh names of `models/skeleton/skeleton.glb`, matches the English names by rules (bone name, side, number, finger or toe, phalanx segment) and writes `models/skeleton/mapping.json`, `mesh-names.txt` and `mapping-report.txt`. Meshes that cannot be matched stay visible but are not selectable or labelled; bones that the model splits into several parts (for example the sternum) are mapped through their main part. Your own entries in `mapping.json` are never overwritten: add `"<mesh name>": "<meshName in data/skeleton.json>"` for anything the rules missed, then run `npm run validate-data`.
