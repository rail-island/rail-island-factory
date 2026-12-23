// The MTR Airport Express cars behind the cab face (mtrAirportExpress.ts): the K luggage car, the E
// car and the intermediate passenger car - their measures, paint, sides, doors, roof and running gear.
//
// Measured on assets/mtr-airport-express/ with one camera fitted to each of photo-k411 (K car),
// photo-airport-express-train (E car) and photo-e101-k401 (K car) together, from the car joints
// (22.5 m apart), the wheels and the door edges; d is metres behind the cab's tip:
// - the section: 1.23 m out at the skirt's foot (0.42 m up), 1.39 m at the seam over it (0.74 m),
//   widest 1.48 to 2 m up, 1.45 m at 3.3 m; the blue ends 3.43 m up, the crown at 3.7 m;
// - teal 1.48 to 1.72 m; the dark window band 1.93 to 2.9 m, panes 1.25 m wide, 1.4 m apart;
// - K: five luggage doors 1.64 m wide, 4.47 m apart, the first 3.65 m behind the tip, 1.04 to 3.2 m up;
// - E: two doors 1.36 m wide 9.1 m apart, three panes before, four between, three behind them;
//   an intermediate car the same between two doors, three panes at each end;
// - the fan 3.8 to 6.7 m behind the E car's tip, 1.4 m further back on the K car (behind its first door);
// - the skirt open over each bogie, raked ahead of the first one; axles 2.5 m apart;
// - roof: photo-luggage-car and photo-a-train-in-sunny-bay (from above): the flush air-conditioning
//   panel and its low box, the pantograph's well 3.5 m before the car's end, a second panel behind it.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { ngon } from "./meshBuilder.ts";
import type { Coach } from "./csdCoachParts.ts";
import { block, side } from "./vehicleParts.ts";
import type { Pt } from "./sliceLoft.ts";
import { drawShell, sideAt, sideDecal, sideLettering, sliceCabin, type SliceBody, type SliceDoorway } from "./sliceBody.ts";
import { openable, plugMove, LEAF_GAP } from "./doors.ts";

/** The cars drawn: the K luggage car and the E car, both with the cab, and an intermediate passenger car. */
export type AelCar = "kCar" | "eCar" | "middleCar";
export const isCab = (car: AelCar): boolean => car !== "middleCar";

/** Lengths over the coupling planes: an end car and an intermediate car (184.2 m for eight). */
export const AEL_END_LENGTH = 24.6;
export const AEL_MID_LENGTH = 22.5;
/** Half the 0.5 m between two bodies, and the coupling plane's reach ahead of a cab's tip. */
export const AEL_GAP = 0.25;
export const AEL_REACH = 0.12;
export const carLength = (car: AelCar): number => (isCab(car) ? AEL_END_LENGTH : AEL_MID_LENGTH);
/** The body's +X end (the cab's tip) behind the car's +X coupling plane. */
export const frontOffset = (car: AelCar): number => (isCab(car) ? AEL_REACH : AEL_GAP);
/** The body from its +X end (the tip) to its rear end wall. */
export const bodyLength = (car: AelCar): number => carLength(car) - frontOffset(car) - AEL_GAP;

/** Half width at the widest line (3,096 mm published, drawn 3.06 m in the gauge). */
export const W = 1.53;
export const FOOT = 0.42;
export const FOOT_W = 1.235;
/** The floor of the shell and the seam over the skirt. */
export const BOTTOM = 0.72;
export const SEAM_Y = 0.75;
export const SEAM_W = 1.39;
/** The widest line, the teal's foot. */
export const BELLY = 1.48;
export const TEAL_TOP = 1.72;
export const BAND: [number, number] = [1.93, 2.9];
export const PANE: [number, number] = [1.975, 2.855];
export const SHOULDER = 3.3;
export const CROWN = 3.7;
export const LEAN = 0.947;
/** The roof arc's superellipse exponent. */
const ARC_POWER = 2.15;
/** Where the cab face meets the body. */
export const CAB_JOIN = 2.79;
export const DOOR_Y: [number, number] = [1.04, 3.2];

export const WHEELBASE = 2.5;
export const WHEEL_R = 0.425;
/** Half the skirt's opening over a bogie. */
const ARCH = 1.66;
/** Bogie centres, d metres back from the body's +X end. */
export const bogiesOf = (car: AelCar): [number, number] => (isCab(car) ? [4.95, 20.6] : [3.1, 18.9]);

// --- paint ----------------------------------------------------------------------------------

const c = (color: string, roughness = 0.4, metallic?: number): MaterialSpec => ({ color, roughness, ...(metallic !== undefined ? { metallic } : {}) });

