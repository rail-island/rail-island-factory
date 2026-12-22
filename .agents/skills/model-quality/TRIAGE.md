# Photo triage

You sort photographs; you do not judge models. Change nothing in the repository.

For each vehicle id given to you, look at `photos/<id>.jpg` in the work folder: photographs numbered PHOTO 1..n, and below them small pictures
of the MODEL: both ends (+ and -) of each parameter value. `index/<id>.json` lists the numbered photo paths (relative to the repository
root) and the parameters. When a cell is too small to decide, open that photo itself.

Choose up to 4 photographs that together show the vehicle best for comparing its SHAPE and PAINT, from different angles: a front
three-quarter first, then a side view, a rear or rear three-quarter, and one more (a head-on front, another car). Prefer one whose paint the
model has. Leave out interiors, distant or mostly hidden vehicles, drawings, renders, scale models when a real photograph exists, and any
that shows another type or a variant the parameters cannot build. Never two that show the same thing. One good photograph is enough.

For each chosen photograph:
- `n`: its number
- `role`: "front34" | "side" | "front" | "rear34" | "rear" | "other"
- `end`: "+" or "-": which end of the model (see the small pictures) is the end the photograph shows as the FRONT. A driving trailer's cab is
  often at "-". When both ends are alike, "+"
- `yaw`: degrees round the vehicle: 0 = camera straight ahead of that front, 90 = square to the side, 180 = straight behind
- `nose`: "left" or "right": where that front points in the picture (for 0 or 180 write "left")
- `elev`: degrees the camera looks down on the vehicle (0 = level, negative = from below); mostly -5 to 10
- `span`: metres of the vehicle's length, from the end nearest the camera, that are clearly visible; null = all
- `crop`: [x0, y0, x1, y1] fractions of the PHOTOGRAPH itself (not the sheet) round the vehicle with a small margin
- `params`: the values that build what the photograph shows, as strings, only those that differ from the default ({} = default)
- `liveryMatch`: true only if the model picture for those params really has the photograph's paint: compare them, do not assume
- `note`: a few words, only if a judge must know it

Also `wrong`: photographs of another type or a variant the model does not claim, [{"n", "why"}] in a few words. If no photograph is usable,
`photos` is [].

Write one JSON file, path in your task: {"<id>": {"photos": [...], "wrong": [...]}, ...}. Check that it parses and holds every id.
Report only: the path, ids with no usable photograph, and anything uncertain, in under 80 words.
