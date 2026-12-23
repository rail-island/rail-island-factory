// The CD 842 diesel-hydromechanical railcar (Moravskoslezska vagonka Studenka:
// two prototypes 1988, 842 003-037 in 1993-94): a 25.2 m bogie car with a cab and
// an end gangway door at each end, (1A)'(A1)', the elder sister of the CD 843.
// One design `proc-vehicle-cd-842`; `livery` paints it in CD's red and cream (the
// series' factory paint, default) or CD's current blue (the Najbrt scheme).
//
// The cab ends are cd842Nose.ts, what hangs below the floor cd842Under.ts; here the
// body between the cabs with its windows, doors, roof and lettering, lofted by the
// railcar kit (dmuKit.ts, items in 0.1 m "pixels"). Measured with the cameras of ten
// photographs fitted together (assets/cd-842/SOURCES.md): positions along the car to
// about 3 cm. See docs/models/cd-842.md.
//
// End A (marked 1, the luggage end) is +X; end B (marked 2) is -X. Distances `d` are
// metres from the +X end wall. Each end is the other turned half round: the driver's
// door on the end's left, on its right only a narrow window and the roof's grille.

import type { MaterialSpec, MeshBuilder } from "./meshBuilder.ts";
import { ngon } from "./meshBuilder.ts";
import type { GameProperties } from "./design.ts";
import type { Pt, Volume } from "./csdCoachParts.ts";
import { resolveParams, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import type { DoorMotion } from "./doors.ts";
import { block, side } from "./vehicleParts.ts";
import { Car, DMU_CATALOG, DMU_PALETTE, enumParam, step, tractionNumber, type CarFrame, type EndItem, type PxBox, type SideItem } from "./dmuKit.ts";
import { emblem, emblemWidth } from "./cd163.ts";
import { word } from "./cd844Car.ts";
import { letters, wordWidth } from "./letters.ts";
import type { Vec3 } from "./meshCore.ts";
import { lodSideBox } from "./lodKit.ts";
import { bogieParts, dmuBody, fitUnit, roofPart, underPart } from "./lodUnits.ts";
import { BAND, between, BODY_842, HW, LINE, nose842, ROOF, round, SEAM, type NosePaint } from "./cd842Nose.ts";
import { PIVOTS_842, SILL, under842, WHEEL_R_842, WHEELBASE_842 } from "./cd842Under.ts";

export { BODY_842, PIVOTS_842, WHEEL_R_842, WHEELBASE_842 };

/** The paint: CD's red and cream (default) or CD's current blue (the Najbrt scheme). */
export type Cd842Livery = "red" | "cdBlue";

export const CD842_PARAMS: readonly ParamSpec[] = [
  enumParam("livery", "Livery", {
    red: "Red and cream",
    cdBlue: "CD 842 blue",
  }),
];

/** Over the buffers (cs.wikipedia, loco-info). */
export const LOB_842 = 25.2;

/** The photographed units: 842 033-3 in red and cream, 842 030-9 in the blue. */
export function cd842Number(livery: Cd842Livery = "red"): string {
  return livery === "cdBlue" ? tractionNumber("842", "030") : tractionNumber("842", "033");
}

const c = (color: string, roughness = 0.5): MaterialSpec => ({ color, roughness });

/** Where the grey ribbed roof begins, and the foot of the doorway wells. */
const EAVE = ROOF[0]![0], WELL = 0.48;
/** The upright walls the doors and windows lie in, and the whole section with the roof as the cab's dome meets it. */
const WALLS: Pt[] = [[-HW, WELL], [HW, WELL], [HW, EAVE], [-HW, EAVE]];
const SECTION: Pt[] = [[-HW, WELL], [HW, WELL], ...ROOF.map((q): Pt => [q[1], q[0]]), ...[...ROOF].reverse().map((q): Pt => [-q[1], q[0]])];

interface Paint842 extends NosePaint {
  palette: Record<string, MaterialSpec>;
  /** The passenger doors' paint (doors 1 and 2); the luggage and cab doors take the bands. */
  door: string;
}

const SHARED: Record<string, MaterialSpec> = {
  yellow: c("#e9bd12"),
  rib: c("#6f7376", 0.8),
  cooler: c("#26282a", 0.85),
  bogieFrame: c("#3b3a38", 0.85),
  axleBox: c("#4a4947", 0.8),
  bufferWorn: c("#2c2e31", 0.65),
  lampCore: c("#ffffff", 0.15),
  reflector: c("#a51c22", 0.4),
  red842: c("#b3202c"),
  gutter: c("#4a4c4e", 0.7),
  green: c("#1f9a5a"),
  rail842: c("#c3c7c8", 0.4),
  // wheels and shafts under brake dust
  steel: { color: "#77736e", metallic: 0.3, roughness: 0.6 },
  wheel: c("#4b4743", 0.8),
};

const PAINTS: Record<Cd842Livery, Paint842> = {
  // CD's red and cream, as the series left the works (842 005, 009, 033): the cream band from 1.185 to 1.80 m round
  // the whole car, grey roof, the roof's cooler in grey-cream sheet, the plough bare and dirty
  red: {
    palette: { ...SHARED, red: c("#a8182c"), doorPlate: c("#a8182c"), cream: c("#e3d8b0"), roofGrey: c("#8a8d8c", 0.8), plateSheet: c("#d6c99c", 0.6), coolerShell: c("#a7a394", 0.75), plough: c("#4b453f", 0.9) },
    low: "red", band: "cream", high: "red", door: "red", emblemInk: "lettering", emblemOnPlate: false,
    plough: "plough", lip: "plough", oneLamp: false, lamps: ["lampWhite", "lampRed"], horn: "red", mirrors: false, cooler: "scoop",
  },
  // CD's blue (842 011, 028, 030): white to the navy line (1.655 to 1.80 m), light blue above and over the cabs, navy
  // passenger doors, a navy plough with a yellow lip, LED lamps: the red light above, the white below
  cdBlue: {
    palette: { ...SHARED, navy: c("#1d3670"), doorPlate: c("#1d3670"), skyBlue: c("#3f94d6"), white: c("#dfe2e4"), plateSheet: c("#e8ebed"), roofGrey: c("#8d9193", 0.8), coolerShell: c("#dfe3e4", 0.6), plough: c("#272d40", 0.8) },
    low: "white", band: "white", line: "navy", high: "skyBlue", door: "navy", emblemInk: "navy", emblemOnPlate: true,
    plough: "plough", lip: "yellow", oneLamp: true, lamps: ["lampRed", "lampWhite"], horn: "skyBlue", mirrors: true, cooler: "dome",
  },
};

/** The body's bands from y0 up. */
function bands(p: Paint842, y0: number): Array<[number, number, string]> {
  const mid: Array<[number, number, string]> = p.line ? [[BAND[0], LINE, p.band], [LINE, BAND[1], p.line]] : [[BAND[0], BAND[1], p.band]];
  return [[y0, BAND[0], p.low], ...mid, [BAND[1], EAVE, p.high], [EAVE, 3.95, "roofGrey"]];
}

// ---------------------------------------------------------------------------
// Layout, in the kit's 0.1 m pixels: side columns are source x (0 at the -X end
// wall) times 10, rows (5 m - y) times 10; front columns 10 (1.5 m - z).

const L = BODY_842;
/** A side box from d0..d1 metres behind the +X end wall, y0..y1 over the rail. */
const sb = (d0: number, d1: number, y0: number, y1: number): PxBox => [10 * (L - d1), 10 * (5 - y1), 10 * (L - d0), 10 * (5 - y0)];
/** A front box across z0..z1 (symmetric items), y0..y1. */
const fb = (z0: number, z1: number, y0: number, y1: number): PxBox => [10 * (1.5 - z1), 10 * (5 - y1), 10 * (1.5 - z0), 10 * (5 - y0)];

/** A window 1.25 m wide from d: sill 1.86 m, head 2.87 m, the hopper light's bar at 2.42 m. */
const pw = (d: number, name?: string): SideItem => ({ kind: "window", box: sb(d, d + 1.25, 1.86, 2.872), sash: 10 * (5 - 2.4), fw: 0.045, ...(name ? { name } : {}) });

/** The body's windows from the +X end: the luggage window, the narrow WC window, five windows, three after door 2. */
export const WINDOWS_842: readonly SideItem[] = [
  pw(3.57, "luggage window"),
  { kind: "window", box: sb(5.4, 5.85, 1.86, 2.872), fw: 0.04, mat: "frame", name: "toilet window" },
  ...[7.635, 9.239, 10.838, 12.455, 14.08].map((d) => pw(d)),
  ...[17.884, 19.53, 21.136].map((d) => pw(d)),
];

/** The body's doors: the luggage double door (in the bands), doors 1 and 2; all open. */
interface Door842 {
  name: string;
  door: PxBox;
  glass: PxBox[];
  /** In the livery's door paint, else the bands. */
  painted: boolean;
  opens: DoorMotion;
}
export const DOORS_842: readonly Door842[] = [
  { name: "luggage door", door: sb(1.8, 2.95, 1.05, 3.09), glass: [sb(1.936, 2.264, 1.885, 2.836), sb(2.518, 2.859, 1.885, 2.836)], painted: false, opens: { kind: "plug", leaves: 2 } },
  { name: "door 1", door: sb(6.32, 7.13, 0.5, 3.09), glass: [sb(6.53, 6.94, 1.71, 2.84)], painted: true, opens: { kind: "plug", leaves: 1, toward: "low" } },
  { name: "door 2", door: sb(15.725, 17.33, 0.5, 3.09), glass: [sb(15.95, 16.32, 1.7, 2.84), sb(16.66, 17.15, 1.7, 2.84)], painted: true, opens: { kind: "plug", leaves: 2 } },
];

/** The skirt drops round doors 1 and 2 in a trapezoid each: [d, y] along the lower edge. */
const EDGE: readonly Pt[] = [[SEAM, SILL], [5.91, SILL], [6.24, WELL], [7.16, WELL], [7.45, SILL], [15.4, SILL], [15.66, WELL], [17.36, WELL], [17.62, SILL], [L - SEAM, SILL]];

/** The body between the cabs. */
function bodyVolume(p: Paint842): Volume {
  const a = SEAM, b = L - SEAM;
  return { name: "body", section: WALLS, plan: [[a, HW], [b, HW]], bottom: [...EDGE].reverse().map((q): Pt => [L - q[0], q[1]]), bands: bands(p, WELL).slice(0, -1) };
}

/** The car's frame: 0.1 m pixels, centred between the end walls. */
const FRAME: CarFrame = { kx: 1, ky: 1, kz: 1, centre: L / 2, sideH: 5, frontH: 5 };

/** Draws on side s of the body's upright wall: points are [d, y], text reads from the viewer's left. */
class Wall {
  constructor(readonly m: MeshBuilder, readonly s: number) {}
  lay(mat: string, t: readonly Pt[], proud = 0.005): void {
    this.m.facets(mat, t.map((q): Vec3 => [L / 2 - q[0], q[1], this.s * (HW + proud)]), [0, 0, this.s]);
  }
  rect(mat: string, d0: number, d1: number, y0: number, y1: number, proud = 0.005): void {
    this.lay(mat, [[d0, y0], [d1, y0], [d1, y1], [d0, y0], [d1, y1], [d0, y1]], proud);
  }
  /** Triangles (u, v), u from the viewer's left edge of the span d0..d1 . */
  read(mat: string, t: readonly Pt[], d0: number, d1: number, proud = 0.005): void {
    this.lay(mat, t.map((q): Pt => [this.s > 0 ? d1 - q[0] : d0 + q[0], q[1]]), proud);
  }
  /** A line of text filling the span d0..d1 between y0 and y0 + h. */
  text(mat: string, text: string, d0: number, d1: number, y0: number, h: number, weight = 0.17, proud = 0.005): void {
    const style = { weight }, k = (d1 - d0) / wordWidth(text, h, style);
    this.read(mat, letters(text, 0, 0, h, false, style).map((q): Pt => [q[0] * k, y0 + q[1]]), d0, d1, proud);
  }
}

/** The class and the signs under it on a passenger door's leaf, centred at d. */
function classPlate(w: Wall, d: number): void {
  const frame = (y0: number, y1: number): void => { w.rect("lettering", d - 0.105, d + 0.105, y0, y1, 0.0145); };
  frame(1.36, 1.64);
  w.rect("doorPlate", d - 0.092, d + 0.092, 1.373, 1.627, 0.017);
  w.text("lettering", "2", d - 0.052, d + 0.052, 1.405, 0.19, 0.2, 0.0195);
  for (const y of [1.02, 1.18]) {
    frame(y, y + 0.15);
    w.rect("doorPlate", d - 0.092, d + 0.092, y + 0.012, y + 0.138, 0.017);
    w.lay("lettering", [[d - 0.04, y + 0.03], [d + 0.05, y + 0.03], [d - 0.01, y + 0.1]], 0.0195);
  }
}

/** A cab door on the end's left side, in the paint: its dark joint, window and the two handrails, one with a bend. */
function cabDoor(car: Car, body: Volume, e: number): void {
  const m = car.m, s = -e, w = new Wall(m, s);
  const D = (d: number): number => (e > 0 ? d : L - d);
  const ring = (o: Pt[]): Pt[] => o.map((q): Pt => [D(q[0]), q[1]]);
  m.scope("joint", () => w.lay("rubber", between(ring(round(0.62, 1.244, 1.24, 2.95, 0.06, 2)), ring(round(0.638, 1.226, 1.258, 2.932, 0.045, 2)))));
  const [g0, g1] = e > 0 ? [0.742, 1.112] : [L - 1.112, L - 0.742];
  m.scope("glass", () => car.c.window(body, s, car.side(sb(g0, g1, 2.168, 2.96)), { frame: "rubber", fw: 0.028, round: 0.07, thin: true }));
  m.scope("handle", () => w.rect("cooler", Math.min(D(1.1), D(1.19)), Math.max(D(1.1), D(1.19)), 1.98, 2.02, 0.012));
  m.scope("handrails", () => {
    const X = (d: number): number => L / 2 - D(d);
    const z = s * (HW + 0.055);
    // before the door on the cab's taper, behind it with the bend at its head
    const rail = (p: readonly Vec3[]): void => { for (let i = 1; i < p.length; i++) m.rod("rail842", p[i - 1]!, p[i]!, 0.014, 5, i === 1 || i === p.length - 1); };
    rail([[X(0.5), 1.25, s * 1.4], [X(0.5), 1.27, z], [X(0.5), 2.06, z], [X(0.5), 2.08, s * 1.4]]);
    rail([[X(1.31), 1.29, s * 1.435], [X(1.31), 1.31, z], [X(1.31), 2.1, z], [X(1.27), 2.38, z], [X(1.27), 2.4, s * 1.435]]);
  });
  m.scope("gutter", () => block(m, "gutter", ...span(X0(D(0.58)), X0(D(1.3))), 3.0, 3.02, ...side(s, HW - 0.01, HW + 0.03)));
}
const X0 = (d: number): number => L / 2 - d;
const span = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);

