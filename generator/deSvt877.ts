// The DRG SVT 877 "Fliegender Hamburger" (1933, later DB VT 04 000), drawn on the series kit
// (shinkansen.ts) with its own nose (deSvt877Nose.ts): two cars on three bogies (2'Bo'2', the traction
// motors in the Jacobs bogie under the joint, an engine bogie under each cab), the silver skirts down
// over the bogies, eight or six windows a car with broad cream panels between them, and the violet and
// cream DRG paint. Matched to the photographs in assets/drg-svt877/ (SOURCES.md) and the published
// figures. See docs/models/germany-trains.md.
//
// Heights over the rail; D behind the coupling plane, d behind the body's front end (the nose's join).

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import type { SeriesLayout, ShinkansenLivery, ShinkansenSeries } from "./shinkansen.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import { sideDecal, sideLettering, sidePanel, type SliceBody } from "./sliceBody.ts";
import { bogieGeometry, type BogieSpec } from "./dieselParts.ts";
import { edgeAt } from "./seriesCab.ts";
import { block, side } from "./vehicleParts.ts";
import { A, C, DB_FACE, DRG_FACE, JOIN, LEAN, ROOF, S, SKIRT, TUCK, W, WA, Y } from "./deSvt877Nose.ts";

/** The windows' foot and head (the panes fill the cream band's height, 2.13 - 2.925 m), the brow's foot along the cars. */
const PANE: readonly [number, number] = [2.136, 2.925];
const HEAD = 2.925;
const WHEELBASE = 3.5;
const WHEEL_R = 0.45;
/** The kit's skirt cut reaches this far to either side of a bogie's centre. */
const REACH = WHEELBASE / 2 + WHEEL_R + 0.25;

/** D to body d. */
const b = (D: number) => D - JOIN;
/** A single door over D0..D1, sliding toward the rear. */
const door = (D0: number, D1: number): readonly [number, number, number] => [b(D0), b(D1), 1];
/** Windows `w` wide centred on each D. */
const panes = (w: number, at: readonly number[]): Array<readonly [number, number]> => at.map((D) => [b(D - w / 2), b(D + w / 2)] as const);

/**
 * Car a, the leading one (its front half is preserved in Nuremberg: photo 03; the far car of the Brockhaus side
 * view): the luggage room behind the cab with its double door, the saloon's door, six windows, a blank panel
 * where the lavatories stand, and the door by the joint.
 */
const LEAD: SeriesLayout = {
  doors: [door(6.82, 7.56), door(19.72, 20.46)],
  windows: panes(0.74, [8.55, 9.98, 11.78, 13.55, 15.35, 17.13]),
};
/** Car b (the near car of the Brockhaus view, one-metre panels between 0.76 m windows): the door behind the cab, eight windows, no luggage room. */
const TRAIL: SeriesLayout = {
  doors: [door(4.0, 4.77)],
  windows: panes(0.76, [5.9, 7.69, 9.48, 11.27, 13.06, 14.8, 16.56, 18.95]),
};
/** The cab's side window, right behind the crease, and car a's luggage door panes. */
const CAB_WINDOW = [b(2.445), b(3.08), PANE[0], PANE[1]] as const;
const LUGGAGE: ReadonlyArray<readonly [number, number, number, number]> = [[b(4.78), b(5.1), PANE[0], PANE[1]], [b(5.3), b(5.63), PANE[0], PANE[1]]];
/** The luggage door's edges and its middle joint, D. */
const LUGGAGE_SEAMS = [4.64, 5.2, 5.8] as const;

/**
 * The silver skirts over the bogies: the kit cuts the body's skirt up to its top there; a panel on each side
 * closes it again down to the skirt's own underside, drawing in like the skirt of the cars, open below.
 */
