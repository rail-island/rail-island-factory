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

`generator/tgvFace.ts` (nose, sides, hood), `generator/tgv.ts`; photographs in `assets/tgv/`. Metres behind the
nose tip (d) and over the rail (y).

- **Front.** The low wedge: the tip at y 1.3, the bonnet rising at 30 degrees to the cowl's lip (d 2.24, y 2.74),
  its edges creased from the coupler cover's corners (1.04 m off the centre) to the cab windows' sill (1.29 m).
  The hinged **coupler cover** (y 0.88 to 1.59) with its middle seam. Two **lamp panels** (0.27 to 1.16 m off the
  centre, y 1.67 to 1.95), red lamp inside and white outside, either side of a ribbed intake, under an arched seam.
  The raked two-pane **windscreen** (d 2.5 to 3.2) in a grey frame, a slanted pane round each corner, the
  bonnet's rim as a visor along its foot. The chin curving in under the cover (y 0.88 to 0.72) and running out into the
  flared **lip** that wraps it back along the skirt; the skirt down to y 0.3, its end slanting up ahead of the bogie.
- **PSE and Atlantique.** PSE: a dark grille with SNCF across the cover, light lamp frames, the white band from the
  cover's edge, an orange strip over the grey cab windows, a hood stepping up behind the cab (y 3.6 to 4.1, d 5 to 6).
  Atlantique: a plain cover, the grey cab roof running into the hood in one line and slanting down to the sill.
- **Side.** The cab door between two grab-rail slots (d 5.5 to 6.2); the band's slanted front behind it with its
  white line; the ribbed machine-room panel (PSE d 8.2 to 17.2, Atlantique 7.1 to 19.6); the big TGV at the rear.
- **Trailers.** The end coach: a fairing 3.89 m high by the power car, two doors, a narrow window and five wide ones
  (1.47 m at 2.13 m); an intermediate coach: a door at its front end and six wide windows; dark skirt louvres.
- **Roof and rear.** Ten grille bays in the hood's sides (d 6.6 to 13.1), the lamp behind its pane on the hood's front,
  the pantograph's well between low walls (PSE from d 13.2, Atlantique d 17 to 20.3), a flat dark rear wall with a door.
- **Not as the real one.** One pantograph instead of two; no clear covers standing off the lamps; the letters are
  drawn in one stroke width; no bar car, and every trailer has the same windows. The skirt is drawn 5 cm lower than set 47's photograph measures,
  to meet the body's skirts.

## tgv-duplex

Not redrawn yet.

## vectron

Not redrawn yet.
