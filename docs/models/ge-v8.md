# GE 2-C+C-2 V8

**Covers** - the GE 2-C+C-2 "V8" 3 kV electric locomotive of Brazil (`proc-vehicle-ge-v8`): references, published figures, the nose, the body and the running gear, the seven liveries, the game properties, what still differs, and the tests.
**Code** - `generator/geV8.ts`, `generator/geV8Nose.ts` (the cab end and the buffer beam), `generator/emdF7Nose.ts` (painting on a depth-map nose), `generator/carbodyKit.ts`, `test/geV8.test.ts`, `assets/ge-v8-paulista/`
**See also** - [recognisable-trains.md](recognisable-trains.md) (its features and measurements), [us-carbodies.md](us-carbodies.md) (the F7, whose nose technique it uses, and the GG1, its contemporary), [vehicles.md](vehicles.md), [lod.md](lod.md), [the source notes](../../assets/ge-v8-paulista/SOURCES.md)

## The design

General Electric built 37 of these locomotives for Brazil on the pattern of the New Haven's EP-4: 22 for the
Companhia Paulista de Estradas de Ferro (from 1940, nicknamed V8) and 15 for the Central do Brasil. The Paulista
engines passed to FEPASA and the last ran in 1998. The model is a requested model and starts in the Inbox (on
neither `catalogModels.json` nor `draftModels.json`).

## Published figures

23.101 m long, 3.010 m wide, 4.343 m high, 1,168 mm drivers, 914 mm guiding wheels, 165 t, 3,817 hp, 145 km/h,
1,600 mm gauge (drawn, like every rail vehicle, on the game's standard track). Game properties:
`{ weight: 165, power: 2846, maxspeed: 145 }` for every livery.

## How it is drawn

- **Two alike ends.** The nose, beam, coupler and half of the running gear are drawn at +x and turned about for the
  other end (`MeshCore.turned`); the side's fittings are mirrored about the middle.
- **The nose** (`geV8Nose.ts`) is a depth map seen from the front, `v8Depth(z, y)`: the bulb and the cab behind it
  blended into each other and closed onto the body's section 2.6 m behind the tip. Paint is given as outlines in
  (z, y) and cut along the drawn facets by the F7's `paintNose`, so a stripe runs round the nose at one height.
- **The fairing** on the centre line is a raked arch pushed back into the crown; the door, its louvres, the lamps and
  the emblem lie on its face (`onFairing`), and the stripes run across it and round its cheeks.
- **The body** between the noses is a flat carbody of `carbodyKit.ts`; the stripes, the light field, the louvres and
  the doors are laid on its wall.
- **Running gear**: on each half the three drivers' frame and the guiding truck are two bogie nodes.
- **Roof**: two pantographs, the rear one raised to the game's contact wire.

## Liveries

The `livery` parameter:

- `paulista` ("Paulista", the Companhia Paulista's, the default): 371 as preserved - blue, a white stripe, the light field and
  sill between the cabs, the CP emblem in a white diamond on the door; diamond pantographs.
- `fepasa` ("FEPASA"): 6387 as preserved - red, four light stripes round each nose ending on a slant, the black
  foot, the FEPASA mark and name; single-arm pantographs.
- `olive` ("Olive green"): 382 as delivered - olive green, a bright metal stripe under the louvres that widens round the nose
  into a plate with the CP emblem, the emblem on the side, one large headlight, no warning stripes; diamond pantographs.
- `fepasaBlue` ("FEPASA blue"): 6371, FEPASA's first scheme as repainted at the museum in 2025 - blue, a broad light
  stripe coming down to a point on the door, the light field and sill, "fepasa" in small letters; red single-arm pantographs.
- `fepasaWhite` ("FEPASA white"): 6383 in the last scheme (1996 - 1998) - white, a dark band round the nose turning up
  behind the cab, a red band between the cabs broken by the slanted "fepasa", large numbers on nose and side, a grey roof.

- `papoAmarelo` ("Papo Amarelo", yellow throat): the Central do Brasil's 2111 - dark blue, the whole door fairing yellow up to
  the windscreen's foot, the yellow spreading beside it and drawn in to a stripe along the side, CENTRAL in metal letters,
  one large headlight; diamond pantographs.
- `rffsa` ("RFFSA"): 2105 in the federal railway's red - two yellow stripes round the nose that meet in a V on the door, the
  upper one running on under the louvres and broken for "R.F.F.S.A.", the lower one ending at the number plate, CENTRAL
  in metal letters, a grey sill; diamond pantographs.

371 and 6371 are one engine. 2111 was one of the six Westinghouse-built engines of the Central's fifteen (2110 - 2115),
alike outside; 2105 was built by General Electric. Stripes whose height changes round the nose are `V8Sweep`s in
`geV8Nose.ts`; a livery may paint the fairing on its own (`fairing`); paint on the side
is given as convex outlines (`sidePaint`).

## What still differs

The axle spacing is estimated from photographs. The Central do Brasil's diagram of 1949, found later
([the source notes](../../assets/ge-v8-paulista/SOURCES.md)), gives drivers 1.220, 3.329 and 5.438 m and guiding axles 7.978 and
10.061 m from the centre; the model has them up to 0.36 m off, and its length differs too (23.539 m there); the brake gear, sand pipes and roof wiring are simplified; the
Paulista monogram is reduced to its strokes; 371 carries single-arm pantographs today, the model the original
diamonds. The tail lamps stand where the engine of 1940 had its marker lamps. The
olive green is an estimate (the photographs of it are black and white), and its roof is green as they show it, though the
ABPF's bulletin of 2008 speaks of a cream roof. The engines as delivered had a smoother nose and buffers, not
drawn. The red pantographs of the white livery follow a photograph of 1997. The blue and the yellow of `papoAmarelo` are taken from one
faded colour print, the red of `rffsa` from three photographs that differ. The tail lamps of `rffsa` lack their second lens
and yellow housing, and the Central's earlier cherry red and blue-and-cream schemes are not drawn.

## Tests

`test/geV8.test.ts`: the figures and liveries, every livery at 23.101 m within the 3.1 m gauge and the
16,000-triangle cap, the pantograph at the contact wire, the wheels on the rail, no coplanar faces, the distant
model's budget, the headlights, four bogies, each livery's own paint, the yellow fairing and the RFFSA's V.
