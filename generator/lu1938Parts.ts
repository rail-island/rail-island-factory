// London Underground's 1938 tube stock on the series kit (shinkansen.ts): the cars. The low tube
// profile leaning in to the shoulder with the roof's half ellipse over it, three bays of four windows
// with hinged quarterlights in two of each, two double doors and a single one near each inner end,
// every doorway cut up into the roof under its own rain hood; the inner end walls with their rounded
// corners; and under the red the black solebar, the bogies with the pale shoe beam and the equipment
// that made the type (the first tube stock without an equipment room behind the cab). The cab end is
// lu1938Face.ts. Measured on the photographs in assets/lu-1938-stock/; see docs/models/uk-trains.md.
//
// Along the car d runs from the body's +X end: an end car's from the face's join, JOIN behind its tip.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { ngon } from "./meshBuilder.ts";
import { coil } from "./cd163.ts";
import { bogieGeometry } from "./dieselParts.ts";
import { ARC, CROWN, HALF_W, JOIN, LEAN, RED_FOOT, SHOULDER, TUBE_FACE } from "./lu1938Face.ts";
import { c, NO_NOSE } from "./seriesHelpers.ts";
import type { SeriesLayout, ShinkansenSeries } from "./shinkansen.ts";
import { crownPane, sideDecal, sideLettering, sidePanel, type SliceBody } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { block } from "./vehicleParts.ts";

/** The door sill and head, and the leaves' glass; the windows' sill and head. */
const TUBE_DOOR = [0.68, 2.185, 1.55, 2.16] as const;
const TUBE_WINDOW = [1.53, 2.17] as const;
/** A window pane, the pillar between two, and from a bay's end to the middle of the double doors beside it. */
const PANE = 0.7, PILLAR = 0.07, GAP = 0.92;
const BAY = 4 * PANE + 3 * PILLAR;
/** Half a double doorway, and a single one, each within its frame. */
const LEAF = 0.7;

/** A bay's four windows from d. */
const bay = (d: number): Array<[number, number]> => Array.from({ length: 4 }, (_, i): [number, number] => [d + i * (PANE + PILLAR), d + i * (PANE + PILLAR) + PANE]);
/** The two leaves of a double door about c, parting in the middle. */
const pair = (at: number): Array<[number, number, number]> => [[at - LEAF, at, -1], [at, at + LEAF, 1]];

/** The first bay's front edge: behind the cab door, and behind a trailer's end door. */
const END_BAY = 1.4 - JOIN, MID_BAY = 1.145;
const doorsAt = (d: number): readonly [number, number] => [d + BAY + GAP, d + 2 * BAY + 3 * GAP];
const bays = (d: number): Array<[number, number]> => [...bay(d), ...bay(d + BAY + 2 * GAP), ...bay(d + 2 * BAY + 4 * GAP)];
/** The bodies' lengths (an end car's from the join), and the trailing doors. */
const END_BODY = 15.5 - JOIN, MID_BODY = 15.0;
const END_DOOR = [END_BODY - 1.25, END_BODY - 0.55] as const;
const MID_DOORS = [0.32, 1.02] as const;

export const TUBE_LAYOUT: { end: SeriesLayout; middle: SeriesLayout } = {
  end: {
    doors: [...pair(doorsAt(END_BAY)[0]), ...pair(doorsAt(END_BAY)[1]), [END_DOOR[0], END_DOOR[1], -1]],
    windows: bays(END_BAY),
  },
  middle: {
    doors: [[MID_DOORS[0], MID_DOORS[1], 1], ...pair(doorsAt(MID_BAY)[0]), ...pair(doorsAt(MID_BAY)[1]), [MID_BODY - MID_DOORS[1], MID_BODY - MID_DOORS[0], -1]],
    windows: bays(MID_BAY),
  },
};

/** The numbers of the museum's set: 10012 leads (the A end), 012256 its trailer. */
const TRAILER = "012256";

/** The cab door behind the face (d from the join, so below zero): its span and its window's. */
const CAB_DOOR = [0.5 - JOIN, 1.12 - JOIN] as const;
const CAB_WINDOW = [0.65 - JOIN, 0.96 - JOIN] as const;

