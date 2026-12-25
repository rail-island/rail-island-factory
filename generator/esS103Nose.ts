// The nose of the AVE S-103 (Velaro E, Renfe class 103). Cameras fitted together to six photographs
// (assets/renfe-s103/SOURCES.md: Atocha, the 2013 unit, Figueres, Sevilla, InnoTrans and Sants) lay the ICE 3's
// shell, glass, lounge window, seams and lamp unit (deIce3Nose.ts) on this train within about 2 px (2 - 3 cm),
// so the shell is that one, 2.95 m wide. What is the S-103's own is drawn here, traced in the same photographs:
// the steel-grey collar round the glass running back into the grey roof, the purple stripe with the thin grey
// line over it, the two round lamps in the long clear lens, the marks and the numbers.

import type { Vec3 } from "./meshCore.ts";
import type { Pt } from "./sliceLoft.ts";
import { strokeText, strokeWidth } from "./strokeFont.ts";
import type { MeshBuilder } from "./meshBuilder.ts";
import { smooth, type At, type Field } from "./cnCrh380clSkin.ts";
import { placed, rule } from "./cnCrh380clNose.ts";
import { cell, COLLAR, disc, drawIce3Nose, facing, GLASS, hullAt, inUnit, JOIN, level, lounge, louvres, openings, PANEL, uAt } from "./deIce3Nose.ts";
import { renfeAve } from "./esS103Marks.ts";

/** The purple band and the grey line over it along every car. */
export const PURPLE: Pt = [1.215, 1.455];
export const LINE: Pt = [1.535, 1.582];
/** The height on the roof's arc from which every car is grey. */
export const ROOF_Y = 3.546;

/** Their edges on the nose by height [d, y]: level across the coupler cover, rising along the flanks to the cars' own. */
const PURPLE_TOP = smooth([[0, 1.0], [0.08, 1.01], [0.33, 1.05], [0.78, 1.12], [1.26, 1.2], [1.8, 1.27], [2.65, 1.36], [3.62, 1.43], [4.6, 1.452], [JOIN, PURPLE[1]]]);
const PURPLE_FOOT = smooth([[0, 0.9], [0.08, 0.91], [0.33, 0.935], [0.8, 0.99], [1.26, 1.045], [1.8, 1.1], [2.65, 1.15], [3.62, 1.19], [4.6, 1.208], [JOIN, PURPLE[0]]]);
const LINE_TOP = smooth([[0, 1.08], [0.05, 1.085], [0.26, 1.115], [0.7, 1.19], [0.99, 1.24], [1.27, 1.3], [1.83, 1.38], [2.5, 1.468], [3.3, 1.545], [4.3, 1.572], [5.5, 1.58], [JOIN, LINE[1]]]);
const LINE_FOOT = (d: number): number => LINE_TOP(d) - 0.036 - 0.011 * Math.min(1, d / JOIN);
/** Where the nose's centre line, the crown's (u 0) or the belly's (u 4), stands at a line's height. */
const tipOf = (y: (d: number) => number, u: 0 | 4): number => { let [a, b] = [0, 0.12]; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if ((hullAt(u, c)[1] < y(c)) === (u === 0)) a = c; else b = c; } return (a + b) / 2; };
/** A stripe's edge, every other point where the nose runs straight. */
const edge = (y: (d: number) => number, d0: number): Pt[] => level(y, d0, JOIN).filter((p, i, all) => p[1] < 1.6 || i % 2 === 0 || i === all.length - 1);
/** A band from its crossing of the centre line back to the joint; the purple one goes round the very tip. */
function band(mat: string, top: (d: number) => number, foot: (d: number) => number, round: boolean): Field {
  const a = tipOf(top, 0), b = tipOf(foot, round ? 4 : 0), e = 0.0015, end = round ? 4.01 : -0.01;
  return { mat, outline: [[-0.01, a], ...edge(top, a + e), ...edge(foot, b + e).reverse(), [end, b], ...(round ? [[4.01, -0.001], [-0.01, -0.001]] as Pt[] : [])] };
}

