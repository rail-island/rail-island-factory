# Photo comparison

Each sheet shows one low-polygon game model (budget about 16,000 triangles; a clean flat-shaded style is intended) beside photographs of
the real vehicle: in each row the photograph is left, the model from about the same angle right. The angle is an estimate: do not
punish a small difference of angle, perspective or lighting, nor missing dirt, people, reflections or background. If the photograph shows
another livery or unit, judge shape from it and leave paint to the rows that match (the row's label says so).
Not faults: doors on the other side than on a British or other left-hand-traffic vehicle (all models are built for right-hand traffic),
a different load or container on a wagon or truck, a train shown as its first cars only, sails set or furled.

Use only the sheets named in your task. Open nothing else on this machine; do not look the model up. You are not told how old or new a
model is; judge each sheet on its own. Look closely; compare point by point before scoring.

Score each part 0-4 (halves allowed), or null when no row shows it:
4 = right in shape, place and proportion; a fan of the type finds only details | 3 = clearly this type, one visible error |
2 = the idea is there, several errors | 1 = generic: would fit many types | 0 = wrong or missing

Parts: `front` (nose, face, lamps, windscreen), `proportions` (outline, height, length, roof line), `windowsDoors` (count, size, place,
shape), `paint` (colours, their boundaries, lettering), `roofRunning` (roof equipment, bogies/wheels, underframe), `rear`.

For each sheet write: `scores` {part: n|null}, `faults`: up to 3, worst first, each {"part","fault","where"}: one concrete visible
difference in up to 20 words, as an instruction a modeller could act on ("windscreen reaches too low: ends at lamp height, on the photo
well above"), `badPhoto`: row numbers whose photograph shows another type (or []), `confidence` 0-100.
Use the whole scale: most models are not 3s and 4s, and a clean render is not a likeness.

Output: JSON {"<id>": {...}}, the id as in the file name without its number (`07-cd-150.jpg` is "cd-150"). Check that it parses. Report only the path and anything odd, in under 60 words.
