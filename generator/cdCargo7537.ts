// The CD Cargo 753.7: a T 478.3 "Brejlovec" (CD 753 / 750) rebuilt by CZ LOKO
// (Ceska Trebova) with a Caterpillar 3512 B DI-TA engine, a Siemens alternator and
// air-conditioned cabs; CD Cargo took thirty, 753 721 - 753 780, in 2008 - 2010. The
// carbody, frame and bogies stayed the original's (the body was changed "only in the
// roof"), so this design draws the 750's measured body (cd750.ts BREJLOVEC: the square
// cab with the V windscreen and its "spectacles" surround, which the rebuild kept)
// and adds what the rebuild changed, measured on photographs (assets/cd-cargo-753-7):
// the raised cooling hood with its side louvres over the engine, two large roof fans,
// the machine room's new sides (round portholes in the navy band, slanted grilles, the
// cooler's louvre block by cab 2, horizontally ribbed panels), the frame's twin lamps,
// red number plate and square deformation buffers, the striped plough, and CD Cargo's
// light blue and navy with the CD mark and "Cargo".
//
// Source x (s) runs along the body from cab 1 (-X) to cab 2 (+X), 0 .. 15.3 m, as in
// cd750.ts: X = s - 7.65. The right side (+Z) is the one photographed square-on
// (photo-hostivice-lokomotiva-753-759-cd-cargo.jpg, 72 px/m), the left side (-Z) the
// one the three-quarter photographs show (photo-cd-753-778-liberec.jpg,
// photo-753-777-cz-cdc-chalupki.jpg); both have their portholes, grilles and hood at
// the same s, the left one adds a louvre and a slot by cab 1.

import { MeshBuilder, ngon, type Ring } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import type { ParamValues, ProceduralDesign } from "./design.ts";
import { DIESEL_LOCO_CATALOG, runningNumber } from "./cd163.ts";
import { BREJLOVEC } from "./cd750.ts";
import { triangulate } from "./cdLogo.ts";
import { letters, wordWidth } from "./letters.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import {
  DIESEL_PALETTE, along, block, bogie, buffers, coupling, endPanel, endSurface, exhaust, extrude, horn, paint, planBody, plough,
  rect, roundRect, side, sideDecal, sideGrille, sideHandrail, sidePanel, sideWindow,
  type BogieSpec, type PlanBody, type Wall,
} from "./dieselParts.ts";
import { locoLod, overlay, planBodyLod, screen as lodScreen, sideWindows } from "./lodLocos.ts";

const G = BREJLOVEC;
const X = (s: number): number => s - G.centre;
/** The buffer beam's face (|X|), and the square deformation buffers' heads: 16.66 m over them. */
const BEAM = G.centre - G.frameEnd;
const OVER_BUFFERS = 8.33;

/** 753 762-4, legible on its front plate (photo-dieselova-lokomotiva-753-762-4-liberec.jpg). */
export const CD_CARGO_7537_NUMBER = runningNumber("753", "762");
/** Its UIC number, as lettered on the frame. */
const UIC_NUMBER = "92 54 2 753 762-4";

const PALETTE = {
  ...DIESEL_PALETTE,
  // CD Cargo's light blue and navy, the dark grey frame (sampled on the photographs, shade and glare averaged out)
  cargoBlue: paint("#1f8fd6"),
  rib: paint("#1a7cbd"),
  navy: paint("#21408c"),
  roofNavy: paint("#22397a", 0.6),
  frameGrey: paint("#4a4c52", 0.7),
  ploughWhite: paint("#eceeef"),
  ploughBlack: paint("#1d1e20"),
  ploughYellow: paint("#e7b51c"),
  surround: paint("#eef0f2", 0.4),
  plate: paint("#c22a26"),
};

/** The paint by height: light blue up to the windscreen's surround on the ends and to 2.75 m on the sides, navy above. */
const FACE = [[1.6, 2.6, "cargoBlue"], [2.6, 5, "navy"]] as const;
const SIDE = [[1.6, 2.75, "cargoBlue"], [2.75, 5, "navy"]] as const;

function planBodyOf(): PlanBody {
  return {
    tip: (y) => G.centre - G.endX(y),
    half: G.half,
    end: (y) => {
      const pts = G.plan(y);
      const x0 = pts[0]![1];
      return pts.map(([z, x]): [number, number] => [x - x0, z === 1.5 ? G.half(y) : Math.min(z, G.half(y) - 0.01)]);
    },
    heights: G.heights,
    face: FACE,
    side: SIDE,
    top: "roofNavy",
  };
}

