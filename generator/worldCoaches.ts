// Locomotive-hauled coaches of the eight countries' families on the passenger
// car builder (usTransit.ts drawCar), stated in a few measures: the length over
// the buffers, the body, the window row of each type of car (`unit`), the end
// doors, the bogies, the coupler and the liveries. See docs/models/world-coaches.md.

import { MeshBuilder, ngon, type MaterialSpec } from "./meshBuilder.ts";
import { resolveParams, type GameProperties, type ParamSpec, type ParamValues, type ProceduralDesign } from "./design.ts";
import { paint, type BogieSpec } from "./dieselParts.ts";
import { block, side } from "./vehicleParts.ts";
import { INTERIOR_PALETTE } from "./interior.ts";
import { CARBODY_PALETTE, faceLamps } from "./carbodyKit.ts";
import { sideDecal, sideLettering, sidePanel, surfacePoint, type SliceBody } from "./sliceBody.ts";
import { decalX } from "./usHoodKit.ts";
import type { Pt } from "./sliceLoft.ts";
import type { LodPart } from "./lodKit.ts";
import { carLod, carLodBody, drawCar, type CarDef } from "./usTransit.ts";
import { bogieParts, fitUnit, type UnitBody } from "./lodUnits.ts";
import { COACH_CATALOG } from "./csdCoaches.ts";
import { enumParam } from "./emuParts.ts";
import { GLACIER, glacierCoach, glacierCoachLod } from "./glacierCoach.ts";
import { DB_IC, icCoachModel, icCoachModelLod } from "./deIcCoach.ts";
import { NS_ICR, icrModel, icrModelLod } from "./nlIcrCoach.ts";
import { IR_LHB, lhbCoach, lhbCoachLod } from "./inLhbCoach.ts";
import { IR_ICF, icfCoach, icfCoachLod } from "./inIcfCoach.ts";
import { CR_25 } from "./cnCoach25.ts";
import { SNCF_CORAIL } from "./frCorail.ts";
import { SNCF_GRAND_CONFORT } from "./frGrandConfort.ts";
import { CIWL, ciwlCoach, ciwlCoachLod } from "./frCiwl.ts";
import { SBB_IC2000, ic2000Far, ic2000Model } from "./sbbIc2000.ts";
import { SBB_EW4, ew4Model, ew4ModelLod } from "./sbbEw4Coach.ts";

type Band = readonly [number, number, string];

export interface CoachType {
  title: string;
  /** Windows: how many a side, their width; a second row for a double-deck car. */
  windows: number;
  windowW: number;
  number: string;
  weight: number;
  /** A first-class car: the livery's first-class bands (a yellow line) where it has them. */
  first?: boolean;
}

export interface CoachLivery {
  title: string;
  palette: Record<string, MaterialSpec>;
  bands: readonly Band[];
  roof: string;
  skirt: string;
  /** Optional (default none): a first-class car's side bands; the door leaves' bands; the ends painted apart up to the
   * doors' inner edges (their bands, a first-class car's, the end walls' paint); the running number's paint. */
  firstBands?: readonly Band[];
  doorBands?: readonly Band[];
  ends?: { bands: readonly Band[]; firstBands?: readonly Band[]; cap: string };
  numberMat?: string;
  /** The class sign beside each door (CoachDetails.classSign): its panel's paint, or none for the bare numeral. */
  classPanel?: string;
}