/** The narrow window on the end's right side behind the driver's, its deflector, and the grille in the roof's side over it. */
function narrowWindow(car: Car, body: Volume, e: number, p: Paint842): void {
  const m = car.m, s = e;
  const D = (d: number): number => (e > 0 ? d : L - d);
  const [g0, g1] = e > 0 ? [0.817, 1.24] : [L - 1.24, L - 0.817];
  m.scope("narrow window", () => car.c.window(body, s, car.side(sb(g0, g1, 2.154, 2.986)), { frame: "rubber", fw: 0.028, round: 0.08, thin: true }));
  if (!p.mirrors) m.scope("deflector", () => block(m, "frame", ...span(X0(D(0.755)), X0(D(0.77))), 2.2, 2.95, ...side(s, HW - 0.005, HW + 0.035)));
  // on the red cars the cab's paint runs on over the roof as far as the grille
  m.scope("grille", () => {
    const at = (d: number, y: number, z: number, n: number): Vec3 => [X0(D(d)), y, s * (z + n)];
    const rows = ROOF.slice(0, 8);
    for (let i = 0; i + 1 < rows.length; i++) {
      const [ya, za] = rows[i]!, [yb, zb] = rows[i + 1]!, len = Math.hypot(yb - ya, za - zb), ny = (za - zb) / len, nz = (yb - ya) / len;
      const q = (d: number, t: number, o: number): Vec3 => { const y = ya + (yb - ya) * t + ny * o, z = za + (zb - za) * t; return at(d, y, z, nz * o); };
      // lifted from the body's middle, not square to each facet, so its pieces meet
      const u = (d: number, y: number, z: number): Vec3 => { const r = 0.005 / Math.hypot(y - 2.4, z); return at(d, y + (y - 2.4) * r, z, z * r); };
      if (!p.mirrors) m.facets(p.high, [u(SEAM, ya, za), u(1.17, ya, za), u(1.17, yb, zb), u(SEAM, ya, za), u(1.17, yb, zb), u(SEAM, yb, zb)], [0, ny, s * nz]);
      if (i > 0 && i < 4) for (const t of [0.12, 0.6]) m.facets("cooler", [q(0.83, t, 0.009), q(1.12, t, 0.009), q(1.12, t + 0.26, 0.009), q(0.83, t, 0.009), q(1.12, t + 0.26, 0.009), q(0.83, t + 0.26, 0.009)], [0, ny, s * nz]);
    }
  });
}

