// The LNER A2 of Vincent Raven (2'C1' h3, the North Eastern Railway's class 4.6.2 of 1922): five long-boilered Pacifics built
// at Darlington, whose three cylinders all drive the first coupled axle. Drawn on the steam kit's running gear (steamLoco.ts,
// steamGear.ts) with parts of its own and the A3's drawing helpers (lnerA3.ts), from photographs of 2400, 2402 and 2404
// (assets/lner-a2-raven/SOURCES.md):
//
// - `lner`: 2402 City of York as new in 1924: LNER over the number on the tender, a brass plate on the cab, the trailing
//   axle in outside boxes;
// - `lner1930`: 2400 City of Newcastle after the number moved to the cab; its trailing axle keeps the inside bearings the
//   first two engines were built with;
// - `ner`: 2400 as it ran in the North Eastern Railway's own paint in 1923, before it had a name: NORTH, the arms and EASTERN on
//   the tender, the number on an oval brass plate on the cab;
// - `worksGrey`: the same engine in the grey it left Darlington in, lettered like the railway's engines in their works photographs.
//
// Scale: a camera was fitted to each of two three-quarter photographs from the published wheel sizes and wheelbases (coupled
// axles 15 ft, engine 37 ft 2 in, tender 12 ft 8 in, both 62 ft 2 3/4 in; residual about 3 px of 1500) and the parts were read
// off through it. The two agree within 0.1 m along the engine and 0.05 m in height. See docs/models/recognisable-trains.md.
//
// Every length is in metres along the engine from its front buffer heads (the tender: from the plane between engine and
// tender), y up from the rail top, z the right side.

import { ngon, type MaterialSpec, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { APPLE, face, lathe, lettering, panel, stripe, stud, turned, type A3Look } from "./lnerA3.ts";
import type { LocoSpec } from "./steamLoco.ts";
import { mirrored, type Pt, type Steam } from "./steamParts.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";

const PALETTE: Record<string, MaterialSpec> = { ...APPLE, redLine: { color: "#a8382b", roughness: 0.5 }, arms: { color: "#a3291f", roughness: 0.55 } };
const paint = (color: string, roughness = 0.5): MaterialSpec => ({ color, roughness });
/** The North Eastern's Saxony green, paler and yellower than Doncaster's. */
const NER_GREEN: Record<string, MaterialSpec> = { ...PALETTE, paint: paint("#6f9a4a", 0.42), tender: paint("#6f9a4a", 0.42), wheel: paint("#648d43") };
/** Flat grey all over but for the smokebox, the lines white, the bands and letters dark. */
const WORKS_GREY: Record<string, MaterialSpec> = {
  ...PALETTE,
  paint: paint("#8e918d", 0.6), tender: paint("#8e918d", 0.6), wheel: paint("#858884", 0.6), frame: paint("#747773", 0.65), black: paint("#7c7f7b", 0.65),
  casing: paint("#858884", 0.6), roof: paint("#9a9c97", 0.65), tenderTop: paint("#7c7f7b", 0.65), rim: paint("#6d706d", 0.6), beam: paint("#8e918d", 0.6),
  buffer: paint("#858884", 0.6), cover: paint("#a3a6a2"), strap: paint("#b4b6b1"), tyre: paint("#a3a6a2"), rod: paint("#a9aca8"),
  line: paint("#e6e6de"), beamLine: paint("#e6e6de"), redLine: paint("#e6e6de"), band: paint("#4a4c4b"), letter: paint("#3c3e3e"), shadow: paint("#b9bbb5"), arms: paint("#5d605e"),
};

/** What differs between the two engines. */
interface A2Look extends A3Look {
  plateName: string;
  /** The number under the initials on the tender, a brass plate in its place on the cab. */
  numberOnTender: boolean;
  /** The trailing axle in outside boxes (2402 to 2404) or in inside bearings (2400 and 2401). */
  outsideTrail: boolean;
  /** The North Eastern's lettering: the railway's name round its arms on the tender, the number on the cab's oval plate. */
  ner?: boolean;
}

const BASE = {
  palette: PALETTE, shade: true, banjo: false, doubleChimney: false, deflectors: false, br: false, lined: true, tour: false,
  tenderText: "LNER", waterText: "",
} as const;

const NEW_LOOK: A2Look = { ...BASE, number: "2402", plateName: "CITY OF YORK", numberOnTender: true, outsideTrail: true };
const LATER_LOOK: A2Look = { ...BASE, number: "2400", plateName: "CITY OF NEWCASTLE", numberOnTender: false, outsideTrail: false };

const NER_LOOK: A2Look = { ...LATER_LOOK, palette: NER_GREEN, plateName: "", ner: true };
const GREY_LOOK: A2Look = { ...NER_LOOK, palette: WORKS_GREY };

export function ravenA2Look(livery: string): A2Look {
  if (livery === "lner1930") return LATER_LOOK;
  if (livery === "ner") return NER_LOOK;
  return livery === "worksGrey" ? GREY_LOOK : NEW_LOOK;
}

// --- the measures of the engine ---

export const RAVEN_A2_AXLES = { lead: [1.47, 3.553], coupled: [5.906, 8.192, 10.478], trail: 12.798 } as const;
export const RAVEN_A2_WHEELS = { lead: 0.946, coupled: 2.032, trail: 1.149, tender: 1.149 } as const;
/** The plane between engine and tender. */
const END = 14.9;
/** The buffer beam's face behind the buffer heads. */
const BEAM = 0.457;
/** The boiler: one centre line, one radius from the smokebox to the cab. */
const SB = { x0: 1.8, x1: 3.45, y: 2.84, r: 0.95 };
const BARREL_R = 0.94;
const FIREBOX = { x0: 11.25, x1: 12.73 };
const CHIMNEY = { x: 2.52, top: 4.04 };
const DOME = { x: 6.84, top: 4.0 };
const CYLINDER = { x0: 2.05, x1: 3.1, y: 1.07, r: 0.27 };
const CAB = { x0: 12.73, x1: 14.3, half: 1.3, y0: 1.335, eave: 3.22, ridge: 3.86 };
/** The front platform, the low board over the cylinders, the high one over the drivers, the drop to the cab. */
const LOW = 1.525, HIGH = 1.655;
const BOARD_HALF = 1.33;
const BOARD: Pt[] = [
  [0.5, 1.335], [1.3, 1.335], [1.42, 1.355], [1.51, 1.42], [1.57, 1.485], [1.66, LOW], [4.52, LOW], [4.61, 1.55], [4.69, 1.625], [4.78, HIGH],
  [11.2, HIGH], [11.29, 1.63], [11.35, 1.52], [11.41, 1.4], [11.5, 1.335], [14.32, 1.335],
];
const VALANCE = 0.14;
/** The splashers' arc is flatter than the wheels: its radius, its centre's height, its outer face. */
const SPLASH = { r: 0.9, y: 1.19, z: 1.05 };
const N = 28;

// --- the boiler ---

/** A hoop round the barrel: a black band between two fine lines; left out under the belly. */
function band(t: Steam, x: number): void {
  const { y } = SB;
  const rows = ([["", -0.036, -0.004], ["line", -0.02, 0.008], ["band", 0.02, 0.008], ["line", 0.036, -0.004]] as Array<[string, number, number]>)
    .map(([mt, dx, dr]) => ({ mt, x: t.X(x + dx), ring: ngon(N, BARREL_R + dr, Math.PI / N, 0, y) }));
  for (let k = 1; k < rows.length; k++) {
    const [a, b] = [rows[k - 1]!, rows[k]!];
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const [cy, cz] = [a.ring[i]![1] + a.ring[j]![1] - 2 * y, a.ring[i]![0] + a.ring[j]![0]];
      if (cy < -1.4 * BARREL_R) continue;
      const P = (r: typeof a, q: number): Vec3 => [r.x, r.ring[q]![1], r.ring[q]![0]];
      face(t.m, b.mt, [P(a, i), P(a, j), P(b, j), P(b, i)], [0, cy, cz]);
    }
  }
}

