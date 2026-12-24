// Puts the CD 750, 753 and 754 together from the "Brejlovec" body (cd750Body.ts) and running
// gear (cd750Under.ts), with what tells the classes apart on the photographs: the 750 and 753
// have one square exhaust at the head of the hood and two flush fans, the 754 two stacks side by
// side and two raised fan domes. The low-detail model of every Brejlovec is here too.

import { MeshBuilder, ngon } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { mixedText } from "./cd750Letters.ts";
import { along, block, rect, type Band } from "./dieselParts.ts";
import type { LodShell } from "./lodKit.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { locoLod, overlay, screen as lodScreen, sideWindows } from "./lodLocos.ts";
import {
  BREJLOVEC_PALETTE, HALF_WIDTH, HOOD, HOOD_TOP, JOINT, LOUVRES, PAINT_EDGE, cabSide, centredEmblem, decal, gutter, hood, louvre, onNose,
  portholes, quadTris, ribs, shell, sidePanel, sidePlate, topLamp, windscreen, type BrejlovecLivery, type FacePaint, type Zone,
} from "./cd750Body.ts";
import { beamFace, bogieOf, frame, lowerEnd, underframe, type UnderPaint } from "./cd750Under.ts";

const OVER_BUFFERS = 8.27;

/** The 750 liveries' yellow: low at the cabs, up a diagonal behind each, high along the machine room (X from s - 7.65). */
function sweepZones(mat: string): Zone[] {
  const z = (pts: ReadonlyArray<readonly [number, number]>): Zone => ({ mat, pts: pts.map(([s, y]): [number, number] => [s - 7.65, y]) });
  return [
    z([[1.88, 1.65], [4.45, 1.65], [3.96, 2.0], [1.88, 2.0]]),
    z([[3.55, 1.65], [4.45, 1.65], [3.0, 2.7], [2.1, 2.7]]),
    z([[2.1, 2.44], [12.9, 2.44], [12.9, 2.7], [2.1, 2.7]]),
    z([[10.85, 1.65], [11.65, 1.65], [12.95, 2.7], [12.1, 2.7]]),
    z([[10.85, 1.65], [13.42, 1.65], [13.42, 2.0], [11.27, 2.0]]),
  ];
}

/** Where the side's emblem stands: behind cab 1 on the right side, by the louvres on the left (photographs of each). */
const emblemX = (s: number): number => (s > 0 ? -4.27 : 2.5);
const PLATE_X = 0.13;
/** The service door in the ribs under the third porthole, its corner cut. */
const DOOR: readonly [number, number] = [-2.86, -2.06];

const underPaint = (l: BrejlovecLivery): UnderPaint => ({
  frame: l.frame, plough: l.plough, plate: l.plate, plateInk: l.plateInk, gear: l.gear, tank: l.tank, reservoir: "airTank", number: l.number,
  tailLamps: "lampRed", overBuffers: OVER_BUFFERS,
  ...(l.redOutside ? { redOutside: true } : {}),
  ...(l.ploughStripes ? { ploughStripes: l.ploughStripes } : {}),
  ...(l.ploughFoot ? { ploughFoot: l.ploughFoot } : {}),
  ...(l.ploughFootSplit ? { ploughFootSplit: l.ploughFootSplit } : {}),
  ...(l.bogieEdge ? { bogieEdge: l.bogieEdge } : {}),
  ...(l.bufferEdge ? { bufferEdge: l.bufferEdge } : {}),
});