function skirts(m: MeshBuilder, X: (d: number) => number, spans: ReadonlyArray<readonly [number, number]>, L: number): void {
  const t = 0.03, p = 0.002;
  const z = (y: number) => WA - (A - y) * TUCK + p;
  for (const [a, e] of spans) {
    const at = new Set<number>([a, e]);
    for (const [D] of SKIRT) if (b(D) > a && b(D) < e) at.add(b(D));
    const ds = [...at].sort((q, r) => q - r);
    const foot = (d: number) => edgeAt(SKIRT, d + JOIN);
    for (const sd of [1, -1]) {
      const P = (d: number, y: number, inset: number): Vec3 => [X(d), y, sd * (z(y) - inset)];
      for (let i = 0; i + 1 < ds.length; i++) {
        const [d0, d1] = [ds[i]!, ds[i + 1]!], [y0, y1] = [foot(d0), foot(d1)];
        m.facets("skirtG", [P(d0, A, 0), P(d1, A, 0), P(d1, y1, 0), P(d0, A, 0), P(d1, y1, 0), P(d0, y0, 0)], [0, 0, sd]);
        m.facets("skirtG", [P(d0, A, t), P(d1, A, t), P(d1, y1, t), P(d0, A, t), P(d1, y1, t), P(d0, y0, t)], [0, 0, -sd]);
        m.facets("skirtG", [P(d0, y0, 0), P(d1, y1, 0), P(d1, y1, t), P(d0, y0, 0), P(d1, y1, t), P(d0, y0, t)], [0, -1, 0]);
      }
      // closed where it ends with the body at the joint
      if (e >= L - 1e-6) m.facets("skirtG", [P(e, A, 0), P(e, foot(e), 0), P(e, foot(e), t), P(e, A, 0), P(e, foot(e), t), P(e, A, t)], [Math.sign(X(1) - X(0)), 0, 0]);
    }
  }
}

/** An oval ring in plan round (x, z), counter-clockwise as `loft` wants it. */
const oval = (x: number, z: number, rx: number, rz: number, n = 10): Array<[number, number]> =>
  Array.from({ length: n }, (_, i): [number, number] => [x + rx * Math.cos((2 * Math.PI * i) / n), z - rz * Math.sin((2 * Math.PI * i) / n)]);

/** The rungs let into the side behind a door, the class number on it and the luggage door's joints. */
function sideDetails(m: MeshBuilder, body: SliceBody, X: (d: number) => number, lead: boolean, ink: string | undefined): void {
  const box = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y0], [d1, y1], [d0, y1]];
  const leaf = lead ? b(6.82) : b(4.0), w = lead ? 0.74 : 0.77;
  for (const sd of [1, -1]) m.scope(sd > 0 ? "right side" : "left side", () => {
    m.scope("rungs", () => {
      const tris: Pt[] = [];
      for (let y = 1.3; y < 2.85; y += 0.115) if (y < 2.02 || y > 2.16) tris.push(...box(leaf + w + 0.13, leaf + w + 0.2, y, y + 0.035));
      sideDecal(m, body, X, sd, "black", tris, 0.004);
    });
    if (lead) m.scope("luggage door", () => {
      for (const D of LUGGAGE_SEAMS) for (const [y0, y1] of [[1.2, 2.06], [2.14, 3.1]] as const) sidePanel(m, body, X, sd, "black", b(D) - 0.008, b(D) + 0.008, y0, y1, 0.004, 0.01);
      sidePanel(m, body, X, sd, "black", b(4.64), b(5.8), 1.185, 1.199, 0.004, 0.01);
    });
    if (ink) m.scope("lettering", () => {
      sideLettering(m, body, X, sd, "2", leaf + w / 2, 1.5, 0.24, ink, 0.022, 0.04);
      // spaced out over 4.4 m of the brow
      const text = "DEUTSCHE REICHSBAHN", dir = Math.sign(X(0) - X(1));
      for (let i = 0; i < text.length; i++) if (text[i] !== " ") sideLettering(m, body, X, sd, text[i]!, b(12.27) - dir * sd * (i - 9) * 0.24, 2.985, 0.12, ink, 0.004, 0.024);
      // the eagle's oval amidships
      const n = 12, o: Pt[] = [], cd = b(12.25), cy = 1.6;
      for (let i = 0; i < n; i++) {
        const [p, q] = [(2 * Math.PI * i) / n, (2 * Math.PI * (i + 1)) / n];
        o.push([cd, cy], [cd + 0.1 * Math.cos(p), cy + 0.15 * Math.sin(p)], [cd + 0.1 * Math.cos(q), cy + 0.15 * Math.sin(q)]);
      }
      sideDecal(m, body, X, sd, ink, o, 0.006);
    });
  });
}

