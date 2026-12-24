// The CD Cargo 753.7: a T 478.3 "Brejlovec" (CD 753 / 750) rebuilt by CZ LOKO
// (Ceska Trebova) with a Caterpillar 3512 B DI-TA engine, a Siemens alternator and
// air-conditioned cabs; CD Cargo took thirty, 753 721 - 753 780, in 2008 - 2010. The
// carbody, frame and bogies stayed the original's, so this builder -- the `cdCargo7537`
// livery value of proc-vehicle-cd-750 (cd750.ts) -- draws the 750's body and running gear
// (cd750Body.ts, cd750Under.ts) and what the rebuild changed, measured on photographs
// (assets/cd-750): two flat drums of roof fans, the silencer's mushroom behind cab 1, three
// slanted grilles, the cooler's shutters over a closed cover, clear twin lamps, square
// deformation buffers, small treads, and CD Cargo's light blue and navy with the CD mark.
//
// The right side (+Z) is the one photographed square-on (photo-hostivice-lokomotiva-753-759-
// cd-cargo.jpg), the left side (-Z) the one the three-quarter photographs show (753 762, 753 778,
// 753 777); the left one adds a louvre and a slot by cab 1 and three louvres under the cooler.

import { MeshBuilder, ngon, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { ParamValues } from "./design.ts";
import { runningNumber } from "./cd163.ts";
import { triangulate } from "./cdLogo.ts";
import { mixedText, mixedWidth } from "./cd750Letters.ts";
import { letters, wordWidth } from "./letters.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { along, block, paint, rect, type Band } from "./dieselParts.ts";
import {
  BREJLOVEC_PALETTE, HALF_WIDTH, JOINT, LOUVRES, cabSide, decal, gutter, hood, louvre, noseX, onNose, portholes, ribs, shell, sidePanel, topLamp, windscreen,
  type FacePaint, type ShellPaint,
} from "./cd750Body.ts";
import { beamFace, bogieOf, frame, lowerEnd, underframe, type UnderPaint } from "./cd750Under.ts";
import { brejlovecLod } from "./cd750Loco.ts";

/** 753 762-4, legible on its front plate (photo-dieselova-lokomotiva-753-762-4-liberec.jpg). */
export const CD_CARGO_7537_NUMBER = runningNumber("753", "762");
/** Its UIC number, as lettered on the frame. */
const UIC_NUMBER = "CZ-\u010CDC 92 54 2 753 762-4";

const PALETTE = {
  ...BREJLOVEC_PALETTE,
  // CD Cargo's light blue and navy, the dark grey frame (sampled on the photographs, shade and glare averaged out)
  cargoBlue: paint("#2a8fd8"),
  navy: paint("#27437f"),
  roofNavy: paint("#2e4476", 0.6),
  frameGrey: paint("#4a4c52", 0.7),
  ploughYellow: paint("#e7b51c"),
  surround: paint("#eef0f2", 0.4),
  plate: paint("#c22a26"),
};

/** The paint by height: light blue up to the step under the cab's upper part and to 2.7 m on the sides, navy above. */
const FACE: readonly Band[] = [[1.65, 2.69, "cargoBlue"], [2.69, 3.5, "navy"]];
const CAB: readonly Band[] = [[1.65, 2.69, "cargoBlue"], [2.69, 3.46, "navy"], [3.46, 3.5, "roofNavy"]];
const SIDE: readonly Band[] = [[1.65, 2.7, "cargoBlue"], [2.7, 3.34, "navy"], [3.34, 3.5, "roofNavy"]];
const SHELL: ShellPaint = { face: FACE, cab: CAB, side: SIDE, dome: "roofNavy", roof: "roofNavy" };
const FRONT: FacePaint = { screen: "surround", field: "black", fairing: "surround", dome: "roofNavy", paneRim: "rubber", rail: "gearDark" };
const UNDER: UnderPaint = {
  frame: "frameGrey", plough: "white", ploughStripes: "black", ploughFoot: "ploughYellow", plate: "plate", plateInk: "white", gear: "gearDark", tank: "tankDark", reservoir: "airTank",
  number: CD_CARGO_7537_NUMBER, tailLamps: "lampHead", overBuffers: 8.33, treads: true,
};

/** The slanted grilles: [X0, X1, the side their slant is on (+1 toward cab 2)], 1.68 .. 2.6 m. */
const SLANTED: ReadonlyArray<readonly [number, number, number]> = [[-2.73, -1.93, 1], [0.73, 1.53, -1], [2.16, 2.97, -1]];

// ---------------------------------------------------------------------------

/** The CD Cargo 753.7 (753 762-4) in CD Cargo's light blue and navy. */
export function cdCargo7537(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  m.scope("body", () => {
    m.scope("shell", () => shell(m, SHELL));
    m.scope("frame", () => frame(m, UNDER));
    m.scope("roof", () => {
      hood(m, "roofNavy", "roofNavy");
      roofGear(m);
    });
  });
  for (const e of [1, -1])
    m.scope(e > 0 ? "front cab" : "rear cab", () => {
      m.scope("face", () => {
        face(m, e);
        beamFace(m, e, UNDER);
      });
      m.scope("lower end", () => lowerEnd(m, e, UNDER));
    });
  m.scope("sides", () => {
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideOf(m, s));
  });
  m.scope("bogies", () => {
    m.scope("rear bogie", () => bogieOf(m, -4.5, UNDER));
    m.scope("front bogie", () => bogieOf(m, 4.5, UNDER));
  });
  m.scope("underframe", () => underframe(m, UNDER));
  return m;
}

