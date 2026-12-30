# CREDITS - Vesalio

Generated from CREDITS.json by scripts/generate-legal.mjs. Do not edit by hand.

> The 3D model in this app comes from Z-Anatomy (CC BY-SA 4.0), which is built on BodyParts3D; the descriptions come from Wikipedia (CC BY-SA 3.0). You may use and adapt them, also commercially, but you must keep the attributions, say what you changed, and anything that contains the model or a modified copy of it (the installer, the portable build, an edited model file) must offer the model parts under the same license. The program code of this app is not covered by those licenses. This is a summary, not legal advice.

## Included in this build

### Z-Anatomy
- Attribution: Z-Anatomy - The libre 3D atlas of anatomy, CC BY-SA 4.0
- Author: Lluis Vinent Juanico and the Z-Anatomy contributors
- License: CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/)
- Source: https://www.z-anatomy.com/
- Used for: All layers (3D models, Latin names, landmark positions)
- Status: Exported from the Z-Anatomy Blender file into GLB files (one per body system, uncompressed). Changes: collections exported separately, curves converted to meshes, modifiers applied, text labels and pins left out (the pins give the landmark positions). A third party reports two parts of the Z-Anatomy data as non-commercial (kidney: CC BY-NC; inner ear: CC BY-NC-SA); this is not verified. See data-report.md after a build.

### BodyParts3D
- Attribution: BodyParts3D, (c) The Database Center for Life Science licensed under CC Attribution-Share Alike 2.1 Japan
- Author: The Database Center for Life Science (DBCLS)
- License: CC BY-SA 2.1 Japan (https://creativecommons.org/licenses/by-sa/2.1/jp/)
- Source: https://lifesciencedb.jp/bp3d/
- Used for: Most bone, muscle, vessel and organ meshes inside Z-Anatomy
- Status: Z-Anatomy is built on BodyParts3D. The publisher now lists BodyParts3D as CC BY 4.0; older files carry CC BY-SA 2.1 Japan; the stricter credit is kept.

### Wikipedia (definitions stored in the Z-Anatomy file)
- Attribution: Wikipedia - CC-BY-SA 3.0
- Author: Wikipedia contributors
- License: CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/)
- Source: https://www.wikipedia.org/
- Used for: Structure descriptions
- Status: First paragraph of the English Wikipedia article per structure, shortened; each description shows the source.

