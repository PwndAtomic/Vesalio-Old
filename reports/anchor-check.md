# Anchor check

754 default landmark points, 3965 structures with data. A point counts as inside when it lies in the box of its structure (in the space of its node) plus a margin of a quarter of the size.

| Layer | File | Quantized | Meshopt | Points tested | Inside | Outside | Median place in box | Verdict | Node not found |
|---|---|---|---|---:|---:|---:|---:|---|---:|
| bodyregions | regions.glb | yes | yes | 10 | 10 | 0 | 0.82 | fine | 0 |
| nerves | nerves.glb | yes | yes | 39 | 39 | 0 | 0.83 | fine | 0 |
| organs | organs.glb | yes | yes | 143 | 143 | 0 | 0.89 | fine | 11 |
| skeleton | skeleton.glb | no | no | 551 | 551 | 0 | 0.84 | fine | 0 |



## Spotlight

- skeleton.humerus.dexter: node scale null, translation [-0.19699907302856445,1.2480404376983643,-0.03078155592083931], matrix no, own mesh yes, children 0, positions componentType 5126, box in node space (-0.052, -0.161, -0.023) to (0.052, 0.157, 0.030); stored points collum-anatomicum-humeri-hum=(0.046, 0.122, 0.010); margo-anterior-humeri-humeru=(-0.012, -0.018, 0.006); facies-anterolateralis-humer=(-0.022, -0.063, -0.012)
- skeleton.femur.dexter: node scale null, translation [-0.09236196428537369,0.6571168303489685,-0.01916583627462387], matrix no, own mesh yes, children 0, positions componentType 5126, box in node space (-0.056, -0.227, -0.040) to (0.060, 0.227, 0.038); stored points trochanter-tertius-os-femori=(-0.029, 0.133, -0.011); tuberculum-adductorium-os-fe=(0.056, -0.181, -0.013); corpus-ossis-femoris-os-femo=(-0.022, 0.015, 0.015)
- skeleton.skull: not found in the file
- organs.liver: node scale [0.10317247733473778,0.10317247733473778,0.10317247733473778], translation [-0.011553939431905746,1.174527607858181,0.02285325899720192], matrix no, own mesh yes, children 8, positions normalized componentType 5122, box in node space (-1.000, -0.806, -0.742) to (1.000, 0.806, 0.742); stored points segmentum-anterius-laterale-=(-0.938, -0.540, -0.129); segmentum-anterius-mediale-d=(-0.551, -0.265, 0.613); facies-anterior-hepatis-hepa=(-0.297, 0.255, 0.719)