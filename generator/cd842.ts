// The CD 842 diesel-hydromechanical railcar (Moravskoslezska vagonka Studenka:
// two prototypes 1988, 842 003-037 in 1993-94): a 25.2 m bogie car with a cab and
// an end gangway door at each end, (1A)'(A1)', the elder sister of the CD 843.
// One design `proc-vehicle-cd-842`; `livery` paints it in CD's red and cream (the
// series' factory paint, default) or CD's current blue (the Najbrt scheme).
//
// Measured on photographs (assets/cd-842/SOURCES.md): the cab end head-on on
// 842 014 and 842 005 (60.5 and 91 px/m), the side's window and door layout
// along the car by a projective fit over equal passenger windows on 842 033
// (both ends' first metres checked on 842 009, 842 011 and 842 030). Built on
// the railcar kit (dmuKit.ts: the coach builder's lofted volumes, items in
// 0.1 m "pixels"), with its own section, cab hoods, cab faces and layout.
// See docs/models/cd-842.md.
//
// End A (the luggage end: cab, cab door, the double door, the luggage window)
// is +X; end B (cab, cab door, three windows, the second entrance) is -X.
// Distances `d` below are metres from the +X end wall.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import type { GameProperties } from "./design.ts";
import type { Pt, Volume } from "./csdCoachParts.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import type { DoorMotion } from "./doors.ts";
import { block } from "./vehicleParts.ts";
import {
  Car, DMU_CATALOG, DMU_PALETTE, cdSideLogo, endItems, enumParam, sideEmblem, sideNumber, step, tankX, tractionNumber, underBoxes,
  type CarFrame, type EndItem, type PxBox, type SideItem,
} from "./dmuKit.ts";
import { emblem } from "./cd163.ts";
import { strokeText } from "./strokeFont.ts";
import type { Vec3 } from "./meshCore.ts";
import { lodSideBox } from "./lodKit.ts";
import { bogieParts, dmuBody, fitUnit, roofPart, underPart } from "./lodUnits.ts";

/** The paint: CD's red and cream (default) or CD's current blue (the Najbrt scheme). */
export type Cd842Livery = "red" | "cdBlue";

export const CD842_PARAMS: readonly ParamSpec[] = [
  enumParam("livery", "Livery", {
    red: "Red and cream",
    cdBlue: "CD 842 blue",
  }),
];

/** The body, end wall to end wall (m); 25.2 m over the buffers (cs.wikipedia, loco-info). */
export const BODY_842 = 24.1;
export const LOB_842 = 25.2;
/** Bogie centres (19.6 m total wheelbase less one 2.3 m bogie wheelbase, loco-info) and the wheels. */
export const PIVOTS_842 = 17.3;
export const WHEELBASE_842 = 2.3;
export const WHEEL_R_842 = 0.42;
/** The cab hood at each end (d < HOOD): body-coloured up the roof's sides, standing 2 mm proud. */
const HOOD = 1.9;

/** The photographed units: 842 033-3 in red and cream, 842 030-9 in the blue. */
export function cd842Number(livery: Cd842Livery = "red"): string {
  return livery === "cdBlue" ? tractionNumber("842", "030") : tractionNumber("842", "033");
}

const c = (color: string, roughness = 0.5): MaterialSpec => ({ color, roughness });

/** The section: upright sides from the 0.88 m sill to 3.3 m, the roof rounding to the 3.87 m crown (842 014 head-on). */
const SECTION: Pt[] = [
  [-1.46, 0.88], [1.46, 0.88], [1.5, 0.96], [1.5, 3.3], [1.47, 3.5], [1.38, 3.65], [1.22, 3.77], [0.95, 3.845], [0.45, 3.87],
  [-0.45, 3.87], [-0.95, 3.845], [-1.22, 3.77], [-1.38, 3.65], [-1.47, 3.5], [-1.5, 3.3], [-1.5, 0.96],
];
/** The hood's section: the body's grown 2 mm all round (about its middle), so the hood stands proud of it. */
const HOOD_K = 1 + 0.002 / 1.5;
const HOOD_SECTION: Pt[] = SECTION.map(([z, y]): Pt => [z * HOOD_K, 2.37 + (y - 2.37) * HOOD_K]);