export const AEL_PALETTE: Record<string, MaterialSpec> = {
  blue: c("#2168c8", 0.32), teal: c("#12a096", 0.38), silver: c("#d6d4ca", 0.42), skirt: c("#c3bfb2", 0.5), white: c("#f5f3ea", 0.4), red: c("#b81f35", 0.35),
  band: c("#2b333c", 0.3), screen: { ...c("#4f7e88", 0.12, 0.2), glass: true }, pane: { ...c("#4f7680", 0.12, 0.2), glass: true },
  mask: c("#26272b", 0.28), dome: c("#514a47", 0.65), roof: c("#4d4a49", 0.8), deck: c("#403e3f", 0.85), hatch: c("#5d5957", 0.7), louvre: c("#262627", 0.9),
  pillar: c("#121315", 0.5), rubber: c("#141517", 0.85), seam: c("#123a78", 0.6), hairline: c("#1a1c20", 0.8), strip: c("#5a5552", 0.6), grille: c("#15233c", 0.8),
  lampBox: c("#33302f", 0.35), lampRim: c("#8f9493", 0.3, 0.4),
  lampHead: { ...c("#f7efd2", 0.15), lamp: { role: "head" } }, lampRed: { ...c("#a81c26", 0.3), lamp: { role: "tail" } },
  boss: c("#c4243c", 0.3), bossRim: c("#8a1529", 0.4), desk: c("#8fb4b6", 0.45), board: c("#4d4547", 0.4), chrome: c("#b9c4cc", 0.3, 0.4),
  under: c("#1d1e20", 0.9), underframe: c("#28292b", 0.88), box: c("#3b3b3c", 0.8), bogie: c("#5b5049", 0.8), bogieDark: c("#3d3733", 0.85), spring: c("#25241f", 0.9),
  wheel: c("#54504c", 0.6, 0.3), steel: c("#77736e", 0.5, 0.45), motor: c("#2d2b2a", 0.85), bellows: c("#1d1d1f", 0.9), coupler: c("#4d4d4e", 0.6, 0.3),
  pantograph: c("#4c4a4a", 0.6, 0.2), carbon: c("#232323", 0.8), insulator: c("#7b4a3a", 0.5), white2: c("#f5f3ea", 0.4),
};

// --- the body -------------------------------------------------------------------------------

type AtX = (d: number) => number;

export interface Layout {
  /** Door spans (d0, d1). */
  doors: Array<[number, number]>;
  /** Window panes' spans, and the dark band's spans that hold them. */
  panes: Array<[number, number]>;
  band: Array<[number, number]>;
  /** The fan's place: its tip triangle's front, d behind the cab's tip. */
  fan?: number;
}

const around = (centre: number, w: number): [number, number] => [centre - w / 2, centre + w / 2];

/** The sides of a car, both alike. */
export function layoutOf(car: AelCar): Layout {
  const L = bodyLength(car);
  if (car === "kCar") return { doors: [0, 1, 2, 3, 4].map((i) => around(4.47 + i * 4.455, 1.64)), panes: [], band: [], fan: 1.42 };
  if (car === "eCar")
    return { doors: [around(8.55, 1.36), around(17.65, 1.36)], panes: [3.55, 4.9, 6.25, 11.0, 12.4, 13.8, 15.2, 20.05, 21.45, 22.85].map((d) => around(d, d < 7 ? 1.16 : 1.25)), band: [[2.86, L]], fan: 0 };
  return { doors: [around(L / 2 - 4.55, 1.36), around(L / 2 + 4.55, 1.36)], panes: [1.35, 2.75, 4.15, L / 2 - 2.1, L / 2 - 0.7, L / 2 + 0.7, L / 2 + 2.1, L - 4.15, L - 2.75, L - 1.35].map((d) => around(d, 1.25)), band: [[0, L]] };
}

/** Where the silver and teal start behind the tip: the fan's end, or the car's own end. */
export const paintFrom = (car: AelCar): number => (isCab(car) ? 6.7 + layoutOf(car).fan! : 0);

/** The car's section over the skirt. */
export function profile(car: AelCar): SliceBody {
  const L = bodyLength(car);
  const from = isCab(car) ? CAB_JOIN : 0;
  return {
    length: L, B: () => BOTTOM, wl: () => 1.36, A: () => SEAM_Y, wa: () => SEAM_W, Y: () => BELLY, w: () => W, S: () => SHOULDER, C: () => CROWN,
    edges: () => [TEAL_TOP, BAND[0], BAND[1]], lean: LEAN, arc: 7, arcPower: ARC_POWER, foldLower: true,
    stations: isCab(car) ? [from, paintFrom(car), L] : [0, L],
  };
}