function roofGear(m: MeshBuilder): void {
  // two fans in flat drums behind the hood, 0.95 m across
  m.scope("fans", () => {
    for (const x of [3.6, 4.58])
      m.scope("fan", () => {
        m.prism("roofNavy", ngon(20, 0.47, 0, x, 0), 4.05, 4.2);
        m.prism("grille", ngon(20, 0.44, 0, x, 0), 4.2, 4.26);
        m.prism("louvre", ngon(20, 0.34, 0, x, 0), 4.26, 4.264);
      });
  });
  // the exhaust's mushroom behind cab 1 and the low silencer box running to the hood
  m.scope("exhaust", () => {
    m.emit("smoke", [-5.06, 4.31, 0], 0.13);
    m.prism("gearDark", ngon(14, 0.13, 0, -5.06, 0), 4.05, 4.22);
    m.loft("gearDark", ngon(14, 0.19, 0, -5.06, 0), 4.22, ngon(14, 0.13, 0, -5.06, 0), 4.31);
    block(m, "roofNavy", -4.78, -3.1, 4.05, 4.215, -0.4, 0.4);
  });
  m.scope("aerial", () => m.rod("gearDark", [5.1, 4.14, 0.2], [5.1, 4.45, 0.2], 0.03, 6));
}

// ---------------------------------------------------------------------------
// The ends

/** The Najbrt CD mark (the navy C, the white D), 1 high and 1.82 wide from its lower left corner. */
const MARK: ReadonlyArray<readonly [string, ReadonlyArray<readonly [number, number]>]> = [
  ["navy", [[0, 0], [0.8, 0], [0.8, 0.25], [0.3, 0.25], [0.3, 0.77], [0.92, 0.77], [0.92, 1], [0, 1]]],
  ["surround", [[1.0, 0], [1.82, 0], [1.82, 1], [0.97, 1], [0.97, 0.77], [1.55, 0.77], [1.55, 0.25], [1.0, 0.25]]],
];
const MARK_W = 1.82;

/** The mark's triangles (u, v) per colour, h high, lower left corner at (u0, v0); read toward -u when flipU. */
function mark(u0: number, v0: number, h: number, flipU: boolean): Array<{ mat: string; tris: Array<[number, number]> }> {
  return MARK.map(([mat, poly]) => ({
    mat,
    tris: triangulate(poly as Array<[number, number]>).map((i): [number, number] => {
      const [u, v] = poly[i]!;
      return [flipU ? u0 - u * h : u0 + u * h, v0 + v * h];
    }),
  }));
}

