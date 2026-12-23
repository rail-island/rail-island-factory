// The body of the UIC-Z coaches (uicZCoach.ts), measured on the photographs in
// assets/uic-z-coach. It draws a `LiveryCoachSpec` as liveryCoach.ts does, but with what tells
// this coach from the others: a round arched roof with beads along it, running full height to a
// flat dark end wall under a brow; round rubber gangway tubes with a roller across their heads;
// rectangular tail lamps set into the rounded corners; flush windows in a rubber line; a skirt
// between the bogies and aprons beside the plug doors.
// Measured (metres over the rail): sides 2.84 apart, the eave at 3.2 and the crown at 4.0, the
// paint's foot at 0.87, doors and aprons down to 0.5, the skirt to 0.4, the end walls 0.2 inside
// the coupling plane with their foot at 1.17. Source coordinates as in csdCoachParts.ts.

import type { MeshBuilder } from "./meshBuilder.ts";
import { ngon, type Ring, type Vec3 } from "./meshCore.ts";
import { block, side } from "./vehicleParts.ts";
import { Coach, halfWidth, lerp, px, sectionHalf, type Box, type Pt, type Volume } from "./csdCoachParts.ts";
import { coachWindow } from "./coachCabin.ts";
import { emblem } from "./cd163.ts";
import { letters, wordWidth } from "./letters.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import { liveryCoachLod } from "./lodTrams.ts";
import type { BodyGeo, LiveryCoachSpec } from "./liveryCoach.ts";
import { archSection, boxPoly, clip, decal, fan, inset, rounded, skin } from "./cdYCoachBody.ts";
import { endName, fpx, headstock, mirror, sides, sideName, type PxBox } from "./csdCoaches.ts";
import { fiatBogie, twinSpringBogie } from "./uicZBogies.ts";

/** Lettering standing on the side: its text, its centre x and foot y, its height and material. */
export interface SideText {
  text: string;
  x: number;
  y: number;
  h: number;
  mat: string;
}

/** What the UIC-Z body adds to the shared livery spec. */
export interface ZDetails {
  /** The flat end walls and the inside of the gangway recess. */
  endMat: string;
  /** The window frame, from its outer edge in: material and width. */
  rings: Array<[string, number]>;
  /** The windows (numbered from 1) with an opening light in their top quarter. */
  topLights: { right: number[]; left: number[] };
  /** The aprons beside the doors, 0.5 to 0.87 m. */
  apron: string;
  /** A dining car's roof: no beads, seams across it instead, hatches on the crown (x0, x1, half width) and louvres on the shoulder (x0, x1). */
  dining?: { seams: number[]; hatches: Array<[number, number, number]>; louvres: Array<[number, number]> };
  bogie: "twin" | "fiat";
  /** The class sign: a lined box with the numeral, pictograms and seat numbers; the bare numeral over its pictograms. */
  sign: "boxed" | "bare";
  /** Two small pictograms under a bare numeral. */
  pictograms?: boolean;
  /** The class sign's lines. */
  signLine: string;
  /** Square handles in a light plate (RegioJet) in place of the two upright slots. */
  squareHandles?: string;
  /** Lettering low on the door leaf. */
  doorText?: { text: string; mat: string; y: number };
  /** An upright handrail on the corner beside each door. */
  cornerRail?: string;
  /** Air grilles in the lower side: x0, y0, x1, y1. */
  grilles?: { right: Array<[number, number, number, number]>; left: Array<[number, number, number, number]> };
  /** Small service flaps in the lower side: x, y of the centre. */
  flaps: { right: Pt[]; left: Pt[] };
  /** What stands before the running number ("CZ-CD "). */
  owner: string;
  /** Round tail lamps on the end wall beside the gangway (DB Bpmz) in place of the corner ones. */
  roundLamps?: boolean;
  /** Small lettering on both sides, its x from the reader's left end. */
  smallText?: SideText;
  /** Lettering in the stripe's gap ("Bordrestaurant"). */
  stripeText?: { right: SideText; left: SideText };
}

const HALF = 1.42;
const FOOT = 0.87;
const EAVE = 3.2;
const CROWN = 4.0;
/** The foot of the end wall and of the corners over the buffers. */
const NOTCH = 1.17;
/** Where the corner's rounding begins and where the end wall stands, from the coupling plane; the wall inside the brow. */
const RIM = 0.36;
const WALL = 0.2;
const INNER = 0.255;
/** How far the corner's rounding draws the outline in. */
const DRAW = 0.14;
/** The roof's arch: a superellipse of this power, in this many facets a half. */
const POWER = 2.2;
const FACETS = 8;

/** The arch over half width `h` from `y0` to `y1`, from its +z foot to the crown. */
const arch = (h: number, y0: number, y1: number, n: number): Pt[] =>
  Array.from({ length: n + 1 }, (_, k): Pt => {
    const a = (k / n) * (Math.PI / 2);
    return [k === n ? 0 : h * Math.pow(Math.cos(a), 2 / POWER), k === 0 ? y0 : k === n ? y1 : y0 + (y1 - y0) * Math.pow(Math.sin(a), 2 / POWER)];
  });

/** The body of a coach `length` over its buffers; `n` facets a half of the roof. */
export function zBody(length: number, n = FACETS): BodyGeo {
  return {
    length,
    section: archSection([[HALF, FOOT]], arch(HALF, EAVE, CROWN, n)),
    plan: [[WALL, 1.36], [1.65, HALF], [length - 1.65, HALF], [length - WALL, 1.36]],
    top: [[WALL, 3.86], [RIM, CROWN], [length - RIM, CROWN], [length - WALL, 3.86]],
    bottom: [[RIM, NOTCH], [0.47, FOOT], [length - 0.47, FOOT], [length - RIM, NOTCH]],
    // the bogies 19.0 m apart (19.5 m under the longer dining car)
    bogies: length > 26.5 ? [3.7, 23.2] : [3.7, 22.7],
    canvas: 4,
  };
}

/** The convex polygon `poly` in space cut to lo <= y <= hi. */
function cutLevel(poly: Vec3[], lo: number, hi: number): Vec3[] {
  const cut = (ring: Vec3[], h: number, sign: number): Vec3[] => ring.flatMap((a, i): Vec3[] => {
    const b = ring[(i + 1) % ring.length]!;
    const [da, db] = [sign * (a[1] - h), sign * (b[1] - h)];
    const out = da >= -1e-9 ? [a] : [];
    const f = da / (da - db);
    if ((da > 1e-9 && db < -1e-9) || (da < -1e-9 && db > 1e-9)) out.push([a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1]), a[2] + f * (b[2] - a[2])]);
    return out;
  });
  return cut(cut(poly, lo, 1), hi, -1);
}