function boiler(t: Steam): void {
  const m = t.m;
  m.scope("boiler", () => {
    m.scope("smokebox", () => {
      turned(t, "smokebox", SB.y, [[SB.x0, SB.r - 0.02], [SB.x0 + 0.03, SB.r]], true);
      turned(t, "smokebox", SB.y, [[SB.x0 + 0.03, SB.r], [SB.x1, SB.r], [SB.x1 + 0.002, BARREL_R - 0.005]]);
    });
    m.scope("barrel", () => turned(t, "paint", SB.y, [[SB.x1, BARREL_R], [FIREBOX.x0 + 0.01, BARREL_R]]));
    m.scope("boiler bands", () => { for (const x of [3.5, 4.72, 5.96, 7.42, 8.68, 9.94, 11.18]) band(t, x); });
  });
  m.scope("saddle", () => t.section("smokebox", SB.x0 + 0.03, 3.3, [[-0.76, 1.3], [0.76, 1.3], [0.76, 2.29], [-0.76, 2.29]]));
}

/** The big flat door in its bright ring, two short straps from the hinge on the engine's left, the dart and its handle. */
function smokeboxDoor(t: Steam): void {
  const m = t.m;
  const { x0, y } = SB;
  const R = 0.72;
  const dish = (r: number): number => 0.02 + 0.075 * (1 - (r / R) ** 2);
  const X = (d: number): number => t.X(x0 - d);
  m.scope("smokebox door", () => {
    turned(t, "rim", y, [[x0 - 0.022, R], [x0 - 0.02, R + 0.045], [x0 + 0.01, R + 0.055]]);
    turned(t, "smokebox", y, [[x0 - dish(0.2), 0.2], [x0 - dish(0.5), 0.5], [x0 - dish(R), R + 0.005]], true);
    for (const dy of [0.33, -0.33]) {
      const at = (z: number): number => X(dish(Math.hypot(z, dy)) + 0.02);
      const zs = [-0.78, -0.6, -0.3, 0.06];
      for (let i = 0; i + 1 < zs.length; i++) {
        const [a, b] = [zs[i]!, zs[i + 1]!];
        m.slab("strap", [[at(a), y + dy - 0.03, a], [at(b), y + dy - 0.03, b], [at(b), y + dy + 0.03, b], [at(a), y + dy + 0.03, a]], [-0.03, 0, 0]);
      }
      t.box("strap", x0 - 0.07, x0 + 0.01, y + dy - 0.045, y + dy + 0.045, -0.83, -0.76);
    }
    m.rod("strap", [X(0.045), y - 0.36, -0.795], [X(0.045), y + 0.36, -0.795], 0.02, 6);
    m.sweep("strap", "x", ngon(12, 0.085, 0, 0, y), X(0.07), ngon(12, 0.075, 0, 0, y), X(0.125));
    m.rod("steel", [X(0.12), y, 0], [X(0.2), y, 0], 0.024, 8);
    m.rod("steel", [X(0.18), y, 0], [X(0.18), y - 0.32, 0.02], 0.014, 5);
    m.rod("steel", [X(0.15), y, 0], [X(0.15), y + 0.05, 0.2], 0.014, 5);
    t.box("smokebox", x0 + 0.05, x0 + 0.08, y + SB.r - 0.02, y + SB.r + 0.16, -0.02, 0.02);
  });
}

/** Half the casing over the wide firebox: the sheet falls almost upright from the boiler's round to the footplate. */
const FIREBOX_HALF: Pt[] = [
  [1.1, 1.6], [1.08, 2.15], [1.01, 2.55],
  ...[0, 15, 30, 45, 60, 75, 90].map((d): Pt => [BARREL_R * Math.cos((d * Math.PI) / 180), SB.y + BARREL_R * Math.sin((d * Math.PI) / 180)]),
];

function firebox(t: Steam): void {
  const m = t.m;
  const { x0, x1 } = FIREBOX;
  m.scope("firebox", () => {
    for (const s of [-1, 1]) {
      const P = (x: number, p: Pt): Vec3 => [t.X(x), p[1], s * p[0]];
      FIREBOX_HALF.slice(1).forEach((b, i) => {
        const a = FIREBOX_HALF[i]!;
        face(m, "paint", [P(x0, a), P(x1, a), P(x1, b), P(x0, b)], [0, a[0] - b[0], s * (b[1] - a[1])]);
        if (i < 3) face(m, "paint", [P(x0, a), P(x0, b), P(x0, [0.4, b[1]]), P(x0, [0.4, a[1]])], [1, 0, 0]);
      });
      // the lined edge of the casing, and the washout plugs in the shoulder
      stripe(t, "line", s, [[x0 + 0.03, 1.68], [x0 + 0.03, 2.13]], 1.107, 0.016);
      for (const x of [11.85, 12.4]) stud(m, "black", ngon(6, 0.045, 0, 0, 0).map(([a, b]): Vec3 => [t.X(x) + a, 3.33 + b * 0.85, s * (0.805 - b * 0.52)]), [0, -0.02, -s * 0.03]);
    }
  });
}