interface Paint842 {
  palette: Record<string, MaterialSpec>;
  /** Paint under the cream / white, the band, the line under the windows (blue only) and the upper body. */
  low: string;
  band: string;
  line?: string;
  high: string;
  /** The passenger doors' paint (door 1 and the second entrance); the luggage and cab doors take the bands. */
  door: string;
  apron: string;
  /** The gangway plate under the cab door: its top. */
  plateTop: number;
  /** The black buffer box over the gangway plate under the windscreens (the blue cars). */
  gangwayBox: boolean;
  /** The roof headlamps: two (red and cream) or one (the blue cars). */
  topLamps: number;
  /** Lettering on the face: number and emblem ink. */
  faceInk: string;
  faceEmblem: string;
  /** The windscreens' and cab windows' rubber: light grey (red and cream) or black. */
  screen: string;
}

const RED_PALETTE: Record<string, MaterialSpec> = {
  red: c("#c8161d"),
  cream: c("#f1e6bf"),
  roofGrey: c("#8f9294", 0.75),
  apronGrey: c("#45474a", 0.8),
  yellow: c("#f2c40f"),
  grille: c("#2a2b2d", 0.8),
};

const PAINTS: Record<Cd842Livery, Paint842> = {
  // CD's red and cream, as the series left the works (842 005, 009, 033, 036): red with the cream
  // band from 1.26 to 1.89 m on the sides and the face, the grey roof, a dark apron
  red: {
    palette: RED_PALETTE, low: "red", band: "cream", high: "red", door: "red", apron: "apronGrey",
    plateTop: 1.84, gangwayBox: false, topLamps: 2, faceInk: "lettering", faceEmblem: "lettering", screen: "frame",
  },
  // CD's blue (842 011, 014, 030): white to the navy line (1.75 to 1.89 m) under the windows, light
  // blue above and over the face and hoods, navy passenger doors, the dark grey plough (842 014)
  cdBlue: {
    palette: { ...RED_PALETTE, navy: c("#1f3a7a"), skyBlue: c("#3c97de"), white: c("#eef0f2") },
    low: "white", band: "white", line: "navy", high: "skyBlue", door: "navy", apron: "apronGrey",
    plateTop: 1.77, gangwayBox: true, topLamps: 1, faceInk: "lettering", faceEmblem: "navy", screen: "rubber",
  },
};

/** The bands up to `top` (the eave on the body, higher on a hood). */
function bands(p: Paint842, y0: number, top: number): Array<[number, number, string]> {
  return [
    [y0, 1.26, p.low],
    ...(p.line ? [[1.26, 1.75, p.band], [1.75, 1.89, p.line]] as Array<[number, number, string]> : [[1.26, 1.89, p.band]] as Array<[number, number, string]>),
    [1.89, top, p.high],
    [top, 3.95, "roofGrey"],
  ];
}

// ---------------------------------------------------------------------------
// Layout, in the kit's 0.1 m pixels: side columns are source x (0 at the -X end
// wall) times 10, rows (5 m - y) times 10; front columns 10 (1.5 m - z).

const L = BODY_842;
/** A side box from d0..d1 metres behind the +X end wall, y0..y1 over the rail. */
const sb = (d0: number, d1: number, y0: number, y1: number): PxBox => [10 * (L - d1), 10 * (5 - y1), 10 * (L - d0), 10 * (5 - y0)];
/** A front box across z0..z1 (symmetric items), y0..y1. */
const fb = (z0: number, z1: number, y0: number, y1: number): PxBox => [10 * (1.5 - z1), 10 * (5 - y1), 10 * (1.5 - z0), 10 * (5 - y0)];

/** Passenger windows: sill 1.95 m (the band's top), head 2.9 m, the drop light's bar at 2.45 m. */
const pw = (d0: number, d1: number, name?: string): SideItem => ({ kind: "window", box: sb(d0, d1, 1.95, 2.9), sash: 10 * (5 - 2.45), fw: 0.05, ...(name ? { name } : {}) });

