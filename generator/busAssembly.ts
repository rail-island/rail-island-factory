// Puts a procedural bus together (buses.ts): the shell of every section, the
// fittings, the wheels, and -- what the game moves -- the steered front wheels
// and, for an articulated bus, the sections and the joints between them, each
// its own part with the rig that names them (rig.ts). See docs/models/buses.md.
//
// A rigid bus is one part, "body", with the two steered wheels inside it. An
// articulated bus is "section0" (with the steered wheels), "section1", ... and
// "joint0", ...: each section's pivot is its hinge with the section ahead, in
// the middle of the gap the joint covers.

import { MeshBuilder, type MaterialSpec } from "./meshBuilder.ts";
import { drawJoint, type JointRig, type SectionRig, type VehicleRig } from "./rig.ts";
import { drawShell, halfWidth, type Arch, type Paint } from "./busBody.ts";
import { AXLE_FACTOR, axleBeam, busWheel, onSide, roundSideSlab, sideSlab, type BusFrame } from "./busKit.ts";
import { block, steeredWheels } from "./vehicleParts.ts";
import { rollWheels } from "./rolling.ts";
import { BUS_DETAIL_PALETTE, detailedBusWheel, detailedJoint, drawBusDetail, drawRouteDisplays, jointCollar, turntable, type DetailBus } from "./busDetail.ts";
import { busLod, emptyBusLodNotes, type BusLodNotes } from "./lodRoad.ts";
import { doorLeaves, openable, plugMove } from "./doors.ts";
import { CABIN_INSET, drawCabin, INTERIOR_PALETTE, type CabinDoor } from "./interior.ts";
import type { Vec3 } from "./meshCore.ts";

/** One axle: where it is, and what it carries. */
export interface Axle {
  x: number;
  /** Twin tyres each side (a driven or heavily loaded axle). */
  dual: boolean;
  /** The steered front axle (exactly one per bus). */
  steer?: boolean;
  drive?: boolean;
}

/** A fitting: something drawn on a section, found by its x, in a named group. */
export interface Fitting {
  group: string;
  x: number;
  draw: () => void;
}

export interface BusSpec {
  palette: Record<string, MaterialSpec>;
  /** The full shell, every section's together: cut at the gaps. */
  section: Array<[number, number]>;
  side: Array<[number, number]>;
  plan: Array<[number, number]>;
  base: string;
  paint: Paint[];
  arches: Arch[];
  /** The rigid bodies' x ranges, front (largest x) first: one for a rigid bus. */
  bodies: Array<[number, number]>;
  axles: Axle[];
  wheelRadius: number;
  /** Tyre z ranges (outward, >= 0): a single front tyre, and a twin pair's inner and outer tyres. */
  tyres: { single: [number, number]; inner: [number, number]; outer: [number, number] };
  /** The bellows' inner cross-section (z, y), how many ridges it has and how deep. */
  bellows?: { profile: Array<[number, number]>; folds: number; depth: number };
  /** Hinge height above the road. */
  hingeY?: number;
  maxSteerDeg: number;
  maxBendDeg?: number;
  fittings: Fitting[];
  /** The passenger doors' doorways (`s` +1 right), cut through the shell with the cabin behind (BusDraft.door). */
  doorways?: Doorway[];
  /** The side windows' glass (`s` +1 right), seen from inside on the cabin's walls (BusDraft.pane). */
  windows?: Doorway[];
  /**
   * The fine detail (busDetail.ts): lathe-turned wheels, arch trims, mudflaps, side
   * markers and route displays. The confirmed buses (buses.ts) carry it; the drafts
   * on the same builder keep the plain wheels.
   */
  detail?: boolean;
  /** A cover over each steered wheel (`s` +1 right), drawn in the wheel's own part so that it steers with it; none by default. */
  wheelCover?: (m: MeshBuilder, s: number, x: number) => void;
  /** False: no lit route displays in the side and rear windows (a bus of the blind and board age, or a design drawing its own). */
  displays?: false;
  /** The end glass (`end` +1 the nose), where the rear route display goes (BusDraft.glaze). */
  endGlass?: Array<{ end: number; z: [number, number]; y: [number, number] }>;
}