const edgeMat = (car: AelCar, d: number, k: number): string => {
  if (k === 0) return "under";
  const painted = d > paintFrom(car);
  if (k <= 2) return painted ? "silver" : "blue";
  if (k === 3) return painted ? "teal" : "blue";
  if (k === 5) return car === "kCar" ? "blue" : "band";
  // the side's blue runs on over the shoulder onto the roof's first facet
  return k <= 7 ? "blue" : "roof";
};

/** A convex outline (d, y) cut at the height h: the part under it and the part over it. */
function cutAt(poly: readonly Pt[], h: number): Pt[][] {
  const half = (above: boolean): Pt[] => {
    const out: Pt[] = [];
    for (let i = 0; i < poly.length; i++) {
      const [a, b] = [poly[i]!, poly[(i + 1) % poly.length]!];
      const ina = above ? a[1] >= h - 1e-9 : a[1] <= h + 1e-9, inb = above ? b[1] >= h - 1e-9 : b[1] <= h + 1e-9;
      if (ina) out.push([a[0], a[1]]);
      if (ina !== inb && Math.abs(b[1] - a[1]) > 1e-9) { const t = (h - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * t, h]); }
    }
    return out;
  };
  return [half(false), half(true)].filter((p) => {
    let area = 0;
    p.forEach((q, i) => { const r = p[(i + 1) % p.length]!; area += q[0] * r[1] - r[0] * q[1]; });
    return p.length >= 3 && Math.abs(area) > 1e-5;
  });
}

/** Flat paint on the side, any convex outline (d, y), following the fold at the belly. */
function paint(m: MeshBuilder, p: SliceBody, X: AtX, s: number, mat: string, poly: readonly Pt[], proud = 0.004): void {
  for (const q of cutAt(poly, BELLY)) {
    const n = sideAt(p, 10, q.reduce((t, r) => t + r[1], 0) / q.length, s).n;
    const pts = q.map(([d, y]): Vec3 => [X(d), y + n[1] * proud, sideAt(p, 10, y, s).z + n[2] * proud]);
    const t: Vec3[] = [];
    for (let i = 1; i + 1 < pts.length; i++) t.push(pts[0]!, pts[i]!, pts[i + 1]!);
    m.facets(mat, t, n);
  }
}

/** A plate on the side over d0..d1, y0..y1 (cut at the belly), its face `proud`, `depth` deep. */
function plate(m: MeshBuilder, p: SliceBody, X: AtX, s: number, mat: string, d0: number, d1: number, y0: number, y1: number, proud: number, depth: number): void {
  for (const q of cutAt([[d0, y0], [d1, y0], [d1, y1], [d0, y1]], BELLY)) {
    const n = sideAt(p, 10, q.reduce((t, r) => t + r[1], 0) / q.length, s).n;
    m.slab(mat, q.map(([d, y]): Vec3 => [X(d), y + n[1] * proud, sideAt(p, 10, y, s).z + n[2] * proud]), [0, -n[1] * depth, -n[2] * depth]);
  }
}