/**
 * The body's windows (842 033 by the projective fit, the B end after 842 009): from the +X end the
 * luggage window, the narrow WC window, five windows, then three after the second entrance.
 */
export const WINDOWS_842: readonly SideItem[] = [
  pw(3.91, 5.14, "luggage window"),
  { kind: "window", box: sb(5.68, 6.14, 1.95, 2.95), fw: 0.05, mat: "frame", name: "toilet window" },
  ...[7.94, 9.57, 11.2, 12.83, 14.46].map((d) => pw(d, d + 1.25)),
  ...[17.6, 19.2, 20.8].map((d) => pw(d, d + 1.25)),
];

/** The body's doors: the luggage double door (in the bands), door 1 and the second entrance (both opening). */
interface Door842 {
  name: string;
  door: PxBox;
  glass: PxBox[];
  /** In the livery's door paint, else the bands. */
  painted: boolean;
  opens: DoorMotion;
}
export const DOORS_842: readonly Door842[] = [
  { name: "luggage door", door: sb(2.13, 3.35, 0.92, 3.1), glass: [sb(2.29, 2.59, 2.0, 2.97), sb(2.89, 3.19, 2.0, 2.97)], painted: false, opens: { kind: "plug", leaves: 2 } },
  { name: "door 1", door: sb(6.63, 7.69, 0.55, 3.1), glass: [sb(6.94, 7.38, 1.85, 2.9)], painted: true, opens: { kind: "plug", leaves: 1, toward: "low" } },
  { name: "door 2", door: sb(16.0, 17.35, 0.55, 3.1), glass: [sb(16.18, 16.5, 2.0, 2.97), sb(16.85, 17.17, 2.0, 2.97)], painted: true, opens: { kind: "plug", leaves: 2 } },
];

/** A cab's side, in metres from its own end wall: the cab window, the cab door with its window. */
const CAB_SIDE = { window: [0.33, 0.84, 2.25, 3.13], door: [1.07, 1.76, 0.92, 3.15], doorGlass: [1.2, 1.62, 2.22, 3.08] } as const;

/** The cab face (842 014 head-on at 60.5 px/m, 842 005 at 91 px/m), every item on both ends. */
const faceItems = (p: Paint842): EndItem[] => [
  { kind: "window", box: fb(-1.15, -0.48, 2.35, 3.4), mat: p.screen, fw: 0.06, name: "windscreen" },
  { kind: "window", box: fb(0.48, 1.15, 2.35, 3.4), mat: p.screen, fw: 0.06, name: "windscreen" },
  { kind: "panel", box: fb(-0.32, 0.32, 1.9, 3.43), mat: "rubber", name: "door outline", proud: 0.006 },
  { kind: "panel", box: fb(-0.285, 0.285, 1.93, 3.41), mat: p.high, name: "door leaf", proud: 0.009 },
  { kind: "window", box: fb(-0.21, 0.21, 2.42, 3.22), mat: p.screen, fw: 0.05, name: "door window" },
];

/** A cab's elevation over its last 0.62 m: the face upright to 3.45 m, the roof rounding back to the crown in a generous curve (842 005, 842 014). */
const HOOD_TOP: Array<[number, number]> = [[0.62, 3.95], [0.45, 3.88], [0.3, 3.81], [0.18, 3.72], [0.09, 3.62], [0.03, 3.52], [0, 3.45]];
/** The plan's rounded corners (about 0.3 m): half width by distance from the end wall. */
const HOOD_PLAN: Array<[number, number]> = [[0.3, 1.5], [0.18, 1.485], [0.09, 1.45], [0.03, 1.395], [0, 1.33]];

