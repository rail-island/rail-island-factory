// The ends of the CD 843 family (dmu843.ts), read from photographs (assets/cd-843/SOURCES.md): the
// motor car's angular cab with its gangway door between two windscreens, the 943 driving trailer's
// arched cab without that door, and the gangway end of the trailers with its rubber rollers.
//
// Two photographs of the motor car (843 004 in Liberec, 843 010 at Novy Bor) solved together for the
// cameras, 1.5 px rms; the 943 and 043 scaled by the lamps, 1.97 m apart. Metres: d behind the body's
// end plane (12.05 m from the middle; the buffer faces stand 0.55 m before it), lat from the centre
// line, viewer's right positive, y over the rail:
//   both cabs: sides straight to d 0.55, then tapering in to lat 1.27 at d 0.09, a tight corner, a flat face
//   quarter window d 0.09..0.52, y 2.12..2.95; lamps r 0.128 at lat 0.725 (white) and 0.985 (red), y 1.92,
//   on a console 5 cm proud, y 1.76..2.10; reflectors lat 0.69, y 1.45; headlamp slot lat +-0.34, y 3.37..3.57
//   843: black field lat +-1.10, y 2.25..3.18; panes lat 0.45..1.08; door pane lat +-0.20, y 2.32..3.00;
//   the roof's shoulders fold in from lat 1.45 at y 3.12 to 0.90 at y 3.94, the hood painted over them
//   943: panes lat 0.06..1.07, y 2.20..3.20; crown 3.74 m
//   buffer plates lat 0.76..1.36, y 0.86..1.19; apron y 0.17..0.56

import { ngon, type MeshBuilder, type Ring } from "./meshBuilder.ts";
import { CabNose, inRoundRect, type NoseLayer, type NoseQuery, type NoseSpec, type Pt } from "./cabNose.ts";
import { emblem } from "./cd163.ts";
import { EndFrame } from "./mdmotCab.ts";
import { strokeText } from "./strokeFont.ts";

type P3 = [number, number, number];

/** The body's end plane, half its width, the shoulder of the motor car's roof, and how far behind the end plane a cab meets the body. */
export const TIP_843 = 12.05, HALF_843 = 1.45, EAVE_843 = 3.12, CAB_JOIN_843 = 0.55;
/** The body's foot, and how far the buffers stand before the end plane. */
// (the foot stands clear of the 840 mm wheels' tops, 0.833 m, where a cabin floor would meet them)
export const FOOT_843 = 0.838, BUFFER_OUT = 0.55;

/** Half width by height: the motor car's straight shoulders, and the trailers' arched roof. */
export const MOTOR_HALF: Pt[] = [[FOOT_843, HALF_843], [EAVE_843, HALF_843], [3.94, 0.9]];
export const TRAILER_HALF: Pt[] = [[FOOT_843, HALF_843], [3.16, HALF_843], [3.3, 1.425], [3.42, 1.35], [3.52, 1.23], [3.6, 1.05], [3.67, 0.8], [3.72, 0.48], [3.74, 0.2]];

const PROFILE_MOTOR: Pt[] = [[FOOT_843, 0], [EAVE_843, 0], [3.72, 0.075], [3.87, 0.19], [3.94, CAB_JOIN_843]];
const PROFILE_TRAILER: Pt[] = [[FOOT_843, 0], [3.16, 0], [3.42, 0.03], [3.52, 0.06], [3.6, 0.11], [3.67, 0.19], [3.72, 0.31], [3.74, CAB_JOIN_843]];

/** The headlamp slot over the windscreens: half width, half height, the height of its middle by car. */
export const SLOT_843 = { hw: 0.34, hh: 0.1, motor: 3.47, trailer: 3.45 };

const at = (t: readonly Pt[], y: number): number => {
  if (y <= t[0]![0]) return t[0]![1];
  for (let i = 1; i < t.length; i++) if (y <= t[i]![0]) return t[i - 1]![1] + ((y - t[i - 1]![0]) / (t[i]![0] - t[i - 1]![0])) * (t[i]![1] - t[i - 1]![1]);
  return t[t.length - 1]![1];
};

/** The livery as the ends need it: the side bands (bottom first), and the paint of the fittings. */
export interface EndPaint {
  bands: ReadonlyArray<readonly [number, number, string]>;
  apron: string;
  lip: string;
  ink: string;
  /** CD's blue: the number white on the navy line, the emblem in the middle. */
  blue: boolean;
}

