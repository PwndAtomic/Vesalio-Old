# Size report status

Run 52930471572 on commit 70e8958f7f9580940c5b46fa7687a6ef0b72402e, 2026-12-31T08:21:34Z, started by push.

| Step | Result |
|---|---|
| install | success |
| test | success |
| build | failure |
| report | failure |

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
npm warn deprecated glob@8.1.0: Old versions of glob are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me
npm warn deprecated tar@6.2.1: Old versions of tar are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me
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
    at addChunk (node:internal/streams/readable:561:12)
    at readableAddChunkPushByteMode (node:internal/streams/readable:512:3)
    at Readable.push (node:internal/streams/readable:392:5)
    at Pipe.onStreamRead (node:internal/stream_base_commons:189:23)
vite build failed: 
x Build failed in 308ms
error during build:
[vite:esbuild] Transform failed with 1 error:
/home/runner/work/Vesalio-Old/Vesalio-Old/src/renderer/ui/InfoPanel.tsx:222:16: ERROR: Expected "}" but found "{"
file: /home/runner/work/Vesalio-Old/Vesalio-Old/src/renderer/ui/InfoPanel.tsx:222:16

Expected "}" but found "{"
220|                  </details>
221|  
222|                  {s.attachments && (
   |                  ^
223|                    <>
224|                      <Field label={t(lang, 'origin')}>{s.attachments.origin}</Field>

    at failureErrorWithLog (/home/runner/work/Vesalio-Old/Vesalio-Old/node_modules/esbuild/lib/main.js:1476:15)
    at /home/runner/work/Vesalio-Old/Vesalio-Old/node_modules/esbuild/lib/main.js:755:50
    at responseCallbacks.<computed> (/home/runner/work/Vesalio-Old/Vesalio-Old/node_modules/esbuild/lib/main.js:622:9)
    at handleIncomingPacket (/home/runner/work/Vesalio-Old/Vesalio-Old/node_modules/esbuild/lib/main.js:677:12)
    at Socket.readFromStdout (/home/runner/work/Vesalio-Old/Vesalio-Old/node_modules/esbuild/lib/main.js:600:7)
    at Socket.emit (node:events:519:28)
    at addChunk (node:internal/streams/readable:561:12)
    at readableAddChunkPushByteMode (node:internal/streams/readable:512:3)
    at Readable.push (node:internal/streams/readable:392:5)
    at Pipe.onStreamRead (node:internal/stream_base_commons:189:23)
::error title=vite build failed::%0Ax Build failed in 308ms%0Aerror during build:%0A[vite:esbuild] Transform failed with 1 error:%0A/home/runner/work/Vesalio-Old/Vesalio-Old/src/renderer/ui/InfoPanel.tsx:222:16: ERROR: Expected "}" but found "{"%0Afile: /home/runner/work/Vesalio-Old/Vesalio-Old/src/renderer/ui/InfoPanel.tsx:222:16%0A%0AExpected "}" but found "{"%0A220|                  </details>%0A221|  %0A222|                  {s.attachments && (%0A   |                  ^%0A223|                    <>%0A224|                      <Field label={t(lang, 'origin')}>{s.attachments.origin}</Field>%0A%0A    at failureErrorWithLog (/home/runner/work/Vesalio-Old/Vesalio-Old/node_modules/esbuild/lib/main.js:1476:15)%0A    at /home/runner/work/Vesalio-Old/Vesalio-Old/node_modules/esbuild/lib/main.js:755:50%0A    at responseCallbacks.<computed> (/home/runner/work/Vesalio-Old/Vesalio-Old/node_modules/esbuild/lib/main.js:622:9)%0A    at handleIncomingPacket (/home/runner/work/Vesalio-Old/Vesalio-Old/node_modules/esbuild/lib/main.js:677:12)%0A    at Socket.readFromStdout (/home/runner/work/Vesalio-Old/Vesalio-Old/node_modules/esbuild/lib/main.js:600:7)%0A    at Socket.emit (node:events:519:28)%0A    at addChunk (node:internal/streams/readable:561:12)%0A    at readableAddChunkPushByteMode (node:internal/streams/readable:512:3)%0A    at Readable.push (node:internal/streams/readable:392:5)%0A    at Pipe.onStreamRead (node:internal/stream_base_commons:189:23)
```

## report (last lines)

```
| models/bodyparts3D/isa_BP3D_4.0_obj_99/FJ1451M.obj | 8.62 MiB |
| models/bodyparts3D/isa_BP3D_4.0_obj_99/FJ1452.obj | 7.92 MiB |
| models/bodyparts3D/isa_BP3D_4.0_obj_99/FJ1452M.obj | 7.87 MiB |
| models/z-anatomy/nerves.glb | 7.65 MiB |
| models/bodyparts3D/isa_BP3D_4.0_obj_99/FJ1454.obj | 7.36 MiB |
| models/bodyparts3D/isa_BP3D_4.0_obj_99/FJ1455.obj | 7.35 MiB |

## Changed since the baseline

| | File | Change |
|---|---|---:|
| bigger | public/seo-structures.mjs | +5.4 KiB |

## Identical files

| Copies | Each | Wasted | Files |
|---:|---:|---:|---|
| 2 | 6.4 KiB | 6.4 KiB | public/ct/LICENSE-3D-Slicer-Part-B.txt, public/legal/3D-Slicer-Part-B.txt |
| 2 | 1.5 KiB | 1.5 KiB | public/data-course/LICENSE-Anatomy-Studio.txt, public/legal/Anatomy-Studio-MIT.txt |

2 groups, 7.9 KiB in total.

## Budget

- **ERROR**: models/bodyparts3d-set/muscles.glb is 66.3 MiB: a model file may be at most 16 MiB.
- **ERROR**: models/bodyparts3d-set/organs.glb is 32.0 MiB: a model file may be at most 16 MiB.
- **ERROR**: models/bodyparts3d-set/vessels.glb is 42.3 MiB: a model file may be at most 16 MiB.
::error title=Size budget::models/bodyparts3d-set/muscles.glb is 66.3 MiB: a model file may be at most 16 MiB.
::error title=Size budget::models/bodyparts3d-set/organs.glb is 32.0 MiB: a model file may be at most 16 MiB.
::error title=Size budget::models/bodyparts3d-set/vessels.glb is 42.3 MiB: a model file may be at most 16 MiB.
```
