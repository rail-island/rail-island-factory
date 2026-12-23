// The SBB Re 460 ("Lok 2000"), 460 014-4 in the red of its first years: the design's paint, roof, underframe and bogies and
// the distant model; the body is re460Body.ts. Published figures: 18,500 mm over the buffers, 3,000 mm wide, 4,310 mm high,
// pivots 11,000 mm apart, 2,800 mm in a bogie, wheels of 1,100 mm. Everything else is measured on photographs
// (assets/sbb-re460/SOURCES.md; docs/models/switzerland-trains.md). The locomotive is the same turned half round.
// Metres, +X forward, +Y up, +Z right, the rail top at y = 0. No `node:` imports.

import { MeshBuilder, ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { ParamValues } from "./design.ts";
import { KIT_PALETTE, lerpTable, rect, roundRect, singleArm, surfaceDecal, sweepZ, type Place } from "./czElectricKit.ts";
import type { NoseScan } from "./cabNose.ts";
import { block, side } from "./vehicleParts.ts";
import { locoLod } from "./lodLocos.ts";
import {
  BAND, BAND_REAR, BODY_PALETTE, CROWN, CROWN_HW, EAVE, FOLD, FOOT, HW, JOIN, LOUVRES, PROFILE, RED, SCREEN, TIP, WING, WING_HW, re460Half,
} from "./re460Body.ts";

export const RE460_NUMBER = "460 014-4";
export const RE460_LENGTH = 18.5;
export const RE460_PIVOT = 5.5;
const BUFFERS = RE460_LENGTH / 2, HALF_BASE = 1.4, WHEEL_R = 0.55;

const PALETTE: Record<string, MaterialSpec> = {
  ...KIT_PALETTE, ...BODY_PALETTE,
  steel: { color: "#605c56", roughness: 0.5 },
  wheel: { color: "#33302c", roughness: 0.8 },
  bogie: { color: "#2b2a29", roughness: 0.8 },
  bogieLight: { color: "#45423e", roughness: 0.8 },
  spring: { color: "#5a564f", roughness: 0.7 },
  black: { color: "#19191a", roughness: 0.8 },
  buffer: { color: "#2c2d2f", roughness: 0.6 },
  hoseRed: { color: "#b8261c", roughness: 0.5 },
  hoseWhite: { color: "#d9d9d4", roughness: 0.5 },
  cover: { color: "#50535a", roughness: 0.7 },
};

// --- the roof -------------------------------------------------------------------------

/** The well of the pantographs: its floor, the covers' ridge and end, the trough between the covers. */
const ROOF = { floor: 3.74, ridge: 4.22, ridgeX: 5.24, trough: 0.52, capBack: 5.98 } as const;

/** The +Z cover, the wing by the well and the cap's back, turned half round for the other half. */
function roofHalf(m: MeshBuilder): void {
  const [x0, x1] = LOUVRES.x, { floor, ridge, ridgeX, trough, capBack } = ROOF;
  const quad = (mat: string, a: Vec3, b: Vec3, c: Vec3, d: Vec3, n: Vec3): void => m.facets(mat, [a, b, c, a, c, d], n);
  m.scope("cover", () => {
    const zi = trough, zo = WING_HW, up: Vec3 = [0, zo - zi, ridge - WING];
    quad("cover", [x0, WING, zo], [x1, WING, zo], [ridgeX, ridge, zi], [-ridgeX, ridge, zi], up);
    // the ends run forward to the ridge, open underneath
    for (const e of [-1, 1]) {
      const a: Vec3 = [e * x1, WING, zo], b: Vec3 = [e * ridgeX, ridge, zi], c: Vec3 = [e * x1, floor, zi], d: Vec3 = [e * x1, floor, zo];
      m.facets("roofSeam", [a, b, c, a, c, d], [e, 0, 0]);
    }
    m.facets("cap", [[-x1, floor, zi], [x1, floor, zi], [ridgeX, ridge, zi], [-x1, floor, zi], [ridgeX, ridge, zi], [-ridgeX, ridge, zi]], [0, 0, -1]);
    // two lighter sheets and the joints between them
    const k = (ridge - WING) / (zo - zi), on: Place = (x, z, d) => [x, WING + (zo - z) * k + d, z + d * k];
    surfaceDecal(m, "roof", on, up, [[[-1.5, zi + 0.02], [0.4, zi + 0.02], [0.4, zo - 0.03], [-1.5, zo - 0.03]]], 0.005);
    surfaceDecal(m, "roofSeam", on, up, [-3.3, 2.2, 3.9].map((x): Ring => [[x, zi + 0.01], [x + 0.012, zi + 0.01], [x + 0.012, zo - 0.02], [x, zo - 0.02]]), 0.004);
  });
  m.scope("shoulders", () => {
    // the plain sheets between the cap and the slot at the cover's leaning end, on this side at both ends of the roof
    const zi = trough, y1 = 4.25;
    for (const e of [-1, 1]) {
      const [a, b] = [x1 + 0.09, x1 + 0.27];
      quad("roof", [e * a, WING, WING_HW], [e * JOIN, WING, WING_HW], [e * JOIN, y1, zi], [e * b, y1, zi], [0, WING_HW - zi, y1 - WING]);
      quad("cap", [e * a, floor, zi], [e * JOIN, floor, zi], [e * JOIN, y1, zi], [e * b, y1, zi], [0, 0, -1]);
      quad("roofSeam", [e * a, floor, zi], [e * a, floor, WING_HW], [e * a, WING, WING_HW], [e * b, y1, zi], [-e, 0, 0]);
    }
  });
  m.scope("cap back", () => {
    const x = JOIN, b = capBack, zc = CROWN_HW, zi = trough;
    quad("cap", [x, CROWN, -zc], [b, floor, -zc], [b, floor, zc], [x, CROWN, zc], [-0.5, 1, 0]);
    for (const s of [-1, 1]) quad("cap", [x, CROWN, s * zc], [b, floor, s * zc], [b, floor, s * zi], [x, 4.265, s * zi], [-0.5, 1, 0]);
  });
}

function roof(m: MeshBuilder): void {
  m.scope("well floor", () => m.cap("roofSeam", [[-JOIN, -WING_HW + 0.02], [-JOIN, WING_HW - 0.02], [JOIN, WING_HW - 0.02], [JOIN, -WING_HW + 0.02]], ROOF.floor));
  m.scope("pantographs", () => {
    for (const e of [-1, 1])
      m.scope(e > 0 ? "front pantograph" : "rear pantograph", () =>
        // hinged by the cab, the knee toward the middle, the head over the hinge
        singleArm(m, { xc: e * 5.22, roofY: ROOF.floor, baseY: 3.88, h: e, raised: e < 0, lower: 1.95, upper: 1.95 }));
  });
  m.scope("trough", () => {
    for (const x of [-2.2, -0.9, 0.9, 2.2]) m.loft("insulator", ngon(6, 0.08, 0, x, 0), ROOF.floor - 0.01, ngon(6, 0.05, 0, x, 0), 4.0, false);
    m.rod("copper", [-2.9, 4.01, 0], [2.9, 4.01, 0], 0.025, 5);
  });
}

// --- the ends --------------------------------------------------------------------------

function end(m: MeshBuilder): void {
  const face = (y: number): number => TIP - lerpTable(PROFILE, y);
  const bx = (mat: string, q: Ring, a: number, b: number): void => m.sweep(mat, "x", q, a, q, b);
  /** The point d ahead of the skin at the viewer's lateral place, right positive. */
  const at = (lat: number, y: number, d: number): Vec3 => [face(y) - 0.07 * lat * lat + d, y, -lat];
  m.scope("buffers", () => {
    for (const s of [-1, 1])
      m.scope(s > 0 ? "right" : "left", () => {
        const z = s * 0.875, zc = s * 0.93, y = 1.055;
        bx("buffer", ngon(10, 0.13, 0, z, y), 8.45, 9.0);
        bx("buffer", ngon(10, 0.105, 0, z, y), 9.0, 9.2);
        // the box round the plunger, open to the middle
        m.scope("box", () => {
          bx("buffer", rect(Math.min(zc - s * 0.3, zc + s * 0.3), y + 0.14, Math.max(zc - s * 0.3, zc + s * 0.3), y + 0.175), 8.5, 9.2);
          bx("buffer", rect(Math.min(zc + s * 0.27, zc + s * 0.3), y - 0.16, Math.max(zc + s * 0.27, zc + s * 0.3), y + 0.14), 8.42, 8.98);
        });
        m.scope("plate", () => bx("buffer", roundRect(zc - 0.3, zc + 0.3, y - 0.182, y + 0.182, 0.045, 2), 9.19, BUFFERS));
        const p: Place = (u, v, d) => [BUFFERS + d, v, u];
        surfaceDecal(m, "bogieLight", p, [1, 0, 0], [-0.25, 0.25].flatMap((u) => [-0.14, 0.14].map((v): Ring => ngon(5, 0.014, 0, zc + u, y + v))), 0);
      });
  });
  m.scope("mesh step", () => {
    // the hinged tread of steel mesh leaning out over the hook
    const q = (y0: number, y1: number, w: number, o: number): Vec3[] => [[8.86 + o, y0, -w], [8.86 + o, y0, w], [9.0 + o, y1, w * 0.92], [9.0 + o, y1, -w * 0.92]];
    m.slab("black", q(1.2, 1.43, 0.17, 0), [-0.025, 0.01, 0]);
    const p: Place = (u, v, d) => [8.86 + ((v - 1.2) * 0.14) / 0.23 + d, v - d * 0.6, u];
    surfaceDecal(m, "bogieLight", p, [1, -0.6, 0], [1.25, 1.285, 1.32, 1.355, 1.39].flatMap((v) => [-0.1, -0.05, 0, 0.05, 0.1].map((u): Ring => rect(u - 0.014, v - 0.01, u + 0.014, v + 0.01))), 0.004);
    for (const z of [-0.12, 0.12]) m.rod("black", [8.72, 1.24, z], [8.87, 1.22, z], 0.015, 4);
  });
  m.scope("coupling", () => {
    bx("hollow", rect(-0.22, 0.93, 0.22, 1.16), 8.6, 8.84);
    bx("black", rect(-0.045, 0.98, 0.045, 1.1), 8.8, 9.05);
    bx("black", rect(-0.05, 1.07, 0.05, 1.16), 8.98, 9.08);
    for (const z of [-0.07, 0.07]) m.rod("steel", [8.98, 1.05, z], [8.97, 0.74, z], 0.018, 4);
    bx("black", rect(-0.1, 0.69, 0.1, 0.75), 8.92, 9.02);
    for (const z of [-0.05, 0.05]) m.rod("steel", [8.97, 0.71, z], [8.92, 0.45, z], 0.017, 4);
  });
  m.scope("hoses", () => {
    for (const [lat, mat] of [[-0.52, "hoseWhite"], [-0.38, "hoseRed"], [0.38, "hoseRed"], [0.52, "hoseWhite"]] as Array<[number, string]>) {
      const k = Math.sign(lat);
      m.rod(mat, at(lat, 0.98, -0.02), at(lat, 0.9, 0.08), 0.03, 4);
      const pts: Vec3[] = [at(lat, 0.92, 0.07), at(lat + 0.06 * k, 0.75, 0.16), at(lat + 0.06 * k, 0.55, 0.17), at(lat - 0.02 * k, 0.4, 0.14), at(lat - 0.14 * k, 0.34, 0.12)];
      for (let i = 1; i < pts.length; i++) m.rod("black", pts[i - 1]!, pts[i]!, 0.028, 4, i === 1);
      m.rod(mat, pts[4]!, at(lat - 0.2 * k, 0.36, 0.11), 0.034, 4);
    }
    // the train line's socket under the buffer on the viewer's left, its cable on the other side
    block(m, "black", 8.55, 8.72, 0.5, 0.78, 0.92, 1.14);
    block(m, "buffer", 8.5, 8.68, 0.76, 0.84, 0.88, 1.1);
    const loop: Vec3[] = [at(0.9, 0.84, 0), at(1.02, 0.66, 0.02), at(1.0, 0.48, 0.02), at(0.88, 0.44, 0.03)];
    for (let i = 1; i < loop.length; i++) m.rod("black", loop[i - 1]!, loop[i]!, 0.026, 4);
  });
}

// --- below the body ------------------------------------------------------------------------

/** The belly between the bogies: the deep skirt drawing in to its foot. */
function belly(m: MeshBuilder): void {
  const X = 3.4, y0 = 0.17, z1 = 1.405, z0 = 1.2;
  m.scope("belly", () => {
    const ring: Ring = [[X, z0], [X, -z0], [-X, -z0], [-X, z0]], top: Ring = [[X, z1], [X, -z1], [-X, -z1], [-X, z1]];
    m.loft("sill", ring, y0, top, FOOT + 0.01, false);
    m.cap("hollow", ring, y0, false);
    for (const s of [-1, 1]) {
      const k = (z1 - z0) / (FOOT + 0.01 - y0), p: Place = (x, y, d) => [x, y - d * k, s * (z0 + (y - y0) * k + d)];
      surfaceDecal(m, "greySeam", p, [0, -k, s], [-1.5, 0.35, 2.3].map((x): Ring => rect(x, y0 + 0.004, x + 0.012, FOOT - 0.01)), 0.004);
    }
  });
}

/** An upright coil as a stack of rings, open at the hidden back. */
function coil(m: MeshBuilder, x: number, z: number, y0: number, y1: number, r: number, turns: number): void {
  const h = (y1 - y0) / turns;
  for (let i = 0; i < turns; i++) {
    const a = y0 + i * h;
    m.loft("spring", ngon(7, r * 0.82, 0, x, z), a, ngon(7, r, 0, x, z), a + h * 0.5, false);
    m.loft("spring", ngon(7, r, 0, x, z), a + h * 0.5, ngon(7, r * 0.82, 0, x, z), a + h, false);
  }
}

/**
 * The bogie as it stands in the works photograph: a deep box frame arched over the wheels and drawn down in the middle,
 * a round tube across each end, on each wheel's axle a round bearing under one tall coil with a damper beside it.
 */
function bogie(m: MeshBuilder, xc: number): void {
  const N = 24, ay = WHEEL_R * Math.cos(Math.PI / N);
  const P = (q: ReadonlyArray<readonly [number, number]>): Ring => q.map(([u, y]): [number, number] => [xc + u, y]);
  for (const dx of [-HALF_BASE, HALF_BASE])
    m.scope("wheelset", () => {
      const x = xc + dx, axle = ngon(8, 0.09, 0, x, ay);
      m.sweep("steel", "z", axle, -1.0, axle, 1.0);
      for (const s of [-1, 1]) {
        sweepZ(m, "steel", ngon(N, WHEEL_R, Math.PI / N, x, ay), side(s, 0.665, 0.8));
        surfaceDecal(m, "wheel", (u, v, d) => [u, v, s * (0.8 + d)], [0, 0, s], [ngon(16, WHEEL_R * 0.87, 0, x, ay)], 0.004);
        m.scope("bearing", () => {
          sweepZ(m, "bogieLight", ngon(10, 0.17, 0, x, ay), side(s, 0.86, 1.18));
          surfaceDecal(m, "bogie", (u, v, d) => [u, v, s * (1.18 + d)], [0, 0, s], [ngon(8, 0.1, 0, x, ay)], 0.004);
          // the guide arm back to the frame's leg
          const k = -Math.sign(dx);
          sweepZ(m, "bogie", k > 0 ? P([[dx + 0.1, 0.44], [dx + 0.55, 0.5], [dx + 0.55, 0.64], [dx + 0.1, 0.62]]) : P([[dx - 0.55, 0.5], [dx - 0.1, 0.44], [dx - 0.1, 0.62], [dx - 0.55, 0.64]]), side(s, 0.98, 1.08));
        });
        m.scope("axle spring", () => coil(m, x, s * 1.04, ay + 0.14, 0.98, 0.13, 3));
        m.scope("damper", () => {
          const q = ngon(6, 0.05, 0, x + Math.sign(dx) * 0.24, s * 1.1);
          m.prism("bogieLight", q, 0.52, 0.97, false);
          m.cap("bogieLight", q, 0.52, false);
        });
      }
      const motor = ngon(8, 0.36, 0, x - Math.sign(dx) * 0.5, ay + 0.06);
      m.sweep("black", "z", motor, -0.6, motor, 0.6);
    });
  m.scope("frame", () => {
    for (const s of [-1, 1]) {
      // high over the axles, its middle drawn down to the pivot's height
      sweepZ(m, "bogie", P([[-2.1, 0.94], [2.1, 0.94], [2.1, 1.08], [-2.1, 1.08]]), side(s, 0.9, 1.16));
      sweepZ(m, "bogie", P([[-0.72, 0.4], [-0.5, 0.3], [0.5, 0.3], [0.72, 0.4], [0.95, 0.941], [-0.95, 0.941]]), side(s, 0.92, 1.12));
      surfaceDecal(m, "bogieLight", (u, v, d) => [u, v, s * (1.12 + d)], [0, 0, s], [P([[-0.3, 0.5], [0.3, 0.5], [0.3, 0.78], [-0.3, 0.78]])], 0.004);
      for (const u of [-0.55, 0.55]) sweepZ(m, "bogieLight", ngon(8, 0.09, 0, xc + u, 0.58), side(s, 1.12, 1.18));
      for (const e of [-1, 1]) {
        // the brake hangers at the ends, reaching down before the wheel
        const h = e * 2.02;
        sweepZ(m, "bogie", P([[h - 0.09, 0.42], [h + 0.09, 0.42], [h + 0.07, 0.95], [h - 0.07, 0.95]]), side(s, 0.7, 0.92));
        m.slab("bogieLight", [[xc + e * 1.93, 0.435, s * 0.67], [xc + e * 1.93, 0.435, s * 0.79], [xc + e * 1.9, 0.74, s * 0.79], [xc + e * 1.9, 0.74, s * 0.67]], [e * 0.08, 0, 0]);
      }
    }
    for (const u of [-2.04, 2.04]) { const t = ngon(8, 0.11, 0, xc + u, 0.98); m.sweep("bogie", "z", t, -1.18, t, 1.18); }
    block(m, "bogie", xc - 0.4, xc + 0.4, 0.34, 0.93, -0.93, 0.93);
  });
}

/** The locomotive of the photograph: 460 014-4. */
export function sbbRe460(_v?: ParamValues): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  const shared: NoseScan = { memo: new Map(), scanCols: new Map() };
  const half = (): void => {
    m.scope("body", () => re460Half(m, RE460_NUMBER, shared));
    m.scope("roof", () => roofHalf(m));
    m.scope("end", () => end(m));
  };
  m.scope("front half", () => half());
  m.scope("rear half", () => m.turned(0, () => half()));
  m.scope("underframe", () => belly(m));
  m.scope("bogies", () => {
    for (const e of [1, -1]) m.scope(e > 0 ? "front bogie" : "rear bogie", () => m.bogie(() => bogie(m, e * RE460_PIVOT)));
  });
  m.scope("roof equipment", () => roof(m));
  return m;
}