/** The lettering one side of the body carries. */
function markings(m: MeshBuilder, s: number, livery: Cd842Livery, number: string): void {
  const w = new Wall(m, s);
  const ink = livery === "red" ? "lettering" : "navy";
  m.scope("fold line", () => { for (const [a, b] of [[SEAM, 1.8], [2.95, 6.0], [7.4, 15.5], [17.6, L - SEAM]] as const) w.rect("gutter", a, b, 1.028, 1.036, 0.003); });
  m.scope("vent", () => {
    for (let k = 0; k < 10; k++) w.rect("gutter", 10.5, 11.0, 1.05 + k * 0.052, 1.074 + k * 0.052);
  });
  const uic = `CZ-CD 95 54 5 ${number}`;
  if (livery === "red") {
    const [e0, h] = s < 0 ? [3.62, 0.31] : [20.6, 0.31];
    m.scope("emblem", () => w.read("letteringDark", emblem(0, 1.37, h, false), e0, e0 + emblemWidth(h)));
    m.scope("running number", () => w.text("lettering", uic, 3.6, 5.0, 1.06, 0.1));
    m.scope("number plate", () => { w.rect("red842", 11.86, 12.76, 1.37, 1.58); w.text("lettering", number, 11.93, 12.69, 1.42, 0.11, 0.17, 0.008); });
    if (s > 0) m.scope("depot", () => { w.text("letteringDark", "DKV", 0.94, 1.14, 1.6, 0.05); w.text("letteringDark", "BRNO", 0.92, 1.16, 1.52, 0.05); });
    // the first-aid cross on the luggage door
    if (s > 0) m.scope("first aid", () => { w.rect("green", 1.98, 2.13, 1.2, 1.4, 0.014); w.rect("lettering", 2.04, 2.07, 1.24, 1.36, 0.017); w.rect("lettering", 2.005, 2.105, 1.285, 1.315, 0.02); });
  } else {
    const h = 0.31, [d0, d1] = s < 0 ? [3.2, 5.2] : [19.2, 21.2];
    m.scope("emblem", () => w.read(ink, emblem(0, 1.2, h, false), d0, d1));
    m.scope("wordmark", () => { const a = emblemWidth(h) + 0.13; const [p0, p1] = s > 0 ? [d0, d1 - a] : [d0 + a, d1]; const t = word("Cesk\u00e9 dr\u00e1hy", 0.17, 0.026), k = (p1 - p0) / t.width; w.read(ink, t.tris.map((q): Pt => [q[0] * k, 1.27 + q[1]]), p0, p1); });
    m.scope("running number", () => w.text(ink, uic, 8.26, 10.1, 0.9, 0.095));
  }
}