/** A coach's optional details (default none: the plain kit). d is metres from each body end. */
export interface CoachDetails {
  /** The skirt's and the lower body's half widths (default 0.95 W and 0.99 W): the tumblehome below the belly. */
  wl?: number;
  wa?: number;
  /** A window d0..d1 from each end (the vestibule or toilet), beside the end doors; with a louvred vent over its bottom `louvre` m. */
  endWindow?: readonly [number, number];
  endLouvre?: number;
  /** The door leaves' window: its sill and head and its width. */
  doorGlass?: { y: readonly [number, number]; w: number };
  /** The door leaves reach down to this height beside the steps, below the body over the bogies. */
  doorFoot?: number;
  /** The roof's rounded end caps: the crown's height by d from each end. */
  roofEnd?: Pt[];
  /** With the roof's end caps: the body's corners in plan, rounded over `len` to `tip` of the half width at the end wall. */
  endCorner?: { len: number; tip: number };
  /** Longitudinal roof ribs between d `from` of each end, at these heights on the roof's arc. */
  roofRibs?: { from: number; y: readonly number[] };
  /** A louvred air intake on the roof's end cap (d0, d1, y0, y1): at the +X end on the right side, the -X end on the left. */
  grille?: readonly [number, number, number, number];
  /** A UIC rubber-roll gangway with the end door (instead of the kit's diaphragm frame), and the tail lamps. */
  rubberGangway?: boolean;
  /** The railway's emblem (a red square with a white cross) and name on both sides: the emblem's centre d, height and size. */
  logo?: { d: number; y: number; h: number; name: string };
  /** The running number's place (default mid-car above the belly). */
  numberAt?: { d: number; y: number; h: number };
  /** The class numeral (1 or 2, by `first`) beside each door, d0..d1 from each end and y0..y1, on the livery's class panel. */
  classSign?: { d: readonly [number, number]; y: readonly [number, number] };
  /** The underfloor equipment between the bogies: its bottom and half width (default 0.4 m under the skirt, 0.75 W). */
  underfloor?: { y0: number; half: number };
}

export interface WorldCoach {
  /** Over the buffers (couplers); the body's half width, belly, eaves and crown, skirt bottom and top. */
  length: number;
  W: number;
  Y: number;
  S: number;
  C: number;
  B: number;
  A: number;
  /** The window rows' sill and head (two for a double-deck car). */
  rows: ReadonlyArray<readonly [number, number]>;
  /** The doors at each end (d from the body's end), their width and sill and head. */
  doorIn: number;
  doorW: number;
  door: readonly [number, number];
  bogieCentres: number;
  wheelR: number;
  wheelbase: number;
  coupler: "buffers" | "knuckle" | "centre";
  /** The coupling plane's distance beyond each end wall (default 0.65 m with buffers, else 0.35 m). */
  gap?: number;
  types: Record<string, CoachType>;
  liveries: Record<string, CoachLivery>;
  maxspeed: number;
  /** Reshapes the car the measures above describe (default none): a car that is more than its window row (the Glacier Express's panorama car); `lod` for the distant model. */
  adapt?: (c: CarDef, t: CoachType, lod: boolean) => CarDef;
  /** Reshapes the distant model's body (default carLod's own): paint that changes along the car. */
  lodBody?: (b: UnitBody, X: (d: number) => number) => UnitBody;
  /**
   * A coach's own layout over the one the measures give (the IC 2000's stepped
   * double-deck body): the car as laid out, the type of car (`unit`), the body's
   * length; and its distant model's body and bogie top likewise.
   */
  layout?: (c: CarDef, unit: string, L: number) => CarDef;
  lod?: (b: UnitBody, c: CarDef, X: (d: number) => number, L: number) => { body: UnitBody; bogieTop: number; parts?: LodPart[] };
  details?: CoachDetails;
}

const GAP = 0.65;
const gapOf = (s: WorldCoach) => s.gap ?? (s.coupler === "buffers" ? GAP : 0.35);
const truck = (s: WorldCoach): BogieSpec => ({
  axles: [-s.wheelbase / 2, s.wheelbase / 2], wheelR: s.wheelR, frameHalf: s.wheelbase / 2 + s.wheelR + 0.15, frameTop: s.wheelR + 0.42, frameBottom: s.wheelR + 0.08,
  frameZ: [0.92, 1.04], primary: "coil", secondary: [-0.4, 0.4], secondaryZ: 1.08, bolster: s.B,
});

function coachDef(s: WorldCoach, t: CoachType, l: CoachLivery, lod = false): CarDef {
  const c = baseDef(s, t, l);
  return s.adapt ? s.adapt(c, t, lod) : c;
}