/** A cab hood volume at end e (source x from the -X end wall). */
function hoodVolume(p: Paint842, e: number): Volume {
  const tip = e > 0 ? L : 0;
  const at = (d: number) => tip - e * d;
  const k = HOOD_K;
  const plan: Pt[] = [[at(HOOD), 1.5 * k], ...HOOD_PLAN.map(([d, h]): Pt => [at(d), h * k])];
  const top: Pt[] = [[at(HOOD), 3.95], ...HOOD_TOP.map(([d, y]): Pt => [at(d), y])];
  if (e < 0) {
    plan.reverse();
    top.reverse();
  }
  return { name: e > 0 ? "front hood" : "rear hood", section: HOOD_SECTION, plan, top, bands: bands(p, 0.87, 3.6) };
}

/** The body between the hoods, its ends 2 cm inside them. */
function middleVolume(p: Paint842): Volume {
  const [a, b] = [HOOD - 0.02, L - HOOD + 0.02];
  return { name: "body", section: SECTION, plan: [[a, 1.5], [b, 1.5]], bands: bands(p, 0.88, 3.3) };
}

/** The car's frame: 0.1 m pixels, centred between the end walls. */
const FRAME: CarFrame = { kx: 1, ky: 1, kz: 1, centre: L / 2, sideH: 5, frontH: 5 };