/** The same locomotive for distant views (docs/models/lod.md): the raked face with its one screen, the black band, the grey roof. */
export function sbbRe460Lod(_v?: ParamValues): MeshBuilder {
  const back = (y: number): number => TIP - lerpTable(PROFILE, y);
  const bands = [[FOOT, RED, "grey"], [RED, EAVE, "red"], [EAVE, CROWN, "cap"]] as const;
  return locoLod({
    palette: PALETTE,
    shells: [{
      y0: FOOT, hw: [[FOOT, HW], [FOLD, HW], [WING, WING_HW], [CROWN, CROWN_HW]],
      tip: [[FOOT, back(FOOT)], [1.5, TIP], [2.0, back(2.0)], [FOLD, back(FOLD)], [CROWN, back(CROWN)]],
      setback: [[FOOT, 0.4], [FOLD, 0.35], [CROWN, 0.15]],
      side: [[FOOT, RED, "grey"], [RED, EAVE, "red"], [EAVE, CROWN, "roof"]], end: bands, roof: "roof",
      endWindows: [{ u: [-SCREEN.foot[0], SCREEN.foot[0]], y: [SCREEN.foot[1], SCREEN.head[1]], mat: "lodGlass" }],
      sideWindows: [{ u: [BAND_REAR, 7.7], y: BAND, mat: "band", mirror: true }],
    }],
    gear: [-1, 1].map((e) => ({ xc: e * RE460_PIVOT, half: HALF_BASE + 0.5, top: FOOT })),
  });
}
