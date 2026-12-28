// The Thompson A1/1 (2'C1' h3): No. 4470 Great Northern, the GNR A1 of 1922, as Edward Thompson rebuilt it at Doncaster in
// 1945 -- the third stage of `proc-vehicle-gnr-a1` (gnrA1.ts). Drawn with the A3's parts where the real engine kept their
// shape (door, buffer beam, firebox, cab, tender frames; lnerA3.ts) and its own for the rest, from two photographs of the
// 1940s (assets/gnr-a1/SOURCES.md):
//
// - the outside cylinders stand behind the bogie, so the bogie runs 0.81 m further ahead of the drivers (wheelbase 11.71 m);
// - a long smokebox with header covers, a double chimney and the low teardrop dome;
// - the running board high over the drivers, without splashers;
// - big flat smoke deflectors that carry the straight name plates;
// - blue lined red, NE on a flush high-sided tender.
//
// Scale: the axles on the side-on photograph fit x = (px - 102) / (68.65 - 0.00918 px) m behind the first axle to 3 px;
// heights 59.5 px/m at the first axle, falling with the distance. Lengths as in lnerA3.ts: from the front buffer heads.

import { ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import {
  APPLE, BOARD_HALF, SB, VALANCE, boilerBands, cab, face, firebox, front, gresleyLodSpec, lathe, runningBoard, smokeboxDoor, steamPipes, stud, tender, turned, underCab,
  type A3Look, type BoardShape,
} from "./lnerA3.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { Steam, type Pt } from "./steamParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

/** How much further back than on the A3 the drivers, the firebox and the cab stand. */
const DX = 0.813;
const END = 13.6 + DX;
const LEAD = [1.29, 3.195];
const COUPLED = [4.871 + DX, 7.081 + DX, 9.291 + DX];
const TRAIL = 12.187 + DX;
/** The smokebox's joint with the barrel. */
const SMOKE_END = 4.53;
const BARREL: Array<[number, number, number]> = [[SMOKE_END, 2.79, 0.915], [6.0, 2.79, 0.915], [8.86, 2.775, 0.985], [10.433, 2.77, 0.998], [12.113, 2.77, 0.984]];
const CHIMNEY_X = 2.79;
const CYLINDER = { x0: 3.65, x1: 4.6, y: 1.04, r: 0.29 };
const BOARD: BoardShape = {
  front: [[0.5, 1.355], [1.18, 1.36], [1.34, 1.4], [1.45, 1.49], [1.52, 1.62], [1.56, 1.75], [1.6, 1.835], [1.68, 1.87]],
  course: [
    [1.68, 1.87], [4.88, 1.87], [5.02, 1.9], [5.12, 1.98], [5.21, 2.08], [5.31, 2.145], [5.44, 2.17],
    [10.5, 2.17], [10.7, 2.14], [10.86, 2.05], [11.0, 1.89], [11.13, 1.66], [11.25, 1.46], [11.38, 1.33], [11.56, 1.28], [14.23, 1.28],
  ],
  plates: false,
};

export const THOMPSON_LOOK: A3Look = {
  number: "4470", name: "GREAT NORTHERN", shade: true, banjo: true, doubleChimney: true, deflectors: true, br: false, lined: true, tour: false,
  tenderText: "NE", waterText: "", letterPitch: 1.75,
  palette: {
    ...APPLE,
    paint: { color: "#20345f", roughness: 0.4 }, tender: { color: "#20345f", roughness: 0.4 }, wheel: { color: "#20345f", roughness: 0.5 },
    line: { color: "#b8372b", roughness: 0.5 }, letter: { color: "#efe6c4", roughness: 0.5 }, plate: { color: "#a92a20", roughness: 0.5 },
    cover: { color: "#1f2023", roughness: 0.45 }, strap: { color: "#45484e", roughness: 0.5 },
  },
};

/** A flat plate on side s between |z| z0 and z1: convex (x, y) pieces of one counter-clockwise outline, and the outline's own edge. */
function plate(t: Steam, mt: string, s: number, pieces: Pt[][], outline: Pt[], z0: number, z1: number): void {
  for (const p of pieces) {
    face(t.m, mt, p.map(([x, y]): Vec3 => [t.X(x), y, s * z1]), [0, 0, s]);
    face(t.m, mt, p.map(([x, y]): Vec3 => [t.X(x), y, s * z0]), [0, 0, -s]);
  }
  for (let i = 0; i < outline.length; i++) {
    const [a, b] = [outline[i]!, outline[(i + 1) % outline.length]!];
    // the outline runs counter-clockwise in (x, y), so this looks outward
    const n: Pt = [b[1] - a[1], a[0] - b[0]];
    face(t.m, mt, [[t.X(a[0]), a[1], s * z0], [t.X(b[0]), b[1], s * z0], [t.X(b[0]), b[1], s * z1], [t.X(a[0]), a[1], s * z1]], [-n[0], n[1], 0]);
  }
}

function boiler(t: Steam): void {
  const m = t.m;
  m.scope("boiler", () => {
    m.scope("smokebox", () => {
      turned(t, "smokebox", SB.y, [[SB.x0, SB.r - 0.02], [SB.x0 + 0.03, SB.r + 0.012], [SB.x0 + 0.11, SB.r + 0.012]], true);
      turned(t, "smokebox", SB.y, [[SB.x0 + 0.11, SB.r + 0.012], [SB.x0 + 0.112, SB.r], [SMOKE_END, SB.r], [SMOKE_END + 0.002, 0.91]]);
    });
    m.scope("barrel", () => {
      const ring = (b: [number, number, number]) => ngon(28, b[2], Math.PI / 28, 0, b[1]);
      for (let i = 0; i + 1 < BARREL.length; i++) m.sweep("paint", "x", ring(BARREL[i]!), t.X(BARREL[i]![0]), ring(BARREL[i + 1]!), t.X(BARREL[i + 1]![0]), false);
    });
    boilerBands(t, BARREL, [4.6, 6.05, 7.5, 8.95, 10.3]);
  });
  m.scope("saddle", () => t.section("smokebox", 1.9, 4.35, [[-0.86, 1.34], [0.86, 1.34], [0.86, 1.86], [0.6, 2.12], [-0.6, 2.12], [-0.86, 1.86]]));
}

/** The dome's stations: x, half width, crown; tallest near its front, drawn out to a point behind. */
const DOME: Array<[number, number, number]> = [[7.6, 0.1, 3.72], [7.7, 0.3, 3.83], [7.9, 0.38, 3.895], [8.2, 0.37, 3.9], [8.7, 0.27, 3.86], [9.38, 0.08, 3.765]];

function mountings(t: Steam): void {
  const m = t.m;
  m.emit("smoke", [t.X(CHIMNEY_X), 3.985, 0], 0.26);
  m.scope("chimney", () => {
    const len = 0.36;
    lathe(t, "smokebox", CHIMNEY_X, [[3.52, 0.4], [3.72, 0.34], [3.77, 0.285], [3.86, 0.275], [3.915, 0.29], [3.95, 0.33], [3.975, 0.33], [3.985, 0.3]], { n: 16, len });
    face(m, "coal", ngon(16, 0.24, Math.PI / 16, 0, 0).map(([a, b]): Vec3 => [t.X(CHIMNEY_X) + a + Math.sign(a) * len / 2, 3.989, b]), [0, 1, 0]);
  });
  m.scope("snifting valve", () => lathe(t, "smokebox", 4.31, [[3.6, 0.1], [3.77, 0.1], [3.775, 0.13], [3.84, 0.13], [3.86, 0.09]], { n: 8 }));
  m.scope("domes", () => {
    const sec = ([, w, top]: [number, number, number]): Pt[] => [[-w, 3.55], [w, 3.55], [w, top - 0.09], [w * 0.6, top - 0.02], [0, top], [-w * 0.6, top - 0.02], [-w, top - 0.09]];
    for (let i = 0; i + 1 < DOME.length; i++) m.sweep("paint", "x", sec(DOME[i]!), t.X(DOME[i]![0]), sec(DOME[i + 1]!), t.X(DOME[i + 1]![0]), false);
    face(m, "paint", sec(DOME[0]!).map(([z, y]): Vec3 => [t.X(DOME[0]![0]), y, z]), [1, 0, 0]);
    const e = DOME[DOME.length - 1]!;
    face(m, "paint", sec(e).map(([z, y]): Vec3 => [t.X(e[0]), y, z]), [-1, 0, 0]);
  });
  m.scope("safety valves", () => {
    for (const x of [11.62, 11.98]) lathe(t, "black", x, [[3.65, 0.06], [3.83, 0.06], [3.835, 0.085], [3.885, 0.085]], { n: 8 });
  });
  m.scope("handrails", () => {
    for (const s of [-1, 1]) {
      const [y, z] = [3.14, 0.99];
      t.cylX("steel", SB.x0 + 0.05, 12.34, s * z, y, 0.018, 5);
      for (const x of [1.95, 4.2, 6.2, 8.0, 9.8, 12.0]) m.rod("steel", [t.X(x), y - 0.01, s * 0.84], [t.X(x), y, s * z], 0.02, 4);
      // the ejector's pipe under it on the engine's left
      if (s < 0) t.cylX("paint", 3.0, 12.34, s * 1.035, 2.98, 0.045, 6);
    }
  });
  m.scope("superheater covers", () => {
    // the flat plates over the header's ends in the smokebox's upper quarters
    for (const s of [-1, 1]) {
      const [xa, xb, r] = [3.84, 4.46, SB.r + 0.045];
      const at = (x: number, a: number): Vec3 => [t.X(x), SB.y + r * Math.sin(a), s * r * Math.cos(a)];
      const [a0, a1] = [0.62, 1.05];
      const mid = (a0 + a1) / 2;
      m.slab("smokebox", [at(xa, a0), at(xb, a0), at(xb, a1), at(xa, a1)], [0, -0.1 * Math.sin(mid), -s * 0.1 * Math.cos(mid)]);
    }
  });
}

/** The deflector's outline: down the running board's front curve, upright beside the smokebox, its head corners rounded. */
const DEFLECTOR: Pt[] = [[1.36, 1.42], [1.47, 1.5], [1.54, 1.63], [1.62, 1.845], [1.7, 1.875], [3.3, 1.875], [3.44, 3.4], [1.86, 3.47], [1.62, 3.42], [1.46, 3.27], [1.38, 3.05]];
const DEFLECTOR_Z = [1.285, 1.31] as const;

function deflectors(t: Steam): void {
  const m = t.m;
  const D = DEFLECTOR;
  const [z0, z1] = DEFLECTOR_Z;
  m.scope("smoke deflectors", () => {
    for (const s of [-1, 1]) {
      const pieces: Pt[][] = [[D[4]!, D[5]!, D[6]!, D[7]!, D[8]!], [D[4]!, D[8]!, D[9]!, D[10]!], [D[4]!, D[10]!, D[3]!], [D[3]!, D[10]!, D[2]!], [D[2]!, D[10]!, D[1]!], [D[1]!, D[10]!, D[0]!]];
      plate(t, "smokebox", s, pieces, D, z0, z1);
      for (const x of [1.95, 3.15]) m.rod("smokebox", [t.X(x), 3.32, s * 0.7], [t.X(x), 3.32, s * (z0 + 0.004)], 0.02, 4);
      m.scope("name plate", () => {
        const [xa, xb, ya, yb] = [1.52, 3.36, 2.8, 2.97];
        const rect = (g: number, z: number): Vec3[] => ([[xa + g, ya + g], [xb - g, ya + g], [xb - g, yb - g], [xa + g, yb - g]] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, s * z]);
        stud(m, "brass", rect(0, z1 + 0.014), [0, 0, -s * 0.014]);
        face(m, "plate", rect(0.013, z1 + 0.018), [0, 0, s]);
        const [h, w, gap] = [0.105, 0.078, 0.036];
        const text = THOMPSON_LOOK.name!;
        const u0 = t.X((xa + xb) / 2) - s * strokeWidth(text, w, gap) / 2;
        m.facets("brass", strokeText(text, u0, ya + 0.033, h, w, gap, s < 0, 0.019).map(([u, v]): Vec3 => [u, v, s * (z1 + 0.022)]), [0, 0, s]);
      });
    }
  });
}

