// The running gear of the steam locomotives and tenders (steamLocos.ts): spoked
// wheelsets, coupling rods, main rods, crossheads and Walschaerts valve gear --
// every moving piece a part of the model (MeshCore.part), and one looping
// animation clip, "running", that turns the wheels and drives the rods through
// one revolution of the driving wheels. See docs/models/animation.md.
//
// The kinematics are solved here at N_SAMPLES points per revolution: a crank
// pin runs on a circle about its axle, the crosshead slides on its bars, the
// main rod joins the two; the eccentric rod swings the expansion link about its
// trunnion, the radius rod and the union link position the combination lever.
// Each rigid link becomes a node translated to one of its joints and turned
// about Z, so the clip is plain glTF node animation, linear between samples.
//
// Coordinates are the Factory's: metres, +X forward, +Y up, +Z right, rail top
// at y = 0. A spec gives positions in vlakosimdb source x (from the front buffer,
// growing rearward); `Steam.X` maps them.

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import type { AnimationTrack, Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";

/** Samples per revolution of the driving wheels (plus the closing one). */
export const N_SAMPLES = 48;

/**
 * The speed the clip runs at, in metres per second: one cycle lasts as long as
 * the reference wheel takes to roll its circumference at this speed. A consumer
 * plays the clip at `timeScale = speed / RUNNING_SPEED`.
 */
export const RUNNING_SPEED = 5;

/** The name of the clip. */
export const RUNNING_CLIP = "running";

/** The z planes of the gear, outward from the wheel's back face (metres from the centre line). */
export interface GearPlanes {
  tyre0: number;
  tyre1: number;
  spoke0: number;
  spoke1: number;
  hub1: number;
  weight0: number;
  weight1: number;
  boss1: number;
  coupling0: number;
  coupling1: number;
  main0: number;
  main1: number;
  crosshead0: number;
  returnCrank0: number;
  returnCrank1: number;
  eccentric0: number;
  eccentric1: number;
  link0: number;
  link1: number;
  radius0: number;
  radius1: number;
  lever0: number;
  lever1: number;
  union0: number;
  union1: number;
}

/** The kit's own planes. */
const Z: GearPlanes = {
  tyre0: 0.68,
  tyre1: 0.815,
  spoke0: 0.71,
  spoke1: 0.795,
  hub1: 0.86,
  weight0: 0.745,
  weight1: 0.835,
  boss1: 0.885,
  coupling0: 0.893,
  coupling1: 0.947,
  main0: 0.957,
  main1: 1.013,
  crosshead0: 0.95,
  returnCrank0: 1.019,
  returnCrank1: 1.043,
  eccentric0: 1.049,
  eccentric1: 1.077,
  link0: 1.083,
  link1: 1.127,
  radius0: 1.133,
  radius1: 1.157,
  lever0: 1.163,
  lever1: 1.187,
  union0: 1.193,
  union1: 1.215,
};

/** One wheelset. */
export interface SteamWheel {
  /** Source x of the axle. */
  x: number;
  /** Tread diameter, metres. */
  d: number;
  /** Spokes; 0 draws a disc wheel. */
  spokes: number;
  /** Axle boxes and springs outside the wheels (carrying axles of a truck, tender axles). */
  outsideBoxes?: boolean;
  /**
   * A box-spoked (Boxpok) centre: `spokes` broad hollow spokes waisted at mid
   * radius, so the openings between them are oval rather than slots; the tyre
   * has four facets per spoke. Off (plain spokes) by default.
   */
  box?: boolean;
  /**
   * With `box`: a cast disc pierced by `spokes` oval openings instead of the waisted
   * spokes (the SNCF 141 R's Boxpok wheels): the openings' ends as shares of the
   * tread's radius, their width as a share of the pitch at mid height. A dark
   * ground ("coal") lies behind the openings, and the tyre has two facets per opening. None by default.
   */
  ovals?: { r0: number; r1: number; width: number };
  /** Facets round the tyre (two a spoke by default). */
  sides?: number;
  /** The centre's material where it differs from its kind's (`wheelMaterial`, `driverMaterial`): the CR SY's black trailing wheels. */
  mat?: string;
}

/** One engine: a cylinder per side driving a group of coupled wheels. */
export interface SteamEngine {
  /** Indices into `wheels` of the coupled wheels; one is `main`. */
  coupled: number[];
  /** The index of the driving wheel the main rod works. */
  main: number;
  /**
   * The cylinder: source x range, axis height, radius (with lagging). With
   * `incline` (radians) the cylinder is inclined, as on the Rocket: its axis
   * runs through the driving axle and rises at that angle away from it, x0 and
   * x1 are its ends' source x and `y` is not used; the crosshead slides along
   * that axis. An inclined cylinder has no valve gear.
   */
  cylinder: { x0: number; x1: number; y: number; r: number; incline?: number };
  /** Crank radius: half the piston stroke. */
  crank: number;
  /** The right crank's angle at rest (radians, 0 = forward, counter-clockwise seen from the right). */
  phase: number;
  /** Walschaerts valve gear outside the frames. */
  valveGear?: boolean;
  /**
   * Where the expansion link swings: source x and height. By default the kit's own
   * place, close behind the slide bars; an engine whose link hangs further back,
   * under a high running board over the first driver, states it (the LNER A3).
   * `foot`: how far the link's lower pin hangs below it (0.36 by default; the SNCF
   * 241 P's link pivots above the running board and reaches down through it).
   */
  trunnion?: { x: number; y: number; foot?: number };
  /**
   * The valve spindle's height and where the combination lever hangs with the valve
   * at mid stroke (source x), for a steam chest standing further above or reaching
   * further behind its cylinder than the kit's own (the SNCF 241 P's).
   */
  valve?: { x: number; y: number };
  /**
   * How far the crosshead's travel starts behind the cylinder (0.3 m by default): more
   * where a long piston rod sets the slide bars further back (the DRG 01's 0.68).
   */
  gap?: number;
  /**
   * Where the valve gear's joints sit, for a linkage of other proportions than the kit's (the DHR B
   * class's small one): how far the crosshead's drop arm hangs below it (0.3 m by default), the radius
   * rod's pin over the valve spindle (0.14; negative below it), the die block over the link's trunnion
   * (0.17; negative below it).
   */
  linkage?: { armDrop: number; leverTop: number; die: number };
  /**
   * The return crank where it is not the kit's (0.45 of the crank, a quarter turn ahead of
   * it): its pin's radius about the axle, its lead over the crank pin (radians), and the
   * crank's half widths at the crank pin and at its own (the BBO 214's large one).
   */
  returnCrank?: { r: number; lead: number; half?: [number, number] };
  /** How far the union link's pin hangs below the crosshead's (0.3 m by default); under 0.1 it sits on the crosshead itself, without a drop arm. */
  unionDrop?: number;
  /**
   * A lever hanging from a fixed pivot (source x, height) ahead of the crosshead and worked by it
   * through a link: what shows outside of a valve gear inside the frames (the NS 3700's). `length`
   * is the lever's, `link` the link's, `z` their inner and outer planes. None by default.
   */
  swing?: { x: number; y: number; length: number; link: number; z: [number, number] };
  /** A suffix telling the engines of an articulated locomotive apart ("front", "rear"). */
  name?: string;
}

export interface RunningGearSpec {
  wheels: SteamWheel[];
  engines: SteamEngine[];
  /** The gear's own z planes, for an engine whose motion stands closer in than the kit's (the DHR B class). The kit's by default. */
  planes?: GearPlanes;
  /** The z of the cylinders' axes (right side; mirrored left). */
  cylinderZ: number;
  /** The wheel the cycle is one turn of: the main driver, or a tender's first axle. */
  reference: number;
  /** Paint of spokes, hubs and counterweights. */
  wheelMaterial: string;
  /** The coupling rods' material (C62 2's are painted red); the bright "rod" steel by default. */
  couplingMat?: string;
  /** The eccentric rods' material (the DR 52.80's are painted red like its other rods); the bright "rod" steel by default. */
  eccentricMat?: string;
  /** The main rods' material (D51 51's are painted red like its coupling rods); the bright "rod" steel by default. */
  mainMat?: string;
  /**
   * More parts riding on the crosshead (the Rocket's feed pump ram on its inclined
   * one, the CSD 556.0's tall crosshead under its two high guide bars), drawn into its moving part at rest on side s: `at(k, off, dz)` is the
   * model point k metres along the axis outward from the crosshead, `off` across
   * it in the x-y plane (positive upward) and `dz` outward from the rods' plane.
   */
  crossheadParts?: (m: MeshBuilder, s: number, at: (k: number, off?: number, dz?: number) => Vec3) => void;
  /**
   * Leaner wheels, for an engine with many big drivers (the Big Boy's sixteen): a
   * disc wheel's centre drawn as its two faces only (its rim lies hidden inside the
   * tyre), hubs and crank pin bosses with 8 sides. Off by default.
   */
  leanWheels?: boolean;
  /**
   * Openings drawn on the outer face of every coupled disc wheel: `n` dark lozenges
   * round the hub (a Boxpok centre read from afar), 2 triangles each. None by default.
   */
  discOpenings?: number;
  /** The cylinders' and valve chests' paint (the K4s's black); the paint drawStatic is given by default. */
  cylinderMat?: string;
  /** A round cap over every wheel's hub in this material (the SNCF 241 P's worn steel); none by default. */
  hubCap?: string;
  /** The hub cap's radius as a share of the hub's (the Renfe 242F's small red centres); 0.88 by default. */
  hubCapShare?: number;
  /**
   * For an engine whose budget has no room for faces nobody sees: spokes without
   * their backs and buried ends, tyres without their back faces, rods, pins and
   * bosses as their outer face and rim (the SNCF 241 P's fourteen spoked wheels).
   * Off by default.
   */
  outerFacesOnly?: boolean;
  /** With `outerFacesOnly`: the wheels' and coupling rods' flat backs after all, seen under the frames from across the track (the DR 52). Off by default. */
  wheelBacks?: boolean;
  /**
   * Leaves out faces nothing can see: the spokes' two ends, buried in the hub and
   * the tyre, and the backs of the rods and their pins, which lie against the
   * wheels (the BR 9F's 180 spokes and ten coupled wheels). The wheels keep their
   * own backs. Off by default.
   */
  noBuriedFaces?: boolean;
  /** The `cylinderDressing` draws the cylinders and valve chests itself; the kit draws only the slide bars and brackets. Off by default. */
  ownCylinders?: boolean;
  /** Coupled wheels without counterweights (the Rocket's wooden ones). Off by default. */
  noCounterweights?: boolean;
  /** Half the angle the main driver's counterweight fills, radians, where it is larger than the others' 0.95. */
  mainWeightSpan?: number;
  /** The counterweights as crescents in a paint of their own (the Renfe 141F's red ones): `hollow` is how far their inner edge bends in behind the chord. The wheels' paint and a straight chord by default. */
  counterweight?: { mat: string; hollow: number };
  /** The carrying wheels' tyres' material (the Dreyfuss Hudson's black truck wheels); the bright "tyre" by default. */
  carryingTyreMat?: string;
  /** The `cylinderDressing` draws the crosshead's guides and the bracket at their end itself (the K4s's guide over the crosshead, the CSD 556.0's two bars over the piston rod). Off by default. */
  ownGuides?: boolean;
  /** Deeper rods (the K4s's): half depths of the coupling rod and of the main rod at the crosshead and at the crank; 0.06 and 0.055, 0.08 by default. */
  rodHalf?: { coupling: number; main: [number, number] };
  /** The cylinder covers' material; the bright "steel" by default. */
  cylinderCoverMat?: string;
  /**
   * The paint of the coupled wheels' centres (hub, disc or spokes, counterweight,
   * crank boss), where it differs from the carrying wheels' (the Dreyfuss Hudson's
   * aluminium drivers behind black truck wheels); `wheelMaterial` by default.
   */
  driverMaterial?: string;
  /**
   * With `discOpenings`: each opening a round hole of this many sides at mid radius
   * (a Scullin disc's lightening holes) instead of a radial lozenge. Lozenges by default.
   */
  discOpeningSides?: number;
  /**
   * More parts drawn with each horizontal cylinder, in its scope and so on its
   * turning unit (a casing, a steam chest of another shape, the saddle reaching it):
   * on side s, the cylinder's axis at model height y and z (the side's sign
   * included), its model X from x0 to x1 (x0 < x1), radius r. None by default.
   */
  cylinderDressing?: (m: MeshBuilder, s: number, c: { x0: number; x1: number; y: number; z: number; r: number }) => void;
  /**
   * Draws a whole wheel on side s at rest itself, but its counterweight and crank pin (the Big Boy's sixteen
   * Boxpok drivers): its centre at model X and height ay, the crank angle `phi` of a coupled wheel, null of a
   * carrying one. A coupled wheel's boss round the crank pin is then its own too. The kit's wheels by default.
   */
  ownWheel?: (m: MeshBuilder, s: number, w: SteamWheel, X: number, ay: number, phi: number | null) => void;
  /** The `cylinderDressing` draws the slide bars, the motion and link brackets and the spindle's guide itself. Off by default. */
  ownSlideBars?: boolean;
  /**
   * Draws one piece of the motion itself, in its moving part at rest: the rods with
   * their ends, the expansion link, the combination lever or the crosshead's block
   * (its piston rod and drop arm stay the kit's). `at` lists its joints (model x, y;
   * the coupling rod's every crank pin, front to back; the expansion link's trunnion
   * then foot), z0..z1 its planes outward of the centre line on side s. The kit's
   * plain bars by default.
   */
  rodShape?: (m: MeshBuilder, s: number, name: RodName, at: ReadonlyArray<readonly [number, number]>, z0: number, z1: number) => void;
  /**
   * More moving pieces of each engine side than the kit knows (the CSD M 112.0's link motion):
   * on side s, the driving axle's model x and y and the crank angle at every sample of the
   * cycle, the first at rest. None by default.
   */
  moreMotion?: (s: number, axle: readonly [number, number], phis: readonly number[]) => ReadonlyArray<MotionPiece>;
  /** With `outerFacesOnly`: the tyres' treads in this material, where the tyre's face is painted (German engines' red wheels); the "tyre" paint by default. */
  treadMat?: string;
}

/** A moving piece of `moreMotion`: the joint it turns about (model x, y) and its angle at every sample, drawn as it stands at the first. */
export interface MotionPiece {
  name: string;
  at: ReadonlyArray<readonly [number, number]>;
  /** Radians, counter-clockwise seen from the right; left out for a piece that only slides. */
  turn?: readonly number[];
  draw: (m: MeshBuilder) => void;
}

/** The pieces of the motion a `rodShape` draws. */
export type RodName = "coupling-rod" | "main-rod" | "crosshead" | "eccentric-rod" | "expansion-link" | "radius-rod" | "combination-lever" | "union-link";

/**
 * One turning unit of the running gear: a group of wheelsets (indices into
 * `wheels`) and the engines that drive them (indices into `engines`), drawn as
 * a rail bogie (MeshCore.bogie) that the game turns on the track under the body
 * -- a carrying truck, a coupled group with its cylinders and motion, a tender
 * truck. steamLoco.ts (`turningUnits`) works them out; wheels in no unit ride
 * the body.
 */
export interface TurningUnit {
  wheels: number[];
  engines: number[];
}

type P2 = [number, number];

const add = (a: P2, b: P2): P2 => [a[0] + b[0], a[1] + b[1]];
const scale = (a: P2, k: number): P2 => [a[0] * k, a[1] * k];
const dist = (a: P2, b: P2): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
const polar = (r: number, a: number): P2 => [r * Math.cos(a), r * Math.sin(a)];

/**
 * A tyre's facets: twice the spokes, so a turn by one spoke pitch maps the
 * whole wheel onto itself (see turnsPerCycle); 24 or 18 for a disc wheel.
 */
export const tyreSides = (w: SteamWheel): number => w.sides ?? (w.spokes > 0 ? (w.box && !w.ovals ? 4 : 2) * w.spokes : w.d >= 1.2 ? 24 : 18);
/** The axle height of a wheel standing on a flat facet. */
export const axleHeight = (w: SteamWheel): number => (w.d / 2) * Math.cos(Math.PI / tyreSides(w));

/** Turns per cycle of a wheel of diameter d, rounded so its spokes (or facets) come back where they started. */
function turnsPerCycle(w: SteamWheel, ref: SteamWheel): number {
  if (w.d === ref.d) return 1;
  const k = w.spokes || tyreSides(w);
  return Math.round((k * ref.d) / w.d) / k;
}

/** Where every joint of one side of one engine is at crank angle phi (model coordinates). */
export interface EnginePose {
  crank: P2;
  crosshead: P2;
  returnCrank?: P2;
  linkFoot?: P2;
  die?: P2;
  spindle?: P2;
  leverTop?: P2;
  leverFoot?: P2;
  unionPin?: P2;
}

/** The fixed layout of one side of one engine, and its pose at any crank angle. */
class EngineSide {
  readonly axle: P2;
  readonly d: number; // +1: the cylinder is ahead of the driving axle
  readonly cyl: { near: number; far: number; y: number; r: number };
  readonly mainRod: number;
  readonly crossheadMid: number;
  readonly pistonRod: number;
  readonly gap: number;
  // valve gear
  readonly trunnion: P2 = [0, 0];
  readonly footR: number = 0.36;
  readonly dieR: number = 0.17;
  readonly eccentricR: number;
  readonly eccentricRod: number = 0;
  readonly valveY: number = 0;
  readonly leverTopA: number = 0.14;
  readonly leverFootB: number = 0;
  readonly radiusRod: number = 0;
  readonly unionLink: number = 0;
  /** The combination lever's model x with the valve at mid stroke. */
  readonly leverX: number = 0;
  readonly armDrop: number = 0.3;
  readonly eccentricLead: number = Math.PI / 2;
  private last: { psi: number; xs: number; lam: number } | null = null;
  /** An inclined cylinder: the unit axis from the driving axle out to the cylinder, its ends' distances along it. */
  readonly incline: { u: P2; near: number; far: number } | null = null;

  constructor(readonly e: SteamEngine, readonly sign: number, readonly phaseOffset: number, axle: P2, cylX0: number, cylX1: number, trunnionX?: number, valveX?: number) {
    this.axle = axle;
    this.gap = e.gap ?? 0.3;
    if (e.unionDrop !== undefined) this.armDrop = e.unionDrop;
    if (e.returnCrank) this.eccentricLead = e.returnCrank.lead;
    const mid = (cylX0 + cylX1) / 2;
    this.d = Math.sign(mid - axle[0]);
    const near = this.d > 0 ? Math.min(cylX0, cylX1) : Math.max(cylX0, cylX1);
    const far = this.d > 0 ? Math.max(cylX0, cylX1) : Math.min(cylX0, cylX1);
    this.cyl = { near, far, y: e.cylinder.y, r: e.cylinder.r };
    if (e.cylinder.incline !== undefined) {
      if (e.valveGear) throw new Error("an inclined cylinder has no valve gear");
      const a = e.cylinder.incline;
      const u: P2 = [this.d * Math.cos(a), Math.sin(a)];
      const t = (x: number) => Math.abs(x - axle[0]) / Math.cos(a);
      this.incline = { u, near: t(near), far: t(far) };
      this.mainRod = this.incline.near - this.gap - e.crank;
      this.crossheadMid = 0;
      this.pistonRod = Math.min(this.gap + 2 * e.crank + 0.08, this.gap + this.incline.far - this.incline.near - 0.05);
      this.eccentricR = 0;
      return;
    }
    this.crossheadMid = near - this.d * (this.gap + e.crank);
    this.mainRod = Math.hypot(this.crossheadMid - axle[0], e.cylinder.y - axle[1]);
    this.pistonRod = Math.min(this.gap + 2 * e.crank + 0.08, this.gap + Math.abs(far - near) - 0.05);
    this.eccentricR = e.returnCrank ? e.returnCrank.r : 0.45 * e.crank;
    if (e.linkage) {
      this.dieR = e.linkage.die;
      this.leverTopA = e.linkage.leverTop;
      this.armDrop = e.linkage.armDrop;
    }
    if (e.valveGear) {
      this.valveY = e.valve?.y ?? e.cylinder.y + e.cylinder.r + 0.17;
      if (e.trunnion?.foot !== undefined) this.footR = e.trunnion.foot;
      this.trunnion = e.trunnion && trunnionX !== undefined ? [trunnionX, e.trunnion.y] : [this.crossheadMid - this.d * (e.crank + 0.5), e.cylinder.y + 0.38];
      this.eccentricRod = dist([this.trunnion[0], this.trunnion[1] - this.footR], axle);
      this.leverFootB = this.valveY - (e.cylinder.y - this.armDrop);
      // the rods' lengths from mid gear: link upright, lever upright, crosshead mid-stroke
      const T = this.trunnion;
      const die: P2 = [T[0], T[1] + this.dieR];
      this.leverX = valveX ?? this.cyl.near - this.d * 0.12;
      const xs = this.leverX;
      this.radiusRod = dist([xs, this.valveY + this.leverTopA], die);
      this.unionLink = dist([xs, this.valveY - this.leverFootB], [this.crossheadMid, e.cylinder.y - this.armDrop]);
    }
  }

  /** The crank angle at cycle angle theta (the wheels turn clockwise seen from the right when running forward). */
  phi(theta: number): number {
    return this.restPhi() - theta;
  }

  restPhi(): number {
    // the left crank trails the right by a quarter turn
    return this.e.phase + this.phaseOffset + (this.sign < 0 ? Math.PI / 2 : 0);
  }

  /** The joints at crank angle phi. Call in order of phi: the valve gear's solution starts from the previous one. */
  solve(phi: number): EnginePose {
    const e = this.e;
    const crank = add(this.axle, polar(e.crank, phi));
    if (this.incline) {
      // the crosshead on the inclined axis, a main rod's length from the crank pin
      const { u } = this.incline;
      const w: P2 = [this.axle[0] - crank[0], this.axle[1] - crank[1]];
      const wu = w[0] * u[0] + w[1] * u[1];
      const k = -wu + Math.sqrt(wu * wu - (w[0] * w[0] + w[1] * w[1]) + this.mainRod ** 2);
      return { crank, crosshead: add(this.axle, scale(u, k)) };
    }
    const dy = e.cylinder.y - crank[1];
    const crosshead: P2 = [crank[0] + this.d * Math.sqrt(this.mainRod ** 2 - dy * dy), e.cylinder.y];
    if (!e.valveGear) return { crank, crosshead };
    const returnCrank = add(this.axle, polar(this.eccentricR, phi + this.d * this.eccentricLead));
    // the link foot: on the circle about the trunnion, an eccentric rod's length from the return crank
    const T = this.trunnion;
    const foot = circleIntersect(T, this.footR, returnCrank, this.eccentricRod, [T[0], T[1] - this.footR]);
    const f = scale(add(foot, scale(T, -1)), 1 / this.footR);
    const die = add(T, scale(f, -this.dieR));
    const unionPin: P2 = [crosshead[0], e.cylinder.y - this.armDrop];
    const lever = (xs: number, lam: number) => {
      const down: P2 = [Math.sin(lam), -Math.cos(lam)];
      const spindle: P2 = [xs, this.valveY];
      return { spindle, top: add(spindle, scale(down, -this.leverTopA)), foot: add(spindle, scale(down, this.leverFootB)) };
    };
    // two unknowns, the spindle's x and the lever's lean: Newton on the two rod lengths
    let { xs, lam } = this.last ?? { xs: this.leverX, lam: 0 };
    const g = (x: number, l: number): [number, number] => {
      const p = lever(x, l);
      return [dist(p.top, die) - this.radiusRod, dist(p.foot, unionPin) - this.unionLink];
    };
    for (let it = 0; it < 200; it++) {
      const [g1, g2] = g(xs, lam);
      if (Math.abs(g1) + Math.abs(g2) < 1e-10) break;
      const h = 1e-6;
      const [a1, a2] = g(xs + h, lam);
      const [b1, b2] = g(xs, lam + h);
      const j11 = (a1 - g1) / h, j21 = (a2 - g2) / h, j12 = (b1 - g1) / h, j22 = (b2 - g2) / h;
      const det = j11 * j22 - j12 * j21;
      if (Math.abs(det) < 1e-14) throw new Error("valve gear: singular linkage");
      const dx = (g1 * j22 - g2 * j12) / det;
      const dl = (j11 * g2 - j21 * g1) / det;
      const k = Math.min(1, 0.2 / Math.max(Math.abs(dx), Math.abs(dl)));
      xs -= dx * k;
      lam -= dl * k;
    }
    const [g1, g2] = g(xs, lam);
    if (Math.abs(g1) + Math.abs(g2) > 1e-6) throw new Error(`valve gear: the linkage does not close at phi ${phi.toFixed(3)} (${g1}, ${g2})`);
    this.last = { psi: 0, xs, lam };
    const l = lever(xs, lam);
    return { crank, crosshead, returnCrank, linkFoot: foot, die, spindle: l.spindle, leverTop: l.top, leverFoot: l.foot, unionPin };
  }
}

/** The intersection of two circles nearest to `near`. */
function circleIntersect(c0: P2, r0: number, c1: P2, r1: number, near: P2): P2 {
  const dd = dist(c0, c1);
  const a = (r0 * r0 - r1 * r1 + dd * dd) / (2 * dd);
  const h2 = r0 * r0 - a * a;
  if (h2 < -1e-9) throw new Error("valve gear: the eccentric rod cannot reach the link");
  const h = Math.sqrt(Math.max(0, h2));
  const u = scale(add(c1, scale(c0, -1)), 1 / dd);
  const m = add(c0, scale(u, a));
  const p1: P2 = [m[0] - u[1] * h, m[1] + u[0] * h];
  const p2: P2 = [m[0] + u[1] * h, m[1] - u[0] * h];
  return dist(p1, near) <= dist(p2, near) ? p1 : p2;
}

const quatZ = (a: number): number[] => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];

