# Recent Czech trains

**Covers** - the eighteen recent Czech railway designs (1993 on) built from photographs in one pass, the CD Cargo 753.7 built with them and folded into the CD 750 as a livery value, and the two Vectron freight liveries added with them: what each is, where its document is, the registry and the shared tables they fill, and the corrections the sources made to the planned list.
**Code** - `generator/czModern.ts` (`CZ_MODERN`), one module per design (listed below), `generator/vectron.ts` (the liveries), `test/worldTrainsSuite.ts`, `test/catalogCache.ts` (`KIT_FAMILY_MODULES`)
**See also** - [austria-trains.md](austria-trains.md) (the same process for Austria), [cz-electrics.md](cz-electrics.md), [czech-dmus.md](czech-dmus.md), [czech-emus.md](czech-emus.md), [vectron.md](vectron.md)

Every design is filed under Czechia (`generator/factTable.ts`) and started as a draft
(docs/site/workshop.md); all were confirmed into the catalog in 2026-12. Each was built from Commons photographs in `assets/<name>/`
(three or more where the class has them; the documents say where fewer exist), measured in px/m
against published figures, and checked against them in at least three render-and-compare
rounds (the detailed-vehicle skill). `generator/czModern.ts` is their registry; it also
re-exports each design's build and distant-model functions, which the game bundle imports
from the registry module (test/designSourceExports.test.ts).

## The designs

| Design | Module | Document |
|---|---|---|
| `proc-vehicle-cd-380` CD 380 (Skoda 109E, also ZSSK 381) | `cd380.ts` | [cd-380.md](cd-380.md) |
| `proc-vehicle-cd-640` CD RegioPanter / InterPanter (Skoda 7Ev, 10Ev): one design, the class 640, 650 or 660 its `variant` | `skoda7ev.ts` | [skoda-7ev.md](skoda-7ev.md) |
| `proc-vehicle-cd-comfortjet` CD ComfortJet (Siemens Viaggio Comfort) | `cdComfortJet.ts` | [cd-comfortjet.md](cd-comfortjet.md) |
| `proc-vehicle-leo-express-480` LEO Express 480 (Stadler FLIRT) | `leoExpress480.ts` | [leo-express-480.md](leo-express-480.md) |
| `proc-vehicle-cd-814` CD 814 / 914 / 014 Regionova | `cd814.ts` | [cd-814.md](cd-814.md) |
| `proc-vehicle-cd-844` CD 844 RegioShark (PESA) | `cd844.ts` | [cd-844.md](cd-844.md) |
| `proc-vehicle-cd-847` CD 847 RegioFox (PESA Link) | `cd847.ts` | [cd-847.md](cd-847.md) |
| `proc-vehicle-cd-841` CD 840 / 841 Regio-Spider (Stadler RS1) | `cd841.ts` | [cd-841.md](cd-841.md) |
| `proc-vehicle-cd-842` CD 842 | `cd842.ts` | [cd-842.md](cd-842.md) |
| `proc-vehicle-cd-cargo-744` CD Cargo 744.1 EffiShunter | `cdCargo744.ts` | [cd-cargo-744.md](cd-cargo-744.md) |
| CD Cargo 753.7: the value `cdCargo7537` of `proc-vehicle-cd-750`'s `livery`, not a design of its own | `cdCargo7537.ts` | [diesel-locos.md](diesel-locos.md) |
| `proc-vehicle-regiojet-astra-coach` RegioJet Astra coach | `regiojetAstraCoach.ts` | [regiojet-astra-coach.md](regiojet-astra-coach.md) |
| `proc-vehicle-prague-metro-m1` Prague Metro M1 | `pragueMetroM1.ts` | [prague-metro-m1.md](prague-metro-m1.md) |
| `proc-vehicle-prague-metro-81-71m` Prague Metro 81-71M | `pragueMetro8171m.ts` | [prague-metro-81-71m.md](prague-metro-81-71m.md) |
| `proc-vehicle-metrans-sggmrss` Metrans Sggmrss 90' | `metransSggmrss.ts` | [metrans-sggmrss.md](metrans-sggmrss.md) |
| `proc-vehicle-cd-cargo-habbillns` CD Cargo Habbillns | `cdCargoHabbillns.ts` | [cd-cargo-habbillns.md](cd-cargo-habbillns.md) |

The Vectron (`proc-vehicle-vectron`, not in this registry) gained the liveries `cdCargo383` and
`metrans383` with four pantographs ([vectron.md](vectron.md)).

## What the sources corrected

The planned list was checked against the sources; the designs follow the sources:

- **Metrans' Vectrons are class 383** (383 401-440); Metrans' class 386 is the TRAXX. The livery
  value is `metrans383`.
- **The CD 753.7 kept its cabs**: CZ Loko rebuilt the roof, cooling and engine; the "spectacles"
  windscreen stays. It is therefore a `livery` value of the CD 750 (`cdCargo7537`), not a model of its own.
- **The CD 847 is a two-car unit** (RegioFox, from 2022), not a single railcar.
- **The CD 842**: 37 cars, two prototypes of 1988 and the series of 1993-94.
- **The CD 840 / 841** were delivered 2011-2013; the second-hand ex-HzL units run as 841.2 (a livery).
- **The Regionova Trio** is 814 + 014 + 814, not 814 + 014 + 914.
- **The LEO Express 480** has the long-distance FLIRT crash front, not the FLIRT 3 face.
- **The 744.1 EffiShunter** has 895 kW (the "1000" is the product name).
- **Astra built one RegioJet coach type** (the Bmpz 80-seater); RegioJet's first-class coaches are
  the ex-OBB cars of `proc-vehicle-uic-z-coach`.
- **The open wagon is the Eanos**, a `type` of the Eas (`proc-vehicle-eas-open-wagon`, `type: eanos`,
  drawn in `cdCargoEanos.ts`; [wagons.md](wagons.md) "The Eanos"), not a model of its own.

## Shared changes

- `generator/strokeFont.ts` gained the glyphs `b`, `d`, `x`, `é` and `á` (additive: no other design
  changes). The ComfortJet and the Habbillns use the RegioPanter's `d`.
- `generator/shinkansen.ts` gained `ShinkansenSeries.middleCarAt` (per-slot fields for intermediate
  cars, the LEO 480), `generator/liveryCoach.ts` an optional `bogie` (the Astra coach), and
  `t478Brejlovec.ts` (moved out of `cd750.ts`) / `deBr650.ts` give their geometry to the 753.7 and the 840 / 841; every other design
  is byte-identical.
- `test/worldTrainsSuite.ts` files the prefixes `cd`, `prague`, `leo`, `regiojet` and `metrans`
  under Czechia and checks each design's length.
