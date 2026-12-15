# RegioJet Astra coach

**Covers** - the draft design `proc-vehicle-regiojet-astra-coach`: RegioJet's open second class coach Bmpz 61 81 20-90 built by Astra Vagoane Calatori (Arad), its sources, figures, photo measurements, layout, paint, the extras over the livery coach builder, its tests and what still differs.
**Code** - `generator/regiojetAstraCoach.ts`, `generator/liveryCoach.ts` (its optional `bogie`), `generator/czModern.ts`, `test/regiojetAstraCoach.test.ts`, `assets/regiojet-astra-coach/`
**See also** - [czsk-coaches.md](czsk-coaches.md) (the livery coach builder, RegioJet's ex-OBB UIC-Z coaches), [csd-coaches.md](csd-coaches.md) (the `Coach` kit), [loco-liveries.md](loco-liveries.md) (the RegioJet 162 and its yellow), [the detailed-vehicle skill](../../.agents/skills/detailed-vehicle/SKILL.md)

## The prototype

RegioJet ordered new coaches from Astra Vagoane Calatori in Arad, Romania; the first, Bmpz 61 81
20-90 001, left the works in August 2014 for tests at Faurei, and deliveries ran to 2019
(cs.wikipedia RegioJet; Railvolution). They are registered in Austria (A-RJ). All of them are one
type: a 26.4 m air-conditioned open saloon of 80 second class seats in pairs, each seat with a
screen, at 200 km/h (some 160 km/h). RegioJet sells them as Standard or Relax; a coach lettered
"business" exists (the Brno photograph) without a visible body difference. Astra built no first
class Ampz for RegioJet: RegioJet's Business coaches are the ex-OBB Ampz, drawn by
`proc-vehicle-uic-z-coach` (operator `regiojet`). The ex-Arenaways Astra coaches (61 81 20-70,
2010) differ and have no photograph in RegioJet paint on Commons. So the design has **no `unit`
parameter**: one body, one layout.

## Figures

| figure | value | source |
|---|---|---|
| length over buffers | 26.40 m | stencil (photo ...-08.jpg) |
| bogie centres, wheelbase | 19.00 m, 2.56 m | stencils (...-08.jpg, ...-04.jpg) |
| weight | 46 t empty (51 t loaded) | stencil (...-07.jpg): `game.weight` 46 |
| top speed | 200 km/h | stencil (...-07.jpg): `game.maxspeed` 200 |
| seats | 80 | stencil (...-07.jpg): capacity table |
| width, height | 2.88 m, 4.03 m | not published; the UIC-Z envelope and the end photograph's proportions |
| running number | 61 81 20-90 013-8 | legible on ...-06.jpg; check digit tested |

## Measurements

- **Heights** (bogie close-up ...-04.jpg at 320 px/m from the stencilled 2.56 m wheelbase): the
  lower yellow from 0.94 m, the seam 1.12 m, the window band from 1.99 m, the window foot 2.06 m,
  the skirt's foot 0.39 m. Above the band (the door in ...-01.jpg at 255 px/m, the same band as
  ruler): the band top 3.21 m, the yellow eave to 3.72 m, the windows 2.05 - 3.02 m, the door's
  window 2.03 - 2.97 m, the door 0.55 - 3.22 m.
- **Along the side** (the three-quarter view ...-01.jpg): a 1-D projective fit through the body
  ends (295 and 1223 px) and the near bogie's stencilled centre (593 px) puts the far bogie at
  1177 px (seen about 1170 px) and gives: door 0.7 - 1.7 m, blank wall to 3.85 m, a narrow window
  3.85 - 4.6 m, the "2", nine big windows 1.38 - 1.45 m wide at a 1.91 - 1.95 m pitch from 5.1 m
  (drawn 1.40 m at 1.92 m, a window to each pair of seat rows), a narrow window 22.35 - 23.1 m,
  the destination display 23.3 - 23.9 m in the lower yellow, the door at the B end. The grille
  12.8 - 14.0 m, the wordmark 18.25 - 20.0 m, the number around 10.4 m.
- **The end** (head-on ...-02.jpg): anthracite, the side's yellow showing at the rounded
  corners, the yellow double end door with two tall windows, the UIC rubber gangway, round lamps
  at 1.95 m, 1.07 m off the centre.
- **Overlay**: the photographed side rectified to true scale (a homography over the side plane
  through the window band's foot and head at 0.59 m and 23.65 m along the car) with the
  orthographic model laid over it: the band (1.99 - 3.21 m), the window heads (3.02 m), the eave
  (3.72 m), the windows' and the display's positions agree within about 0.15 m (the
  `sheet-overlay.png` of the review).
- **Wordmark** (...-09.jpg at 480 px/m on the lower band): "|| REGIO" red and "JET" navy, cap
  height 0.22 m, foot at 1.56 m, about 1.7 m long.

## The build

The coach is a `LiveryCoachSpec` drawn by `buildLiveryCoach` (liveryCoach.ts) - side boxes in
native pixels on a 4.2 m canvas, written in metres through `M(...)` - plus three extras in its
own module: the two grooves along the yellow eave (decals), the light grey roof panel behind each
end's dark hood (a thin shell 4 mm a metre over the roof), the anthracite valance under each
corner beyond the doors (0.6 - 0.915 m), the seam between the end door's leaves and the wordmark
(letters.ts, the 162's style). The bogie is the coach's own, through the livery spec's optional
`bogie` (liveryCoach.ts; omitted, the kit's coil-spring bogie as before - the other livery
coaches hash identical): the Astra air-sprung bogie at the stencilled 2.56 m wheelbase on 920 mm
wheels, its side frame's arms rising from the axle boxes to 0.84 m and dipping to the transom,
the air spring's bellows up to the body, coil springs over the axle boxes, the yaw and vertical
dampers, the brake discs. Paint bands bottom up: anthracite 0.90 - 0.95 m, yellow `#f0b21c` (the RegioJet UIC-Z
coaches' yellow, between the 162's `#e9a81e` and the Vectron's `#f2b318`) to 1.99 m, anthracite
to 3.21 m, yellow to 3.72 m, the dark roof. The doors are grey over the band and at the foot,
yellow across the lower band; the corner beyond each door is anthracite under 1.45 m. The skirt
runs 5.5 - 20.9 m between the bogies. The right side (+Z) is the photographed one, the A end
(x = 0) at the reader's left; the left side follows the sister coach at Brno-Zidenice (door, a
narrow window right after it, the "2", the big windows); its far end, not on the photograph, is
drawn as the photographed side's A end turned round (a blank toilet wall), then a narrow window
and the display. 7,304 triangles, the distant model 98.

## What still differs

- The left side's far end (the blank wall) is an assumption: no photograph shows it.
- Width and height are not published; drawn at 2.88 m and 4.03 m.
- The bogie's frame is a few flat-sided arms where the cast frame is curved and hollowed.
- The end door's windows are rectangles where the real ones are tall ovals, and the kit draws
  the tail lamps red where the unlit lamps are clear.
- The service pictograms, the "STUDENT AGENCY" line, the small stencils and the roof's antennas
  are left out.