/** The four strips `t` wide along the inside of box b. */
const outlineOf = (b: Box, t: number): Box[] => [
  { ...b, x1: b.x0 + t }, { ...b, x0: b.x1 - t }, { x0: b.x0 + t, x1: b.x1 - t, y0: b.y1 - t, y1: b.y1 }, { x0: b.x0 + t, x1: b.x1 - t, y0: b.y0, y1: b.y0 + t },
];

/** A window flush with the side: rounded rings of rubber and frame, the pane between them, the bar of an opening top light. */
function flushWindow(c: Coach, v: Volume, s: number, b: Box, pane: string, rings: Array<[string, number]>, topLight: boolean): void {
  const m = c.m;
  const P = (p: Pt, d: number) => skin(c, v, s, p[0], p[1], d);
  const mid: Pt = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
  const proud = 0.011;
  const wall = (mat: string, p: Pt, q: Pt) =>
    m.facets(mat, [P(p, proud), P(q, proud), P(q, -0.002), P(p, proud), P(q, -0.002), P(p, -0.002)], [(p[0] + q[0]) / 2 - mid[0], (p[1] + q[1]) / 2 - mid[1], 0]);
  let at = 0;
  let line = rounded(b, 0.13);
  m.scope("frame", () => {
    rings.forEach(([mat, w], k) => {
      at += w;
      const next = rounded(inset(b, at), 0.13 - at * 0.6);
      line.forEach((a, i) => {
        const j = (i + 1) % line.length;
        m.facets(mat, [P(a, proud), P(line[j]!, proud), P(next[j]!, proud), P(a, proud), P(next[j]!, proud), P(next[i]!, proud)], [0, 0, s]);
        if (k === 0) wall(mat, a, line[j]!);
      });
      line = next;
    });
  });
  // the pane meets the frame's inner edge and lies 2 mm deeper in its middle
  m.scope("glass", () => m.facets(pane, line.flatMap((a, i) => [P(mid, 0.009), P(a, proud), P(line[(i + 1) % line.length]!, proud)]), [0, 0, s]));
  const g = inset(b, at);
  coachWindow(c, s, g);
  if (!topLight) return;
  const y = g.y0 + (g.y1 - g.y0) * 0.74;
  const bar = rings[rings.length - 1]![0];
  m.scope("top light", () => c.sidePanel(v, bar, s, { x0: g.x0 - 0.01, x1: g.x1 + 0.01, y0: y, y1: y + 0.05 }, 0.0135, 0.012));
}

/** OBB's "Pflatsch" of 1974: two slanted strokes and the diagonal between them. */
const PFLATSCH: Ring[] = [
  [[-0.05, 0.08], [0.3, 0.08], [0.36, 0.22], [0.01, 0.22]],
  [[-0.36, -0.22], [0.01, -0.22], [0.07, -0.08], [-0.3, -0.08]],
  [[-0.1, -0.08], [0.07, -0.08], [0.1, 0.08], [-0.05, 0.08]],
];