/**
 * A flat bar on side s from A to B (model x, y), half-widths wa and wb, in the
 * z range z0..z1 (positive, mirrored for s < 0), with round bosses at both ends.
 */
export function bar(m: MeshBuilder, mat: string, s: number, A: P2, B: P2, wa: number, wb: number, z0: number, z1: number, bosses = true, outer = false): void {
  const [za, zb] = side(s, z0, z1);
  const zo = s > 0 ? zb : za;
  const L = dist(A, B);
  const u: P2 = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
  const v: P2 = [-u[1], u[0]];
  const pts: P2[] = [add(A, scale(v, -wa)), add(B, scale(v, -wb)), add(B, scale(v, wb)), add(A, scale(v, wa))];
  if (outer) {
    // its outer face and its two long edges
    const P = (i: number, z: number): Vec3 => [pts[i]![0], pts[i]![1], s * z];
    m.facets(mat, [P(0, z1), P(1, z1), P(2, z1), P(0, z1), P(2, z1), P(3, z1)], [0, 0, s]);
    m.facets(mat, [P(0, z0), P(1, z0), P(1, z1), P(0, z0), P(1, z1), P(0, z1)], [-v[0], -v[1], 0]);
    m.facets(mat, [P(3, z0), P(2, z0), P(2, z1), P(3, z0), P(2, z1), P(3, z1)], [v[0], v[1], 0]);
    if (bosses) {
      stud(m, mat, s, A, wa * 1.25, z0 - 0.004, z1 + 0.004, 8);
      stud(m, mat, s, B, wb * 1.25, z0 - 0.004, z1 + 0.004, 8);
    }
    return;
  }
  m.slab(mat, pts.map(([x, y]): Vec3 => [x, y, zo]), [0, 0, -s * (z1 - z0)]);
  if (bosses) {
    for (const [p, w] of [[A, wa], [B, wb]] as const) {
      const ring = ngon(10, w * 1.25, 0, p[0], p[1]);
      m.sweep(mat, "z", ring, za - 0.004, ring, zb + 0.004);
    }
  }
}