// ---------------------------------------------------------------------------
// Measurements (source x, metres; heights over the rail)

/** Cab side windows (the 750's openings, a little taller on the photographs) and the door. */
const CAB_WINDOWS: ReadonlyArray<readonly [number, number, number, number]> = [[0.3, 0.6, 2.85, 3.43], [0.66, 1.12, 2.85, 3.43], [1.3, 1.74, 2.88, 3.38]];
const DOOR: readonly [number, number] = [1.22, 1.82];
/** The six portholes in the navy band: 0.46 m across at 3.07 m, a 1.465 m pitch (both sides). */
const PORTHOLES = [2.71, 4.175, 5.64, 7.105, 8.57, 10.035];
/** The raised cooling hood over the engine and its side louvre. */
const HOOD: readonly [number, number] = [4.95, 10.65];
/** The two roof fans behind the hood, on the centre line. */
const FANS = [11.03, 12.07];
/** The slanted grilles: [s0, s1, the side their slant is on (+1 toward cab 2)], 1.7 .. 2.62 m, the slant down to 2.19 m. */
const SLANTED: ReadonlyArray<readonly [number, number, number]> = [[5.0, 5.78, 1], [8.55, 9.33, -1], [9.88, 10.66, -1]];
/** The cooler's louvre block by cab 2: two panels 2.05 .. 3.3 m over a low panel 1.7 .. 2.0 m. */
const COOLER: ReadonlyArray<readonly [number, number]> = [[10.8, 11.86], [11.92, 12.98]];
/** The CD Cargo logo's group (the CD mark, then "Cargo" as the reader sees it) and the ING / CZ LOKO signs. */
const LOGO_CENTRE = 7.33;

// ---------------------------------------------------------------------------

/** The CD Cargo 753.7 (753 762-4) in CD Cargo's light blue and navy. */
export function cdCargo7537(): MeshBuilder {
  const m = new MeshBuilder(PALETTE);
  const pb = planBodyOf();
  const wall: Wall = { half: G.half, breaks: [3.6, 3.7] };
  m.scope("body", () => {
    m.scope("shell", () => planBody(m, pb));
    m.scope("frame", () => frame(m));
    m.scope("roof", () => roof(m));
  });
  for (const e of [1, -1])
    m.scope(e > 0 ? "front cab" : "rear cab", () => {
      m.scope("face", () => face(m, pb, e));
      m.scope("lower end", () => lowerEnd(m, e));
    });
  m.scope("sides", () => {
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => sideOf(m, wall, s));
  });
  // the original bogies (cd750.ts): 2.4 m wheelbase, 1.0 m wheels, 9.0 m between the pivots
  const spec: BogieSpec = {
    axles: [-1.2, 1.2], wheelR: 0.5, frameHalf: 1.8, frameTop: 0.98, frameBottom: 0.62, frameZ: [0.92, 1.06],
    primary: "coil", secondary: [-0.35, 0.35], secondaryZ: 1.18, bolster: 1.1,
  };
  m.scope("bogies", () => {
    m.scope("rear bogie", () => bogie(m, -4.5, spec));
    m.scope("front bogie", () => bogie(m, 4.5, spec));
  });
  m.scope("underframe", () => underframe(m));
  return m;
}

function frame(m: MeshBuilder): void {
  const t = BEAM;
  const [cx, cz] = G.frameChamfer;
  const r: Ring = [[t, -(1.5 - cz)], [t - cx, -1.5], [-(t - cx), -1.5], [-t, -(1.5 - cz)], [-t, 1.5 - cz], [-(t - cx), 1.5], [t - cx, 1.5], [t, 1.5 - cz]];
  m.prism("frameGrey", r, 1.1, 1.6, false);
  m.cap("underframe", r, 1.1, false);
  m.cap("frameGrey", r, 1.6, true);
}

/** The hood's section (z, y): from the side wall's top up to its flat roof at 4.4 m (4.41 m on the side photograph). */
const HOOD_SECTION: Ring = [[-1.505, 3.58], [1.505, 3.58], [1.495, 3.92], [1.42, 4.25], [1.22, 4.4], [-1.22, 4.4], [-1.42, 4.25], [-1.495, 3.92]];
const hoodZ = (y: number): number => 1.505 - (0.01 * (y - 3.58)) / 0.34;

