// CSD Be31: the two-axle coach of the Ce 3-22 series, the last of its family (from 1931, with metal window
// frames), second class "Be" from 1956. Drawn from photographs of the preserved Ce 3-2252
// (assets/csd-be31/SOURCES.md); real metres, the middle of the car at 0, +Z the photographed side.
//
// Measured: one projective fit over the 16 panel joints in three views of this side (1 px rms), scaled by the 8 m
// wheelbase lettered on the solebar; heights from the rail in the same views (168 and 185 px/m):
//   joints at -5.45 (corner), -5.03, then ten equal panels of 0.809 m from -4.19 to 3.90, 4.34, 5.09, 5.45
//   seven windows 0.71 m wide (the first 0.73, the last 0.64), y 2.16..3.08; body foot 1.13, eaves 3.33
//   vestibules 0.77 m long and 2.4 m wide under a roof that keeps its full width, so it stands 0.3 m out
//     over the doors and rounds in to the end wall; side doors 0.65 m, panes 0.48 x 0.9 m
//   wheels 0.94 m, leaf springs 2.5 m between the shackles, one queen post in the middle, 0.44 m up
//   steps 5.36..6.56 m from the middle at 0.46, 0.73 and 0.99 m; buffers 1.03 m up, 13.7 m over the heads
//   white lettering with a red shade: numerals 0.29 m, "CSD" 0.17 m, the number 0.16 m
// The left side (one square view of the whole car) repeats the joints; the window at its +X end is the
// toilet's. There is no ventilator on the roof: each window has its own under the eaves.