function engine(title: string): LocoSpec {
  const look = THOMPSON_LOOK;
  return {
    title,
    palette: look.palette,
    heads: [0, END],
    beams: { front: false, rear: false },
    frame: { x0: 0.55, x1: 12.41, top: 1.82 },
    gear: {
      leanWheels: true,
      wheels: [
        ...LEAD.map((x) => ({ x, d: 0.965, spokes: 10 })),
        ...COUPLED.map((x) => ({ x, d: 2.032, spokes: 20 })),
        { x: TRAIL, d: 1.118, spokes: 10, outsideBoxes: true },
      ],
      engines: [{ coupled: [2, 3, 4], main: 3, cylinder: CYLINDER, crank: 0.33, phase: 0.3, valveGear: true, trunnion: { x: 6.33, y: 1.7 }, valve: { x: 5.1, y: 1.6 } }],
      cylinderZ: 1.02, reference: 2, wheelMaterial: "wheel", cylinderMat: "casing", cylinderCoverMat: "cover",
      // the lined casing round cylinder and steam chest, up to the running board
      cylinderDressing: (m, s, c) => {
        const sec: Pt[] = ([[0.72, 0.76], [1.2, 0.76], [1.33, 0.9], [1.33, 1.82], [0.72, 1.82]] as Pt[]).map(([z, y]) => [s * z, y]);
        m.sweep("paint", "x", sec, c.x0 + 0.075, sec, c.x1 - 0.075);
        for (const [mt, g, d] of [["line", 0, 0.004], ["paint", 0.016, 0.008]] as const) {
          const [xa, xb] = [c.x0 + 0.13 + g, c.x1 - 0.13 - g];
          face(m, mt, [[xa, 0.96 + g, s * (1.33 + d)], [xb, 0.96 + g, s * (1.33 + d)], [xb, 1.7 - g, s * (1.33 + d)], [xa, 1.7 - g, s * (1.33 + d)]], [0, 0, s]);
        }
      },
    },
    extras: (t) => {
      // the A3's own parts, at their places behind the longer front
      const rear = new Steam({}, t.xc - DX, t.m);
      boiler(t);
      smokeboxDoor(t, look);
      firebox(rear);
      mountings(t);
      steamPipes(new Steam({}, t.xc - 1.1, t.m), 1.84);
      runningBoard(t, look, BOARD);
      front(t, look);
      deflectors(t);
      cab(rear, look);
      underCab(rear);
      // the oval works plate under the number
      t.m.scope("works plates", () => {
        for (const s of [-1, 1]) stud(t.m, "brass", ngon(12, 1, 0, 0, 0).map(([u, v]): Vec3 => [rear.X(12.37) + u * 0.12, 1.72 + v * 0.07, s * 1.342]), [0, 0, -s * 0.02]);
      });
    },
  };
}