function roof(m: MeshBuilder): void {
  m.scope("hood", () => {
    m.sweep("roofNavy", "x", HOOD_SECTION, X(HOOD[0]), HOOD_SECTION, X(HOOD[1]));
    // the long louvre on each side, 3.6 .. 3.9 m: a dark recess and four slats
    for (const s of [1, -1])
      m.scope(s > 0 ? "right louvre" : "left louvre", () => {
        const quad = (x0: number, x1: number, y0: number, y1: number, d: number): Vec3[] => {
          const p = (x: number, y: number): Vec3 => [x, y, s * (hoodZ(y) + d)];
          const [a, b, c, dd] = [p(x0, y0), p(x1, y0), p(x1, y1), p(x0, y1)];
          return [a, b, c, a, c, dd];
        };
        const [x0, x1] = [X(HOOD[0] + 0.1), X(HOOD[1] - 0.1)];
        m.scope("recess", () => m.facets("louvre", quad(x0, x1, 3.6, 3.9, 0.004), [0, 0, s]));
        m.scope("slats", () => m.facets("grille", [3.63, 3.7, 3.77, 3.84].flatMap((y) => quad(x0 + 0.03, x1 - 0.03, y, y + 0.03, 0.008)), [0, 0, s]));
      });
  });
  // the two fans (each about 0.95 m across) on the roof behind the hood
  m.scope("fans", () => {
    for (const s of FANS)
      m.scope("fan", () => {
        m.prism("roofNavy", ngon(16, 0.47, 0, X(s), 0), 3.98, 4.22);
        m.prism("grille", ngon(16, 0.42, 0, X(s), 0), 4.22, 4.29);
        m.prism("louvre", ngon(16, 0.34, 0, X(s), 0), 4.29, 4.295);
      });
  });
  // the CAT engine's exhaust ahead of the hood (2.6 .. 3.0 m on the side photograph)
  exhaust(m, X(2.8), 0, 4.15, 4.32, 0.34, 0.46);
}

// ---------------------------------------------------------------------------
// The ends

/** The Najbrt CD mark (the navy C, the white D), 1 high and 1.82 wide from its lower left corner. */
const MARK: ReadonlyArray<readonly [string, ReadonlyArray<readonly [number, number]>]> = [
  ["navy", [[0, 0], [0.8, 0], [0.8, 0.25], [0.3, 0.25], [0.3, 0.77], [0.92, 0.77], [0.92, 1], [0, 1]]],
  ["surround", [[1.0, 0], [1.82, 0], [1.82, 1], [0.97, 1], [0.97, 0.77], [1.55, 0.77], [1.55, 0.25], [1.0, 0.25]]],
];
const MARK_W = 1.82;

/** The mark's triangles (u, v) per colour, h high, lower left corner at (u0, v0); read toward -u when flipU. */
function mark(u0: number, v0: number, h: number, flipU: boolean): Array<{ mat: string; tris: Array<[number, number]> }> {
  return MARK.map(([mat, poly]) => ({
    mat,
    tris: triangulate(poly as Array<[number, number]>).map((i): [number, number] => {
      const [u, v] = poly[i]!;
      return [flipU ? u0 - u * h : u0 + u * h, v0 + v * h];
    }),
  }));
}