/** The rail along both flanks that rises round the smokebox front over the door. */
function handrails(t: Steam): void {
  const m = t.m;
  const [y, z] = [2.96, 1.01];
  m.scope("handrails", () => {
    const xf = SB.x0 - 0.05;
    const arch: Vec3[] = Array.from({ length: 11 }, (_, i): Vec3 => { const a = ((26 + (128 * i) / 10) * Math.PI) / 180; return [t.X(xf), SB.y + 0.855 * Math.sin(a), 0.855 * Math.cos(a)]; });
    const flank = (s: number): Vec3[] => [[t.X(xf + 0.02), 3.04, s * 0.88], [t.X(xf + 0.06), y, s * 0.98], [t.X(xf + 0.16), y, s * z]];
    const over = [...flank(1).reverse(), ...arch, ...flank(-1)];
    for (let i = 0; i + 1 < over.length; i++) m.rod("steel", over[i]!, over[i + 1]!, 0.018, 5);
    for (const s of [-1, 1]) {
      t.cylX("steel", xf + 0.16, CAB.x0 - 0.01, s * z, y, 0.018, 5);
      for (const x of [2.1, 3.9, 5.4, 6.9, 8.4, 9.9, 11.5]) m.rod("steel", [t.X(x), y - 0.01, s * 0.88], [t.X(x), y, s * z], 0.018, 4);
    }
    // the ejector's exhaust pipe over the rail on the right, into the smokebox
    t.cylX("black", 3.0, CAB.x0 - 0.01, 0.945, 3.09, 0.04, 6);
    t.box("black", 2.78, 3.02, 3.03, 3.15, 0.8, 0.99);
  });
}

function mountings(t: Steam): void {
  const m = t.m;
  m.emit("smoke", [t.X(CHIMNEY.x), CHIMNEY.top, 0], 0.24);
  m.scope("chimney", () => {
    // short, with a wide rim
    lathe(t, "smokebox", CHIMNEY.x, [[3.62, 0.38], [3.76, 0.29], [3.83, 0.235], [3.93, 0.23], [3.955, 0.25], [3.965, 0.295], [4.015, 0.295], [CHIMNEY.top, 0.255]], { n: 18 });
    face(m, "coal", ngon(18, 0.2, Math.PI / 18, t.X(CHIMNEY.x), 0).map(([a, b]): Vec3 => [a, CHIMNEY.top + 0.004, b]), [0, 1, 0]);
  });
  m.scope("domes", () => lathe(t, "paint", DOME.x, [[3.6, 0.44], [3.75, 0.375], [3.82, 0.35], [3.92, 0.345], [3.965, 0.315], [3.99, 0.24], [DOME.top, 0.13]], { n: 20 }));
  m.scope("snifting valve", () => lathe(t, "paint", 3.88, [[3.7, 0.1], [3.8, 0.075], [3.83, 0.075], [3.835, 0.115], [3.88, 0.11], [3.9, 0.06]], { n: 10 }));
  m.scope("safety valves", () => {
    lathe(t, "paint", 12.1, [[3.7, 0.12], [3.8, 0.1], [3.81, 0.1]], { n: 10, len: 0.34 });
    for (const x of [11.91, 12.04, 12.17, 12.3]) lathe(t, "brass", x, [[3.8, 0.038], [3.9, 0.038], [3.905, 0.05], [3.93, 0.05]], { n: 6 });
    lathe(t, "brass", 12.52, [[3.72, 0.025], [3.84, 0.025], [3.845, 0.045], [3.95, 0.045]], { n: 6 });
  });
}

// --- the running board, the splashers, the front ---

function runningBoard(t: Steam): void {
  const m = t.m;
  m.scope("running board", () => {
    const P = (p: Pt, d: number, z: number): Vec3 => [t.X(p[0]), p[1] - d, z];
    for (let i = 0; i + 1 < BOARD.length; i++) {
      const [a, b] = [BOARD[i]!, BOARD[i + 1]!];
      const up: Vec3 = [b[1] - a[1], b[0] - a[0], 0];
      face(m, "black", [P(a, 0, -BOARD_HALF), P(b, 0, -BOARD_HALF), P(b, 0, BOARD_HALF), P(a, 0, BOARD_HALF)], up);
      face(m, "black", [P(a, 0.035, -BOARD_HALF), P(b, 0.035, -BOARD_HALF), P(b, 0.035, BOARD_HALF), P(a, 0.035, BOARD_HALF)], [-up[0], -up[1], 0]);
      m.scope("valance", () => {
        for (const s of [-1, 1]) {
          const [o, n] = [s * BOARD_HALF, s * (BOARD_HALF - 0.03)];
          face(m, "black", [P(a, 0, o), P(b, 0, o), P(b, VALANCE, o), P(a, VALANCE, o)], [0, 0, s]);
          face(m, "black", [P(a, 0.035, n), P(b, 0.035, n), P(b, VALANCE, n), P(a, VALANCE, n)], [0, 0, -s]);
          face(m, "black", [P(a, VALANCE, n), P(b, VALANCE, n), P(b, VALANCE, o), P(a, VALANCE, o)], [-up[0], -up[1], 0]);
        }
      });
    }
    for (const [p, out] of [[BOARD[0]!, 1], [BOARD[BOARD.length - 1]!, -1]] as Array<[Pt, number]>) {
      face(m, "black", [P(p, 0, -BOARD_HALF), P(p, 0, BOARD_HALF), P(p, 0.035, BOARD_HALF), P(p, 0.035, -BOARD_HALF)], [out, 0, 0]);
      for (const s of [-1, 1]) face(m, "black", [P(p, 0.035, s * BOARD_HALF), P(p, 0.035, s * (BOARD_HALF - 0.03)), P(p, VALANCE, s * (BOARD_HALF - 0.03)), P(p, VALANCE, s * BOARD_HALF)], [out, 0, 0]);
    }
    for (const s of [-1, 1]) stripe(t, "redLine", s, BOARD.map(([x, y]): Pt => [x, y - VALANCE + 0.03]), BOARD_HALF + 0.004, 0.014);
  });
  // the frames and the motion between them close the view under the boiler, but for the gap ahead of the first splasher
  m.scope("frame stretchers", () => { for (const [a, b] of [[3.32, 4.25], [4.72, 11.24]] as Pt[]) t.box("black", a, b, 1.5, 2.02, -0.42, 0.42); });
  // the big plate that carries the slide bars, hung from the board ahead of the first driver
  m.scope("motion plate", () => { for (const s of [-1, 1]) t.sideBox("black", s, 4.3, 4.62, 0.56, LOW - 0.05, 1.12, 1.15); });
}

function splashers(t: Steam, look: A2Look): void {
  const m = t.m;
  const K = 12;
  RAVEN_A2_AXLES.coupled.forEach((x, k) => m.scope(`splasher ${k + 1}`, () => {
    const arc = (r: number, y0: number): Pt[] => {
      const a0 = Math.asin((y0 - SPLASH.y) / r);
      return Array.from({ length: K + 1 }, (_, i): Pt => { const a = Math.PI - a0 - ((Math.PI - 2 * a0) * i) / K; return [x + r * Math.cos(a), SPLASH.y + r * Math.sin(a)]; });
    };
    for (const s of [-1, 1]) {
      m.slab("paint", arc(SPLASH.r, HIGH - 0.005).map(([px, y]): Vec3 => [t.X(px), y, s * SPLASH.z]), [0, 0, -s * 0.52]);
      // the bright beading along the rim, the lined panel inside it
      stripe(t, "strap", s, arc(SPLASH.r - 0.014, HIGH + 0.004), SPLASH.z + 0.004, 0.026);
      stripe(t, "band", s, arc(SPLASH.r - 0.055, HIGH + 0.05), SPLASH.z + 0.004, 0.03, true);
      stripe(t, "line", s, arc(SPLASH.r - 0.08, HIGH + 0.072), SPLASH.z + 0.004, 0.013, true);
      if (k !== 1) continue;
      stud(m, "brass", ngon(12, 1, 0, 0, 0).map(([u, v]): Vec3 => [t.X(x) + u * 0.07, 1.86 + v * 0.07, s * (SPLASH.z + 0.012)]), [0, 0, -s * 0.012]);
      if (look.plateName) namePlate(t, s, x, look.plateName);
    }
  }));
}

