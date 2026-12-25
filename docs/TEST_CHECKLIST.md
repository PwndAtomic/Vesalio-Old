# TEST_CHECKLIST.md - manual checks after installing (OsteoAtlas)

Nothing here has been run yet. Tick each box on your own machine (Windows 10 22H2 or 11). Note the result in the right column or write down the problem.

| # | Check | How | Expected | OK |
|---|---|---|---|---|
| 1 | Build | Run `BUILD_INSTALLER.bat` | `release` contains `OsteoAtlas-Perplexity-Setup-0.9.0.exe` and `OsteoAtlas-Perplexity-Portable-0.9.0.exe`; build.log ends with BUILD SUCCESS | [ ] |
| 2 | Installer text | Start the Setup exe | License page lists Z-Anatomy, BodyParts3D, Sketchfab, Inter, share-alike text; title shows the full name | [ ] |
| 3 | Install | Finish the installer | Start menu shortcut "OsteoAtlas"; optional desktop shortcut question | [ ] |
| 4 | Add/Remove Programs | Settings > Apps | Entry named "OsteoAtlas" | [ ] |
| 5 | Launch and splash | Start the app | Splash with the full name, then the main window; window title is the full name | [ ] |
| 6 | Startup time | Read `%LOCALAPPDATA%\OsteoAtlas\logs` | Lines `startup: main window shown after ... ms` and `viewer ready ... ms`; note the numbers (goal: usable UI in about 2 s) | [ ] |
| 7 | Model files | Build with `models\z-anatomy` empty | Step 5 stops with a message that lists the missing file; with all 11 files present it prints `build-z-anatomy-data: ... structures` | [ ] |
| 8 | Model and names | Start the app | Realistic skeleton, no red fallback notice; click bones: Latin and Dutch names appear. Muscles layer shows muscles in 3D without names (expected). Read `models\skeleton\mapping-report.txt` for unmatched bones | [ ] |
| 9 | Theme | Settings: dark, light, system; change accent | Smooth colour transition; text readable in both themes | [ ] |
| 10 | Region fly-to | Sidebar > Regions, click a region | Camera flies there; breadcrumbs update; Alt+Left goes back | [ ] |
| 11 | Layer toggles | Layers tab | Skeleton toggles and fades; other layers disabled with a reason | [ ] |
| 12 | Labels | Zoom into the hand | Latin labels appear, no overlaps, none on hidden bones; toggle with L | [ ] |
| 13 | Search and palette | Type "wandbeen", press Ctrl+K and type "labels" | Os parietale is found by its Dutch name; the palette runs the command | [ ] |
| 14 | Info panel | Click a bone | Names, location, description, source line; star, check, speaker work | [ ] |
| 15 | Credits and legal | About > Credits and Licenses | All entries from CREDITS.json; required attribution texts; third-party licenses readable; privacy and share-alike text | [ ] |
| 16 | Quiz | Quiz > start 10 questions, answer a few, close the app mid-quiz | On restart the quiz can be resumed; statistics show the answered questions | [ ] |
| 17 | Quiz details | Make a typo, use hints, press "I don't know", finish, export PDF and PNG | Typo accepted; hints in order; mistake review with correct names; both files open | [ ] |
| 18 | Lab | Lab menu: tour, x-ray scan, flashcards | Tour visits regions; scan sweeps through the body; flashcards schedule cards; voice search shown as unavailable | [ ] |
| 19 | Performance and quality | Settings: quality Low/Medium/High, FPS counter, reduce motion | FPS counter shows; lowering quality keeps the model shapes; reduce motion removes animation and parallax | [ ] |
| 20 | Network silence | Disconnect from the internet or watch with a firewall/Resource Monitor | App works fully; no outgoing connections from the app | [ ] |
| 21 | Reset and backup | Settings > Reset app (confirm) | Settings, progress and cache cleared; models kept; app restarts into onboarding | [ ] |
| 22 | Corruption recovery | Close the app, damage `progress\progress.json` with a text editor, start again | App starts; a notice says it was restored from a backup | [ ] |
| 23 | Portable build | Run the Portable exe from another folder | Runs without installing; uses the same data folder | [ ] |
| 24 | Uninstall keep/delete | Uninstall twice (answer No, then Yes to deleting data) | No: `%LOCALAPPDATA%\OsteoAtlas` stays; Yes: it is removed; shortcuts gone | [ ] |