function baseDef(s: WorldCoach, t: CoachType, l: CoachLivery): CarDef {
  // the bogie's brake cylinders stand 0.55 m inside its axles: a shorter wheelbase puts them on its transoms
  if (s.wheelbase < 2.05) throw new Error(`coach: wheelbase ${s.wheelbase} m is shorter than the bogie kit's 2.05 m`);
  const L = s.length - 2 * gapOf(s);
  const x = s.details ?? {};
  const tr = [L / 2 - s.bogieCentres / 2, L / 2 + s.bogieCentres / 2];
  const from = s.doorIn + s.doorW + 0.5, to = L - s.doorIn - s.doorW - 0.5;
  const row = Array.from({ length: t.windows }, (_, i): [number, number] => { const d = from + (to - from) * ((i + 0.5) / t.windows); return [d - t.windowW / 2, d + t.windowW / 2]; });
  const ew = x.endWindow;
  const spans: Array<readonly [number, number]> = ew ? [[ew[0], ew[1]], ...row, [L - ew[1], L - ew[0]]] : row;
  const reach = s.wheelbase / 2 + s.wheelR + 0.25;
  const roofEnd = x.roofEnd && { len: x.endCorner?.len ?? 0.05, tip: x.endCorner?.tip ?? 1, power: 2, C: x.roofEnd, S: [] };
  const first = t.first === true;
  const ends = l.ends && { d: s.doorIn + s.doorW, bands: (first && l.ends.firstBands) || l.ends.bands, cap: l.ends.cap };
  const lettering = [{ text: t.number, d: x.numberAt?.d ?? L / 2, y: x.numberAt?.y ?? s.Y + 0.12, h: x.numberAt?.h ?? 0.1, mat: l.numberMat ?? "lettering" }];
  return {
    spec: {
      length: L, W: s.W, Y: s.Y, S: s.S, C: s.C, lean: 0.98, arc: 6, B: s.B, wl: x.wl ?? s.W * 0.95, A: s.A, wa: x.wa ?? s.W * 0.99, edges: [], step: 1.0, cuts: tr.map((d) => [d - reach, d + reach] as const),
      ...(roofEnd ? { front: roofEnd, rear: roofEnd } : {}),
    },
    bands: (first && l.firstBands) || l.bands, roof: l.roof, skirt: l.skirt, under: "under",
    ...(l.doorBands ? { doorBands: l.doorBands } : {}),
    ...(ends ? { ends } : {}),
    windows: s.rows.map((y) => ({ y, spans, frame: "rubber" })),
    doors: {
      spans: [[s.doorIn, s.doorIn + s.doorW], [L - s.doorIn - s.doorW, L - s.doorIn]], y: s.door,
      glass: x.doorGlass?.y ?? [s.rows[0]![0] + 0.05, s.rows[0]![1] - 0.05], ...(x.doorGlass ? { glassW: x.doorGlass.w } : {}),
    },
    cabEnds: [], diaphragm: [s.door[0], s.door[1] + 0.2],
    trucks: tr, truck: truck(s),
    coupler: s.coupler, couplerY: s.coupler === "buffers" ? 1.03 : 0.88, gap: [gapOf(s), gapOf(s)],
    lettering,
    extras: (m, b, X) => {
      const uf = x.underfloor ?? { y0: s.B - 0.4, half: s.W * 0.75 };
      m.scope("underfloor", () => block(m, "under", X(L / 2 + 3.5), X(L / 2 - 3.5), uf.y0, s.B, -uf.half, uf.half));
      if (s.details) coachDetails(m, s, x, b, X, L, l, first);
    },
  };
}

/** A strip on the body's outer surface on side s from d0 to d1 between heights ya and yb (the side or the roof's arc), `proud` off it. */
function surfaceStrip(m: MeshBuilder, b: SliceBody, X: (d: number) => number, s: number, mat: string, d0: number, d1: number, ya: number, yb: number, proud: number, depth = 0.02): void {
  const dm = (d0 + d1) / 2;
  const pa = surfacePoint(b, dm, ya, s), pb = surfacePoint(b, dm, yb, s);
  const nz = ((pa.n[2] + pb.n[2]) / 2) * s, ny = (pa.n[1] + pb.n[1]) / 2;
  const at = (p: Pt, k: number): Pt => [s * (p[0] + nz * k), p[1] + ny * k];
  const ring: Pt[] = [at(pa.p, -depth), at(pb.p, -depth), at(pb.p, proud), at(pa.p, proud)];
  m.sweep(mat, "x", ring, X(d0), ring, X(d1));
}