function cabSide(m: MeshBuilder, b: SliceBody, X: (d: number) => number): void {
  const [a, e] = CAB_DOOR, [g, h] = CAB_WINDOW;
  for (const s of [1, -1]) {
    sidePanel(m, b, X, s, "gutter", 0.47 - JOIN, -0.002, SHOULDER - 0.018, SHOULDER - 0.002, 0.014, 0.016);
    for (const d of [a, e]) sidePanel(m, b, X, s, "seam", d - 0.008, d + 0.008, 0.69, 2.19, 0.003, 0.008);
    sidePanel(m, b, X, s, "winFrame", g - 0.02, h + 0.02, 1.53, 2.15, 0.004, 0.012);
    sidePanel(m, b, X, s, "glass", g, h, 1.55, 2.13, 0.009, 0.004);
    sidePanel(m, b, X, s, "black", a - 0.09, a - 0.045, 1.33, 1.48, 0.016, 0.025);
    sidePanel(m, b, X, s, "step", a, e, 0.635, 0.66, 0.014, 0.05);
  }
}

/** The half width of the roof's arc at a height over the shoulder. */
const roofZ = (y: number): number => HALF_W * LEAN * Math.sqrt(Math.max(0, 1 - ((y - SHOULDER) / (CROWN - SHOULDER)) ** 2));
/** The doorway's head up in the roof, and the rain hood's over it. */
export const DOOR_ROOF = 2.6;
const HOOD = 2.74;

/** A raised lip on the roof from height ya to yb and d0 to d1, h proud of the arc, closed all round and sunk into it. */
function ridge(m: MeshBuilder, X: (d: number) => number, s: number, mat: string, d0: number, d1: number, ya: number, yb: number, h: number): void {
  const at = (d: number, y: number, up: number): Vec3 => {
    const z = roofZ(y), nz = z / (HALF_W * LEAN) ** 2, ny = (y - SHOULDER) / (CROWN - SHOULDER) ** 2, l = Math.hypot(nz, ny);
    return [X(d), y + (ny / l) * up, s * (z + (nz / l) * up)];
  };
  const quad = (a: Vec3, b: Vec3, c0: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c0, a, c0, d], n);
  const [z0, z1] = [roofZ(ya), roofZ(yb)], dy = yb - ya, dz = z0 - z1, deep = -0.02;
  quad(at(d0, ya, h), at(d1, ya, h), at(d1, yb, h), at(d0, yb, h), [0, dz, s * dy]);
  quad(at(d0, ya, deep), at(d1, ya, deep), at(d1, ya, h), at(d0, ya, h), [0, -dy, s * dz]);
  quad(at(d0, yb, deep), at(d1, yb, deep), at(d1, yb, h), at(d0, yb, h), [0, dy, -s * dz]);
  for (const [d, e] of [[d0, d1], [d1, d0]] as const) quad(at(d, ya, deep), at(d, yb, deep), at(d, yb, h), at(d, ya, h), [Math.sign(X(d) - X(e)), 0, 0]);
}

/** A doorway cut up into the roof: the leaves' red over the shoulder, the frame, the gutter across the top and the hood's arch above it. */
function roofDoor(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, d0: number, d1: number, seam: number | null): void {
  const eave = HALF_W * LEAN, z0 = roofZ(DOOR_ROOF);
  const strip = (mat: string, a: number, e: number, za: number, ze: number, proud: number) => crownPane(m, b, X, s, mat, [Math.max(0, a), Math.min(b.length, e)], [za, ze], proud);
  strip("ltRed", d0 - 0.06, d1 + 0.06, z0, eave * 0.9995, 0.003);
  for (const d of [d0 - 0.03, d1 + 0.03]) strip("gutter", d - 0.018, d + 0.018, z0, eave * 0.9995, 0.009);
  if (seam !== null) strip("rubber", seam - 0.03, seam + 0.03, z0, eave * 0.9995, 0.009);
  // the gutter across the doorway's head, and the hood over it: an arch, its ends stepping down to the eave
  ridge(m, X, s, "gutter", d0 - 0.09, d1 + 0.09, DOOR_ROOF, DOOR_ROOF + 0.022, 0.018);
  ridge(m, X, s, "ltRoof", d0 - 0.06, d1 + 0.06, HOOD - 0.03, HOOD, 0.032);
  strip("gutter", d0 - 0.06, d1 + 0.06, roofZ(HOOD - 0.03) + 0.002, roofZ(HOOD - 0.045), 0.007);
  for (const [k, d] of [[-1, d0], [1, d1]] as const) {
    const leg = (mat: string, a: number, e: number, y0: number, y1: number, proud: number) => strip(mat, Math.min(d + k * a, d + k * e), Math.max(d + k * a, d + k * e), roofZ(y1), roofZ(y0), proud);
    leg("gutter", 0.062, 0.13, HOOD - 0.065, HOOD - 0.03, 0.007);
    leg("gutter", 0.13, 0.16, 2.28, HOOD - 0.066, 0.007);
  }
}