const rect = (d0: number, d1: number, y0: number, y1: number): Pt[] => [[d0, y0], [d1, y0], [d1, y1], [d0, y1]];
const roundBox = (d0: number, d1: number, y0: number, y1: number, r: number, k = 3): Pt[] => {
  const out: Pt[] = [];
  const at: Array<[number, number, number]> = [[d1 - r, y1 - r, 0], [d0 + r, y1 - r, 1], [d0 + r, y0 + r, 2], [d1 - r, y0 + r, 3]];
  for (const [cd, cy, q] of at)
    for (let i = 0; i <= k; i++) {
      const a = ((q + i / k) * Math.PI) / 2;
      out.push([cd + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  return out;
};

/**
 * The livery's start: over the cab's blue a teal field sweeping down and forward to the skirt, the
 * silver behind it, four white rays fanning back over the teal from a blue gap and the white
 * triangle ahead of the gap (photo-airport-express-train, photo-e101-k401). `f` places it.
 */
function fan(m: MeshBuilder, p: SliceBody, X: AtX, s: number, f: number): void {
  const at = (pts: readonly Pt[]): Pt[] => pts.map(([d, y]): Pt => [d + f, y]);
  const lay = (mat: string, pts: readonly Pt[], proud: number) => paint(m, p, X, s, mat, at(pts), proud);
  const foot = SEAM_Y;
  // the teal's front edge from the skirt up, and the silver's front edge (the rays' ends)
  const front: Pt[] = [[3.8, foot], [4.42, 1.24], [4.62, 1.38], [4.87, 1.5], [5.2, 1.6], [5.6, 1.67], [6.1, 1.71], [6.7, TEAL_TOP]];
  const back: Pt[] = [[5.0, foot], [5.33, 0.86], [5.77, 1.1], [6.15, 1.3], [6.7, BELLY]];
  m.scope("teal", () => {
    lay("teal", [front[0]!, back[0]!, back[1]!, front[1]!], 0.004);
    lay("teal", [front[1]!, back[1]!, back[2]!, front[2]!], 0.004);
    lay("teal", [front[2]!, back[2]!, back[3]!, front[3]!], 0.004);
    lay("teal", [front[3]!, back[3]!, back[4]!, front[7]!], 0.004);
    for (let i = 3; i + 2 < front.length; i++) lay("teal", [front[i]!, front[7]!, front[i + 1]!], 0.004);
  });
  m.scope("silver", () => {
    const corner: Pt = [6.7, foot];
    for (let i = 0; i + 1 < back.length; i++) lay("silver", [back[i]!, corner, back[i + 1]!], 0.004);
  });
  m.scope("rays", () => {
    lay("white", [[4.86, 1.455], [6.12, 1.3], [6.66, 1.465]], 0.008);
    lay("white", [[4.78, 1.395], [5.74, 1.09], [6.05, 1.255], [4.84, 1.43]], 0.008);
    lay("white", [[4.58, 1.33], [5.0, 1.12], [5.31, 0.865], [5.58, 0.99], [5.1, 1.24], [4.7, 1.37]], 0.008);
    lay("white", [[4.5, 1.27], [4.76, 1.08], [4.94, 0.89], [4.99, foot + 0.004], [5.24, 0.83], [5.0, 1.03], [4.74, 1.21], [4.55, 1.31]], 0.008);
    lay("white", [[3.97, 1.475], [4.36, 1.265], [4.72, 1.475]], 0.008);
  });
}

/** A door of two leaves that step out and slide apart: thin seams round it, the grey strip where the leaves meet, a pane in each leaf of a passenger door. */
function sideDoor(m: MeshBuilder, p: SliceBody, X: AtX, s: number, car: AelCar, d0: number, d1: number): void {
  const [y0, y1] = DOOR_Y;
  const painted = (d0 + d1) / 2 > paintFrom(car);
  const t = 0.016;
  m.scope("seams", () => {
    plate(m, p, X, s, "hairline", d0, d0 + t, y0, y1, 0.006, 0.03);
    plate(m, p, X, s, "hairline", d1 - t, d1, y0, y1, 0.006, 0.03);
    plate(m, p, X, s, "hairline", d0 + t, d1 - t, y1 - t, y1, 0.006, 0.03);
    plate(m, p, X, s, "hairline", d0 + t, d1 - t, y0, y0 + t, 0.006, 0.03);
  });
  const [a, b] = [d0 + t, d1 - t];
  const half = (b - a - LEAF_GAP) / 2;
  const leaves: Array<[number, number, number]> = [[a, a + half, X(a) - X(a + half)], [b - half, b, X(b) - X(b - half)]];
  const stripes: Array<[string, number, number]> = painted
    ? [["silver", y0 + t, BELLY], ["teal", BELLY, TEAL_TOP], ...(car === "kCar" ? ([["blue", TEAL_TOP, y1 - t]] as Array<[string, number, number]>) : ([["blue", TEAL_TOP, BAND[0]], ["band", BAND[0], BAND[1]], ["blue", BAND[1], y1 - t]] as Array<[string, number, number]>))]
    : [["blue", y0 + t, y1 - t]];
  openable(m, (mm, o) =>
    leaves.forEach(([la, lb, slide], i) =>
      mm.moved(plugMove(o, s, slide, 0.045), () => {
        mm.scope("leaf", () => stripes.forEach(([mat, ya, yb]) => plate(mm, p, X, s, mat, la, lb, ya, yb, 0.002, 0.02)));
        if (car !== "kCar") {
          const cd = (la + lb) / 2;
          mm.scope("glass", () => paint(mm, p, X, s, "pane", roundBox(cd - 0.2, cd + 0.2, PANE[0], PANE[1], 0.06), 0.006));
        }
        if (i === 0) mm.scope("edge", () => plate(mm, p, X, s, "strip", lb - 0.03, lb + LEAF_GAP + 0.03, y0 + t, y1 - t, 0.011, 0.007));
      }),
    ),
  );
}

/** The skirt panels between the bogies: raked in from the seam to the foot, a plate thick, open over each bogie. */
function skirts(m: MeshBuilder, X: AtX, s: number, car: AelCar): void {
  const L = bodyLength(car);
  const [b1, b2] = bogiesOf(car);
  const from = isCab(car) ? CAB_JOIN : 0.02;
  // [front foot, front top, rear top, rear foot]
  const spans: Array<[number, number, number, number]> = [
    [from, from, b1 - ARCH + 0.14, isCab(car) ? b1 - ARCH - 0.2 : b1 - ARCH],
    [b1 + ARCH, b1 + ARCH - 0.1, b2 - ARCH + 0.1, b2 - ARCH],
    [b2 + ARCH, b2 + ARCH - 0.1, L - 0.02, L - 0.02],
  ];
  const blueTo = paintFrom(car);
  const top = SEAM_Y - 0.012;
  const zAt = (y: number): number => FOOT_W + ((SEAM_W - 0.005 - FOOT_W) * (y - FOOT)) / (SEAM_Y - FOOT);
  spans.forEach(([f0, t0, t1, f1], i) =>
    m.scope(`panel ${i + 1}`, () => {
      if (f1 - f0 < 0.05) return;
      const q: Vec3[] = [[X(f0), FOOT, s * FOOT_W], [X(f1), FOOT, s * FOOT_W], [X(t1), top, s * zAt(top)], [X(t0), top, s * zAt(top)]];
      m.slab(i === 0 && isCab(car) && blueTo > 0 ? "blue" : "skirt", q, [0, 0, -s * 0.05]);
    }),
  );
  // the panels' joints on the long middle skirt, and the dark seam over all of them
  const [, , , e1] = spans[1]!;
  const e0 = spans[1]![0];
  m.scope("joints", () => {
    const n = 4;
    for (let k = 1; k < n; k++) {
      const d = e0 + ((e1 - e0) * k) / n;
      const pt = (dd: number, y: number): Vec3 => [X(dd), y, s * (zAt(y) + 0.004)];
      const [a, b, e, g] = [pt(d - 0.008, FOOT + 0.01), pt(d + 0.008, FOOT + 0.01), pt(d + 0.008, top - 0.01), pt(d - 0.008, top - 0.01)];
      m.facets("hairline", [a, b, e, a, e, g], [0, -0.4, s]);
    }
  });
  m.scope("seam", () => block(m, "hairline", Math.min(X(from), X(L - 0.02)), Math.max(X(from), X(L - 0.02)), SEAM_Y - 0.02, SEAM_Y + 0.004, ...side(s, SEAM_W - 0.05, SEAM_W + 0.006)));
}

/** One side of a car. */
function drawSide(m: MeshBuilder, p: SliceBody, X: AtX, s: number, car: AelCar, lay: Layout, number: string): void {
  const L = p.length;
  const f = lay.fan;
  if (f !== undefined) m.scope("fan", () => fan(m, p, X, s, f));
  m.scope("doors", () => lay.doors.forEach(([a, b], i) => m.scope(`door ${i + 1}`, () => sideDoor(m, p, X, s, car, a, b))));
  if (lay.panes.length)
    m.scope("windows", () => lay.panes.forEach(([a, b], i) => m.scope(`window ${i + 1}`, () => {
      paint(m, p, X, s, "rubber", roundBox(a - 0.02, b + 0.02, PANE[0] - 0.02, PANE[1] + 0.02, 0.09), 0.003);
      paint(m, p, X, s, "pane", roundBox(a, b, PANE[0], PANE[1], 0.075), 0.007);
    })));
  // the car's number at its inner ends, white on the teal, beside the operator's little red mark
  m.scope("running number", () => {
    const ends = isCab(car) ? [L - 0.62] : [0.62, L - 0.62];
    for (const d of ends) {
      if (number) sideLettering(m, p, X, s, number, d, 1.56, 0.1, "white", 0.0045);
      else sideDecal(m, p, X, s, "white", [...tri(d - 0.14, d + 0.14, 1.57, 1.65)], 0.0045);
    }
  });
  m.scope("skirt", () => skirts(m, X, s, car));
}
const tri = (a: number, b: number, y0: number, y1: number): Pt[] => { const q = rect(a, b, y0, y1); return [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!]; };

/** The shell with its doorways, both sides and the cabin behind them. */
export function drawBody(m: MeshBuilder, X: AtX, car: AelCar, number: string): void {
  const p = profile(car);
  const lay = layoutOf(car);
  const L = p.length;
  const t = 0.016;
  const leaves = [1, -1].flatMap((s) => lay.doors.map(([a, b]): SliceDoorway => ({ s, d0: a + t, d1: b - t, y0: DOOR_Y[0] + t, y1: DOOR_Y[1] - t })));
  m.scope("shell", () => {
    const cut = leaves.map((o): SliceDoorway => ({ s: o.s, d0: o.d0 - 0.002, d1: o.d1 + 0.002, y0: o.y0 - 0.002, y1: o.y1 + 0.002 }));
    drawShell(m, p, X, (d, k) => (car === "eCar" && k === 5 && d < lay.band[0]![0] ? "blue" : edgeMat(car, d, k)), () => [[BOTTOM, CROWN + 1, "bellows"]], cut);
  });
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => drawSide(m, p, X, s, car, lay, number));
  const panes = [1, -1].flatMap((s) => lay.panes.map(([a, b]): SliceDoorway => ({ s, d0: a, d1: b, y0: PANE[0], y1: PANE[1] })));
  sliceCabin(m, p, X, isCab(car) ? CAB_JOIN : 0, L, leaves, panes);
}

// --- the ends -------------------------------------------------------------------------------

/** A car's inner end at d `wall` (e: +1 the +X end) up to the coupling plane at d `face`: the black rubber rim round the whole section, the end door, a gangway bellows (a lone car). */
export function innerEnd(m: MeshBuilder, X: AtX, e: number, wall: number, face: number, gangway: boolean): void {
  const span = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);
  m.scope("rim", () => {
    const [a, b] = span(X(wall), X(wall) + e * 0.07);
    for (const z of [-1, 1]) block(m, "rubber", a, b, 0.8, 3.36, ...side(z, 1.27, 1.375));
    block(m, "rubber", a, b, 3.355, 3.46, -1.25, 1.25);
  });
  m.scope("end door", () => {
    const [a, b] = span(X(wall), X(wall) + e * 0.015);
    block(m, "box", a, b, 1.12, 3.05, -0.55, 0.55);
  });
  if (gangway)
    m.scope("gangway", () => {
      const x0 = X(wall) - e * 0.02, x1 = X(face) - e * 0.01;
      const folds: Array<[number, number, number]> = [[0, 0.36, 0], [0.36, 0.7, 0.05], [0.7, 1, 0]];
      for (const [p, q, g] of folds) {
        const [a, b] = span(x0 + (x1 - x0) * p, x0 + (x1 - x0) * q);
        for (const z of [-1, 1]) block(m, "bellows", a, b, 0.98 - g, 3.24 + g, ...side(z, 0.78, 1.0 + g));
        block(m, "bellows", a, b, 3.08, 3.24 + g, -0.78, 0.78);
        block(m, "bellows", a, b, 0.98 - g, 1.08, -0.78, 0.78);
      }
    });
}

// --- the roof -------------------------------------------------------------------------------

/** The roof arc's height at half width z. */
const roofY = (z: number): number => SHOULDER + (CROWN - SHOULDER) * (1 - Math.min(1, z / (W * LEAN)) ** ARC_POWER) ** (1 / ARC_POWER);

/** A sheet over the roof from d0 to d1, z either side out to `hw`, `h` proud of the crown's arc, its edges turned down. */
function sheet(m: MeshBuilder, X: AtX, mat: string, d0: number, d1: number, hw: number, h: number): void {
  const n = 8;
  const top: Array<[number, number]> = Array.from({ length: n + 1 }, (_, i): [number, number] => { const z = hw - (2 * hw * i) / n; return [z, roofY(Math.abs(z)) + h]; });
  const ring: Array<[number, number]> = [...top, [-hw + 0.02, roofY(hw) - 0.03], [hw - 0.02, roofY(hw) - 0.03]];
  const [a, b] = [Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1))];
  m.sweep(mat, "x", ring, a, ring, b);
}