export interface CabSpec843 {
  /** +1 the +X end. */
  e: number;
  /** The motor car's cab (else the 943's). */
  motor: boolean;
  paint: EndPaint;
  number: string;
}

const upperPaint = (p: EndPaint): string => p.bands[p.bands.length - 1]![2];

const pane = (motor: boolean) => (q: NoseQuery, k: number, g: number): boolean =>
  Math.abs(q.u) <= 1.1 && (motor ? inRoundRect(q.lat * k, q.y, 0.765, 2.715, 0.315 + g, 0.41 + g, 0.05 + g) : inRoundRect(q.lat * k, q.y, 0.565, 2.7, 0.505 + g, 0.5 + g, 0.07 + g));
const quarter = (q: NoseQuery, k: number, g: number): boolean => q.lat * k > 1.0 && Math.abs(q.u) > 1 && inRoundRect(q.d, q.y, 0.305, 2.535, 0.215 + g, 0.415 + g, 0.09 + g);

function layers(motor: boolean, p: EndPaint): NoseLayer[] {
  const slotY = motor ? SLOT_843.motor : SLOT_843.trailer;
  const screen = pane(motor);
  return [
    ...p.bands.slice(0, -1).map(([y0, y1, mat]): NoseLayer => ({ mat, where: { y: [y0, y1] }, inside: (q) => q.y >= y0 && q.y <= y1 })),
    ...(motor
      ? [
          { mat: "black", name: "windscreen surround", where: { face: true, y: [2.2, 3.2] }, inside: (q) => inRoundRect(q.lat, q.y, 0, 2.715, 1.11, 0.465, 0.09) } as NoseLayer,
          { mat: "cabGlass", name: "door window", where: { face: true, y: [2.2, 3.1] }, inside: (q) => inRoundRect(q.lat, q.y, 0, 2.66, 0.2, 0.34, 0.1) } as NoseLayer,
        ]
      : []),
    ...[-1, 1].flatMap((k): NoseLayer[] => [
      ...(motor ? [] : [{ mat: "rubber", name: "windscreen seals", where: { face: true, y: [2.1, 3.3] as const }, inside: (q: NoseQuery) => screen(q, k, 0.03) }]),
      { mat: "cabGlass", name: `window ${k < 0 ? 1 : 2}`, where: { face: true, y: [2.1, 3.3] }, inside: (q) => screen(q, k, 0) },
      { mat: "rubber", name: "quarter window seals", where: { face: true, y: [2.0, 3.1] }, inside: (q) => quarter(q, k, 0.03) },
      { mat: "cabGlass", name: "quarter windows", where: { face: true, y: [2.0, 3.1] }, inside: (q) => quarter(q, k, 0) },
    ]),
    { mat: "black", name: "headlamp slot", where: { face: true, y: [slotY - 0.12, slotY + 0.12] }, inside: (q) => inRoundRect(q.lat, q.y, 0, slotY, SLOT_843.hw, SLOT_843.hh, SLOT_843.hh) },
  ];
}

/** The painted cab: face, tapered sides and the hood over the roof (also the distant model's end). */
export function cabSpec843(s: CabSpec843): NoseSpec {
  const [half, profile] = s.motor ? [MOTOR_HALF, PROFILE_MOTOR] : [TRAILER_HALF, PROFILE_TRAILER];
  const upper = upperPaint(s.paint);
  // in plan: a flat face, a tight corner, then a flat cheek back to the body's side
  const cheek = (t: number) => (t >= 0.28 ? 0 : t >= 0.18 ? ((0.28 - t) / 0.1) ** 1.6 * 0.09 : 0.09 + ((0.18 - t) / 0.18) * (CAB_JOIN_843 - 0.09));
  return {
    e: s.e, xTip: TIP_843, dJoin: CAB_JOIN_843, dSide: CAB_JOIN_843, profile, half,
    corner: [[FOOT_843, 0.28], [half[half.length - 1]![0], 0.28]], cornerDepth: [[FOOT_843, 0.5], [half[half.length - 1]![0], 0.5]],
    // (kept 4 mm before the join short of the side, so no sliver of it lies in the body's end)
    reshape: (lat, y) => { const d = at(profile, y) + cheek(at(half, y) - lat); return lat < at(half, y) - 1e-6 ? Math.min(d, CAB_JOIN_843 - 0.004) : d; },
    rows: [...new Set([...half, ...profile].map((p) => p[0]))].sort((a, b) => a - b),
    base: upper, layers: layers(s.motor, s.paint), cols: [2, 4, 1, 1], tolerance: 0.02, capTop: upper, capBottom: "underframe",
  };
}