/** One UIC-Z coach from its livery spec and its details. */
export function buildZCoach(spec: LiveryCoachSpec, det: ZDetails): { m: MeshBuilder; half: number } {
  const geo = spec.body;
  const H = geo.canvas;
  const L = geo.length;
  const c = new Coach(spec.palette, L / 2);
  const m = c.m;
  // the body proper stops where the corner's rounding begins
  const plan: Pt[] = [[RIM, lerp(geo.plan, RIM)], ...geo.plan.filter((p) => p[0] > RIM && p[0] < L - RIM), [L - RIM, lerp(geo.plan, L - RIM)]];
  const body: Volume = { name: "body", section: geo.section, plan, ...(geo.bottom ? { bottom: geo.bottom } : {}), bands: spec.bands };
  body.openings = sides.flatMap((s) => (s > 0 ? spec.right : spec.left).doors.map((d) => c.doorOpening(s, px(d.box, H))));
  const hw0 = halfWidth(body);
  const roofMat = spec.bands[spec.bands.length - 1]![2];
  const roofLine = geo.section.filter((p) => p[1] >= EAVE - 1e-9).sort((a, b) => b[0] - a[0]);
  const skinZ = (x: number, y: number) => (sectionHalf(body.section, y) * lerp(body.plan, x)) / hw0;
  /** The outline at the corner's start, drawn in by d (the foot keeps its height). */
  const outline = (d: number): Pt[] => {
    const k = lerp(body.plan, RIM) / hw0;
    const r = geo.section.map(([z, y]): Pt => [z * k, Math.max(y, NOTCH)]);
    const n = r.length;
    return r.map(([z, y], i) => {
      if (y < EAVE + 1e-9) return [z - Math.sign(z) * d, y];
      const [p, q] = [r[(i + n - 1) % n]!, r[(i + 1) % n]!];
      const t: Pt = [q[0] - p[0], q[1] - p[1]];
      const len = Math.hypot(t[0], t[1]);
      return [z - (t[1] / len) * d, y + (t[0] / len) * d];
    });
  };
  /** The roof outline's unit normals (z, y), a corner's halfway between its two sides'. */
  const roofN = roofLine.map((_, j): Pt => {
    const [a, b] = [roofLine[Math.max(0, j - 1)]!, roofLine[Math.min(roofLine.length - 1, j + 1)]!];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[1] - a[1]) / len, (a[0] - b[0]) / len];
  });
  /** A thin line of paint across the roof, `w` wide about source x. */
  const roofSeam = (x: number, w: number) => {
    const k = lerp(body.plan, x) / hw0;
    const at = (xx: number, j: number, d: number): Vec3 => [c.X(xx), roofLine[j]![1] + roofN[j]![1] * d, roofLine[j]![0] * k + roofN[j]![0] * d];
    const P = (xx: number, j: number): Vec3 => at(xx, j, 0.004);
    const [x0, x1] = [x - w / 2, x + w / 2];
    for (let j = 0; j + 1 < roofLine.length; j++) m.facets("roofSeam", [P(x0, j), P(x1, j), P(x1, j + 1), P(x0, j), P(x1, j + 1), P(x0, j + 1)], [0, roofN[j]![1] + 0.1, roofN[j]![0] + roofN[j + 1]![0]]);
    // its two edges down to the skin
    for (const [xx, e] of [[x0, -1], [x1, 1]] as Pt[]) for (let j = 0; j + 1 < roofLine.length; j++) m.facets("roofSeam", [P(xx, j), P(xx, j + 1), at(xx, j + 1, -0.003), P(xx, j), at(xx, j + 1, -0.003), at(xx, j, -0.003)], [e, 0, 0]);
  };
  /** A bead along the roof on the middle of its facet j, from x0 to x1: a flat top between two dark flanks. */
  const bead = (j: number, x0: number, x1: number) => {
    const [a, b] = [roofLine[j]!, roofLine[j + 1]!];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const t: Pt = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    const nn: Pt = [t[1], -t[0]];
    const mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const at = (x: number, u: number, d: number): Vec3 => [c.X(x), mid[1] + t[1] * u + nn[1] * d, mid[0] + t[0] * u + nn[0] * d];
    const [w, top, h] = [0.036, 0.02, 0.022];
    const quad = (mat: string, p: Vec3, q: Vec3, r: Vec3, o: Vec3, n: Vec3) => m.facets(mat, [p, q, r, p, r, o], n);
    const bandAt = spec.bands.find(([y0, y1]) => mid[1] >= y0 && mid[1] < y1);
    quad(bandAt ? bandAt[2] : roofMat, at(x0, -top, h), at(x1, -top, h), at(x1, top, h), at(x0, top, h), [0, nn[1], nn[0]]);
    for (const e of [-1, 1]) quad("roofSeam", at(x0, e * w, -0.002), at(x1, e * w, -0.002), at(x1, e * top, h), at(x0, e * top, h), [0, nn[1] * 0.3 + e * t[1], nn[0] * 0.3 + e * t[0]]);
    for (const [x, e] of [[x0, -1], [x1, 1]] as Pt[]) quad("roofSeam", at(x!, -w, -0.002), at(x!, w, -0.002), at(x!, top, h), at(x!, -top, h), [e!, 0, 0]);
  };

  m.scope("body", () => {
    c.volume(body);
    m.scope("roof seams", () => {
      for (const x of det.dining ? det.dining.seams : [1.3, L - 1.3]) roofSeam(x, 0.03);
    });
    if (!det.dining)
      m.scope("roof beads", () => {
        // the beads start staggered behind the smooth end of the roof
        const n = roofLine.length - 1;
        for (let j = 2; j < n - 2; j++) {
          const from = 1.68 + 0.13 * (Math.min(j, n - 1 - j) % 3);
          bead(j, from, L - from);
        }
      });
    for (const s of sides)
      m.scope(sideName(s), () => {
        const sp = s > 0 ? spec.right : spec.left;
        const rect = (mat: string, b: Box, proud: number) => decal(c, body, mat, s, boxPoly(b), proud);
        // paint leaves the doorways open: the leaves carry their own
        const paint = (mat: string, poly: Pt[], proud: number) => {
          let rest: Pt[][] = [poly];
          for (const d of sp.doors) {
            const b = px(d.box, H);
            rest = rest.flatMap((q): Pt[][] => {
              const mid = clip(q, 0, b.x0, b.x1);
              return [clip(q, 0, -1, b.x0), clip(q, 0, b.x1, L + 1), clip(mid, 1, 0, b.y0), clip(mid, 1, b.y1, 9)].filter((t) => t.length > 2 && Math.max(...t.map((k) => k[0])) - Math.min(...t.map((k) => k[0])) > 1e-6 && Math.max(...t.map((k) => k[1])) - Math.min(...t.map((k) => k[1])) > 1e-6);
            });
          }
          for (const q of rest) decal(c, body, mat, s, q, proud);
        };
        /** A framed air grille of upright slats. */
        const grille = (b: Box) => {
          for (const q of outlineOf(b, 0.018)) rect("seam", q, 0.003);
          const g = inset(b, 0.07);
          rect("louvre", g, 0.003);
          const n = Math.max(4, Math.round((g.x1 - g.x0) / 0.06));
          const w = (g.x1 - g.x0) / n;
          for (let k = 0; k < n; k++) rect("slat", { x0: g.x0 + (k + 0.22) * w, x1: g.x0 + (k + 0.72) * w, y0: g.y0 + 0.02, y1: g.y1 - 0.02 }, 0.006);
        };
        if (sp.paint?.length)
          m.scope("paint", () => {
            for (const p of sp.paint!) paint(p.mat, "box" in p ? boxPoly(px(p.box, H)) : p.poly.map(([u, v]): Pt => [u / 10, H - v / 10]), 0.0012 + 0.001 * (p.layer ?? 0));
          });
        const pictograms = (sp.paint ?? []).filter((p) => p.mat === "blue");
        if (pictograms.length)
          m.scope("pictograms", () => {
            // a white line and figure in each blue sign
            for (const p of pictograms) {
              if (!("box" in p)) continue;
              const b = px(p.box, H);
              const mx = (b.x0 + b.x1) / 2;
              for (const q of outlineOf(b, 0.018)) rect("white", q, 0.0035);
              rect("white", { x0: mx - 0.03, x1: mx + 0.03, y0: b.y0 + 0.045, y1: b.y1 - 0.045 }, 0.0035);
            }
          });
        m.scope("grilles", () => {
          for (const p of sp.paint ?? []) if (p.mat === "grille" && "box" in p) grille(px(p.box, H));
          if (det.grilles) for (const [x0, y0, x1, y1] of s > 0 ? det.grilles.right : det.grilles.left) grille({ x0, y0, x1, y1 });
        });
        sp.windows.forEach((w, i) => {
          const plain = typeof w[0] === "number";
          const bx = plain ? (w as PxBox) : (w as [PxBox, string])[0];
          m.scope(`window ${i + 1}`, () => flushWindow(c, body, s, px(bx, H), plain ? "glass" : "frosted", det.rings, (s > 0 ? det.topLights.right : det.topLights.left).includes(i + 1)));
        });
        if (sp.seams?.length)
          m.scope("seams", () => {
            for (const sb of sp.seams!) for (const q of outlineOf(px(sb, H), 0.02)) rect("seam", q, 0.0045);
          });
        sp.doors.forEach((d, i) =>
          m.scope(`door ${i + 1}`, () => {
            const b = px(d.box, H);
            const near = b.x0 < L / 2 ? 1 : -1; // toward the car's middle
            const v = typeof d.paint === "string" ? body : { ...body, bands: d.paint };
            const leafPaint = (bb: Box) => {
              const list: Array<[number, number, string]> = typeof d.paint === "string" ? [[bb.y0, bb.y1, d.paint]] : d.paint;
              for (const [y0, y1, mat] of list) if (Math.min(y1, bb.y1) - Math.max(y0, bb.y0) > 1e-6) c.sidePanel(v, mat, s, { ...bb, y0: Math.max(y0, bb.y0), y1: Math.min(y1, bb.y1) }, 0.01, 0.0055);
              const mid = (bb.x0 + bb.x1) / 2;
              if (det.squareHandles) {
                // one square handle in a plate, toward the car's end
                const hx = mid - near * 0.14;
                c.sidePanel(body, det.squareHandles, s, { x0: hx - 0.075, x1: hx + 0.075, y0: 1.38, y1: 1.6 }, 0.016, 0.005);
                c.sidePanel(body, "seam", s, { x0: hx - 0.05, x1: hx + 0.05, y0: 1.41, y1: 1.57 }, 0.0185, 0.0015);
                c.sidePanel(body, det.squareHandles, s, { x0: hx - 0.025, x1: hx + 0.05, y0: 1.44, y1: 1.54 }, 0.021, 0.0015);
              } else {
                // two upright recessed handles and the round lock beside them
                for (const hx of [mid - 0.2, mid + 0.12]) {
                  c.sidePanel(body, "steel", s, { x0: hx - 0.032, x1: hx + 0.032, y0: 1.36, y1: 1.58 }, 0.0145, 0.004);
                  c.sidePanel(body, "seam", s, { x0: hx - 0.015, x1: hx + 0.015, y0: 1.39, y1: 1.55 }, 0.017, 0.0015);
                }
                decal(c, body, "seam", s, ngon(8, 0.024, 0, mid + 0.25, 1.49), 0.0125);
              }
              if (det.doorText) {
                const t = det.doorText;
                const [h, w, gap] = [0.075, 0.05, 0.014];
                const width = strokeWidth(t.text, w, gap);
                c.m.facets(t.mat, strokeText(t.text, c.X(mid) - (s * width) / 2, t.y, h, w, gap, s < 0, 0.012).map(([u, q]): Vec3 => [u, q, s * (skinZ(u + c.centre, q) + 0.0125)]), [0, 0, s]);
              }
            };
            c.door(v, s, b, "bands", {
              ...(d.opens ? { opens: d.opens } : {}),
              leafPaint,
              leafWork: (cut) => d.glass.forEach((g, k) => {
                const w = cut(px(g, H));
                if (w) c.m.scope(`window ${k + 1}`, () => c.window(body, s, w, { fw: 0.04, frame: "rubber", round: 0.13 }));
              }),
            });
            // the dark gutter over the door, from the corner to past it
            m.scope("gutter", () => c.sidePanel(body, "seam", s, near > 0 ? { x0: 0.38, x1: 2.1, y0: 3.225, y1: 3.255 } : { x0: L - 2.1, x1: L - 0.38, y0: 3.225, y1: 3.255 }, 0.022, 0.03));
            // the opening buttons on the corner beside the door
            m.scope("door buttons", () => {
              const bx = near > 0 ? 0.43 : L - 0.43;
              rect("buttonPlate", { x0: bx - 0.036, x1: bx + 0.036, y0: 1.36, y1: 1.66 }, 0.005);
              decal(c, body, "buttonGreen", s, ngon(8, 0.028, 0, bx, 1.57), 0.008);
              decal(c, body, "buttonRed", s, ngon(8, 0.028, 0, bx, 1.46), 0.008);
            });
            if (det.cornerRail)
              m.scope("corner rail", () => {
                const x = near > 0 ? 0.485 : L - 0.485;
                const z = skinZ(x, 1.5);
                const pts: Vec3[] = [[c.X(x), 0.98, s * z], [c.X(x), 1.04, s * (z + 0.045)], [c.X(x), 1.86, s * (z + 0.045)], [c.X(x), 1.92, s * z]];
                for (let k = 0; k < 3; k++) m.rod(det.cornerRail!, pts[k]!, pts[k + 1]!, 0.016, 6);
              });
          }),
        );
        if (sp.signs?.length)
          m.scope("class marks", () => {
            /** A bold numeral centred on x, its foot at y. */
            const numeral = (text: string, x: number, y: number, h: number, mat: string) => {
              const style = { width: 0.66, weight: 0.17 };
              const width = wordWidth(text, h, style);
              const z = s * (skinZ(x, y + h / 2) + 0.0045);
              m.facets(mat, letters(text, c.X(x) - (s * width) / 2, y, h, s < 0, style).map(([u, q]): Vec3 => [u, q, z]), [0, 0, s]);
            };
            for (const g of sp.signs!) {
              const b = px(g.box, H);
              const mx = (b.x0 + b.x1) / 2;
              if (det.sign === "bare") {
                numeral(g.text, mx, b.y0, b.y1 - b.y0, g.mat);
                // the small pictograms under it
                if (det.pictograms) for (const k of [-1, 1]) rect(g.mat, { x0: mx + k * 0.075 - 0.035, x1: mx + k * 0.075 + 0.035, y0: b.y0 - 0.17, y1: b.y0 - 0.11 }, 0.0035);
                continue;
              }
              const f = { x0: b.x0 + 0.02, x1: b.x1 - 0.02, y0: b.y0 - 0.1, y1: b.y1 };
              for (const q of outlineOf(f, 0.014)) rect(det.signLine, q, 0.0035);
              numeral(g.text, mx, b.y0 + 0.24, b.y1 - b.y0 - 0.29, g.mat);
              rect(det.signLine, { x0: f.x0 + 0.014, x1: f.x1 - 0.014, y0: b.y0 + 0.18, y1: b.y0 + 0.194 }, 0.0035);
              rect(g.mat, { x0: mx - 0.07, x1: mx - 0.01, y0: b.y0 + 0.07, y1: b.y0 + 0.14 }, 0.0035);
              rect(g.mat, { x0: mx + 0.02, x1: mx + 0.07, y0: b.y0 + 0.07, y1: b.y0 + 0.1 }, 0.0035);
              for (const k of [-1, 1]) rect(g.mat, { x0: mx + k * 0.06 - 0.04, x1: mx + k * 0.06 + 0.04, y0: b.y0 - 0.055, y1: b.y0 - 0.02 }, 0.0035);
            }
          });
        if (spec.emblem && sp.emblem)
          m.scope("emblem", () => {
            const b = px(sp.emblem!, H);
            const mat = spec.emblem!.mat;
            const z = s * (hw0 + 0.006);
            const mx = (b.x0 + b.x1) / 2;
            const my = (b.y0 + b.y1) / 2;
            if (spec.emblem!.kind === "cd") {
              const h = Math.min(0.38, b.y1 - b.y0);
              const us = emblem(0, 0, h, false).map((q) => q[0]);
              const w = Math.max(...us) - Math.min(...us);
              // read left to right from outside: toward +x on the +z side, toward -x on the -z side
              m.facets(mat, emblem(c.X(mx) - (s * w) / 2, my - h / 2, h, s < 0).map(([u, vv]): Vec3 => [u, vv, z]), [0, 0, s]);
              return;
            }
            if (spec.emblem!.kind === "obb") {
              const k = (b.y1 - b.y0) / 0.44;
              for (const q of PFLATSCH) m.facets(mat, fan(q.map(([u, v]): Vec3 => [c.X(mx) + s * u * k, my + v * k, z])), [0, 0, s]);
              return;
            }
            // DB: the plate, its rounded frame and the letters a millimetre further out
            const z2 = z + s * 0.0015;
            const flat = (pts: Pt[], zz: number): Vec3[] => pts.map(([x, y]): Vec3 => [c.X(x), y, zz]);
            m.facets(spec.emblem!.plate ?? "plate", fan(flat(rounded(b, 0.05, 2), z)), [0, 0, s]);
            const h = b.y1 - b.y0;
            const [out, inn] = [flat(rounded(inset(b, 0.012), 0.045, 2), z2), flat(rounded(inset(b, 0.012 + h * 0.1), 0.03, 2), z2)];
            out.forEach((p, i) => {
              const j = (i + 1) % out.length;
              m.facets(mat, [p, out[j]!, inn[j]!, p, inn[j]!, inn[i]!], [0, 0, s]);
            });
            const lh = h * 0.52;
            const lw = (b.x1 - b.x0) * 0.27;
            const width = strokeWidth("DB", lw, lw * 0.18);
            m.facets(mat, strokeText("DB", c.X(mx) - (s * width) / 2, my - lh / 2, lh, lw, lw * 0.18, s < 0, lh * 0.19).map(([u, vv]): Vec3 => [u, vv, z2]), [0, 0, s]);
          });
        const st = det.stripeText ? (s > 0 ? det.stripeText.right : det.stripeText.left) : undefined;
        if (st)
          m.scope("stripe lettering", () => {
            const [w, gap] = [st.h * 0.52, st.h * 0.1];
            const width = strokeWidth(st.text, w, gap);
            const z = s * (skinZ(st.x, st.y) + 0.0045);
            m.facets(st.mat, strokeText(st.text, c.X(st.x) - (s * width) / 2, st.y, st.h, w, gap, s < 0, st.h * 0.13).map(([u, q]): Vec3 => [u, q, z]), [0, 0, s]);
          });
        if (det.smallText)
          m.scope("small lettering", () => {
            const t = det.smallText!;
            const x = s > 0 ? t.x : L - t.x;
            const [w, gap] = [t.h * 0.6, t.h * 0.2];
            const z = s * (skinZ(x, t.y) + 0.0045);
            m.facets(t.mat, strokeText(t.text, c.X(x) - (s * strokeWidth(t.text, w, gap)) / 2, t.y, t.h, w, gap, s < 0, t.h * 0.12).map(([u, q]): Vec3 => [u, q, z]), [0, 0, s]);
          });
        m.scope("running number", () => c.inscription(body, s, sp.numberAt / 10, [{ text: det.owner + spec.number, y: spec.numberY, h: 0.1 }], 0.005, spec.numberMat));
        m.scope("service marks", () => {
          // the small table of brake weights and lengths toward the reader's right, and the jacking signs over the bogies
          const x = s > 0 ? L * 0.72 : L * 0.28;
          for (let k = 0; k < 4; k++) rect(spec.numberMat, { x0: x + k * 0.26 - 0.5, x1: x + k * 0.26 - 0.3, y0: 0.97, y1: 1.03 }, 0.0045);
          for (const b of geo.bogies) rect(spec.numberMat, { x0: b - 0.05, x1: b + 0.05, y0: 0.93, y1: 0.97 }, 0.0045);
          for (const [fx, fy] of s > 0 ? det.flaps.right : det.flaps.left) {
            const b = { x0: fx - 0.1, x1: fx + 0.1, y0: fy - 0.11, y1: fy + 0.11 };
            for (const q of outlineOf(b, 0.012)) rect("seam", q, 0.003);
            rect("steel", { x0: fx - 0.05, x1: fx + 0.05, y0: fy - 0.055, y1: fy + 0.055 }, 0.003);
          }
        });
        m.scope("aprons", () => {
          for (const e of [-1, 1]) {
            const X = (d: number) => (e < 0 ? d : L - d);
            const door = sp.doors.map((d) => px(d.box, H)).find((b) => (b.x0 < L / 2 ? -1 : 1) === e);
            // the plate from the corner to the bogie, its inner edge slanted; the door's leaf interrupts it
            const whole: Pt[] = [[X(0.43), 0.5], [X(1.98), 0.5], [X(2.26), 0.9], [X(0.43), 0.9]];
            const parts = door ? [clip(whole, 0, 0, door.x0), clip(whole, 0, door.x1, L)] : [whole];
            // a doorless end's underframe behind it (under a door it is the step well)
            if (!door) block(m, "underframe", Math.min(c.X(X(0.45)), c.X(X(1.9))), Math.max(c.X(X(0.45)), c.X(X(1.9))), 0.52, 0.86, ...side(s, 0.98, 1.3));
            for (const q of parts) {
              if (q.length < 3) continue;
              for (const piece of [clip(q, 0, 0, 1.65), clip(q, 0, 1.65, L - 1.65), clip(q, 0, L - 1.65, L)]) if (piece.length > 2) m.slab(det.apron, piece.map(([x, y]): Vec3 => [c.X(x), y, s * ((HALF * lerp(body.plan, x)) / hw0 - 0.002)]), [0, 0, -s * 0.045]);
            }
          }
        });
        if (det.dining)
          m.scope("roof louvres", () => {
            for (const [x0, x1] of det.dining!.louvres) {
              const [y0, y1] = [3.44, 3.66];
              c.sidePanel(body, "louvre", s, { x0, x1, y0, y1 }, 0.012, 0.03);
              for (let k = 0; k < 4; k++) c.sidePanel(body, roofMat, s, { x0: x0 + 0.03, x1: x1 - 0.03, y0: y0 + 0.02 + (k * (y1 - y0 - 0.03)) / 4, y1: y0 + 0.02 + ((k + 0.5) * (y1 - y0 - 0.03)) / 4 }, 0.022, 0.014);
            }
          });
      });
  });

  for (const e of [-1, 1])
    m.scope(endName(e), () => {
      /** Factory x at distance d from the coupling plane. */
      const E = (d: number) => c.X(e > 0 ? L - d : d);
      const X0 = (d: number, dd: number): [number, number] => (E(d) < E(dd) ? [E(d), E(dd)] : [E(dd), E(d)]);
      const fb = (b: PxBox): Box => (e > 0 ? mirror(fpx(b, H)) : fpx(b, H));
      const rightHand = -e; // the z side on the reader's right, facing this end
      const cornerZ = lerp(body.plan, RIM);
      /** The wall inside the brow as a flat volume, for the door laid on it. */
      const wallV: Volume = { name: "wall", section: geo.section, plan: [[INNER, 1.2], [L - INNER, 1.2]], bands: spec.bands };
      /** A flat patch on the wall at distance d: z0..z1 by y0..y1, `proud` off it. */
      const patch = (mat: string, d: number, z0: number, z1: number, y0: number, y1: number, proud: number, thick = 0) => {
        const [a, b] = [Math.min(z0, z1), Math.max(z0, z1)];
        if (thick) return block(m, mat, ...X0(d - proud, d - proud + thick), y0, y1, a, b);
        const x = E(d - proud);
        m.facets(mat, [[x, y0, a], [x, y0, b], [x, y1, b], [x, y0, a], [x, y1, b], [x, y1, a]], [e, 0, 0]);
      };
      m.scope("end wall", () => {
        const steps = [0, 22.5, 45, 67.5, 90].map((g) => (g * Math.PI) / 180);
        const rings = steps.map((a) => ({ x: E(RIM - (RIM - WALL) * Math.sin(a)), r: outline(DRAW * (1 - Math.cos(a))) }));
        const last = rings[rings.length - 1]!;
        const n = last.r.length;
        for (const [y0, y1, mat] of spec.bands)
          for (let k = 0; k + 1 < rings.length; k++) {
            const [A, B] = [rings[k]!, rings[k + 1]!];
            A.r.forEach((p, i) => {
              const j = (i + 1) % n;
              const q = A.r[j]!;
              const quad: Vec3[] = [[A.x, p[1], p[0]], [A.x, q[1], q[0]], [B.x, B.r[j]![1], B.r[j]![0]], [B.x, B.r[i]![1], B.r[i]![0]]];
              const cut = cutLevel(quad, y0, y1);
              if (cut.length > 2) m.facets(mat, fan(cut), [0.2 * e, (p[1] + q[1]) / 2 - 2.6, (p[0] + q[0]) / 2]);
            });
          }
        // the brow: the flat rim between the corner and an inner arch, deepest at the crown, and the wall inside it
        const foot = 1.03;
        const inner = archSection([[foot, NOTCH]], arch(foot, EAVE, 3.6, (n - 3) / 2));
        const at = (p: Pt, d: number): Vec3 => [E(d), p[1], p[0]];
        inner.forEach((p, i) => {
          const j = (i + 1) % n;
          const q = inner[j]!;
          m.facets(det.endMat, [at(last.r[i]!, WALL), at(last.r[j]!, WALL), at(q, WALL), at(last.r[i]!, WALL), at(q, WALL), at(p, WALL)], [e, 0, 0]);
          m.facets(det.endMat, [at(p, WALL), at(q, WALL), at(q, INNER), at(p, WALL), at(q, INNER), at(p, INNER)], [0, 2.6 - (p[1] + q[1]) / 2, -(p[0] + q[0]) / 2]);
        });
        m.facets(det.endMat, fan(inner.map((p) => at(p, INNER))), [e, 0, 0]);
      });
      m.scope("gangway", () => {
        // two upright rubber tubes, wider at their feet, and the roller across their heads
        for (const z of [-0.85, 0.85]) {
          const [low, tube] = [ngon(14, 0.128, 0, E(0.14), z), ngon(14, 0.118, 0, E(0.14), z)];
          m.loft("rubber", low, 1.18, tube, 1.36, false);
          m.prism("rubber", tube, 1.36, 3.22, false);
          m.cap("rubber", low, 1.18, false);
        }
        const roll = ngon(14, 0.128, 0, E(0.138), 3.31);
        m.sweep("rubber", "z", roll, -1.05, roll, 1.05);
        for (const s of sides) {
          const hub = ngon(10, 0.05, 0, E(0.138), 3.31);
          m.sweep("steel", "z", hub, s * 1.05, hub, s * 1.075);
        }
      });
      m.scope("gangway cover", () => {
        const sheet: Pt[] = [[E(INNER), 3.52], [E(INNER), 3.55], [E(0.1), 3.465], [E(0.1), 3.435]];
        m.sweep("rubber", "z", sheet, -0.9, sheet, 0.9);
        // the inner frame between the tubes and the door
        for (const z of [-1, 1]) block(m, "rubber", ...X0(0.13, INNER + 0.01), 1.19, 3.2, ...side(z, 0.63, 0.7));
        block(m, "rubber", ...X0(0.16, INNER + 0.01), 3.12, 3.19, -0.63, 0.63);
      });
      m.scope("end door", () => {
        const b = fb(spec.end.door);
        c.door(wallV, e, b, spec.endDoor, { end: true });
        const put = (mat: string, bb: Box, r: number, proud: number) => m.facets(mat, fan(rounded(bb, r).map(([z, y]): Vec3 => [E(INNER - proud), y, z])), [e, 0, 0]);
        for (const [k, q] of spec.end.doorWindows.entries())
          m.scope(`window ${k + 1}`, () => {
            const wb = fb(q);
            m.scope("frame", () => put("rubber", wb, 0.09, 0.013));
            m.scope("glass", () => put("glass", inset(wb, 0.03), 0.07, 0.0145));
          });
        patch("seam", INNER, -0.012, 0.012, b.y0 + 0.03, b.y1 - 0.03, 0.0125);
        patch("handle", INNER, rightHand * 0.05, rightHand * 0.09, 2.0, 2.16, 0.04, 0.03);
      });
      m.scope("bridge plate", () => {
        block(m, "underframe", ...X0(0.05, INNER), 1.18, 1.21, -0.62, 0.62);
        // folded up before the doors, its upper corners cut
        const p: Pt[] = [[-0.56, 1.22], [0.56, 1.22], [0.56, 1.56], [0.47, 1.66], [-0.47, 1.66], [-0.56, 1.56]];
        m.slab("bridge", p.map(([z, y]): Vec3 => [E(0.12), y, z]), [-e * 0.025, 0, 0]);
      });
      m.scope("tail lamps", () => {
        for (const [k, z] of [-1, 1].entries())
          m.scope(`lamp ${k + 1}`, () => {
            const y = spec.end.lampY;
            if (det.roundLamps) {
              const [bezel, lens] = [ngon(12, 0.085, 0, z * 1.115, y), ngon(12, 0.062, 0, z * 1.115, y)];
              m.sweep("underframe", "x", bezel, E(WALL + 0.02), bezel, E(WALL - 0.035));
              m.sweep("lampRed", "x", lens, E(WALL - 0.035), lens, E(WALL - 0.045));
              return;
            }
            // a rectangular lens in its steel frame, laid across the corner's rounding
            const on = (deg: number): Pt => {
              const a = (deg * Math.PI) / 180;
              return [E(RIM - (RIM - WALL) * Math.sin(a)), cornerZ - DRAW * (1 - Math.cos(a))];
            };
            const [p, q] = [on(8), on(84)];
            const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
            const nn: Pt = [(e * Math.abs(q[1] - p[1])) / len, Math.abs(q[0] - p[0]) / len];
            const plate = (mat: string, trim: number, h: number, proud: number, deep: number) => {
              const at = (f: number, yy: number): Vec3 => [p[0] + (q[0] - p[0]) * f + nn[0] * proud, yy, z * (p[1] + (q[1] - p[1]) * f + nn[1] * proud)];
              m.slab(mat, [at(trim, y - h), at(1 - trim, y - h), at(1 - trim, y + h), at(trim, y + h)], [-nn[0] * deep, 0, -z * nn[1] * deep]);
            };
            plate("steel", 0, 0.15, 0.034, 0.08);
            plate("lampRed", 0.13, 0.118, 0.042, 0.007);
          });
      });
      m.scope("end fittings", () => {
        // a reflector under each lamp, the yellow warning triangle, the inspection table on the reader's left
        for (const z of [-1, 1]) patch("reflector", WALL, z * 1.115 - 0.035, z * 1.115 + 0.035, 1.72, 1.8, 0.008, 0.02);
        const zw = rightHand * 1.115;
        m.facets("warning", [[E(WALL - 0.005), 1.52, zw - 0.075], [E(WALL - 0.005), 1.52, zw + 0.075], [E(WALL - 0.005), 1.65, zw]], [e, 0, 0]);
        for (let k = 0; k < 3; k++) patch("table", WALL, -rightHand * 1.055, -rightHand * 1.17, 2.44 + k * 0.05, 2.465 + k * 0.05, 0.004);
        // the heating lead's box and the lead hanging from it
        const zr = rightHand * 1.12;
        block(m, "underframe", ...X0(0.13, WALL + 0.01), 1.24, 1.42, zr - 0.05, zr + 0.05);
        const lead: Vec3[] = [[E(0.16), 1.24, zr], [E(0.15), 0.72, zr], [E(0.14), 0.42, zr - rightHand * 0.12], [E(0.14), 0.42, zr - rightHand * 0.32], [E(0.2), 0.7, zr - rightHand * 0.44]];
        for (let k = 0; k + 1 < lead.length; k++) m.rod("rubber", lead[k]!, lead[k + 1]!, 0.024, 6);
      });
      m.scope("headstock", () => headstock(c, e, e > 0 ? L - WALL : WALL, 0.7, NOTCH + 0.01, 1.2));
      m.scope("buffers", () => {
        for (const [i, z] of [-0.875, 0.875].entries())
          m.scope(`buffer ${i + 1}`, () => {
            // the rectangular plate, its lower corner toward the coupling cut
            const s = Math.sign(z);
            const plate: Ring = [[0.3, 0.17], [0.3, -0.17], [-0.12, -0.17], [-0.28, -0.03], [-0.28, 0.17]].map(([a, y]): Pt => [z + s * a!, 1.0 + y!]);
            m.sweep("bufferPlate", "x", plate, E(0), plate, E(0.045));
            const [plunger, stock] = [ngon(10, 0.1, 0, z, 1), ngon(12, 0.145, 0, z, 1)];
            m.sweep("steel", "x", plunger, E(0.045), plunger, E(0.12));
            m.sweep("underframe", "x", stock, E(0.12), stock, E(WALL));
          });
      });
      m.scope("coupling", () => {
        c.coupling(e, e > 0 ? L - 0.02 : 0.02, e > 0 ? L - WALL : WALL);
        // the screw link hanging from the hook, and two pairs of hoses with red and yellow cocks
        for (const z of [-0.06, 0.06]) m.rod("steel", [E(0.09), 0.93, z], [E(0.08), 0.52, z], 0.02, 6);
        m.rod("steel", [E(0.08), 0.52, -0.09], [E(0.08), 0.52, 0.09], 0.028, 6);
        for (const [z, mat] of [[-0.44, "warning"], [-0.29, "cock"], [0.29, "cock"], [0.44, "warning"]] as Array<[number, string]>) {
          block(m, mat, ...X0(0.09, 0.19), 0.74, 0.8, z - 0.035, z + 0.035);
          const hose: Vec3[] = [[E(0.13), 0.75, z], [E(0.07), 0.5, z], [E(0.08), 0.36, z * 0.85], [E(0.13), 0.42, z * 0.62], [E(0.17), 0.62, z * 0.55]];
          for (let k = 0; k + 1 < hose.length; k++) m.rod("rubber", hose[k]!, hose[k + 1]!, 0.026, 5);
        }
      });
      if (e > 0 ? spec.entrances.front : spec.entrances.rear)
        m.scope("steps", () => {
          for (const s of sides) {
            if (!(s > 0 ? spec.right : spec.left).doors.some((d) => (d.box[0] < L * 5 ? -1 : 1) === e)) continue;
            // the folding step under the door in its hangers, and the well's dark back behind the leaf
            block(m, "underframe", ...X0(0.56, 1.38), 0.38, 0.42, ...side(s, 1.02, 1.3));
            m.rod("steel", [E(0.5), 0.4, s * 1.32], [E(1.5), 0.4, s * 1.32], 0.028, 8);
            for (const d of [0.52, 1.4]) block(m, "underframe", ...X0(d, d + 0.05), 0.36, 0.86, ...side(s, 1.16, 1.24));
            block(m, "underframe", ...X0(0.5, 1.46), 0.52, 0.86, ...side(s, 0.98, 1.3));
          }
        });
    });

  if (spec.skirt) {
    const sk = spec.skirt;
    m.scope("skirt", () => {
      // slanted ends, the sides leaning in a little toward the foot
      const [top, foot] = [FOOT + 0.015, 0.4];
      const [zt, zf] = [HALF - 0.035, HALF - 0.09];
      const slope = 0.42;
      const Z = (y: number) => zf + ((zt - zf) * (y - foot)) / (top - foot);
      const P = (x: number, y: number, s: number, proud = 0): Vec3 => [c.X(x), y, s * (Z(y) + proud)];
      const quad = (mat: string, p: Vec3, q: Vec3, r: Vec3, o: Vec3, n: Vec3) => m.facets(mat, [p, q, r, p, r, o], n);
      const [a, b] = [sk.x0, sk.x1];
      for (const s of sides) quad(sk.mat, P(a, top, s), P(b, top, s), P(b - slope, foot, s), P(a + slope, foot, s), [0, 0, s]);
      quad(sk.mat, P(a + slope, foot, -1), P(b - slope, foot, -1), P(b - slope, foot, 1), P(a + slope, foot, 1), [0, -1, 0]);
      quad(sk.mat, P(a, top, -1), P(b, top, -1), P(b, top, 1), P(a, top, 1), [0, 1, 0]);
      quad(sk.mat, P(a, top, -1), P(a, top, 1), P(a + slope, foot, 1), P(a + slope, foot, -1), [-1, 0, 0]);
      quad(sk.mat, P(b, top, -1), P(b, top, 1), P(b - slope, foot, 1), P(b - slope, foot, -1), [1, 0, 0]);
      const W = b - a;
      for (const s of sides) {
        const on = (mat: string, x0: number, x1: number, y0: number, y1: number, proud: number) => quad(mat, P(x0, y0, s, proud), P(x1, y0, s, proud), P(x1, y1, s, proud), P(x0, y1, s, proud), [0, 0, s]);
        // along the skirt as the reader sees it, from the left
        const at = (f: number) => (s > 0 ? a + f * W : b - f * W);
        const span = (f: number, w: number, y0: number, y1: number, mat: string, proud: number) => on(mat, Math.min(at(f), at(f) + s * w), Math.max(at(f), at(f) + s * w), y0, y1, proud);
        for (const f of [0.09, 0.2, 0.31, 0.44, 0.56, 0.68, 0.8, 0.9]) span(f, 0.018, 0.42, 0.855, "seam", 0.003);
        // pairs of louvred openings, and the recess with the brake levers
        for (const f of [0.105, 0.145, 0.37, 0.403, 0.62, 0.72, 0.76]) {
          span(f, 0.42, 0.58, 0.72, "louvre", 0.003);
          for (let k = 0; k < 3; k++) span(f, 0.42, 0.595 + k * 0.042, 0.612 + k * 0.042, sk.mat, 0.006);
        }
        span(0.47, 0.62, 0.47, 0.8, "louvre", 0.003);
        for (const [f, mat] of [[0.476, "cock"], [0.487, "table"], [0.498, "warning"]] as Array<[number, string]>) span(f, 0.07, 0.56, 0.74, mat, 0.006);
      }
    });
  }
  m.scope("underframe", () => {
    block(m, "underframe", c.X(1.5), c.X(L - 1.5), 0.76, FOOT + 0.01, -1.2, 1.2);
    // the brake pipe and the draw gear's beam between each bogie and its headstock
    for (const x of [WALL + 0.2, L - WALL - 1.3]) block(m, "underframe", c.X(x), c.X(x + 1.1), 0.78, 1.1, -0.6, 0.6);
  });
  m.scope("running gear", () => geo.bogies.forEach((x, i) => m.scope(`bogie ${i + 1}`, () => (det.bogie === "fiat" ? fiatBogie : twinSpringBogie)(c, x))));
  if (det.dining)
    m.scope("roof equipment", () => {
      m.scope("roof boxes", () => {
        for (const [a, b, half] of det.dining!.hatches) {
          block(m, roofMat, c.X(a), c.X(b), CROWN - 0.12, CROWN + 0.035, -half, half);
          for (let k = 0; k < 5; k++) block(m, "louvre", c.X(a + 0.08 + (k * (b - a - 0.16)) / 5), c.X(a + 0.08 + ((k + 0.6) * (b - a - 0.16)) / 5), CROWN + 0.03, CROWN + 0.05, -half + 0.06, half - 0.06);
        }
      });
    });
  return { m, half: hw0 };
}

/** The coach from afar: the livery coach adapter of lodTrams.ts on a roof of three facets a side. */
export function zCoachLod(spec: LiveryCoachSpec, endPaint: string): MeshBuilder {
  const near = zBody(spec.body.length, 3);
  const bottom: Pt[] = [[WALL, NOTCH], [0.47, FOOT], [near.length - 0.47, FOOT], [near.length - WALL, NOTCH]];
  return liveryCoachLod({ ...spec, endPaint, body: { ...near, bottom } });
}
