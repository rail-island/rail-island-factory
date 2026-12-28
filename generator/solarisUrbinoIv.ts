// The Solaris Urbino 12 and 18 of the fourth generation (docs/models/recognisable-buses.md), 2014 on,
// measured on the photographs in assets/solaris-urbino-iv/ and Solaris's published dimensions: a
// creased nose whose windscreen's foot climbs from the kerb to the driver's side, two angular lamp
// housings with a blade of the body's colour through each, black corner pillars down to the floor,
// angular surrounds standing over the window line round every wheel, a black cove leaning in over the
// windows and a faceted roof fairing on it - low over the diesel, humped over the gas tanks, tall over
// the batteries -; a black tail with a coloured lid and four round lamps a side in a black strip.
// Heights are metres above the road, u metres from the nose, d metres back from an end's tip, lat
// metres off the centre line, the viewer's right positive.

import type { BusFace } from "./busFace.ts";
import type { CityCtx } from "./cityBuses.ts";
import type { CabNose, Pt } from "./cabNose.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { DoorStyle, PaneStyle } from "./busAssembly.ts";
import { archOutline, halfWidth } from "./busBody.ts";
import { between, boxAt, displayOn, hatchLine, hungMirror, lensOn, lineOn, parkedWiper, quadOn, rectOn, sidePaint, sidePanel, writeOn } from "./busInk.ts";
import { makersSign } from "./solarisUrbino15.ts";
import type { WorldBusSpec } from "./worldBusKit.ts";

export type UrbinoDrive = "diesel" | "cng" | "electric";

const FLOOR = 0.27;
const SKIRT = 0.7;
const LINE = 1.16;
const SILL = 1.23;
/** Where the sides turn in to the cove, the cove's top, the roof under the fairing. */
const BELT = 2.38;
const EAVE = 2.74;
const ROOF = 2.84;
/** The black pillars at the corners start here. */
const PILLAR = 1.195;

// --- the front --------------------------------------------------------------------------

/** The nose panel's head: level by the kerb, then straight up to the driver's side. */
const foot = (lat: number): number => (lat <= -0.87 ? 0.945 : 0.945 + ((lat + 0.87) / 2.07) * 0.205);
/** The lamp housings, by |lat|: from a point beside the plate to their full height at the corner. */
const lampHead = (lat: number): number => { const a = Math.abs(lat); return a < 0.75 ? 0.335 + ((a - 0.535) / 0.215) * 0.285 : 0.62 + ((a - 0.75) / 0.445) * 0.06; };

