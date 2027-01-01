// The Renfe 319's body (es319.ts): its profile, what lies on the sides and the two faces, the
// raked apron and the deep beam plate under them, the cab roofs and the hood's roof. Every
// position comes from six cameras solved together (319.310, 319.302, 319.254, 319.323, 319.317,
// 319.244; 2 - 3 px, assets/renfe-319/SOURCES.md), at 19.50 m over the buffers and 3.0 m width:
//
// - along the side from the centre: face 9.42, cab window 8.09 - 9.13 (its front pane pointed),
//   door 7.31 - 7.75, cab's rear edge 7.19; hood from the -x cab: intake grilles -6.91 - -4.20
//   standing proud, seam -4.01, number panel -2.95 - 2.72, seam 2.82, louvres 3.79 - 6.49;
// - up the side: sill 1.395 at the cabs, 1.71 between the bogies, yellow's foot 1.84, gutter 3.775,
//   yellow line to 4.13, roof edge 4.34 (the photographs give 4.34 at this width, not the published
//   4.145 m: that height would squash the face);
// - the face is upright to 2.96 and then one plane leaning back 0.30 m to the roof edge; under
//   its foot the apron rakes IN 0.18 m, so the yellow face overhangs the beam plate by 0.28 m; the plate
//   drops to 0.56 at the corners, which are cut off toward the plough;
// - the cab's roof is a low hipped cover 0.28 m high with two vents in each slope and a dark frame on top.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { lerpTable, onEnd, onSide, rect, roundRect, surfaceDecal, surfacePanel, type ShellSpec } from "./czElectricKit.ts";
import { pipe, plug } from "./es269Body.ts";
import { block, side } from "./vehicleParts.ts";

type Table = ReadonlyArray<readonly [number, number]>;
type Pt = readonly [number, number];
type Span = readonly [number, number];

/** Half the length over the buffers (19.50 m), the face, the beam plate under it. */
export const HALF = 9.75;
export const N = 9.42;
export const BEAM = 9.145;
/** The shell's foot, the yellow's foot, the face's crease, the wall's top, the roof edge, the crown. */
export const Y0 = 1.71;
export const SILL = 1.843;
export const CREASE = 2.96;
export const CANT = 3.85;
export const EDGE = 4.343;
export const CROWN = 4.4;
/** The gutter (the hood's top, the yellow line's foot) and the yellow line's top on the cant. */
export const GUTTER = 3.775;
export const LINE = 4.13;
export const W = 1.5;
/** The apron's foot and how far it stands behind the yellow's. */
const APRON = 1.525, APRON_X = 9.239;
const SIDE_FOOT = 1.395;
const ROOF_X = 9.126, ROOF_Z = 1.149;

/** The face's centre line [y, |x|]: the apron's rake, the upright face, the plane leaning back to the roof edge. */
export const TIP: Table = [[Y0, 9.343], [SILL, N], [CREASE, N], [EDGE, ROOF_X], [CROWN, 8.86]];
/** The half width [y, hw]: upright walls, one straight cant, a faintly arched roof. */
export const HW: Table = [[Y0, W], [CANT, W], [EDGE, ROOF_Z], [CROWN, 0.55]];
const CORNER = 0.03;

export function endPlan(_y: number, w: number): ReadonlyArray<readonly [number, number]> {
  return [[0, 0], [w - CORNER, 0], [w, CORNER]];
}

const tipAt = (y: number): number => lerpTable(TIP, y);

/** The cab's rear edge, the cab door, the cab side window's outline and its sliding part's ends. */
export const CAB_END = 7.19;
export const DOOR = { x: [7.31, 7.755] as Span, y: [2.02, 3.68] as Span, rails: [7.245, 7.8] as Span };
const WINDOW: Ring = [[8.09, 2.99], [8.87, 2.99], [9.09, 3.14], [9.1, 3.22], [8.97, 3.74], [8.09, 3.74]];
/** The hood: the grilles' halves, the seams that run up over the roof, the number panel, the louvres. */
export const GRILLES: readonly Span[] = [[-6.91, -5.57], [-5.53, -4.2]];
const GRILLE_Y: Span = [2.14, 3.12];
export const SEAMS = [-4.01, 2.82] as const;
export const PANEL = { x: [-2.95, 2.72] as Span, y: [2.16, 3.7] as Span };
export const LOUVRES: readonly Span[] = [[3.79, 4.24], [4.36, 4.81], [4.92, 5.37], [5.49, 5.94], [6.04, 6.49]];
const LOUVRE_ROWS: readonly Span[] = [[2.15, 2.66], [2.87, 3.39]];
/** 319.310's stand closer together and nearly fill the height. */
const LOUVRES_CLOSE: readonly Span[] = [[3.79, 4.28], [4.34, 4.83], [4.89, 5.38], [5.44, 5.93], [5.99, 6.48]];
const ROWS_CLOSE: readonly Span[] = [[2.13, 2.73], [2.82, 3.42]];
/** The radiator's opening in the cant. */
const MESH = { x: [4.44, 6.48] as Span, y: [3.84, 4.31] as Span };

/** What a livery's own photographed unit changes on the body. */
export interface BodyStyle {
  kind: "mercancias" | "estrella";
  number: string;
  /** The number panel's horizontal corrugation (319.310); 319.254's is flat. */
  ribbed: boolean;
  /** The green sunscreen along the top of the windscreens (319.310, 319.302). */
  greenBand: boolean;
  /** The buffer heads' upper corners cut as deep as the lower ones (319.254). */
  octagon: boolean;
}