| 25 | Model on screen | Start the app, Skeleton layer on | A whole skeleton is visible and every bone is named when you click it; the log line `viewer: entries=... visible=...` shows non-zero numbers | [ ] |
| 26 | All layers | Switch Joints, Muscles, Vessels, Nerves, Organs on one by one | Each loads (it may take seconds) and structures can be selected; nerve branches and liver segments are selectable on their own | [ ] |
| 27 | Landmarks | Zoom in on a vertebra, switch landmarks on | Markers such as Processus spinosus sit on the right feature; move one with Shift+click in edit mode | [ ] |
| 28 | Names | Search for Os femoris, Nervus ischiadicus, Hepar | Each finds the structure; the English name also finds it | [ ] |
| 29 | Click on empty space | Select a bone, then click on an empty part of the view | The selection clears and the camera does not move | [ ] |
| 30 | Visibility | Select a vertebra | The neighbours are clearly visible (62 %), colours come from the model, edges look smooth | [ ] |
| 31 | Labels | Select a vertebra and zoom in | Structure labels sit on the bone, landmark labels sit on its surface, nothing is cut off, text is easy to read | [ ] |
| 32 | Dutch name | Select a structure, type a name in the box, press Opslaan, restart the app | The name is still there and is used when the display is set to Dutch | [ ] |
| 33 | Ligaments | Switch the Ligaments layer on | Ligaments show on their own and are selectable; the Joints layer shows capsules, discs and menisci | [ ] |
| 34 | Extra export | Run `export_extra.py` and copy `joints-tree.json` and `insertions.glb` to `models\z-anatomy` | The script prints the number of collections and meshes; `insertions.glb` is created | [ ] |
| 35 | Joints | Search for Articulatio atlantooccipitalis and select it (Skeleton layer off) | The skeleton layer switches on, the occipital bone and the atlas light up, the camera frames them | [ ] |
| 36 | Joints | Select Articulatio genus (left) | Femur, tibia, patella, menisci and ligaments of the left knee light up | [ ] |
| 37 | Muscle attachments | Switch the Muscle attachments layer on | Coloured attachment areas show on the bones and can be selected | [ ] |
| 38 | Auto zoom | Click bones in the body view, click the same bone again, click empty space | The camera moves to the bone but never away from it; the second click zooms in; empty space does not move it | [ ] |
| 39 | Body part | Tools > choose Thorax, then Abdomen, then All | Only that part is shown and framed; All shows the whole body again | [ ] |
| 40 | Loading bar | Start the app | The skeleton appears first, a progress bar counts the other layers, then switching layers on is instant | [ ] |
| 41 | Quiz | Click question: click a wrong structure | The wrong one flashes red, then the right one is shown, framed and stays green until the next question | [ ] |
| 42 | Labels | Select a bone and move the pointer over its label | Only that bone is named; the label fades when the pointer is on it and while you drag | [ ] |
| 43 | Regions | Switch the Regions of the body layer on | The regions show over the body at 40 % opacity and can be selected | [ ] |
| 44 | Reference | Switch the Reference lines layer on | Lines, planes and movement arrows show and can be selected | [ ] |
| 45 | Quiz camera | Click-question quiz: zoom in on an area, answer wrongly, go to the next question | The camera does not zoom out between questions; after a wrong answer the right part is shown and your view returns | [ ] |
| 46 | Labels | Hover a bone, then click it | A name tag follows the pointer on hover; after the click that bone is labelled; nothing else is | [ ] |
| 47 | Loading | Start the app, wait for the bar, switch all layers on and rotate | No lag while switching; the frame rate holds | [ ] |
| 48 | Anatomy Standard | Select the orbit bones; open Quiz > Anatomy Standard, choose Head | Info box shows the page and terms; the quiz asks Latin and English names of the head | [ ] |
| 49 | Settings | Open Settings and Tools > Experimental | Switches and sliders look right and work (brightness, field of view, turntable, wireframe) | [ ] |
| 50 | iPhone | Install the IPA with Sideloadly; open the app | The skeleton appears; panels are closed; pinch, rotate and tap work | [ ] |
| 51 | iPhone | Open the layer panel, switch on muscles and vessels | Layers load without the app closing; the info sheet slides up when you tap a part | [ ] |