import { ngon, type MaterialSpec, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { Coach, lerp, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import { ccw, rods } from "./coachKit.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block, side } from "./vehicleParts.ts";

export const BE31_NUMBER = {
  number: "Be 3-2252",
  source: "the photographed Ce 3-2252 with the class letter of the second class it became in 1956 (the letter is inferred)",
} as const;

const c0 = (color: string, roughness = 0.6): MaterialSpec => ({ color, roughness });
const PALETTE: Record<string, MaterialSpec> = {
  green: c0("#237558", 0.5),
  greenDark: c0("#0e3b2d", 0.65),
  bead: c0("#206e52", 0.5),
  roof: c0("#a6a9aa", 0.75),
  roofSeam: c0("#8d9193", 0.8),
  alloy: { color: "#cdd1d3", metallic: 0.25, roughness: 0.4 },
  frosted: { color: "#c3cbcb", roughness: 0.4, glass: true },
  marking: c0("#f2f3ef", 0.5),
  shade: c0("#c8372b", 0.5),
  seam: c0("#0e3b2d", 0.8),
  enamel: c0("#b3202a", 0.35),
  brass: { color: "#b9a888", metallic: 0.3, roughness: 0.4 },
  iron: c0("#3b3e40", 0.75),
  underframe: c0("#2b2d2e", 0.85),
  bogie: c0("#3a3b3c", 0.8),
  spring: c0("#545553", 0.7),
  steel: { color: "#525455", metallic: 0.25, roughness: 0.6 },
  wheel: c0("#3f4040", 0.75),
  tread: c0("#767a7b", 0.85),
  hose: c0("#1c1d1f", 0.9),
  signalRed: c0("#d2362a", 0.5),
  valve: c0("#e0ae28", 0.5),
  lampRed: { color: "#cf3226", roughness: 0.3, lamp: { role: "tail" } },
};

/** The body's half width, the corner where the vestibule steps in, the vestibule's half width, the end wall. */
const HALF = 1.44, CORNER = 5.45, VHALF = 1.2, END = 6.22;
const FOOT = 1.13, EAVE = 3.33, CROWN = 3.8;
const HEAD = 6.84, BUFFER_Y = 1.03;
const AXLE = 4, WHEEL = 0.47;
const PITCH = 0.809;
/** The joints between the side's panels. */
const JOINTS: number[] = [-5.427, -5.03, ...Array.from({ length: 11 }, (_, k) => -4.191 + k * PITCH), 4.343, 5.087, 5.427];
/** The windows from -X to +X. */
const WINDOWS: Array<[number, number]> = [[-4.98, -4.25], [-3.34, -2.63], [-1.725, -1.013], [-0.1, 0.61], [1.525, 2.235], [3.14, 3.85], [4.395, 5.035]];
const WIN_Y: [number, number] = [2.16, 3.08];
/** A vestibule's side door and its pane, from the corner out (x). */
const DOOR: [number, number] = [5.5, 6.14], DOOR_Y: [number, number] = [1.15, 3.16];
const PANE: [number, number] = [5.59, 6.05], PANE_Y: [number, number] = [2.12, 3.02];

/** Half the roof's section from the eaves to the crown (z, y). */
const ARCH: Pt[] = [[1.5, 3.31], [1.5, 3.365], [1.43, 3.455], [1.3, 3.55], [1.1, 3.645], [0.82, 3.73], [0.45, 3.785], [0, CROWN]];
/** The roof's half width from the corner to the end wall: the brow over the doors, rounded in to the end. */
const BROW: Pt[] = [[5.55, 1.5], [5.78, 1.48], [5.96, 1.435], [6.1, 1.37], [6.18, 1.3], [END + 0.005, 1.22]];
const TIP = BROW[BROW.length - 1]!;
const roofHalf = (x: number): number => lerp(BROW, Math.abs(x));
/** The roof's outline (z, y) at x, `off` metres outside it. */
function roofLine(x: number, off = 0): Ring {
  const k = roofHalf(x) / 1.5;
  const half = ARCH.slice(1).map(([z, y]): Pt => [z * k + (off * z) / 1.5, y + off * (1 - z / 3)]);
  return [...half.map(([z, y]): Pt => [-z, y]), ...half.slice(0, -1).reverse()];
}
/** The roof's height over z at x. */
function roofY(x: number, z: number): number {
  const k = roofHalf(x) / 1.5;
  const up = ARCH.slice(1).reverse().map(([a, y]): Pt => [a * k, y]);
  return lerp(up, Math.abs(z));
}

const MAIN: Volume = { name: "main", section: [[HALF, FOOT], [-HALF, FOOT], [-HALF, EAVE], [HALF, EAVE]], plan: [[-CORNER, HALF], [CORNER, HALF]], bands: [[FOOT, EAVE, "green"]] };
const ROOF: Volume = {
  name: "roof",
  section: [...ARCH.map(([z, y]): Pt => [-z, y]), ...ARCH.slice(0, -1).reverse()],
  plan: [...BROW.map(([x, w]): Pt => [-x, w]).reverse(), ...BROW],
  bands: [[3.31, 3.9, "roof"]],
};
const vestibule = (e: number): Volume => ({
  name: "vestibule",
  section: [[VHALF, FOOT], [-VHALF, FOOT], [-VHALF, EAVE], [VHALF, EAVE]],
  plan: e > 0 ? [[CORNER, VHALF], [END, VHALF]] : [[-END, VHALF], [-CORNER, VHALF]],
  bands: [[FOOT, EAVE, "green"]],
});

/** The box from a to b metres along the car toward end e. */
const toward = (e: number, x: readonly [number, number], y: readonly [number, number]): Box => ({ x0: e > 0 ? x[0] : -x[1], x1: e > 0 ? x[1] : -x[0], y0: y[0], y1: y[1] });

/** A box on side s, z from `z0` out to `z1`; x0 and x1 in either order. */
function onSide(m: MeshBuilder, mat: string, s: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void {
  block(m, mat, Math.min(x0, x1), Math.max(x0, x1), y0, y1, ...side(s, z0, z1));
}

/** A plate in the side's plane, outline (x, y), from z0 out to z1 on side s. */
function plateOn(m: MeshBuilder, mat: string, s: number, ring: Ring, z0: number, z1: number): void {
  const [a, b] = side(s, z0, z1);
  m.sweep(mat, "z", ring, a, ring, b);
}

/** A cylinder along x, or along z on side s. */
function drum(m: MeshBuilder, mat: string, axis: "x" | "z", u: number, y: number, r: number, a: number, b: number, n = 12): void {
  const ring = ngon(n, r, Math.PI / n, u, y);
  m.sweep(mat, axis, ring, Math.min(a, b), ring, Math.max(a, b));
}

/** Lettering on side s at height z off the axis, centred at x, with its red shade down to the right when asked. */
function text(m: MeshBuilder, s: number, str: string, x: number, y: number, h: number, z: number, shade: boolean, bold = 0.16, wide = 0.55, space = 0.17): void {
  const w = h * wide, gap = h * space;
  const width = strokeWidth(str, w, gap);
  const lay = (mat: string, dx: number, dy: number, at: number, t: number) =>
    m.facets(mat, strokeText(str, x - (s * width) / 2 + s * dx, y + dy, h, w, gap, s < 0, h * t).map(([u, v]): Vec3 => [u, v, s * at]), [0, 0, s]);
  lay("marking", 0, 0, z + 0.004, bold);
  if (shade) lay("shade", h * 0.07, -h * 0.07, z + 0.002, bold);
}

/** A thin painted rectangle outline on side s. */
function boxed(m: MeshBuilder, s: number, x: number, y0: number, y1: number, half: number, z: number): void {
  const t = 0.008;
  for (const [a, b, p, q] of [[x - half, x + half, y0, y0 + t], [x - half, x + half, y1 - t, y1], [x - half, x - half + t, y0 + t, y1 - t], [x + half - t, x + half, y0 + t, y1 - t]] as const)
    m.facets("marking", [[a, p, s * z], [b, p, s * z], [b, q, s * z], [a, p, s * z], [b, q, s * z], [a, q, s * z]], [0, 0, s]);
}

/** The ventilator under the eaves over a window: a riveted plate, two scoops and the ledge below them. */
function hood(m: MeshBuilder, s: number, x: number): void {
  onSide(m, "bead", s, x - 0.215, x + 0.215, 3.135, 3.3, HALF - 0.01, HALF + 0.007);
  onSide(m, "greenDark", s, x - 0.1, x + 0.1, 3.16, 3.285, HALF, HALF + 0.018);
  onSide(m, "greenDark", s, x - 0.135, x + 0.135, 3.143, 3.158, HALF, HALF + 0.05);
  for (const d of [-0.053, 0.053]) {
    // each scoop leans out to the ledge
    const ring: Ring = [[s * (HALF + 0.012), 3.162], [s * (HALF + 0.05), 3.162], [s * (HALF + 0.05), 3.215], [s * (HALF + 0.026), 3.28], [s * (HALF + 0.012), 3.28]];
    m.sweep("green", "x", ring, x + d - 0.037, ring, x + d + 0.037);
  }
}

/** One long side: the panel joints, windows, ventilators and the lettering. */
function longSide(c: Coach, s: number): void {
  const m = c.m;
  m.scope("joints", () => {
    for (const x of JOINTS) {
      onSide(m, "bead", s, x - 0.02, x + 0.02, FOOT + 0.006, EAVE - 0.01, HALF - 0.01, HALF + 0.006);
      for (const d of [-0.023, 0.023]) {
        const [a, b, z] = [x + d - 0.0045, x + d + 0.0045, s * (HALF + 0.0085)];
        m.facets("greenDark", [[a, FOOT + 0.01, z], [b, FOOT + 0.01, z], [b, EAVE - 0.014, z], [a, FOOT + 0.01, z], [b, EAVE - 0.014, z], [a, EAVE - 0.014, z]], [0, 0, s]);
      }
    }
  });
  WINDOWS.forEach(([a, b], i) =>
    m.scope(`window ${i + 1}`, () => {
      const y0 = WIN_Y[0], y1 = WIN_Y[1];
      // the dark rebate the drop light slides in, the metal frame and its sill
      m.scope("rebate", () => c.roundPanel(MAIN, "greenDark", s, { x0: a - 0.02, x1: b + 0.02, y0: y0 - 0.015, y1: y1 + 0.03 }, 0.07, 0.002, 0.02, 2, true));
      c.window(MAIN, s, { x0: a, x1: b, y0, y1 }, { frame: "alloy", glass: i === 6 && s < 0 ? "frosted" : "glass", fw: 0.03, round: 0.05, thin: true });
      m.scope("sill", () => onSide(m, "bead", s, a - 0.03, b + 0.03, y0 - 0.04, y0 - 0.016, HALF - 0.01, HALF + 0.022));
      m.scope("pull", () => onSide(m, "alloy", s, (a + b) / 2 - 0.06, (a + b) / 2 + 0.06, y1 - 0.05, y1 - 0.038, HALF + 0.018, HALF + 0.032));
      m.scope("ventilator", () => hood(m, s, (a + b) / 2));
    }),
  );
  m.scope("class marks", () => {
    for (const x of [-2.97, 3.49]) text(m, s, "2", x, 1.56, 0.29, HALF, true, 0.18);
  });
  m.scope("running number", () => {
    text(m, s, "\u010cSD", 0.27, 1.745, 0.175, HALF, true, 0.19, 0.76, 0.2);
    text(m, s, BE31_NUMBER.number, 0.27, 1.425, 0.155, HALF, false, 0.14, 0.42, 0.13);
  });
  m.scope("tare", () => {
    text(m, s, "17 t", 0.27, 1.25, 0.075, HALF, false);
    boxed(m, s, 0.27, 1.22, 1.35, 0.13, HALF + 0.004);
  });
}

/** One vestibule's side door, its step-in corner and the brow over it. */
function entrance(c: Coach, v: Volume, e: number, s: number): void {
  const m = c.m;
  m.scope("vestibule door", () =>
    c.door(v, s, toward(e, DOOR, DOOR_Y), "green", {
      // hung on the jamb beside the body, its hinges outside: it opens out into the recess
      opens: { kind: "swing", leaves: 1, from: e > 0 ? "low" : "high", outward: true },
      leafWork: (clip) => {
        const w = clip(toward(e, PANE, PANE_Y));
        if (w) c.m.scope("window", () => c.window(v, s, w, { frame: "greenDark", fw: 0.03 }));
        c.m.scope("handle", () => {
          const x = e * 6.09;
          onSide(c.m, "brass", s, x - 0.018, x + 0.018, 1.84, 2.03, VHALF + 0.005, VHALF + 0.02);
          for (const y of [1.89, 1.97]) onSide(c.m, "alloy", s, x - e * 0.09, x + e * 0.014, y, y + 0.018, VHALF + 0.045, VHALF + 0.06);
          for (const y of [1.89, 1.97]) onSide(c.m, "alloy", s, x - 0.009, x + 0.009, y + 0.002, y + 0.016, VHALF + 0.015, VHALF + 0.05);
          onSide(c.m, "signalRed", s, x - 0.05, x + 0.03, 1.72, 1.745, VHALF + 0.008, VHALF + 0.03);
        });
      },
    }),
  );
  m.scope("hinges", () => {
    for (const y of [1.45, 2.2, 2.95]) onSide(m, "greenDark", s, e * (DOOR[0] - 0.01), e * (DOOR[0] + 0.016), y, y + 0.09, VHALF + 0.0015, VHALF + 0.034);
  });
  m.scope("corner", () => {
    // mouldings up the body's corner and the vestibule's own, the drip moulding over the door
    onSide(m, "bead", s, e * (CORNER - 0.004), e * (CORNER + 0.014), FOOT + 0.01, EAVE - 0.022, HALF - 0.05, HALF - 0.006);
    onSide(m, "bead", s, e * (END - 0.06), e * (END + 0.012), FOOT + 0.01, EAVE - 0.022, VHALF - 0.03, VHALF + 0.014);
    onSide(m, "bead", s, e * (CORNER + 0.02), e * (END - 0.065), 3.19, 3.225, VHALF - 0.01, VHALF + 0.02);
  });
  m.scope("brow", () => {
    // the underside of the roof where it stands out over the doorway
    const y = 3.307;
    const line = [[CORNER + 0.002, 1.5], ...BROW] as Pt[];
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i]!, line[i + 1]!];
      const q: Vec3[] = [[e * a[0], y, s * (VHALF + 0.001)], [e * b[0], y, s * Math.min(VHALF + 0.001, b[1] - 0.006)], [e * b[0], y, s * (b[1] - 0.005)], [e * a[0], y, s * (a[1] - 0.005)]];
      m.facets("greenDark", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, -1, 0]);
    }
  });
  m.scope("plate", () => {
    onSide(m, "enamel", s, e * 5.62, e * 5.98, 1.045, 1.122, VHALF - 0.03, VHALF - 0.005);
    text(m, s, e * s < 0 ? "\u010cSD" : "59", e * 5.8, 1.06, 0.045, VHALF - 0.006, false);
  });
}