// --- helpers --------------------------------------------------------------------------

/** A flat convex outline drawn once, facing along n. */
export function sheet(m: MeshBuilder, mat: string, q: readonly Vec3[], n: Vec3): void {
  const pts: Vec3[] = [];
  for (let i = 1; i + 1 < q.length; i++) pts.push(q[0]!, q[i]!, q[i + 1]!);
  m.facets(mat, pts, n);
}
/** x spans and points at the end e; u runs to the right of somebody facing that cab. */
const spanOf = (e: number, a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
const pointOf = (e: number, x: number, y: number, u: number): Vec3 => [e * x, y, -e * u];
/** A plate across the track: the outline [u, y] extruded from |x| = a to b. */
function across(m: MeshBuilder, mat: string, e: number, q: readonly Pt[], a: number, b: number): void {
  plug(m, mat, q.map(([u, y]) => pointOf(e, a, y, u)), q.map(([u, y]) => pointOf(e, b, y, u)), [e, 0, 0]);
}
const drum = (m: MeshBuilder, mat: string, e: number, u: number, y: number, r: number, a: number, b: number, k = 10): void =>
  across(m, mat, e, ngon(k, r, Math.PI / k, u, y), a, b);

// --- the sides ------------------------------------------------------------------------

/** One louvred or slatted opening: a dark field and slats whose foot stands out. */
function louvre(m: MeshBuilder, sp: ShellSpec, sd: number, x: Span, y: Span, rows: number, mat: string): void {
  const at = onSide(sp, sd), n: Vec3 = [0, 0, sd];
  surfaceDecal(m, "louvre", at, n, [rect(x[0], y[0], x[1], y[1])], 0.004);
  const p = (y[1] - y[0]) / rows;
  for (let i = 0; i < rows; i++) {
    const v = y[0] + i * p;
    sheet(m, mat, [at(x[0] + 0.01, v + p * 0.2, 0.018), at(x[1] - 0.01, v + p * 0.2, 0.018), at(x[1] - 0.01, v + p * 0.92, 0.008), at(x[0] + 0.01, v + p * 0.92, 0.008)], n);
  }
}

export function hoodSides(m: MeshBuilder, sp: ShellSpec, st: BodyStyle): void {
  for (const sd of [-1, 1])
    m.scope(sd > 0 ? "right hood" : "left hood", () => {
      const at = onSide(sp, sd), n: Vec3 = [0, 0, sd];
      const line = (mat: string, x0: number, x1: number, y0: number, y1: number, d = 0.004): void => surfaceDecal(m, mat, at, n, [rect(x0, y0, x1, y1)], d);
      m.scope("intake", () => {
        for (const [a, b] of GRILLES) {
          // a box standing off the wall, its fins upright
          surfacePanel(m, "intakeFrame", at, n, rect(a, GRILLE_Y[0], b, GRILLE_Y[1]), -0.005, 0.03);
          surfaceDecal(m, "intake", at, n, [rect(a + 0.03, GRILLE_Y[0] + 0.03, b - 0.03, GRILLE_Y[1] - 0.03)], 0.033);
          const k = 17, p = (b - a - 0.08) / k;
          for (let i = 0; i < k; i++) {
            const x = a + 0.04 + (i + 0.5) * p;
            surfaceDecal(m, "intakeFin", at, n, [rect(x - p * 0.2, GRILLE_Y[0] + 0.04, x + p * 0.2, GRILLE_Y[1] - 0.04)], 0.037);
          }
          // the plain plate over it
          surfacePanel(m, "panel", at, n, rect(a, 3.16, b, GUTTER - 0.03), -0.005, 0.007);
        }
      });
      m.scope("louvres", () => {
        for (const x of st.ribbed ? LOUVRES_CLOSE : LOUVRES) for (const y of st.ribbed ? ROWS_CLOSE : LOUVRE_ROWS) louvre(m, sp, sd, x, y, 8, "slat");
      });
      m.scope("number panel", () => {
        if (!st.ribbed) return;
        const k = 23, p = (PANEL.y[1] - PANEL.y[0]) / k;
        for (let i = 0; i < k; i++) {
          const v = PANEL.y[0] + i * p;
          const q = (y0: number, y1: number, d0: number, d1: number): Vec3[] => [at(PANEL.x[0], y0, d0), at(PANEL.x[1], y0, d0), at(PANEL.x[1], y1, d1), at(PANEL.x[0], y1, d1)];
          sheet(m, "ribShade", q(v + p * 0.06, v + p * 0.4, 0.003, 0.022), [0, -1, sd]);
          sheet(m, "rib", q(v + p * 0.4, v + p * 0.94, 0.022, 0.003), [0, 1, sd]);
        }
      });
      m.scope("seams", () => {
        for (const x of SEAMS) {
          line("groove", x - 0.018, x + 0.018, SILL + 0.02, CANT - 0.002, 0.005);
          line("groove", x - 0.018, x + 0.018, CANT + 0.002, EDGE - 0.002, 0.005);
        }
        for (const x of [-5.55, -2.975]) line("groove", x - 0.006, x + 0.006, 3.16, GUTTER - 0.03, 0.009);
        line("groove", -3.95, 2.76, 2.1, 2.112);
        line("groove", -2.981, -2.969, 2.112, 3.16);
        line("groove", CAB_END - 0.006, CAB_END + 0.006, SILL + 0.02, GUTTER - 0.03, 0.009);
        line("groove", -CAB_END - 0.006, -CAB_END + 0.006, SILL + 0.02, GUTTER - 0.03, 0.009);
      });
      m.scope("gutter", () => surfacePanel(m, "groove", at, n, rect(-CAB_END, GUTTER - 0.018, CAB_END, GUTTER), -0.004, 0.012));
      m.scope("sill ledge", () => surfacePanel(m, "ledge", at, n, rect(-CAB_END, SILL - 0.012, CAB_END, SILL + 0.014), -0.004, 0.018));
      m.scope("radiator opening", () => {
        // in the plane of the cant, over the louvres
        surfacePanel(m, st.kind === "mercancias" ? "roofGrey" : "groove", at, n, rect(MESH.x[0] - 0.05, MESH.y[0] - 0.035, MESH.x[1] + 0.05, MESH.y[1] + 0.02), -0.004, 0.01);
        surfaceDecal(m, "intake", at, n, [rect(MESH.x[0], MESH.y[0], MESH.x[1], MESH.y[1])], 0.014);
        const k = 24, p = (MESH.x[1] - MESH.x[0]) / k;
        for (let i = 0; i < k; i++) {
          const x = MESH.x[0] + (i + 0.5) * p;
          surfaceDecal(m, "meshFin", at, n, [rect(x - p * 0.22, MESH.y[0] + 0.015, x + p * 0.22, MESH.y[1] - 0.015)], 0.018);
        }
      });
    });
}

/** The yellow cab over the hood's colours, its door, rails, window and mirror, on both sides of both ends. */
export function cabSides(m: MeshBuilder, sp: ShellSpec): void {
  for (const sd of [-1, 1]) for (const e of [-1, 1])
    m.scope(`${sd > 0 ? "right" : "left"} ${e > 0 ? "front" : "rear"} cab`, () => {
      const at = onSide(sp, sd), n: Vec3 = [0, 0, sd];
      const q = (r: readonly Pt[]): Ring => r.map(([x, y]): [number, number] => [e * x, y]);
      const end = (y: number): number => tipAt(y) - CORNER;
      m.scope("paint", () => {
        surfaceDecal(m, "yellow", at, n, [
          q([[CAB_END, SILL], [end(SILL), SILL], [end(CREASE), CREASE], [CAB_END, CREASE]]),
          q([[CAB_END, CREASE], [end(CREASE), CREASE], [end(CANT), CANT], [CAB_END, CANT]]),
        ], 0.002);
        surfaceDecal(m, "yellow", at, [0, 0.5, sd], [q([[CAB_END, CANT], [end(CANT), CANT], [end(EDGE), EDGE], [CAB_END, EDGE]])], 0.002);
      });
      m.scope("door", () => {
        const [a, b] = DOOR.x, [y0, y1] = DOOR.y, t = 0.014;
        surfaceDecal(m, "doorSeam", at, n, [q([[a, y0], [b, y0], [b, y0 + t], [a, y0 + t]]), q([[a, y1 - t], [b, y1 - t], [b, y1], [a, y1]]), q([[a, y0 + t], [a + t, y0 + t], [a + t, y1 - t], [a, y1 - t]]), q([[b - t, y0 + t], [b, y0 + t], [b, y1 - t], [b - t, y1 - t]])], 0.005);
        block(m, "silver", ...spanOf(e, 7.63, 7.72), 2.745, 2.775, ...side(sd, W, W + 0.035));
      });
      m.scope("rails", () => {
        for (const x of DOOR.rails)
          pipe(m, "railDark", [[e * (x + 0.05), 3.52, sd * (W - 0.01)], [e * (x + 0.04), 3.51, sd * (W + 0.03)], [e * x, 3.43, sd * (W + 0.032)], [e * x, 1.58, sd * (W + 0.032)], [e * (x + 0.04), 1.49, sd * (W + 0.03)], [e * (x + 0.05), 1.48, sd * (W - 0.01)]], 0.017, 5);
      });
      // the step cut in the sill below the door
      m.scope("step", () => sheet(m, "groove", [[7.34, 1.55], [7.64, 1.55], [7.64, 1.705], [7.34, 1.705]].map(([x, y]): Vec3 => [e * x!, y!, sd * (W + 0.004)]), n));
      m.scope("window", () => {
        surfacePanel(m, "rubber", at, n, q(WINDOW), -0.004, 0.008);
        m.scope("front pane", () => surfaceDecal(m, "glass", at, n, [q([[8.89, 3.035], [9.05, 3.16], [9.06, 3.215], [8.935, 3.7], [8.89, 3.7]])], 0.012));
        // the sliding part in its bright frame
        surfacePanel(m, "silver", at, n, q([[8.08, 2.975], [8.86, 2.975], [8.86, 3.755], [8.08, 3.755]]), -0.002, 0.016);
        m.scope("sliding panes", () => surfaceDecal(m, "glass", at, n, [q([[8.125, 3.015], [8.45, 3.015], [8.45, 3.715], [8.125, 3.715]]), q([[8.485, 3.015], [8.825, 3.015], [8.825, 3.715], [8.485, 3.715]])], 0.02));
        surfacePanel(m, "doorSeam", at, n, q([[7.98, 3.785], [9.0, 3.785], [9.0, 3.805], [7.98, 3.805]]), -0.004, 0.02);
      });
      m.scope("mirror", () => {
        pipe(m, "rubber", [[e * 8.86, 3.79, sd * (W - 0.005)], [e * 8.85, 3.76, sd * (W + 0.03)], [e * 8.79, 3.6, sd * (W + 0.03)], [e * 8.79, 3.0, sd * (W + 0.03)], [e * 8.83, 2.94, sd * (W - 0.005)]], 0.011, 4);
        surfacePanel(m, "rubber", at, n, q(roundRect(8.7, 8.88, 3.17, 3.57, 0.08, 2)), 0.03, 0.045);
      });
      m.scope("lifting plate", () => surfaceDecal(m, "silver", at, n, [q([[9.19, 2.14], [9.22, 2.14], [9.22, 2.25], [9.19, 2.25]])], 0.005));
    });
}

// --- the faces ------------------------------------------------------------------------

export function face(m: MeshBuilder, sp: ShellSpec, st: BodyStyle, e: number): void {
  const at = onEnd(sp, e), n: Vec3 = [e, 0, 0];
  const q = (r: readonly Pt[]): Ring => r.map(([u, y]): [number, number] => [-e * u, y]);
  const P = (x: number, y: number, u: number): Vec3 => pointOf(e, x, y, u);
  m.scope("windscreens", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right pane" : "left pane", () => {
        const [u0, u1] = s > 0 ? [0.12, 1.345] : [-1.345, -0.12];
        surfacePanel(m, "rubber", at, n, q(roundRect(u0, u1, 3.09, 3.87, 0.13, 3)), -0.01, 0.022);
        const split = st.greenBand ? 3.57 : 3.83;
        const pane = roundRect(u0 + 0.042, u1 - 0.042, 3.132, 3.828, 0.095, 3);
        const low = pane.filter(([, y]) => y < 3.5), high = pane.filter(([, y]) => y > 3.5);
        if (!st.greenBand) m.scope("glass", () => surfaceDecal(m, "glass", at, n, [q(pane)], 0.027));
        else {
          m.scope("glass", () => surfaceDecal(m, "glass", at, n, [q([...low.slice(0, low.length / 2), [u1 - 0.042, split], [u0 + 0.042, split], ...low.slice(low.length / 2)])], 0.027));
          m.scope("sunscreen", () => surfaceDecal(m, "sunscreen", at, n, [q([[u0 + 0.042, split], [u1 - 0.042, split], ...high])], 0.027));
        }
      });
  });
  m.scope("wipers", () => {
    for (const s of [-1, 1]) {
      // pivoted over the panes, the double arm leaning across (319.310, 319.302)
      const top = s > 0 ? 0.69 : -0.8, knee = s > 0 ? 0.5 : -0.64;
      across(m, "rubber", e, rect(top - 0.04, 3.9, top + 0.04, 3.96), tipAt(3.93) - 0.01, tipAt(3.93) + 0.03);
      for (const d of [-0.014, 0.014]) m.rod("silver", P(tipAt(3.92) + 0.045, 3.92, top + d), P(tipAt(3.45) + 0.05, 3.45, knee + d), 0.008, 4);
      m.rod("rubber", P(tipAt(3.6) + 0.045, 3.6, knee + (top - knee) * 0.2), P(tipAt(3.17) + 0.045, 3.17, knee + (s > 0 ? -0.09 : -0.05)), 0.011, 4);
    }
  });
  m.scope("headlight box", () => {
    // upright on the leaning plane, its foot standing out over the panes' heads
    const a = 9.0, b = 9.285;
    across(m, "yellow", e, rect(-0.3, 3.995, 0.3, 4.325), a, b);
    sheet(m, "boxShade", [P(tipAt(3.99) + 0.004, 3.99, -0.3), P(tipAt(3.99) + 0.004, 3.99, 0.3), P(b, 3.99, 0.3), P(b, 3.99, -0.3)], [0, -1, 0]);
    across(m, "rubber", e, roundRect(-0.27, 0.27, 4.025, 4.3, 0.137, 3), b - 0.01, b + 0.012);
    for (const u of [-0.125, 0.125]) {
      drum(m, "rim", e, u, 4.163, 0.112, b + 0.005, b + 0.02, 14);
      drum(m, "lampHead", e, u, 4.163, 0.088, b + 0.015, b + 0.03, 14);
    }
  });
  m.scope("grab rail", () => {
    // across the face under the panes, round and down both edges
    const x = N + 0.07, z = 1.45;
    pipe(m, "railDark", [P(N - 0.01, 1.94, -z + 0.05), P(x, 1.94, -z + 0.03), P(x, 2.0, -z), P(x, 2.86, -z), P(x, 2.92, -z + 0.06), P(x, 2.92, z - 0.06), P(x, 2.86, z), P(x, 2.0, z), P(x, 1.94, z - 0.03), P(N - 0.01, 1.94, z - 0.05)], 0.018, 6);
    for (const u of [-0.7, 0, 0.73]) block(m, "railDark", ...spanOf(e, N - 0.01, x), 2.905, 2.935, -e * u - 0.014, -e * u + 0.014);
    for (const u of [-z, z]) block(m, "railDark", ...spanOf(e, N - 0.01, x), 2.62, 2.65, -e * u - 0.012, -e * u + 0.012);
  });
  m.scope("lamps", () => {
    for (const s of [-1, 1]) {
      const u = s * 1.13;
      drum(m, "rim", e, u, 2.4, 0.125, N - 0.01, N + 0.035, 12);
      drum(m, "rubber", e, u, 2.4, 0.09, N + 0.03, N + 0.045, 12);
      drum(m, "lampHead", e, u, 2.4, 0.066, N + 0.035, N + 0.055, 12);
      across(m, "marker", e, rect(u - 0.1, 2.58, u - 0.005, 2.65), N - 0.01, N + 0.05);
      across(m, "amber", e, rect(u + 0.005, 2.58, u + 0.1, 2.65), N - 0.01, N + 0.035);
      drum(m, "marker", e, s * 1.43, 3.0, 0.035, N - 0.02, N + 0.045, 6);
    }
    across(m, "marker", e, rect(-0.1, 2.97, 0.0, 3.045), tipAt(3) - 0.01, N + 0.06);
    across(m, "amber", e, rect(0.005, 2.97, 0.1, 3.045), tipAt(3) - 0.01, N + 0.04);
  });
  m.scope("fittings", () => {
    across(m, "fitting", e, rect(-0.3, 2.54, -0.24, 2.64), N - 0.01, N + 0.06);
    across(m, "fitting", e, rect(0.64, 2.14, 0.7, 2.26), N - 0.01, N + 0.05);
    for (const u of [-0.7, 0.77]) drum(m, "silver", e, u, 3.04, 0.022, tipAt(3.04) - 0.01, N + 0.03, 6);
    // the lip along the yellow's foot, the small step plate under it
    across(m, "yellow", e, rect(-W + 0.03, SILL - 0.004, W - 0.03, SILL + 0.03), N - 0.01, N + 0.022);
    across(m, "railDark", e, rect(-0.3, SILL - 0.02, 0.02, SILL - 0.006), N - 0.03, N + 0.035);
  });
}

