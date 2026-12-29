# Size report status

Run 52606600048 on commit 05b015e351a2e7c3f3924d4479bb84e286abcea9, 2026-12-29T20:25:44Z, started by workflow_dispatch.

| Step | Result |
|---|---|
| install | success |
| test | success |
| build | success |
| report | success |

## install (last lines)

```
npm warn deprecated rimraf@3.0.2: Rimraf versions prior to v4 are no longer supported
npm warn deprecated npmlog@6.0.2: This package is no longer supported.
npm warn deprecated lodash.isequal@4.5.0: This package is deprecated. Use require('node:util').isDeepStrictEqual instead.
npm warn deprecated inflight@1.0.6: This module is not supported, and leaks memory. Do not use it. Check out lru-cache if you want a good and tested way to coalesce async requests by a key value, which is much more comprehensive and powerful.
npm warn deprecated glob@7.2.3: Old versions of glob are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me
npm warn deprecated are-we-there-yet@3.0.1: This package is no longer supported.
npm warn deprecated @npmcli/move-file@2.0.1: This functionality has been moved to @npmcli/fs
npm warn deprecated gauge@4.0.4: This package is no longer supported.
npm warn deprecated boolean@3.2.0: Package no longer supported. Contact Support at https://www.npmjs.com/support for more info.
npm warn deprecated tar@6.2.1: Old versions of tar are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me
npm warn deprecated glob@8.1.0: Old versions of glob are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me
npm warn deprecated glob@10.5.0: Old versions of glob are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me

added 510 packages in 5s
```

## test (last lines)

```
ok   files are found with sizes, node_modules is skipped, paths use /
ok   files are sorted into kinds and totalled
ok   identical files are found by content, not by name; small files and different content are ignored
ok   what changed since the baseline: new, bigger, smaller, removed
ok   budget: a model file over the limit, a NEW model file over the new limit, and growth over the limit are errors; duplicates are a warning
ok   a custom budget in size-budget.json replaces the defaults
ok   the report names the kinds, the biggest files, the changes, the duplicates and the verdict
ok   known big files (legacyMiB) may stay but not grow; other model files keep the normal limit
8 size report tests passed
```

## build (last lines)