/** The roof: its sheet joints, the rain strips over the doors, the stages and handrails over the gangways. */
function roofWork(m: MeshBuilder): void {
  m.scope("seams", () => {
    // the crown sheet's lower edge along each side, and its joints across
    for (const sd of [-1, 1]) {
      const [z, y] = [1.215, roofY(0, 1.215)];
      const q: Vec3[] = [[-5.5, y - 0.011, sd * (z + 0.019)], [5.5, y - 0.011, sd * (z + 0.019)], [5.5, y + 0.013, sd * (z - 0.019)], [-5.5, y + 0.013, sd * (z - 0.019)]].map(([u, v, w]): Vec3 => [u!, v! + 0.004, w! + sd * 0.002]);
      m.facets("roofSeam", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, 1, sd]);
    }
    for (let k = 0; k < 8; k++) {
      const x = -5.32 + k * 1.52;
      const line = roofLine(x, 0.003).filter(([z]) => Math.abs(z) < 1.25);
      for (let i = 0; i + 1 < line.length; i++) {
        const [p, q] = [line[i]!, line[i + 1]!];
        const [u, w] = [x - 0.015, x + 0.015];
        m.facets("roofSeam", [[u, p[1], p[0]], [w, p[1], p[0]], [w, q[1], q[0]], [u, p[1], p[0]], [w, q[1], q[0]], [u, q[1], q[0]]], [0, 1, 0]);
      }
    }
  });
  m.scope("rain strips", () => {
    for (const e of [-1, 1])
      for (const s of [-1, 1]) {
        const pts = ([[4.3, 1.455], [5.1, 1.41], [5.66, 1.33], [5.95, 1.25], [6.12, 1.15], [6.2, 1.02]] as Pt[]).map(([x, z]): Vec3 => [e * x, roofY(x, z) + 0.018, s * z]);
        rods(m, "roof", pts, 0.028, 4);
      }
  });
  m.scope("gable rims", () => {
    for (const e of [-1, 1]) {
      const line = roofLine(TIP[0], 0).map(([z, y]): Vec3 => [e * (END + 0.012), y, z]);
      const n = line.length;
      // closed at its two feet only
      rods(m, "roof", line.slice(0, 2), 0.016, 4);
      rods(m, "roof", line.slice(1, n - 1), 0.016, 4, false);
      rods(m, "roof", line.slice(n - 2), 0.016, 4);
    }
  });
  m.scope("stages", () => {
    for (const e of [-1, 1]) {
      // the step stage over the gangway on its two brackets, and the handrails beside it
      block(m, "iron", Math.min(e * 6.1, e * 6.52), Math.max(e * 6.1, e * 6.52), 3.855, 3.885, -0.4, 0.4);
      for (const s of [-1, 1]) {
        onSide(m, "iron", s, e * (END + 0.008), e * (END + 0.03), 3.48, 3.853, 0.35, 0.4);
        rods(m, "iron", [[e * (END + 0.03), 3.53, s * 0.375], [e * 6.49, 3.85, s * 0.375]], 0.018, 4);
        rods(m, "iron", [[e * 6.16, 3.88, s * 0.36], [e * 6.16, 4.3, s * 0.36], [e * 6.08, 4.33, s * 0.36], [e * 5.25, roofY(5.25, 0.36) - 0.01, s * 0.36]], 0.012, 4);
      }
    }
  });
}

