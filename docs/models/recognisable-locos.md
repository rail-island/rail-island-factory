# Recognisable locomotives

**Covers** - what makes each redrawn Swiss and British locomotive recognisable: the features of its front, sides, rear and roof taken from its photographs, the measurements behind them, and what is simplified.
**Code** - `generator/chLocos.ts`, `generator/ukLocos.ts`, `test/face-*.test.ts`, each design's own module (named in its section)
**See also** - [recognisable-trains.md](recognisable-trains.md) (the other rail vehicles and the form of a section), [switzerland-trains.md](switzerland-trains.md), [uk-trains.md](uk-trains.md)

One section a model, by id, at most about 25 lines each.

## sbb-re420

Not redrawn yet.

## sbb-re620

Not redrawn yet.

## sbb-ae66

Not redrawn yet.

## sbb-ce68

Not redrawn yet.

## sbb-ae814

Not redrawn yet.

## rhb-ge443

Not redrawn yet.

## rhb-ge66

Not redrawn yet.

## br-class-37

Drawn by `brClass37.ts` (paint, LOD), `brClass37Body.ts`, `brClass37Nose.ts` and `brClass37Under.ts`,
measured on ten photographs (`assets/br-class-37/SOURCES.md`). Each livery is one photographed locomotive
with the nose of its time (`NoseForm`):

- **Nose.** 1.8 m long: a nearly flat face with soft corners, arched on top, its crown rising to the
  windscreen; two louvred panels on each flank, a jumper socket in each corner.
- **`green`, D6712.** Split headcode boxes standing at the nose's corners (3 and 45), the gangway doors
  between them, round ventilators, the small yellow panel, a cowl round the buffer beam, red buffer
  shanks, grey roof (the pale nose top in the photograph is sky glare on green paint), the 1956 roundel.
- **`brBlue`, 37 263.** One centre panel with two marker lamps and no doors, a full yellow end, horns on
  the cab roof, a yellow snowplough, the double arrow.
- **`railfreight`, 37 019.** The boxes taken off: the doors and two round lamps on a flush yellow end,
  charcoal round the cab, two greys, the Railfreight Distribution emblem beside the radiator, tall louvres
  on the radiator end's nose.
- **Cab.** Three panes raked under a round brow and swept back, in a broad surround; a quarter light and
  a drop window; the door in a deep dark recess with a pale step.
- **Sides.** The radiator window with its leaning brace behind the -X cab, a pair of louvres with a third
  below, a tall one beside the +X door, the row of louvres in the cantrail (six right, five left).
- **Roof and running gear.** The radiator fan in its hatch, ribbed hatches; Co bogies with coils on a low
  equaliser beam, two tank groups with a gap.

`test/face-br-class-37.test.ts` checks these.

## br-class-47

Not redrawn yet.

## br-class-55

Not redrawn yet.

## br-class-66

Not redrawn yet.

## br-class-86

Not redrawn yet.