/** A pin along z through (x, y), radius r, from z0 to z1 on side s. */
function pin(m: MeshBuilder, mat: string, s: number, p: P2, r: number, z0: number, z1: number, n = 8): void {
  const ring = ngon(n, r, 0, p[0], p[1]);
  const [a, b] = side(s, z0, z1);
  m.sweep(mat, "z", ring, a, ring, b);
}

/** A pin's rim and outer face alone (`outerFacesOnly`). */
function stud(m: MeshBuilder, mat: string, s: number, p: P2, r: number, z0: number, z1: number, n: number): void {
  const ring = ngon(n, r, Math.PI / n, p[0], p[1]);
  const face: Vec3[] = [];
  for (let k = 0; k < n; k++) {
    const [a, b] = [ring[k]!, ring[(k + 1) % n]!];
    m.facets(mat, [[a[0], a[1], s * z0], [b[0], b[1], s * z0], [b[0], b[1], s * z1], [a[0], a[1], s * z0], [b[0], b[1], s * z1], [a[0], a[1], s * z1]], [(a[0] + b[0]) / 2 - p[0], (a[1] + b[1]) / 2 - p[1], 0]);
    if (k > 0 && k < n - 1) face.push([ring[0]![0], ring[0]![1], s * z1], [a[0], a[1], s * z1], [b[0], b[1], s * z1]);
  }
  m.facets(mat, face, [0, 0, s]);
}