function frontFittings(o: UrbinoLook): (m: MeshBuilder, n: CabNose) => void {
  return (m, n) => {
    m.scope("crease", () => lineOn(n, "crease", [-1.18, -0.95, -0.7, -0.45, -0.2, 0.05, 0.3, 0.55, 0.8, 0.98, 1.18].map((l): Pt => [l, foot(l) - 0.1]), 0.016, 0.008));
    for (const s of [-1, 1]) m.scope(s > 0 ? "left lamps" : "right lamps", () => {
      const q = (a: Pt, b: Pt, c: Pt, d: Pt): void => quadOn(n, "bumper", s > 0 ? [a, b, c, d] : [[-b[0], b[1]], [-a[0], a[1]], [-d[0], d[1]], [-c[0], c[1]]], 0.012);
      // the blade through the housing, out to the corner and bent down to the bumper
      q([0.79, 0.45], [1.17, 0.475], [1.17, 0.53], [0.8, 0.51]);
      q([0.64, 0.325], [0.72, 0.325], [0.79, 0.45], [0.8, 0.51]);
      for (const [lat, y, r, mat] of [[1.07, 0.595, 0.052, "lampHead"], [0.9, 0.573, 0.052, "lampHead"], [0.96, 0.405, 0.04, "lampHead"], [1.1, 0.405, 0.036, "lampAmber"]] as const) lensOn(n, mat, s * lat, y, r, "lampRim", 8);
    });
    m.scope("lettering", () => {
      n.plate("lampRim", 0, 0.745, Array.from({ length: 12 }, (_, i): Pt => [0.16 * Math.cos((i * Math.PI) / 6), 0.074 * Math.sin((i * Math.PI) / 6)]), 0.012, 0.03);
      makersSign(n, "ink", 0, 0.745, 0.25, 0.11, 0.019);
      writeOn(n, "number", o.number, 0.68, 0.79, 0.085, 0.055, 0.006, 0.014);
    });
    m.scope("plate", () => {
      n.plate("black", 0, 0.42, boxAt(0.56, 0.15), 0.008, 0.05);
      n.plate("plate", 0, 0.42, boxAt(0.52, 0.11), 0.014, 0.03);
    });
    m.scope("display", () => displayOn(n, 0, 2.565, 1.9, 0.27, [["37", -0.68, -0.08, 0.16, 0.095], ["CENTRUM", 0.2, -0.08, 0.16, 0.095]], 0.014));
    for (const s of [-1, 1]) m.scope("roof lamps", () => n.plate("lampRim", s * 0.95, 2.755, boxAt(0.1, 0.03), 0.012, 0.04));
    m.scope("wipers", () => {
      parkedWiper(m, n, [-0.87, 0.99], [-0.45, 1.14], [0.54, 1.15]);
      parkedWiper(m, n, [0.955, 1.17], [0.74, 1.28], [-0.25, 1.29]);
    });
  };
}

const front = (o: UrbinoLook): BusFace => ({
  bands: [[FLOOR, 2.72, "band"]],
  roof: "edge",
  face: {
    dJoin: 0.62, dSide: 0.3, joinBack: [[FLOOR, 0.4], [BELT, 0.4], [EAVE, 0.46], [ROOF, 0.62]],
    profile: [[FLOOR, 0.07], [0.34, 0.01], [0.5, 0], [1.1, 0.02], [2.3, 0.1], [2.42, 0.115], [2.7, 0.17], [2.76, 0.21], [ROOF, 0.42]],
    corner: [[FLOOR, 0.24], [2.3, 0.22], [2.76, 0.2], [ROOF, 0.22]],
    cornerDepth: [[FLOOR, 0.22], [2.3, 0.2], [2.76, 0.18], [ROOF, 0.12]],
    bulge: 0.08, cols: [3, 2, 1, 1], tolerance: 0.04,
    rows: [0.5, 0.6, 1.1, 2.33, 2.42, 2.7], roofFrom: 2.72, rowCrossings: true,
    panes: [],
    layers: [
      between("bumper", "bumper", [FLOOR, 0.52], (l) => (Math.abs(l) > PILLAR ? 9 : FLOOR), () => 0.52, 2),
      between("strip", "strip", [0.52, 0.575], (l) => (Math.abs(l) > PILLAR ? 9 : 0.52), () => 0.575, 2),
      between("nose", "nose panel", [0.575, 1.16], (l) => (Math.abs(l) > PILLAR ? 9 : 0.575), foot, 2),
      between("housing", "lamp housings", [0.325, 0.69], (l) => (Math.abs(l) < 0.535 || Math.abs(l) > PILLAR ? 9 : 0.325), lampHead, 2),
      between("glass", "windscreen", [1.03, 2.32], (l) => (Math.abs(l) > PILLAR ? 9 : foot(l) + 0.09), (l) => 2.32 - Math.max(0, Math.abs(l) - 1.02) * 0.28, 2),
    ],
    fittings: frontFittings(o),
  },
});

// --- the tail ---------------------------------------------------------------------------