/** A doorway through side `s` of the shell: x0..x1 along it, sill y0 to head y1. */
export interface Doorway {
  s: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** An open platform's: no cabin behind it, a platform alcove (`platformAlcove`) instead. */
  open?: boolean;
}

/** How deep an open platform's alcove reaches into the bus. */
const PLATFORM_DEPTH = 0.95;

/**
 * The alcove behind an open platform's doorway `d` (DoorStyle.open): its floor, back
 * wall, ends and ceiling, all facing into it, from just outside the shell to
 * PLATFORM_DEPTH in. Part of the exterior: with no doors to open, it is always seen.
 */
function platformAlcove(m: MeshBuilder, spec: BusSpec, d: Doorway): void {
  const s = d.s;
  const [x0, x1, y0, y1] = [d.x0 + 0.002, d.x1 - 0.002, d.y0 + 0.003, d.y1 - 0.003];
  const zo = s * (halfWidth(spec.section, (y0 + y1) / 2) + 0.004);
  const zi = s * (halfWidth(spec.section, (y0 + y1) / 2) - PLATFORM_DEPTH);
  const face = (mat: string, a: Vec3, b: Vec3, c: Vec3, e: Vec3, n: Vec3): void => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const w = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    if (w[0]! * n[0] + w[1]! * n[1] + w[2]! * n[2] >= 0) m.quad(mat, a, b, c, e);
    else m.quad(mat, e, c, b, a);
  };
  m.scope("platform", () => {
    face("rubber", [x0, y0, zo], [x1, y0, zo], [x1, y0, zi], [x0, y0, zi], [0, 1, 0]);
    face("frame", [x0, y1, zo], [x1, y1, zo], [x1, y1, zi], [x0, y1, zi], [0, -1, 0]);
    face("frame", [x0, y0, zi], [x1, y0, zi], [x1, y1, zi], [x0, y1, zi], [0, 0, s]);
    face("frame", [x0, y0, zo], [x0, y1, zo], [x0, y1, zi], [x0, y0, zi], [1, 0, 0]);
    face("frame", [x1, y0, zo], [x1, y1, zo], [x1, y1, zi], [x1, y0, zi], [-1, 0, 0]);
  });
}

/** The lowest and highest b where the line a = `at` crosses a convex outline of (a, b) points, or null. */
function spanAt(outline: ReadonlyArray<[number, number]>, at: number): [number, number] | null {
  const bs: number[] = [];
  for (let i = 0; i < outline.length; i++) {
    const [a0, b0] = outline[i]!;
    const [a1, b1] = outline[(i + 1) % outline.length]!;
    if (at < Math.min(a0, a1) - 1e-9 || at > Math.max(a0, a1) + 1e-9) continue;
    if (Math.abs(a1 - a0) < 1e-9) bs.push(b0, b1);
    else bs.push(b0 + ((b1 - b0) * (at - a0)) / (a1 - a0));
  }
  return bs.length ? [Math.min(...bs), Math.max(...bs)] : null;
}

/**
 * The cabin of the section lo..hi behind its `doors` (interior.ts): a floor at
 * the lowest sill, a ceiling above the highest head, the side walls CABIN_INSET inside
 * the shell, the windows on them, a podium across the car over each wheel arch, a
 * seat row only where the plan and the roof hold it, over a wheel arch standing on
 * its podium.
 */