/** A CD 750, 753 or 754 in livery `l`. */
export function buildBrejlovec(l: BrejlovecLivery): MeshBuilder {
  const m = new MeshBuilder({ ...BREJLOVEC_PALETTE, ...l.palette });
  const under = underPaint(l);
  m.scope("body", () => {
    m.scope("shell", () => shell(m, l));
    m.scope("frame", () => frame(m, under));
    m.scope("roof", () => {
      hood(m, l.hood, l.roof);
      roofGear(m, l);
    });
  });
  const face: FacePaint = { screen: l.screen, field: l.field, fairing: l.fairing, dome: l.dome, paneRim: "rim", rail: l.rails ?? "handrail" };
  for (const e of [1, -1])
    m.scope(e > 0 ? "front cab" : "rear cab", () => {
      m.scope("face", () => {
        windscreen(m, e, face);
        topLamp(m, e, face);
        const badge = l.noseEmblem ?? l.emblem;
        if (badge) m.scope("emblem", () => onNose(m, badge, e, centredEmblem(2.14, 0.37, false).map(([u, v]): [number, number] => [u * 1.27, v]), 0.012));
        // the heating line's socket on the ledge at the nose's foot
        m.scope("socket", () => {
          block(m, "gearDark", ...along(e, 7.5, 7.68), 1.66, 1.74, -0.1, 0.1);
          block(m, l.frame, ...along(e, 7.5, 7.71), 1.74, 1.83, -0.17, 0.17);
        });
        beamFace(m, e, under);
      });
      m.scope("lower end", () => lowerEnd(m, e, under));
    });
  m.scope("sides", () => {
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideOf(m, l, s));
  });
  m.scope("bogies", () => {
    m.scope("rear bogie", () => bogieOf(m, -4.5, under));
    m.scope("front bogie", () => bogieOf(m, 4.5, under));
  });
  m.scope("underframe", () => underframe(m, under));
  return m;
}

function roofGear(m: MeshBuilder, l: BrejlovecLivery): void {
  const twin = l.cls === "754";
  // the resistor rack behind cab 1: finned tubes lying along the roof between two end plates
  m.scope("resistor rack", () => {
    const [x0, x1] = twin ? [-4.45, -3.6] : [-5.15, -4.25];
    for (let i = 0; i < 6; i++) {
      const z = -0.55 + i * 0.22;
      const q = ngon(8, 0.095, 0, z, 4.32);
      m.sweep("exhaust", "x", q, x0, q, x1);
    }
    for (const x of [x0 + 0.08, x1 - 0.1]) block(m, "gearDark", x - 0.03, x + 0.03, 3.98, 4.3, -0.66, 0.66);
    // its cable duct back to the hood
    m.rod("gearDark", [x1, 4.3, 0.3], [x1 + 0.3, 4.3, 0.3], 0.03, 6);
    m.rod("gearDark", [x1 + 0.3, 4.3, 0.3], [x1 + 0.42, 4.1, 0.3], 0.03, 6);
  });
  m.scope("exhaust", () => {
    for (const z of twin ? [-0.27, 0.27] : [0]) {
      const [a, b] = twin ? [-3.12, -2.81] : [-3.14, -2.79];
      const h = twin ? 0.16 : 0.18;
      m.emit("smoke", [(a + b) / 2, 4.6, z], h);
      block(m, "exhaust", a, b, 4.05, 4.58, z - h, z + h);
      block(m, "steel", a - 0.015, b + 0.015, 4.56, 4.6, z - h - 0.015, z + h + 0.015);
      m.facets("louvre", quadTris([a + 0.03, 4.602, z - h + 0.03], [b - 0.03, 4.602, z - h + 0.03], [b - 0.03, 4.602, z + h - 0.03], [a + 0.03, 4.602, z + h - 0.03]), [0, 1, 0]);
    }
  });
  m.scope("fans", () => {
    for (const x of [3.62, 4.72]) {
      m.prism(l.roof, ngon(20, 0.47, 0, x, 0), 4.05, 4.19);
      if (twin) {
        // the 754's fans stand under low domes
        m.loft("grille", ngon(20, 0.43, 0, x, 0), 4.19, ngon(20, 0.3, 0, x, 0), 4.31);
        m.prism("louvre", ngon(12, 0.13, 0, x, 0), 4.31, 4.335);
      } else {
        m.prism("louvre", ngon(20, 0.41, 0, x, 0), 4.19, 4.194);
        for (let k = 0; k < 3; k++) {
          const a = (k * Math.PI) / 3;
          m.rod("grille", [x - 0.4 * Math.cos(a), 4.2, -0.4 * Math.sin(a)], [x + 0.4 * Math.cos(a), 4.2, 0.4 * Math.sin(a)], 0.012, 4);
        }
      }
    }
  });
  m.scope("hood covers", () => {
    for (const [a, b] of [[-1.9, -1.0], [-0.3, 0.6], [1.3, 2.2]] as const) block(m, l.hood, a, b, HOOD_TOP, HOOD_TOP + 0.03, -0.7, 0.7);
  });
  m.scope("aerial", () => m.rod("gearDark", [-5.6, 4.14, 0.25], [-5.6, 4.55, 0.25], 0.022, 6));
}