### Anatomy Standard term lists
- Attribution: Terms and captions: Anatomy Standard (anatomystandard.com), CC BY-NC 4.0. Non-commercial use only.
- Author: Jānis Šavlovskis and Kristaps Raits (Anatomy Standard)
- License: CC BY-NC 4.0 (non-commercial) (https://creativecommons.org/licenses/by-nc/4.0/)
- Source: https://www.anatomystandard.com/
- Used for: Info panel (Anatomy Standard box) and the Anatomy Standard quiz
- Status: Downloaded once when the app is built (scripts/fetch-anatomy-standard.mjs) and stored as data/anatomy-standard.json: the Latin and English terms of the lists next to their illustrations, the page titles and captions. No images. If the download fails the file stays empty and the app works without it. NON-COMMERCIAL: remove data/anatomy-standard.json before any commercial use.

### Inter (variable)
- Attribution: Inter font, (c) The Inter Project Authors, SIL Open Font License 1.1, via the npm package @fontsource-variable/inter.
- Author: The Inter Project Authors (Rasmus Andersson), packaged by Fontsource
- License: SIL Open Font License 1.1 (https://openfontlicense.org/)
- Source: https://rsms.me/inter/
- Used for: User interface text
- Status: Bundled in the app (included by the build from the npm package).

### three.js
- Attribution: three.js, (c) three.js authors, MIT license.
- Author: three.js authors
- License: MIT (https://github.com/mrdoob/three.js/blob/dev/LICENSE)
- Source: https://threejs.org/
- Used for: 3D rendering
- Status: Bundled in the app.

### React and React DOM
- Attribution: React, (c) Meta Platforms, Inc. and affiliates, MIT license.
- Author: Meta Platforms, Inc. and affiliates
- License: MIT (https://github.com/facebook/react/blob/main/LICENSE)
- Source: https://react.dev/
- Used for: User interface
- Status: Bundled in the app.

### Electron (with Chromium and Node.js)
- Attribution: Electron, MIT license. The licenses of Chromium and the bundled components are in LICENSES.chromium.html and LICENSE.electron.txt next to the executable.
- Author: OpenJS Foundation, GitHub and contributors
- License: MIT, plus the licenses of Chromium and its components (https://github.com/electron/electron/blob/main/LICENSE)
- Source: https://www.electronjs.org/
- Used for: Application runtime
- Status: Bundled in the installer and the portable build.

## Not included (source, candidate or user-supplied)

### Terminologia Anatomica, second edition (TA2)
- Attribution: Latin structure names follow Terminologia Anatomica (TA2) as far as could be checked. They were not compared with the official TA2.csv file.
- Author: FIPAT (Federative International Programme for Anatomical Terminology)
- License: Reference only: no TA2 file is bundled (https://ifaa.unifr.ch/)
- Source: https://ifaa.unifr.ch/
- Used for: Latin names in data/*.json
- Status: UNVERIFIED against the official file; see UNVERIFIED.md.

## Additional anatomy references and flashcards

- **Uberon contributors** — [Uberon basic release 2026-11-05](https://github.com/obophenotype/uberon/releases/tag/v2026-11-05), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The human-linked subset extracts labels, exact synonyms, FMA cross-references, is-a relationships and only native Uberon definitions. Entries are filtered and automatically matched to existing model names; no new 3D geometry is supplied. The ontology covers several species; matches are not reviewed by an anatomist. Source IDs remain in the interface.
- **US National Institutes of Health, National Cancer Institute** — [SEER Training Modules: Anatomy & Physiology](https://training.seer.cancer.gov/anatomy/), [NCI reuse policy](https://www.cancer.gov/policies/copyright-reuse) (text copyright-free unless otherwise indicated). Original short bilingual adaptations with section-level links; no NCI images or logos reproduced. The National Cancer Institute (NCI) does not endorse this translation and no endorsement by NCI should be inferred.

### Human Reference Atlas — additional reference model

Kristen Browne and Heidi Schlehlein, *3D Reference Organ Set for Female*, v1.10, HuBMAP (2026), DOI 10.48539/HBM637.DWBM.744. [Reference library](https://humanatlas.io/3d-reference-library); [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The original GLB is loaded only on request, separately from the main atlas. Camera fitting and lighting are display changes only.

Spinal root learning cards use independent summaries of established facts referenced to [ASIA sensory points](https://asia-spinalinjury.org/wp-content/uploads/2016/02/Key_Sensory_Points.pdf) and ISNCSCI motor levels; no diagrams or worksheets are reproduced. The NIH 3D fracture entry is linked only, not copied.

### Atlas Labs — visual anatomy resources

Images are fetched from Wikimedia Commons on demand, in their original form. The viewer's zoom, brightness, inversion and contrast affect display only. All source links and licenses are visible in the study view. Original Vesalio study prompts are independent of the source imagery.

| Image | Attribution | License |
| --- | --- | --- |
| [Normal posteroanterior (PA) chest radiograph (X-ray).jpg](https://commons.wikimedia.org/wiki/File:Normal_posteroanterior_(PA)_chest_radiograph_(X-ray).jpg) | Mikael Häggström | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| [Normal lateral chest radiograph (X-ray).jpg](https://commons.wikimedia.org/wiki/File:Normal_lateral_chest_radiograph_(X-ray).jpg) | Mikael Häggström | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| [X-ray of normal wrist by dorsoplantar projection.jpg](https://commons.wikimedia.org/wiki/File:X-ray_of_normal_wrist_by_dorsoplantar_projection.jpg) | Mikael Häggström | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| [X-ray of a normal knee by lateral projection.jpg](https://commons.wikimedia.org/wiki/File:X-ray_of_a_normal_knee_by_lateral_projection.jpg) | Mikael Häggström | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| [X-ray of normal ankle - lateral.jpg](https://commons.wikimedia.org/wiki/File:X-ray_of_normal_ankle_-_lateral.jpg) | Mikael Häggström | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| [CT Scan General Illustration Upper Abdomen.jpg](https://commons.wikimedia.org/wiki/File:CT_Scan_General_Illustration_Upper_Abdomen.jpg) | Ptrump16 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [KidneyStone.JPG](https://commons.wikimedia.org/wiki/File:KidneyStone.JPG) | James Heilman, MD | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [Brain-T2-axial.png](https://commons.wikimedia.org/wiki/File:Brain-T2-axial.png) | Sean Novak | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [MRI Brain T1 Axial (7).jpg](https://commons.wikimedia.org/wiki/File:MRI_Brain_T1_Axial_(7).jpg) | 511KeV | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [NLM Visible Human Project - section through the abdomen of a human male.jpg](https://commons.wikimedia.org/wiki/File:NLM_Visible_Human_Project_-_section_through_the_abdomen_of_a_human_male.jpg) | National Library of Medicine / Visible Human Project | [US public domain](https://www.nlm.nih.gov/databases/download/vhp.html) |
| [NLM Visible Human Project - Section through the head of a human male.jpg](https://commons.wikimedia.org/wiki/File:NLM_Visible_Human_Project_-_Section_through_the_head_of_a_human_male.jpg) | National Library of Medicine / Visible Human Project | [US public domain](https://www.nlm.nih.gov/databases/download/vhp.html) |
| [Visible Human head slice.jpg](https://commons.wikimedia.org/wiki/File:Visible_Human_head_slice.jpg) | National Library of Medicine / Visible Human Project; Looie496 (modification) | [US public domain](https://www.nlm.nih.gov/databases/download/vhp.html) |
| [PLEXUS BRACHIALIS.jpg](https://commons.wikimedia.org/wiki/File:PLEXUS_BRACHIALIS.jpg) | Anatomist90 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [Brachial region.jpg](https://commons.wikimedia.org/wiki/File:Brachial_region.jpg) | Anatomist90 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [Dermatomes labeled, male front-back 3d-shaded.svg](https://commons.wikimedia.org/wiki/File:Dermatomes_labeled%2C_male_front-back_3d-shaded.svg) | Goran_tek-en; anatomical input Rob Hurt | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Dermatomes labeled, female front-back 3d-shaded.svg](https://commons.wikimedia.org/wiki/File:Dermatomes_labeled%2C_female_front-back_3d-shaded.svg) | Goran_tek-en; anatomical input Rob Hurt | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [202105 Corticospinal tract.svg](https://commons.wikimedia.org/wiki/File:202105_Corticospinal_tract.svg) | DataBase Center for Life Science (DBCLS) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [202105 Vestibulsospinal tract.svg](https://commons.wikimedia.org/wiki/File:202105_Vestibulsospinal_tract.svg) | DataBase Center for Life Science (DBCLS) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Spinal Cord Sectional Anatomy.png](https://commons.wikimedia.org/wiki/File:Spinal_Cord_Sectional_Anatomy.png) | BruceBlaus | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Signaling spinal cord.png](https://commons.wikimedia.org/wiki/File:Signaling_spinal_cord.png) | Bettina Guebeli | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |

External reference resources (not bundled): OpenEar, Sieber et al., [DOI 10.5281/zenodo.1473724](https://zenodo.org/records/1473724), CC BY 4.0; HRA female brain v1.3, [NIH 3D](https://3d.nih.gov/entries/3DPX-020959), CC BY 4.0. Stanford Bassett and TotalSegmentator are linked as source libraries only.