function busCabin(m: MeshBuilder, spec: BusSpec, lo: number, hi: number, doors: Doorway[]): void {
  const sideXs = spec.side.map(([x]) => x);
  const ys = spec.section.map(([, y]) => y);
  const [x0, x1] = [Math.max(lo, Math.min(...sideXs)) + CABIN_INSET, Math.min(hi, Math.max(...sideXs)) - CABIN_INSET];
  const floor = Math.max(Math.min(...doors.map((d) => d.y0)), Math.min(...ys) + 0.02) + 0.003;
  const ceiling = Math.min(Math.max(...doors.map((d) => d.y1)) + 0.12, Math.max(...ys) - 0.08);
  const heights = [floor, ceiling, ...ys.filter((y) => y > floor && y < ceiling)];
  const half = Math.min(...heights.map((y) => halfWidth(spec.section, y))) - CABIN_INSET;
  drawCabin(m, {
    x0, x1, floor, ceiling, half,
    doors: doors.map((d): CabinDoor => ({ ...d, y0: d.y0 + 0.003, y1: d.y1 - 0.003, skin: (y) => halfWidth(spec.section, y) })),
    windows: (spec.windows ?? []).filter((w) => (w.x0 + w.x1) / 2 >= lo && (w.x0 + w.x1) / 2 <= hi),
    // the shell: inside the section, the side elevation and the plan
    shell: (x, y) => {
      const side = spanAt(spec.side, x);
      const plan = spanAt(spec.plan, x);
      if (!side || !plan || y < side[0] || y > side[1]) return 0;
      return Math.min(halfWidth(spec.section, y), plan[1]);
    },
    // a podium across the car over each wheel arch, its ends 11 mm outside the
    // arch's notch and its top over the notch's crown, so neither shows inside
    housings: spec.arches.filter((a) => a.x + a.half > x0 && a.x - a.half < x1).map((a) => ({ x0: a.x - a.half - 0.011, x1: a.x + a.half + 0.011, top: a.top + 0.004, z: 0 })),
    room: (xa, xb) => {
      let top = Infinity;
      for (const x of [xa, (xa + xb) / 2, xb]) {
        const plan = spanAt(spec.plan, x);
        const side = spanAt(spec.side, x);
        if (!plan || !side || plan[1] < half - 0.01) return null;
        top = Math.min(top, side[1]);
      }
      // a row over a wheel arch stands on its podium
      const arches = spec.arches.filter((a) => a.x + a.half + 0.011 > xa && a.x - a.half - 0.011 < xb);
      return { base: Math.max(floor, ...arches.map((a) => a.top + 0.014)), top };
    },
  });
}

/** Draws every fitting of `groups` whose x falls in lo..hi, a scope per group. */
function drawFittings(m: MeshBuilder, fittings: readonly Fitting[], lo: number, hi: number): void {
  const groups: string[] = [];
  for (const f of fittings) if (f.x >= lo && f.x <= hi && !groups.includes(f.group)) groups.push(f.group);
  for (const g of groups) m.scope(g, () => {
    for (const f of fittings) if (f.group === g && f.x >= lo && f.x <= hi) f.draw();
  });
}

/** The bus's sections: a rigid bus's "body", an articulated bus's "section<i>" pivoted at its hinge (the distant model's too, lodRoad.ts). */
export function busSections(spec: Pick<BusSpec, "bodies" | "hingeY">): SectionRig[] {
  const articulated = spec.bodies.length > 1;
  const hingeY = spec.hingeY ?? 0.6;
  return spec.bodies.map((_, i) => {
    if (i === 0) return { node: articulated ? "section0" : "body", pivot: [0, 0, 0] };
    const ahead = spec.bodies[i - 1]!;
    // the hinge: the middle of the gap between this body's front and the one ahead's rear
    const hi = spec.bodies[i]![1];
    return { node: `section${i}`, pivot: [(ahead[0] + hi) / 2, hingeY, 0] };
  });
}

/**
 * Builds the bus. `bind` receives the mesh builder before anything is drawn, so
 * the fittings' closures, written before it existed, can draw into it.
 */