/** Under the face: the raked apron with the tail lamp in its notch, the beam plate with cut corners and the side wings behind it. */
export function apron(m: MeshBuilder, e: number): void {
  const P = (x: number, y: number, u: number): Vec3 => pointOf(e, x, y, u);
  const rakeX = (y: number): number => APRON_X + ((y - APRON) * (N - APRON_X)) / (SILL - APRON);
  m.scope("apron", () => {
    sheet(m, "apronShade", [P(APRON_X, APRON, -W), P(APRON_X, APRON, W), P(rakeX(Y0), Y0, W), P(rakeX(Y0), Y0, -W)], [e, -0.5, 0]);
    sheet(m, "lower", [P(BEAM, APRON, -W), P(BEAM, APRON, W), P(APRON_X, APRON, W), P(APRON_X, APRON, -W)], [0, -1, 0]);
  });
  m.scope("tail lamp", () => {
    // on the viewer's left, upright in a dark notch of the rake
    const f = (y: number, u: number): Vec3 => P(rakeX(y) + 0.004, y, u);
    sheet(m, "groove", [f(1.55, -0.92), f(1.55, -0.56), f(1.83, -0.63), f(1.83, -1.0)], [e, -0.5, 0]);
    drum(m, "rubber", e, -0.77, 1.69, 0.095, 9.2, rakeX(1.69) + 0.035, 12);
    drum(m, "lampRed", e, -0.77, 1.69, 0.08, rakeX(1.69) + 0.02, rakeX(1.69) + 0.05, 12);
  });
  m.scope("beam plate", () => {
    const low = 0.3, cut: readonly Pt[] = [[-W, 0.56], [-1.16, low], [1.16, low], [W, 0.56], [W, APRON], [-W, APRON]];
    sheet(m, "lower", cut.map(([u, y]) => P(BEAM, y, u)), [e, 0, 0]);
    sheet(m, "underframe", cut.map(([u, y]) => P(BEAM - 0.05, y, u)), [-e, 0, 0]);
    for (const s of [-1, 1]) sheet(m, "lower", [P(BEAM, 0.56, s * W), P(BEAM, low, s * 1.16), P(BEAM - 0.05, low, s * 1.16), P(BEAM - 0.05, 0.56, s * W)], [0, -1, -e * s]);
    sheet(m, "lower", [P(BEAM, low, -1.16), P(BEAM, low, 1.16), P(BEAM - 0.05, low, 1.16), P(BEAM - 0.05, low, -1.16)], [0, -1, 0]);
  });
  m.scope("wings", () => {
    // the side walls down to the sill, and their legs narrowing to the beam plate's corner
    const back: readonly Pt[] = [[8.56, SIDE_FOOT], [8.7, 1.375], [8.78, 1.3], [9.02, 0.56]];
    for (const s of [-1, 1]) {
      const zo = s * W, zi = s * (W - 0.05), n: Vec3 = [0, 0, s], inn: Vec3 = [0, 0, -s];
      const wall = (r: readonly Pt[], both: boolean): void => {
        sheet(m, "lower", r.map(([x, y]): Vec3 => [e * x, y, zo]), n);
        if (both) sheet(m, "underframe", r.map(([x, y]): Vec3 => [e * x, y, zi]), inn);
      };
      wall([[8.56, APRON], [APRON_X, APRON], [rakeX(Y0), Y0], [8.56, Y0]], true);
      wall([back[0]!, back[1]!, [BEAM, 1.375], [BEAM, APRON], [8.56, APRON]], true);
      wall([back[1]!, back[2]!, [BEAM, 1.3], [BEAM, 1.375]], true);
      wall([back[2]!, back[3]!, [BEAM, 0.56], [BEAM, 1.3]], true);
      for (let i = 1; i < back.length; i++) {
        const a = back[i - 1]!, b = back[i]!;
        sheet(m, "underframe", [[e * a[0], a[1], zo], [e * b[0], b[1], zo], [e * b[0], b[1], zi], [e * a[0], a[1], zi]], [-e, -0.5, 0]);
      }
      sheet(m, "lower", [[e * 9.02, 0.56, zo], [e * BEAM, 0.56, zo], [e * BEAM, 0.56, zi], [e * 9.02, 0.56, zi]], [0, -1, 0]);
      // the sill back to its notch over the bogie's inner end; the notch lies farther out at the +x end
      const [a, b, c] = e > 0 ? [5.7, 6.19, 6.4] : [5.27, 5.77, 5.97];
      wall([[c, SIDE_FOOT], [8.56, SIDE_FOOT], [8.56, Y0], [c, Y0]], true);
      wall([[b, 1.521], [c, SIDE_FOOT], [c, Y0], [b, Y0]], true);
      wall([[a, 1.521], [b, 1.521], [b, Y0], [a, Y0]], true);
      sheet(m, "underframe", [[e * c, SIDE_FOOT, zo], [e * 8.56, SIDE_FOOT, zo], [e * 8.56, SIDE_FOOT, zi], [e * c, SIDE_FOOT, zi]], [0, -1, 0]);
      sheet(m, "underframe", [[e * a, 1.521, zo], [e * b, 1.521, zo], [e * b, 1.521, zi], [e * a, 1.521, zi]], [0, -1, 0]);
      sheet(m, "underframe", [[e * b, 1.521, zo], [e * c, SIDE_FOOT, zo], [e * c, SIDE_FOOT, zi], [e * b, 1.521, zi]], [0, -1, 0]);
      sheet(m, "lower", [[e * a, 1.521, zo], [e * a, Y0, zo], [e * a, Y0, zi], [e * a, 1.521, zi]], [-e, 0, 0]);
      m.scope("lifting boss", () => block(m, "underframe", ...spanOf(e, b - 0.18, b), 1.43, 1.56, ...side(s, W - 0.08, W + 0.02)));
    }
    block(m, "underframe", ...spanOf(e, 5.3, BEAM - 0.06), 1.42, Y0 + 0.01, -W + 0.06, W - 0.06);
  });
}

