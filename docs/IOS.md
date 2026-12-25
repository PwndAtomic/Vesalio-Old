# OsteoAtlas on the iPhone (unsigned IPA built on GitHub)

0. The .gitignore of this folder lets the GLB models into git (they must be in the repository for the build). Each file must stay under 100 MB.
1. Put the generated `data/*.json` (from the PC build) and `models/z-anatomy/*.glb` in this folder.
2. Push the folder to a private GitHub repository.
3. GitHub > Actions > "Build iPhone IPA" > Run workflow. After about 10 to 25 minutes download the artifact `OsteoAtlas-ipa` (a zip with `OsteoAtlas.ipa`).
4. Install `OsteoAtlas.ipa` with Sideloadly or AltStore (they sign it with your Apple ID; the signature lasts 7 days).

What is different on the phone: panels slide over the 3D view, layers load on demand (no preload), data is kept in the web view (localStorage), no PDF export, thumbnails are not saved between sessions.