/** An end wall: the door and its frame, the gate wings, the bridge plate, the ladder, duct and irons. */
function endWall(c: Coach, v: Volume, e: number): void {
  const m = c.m;
  const X = (d: number) => e * (END + d);
  const box = (mat: string, d0: number, d1: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), y0, y1, Math.min(z0, z1), Math.max(z0, z1));
  m.scope("gable", () => {
    const inner = roofLine(TIP[0], -0.012).map(([z, y]): Pt => [Math.max(-1.19, Math.min(1.19, z * 0.99)), y]);
    m.slab("green", [[inner[inner.length - 1]![0], EAVE - 0.03], ...inner.slice().reverse(), [inner[0]![0], EAVE - 0.03]].map(([z, y]): Vec3 => [X(0.0085), y!, z!]), [-e * 0.006, 0, 0]);
  });
  m.scope("end door", () => {
    c.door(v, e, { x0: -0.4, x1: 0.4, y0: 1.15, y1: 3.2 }, "green", { end: true });
    m.scope("window", () => c.window(v, e, { x0: -0.29, x1: 0.29, y0: 2.13, y1: 3.1 }, { end: true, frame: "greenDark", fw: 0.03 }));
    box("brass", 0.005, 0.02, 1.84, 2.03, 0.325 * e, 0.36 * e);
    box("alloy", 0.045, 0.06, 1.95, 1.968, 0.23 * e, 0.35 * e);
    box("alloy", 0.015, 0.05, 1.95, 1.968, 0.333 * e, 0.351 * e);
  });
  m.scope("frame strips", () => {
    for (const s of [-1, 1]) {
      box("bead", -0.005, 0.016, 1.15, 3.755, s * 0.425, s * 0.475);
      box("bead", -0.005, 0.016, 1.15, 3.44, s * 1.06, s * 1.1);
    }
    box("bead", -0.005, 0.03, 3.215, 3.25, -0.42, 0.42);
  });
  m.scope("gangway", () => {
    // the bridge plate, and a wing with its folded lattice gate either side of it
    m.slab("tread", ([[X(0.01), 1.2, -0.42], [X(0.5), 1.225, -0.42], [X(0.5), 1.225, 0.42], [X(0.01), 1.2, 0.42]] as Vec3[]), [0, -0.018, 0]);
    for (const s of [-1, 1]) {
      box("iron", 0.06, 0.48, 1.33, 2.42, s * 0.5, s * 0.514);
      for (const y of [1.45, 2.27]) box("iron", 0.0, 0.075, y, y + 0.05, s * 0.49, s * 0.525);
      for (let k = 0; k < 4; k++) box("iron", 0.495 + k * 0.03, 0.507 + k * 0.03, 1.3, 2.46, s * 0.47, s * 0.482);
      for (const y of [1.48, 2.2])
        for (const [p, q] of [[0, 0.1], [0.1, 0]] as const) rods(m, "iron", [[X(0.495), y + p, s * 0.497], [X(0.6), y + q, s * 0.497]], 0.007, 4);
    }
  });
  // the ladder stands at the driver's right of each end seen from the track, the step board across from it
  const l = e;
  m.scope("ladder", () => {
    const at = (t: number): [number, number] => [1.06 + t * 2.85, l * (1.2 - t * 0.5)];
    for (const d of [0.075, 0.345]) {
      const [a, b] = [at(0), at(1)];
      m.slab("iron", [[X(d - 0.018), a[0], a[1]], [X(d + 0.018), a[0], a[1]], [X(d + 0.018), b[0], b[1]], [X(d - 0.018), b[0], b[1]]], [0, 0, -l * 0.018]);
    }
    for (let k = 1; k <= 10; k++) {
      const [y, z] = at(k / 10.6);
      rods(m, "iron", [[X(0.07), y, z - l * 0.009], [X(0.35), y, z - l * 0.009]], 0.012, 4);
    }
    for (const t of [0.42, 0.86]) { const [y, z] = at(t); box("iron", 0.0, 0.07, y, y + 0.035, z - l * 0.03, z); }
  });
  m.scope("step board", () => {
    box("iron", 0.005, 0.2, 2.44, 2.465, -l * 0.72, -l * 1.13);
    for (const z of [0.78, 1.07]) rods(m, "iron", [[X(0.01), 2.29, -l * z], [X(0.17), 2.44, -l * z]], 0.012, 4);
  });
  m.scope("duct", () => {
    // the half-round cable duct beside the door, under its grey cap
    const half = (r: number, d: number): Ring => ccw(Array.from({ length: 7 }, (_, k): Pt => [X(d + r * Math.sin((k * Math.PI) / 6)), l * 0.66 + r * Math.cos((k * Math.PI) / 6)]));
    m.prism("green", half(0.095, 0.01), 1.14, 2.42);
    m.cap("green", half(0.095, 0.01), 1.14, false);
    m.loft("steel", half(0.11, 0.006), 2.405, half(0.02, 0.006), 2.56);
    m.cap("steel", half(0.11, 0.006), 2.405, false);
  });
  m.scope("lamps", () => {
    // the red end signal in its green holder at both corners, and the lamp irons under the roof
    for (const [k, z] of [-0.95, 0.95].entries()) m.scope(`lamp ${k + 1}`, () => box("lampRed", 0.05, 0.075, 1.59, 1.7, z - 0.05, z + 0.05));
    for (const z of [-0.95, 0.95]) {
      box("greenDark", 0.006, 0.0485, 1.58, 1.71, z - 0.06, z + 0.06);
      box("iron", 0.012, 0.03, 3.2, 3.46, z - 0.02, z + 0.02);
      rods(m, "iron", [[X(0.02), 3.45, z], [X(0.05), 3.56, z], [X(0.05), 3.68, z], [X(-0.02), 3.69, z]], 0.014, 4);
    }
  });
}