/** Where the pantograph stands on an end car. */
export const PANTOGRAPH_D = 19.7;

/** The roof's sheets: the air-conditioning panel with its louvres and the low box, a joint across the car, the pantograph's well. */
export function drawRoof(m: MeshBuilder, X: AtX, car: AelCar): void {
  const L = bodyLength(car);
  const x = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  const panel = (d0: number, d1: number, mat = "deck") =>
    m.scope("panel", () => {
      sheet(m, X, mat, d0, d1, 0.98, 0.045);
      // the louvre along each edge, and the hatches' joints
      for (const s of [-1, 1]) {
        const [a, b] = x(d0 + 0.15, d1 - 0.15);
        const [za, zb] = [1.0, 1.13];
        const q: Vec3[] = [[a, roofY(za) + 0.02, s * za], [b, roofY(za) + 0.02, s * za], [b, roofY(zb) + 0.02, s * zb], [a, roofY(zb) + 0.02, s * zb]];
        m.slab("louvre", q, [0, -0.05, 0]);
      }
      for (let d = d0 + 1.45; d < d1 - 0.5; d += 1.45) { const [a, b] = x(d - 0.012, d + 0.012); block(m, "louvre", a, b, CROWN + 0.02, CROWN + 0.049, -0.6, 0.6); }
    });
  const louvred = (d: number) =>
    m.scope("hatch", () => {
      const [a, b] = x(d - 0.55, d + 0.55);
      block(m, "hatch", a, b, CROWN, CROWN + 0.075, -0.42, 0.42);
      for (const z of [-0.2, 0.2]) block(m, "louvre", a + 0.12, b - 0.12, CROWN + 0.03, CROWN + 0.082, z - 0.13, z + 0.13);
    });
  if (isCab(car)) {
    panel(3.1, 7.6);
    m.scope("box", () => { const [a, b] = x(6.7, 7.15); block(m, "louvre", a, b, CROWN + 0.02, CROWN + 0.16, -0.5, 0.5); });
    louvred(4.3);
    m.scope("roof joint", () => sheet(m, X, "deck", 12.9, 13.0, 1.2, 0.008));
    // the pantograph stands in a well between two raised kerbs
    m.scope("well", () => {
      const [a, b] = x(PANTOGRAPH_D - 1.75, PANTOGRAPH_D + 1.5);
      block(m, "louvre", a, b, CROWN - 0.06, CROWN + 0.012, -0.62, 0.62);
      for (const s of [-1, 1]) block(m, "hatch", a, b, CROWN - 0.12, CROWN + 0.05, ...side(s, 0.72, 0.8));
      for (const [d, z, w] of [[PANTOGRAPH_D - 1.35, 0.3, 0.16], [PANTOGRAPH_D - 1.35, -0.32, 0.12], [PANTOGRAPH_D + 1.2, 0.34, 0.14]] as Array<[number, number, number]>)
        block(m, "box", X(d) - w, X(d) + w, CROWN, CROWN + 0.17, z - 0.12, z + 0.12);
    });
    panel(21.5, L - 0.45);
  } else {
    panel(0.6, 5.4);
    louvred(1.8);
    m.scope("roof joint", () => sheet(m, X, "deck", L / 2 - 0.05, L / 2 + 0.05, 1.2, 0.008));
    panel(L - 5.4, L - 0.6);
    louvred(L - 1.8);
  }
}