export function assembleBus(spec: BusSpec, bind?: (m: MeshBuilder) => void): MeshBuilder {
  const m = new MeshBuilder({ ...INTERIOR_PALETTE, ...(spec.detail ? BUS_DETAIL_PALETTE : {}), ...spec.palette });
  bind?.(m);
  const articulated = spec.bodies.length > 1;
  const steer = spec.axles.find((a) => a.steer);
  if (!steer) throw new Error("a bus needs a steered axle");
  const sections = busSections(spec);
  const r = spec.wheelRadius;
  const ay = r * AXLE_FACTOR;
  let wheelNodes: [string, string] = ["", ""];
  // a confirmed bus's wheels carry nuts the eye follows round: their rims roll
  // (rolling.ts), the front ones in a child of each steered wheel's node
  const rolling: string[] = [];
  const wheel = (x: number, z0: number, z1: number, face: number | null, spin?: string): void => {
    if (!spec.detail) return busWheel(m, x, r, z0, z1, face);
    if (spin && face !== null) rolling.push(spin);
    detailedBusWheel(m, x, r, z0, z1, face, face !== null ? spin : undefined);
  };
  /** The rolling part of a wheel: wheel-front-<side>-spin, or wheel-rear-<axle behind the front one>-<side>. */
  const spinName = (ai: number, s: number): string => {
    const side = s < 0 ? "left" : "right";
    if (spec.axles[ai]!.steer) return `wheel-front-${side}-spin`;
    return `wheel-rear-${spec.axles.filter((a, k) => !a.steer && k <= ai).length}-${side}`;
  };
  const detail: DetailBus = {
    frame: { section: spec.section, side: spec.side },
    arches: spec.arches,
    rear: spec.axles.filter((a) => !a.steer).map((a) => ({ x: a.x, inner: (a.dual ? spec.tyres.inner : spec.tyres.single)[0] })),
    doorways: spec.doorways ?? [],
    glass: (spec.windows ?? []).map((w) => ({ s: w.s, x: [w.x0, w.x1], y: [w.y0, w.y1] })),
    ends: spec.endGlass ?? [],
  };

  spec.bodies.forEach(([lo, hi], i) => {
    const node = sections[i]!.node;
    m.part(node, sections[i]!.pivot, () => {
      // the doorways of this section, cut 2 mm beyond their edges, under the leaves' margins
      const doors = (spec.doorways ?? []).filter((d) => (d.x0 + d.x1) / 2 >= lo && (d.x0 + d.x1) / 2 <= hi);
      // the gaps are the cut: a section's shell stops at its own ends
      drawShell(m, {
        section: spec.section, side: spec.side, plan: spec.plan, base: spec.base, paint: spec.paint,
        arches: spec.arches, under: "under", x0: lo, x1: hi,
        ...(doors.length ? { doorways: doors.map((d) => ({ ...d, x0: d.x0 - 0.002, x1: d.x1 + 0.002, y0: d.y0 - 0.002, y1: d.y1 + 0.002 })) } : {}),
      });
      const closed = doors.filter((d) => !d.open);
      if (closed.length) busCabin(m, spec, lo, hi, closed);
      for (const d of doors) if (d.open) platformAlcove(m, spec, d);
      spec.axles.forEach((a, ai) => {
        if (a.x < lo || a.x > hi) return;
        m.scope(a.steer ? "front axle" : `axle ${ai + 1}`, () => {
          axleBeam(m, a.x, r, (a.dual ? spec.tyres.inner[0] : spec.tyres.single[0]) + 0.02, a.drive ?? false);
          if (a.steer) return; // its wheels are parts of their own
          for (const s of [-1, 1]) m.scope(s > 0 ? "right wheels" : "left wheels", () => {
            if (a.dual) {
              wheel(a.x, ...onSide(s, ...spec.tyres.inner), null);
              wheel(a.x, ...onSide(s, ...spec.tyres.outer), s, spinName(ai, s));
            } else wheel(a.x, ...onSide(s, ...spec.tyres.single), s, spinName(ai, s));
          });
        });
      });
      drawFittings(m, spec.fittings, lo, hi);
      if (spec.detail) {
        drawBusDetail(m, detail, lo, hi);
        if (spec.displays !== false) drawRouteDisplays(m, detail, lo, hi);
        if (articulated && spec.bellows) {
          // the bellows' frames on this section's ends, and under the hinge ahead of it the turntable
          const ends: Array<[number, number]> = [];
          if (i + 1 < spec.bodies.length) ends.push([lo, -1]);
          if (i > 0) ends.push([hi, 1]);
          m.scope("joint frames", () => {
            for (const [x, dir] of ends) jointCollar(m, detailedJoint(0, 0, 0, spec.bellows!), x, dir);
          });
          if (i > 0) m.scope("turntable", () => turntable(m, sections[i]!.pivot[0], spec.bodies[i - 1]![0] - hi, spec.bellows!));
        }
      }
    });
    if (i === 0) {
      wheelNodes = steeredWheels(m, node, steer.x, ay, (s, z0, z1) => {
        wheel(steer.x, z0, z1, s, spinName(spec.axles.indexOf(steer), s));
        spec.wheelCover?.(m, s, steer.x);
      }, spec.tyres.single);
    }
  });

  const joints: JointRig[] = [];
  if (articulated) {
    if (!spec.bellows) throw new Error("an articulated bus needs its bellows");
    for (let i = 0; i + 1 < spec.bodies.length; i++) {
      const j: JointRig = spec.detail ? detailedJoint(i, spec.bodies[i]![0], spec.bodies[i + 1]![1], spec.bellows) : {
        node: `joint${i}`,
        sections: [i, i + 1],
        front: spec.bodies[i]![0],
        rear: spec.bodies[i + 1]![1],
        profile: spec.bellows.profile,
        folds: spec.bellows.folds,
        depth: spec.bellows.depth,
        material: "bellows",
      };
      joints.push(j);
      m.part(j.node, [0, 0, 0], () => m.scope("bellows", () => drawJoint(m, j, sections)));
    }
  }

  // the axle the bus turns about: a rigid bus's rear one, an articulated bus's front section's
  const behind = spec.axles.filter((a) => !a.steer && a.x >= spec.bodies[0]![0] && a.x < steer.x);
  const pivotX = behind.length ? behind.reduce((s, a) => s + a.x, 0) / behind.length : steer.x - 5;
  const rig: VehicleRig = {
    steer: {
      axles: [{ nodes: wheelNodes, wheelbase: steer.x - pivotX }],
      maxAngleDeg: spec.maxSteerDeg,
      track: spec.tyres.single[0] + spec.tyres.single[1],
    },
  };
  if (articulated) {
    rig.sections = sections;
    rig.joints = joints;
    rig.maxBendDeg = spec.maxBendDeg ?? 45;
  }
  m.rig = rig;
  if (rolling.length) rollWheels(m, rolling, 2 * r);
  return m;
}