/** The roof's transverse seams between its sheets: their pitch and width. */
const SEAM_PITCH = 1.16, SEAM_W = 0.014;

function bodyDetail(m: MeshBuilder, b: SliceBody, X: (d: number) => number, end: boolean): void {
  const l = end ? TUBE_LAYOUT.end : TUBE_LAYOUT.middle, first = end ? END_BAY : MID_BAY;
  const [y0, y1] = TUBE_WINDOW;
  const [da, db] = doorsAt(first);
  // the solo doors: the trailing one, and a trailer's leading one
  const single = l.doors.filter((_, i) => (end ? i === 4 : i === 0 || i === 5));
  for (const s of [1, -1]) {
    m.scope("quarterlights", () => {
      // the hinged top lights: the middle two of each bay, and the front one behind the cab
      l.windows.forEach(([a, e], i) => {
        if (i % 4 === 3 || (i % 4 === 0 && !(end && i === 0))) return;
        sidePanel(m, b, X, s, "topLight", a + 0.045, e - 0.045, y1 - 0.2, y1 - 0.045, 0.02, 0.006);
        sidePanel(m, b, X, s, "sill", a + 0.045, e - 0.045, y1 - 0.215, y1 - 0.2, 0.022, 0.008);
      });
    });
    m.scope("window sills", () => { for (const k of [0, 4, 8]) sidePanel(m, b, X, s, "sill", l.windows[k]![0], l.windows[k + 3]![1], y0 - 0.014, y0, 0.012, 0.014); });
    m.scope("rain strip", () => {
      // along the shoulder, broken at the doorways
      const cuts = [...single.map(([a, e]): [number, number] => [a - 0.06, e + 0.06]), ...[da, db].map((q): [number, number] => [q - LEAF - 0.06, q + LEAF + 0.06])].sort((p, q) => p[0] - q[0]);
      let from = 0;
      for (const [a, e] of [...cuts, [b.length - 0.2, 0] as [number, number]]) { if (a > from + 0.02) sidePanel(m, b, X, s, "gutter", from, a, SHOULDER - 0.018, SHOULDER - 0.002, 0.014, 0.016); from = e; }
    });
    m.scope("roof doorways", () => {
      for (const q of [da, db]) roofDoor(m, b, X, s, q - LEAF, q + LEAF, q);
      for (const [a, e] of single) roofDoor(m, b, X, s, a, e, null);
    });
    m.scope("door posts", () => {
      // the dark strip a single door closes against, and the pressed foot of every leaf
      for (const [a, e, slide] of single) { const d = slide > 0 ? a : e; sidePanel(m, b, X, s, "rubber", d - 0.03, d + 0.03, 0.69, SHOULDER - 0.01, 0.013, 0.02); }
    });
    m.scope("door steps", () => {
      for (const q of [da, db]) sidePanel(m, b, X, s, "step", q - LEAF - 0.1, q + LEAF + 0.1, 0.635, 0.66, 0.014, 0.05);
      for (const [a, e] of single) sidePanel(m, b, X, s, "step", a - 0.05, e + 0.05, 0.635, 0.66, 0.014, 0.05);
    });
    // the red of the end walls comes round onto the roof
    m.scope("end rims", () => { for (const [a, e] of end ? [[b.length - 0.22, b.length]] as const : [[0, 0.22], [b.length - 0.22, b.length]] as const) crownPane(m, b, X, s, "ltRed", [a, e], [0, HALF_W * LEAN * 0.9995], 0.003); });
    m.scope("roof seams", () => {
      const n = Math.floor((b.length - 0.6) / SEAM_PITCH), start = (b.length - (n - 1) * SEAM_PITCH) / 2;
      const doors = [...[da, db].map((q): [number, number] => [q - LEAF, q + LEAF]), ...single.map(([a, e]): [number, number] => [a, e])];
      for (let i = 0; i < n; i++) {
        const d = start + i * SEAM_PITCH;
        // over a doorway only above its hood
        const over = doors.some(([a, e]) => d > a - 0.22 && d < e + 0.22);
        crownPane(m, b, X, s, "roofSeam", [d - SEAM_W / 2, d + SEAM_W / 2], [0, over ? roofZ(HOOD) - 0.05 : HALF_W * LEAN * 0.99], 0.003);
      }
    });
    m.scope("lettering", () => {
      // a little behind the middle bay's centre
      const mid = first + BAY + 2 * GAP + BAY / 2 + 0.3;
      const w = 0.07, gap = 0.032, half = strokeWidth("LONDON TRANSPORT", w, gap) / 2, dir = Math.sign(X(0) - X(1));
      sideDecal(m, b, X, s, "lettering", strokeText("LONDON TRANSPORT", -half, 1.17, 0.1, w, gap, false, 0.013).map(([u, v]): Pt => [mid - dir * s * u, v]), 0.006);
      sidePanel(m, b, X, s, "lettering", mid - half, mid + half, 1.132, 1.143, 0.005, 0.006);
      if (!end) sideLettering(m, b, X, s, TRAILER, first + BAY / 2, 1.18, 0.095, "lettering", 0.006);
    });
  }
}