const roundBox = (l0: number, l1: number, y0: number, y1: number, r: number, n = 2): Ring => {
  const c: Array<[number, number, number]> = [[l1 - r, y0 + r, -Math.PI / 2], [l1 - r, y1 - r, 0], [l0 + r, y1 - r, Math.PI / 2], [l0 + r, y0 + r, Math.PI]];
  return c.flatMap(([x, y, a]) => Array.from({ length: n + 1 }, (_, k): [number, number] => [x + r * Math.cos(a + (k / n) * (Math.PI / 2)), y + r * Math.sin(a + (k / n) * (Math.PI / 2))]));
};
const disc = (n: number, r: number, lat: number, y: number): Ring => ngon(n, r, Math.PI / n, lat, y);

/** A flat plate over an outline of (lat, y), its depth following d(y), `t` thick toward the car. */
function sheet(f: EndFrame, mat: string, ring: Ring, d: (y: number) => number, t: number): void {
  f.m.slab(mat, ring.map(([lat, y]) => f.p(d(y), y, lat)), [-f.e * t, 0, 0]);
}

/** The cab above the buffer beam. */
export function cab843(m: MeshBuilder, s: CabSpec843): void {
  const f = new EndFrame(m, s.e, TIP_843);
  const n = new CabNose(m, cabSpec843(s));
  const upper = upperPaint(s.paint);
  const base = s.paint.blue ? "white" : "cream";
  m.scope("skin", () => n.draw());
  m.scope("cab", () => {
    if (s.motor)
      m.scope("door outline 1", () => {
        // the door's rubber frame round its pane, and its two seams down to the cream or the navy line
        for (const k of [-1, 1]) {
          f.box("doorFrame", -0.022, 0.004, 2.24, 3.06, k * 0.31 - 0.028, k * 0.31 + 0.028);
          f.box("black", -0.01, 0.006, 1.76, 2.186, k * 0.335 - 0.01, k * 0.335 + 0.01);
        }
        f.box("doorFrame", -0.022, 0.004, 3.06, 3.115, -0.338, 0.338);
        f.box("doorFrame", -0.022, 0.004, 2.19, 2.24, -0.338, 0.338);
      });
    for (const [i, k] of [-1, 1].entries()) {
      m.scope(`lamp ${i + 1}`, () => {
        m.scope("console", () => f.bar(upper, -0.05, 0.01, roundBox(k < 0 ? -1.15 : 0.59, k < 0 ? -0.59 : 1.15, 1.765, 2.1, 0.05)));
        for (const [lat, lens] of [[0.725, "lampWhite"], [0.985, "lampRed"]] as const) {
          m.scope("bezel", () => f.bar("black", -0.085, -0.045, disc(12, 0.128, k * lat, 1.925)));
          m.scope("lens", () => f.bar(lens, -0.094, -0.08, disc(10, 0.096, k * lat, 1.925)));
        }
      });
      m.scope("reflectors", () => f.box("reflector", -0.05, 0.004, 1.42, 1.49, k * 0.69 - 0.045, k * 0.69 + 0.045));
      m.scope("wipers", () => {
        const [a, b] = s.motor ? [0.86, 0.62] : [0.62, 0.42];
        f.rod("black", [-0.03, s.motor ? 2.22 : 2.14, k * a], [-0.03, 2.72, k * b], 0.011, 4);
        f.rod("black", [-0.026, 2.44, k * (b + 0.02)], [-0.026, 2.98, k * (b - 0.03)], 0.012, 4);
      });
      m.scope("mirrors", () => {
        f.pipe("black", [[0.3, 3.06, k * 1.33], [0.24, 3.07, k * 1.46], [0.24, 2.92, k * 1.47]], 0.014, 4);
        f.box("black", 0.17, 0.29, 2.58, 2.93, k * 1.47 - 0.035, k * 1.47 + 0.035);
      });
    }
  });
  m.scope("top lamp", () => {
    const y = s.motor ? SLOT_843.motor : SLOT_843.trailer;
    m.scope("rim", () => n.plate("rubber", 0, y, roundBox(-SLOT_843.hw, SLOT_843.hw, -SLOT_843.hh, SLOT_843.hh, SLOT_843.hh - 0.001, 3), 0.012, 0.03));
    m.scope("lamps", () => { for (const l of [-0.2, 0, 0.2]) n.plate("lampWhite", l, y, [[-0.065, -0.055], [0.065, -0.055], [0.065, 0.055], [-0.065, 0.055]], 0.018, 0.01, { lat: 0, y }); });
    for (const k of [-1, 1]) m.scope("sockets", () => n.plate(upper, k * 0.52, y - 0.13, [[-0.045, -0.065], [0.045, -0.065], [0.045, 0.065], [-0.045, 0.065]], 0.02, 0.03));
  });
  m.scope("horns", () => {
    const [y, d0] = s.motor ? [4.07, 0.32] : [3.9, 0.42];
    for (const l of s.motor ? [0.02, 0.27] : [-0.42, 0.42]) {
      f.bar(upper, d0, d0 + 0.1, disc(8, 0.085, l, y), disc(8, 0.04, l, y));
      f.bar(upper, d0 + 0.1, d0 + 0.42, disc(6, 0.04, l, y), disc(6, 0.022, l, y));
      f.box("black", d0 + 0.2, d0 + 0.26, (s.motor ? 3.9 : 3.7), y, l - 0.02, l + 0.02);
    }
  });
  m.scope("steps", () => {
    if (s.motor) {
      // the jumper boxes at the door's foot over the bent handrails, and the gangway's bridge plate
      const boxes = s.paint.blue ? [[-0.55, -0.31], [0.31, 0.55]] as const : [[-0.45, 0.45]] as const;
      for (const [a, b] of boxes) { f.box("black", -0.16, 0.009, 2.0, 2.185, a, b); f.box("rubber", -0.17, -0.02, 2.185, 2.21, a - 0.012, b + 0.012); }
      for (const k of [-1, 1]) f.pipe("black", [[0, 1.97, k * 0.5], [-0.11, 1.95, k * 0.5], [-0.11, 1.52, k * 0.38], [0, 1.5, k * 0.38]], 0.014, 5);
      if (s.paint.blue) { f.box(base, -0.24, 0.004, 1.12, 1.15, -0.5, 0.5); for (const k of [-1, 1]) f.box(base, -0.1, 0.004, 1.15, 1.22, k * 0.32 - 0.012, k * 0.32 + 0.012); }
      else {
        sheet(f, "creamDark", [[-0.49, 1.14], [0.49, 1.14], [0.49, 1.53], [0.41, 1.655], [-0.41, 1.655], [-0.49, 1.53]], () => -0.075, 0.02);
        sheet(f, base, [[-0.47, 1.16], [0.47, 1.16], [0.47, 1.52], [0.4, 1.635], [-0.4, 1.635], [-0.47, 1.52]], () => -0.09, 0.03);
        for (const k of [-1, 1]) f.box("black", -0.082, 0.004, 1.12, 1.17, k * 0.3 - 0.06, k * 0.3 + 0.06);
      }
    } else
      for (const k of [-1, 1]) {
        f.box(s.paint.blue ? "yellow" : base, -0.2, 0.004, 1.355, 1.38, k * 0.86 - 0.24, k * 0.86 + 0.24);
        for (const l of [-0.18, -0.06, 0.06, 0.18]) f.gusset(base, [[0.004, 1.21], [0.004, 1.354], [-0.17, 1.354]], k * 0.86 + l - 0.01, k * 0.86 + l + 0.01);
        // the handrails round the windscreens' outer corners
        f.pipe(upper, [[0, 2.34, k * 1.135], [-0.055, 2.36, k * 1.135], [-0.055, 3.1, k * 1.135], [-0.045, 3.24, k * 1.05], [0, 3.27, k * 0.94]], 0.015, 5);
      }
  });
  // the number on the left; the emblem in the middle, or beside the red motor car's bridge plate
  const [H, W] = [0.1, 0.054];
  m.scope("front number", () => n.decal(s.paint.blue ? "lettering" : "letteringDark", strokeText(s.number, -1.12, s.paint.blue ? 1.625 : 1.56, H, W, 0.018, false, 0.016), 0.005));
  const eh = s.motor && !s.paint.blue ? 0.17 : 0.2;
  const [ex, ey] = s.motor && !s.paint.blue ? [0.76, 1.49] : [-(0.2 * 1.5385) / 2, s.motor ? 1.27 : 1.38];
  m.scope("front emblem", () => n.decal(s.paint.ink, emblem(ex, ey, eh, false), 0.005));
}