// --- drafting a bus: fittings first, the builder later -----------------------------

/** How a side window looks. Heights are metres above the road. */
export interface PaneStyle {
  /** The glass's height range. */
  glass: [number, number];
  /** A surround's height range (the rubber or frame round the glass); none for bonded glazing. */
  surround?: [number, number];
  /** How far the glass stops short of the surround's ends. */
  inset?: number;
  /** The height of a top-hung vent's lower rail, if the pane has one. */
  vent?: number;
  glassMat?: string;
  surroundMat?: string;
  /** The glass's corner radius (its surround's a little more), within one straight piece of the section; square when absent. */
  round?: number;
}

/** How a passenger door looks: leaves in a frame material, each with panes. */
export interface DoorStyle {
  bottom: number;
  top: number;
  leafMat: string;
  /** The glass in each leaf, height ranges. */
  panes: Array<[number, number]>;
  /** The material of the frame round the doorway ("frame" if none is named), and of the strips behind the gaps between its leaves. */
  surround?: string;
  /** A leaf's width at most: the door gets as many leaves as that needs. */
  leafWidth?: number;
  /** The number of leaves, whatever the width (a double door: 2). */
  leaves?: number;
  /** Paint across each sliding leaf by height, [y0, y1, material], under its glass: the livery's bands carried over the door (none by default). */
  bands?: ReadonlyArray<readonly [number, number, string]>;
  /** A wide rubber over each gap between sliding leaves, `w` across, riding on the leaf before it (none by default). */
  rubber?: { mat: string; w: number };
  /** An open platform (a Routemaster's): the doorway and its frame, no leaves to open. */
  open?: boolean;
  /**
   * Leaves hinged at the jambs that swing out from the side (a school bus's split
   * service door: two leaves, one at each jamb) instead of sliding plug leaves.
   */
  swing?: "out";
  /** A sliding leaf's lower part in another material, up to a line that slopes along it, `line` its height at the leaf's tail and nose ends; the first pane's glass ("glass" unless named) stands 6 cm over it. */
  lower?: { mat: string; line: readonly [number, number]; glass?: string; /** A low light in the panel, its height range. */ foot?: readonly [number, number] };
  /** A sliding leaf's panes as lights with rounded ends in black rubber: how far the glass stops short of the leaf's edges and its corner radius (square panes 6 cm in when absent). */
  lights?: { inset: number; round: number };
}