/** The curved name plate standing on the middle splasher. */
function namePlate(t: Steam, s: number, x: number, text: string): void {
  const m = t.m;
  m.scope("name plate", () => {
    const [r0, r1, z] = [SPLASH.r + 0.004, SPLASH.r + 0.134, SPLASH.z - 0.02];
    const [h, w, gap] = [0.074, 0.044, 0.016];
    const width = strokeWidth(text, w, gap);
    const half = width / 2 / (r0 + 0.065) + 0.07;
    const at = (r: number, a: number, zz: number): Vec3 => [t.X(x) + r * Math.sin(a), SPLASH.y + r * Math.cos(a), s * zz];
    const K = 9;
    for (let i = 0; i < K; i++) {
      const [a, b] = [-half + (2 * half * i) / K, -half + (2 * half * (i + 1)) / K];
      m.slab("plate", [at(r0, a, z), at(r0, b, z), at(r1, b, z), at(r1, a, z)], [0, 0, -s * 0.03]);
      for (const [ra, rb] of [[r0, r0 + 0.013], [r1 - 0.013, r1]] as Pt[])
        face(m, "brass", [at(ra, a, z + 0.004), at(ra, b, z + 0.004), at(rb, b, z + 0.004), at(rb, a, z + 0.004)], [0, 0, s]);
    }
    m.facets("brass", strokeText(text, -width / 2, 0, h, w, gap, false, 0.013).map(([u, v]) => at(r0 + 0.028 + v, (s * u) / (r0 + 0.065), z + 0.004)), [0, 0, s]);
  });
}

/** Lettering on a plane at source x that looks forward, centred at z. */
function endText(t: Steam, mt: string, text: string, x: number, z: number, y: number, h: number, w: number, gap: number, stroke: number): void {
  t.m.facets(mt, strokeText(text, z + strokeWidth(text, w, gap) / 2, y, h, w, gap, true, stroke).map(([u, v]): Vec3 => [t.X(x), v, u]), [1, 0, 0]);
}

/** The buffer beam's right half: its lower corners rounded off. */
const BEAM_HALF: Pt[] = [[0.98, 0.88], [1.08, 0.91], [1.13, 0.99], [1.27, 1.01], [1.27, 1.33]];

function front(t: Steam, look: A2Look): void {
  const m = t.m;
  m.scope("front platform", () => {
    // the frame plates' ends, curved down to the beam, and the sloping cover of the middle cylinder between them
    const plate: Pt[] = [[0.5, 1.33], [0.62, 1.44], [0.75, 1.54], [0.97, 1.63], [1.2, 1.69], [1.36, 1.71], [1.79, 1.71], [1.79, 1.33]];
    for (const s of [-1, 1]) {
      m.slab("casing", plate.map(([x, y]): Vec3 => [t.X(x), y, s * 0.74]), [0, 0, -s * 0.03]);
      stripe(t, "redLine", s, plate.slice(0, 7).map(([x, y], i): Pt => [x + (i < 5 ? 0.03 : 0), y - 0.03]).slice(1), 0.744, 0.013);
    }
    const cover: Pt[] = [[0.98, 1.33], [1.14, 1.6], [1.26, 1.65], [1.79, 1.68], [1.79, 1.33]];
    m.slab("casing", cover.map(([x, y]): Vec3 => [t.X(x), y, 0.56]), [0, 0, -1.12]);
    const slot = (k: number, z: number): Vec3 => [t.X(0.98 + 0.16 * k) + 0.005, 1.33 + 0.27 * k + 0.003, z];
    face(m, "inside", [slot(0.55, -0.46), slot(0.55, 0.46), slot(0.9, 0.46), slot(0.9, -0.46)], [1, 0.6, 0]);
  });
  m.scope("front draw gear", () => {
    m.scope("buffer beam", () => {
      t.section("beam", BEAM, BEAM + 0.05, mirrored(BEAM_HALF));
      const P = (z: number, y: number): Vec3 => [t.X(BEAM) + 0.004, y, z];
      for (const [z0, z1, y0, y1] of [[-1.25, 1.25, 1.3, 1.314], [-1.25, -1.236, 1.03, 1.3], [1.236, 1.25, 1.03, 1.3], [-0.96, 0.96, 0.895, 0.909]] as Array<[number, number, number, number]>)
        face(m, "beamLine", [P(z0, y0), P(z1, y0), P(z1, y1), P(z0, y1)], [1, 0, 0]);
    });
    m.scope("numbers", () => {
      for (const [mt, dz, dy, dx] of [["shadow", -0.016, -0.012, 0.005], ["letter", 0, 0, 0.008]] as Array<[string, number, number, number]>) {
        endText(t, mt, look.number, BEAM - dx, -0.36 + dz, 1.06 + dy, 0.17, 0.105, 0.03, 0.03);
        endText(t, mt, "No", BEAM - dx, 0.44 + dz, 1.06 + dy, 0.17, 0.105, 0.03, 0.03);
      }
    });
    m.scope("buffers", () => {
      for (const z of [-0.865, 0.865]) {
        t.cylX("beam", BEAM - 0.03, BEAM, z, 1.06, 0.18, 14);
        m.sweep("beam", "x", ngon(12, 0.145, 0, z, 1.06), t.X(BEAM - 0.02), ngon(12, 0.11, 0, z, 1.06), t.X(BEAM - 0.27));
        t.cylX("steel", 0.05, BEAM - 0.26, z, 1.06, 0.07, 8, false);
        t.cylX("steel", 0, 0.05, z, 1.06, 0.205, 18);
      }
    });
    m.scope("coupling", () => {
      t.box("black", BEAM - 0.16, BEAM, 1.0, 1.12, -0.045, 0.045);
      t.box("steel", BEAM - 0.2, BEAM - 0.15, 0.72, 1.12, -0.05, 0.05);
      t.box("steel", BEAM - 0.2, BEAM - 0.15, 0.5, 0.72, -0.03, 0.03);
      // the vacuum hose on its standpipe
      const hose = ([[BEAM - 0.05, 0.86], [BEAM - 0.05, 1.42], [BEAM - 0.02, 1.6], [BEAM - 0.1, 1.7], [BEAM - 0.19, 1.62], [BEAM - 0.2, 1.36]] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, 0.25]);
      for (let i = 0; i + 1 < hose.length; i++) m.rod("black", hose[i]!, hose[i + 1]!, i < 1 ? 0.028 : 0.038, 6);
    });
    m.scope("guard irons", () => {
      for (const s of [-1, 1]) {
        t.sideBox("black", s, 0.72, 0.78, 0.14, 1.0, 0.7, 0.8);
        t.sideBox("black", s, BEAM + 0.05, 0.86, 0.9, 1.3, 0.54, 0.62);
      }
    });
  });
  m.scope("lamps", () => {
    for (const z of [-1.08, 1.08]) m.scope("lamp", () => {
      lathe(t, "lamp", 0.62, [[1.34, 0.08], [1.52, 0.08], [1.56, 0.048], [1.6, 0.048], [1.62, 0.03]], { n: 8, z });
      m.sweep("lampHead", "x", ngon(10, 0.052, 0, z, 1.44), t.X(0.6), ngon(10, 0.052, 0, z, 1.44), t.X(0.525));
    });
  });
}