/** The skirts, the exhaust stack on the dome, the vents by the joint and the side's details; `db` DB's roof. */
function fittings(db: boolean): NonNullable<ShinkansenSeries["fittings"]> {
  return (m, body, X, car) => {
    const L = car.length;
    m.scope("skirts", () => skirts(m, X, car.trucks.map((d) => [Math.max(0, d - REACH), Math.min(L, d + REACH)] as const).filter(([a, e]) => e > a + 0.05), L));
    m.scope("side details", () => sideDetails(m, body, X, !car.rearEndCar, db ? undefined : "gold"));
    m.scope("exhaust", () => {
      // the flat stack on the dome 1.5 m behind the coupling plane, 4.08 m over the rail (en.wikipedia)
      const x = X(b(1.51));
      if (db) m.loft("exhaust", oval(x, 0, 0.17, 0.15, 12), 3.5, oval(x, 0, 0.085, 0.07, 12), 4.08);
      else m.loft("exhaust", oval(x, 0, 0.1, 0.055), 3.5, oval(x, 0, 0.075, 0.042), 4.08);
      m.emit("smoke", [x, 4.08, 0], 0.05);
    });
    if (db) m.scope("horns", () => {
      const k = Math.sign(X(0) - X(1));
      for (const [D, z, y] of [[1.5, 0.52, 3.54], [1.5, -0.52, 3.54]] as const) {
        const x = X(b(D));
        block(m, "roofG", x - 0.05, x + 0.05, y - 0.15, y + 0.04, z - 0.05, z + 0.05);
        const sec = (r: number): Array<[number, number]> => Array.from({ length: 8 }, (_, i): [number, number] => [z + r * Math.cos((Math.PI * i) / 4), y + 0.09 + r * Math.sin((Math.PI * i) / 4)]);
        const [xa, xb] = [x - k * 0.17, x + k * 0.17];
        m.sweep("roofG", "x", sec(k > 0 ? 0.03 : 0.07), Math.min(xa, xb), sec(k > 0 ? 0.07 : 0.03), Math.max(xa, xb));
      }
    });
    m.scope("roof vents", () => {
      const x = X(L - 0.8);
      for (const sd of [1, -1]) {
        m.loft("roofG", oval(x, sd * 1.12, 0.03, 0.03, 6), 3.48, oval(x, sd * 1.12, 0.03, 0.03, 6), 3.66);
        m.loft("roofG", oval(x, sd * 1.12, 0.06, 0.06, 8), 3.65, oval(x, sd * 1.12, 0.1, 0.1, 8), 3.73);
        m.loft("roofG", oval(x, sd * 1.12, 0.1, 0.1, 8), 3.73, oval(x, sd * 1.12, 0.05, 0.05, 8), 3.82);
      }
    });
  };
}

/** The skirt's underside along the body (its own between the bogies) and its half width there. */
function skirted(body: SliceBody): SliceBody {
  const foot = (d: number) => (body.B(d) >= A - 1e-6 ? A : edgeAt(SKIRT, d + JOIN));
  const more = SKIRT.map(([D]) => Math.round(b(D) * 1000) / 1000).filter((d) => d > 0 && d < body.length);
  return { ...body, B: foot, wl: (d) => WA - (A - foot(d)) * TUCK, stations: [...new Set([...body.stations, ...more])].sort((p, q) => p - q) };
}

/** The bogies: Goerlitz welded frames; the engine and its generator hang in the end ones, the motors in the joint's. */
const spec = (axles: readonly number[], wheelR: number): BogieSpec => ({
  axles: [...axles], wheelR, frameHalf: axles.length > 1 ? WHEELBASE / 2 + wheelR + 0.1 : wheelR + 0.45, frameTop: 0.85, frameBottom: 0.42, frameZ: [0.92, 1.04],
  primary: "leaf", secondary: [-0.42, 0.42], secondaryZ: 1.1, bolster: 0.62,
});
function engineBogie(m: MeshBuilder, xc: number): void {
  bogieGeometry(m, xc, spec([-WHEELBASE / 2, WHEELBASE / 2], WHEEL_R));
  m.scope("engine", () => {
    block(m, "under", xc - 1.15, xc + 1.15, 0.24, 0.79, -0.62, 0.62);
    for (const s of [1, -1]) {
      block(m, "bogie", xc - 0.95, xc - 0.1, 0.27, 0.6, ...side(s, 0.7, 1.12));
      block(m, "bogie", xc + 0.05, xc + 0.95, 0.31, 0.6, ...side(s, 0.7, 1.1));
    }
  });
}
function motorBogie(m: MeshBuilder, xc: number): void {
  bogieGeometry(m, xc, spec([-WHEELBASE / 2, WHEELBASE / 2], 0.5));
  m.scope("motors", () => {
    for (const k of [1, -1]) block(m, "under", Math.min(xc + k * 0.35, xc + k * 1.45), Math.max(xc + k * 0.35, xc + k * 1.45), 0.25, 0.8, -0.6, 0.6);
    for (const s of [1, -1]) block(m, "bogie", xc - 0.55, xc + 0.55, 0.3, 0.6, ...side(s, 0.72, 1.12));
  });
}

