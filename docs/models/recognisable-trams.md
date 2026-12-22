# Recognisable trams

**Covers** - what each confirmed tram shows that its neighbours do not: the features of its front, sides and tail taken from its photographs, the measurements behind them, and what is simplified.
**Code** - `generator/worldTramKit.ts` (`faces`), `test/tramFace.test.ts`, `generator/busFace.ts` (`drawFaceOn`), `test/face-*.test.ts`, each design's own module (named in its section)
**See also** - [world-trams.md](world-trams.md) (the kit), [trams.md](trams.md) (the vlakosimdb trams), [bus-faces.md](bus-faces.md) (the face surface), [../site/model-history.md](../site/model-history.md)

One section a model, by id: at least three features of the front, two of the side, two of the tail,
the measurements they rest on and the known differences from the photographs.

## alstom-citadis

Not redrawn yet.

## blackpool-balloon

Not redrawn yet.

## hong-kong-tram

Not redrawn yet.

## kvag-gt4

Not redrawn yet.

## pcc-streamliner

Not redrawn yet.

## sf-cable-car

Not redrawn yet.

## siemens-combino

Not redrawn yet.

## siemens-ulf

Not redrawn yet.

## skoda-15t

Not redrawn yet.

## strasbourg-eurotram

Not redrawn yet.

## tatra-k2

Not redrawn yet.

## tatra-kt4

Not redrawn yet.

## tatra-kt8

`KT8_END`, `tatraKt8` in `generator/trams.ts` on `generator/tatraAngularFace.ts` (`AngularEnd`), `test/face-t6-kt8.test.ts`; both ends alike.

- **Front and tail**: the flat windscreen (1.66 to 2.87 m) leaning 0.30 m back from a crease at 1.42 m, corner posts and raked cab side windows; the lit route box on the roof at the viewer's left; round lamps in the red with the number between; the bumper in two halves with reflectors, open at the coupler hook; an amber, clear and red column behind each corner.
- **Side**: three sections, five folding doors a side with two stacked lights a leaf (three or four leaves), eight windows with top lights, black ribbed bellows.
- **Roof**: two diamond pantographs (one raised), smooth covers on the outer sections, a ribbed one on the middle section.
- **Liveries**: `redWhite` Ostrava's cream and red 1512 of 1992, `modern` Prague's grey window band (9009), `red` after its drawing only.
- **Measured** on 9048, 9009, 9003, 9090 and 1512.
- **Differs**: opaque dark glass, no advertising or crests, the door lights' corners are square.

## tatra-t3

`generator/tatraT3Face.ts` (`T3End`), `test/face-tatra-t3.test.ts`; body, variants, liveries: [trams.md](trams.md).

- **Front**: one bowed windscreen running round both corners, 1.69 to 2.66 m, leaning back into the roof dome; the blue route plate (0.52 x 0.28 m) on the dome, or the 1.36 m LED display of the T3M.04 and T3R.PV; round lamps 1.2 m apart in the belt, the number between them; the bumper strip (0.70 to 0.86 m) round to the doors; the apron open for the coupler; amber over clear indicators behind the corners.
- **Side**: the wide windows with sliding upper lights, four-leaf folding doors with two lights a leaf; Prague's belt steps up from the face (1.49 m) to the side (1.61 m) behind the windscreen, and its cream runs onto both ends of the grey roof.
- **Tail**: as round as the front, its large window as bowed; oval amber-red-amber lamps (first cars) or low red blocks and upright clusters (later cars), two reflectors in the apron.
- **Measured** on 7145 (151 px/m), 67 head-on (226 px/m), 8029 (170 px/m) and 20's rear (234 px/m); the plan on the type drawing.
- **Differs**: opaque dark glass; no advertising, crests or side ventilation grilles; one plain drawbar for the folding coupler. The Vario LF's ends follow the Liberec type drawing (Ostrava's, Olomouc's and Brno's cars have another front); the prototype's rest on its vlakosimdb drawing alone.

## tatra-t6

`T6_END`, `tatraT6` in `generator/trams.ts` on `generator/tatraAngularFace.ts` (`AngularEnd`), `test/face-t6-kt8.test.ts`; Prague's 8745.

- **Front**: one large flat windscreen (1.67 to 2.90 m) leaning 0.30 m back from a crease at 1.43 m, sharp corner posts and big raked cab side windows with a round upper corner; the LED display behind its head, one wiper; round lamps 1.14 m apart in the red, the gold number between them, a white line with the maker's mark; one straight bumper with the drum and the square coupler box before it.
- **Side**: two-leaf plug doors in dark grey with a tall rounded light a leaf, on the right side only; six wide windows with top lights on the left; a dark window band under a white cornice; the belt line steps up behind the cab.
- **Tail**: the same raked window without display or wiper, oblong lamps, two reflectors on the bumper.
- **Roof**: the dark flared vent over the cab, the single-arm pantograph, the long ribbed cover.
- **Measured** on 8601, 8652, 8745 (front), 8607 and 8737 (left side), 8626 (rear).
- **Differs**: opaque dark glass, no advertising or crests; the folding coupler is a box and a drum; the rear grab rail behind the glass is left out.

## zurich-cobra

Not redrawn yet.