// --- the running gear -----------------------------------------------------------------------

/** A side-view polygon (x, y) as a plate between z0 and z1 on side s. */
function web(m: MeshBuilder, mat: string, poly: Array<[number, number]>, s: number, z0: number, z1: number): void {
  const [a, b] = side(s, z0, z1);
  m.sweep(mat, "z", poly, a, poly, b);
}

/**
 * The CAF bogie as it shows under the raised skirt (photo-e101-k401, photo-airport-express-train): a deep
 * welded frame, dropped between the axles, big axle boxes with a coil spring either side, the air springs
 * under the car, dampers and the brake gear between the wheels.
 */
export function drawBogie(coach: Coach, x: number): void {
  const m = coach.m;
  const h = WHEELBASE / 2;
  const ay = WHEEL_R * Math.cos(Math.PI / 24);
  m.bogie(() => {
    for (const dx of [-h, h]) m.scope("wheelset", () => coach.wheelset(x + dx, WHEEL_R));
    m.scope("frame", () => {
      for (const s of [-1, 1]) {
        web(m, "bogie", [[x - 0.66, 0.27], [x + 0.66, 0.27], [x + 0.78, 0.62], [x - 0.78, 0.62]], s, 0.88, 1.14);
        for (const e of [-1, 1]) {
          const u = (q: number) => x + e * q;
          web(m, "bogie", [[u(0.64), 0.27], [u(0.88), 0.5], [u(0.88), 0.7], [u(0.76), 0.62]], s, 0.88, 1.14);
          web(m, "bogie", [[u(0.86), 0.5], [u(1.5), 0.56], [u(1.5), 0.7], [u(0.86), 0.7]], s, 0.88, 1.14);
          web(m, "bogie", [[u(1.49), 0.34], [u(1.6), 0.36], [u(1.62), 0.62], [u(1.49), 0.7]], s, 0.9, 1.12);
          // the axle box with its round cover, the springs either side on their tray
          block(m, "bogieDark", x + e * h - 0.15, x + e * h + 0.15, ay - 0.17, 0.565, ...side(s, 0.86, 1.18));
          const cover = ngon(10, 0.11, 0, x + e * h, ay);
          const [c0, c1] = side(s, 1.17, 1.215);
          m.sweep("steel", "z", cover, c0, cover, c1);
          block(m, "bogie", x + e * h - 0.3, x + e * h + 0.3, ay - 0.24, ay - 0.165, ...side(s, 0.9, 1.13));
        }
        for (const e of [-1, 1]) for (const g of [-1, 1]) {
          const cx = x + e * h + g * 0.215;
          m.prism("spring", ngon(8, 0.075, 0, cx, s * 1.02), ay - 0.17, 0.58);
        }
        // a box and a pipe on the dropped middle
        block(m, "bogieDark", x - 0.28, x + 0.28, 0.33, 0.55, ...side(s, 1.13, 1.19));
      }
      for (const d of [-0.3, 0.3]) block(m, "bogieDark", x + d - 0.12, x + d + 0.12, 0.36, 0.6, -0.89, 0.89);
    });
    m.scope("bolster", () => {
      for (const s of [-1, 1]) {
        // its foot stands inside the frame's top
        const mid = ngon(12, 0.28, 0, x, s * 1.01);
        m.loft("rubber", ngon(12, 0.125, 0, x, s * 1.01), 0.6, mid, 0.655, false);
        m.loft("rubber", mid, 0.655, ngon(12, 0.24, 0, x, s * 1.01), 0.735);
        // the yaw damper and its brackets
        m.rod("steel", [x - 0.62, 0.64, s * 1.18], [x + 0.42, 0.665, s * 1.18], 0.035, 6);
        block(m, "bogieDark", x + 0.36, x + 0.5, 0.6, BOTTOM + 0.006, ...side(s, 1.1, 1.215));
        block(m, "bogieDark", x - 0.7, x - 0.56, 0.5, 0.7, ...side(s, 1.1, 1.215));
      }
    });
    m.scope("brakes", () => {
      for (const dx of [-h, h]) {
        const b = x + dx - Math.sign(dx) * (WHEEL_R + 0.08);
        for (const s of [-1, 1]) block(m, "underframe", b - 0.06, b + 0.06, ay - 0.1, ay + 0.12, ...side(s, 0.62, 0.86));
      }
    });
    m.scope("traction motors", () => { for (const dx of [-h, h]) block(m, "motor", x + dx * 0.52 - 0.24, x + dx * 0.52 + 0.24, ay - 0.22, ay + 0.19, -0.58, 0.58); });
  });
}

