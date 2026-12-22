# Recognisable trams

**Covers** - what each confirmed tram shows that its neighbours do not: the features of its front, sides and tail taken from its photographs, the measurements behind them, and what is simplified.
**Code** - `generator/worldTramKit.ts` (`faces`), `test/tramFace.test.ts`, `generator/busFace.ts` (`drawFaceOn`), `test/face-*.test.ts`, each design's own module (named in its section)
**See also** - [world-trams.md](world-trams.md) (the kit), [trams.md](trams.md) (the vlakosimdb trams), [bus-faces.md](bus-faces.md) (the face surface), [../site/model-history.md](../site/model-history.md)

One section a model, by id: at least three features of the front, two of the side, two of the tail,
the measurements they rest on and the known differences from the photographs.

## alstom-citadis

The Citadis 402 as built for **Bordeaux** (`generator/tramCitadisBordeaux.ts`), measured on a true side view (81 px/m) and a
head-on photograph (268 px/m). Front and tail are the same (two cabs): one bowed windscreen from a smile-shaped dark
bumper (foot 0.63 m) up into the roof, 2.6 m back at the crown; a single head lamp in a round boss at 0.86 m; slate
pillars whose edges stand 0.9 m behind the tip; red and amber lamps low in the corners. Side: a leaf-shaped cab window,
the slate arch rising round it from the chin to the roof, silver below 1.1 m, black round the glass, the slate cove above;
seven sections of 7.55, 5.9, 4.4, 5.9, 4.4, 5.9 and 7.55 m; doors 1 + 2 + 1 + 2 + 1. **Dublin** and **Dubai** wear their
colours on this nose, with the lettering painted out: their own cars have other noses. Simplified: no dark crest over the
first door, no slate sill behind the nose, no route map lettering on the sides.

## blackpool-balloon

Not redrawn yet.

## hong-kong-tram

Not redrawn yet.

## kvag-gt4

Not redrawn yet.

## pcc-streamliner

`generator/pccStreamliner.ts`; a postwar all-electric car of Pittsburgh's 1700 series, as 1711 in red and cream.
- **Front**: the split screen leaning back under a hood that carries the route sign; the red of the sides
  ending in a half ellipse on the cream dash; one head lamp on a chrome triangle; the two-rib anticlimber
  (0.385-0.62 m over the rail) and the slatted lifeguard.
- **Side**: a small standee window over each side window (0.7 m pitch) in the red band, doors at the front and
  the middle, a driver's quarter light on the blind side only, the long shroud on the roof.
- **Tail**: two windows, the cream band and the roof's edge sweeping down round it, quarter windows ending in
  an arc, high and low lamps, the trolley rope's catcher.
- **Differs**: the front door stands about 0.6 m further back than the real one, behind the face's join. The blind
  side's window count is read off Toronto 4500; the interurban cars' roof lamp is left out. Toronto and
  Philadelphia are colours on this body.

## sf-cable-car

Not redrawn yet.

## siemens-combino

Not redrawn yet.

## siemens-ulf

Not redrawn yet.

## skoda-15t

The **Prague** car (`generator/tramSkoda15t.ts`), 156 px/m on the front of 9203. Front: a tall, nearly upright bowed
windscreen (0.45 m of rake over 2.3 m) wrapped round the corners in a thin red frame, the display inside its head and
the red dashboard cover behind the glass; a black sill with spaced figures; the silver band (0.74-1.17 m) with slanted
lamp units; the red bumper with its black slot; hanging mirrors. Side: one black glass ribbon under a white line and a
dark coved roof, red bogie covers turning with the bogies, red-framed doors on the right only. Tail: the front's shape
in a black frame, red lamps, no display, no mirrors. Three sections (10.8, 9.0, 10.8 m), a bogie under each end and a
Jacobs bogie under each joint. **Riga** is the photographed blue, white and black; its number and route are painted out,
and its own rounder lamp units and curved white band are not drawn. Simplified: no emblems on the sides.

## strasbourg-eurotram

Not redrawn yet.

## tatra-k2

`generator/tatraK2.ts`; Brno's 1123 (K2YU): `classic` as preserved, `modern` its later red, white and grey.
- **Front**: one wide bowed screen (1.68-2.6 m) wrapping round the corners, two thin inclined posts; a gutter over
  it, the line number's box standing on the hood; round lamps at +-0.68 m; the bumper rail round the corners over
  a skirt open in the middle round the coupler.
- **Side**: four folding doors, each leaf with a tall lower and upper rounded pane; one door directly behind each
  end; between them three windows and one, mirrored about the joint. Six windows a section on the blind side.
- **Tail**: the front's shape and glass without head lamps, a lamp box on each corner, a low row of three lamps,
  round reflectors on the skirts.
- **Differs**: the ribs of 1123's side panels are left out; the rear section's blind side has six equal bays, where the
  photographs show five and a longer corner pane; the roof covers behind the pantograph are inferred.

## tatra-kt4

Not redrawn yet.

## tatra-kt8

Not redrawn yet.

## tatra-t3

`generator/tatraT3Face.ts` (`T3End`), `test/face-tatra-t3.test.ts`; body, variants, liveries: [trams.md](trams.md).

- **Front**: one bowed windscreen running round both corners, 1.69 to 2.66 m, leaning back into the roof dome; the blue route plate (0.52 x 0.28 m) on the dome, or the 1.36 m LED display of the T3M.04 and T3R.PV; round lamps 1.2 m apart in the belt, the number between them; the bumper strip (0.70 to 0.86 m) round to the doors; the apron open for the coupler; amber over clear indicators behind the corners.
- **Side**: the wide windows with sliding upper lights, four-leaf folding doors with two lights a leaf; Prague's belt steps up from the face (1.49 m) to the side (1.61 m) behind the windscreen, and its cream runs onto both ends of the grey roof.
- **Tail**: as round as the front, its large window as bowed; oval amber-red-amber lamps (first cars) or low red blocks and upright clusters (later cars), two reflectors in the apron.
- **Measured** on 7145 (151 px/m), 67 head-on (226 px/m), 8029 (170 px/m) and 20's rear (234 px/m); the plan on the type drawing.
- **Differs**: opaque dark glass; no advertising, crests or side ventilation grilles; one plain drawbar for the folding coupler. The Vario LF's ends follow the Liberec type drawing (Ostrava's, Olomouc's and Brno's cars have another front); the prototype's rest on its vlakosimdb drawing alone.

## tatra-t6

Not redrawn yet.

## zurich-cobra

Not redrawn yet.