function face(m: MeshBuilder, pb: PlanBody, e: number): void {
  // the windscreen and its white "spectacles" surround (2.6 .. 3.5 m, as on the 750): on the head-on photograph a
  // broad frame - 0.17 m outer sides, a 0.18 m centre post, 0.11 m above and below the panes (2.71 .. 3.39 m)
  m.scope("windscreen", () => {
    m.scope("surround", () => endPanel(m, pb, "surround", e, roundRect(-1.5, 1.5, 2.6, 3.5, 0.08), -0.02, 0.02));
    for (const [name, a, b] of [["left pane", -1.33, -0.09], ["right pane", 0.09, 1.33]] as const)
      m.scope(name, () => {
        m.scope("rubber", () => endPanel(m, pb, "rubber", e, roundRect(a, b, 2.71, 3.39, 0.06), -0.01, 0.028));
        m.scope("glass", () => endPanel(m, pb, "glass", e, roundRect(a + 0.025, b - 0.025, 2.735, 3.365, 0.05), -0.005, 0.034));
      });
  });
  // the headlight over the windscreen: the 750's housing in navy, a round lamp in a bright ring, a horn each side
  m.scope("headlight", () => {
    const tip = G.centre;
    const sec: Ring = [[-0.5, 3.5], [0.5, 3.5], [0.4, 3.9], [0.1, 4.1], [-0.1, 4.1], [-0.4, 3.9]];
    m.scope("housing", () => m.sweep("navy", "x", sec, e * (tip - 1.2), sec, e * (tip + 0.08)));
    const ring = ngon(14, 0.25, 0, 0, 3.78), lens = ngon(14, 0.2, 0, 0, 3.78);
    m.scope("ring", () => m.sweep("steel", "x", ring, e * (tip + 0.08), ring, e * (tip + 0.16)));
    m.scope("lens", () => m.sweep("lampHead", "x", lens, e * (tip + 0.16), lens, e * (tip + 0.175)));
    for (const z of [-0.5, 0.5]) horn(m, e, e * (tip - 0.25), z, 3.98);
  });
  // the CD mark under the windscreen, 0.5 m high (about 0.9 m wide), its foot at 1.72 m (head-on photo-cdc-753752-novybor.jpg)
  m.scope("emblem", () => {
    const h = 0.5;
    for (const r of mark((-MARK_W * h) / 2, 1.72, h, false))
      m.scope(r.mat === "navy" ? "c" : "d", () =>
        m.facets(r.mat, r.tris.map(([u, v]): Vec3 => {
          const z = -e * u;
          const s = endSurface(pb, z, v);
          return [e * (s.x + 0.006 * s.n[0]), v + 0.006 * s.n[1], z + 0.006 * s.n[2]];
        }), [e, 0, 0]),
      );
  });
  // the remote-control sockets between the emblem and the surround
  m.scope("sockets", () => {
    for (const u of [-0.17, 0.17]) endPanel(m, pb, "white", e, roundRect(u - 0.045, u + 0.045, 2.36, 2.45, 0.01), -0.01, 0.03);
  });
}

function lowerEnd(m: MeshBuilder, e: number): void {
  // the buffer beam: the frame's face (1.1 .. 1.6 m) and its lower part (0.8 .. 1.1 m)
  m.scope("buffer beam", () => block(m, "frameGrey", ...along(e, BEAM - 0.9, BEAM), 0.8, 1.1, -1.45, 1.45));
  // twin lamps each side of the red number plate (|z| 0.68 and 0.95 m), 1.42 m
  m.scope("lamps", () => {
    for (const z of [-0.95, -0.68, 0.68, 0.95]) m.scope("head lamp", () => {
      const rim = ngon(12, 0.1, 0, z, 1.42), glass = ngon(12, 0.075, 0, z, 1.42);
      m.scope("rim", () => extrude(m, "steel", "x", rim, along(e, BEAM - 0.01, BEAM + 0.04)));
      m.scope("lens", () => extrude(m, "lampHead", "x", glass, along(e, BEAM + 0.04, BEAM + 0.055)));
    });
  });
  m.scope("number plate", () => {
    const w = strokeWidth(CD_CARGO_7537_NUMBER, 0.055, 0.016);
    block(m, "plate", ...along(e, BEAM - 0.03, BEAM + 0.015), 1.33, 1.52, -(w / 2 + 0.07), w / 2 + 0.07);
    const pts = strokeText(CD_CARGO_7537_NUMBER, -w / 2, 1.36, 0.13, 0.055, 0.016, false).map(([u, v]): Vec3 => [e * (BEAM + 0.017), v, -e * u]);
    m.facets("white", pts, [e, 0, 0]);
  });
  buffers(m, e, BEAM, OVER_BUFFERS, 1.03, "rect");
  coupling(m, e, BEAM, 1.03);
  // the plough: white with black stripes, a yellow foot
  const xf = BEAM - 0.05, lean = 0.15, [y0, y1] = [0.15, 0.8];
  plough(m, e, "ploughWhite", xf, 0.6, y0, y1, 1.3, 1.45, lean);
  const onFace = (z: number, y: number, d: number): Vec3 => [e * (xf - lean * ((y1 - y) / (y1 - y0)) + d), y, z];
  const quads = (qs: Array<[number, number, number, number]>, d: number): Vec3[] => qs.flatMap(([za, zb, ya, yb]) => {
    const [a, b, c, dd] = [onFace(za, ya, d), onFace(zb, ya, d), onFace(zb, yb, d), onFace(za, yb, d)];
    return [a, b, c, a, c, dd];
  });
  m.scope("plough stripes", () => {
    const qs: Array<[number, number, number, number]> = [];
    for (let i = -6; i <= 6; i++) qs.push([i * 0.2 - 0.045, i * 0.2 + 0.045, 0.32, 0.78]);
    m.facets("ploughBlack", quads(qs, 0.006), [e, 0.2, 0]);
  });
  m.scope("plough foot", () => m.facets("ploughYellow", quads([[-1.36, 1.36, 0.16, 0.31]], 0.006), [e, 0.2, 0]));
}