export function cd842(params?: ParamValues): MeshBuilder {
  const pv = resolveParams(CD842_PARAMS, params);
  const livery = pv.livery as Cd842Livery;
  const p = PAINTS[livery];
  const car = new Car(p.palette, FRAME);
  const m = car.m;
  const number = cd842Number(livery);
  const openings = car.doorways(DOORS_842.map((d) => d.door), 0.03);
  let body!: Volume;
  m.scope("body", () => {
    body = car.volume(middleVolume(p), openings);
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        m.scope("windows", () => {
          // the side windows' corners are rounded (every photograph), 8 cm
          const counts = new Map<string, number>();
          for (const it of WINDOWS_842) {
            const name = it.name ?? "window";
            const n = (counts.get(name) ?? 0) + 1;
            counts.set(name, n);
            m.scope(`${name} ${n}`, () => car.c.window(body, s, car.side(it.box), {
              fw: it.fw ?? 0.05, round: 0.08, ...(it.mat ? { frame: it.mat } : {}), ...(it.sash !== undefined ? { sash: 5 - it.sash / 10 } : {}),
            }));
          }
        });
        m.scope("doors", () => {
          for (const d of DOORS_842)
            m.scope(d.name, () => {
              // Car.openingDoor with the door lights' corners rounded
              car.c.door(body, s, car.side(d.door), d.painted ? p.door : "bands", {
                seam: 0.03,
                opens: d.opens,
                leafWork: (clip) => d.glass.forEach((g, j) => {
                  const w = clip(car.side(g));
                  if (w) m.scope(`glass ${j + 1}`, () => car.c.window(body, s, w, { fw: 0.04, round: 0.05 }));
                }),
              });
              // a step under each low entrance; the luggage door stands over the bogie, ending at the sill
              if (d.door[3] > 10 * (5 - 0.6)) m.scope("step", () => step(car, s, [d.door[0] + 1, 0, d.door[2] - 1, 10 * (5 - 0.42)], 1.5));
            });
        });
        if (livery === "cdBlue") cdSideLogo(car, body, s, sb(3.55, 4.85, 1.2, 1.5), "navy", { wordmark: true, number });
        else {
          m.scope("emblem", () => sideEmblem(car, body, s, sb(21.2, 21.8, 1.36, 1.8), "red"));
          m.scope("running number", () => sideNumber(car, body, s, sb(3.95, 5.15, 1.0, 1.1), number));
        }
      });
  });
  for (const e of [1, -1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      const tip = e > 0 ? L : 0;
      const hood = car.volume(hoodVolume(p, e));
      const at = (d: number) => tip - e * d;
      const sideBox = (d0: number, d1: number, y0: number, y1: number): PxBox => {
        const [a, b] = [at(d0), at(d1)].sort((q, r) => q - r) as [number, number];
        return [10 * a, 10 * (5 - y1), 10 * b, 10 * (5 - y0)];
      };
      for (const s of [1, -1])
        m.scope(s > 0 ? "right side" : "left side", () => {
          const w = CAB_SIDE.window;
          m.scope("cab window", () => car.c.window(hood, s, car.side(sideBox(w[0], w[1], w[2], w[3])), { frame: p.screen, fw: 0.05, round: 0.07 }));
          m.scope("cab door", () => {
            const dd = CAB_SIDE.door;
            const g = CAB_SIDE.doorGlass;
            car.c.door(hood, s, car.side(sideBox(dd[0], dd[1], dd[2], dd[3])), "bands", { seam: 0.03 });
            m.scope("glass", () => car.c.window(hood, s, car.side(sideBox(g[0], g[1], g[2], g[3])), { frame: p.screen, fw: 0.04, round: 0.05 }));
            for (const d of [0.98, 1.85]) car.c.handrail(hood, s, at(d), 1.0, 2.6);
            step(car, s, sideBox(1.12, 1.71, 0.5, 0.9), 1.5);
          });
          m.scope("grille", () => hoodGrille(car, e, s, at(1.0), at(1.6)));
          // the rear-view mirror beside the cab window, folded against the side within the gauge (842 014, 842 005)
          m.scope("mirror", () => {
            const [a, b] = [car.X(at(0.36)), car.X(at(0.42))].sort((q, r) => q - r) as [number, number];
            block(m, "black", a, b, 2.62, 2.66, ...(s > 0 ? [1.5, 1.525] : [-1.525, -1.5]) as [number, number]);
            block(m, "black", a - 0.02, b + 0.02, 2.4, 2.78, ...(s > 0 ? [1.525, 1.548] : [-1.548, -1.525]) as [number, number]);
          });
        });
      m.scope("cab", () => {
        endItems(car, hood, e, faceItems(p).filter((i) => i.kind !== "window"));
        m.scope("windscreens", () => {
          for (const it of faceItems(p).filter((i) => i.kind === "window"))
            m.scope(it.name!, () => faceWindow(car, e, car.X(tip), it, it.name === "door window" ? 0.06 : 0.09));
        });
        face(car, e, car.X(tip), p, number);
      });
      m.scope("roof", () => roofEnd(car, e, car.X(tip), p));
      m.scope("apron", () => apron(car, e, car.X(tip), p));
      m.scope("coupling", () => car.c.coupling(e, tip + e * (LOB_842 - L) / 2, tip, 1.06));
    });
  m.scope("running gear", () => {
    for (const [i, x] of [-PIVOTS_842 / 2, PIVOTS_842 / 2].entries())
      m.scope(`bogie ${i + 1}`, () => {
        car.c.bogie(car.c.centre + x, WHEELBASE_842, WHEEL_R_842, 0.86);
        // (1A)'(A1)': the inner axle of each bogie is driven through a final drive
        const xa = car.X(car.c.centre + x - Math.sign(x) * WHEELBASE_842 / 2);
        m.scope("final drive", () => block(m, "engine", xa - 0.22, xa + 0.22, 0.24, 0.62, -0.32, 0.32));
      });
  });
  m.scope("underframe", () => {
    underBoxes(car, [
      { name: "power pack 1", x0: 5.4, x1: 8.3, y0: 0.32, y1: 0.87, hw: 1.0 },
      { name: "power pack 2", x0: 15.8, x1: 18.7, y0: 0.32, y1: 0.87, hw: 1.0 },
      { name: "battery", x0: 9.0, x1: 10.4, y0: 0.45, y1: 0.87, hw: 0.95 },
      { name: "compressor", x0: 13.6, x1: 15.0, y0: 0.42, y1: 0.87, hw: 0.8 },
    ]);
    m.scope("fuel tank", () => tankX(car, 10.8, 13.2, 0.6, 0, 0.26));
    m.scope("cardan shafts", () => {
      for (const [a, b] of [[4.55, 5.4], [18.7, 19.55]] as const) {
        const ring = ngon(8, 0.06, 0, 0, 0.45);
        m.sweep("steel", "x", ring, car.X(a), ring, car.X(b));
      }
    });
  });
  return m;
}