/** The optional details of a coach (CoachDetails): roof ribs and intake, the rubber gangways and end doors, the emblem. */
function coachDetails(m: MeshBuilder, s: WorldCoach, x: CoachDetails, b: SliceBody, X: (d: number) => number, L: number, l: CoachLivery, first: boolean): void {
  const ew = x.endWindow, lv = x.endLouvre;
  if (ew && lv)
    m.scope("end window vents", () => {
      const [y0] = s.rows[0]!;
      for (const sd of [1, -1])
        for (const [a, c] of [[ew[0], ew[1]], [L - ew[1], L - ew[0]]] as const) {
          sidePanel(m, b, X, sd, "frameSilver", a + 0.05, c - 0.05, y0 + 0.05, y0 + 0.05 + lv, 0.014, 0.004);
          for (let i = 0; i < 4; i++) {
            const y = y0 + 0.08 + ((lv - 0.06) * (i + 0.5)) / 4;
            sidePanel(m, b, X, sd, "louvre", a + 0.09, c - 0.09, y - 0.012, y + 0.012, 0.017, 0.002);
          }
        }
    });
  const cs = x.classSign;
  if (cs)
    m.scope("class signs", () => {
      const [d0, d1] = cs.d, [y0, y1] = cs.y;
      for (const sd of [1, -1])
        for (const [a, c] of [[d0, d1], [L - d1, L - d0]] as const) {
          if (l.classPanel) sidePanel(m, b, X, sd, l.classPanel, a, c, y0, y1, 0.005, 0.003);
          const h = Math.min(0.24, (c - a) * 0.8);
          sideLettering(m, b, X, sd, first ? "1" : "2", (a + c) / 2, y1 - h - 0.05, h, "letterW", 0.008);
        }
    });
  const foot = x.doorFoot;
  if (foot !== undefined)
    m.scope("door feet", () => {
      const bands = l.doorBands ?? l.bands;
      const mat = bands.find(([a, c]) => (foot + s.door[0]) / 2 >= a && (foot + s.door[0]) / 2 < c)?.[2] ?? bands[0]![2];
      const z = x.wa ?? s.W * 0.99;
      for (const [d0, d1] of [[s.doorIn, s.doorIn + s.doorW], [L - s.doorIn - s.doorW, L - s.doorIn]] as const)
        for (const sd of [1, -1]) {
          const [a, c] = [X(d0 + 0.02), X(d1 - 0.02)].sort((p, q) => p - q) as [number, number];
          block(m, mat, a, c, foot, s.door[0] - 0.08, ...side(sd, z - 0.05, z + 0.005));
        }
    });
  const ribs = x.roofRibs;
  if (ribs)
    m.scope("roof ribs", () => {
      for (const sd of [1, -1]) for (const y of ribs.y) surfaceStrip(m, b, X, sd, "roofRib", ribs.from, L - ribs.from, y - 0.025, y + 0.025, 0.018, 0.03);
    });
  const g = x.grille;
  if (g)
    m.scope("roof intake", () => {
      const [d0, d1, y0, y1] = g;
      for (const [sd, a, c] of [[1, d0, d1], [-1, L - d1, L - d0]] as const) {
        surfaceStrip(m, b, X, sd, "louvre", a, c, y0, y1, 0.008, 0.03);
        const n = 7;
        for (let i = 0; i < n; i++) {
          const y = y0 + 0.03 + ((y1 - y0 - 0.06) * (i + 0.5)) / n;
          surfaceStrip(m, b, X, sd, "louvreSlat", a + 0.03, c - 0.03, y - 0.012, y + 0.012, 0.016, 0.01);
        }
      }
    });
  if (x.rubberGangway)
    for (const e of [1, -1])
      m.scope(e > 0 ? "front gangway" : "rear gangway", () => {
        const wall = X(e > 0 ? 0 : L), out = e * (gapOf(s) - 0.04);
        const [y0, y1] = [s.A + 0.1, s.S - 0.12];
        const r = 0.11, hw = 0.68;
        // the end door between the rolls and its window
        m.scope("end door", () => {
          decalX(m, "endDoor", wall + e * 0.004, e, -0.42, 0.42, s.A + 0.25, y1 - 0.2);
          decalX(m, "rubber", wall + e * 0.008, e, -0.27, 0.27, 2.15, 2.85);
          decalX(m, "glass", wall + e * 0.011, e, -0.23, 0.23, 2.19, 2.81);
        });
        // the rubber rolls: a U round the door, standing out to the buffers' plane
        m.scope("rubber roll", () => {
          const tip = wall + out - e * r;
          const [a, c] = [wall, tip].sort((p, q) => p - q) as [number, number];
          for (const sd of [1, -1]) {
            block(m, "rubber", a, c, y0, y1 - r, ...side(sd, hw - 0.06, hw + 0.06));
            m.prism("rubber", ngon(8, r, Math.PI / 8, tip, sd * hw), y0, y1 - r);
          }
          block(m, "rubber", a, c, y1 - 2 * r, y1, -hw - 0.09, hw + 0.09);
          const top = ngon(8, r, Math.PI / 8, tip, y1 - r);
          m.sweep("rubber", "z", top, -hw - 0.09, top, hw + 0.09);
        });
        m.scope("tail lamps", () => faceLamps(m, e, e * wall, [[-1.0, 1.62, 0.065, "lampRed"], [1.0, 1.62, 0.065, "lampRed"]]));
      });
  const lg = x.logo;
  if (lg)
    for (const sd of [1, -1])
      m.scope(sd > 0 ? "right emblem" : "left emblem", () => {
        const { d, y, h } = lg;
        const w = h * 1.6;
        sidePanel(m, b, X, sd, "logoRed", d - w / 2, d + w / 2, y - h / 2, y + h / 2, 0.006, 0.003);
        // the white cross with its two arrowheads, simplified
        const k = h * 0.12;
        const tris: Pt[] = [];
        const quad = (u0: number, u1: number, v0: number, v1: number) => tris.push([u0, v0], [u1, v0], [u1, v1], [u0, v0], [u1, v1], [u0, v1]);
        quad(d - w * 0.3, d + w * 0.3, y - k / 2, y + k / 2);
        quad(d - k / 2, d + k / 2, y - h * 0.34, y + h * 0.34);
        for (const e of [1, -1]) tris.push([d + e * w * 0.4, y], [d + e * w * 0.27, y - h * 0.2], [d + e * w * 0.27, y + h * 0.2]);
        sideDecal(m, b, X, sd, "white", tris, 0.009);
        const th = h * 0.55, tw = lg.name.length * th * 0.76;
        sideLettering(m, b, X, sd, lg.name, d - sd * (w / 2 + 0.12 + tw / 2), y - th / 2, th, "lettering", 0.008);
      });
}