// ---------------------------------------------------------------------------
// The sides

/** A slanted grille: x0 .. x1 (model x), 1.7 .. 2.62 m, the corner on the `slant` side (+1 toward +x) cut down to 2.19 m. */
function slantedGrille(m: MeshBuilder, w: Wall, s: number, x0: number, x1: number, slant: number): void {
  const [yb, yt, yc] = [1.7, 2.62, 2.19];
  const cut = 0.45 * (x1 - x0);
  const outline = (inset: number): Ring => {
    const [a, b, lo, hi, c] = [x0 + inset, x1 - inset, yb + inset, yt - inset, yc - inset * 0.4];
    return slant > 0
      ? [[a, lo], [b, lo], [b, c], [x1 - cut, hi], [a, hi]]
      : [[a, lo], [b, lo], [b, hi], [x0 + cut, hi], [a, c]];
  };
  m.scope("frame", () => sidePanel(m, w, "frameGrey", s, outline(0), 0.012, 0.03));
  m.scope("recess", () => sidePanel(m, w, "louvre", s, outline(0.035), 0.018, 0.012));
  m.scope("slats", () => {
    const qs: Ring[] = [];
    const n = 10;
    for (let i = 0; i < n; i++) {
      const y = yb + 0.06 + ((yt - yb - 0.12) * (i + 0.5)) / n;
      // the slat's reach on the slanted side: up to the cut's line above yc
      const t = y <= yc ? 0 : (y - yc) / (yt - yc);
      const [a, b] = slant > 0 ? [x0 + 0.05, x1 - 0.05 - t * cut] : [x0 + 0.05 + t * cut, x1 - 0.05];
      qs.push(rect(a, y - 0.016, b, y + 0.016));
    }
    sideDecal(m, w, "grille", s, qs, 0.024);
  });
}

