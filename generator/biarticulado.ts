// Curitiba's red bi-articulated express bus in its own shape (docs/models/recognisable-buses.md): the CAIO
// body on Volvo's B12M chassis, measured on the photographs in assets/curitiba-biarticulado/. A deep
// windscreen under a black hood with the destination in amber, triangular lamps either side of a
// black grille, red mirrors on arms from the hood; the black field round the cab's side window cut off
// on a slant; five double doors at the height of the tube stations, narrow emergency doors opposite;
// grey bellows as tall as the body. Heights are metres above the road, u metres from the nose, d
// metres back from an end's tip, lat metres off the centre line, the viewer's right positive.

import type { Vec3 } from "./meshCore.ts";
import type { NoseQuery, Pt } from "./cabNose.ts";
import type { BusFace } from "./busFace.ts";
import { onSide, sideSlab } from "./busKit.ts";
import { onPiece, sideText } from "./busSideText.ts";
import type { CityCtx } from "./cityBuses.ts";
import { disc, letter, patch, rounded, toU, wipers } from "./facePatch.ts";
import { edgeAt } from "./seriesCab.ts";
import { block } from "./vehicleParts.ts";
import type { WorldBusSpec } from "./worldBusKit.ts";

const L = 25;
const HW = 1.3;
/** Heights: the floor's edge, the rubbing strip, the doors' sill, the glass, the eave, the crown. */
const Y = { floor: 0.3, rub: [1.08, 1.125], sill: 0.95, glass: [1.86, 2.82], eave: 2.95, crown: 3.3 } as const;
const AXLES = [2.6, 8.8, 15.3, 22.0] as const;
const BODIES: Array<[number, number]> = [[0, 10.4], [11.8, 16.8], [18.2, L]];
const DOORS: ReadonlyArray<readonly [number, number]> = [[3.55, 4.7], [6.75, 7.9], [12.95, 14.1], [18.95, 20.1], [22.72, 23.8]];

const FRONT_PROFILE: Pt[] = [[0.3, 0.06], [0.45, 0], [0.85, 0.01], [0.88, 0.035], [1.3, 0.06], [2.7, 0.27], [3.1, 0.37], [3.24, 0.5], [3.3, 0.75]];
const FRONT_JOIN: Pt[] = [[0.3, 0.6], [2.6, 0.6], [3.1, 0.75], [3.3, 0.95]];
const REAR_PROFILE: Pt[] = [[0.3, 0.05], [0.45, 0], [0.86, 0], [0.89, 0.03], [1.9, 0.05], [2.05, 0.09], [3.05, 0.17], [3.2, 0.26], [3.3, 0.55]];
const REAR_JOIN: Pt[] = [[0.3, 0.45], [2.9, 0.45], [3.3, 0.75]];

const HOOD = { black: "gloss", y: [2.74, 3.2] } as const;
/** The cab's black field on the sides: its foot, rising on a slant to its rear edge at u 1.92. */
const FIELD_END = 1.92;
const field = (u: number): number => edgeAt([[0.42, 1.02], [FIELD_END, 1.74]], u);
/** The cab window's foot over it. */
const sill = (u: number): number => Math.max(1.62, field(u) + 0.09);