const PALETTE: Record<string, MaterialSpec> = { ...INTERIOR_PALETTE, ...CARBODY_PALETTE, under: paint("#2a2c2f", 0.85), lettering: paint("#2a2c30") };
// the materials of the optional details, merged in only for a coach that has them (the others' palettes stay as they were)
const DETAIL_PALETTE: Record<string, MaterialSpec> = {
  letterW: paint("#e8e8e4", 0.5), roofRib: paint("#6c7075", 0.7), louvre: paint("#1d1f21", 0.8), louvreSlat: paint("#55595d", 0.6),
  endDoor: paint("#3a3d41", 0.7), logoRed: paint("#eb0000", 0.45), white: paint("#f4f4f2", 0.4), classBlue: paint("#1f4e9a", 0.45),
};

export function coachParams(s: WorldCoach): ParamSpec[] {
  const out = [enumParam("unit", "Car", Object.fromEntries(Object.entries(s.types).map(([k, v]) => [k, v.title])))];
  if (Object.keys(s.liveries).length > 1) out.push(enumParam("livery", "Livery", Object.fromEntries(Object.entries(s.liveries).map(([k, v]) => [k, v.title]))));
  return out;
}

function pick(s: WorldCoach, params: readonly ParamSpec[], v?: ParamValues, lod = false): { t: CoachType; l: CoachLivery; c: CarDef } {
  const p = resolveParams(params, v);
  const t = s.types[p.unit!]!, l = s.liveries[p.livery ?? Object.keys(s.liveries)[0]!]!;
  const c = coachDef(s, t, l, lod);
  return { t, l, c: s.layout ? s.layout(c, p.unit!, s.length - 2 * gapOf(s)) : c };
}