/** A rounded rectangle in (z, y), counter-clockwise, its corners `r` in `n` steps. */
function roundRect(z0: number, z1: number, y0: number, y1: number, r: number, n = 2): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  const corners: Array<[number, number, number]> = [[z1 - r, y0 + r, -Math.PI / 2], [z1 - r, y1 - r, 0], [z0 + r, y1 - r, Math.PI / 2], [z0 + r, y0 + r, Math.PI]];
  for (const [cz, cy, a0] of corners)
    for (let k = 0; k <= n; k++) {
      const a = a0 + (k / n) * (Math.PI / 2);
      out.push([cz + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  return out;
}

/**
 * A window on the flat cab face at model x `x` (end e) with rounded corners: the frame (the
 * item's `mat`) over the whole box, the glass `fw` inside it, as endItems lays them (frame 12 mm
 * proud and 4.5 mm deep, glass 22 mm proud and 8 mm deep).
 */
function faceWindow(car: Car, e: number, x: number, it: EndItem, r: number): void {
  const b = car.front(it.box, e);
  const fw = it.fw ?? 0.05;
  const slab = (mat: string, pts: Array<[number, number]>, proud: number, depth: number) =>
    car.m.slab(mat, pts.map(([z, y]): Vec3 => [x + e * proud, y, z]), [-e * depth, 0, 0]);
  car.m.scope("frame", () => slab(it.mat ?? "frame", roundRect(b.x0, b.x1, b.y0, b.y1, r), 0.012, 0.0045));
  car.m.scope("glass", () => slab("glass", roundRect(b.x0 + fw, b.x1 - fw, b.y0 + fw, b.y1 - fw, Math.max(0.02, r - fw)), 0.022, 0.008));
}

/** A prism of section `ring` (z, y) along x over [a, b]. */
function rodX(m: MeshBuilder, mat: string, ring: ReturnType<typeof ngon>, [a, b]: [number, number]): void {
  m.sweep(mat, "x", ring, a, ring, b);
}

/** The roof vent grille on the hood's side slope at side s, source x a..b (842 033, 842 011). */
function hoodGrille(car: Car, e: number, s: number, a: number, b: number): void {
  void e;
  const m = car.m;
  const [x0, x1] = [car.X(Math.min(a, b)), car.X(Math.max(a, b))];
  // two points of the hood's section on the slope, 6 mm out
  const p0: Pt = [1.47 * HOOD_K, 2.37 + (3.5 - 2.37) * HOOD_K];
  const p1: Pt = [1.38 * HOOD_K, 2.37 + (3.65 - 2.37) * HOOD_K];
  const n = [p1[1] - p0[1], -(p1[0] - p0[0])];
  const l = Math.hypot(n[0]!, n[1]!);
  const off = (q: Pt, t: number): [number, number] => [q[0] + (0.006 + t) * n[0]! / l, q[1] + (0.006 + t) * n[1]! / l];
  const lo = off([p0[0] + 0.15 * (p1[0] - p0[0]), p0[1] + 0.15 * (p1[1] - p0[1])], 0);
  const hi = off([p0[0] + 0.85 * (p1[0] - p0[0]), p0[1] + 0.85 * (p1[1] - p0[1])], 0);
  const pts: Vec3[] = [[x0, lo[1], s * lo[0]], [x1, lo[1], s * lo[0]], [x1, hi[1], s * hi[0]], [x0, hi[1], s * hi[0]]];
  m.slab("grille", pts, [0, -0.004 * n[1]! / l, -s * 0.004 * n[0]! / l]);
}

/**
 * The face's fittings on end e at model x `x`: the ledge under the windscreens, the gangway plate,
 * the black buffer box (blue), the lamp pairs, the number and the emblems.
 */
function face(car: Car, e: number, x: number, p: Paint842, number: string): void {
  const m = car.m;
  const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];
  // the sills under the windscreens, standing 5 cm out
  m.scope("ledge", () => {
    for (const s of [-1, 1]) block(m, p.high, ...span(x - e * 0.02, x + e * 0.05), 2.2, 2.32, ...span(s * 0.36, s * 1.26));
  });
  // the folded gangway plate under the door
  m.scope("gangway plate", () => block(m, p.band, ...span(x - e * 0.02, x + e * 0.07), 1.3, p.plateTop, -0.55, 0.55));
  if (p.gangwayBox) m.scope("gangway buffer", () => block(m, "black", ...span(x - e * 0.025, x + e * 0.1), 2.05, 2.34, -0.5, 0.5));
  // the lamps: a white headlamp over a red tail lamp each side, round, in black rings
  m.scope("lamps", () => {
    for (const z of [-1.02, 1.02])
      for (const [y, mat] of [[1.71, "lampWhite"], [1.45, "lampRed"]] as const) {
        const ring = ngon(10, 0.115, 0, z, y);
        const lens = ngon(10, 0.085, 0, z, y);
        rodX(m, "black", ring, span(x - e * 0.01, x + e * 0.03));
        rodX(m, mat, lens, span(x + e * 0.03, x + e * 0.04));
      }
  });
  // markings: u is the reader's (z for the -X end, -z for the +X end)
  const xf = x + e * 0.004;
  const put = (mat: string, tris: Array<[number, number]>, dx = 0) => m.facets(mat, tris.map(([z, y]): Vec3 => [xf + e * dx, y, z]), [e, 0, 0]);
  const nh = 0.12;
  m.scope("front number", () => put(p.faceInk, strokeText(number, e * 1.27, 1.95, nh, nh * 0.58, nh * 0.16, e > 0)));
  const emb = (uc: number, y: number, h: number, mat: string, dx = 0) => put(mat, emblem(e * ((h * 1.5385) / 2 - uc), y, h, e > 0), dx);
  m.scope("front emblem", () => emb(0.95, 1.93, 0.19, p.faceEmblem));
  if (p.gangwayBox) m.scope("plate emblem", () => emb(0, 1.43, 0.22, "navy", 0.07));
}

/** The roof at end e: the headlamp box over the face, the cooler on the hood's roof, the horns. */
function roofEnd(car: Car, e: number, x: number, p: Paint842): void {
  const m = car.m;
  const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];
  m.scope("headlamp box", () => {
    block(m, p.high, ...span(x + e * 0.07, x - e * 0.42), 3.47, 3.84, -0.3, 0.3);
    block(m, "black", ...span(x + e * 0.07, x + e * 0.08), 3.51, 3.8, -0.26, 0.26);
    const zs = p.topLamps === 2 ? [-0.11, 0.11] : [0];
    for (const z of zs) {
      const r = p.topLamps === 2 ? 0.085 : 0.11;
      rodX(m, "lampWhite", ngon(12, r, 0, z, 3.655), span(x + e * 0.08, x + e * 0.09));
    }
  });
  m.scope("cooler", () => {
    block(m, "roofGrey", ...span(x - e * 0.4, x - e * 1.55), 3.84, 4.04, -0.66, 0.66);
    for (const k of [0, 1, 2]) {
      const a = x - e * (0.5 + k * 0.35);
      block(m, "grille", ...span(a, a - e * 0.28), 4.04, 4.05, -0.56, 0.56);
    }
  });
  m.scope("horns", () => {
    for (const z of [-0.78, 0.78]) {
      rodX(m, "black", ngon(8, 0.05, 0, z, 3.98), span(x - e * 0.36, x - e * 0.62));
      block(m, "black", ...span(x - e * 0.45, x - e * 0.55), 3.82, 3.95, z - 0.03, z + 0.03);
    }
  });
}