function sideOf(m: MeshBuilder, w: Wall, s: number): void {
  // both cabs as on the 750: two windows, then the door with its window, toward the machine room
  for (const [end, mirror] of [["cab 1", false], ["cab 2", true]] as const)
    m.scope(end, () => {
      const sx = (x: number) => X(mirror ? 2 * G.centre - x : x);
      const span = (a: number, b: number): [number, number] => [Math.min(sx(a), sx(b)), Math.max(sx(a), sx(b))];
      // the windscreen surround wraps 0.12 m round the cab corner onto the side (photo-753-777, photo-753-762)
      m.scope("surround return", () => {
        const c = G.centre - 0.1;
        sideDecal(m, w, "surround", s, [mirror ? rect(c - 0.12, 2.6, c, 3.5) : rect(-c, 2.6, -c + 0.12, 3.5)], 0.003);
      });
      // the cab side windows sit in light frames (photo-753-777, photo-753-762)
      CAB_WINDOWS.forEach(([a, b, y0, y1], i) => m.scope(`window ${i + 1}`, () => sideWindow(m, w, s, ...span(a, b), y0, y1, "surround", 0.04)));
      const [d0, d1] = span(...DOOR);
      m.scope("door", () => sideDecal(m, w, "rubber", s, [rect(d0, 1.7, d1, 1.72), rect(d0, 3.47, d1, 3.49), rect(d0, 1.72, d0 + 0.02, 3.47), rect(d1 - 0.02, 1.72, d1, 3.47)], 0.004));
      m.scope("handrails", () => {
        for (const x of [d0 - 0.08, d1 + 0.08]) sideHandrail(m, w, s, x, 1.75, 3.2);
      });
      m.scope("steps", () => {
        for (const y of [0.55, 0.85]) {
          block(m, "steel", d0 + 0.02, d1 - 0.02, y, y + 0.04, ...side(s, 1.28, 1.48));
          block(m, "hazard", d0 + 0.02, d1 - 0.02, y + 0.04, y + 0.05, ...side(s, 1.44, 1.48));
        }
        for (const x of [d0 + 0.02, d1 - 0.05]) block(m, "steel", x, x + 0.03, 0.55, 1.1, ...side(s, 1.44, 1.48));
      });
    });
  // the machine room's light blue is ribbed: horizontal lines 0.11 m apart
  m.scope("ribs", () => {
    const qs: Ring[] = [];
    for (let i = 0; i < 9; i++) {
      const y = 1.79 + i * 0.11;
      qs.push(rect(X(1.97), y, X(13.33), y + 0.014));
    }
    sideDecal(m, w, "rib", s, qs, 0.002);
  });
  m.scope("portholes", () => PORTHOLES.forEach((x, i) => m.scope(`porthole ${i + 1}`, () => sideWindow(m, w, s, X(x) - 0.23, X(x) + 0.23, 2.84, 3.3, "surround", 0.23))));
  m.scope("grilles", () => {
    SLANTED.forEach(([a, b, sl], i) => m.scope(`slanted ${i + 1}`, () => slantedGrille(m, w, s, X(a), X(b), sl)));
    m.scope("cooler", () => {
      // the cooler's louvres are painted like the body (light blue below 2.75 m, navy above): closed slats, dark gaps
      COOLER.forEach(([a, b], i) => m.scope(`upper ${i + 1}`, () => {
        m.scope("lower", () => sidePanel(m, w, "cargoBlue", s, rect(X(a), 2.05, X(b), 2.75), 0.012, 0.02));
        m.scope("upper", () => sidePanel(m, w, "navy", s, rect(X(a), 2.75, X(b), 3.3), 0.012, 0.02));
        const qs: Ring[] = [];
        for (let y = 2.12; y < 3.26; y += 0.09) qs.push(rect(X(a) + 0.03, y, X(b) - 0.03, y + 0.018));
        m.scope("gaps", () => sideDecal(m, w, "louvre", s, qs, 0.014));
      }));
      // below: three louvres on the left side, a ribbed cover on the right
      if (s < 0) for (let i = 0; i < 3; i++) m.scope(`lower ${i + 1}`, () => sideGrille(m, w, s, X(10.8 + i * 0.73), X(10.8 + (i + 1) * 0.73 - 0.03), 1.68, 2.0, "frameGrey", 4));
      else m.scope("lower cover", () => sidePanel(m, w, "cargoBlue", s, rect(X(10.75), 1.68, X(13.05), 2.0), 0.008, 0.02));
    });
    if (s < 0) {
      // the left side's louvre and slot by cab 1 (photo-cd-753-778-liberec.jpg)
      m.scope("cab 1 louvre", () => sideGrille(m, w, s, X(2.37), X(3.36), 1.75, 2.5, "frameGrey", 8));
      m.scope("cab 1 slot", () => sideGrille(m, w, s, X(3.6), X(3.84), 1.8, 2.2, "frameGrey", 4));
    }
  });
  m.scope("logo", () => {
    // the group reads from the CD mark to "Cargo" on both sides: mark 0.51 m high, its foot at 2.16 m
    const h = 0.51, gap = 0.14, th = 0.3, style = { weight: 0.2 };
    const tw = wordWidth("Cargo", th, style), mw = MARK_W * h;
    const total = mw + gap + tw;
    const dir = s > 0 ? 1 : -1;
    const start = X(LOGO_CENTRE) - (dir * total) / 2;
    const at = (tris: Array<[number, number]>, d: number): Vec3[] => tris.map(([x, y]): Vec3 => [x, y, s * (G.half(y) + d)]);
    for (const r of mark(start, 2.16, h, s < 0)) m.scope(r.mat === "navy" ? "c" : "d", () => m.facets(r.mat, at(r.tris, 0.005), [0, 0, s]));
    m.scope("cargo", () => m.facets("surround", at(letters("Cargo", start + dir * (mw + gap), 2.31, th, s < 0, style), 0.005), [0, 0, s]));
    // the builder's and the lessor's signs toward cab 1
    m.scope("signs", () => {
      const ing = wordWidth("ING", 0.15, style), cz = wordWidth("CZ LOKO", 0.09);
      m.facets("surround", at(letters("ING", X(4.3) - (dir * ing) / 2, 2.38, 0.15, s < 0, style), 0.005), [0, 0, s]);
      m.facets("surround", at(letters("CZ LOKO", X(4.3) - (dir * cz) / 2, 2.12, 0.09, s < 0), 0.005), [0, 0, s]);
    });
  });
  // the UIC number on the frame, right of the middle as the reader sees it
  m.scope("frame number", () => {
    const w = strokeWidth(UIC_NUMBER, 0.045, 0.014);
    const xc = X(s > 0 ? 11.1 : 4.2);
    const u0 = s > 0 ? xc - w / 2 : xc + w / 2;
    m.facets("white", strokeText(UIC_NUMBER, u0, 1.36, 0.09, 0.045, 0.014, s < 0).map(([x, y]): Vec3 => [x, y, s * 1.504]), [0, 0, s]);
  });
}

