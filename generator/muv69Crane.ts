// The hydraulic loading crane at the tail of the MUV 69 (muv69.ts), as MUV 69.960
// carries it at Straskov: a green column bolted to the rear edge of the deck, the
// boom folded forward over the deck with its jib hanging behind the cab, twin
// hose rails over the boom, a red bucket seat with its levers, grey gussets.
//
// The positions are the photograph's points put on the car's centre plane through
// its solved camera (muv69.ts). There the boom's hinge comes 0.2 m behind the
// couplers; it is drawn 0.3 m further forward so nothing reaches past them.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { sweepZ } from "./czElectricKit.ts";
import type { LocoBox } from "./lodLocos.ts";

const COLUMN = -2.86;
/** The boom's hinge on the column's head, and its far end, where the jib hangs. */
const HINGE: Vec3 = [-3.27, 2.84, 0];
const KNEE: Vec3 = [-0.06, 3.15, 0];
const JIB_END: Vec3 = [0.5, 1.62, 0];

/** A box beam between two points of the centre plane: half its height at each end, half its width. */
function beam(m: MeshBuilder, mat: string, a: Vec3, b: Vec3, ha: number, hb: number, w: number): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
  const q: Ring = [[a[0] - nx * ha, a[1] - ny * ha], [b[0] - nx * hb, b[1] - ny * hb], [b[0] + nx * hb, b[1] + ny * hb], [a[0] + nx * ha, a[1] + ny * ha]];
  sweepZ(m, mat, q, [-w, w]);
}

/** An upright prism closed at both ends. */
export function upright(m: MeshBuilder, mat: string, ring: Ring, y0: number, y1: number): void {
  m.prism(mat, ring, y0, y1);
  m.cap(mat, ring, y0, false);
}

/** A bent hose or rail. */
function hose(m: MeshBuilder, pts: readonly Vec3[], r = 0.012, mat = "rubber"): void {
  for (let i = 1; i < pts.length; i++) m.rod(mat, pts[i - 1]!, pts[i]!, r, 5);
}