/** The steps and the long handrail at one corner. */
function steps(m: MeshBuilder, e: number, s: number): void {
  const board = (x0: number, x1: number, y: number, z0: number, z1: number) => {
    const ch = 0.06;
    const ring = ccw([[e * x0, s * z0], [e * x1, s * z0], [e * x1, s * (z1 - ch)], [e * (x1 - ch), s * z1], [e * (x0 + ch), s * z1], [e * x0, s * (z1 - ch)]]);
    m.prism("tread", ring, y - 0.035, y);
    m.cap("tread", ring, y - 0.035, false);
  };
  board(5.38, 6.46, 1.0, 1.0, 1.33);
  board(5.36, 6.56, 0.74, 1.16, 1.43);
  board(5.36, 6.56, 0.47, 1.25, 1.52);
  for (const x of [5.55, 6.2]) {
    rods(m, "iron", [[e * x, 0.98, s * 1.05], [e * x, 0.43, s * 1.27]], 0.02, 4);
    rods(m, "iron", [[e * x, 0.69, s * 1.15], [e * x, 0.695, s * 1.38]], 0.014, 4);
    rods(m, "iron", [[e * x, 0.42, s * 1.24], [e * x, 0.425, s * 1.47]], 0.014, 4);
  }
  m.scope("handrail", () => {
    const pts: Vec3[] = [[e * (END + 0.02), 2.33, s * 1.14], [e * (END + 0.06), 2.4, s * 1.19], [e * (END + 0.06), 2.36, s * 1.25], [e * (END + 0.01), 1.68, s * 1.33], [e * (END - 0.01), 1.3, s * 1.35], [e * (END - 0.03), 0.735, s * 1.37]];
    rods(m, "steel", pts, 0.015, 6);
  });
}

/** Buffers, headstock, draw hook with its screw coupling, and the hoses. */
function drawGear(c: Coach, e: number): void {
  const m = c.m;
  m.scope("buffers", () => {
    for (const [i, z] of [-0.875, 0.875].entries())
      m.scope(`buffer ${i + 1}`, () => {
        const ring = (r: number, n = 16): Ring => ngon(n, r, Math.PI / n, z, BUFFER_Y);
        // the dished head, its rod, and the tapered stock on its plate
        m.sweep("steel", "x", ring(0.2), e * HEAD, ring(0.225), e * (HEAD - 0.03));
        m.sweep("steel", "x", ring(0.225), e * (HEAD - 0.03), ring(0.2), e * (HEAD - 0.05));
        m.sweep("steel", "x", ring(0.05, 6), e * (HEAD - 0.05), ring(0.055, 6), e * (HEAD - 0.24));
        m.sweep("iron", "x", ring(0.1, 10), e * (HEAD - 0.2), ring(0.15, 10), e * (END + 0.07));
        m.sweep("iron", "x", ring(0.185, 8), e * (END + 0.07), ring(0.185, 8), e * (END + 0.045));
      });
  });
  m.scope("headstock", () => {
    block(m, "underframe", Math.min(e * 6.11, e * 6.27), Math.max(e * 6.11, e * 6.27), 0.86, 1.126, -1.19, 1.19);
    for (const z of [-0.62, -0.35, 0.35, 0.62]) block(m, "iron", Math.min(e * 6.265, e * 6.282), Math.max(e * 6.265, e * 6.282), 0.91, 0.938, z - 0.014, z + 0.014);
  });
  m.scope("coupling", () => {
    const x = (d: number) => e * (END + d);
    block(m, "iron", Math.min(x(0.04), x(0.07)), Math.max(x(0.04), x(0.07)), 0.9, 1.11, -0.13, 0.13);
    block(m, "steel", Math.min(x(0.06), x(0.3)), Math.max(x(0.06), x(0.3)), 0.985, 1.045, -0.03, 0.03);
    // the hook: up at its tip, open above
    const hook: Ring = [[x(0.27), 0.95], [x(0.42), 0.95], [x(0.46), 1.0], [x(0.46), 1.09], [x(0.42), 1.09]];
    const sweepZ = (ring: Ring) => m.sweep("steel", "z", ring, -0.026, ring, 0.026);
    sweepZ([hook[0]!, hook[1]!, [x(0.4), 1.0], [x(0.27), 1.0]]);
    sweepZ([hook[1]!, hook[2]!, hook[3]!, hook[4]!, [x(0.4), 1.0]]);
    // the screw coupling hangs from the shank: links, the screw and its handle
    for (const z of [-0.055, 0.055]) rods(m, "steel", [[x(0.24), 1.01, z], [x(0.28), 0.74, z]], 0.015, 5);
    rods(m, "steel", [[x(0.24), 1.01, -0.07], [x(0.24), 1.01, 0.07]], 0.02, 5);
    rods(m, "steel", [[x(0.28), 0.74, -0.08], [x(0.28), 0.74, 0.08]], 0.026, 5);
    rods(m, "steel", [[x(0.28), 0.74, 0], [x(0.3), 0.5, 0]], 0.02, 5);
    rods(m, "steel", [[x(0.3), 0.52, -0.08], [x(0.3), 0.52, 0.08]], 0.026, 5);
    rods(m, "steel", [[x(0.3), 0.52, -0.06], [x(0.25), 0.3, -0.045], [x(0.25), 0.3, 0.045], [x(0.3), 0.52, 0.06]], 0.016, 5);
    rods(m, "steel", [[x(0.29), 0.63, 0], [x(0.33), 0.63, 0.16]], 0.013, 4);
  });
  m.scope("hoses", () => {
    const x = (d: number) => e * (END + d);
    for (const z of [-0.4, 0.4]) {
      const k = Math.sign(z);
      rods(m, "signalRed", [[x(0.03), 0.9, z], [x(0.13), 0.9, z]], 0.034, 6);
      rods(m, "signalRed", [[x(0.08), 0.92, z], [x(0.09), 1.05, z + k * 0.06]], 0.013, 4);
      rods(m, "hose", [[x(0.13), 0.9, z], [x(0.24), 0.78, z + k * 0.03], [x(0.26), 0.55, z + k * 0.04], [x(0.19), 0.37, z - k * 0.03], [x(0.1), 0.34, z - k * 0.12]], 0.025, 4);
      rods(m, "signalRed", [[x(0.1), 0.34, z - k * 0.12], [x(0.08), 0.36, z - k * 0.19]], 0.032, 5);
    }
    // the heating pipe's thicker hose, its yellow valve
    rods(m, "hose", [[x(0.0), 0.84, e * 0.62], [x(0.16), 0.76, e * 0.62], [x(0.2), 0.5, e * 0.6], [x(0.12), 0.34, e * 0.52]], 0.034, 5);
    rods(m, "steel", [[x(0.12), 0.34, e * 0.52], [x(0.07), 0.34, e * 0.46]], 0.042, 6);
  });
}

