# FS Treno Azzurro

**Covers** - `proc-vehicle-fs-treno-azzurro`, the Italian railways' blue express of 1957 - 1971: its articulated electric locomotive E.646, its first and second class coaches, what was measured and what differs from the real train.
**Code** - `generator/fsTrenoAzzurro.ts` (units, locomotive paints, distant models, game figures, `FS_TRENO_AZZURRO_DESIGNS`), `generator/fsE646.ts` (half a locomotive), `generator/fsTipo1959.ts` (the coaches), `test/face-fs-treno-azzurro.test.ts`, `assets/fs-treno-azzurro/`
**See also** - [fs-e656.md](fs-e656.md) (whose bogies and pantographs the E.646 shares), [recognisable-trains.md](recognisable-trains.md), [vehicle-rig.md](vehicle-rig.md)

The Treno Azzurro ran Milan - Rome - Naples. Its coaches were blue and celeste from 1957 to 1967, and the second-series E.646.035 and
037 were painted to match in 1962.

## Units

| `unit` | vehicle | drawn as |
|---|---|---|
| `locomotive` (default) | E.646, Bo-Bo-Bo in two halves | E.646.085, restored in these colours |
| `coach` | second class, Tipo 1959 | Bz 45724 |
| `firstClass` | first class, Tipo 1959 | Az 23694: wider windows, a yellow line under the roof |

There is no `train` value: the real vehicles coupled with buffers, so the player couples them.

## What makes them recognisable

- **Face**: nearly as wide as the body and leaning back; the blue of the screens sweeps down to a point behind the oval FS emblem; two lines run
  through the lamps' pale discs; a red beam stands ahead of it, a loop rail at each of its corners.
- **Sides**: a row of dark finned grilles in the blue band; the door on each driver's right, two cab windows on the other side; hatches in the celeste.
- **Roof**: tall hoods over the resistors on both halves, sloped ends toward the cabs, a loose cover sheet; pantographs out over the cabs, the rear one raised.
- **Coach**: the silver roof runs on full width over narrower entrances, its edge drawn down there; eleven windows with a sash bar, the outer ones narrow.

## Measurements

Lengths and heights come from the two dimensioned works drawings listed in `assets/fs-treno-azzurro/SOURCES.md`. The grilles, plates,
hatches and paint edges were read from a square-on photograph of 085, its scale corrected against the drawing's windows, and from the
three-quarter photograph of 085: blue to 1.77 m, lines to 1.85 and at 1.985 - 2.06, celeste to 2.83, roof from 3.42.

## What differs

- 035 and 037 had windows and louvres where 085 has grilles, which were added later; 085 never carried these colours in service.
- The bogies are the E.656's: the real outer axles stand 2.85 m apart as drawn, the middle ones 2.95 m, not 2.85.
- The tail lamps' place, the cases between the bogies and the plough's outline are estimates.
- The coach bogie is the coach kit's, in brown; the real one's side frame differs.
- The first class follows the second class's drawing, with windows widened after a photographed model.
