# JNR EF58

**Covers** - `proc-vehicle-jnr-ef58`, Japan's 2-C+C-2 express electric in its streamlined body: the four liveries, the measured face and sides, running gear, roof and what differs from the real locomotive.
**Code** - `generator/jnrEf58.ts` (liveries, sides, distant model, `JNR_EF58_DESIGNS`), `jnrEf58Nose.ts` (a cab end), `jnrEf58Gear.ts` (running gear, buffer beams, roof), `test/face-jnr-ef58.test.ts`, `assets/jnr-ef58/`
**See also** - [jnr-locos.md](jnr-locos.md) (the other JNR locomotives), [jnr-ohafu33.md](jnr-ohafu33.md) (coaches it hauled), [recognisable-trains.md](recognisable-trains.md), [vehicle-rig.md](vehicle-rig.md)

## Liveries

`livery` picks one photographed locomotive:

| `livery` | unit | paint |
|---|---|---|
| `standard` (default) | EF58 150 | blue, the face between moulding and waist cream as far as the cab window |
| `brown` | EF58 122 | grape brown all over |
| `sleeper` | EF58 91 | the blue trains' darker blue, the skirt cream from end to end |
| `aodaisho` | EF58 93 | the pale green of the Tsubame and Hato, the skirt yellow |

## Measurements

The cameras of the photographs of 122 and 93 were solved together (3 - 5 px of 1,280) on the published 19.9 m over the
couplers and 2.8 m width. Metres from the middle and above the rail:

- **Face**: two planes in a shallow vee, 0.2 m back for each metre out; the keel at x 9.42 over the foot, 9.47 at the waist (y 2.45), back to 9.33 at y 3.22.
- **Screens**: 0.10 - 1.02 out, y 2.69 - 3.16, each under its own gutter. One headlamp over the brow at y 3.56; tail lamps 0.95 out at y 1.76.
- **Moustache**: level round the corners at y 1.965 - 2.14 to x 8 on the cab side, falling to a point on the keel at y 1.49.
- **Sides**: five windows (x 0, 2.48, 4.72 and their mirror), y 2.54 - 3.15; a pair of louvres under the outer ones; the door at x 7.19 - 7.76 between a long and a short handrail.
- **Skirt**: y 1.466 in the middle, dropping from x 4.67 to 6.24 to y 1.18 under the cabs.

## Running gear and roof

- **Axles**: drivers at x 0.9, 2.75 and 4.6, leading ones at 6.45 and 8.65, each half. The leading truck and the three drivers are a bogie each (`m.bogie`), so the locomotive stands on four supports.
- **Below**: a sandbox between every two drivers, a tall brake cylinder ahead of the first, the cab ladder, two reservoirs along the middle.
- **Ends**: buffer beam, coupler between its springs, white marker posts, a winged pilot plate. They belong to the body here.
- **Roof**: two diamonds (the rear raised), the steam generator's funnel at the front end only.

## What differs

- The axles' places are read through the cameras and are good to about 0.2 m; the wheels stand on the game's standard gauge.
- The coupler and the pilot plate do not swing with the trucks.
- The roof between the pantographs is simplified; the screen hoods of the snow-country engines and the headboards are left out.