/** The steel frame: channel solebars with the floor's brackets, cross members, truss rods, boxes and lettering. */
function frame(m: MeshBuilder): void {
  m.scope("floor", () => {
    block(m, "underframe", -CORNER + 0.02, CORNER - 0.02, 1.1, 1.126, -1.415, 1.415);
    for (const e of [-1, 1]) block(m, "underframe", Math.min(e * (CORNER - 0.018), e * 6.108), Math.max(e * (CORNER - 0.018), e * 6.108), 1.102, 1.124, -1.18, 1.18);
  });
  for (const s of [-1, 1])
    m.scope(s > 0 ? "right solebar" : "left solebar", () => {
      onSide(m, "underframe", s, -6.105, 6.105, 0.885, 1.098, 1.04, 1.06);
      onSide(m, "underframe", s, -6.105, 6.105, 0.868, 0.886, 1.0, 1.12);
      // the brackets under the overhanging floor, at every second joint
      for (const x of [-4.9, -3.38, -1.76, -0.15, 1.47, 3.09, 4.9]) {
        onSide(m, "underframe", s, x - 0.02, x + 0.02, 0.887, 1.098, 1.055, 1.075);
        rods(m, "underframe", [[x, 0.91, s * 1.07], [x, 1.095, s * 1.37]], 0.018, 4);
        onSide(m, "iron", s, x + 0.1, x + 0.126, 0.975, 1.001, 1.05, 1.07);
      }
      text(m, s, "80", -2.55 * s, 0.95, 0.07, 1.061, false, 0.14);
      boxed(m, s, -2.55 * s, 0.925, 1.045, 0.085, 1.064);
      text(m, s, "Br.v. 13 t", -0.75 * s, 0.965, 0.06, 1.061, false, 0.13);
      text(m, s, "8 B", 4.55 * s, 0.965, 0.06, 1.061, false, 0.13);
      boxed(m, s, 4.55 * s, 0.945, 1.045, 0.085, 1.064);
    });
  m.scope("cross members", () => {
    for (const x of [-5.3, -2.75, -0.9, 0.9, 2.75, 5.3]) block(m, "underframe", x - 0.04, x + 0.04, 0.87, 1.099, -1.039, 1.039);
    for (const z of [-0.35, 0.35]) block(m, "underframe", -6.1, 6.1, 0.9, 1.097, z - 0.035, z + 0.035);
  });
  m.scope("truss rods", () => {
    for (const s of [-1, 1]) {
      rods(m, "iron", [[-2.45, 0.85, s * 1.09], [0, 0.47, s * 1.09], [2.45, 0.85, s * 1.09]], 0.024, 6);
      for (const x of [-2.45, 2.45]) onSide(m, "iron", s, x - 0.06, x + 0.06, 0.8, 0.87, 1.05, 1.125);
      onSide(m, "iron", s, -0.022, 0.022, 0.47, 0.87, 1.068, 1.112);
      onSide(m, "iron", s, -0.055, 0.055, 0.43, 0.5, 1.055, 1.125);
    }
    block(m, "iron", -0.02, 0.02, 0.45, 0.485, -1.06, 1.06);
  });
  m.scope("battery box", () => {
    block(m, "bogie", -2.3, -1.05, 0.25, 0.79, 0.42, 1.03);
    onSide(m, "iron", 1, -2.33, -1.02, 0.79, 0.815, 0.4, 1.05);
    for (const x of [-2.1, -1.68, -1.26]) onSide(m, "iron", 1, x - 0.02, x + 0.02, 0.27, 0.8, 1.025, 1.045);
    for (const x of [-2.36, -0.99]) onSide(m, "iron", 1, x - 0.02, x + 0.02, 0.24, 0.87, 0.95, 1.02);
  });
  m.scope("dynamo", () => {
    drum(m, "steel", "z", -2.1, 0.5, 0.19, -1.0, -0.5, 14);
    drum(m, "iron", "z", -2.1, 0.5, 0.07, -1.03, -0.99, 8);
    drum(m, "iron", "z", -2.1, 0.5, 0.12, -0.5, -0.4, 12);
    // its hanger, the belt tensioner's arms and spring, the belt to the pulley on the axle
    block(m, "iron", -2.14, -2.06, 0.64, 0.88, -0.86, -0.64);
    for (const z of [-0.9, -0.6]) rods(m, "iron", [[-2.0, 0.87, z], [-1.72, 0.66, z], [-1.62, 0.44, z]], 0.02, 4);
    drum(m, "spring", "x", -0.75, 0.44, 0.045, -1.91, -1.66, 8);
    for (const y of [0.385, 0.615]) m.slab("hose", ([[-2.1, y, -0.49], [-4.0, 0.47 + (y - 0.5) * 1.3, -0.49], [-4.0, 0.47 + (y - 0.5) * 1.3, -0.41], [-2.1, y, -0.41]] as Vec3[]), [0, -0.008, 0]);
  });
  m.scope("drain pipes", () => {
    // under the toilet, on the left side only
    for (const x of [4.62, 3.68]) {
      const ring = ngon(10, 0.085, 0, x, -1.24);
      m.prism("steel", ring, 0.45, 1.101);
      m.cap("underframe", ring, 0.45, false);
    }
  });
  m.scope("heating valves", () => {
    for (const s of [-1, 1]) {
      const x = s * 5.06;
      rods(m, "iron", [[x, 1.09, s * 1.2], [x, 0.98, s * 1.2]], 0.035, 6);
      rods(m, "valve", [[x, 0.985, s * 1.2], [x, 0.87, s * 1.2]], 0.03, 6);
      block(m, "iron", x - 0.055, x + 0.055, 0.975, 0.995, s * 1.2 - 0.055, s * 1.2 + 0.055);
    }
  });
}