// --- the cab ---

/** Half the cab's roof, eave to ridge: a low arch of one sweep. */
const ROOF_HALF: Pt[] = [[1.36, 3.21], [1.31, 3.32], [1.18, 3.46], [0.98, 3.6], [0.71, 3.73], [0.38, 3.825], [0, CAB.ridge]];

/** A window with a round head: (x, y) counter-clockwise, `g` smaller all round. */
function arched(x0: number, x1: number, y0: number, top: number, g: number): Pt[] {
  const r = (x1 - x0) / 2 - g;
  const [xc, yc] = [(x0 + x1) / 2, top - (x1 - x0) / 2];
  return [[xc - r, y0 + g], [xc + r, y0 + g], ...Array.from({ length: 7 }, (_, i): Pt => { const a = (Math.PI * i) / 6; return [xc + r * Math.cos(a), yc + r * Math.sin(a)]; })];
}

/** The North Eastern's oval number plate: brass figures and rim on a dark ground. */
function numberPlate(t: Steam, s: number, text: string, z: number): void {
  const m = t.m;
  const oval = (k: number, d: number): Vec3[] => ngon(24, 1, 0, 0, 0).map(([u, v]): Vec3 => [t.X(13.515) + u * (0.3 - k), 1.815 + v * (0.19 - k), s * (z + d)]);
  m.scope("number plate", () => {
    stud(m, "brass", oval(0, 0.014), [0, 0, -s * 0.02]);
    face(m, "plate", oval(0.022, 0.017), [0, 0, s]);
    const [h, w, gap] = [0.15, 0.085, 0.03];
    const u0 = t.X(13.515) - (s * strokeWidth(text, w, gap)) / 2;
    m.facets("brass", strokeText(text, u0, 1.74, h, w, gap, s < 0, 0.025).map(([u, v]): Vec3 => [u, v, s * (z + 0.02)]), [0, 0, s]);
  });
}

function cab(t: Steam, look: A2Look): void {
  const m = t.m;
  const { x0, x1, half, y0, eave } = CAB;
  m.scope("cab", () => {
    for (const s of [-1, 1]) {
      m.slab("paint", ([[x0, y0], [x1, y0], [x1, eave], [x0, eave]] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, s * half]), [0, 0, -s * 0.04]);
      // the low sheet that carries the cab side on under the firebox, down the board's step
      const low: Pt[] = [[11.5, 1.345], [x0 + 0.002, 1.345], [x0 + 0.002, HIGH], [11.32, HIGH], [11.38, 1.52], [11.43, 1.4]];
      m.slab("paint", low.map(([x, y]): Vec3 => [t.X(x), y, s * half]), [0, 0, -s * 0.24]);
      m.scope("windows", () => {
        for (const [a, b] of [[12.95, 13.42], [13.57, 14.04]] as Pt[]) {
          const W = (g: number, z: number) => arched(a, b, 2.34, 3.02, g).map(([x, y]): Vec3 => [t.X(x), y, s * (half + z)]);
          face(m, "line", W(-0.03, 0.003), [0, 0, s]);
          face(m, "wood", W(0, 0.006), [0, 0, s]);
          face(m, "glass", W(0.035, 0.009), [0, 0, s]);
        }
        t.sideBox("wood", s, 12.92, 14.07, 2.27, 2.305, half - 0.01, half + 0.035);
      });
      m.scope("hand rails", () => {
        m.rod("steel", [t.X(x1 + 0.035), 1.4, s * (half - 0.02)], [t.X(x1 + 0.035), 2.9, s * (half - 0.02)], 0.018, 5);
        for (const y of [1.42, 2.88]) m.rod("steel", [t.X(x1 - 0.01), y, s * (half - 0.02)], [t.X(x1 + 0.035), y, s * (half - 0.02)], 0.014, 4);
      });
    }
    m.scope("front sheet", () => {
      t.section("paint", x0 + 0.002, x0 + 0.05, mirrored([[half - 0.002, y0], [half - 0.002, eave], ...ROOF_HALF.slice(1).map(([z, y]): Pt => [z - 0.012, y - 0.015])]));
      // the tall glasses that follow the roof beside the boiler
      for (const s of [-1, 1]) {
        const g: Pt[] = [[1.06, 2.72], [1.24, 2.72], [1.24, 3.18], [1.09, 3.42], [0.92, 3.54]];
        m.slab("glass", g.map(([z, y]): Vec3 => [t.X(x0 - 0.008), y, s * z]), [-0.02, 0, 0]);
      }
    });
    m.scope("roof", () => {
      const [xa, xb, th] = [x0 - 0.08, END - 0.12, 0.03];
      const ring = mirrored(ROOF_HALF);
      for (let i = 0; i + 1 < ring.length; i++) {
        const [a, b] = [ring[i]!, ring[i + 1]!];
        const out: Vec3 = [0, a[0] - b[0], b[1] - a[1]];
        const L = Math.hypot(out[1], out[2]);
        m.slab("roof", [[t.X(xa), a[1], a[0]], [t.X(xb), a[1], a[0]], [t.X(xb), b[1], b[0]], [t.X(xa), b[1], b[0]]], [0, (-out[1] / L) * th, (-out[2] / L) * th]);
      }
      t.section("roof", 13.05, 13.85, [[-0.42, 3.78], [0.42, 3.78], [0.4, 3.87], [0.24, 3.91], [-0.24, 3.91], [-0.4, 3.87]]);
    });
    m.scope("footplate", () => {
      t.box("inside", x0 + 0.04, x1 + 0.2, 1.31, 1.338, -half + 0.05, half - 0.05);
      t.box("inside", x0 + 0.055, x0 + 0.35, 1.33, 3.2, -0.85, 0.85);
      t.box("black", x0 + 0.34, x0 + 0.38, 1.8, 2.12, -0.24, 0.24);
      for (const [z, y] of [[-0.45, 2.7], [0, 2.9], [0.4, 2.75]] as Pt[]) t.cylX("brass", x0 + 0.34, x0 + 0.39, z, y, 0.08, 6);
      t.box("steel", x0 + 0.34, x0 + 0.42, 2.42, 2.47, -0.5, 0.5);
    });
  });
  m.scope("numbers", () => {
    for (const s of [-1, 1]) {
      panel(t, look, s, x0 + 0.1, x1 - 0.1, 1.46, 2.17, half, 0.05);
      if (look.ner) numberPlate(t, s, look.number, half);
      else if (look.numberOnTender) stud(m, "brass", ngon(14, 1, 0, 0, 0).map(([u, v]): Vec3 => [t.X(13.5) + u * 0.1, 1.86 + v * 0.14, s * (half + 0.012)]), [0, 0, -s * 0.02]);
      else lettering(t, look, s, look.number, 13.515, 1.68, 0.31, half, { w: 0.2, gap: 0.07, stroke: 0.054 });
    }
  });
}