const rear = (o: UrbinoLook): BusFace => ({
  bands: [[FLOOR, 2.72, "band"]],
  roof: "edge",
  face: {
    dJoin: 0.5, dSide: 0.18, joinBack: [[FLOOR, 0.2], [BELT, 0.2], [EAVE, 0.3], [ROOF, 0.5]],
    profile: [[FLOOR, 0.05], [0.4, 0], [0.75, 0], [2.7, 0.06], [2.76, 0.09], [ROOF, 0.3]],
    corner: [[FLOOR, 0.14], [2.76, 0.14], [ROOF, 0.18]], cornerDepth: [[FLOOR, 0.1], [2.76, 0.1], [ROOF, 0.1]],
    bulge: 0.03, cols: [2, 2, 1, 1], tolerance: 0.05,
    rows: [0.4, 0.74, 1.6, 2.7], roofFrom: 2.72, rowCrossings: true,
    panes: [],
    layers: [
      // the bumper rises between the lamps
      between("tailBumper", "bumper", [FLOOR, 0.68], () => FLOOR, (l) => 0.68 - 0.18 * Math.min(1, Math.max(0, (Math.abs(l) - 0.42) / 0.16)), 1.6),
      between("lid", "engine lid", [0.74, 1.62], (l) => (Math.abs(l) > 1.14 ? 9 : 0.74), (l) => 1.62 - Math.max(0, Math.abs(l) - 0.86) * 1.3, 1.6),
      between("rearGlass", "rear window", [1.72, 2.62], (l) => (Math.abs(l) > 1.05 ? 9 : 1.72), () => 2.62, 1.25),
    ],
    fittings: (m, n) => {
      m.scope("rear route display", () => displayOn(n, 0, 2.46, 0.4, 0.22, [["37", 0, -0.07, 0.14, 0.09]], 0.012));
      m.scope("lettering", () => {
        writeOn(n, "lampRim", o.name, 0.62, 1.645, 0.045, 0.045, 0.006, 0.009);
        writeOn(n, "lidInk", o.number, -0.55, 1.4, 0.09, 0.06, 0.005, 0.015);
      });
      m.scope("lid seams", () => { for (const s of [-1, 1]) lineOn(n, "seam", [[s * 0.84, 0.76], [s * 0.84, 1.6]], 0.011, 0.005); });
      m.scope("plate", () => {
        n.plate("black", 0, 0.5, boxAt(0.6, 0.16), 0.008, 0.05);
        n.plate("plate", 0, 0.5, boxAt(0.52, 0.11), 0.014, 0.03);
      });
      for (const s of [-1, 1]) m.scope(s > 0 ? "right lamps" : "left lamps", () => {
        for (const [lat, mat] of [[1.11, "lampAmber"], [0.96, "lampRed"], [0.81, "lampHead"], [0.67, "lampRed"]] as const) lensOn(n, mat, s * lat, 0.63, 0.058, "black", 8);
        rectOn(n, "lampRed", s * 0.92 - 0.12, s * 0.92 + 0.12, 2.65, 2.685, 0.008);
        rectOn(n, "reflector", s * 0.9 - 0.09, s * 0.9 + 0.09, 0.37, 0.41, 0.006);
      });
    },
  },
});

// --- the sides ----------------------------------------------------------------------------

const PANE: PaneStyle = { glass: [SILL + 0.05, 2.32], inset: 0.02, glassMat: "glass" };
const DOOR: DoorStyle = { bottom: 0.31, top: 2.32, leafMat: "frame", panes: [[0.42, 2.25]], leaves: 2 };
type Window = readonly [u0: number, u1: number, vent?: boolean];

export type UrbinoLength = "12" | "18";
interface UrbinoLayout {
  length: number;
  axles: readonly number[];
  bodies: ReadonlyArray<readonly [number, number]>;
  doors: ReadonlyArray<readonly [number, number]>;
  right: readonly Window[];
  left: readonly Window[];
  tower: readonly [number, number];
}