/** The running gear of one vehicle, laid out from its spec in model coordinates. */
export class RunningGear {
  readonly sides: Array<{ engine: SteamEngine; index: number; s: number; side: EngineSide }> = [];
  readonly duration: number;
  /** The planes this gear is drawn in: the kit's, or the spec's own. */
  private readonly Z: GearPlanes;
  readonly times: number[];
  private readonly tracks: AnimationTrack[] = [];
  /** Per turning unit, the bogie node `drawUnit` drew it into and the moving parts it drew there. */
  private readonly unitBogies: Array<{ node: string; parts: Set<string> } | null>;

  constructor(readonly spec: RunningGearSpec, readonly X: (x: number) => number, readonly units: readonly TurningUnit[] = []) {
    this.unitBogies = units.map(() => null);
    this.Z = spec.planes ?? Z;
    units.forEach((u, k) => {
      for (const e of u.engines) for (const i of spec.engines[e]!.coupled) if (!u.wheels.includes(i)) throw new Error(`turning unit ${k}: engine ${e}'s wheel ${i} is not in it`);
    });
    const ref = spec.wheels[spec.reference]!;
    this.duration = (Math.PI * ref.d) / RUNNING_SPEED;
    this.times = Array.from({ length: N_SAMPLES + 1 }, (_, k) => Math.round(((k * this.duration) / N_SAMPLES) * 1e6) / 1e6);
    spec.engines.forEach((engine, index) => {
      const w = spec.wheels[engine.main]!;
      const axle: P2 = [X(w.x), axleHeight(w)];
      for (const s of [1, -1]) {
        this.sides.push({ engine, index, s, side: new EngineSide(engine, s, 0, axle, X(engine.cylinder.x0), X(engine.cylinder.x1), engine.trunnion && X(engine.trunnion.x), engine.valve && X(engine.valve.x)) });
      }
    });
  }

  /**
   * Every engine side's joints at each sample, solved afresh (for tests): the
   * crank pin, crosshead and valve gear, with the rod lengths they must keep.
   */
  solvedPoses(): Array<{ suffix: string; axle: [number, number]; crank: number; poses: EnginePose[]; lengths: { mainRod: number; eccentricRod: number; radiusRod: number; unionLink: number } }> {
    const thetas = this.times.map((_, k) => (2 * Math.PI * k) / N_SAMPLES);
    return this.spec.engines.flatMap((engine, index) => [1, -1].map((s) => {
      const w = this.spec.wheels[engine.main]!;
      const es = new EngineSide(engine, s, 0, [this.X(w.x), axleHeight(w)], this.X(engine.cylinder.x0), this.X(engine.cylinder.x1), engine.trunnion && this.X(engine.trunnion.x), engine.valve && this.X(engine.valve.x));
      void index;
      return {
        suffix: this.suffix(engine, s),
        axle: es.axle,
        crank: engine.crank,
        poses: thetas.map((t) => es.solve(es.phi(t))),
        lengths: { mainRod: es.mainRod, eccentricRod: es.eccentricRod, radiusRod: es.radiusRod, unionLink: es.unionLink },
      };
    }));
  }

  /** "right", "left", plus the engine's name for an articulated locomotive. */
  private suffix(engine: SteamEngine, s: number): string {
    return `${s > 0 ? "right" : "left"}${engine.name ? `-${engine.name}` : ""}`;
  }

  /** The turning unit engine `index` rides, or -1 for the body. */
  unitOfEngine(index: number): number {
    return this.units.findIndex((u) => u.engines.includes(index));
  }

  /** The turning unit wheel `i` rides, or -1 for the body. */
  unitOfWheel(i: number): number {
    return this.units.findIndex((u) => u.wheels.includes(i));
  }

  /** The engine side whose crank a coupled wheel carries. */
  private engineOf(wheel: number): SteamEngine | null {
    return this.spec.engines.find((e) => e.coupled.includes(wheel)) ?? null;
  }