function underCab(t: Steam, look: A2Look): void {
  const m = t.m;
  m.scope("ash pan", () => {
    for (const s of [-1, 1]) m.slab("black", ([[11.55, 1.3], [11.55, 0.62], [12.12, 0.62], [12.12, 1.3]] as Pt[]).map(([x, y]): Vec3 => [t.X(x), y, s * 0.98]), [0, 0, -s * 0.3]);
  });
  m.scope("rear frame", () => {
    for (const s of [-1, 1]) {
      if (look.outsideTrail) t.sideBox("frame", s, 12.12, 14.4, 0.98, 1.3, 0.86, 0.9);
      else t.sideBox("frame", s, 12.02, 14.4, 0.7, 1.3, 0.54, 0.6);
    }
    t.box("black", 14.4, 14.62, 0.84, 1.3, -1.2, 1.2);
    t.box("steel", 14.6, END, 0.86, 1.0, -0.12, 0.12);
  });
  m.scope("cab steps", () => {
    for (const s of [-1, 1]) {
      for (const [y, z] of [[0.48, 1.3], [0.88, 1.3]] as Pt[]) t.sideBox("black", s, 14.0, 14.36, y - 0.03, y, 1.03, z);
      for (const x of [14.01, 14.32]) t.sideBox("black", s, x, x + 0.03, 0.45, 1.3, 1.03, 1.07);
    }
  });
}

function engine(look: A2Look): LocoSpec {
  const { lead, coupled, trail } = RAVEN_A2_AXLES;
  return {
    title: "LNER A2 Raven",
    palette: look.palette,
    heads: [0, END],
    beams: { front: false, rear: false },
    frame: { x0: 0.6, x1: 12.0, top: 1.48 },
    gear: {
      leanWheels: true,
      wheels: [
        ...lead.map((x) => ({ x, d: RAVEN_A2_WHEELS.lead, spokes: 12 })),
        ...coupled.map((x) => ({ x, d: RAVEN_A2_WHEELS.coupled, spokes: 20 })),
        { x: trail, d: RAVEN_A2_WHEELS.trail, spokes: 12, outsideBoxes: look.outsideTrail },
      ],
      // three cylinders 483 x 660 mm in line over the bogie, all on the first coupled axle; the valve gear is inside
      engines: [{ coupled: [2, 3, 4], main: 2, cylinder: CYLINDER, crank: 0.33, phase: 0.3 }],
      cylinderZ: 1.02, reference: 2, wheelMaterial: "wheel", cylinderMat: "casing", cylinderCoverMat: "cover", ownCylinders: true,
      cylinderDressing: (m, s, c) => {
        const ring = (r: number): Ring => ngon(20, r, Math.PI / 20, c.z, c.y);
        // the round lagging between its bright covers, lined at both ends, and the casting that joins it to the frames
        m.sweep("paint", "x", ring(0.285), c.x0 + 0.12, ring(0.285), c.x1 - 0.12);
        for (const [a, b] of [[c.x0 + 0.05, c.x0 + 0.13], [c.x1 - 0.13, c.x1 - 0.05]] as Pt[]) m.sweep("cover", "x", ring(0.295), a, ring(0.295), b);
        for (const x of [c.x0 + 0.17, c.x1 - 0.17]) m.sweep("line", "x", ring(0.289), x - 0.009, ring(0.289), x + 0.009);
        m.sweep("cover", "x", ring(0.2), c.x0, ring(0.27), c.x0 + 0.06);
        m.sweep("cover", "x", ring(0.27), c.x1 - 0.06, ring(0.2), c.x1);
        m.rod("steel", [c.x1 - 0.01, c.y, c.z], [c.x1 + 0.1, c.y, c.z], 0.04, 8);
        m.box("casing", (c.x0 + c.x1) / 2, s * 0.775, c.x1 - c.x0 - 0.28, 0.35, 0.86, 1.48);
      },
    },
    extras: (t) => {
      boiler(t);
      smokeboxDoor(t);
      firebox(t);
      handrails(t);
      mountings(t);
      runningBoard(t);
      splashers(t, look);
      front(t, look);
      cab(t, look);
      underCab(t, look);
    },
  };
}

// --- the North Eastern tender of 4,125 gallons, on six wheels ---

export const RAVEN_A2_TENDER_AXLES = [1.676, 3.607, 5.537] as const;
const T_HEADS = 7.35;
const T_BEAM = T_HEADS - BEAM;
const TANK = { x0: 0.08, x1: 6.55, half: 1.25, y0: 1.31, top: 2.78, lip: 1.3 };
/** The plated coal guard with its rails: its foot, its slanting front, its rear. */
const GUARD = { foot: 1.25, front: 1.78, rear: 5.75, y1: 3.18, z: 1.13 };