/** Where the 12 and the 18 differ; both measured on Solaris's own side view and the photographs. */
const LAYOUT: Record<UrbinoLength, UrbinoLayout> = {
  "12": {
    length: 12.0, axles: [2.7, 8.6], bodies: [[0, 12.0]],
    doors: [[0.42, 1.66], [4.76, 6.14], [9.64, 11.05]],
    right: [[1.72, 3.13], [3.24, 4.64, true], [6.22, 7.57, true], [7.67, 9.54, true], [11.12, 11.76]],
    left: [[1.62, 3.12], [3.18, 4.62, true], [4.68, 6.12, true], [6.18, 7.62, true], [7.68, 9.12, true], [9.18, 10.5]],
    tower: [10.62, 11.72],
  },
  "18": {
    length: 18.0, axles: [2.7, 8.6, 14.6], bodies: [[0, 9.55], [11.18, 18.0]],
    doors: [[0.42, 1.66], [6.17, 7.55], [12.18, 13.56], [15.6, 17.0]],
    right: [[1.72, 3.13], [3.24, 4.68, true], [4.74, 6.11, true], [7.63, 9.42, true], [11.32, 12.1], [13.64, 15.52, true], [17.08, 17.76]],
    left: [[1.62, 3.12], [3.18, 4.66, true], [4.72, 6.2, true], [6.26, 7.74, true], [7.8, 9.42], [11.32, 12.72, true], [12.78, 14.2, true], [14.26, 15.68, true], [15.74, 16.5]],
    tower: [16.62, 17.72],
  },
};

/** A convex outline [u, y] painted on side `s`, within one straight piece of the section. */
function shape(c: CityCtx, group: string, mat: string, s: number, pts: readonly Pt[], proud = 0.004): void {
  c.d.fit(group, c.x(pts.reduce((a, p) => a + p[0] / pts.length, 0)), () => {
    const p = pts.map(([u, y]): Vec3 => [c.x(u), y, s * (halfWidth(c.frame.section, y) + proud)]);
    c.m().facets(mat, p.slice(2).flatMap((q, i) => [p[0]!, p[i + 1]!, q]), [0, 0, s]);
  });
}

/** The wheel's surround, metres ahead (+) of the axle, from its rear foot over to the front: high over the wheel, falling to the front. */
const SURROUND: Pt[] = [[-0.86, 0.36], [-0.86, 1.02], [-0.56, 1.31], [0.3, 1.31], [0.88, 1.04], [0.93, 0.36]];
const LIP: Pt[] = [[-0.74, 0.36], [-0.74, 0.96], [-0.49, 1.19], [0.27, 1.19], [0.76, 0.95], [0.8, 0.36]];

