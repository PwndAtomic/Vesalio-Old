# Anchor check

754 default landmark points, 3965 structures with data. A point counts as inside when it lies in the box of its structure (in the space of its node) plus a margin of a quarter of the size.

| Layer | File | Quantized | Meshopt | Points tested | Inside | Outside | Median place in box | Verdict | Node not found |
|---|---|---|---|---:|---:|---:|---:|---|---:|
| bodyregions | regions.glb | yes | yes | 10 | 10 | 0 | 0.02 | WRONG: points hug the middle of a much bigger box | 0 |
| nerves | nerves.glb | yes | yes | 39 | 39 | 0 | 0.02 | WRONG: points hug the middle of a much bigger box | 0 |
| organs | organs.glb | yes | yes | 143 | 134 | 9 | 0.07 | WRONG: points hug the middle of a much bigger box | 11 |
| skeleton | skeleton.glb | no | no | 551 | 551 | 0 | 0.84 | fine | 0 |

## Examples of points outside
- organs: lobus-pyramidalis-glandula-thyreoidea@organs.thyroid-gland: point (0.000, 0.036, -1.482) box (-1.000, -0.855, -0.702) to (1.000, 0.855, 0.702)
- organs: apex-pulmonis-lobus-superior-pulmonis-dextri@organs.superior: point (-0.033, -0.017, -1.429) box (-0.708, -1.000, -0.883) to (0.708, 1.000, 0.883)
- organs: fissura-horizontalis-pulmonis-dextri-lobus-medius-pulmonis-d: point (-0.121, -0.010, -1.303) box (-0.786, -1.000, -0.691) to (0.786, 1.000, 0.691)

## Spotlight

- skeleton.humerus.dexter: node scale null, translation [-0.19699907302856445,1.2480404376983643,-0.03078155592083931], matrix no, own mesh yes, children 0, positions componentType 5126, box in node space (-0.052, -0.161, -0.023) to (0.052, 0.157, 0.030); stored points collum-anatomicum-humeri-hum=(0.046, 0.122, 0.010); margo-anterior-humeri-humeru=(-0.012, -0.018, 0.006); facies-anterolateralis-humer=(-0.022, -0.063, -0.012)
- skeleton.femur.dexter: node scale null, translation [-0.09236196428537369,0.6571168303489685,-0.01916583627462387], matrix no, own mesh yes, children 0, positions componentType 5126, box in node space (-0.056, -0.227, -0.040) to (0.060, 0.227, 0.038); stored points trochanter-tertius-os-femori=(-0.029, 0.133, -0.011); tuberculum-adductorium-os-fe=(0.056, -0.181, -0.013); corpus-ossis-femoris-os-femo=(-0.022, 0.015, 0.015)
- skeleton.skull: not found in the file
- organs.liver: node scale [0.10317247733473778,0.10317247733473778,0.10317247733473778], translation [-0.011553939431905746,1.174527607858181,0.02285325899720192], matrix no, own mesh yes, children 8, positions normalized componentType 5122, box in node space (-1.000, -0.806, -0.742) to (1.000, 0.806, 0.742); stored points segmentum-anterius-laterale-=(-0.058, -0.093, -0.024); segmentum-anterius-mediale-d=(-0.018, -0.065, 0.052); facies-anterior-hepatis-hepa=(0.008, -0.011, 0.063)