export function buildCoach(s: WorldCoach, params: readonly ParamSpec[], v?: ParamValues): MeshBuilder {
  const { l, c } = pick(s, params, v);
  const m = new MeshBuilder({ ...PALETTE, ...(s.details ? DETAIL_PALETTE : {}), ...l.palette });
  drawCar(m, c, (d) => s.length / 2 - gapOf(s) - d);
  return m;
}

export function buildCoachLod(s: WorldCoach, params: readonly ParamSpec[], v?: ParamValues): MeshBuilder {
  const { l, c } = pick(s, params, v, true);
  const X = (d: number) => s.length / 2 - gapOf(s) - d;
  const palette = { ...CARBODY_PALETTE, under: PALETTE.under!, ...l.palette };
  if (s.lod) {
    const { body, bogieTop, parts = [] } = s.lod(carLodBody(c, X), c, X, s.length - 2 * gapOf(s));
    return fitUnit({ palette, bodies: [body], parts: [...parts, ...bogieParts(c.trucks.map((d) => [X(d), c.truck.frameHalf] as const), bogieTop)] }, 100);
  }
  if (!s.lodBody) return carLod(c, X, palette);
  // carLod's body, reshaped
  const parts = bogieParts(c.trucks.map((d) => [X(d), c.truck.frameHalf] as const), c.spec.B);
  return fitUnit({ palette, bodies: [s.lodBody(carLodBody(c, X), X)], parts }, 100);
}

export function coachGame(s: WorldCoach): GameProperties {
  const [first, ...rest] = Object.entries(s.types);
  return { weight: first![1].weight, power: 0, maxspeed: s.maxspeed, accel: null, variants: rest.map(([unit, t]) => ({ params: { unit }, weight: t.weight })) };
}

export const coachDesign = (id: string, title: string, s: WorldCoach, params: ParamSpec[], build: (v?: ParamValues) => MeshBuilder, buildLod: (v?: ParamValues) => MeshBuilder, references: string, loadingGauge?: "us" | "uk"): ProceduralDesign => ({
  id, title, build, buildLod, params, game: coachGame(s), catalog: COACH_CATALOG, references, ...(loadingGauge ? { loadingGauge } : {}),
});

const c = (hex: string, r = 0.45) => paint(hex, r);

// ---------------------------------------------------------------------------
// Germany: the Intercity coaches (Avmz first class, Bpmz second class, 26.4 m)

export { DB_IC } from "./deIcCoach.ts";

// ---------------------------------------------------------------------------
// France: the Corail (VTU), the Grand Confort and the Wagons-Lits cars

export { SNCF_CORAIL } from "./frCorail.ts";

export { SNCF_GRAND_CONFORT } from "./frGrandConfort.ts";

export { CIWL } from "./frCiwl.ts";

// ---------------------------------------------------------------------------
// The Netherlands: the ICR (Intercity rijtuig)

export { NS_ICR } from "./nlIcrCoach.ts";

// ---------------------------------------------------------------------------
// Switzerland: the EW IV, the IC 2000 double-deck coach and the metre-gauge Glacier Express

// The EW IV draws itself (sbbEw4Coach.ts)
export { SBB_EW4 } from "./sbbEw4Coach.ts";

// The IC 2000 draws itself (sbbIc2000.ts)
export { SBB_IC2000 } from "./sbbIc2000.ts";

// The Glacier Express panorama coach draws itself (glacierCoach.ts)
export { GLACIER } from "./glacierCoach.ts";