/** The wheelset, its axle guards, box and leaf spring with the shackles, and the brake blocks. */
function axle(c: Coach, x: number): void {
  const m = c.m;
  const ay = WHEEL * Math.cos(Math.PI / 24);
  m.scope("wheelset", () => c.wheelset(x, WHEEL));
  m.scope("wheel faces", () => {
    for (const s of [-1, 1]) {
      const hub = ngon(12, 0.13, 0, x, ay);
      const [a, b] = side(s, 0.81, 0.86);
      m.sweep("wheel", "z", hub, a, hub, b);
      // the flange behind the tread
      const fl = ngon(16, WHEEL + 0.026, Math.PI / 16, x, ay);
      const keep = fl.filter(([, y]) => y > 0.02);
      const [p, q] = side(s, 0.64, 0.664);
      m.sweep("steel", "z", keep, p, keep, q);
    }
  });
  m.scope("axle guards", () => {
    for (const s of [-1, 1]) {
      for (const d of [-1, 1]) {
        // the upright leg and the raking one, joined at the box
        plateOn(m, "bogie", s, [[x + d * 0.2, 0.25], [x + d * 0.265, 0.25], [x + d * 0.265, 0.872], [x + d * 0.2, 0.872]], 0.88, 0.9);
        plateOn(m, "bogie", s, [[x + d * 0.27, 0.44], [x + d * 0.27, 0.56], [x + d * 0.5, 0.872], [x + d * 0.58, 0.872]], 0.882, 0.898);
      }
      onSide(m, "bogie", s, x - 0.28, x + 0.28, 0.22, 0.255, 0.872, 0.91);
      // the axle box, its bolted cover and the tell-tale
      onSide(m, "steel", s, x - 0.165, x + 0.165, 0.3, 0.62, 0.9, 1.15);
      plateOn(m, "steel", s, ngon(8, 0.185, Math.PI / 8, x, ay), 1.15, 1.175);
      plateOn(m, "bogie", s, ngon(6, 0.05, 0, x, ay - 0.03), 1.175, 1.2);
      for (const d of [-0.125, 0.125]) plateOn(m, "iron", s, ngon(4, 0.022, 0, x + d, ay + d), 1.17, 1.19);
    }
  });
  m.scope("springs", () => {
    for (const s of [-1, 1]) {
      const bow = (u: number) => 0.055 * (u / 1.22) ** 2;
      for (let k = 0; k < 6; k++) {
        // the leaves, the longest on top, each a little shorter, bowed up to the shackles
        const half = 1.22 - k * 0.17;
        const y = 0.8 - k * 0.025;
        const us = k < 2 ? [-half, -half / 2, 0, half / 2, half] : [-half, 0, half];
        for (let i = 0; i + 1 < us.length; i++) {
          const [a, b] = [us[i]!, us[i + 1]!];
          plateOn(m, k % 2 ? "bogie" : "spring", s, [[x + a, y + bow(a) - 0.023], [x + b, y + bow(b) - 0.023], [x + b, y + bow(b)], [x + a, y + bow(a)]], 0.985 + (k % 2) * 0.002, 1.075 - (k % 2) * 0.004);
        }
      }
      onSide(m, "steel", s, x - 0.07, x + 0.07, 0.615, 0.825, 0.975, 1.09);
      for (const d of [-1, 1]) {
        const e = x + d * 1.25;
        // the eye, the swinging shackle, and the bracket with its tension screw
        plateOn(m, "steel", s, ngon(6, 0.032, 0, e, 0.845), 0.97, 1.13);
        for (const z of [1.098]) m.slab("steel", [[e - d * 0.03, 0.87, s * (z + 0.022)], [e + d * 0.03, 0.88, s * (z + 0.022)], [e + d * 0.11, 0.69, s * (z + 0.022)], [e + d * 0.045, 0.67, s * (z + 0.022)]], [0, 0, -s * 0.022]);
        plateOn(m, "steel", s, ngon(6, 0.032, 0, e + d * 0.07, 0.7), 0.94, 1.13);
        onSide(m, "iron", s, e + d * 0.02, e + d * 0.12, 0.5, 0.67, 0.985, 1.075);
        plateOn(m, "iron", s, [[e + d * 0.105, 0.56], [e + d * 0.105, 0.68], [e + d * 0.2, 0.872], [e + d * 0.28, 0.872]], 0.99, 1.07);
        m.prism("steel", ngon(6, 0.045, 0, e + d * 0.07, s * 1.03), 0.43, 0.502);
        m.cap("steel", ngon(6, 0.045, 0, e + d * 0.07, s * 1.03), 0.43, false);
        rods(m, "steel", [[e + d * 0.07, 0.435, s * 1.03], [e + d * 0.07, 0.36, s * 1.03]], 0.022, 6);
      }
    }
  });
  m.scope("brakes", () => {
    for (const d of [-1, 1]) {
      for (const s of [-1, 1]) {
        // the block against the tread, its holder and hanger
        plateOn(m, "iron", s, [[x + d * 0.485, 0.35], [x + d * 0.54, 0.35], [x + d * 0.54, 0.64], [x + d * 0.52, 0.64], [x + d * 0.487, 0.5]], 0.685, 0.79);
        plateOn(m, "steel", s, [[x + d * 0.535, 0.4], [x + d * 0.6, 0.43], [x + d * 0.6, 0.57], [x + d * 0.535, 0.61]], 0.7, 0.775);
        rods(m, "iron", [[x + d * 0.58, 0.56, s * 0.8], [x + d * 0.5, 0.88, s * 0.8]], 0.017, 4);
      }
      rods(m, "iron", [[x + d * 0.58, 0.46, -0.84], [x + d * 0.58, 0.46, 0.84]], 0.025, 6);
    }
  });
}

