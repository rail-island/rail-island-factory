// The Alstom Citadis 402 (docs/models/recognisable-trams.md): 44 m in seven
// sections, skirted almost to the street. Three cities' cars share the sections,
// doors, windows, bogies and roof drawn here; each brings its own nose, paint and
// trim (tramCitadisBordeaux.ts, tramCitadisDublin.ts, tramCitadisDubai.ts).

import type { BusFace } from "./busFace.ts";
import { BORDEAUX } from "./tramCitadisBordeaux.ts";
import { DUBAI } from "./tramCitadisDubai.ts";
import { DUBLIN } from "./tramCitadisDublin.ts";
import { arm, bogies, lay, lowFloor } from "./worldTramShapes.ts";
import type { EndShape, Stack, TramCtx, TramWindow, WorldTramSpec } from "./worldTramKit.ts";
import { block, side } from "./vehicleParts.ts";

type P2 = [number, number];

/** What one city's car has of its own. */
export interface Citadis402 {
  width: number;
  section: P2[];
  face: BusFace;
  eave: number;
  paint: Stack;
  colors: Record<string, string>;
  /** The side windows' heights and frame width, in "ribbon". */
  window: { y: P2; fw: number };
  doorPaint: string;
  /** Each door leaf's light, for doors that are glass nearly to the floor. */
  doorLight?: P2;
  /** The skirt over a bogie: a flush panel, or one under two stepped notches. */
  bogieCover: "panel" | "notched";
  coverPaint?: string;
  joints: { inset: number; folds: number; depth: number; foot: number };
  /** Bordeaux's coloured line beside the first door. */
  logo?: boolean;
  /** Dubai's grey dunes along the skirt. */
  dunes?: boolean;
  /** The distant model's end and screen. */
  frontShape: EndShape;
  screen: P2;
}

const SECTIONS = [7.55, 5.9, 4.4, 5.9, 4.4, 5.9, 7.55];
const GAP = 0.4;
const L = 44;
const AT = lay(SECTIONS, GAP);
/** A single leaf behind each cab, two double doors in the second and sixth sections, one in the fourth. */
const DOORS: P2[] = [[2.95, 3.85], ...[1, 5].flatMap((i): P2[] => [[AT.at(i, 0.5), AT.at(i, 1.8)], [AT.at(i, 4.1), AT.at(i, 5.4)]]), [AT.at(3, 2.3), AT.at(3, 3.6)], [L - 3.85, L - 2.95]];
const TRUCKS = [5.45, AT.mid(2), AT.mid(4), L - 5.45];
const WB = 1.6;
const PANTOGRAPH = AT.mid(4);
/** The side windows' spans. */
const CAB: P2[] = [[4.0, 5.55], [5.62, 7.2]];
const PANES: P2[] = [
  ...CAB, ...[1, 5].map((i): P2 => [AT.at(i, 2.0), AT.at(i, 3.9)]), [AT.at(3, 0.35), AT.at(3, 2.15)], [AT.at(3, 3.75), AT.at(3, 5.55)],
  ...[2, 4].flatMap((i): P2[] => [[AT.at(i, 0.5), AT.at(i, 2.17)], [AT.at(i, 2.23), AT.at(i, 3.9)]]), ...CAB.map(([a, b]): P2 => [L - b, L - a]),
];

const LIVERIES: Readonly<Record<string, Citadis402>> = { bordeaux: BORDEAUX, dublin: DUBLIN, dubai: DUBAI };