/** The angular surround round the wheel arch at `axle`: the body's blade outside, a black lip inside, open over the wheel. */
function surround(c: CityCtx, axle: number, r: number): void {
  const [cx, cy] = [0, 0.6];
  // the opening, 3 mm out of its own edge
  const hole = archOutline({ x: 0, half: r + 0.123, side: Math.max(r * 1.25, FLOOR + 0.05), top: r * 2.17 + 0.003 }) as Pt[];
  /** Where the ray at angle `t` from the arch's middle leaves an open outline. */
  const hit = (ring: readonly Pt[], t: number): Pt => {
    const [dx, dy] = [Math.cos(t), Math.sin(t)];
    let best = 0;
    for (let i = 0; i + 1 < ring.length; i++) {
      const [[ax, ay], [bx, by]] = [ring[i]!, ring[i + 1]!];
      const [ex, ey] = [bx - ax, by - ay];
      const det = dx * ey - dy * ex;
      if (Math.abs(det) < 1e-9) continue;
      const [qx, qy] = [ax - cx, ay - cy];
      const k = (qx * ey - qy * ex) / det;
      const w = (dy * qx - dx * qy) / det;
      if (w > -1e-6 && w < 1 + 1e-6 && k > best) best = k;
    }
    return [cx + dx * best, cy + dy * best];
  };
  const angles = [0, ...[...SURROUND, ...LIP, ...hole].map(([a, y]) => Math.atan2(y - cy, a - cx)).filter((t) => t > 0.02 && t < Math.PI - 0.02), Math.PI]
    .sort((a, b) => a - b).filter((t, i, all) => i === 0 || t - all[i - 1]! > 0.03 || t === Math.PI);
  /** An outline's place at height y on its front (`e` +1) or rear leg. */
  const leg = (ring: readonly Pt[], e: number, y: number): Pt => {
    const [[a0, y0], [a1, y1]] = e < 0 ? [ring[0]!, ring[1]!] : [ring[ring.length - 1]!, ring[ring.length - 2]!];
    return [a0 + ((a1 - a0) * (y - y0)) / (y1 - y0), y];
  };
  for (const s of [-1, 1]) c.d.fit("wheel surrounds", c.x(axle), () => {
    const at = ([a, y]: Pt, out = 0.005): Vec3 => [c.x(axle) + a, y, s * (halfWidth(c.frame.section, y) + out)];
    // an edge let into the skin, closed towards `n`
    const edge = (mat: string, a: Pt, b: Pt, n: Vec3): void => c.m().facets(mat, [at(a), at(b), at(b, -0.01), at(a), at(b, -0.01), at(a, -0.01)], n);
    for (const [mat, inner, outer] of [["housing", hole, LIP], ["arch", LIP, SURROUND]] as const) {
      const tris: Vec3[] = [];
      for (let i = 0; i + 1 < angles.length; i++) {
        const [a, b] = [angles[i]!, angles[i + 1]!];
        const [p, q, v, w] = [at(hit(inner, a)), at(hit(outer, a)), at(hit(outer, b)), at(hit(inner, b))];
        tris.push(p, q, v, p, v, w);
        if (inner === hole) edge(mat, hit(inner, a), hit(inner, b), [-Math.cos((a + b) / 2), -Math.sin((a + b) / 2), 0]);
      }
      // the legs under the arch's middle, down to the skirt's foot
      const wall: Pt[] = [[-r - 0.123, 0.3], [-r - 0.123, cy], [r + 0.123, cy], [r + 0.123, 0.3]];
      for (const e of [-1, 1]) {
        const t = e > 0 ? 0 : Math.PI;
        const ends: Pt[] = [leg(inner === hole ? wall : inner, e, 0.3), leg(outer, e, 0.3), hit(outer, t), hit(inner, t)];
        const [p, q, v, w] = ends.map((x) => at(x)) as [Vec3, Vec3, Vec3, Vec3];
        tris.push(p, q, v, p, v, w);
        edge(mat, ends[0]!, ends[1]!, [0, -1, 0]);
        if (inner === hole) edge(mat, ends[0]!, ends[3]!, [-e, 0, 0]);
      }
      c.m().facets(mat, tris, [0, 0, s]);
    }
  });
}

