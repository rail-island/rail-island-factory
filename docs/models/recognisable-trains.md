# Recognisable trains

**Covers** - what each redrawn rail vehicle shows that its neighbours do not: the features of its front, sides, rear and roof taken from its photographs, the measurements behind them, and what is simplified.
**Code** - `generator/seriesCab.ts`, `generator/cabNose.ts`, `generator/busFace.ts` (`drawFaceOn`), `test/face-*.test.ts`, each design's own module (named in its section)
**See also** - [the railroad-vehicle skill](../../.agents/skills/railroad-vehicle/SKILL.md) (the recognition pass), [bus-faces.md](bus-faces.md) (the face surface), [recognisable-trams.md](recognisable-trams.md), [../site/model-history.md](../site/model-history.md)

One section a model, by id: at least three features of the front, two of the side, two of the rear or roof,
the measurements they rest on and the known differences from the photographs. At most about 25 lines each; the
construction belongs in the model's own document.

## cd-380

Not redrawn yet.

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

`generator/tgvDuplexFace.ts` (the nose), `generator/tgvDuplex.ts`; [tgv-duplex.md](tgv-duplex.md), `assets/tgv-duplex/`.

- **Front**: a tall blunt beak, the coupler hatch 1.0 m high (0.58 .. 1.57 m), upright in its middle, round in plan, with its
  D-shaped seam (2.0 m wide) and centre split, over a short set-back plough; the bonnet's seam an arc from under the sill to the foot; slanting lamp glasses 1.66 .. 1.89 m high, 0.37 .. 0.95 m from the centre, round at the outer end, joined by the
  slatted grille; one flat windscreen (1.3 m wide, 2.54 .. 3.2 m) in a dark trapezoid over a louvred sill; a roof lamp above it.
- **Side**: one rise of about 38 degrees from the beak to the 4.10 m roof, 6 m long, the windscreen hardly breaking it; a small
  cab window with its point forward (3.3 .. 4.0 m back); the blue swoosh under a white line (0.84 .. 1.01 m at the tip), or the dark canopy, its foot a third of the way down the hatch;
  the 15 m machine-room panel (1.8 .. 2.66 m) and eight shoulder louvres (6.55 .. 14.65 m).
- **Trailers**: two rows of windows 1.46 m wide at a 1.92 m pitch, seven over five on the end trailer, five over five on the
  others; the door in a leaning red or green field; the bar car without doors; dark skirt and roof.
- **Rear and roof**: the end trailer's roof falls 0.22 m to the power car's over its first 2.1 m; two pantographs 3.8 m apart at
  the rear of the power car, the slots beside them; the black sealing ring round the end door (the rear wall is guessed).
- **Measured** on the 3840 px original of the Cize-Bolozon photograph (13.96 px/m, scaled by the 200.19 m train) and, for
  front heights and widths, on the telephoto view of Ouigo 767; the beak's height and bluntness on the eye-level views of 240 and 225.
- **Differences**: the beak is faceted; the SNCF tile has no gradient; `original`'s lettering and number are guessed; the
  lamps show headlamp and tail lamp side by side behind a grey glass, not a clear one.

## vectron

Not redrawn yet.