/** The corner radius of an inner end in plan; how far its roof edge falls. */
const END_R = 0.2;
/** The body with its inner ends' corners rounded in plan and the roof's edge rolled down over them. */
function roundedEnds(b: SliceBody, end: boolean): SliceBody {
  const L = b.length;
  // the distance to the nearest inner end
  const off = (d: number) => (end ? L - d : Math.min(d, L - d));
  const back = (d: number) => { const t = Math.min(1, Math.max(0, off(d) / END_R)); return 1 - Math.sqrt(1 - (1 - t) ** 2); };
  const steps = [0, 0.012, 0.05, 0.11, END_R];
  const extra = [...steps.map((t) => L - t), ...(end ? [] : steps)];
  const all = [...b.stations, ...extra].map((d) => Math.round(d * 1000) / 1000);
  return {
    ...b,
    w: (d) => b.w(d) - END_R * back(d), wa: (d) => b.wa(d) - END_R * back(d), wl: (d) => b.wl(d) - END_R * back(d),
    C: (d) => b.C(d) - 0.07 * back(d),
    stations: all.filter((d, i) => all.indexOf(d) === i).sort((p, q) => p - q),
  };
}

/** An inner end wall: the communicating door between two small lights, and the handrails on its corners. */
function endWall(m: MeshBuilder, b: SliceBody, X: (d: number) => number, d: number): void {
  const x = X(d), e = d < b.length / 2 ? 1 : -1;
  const on = (mat: string, z0: number, z1: number, y0: number, y1: number, proud: number) => {
    const p = x + e * proud;
    m.facets(mat, e > 0 ? [[p, y0, z1], [p, y0, z0], [p, y1, z0], [p, y0, z1], [p, y1, z0], [p, y1, z1]] : [[p, y0, z0], [p, y0, z1], [p, y1, z1], [p, y0, z0], [p, y1, z1], [p, y1, z0]], [e, 0, 0]);
  };
  m.scope(e > 0 ? "front wall" : "rear wall", () => {
    // the roof's paint stops short of the red wall
    on("seam", -0.3, -0.284, 0.7, 2.42, 0.004);
    on("seam", 0.284, 0.3, 0.7, 2.42, 0.004);
    on("seam", -0.3, 0.3, 2.42, 2.436, 0.004);
    on("winFrame", -0.22, 0.22, 1.5, 2.34, 0.006);
    on("glass", -0.195, 0.195, 1.525, 2.315, 0.01);
    block(m, "step", Math.min(x, x + e * 0.1), Math.max(x, x + e * 0.1), 0.62, 0.655, -0.33, 0.33);
    for (const s of [-1, 1]) {
      const z = s * (HALF_W - 0.055), xr = X(d + e * 0.05);
      m.rod("black", [xr + e * 0.03, 1.36, z + s * 0.035], [xr + e * 0.03, 1.94, z + s * 0.022], 0.013, 6);
      for (const y of [1.36, 1.94]) m.rod("black", [xr - e * 0.03, y, z - s * 0.03], [xr + e * 0.03, y, z + s * (y < 1.5 ? 0.035 : 0.022)], 0.012, 6);
    }
  });
}