function sideOf(m: MeshBuilder, l: BrejlovecLivery, s: number): void {
  const zones = l.sweep ? sweepZones(l.sweep) : [];
  for (const [end, e] of [["left cab", -1], ["right cab", 1]] as const) m.scope(end, () => cabSide(m, s, e, l.frame, l.rails ?? "handrail", l.badge));
  portholes(m, s);
  const xe = emblemX(s);
  const start = LOUVRES[0]![0] - 0.02;
  // the plain panels between the ribs: the emblem's and the service door's
  const [p0, p1] = [xe - 0.33, xe + 0.33];
  const top = 2.45, foot = l.emblem ? top : 0;
  const runs: Array<readonly [number, number, number, number]> = [];
  const near = -JOINT + 0.05;
  if (s > 0) runs.push([near, p0, 0, 9], [p0, p1, foot, 9], [p1, DOOR[0], 0, 9], [DOOR[1], start, 0, 9]);
  else runs.push([near, DOOR[0], 0, 9], [DOOR[1], p0, 0, 9], [p0, p1, foot, 9], [p1, start, 0, 9]);
  ribs(m, s, l.side, zones, runs);
  if (l.sweep) m.scope("sweep", () => decal(m, l.sweep!, s, zones.map((z) => z.pts), 0.003));
  m.scope("service door", () => {
    const [a, b] = DOOR;
    const line = (x0: number, y0: number, x1: number, y1: number) => {
      const n = Math.hypot(x1 - x0, y1 - y0), dx = (-(y1 - y0) / n) * 0.006, dy = ((x1 - x0) / n) * 0.006;
      decal(m, "seam", s, [[[x0 - dx, y0 - dy], [x1 - dx, y1 - dy], [x1 + dx, y1 + dy], [x0 + dx, y0 + dy]]], 0.006);
    };
    line(a + 0.02, 1.68, a + 0.02, 2.44);
    line(a + 0.02, 2.44, b - 0.28, 2.44);
    line(b - 0.28, 2.44, b - 0.02, 2.12);
    line(b - 0.02, 2.12, b - 0.02, 1.68);
    louvre(m, s, l.side, zones, a + 0.16, b - 0.14, 1.7, 2.02, 5, "open");
  });
  m.scope("radiator", () => LOUVRES.forEach(([a, b], i) => m.scope(i === 0 ? "left panel" : "right panel", () => louvre(m, s, l.side, zones, a, b, 1.98, 3.26, l.shutters === "open" ? 13 : 15, l.shutters))));
  const mark = l.emblem;
  if (mark) m.scope("emblem", () => {
    if (l.emblemPanel) sidePanel(m, l.emblemPanel, s, rect(p0 + 0.03, 1.98, p1 - 0.03, top - 0.01), 0.012);
    m.facets(mark, centredEmblem(2.05, 0.33, s < 0).map(([u, y]): Vec3 => [xe + u, y, s * (HALF_WIDTH + 0.016)]), [0, 0, s]);
  });
  const wm = l.wordmark;
  if (wm)
    m.scope("wordmark", () => {
      // after the emblem to the reader's right (+x on the right side, -x on the left), over the ribs
      m.facets(wm.mat, mixedText(wm.text, xe + (s > 0 ? 1 : -1) * 0.34, wm.v, wm.h, s < 0).map(([x, y]): Vec3 => [x, y, s * (HALF_WIDTH + 0.027)]), [0, 0, s]);
    });
  if (l.sidePlate !== false) m.scope("number plate", () => sidePlate(m, s, l.number, PLATE_X, 2.06, l.plate, l.plateInk));
  gutter(m, s, l.gutter ?? l.roof, l.gutter ? 3.3 : 3.32, l.gutter ? 3.42 : 3.35);
  m.scope("frame lettering", () => {
    const text = (t: string, xc: number, y: number, h: number, w: number) => {
      const tw = strokeWidth(t, w, w * 0.3);
      m.facets("white", strokeText(t, s > 0 ? xc - tw / 2 : xc + tw / 2, y, h, w, w * 0.3, s < 0).map(([x, v]): Vec3 => [x, v, s * 1.504]), [0, 0, s]);
    };
    if (l.frameText) text(l.frameText, PLATE_X, 1.42, 0.1, 0.05);
    // the warning of the 3 kV heating line by each cab's ladder
    if (l.cls !== "753") for (const e of [-1, 1]) {
      text("EL.TOPENI", e * 6.92, 1.42, 0.08, 0.038);
      text("3000 V", e * 6.92, 1.29, 0.08, 0.038);
    }
  });
}

