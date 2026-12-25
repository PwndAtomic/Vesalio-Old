# Scripts

| Group | Files | What they do |
|---|---|---|
| Build | `build-main.mjs`, `copy-decoders.mjs`, `generate-icon.mjs`, `generate-legal.mjs` | Prepare the app files, decoders, icon and legal texts |
| iPhone and Android | `ios-prepare.mjs`, `ios-patch*.mjs` | Prepare the web files for the phone apps and apply the phone changes in order (1 to 18) |
| Website | `web-prepare.mjs`, `web-patch*.mjs` | Prepare the browser version and apply its changes in order |
| Models | `optimize-models.mjs`, `split-mesh.mjs`, `inspect-model.mjs`, `bodyparts3d-*.mjs`, `build-z-anatomy-data.mjs`, `blender/` | Turn source models into the optimised files the viewer loads |
| Data | `validate-data.mjs`, `fetch-*.mjs`, `anatomystandard-*.mjs`, `course-import.mjs`, `mrcs-import.mjs` | Fetch, import and check data and licences |
| Checks | `test-logic.mjs`, `smoke-test.mjs`, `check-*.mjs` | Tests, name check, import check and secret check |
| Publishing | `sync-public.mjs` | Collects the files for the public repository |