function tenderBody(t: Steam, look: A2Look): void {
  const m = t.m;
  const { x0, x1, half, y0, top, lip } = TANK;
  /** The upper edge: low beside the cab doorway, then level. */
  const EDGE: Pt[] = [[x0, 2.6], [0.2, 2.64], [0.34, 2.72], [0.5, top], [x1, top]];
  m.scope("tank", () => {
    for (const s of [-1, 1]) {
      for (let i = 0; i + 1 < EDGE.length; i++) {
        const [a, b] = [EDGE[i]!, EDGE[i + 1]!];
        const P = (x: number, y: number, z: number): Vec3 => [t.X(x), y, s * z];
        face(m, "tender", [P(a[0], y0, half), P(b[0], y0, half), P(b[0], b[1] - 0.06, half), P(a[0], a[1] - 0.06, half)], [0, 0, s]);
        // the coping flares out along the edge
        face(m, "tender", [P(a[0], a[1] - 0.06, half), P(b[0], b[1] - 0.06, half), P(b[0], b[1], lip), P(a[0], a[1], lip)], [0, -0.5, s]);
        face(m, "tender", [P(a[0], a[1], lip), P(b[0], b[1], lip), P(b[0], b[1], half - 0.05), P(a[0], a[1], half - 0.05)], [0, 1, 0]);
        if (i < 3) face(m, "tenderTop", [P(a[0], y0, half - 0.05), P(b[0], y0, half - 0.05), P(b[0], b[1], half - 0.05), P(a[0], a[1], half - 0.05)], [0, 0, -s]);
      }
      const P = (y: number, z: number): Vec3 => [t.X(x0), y, s * z];
      face(m, "tender", [P(y0, half - 0.05), P(y0, half), P(2.54, half), P(2.6, lip), P(2.6, half - 0.05)], [1, 0, 0]);
      const R = (y: number, z: number): Vec3 => [t.X(x1), y, s * z];
      face(m, "tender", [R(top - 0.06, half), R(top, lip), R(top, 0), R(top - 0.06, 0)], [-1, 0, 0]);
      face(m, "tender", [R(y0, 0), R(y0, half), R(top - 0.06, half), R(top - 0.06, 0)], [-1, 0, 0]);
      m.rod("steel", [t.X(0.03), 1.4, s * (half - 0.02)], [t.X(0.03), 2.5, s * (half - 0.02)], 0.017, 6);
      for (const y of [1.42, 2.48]) m.rod("steel", [t.X(0.03), y, s * (half - 0.02)], [t.X(x0 + 0.01), y, s * (half - 0.02)], 0.013, 4);
      m.rod("steel", [t.X(x1 + 0.05), 1.5, s * 1.15], [t.X(x1 + 0.05), 2.55, s * 1.15], 0.016, 6);
      for (const y of [1.55, 2.5]) m.rod("steel", [t.X(x1 - 0.01), y, s * 1.15], [t.X(x1 + 0.05), y, s * 1.15], 0.013, 4);
    }
    // the front plate with the shovelling hole, and the deck
    t.box("tenderTop", 0.5, 0.54, y0, 2.76, -half + 0.052, half - 0.052);
    t.box("inside", 0.488, 0.51, 1.5, 2.3, -0.3, 0.3);
    t.box("steel", 0.32, 0.51, 1.46, 1.5, -0.32, 0.32);
    for (const z of [-0.75, 0.75]) t.box("brass", 0.45, 0.5, 1.9, 2.25, z - 0.02, z + 0.02);
    t.box("tenderTop", 0.53, x1 - 0.01, 2.72, 2.765, -half + 0.052, half - 0.052);
    lathe(t, "tenderTop", 6.12, [[2.76, 0.2], [2.95, 0.2], [2.98, 0.16]], { n: 12 });
  });
  m.scope("coal rails", () => {
    const { foot, front: fr, rear, y1, z } = GUARD;
    const y = 2.76;
    for (const s of [-1, 1]) {
      m.slab("black", ([[foot, y], [rear, y], [rear, y1], [fr, y1]] as Pt[]).map(([x, h]): Vec3 => [t.X(x), h, s * z]), [0, 0, -s * 0.025]);
      for (const h of [2.86, 2.95, 3.04, 3.13]) t.sideBox("rim", s, foot + ((h - y) / (y1 - y)) * (fr - foot) + 0.03, rear, h - 0.014, h + 0.014, z - 0.005, z + 0.02);
    }
    t.box("black", rear, rear + 0.025, y, y1, -z, z);
    for (const h of [2.86, 2.95, 3.04, 3.13]) t.box("rim", rear + 0.02, rear + 0.045, h - 0.014, h + 0.014, -z, z);
  });
  m.scope("coal", () => {
    const st: Array<[number, number, number]> = [[0.95, 2.86, 0.7], [1.5, 3.12, 0.62], [2.3, 3.28, 0.74], [3.1, 3.36, 0.58], [4.0, 3.27, 0.7], [4.9, 3.24, 0.6], [5.74, 3.02, 0.75]];
    const sec = ([, h, k]: [number, number, number]): Pt[] => [[-1.1, 2.755], [1.1, 2.755], [1.04 * k + 0.05, h - 0.09], [0.45 * k, h], [-0.5 * k, h - 0.02], [-1.04 * k - 0.03, h - 0.1]];
    for (let i = 0; i + 1 < st.length; i++) m.sweep("coal", "x", sec(st[i]!), t.X(st[i]![0]), sec(st[i + 1]!), t.X(st[i + 1]![0]), i === 0);
  });
  m.scope("sides", () => {
    for (const s of [-1, 1]) {
      panel(t, look, s, x0 + 0.17, x1 - 0.14, y0 + 0.12, 2.55, half);
      if (look.ner) {
        const style = { w: 0.15, gap: 0.06, stroke: 0.042 };
        lettering(t, look, s, "NORTH", 3.32 + s * 1.35, 1.9, 0.22, half, style);
        nerArms(t, s, 3.32, 1.98, half);
        lettering(t, look, s, "EASTERN", 3.32 - s * 1.35, 1.9, 0.22, half, style);
        continue;
      }
      const [h, y, pitch] = look.numberOnTender ? [0.22, 2.16, 1.0] : [0.31, 1.86, 1.12];
      [...look.tenderText].forEach((c, i) => lettering(t, look, s, c, 3.32 - s * (i - (look.tenderText.length - 1) / 2) * pitch, y, h, half, { w: h * 0.74, stroke: h * 0.19 }));
      if (look.numberOnTender) lettering(t, look, s, look.number, 3.32, 1.6, 0.35, half, { w: 0.25, gap: 0.1, stroke: 0.066 });
    }
  });
}

/** The railway's arms: three shields in an oval garter under a crest. */
function nerArms(t: Steam, s: number, x: number, y: number, z: number): void {
  t.m.scope("arms", () => {
    const shape = (mt: string, d: number, pts: Pt[]) => face(t.m, mt, pts.map(([u, v]): Vec3 => [t.X(x) + s * u, y + v, s * (z + d)]), [0, 0, s]);
    const oval = (k: number): Pt[] => ngon(18, 1, 0, 0, 0).map(([u, v]): Pt => [u * (0.15 - k), v * (0.2 - k)]);
    shape("letter", 0.006, oval(0));
    shape("arms", 0.009, oval(0.022));
    for (const [u, v] of [[-0.056, 0.05], [0.056, 0.05], [0, -0.085]] as Pt[])
      shape("letter", 0.012, [[u, v - 0.06], [u + 0.042, v - 0.015], [u + 0.042, v + 0.05], [u - 0.042, v + 0.05], [u - 0.042, v - 0.015]]);
    shape("letter", 0.006, [[-0.05, 0.205], [0.05, 0.205], [0.075, 0.27], [0, 0.3], [-0.075, 0.27]]);
  });
}