export function cd842(params?: ParamValues): MeshBuilder {
  const pv = resolveParams(CD842_PARAMS, params);
  const livery = pv.livery as Cd842Livery;
  const p = PAINTS[livery];
  const car = new Car(p.palette, FRAME);
  const m = car.m;
  const number = cd842Number(livery);
  const openings = car.doorways(DOORS_842.map((d) => d.door), 0.022);
  let body!: Volume;
  m.scope("body", () => {
    body = car.volume(bodyVolume(p), openings);
    for (const s of [1, -1])
      m.scope(s > 0 ? "right side" : "left side", () => {
        m.scope("windows", () => {
          const counts = new Map<string, number>();
          for (const it of WINDOWS_842) {
            const name = it.name ?? "window";
            const n = (counts.get(name) ?? 0) + 1;
            counts.set(name, n);
            m.scope(`${name} ${n}`, () => car.c.window(body, s, car.side(it.box), {
              fw: it.fw ?? 0.05, round: 0.08, ...(it.mat ? { frame: it.mat } : {}), ...(it.sash !== undefined ? { sash: 5 - it.sash / 10 } : {}), thin: true,
            }));
          }
        });
        m.scope("doors", () => {
          for (const d of DOORS_842)
            m.scope(d.name, () => {
              const box = car.side(d.door);
              car.c.door(body, s, box, d.painted ? p.door : "bands", {
                seam: 0.022,
                opens: d.opens,
                leafWork: (clip) => d.glass.forEach((g, j) => {
                  const w = clip(car.side(g));
                  if (!w) return;
                  car.c.m.scope(`glass ${j + 1}`, () => car.c.window(body, s, w, { frame: "rubber", fw: 0.028, round: 0.07, thin: true }));
                  // the class on the leaf that has the right-hand light as read
                  if (d.painted && (j === 0) === (s < 0 || d.glass.length === 1)) car.c.m.scope("class", () => classPlate(new Wall(car.c.m, s), L - (w.x0 + w.x1) / 2));
                }),
              });
              m.scope("gutter", () => block(m, "gutter", car.c.X(box.x0) - 0.05, car.c.X(box.x1) + 0.05, 3.105, 3.125, ...side(s, HW - 0.01, HW + 0.035)));
              if (d.painted) m.scope("step", () => step(car, s, [d.door[0] + 0.5, 0, d.door[2] - 0.5, 10 * (5 - 0.42)], HW));
            });
        });
        m.scope("markings", () => markings(m, s, livery, number));
      });
  });
  for (const e of [1, -1])
    m.scope(e > 0 ? "front end" : "rear end", () => {
      nose842(m, e, p, number);
      m.scope("cab door", () => cabDoor(car, body, e));
      narrowWindow(car, body, e, p);
    });
  m.scope("roof", () => roof842(m, livery));
  under842(car.c, L / 2);
  return m;
}