/** The skirt's panels on both sides of section `i`: seams under the windows, the bogie's cover, door markers. */
function skirts(k: TramCtx, c: Citadis402, i: number): void {
  const { m, X } = k;
  const hw = c.width / 2;
  const [s0, s1] = [AT.at(i, 0), AT.at(i, 0) + SECTIONS[i]!];
  const sheet = (sd: number, mat: string, u0: number, u1: number, y0: number, y1: number, proud: number) => block(m, mat, X(u1), X(u0), y0, y1, ...side(sd, hw - 0.01 - proud, hw + proud));
  const inHere = (u: readonly [number, number]) => u[0] >= s0 && u[1] <= s1;
  const truck = TRUCKS.find((t) => t > s0 && t < s1);
  for (const sd of [1, -1]) m.scope(sd > 0 ? "right skirt" : "left skirt", () => {
    m.scope("seams", () => {
      for (const [u0, u1] of PANES.filter(inHere)) {
        // over a bogie the cover's own edges are the seams
        if (truck === undefined) sheet(sd, "seam402", u0, u1, 0.66, 0.672, 0.004);
        sheet(sd, "seam402", u0 - 0.006, u0 + 0.006, 0.3, 0.98, 0.0035);
        sheet(sd, "seam402", u1 - 0.006, u1 + 0.006, 0.3, 0.98, 0.0035);
      }
    });
    if (truck !== undefined) m.scope("bogie cover", () => {
      const a = 1.3;
      if (c.bogieCover === "panel") {
        sheet(sd, "seam402", truck - a - 0.012, truck + a + 0.012, 0.25, 0.732, 0.005);
        sheet(sd, c.coverPaint ?? "body", truck - a, truck + a, 0.24, 0.72, 0.016);
        return;
      }
      // Dublin's: a dark gap stepped up over each wheel, the cover's raised middle between
      sheet(sd, "gap402", truck - a - 0.05, truck + a + 0.05, 0.25, 0.58, 0.005);
      for (const d of [-WB / 2, WB / 2]) sheet(sd, "gap402", truck + d - 0.42, truck + d + 0.42, 0.57, 0.7, 0.006);
      sheet(sd, "body", truck - a, truck + a, 0.24, 0.53, 0.018);
      sheet(sd, "body", truck - 0.34, truck + 0.34, 0.52, 0.64, 0.0185);
    });
    m.scope("door markers", () => {
      for (const [u0, u1] of DOORS.filter(inHere)) for (const u of [u0 - 0.13, u1 + 0.07]) sheet(sd, "marker", u, u + 0.06, 0.36, 0.4, 0.008);
    });
  });
}

/** The roof of section `i`: a raised deck of covers between the coved edges, louvred air conditioning, resistors. */
function roofDeck(k: TramCtx, i: number): void {
  const { m, X, s } = k;
  const len = SECTIONS[i]!;
  const end = i === 0 || i === SECTIONS.length - 1;
  // the end sections' decks stop short of the nose's dome
  const [d0, d1] = end ? [0.35, len - 3.5] : [0.3, len - 0.3];
  const at = (d: number): number => (i === 0 ? X(AT.at(0, len - d)) : X(AT.at(i, d)));
  const box = (mat: string, a: number, b: number, y0: number, y1: number, z0: number, z1: number) => block(m, mat, Math.min(at(a), at(b)), Math.max(at(a), at(b)), y0, y1, z0, z1);
  const H = s.height;
  const well = i === 4;
  m.scope("covers", () => {
    const n = Math.max(2, Math.round((d1 - d0) / 1.9));
    const w = (d1 - d0) / n;
    for (let q = 0; q < n; q++) {
      const [a, b] = [d0 + q * w + 0.03, d0 + (q + 1) * w - 0.03];
      if (well) continue;
      m.scope(`cover ${q + 1}`, () => {
        // odd covers are air conditioning with louvres, even ones plain hatches
        const louvred = q % 2 === 0;
        box("deck", a, b, H - 0.05, H + (louvred ? 0.11 : 0.07), -0.66, 0.66);
        if (louvred) {
          for (const sd of [-1, 1]) for (let r = 0; r < 5; r++) {
            const g = a + 0.18 + ((b - a - 0.5) * r) / 4;
            box("grilleDark", g, g + 0.14, H + 0.1, H + 0.116, ...side(sd, 0.16, 0.54));
          }
        } else {
          box("grilleDark", a + 0.25, b - 0.25, H + 0.06, H + 0.076, -0.05, 0.05);
          for (const sd of [-1, 1]) box("steel", (a + b) / 2 - 0.1, (a + b) / 2 + 0.1, H + 0.06, H + 0.095, ...side(sd, 0.38, 0.42));
        }
      });
    }
  });
  // low fairings along both edges hide the gear from the street
  m.scope("fairings", () => {
    for (const sd of [-1, 1]) box("roof", d0, d1, H - 0.06, H + 0.09, ...side(sd, 0.74, 0.8));
  });
  if (end) m.scope("aerial", () => {
    box("grilleDark", d1 + 0.25, d1 + 0.45, H - 0.02, H + 0.05, -0.08, 0.08);
    const x = at(d1 + 0.35);
    m.rod("grilleDark", [x, H + 0.04, 0], [x, H + 0.34, 0], 0.012, 5);
  });
}

