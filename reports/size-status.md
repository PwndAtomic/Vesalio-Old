# Size report status

Run 52926567681 on commit 0be56ece9546165061472b710ede119bcbad5dde, 2026-12-31T07:51:48Z, started by push.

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
npm warn deprecated glob@8.1.0: Old versions of glob are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me
npm warn deprecated gauge@4.0.4: This package is no longer supported.
npm warn deprecated boolean@3.2.0: Package no longer supported. Contact Support at https://www.npmjs.com/support for more info.
npm warn deprecated tar@6.2.1: Old versions of tar are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me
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
    at addChunk (node:internal/streams/readable:561:12)
    at readableAddChunkPushByteMode (node:internal/streams/readable:512:3)
    at Readable.push (node:internal/streams/readable:392:5)
    at Pipe.onStreamRead (node:internal/stream_base_commons:189:23)
vite build failed: 
x Build failed in 109ms
error during build:
[vite:esbuild] Transform failed with 1 error:
/home/runner/work/Vesalio-Old/Vesalio-Old/src/renderer/study/StudyHub.tsx:215:10: ERROR: Unterminated regular expression
file: /home/runner/work/Vesalio-Old/Vesalio-Old/src/renderer/study/StudyHub.tsx:215:10

Unterminated regular expression
213|        <p className="sh-note" role="status">{remaining?T('Nog '+remaining+' tot je dagdoel.','Only '+remaining+' left for today’s goal.'):T('Dagdoel bereikt. Extra oefenen kan altijd.','Daily goal met. Extra practice is optional.')}</p>
214|        {planned>0?<button className="primary" onClick={start}>{T('Oefen','Practise')} · {planned} · ~{Math.ceil(planned/3)} min</button>: <p>{T('Geen kaarten gepland voor deze keuze.','No cards scheduled for this selection.')}</p>
215|      </div>
   |            ^
216|    );
217|  }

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
::error title=vite build failed::%0Ax Build failed in 109ms%0Aerror during build:%0A[vite:esbuild] Transform failed with 1 error:%0A/home/runner/work/Vesalio-Old/Vesalio-Old/src/renderer/study/StudyHub.tsx:215:10: ERROR: Unterminated regular expression%0Afile: /home/runner/work/Vesalio-Old/Vesalio-Old/src/renderer/study/StudyHub.tsx:215:10%0A%0AUnterminated regular expression%0A213|        <p className="sh-note" role="status">{remaining?T('Nog '+remaining+' tot je dagdoel.','Only '+remaining+' left for today’s goal.'):T('Dagdoel bereikt. Extra oefenen kan altijd.','Daily goal met. Extra practice is optional.')}</p>%0A214|        {planned>0?<button className="primary" onClick={start}>{T('Oefen','Practise')} · {planned} · ~{Math.ceil(planned/3)} min</button>: <p>{T('Geen kaarten gepland voor deze keuze.','No cards scheduled for this selection.')}</p>%0A215|      </div>%0A   |            ^%0A216|    );%0A217|  }%0A%0A    at failureErrorWithLog (/home/runner/work/Vesalio-Old/Vesalio-Old/node_modules/esbuild/lib/main.js:1476:15)%0A    at /home/runner/work/Vesalio-Old/Vesalio-Old/node_modules/esbuild/lib/main.js:755:50%0A    at responseCallbacks.<computed> (/home/runner/work/Vesalio-Old/Vesalio-Old/node_modules/esbuild/lib/main.js:622:9)%0A    at handleIncomingPacket (/home/runner/work/Vesalio-Old/Vesalio-Old/node_modules/esbuild/lib/main.js:677:12)%0A    at Socket.readFromStdout (/home/runner/work/Vesalio-Old/Vesalio-Old/node_modules/esbuild/lib/main.js:600:7)%0A    at Socket.emit (node:events:519:28)%0A    at addChunk (node:internal/streams/readable:561:12)%0A    at readableAddChunkPushByteMode (node:internal/streams/readable:512:3)%0A    at Readable.push (node:internal/streams/readable:392:5)%0A    at Pipe.onStreamRead (node:internal/stream_base_commons:189:23)
```

## report (last lines)

```
| models/bodyparts3D/isa_BP3D_4.0_obj_99/FJ2810.obj | 13.80 MiB |
| models/bodyparts3d-set/nerves.glb | 12.59 MiB |
| models/bodyparts3d-set/skeleton.glb | 12.30 MiB |
| models/z-anatomy/vessels.glb | 12.06 MiB |
| models/z-anatomy/skeleton.glb | 9.81 MiB |
| models/bodyparts3D/isa_BP3D_4.0_obj_99/FJ1451.obj | 8.70 MiB |
| models/bodyparts3D/isa_BP3D_4.0_obj_99/FJ1451M.obj | 8.62 MiB |
| models/bodyparts3D/isa_BP3D_4.0_obj_99/FJ1452.obj | 7.92 MiB |
| models/bodyparts3D/isa_BP3D_4.0_obj_99/FJ1452M.obj | 7.87 MiB |
| models/z-anatomy/nerves.glb | 7.65 MiB |
| models/bodyparts3D/isa_BP3D_4.0_obj_99/FJ1454.obj | 7.36 MiB |
| models/bodyparts3D/isa_BP3D_4.0_obj_99/FJ1455.obj | 7.35 MiB |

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