/** The body's roof: its ribs, the engine's exhaust stack and intake box near end A, the flat vent near end B. */
function roof842(m: MeshBuilder, livery: Cd842Livery): void {
  m.scope("shell", () => {
    const x = L / 2 - SEAM, ring: Pt[] = [[HW + 0.002, EAVE - 0.012], ...SECTION.slice(3, -1), [-HW - 0.002, EAVE - 0.012]];
    for (let i = 0; i + 1 < ring.length; i++) {
      const a = ring[i]!, b = ring[i + 1]!;
      m.facets("roofGrey", [[-x, a[1], a[0]], [x, a[1], a[0]], [x, b[1], b[0]], [-x, a[1], a[0]], [x, b[1], b[0]], [-x, b[1], b[0]]], [0, a[0] - b[0], b[1] - a[1]]);
    }
  });
  m.scope("ribs", () => {
    // eight ribs a side, each a low ridge between the cabs
    const at: Pt[] = [];
    for (const [t, i] of [[0.35, 0], [0.45, 1], [0.6, 2], [0.75, 3], [0.8, 4], [0.7, 5], [0.55, 6], [0.5, 7]] as const) {
      const a = ROOF[i]!, b = ROOF[i + 1]!;
      at.push([a[1] + (b[1] - a[1]) * t, a[0] + (b[0] - a[0]) * t]);
    }
    const a = L / 2 - 1.24;
    for (const s of [-1, 1])
      for (let i = 0; i < at.length; i++) {
        const [z, y] = at[i]!, q = ROOF[i]!, r = ROOF[i + 1]!, l = Math.hypot(r[0] - q[0], q[1] - r[1]);
        const uz = (r[1] - q[1]) / l, uy = (r[0] - q[0]) / l, k = 0.016, h = 0.012;
        const lo: Pt = [z - uz * k, y - uy * k], hi: Pt = [z + uz * k, y + uy * k], top: Pt = [z + uy * h, y - uz * h];
        for (const [g, f] of [[lo, top], [top, hi]] as const)
          m.facets("rib", [[-a, g[1], s * g[0]], [a, g[1], s * g[0]], [a, f[1], s * f[0]], [-a, g[1], s * g[0]], [a, f[1], s * f[0]], [-a, f[1], s * f[0]]], [0, 0.6, s * 0.8]);
      }
  });
  // the re-engined cars' stack and the black frame before it; a low silencer lies on the red car's roof
  if (livery === "cdBlue") {
    m.scope("exhaust", () => {
      m.prism("exhaust", ngon(10, 0.1, 0, X0(5.75), 0), 3.8, 4.08);
      m.emit("smoke", [X0(5.75), 4.09, 0], 0.09);
    });
    m.scope("intake frame", () => {
      const [a, b] = span(X0(2.4), X0(3.05));
      block(m, "cooler", a, b, 3.93, 3.965, -0.36, 0.36);
      for (const z of [-0.33, 0.33]) for (const x of [a + 0.03, b - 0.03]) block(m, "cooler", x - 0.03, x + 0.03, 3.78, 3.93, z - 0.03, z + 0.03);
      block(m, "cooler", a + 0.06, b - 0.06, 3.78, 3.88, -0.2, 0.2);
    });
  } else
    m.scope("exhaust", () => {
      m.rod("coolerShell", [X0(5.8), 3.88, 0.2], [X0(6.6), 3.88, 0.2], 0.085, 8);
      // the outlet is at its end: an emitter sits on the edge it rises from (docs/models/emitters.md)
      m.emit("smoke", [X0(6.6), 3.97, 0.2], 0.08);
    });
  m.scope("vent box", () => block(m, "coolerShell", ...span(X0(16.3), X0(17.8)), 3.78, 3.9, -0.42, 0.42));
}