export function citadis402Spec(livery: string): WorldTramSpec {
  const c = LIVERIES[livery]!;
  const windows = PANES.map((u): TramWindow => ({ u, y: c.window.y, frame: "ribbon", fw: c.window.fw, round: 0.06 }));
  return lowFloor({
    sections: SECTIONS, gap: GAP, width: c.width, height: 3.3, front: "modern",
    doors: DOORS,
    trucks: bogies(WB, ...TRUCKS),
    collector: arm(PANTOGRAPH),
    colors: { marker: "#e08a1e", ...c.colors },
    paint: c.paint,
    over: {
      eave: c.eave, section: c.section, faces: { front: c.face }, noCoupler: true, skirted: true,
      // the doors' lights start at 0.4 m under `windows` (the panes themselves are listed)
      windows: [1.55, 2.56], doorTop: 2.62, doorPaint: c.doorPaint, sideWindows: () => windows,
      ...(c.doorLight ? { doorLights: { y: [c.doorLight], inset: 0.045 } } : {}),
      joints: c.joints,
      detail: (k, i) => {
        skirts(k, c, i);
        m402Trim(k, c, i);
        k.m.scope("roof deck", () => roofDeck(k, i));
      },
      // the distant model
      frontShape: c.frontShape, screen: c.screen, sign: 0,
    },
  });
}

/** A city's own trim on the sides. */
function m402Trim(k: TramCtx, c: Citadis402, i: number): void {
  const { m, X } = k;
  const hw = c.width / 2;
  if (c.logo && (i === 0 || i === 6)) m.scope("coloured line", () => {
    for (const sd of [1, -1]) {
      const u = (a: number): number => (i === 0 ? X(a) : -X(a));
      const bar = (mat: string, a: number, b: number, y0: number, y1: number) => block(m, mat, Math.min(u(a), u(b)), Math.max(u(a), u(b)), y0, y1, ...side(sd, hw - 0.01, hw + 0.007));
      bar("logoB", 2.87, 2.93, 0.84, 0.98);
      bar("logoB", 3.99, 4.3, 0.9, 0.93);
      bar("logoA", 3.99, 4.7, 0.8, 0.83);
    }
  });
  if (c.dunes) m.scope("dunes", () => {
    // pairs of flat grey triangles rising from the sill, clear of the doors and the bogie covers
    for (const [u0, u1] of PANES.filter((u) => u[0] >= AT.at(i, 0) && u[1] <= AT.at(i, 0) + SECTIONS[i]!)) {
      if (TRUCKS.some((t) => t > AT.at(i, 0) && t < AT.at(i, 0) + SECTIONS[i]!)) continue;
      for (const sd of [1, -1]) {
        const z = sd * (hw + 0.006);
        const mid = u0 + (u1 - u0) * 0.62;
        m.facets("duneA", [[X(u0 + 0.05), 0.34, z], [X(u1 - 0.05), 0.34, z], [X(mid), 0.92, z]], [0, 0, sd]);
        const z2 = sd * (hw + 0.0085);
        m.facets("duneB", [[X(mid), 0.34, z2], [X(u1 - 0.05), 0.34, z2], [X(mid), 0.92, z2]], [0, 0, sd]);
      }
    }
  });
}