/** Under the face at end e: the buffer boxes and buffers, the beam and hoses, the plough with its yellow edge down to 0.14 m. */
function apron(car: Car, e: number, x: number, p: Paint842): void {
  const m = car.m;
  const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];
  // the black buffer boxes the buffers come out of, a dark buffer face in each
  for (const s of [-1, 1])
    m.scope(s > 0 ? "buffer right" : "buffer left", () => {
      block(m, "black", ...span(x - e * 0.02, x + e * 0.33), 0.9, 1.28, ...span(s * 0.5, s * 1.25));
      rodX(m, "coupler", ngon(12, 0.09, 0, s * 0.875, 1.06), span(x + e * 0.33, x + e * 0.47));
      rodX(m, "black", ngon(16, 0.17, 0, s * 0.875, 1.06), span(x + e * 0.47, x + e * (LOB_842 - L) / 2));
    });
  // the beam under the face, between and under the buffer boxes, the brake hoses hanging in front
  block(m, p.low, ...span(x - e * 0.02, x + e * 0.1), 0.74, 0.9, -1.0, 1.0);
  m.scope("hoses", () => {
    for (const z of [-0.42, -0.3, 0.3, 0.42]) m.prism("black", ngon(6, 0.03, 0, x + e * 0.25, z), 0.42, 0.8);
  });
  // the snow plough joined to the beam, between the rails (2.0 m wide): dark grey, the yellow edge
  m.scope("plough", () => {
    block(m, p.apron, ...span(x - e * 0.3, x + e * 0.2), 0.27, 0.745, -1.0, 1.0);
    block(m, "yellow", ...span(x - e * 0.28, x + e * 0.22), 0.14, 0.27, -0.98, 0.98);
  });
}

