# Recognisable trains

**Covers** - what each redrawn rail vehicle shows that its neighbours do not: the features of its front, sides, rear and roof taken from its photographs, the measurements behind them, and what is simplified.
**Code** - `generator/seriesCab.ts`, `generator/cabNose.ts`, `generator/busFace.ts` (`drawFaceOn`), `test/face-*.test.ts`, each design's own module (named in its section)
**See also** - [the railroad-vehicle skill](../../.agents/skills/railroad-vehicle/SKILL.md) (the recognition pass), [bus-faces.md](bus-faces.md) (the face surface), [recognisable-trams.md](recognisable-trams.md), [../site/model-history.md](../site/model-history.md)

One section a model, by id: at least three features of the front, two of the side, two of the rear or roof,
the measurements they rest on and the known differences from the photographs. At most about 25 lines each; the
construction belongs in the model's own document.

## cd-380

`generator/cd380.ts`, measured in [cd-380.md](cd-380.md); photographs of 380 002-6, 005-9, 012-5, 018-2 and 381 001-7.

- **Front**: a bowed face leaning back 13 degrees in one line; a domed brow (0.39 m) with the top light in it, parted
  from the cab by a seam; one windscreen in a black surround, wider at its arched head (2.3 m) than at its foot (1.88 m),
  reaching round the corners, one tall wiper on the reader's right; framed lamp units (0.56 by 0.42 m) either side of a
  hatch that widens upward and carries the emblem and the number; curved rails at the corners.
- **Under the face**: a ledge with a tread, two box beams over buffers 0.58 by 0.34 m, a recess with red and yellow
  cocks between them, cheeks with three steps, a pale split plough (dark on the ZSSK 381).
- **Side**: 14 coarse louvres in a panel whose ends slant with the nose, the smooth emblem plate; the cab door with a
  high rounded window, a half-round handle well and two long rails in dark slots; the solebar falling to the cab skirt.
- **Roof**: glazed shoulders, 2 + 1 + a taller 5 + a hatch + 2, turned about on the other side; two horns behind each brow.
- **Running gear**: a pair of tall coil springs outside each bogie's middle.
- **Differs**: simplified roof gear, no small lettering, heights known to about 0.1 m.

## cd-810

Not redrawn yet.

## cd-y-coach

Not redrawn yet.

## db-628

Not redrawn yet.

## dr-vt1816

Not redrawn yet.

## rah-tank-wagon

Not redrawn yet.

## tgv

Not redrawn yet.

## tgv-duplex

Not redrawn yet.

## vectron

`generator/vectronFace.ts`, `generator/vectronBody.ts`; [vectron.md](vectron.md). Five photographs were fitted with
their cameras (`assets/vectron/SOURCES.md`) and the model compared with them from the same standpoint.

- **Front**: a waisted face, its foremost line a crease at 2.36 m; the lower face leans in 0.085 m to its foot at
  1.4 m, the windscreen back 0.39 m between 2.6 and 3.575 m.
- **Front**: one black windscreen surround 2.3 m wide, two panes, a 0.11 m pillar, a wiper folded up each side of it;
  under it a three-part rail and two camera boxes on the ledge.
- **Front**: the grille - three raised louvres between four black bars either side of a centre panel 0.4 m wide at
  the foot and 0.58 m at the top - with the seamed hatch above it, which carries the emblem and the number.
- **Front**: lamp units in a black frame at the corners (lat 1.085 - 1.44 m, 1.49 - 2.14 m high), a round lamp over a
  round lamp; the top headlight in a glazed panel (0.57 x 0.26 m) in the dome.
- **Front**: tread plates over square blocks, rectangular buffer heads (0.62 x 0.36 m at 1.05 m), a step box with two
  recesses at each corner and a separate vee plough (0.15 - 0.44 m) with a notch either side of its point.
- **Side**: smooth walls with one narrow cab door a cab (x 6.28 - 6.92 m, window 2.53 - 3.21 m, rails either side)
  and nothing but paint between; the seam of the cab module at x 7.86 m.
- **Side**: the paint's sweeps run on round the corner to the lamp units (Eurocity, RegioJet).
- **Roof**: cab roofs raised over the bolted fairings (foot 3.28 m), their rear edges leaning; double louvres at both
  ends of one side, a single one at each end of the other.
- **Roof**: four pantographs on red carriers, the outer pair's knees over the cabs, the inner pair's to the middle.
- **Rear**: the same face; the two ends of a Vectron differ only in the cab number (1, 2) beside the door.

Known differences: the lamps are plain discs, not reflectors behind a glass; the skylines and the promotion artwork are
not drawn; the raised collector is the rear outer one, where the photographs raise various ones.
