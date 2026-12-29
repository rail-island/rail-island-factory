# JNR OHaFu 33

**Covers** - `proc-vehicle-jnr-ohafu33`, the coach with a guard's compartment of Japan's OHa 35 series: what makes it recognisable, measures, liveries, what differs from the real cars and the tests.
**Code** - `generator/jnrOhafu33.ts` (layout, liveries, distant model, `OHAFU33_DESIGNS`), `generator/jnrOhafu33Body.ts` (body, doors, ends, roof, underframe, bogie, marks), `test/jnrOhafu33.test.ts`, `assets/jnr-ohafu33/`
**See also** - [world-coaches.md](world-coaches.md) (the coach kit), [tra-blue-coach.md](tra-blue-coach.md) (shares its drawing helpers), [jnr-locos.md](jnr-locos.md) (the engines that pulled it), [doors.md](doors.md), [the source notes](../../assets/jnr-ohafu33/SOURCES.md)

## The prototype

606 coaches: 346 from 1939 to 1943 with round roof ends, drawn here, and the rest in 1947 and 1948 with flat ends. Eighty seats in ten
bays, a toilet and washroom at one end and the guard's compartment at the other. The toilet's end is +X.

## What makes it recognisable

- **Side**: ten square windows a metre wide between two riveted strips, a narrow frosted window at each end of the row.
- **Ends of the side**: the body draws in beside the doors, so each hinged door stands back under a cornice that runs on at full width.
- **Roof**: a deep canvas arch that rolls down over the end walls, eight low dark Garland ventilators on the ridge.
- **End wall**: a tall gangway frame, light-rimmed on the brown car, a round red tail lamp each side, a rain pipe down each corner, a ladder.
- **Below**: the TR23 bogie, an I-beam between two pedestals with a tie bar along their feet, long air reservoirs, a battery box with doors.

## Measures

Lengths, heights and the bogie are published. Along the side the measures come from a camera fitted to the photograph of
OHaFu 33 48 (the worst point 11 px off, 2 px on average); heights read through it came out about 5 % low against the published body and
were scaled to it.

| measure | value |
|---|---|
| over the couplers; body; bogie centres; wheelbase | 20.0; 19.5; 14.0; 2.45 m |
| body, neck beside the doors | 2.805, 2.67 m wide |
| eaves, crown, ventilators' top | 3.14, 3.885, 4.04 m |
| windows' sill and head, pitch | 1.95 - 2.695, 1.48 m |

## Liveries

- `brown` (default): Grape Brown No. 2 with a canvas-coloured roof, as OHaFu 33 48.
- `blue`: Blue No. 15 with a grey roof, numbered 33 364 after a car photographed in blue.

## Deviations

- 33 364 is a post-war car with a flat roof end and other doors; in blue the pre-war body carries its number.
- Both sides are drawn alike: no photograph shows each side of one car. The far side's underframe is estimated.
- The weight, 32 t, is the middle of the published range of rebuilt cars.
- The game's standard gauge in place of 1,067 mm. Windows are shut; the depot marks are blocks of paint.

## Tests

`test/jnrOhafu33.test.ts`: published size, windows and ventilators, the necks, doors, end walls, wheels on the rail, budget, overlaps, distant model.