function face(m: MeshBuilder, e: number): void {
  windscreen(m, e, FRONT);
  topLamp(m, e, FRONT);
  // the CD mark, 0.37 m high (photo-dieselova-lokomotiva-753-762-4-liberec.jpg, photo-cdc-753752-novybor.jpg)
  m.scope("emblem", () => {
    const h = 0.37;
    for (const r of mark((-MARK_W * h) / 2, 1.85, h, false)) m.scope(r.mat === "navy" ? "c" : "d", () => onNose(m, r.mat, e, r.tris, 0.012));
  });
  // the remote-control sockets between the emblem and the windscreen, a grab iron at either foot corner
  m.scope("sockets", () => {
    for (const z of [-0.19, 0.19]) block(m, "rim", ...along(e, noseX(z, 2.38) - 0.02, noseX(z, 2.38) + 0.05), 2.33, 2.44, z - 0.045, z + 0.045);
  });
  m.scope("grab irons", () => {
    for (const s of [-1, 1]) {
      const p = (z: number, y: number): Vec3 => [e * (noseX(z, y) + 0.06), y, s * z];
      m.rod("gearDark", p(0.92, 1.65), p(0.92, 1.98), 0.016, 5, false);
      m.rod("gearDark", p(1.14, 1.65), p(1.14, 1.98), 0.016, 5, false);
      m.rod("gearDark", p(0.92, 1.98), p(1.14, 1.98), 0.016, 5);
    }
  });
}

// ---------------------------------------------------------------------------
// The sides

/** A slanted grille: X0 .. X1, 1.68 .. 2.6 m, the corner on the `slant` side (+1 toward +x) cut down to 2.08 m. */
function slantedGrille(m: MeshBuilder, s: number, x0: number, x1: number, slant: number): void {
  const [yb, yt, yc] = [1.68, 2.6, 2.08];
  const cut = 0.44 * (x1 - x0);
  // the slanted side's reach at height y
  const reach = (y: number): number => (y <= yc ? 0 : ((y - yc) / (yt - yc)) * cut);
  const ring: Ring = slant > 0 ? [[x0, yb], [x1, yb], [x1, yc], [x1 - cut, yt], [x0, yt]] : [[x0, yb], [x1, yb], [x1, yt], [x0 + cut, yt], [x0, yc]];
  m.scope("frame", () => sidePanel(m, "frameGrey", s, ring, 0.026));
  m.scope("slats", () => {
    const qs: Ring[] = [];
    const n = 11;
    for (let i = 0; i < n; i++) {
      const y = yb + 0.04 + ((yt - yb - 0.08) * (i + 0.5)) / n, r = reach(y + 0.028);
      const [a, b] = slant > 0 ? [x0 + 0.03, x1 - 0.03 - r] : [x0 + 0.03 + r, x1 - 0.03];
      qs.push(rect(a, y - 0.028, b, y + 0.028));
    }
    decal(m, "louvre", s, qs, 0.03);
  });
}

/** A plain louvre in the frame's grey. */
function greyLouvre(m: MeshBuilder, s: number, x0: number, x1: number, y0: number, y1: number, n: number): void {
  louvre(m, s, [[0, 9, "frameGrey"]], [], x0, x1, y0, y1, n, "open");
}