/** The brake cylinder, the reservoirs and the pull rods. */
function brakeGear(m: MeshBuilder): void {
  drum(m, "bogie", "x", 0.18, 0.7, 0.17, 0.55, 1.1, 14);
  drum(m, "iron", "x", 0.18, 0.7, 0.19, 0.5, 0.55, 14);
  drum(m, "underframe", "x", -0.45, 0.67, 0.18, 0.75, 1.75, 14);
  for (const x of [0.95, 1.55]) block(m, "iron", x - 0.02, x + 0.02, 0.8, 0.89, -0.55, -0.35);
  rods(m, "iron", [[0.5, 0.7, 0.18], [0.3, 0.7, 0.18]], 0.025, 6);
  for (const x of [0.3, 1.3]) rods(m, "iron", [[x, 0.72, 0.25], [x, 0.5, -0.12]], 0.022, 4);
  rods(m, "iron", [[0.3, 0.52, -0.08], [-3.4, 0.46, 0]], 0.02, 5);
  rods(m, "iron", [[1.3, 0.52, -0.08], [3.4, 0.46, 0]], 0.02, 5);
  // the main pipe along the frame, and the release pull with its red grip
  rods(m, "iron", [[-6.15, 0.84, 0.25], [6.15, 0.84, 0.25]], 0.022, 5);
  for (const s of [-1, 1]) {
    rods(m, "signalRed", [[0.75, 0.86, s * 1.075], [0.75, 0.68, s * 1.075]], 0.011, 4);
    onSide(m, "signalRed", s, 0.73, 0.77, 0.64, 0.68, 1.068, 1.082);
  }
}

export function csdBe31(): MeshBuilder {
  const c = new Coach(PALETTE, 0);
  const m = c.m;
  const ends = [-1, 1].map((e) => ({ e, v: vestibule(e) }));
  // the vestibule doors open through doorways onto the vestibule's floor
  for (const { e, v } of ends) v.openings = [1, -1].map((s) => c.doorOpening(s, toward(e, DOOR, DOOR_Y)));
  m.scope("body", () => {
    m.scope("main", () => c.volume(MAIN));
    m.scope("vestibules", () => ends.forEach(({ v }) => c.volume(v)));
    m.scope("roof", () => c.volume(ROOF));
    m.scope("roof fittings", () => roofWork(m));
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        longSide(c, s);
        for (const { e, v } of ends) m.scope(`entrance ${e > 0 ? 2 : 1}`, () => entrance(c, v, e, s));
      });
  });
  for (const { e, v } of ends)
    m.scope(e > 0 ? "front end" : "rear end", () => {
      endWall(c, v, e);
      m.scope("steps", () => { for (const s of [-1, 1]) steps(m, e, s); });
      drawGear(c, e);
    });
  m.scope("underframe", () => {
    frame(m);
    m.scope("brake gear", () => brakeGear(m));
  });
  m.scope("running gear", () => {
    m.scope("axle 1", () => axle(c, -AXLE));
    m.scope("axle 2", () => axle(c, AXLE));
  });
  return m;
}

/** What the distant model is made of (coachLod in lodClassic.ts records these calls). */
export function csdBe31Far(): MeshBuilder {
  const c = new Coach(PALETTE, 0);
  const arch: Pt[] = [[1.5, 3.31], [1.3, 3.55], [0.6, CROWN]];
  c.volume(MAIN);
  for (const e of [-1, 1]) {
    const v = vestibule(e);
    c.volume(v);
    c.window(v, e, { x0: -0.29, x1: 0.29, y0: 2.13, y1: 3.1 }, { end: true });
  }
  c.volume({ ...ROOF, section: [...arch.map(([z, y]): Pt => [-z, y]), ...arch.slice().reverse()], plan: [[-TIP[0], TIP[1]], [-5.95, 1.5], [5.95, 1.5], [TIP[0], TIP[1]]] });
  for (const s of [1, -1]) {
    for (const [a, b] of WINDOWS) c.window(MAIN, s, { x0: a, x1: b, y0: WIN_Y[0], y1: WIN_Y[1] });
  }
  c.axle(-AXLE, WHEEL, 0.9);
  c.axle(AXLE, WHEEL, 0.9);
  return c.m;
}