```
[plugin:vite:reporter] [plugin vite:reporter] 
(!) /home/runner/work/Vesalio-Old/Vesalio-Old/src/renderer/extras/feedback.tsx is dynamically imported by /home/runner/work/Vesalio-Old/Vesalio-Old/src/renderer/ui/About.tsx, /home/runner/work/Vesalio-Old/Vesalio-Old/src/renderer/ui/Dialogs.tsx but also statically imported by /home/runner/work/Vesalio-Old/Vesalio-Old/src/renderer/extras/more.tsx, /home/runner/work/Vesalio-Old/Vesalio-Old/src/renderer/extras/rate.tsx, dynamic import will not move module into another chunk.

[plugin:vite:reporter] [plugin vite:reporter] 
(!) /home/runner/work/Vesalio-Old/Vesalio-Old/src/renderer/extras/installHint.ts is dynamically imported by /home/runner/work/Vesalio-Old/Vesalio-Old/src/renderer/ui/About.tsx, /home/runner/work/Vesalio-Old/Vesalio-Old/src/renderer/ui/Dialogs.tsx but also statically imported by /home/runner/work/Vesalio-Old/Vesalio-Old/src/renderer/main.tsx, dynamic import will not move module into another chunk.

Compressing 6 BodyParts3D models: joints, muscles, nerves, organs, skeleton, vessels
prune: Removed types... Accessor (219)
prune: Removed types... Accessor (73)
prune: Removed types... Accessor (1233)
prune: Removed types... Accessor (411)
prune: Removed types... Accessor (441)
prune: Removed types... Accessor (147)
prune: Removed types... Accessor (1179)
prune: Removed types... Accessor (393)
prune: Removed types... Accessor (609)
prune: Removed types... Accessor (203)
prune: Removed types... Accessor (3021)
prune: Removed types... Accessor (1007)
## Model compression

| Layer | Result | Before | After | Check |
|---|---|---:|---:|---|
| joints | compressed | 4.4 MB | 1.0 MB | nodes 73 -> 73 (0 wrapper nodes merged back), meshes 73 -> 73, 144,658 triangles; real GLB with the geometry inside, same node tree, same names, same totals, every mesh in the same place (within 0.5 mm) |
| muscles | compressed | 66.3 MB | 13.3 MB | nodes 411 -> 411 (0 wrapper nodes merged back), meshes 411 -> 411, 2,360,374 triangles; real GLB with the geometry inside, same node tree, same names, same totals, every mesh in the same place (within 0.5 mm) |
| nerves | compressed | 12.6 MB | 2.6 MB | nodes 147 -> 147 (0 wrapper nodes merged back), meshes 147 -> 147, 513,856 triangles; real GLB with the geometry inside, same node tree, same names, same totals, every mesh in the same place (within 0.5 mm) |
| organs | compressed | 36.7 MB | 7.2 MB | nodes 393 -> 393 (0 wrapper nodes merged back), meshes 393 -> 393, 1,420,898 triangles; real GLB with the geometry inside, same node tree, same names, same totals, every mesh in the same place (within 0.5 mm) |
| skeleton | compressed | 12.3 MB | 2.6 MB | nodes 203 -> 203 (0 wrapper nodes merged back), meshes 203 -> 203, 505,532 triangles; real GLB with the geometry inside, same node tree, same names, same totals, every mesh in the same place (within 0.5 mm) |
| vessels | compressed | 42.3 MB | 8.8 MB | nodes 1007 -> 1007 (0 wrapper nodes merged back), meshes 1007 -> 1007, 1,735,712 triangles; real GLB with the geometry inside, same node tree, same names, same totals, every mesh in the same place (within 0.5 mm) |
Browser folder ready: 17 data files, 10 BodyParts3D data files, 1 Anatomy Standard file, 17 models (6 BodyParts3D, 2 source files), 81 MB of models, 4 home-screen icons, model fingerprint e12f8e8f60d5 (17 separate fingerprints).
```

## report (last lines)

```
| new | www-web/assets/Flashcards-ChQiCI9T.js | +5.1 KiB |
| removed | www-web/assets/Flashcards-D3rzioLJ.js | -5.1 KiB |
| new | www-web/assets/structureMenu-CNntxK7r.js | +5.1 KiB |
| removed | www-web/assets/structureMenu-DvKgEtKL.js | -5.1 KiB |
| new | www-web/assets/rate-CxQS3jod.js | +4.5 KiB |
| removed | www-web/assets/rate-jBp-l3An.js | -4.5 KiB |
| new | www-web/assets/panelResize-DM5nrhGW.js | +3.9 KiB |
| removed | www-web/assets/panelResize-DF-zXbn7.js | -3.9 KiB |
| new | www-web/assets/usage-CziulmgF.js | +3.8 KiB |
| removed | www-web/assets/usage-DbVjjOpv.js | -3.8 KiB |
| new | www-web/assets/undo-BpvVamFo.js | +2.3 KiB |
| removed | www-web/assets/undo-CFNpgYrN.js | -2.3 KiB |
| new | www-web/assets/insight-Cij5z1Wz.js | +2.3 KiB |
| removed | www-web/assets/insight-DLEAJdQe.js | -2.3 KiB |
| new | www-web/assets/quizLayout-Bkk5ZRFA.js | +2.2 KiB |

And 3 more.

## Identical files

| Copies | Each | Wasted | Files |
|---:|---:|---:|---|
| 2 | 6.4 KiB | 6.4 KiB | www-web/ct/LICENSE-3D-Slicer-Part-B.txt, www-web/legal/3D-Slicer-Part-B.txt |
| 2 | 1.5 KiB | 1.5 KiB | www-web/data-course/LICENSE-Anatomy-Studio.txt, www-web/legal/Anatomy-Studio-MIT.txt |

2 groups, 7.9 KiB in total.

## Budget

Within the budget.
```