/** The joint's rubber bellows: the cars' own outline from the skirt to the crown. */
const JOINT: ReadonlyArray<readonly [number, number]> = (() => {
  const half: Array<readonly [number, number]> = [[1.28, 0.56], [WA - 0.02, A], [W - 0.02, Y], [W * LEAN - 0.02, S], [1.34, 3.34], [1.2, 3.45], [0.85, 3.56], [0.4, 3.62]];
  return [...half, ...half.map(([z, y]) => [-z, y] as const).reverse()];
})();

const COMMON = { skirtG: c("#b7babb", 0.35), roofG: c("#a9adaf", 0.4), exhaust: c("#8e9194", 0.4), black: c("#161517", 0.35) };

const DRG: ShinkansenLivery = {
  // violet with the cream window band, its lines and lettering, a black strip over the silver skirt (the preserved car)
  title: "Violet and cream", number: "877",
  palette: { ...COMMON, violet: c("#46243f", 0.3), cream: c("#e6d594", 0.35), gold: c("#e0cd84", 0.35), lettering: c("#e0cd84", 0.4) },
  bands: [
    [0, A, "skirtG"], [A, 1.15, "black"], [1.15, 1.175, "gold"], [1.175, 2.07, "violet"], [2.07, 2.08, "black"], [2.08, 2.112, "gold"], [2.112, 2.13, "black"],
    [2.13, HEAD, "cream"], [HEAD, 9, "violet"],
  ],
  lodSides: [[0, A, "skirtG"], [A, 1.15, "black"], [1.15, 2.1, "violet"], [2.1, HEAD, "cream"], [HEAD, 9, "violet"]],
  endCarDoors: [[0, 1.175, "black"], [1.175, 2.07, "violet"], [2.07, 2.08, "black"], [2.08, 2.112, "gold"], [2.112, 2.13, "black"], [2.13, HEAD, "cream"], [HEAD, 9, "violet"]],
  roof: "roofG", skirt: "skirtG",
};

const DB: ShinkansenLivery = {
  // DB's VT 04 000: red below the belt, cream from there to the roof, one white line (Pragher's photograph)
  title: "DB VT 04", number: "VT 04 000",
  palette: { ...COMMON, red: c("#8a1f22", 0.35), cream: c("#e6dcc0", 0.35), white: c("#efede6", 0.4), lettering: c("#efede6", 0.4) },
  bands: [[0, A, "skirtG"], [A, 1.16, "red"], [1.16, 1.195, "white"], [1.195, 2.0, "red"], [2.0, 9, "cream"]],
  lodSides: [[0, A, "skirtG"], [A, 2.0, "red"], [2.0, 9, "cream"]],
  roof: "roofG", skirt: "skirtG",
};

export const SVT877: ShinkansenSeries = {
  // 41.92 m over the bumpers, two cars of 20.96 m on three bogies; 2.83 m wide (de.wikipedia)
  endLength: 20.96, midLength: 20.96, W, Y, S, C, lean: LEAN, B: 0.32, A,
  tiltSection: { wa: WA / W, wl: (WA - (A - 0.32) * TUCK) / W, roof: ROOF },
  reshape: (body) => skirted(body),
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: DRG_FACE,
  windows: [[PANE[0], PANE[1]]], windowW: 0.76, pitch: 1.79, door: [0.97, 3.08, 2.15, 2.9], doorW: 0.75, doorGlassW: 0.57,
  layout: { end: LEAD, middle: LEAD },
  cabWindows: [CAB_WINDOW, ...LUGGAGE],
  rearEnd: { layout: TRAIL, cabWindows: [CAB_WINDOW] },
  // 2'Bo'2': 37.25 m between the outer axles, so the leading axle 2.335 m behind the coupling plane; 3.5 m wheelbase;
  // 0.9 m carrying wheels, 1.0 m driving wheels in the joint's bogie
  jacobs: true, bogieCentres: 16.875, wheelR: WHEEL_R, wheelbase: WHEELBASE,
  drawBogie: engineBogie, drawJacobsBogie: motorBogie, drawLoneAxle: (m, x) => bogieGeometry(m, x, spec([0], 0.5)),
  jointShroudProfile: JOINT,
  traction: "diesel", exhaustInFittings: true, fittings: fittings(false),
  lodRoof: { d: [1.42, 1.6], hw: 0.06, y: [3.45, 4.08], mat: "exhaust" },
  cars: [2],
  liveries: { drg: DRG, dbVt04: DB },
  weight: { end: 39, middle: 39 }, power: 302, maxspeed: 160,
};

/** The unit as DB rebuilt it: its own face and roof; the liveries, cars and figures are the same. */
export const SVT877_DB: ShinkansenSeries = { ...SVT877, cabFace: DB_FACE, fittings: fittings(true), lodRoof: false };