/** What hangs under the floor between the skirts: a closed pan with cases showing below the skirt's foot, and the dark walls of the bogies' openings. */
export function underframe(m: MeshBuilder, X: AtX, car: AelCar): void {
  const [b1, b2] = bogiesOf(car);
  const L = bodyLength(car);
  const x = (a: number, b: number): [number, number] => [Math.min(X(a), X(b)), Math.max(X(a), X(b))];
  const [d0, d1] = [b1 + ARCH + 0.02, b2 - ARCH - 0.02];
  m.scope("pan", () => { const [p, q] = x(d0, d1); block(m, "under", p, q, 0.4, BOTTOM + 0.01, -1.16, 1.16); });
  m.scope("cases", () => {
    const w = d1 - d0;
    const row: Array<[number, number, number, number, string]> = [[0.02, 0.2, 0.27, 1.08, "underframe"], [0.215, 0.33, 0.33, 1.02, "box"], [0.35, 0.62, 0.25, 1.1, "underframe"], [0.64, 0.74, 0.32, 1.0, "box"], [0.76, 0.97, 0.27, 1.08, "underframe"]];
    row.forEach(([a, b, foot, z, mat]) => { const [p, q] = x(d0 + a * w, d0 + b * w); block(m, mat, p, q, foot, 0.41, -z, z); });
  });
  // behind the last skirt: the floor's beam down to the coupler
  m.scope("ends", () => {
    const [p, q] = x(b2 + ARCH + 0.02, L - 0.12);
    block(m, "under", p, q, 0.5, BOTTOM + 0.01, -1.1, 1.1);
    if (!isCab(car)) { const [r, t] = x(0.12, b1 - ARCH - 0.02); block(m, "under", r, t, 0.5, BOTTOM + 0.01, -1.1, 1.1); }
    else { const [r, t] = x(CAB_JOIN - 0.5, b1 - ARCH - 0.24); block(m, "under", r, t, 0.46, BOTTOM + 0.01, -1.12, 1.12); }
  });
}