/** Buffers, the coupling, the hoses and cables, the corner treads and the tall plough with its peak in the middle. */
export function underFace(m: MeshBuilder, st: BodyStyle, e: number): void {
  const P = (x: number, y: number, u: number): Vec3 => pointOf(e, x, y, u);
  m.scope("buffers", () => {
    const y = 1.07;
    for (const u of [-1.11, 1.11]) {
      across(m, "gear", e, rect(u - 0.2, y - 0.2, u + 0.2, y + 0.2), BEAM - 0.01, BEAM + 0.05);
      drum(m, "gear", e, u, y, 0.155, BEAM + 0.04, 9.5, 10);
      drum(m, "steel", e, u, y, 0.11, 9.49, 9.71, 8);
      const w = 0.365, h = 0.205, t = st.octagon ? 0.1 : 0.03, low = 0.1;
      const head: Ring = [[u - w + low, y - h], [u + w - low, y - h], [u + w, y - h + low * 1.1], [u + w, y + h - t], [u + w - t, y + h], [u - w + t, y + h], [u - w, y + h - t], [u - w, y - h + low * 1.1]];
      m.scope("head", () => {
        across(m, "bufferHead", e, head, 9.69, HALF - 0.005);
        sheet(m, "gear", head.map(([a, b]) => P(9.69, b, a)), [-e, 0, 0]);
        drum(m, "bufferWear", e, u + 0.03, y + 0.01, 0.15, HALF - 0.01, HALF, 8);
      });
    }
  });
  m.scope("drawgear", () => {
    across(m, "gear", e, rect(-0.26, 0.94, 0.26, 1.2), BEAM - 0.01, BEAM + 0.03);
    across(m, "groove", e, rect(-0.13, 1.0, 0.13, 1.14), BEAM + 0.02, BEAM + 0.035);
    block(m, "gear", ...spanOf(e, BEAM, 9.44), 1.03, 1.12, -0.045, 0.045);
    block(m, "gear", ...spanOf(e, 9.38, 9.47), 1.08, 1.2, -0.04, 0.04);
    for (const s of [-1, 1]) m.rod("gear", P(9.43, 1.13, s * 0.08), P(9.46, 0.74, s * 0.09), 0.023, 5);
    m.rod("gear", P(9.46, 0.74, -0.15), P(9.46, 0.74, 0.15), 0.04, 6);
    for (const s of [-1, 1]) m.rod("gear", P(9.46, 0.74, s * 0.06), P(9.47, 0.5, s * 0.05), 0.018, 4);
    m.rod("marker", P(9.47, 0.68, 0.17), P(9.47, 0.5, 0.17), 0.022, 5);
    block(m, "railDark", ...spanOf(e, BEAM - 0.01, BEAM + 0.05), 1.36, 1.385, -e * 0.5 - 0.11, -e * 0.5 + 0.11);
  });
  m.scope("brake hoses", () => {
    for (const u of [-0.6, -0.42, 0.44, 0.58]) {
      const s = u < 0 ? -1 : 1;
      m.rod("marker", P(BEAM + 0.03, 1.02, u), P(BEAM + 0.05, 1.13, u), 0.018, 5);
      m.rod("steel", P(BEAM - 0.01, 0.98, u), P(BEAM + 0.09, 0.98, u), 0.032, 6);
      pipe(m, "hose", [P(BEAM + 0.08, 0.98, u), P(BEAM + 0.17, 0.84, u), P(BEAM + 0.27, 0.6, u - s * 0.02), P(BEAM + 0.28, 0.42, u + s * 0.1), P(BEAM + 0.2, 0.36, u + s * 0.24)], 0.025, 4);
    }
  });
  m.scope("heating cable", () => {
    // plugged in beside the right-hand buffer and looped under it
    const u = 1.38;
    across(m, "fitting", e, rect(u - 0.04, 1.32, u + 0.04, 1.5), BEAM - 0.01, BEAM + 0.09);
    across(m, "marker", e, rect(u - 0.032, 1.21, u + 0.032, 1.32), BEAM - 0.01, BEAM + 0.09);
    pipe(m, "hose", [P(BEAM + 0.06, 1.22, u), P(BEAM + 0.07, 0.96, u + 0.03), P(BEAM + 0.09, 0.66, u + 0.06), P(BEAM + 0.1, 0.44, u - 0.06), P(BEAM + 0.1, 0.38, u - 0.26), P(BEAM + 0.08, 0.5, u - 0.45), P(BEAM + 0.05, 0.72, u - 0.5), P(BEAM - 0.01, 0.84, u - 0.49)], 0.028, 5);
  });
  m.scope("treads", () => {
    for (const s of [-1, 1]) {
      const z = (a: number, b: number): [number, number] => (e * s > 0 ? [-b, -a] : [a, b]);
      block(m, "gear", ...spanOf(e, BEAM - 0.01, 9.37), 0.6, 0.63, ...z(1.12, 1.48));
      for (const u of [1.17, 1.42]) {
        const w: readonly Vec3[] = [P(BEAM, 0.6, s * u), P(9.35, 0.6, s * u), P(BEAM, 0.42, s * u)];
        sheet(m, "gear", w, [0, 0, 1]);
        sheet(m, "gear", w, [0, 0, -1]);
      }
    }
  });
  m.scope("plough", () => {
    // four facets: a peak in the middle, falling to the ends, the foot level; a keel bent forward
    const top: readonly Vec3[] = [P(9.2, 0.8, 0), P(9.2, 0.65, 0.55), P(9.17, 0.46, 1.13)];
    const foot: readonly Vec3[] = [P(9.5, 0.155, 0), P(9.43, 0.155, 0.6), P(9.3, 0.155, 1.16)];
    const mid: readonly Vec3[] = [P(9.28, 0.45, 0), P(9.25, 0.4, 0.57), P(9.19, 0.32, 1.145)];
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const v = (p: Vec3, d: number): Vec3 => [p[0] - e * d, p[1], p[2] * s];
        for (const d of [0, 0.03]) {
          const mat = d === 0 ? "plough" : "underframe", f = d === 0 ? e : -e;
          for (let i = 1; i < 3; i++) {
            m.facets(mat, [v(mid[i - 1]!, d), v(mid[i]!, d), v(top[i]!, d), v(mid[i - 1]!, d), v(top[i]!, d), v(top[i - 1]!, d)], [f, 0.05 * f, 0]);
            m.facets(mat, [v(foot[i - 1]!, d), v(foot[i]!, d), v(mid[i]!, d), v(foot[i - 1]!, d), v(mid[i]!, d), v(mid[i - 1]!, d)], [f, 0.3 * f, 0]);
          }
        }
        for (let i = 1; i < 3; i++) {
          sheet(m, "ploughEdge", [v(top[i - 1]!, 0), v(top[i]!, 0), v(top[i]!, 0.03), v(top[i - 1]!, 0.03)], [0, 1, 0]);
          sheet(m, "plough", [v(foot[i - 1]!, 0), v(foot[i]!, 0), v(foot[i]!, 0.03), v(foot[i - 1]!, 0.03)], [0, -1, 0]);
        }
        for (const [a, b] of [[foot[2]!, mid[2]!], [mid[2]!, top[2]!]] as const) sheet(m, "plough", [v(a, 0), v(b, 0), v(b, 0.03), v(a, 0.03)], [0, 0, a[2] * s]);
        for (const u of [0.5, 0.95]) block(m, "underframe", ...spanOf(e, BEAM - 0.02, 9.22), 0.32, 0.42, ...side(s, u - 0.03, u + 0.03));
      });
  });
}