// ---------------------------------------------------------------------------
// The United Kingdom: BR's Mk1 coaches, on the W6a gauge

export const BR_MK1: WorldCoach = {
  length: 19.66, W: 1.37, Y: 1.35, S: 3.1, C: 3.86, B: 1.0, A: 1.15, rows: [[1.9, 2.7]], doorIn: 0.55, doorW: 0.7, door: [1.15, 2.95],
  bogieCentres: 14.17, wheelR: 0.46, wheelbase: 2.6, coupler: "buffers", maxspeed: 145,
  types: {
    tso: { title: "Open second", windows: 8, windowW: 1.55, number: "E4383", weight: 33 },
    bsk: { title: "Brake second", windows: 5, windowW: 1.45, number: "M35021", weight: 35 },
  },
  liveries: {
    crimsonCream: { title: "Crimson, cream", palette: { crimson: c("#7a1f2e"), cream: c("#e6dcc0"), roofG: c("#3a3d40", 0.7), skirtG: c("#1d1e20", 0.8) }, bands: [[0, 1.8, "crimson"], [1.8, 2.8, "cream"], [2.8, 9, "crimson"]], roof: "roofG", skirt: "skirtG" },
    maroon: { title: "BR maroon", palette: { maroon: c("#5a1a24"), lining: c("#d9b54a"), roofG: c("#3a3d40", 0.7), skirtG: c("#1d1e20", 0.8) }, bands: [[0, 2.8, "maroon"], [2.8, 2.84, "lining"], [2.84, 9, "maroon"]], roof: "roofG", skirt: "skirtG" },
    southernGreen: { title: "Southern green", palette: { green: c("#1f5d3a"), roofG: c("#3a3d40", 0.7), skirtG: c("#1d1e20", 0.8) }, bands: [[0, 9, "green"]], roof: "roofG", skirt: "skirtG" },
  },
};

// ---------------------------------------------------------------------------
// India: the LHB and ICF coaches, broad-gauge bodies on the 3.3 m gauge

export { IR_LHB } from "./inLhbCoach.ts";

export { IR_ICF } from "./inIcfCoach.ts";

// ---------------------------------------------------------------------------
// China: the 25-series coaches (the 25T Z express and the green 25B)

export { CR_25 } from "./cnCoach25.ts";

const P = { cr25: coachParams(CR_25), lhb: coachParams(IR_LHB), icf: coachParams(IR_ICF), mk1: coachParams(BR_MK1), ew4: coachParams(SBB_EW4), ic2000: coachParams(SBB_IC2000), glacier: coachParams(GLACIER), nsIcr: coachParams(NS_ICR), dbIc: coachParams(DB_IC), corail: coachParams(SNCF_CORAIL), grandConfort: coachParams(SNCF_GRAND_CONFORT), ciwl: coachParams(CIWL) };
export function sncfCorail(v?: ParamValues): MeshBuilder { return buildCoach(SNCF_CORAIL, P.corail, v); }
export function sncfCorailLod(v?: ParamValues): MeshBuilder { return buildCoachLod(SNCF_CORAIL, P.corail, v); }
export function sncfGrandConfort(v?: ParamValues): MeshBuilder { return buildCoach(SNCF_GRAND_CONFORT, P.grandConfort, v); }
export function sncfGrandConfortLod(v?: ParamValues): MeshBuilder { return buildCoachLod(SNCF_GRAND_CONFORT, P.grandConfort, v); }
export function nsIcr(v?: ParamValues): MeshBuilder { return icrModel(P.nsIcr, v); }
export function nsIcrLod(v?: ParamValues): MeshBuilder { return icrModelLod(P.nsIcr, v); }
export function sbbEw4(v?: ParamValues): MeshBuilder { return ew4Model(P.ew4, v); }
export function sbbEw4Lod(v?: ParamValues): MeshBuilder { return ew4ModelLod(P.ew4, v); }
export function sbbIc2000(v?: ParamValues): MeshBuilder { return ic2000Model(P.ic2000, v); }
export function sbbIc2000Lod(_v?: ParamValues): MeshBuilder { return ic2000Far(); }
export function glacierExpress(v?: ParamValues): MeshBuilder { return glacierCoach(P.glacier, v); }
export function glacierExpressLod(v?: ParamValues): MeshBuilder { return glacierCoachLod(P.glacier, v); }
export function brMk1(v?: ParamValues): MeshBuilder { return buildCoach(BR_MK1, P.mk1, v); }
export function brMk1Lod(v?: ParamValues): MeshBuilder { return buildCoachLod(BR_MK1, P.mk1, v); }
export function irLhbCoach(v?: ParamValues): MeshBuilder { return lhbCoach(P.lhb, v); }
export function irLhbCoachLod(v?: ParamValues): MeshBuilder { return lhbCoachLod(P.lhb, v); }
export function irIcfCoach(v?: ParamValues): MeshBuilder { return icfCoach(P.icf, v); }
export function irIcfCoachLod(v?: ParamValues): MeshBuilder { return icfCoachLod(P.icf, v); }
export function cr25Coach(v?: ParamValues): MeshBuilder { return buildCoach(CR_25, P.cr25, v); }
export function cr25CoachLod(v?: ParamValues): MeshBuilder { return buildCoachLod(CR_25, P.cr25, v); }
export function ciwlCar(v?: ParamValues): MeshBuilder { return ciwlCoach(P.ciwl, v); }
export function ciwlCarLod(v?: ParamValues): MeshBuilder { return ciwlCoachLod(P.ciwl, v); }
export function dbIcCoach(v?: ParamValues): MeshBuilder { return icCoachModel(P.dbIc, v); }
export function dbIcCoachLod(v?: ParamValues): MeshBuilder { return icCoachModelLod(P.dbIc, v); }