  /**
   * The static gear, drawn inside the body part: cylinders with covers and valve
   * chests, slide bars, the expansion link brackets, and the axle boxes of the
   * carrying wheels -- of turning unit `unit` (drawn inside its bogie), or with
   * -1 of everything on the body.
   */
  drawStatic(m: MeshBuilder, bodyPaint: string, unit = -1): void {
    const z = this.spec.cylinderZ;
    const paint = this.spec.cylinderMat ?? bodyPaint;
    for (const { engine, index, s, side: es } of this.sides) {
      if (this.unitOfEngine(index) !== unit) continue;
      m.scope(`cylinder ${this.suffix(engine, s)}`, () => {
        if (es.incline) return this.inclinedCylinder(m, paint, es, s);
        const { near, far, y, r } = es.cyl;
        const [x0, x1] = [Math.min(near, far), Math.max(near, far)];
        const zc = s * z;
        const own = this.spec.ownCylinders === true;
        if (!own) m.sweep(paint, "x", ngon(16, r, Math.PI / 16, zc, y), x0 + 0.06, ngon(16, r, Math.PI / 16, zc, y), x1 - 0.06);
        for (const xc of own ? [] : [x0 + 0.03, x1 - 0.03]) {
          const cover = ngon(16, r + 0.035, Math.PI / 16, zc, y);
          m.sweep(this.spec.cylinderCoverMat ?? "steel", "x", cover, xc - 0.03, cover, xc + 0.03);
        }
        // the piston valve's chest on top, reaching back to the spindle's gland
        const vy = engine.valve ? engine.valve.y : y + r + 0.17 - 0.02;
        const chest = ngon(12, 0.17, Math.PI / 12, zc, vy);
        if (!own) m.sweep(paint, "x", chest, x0 + 0.08, chest, x1 - 0.08);
        if (!own) block(m, paint, x0 + 0.2, x1 - 0.2, y + r - 0.12, vy - 0.1, zc - 0.16, zc + 0.16);
        // the slide bars over and under the crosshead's travel
        if (this.spec.ownSlideBars) return void this.spec.cylinderDressing?.(m, s, { x0, x1, y, z: zc, r });
        const xa = es.d > 0 ? near : near;
        const xb = near - es.d * (es.gap + 2 * engine.crank + 0.22);
        const [b0, b1] = [Math.min(xa, xb), Math.max(xa, xb)];
        for (const dy of this.spec.ownGuides ? [] : [0.115, -0.115]) block(m, "rod", b0, b1, y + dy - 0.025, y + dy + 0.025, ...side(s, this.Z.crosshead0 + 0.03, z + 0.06));
        // the motion bracket closing the bars' far end
        const xm = xb - es.d * 0.04;
        if (!this.spec.ownGuides) block(m, "black", Math.min(xm, xb), Math.max(xm, xb), y - 0.2, y + 0.6, ...side(s, 0.62, z + 0.07));
        if (engine.valveGear) {
          const [tx, ty] = es.trunnion;
          // the link's trunnion bracket hangs from the motion bracket
          if (engine.trunnion) {
            // a link set back over a driver: a hanger from the running board, clear of the wheel's face
            block(m, "black", tx - 0.06, tx + 0.06, ty - 0.07, ty + 0.2, ...side(s, 1.02, this.Z.link0 - 0.004));
          } else {
            block(m, "black", tx - 0.06, tx + 0.06, ty - 0.07, ty + 0.07, ...side(s, 0.62, this.Z.link0 - 0.004));
            block(m, "black", Math.min(tx, xm) , Math.max(tx, xm), ty + 0.07, ty + 0.15, ...side(s, 0.62, this.Z.link0 - 0.004));
          }
          // the valve spindle's guide behind the chest
          const gx = near - es.d * 0.05;
          block(m, "steel", Math.min(gx, near), Math.max(gx, near) + 0.001, es.valveY - 0.06, es.valveY + 0.06, ...side(s, z - 0.06, z + 0.06));
        }
        this.spec.cylinderDressing?.(m, s, { x0, x1, y, z: zc, r });
      });
    }
    this.spec.wheels.forEach((w, i) => {
      if (!w.outsideBoxes || this.unitOfWheel(i) !== unit) return;
      const X = this.X(w.x);
      const ay = axleHeight(w);
      m.scope(`axle boxes ${i + 1}`, () => {
        for (const s of [-1, 1]) {
          block(m, "black", X - 0.17, X + 0.17, ay - 0.14, ay + 0.16, ...side(s, 0.9, 1.06));
          // a leaf spring above the box
          block(m, "steel", X - 0.45, X + 0.45, ay + 0.2, ay + 0.3, ...side(s, 0.93, 1.03));
          block(m, "black", X - 0.05, X + 0.05, ay + 0.16, ay + 0.34, ...side(s, 0.92, 1.04));
        }
      });
    });
  }

  /** An inclined cylinder with its covers and the slide bars along its axis, toward the driving axle. */
  private inclinedCylinder(m: MeshBuilder, paint: string, es: EngineSide, s: number): void {
    const { u, near, far } = es.incline!;
    const z = s * this.spec.cylinderZ;
    const r = es.cyl.r;
    const v: P2 = [-u[1], u[0]];
    const at = (k: number, off = 0, dz = 0): Vec3 => [es.axle[0] + u[0] * k + v[0] * off, es.axle[1] + u[1] * k + v[1] * off, z + s * dz];
    m.rod(paint, at(near + 0.05), at(far - 0.05), r, 16);
    for (const [a, b] of [[near, near + 0.06], [far - 0.06, far]] as const) m.rod("steel", at(a), at(b), r + 0.035, 16);
    // the guides, outside the main rod's plane, reach the crosshead's lowest point
    const low = es.mainRod - es.e.crank - 0.15;
    for (const off of [0.11, -0.11]) m.rod("rod", at(near + 0.03, off, 0.06), at(low, off, 0.06), 0.022, 6);
  }

  /**
   * Turning unit `unit`'s moving gear, drawn inside the bogie being drawn as
   * moving child parts of it (MeshCore.spin): its wheelsets, then its engines'
   * rods and valve gear. Call inside `m.bogie`, before `drawParts`, which
   * animates them with the rest.
   */
  drawUnit(m: MeshBuilder, unit: number): void {
    const node = m.currentPartName();
    if (!this.units[unit] || !node) throw new Error(`drawUnit(): no turning unit ${unit}, or not inside a bogie`);
    this.unitBogies[unit] = { node, parts: new Set() };
    this.drawMoving(m, unit);
  }

  /**
   * The moving gear on the body as parts, then the animation clip: a wheelset
   * part per axle (wheels, axle, crank pins, counterweights, return cranks), then
   * per engine side the coupling rod, crosshead, main rod and valve gear. Call
   * after the body part and every unit's bogie. A turning unit's parts, drawn by
   * `drawUnit`, are children of its bogie: their translations are taken relative
   * to the bogie's pivot.
   */
  drawParts(m: MeshBuilder): void {
    this.drawMoving(m, -1);
    this.units.forEach((u, k) => {
      const sb = this.unitBogies[k];
      if (!sb) throw new Error(`drawParts(): turning unit ${k} was not drawn (drawUnit)`);
      // the bogie's pivot as MeshCore.bogie sets it: its axles' mean, to the millimetre
      const axles = u.wheels.map((i) => this.spec.wheels[i]!);
      const mean = (f: (w: SteamWheel) => number) => Math.round((axles.reduce((t, w) => t + f(w), 0) / axles.length) * 1000) / 1000;
      const pivot = [mean((w) => this.X(w.x)), mean(axleHeight), 0];
      for (const t of this.tracks) {
        if (t.path !== "translation" || !sb.parts.has(t.node)) continue;
        t.values = t.values.map((v, j) => v - pivot[j % 3]!);
      }
    });
    m.animate({ name: RUNNING_CLIP, times: this.times, tracks: this.tracks, drive: { drive: "distance", speed: RUNNING_SPEED } });
  }