function underframe(m: MeshBuilder): void {
  // the fuel tank between the bogies (6.2 .. 9.5 m on the side photograph, 2,500 l)
  const [a, b] = [6.2, 9.5];
  m.scope("fuel tank", () => {
    const sec: Ring = [[-1.25, 0.4], [-1.1, 0.25], [1.1, 0.25], [1.25, 0.4], [1.25, 1.1], [-1.25, 1.1]];
    m.sweep("tank", "x", sec, X(a), sec, X(b));
    for (const s of [-1, 1]) block(m, "steel", X((a + b) / 2) - 0.6, X((a + b) / 2) + 0.6, 0.55, 0.95, ...side(s, 1.25, 1.28));
  });
  // the main air reservoirs between the tank and the bogies, across the frame (1,000 l)
  m.scope("air reservoirs", () => {
    for (const x of [5.72, 9.98]) {
      const q = ngon(12, 0.27, Math.PI / 12, X(x), 0.76);
      m.sweep("spring", "z", q, -1.15, q, 1.15);
    }
  });
}

// ---------------------------------------------------------------------------

/** The 753.7 for distant views (docs/models/lod.md): the 750's distant body in CD Cargo paint, with the hood and fans. */
export function cdCargo7537Lod(_params?: ParamValues, budget = 100): MeshBuilder {
  const pb = planBodyOf();
  const shell = planBodyLod(pb, {
    end: overlay(pb.face, 2.6, 3.5, "surround"),
    endWindows: lodScreen(0.09, 1.33, 2.71, 3.39),
    sideWindows: sideWindows(CAB_WINDOWS.slice(0, 2).map(([a, b, y0, y1]) => ({ u: [X(a), X(b)] as const, y: [y0, y1] as const })), 0.2, true),
  });
  const housing = (e: number) => ({ name: "headlight housing", mat: "navy", x: e > 0 ? [G.centre - 1.2, G.centre + 0.08] as const : [-G.centre - 0.08, -G.centre + 1.2] as const, y: [3.5, 4.1] as const, w: [0.5, 0.3] as const, optional: 20 });
  return locoLod({
    palette: PALETTE,
    shells: [shell],
    boxes: [
      { name: "frame", mat: "frameGrey", x: [-BEAM, BEAM], y: [1.1, 1.6], w: 1.5 },
      { name: "hood", mat: "roofNavy", x: [X(HOOD[0]), X(HOOD[1])], y: [3.58, 4.4], w: [1.5, 1.22] },
      ...[-1, 1].map((e) => ({ name: "plough", mat: "ploughWhite", x: e > 0 ? [BEAM - 0.6, BEAM] as const : [-BEAM, -BEAM + 0.6] as const, y: [0.15, 1.1] as const, w: 1.4, top: false as const, optional: 30 })),
      { name: "fuel tank", mat: "tank", x: [X(6.2), X(9.5)], y: [0.25, 1.1], w: 1.25, top: false, optional: 35 },
      housing(1), housing(-1),
    ],
    gear: [-1, 1].map((e) => ({ xc: e * 4.5, half: 1.2 + 0.5 + 0.2, top: 1.1 })),
  }, budget);
}

/** The registry entry (generator/czModern.ts): 72 t, 1,455 kW, 100 km/h (atlaslokomotiv.net). */
export const CD_CARGO_7537_DESIGN: ProceduralDesign = {
  id: "proc-vehicle-cd-cargo-753-7", title: "CD Cargo 753.7", build: () => cdCargo7537(), buildLod: cdCargo7537Lod,
  game: { weight: 72, power: 1455, maxspeed: 100, accel: null }, catalog: DIESEL_LOCO_CATALOG, references: "cd-cargo-753-7",
};