/** Wheel radius, wheelbase and the frame of the bogies. */
const WHEEL_R = 0.39, WHEELBASE = 2.1;

/** A bogie: the plate frames on the kit's coil springs, and outside them on the motor car's (`cab`) the grey beam carrying the collector shoes. */
function bogie(m: MeshBuilder, xc: number, at?: { cab: boolean }): void {
  bogieGeometry(m, xc, {
    axles: [-WHEELBASE / 2, WHEELBASE / 2], wheelR: WHEEL_R, frameHalf: WHEELBASE / 2 + 0.5, frameTop: 0.64, frameBottom: 0.36,
    frameZ: [0.9, 1.02], primary: "coil", secondary: [], secondaryZ: 0.82, bolster: 0.6,
  });
  const ay = WHEEL_R * Math.cos(Math.PI / 20);
  m.scope("frame ties", () => {
    // the pedestal tie bars under the axle boxes, the brake pull rod between the wheels
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) block(m, "bogie", xc + (k * WHEELBASE) / 2 - 0.24, xc + (k * WHEELBASE) / 2 + 0.24, ay - 0.21, ay - 0.17, Math.min(s * 0.91, s * 1.01), Math.max(s * 0.91, s * 1.01));
      block(m, "bogie", xc - 0.6, xc + 0.6, 0.27, 0.44, Math.min(s * 0.88, s * 1.0), Math.max(s * 0.88, s * 1.0));
      for (const k of [-1, 1]) block(m, "underBox", xc + k * 0.55 - 0.05, xc + k * 0.55 + 0.05, 0.16, 0.62, Math.min(s * 0.68, s * 0.79), Math.max(s * 0.68, s * 0.79));
    }
  });
  if (at?.cab) m.scope("shoe beam", () => {
    for (const s of [-1, 1]) {
      const z = (a: number, e: number): [number, number] => [Math.min(s * a, s * e), Math.max(s * a, s * e)];
      block(m, "shoeBeam", xc - 0.8, xc + 0.8, 0.22, 0.425, ...z(1.13, 1.2));
      for (const k of [-1, 1]) {
        block(m, "shoeIron", xc + k * 0.85 - 0.05, xc + k * 0.85 + 0.05, 0.2, 0.46, ...z(1.02, 1.22));
        block(m, "bogie", xc + k * 0.5 - 0.09, xc + k * 0.5 + 0.09, 0.31, 0.37, ...z(1.2, 1.215));
        // the end casting, its foot curling in under the beam
        block(m, "shoeIron", xc + k * 1.02 - 0.05, xc + k * 1.02 + 0.05, 0.22, 0.42, ...z(1.08, 1.2));
        block(m, "bogie", xc + k * 0.935 - 0.035, xc + k * 0.935 + 0.035, 0.26, 0.38, ...z(1.05, 1.17));
      }
      // the shoe under the front casting, over the conductor rail
      block(m, "shoeIron", xc - 0.14, xc + 0.14, 0.12, 0.15, ...z(1.1, 1.26));
      block(m, "shoeIron", xc - 0.03, xc + 0.03, 0.15, 0.22, ...z(1.14, 1.19));
    }
  });
}

/** The black solebar under the red on both sides, the whole length of the car (`from`: the end car's under its cab). */
function solebar(m: MeshBuilder, X: (d: number) => number, from: number, to: number): void {
  for (const s of [-1, 1]) {
    const z = (a: number, e: number): [number, number] => [Math.min(s * a, s * e), Math.max(s * a, s * e)];
    block(m, "solebar", X(to), X(from), 0.5, 0.612, ...z(1.13, 1.2));
    block(m, "solebar", X(to), X(from), 0.5, 0.522, ...z(1.2, 1.225));
  }
}