  /** The moving parts of turning unit `unit` (-1: the body's), their tracks into `tracks`. */
  private drawMoving(m: MeshBuilder, unit: number): void {
    const spec = this.spec;
    const ref = spec.wheels[spec.reference]!;
    const tracks = this.tracks;
    const outer = spec.outerFacesOnly === true;
    const flat = outer || spec.noBuriedFaces === true;
    const thetas = this.times.map((_, k) => (2 * Math.PI * k) / N_SAMPLES);
    // a top-level part, or a moving child of the unit's bogie
    const part = (name: string, pivot: Vec3, draw: () => void): void => {
      if (unit < 0) return void m.part(name, pivot, draw);
      this.unitBogies[unit]!.parts.add(name);
      m.spin(name, pivot, draw);
    };

    spec.wheels.forEach((w, i) => {
      if (this.unitOfWheel(i) !== unit) return;
      const name = `wheelset-${i + 1}`;
      const X = this.X(w.x);
      const ay = axleHeight(w);
      const engine = this.engineOf(i);
      part(name, [X, ay, 0], () => {
        m.axleAt(X, ay);
        m.scope("axle", () => {
          const axle = ngon(outer ? 6 : 8, 0.085, 0, X, ay);
          m.sweep("steel", "z", axle, -this.Z.tyre0 - 0.004, axle, this.Z.tyre0 + 0.004, !outer);
        });
        for (const s of [1, -1]) {
          m.scope(s > 0 ? "right wheel" : "left wheel", () => {
            const es = engine ? this.sides.find((x) => x.engine === engine && x.s === s)!.side : null;
            this.wheel(m, s, X, ay, w, es ? es.restPhi() : null, es && engine?.main === i ? es : null);
          });
        }
      });
      const turns = turnsPerCycle(w, ref);
      tracks.push({ node: name, path: "rotation", values: thetas.flatMap((t) => quatZ(-t * turns)) });
    });

    for (const { engine, index, s, side: es } of this.sides) {
      if (this.unitOfEngine(index) !== unit) continue;
      const sfx = this.suffix(engine, s);
      const poses = thetas.map((t) => es.solve(es.phi(t)));
      const rest = poses[0]!;
      // a rigid link: drawn at rest between joints a and b, turned with them
      const link = (name: string, a: (p: EnginePose) => P2, b: (p: EnginePose) => P2, draw: () => void, turn = true) => {
        const a0 = a(rest);
        part(`${name}-${sfx}`, [a0[0], a0[1], 0], draw);
        tracks.push({ node: `${name}-${sfx}`, path: "translation", values: poses.flatMap((p) => [...a(p), 0]) });
        if (turn) {
          const ang0 = Math.atan2(b(rest)[1] - a0[1], b(rest)[0] - a0[0]);
          let prev = 0;
          tracks.push({
            node: `${name}-${sfx}`, path: "rotation",
            values: poses.flatMap((p) => {
              const q = a(p);
              const r = b(p);
              let ang = Math.atan2(r[1] - q[1], r[0] - q[0]) - ang0;
              while (ang - prev > Math.PI) ang -= 2 * Math.PI;
              while (ang - prev < -Math.PI) ang += 2 * Math.PI;
              prev = ang;
              return quatZ(ang);
            }),
          });
        }
      };

      if (engine.coupled.length > 1) {
        const xs = engine.coupled.map((i) => this.X(spec.wheels[i]!.x));
        const crankAt = (x: number, p: EnginePose): P2 => [p.crank[0] + (x - es.axle[0]), p.crank[1]];
        const front = Math.max(...xs);
        const back = Math.min(...xs);
        link("coupling-rod", (p) => crankAt(back, p), (p) => crankAt(front, p), () => {
          const a = crankAt(back, rest);
          const b = crankAt(front, rest);
          if (spec.rodShape) return spec.rodShape(m, s, "coupling-rod", [...xs].sort((p, q) => q - p).map((x) => crankAt(x, rest)), this.Z.coupling0, this.Z.coupling1);
          const mat = spec.couplingMat ?? "rod";
          const half = spec.rodHalf?.coupling ?? 0.06;
          bar(m, mat, s, a, b, half, half, this.Z.coupling0, this.Z.coupling1, false, flat);
          if (outer && spec.wheelBacks) {
            const z = s * this.Z.coupling0;
            m.facets(mat, [[a[0], a[1] - half, z], [b[0], b[1] - half, z], [b[0], b[1] + half, z], [a[0], a[1] - half, z], [b[0], b[1] + half, z], [a[0], a[1] + half, z]], [0, 0, -s]);
          }
          for (const x of xs) {
            if (flat) {
              stud(m, mat, s, crankAt(x, rest), 0.1, this.Z.coupling0, this.Z.coupling1 + 0.004, 10);
              continue;
            }
            pin(m, mat, s, crankAt(x, rest), Math.max(0.1, half * 1.5), this.Z.coupling0 - 0.004, this.Z.coupling1 + 0.004, 12);
          }
        }, false);
      }
      link("crosshead", (p) => p.crosshead, (p) => p.crosshead, () => {
        const [cx, cy] = rest.crosshead;
        const inc = es.incline;
        if (inc) {
          // the crosshead block and the piston rod along the inclined axis
          const z = s * spec.cylinderZ;
          const at = (k: number): Vec3 => [cx + inc.u[0] * k, cy + inc.u[1] * k, z];
          m.rod("steel", at(-0.15), at(0.15), 0.075, 4);
          m.rod("rod", at(0.15), at(es.pistonRod), 0.035, 8, false);
          const v: P2 = [-inc.u[1] * es.d, inc.u[0] * es.d];
          spec.crossheadParts?.(m, s, (k, off = 0, dz = 0) => [cx + inc.u[0] * k + v[0] * off, cy + inc.u[1] * k + v[1] * off, z + s * dz]);
          return;
        }
        const z = spec.cylinderZ;
        if (spec.rodShape) spec.rodShape(m, s, "crosshead", [[cx, cy]], this.Z.crosshead0, z + 0.035);
        else block(m, "steel", cx - 0.17, cx + 0.17, cy - 0.085, cy + 0.085, ...side(s, this.Z.crosshead0, z + 0.035));
        // the piston rod into the cylinder
        const rod = ngon(8, 0.045, 0, s * z, cy);
        const x2 = cx + es.d * es.pistonRod;
        m.sweep("rod", "x", rod, Math.min(cx, x2), rod, Math.max(cx, x2));
        spec.crossheadParts?.(m, s, (k, off = 0, dz = 0) => [cx + es.d * k, cy + off, s * (z + dz)]);
        if (engine.valveGear) {
          // the drop arm for the union link
          const [ux, uy] = rest.unionPin!;
          if (es.armDrop >= 0.1) block(m, "steel", ux - 0.04, ux + 0.04, uy - 0.03, cy - 0.085, ...side(s, this.Z.union0 - 0.04, this.Z.union0 - 0.002));
          pin(m, "steel", s, [ux, uy], 0.035, this.Z.union0 - 0.04, this.Z.union1 + 0.006);
        }
      }, false);
      const w = engine.swing;
      if (w) {
        const pivot: P2 = [this.X(w.x), w.y];
        const foot = (p: EnginePose): P2 => circleIntersect(pivot, w.length, p.crosshead, w.link, [p.crosshead[0] + es.d * w.link, p.crosshead[1]]);
        link("swing-lever", () => pivot, foot, () => bar(m, "rod", s, pivot, foot(rest), 0.026, 0.026, w.z[0], w.z[1], true, flat));
        link("swing-link", (p) => p.crosshead, foot, () => bar(m, "rod", s, rest.crosshead, foot(rest), 0.03, 0.03, w.z[1] + 0.006, w.z[1] + 0.03, true, flat));
      }
      link("main-rod", (p) => p.crosshead, (p) => p.crank, () => {
        if (spec.rodShape) return spec.rodShape(m, s, "main-rod", [rest.crosshead, rest.crank], this.Z.main0, this.Z.main1);
        bar(m, spec.mainMat ?? "rod", s, rest.crosshead, rest.crank, spec.rodHalf?.main[0] ?? 0.055, spec.rodHalf?.main[1] ?? 0.08, this.Z.main0, this.Z.main1, true, flat);
      });
      if (engine.valveGear) {
        link("eccentric-rod", (p) => p.returnCrank!, (p) => p.linkFoot!, () => {
          if (spec.rodShape) return spec.rodShape(m, s, "eccentric-rod", [rest.returnCrank!, rest.linkFoot!], this.Z.eccentric0, this.Z.eccentric1);
          bar(m, spec.eccentricMat ?? "rod", s, rest.returnCrank!, rest.linkFoot!, 0.035, 0.03, this.Z.eccentric0, this.Z.eccentric1, true, flat);
        });
        link("expansion-link", () => es.trunnion, (p) => p.linkFoot!, () => {
          const T = es.trunnion;
          if (spec.rodShape) return spec.rodShape(m, s, "expansion-link", [T, rest.linkFoot!], this.Z.link0, this.Z.link1);
          // the curved link, slotted for the die block, from just above the die to the foot
          const pts: P2[] = [];
          const top = engine.trunnion?.foot === undefined ? -1.2 : -(es.dieR + 0.08) / es.footR;
          for (const k of [top, top / 2, 0, 0.6, 1.0]) pts.push([T[0] + k * 0.02 * es.d, T[1] - k * es.footR]);
          for (let i = 0; i + 1 < pts.length; i++) bar(m, "rod", s, pts[i]!, pts[i + 1]!, 0.05, 0.05, this.Z.link0, this.Z.link1, false, flat);
          pin(m, "steel", s, T, 0.055, this.Z.link0 - 0.004, this.Z.link1 + 0.004, 10);
        });
        link("radius-rod", (p) => p.die!, (p) => p.leverTop!, () => {
          if (spec.rodShape) return spec.rodShape(m, s, "radius-rod", [rest.die!, rest.leverTop!], this.Z.radius0, this.Z.radius1);
          bar(m, "rod", s, rest.die!, rest.leverTop!, 0.035, 0.03, this.Z.radius0, this.Z.radius1, true, flat);
        });
        link("combination-lever", (p) => p.leverTop!, (p) => p.leverFoot!, () => {
          if (spec.rodShape) return spec.rodShape(m, s, "combination-lever", [rest.leverTop!, rest.leverFoot!], this.Z.lever0, this.Z.lever1);
          bar(m, "rod", s, rest.leverTop!, rest.leverFoot!, 0.035, 0.035, this.Z.lever0, this.Z.lever1, true, flat);
        });
        link("union-link", (p) => p.unionPin!, (p) => p.leverFoot!, () => {
          if (spec.rodShape) return spec.rodShape(m, s, "union-link", [rest.unionPin!, rest.leverFoot!], this.Z.union0, this.Z.union1);
          bar(m, "rod", s, rest.unionPin!, rest.leverFoot!, 0.03, 0.03, this.Z.union0, this.Z.union1, true, flat);
        });
        link("valve-spindle", (p) => p.spindle!, (p) => p.spindle!, () => {
          const [sx, sy] = rest.spindle!;
          const z = spec.cylinderZ;
          // the spindle crosshead pinned to the lever, the spindle into the chest
          block(m, "steel", sx - 0.06, sx + 0.06, sy - 0.05, sy + 0.05, ...side(s, z - 0.05, this.Z.lever0 - 0.003));
          const rod = ngon(8, 0.03, 0, s * z, sy);
          const x2 = sx + es.d * (engine.valve ? Math.abs(es.cyl.near - es.leverX) + 0.15 : 0.3);
          m.sweep("rod", "x", rod, Math.min(sx, x2), rod, Math.max(sx, x2));
        }, false);
      }
      if (spec.moreMotion) {
        for (const p of spec.moreMotion(s, es.axle, thetas.map((t) => es.phi(t)))) {
          const node = `${p.name}-${sfx}`;
          part(node, [p.at[0]![0], p.at[0]![1], 0], () => p.draw(m));
          tracks.push({ node, path: "translation", values: p.at.flatMap((q) => [q[0], q[1], 0]) });
          const turn = p.turn;
          if (turn) tracks.push({ node, path: "rotation", values: turn.flatMap((a) => quatZ(a - turn[0]!)) });
        }
      }
    }
  }

