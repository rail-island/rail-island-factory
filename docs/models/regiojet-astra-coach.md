# RegioJet Astra coach

**Covers** - the design `proc-vehicle-regiojet-astra-coach`: RegioJet's open second class coach Bmpz 61 81 20-90 built by Astra Vagoane Calatori (Arad), its sources, figures, photo measurements, layout, paint, the build, its tests and what still differs.
**Code** - `generator/regiojetAstraCoach.ts`, `generator/czModern.ts`, `test/regiojetAstraCoach.test.ts`, `test/face-regiojet-astra-coach.test.ts`, `assets/regiojet-astra-coach/`
**See also** - [czsk-coaches.md](czsk-coaches.md) (the livery coach builder, RegioJet's ex-OBB UIC-Z coaches), [csd-coaches.md](csd-coaches.md) (the `Coach` kit), [loco-liveries.md](loco-liveries.md) (the RegioJet 162 and its yellow), [the detailed-vehicle skill](../../.agents/skills/detailed-vehicle/SKILL.md)

## The prototype

RegioJet ordered new coaches from Astra Vagoane Calatori in Arad, Romania; the first, Bmpz 61 81
20-90 001, left the works in August 2014 for tests at Faurei, and deliveries ran to 2019
(cs.wikipedia RegioJet; Railvolution). They are registered in Austria (A-RJ). All of them are one
type: a 26.4 m air-conditioned open saloon of 80 second class seats in pairs, each seat with a
screen, at 200 km/h (some 160 km/h). RegioJet sells them as Standard or Relax. Astra built no first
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
| width, height | 2.82 m, 4.15 m | not published; measured (below) |
| running number | 61 81 20-90 013-8 | legible on ...-06.jpg; check digit tested |

## Measurements

The cameras of three photographs (three-quarter ...-01, head-on ...-02, bogie ...-04) were solved
together over the stencilled 19.00 m and 2.56 m, to about a pixel; every height and position is
read through them and stands in the head comment and the constants of
`generator/regiojetAstraCoach.ts`. **Both long sides are one drawing, the second turned by 180
degrees**: the photographs of coach 001 at Faurei (Railvolution, not stored) show the opposite
corner with the same blank wall, display, brake panel and grille.

## The build

The coach has its own builder on the `Coach` kit (csdCoachParts.ts): a straight body between two
rounded end shells (`endShell`), one end and one side drawn and repeated with `turned`, the plug
doors sliding toward the middle along their guide rails, flush panes without frames and the
air-sprung bogie. The distant model still reads a `LiveryCoachSpec` (`liveryCoachLod`). About
15,800 triangles, the distant model 100.

## What still differs

- The second side is inferred from one photographed corner; its lettering is the first side's.
- The roof's crown stays level to 0.42 m from the end; the real hood falls a few centimetres sooner.
- The roof's aerials and vents are placed from the side view only; no photograph shows the roof's top.
- The seat numbers, the bogie's inscriptions and most small stencils are left out.