// --- the roof -------------------------------------------------------------------------

/** One cab's hipped roof cover with its vents and top frame, and the horns on its front edge. */
function cabRoof(m: MeshBuilder, e: number): void {
  const P = (x: number, y: number, z: number): Vec3 => [e * x, y, z];
  const y0 = EDGE - 0.005, y1 = 4.55;
  const X0 = ROOF_X - 0.005, X1 = CAB_END, zb = ROOF_Z + 0.004;
  const xt0 = 8.77, xt1 = 7.76, zt = 0.8;
  m.scope(e > 0 ? "front cab roof" : "rear cab roof", () => {
    sheet(m, "yellow", [P(X0, y0, -zb), P(X0, y0, zb), P(xt0, y1, zt), P(xt0, y1, -zt)], [e, 1, 0]);
    sheet(m, "yellow", [P(X1, y0, -zb), P(X1, y0, zb), P(xt1, y1, zt), P(xt1, y1, -zt)], [-e, 1, 0]);
    sheet(m, "yellow", [P(xt0, y1, -zt), P(xt0, y1, zt), P(xt1, y1, zt), P(xt1, y1, -zt)], [0, 1, 0]);
    for (const s of [-1, 1]) {
      sheet(m, "yellow", [P(X0, y0, s * zb), P(X1, y0, s * zb), P(xt1, y1, s * zt), P(xt0, y1, s * zt)], [0, 1, s * 0.4]);
      // two vents in the slope, three slats in each
      const v = (x: number, t: number, d: number): Vec3 => P(x, y0 + (y1 - y0) * t + d, s * (zb - (zb - zt) * t + d * 0.4));
      for (const [a, b] of [[8.12, 8.58], [7.58, 8.03]] as const) {
        sheet(m, "groove", [v(a, 0.2, 0.004), v(b, 0.2, 0.004), v(b - 0.05, 0.85, 0.004), v(a + 0.03, 0.85, 0.004)], [0, 1, s * 0.4]);
        for (const t of [0.34, 0.56]) sheet(m, "yellowDark", [v(a + 0.02, t, 0.012), v(b - 0.03, t, 0.012), v(b - 0.03, t + 0.09, 0.012), v(a + 0.02, t + 0.09, 0.012)], [0, 1, s * 0.4]);
      }
    }
    m.scope("top frame", () => {
      block(m, "yellow", ...spanOf(e, 7.8, 8.72), y1 - 0.005, 4.595, -0.7, 0.7);
      block(m, "roofFrame", ...spanOf(e, 7.76, 8.76), 4.59, 4.62, -0.74, 0.74);
    });
    m.scope("horns", () => {
      // a big and a small trumpet on one bracket right of the headlights
      const H = (x: number, y: number, u: number): Vec3 => pointOf(e, x, y, u);
      block(m, "horn", ...spanOf(e, 8.8, 8.95), 4.38, 4.47, -e * 0.4 - 0.24, -e * 0.4 + 0.24);
      for (const [u, r, l] of [[0.22, 0.13, 0.3], [0.58, 0.075, 0.24]] as const) {
        m.rod("horn", H(8.85, 4.56, u), H(8.85 + l * 0.5, 4.56, u), 0.035, 6);
        const ring = (x: number, k: number): readonly Vec3[] => ngon(10, k, Math.PI / 10, u, 4.56).map(([a, b]) => H(x, b, a));
        plug(m, "horn", ring(8.85 + l * 0.45, 0.04), ring(8.85 + l, r), [e, 0, 0]);
        sheet(m, "groove", ring(8.85 + l + 0.003, r * 0.8), [e, 0, 0]);
        block(m, "horn", ...spanOf(e, 8.84, 8.9), 4.46, 4.55, -e * u - 0.025, -e * u + 0.025);
      }
    });
  });
}