  /** The kit's own wheel: tyre, hub, spokes or disc, and a coupled disc wheel's openings. */
  private kitWheel(m: MeshBuilder, s: number, X: number, ay: number, w: SteamWheel, phi: number | null): void {
    const R = w.d / 2;
    const n = tyreSides(w);
    const ri = R - Math.max(0.065, R * 0.085);
    const mat = w.mat ?? (phi !== null && this.spec.driverMaterial ? this.spec.driverMaterial : this.spec.wheelMaterial);
    const outer = this.spec.outerFacesOnly === true;
    m.scope("tyre", () => {
      const tread = this.spec.treadMat ?? "tyre";
      if (!outer) return m.tube(phi === null ? this.spec.carryingTyreMat ?? "tyre" : "tyre", "z", X, ay, R, ri, ...side(s, this.Z.tyre0, this.Z.tyre1), n, -Math.PI / 2 + Math.PI / n);
      const [a, b] = [ngon(n, R, -Math.PI / 2 + Math.PI / n, X, ay), ngon(n, ri, -Math.PI / 2 + Math.PI / n, X, ay)];
      const [z0, z1] = [s * this.Z.tyre0, s * this.Z.tyre1];
      for (let k = 0; k < n; k++) {
        const [p, q, u, v] = [a[k]!, a[(k + 1) % n]!, b[(k + 1) % n]!, b[k]!];
        const [dx, dy] = [(p[0] + q[0]) / 2 - X, (p[1] + q[1]) / 2 - ay];
        m.facets(tread, [[p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z0], [q[0], q[1], z1], [p[0], p[1], z1]], [dx, dy, 0]);
        m.facets("tyre", [[v[0], v[1], z0], [u[0], u[1], z0], [u[0], u[1], z1], [v[0], v[1], z0], [u[0], u[1], z1], [v[0], v[1], z1]], [-dx, -dy, 0]);
        m.facets("tyre", [[p[0], p[1], z1], [q[0], q[1], z1], [u[0], u[1], z1], [p[0], p[1], z1], [u[0], u[1], z1], [v[0], v[1], z1]], [0, 0, s]);
        if (this.spec.wheelBacks) m.facets("tyre", [[p[0], p[1], z0], [q[0], q[1], z0], [u[0], u[1], z0], [p[0], p[1], z0], [u[0], u[1], z0], [v[0], v[1], z0]], [0, 0, -s]);
      }
    });
    const hubR = Math.max(0.13, R * 0.2);
    const lean = this.spec.leanWheels === true;
    m.scope("hub", () => outer ? stud(m, mat, s, [X, ay], hubR, this.Z.tyre0 + 0.01, this.Z.hub1, 10) : pin(m, mat, s, [X, ay], hubR, this.Z.tyre0 + 0.01, this.Z.hub1, lean ? 8 : w.spokes >= 8 ? w.spokes : 12));
    const cap = this.spec.hubCap;
    if (cap) m.scope("hub cap", () => {
      const ring = ngon(10, hubR * (this.spec.hubCapShare ?? 0.88), Math.PI / 10, X, ay);
      const face: Vec3[] = [];
      for (let k = 1; k < 9; k++) for (const p of [ring[0]!, ring[k]!, ring[k + 1]!]) face.push([p[0], p[1], s * (this.Z.hub1 + 0.006)]);
      m.facets(cap, face, [0, 0, s]);
    });
    const zo = s * this.Z.spoke1;
    if (w.spokes > 0 && w.box && w.ovals) {
      const o = w.ovals;
      m.scope("pierced disc", () => {
        const half = Math.PI / w.spokes;
        const rim = [hubR - 0.02, (R * (o.r0 + o.r1)) / 2, ri + 0.015];
        const [rm, h, b] = [rim[1]!, (R * (o.r1 - o.r0)) / 2, rim[1]! * Math.sin(half) * o.width];
        // a sector's eight corners and middles, and the opening's eight points toward them
        const way: P2[] = [[-1, -1], [-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1]];
        const face: Vec3[] = [];
        for (let k = 0; k < w.spokes; k++) {
          const a = ((k + 0.5) / w.spokes) * Math.PI * 2;
          const [c, d] = [Math.cos(a), Math.sin(a)];
          const outerAt = way.map(([u, v]): P2 => add([X, ay], polar(rim[u + 1]!, a + v * half)));
          const hole = way.map(([u, v]): P2 => {
            const l = Math.hypot(u, v);
            const [r, q] = [rm + (h * u) / l, (b * v) / l];
            return [X + r * c - q * d, ay + r * d + q * c];
          });
          for (let i = 0; i < 8; i++) {
            const j = (i + 1) % 8;
            const [p, q, u, v] = [outerAt[i]!, outerAt[j]!, hole[j]!, hole[i]!];
            face.push([p[0], p[1], zo], [q[0], q[1], zo], [u[0], u[1], zo], [p[0], p[1], zo], [u[0], u[1], zo], [v[0], v[1], zo]);
          }
        }
        m.facets(mat, face, [0, 0, s]);
        // the dark behind the openings, and the wheel's flat back
        // (a tyre with its own back keeps the disc's inside it, a step deeper)
        for (const [z, dir, dark, r] of [[Z.spoke0, 1, "coal", ri + 0.01], [outer ? Z.tyre0 : Z.tyre0 + 0.012, -1, mat, outer ? R : ri + 0.015]] as const) {
          const back = ngon(n, r, -Math.PI / 2 + Math.PI / n, X, ay);
          const pts: Vec3[] = [];
          for (let k = 1; k + 1 < n; k++) for (const p of [back[0]!, back[k]!, back[k + 1]!]) pts.push([p[0], p[1], s * z]);
          m.facets(dark, pts, [0, 0, s * dir]);
        }
      });
    } else if (w.spokes > 0 && w.box) {
      m.scope("spokes", () => {
        // each spoke a pair of trapezoids meeting at mid radius: broad at the hub and
        // the rim, waisted between, so the openings are ovals across the middle
        const c: P2 = [X, ay];
        const r0 = hubR - 0.02;
        const r1 = ri + 0.015;
        const rm = (r0 + r1) / 2;
        const half = Math.sin(Math.PI / w.spokes);
        for (let k = 0; k < w.spokes; k++) {
          const a = ((k + 0.5) / w.spokes) * Math.PI * 2;
          const u: P2 = polar(1, a);
          const v: P2 = [-u[1], u[0]];
          const at = (r: number, h: number): P2 => add(c, add(scale(u, r), scale(v, h)));
          for (const [ra, wa, rb, wb] of [[r0, r0 * half * 0.92, rm, rm * half * 0.3], [rm, rm * half * 0.3, r1, r1 * half * 0.92]] as const) {
            const pts: P2[] = [at(ra, -wa), at(rb, -wb), at(rb, wb), at(ra, wa)];
            m.slab(mat, pts.map(([x, y]): Vec3 => [x, y, zo]), [0, 0, -s * (this.Z.spoke1 - this.Z.spoke0)]);
          }
        }
      });
    } else if (w.spokes > 0) {
      m.scope("spokes", () => {
        for (let k = 0; k < w.spokes; k++) {
          const a = ((k + 0.5) / w.spokes) * Math.PI * 2;
          const u: P2 = polar(1, a);
          const v: P2 = [-u[1], u[0]];
          const c: P2 = [X, ay];
          const w0 = Math.min(0.055, R * 0.075);
          const w1 = w0 * 0.7;
          const r0 = hubR - 0.02;
          const r1 = ri + 0.015;
          const pts: P2[] = [add(c, add(scale(u, r0), scale(v, -w0))), add(c, add(scale(u, r1), scale(v, -w1))), add(c, add(scale(u, r1), scale(v, w1))), add(c, add(scale(u, r0), scale(v, w0)))];
          if (!outer && !this.spec.noBuriedFaces) {
            m.slab(mat, pts.map(([x, y]): Vec3 => [x, y, zo]), [0, 0, -s * (this.Z.spoke1 - this.Z.spoke0)]);
            continue;
          }
          const P = (i: number, z: number): Vec3 => [pts[i]![0], pts[i]![1], s * z];
          m.facets(mat, [P(0, this.Z.spoke1), P(1, this.Z.spoke1), P(2, this.Z.spoke1), P(0, this.Z.spoke1), P(2, this.Z.spoke1), P(3, this.Z.spoke1)], [0, 0, s]);
          if (this.spec.wheelBacks) m.facets(mat, [P(0, this.Z.spoke0), P(1, this.Z.spoke0), P(2, this.Z.spoke0), P(0, this.Z.spoke0), P(2, this.Z.spoke0), P(3, this.Z.spoke0)], [0, 0, -s]);
          m.facets(mat, [P(0, this.Z.spoke0), P(1, this.Z.spoke0), P(1, this.Z.spoke1), P(0, this.Z.spoke0), P(1, this.Z.spoke1), P(0, this.Z.spoke1)], [-v[0], -v[1], 0]);
          m.facets(mat, [P(3, this.Z.spoke0), P(2, this.Z.spoke0), P(2, this.Z.spoke1), P(3, this.Z.spoke0), P(2, this.Z.spoke1), P(3, this.Z.spoke1)], [v[0], v[1], 0]);
          if (!outer) m.facets(mat, [P(0, this.Z.spoke0), P(1, this.Z.spoke0), P(2, this.Z.spoke0), P(0, this.Z.spoke0), P(2, this.Z.spoke0), P(3, this.Z.spoke0)], [0, 0, -s]);
        }
      });
    } else {
      m.scope("disc", () => {
        const disc = ngon(n, ri + 0.01, -Math.PI / 2 + Math.PI / n, X, ay);
        const [a, b] = side(s, this.Z.spoke0 + 0.02, this.Z.spoke1 - 0.02);
        if (!lean) m.sweep(mat, "z", disc, a, disc, b);
        else {
          // the two faces; the rim between them is inside the tyre
          for (const [z, dir] of [[a, -1], [b, 1]] as const) {
            const pts: Vec3[] = [];
            for (let k = 1; k + 1 < disc.length; k++) pts.push([disc[0]![0], disc[0]![1], z], [disc[k]![0], disc[k]![1], z], [disc[k + 1]![0], disc[k + 1]![1], z]);
            m.facets(mat, pts, [0, 0, dir]);
          }
        }
      });
    }
    if (phi === null) return;
    const holes = this.spec.discOpenings ?? 0;
    if (w.spokes === 0 && holes > 0) {
      m.scope("openings", () => {
        // on the disc's outer face, 3 mm proud: radial lozenges between hub and rim
        const z = s * (this.Z.spoke1 - 0.02 + 0.003);
        const [r0, r1] = [hubR + 0.04, ri - 0.04];
        const rm = (r0 + r1) / 2;
        const half = Math.min(0.42, (Math.PI / holes) * 0.62);
        const pts: Vec3[] = [];
        const sides = this.spec.discOpeningSides ?? 0;
        for (let k = 0; k < holes; k++) {
          const a = phi + Math.PI / holes + (k / holes) * Math.PI * 2;
          const at = (r: number, da: number): Vec3 => { const p = add([X, ay], polar(r, a + da)); return [p[0], p[1], z]; };
          if (sides >= 3) {
            // a round hole about mid radius, a fan of `sides` triangles
            const c = add([X, ay], polar(rm, a));
            const hr = Math.min((r1 - r0) * 0.27, rm * Math.sin(Math.PI / holes) * 0.55);
            for (let j = 0; j < sides; j++) {
              const p = add(c, polar(hr, (j / sides) * Math.PI * 2));
              const q = add(c, polar(hr, ((j + 1) / sides) * Math.PI * 2));
              pts.push([c[0], c[1], z], [p[0], p[1], z], [q[0], q[1], z]);
            }
            continue;
          }
          const q = [at(r0, 0), at(rm, -half), at(r1, 0), at(rm, half)];
          pts.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
        }
        m.facets("coal", pts, [0, 0, s]);
      });
    }
  }