/** One rectangular buffer each side on its stock; the inner lower corner is cut away over the hoses. */
export function buffers843(m: MeshBuilder, e: number): void {
  const f = new EndFrame(m, e, TIP_843);
  for (const [i, k] of [-1, 1].entries()) m.scope(`buffer ${i + 1}`, () => {
    const r = (a: Ring): Ring => (k < 0 ? a.map(([l, y]): [number, number] => [-l, y]).reverse() : a);
    const plate: Ring = [[0.92, 0.86], [1.36, 0.86], [1.36, 1.19], [0.76, 1.19], [0.76, 1.01]];
    const neck: Ring = [[1.0, 0.92], [1.2, 0.92], [1.2, 1.15], [0.93, 1.15], [0.93, 1.03]];
    f.bar("bufferPlate", -BUFFER_OUT, -BUFFER_OUT + 0.05, r(plate));
    f.bar("bufferPlate", -BUFFER_OUT + 0.05, -0.27, r(plate.map(([l, y]): [number, number] => [1.06 + (l - 1.06) * 0.94, 1.03 + (y - 1.03) * 0.94])), r(neck));
    f.bar("underframe", -0.27, 0.01, disc(8, 0.125, k * 1.05, 1.04));
    f.box("underframe", -0.035, 0.004, 0.87, 1.21, k * 1.05 - 0.19, k * 1.05 + 0.19);
  });
}