/** What hangs at the car's ends outside the bogies: the motor car's sprung bracket behind the cab step, the trailer's small boxes at its corners. */
function endGear(m: MeshBuilder, X: (d: number) => number, end: boolean, length: number): void {
  for (const s of [-1, 1]) {
    const z = (a: number, e: number): [number, number] => [Math.min(s * a, s * e), Math.max(s * a, s * e)];
    const box = (mat: string, d0: number, d1: number, y0: number, y1: number, za: number, ze: number) => block(m, mat, X(d1), X(d0), y0, y1, ...z(za, ze));
    if (end) {
      const d = 0.97 - JOIN;
      for (const k of [-1, 1]) box("under", d + k * 0.15 - 0.025, d + k * 0.15 + 0.025, 0.2, 0.505, 1.0, 1.16);
      box("under", d - 0.12, d + 0.12, 0.2, 0.225, 1.0, 1.16);
      coil(m, "spring", X(d), s * 1.08, 0.225, 0.505, 0.07, 3, 6);
    } else for (const [a, e] of [[0.4, 0.85], [length - 0.85, length - 0.4]] as const) {
      box("underBox", a, e, 0.28, 0.44, 1.0, 1.12);
      box("under", (a + e) / 2 - 0.16, (a + e) / 2 + 0.16, 0.44, 0.505, 1.02, 1.1);
    }
  }
}

/** The equipment between the bogies: d span about its middle, foot, half depth and what it is. */
const EQUIPMENT: { end: ReadonlyArray<readonly [number, number, number, string]>; middle: ReadonlyArray<readonly [number, number, number, string]> } = {
  end: [[-3.3, -2.75, 0.24, "box"], [-2.6, -1.1, 0.2, "ribs"], [-0.95, 0.35, 0.18, "box"], [0.5, 1.35, 0.27, "tank"], [1.5, 2.5, 0.22, "ribs"], [2.65, 3.3, 0.28, "box"]],
  middle: [[-3.1, -1.9, 0.27, "tank"], [-1.7, -0.5, 0.2, "box"], [-0.3, 0.8, 0.22, "ribs"], [1.0, 1.8, 0.26, "box"], [2.0, 3.1, 0.27, "tank"]],
};
function underfloor(m: MeshBuilder, X: (d: number) => number, end: boolean, trucks: readonly number[]): void {
  const mid = (trucks[0]! + trucks[1]!) / 2;
  (end ? EQUIPMENT.end : EQUIPMENT.middle).forEach(([a, e, y, kind], i) => m.scope(`${kind} ${i + 1}`, () => {
    const [x0, x1] = [X(mid + e), X(mid + a)];
    if (kind === "tank") {
      for (const s of [-1, 1]) {
        const ring = ngon(12, 0.15, 0, s * 0.86, 0.42);
        m.sweep("underBox", "x", ring, x0, ring, x1);
        for (const x of [x0 + 0.15, x1 - 0.15]) block(m, "under", x - 0.025, x + 0.025, 0.255, 0.6, s * 0.86 - 0.165, s * 0.86 + 0.165);
      }
      return;
    }
    block(m, i % 2 ? "underBox" : "under", x0, x1, y, 0.6, -1.0, 1.0);
    for (const s of [-1, 1]) {
      const z = (p: number, q: number): [number, number] => [Math.min(s * p, s * q), Math.max(s * p, s * q)];
      if (kind === "ribs") { const n = Math.round((x1 - x0) / 0.13); for (let k = 0; k <= n; k++) { const x = x0 + 0.03 + ((x1 - x0 - 0.06) * k) / n; block(m, "under", x - 0.02, x + 0.02, y + 0.03, 0.59, ...z(1.0, 1.05)); } }
      else { block(m, "underBox", x0 + 0.05, x1 - 0.05, y + 0.05, 0.56, ...z(1.0, 1.025)); block(m, "shoeIron", (x0 + x1) / 2 - 0.05, (x0 + x1) / 2 + 0.05, y + 0.12, y + 0.15, ...z(1.025, 1.045)); }
    }
  }));
  // the floor's shadow between the boxes: the frame's middle beam
  m.scope("frame", () => block(m, "under", X(trucks[1]! - 1.65), X(trucks[0]! + 1.65), 0.44, 0.59, -0.4, 0.4));
}