/**
 * The car for distant views (lodUnits.ts): one body with the hoods' roof rounding, the
 * bands, the side window band, the windscreens, the aprons, the bogies, the underframe
 * and the coolers on the roof.
 */
export function cd842Lod(params?: ParamValues): MeshBuilder {
  const pv = resolveParams(CD842_PARAMS, params);
  const p = PAINTS[pv.livery as Cd842Livery];
  const X = (x: number) => x - L / 2;
  const top: Pt[] = [...[...HOOD_TOP].reverse().map(([d, y]): Pt => [d, y]), ...HOOD_TOP.map(([d, y]): Pt => [L - d, y])];
  const plan: Pt[] = [...[...HOOD_PLAN].reverse().map(([d, h]): Pt => [d, h]), ...HOOD_PLAN.map(([d, h]): Pt => [L - d, h])];
  const v: Volume = { name: "body", section: SECTION, plan, top, bands: bands(p, 0.88, 3.3) };
  const body = dmuBody(FRAME, v, { items: WINDOWS_842, cabs: [1, -1], cabItems: faceItems(p).filter((i) => i.name === "windscreen" || i.name === "door window") });
  const half = 1.2 + WHEEL_R_842 + 0.2;
  return fitUnit({
    palette: { ...DMU_PALETTE, ...p.palette },
    bodies: [body],
    parts: [
      ...bogieParts([[-PIVOTS_842 / 2, half], [PIVOTS_842 / 2, half]], 0.86),
      underPart(X(5.4), X(18.7), 0.32, 0.88, 1.0),
      ...[1, -1].map((e) => ({ optional: 30, draw: (m: MeshBuilder) => m.scope("apron", () => {
        const x = X(e > 0 ? L : 0);
        const [a, b] = [x - e * 0.3, x + e * 0.22].sort((q, r) => q - r) as [number, number];
        lodSideBox(m, p.apron, [[a, 0.14], [b, 0.14], [b, 0.88], [a, 0.88]], -1.0, 1.0);
      }) })),
      ...[1, -1].map((e) => roofPart("roofGrey", X(e > 0 ? L - 0.4 : 0.4), X(e > 0 ? L - 1.55 : 1.55), 0.66, 0.6, 3.84, 4.04)),
    ],
  }, 100);
}

/** The game's figures: 46 t in service, 2 x 242 kW since the 2008-13 re-engining, 100 km/h. */
const CD_842_GAME: GameProperties = { weight: 46, power: 484, maxspeed: 100, accel: null };

export const CD842_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-cd-842", game: CD_842_GAME, title: "CD 842", build: cd842, buildLod: cd842Lod, params: CD842_PARAMS, catalog: DMU_CATALOG, references: "cd-842",
};