const RECT = (w: number, h: number): Pt[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
const mirror = (s: number, pts: readonly Pt[]): Pt[] => pts.map(([a, y]) => [s * a, y]);

const front: BusFace = {
  bands: [[Y.floor, 3.28, "body"]],
  roof: "body",
  face: {
    dJoin: 0.95, joinBack: FRONT_JOIN, dSide: 0.5, profile: FRONT_PROFILE,
    corner: [[0.3, 0.2], [3.1, 0.2], [3.3, 0.16]], cornerDepth: [[0.3, 0.2], [3.1, 0.2], [3.3, 0.1]],
    bulge: [[0.3, 0.1], [2.7, 0.1], [3.3, 0.03]],
    cols: [3, 4, 1, 1], tolerance: 0.03, rows: [0.45, 0.85, 0.88, 1.3, 2.0, 2.72, 3.1, 3.22], roofFrom: 3.28, panes: [],
    layers: [
      { mat: "slot", name: "bumper slot", where: { face: true, y: [0.49, 0.62] }, inside: (q) => Math.abs(q.u) <= 1 && q.y >= 0.49 && q.y <= 0.62 },
      { mat: "rubber", name: "screen rubber", where: { y: [1.3, HOOD.y[1]] }, inside: (q) => Math.abs(q.u) <= 1.25 && q.y >= 1.3 && q.y <= HOOD.y[1] },
      { mat: "glass", name: "windscreen", where: { face: true, y: [1.36, 2.68] }, inside: (q) => Math.abs(q.u) <= 1 && q.y >= 1.36 && q.y <= 2.68 },
      { mat: HOOD.black, name: "hood", where: { face: true, y: HOOD.y }, inside: (q) => Math.abs(q.u) <= 1 && q.y >= HOOD.y[0] && q.y <= HOOD.y[1] },
      { mat: "gloss", name: "cab field", where: { side: true, y: [1, 2.86] }, inside: (q: NoseQuery) => Math.abs(q.u) >= 2 && q.y >= field(q.d) && q.y <= 2.86 },
    ],
    fittings: (m, n) => {
      m.scope("grille", () => {
        patch(m, n, "slot", toU(n, [[-0.62, 0.93], [0.62, 0.93], [0.74, 1.09], [-0.74, 1.09]]), 0.004);
        n.plate("silver", 0, 1.01, disc(0.05, 10), 0.012, 0.03);
        letter(m, n, "ink", "GD349", -0.66, 1.135, 0.12, 0.008);
        // Volvo's iron mark
        n.plate("silver", 0, 1.2, RECT(0.1, 0.07), 0.01, 0.03);
        patch(m, n, "silver", toU(n, [[-0.15, 1.13], [-0.12, 1.13], [0.16, 1.27], [0.13, 1.27]]), 0.014);
      });
      m.scope("lamps", () => {
        for (const s of [-1, 1]) {
          patch(m, n, "silver", toU(n, mirror(s, s > 0 ? [[0.72, 0.89], [1.235, 0.89], [1.225, 1.24], [1.13, 1.2]] : [[1.13, 1.2], [1.225, 1.24], [1.235, 0.89], [0.72, 0.89]])), 0.006);
          n.plate("chrome", s * 1.02, 1.0, disc(0.085, 12), 0.02, 0.05);
          n.plate("lampHead", s * 1.02, 1.0, disc(0.07, 12), 0.027, 0.02);
          n.plate("lampHead", s * 0.86, 0.94, disc(0.038, 8), 0.02, 0.03);
          n.plate("lampAmber", s * 1.12, 1.13, disc(0.035, 8), 0.02, 0.03);
          n.plate("lampAmber", s * 1.0, 3.12, disc(0.03, 8), 0.016, 0.03);
        }
      });
      m.scope("plate", () => { n.plate("plate", 0, 0.75, RECT(0.42, 0.13), 0.014, 0.04); });
      m.scope("display", () => {
        letter(m, n, "signText", "PINHEIRINHO", 0.12, 2.87, 0.17, 0.006, true);
        letter(m, n, "signText", "603", -0.86, 2.87, 0.17, 0.006, true);
      });
      m.scope("post", () => { patch(m, n, "rubber", toU(n, [[-0.02, 1.36], [0.02, 1.36], [0.02, 2.68], [-0.02, 2.68]]), 0.006); });
      m.scope("access sign", () => {
        n.plate("blue", 0.42, 1.52, RECT(0.17, 0.19), 0.01, 0.02);
        patch(m, n, "white", toU(n, [[0.4, 1.46], [0.45, 1.46], [0.45, 1.58], [0.4, 1.58]]), 0.014);
      });
      // hung from the head of the screen
      wipers(m, n, [[[-0.1, 2.72], [-0.52, 2.0]], [[-0.47, 2.38], [-0.62, 1.62]], [[0.1, 2.72], [0.4, 2.0]], [[0.33, 2.38], [0.5, 1.68]]]);
    },
  },
};

const rear: BusFace = {
  bands: [[Y.floor, 3.28, "body"]],
  roof: "body",
  face: {
    dJoin: 0.75, joinBack: REAR_JOIN, dSide: 0.35, profile: REAR_PROFILE,
    corner: [[0.3, 0.2], [3.05, 0.2], [3.3, 0.16]], cornerDepth: [[0.3, 0.2], [3.0, 0.19], [3.3, 0.1]],
    bulge: [[0.3, 0.05], [3.0, 0.05], [3.3, 0.02]],
    cols: [2, 3, 1, 1], tolerance: 0.04, rows: [0.45, 0.86, 0.89, 1.9, 2.05, 3.05, 3.2], roofFrom: 3.28, panes: [], layers: [],
    fittings: (m, n) => {
      m.scope("window", () => {
        patch(m, n, "rubber", toU(n, rounded([-1.04, 1.04], [2.0, 3.08], 0.15, 0.15)), 0.004);
        patch(m, n, "glass", toU(n, rounded([-0.99, 0.99], [2.05, 3.03], 0.12, 0.12)), 0.012);
        // the flap's handle under it, a shallow bow
        patch(m, n, "slot", toU(n, [[-0.62, 1.86], [0.62, 1.86], [0.78, 1.93], [-0.78, 1.93]]), 0.006);
      });
      m.scope("lettering", () => {
        letter(m, n, "ink", "GD349", 0.62, 1.5, 0.2, 0.006);
        letter(m, n, "ink", "CURITIBA", 0.06, 1.33, 0.085, 0.006);
        n.plate("crest", -0.36, 1.38, [[-0.05, 0.07], [-0.05, -0.02], [0, -0.08], [0.05, -0.02], [0.05, 0.07]], 0.008, 0.02);
        n.plate("blue", -0.62, 1.2, RECT(0.17, 0.19), 0.008, 0.02);
        n.plate("white", -0.62, 1.2, RECT(0.05, 0.12), 0.012, 0.02);
      });
      m.scope("plate", () => {
        n.plate("shade", 0, 1.02, [[-0.42, -0.1], [0.42, -0.1], [0.34, 0.11], [-0.34, 0.11]], 0.008, 0.04);
        n.plate("plate", 0, 1.02, RECT(0.42, 0.13), 0.014, 0.03);
      });
      m.scope("tail lamps", () => {
        for (const s of [-1, 1]) {
          const h: Pt[] = [[0.93, 0.93], [1.2, 0.92], [1.2, 1.62], [1.15, 1.6], [0.87, 1.12]];
          patch(m, n, "housing", toU(n, mirror(s, s > 0 ? h : [...h].reverse())), 0.006);
          for (const [a, y, r, lens] of [[1.115, 1.4, 0.042, "lampAmber"], [1.05, 1.22, 0.075, "lampRed"], [1.05, 1.03, 0.06, "lampRed"], [0.93, 1.09, 0.04, "lampHead"]] as const) n.plate(lens, s * a, y, disc(r, 10), 0.02, 0.04);
          n.plate("reflector", s * 0.86, 0.72, RECT(0.16, 0.05), 0.012, 0.03);
          n.plate("lampRed", s * 0.98, 3.15, disc(0.03, 8), 0.012, 0.03);
        }
      });
    },
  },
};

const PANE = { glass: [Y.glass[0], Y.glass[1]] as [number, number], surround: [Y.glass[0] - 0.05, Y.glass[1] + 0.05] as [number, number], inset: 0.05, vent: 2.46, surroundMat: "rubber", round: 0.07 };
/** The windows, in groups that share their rubber. */
const WINDOWS: Record<1 | -1, ReadonlyArray<readonly [number, number]>> = {
  1: [[2.08, 3.4], [4.86, 5.7], [5.74, 6.6], [8.05, 9.1], [9.14, 10.2], [11.95, 12.8], [14.25, 15.4], [15.44, 16.6], [18.32, 18.82], [20.25, 21.4], [21.44, 22.58], [23.92, 24.52]],
  [-1]: [[2.08, 3.5], [5.6, 6.88], [6.92, 8.2], [8.24, 9.19], [9.23, 10.2], [12.0, 13.5], [13.54, 15.04], [15.08, 16.55], [18.4, 19.4], [19.44, 20.44], [20.48, 21.5], [23.72, 24.52]],
};
/** The emergency doors on the left: a red leaf with a narrow light. */
const ESCAPES: ReadonlyArray<readonly [number, number]> = [[3.65, 4.6], [22.72, 23.56]];

function side(c: CityCtx, s: 1 | -1): void {
  const { x, d } = c;
  for (const [a, b] of WINDOWS[s]) d.pane(s, x(b), x(a), PANE);
  // the cab's field and window behind the front's own
  const j = 0.585;
  d.fit("cab window", x(1.3), () => {
    onPiece(c, s, "gloss", [[j, field(j)], [FIELD_END, field(FIELD_END)], [FIELD_END, 2.86], [j, 2.86]], 0.004);
    onPiece(c, s, "glass", [[j + 0.04, sill(j + 0.04)], [1.24, sill(1.24)], [1.24, 2.79], [j + 0.04, 2.79]], 0.01);
    onPiece(c, s, "glass", [[1.28, sill(1.28)], [FIELD_END - 0.07, sill(FIELD_END - 0.07)], [FIELD_END - 0.07, 2.79], [1.28, 2.79]], 0.01);
  });
  d.sideShape(s, "gloss", [[x(0.3), 1.02], [x(0.3), 2.86], [x(FIELD_END), 2.86], [x(FIELD_END), field(FIELD_END)]]);
  d.fit("lettering", x(3), () => {
    sideText(c, s, "ink", "cidade", 2.8, 1.62, 0.13, 0.07, 0.005);
    sideText(c, s, "ink", "de", 2.8, 1.45, 0.13, 0.07, 0.005);
    sideText(c, s, "ink", "curitiba", 2.8, 1.28, 0.13, 0.07, 0.005);
  });
  d.fit("lettering", x(15.9), () => sideText(c, s, "ink", "GD349", 15.9, 1.48, 0.2, 0.13, 0.005));
  for (const u of [9.3, 21.0]) d.fit("lettering", x(u), () => {
    sideText(c, s, "ink", "CURITIBA", u, 1.5, 0.13, 0.09, 0.005);
    const [k, e] = [u + s * 0.62, 0.075];
    onPiece(c, s, "crest", [[k - e, 1.66], [k - e, 1.52], [k, 1.44], [k + e, 1.52], [k + e, 1.66]], 0.008);
  });
}

/** A slatted grille low on side `s`, u a to b. */
function louvre(c: CityCtx, s: number, a: number, b: number, y0: number, y1: number, n: number): void {
  c.d.fit("grilles", c.x((a + b) / 2), () => {
    const m = c.m();
    sideSlab(m, "shade", c.frame, s, c.x(b), c.x(a), y0, y1, 0.005);
    const p = (y1 - y0) / n;
    for (let i = 0; i < n; i++) sideSlab(m, "body", c.frame, s, c.x(b) + 0.03, c.x(a) - 0.03, y0 + (i + 0.45) * p, y0 + (i + 0.95) * p, 0.011);
  });
}

function mirrors(c: CityCtx): void {
  c.d.fit("mirrors", c.nose, () => {
    const m = c.m();
    for (const s of [-1, 1]) {
      const p = ([d, y, z]: readonly [number, number, number]): Vec3 => [c.nose - d, y, s * z];
      const arm = [[0.62, 2.98, 1.2], [0.4, 3.0, 1.34], [0.16, 2.8, 1.36], [0.12, 2.42, 1.36]] as const;
      for (let i = 0; i + 1 < arm.length; i++) m.rod("mirrorRed", p(arm[i]!), p(arm[i + 1]!), 0.028, 6);
      const x = c.nose - 0.14;
      const head: Array<[number, number]> = [[x - 0.09, 1.98], [x + 0.06, 1.96], [x + 0.11, 2.08], [x + 0.11, 2.36], [x + 0.04, 2.47], [x - 0.09, 2.44]];
      const [z0, z1] = onSide(s, 1.27, 1.45);
      m.sweep("mirrorRed", "z", head, z0, head, z1);
      const [g0, g1] = onSide(s, 1.29, 1.43);
      block(m, "glass", x - 0.1, x - 0.08, 2.02, 2.41, g0, g1);
    }
  });
}

function extras(c: CityCtx): void {
  const { x, d } = c;
  side(c, 1);
  side(c, -1);
  for (const [a, b] of ESCAPES) {
    d.pane(-1, x(b - 0.17), x(a + 0.17), PANE);
    d.fit("emergency doors", x((a + b) / 2), () => {
      for (const u of [a, b]) sideSlab(c.m(), "shade", c.frame, -1, x(u) - 0.008, x(u) + 0.008, 0.4, 1.07, 0.004);
      for (const u of [a, b]) sideSlab(c.m(), "shade", c.frame, -1, x(u) - 0.008, x(u) + 0.008, 1.13, 2.93, 0.004);
    });
  }
  louvre(c, -1, 0.72, 1.88, 0.36, 0.94, 9);
  louvre(c, -1, 4.75, 5.85, 0.36, 0.94, 5);
  louvre(c, -1, 6.95, 8.08, 0.36, 0.94, 5);
  // the low red vents along the roof
  for (const u of [1.7, 3.7, 5.9, 8.2, 12.9, 15.4, 19.2, 21.4, 23.4]) d.fit("roof vents", x(u), () => {
    const at = (l: number): Array<[number, number]> => [[x(u) - l, 3.24], [x(u) + l, 3.24], [x(u) + l - 0.06, 3.38], [x(u) + l - 0.16, 3.41], [x(u) - l + 0.16, 3.41], [x(u) - l + 0.06, 3.38]];
    c.m().sweep("body", "z", at(0.46), -0.4, at(0.46), 0.4);
  });
  mirrors(c);
}

/** Curitiba's bi-articulated bus on the kit's high floor. */
export function biarticulado(base: WorldBusSpec): WorldBusSpec {
  const bz = HW - 0.05;
  return {
    ...base,
    height: Y.crown, floor: Y.floor, belt: 1.13, eave: Y.eave, tumble: 0.025, roofEdge: 0.34, wheelRadius: 0.5,
    axles: AXLES.map((at, i) => (i === 1 ? { at, drive: true } : { at })),
    bodies: BODIES,
    front: { from: 1.3, rake: 0.22, chamfer: [0.2, 0.2] }, rear: { from: 2.0, rake: 0.1, chamfer: [0.2, 0.2] },
    livery: {
      body: "#dc3a22", mirrorRed: "#dc3a22", gloss: "#17181b", rubber: "#17181b", rub: "#45302e", slot: "#1b1a1c", shade: "#7c1f15", silver: "#c6c9ce", ink: "#231c1e",
      housing: "#4a3330", crest: "#8f2417", blue: "#1f5fb4", white: "#f4f4f1", bellows: "#8b8e92",
    },
    paint: [[FIELD_END + 0.05, L - 0.5, ...Y.rub, "rub"]],
    door: { bottom: Y.sill, top: 2.9, leafMat: "rubber", panes: [[1.1, 2.8]], leaves: 2 },
    doors: DOORS, windows: [], displays: false, mirrors: "none",
    screen: { y0: 1.36, y1: 2.68, half: 1.14 }, back: { window: [2.05, 3.03, 0.99], lamps: 0.95 },
    bellows: { profile: [[-bz, 0.45], [bz, 0.45], [bz, 2.9], [bz - 0.1, 3.1], [bz - 0.34, 3.22], [-bz + 0.34, 3.22], [-bz + 0.1, 3.1], [-bz, 2.9]], folds: 16, depth: 0.05 },
    detail: true, faces: { front, rear }, extras,
  };
}