export function crane(m: MeshBuilder, deck: number): void {
  m.scope("base", () => {
    m.prism("craneGreen", ngon(12, 0.21, 0, COLUMN, 0), deck, deck + 0.05);
    m.prism("craneGreen", ngon(12, 0.165, 0, COLUMN, 0), deck + 0.05, 1.42);
    upright(m, "craneGreenDark", ngon(12, 0.185, 0, COLUMN, 0), 1.42, 1.5);
    // the slewing housing on the column's side
    upright(m, "craneGreen", ngon(10, 0.09, 0, COLUMN + 0.05, -0.17), 0.98, 1.4);
    // the cross beam and the foot tube over the tail, joined by the leg cylinders
    block(m, "craneGreen", COLUMN - 0.2, COLUMN - 0.1, 1.17, 1.27, -0.62, 0.62);
    for (const s of [-1, 1]) {
      m.prism("craneGreen", ngon(10, 0.055, 0, COLUMN - 0.15, s * 0.46), 0.93, 1.17);
      const foot = ngon(10, 0.062, 0, COLUMN - 0.15, 0.89);
      sweepZ(m, "craneGreen", foot, side(s, 0.1, 0.66));
      sweepZ(m, "craneGreenDark", ngon(10, 0.075, 0, COLUMN - 0.15, 0.89), side(s, 0.56, 0.62));
      // the black braces from the corners of the deck up to the cross beam
      m.scope("brace", () => {
        const pts: Array<[number, number]> = [[1.215, 0.72], [1.2, 0.87], [1.1, 1.0], [0.55, 1.26]];
        for (let i = 1; i < pts.length; i++) {
          const [z0, y0] = pts[i - 1]!, [z1, y1] = pts[i]!;
          const q: Vec3[] = [[-3.12, y0, s * z0], [-3.12, y1, s * z1], [-3.12, y1 - 0.085, s * (z1 - 0.055)], [-3.12, y0 - (i === 1 ? 0 : 0.085), s * (z0 - (i === 1 ? 0.09 : 0.055))]];
          m.slab("frameBlack", q, [-0.035 - i * 0.001, 0, 0]);
        }
      });
    }
    // the grey gussets on the deck ahead of the column
    for (const z of [-0.13, 0.13]) {
      const g: Ring = [[COLUMN + 0.12, deck], [COLUMN + 0.42, deck], [COLUMN + 0.4, deck + 0.06], [COLUMN + 0.17, 1.2], [COLUMN + 0.12, 1.2]];
      sweepZ(m, "legGrey", g, [z - 0.012, z + 0.012]);
    }
    for (const s of [-1, 1]) m.rod("legGrey", [COLUMN - 0.02, 1.02, s * 0.15], [COLUMN + 0.03, deck + 0.012, s * 0.36], 0.026, 6);
  });
  m.scope("column", () => {
    beam(m, "craneGreen", [COLUMN, 1.5, 0], [-2.93, 2.42, 0], 0.125, 0.115, 0.105);
    beam(m, "craneGreen", [-2.925, 2.38, 0], HINGE, 0.115, 0.075, 0.1);
    // the bent plate up the front of the head catches the light
    sweepZ(m, "craneGreenDark", ngon(12, 0.075, 0, HINGE[0], HINGE[1]), [-0.15, 0.15]);
    sweepZ(m, "steel", ngon(8, 0.03, 0, HINGE[0], HINGE[1]), [-0.17, 0.17]);
  });
  m.scope("boom", () => {
    const root: Vec3 = [-2.62, 2.96, 0];
    // the deep plates at the hinge, the tube beyond
    for (const s of [-1, 1]) {
      const q: Ring = [[HINGE[0] - 0.06, HINGE[1] - 0.03], [-2.72, 2.72], [-2.5, 2.72], [-2.3, 2.93], [-2.62, 3.04], [-2.86, 3.05]];
      sweepZ(m, "craneGreen", q, side(s, 0.108, 0.13));
    }
    beam(m, "craneGreen", [-3.0, 2.93, 0], [-2.4, 2.965, 0], 0.07, 0.07, 0.107);
    m.rod("craneGreen", root, KNEE, 0.072, 12);
    sweepZ(m, "craneGreenDark", ngon(12, 0.09, 0, KNEE[0], KNEE[1]), [-0.11, 0.11]);
    sweepZ(m, "steel", ngon(8, 0.03, 0, KNEE[0], KNEE[1]), [-0.13, 0.13]);
    // two frames on the boom carry the hose rails
    for (const x of [-2.32, -1.2]) {
      const y = 2.96 + ((x + 2.62) * 0.19) / 2.56;
      for (const s of [-1, 1]) {
        const q: Vec3[] = [[x - 0.05, y + 0.04, s * 0.05], [x + 0.05, y + 0.04, s * 0.05], [x - 0.02, y + 0.3, s * 0.125], [x - 0.13, y + 0.3, s * 0.125]];
        m.slab("craneGreen", q, [0, 0, -s * 0.014]);
      }
      sweepZ(m, "craneGreen", ngon(6, 0.016, 0, x - 0.08, y + 0.295), [-0.12, 0.12]);
    }
    for (const s of [-1, 1]) {
      const z = s * 0.125;
      hose(m, [[KNEE[0], KNEE[1] + 0.1, s * 0.08], [-1.28, 3.375, z], [-2.4, 3.29, z], [HINGE[0] + 0.02, HINGE[1] + 0.1, s * 0.11]], 0.014, "craneGreen");
    }
  });
  m.scope("lift cylinder", () => {
    const foot: Vec3 = [-2.62, 1.5, 0], head: Vec3 = [-2.55, 2.76, 0];
    m.rod("craneGreen", foot, [-2.583, 2.17, 0], 0.056, 10);
    m.rod("craneGreenDark", [-2.587, 2.1, 0], [-2.583, 2.17, 0], 0.066, 10);
    m.rod("steel", [-2.583, 2.17, 0], head, 0.03, 8);
    block(m, "craneGreen", COLUMN + 0.1, -2.56, 1.43, 1.53, -0.07, 0.07);
  });
  m.scope("jib", () => {
    beam(m, "craneGreen", KNEE, JIB_END, 0.095, 0.06, 0.06);
    m.rod("craneGreen", [-1.05, 2.92, 0], [-0.32, 2.88, 0], 0.045, 8);
    m.rod("steel", [-0.32, 2.88, 0], [0.0, 2.865, 0], 0.024, 6);
    for (const s of [-1, 1]) {
      const lug: Ring = [[-1.12, 3.05], [-1.12, 2.88], [-1.0, 2.88], [-0.9, 3.05]];
      sweepZ(m, "craneGreen", lug, side(s, 0.05, 0.065));
      // the gusset the jib's cylinder pushes on
      const g: Ring = [[-0.04, 2.84], [0.05, 2.62], [0.14, 2.58], [0.05, 2.86]];
      sweepZ(m, "craneGreen", g, side(s, 0.062, 0.076));
    }
    m.scope("hook", () => {
      m.rod("steel", [JIB_END[0], JIB_END[1] + 0.02, 0], [JIB_END[0], JIB_END[1] - 0.14, 0], 0.022, 6);
      const o: Vec3[] = [];
      for (let i = 0; i <= 7; i++) {
        const a = Math.PI / 2 - (i * Math.PI * 1.5) / 7;
        o.push([JIB_END[0] + 0.05 * Math.cos(a), JIB_END[1] - 0.19 + 0.05 * Math.sin(a), 0]);
      }
      hose(m, o, 0.015, "steel");
    });
  });
  m.scope("hoses", () => {
    for (const s of [-1, 1]) {
      const z = s * 0.1;
      // the loop over the knee, the loops behind the hinge down to the column
      hose(m, [[-0.16, 3.2, z], [-0.02, 3.36, z], [0.2, 3.4, z], [0.34, 3.27, z], [0.28, 3.1, z], [0.1, 2.95, s * 0.075]]);
      hose(m, [[HINGE[0] + 0.02, HINGE[1] + 0.1, s * 0.115], [-3.35, 2.8, z], [-3.35, 2.55, s * 0.14], [-3.24, 2.34, s * 0.16], [-3.06, 2.3, s * 0.12]]);
      hose(m, [[-2.98, 2.22, s * 0.11], [-3.2, 2.2, s * 0.17], [-3.24, 2.02, s * 0.16], [-3.08, 1.86, s * 0.12], [-2.95, 1.72, s * 0.11]]);
    }
  });
  m.scope("seat", () => {
    // a red plastic bucket facing the deck, on a grey stool
    const z0 = 0.05, z1 = 0.45, t = 0.022;
    const p: Ring = [[-1.92, 1.52], [-2.05, 1.475], [-2.3, 1.46], [-2.41, 1.52], [-2.47, 1.68], [-2.5, 1.88]];
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1]!, b = p[i]!;
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = ((b[1] - a[1]) / len) * t, ny = (-(b[0] - a[0]) / len) * t;
      const k = i === p.length - 1 ? 0.03 : 0;
      m.slab("red", [[a[0], a[1], z0], [b[0], b[1], z0 + k], [b[0], b[1], z1 - k], [a[0], a[1], z1]], [-nx, -ny, 0]);
    }
    for (const z of [0.045, 0.455]) sweepZ(m, "red", [[-2.02, 1.47], [-2.3, 1.455], [-2.42, 1.53], [-2.4, 1.6], [-2.2, 1.55]], [z - 0.008, z + 0.008]);
    block(m, "legGrey", -2.36, -2.06, 1.395, 1.425, 0.12, 0.38);
    m.prism("legGrey", ngon(6, 0.03, 0, -2.2, 0.25), 1.425, 1.45);
    for (const z of [0.13, 0.37]) {
      m.rod("legGrey", [-2.09, 1.4, z], [-2.07, deck + 0.004, z], 0.022, 6);
      m.rod("legGrey", [-2.34, 1.4, z], [-2.12, deck + 0.03, z], 0.022, 6);
    }
    block(m, "legGrey", -2.16, -2.0, deck, deck + 0.02, 0.1, 0.4);
  });
  m.scope("levers", () => {
    block(m, "craneGreenDark", COLUMN + 0.12, COLUMN + 0.3, 1.55, 1.66, -0.24, -0.06);
    for (let i = 0; i < 4; i++) {
      const z = -0.225 + i * 0.05;
      m.rod("steel", [COLUMN + 0.22, 1.66, z], [COLUMN + 0.36, 1.86 + (i % 2) * 0.04, z], 0.008, 4);
      m.rod("cabWhite", [COLUMN + 0.36, 1.86 + (i % 2) * 0.04, z], [COLUMN + 0.38, 1.89 + (i % 2) * 0.04, z], 0.02, 6);
    }
    // the work lamp's white dish on its stalk
    m.rod("legGrey", [COLUMN + 0.28, 1.6, 0.2], [COLUMN + 0.42, 2.0, 0.2], 0.012, 5);
    m.loft("cabWhite", ngon(12, 0.05, 0, COLUMN + 0.42, 0.2), 2.0, ngon(12, 0.09, 0, COLUMN + 0.42, 0.2), 2.05);
    m.cap("cabWhite", ngon(12, 0.05, 0, COLUMN + 0.42, 0.2), 2.0, false);
  });
  // the round white disc behind the column
  m.scope("disc", () => {
    const disc = ngon(20, 0.28, 0, -0.14, 1.6);
    m.sweep("cabWhite", "x", disc, -3.14, disc, -3.12);
    block(m, "craneGreenDark", -3.12, -2.98, 1.52, 1.62, -0.06, 0.06);
  });
}

/** The crane's column, boom and jib for the distant model. */
export function craneLodBoxes(deck: number): LocoBox[] {
  return [
    { name: "column", mat: "craneGreen", x: [-3.02, -2.72], y: [deck, 2.95], w: 0.14, top: false },
    { name: "boom", mat: "craneGreen", x: [-3.27, 0.02], y: [2.9, 3.12], w: 0.12 },
    { name: "jib", mat: "craneGreen", x: [0.1, 0.3], y: [1.75, 2.9], w: 0.08, top: false, optional: 5 },
  ];
}