function sides(c: CityCtx, s: WorldBusSpec, o: UrbinoLook): void {
  const L = LAYOUT[o.length];
  for (const sd of [-1, 1]) {
    for (const [a, b, vent] of (sd > 0 ? L.right : L.left) as readonly Window[]) {
      c.d.pane(sd, c.x(b), c.x(a), PANE);
      if (vent) sidePaint(c, "vent rails", "seam", sd, a + 0.05, b - 0.05, 1.9, 1.925, 0.03);
    }
    // under the driver's window the black runs lower, the line with it, up again to the front wheel
    if (sd < 0) {
      shape(c, "front line", "band", sd, [[0.44, 1.12], [1.32, 1.12], [1.66, SILL + 0.02], [0.44, SILL + 0.02]], 0.006);
      shape(c, "front line", "line", sd, [[0.44, 1.06], [1.34, 1.06], [1.32, 1.12], [0.44, 1.12]], 0.006);
      shape(c, "front line", "line", sd, [[1.34, 1.06], [1.72, 1.19], [1.66, SILL], [1.32, 1.12]], 0.006);
    }
    // the cove's colour field between its slanted ends
    if (o.cove) L.bodies.forEach(([a, b], i) => {
      const last = i === L.bodies.length - 1;
      const [f0, f1] = i === 0 ? [3.2, 2.72] : [a + 0.06, a + 0.06];
      const [r0, r1] = last ? [b - 3.05, b - 2.6] : [b - 0.06, b - 0.06];
      shape(c, "cove", "cove", sd, [[f0, BELT + 0.012], [r0, BELT + 0.012], [r1, EAVE - 0.012], [f1, EAVE - 0.012]], 0.005);
      c.d.sideShape(sd, "cove", [[c.x(f0), BELT], [c.x(r0), BELT], [c.x(r1), EAVE], [c.x(f1), EAVE]]);
    });
    sidePanel(c, "repeaters", "marker", sd, 1.7, 1.78, 0.98, 1.03, 0.02);
  }
  for (const a of s.axles) surround(c, a.at, s.wheelRadius);
  // the driver's window, the hatch curving down behind the pillar
  c.d.pane(-1, c.x(1.56), c.x(0.48), PANE);
  sidePanel(c, "driver's window", "frame", -1, 1.0, 1.03, SILL + 0.1, 2.26, 0.032);
  c.d.fit("front hatch", c.x(1.1), () => {
    const line: Pt[] = [[0.88, 0.33], [0.92, 0.62], [1.06, 0.86], [1.32, 1.04]];
    for (let i = 0; i + 1 < line.length; i++) {
      const [[a, y0], [b, y1]] = [line[i]!, line[i + 1]!];
      const p = (u: number, y: number): Vec3 => [c.x(u), y, -(halfWidth(c.frame.section, y) + 0.007)];
      c.m().facets("seam", [p(a, y0), p(a + 0.014, y0), p(b + 0.014, y1), p(a, y0), p(b + 0.014, y1), p(b, y1)], [0, 0, -1]);
    }
  });
  // the engine stands in the left rear corner behind louvres; the electric bus has a plain panel there
  const [t0, t1] = L.tower;
  if (o.drive !== "electric") {
    sidePanel(c, "side louvres", "grille", -1, t0, t1, SILL + 0.07, 2.3, 0.012);
    for (let i = 0; i < 12; i++) sidePaint(c, "side louvres", "slat", -1, t0 + 0.03, t1 - 0.03, SILL + 0.11 + i * 0.079, SILL + 0.148 + i * 0.079, 0.017);
  }
  hatchLine(c, -1, t0, t1, 0.42, 1.08);
  sidePanel(c, "side route display", "sign", 1, 3.3, 4.4, BELT + 0.07, BELT + 0.27, 0.02);
  sidePanel(c, "side route display", "signText", 1, 3.42, 4.28, BELT + 0.13, BELT + 0.21, 0.025);
}

// --- the roof -------------------------------------------------------------------------------

/** The fairing's crown along the bus, [u, height], one line per body: what tells the drives apart. */
function crowns(o: UrbinoLook): Pt[][] {
  const nose: Pt[] = [[0.46, 2.87], [1.1, 2.97], [1.9, 3.02]];
  if (o.length === "12") return [[...nose, ...({
    diesel: [[2.4, 3.03], [2.75, 2.94], [7.7, 2.94], [8.35, 3.02]],
    cng: [[3.3, 3.03], [4.1, 3.27], [4.6, 3.33], [7.6, 3.33], [8.3, 3.22], [8.9, 3.02]],
    electric: [[2.5, 3.04], [3.1, 3.25], [7.9, 3.25], [8.7, 3.02]],
  } as Record<UrbinoDrive, Pt[]>)[o.drive], [11.7, 3.0], [11.9, 2.96]]];
  const back = (h: number): Pt[] => [[11.24, h], [17.7, h - 0.02], [17.9, h - 0.06]];
  return ({
    diesel: [[...nose, [2.4, 3.03], [2.75, 2.94], [9.49, 2.94]], back(3.0)],
    cng: [[...nose, [4.7, 3.03], [5.5, 3.27], [6.0, 3.33], [9.0, 3.33], [9.49, 3.27]], back(3.02)],
    electric: [[...nose, [2.6, 3.15], [9.49, 3.15]], back(3.15)],
  } as Record<UrbinoDrive, Pt[][]>)[o.drive];
}