/** Under the tank: the deep sole plate, the outside frames with their horn plates and springs, the steps and the rear beam. */
function tenderFrame(t: Steam): void {
  const m = t.m;
  const ax = RAVEN_A2_TENDER_AXLES;
  m.scope("footplate", () => {
    t.box("black", 0.02, T_BEAM - 0.03, 1.12, TANK.y0 + 0.002, -1.32, 1.32);
    for (const s of [-1, 1]) stripe(t, "redLine", s, [[0.05, 1.15], [T_BEAM - 0.06, 1.15]], 1.324, 0.013);
    t.box("black", 0, 0.12, 0.8, 1.115, -1.15, 1.15);
  });
  m.scope("outside frames", () => {
    for (const s of [-1, 1]) {
      t.sideBox("frame", s, 0.13, T_BEAM - 0.06, 0.86, 1.115, 0.87, 0.895);
      for (const x of ax) {
        m.slab("frame", ([[x - 0.46, 0.87], [x - 0.27, 0.36], [x + 0.27, 0.36], [x + 0.46, 0.87]] as Pt[]).map(([a, b]): Vec3 => [t.X(a), b, s * 0.892]), [0, 0, -s * 0.02]);
        // the spring over the box and the two hangers that lean out to it
        m.slab("rim", ([[x - 0.5, 0.98], [x - 0.26, 0.86], [x + 0.26, 0.86], [x + 0.5, 0.98], [x + 0.5, 1.02], [x - 0.5, 1.02]] as Pt[]).map(([a, b]): Vec3 => [t.X(a), b, s * 1.07]), [0, 0, -s * 0.09]);
        for (const d of [-0.49, 0.49]) t.sideBox("black", s, x + d - 0.03, x + d + 0.03, 0.94, 1.115, 1.0, 1.085);
      }
      t.sideBox("black", s, ax[0] - 0.2, ax[2] + 0.2, 0.32, 0.355, 1.0, 1.03);
      for (const x of ax) t.sideBox("black", s, x - 0.03, x + 0.03, 0.34, 0.46, 0.99, 1.04);
      for (const x of [0.2, 6.35]) {
        t.sideBox("black", s, x, x + 0.3, 0.5, 0.53, 1.05, 1.3);
        for (const d of [0, 0.27]) t.sideBox("black", s, x + d, x + d + 0.03, 0.5, 1.115, 1.1, 1.13);
      }
    }
  });
  m.scope("rear draw gear", () => {
    t.box("black", T_BEAM - 0.05, T_BEAM, 0.86, 1.3, -1.28, 1.28);
    for (const z of [-0.865, 0.865]) {
      t.cylX("buffer", T_BEAM, T_BEAM + 0.27, z, 1.06, 0.13, 12);
      t.cylX("steel", T_BEAM + 0.27, T_HEADS - 0.05, z, 1.06, 0.07, 10);
      t.cylX("steel", T_HEADS - 0.05, T_HEADS, z, 1.06, 0.205, 18);
    }
    t.box("black", T_BEAM, T_BEAM + 0.16, 1.0, 1.12, -0.045, 0.045);
    t.box("steel", T_BEAM + 0.15, T_BEAM + 0.2, 0.55, 1.12, -0.05, 0.05);
    for (const s of [-1, 1]) t.sideBox("black", s, 6.62, 6.68, 0.14, 0.87, 0.7, 0.8);
    const lamp = ngon(8, 0.05, 0, 0.0, 2.9);
    t.box("black", TANK.x1 - 0.2, TANK.x1 - 0.05, 2.77, 3.0, -0.07, 0.07);
    m.sweep("lampRed", "x", lamp, t.X(TANK.x1 - 0.06), lamp, t.X(TANK.x1 - 0.03));
  });
}

function tender(look: A2Look): LocoSpec {
  return {
    title: "LNER A2 Raven tender",
    palette: { ...look.palette, lampRed: { color: "#c5231c", roughness: 0.4 } },
    heads: [0, T_HEADS],
    beams: { front: false, rear: false },
    frame: { x0: 0.15, x1: T_BEAM - 0.08, top: 1.1 },
    gear: { wheels: RAVEN_A2_TENDER_AXLES.map((x) => ({ x, d: RAVEN_A2_WHEELS.tender, spokes: 12, outsideBoxes: true })), engines: [], cylinderZ: 1.02, reference: 0, wheelMaterial: "wheel" },
    extras: (t) => {
      tenderBody(t, look);
      tenderFrame(t);
    },
  };
}

/** The spec of the engine or its tender. */
export function ravenA2Spec(unit: string, livery: string): LocoSpec {
  const look = ravenA2Look(livery);
  return unit === "tender" ? tender(look) : engine(look);
}

/** What the distant model is drawn from: the same outline in the kit's own terms (lodSteam.ts). */
export function ravenA2LodSpec(unit: string, livery: string): LocoSpec {
  const full = ravenA2Spec(unit, livery);
  const { extras: _, ...base } = full;
  if (unit === "tender") {
    return {
      ...base,
      palette: { ...full.palette, beam: full.palette.black! },
      prisms: [{ name: "tank", x0: TANK.x0, x1: TANK.x1, half: [[TANK.half, 1.12], [TANK.half, TANK.top]], mat: "tender" }],
      coal: { x0: 1.4, x1: GUARD.rear, y: TANK.top, half: 1.1, rise: 0.5 },
      beams: { front: false, y0: 0.86, y1: 1.3, half: 1.28, length: [0, BEAM] },
    };
  }
  return {
    ...base,
    // the kit paints the cylinders in "paint": black here, the green its own
    palette: { ...full.palette, body: full.palette.paint!, paint: full.palette.casing! },
    frame: undefined,
    gear: { ...full.gear, engines: [] },
    boiler: { x0: SB.x0, x1: CAB.x0, y: SB.y, r: SB.r, smokebox: SB.x1 - SB.x0, paint: "body" },
    chimney: { x: CHIMNEY.x, top: CHIMNEY.top, r: 0.27 },
    domes: [{ x: DOME.x, top: DOME.top, r: 0.34, mat: "body" }],
    runningBoard: { profile: [[0.5, 1.335], [1.6, 1.57], [11.2, HIGH], [11.5, 1.335], [14.32, 1.335]], half: BOARD_HALF, valance: VALANCE },
    cab: { mat: "body", x0: CAB.x0, x1: CAB.x1, half: [[CAB.half, CAB.y0], [CAB.half, CAB.eave], [0.95, 3.61], [0, CAB.ridge]], roofY: CAB.eave, windows: [{ x0: 12.95, x1: 14.04, y0: 2.36, y1: 3.0 }] },
    prisms: [{ name: "cylinders", x0: CYLINDER.x0, x1: CYLINDER.x1, half: [[1.3, 0.8], [1.3, 1.34]], mat: "body" }],
    beams: { rear: false, y0: 0.9, y1: 1.33, half: 1.27, length: [BEAM, 0] },
  };
}