/** The face's windows for the distant model. */
const LOD_FACE: readonly EndItem[] = [
  { kind: "window", box: fb(-1.09, -0.486, 2.29, 3.285), name: "windscreen" },
  { kind: "window", box: fb(0.486, 1.09, 2.29, 3.285), name: "windscreen" },
  { kind: "window", box: fb(-0.203, 0.203, 2.37, 3.168), name: "door window" },
];

/**
 * The car for distant views (lodUnits.ts): one body with the cabs' roof rounding, the
 * bands, the side window band, the windscreens, the ploughs, the bogies, the underframe
 * and the coolers on the roof.
 */
export function cd842Lod(params?: ParamValues): MeshBuilder {
  const pv = resolveParams(CD842_PARAMS, params);
  const p = PAINTS[pv.livery as Cd842Livery];
  const X = (x: number): number => x - L / 2;
  const top: Pt[] = [[0, 3.44], [0.6, 3.82], [L - 0.6, 3.82], [L, 3.44]];
  const plan: Pt[] = [[0, HW], [L, HW]];
  const roof: Pt[] = [[HW, EAVE], [1.21, 3.6], [0.45, 3.82]];
  const section: Pt[] = [[-HW, SILL], [HW, SILL], ...roof, ...[...roof].reverse().map((q): Pt => [-q[0], q[1]])];
  const v: Volume = { name: "body", section, plan, top, bands: bands(p, SILL) };
  const body = dmuBody(FRAME, v, { items: WINDOWS_842, cabs: [1, -1], cabItems: LOD_FACE });
  const half = WHEELBASE_842 / 2 + WHEEL_R_842 + 0.2;
  return fitUnit({
    palette: { ...DMU_PALETTE, ...p.palette },
    bodies: [body],
    parts: [
      ...bogieParts([[-PIVOTS_842 / 2, half], [PIVOTS_842 / 2, half]], SILL - 0.02),
      underPart(X(7.6), X(16.8), 0.32, SILL, 1.2),
      ...[1, -1].map((e) => ({ optional: 30, draw: (m: MeshBuilder) => m.scope("plough", () => {
        const x = e * (L / 2);
        const [a, b] = span(x - e * 0.5, x - e * 0.27);
        lodSideBox(m, p.plough, [[a, 0.155], [b, 0.155], [b, SILL], [a, SILL]], -1.15, 1.15);
      }) })),
      ...[1, -1].map((e) => roofPart("coolerShell", e * (L / 2 - 1.0), e * (L / 2 - 1.95), 0.66, 0.6, 3.82, 4.05)),
    ],
  }, 100);
}

/** The game's figures: 46 t in service, 2 x 242 kW since the 2008-13 re-engining, 100 km/h. */
const CD_842_GAME: GameProperties = { weight: 46, power: 484, maxspeed: 100, accel: null };

export const CD842_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-cd-842", game: CD_842_GAME, title: "CD 842", build: cd842, buildLod: cd842Lod, params: CD842_PARAMS, catalog: DMU_CATALOG, references: "cd-842",
};