/** The hood's roof: the intake mesh behind the -x cab, the engine hatches, the radiator fan, the lifting rings. */
export function roof(m: MeshBuilder): void {
  for (const e of [-1, 1]) cabRoof(m, e);
  m.scope("intake mesh", () => {
    block(m, "roofMesh", -7.05, -4.3, EDGE - 0.02, CROWN + 0.03, -0.92, 0.92);
    for (let i = 0; i < 9; i++) block(m, "groove", -6.85 + i * 0.29, -6.81 + i * 0.29, CROWN + 0.02, CROWN + 0.045, -0.88, 0.88);
  });
  m.scope("hatches", () => {
    block(m, "roofGrey", -3.2, 1.75, CROWN - 0.01, CROWN + 0.02, -0.5, 0.5);
    for (const x of [-1.55, 0.1]) block(m, "groove", x - 0.012, x + 0.012, CROWN + 0.01, CROWN + 0.026, -0.49, 0.49);
  });
  m.scope("radiator fan", () => {
    m.loft("roofMesh", ngon(16, 0.72, 0, 5.0, 0), CROWN - 0.01, ngon(16, 0.6, 0, 5.0, 0), CROWN + 0.2);
    m.cap("groove", ngon(16, 0.54, 0, 5.0, 0), CROWN + 0.204, true);
    m.prism("roofMesh", ngon(8, 0.14, 0, 5.0, 0), CROWN + 0.19, CROWN + 0.24);
    for (const a of [0, 1, 2]) {
      const t = (a * Math.PI) / 3, dx = Math.cos(t) * 0.58, dz = Math.sin(t) * 0.58;
      m.rod("roofMesh", [5.0 - dx, CROWN + 0.215, -dz], [5.0 + dx, CROWN + 0.215, dz], 0.014, 4);
    }
    block(m, "roofMesh", 6.18, 6.95, CROWN - 0.01, CROWN + 0.08, -0.45, 0.45);
  });
  m.scope("lifting rings", () => {
    for (const s of [-1, 1])
      for (const x of [-7.05, -4.25, -3.77, 2.58, 3.06]) {
        const y = EDGE + 0.01, r = 0.035, pts: Vec3[] = [];
        for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI * 2; pts.push([x + r * Math.sin(a), y + 0.03 - r * Math.cos(a), s * 1.13]); }
        pipe(m, "groove", pts, 0.011, 4);
      }
  });
  m.scope("roof seams", () => {
    for (const x of SEAMS) for (const s of [-1, 1]) {
      const a = (z: number, d: number): Vec3 => [x + d, lerpTable([[0.55, CROWN], [ROOF_Z, EDGE]], z) + 0.005, s * z];
      sheet(m, "groove", [a(0.56, -0.018), a(0.56, 0.018), a(ROOF_Z - 0.003, 0.018), a(ROOF_Z - 0.003, -0.018)], [0, 1, 0]);
    }
  });
}
