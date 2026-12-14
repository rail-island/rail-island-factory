# Nankai 50000 rapi:t

**Covers** - the Nankai 50000 series "rapi:t" airport express (`proc-vehicle-nankai-50000`, a draft): references, published figures, the `unit` parameter (the cab car, an intermediate car, the full train with its `cars`), the nose and the cab face's `relat` hook, the oval windows and the Super Seat cars, the roof, the game properties, what still differs, and the tests.
**Code** - `generator/nankai50000.ts`, `generator/shinkansen.ts` (the series kit), `generator/seriesCab.ts` and `generator/cabNose.ts` (the cab face, `relat`), `test/nankai50000.test.ts`, `assets/nankai-50000/`
**See also** - [shinkansen.md](shinkansen.md) (the series kit), [czech-dmus.md](czech-dmus.md) (the cab nose surface), [mtr-airport-express.md](mtr-airport-express.md) (another airport express on the kit), [vehicles.md](vehicles.md), [lod.md](lod.md), [the source notes](../../assets/nankai-50000/SOURCES.md)

## The design

The rapi:t runs between Osaka Namba and Kansai International Airport. Tokyu Car built six six-car sets
for the airport's opening in 1994, to Hiroyuki Wakabayashi's "retro-future" design. The model is a
draft: it is not in `generator/catalogModels.json`. It is one design on the series kit, its `unit`:

| value | car |
|---|---|
| `endCar` (default) | the cab car (Kuha 50700, number 50701), 21.75 m |
| `middleCar` | an intermediate car, 20.5 m |
| `train` | the full train, `cars` 2 .. 6 (default 4), a cab car at each end, the rear one turned |

In the train the cars beside the cab cars carry the pantographs (two cross-arm diamonds each, the
second folded), the doors stand in pairs at the ends two cars share (1|2, 3|4, 5|6), and from four
cars the next-to-last car and the rear cab car are the Super Seat cars: wider oval windows at a
longer pitch (0.86 m at 1.21 m against 0.78 m at 1.035 m, from the line scan).

## Figures

From the published data (assets/nankai-50000/SOURCES.md): cab cars 21,750 mm and intermediate cars
20,500 mm (125.5 m for six), 2,850 mm wide (drawn 2.91 m over the lamps), 4,140 mm high; 1,500 V DC;
12 motors of 180 kW (2,160 kW), given to the game as each car's share (360 kW); 120 km/h; 219 t a set
(38 t a cab car, 36 t an intermediate car). Bogies 4.71 and 18.5 m behind the nose tip, wheelbase 2.1 m
(measured on the line scan at 56.8 px/m). Seats 44 in the cab car, 48 in the lone intermediate car;
the train's seats follow the formation (252 for six).

## The nose

The nose is what makes the rapi:t, and it is a cab face (seriesCab.ts) 3.4 m deep from its tip to
the join, measured on the line-scan side view and the near head-on Peach-livery photograph (about
172 px/m):

- **Two shells.** The full-width body ends in the domed visor over the cab (the roof rounding down
  to 3.17 m) and the riveted lower bow (skirt at 0.23 m, the rivet seam at 1.06 m).
- **The cab pod** between them stands 0.21 m inside the body's half width (`planInset`): the raked
  two-pane windscreen (2.46 .. 3.17 m) wrapping round to the small oval cab side window, a ledge at
  2.43 m and under it two concave scoops either side of a flat vertical prow (half width 0.33 m,
  narrowing to 0.2 m at the ledge, `reshape`).
- **The channel.** Each scoop runs round the corner into a channel on the pod's side, bounded below
  by the "crescent" - the bow's horn edge rising from the skirt to the front corner. The kit's slices
  can only move a point back (`reshape`); the channel needs it moved in, so the cab face gained an
  optional `relat(lat, y, d, hw)` (cabNose.ts) returning the lateral position on the face and
  corners. It is additive: every other design builds byte-identical.
- **The step.** Where the body steps out to full width behind the pod, a forward-facing step carries
  three lamps a side (head lamp, red tail lamp, head lamp from the top), each a ringed housing with a
  bezel and lens, and the "cannonball" fins run back from them along the side.
- **Trim.** A silver bar runs from the dome over the centre pillar down to the prow; nuts mark the
  rivet seam across the bow and along its sides.

The livery is Rapi:t Blue, a metallic navy, all over: body, roof and skirt.

## The cars

The windows are ovals drawn by the fittings (an 18-sided rubber ring and the pane), eleven on the
regular cab car, eight on the Super Seat one, sixteen or thirteen on an intermediate car; the crew door
with its window behind the cab, the plug doors with an oval pane. The roof is the flat covers to about
4.0 m with vents, gaps round the pantographs and the sloped intake behind the cab car's dome.

## What still differs

- The scoops are faceted by the face's grid where the photographs show a smooth dish, and the
  crescent's steep front shows small steps; a finer grid would cost the budget.
- The Super Seat cars' different interior and the luggage racks are not drawn; the end car's oval cab
  side window is paint on the pod.
- Only the blue livery: the Peach, Expo 2025 and other special liveries are not drawn.

## Tests

`test/nankai50000.test.ts`: the default unit, the train lengths and the published lengths (125.5 m
for six), the cab face's `relat` and pod inset with the lamps on the step, the width in the UIC gauge,
the triangle budget, no coplanar faces on every car, the lone cab car's bogies under its body, the
train's length over the couplers and the distant model's budget. `test/pantographs.test.ts` checks
the diamonds folded and raised.