  /**
   * One wheel on side s at rest: tyre, hub, spokes or disc, and on a coupled
   * wheel its crank pin (crank angle `phi`) with a counterweight opposite; the
   * main driver also carries the main rod's pin and the return crank.
   */
  private wheel(m: MeshBuilder, s: number, X: number, ay: number, w: SteamWheel, phi: number | null, main: EngineSide | null): void {
    const R = w.d / 2;
    const ri = R - Math.max(0.065, R * 0.085);
    const mat = phi !== null && this.spec.driverMaterial ? this.spec.driverMaterial : this.spec.wheelMaterial;
    const outer = this.spec.outerFacesOnly === true;
    const lean = this.spec.leanWheels === true;
    if (this.spec.ownWheel) this.spec.ownWheel(m, s, w, X, ay, phi);
    else this.kitWheel(m, s, X, ay, w, phi);
    if (phi === null) return;
    const rc = main ? main.e.crank : this.spec.engines.find((e) => e.coupled.some((i) => this.spec.wheels[i] === w))?.crank ?? 0.3;
    const crank = add([X, ay], polar(rc, phi));
    if (!this.spec.noCounterweights) m.scope("counterweight", () => {
      const a = phi + Math.PI;
      const span = (main && this.spec.mainWeightSpan) || 0.95;
      const pts: P2[] = [];
      for (let k = 0; k <= 6; k++) pts.push(add([X, ay], polar(ri - 0.005, a - span + (2 * span * k) / 6)));
      const own = this.spec.counterweight;
      if (own) {
        // the crescent's face between the rim and its hollow inner edge, and the walls of both edges
        const chord = (ri - 0.005) * Math.cos(span);
        const inner = pts.map((_, k): P2 => add([X, ay], polar((chord + own.hollow * (1 - ((k - 3) / 3) ** 2)) / Math.cos(-span + (2 * span * k) / 6), a - span + (2 * span * k) / 6)));
        const [z0, z1] = [s * this.Z.weight0, s * this.Z.weight1];
        const up: Vec3[] = [];
        for (let k = 0; k < 6; k++) {
          const [p, q, u, v] = [pts[k]!, pts[k + 1]!, inner[k + 1]!, inner[k]!];
          if (k > 0) up.push([p[0], p[1], z1], [q[0], q[1], z1], [v[0], v[1], z1]);
          if (k < 5) up.push([q[0], q[1], z1], [u[0], u[1], z1], [v[0], v[1], z1]);
          m.facets(own.mat, [[v[0], v[1], z0], [u[0], u[1], z0], [u[0], u[1], z1], [v[0], v[1], z0], [u[0], u[1], z1], [v[0], v[1], z1]], [Math.cos(phi), Math.sin(phi), 0]);
          m.facets(own.mat, [[p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z0], [q[0], q[1], z1], [p[0], p[1], z1]], [p[0] + q[0] - 2 * X, p[1] + q[1] - 2 * ay, 0]);
        }
        m.facets(own.mat, up, [0, 0, s]);
        if (this.spec.wheelBacks) m.facets(own.mat, up.map(([x, y]): Vec3 => [x, y, z0]), [0, 0, -s]);
        return;
      }
      if (outer) {
        // its face and the chord toward the hub
        const face: Vec3[] = [];
        const at = (i: number, z: number): Vec3 => [pts[i]![0], pts[i]![1], s * z];
        for (let k = 1; k < 6; k++) face.push(at(0, this.Z.weight1), at(k, this.Z.weight1), at(k + 1, this.Z.weight1));
        m.facets(mat, face, [0, 0, s]);
        m.facets(mat, [at(0, this.Z.weight0), at(6, this.Z.weight0), at(6, this.Z.weight1), at(0, this.Z.weight0), at(6, this.Z.weight1), at(0, this.Z.weight1)], [Math.cos(phi), Math.sin(phi), 0]);
        return;
      }
      m.slab(mat, pts.map(([x, y]): Vec3 => [x, y, s * this.Z.weight1]), [0, 0, -s * (this.Z.weight1 - this.Z.weight0)]);
    });
    m.scope("crank pin", () => {
      // the boss on the wheel, and the pin through the rods outside it
      const end = main ? this.Z.main1 + 0.012 : this.Z.coupling1 + 0.012;
      if (outer || this.spec.noBuriedFaces) {
        if (!this.spec.ownWheel) stud(m, mat, s, crank, 0.13, this.Z.spoke0, this.Z.boss1, 8);
        stud(m, "steel", s, crank, 0.05, this.Z.boss1 - 0.01, end, 6);
        return;
      }
      pin(m, mat, s, crank, 0.13, this.Z.spoke0, this.Z.boss1, lean ? 8 : 12);
      pin(m, "steel", s, crank, 0.05, this.Z.boss1 - 0.01, end);
    });
    if (main?.e.valveGear) {
      m.scope("return crank", () => {
        const E = add([X, ay], polar(main.eccentricR, phi + main.d * main.eccentricLead));
        bar(m, "steel", s, crank, E, main.e.returnCrank?.half?.[0] ?? 0.06, main.e.returnCrank?.half?.[1] ?? 0.04, this.Z.returnCrank0, this.Z.returnCrank1, true, outer || this.spec.noBuriedFaces === true);
        pin(m, "steel", s, E, 0.03, this.Z.returnCrank1 - 0.005, this.Z.eccentric1 + 0.006);
      });
    }
  }
}

/** A ring of `n` points about (cx, cy) in the x-y plane. */
export function circle(n: number, r: number, cx: number, cy: number, rot = 0): Ring {
  return ngon(n, r, rot, cx, cy);
}