function sideOf(m: MeshBuilder, s: number): void {
  for (const [end, e] of [["cab 1", -1], ["cab 2", 1]] as const) m.scope(end, () => cabSide(m, s, e, "frameGrey", "gearDark"));
  portholes(m, s);
  const start = LOUVRES[0]![0] - 0.05;
  // the ribs stop at the grilles and at the plain panel of the logo
  const runs: Array<readonly [number, number, number, number]> = [];
  const [a, b, c] = SLANTED;
  if (s > 0) runs.push([-JOINT + 0.05, -4.2, 0, 9], [-4.2, a![0], 0, 2.0]);
  else runs.push([-3.7, a![0], 0, 1.75], [-JOINT + 0.05, -5.28, 0, 9]);
  runs.push([a![1], b![0], 0, 2.05], [b![1], c![0], 0, 9], [c![1], start, 0, 9]);
  ribs(m, s, SIDE, [], runs);
  m.scope("grilles", () => {
    SLANTED.forEach(([x0, x1, sl], i) => m.scope(`slanted ${i + 1}`, () => slantedGrille(m, s, x0, x1, sl)));
    m.scope("cooler", () => {
      // the shutters are painted like the body, their gaps thin and dark
      LOUVRES.forEach(([x0, x1], i) => m.scope(`upper ${i + 1}`, () => louvre(m, s, SIDE, [], x0, x1, 2.03, 3.22, 16, "shut")));
      // below: three louvres on the left side, a plain cover on the right
      if (s < 0) for (let i = 0; i < 3; i++) m.scope(`lower ${i + 1}`, () => greyLouvre(m, s, 3.13 + i * 0.73, 3.13 + (i + 1) * 0.73 - 0.05, 1.7, 1.95, 4));
      else m.scope("lower cover", () => sidePanel(m, "cargoBlue", s, rect(3.1, 1.69, 5.33, 1.97), 0.02));
    });
    if (s < 0) {
      m.scope("cab 1 louvre", () => greyLouvre(m, s, -5.25, -4.27, 1.75, 2.58, 11));
      m.scope("cab 1 slot", () => greyLouvre(m, s, -4.12, -3.86, 1.75, 2.14, 5));
    }
  });
  m.scope("logo", () => {
    // the group reads from the CD mark to "Cargo" on both sides
    const h = 0.47, gap = 0.16, th = 0.32;
    const tw = mixedWidth("Cargo", th, 0.2), mw = MARK_W * h;
    const total = mw + gap + tw;
    const dir = s > 0 ? 1 : -1;
    const start = -0.6 - (dir * total) / 2;
    const at = (tris: Array<[number, number]>): Vec3[] => tris.map(([x, y]): Vec3 => [x, y, s * (HALF_WIDTH + 0.006)]);
    for (const r of mark(start, 2.14, h, s < 0)) m.scope(r.mat === "navy" ? "c" : "d", () => m.facets(r.mat, at(r.tris), [0, 0, s]));
    m.scope("cargo", () => m.facets("surround", at(mixedText("Cargo", start + dir * (mw + gap), 2.22, th, s < 0, 0.2)), [0, 0, s]));
    // the lessor's and the builder's signs toward cab 1
    m.scope("signs", () => {
      const ing = wordWidth("ING", 0.24), cz = wordWidth("CZ LOKO", 0.11);
      const xc = -3.32;
      m.facets("surround", at(letters("ING", xc - (dir * ing) / 2, 2.24, 0.24, s < 0)), [0, 0, s]);
      const [x0, x1] = [xc - 0.42, xc + 0.42];
      const pill = (d: number): Ring => [[x0 + 0.09, 1.86 + d], [x1 - 0.09, 1.86 + d], [x1 - d, 1.95], [x1 - d, 2.05], [x1 - 0.09, 2.14 - d], [x0 + 0.09, 2.14 - d], [x0 + d, 2.05], [x0 + d, 1.95]];
      decal(m, "surround", s, [pill(0)], 0.004);
      decal(m, "cargoBlue", s, [pill(0.02)], 0.007);
      m.facets("surround", letters("CZ LOKO", xc - (dir * cz) / 2, 1.945, 0.11, s < 0).map(([x, y]): Vec3 => [x, y, s * (HALF_WIDTH + 0.01)]), [0, 0, s]);
    });
  });
  gutter(m, s, "roofNavy", 3.32, 3.35);
  // the UIC number on the frame, toward the reader's right on the right side, toward cab 1 on the left
  m.scope("frame number", () => {
    const w = strokeWidth(UIC_NUMBER, 0.05, 0.015);
    const xc = s > 0 ? 3.6 : -2.9;
    m.facets("white", strokeText(UIC_NUMBER, s > 0 ? xc - w / 2 : xc + w / 2, 1.4, 0.1, 0.05, 0.015, s < 0).map(([x, y]): Vec3 => [x, y, s * 1.504]), [0, 0, s]);
  });
}

// ---------------------------------------------------------------------------

/** The 753.7 for distant views (docs/models/lod.md): the Brejlovec's distant body in CD Cargo paint. */
export function cdCargo7537Lod(_params?: ParamValues, budget = 100): MeshBuilder {
  return brejlovecLod({ palette: PALETTE, face: FACE, side: SIDE, dome: "roofNavy", hood: "roofNavy", screen: "surround", frame: "frameGrey", plough: "white", tank: "tankDark", exhaust: false }, budget);
}