/** A door leaf's rounded lights (DoorStyle.lights) on its face at `z`: the rubber and the glass on it. */
function doorLights(m: MeshBuilder, a: number, b: number, panes: DoorStyle["panes"], o: NonNullable<DoorStyle["lights"]>, s: number, z: number): void {
  const face = (mat: string, x0: number, x1: number, y0: number, y1: number, r: number, zz: number): void => {
    const ring: Vec3[] = [];
    for (const [cx, cy, from] of [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 1], [x0 + r, y0 + r, 2], [x1 - r, y0 + r, 3]] as const) for (let i = 0; i < 3; i++) {
      const t = ((from + i / 2) * Math.PI) / 2;
      ring.push([cx + r * Math.cos(t), cy + r * Math.sin(t), zz]);
    }
    m.facets(mat, ring.slice(1, -1).flatMap((p, i): Vec3[] => [ring[0]!, p, ring[i + 2]!]), [0, 0, s]);
  };
  for (const [y0, y1] of panes) {
    face("frame", a + o.inset - 0.018, b - o.inset + 0.018, y0 - 0.018, y1 + 0.018, o.round + 0.012, z + s * 0.003);
    face("glass", a + o.inset, b - o.inset, y0, y1, o.round, z + s * 0.006);
  }
}

/**
 * Collects a bus's fittings (glazing, doors, lamps, ...) before the mesh builder
 * exists -- they are found by their x and drawn into the section they fall in --
 * then builds it (assembleBus).
 */
export class BusDraft {
  readonly fittings: Fitting[] = [];
  /** What the distant model keeps of the fittings (lodRoad.ts busLod), recorded beside them. */
  readonly lod: BusLodNotes = emptyBusLodNotes();
  /** The passenger doors' doorways, cut through the shell (BusSpec.doorways). */
  readonly doorways: Doorway[] = [];
  private builder: MeshBuilder | null = null;

  constructor(readonly frame: BusFrame) {}

  /** The mesh builder: only while the bus is being built. */
  get m(): MeshBuilder {
    if (!this.builder) throw new Error("a fitting drew outside build()");
    return this.builder;
  }

  fit(group: string, x: number, draw: () => void): void {
    this.fittings.push({ group, x, draw });
  }

  /** One side window over x0..x1 on side `s` (+1 right, -1 left). */
  pane(s: number, x0: number, x1: number, st: PaneStyle): void {
    const inset = st.inset ?? 0.06;
    this.lod.glass.push({ s, x: [x0 + inset, x1 - inset], y: [...st.glass] });
    this.fit(s > 0 ? "right windows" : "left windows", (x0 + x1) / 2, () => {
      const slab = (mat: string, xa: number, xb: number, y: [number, number], proud: number, r: number): void => {
        if (st.round) roundSideSlab(this.m, mat, this.frame, s, xa, xb, y[0], y[1], r, proud);
        else sideSlab(this.m, mat, this.frame, s, xa, xb, y[0], y[1], proud);
      };
      if (st.surround) slab(st.surroundMat ?? "frame", x0, x1, st.surround, 0.012, (st.round ?? 0) + inset * 0.6);
      slab(st.glassMat ?? "glass", x0 + inset, x1 - inset, st.glass, 0.022, st.round ?? 0);
      if (st.vent !== undefined && x1 - x0 > 0.9) sideSlab(this.m, st.surroundMat ?? "frame", this.frame, s, x0 + inset - 0.02, x1 - inset + 0.02, st.vent, st.vent + 0.04, 0.03);
    });
  }