/** The fittings of a car behind its face. */
function tubeFittings(m: MeshBuilder, b: SliceBody, X: (d: number) => number, car: { end: boolean; length: number; trucks: readonly number[] }): void {
  if (car.end) m.scope("cab side", () => cabSide(m, b, X));
  m.scope("body detail", () => bodyDetail(m, b, X, car.end));
  m.scope("end walls", () => { endWall(m, b, X, car.length); if (!car.end) endWall(m, b, X, 0); });
  m.scope("solebar", () => solebar(m, X, car.end ? 0.35 - JOIN : 0.14, car.length - 0.14));
  m.scope("end gear", () => endGear(m, X, car.end, car.length));
  m.scope("underfloor", () => underfloor(m, X, car.end, car.trucks));
}

export const TUBE1938: ShinkansenSeries = {
  // 16.0 m and 15.5 m over the couplers; 2.62 m wide and 2.88 m high, the sides leaning in to the
  // rain strip over the windows, the roof a low half ellipse over it
  endLength: 16.0, midLength: 15.5, W: HALF_W, Y: 0.74, S: SHOULDER, C: CROWN, lean: LEAN, B: 0.612, A: RED_FOOT, arc: ARC, bodyStep: 2.5,
  tiltSection: { wa: 0.995, wl: 0.93 },
  nose: NO_NOSE, windscreen: [0, 0, 0, 0], lamps: [0, 0], cabFace: TUBE_FACE, ownCabCoupler: true,
  windows: [TUBE_WINDOW], windowW: PANE, pitch: PANE + PILLAR, windowFrameMat: "winFrame", door: TUBE_DOOR, doorW: LEAF, doorGlassW: 0.5, noDoorStep: true, layout: TUBE_LAYOUT,
  reshape: roundedEnds, noGangways: true,
  endNumberOnly: true, numberAt: [END_BAY + BAY / 2 - END_BODY / 2, 1.18, 0.095],
  // the motor car's leading bogie stands well back from the cab, 3.05 m; the others 2.4 m from their ends
  bogieCentres: 10.05, endBogies: [3.05 - JOIN, 13.1 - JOIN], midBogies: [2.4, 12.6], wheelR: WHEEL_R, wheelbase: WHEELBASE, drawBogie: bogie,
  couplerY: 0.45, metro: true, cars: [3, 4, 7], fittings: tubeFittings,
  liveries: {
    lu: {
      title: "London Transport", number: "10012", bands: [[0, 9, "ltRed"]], roof: "ltRoof", skirt: "skirtG", leafEdgeStripe: { w: 0.035, mat: "rubber" },
      palette: {
        ltRed: c("#b1151d", 0.35), ltRoof: c("#90493f", 0.6), skirtG: c("#1f2022", 0.8), solebar: c("#1b1c1e", 0.7), seam: c("#6d0d12", 0.6), gutter: c("#4a1512", 0.6), roofSeam: c("#7c3a30", 0.7),
        ventSlot: c("#2c1613", 0.9), winFrame: c("#2a1a1a", 0.6), sill: c("#9a7d76", 0.4), topLight: { color: "#46525c", metallic: 0.3, roughness: 0.2, glass: true },
        lettering: c("#c9a24a", 0.35), blindWhite: c("#f1efe6", 0.5), lineMagenta: c("#b0267f"), lineBlue: c("#1c2f6e"),
        lampRim: c("#5d5f61", 0.4), reflector: c("#b4685c", 0.35), step: c("#b9b6ae", 0.5), timber: c("#33302c", 0.9), couplerIron: c("#3d3733", 0.75), hose: c("#4a4a48", 0.8),
        cockYellow: c("#e3b81c", 0.4), cockRed: c("#d3222a", 0.4), underBox: c("#35373a", 0.8), shoeBeam: c("#a9adac", 0.6), shoeIron: c("#6c7072", 0.6),
      },
    },
  },
  weight: { end: 28, middle: 22 }, power: 270, maxspeed: 72,
};