// ---------------------------------------------------------------------------
// Distant views

interface BrejlovecLodPaint {
  palette: BrejlovecLivery["palette"];
  face: BrejlovecLivery["face"];
  side: BrejlovecLivery["side"];
  dome: string;
  hood: string;
  screen: string;
  frame: string;
  plough: string;
  tank: string;
  sweep?: string;
  /** The exhaust's box, where one stands over the hood. */
  exhaust: boolean;
}

/** A Brejlovec for distant views (docs/models/lod.md): the overhanging cab with its framed windscreen, the hood, the top lamps. */
export function brejlovecLod(l: BrejlovecLodPaint, budget = 100): MeshBuilder {
  // the paint up to the eaves, the roof's above
  const above = (bands: BrejlovecLivery["side"]): Band[] => [...bands.filter(([a]) => a < 3.4).map(([a, b, mat]): Band => [a, b > 3.2 ? 3.5 : b, mat]), [3.5, 5, l.dome]];
  const side = above(l.side);
  const under = l.face.map(([a, b, mat]): Band => [a, Math.min(b, 2.74), mat]);
  const nose = under.reduce((p, q) => (q[1] - q[0] > p[1] - p[0] ? q : p))[2];
  const body: LodShell = {
    y0: 1.65,
    hw: [[1.65, HALF_WIDTH], [3.5, HALF_WIDTH], [4.15, 0.6]],
    tip: [[1.65, 7.55], [3.66, 7.76], [4.15, JOINT]],
    side: l.sweep ? overlay(side, 2.3, PAINT_EDGE, l.sweep) : side,
    // the nose in its widest band's paint under the windscreen's frame
    end: [[1.65, 2.74, nose], [2.74, 3.66, l.screen], [3.66, 5, l.dome]],
    roof: l.dome,
    endWindows: lodScreen(0.05, 1.25, 2.87, 3.55),
    sideWindows: sideWindows([[6.64, 7.45], [5.96, 6.43]].map(([a, b]) => ({ u: [a!, b!] as const, y: [2.81, 3.4] as const })), 0.3, true),
  };
  return locoLod({
    palette: { ...BREJLOVEC_PALETTE, ...l.palette },
    shells: [body],
    boxes: [
      { name: "frame", mat: l.frame, x: [-7.72, 7.72], y: [1.23, 1.65], w: 1.48 },
      { name: "hood", mat: l.hood, x: [HOOD[0], HOOD[1]], y: [3.5, HOOD_TOP], w: [1.49, 0.97] },
      ...[-1, 1].map((e) => ({ name: "plough", mat: l.plough, x: e > 0 ? [6.9, 7.7] as const : [-7.7, -6.9] as const, y: [0.24, 1.23] as const, w: 1.42, top: false as const, optional: 0.3 })),
      { name: "fuel tank", mat: l.tank, x: [-1.61, 1.67], y: [0.25, 1.23], w: 1.28, top: false, optional: 0.12 },
      ...[-1, 1].map((e) => ({ name: "top lamp", mat: l.screen, x: e > 0 ? [7.1, 7.82] as const : [-7.82, -7.1] as const, y: [3.7, 4.11] as const, w: 0.23, optional: 0.14 })),
      ...(l.exhaust ? [{ name: "exhaust", mat: "exhaust", x: [-3.12, -2.78] as const, y: [4.1, 4.6] as const, w: 0.25, optional: 0.05 }] : []),
    ],
    gear: [-1, 1].map((e) => ({ xc: e * 4.5, half: 1.75, top: 1.23 })),
  }, budget);
}