/** The grey from the collar's foot on the centre line round the glass and in an arch over the lounge into the roof [u, d]. */
const steelField = (): Pt[] => [[-0.01, 0.96], ...COLLAR.slice(4).reverse(), [0.488, 2.7], [0.483, 3.2], [0.487, 3.9], [0.505, 4.7], [0.53, 5.6], [0.565, 6.6], [uAt(ROOF_Y, JOIN), JOIN + 0.01], [-0.01, JOIN + 0.01]];

/** The paint in the order it lies: the first field over the ones after it. */
function fields(): Field[] {
  const high = inUnit(0.23, 0.23), low = inUnit(0.33, 0.65);
  return [
    ...GLASS,
    { mat: "lampClear", outline: disc(0, 1.055, 0.112, 16, 1.2) },
    { mat: "panel", outline: PANEL },
    // the upper lamp in the lens's top corner; the long lower reflector, white in its middle, the lens round it lit red at the rear
    { mat: "lampClear", outline: disc(high[0], high[1], 0.07, 12, 1.2) },
    { mat: "lampClear", outline: disc(low[0], low[1], 0.056, 12, 1.4) },
    { mat: "tailLens", outline: disc(low[0], low[1], 0.096, 14, 1.65) },
    { mat: "lens", outline: cell(0.05, 0.95, 0.025, 0.895) },
    { mat: "lampFoot", outline: cell(0.05, 0.95, 0.895, 0.985) },
    { mat: "lampRim", outline: cell(0, 1, 0, 1) },
    ...louvres(),
    ...lounge(),
    { mat: "roofG", outline: steelField() },
    band("purple", PURPLE_TOP, PURPLE_FOOT, true),
    band("line", LINE_TOP, LINE_FOOT, false),
    ...openings(),
  ];
}

/** Pieces of a flat drawing as triangles. */
const fan = (p: readonly Pt[]): Pt[] => p.slice(2).flatMap((q, i): Pt[] => [p[0]!, p[i + 1]!, q]);

/** The mark between the lamps, the unit's number under the lounge's front point, the vehicle number behind the first bogie's flap. */
function marks(m: MeshBuilder, X: At): void {
  // the small red sign under the lounge's rear
  m.scope("sign", () => rule(m, placed(X, hullAt), "signRed", [[uAt(1.835, 6.92), 6.92], [uAt(1.835, 7.06), 7.06]], 0.05, 0.005));
  const put = placed(X, hullAt), e = Math.sign(X(0) - X(1));
  m.scope("mark", () => {
    // the viewer's x to the right; the face leans back, so its heights stand shorter
    const at = ([x, y]: Pt): Vec3 => { const z = -e * (x - 0.06); return put(facing(Math.max(0.002, Math.abs(z)), 1.592 + y * 0.68), z < 0 ? -1 : 1, 0.005); };
    for (const [mat, quads] of renfeAve(0.07, 1.85)) m.facets(mat, quads.flatMap((q) => fan(q).map(at)), [e, 0.6, 0]);
  });
  m.scope("numbers", () => {
    const write = (text: string, dc: number, y: number, h: number, w: number, gap: number, stroke: number, s: number): void => {
      const tris = strokeText(text, -strokeWidth(text, w, gap) / 2, y, h, w, gap, false, stroke).map(([x, v]): Vec3 => { const d = dc - e * s * x; return put([uAt(v, d), d], s, 0.006); });
      m.facets("lettering", tris, [0, 0, s]);
    };
    for (const s of [1, -1]) {
      write("19", 2.2, 1.665, 0.09, 0.047, 0.02, 0.014, s);
      write("9671 9-103 019-6", 4.75, 1.035, 0.075, 0.036, 0.018, 0.011, s);
    }
  });
}

/** The nose from its tip to the join, X the place of d behind the tip. */
export const drawS103Nose = (m: MeshBuilder, X: At): void => drawIce3Nose(m, X, null, { fields, marks });