/** The faceted fairing over the whole roof: coloured flanks leaning in, the top on them, closed at both ends. */
function fairing(c: CityCtx, line: readonly Pt[]): void {
  const [a, b] = [line[0]![0], line[line.length - 1]![0]];
  const top = Math.max(...line.map(([, y]) => y));
  c.d.roofItem(c.x(b), c.x(a + 0.5), -1.1, 1.1, ROOF - 0.05, Math.min(top, 3.02), "edge");
  if (top > 3.1) {
    const high = line.filter(([, y]) => y > 3.1).map(([u]) => u);
    c.d.roofItem(c.x(high[high.length - 1]!), c.x(high[0]!), -1.02, 1.02, 3.0, top, "edge");
  }
  c.d.fit("roof fairing", c.x((a + b) / 2), () => {
    const m = c.m();
    const rows = line.map(([u, y]): Vec3[] => {
      const half = (h: number): number => 1.195 - (h - EAVE) * 0.32;
      const right: Pt[] = [[1.195, EAVE + 0.004], [half(y - 0.05), y - 0.05], [half(y) - 0.09, y]];
      return [...right.map(([z, h]): Vec3 => [c.x(u), h, -z]), ...[...right].reverse().map(([z, h]): Vec3 => [c.x(u), h, z])];
    });
    const n: Vec3[] = [[0, 0.3, -1], [0, 1, -0.6], [0, 1, 0], [0, 1, 0.6], [0, 0.3, 1]];
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < 5; i++) {
      const [p, q, v, w] = [rows[j]![i]!, rows[j]![i + 1]!, rows[j + 1]![i + 1]!, rows[j + 1]![i]!];
      m.facets(i === 2 ? "roof" : "edge", [p, q, v, p, v, w], n[i]!);
    }
    for (const [row, e] of [[rows[0]!, 1], [rows[rows.length - 1]!, -1]] as const) m.facets("edge", row.slice(2).flatMap((q, i) => [row[0]!, row[i + 1]!, q]), [e, 0, 0]);
  });
}

/** What stands on the fairing: hatches and the air conditioner's fans, the electric bus's batteries, vents in the flanks at the tail. */
function roofGear(c: CityCtx, o: UrbinoLook, lines: readonly Pt[][]): void {
  const crown = (u: number): number => {
    const l = lines.find((q) => u >= q[0]![0] && u <= q[q.length - 1]![0])!;
    const i = l.findIndex(([v]) => v >= u);
    const [[a, p], [b, q]] = [l[Math.max(0, i - 1)]!, l[Math.max(1, i)]!];
    return p + ((u - a) / (b - a)) * (q - p);
  };
  const box = (group: string, mat: string, u0: number, u1: number, half: number, h: number): void => {
    const y = Math.max(crown(u0), crown(u1));
    const foot = Math.min(crown(u0), crown(u1)) - 0.02;
    c.d.fit(group, c.x((u0 + u1) / 2), () => {
      const p: Array<[number, number]> = [[c.x(u1), foot], [c.x(u0), foot], [c.x(u0) - 0.05, y + h], [c.x(u1) + 0.05, y + h]];
      c.m().sweep(mat, "z", p, -half, p, half);
    });
  };
  const long = o.length === "18";
  if (o.drive === "electric") {
    for (const [a, b] of long ? [[5.9, 7.4], [7.5, 9.0], [11.6, 13.0]] : [[3.5, 5.4], [5.5, 7.4]]) box("batteries", "slat", a!, b!, 0.72, 0.08);
  } else if (o.drive === "diesel") box("roof hatches", "seam", 5.4, 6.2, 0.4, 0.06);
  for (const u of long ? [3.4, 14.6] : [9.4]) {
    box("air conditioning", "slat", u, u + 1.4, 0.6, 0.06);
  }
}

