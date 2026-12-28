# Size report status

Run 52255962704 on commit a4fc2466765984c78052c0b05c74d7638b1c4747, 2026-12-28T08:23:18Z, started by push.

| Step | Result |
|---|---|
| install | success |
| test | success |
| build | success |
| report | success |

## install (last lines)

```
npm warn deprecated @npmcli/move-file@2.0.1: This functionality has been moved to @npmcli/fs
npm warn deprecated npmlog@6.0.2: This package is no longer supported.
npm warn deprecated are-we-there-yet@3.0.1: This package is no longer supported.
npm warn deprecated rimraf@3.0.2: Rimraf versions prior to v4 are no longer supported
npm warn deprecated inflight@1.0.6: This module is not supported, and leaks memory. Do not use it. Check out lru-cache if you want a good and tested way to coalesce async requests by a key value, which is much more comprehensive and powerful.
npm warn deprecated lodash.isequal@4.5.0: This package is deprecated. Use require('node:util').isDeepStrictEqual instead.
npm warn deprecated glob@7.2.3: Old versions of glob are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me
npm warn deprecated gauge@4.0.4: This package is no longer supported.
npm warn deprecated boolean@3.2.0: Package no longer supported. Contact Support at https://www.npmjs.com/support for more info.
npm warn deprecated glob@8.1.0: Old versions of glob are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me
npm warn deprecated tar@6.2.1: Old versions of tar are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me
npm warn deprecated glob@10.5.0: Old versions of glob are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me

added 510 packages in 16s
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
computing gzip size...
../../www-web/index.html                                              1.96 kB │ gzip:   0.74 kB
../../www-web/assets/inter-vietnamese-wght-normal-CBcvBZtf.woff2     10.25 kB
../../www-web/assets/inter-greek-ext-wght-normal-CGAr0uHJ.woff2      11.20 kB
../../www-web/assets/inter-cyrillic-wght-normal-CMZtQduZ.woff2       18.74 kB
../../www-web/assets/inter-greek-wght-normal-CaVNZxsx.woff2          19.07 kB
../../www-web/assets/inter-cyrillic-ext-wght-normal-B2xhLi22.woff2   25.89 kB
../../www-web/assets/inter-latin-wght-normal-C2S99t-D.woff2          48.44 kB
../../www-web/assets/inter-latin-ext-wght-normal-CFHvXkgd.woff2      74.33 kB
../../www-web/assets/quizLayout-yRq-p4xN.css                          0.38 kB │ gzip:   0.20 kB
../../www-web/assets/tablet-Ba3vr95i.css                              1.23 kB │ gzip:   0.46 kB
../../www-web/assets/StudyHub-DTkSDMdr.css                            2.95 kB │ gzip:   1.05 kB
../../www-web/assets/v18-6ZozFH2R.css                                 7.86 kB │ gzip:   2.25 kB
../../www-web/assets/index-oNZTfMDK.css                             154.30 kB │ gzip:  28.74 kB
../../www-web/assets/tablet-CK3FZ-kv.js                               0.81 kB │ gzip:   0.48 kB
../../www-web/assets/quizLayout-Br9hVeDs.js                           2.04 kB │ gzip:   1.03 kB
../../www-web/assets/generate-OnHABUNH.js                             2.09 kB │ gzip:   1.06 kB
../../www-web/assets/usage-D69TfFqU.js                                3.93 kB │ gzip:   1.89 kB
../../www-web/assets/Flashcards-CsxyJcNV.js                           5.27 kB │ gzip:   2.17 kB
../../www-web/assets/StudyHub-CDdT8Dli.js                            16.85 kB │ gzip:   6.08 kB
../../www-web/assets/QuizPanel-Bycp_SwG.js                           31.32 kB │ gzip:  10.33 kB
../../www-web/assets/v18-8PBZ0nA9.js                                 34.66 kB │ gzip:  13.22 kB
../../www-web/assets/react-BETx1yzt.js                              142.34 kB │ gzip:  45.67 kB
../../www-web/assets/index-DAKFR6gi.js                              475.23 kB │ gzip: 156.10 kB
../../www-web/assets/three-CwIhSHmP.js                              736.51 kB │ gzip: 197.47 kB
✓ built in 2.60s
[plugin:vite:reporter] [plugin vite:reporter] 
(!) /home/runner/work/Vesalio-Old/Vesalio-Old/src/renderer/extras/feedback.tsx is dynamically imported by /home/runner/work/Vesalio-Old/Vesalio-Old/src/renderer/ui/About.tsx but also statically imported by /home/runner/work/Vesalio-Old/Vesalio-Old/src/renderer/extras/more.tsx, dynamic import will not move module into another chunk.

Browser folder ready: 17 data files, 10 BodyParts3D data files, 1 Anatomy Standard file, 17 models (6 BodyParts3D, 2 source files), 220 MB, 4 home-screen icons, model fingerprint f43361adb5c9 (17 separate fingerprints).
```

## report (last lines)

```
|---|---|---:|
| new | www-web/assets/index-DAKFR6gi.js | +464.5 KiB |
| removed | www-web/assets/index-BCv0JEHY.js | -464.5 KiB |
| new | www-web/assets/v18-8PBZ0nA9.js | +33.9 KiB |
| removed | www-web/assets/v18-Dx4ZzhMT.js | -33.9 KiB |
| new | www-web/assets/QuizPanel-Bycp_SwG.js | +30.6 KiB |
| removed | www-web/assets/QuizPanel-BwakX1Ku.js | -30.6 KiB |
| new | www-web/assets/StudyHub-CDdT8Dli.js | +16.5 KiB |
| removed | www-web/assets/StudyHub-CiBxSHSf.js | -16.5 KiB |
| new | www-web/assets/Flashcards-CsxyJcNV.js | +5.1 KiB |
| removed | www-web/assets/Flashcards-B3LBi0IP.js | -5.1 KiB |
| new | www-web/assets/usage-D69TfFqU.js | +3.8 KiB |
| removed | www-web/assets/usage-BkWPlleC.js | -3.8 KiB |
| new | www-web/assets/generate-OnHABUNH.js | +2.0 KiB |
| removed | www-web/assets/generate-DJdgvWkB.js | -2.0 KiB |
| new | www-web/assets/quizLayout-Br9hVeDs.js | +2.0 KiB |
| removed | www-web/assets/quizLayout-BgXybiVn.js | -2.0 KiB |

## Identical files

| Copies | Each | Wasted | Files |
|---:|---:|---:|---|
| 2 | 6.4 KiB | 6.4 KiB | www-web/ct/LICENSE-3D-Slicer-Part-B.txt, www-web/legal/3D-Slicer-Part-B.txt |
| 2 | 1.5 KiB | 1.5 KiB | www-web/data-course/LICENSE-Anatomy-Studio.txt, www-web/legal/Anatomy-Studio-MIT.txt |

2 groups, 7.9 KiB in total.

## Budget

Within the budget.
```