/** The spec of the rebuilt engine or its tender. */
export function thompsonA1Spec(unit: string, title: string): LocoSpec {
  return unit === "tender" ? tender(THOMPSON_LOOK, "highSided", title) : engine(title);
}

/** What the distant model is drawn from. */
export function thompsonA1LodSpec(unit: string, title: string): LocoSpec {
  const far = gresleyLodSpec(unit, THOMPSON_LOOK, { tender: "highSided" }, title);
  if (unit === "tender") return far;
  const full = engine(title);
  const { cab: c } = far;
  return {
    ...far,
    heads: full.heads,
    gear: { ...full.gear, engines: [] },
    boiler: { ...far.boiler!, x1: 11.55 + DX, smokebox: SMOKE_END - SB.x0 },
    chimney: { ...far.chimney!, x: CHIMNEY_X },
    runningBoard: { profile: [[0.5, 1.36], [1.6, 1.86], [4.9, 1.87], [5.4, 2.17], [10.6, 2.17], [11.4, 1.29], [14.23, 1.28]], half: BOARD_HALF, valance: VALANCE },
    cab: { ...c!, x0: c!.x0 + DX, x1: c!.x1 + DX, windows: c!.windows.map((w) => ({ ...w, x0: w.x0 + DX, x1: w.x1 + DX })) },
    prisms: [{ name: "cylinders", x0: CYLINDER.x0, x1: CYLINDER.x1, half: [[1.33, 0.78], [1.33, 1.8]], mat: "body" }],
    deflectors: { outlines: [[[1.4, 1.5], [1.7, 1.88], [3.3, 1.88], [3.44, 3.4], [1.7, 3.45], [1.38, 3.05]]] as Pt[][], z: 1.3 },
  };
}