export const WORLD_COACHES: ProceduralDesign[] = [
  coachDesign("proc-vehicle-db-ic-coach", "DB Intercity coach", DB_IC, P.dbIc, dbIcCoach, dbIcCoachLod, "db-ic-coach"),
  coachDesign("proc-vehicle-sncf-corail-coach", "SNCF Corail coach", SNCF_CORAIL, P.corail, sncfCorail, sncfCorailLod, "sncf-corail-coach"),
  coachDesign("proc-vehicle-sncf-grand-confort", "SNCF Grand Confort", SNCF_GRAND_CONFORT, P.grandConfort, sncfGrandConfort, sncfGrandConfortLod, "sncf-grand-confort"),
  coachDesign("proc-vehicle-ns-icr-coach", "NS ICR coach", NS_ICR, P.nsIcr, nsIcr, nsIcrLod, "ns-icr-coach"),
  coachDesign("proc-vehicle-sbb-ew4-coach", "SBB EW IV coach", SBB_EW4, P.ew4, sbbEw4, sbbEw4Lod, "sbb-ew4-coach"),
  coachDesign("proc-vehicle-sbb-ic2000", "SBB IC 2000 coach", SBB_IC2000, P.ic2000, sbbIc2000, sbbIc2000Lod, "sbb-ic2000"),
  coachDesign("proc-vehicle-glacier-express", "Glacier Express coach", GLACIER, P.glacier, glacierExpress, glacierExpressLod, "glacier-express"),
  coachDesign("proc-vehicle-br-mk1-coach", "BR Mk1 coach", BR_MK1, P.mk1, brMk1, brMk1Lod, "br-mk1-coach", "uk"),
  coachDesign("proc-vehicle-ir-lhb-coach", "IR LHB coach", IR_LHB, P.lhb, irLhbCoach, irLhbCoachLod, "ir-lhb-coach", "us"),
  coachDesign("proc-vehicle-ir-icf-coach", "IR ICF coach", IR_ICF, P.icf, irIcfCoach, irIcfCoachLod, "ir-icf-coach", "us"),
  coachDesign("proc-vehicle-cr-25t-coach", "CR 25-series coach", CR_25, P.cr25, cr25Coach, cr25CoachLod, "cr-25t-coach", "us"),
  coachDesign("proc-vehicle-ciwl-car", "Wagons-Lits car", CIWL, P.ciwl, ciwlCar, ciwlCarLod, "ciwl-car"),
];
