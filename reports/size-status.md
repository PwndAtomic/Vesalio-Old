# Size report status

Run 53018056802 on commit 7be5b695e21ba84a190aa75a8127f19a7d42ff38, 2026-12-31T18:35:51Z, started by push.

| Step | Result |
|---|---|
| install | success |
| test | success |
| build | success |
| report | failure |

## install (last lines)

```
npm warn deprecated rimraf@3.0.2: Rimraf versions prior to v4 are no longer supported
npm warn deprecated npmlog@6.0.2: This package is no longer supported.
npm warn deprecated lodash.isequal@4.5.0: This package is deprecated. Use require('node:util').isDeepStrictEqual instead.
npm warn deprecated inflight@1.0.6: This module is not supported, and leaks memory. Do not use it. Check out lru-cache if you want a good and tested way to coalesce async requests by a key value, which is much more comprehensive and powerful.
npm warn deprecated glob@7.2.3: Old versions of glob are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me
npm warn deprecated are-we-there-yet@3.0.1: This package is no longer supported.
npm warn deprecated gauge@4.0.4: This package is no longer supported.
npm warn deprecated @npmcli/move-file@2.0.1: This functionality has been moved to @npmcli/fs
npm warn deprecated boolean@3.2.0: Package no longer supported. Contact Support at https://www.npmjs.com/support for more info.
npm warn deprecated tar@6.2.1: Old versions of tar are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me
npm warn deprecated glob@8.1.0: Old versions of glob are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me
npm warn deprecated glob@10.5.0: Old versions of glob are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me

added 511 packages in 5s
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
Compressing 7 BodyParts3D models: joints, muscles, nerves, organs, skeleton, skin, vessels
prune: Removed types... Accessor (219)
prune: Removed types... Accessor (73)
prune: Removed types... Accessor (1233)
prune: Removed types... Accessor (411)
prune: Removed types... Accessor (441)
prune: Removed types... Accessor (147)
prune: Removed types... Accessor (1176)
prune: Removed types... Accessor (392)
prune: Removed types... Accessor (609)
prune: Removed types... Accessor (203)
prune: Removed types... Accessor (3)
prune: Removed types... Accessor (1)
prune: Removed types... Accessor (3021)
prune: Removed types... Accessor (1007)
## Model compression

| Layer | Result | Before | After | Check |
|---|---|---:|---:|---|
| joints | compressed | 4.4 MB | 1.0 MB | nodes 73 -> 73 (0 wrapper nodes merged back), meshes 73 -> 73, 144,658 triangles; real GLB with the geometry inside, same node tree, same names, same totals, every mesh in the same place (within 0.5 mm) |
| muscles | compressed | 66.3 MB | 13.3 MB | nodes 411 -> 411 (0 wrapper nodes merged back), meshes 411 -> 411, 2,360,374 triangles; real GLB with the geometry inside, same node tree, same names, same totals, every mesh in the same place (within 0.5 mm) |
| nerves | compressed | 12.6 MB | 2.6 MB | nodes 147 -> 147 (0 wrapper nodes merged back), meshes 147 -> 147, 513,856 triangles; real GLB with the geometry inside, same node tree, same names, same totals, every mesh in the same place (within 0.5 mm) |
| organs | compressed | 32.0 MB | 6.5 MB | nodes 392 -> 392 (0 wrapper nodes merged back), meshes 392 -> 392, 1,217,516 triangles; real GLB with the geometry inside, same node tree, same names, same totals, every mesh in the same place (within 0.5 mm) |
| skeleton | compressed | 12.3 MB | 2.6 MB | nodes 203 -> 203 (0 wrapper nodes merged back), meshes 203 -> 203, 505,532 triangles; real GLB with the geometry inside, same node tree, same names, same totals, every mesh in the same place (within 0.5 mm) |
| skin | compressed | 4.7 MB | 0.8 MB | nodes 1 -> 1 (0 wrapper nodes merged back), meshes 1 -> 1, 203,382 triangles; real GLB with the geometry inside, same node tree, same names, same totals, every mesh in the same place (within 0.5 mm) |
| vessels | compressed | 42.3 MB | 8.8 MB | nodes 1007 -> 1007 (0 wrapper nodes merged back), meshes 1007 -> 1007, 1,735,712 triangles; real GLB with the geometry inside, same node tree, same names, same totals, every mesh in the same place (within 0.5 mm) |
Structure SEO: 1237 matched model structures, 2532 URLs
SEO: generated 2551 canonical URLs for https://pwndatomic.github.io/anatavio/ in sitemap.xml
Site chrome: landing.css is not in the build, pages left as they are
Browser folder ready: 17 data files, 11 BodyParts3D data files, 1 Anatomy Standard file, 18 models (7 BodyParts3D, 2 source files), 81 MB of models, 4 home-screen icons, model fingerprint 5a18db1c3a81 (18 separate fingerprints).
```

## report (last lines)

```
| removed | www-web/assets/three-CwIhSHmP.js | -719.2 KiB |
| new | www-web/assets/uberon-human-nA4LOeUV.js | +568.2 KiB |
| removed | www-web/assets/index-cQlXAmNs.js | -546.4 KiB |
| new | www-web/nl/anatomie/regios/head-neck/oefenen/index.html | +404.3 KiB |
| new | www-web/anatomy/regions/head-neck/practice/index.html | +390.5 KiB |
| new | www-web/nl/anatomie/regios/trunk/oefenen/index.html | +364.5 KiB |
| new | www-web/anatomy/regions/trunk/practice/index.html | +351.8 KiB |
| new | www-web/assets/index-DlV3Mo_n.css | +281.3 KiB |
| new | www-web/sitemap.xml | +279.8 KiB |
| new | www-web/nl/anatomie/regios/lower-limb/oefenen/index.html | +244.6 KiB |
| new | www-web/nl/anatomie/regios/upper-limb/oefenen/index.html | +241.5 KiB |
| new | www-web/anatomy/regions/lower-limb/practice/index.html | +236.6 KiB |
| new | www-web/nl/anatomie/structuren/index.html | +235.8 KiB |
| new | www-web/anatomy/regions/upper-limb/practice/index.html | +233.5 KiB |
| new | www-web/anatomy/structures/index.html | +228.1 KiB |
| removed | www-web/assets/index-DpFVNwCY.css | -217.0 KiB |
| new | www-web/assets/react-Z-BhPVP8.js | +139.1 KiB |
| removed | www-web/assets/react-BETx1yzt.js | -139.0 KiB |
| new | www-web/nl/anatomie/regios/head-neck/index.html | +77.6 KiB |

And 2598 more.

## Identical files

None found.

## Budget

- **ERROR**: The payload grew by 32.3 MiB since the baseline (limit 5 MiB).
::error title=Size budget::The payload grew by 32.3 MiB since the baseline (limit 5 MiB).
```