/** The hook, the screw coupling hanging from it and two brake hoses each side. */
function coupling843(f: EndFrame): void {
  const S = "couplingSteel";
  f.box("beam", -0.05, 0.01, 0.92, 1.12, -0.13, 0.13);
  f.box(S, -0.25, -0.05, 0.98, 1.07, -0.035, 0.035);
  f.gusset(S, [[-0.35, 1.0], [-0.35, 1.12], [-0.28, 1.13], [-0.22, 1.07], [-0.22, 0.98]], -0.03, 0.03);
  for (const l of [-0.055, 0.055]) f.rod(S, [-0.28, 1.03, l], [-0.15, 0.74, l], 0.018, 4);
  f.rod(S, [-0.15, 0.74, -0.1], [-0.15, 0.74, 0.1], 0.03, 5);
  f.rod(S, [-0.15, 0.74, 0], [-0.13, 0.56, 0], 0.028, 5);
  f.box(S, -0.14, -0.1, 0.42, 0.57, -0.055, 0.055);
  for (const k of [-1, 1]) for (const l of [0.42, 0.55])
    f.pipe("rubber", [[0, 0.93, k * l], [-0.12, 0.92, k * l], [-0.22, 0.79, k * l], [-0.18, 0.6, k * (l + 0.02)], [-0.04, 0.5, k * (l - 0.04)]], 0.026, 4);
}

/** The screw coupling, the hoses, the red sockets under the buffers, and the dark frame behind them. */
export function drawgear843(m: MeshBuilder, e: number, cab: boolean): void {
  const f = new EndFrame(m, e, TIP_843);
  m.scope("coupling", () => coupling843(f));
  m.scope("sockets", () => {
    for (const k of [-1, 1]) {
      f.rod("reflector", [-0.1, 0.735, k * 0.98], [-0.1, 0.735, k * 1.24], 0.055, 6);
      f.box("underframe", -0.09, 0.06, 0.76, 0.835, k * 1.1 - 0.05, k * 1.1 + 0.05);
      f.pipe("couplingSteel", [[-0.06, 0.62, k * 0.72], [-0.06, 0.6, k * 1.22], [-0.06, 0.84, k * 1.29]], 0.013, 4);
    }
  });
  m.scope("frame", () => {
    f.box("underframe", 0.02, 0.9, 0.62, FOOT_843 - 0.004, -1.12, 1.12);
    f.box("underframe", 0.3, 0.85, 0.42, 0.62, -0.95, 0.95);
    if (!cab) for (const k of [-1, 1]) { f.box("underframe", -0.02, 0.05, 0.44, 0.62, k * 1.2 - 0.02, k * 1.2 + 0.02); f.box("yellow", -0.12, 0.12, 0.42, 0.45, k * 1.2 - 0.14, k * 1.2 + 0.14); }
  });
}