// --- the bus ----------------------------------------------------------------------------------

/** One Urbino IV: its length, drive, colours, and what is written on it. */
export interface UrbinoLook {
  length: UrbinoLength;
  drive: UrbinoDrive;
  livery: Record<string, string>;
  /** The cove over the windows carries a field of the livery's colour. */
  cove: boolean;
  number: string;
  /** The name on the tail. */
  name: string;
}

export function urbinoIv(o: UrbinoLook): WorldBusSpec {
  const L = LAYOUT[o.length];
  const long = L.bodies.length > 1;
  const lines = crowns(o);
  return {
    kind: "city", length: L.length, width: 2.55, height: ROOF, floor: FLOOR, belt: BELT, eave: EAVE, tumble: 0.082, roofEdge: 0.13,
    front: { from: 1.1, rake: 0.17, chamfer: [0.22, 0.24] }, rear: { from: 2.6, rake: 0.08, chamfer: [0.1, 0.14] },
    axles: L.axles.map((at, i) => ({ at, dual: i > 0, ...(i === L.axles.length - 1 ? { drive: true } : {}) })), wheelRadius: 0.48,
    ...(long ? { bodies: L.bodies } : {}),
    livery: {
      band: "#15181b", bellows: "#a0a3a2", housing: "#1b1d20", rearGlass: "#101316", glass: "#1d2429", lampRim: "#ccd1d5", seam: "#4a4f54", slat: "#5d6368", ink: "#33373b", sign: "#111315", signText: "#ff9a2e",
      ...o.livery,
    },
    paint: [
      [0.43, L.length - 0.1, FLOOR, SKIRT, "skirt"], [0.43, L.length - 0.1, SKIRT, LINE, "waist"], [0.43, L.length - 0.1, LINE, SILL, "line"],
      [-1, L.length + 1, SILL, EAVE, "band"], [-1, L.length + 1, EAVE, 3, "edge"],
      [-1, 0.43, FLOOR, SILL, "band"], [L.length - 0.1, L.length + 1, FLOOR, SILL, "band"],
    ],
    pane: PANE, windows: [], pitch: 1.4,
    door: DOOR, doors: L.doors.map(([a, b]) => [a, b] as const),
    screen: { y0: 1.1, y1: 2.32, half: 1.18 }, lamps: { kind: "corner", y0: 0.4, y1: 0.62 }, back: { window: [1.7, 2.62, 1.1], lamps: 0.57 },
    mirrors: "none", displays: false, detail: true,
    ...(long ? { bellows: { profile: [[-1.2, 0.4], [1.2, 0.4], [1.2, 2.4], [1.1, 2.72], [0, 2.8], [-1.1, 2.72], [-1.2, 2.4]] as Array<[number, number]>, folds: 11, depth: 0.05 } } : {}),
    faces: { front: front(o), rear: rear(o) },
    extras: (c, s) => {
      c.d.endPaint(1, FLOOR, 0.55, "bumper");
      c.d.endPaint(1, 0.55, 1.03, "nose");
      c.d.endPaint(-1, FLOOR, 0.6, "tailBumper");
      c.d.endPaint(-1, 0.74, 1.5, "lid");
      sides(c, s, o);
      for (const l of lines) fairing(c, l);
      roofGear(c, o, lines);
      hungMirror(c, 1, { y: 2.56, from: 0.44, fwd: 0.3, w: 0.22, h: 0.5, r: 0.08 });
      hungMirror(c, -1, { y: 2.5, from: 0.44, fwd: 0.06, w: 0.22, h: 0.5, r: 0.08 });
    },
  };
}