  /** Fills x0..x1 on side `s` with panes about `pitch` long, `gap` apart. */
  run(s: number, x0: number, x1: number, st: PaneStyle, pitch = 1.8, gap = 0.1): void {
    const n = Math.max(1, Math.round((x1 - x0) / pitch));
    const w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) this.pane(s, x0 + i * w + gap / 2, x0 + (i + 1) * w - gap / 2, st);
  }

  /**
   * A passenger door x0..x1 on side `s` (the right, +1, by default): its leaves
   * `leaves`, else the style's count, else as many as its leaf width needs. The
   * leaves open as sliding plug leaves (doors.ts): one slides back toward the
   * tail, two slide apart, each with its panes. Behind them the shell is cut open
   * into the bus's cabin (interior.ts), 3 cm inside the leaves' span all round, a
   * frame round the leaves; a dark strip riding on a leaf covers the gap to the
   * next one while they are shut.
   */
  door(x0: number, x1: number, st: DoorStyle, s = 1, leaves = st.leaves ?? Math.max(1, Math.ceil((x1 - x0 - 0.06) / (st.leafWidth ?? 0.62) - 1e-9))): void {
    this.lod.doors.push({ s, x: [x0, x1], y: [st.bottom, st.top] });
    const lw = (x1 - x0 - 0.06) / leaves;
    // the leaves' span; the doorway 3 cm inside it all round, so the flat leaves
    // overlap the shell at their edges, where its sides lean in under them
    const [ls, le] = [x0 + 0.03, x0 + 0.03 + leaves * lw - 0.02];
    const hole: Doorway = { s, x0: ls + 0.03, x1: le - 0.03, y0: st.bottom + 0.03, y1: st.top - 0.03, ...(st.open ? { open: true } : {}) };
    this.doorways.push(hole);
    this.fit(s > 0 ? "right doors" : "left doors", (x0 + x1) / 2, () => {
      const m = this.m;
      const mat = st.surround ?? "frame";
      // kept off the body's underside, where a low door's sill would lie in its plane
      const sill = Math.max(st.bottom - 0.04, Math.min(...this.frame.section.map(([, y]) => y)) + 0.015);
      m.scope("frame", () => {
        sideSlab(m, mat, this.frame, s, x0, ls, sill, st.top + 0.04, 0.01);
        sideSlab(m, mat, this.frame, s, le, x1, sill, st.top + 0.04, 0.01);
        if (st.bottom - sill > 1e-3) sideSlab(m, mat, this.frame, s, ls, le, sill, st.bottom, 0.01);
        sideSlab(m, mat, this.frame, s, ls, le, st.top, st.top + 0.04, 0.01);
      });
      if (st.open) return;
      // the side's half width just over the sill, or over the shell's underside where a
      // stepwell's sill hangs below it (the section has no width under the shell)
      const hw = halfWidth(this.frame.section, Math.max(st.bottom, Math.min(...this.frame.section.map(([, y]) => y))) + 0.2);
      if (st.swing === "out") {
        // hinged on the leaves' outer face at the jambs, each turning out of the side
        const sw = doorLeaves(ls, le, s, { kind: "swing", leaves: leaves === 1 ? 1 : 2, outward: true });
        const hz = s * (hw + 0.02);
        openable(m, (mm, o) => {
          sw.forEach((l, k) => {
            mm.moved(l.move(o, hz), () => {
              block(mm, st.leafMat, l.x0, l.x1, st.bottom, st.top, ...onSide(s, hw + 0.006, hw + 0.02));
              for (const [y0, y1] of st.panes) block(mm, "glass", l.x0 + 0.05, l.x1 - 0.05, y0, y1, ...onSide(s, hw + 0.014, hw + 0.026));
              // a dark strip behind the meeting gap, riding on the first leaf, 1 cm into the frame above and below
              if (k + 1 < sw.length) block(mm, "frame", l.x1 - 0.02, l.x1 + 0.03, st.bottom - 0.01, st.top + 0.01, ...onSide(s, hw - 0.022, hw + 0.002));
            });
          });
        });
        return;
      }
      openable(m, (mm, o) => {
        for (let l = 0; l < leaves; l++) {
          const a = x0 + 0.03 + l * lw;
          const b = a + lw - 0.02;
          const slide = leaves === 1 ? -lw : (l < leaves / 2 ? -1 : 1) * lw;
          mm.moved(plugMove(o, s, slide), () => {
            block(mm, st.leafMat, a, b, st.bottom, st.top, ...onSide(s, hw + 0.006, hw + 0.02));
            for (const [y0, y1, band] of st.bands ?? []) block(mm, band, a + 0.002, b - 0.002, y0 + 0.002, y1 - 0.002, ...onSide(s, hw + 0.01, hw + 0.023));
            const low = st.lower;
            if (low) {
              const at = (x: number): number => low.line[0] + ((x - a) / (b - a)) * (low.line[1] - low.line[0]);
              const panel = (mat: string, pts: Array<[number, number]>, proud: number): void => mm.slab(mat, pts.map(([x, y]): Vec3 => [x, y, s * (hw + proud)]), [0, 0, -s * 0.012]);
              const [a1, b1, top] = [a + 0.06, b - 0.06, st.panes[0]![1]];
              panel(low.mat, [[a + 0.004, st.bottom - 0.003], [b - 0.004, st.bottom - 0.003], [b - 0.004, at(b)], [a + 0.004, at(a)]], 0.024);
              panel(low.glass ?? "glass", [[a1, at(a1) + 0.06], [b1, at(b1) + 0.06], [b1, top], [a1, top]], 0.026);
              if (low.foot) panel(low.glass ?? "glass", [[a1, low.foot[0]], [b1, low.foot[0]], [b1, low.foot[1]], [a1, low.foot[1]]], 0.028);
            } else if (st.lights) doorLights(mm, a, b, st.panes, st.lights, s, s * (hw + 0.02));
            else for (const [y0, y1] of st.panes) block(mm, "glass", a + 0.06, b - 0.06, y0, y1, ...onSide(s, hw + 0.014, hw + 0.026));
            if (st.rubber && l + 1 < leaves) block(mm, st.rubber.mat, b + 0.01 - st.rubber.w / 2, b + 0.01 + st.rubber.w / 2, st.bottom + 0.02, st.top - 0.02, ...onSide(s, hw + 0.007, hw + 0.032));
            // reaching 1 cm into the frame above and below, so no slit is left at either end
            if (l + 1 < leaves) block(mm, mat, b - 0.02, b + 0.04, st.bottom - 0.01, st.top + 0.01, ...onSide(s, hw - 0.022, hw + 0.002));
          });
        }
      });
    });
  }

  /** Notes glass on an end (`end` +1 the nose, -1 the tail) for the distant model; draws nothing. */
  glaze(end: number, z0: number, z1: number, y0: number, y1: number): void {
    this.lod.ends.push({ end, z: [z0, z1], y: [y0, y1] });
  }

  /** Notes paint across an end the shell's panels do not carry (a bumper) for the distant model; draws nothing. */
  endPaint(end: number, y0: number, y1: number, mat: string): void {
    this.lod.endPaint.push({ end, y: [y0, y1], mat });
  }

  /** Notes a box on the roof for the distant model; draws nothing. */
  roofItem(x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, mat: string): void {
    this.lod.roof.push({ x: [x0, x1], z: [z0, z1], y: [y0, y1], mat });
  }

  /** Notes a stretch of side `s` where something hides the windows, for the distant model; draws nothing. */
  cover(s: number, x0: number, x1: number): void {
    this.lod.covers.push({ s, x: [x0, x1] });
  }

  /** Notes paint laid on side `s` for the distant model, a rectangle or a convex outline (x, y); draws nothing. */
  sidePaint(s: number, mat: string, x: [number, number], y: [number, number]): void {
    this.lod.panels.push({ s, x, y, mat });
  }

  sideShape(s: number, mat: string, pts: Array<[number, number]>): void {
    this.lod.shapes.push({ s, pts, mat });
  }

  /** Builds the bus with these fittings. */
  build(spec: Omit<BusSpec, "fittings">): MeshBuilder {
    const windows = this.lod.glass.map((g) => ({ s: g.s, x0: g.x[0], x1: g.x[1], y0: g.y[0], y1: g.y[1] }));
    return assembleBus({ ...spec, fittings: this.fittings, doorways: this.doorways, windows, endGlass: this.lod.ends }, (b) => (this.builder = b));
  }

  /** Builds the bus's distant model (lodRoad.ts busLod) from the same description and the notes. */
  buildLod(spec: Omit<BusSpec, "fittings">): MeshBuilder {
    return busLod(spec, this.lod);
  }
}