/** The apron under a cab: a plate raked forward to its lip, with cheeks running back at its ends. */
export function apron843(m: MeshBuilder, e: number, mat: string, lip: string): void {
  const f = new EndFrame(m, e, TIP_843);
  const d = (y: number) => 0.06 - ((0.58 - y) / 0.4) * 0.17;
  sheet(f, mat, [[-1.24, 0.58], [-1.03, 0.29], [1.03, 0.29], [1.24, 0.58]], d, 0.03);
  sheet(f, lip, [[-1.029, 0.289], [-0.95, 0.17], [0.95, 0.17], [1.029, 0.289]], d, 0.035);
  for (const k of [-1, 1]) {
    const pts: P3[] = [f.p(d(0.58), 0.58, k * 1.241), f.p(0.5, 0.58, k * 1.241), f.p(0.36, 0.29, k * 1.031), f.p(d(0.29), 0.29, k * 1.031)];
    m.slab(mat, pts, [0, 0, e * k * 0.03]);
  }
  for (const k of [-1, 1]) f.box("underframe", 0.1, 0.4, 0.35, 0.63, k * 0.7 - 0.05, k * 0.7 + 0.05);
}

/** The gangway end: the recessed door between rubber rollers, the tail lamps high beside them, the handrails. */
export function gangway843(m: MeshBuilder, e: number, paint: EndPaint): void {
  const f = new EndFrame(m, e, TIP_843);
  const door = paint.blue ? "navy" : "red";
  if (!paint.blue) m.scope("end paint", () => f.bar("red", -0.004, 0.006, [[-1.27, 1.0], [1.27, 1.0], [1.27, 3.155], [-1.27, 3.155]]));
  m.scope("gangway", () => {
    m.scope("door", () => {
      f.box("rubber", -0.012, 0.007, 1.06, 3.1, -0.62, 0.62);
      f.box(door, -0.022, -0.01, 1.1, 3.06, -0.56, 0.56);
      for (const k of [-1, 1]) f.box("black", -0.028, -0.02, 1.12, 3.03, k * 0.43 - 0.006, k * 0.43 + 0.006);
      f.bar("silver", -0.032, -0.02, roundBox(-0.13, 0.31, 1.88, 2.92, 0.09));
      f.bar("glass", -0.038, -0.03, roundBox(-0.095, 0.275, 1.915, 2.885, 0.07));
      f.box("steel", -0.06, -0.02, 2.0, 2.03, -0.32, -0.22);
      f.box(door, -0.05, -0.02, 1.12, 1.5, -0.3, 0.3);
    });
    m.scope("rollers", () => {
      for (const k of [-1, 1]) {
        m.slab("bellows", ngon(12, 0.13, 0, f.X(-0.19), -e * k * 0.7).map(([x, z]): P3 => [x, 0.98, z]), [0, 2.08, 0]);
        f.box("bellows", -0.12, 0.007, 1.02, 3.06, k * 0.69 - 0.05, k * 0.69 + 0.05);
      }
      f.rod("bellows", [-0.19, 3.16, -0.9], [-0.19, 3.16, 0.9], 0.13, 12);
      f.box("bellows", -0.16, 0.007, 3.15, 3.27, -0.86, 0.86);
      f.box("rubber", -0.13, 0.1, 3.27, 3.33, -0.78, 0.78);
      f.box("couplingSteel", -0.34, 0.007, 0.95, 0.985, -0.62, 0.62);
    });
    m.scope("lamps", () => {
      for (const k of [-1, 1]) {
        f.bar("black", -0.05, 0.007, disc(14, 0.125, k * 1.13, 2.55));
        f.bar("lampRed", -0.062, -0.045, disc(12, 0.085, k * 1.13, 2.55));
        f.box("reflector", -0.035, 0.007, 1.25, 1.34, k * 1.13 - 0.04, k * 1.13 + 0.04);
      }
    });
  });
}
