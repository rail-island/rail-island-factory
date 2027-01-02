// The Chicago 'L' 5000-series (docs/models/us-transit.md), Bombardier, 2009 - 2015: the cab car of a married pair as
// 5636. This module draws the sides and the roof and puts the car together; the measures and the section are in
// cta5000Body.ts, the ends in cta5000Ends.ts, the running gear in cta5000Under.ts. The design is registered with the
// other North American cars (usTransit.ts).

import { MeshBuilder as Builder, ngon, type MeshBuilder } from "./meshBuilder.ts";
import { INTERIOR_PALETTE } from "./interior.ts";
import { CARBODY_PALETTE } from "./carbodyKit.ts";
import { drawShell, sliceCabin, type SliceDoorway } from "./sliceBody.ts";
import type { Pt } from "./sliceLoft.ts";
import { openable, plugMove } from "./doors.ts";
import { box, rounded } from "./usF40phNose.ts";
import { LOD_GLASS, type LodBand, type LodRect } from "./lodKit.ts";
import { bogieParts, fitUnit, underPart, type UnitBody } from "./lodUnits.ts";
import { CTA_BAY, CTA_BELT, CTA_BODY, CTA_CAP, CTA_CROWN, CTA_EAVE, CTA_FOOT, CTA_LENGTH, CTA_PAL, ctaSection, ctaX, letters, onRoof, onSide, roofAt, sideAtY, sidePlate } from "./cta5000Body.ts";
import { CTA_SCREEN, ctaBonnet, ctaPlainEnd } from "./cta5000Ends.ts";
import { CTA_TRUCK_D, ctaTruck, ctaUnderfloor } from "./cta5000Under.ts";

export { CTA_LENGTH };
/** The car on the Fullerton photograph. */
export const CTA_NUMBER = "5636";

const L = CTA_BODY;
/** The double doors' middles, half their opening, sill and head; the leaf's window (its middle and half width, foot, head). */
export const CTA_DOOR = { c: [L / 2 - 3.15, L / 2 + 3.15], half: 0.62, y: [1.12, 3.04] as const, pane: { c: 0.315, half: 0.2, y: [1.97, 2.91] as const } };
/** The windows of one side from its end with the operator's or the corner seat's full pane: outlines over their rubber. */
export const CTA_WINDOW = {
  middle: { c: [-1.18, 0, 1.18], half: 0.535, y: [1.96, 3.05] as const, bar: 2.74 },
  framed: { d: [1.28, 2.34] as const, y: [1.96, 3.05] as const },
  full: { d: [1.27, 1.94] as const, y: [1.95, 3.06] as const },
  cab: { d: [0.315, 0.935] as const, y: [1.965, 3.07] as const },
  corner: { d: [0.335, 0.89] as const, y: [1.99, 3.02] as const },
};

// --- the doors -----------------------------------------------------------------------------------

/** A double door: bright jambs, the dark channel on the side of the car's middle, the leaves curving with the side that slide into the wall. */
function door(m: MeshBuilder, s: number, dm: number): void {
  const { half: w, y: [y0, y1], pane } = CTA_DOOR, d0 = dm - w, d1 = dm + w, mid = dm < L / 2 ? 1 : -1;
  m.scope("frame", () => {
    for (const [a, c] of [[d0 - 0.055, d0], [d1, d1 + 0.055]] as const) sidePlate(m, "ssBright", s, box(a, c, y0 - 0.03, y1 + 0.05), -0.03, 0.01);
    sidePlate(m, "ssBright", s, box(d0, d1, y1, y1 + 0.05), -0.03, 0.01);
    sidePlate(m, "ssBright", s, box(d0, d1, y0 - 0.03, y0 - 0.004), -0.03, 0.03);
    onSide(m, "ctaSeam", s, box(d0, d1, y0 - 0.055, y0 - 0.03), 0.004);
    // the rounded upper corners
    const r = 0.1;
    for (const [c, k] of [[d0, 1], [d1, -1]] as const) {
      const arc = Array.from({ length: 4 }, (_, i): Pt => { const t = (i * Math.PI) / 6; return [c + k * (r - r * Math.cos(t)), y1 - r + r * Math.sin(t)]; });
      for (let i = 0; i < 3; i++) onSide(m, "ssBright", s, [[c, y1], arc[i]!, arc[i + 1]!], -0.012);
    }
    // the joint towards the car's middle and the dark channel beside it
    const c = mid > 0 ? d1 : d0;
    onSide(m, "gasket", s, box(Math.min(c + mid * 0.055, c + mid * 0.08), Math.max(c + mid * 0.055, c + mid * 0.08), y0 - 0.02, y1), 0.005);
    sidePlate(m, "gasket", s, rounded(box(Math.min(c + mid * 0.125, c + mid * 0.17), Math.max(c + mid * 0.125, c + mid * 0.17), 1.2, 2.34), 0.02, 1), -0.004, 0.02);
  });
  openable(m, (mm, o) => {
    for (const k of [-1, 1]) {
      const [a, c] = k < 0 ? [d0, dm - 0.004] : [dm + 0.004, d1];
      mm.moved(plugMove(o, s, ctaX(k * w) - ctaX(0), -0.03), () => {
        mm.scope("leaf", () => {
          sidePlate(mm, "ssLeaf", s, box(a, c, y0, y1), -0.04, -0.022);
          onSide(mm, "ssLeaf", s, box(a, c, y0, y1), -0.04, -1);
          // the broad rubber where the leaves meet; the first leaf's runs on behind the gap
          onSide(mm, "gasket", s, k < 0 ? box(dm - 0.03, dm - 0.004, y0 + 0.004, y1 - 0.004) : box(dm + 0.004, dm + 0.03, y0 + 0.004, y1 - 0.004), -0.018);
          if (k < 0) onSide(mm, "gasket", s, box(dm - 0.004, dm + 0.014, y0 + 0.004, y1 - 0.004), -0.03);
        });
        mm.scope("glass", () => {
          const g = dm + k * pane.c, q = (r: number) => rounded(box(g - pane.half - r, g + pane.half + r, pane.y[0] - r, pane.y[1] + r), 0.13 + r, 3);
          onSide(mm, "ssBright", s, q(0.036), -0.0175);
          onSide(mm, "gasket", s, q(0.024), -0.0145);
          onSide(mm, "glass", s, q(0), -0.0115);
        });
      });
    }
  });
}

// --- the sides -----------------------------------------------------------------------------------

/** The corrugated sheet under the windows: twelve round ribs, each a bright crest over its shaded underside. */
function corrugation(m: MeshBuilder, s: number, d0: number, d1: number): void {
  const P = (d: number, y: number, p: number) => sideAtY(s, d, y, p), n = 12, pitch = 0.0655;
  for (let i = 0; i < n; i++) {
    const y = 1.125 + i * pitch, rows: Pt[] = [[y, 0], [y + 0.01, 0.014], [y + 0.029, 0.014], [y + 0.043, 0]];
    (["ssShade", "ssRidge", "ssBright"] as const).forEach((mat, k) => {
      const [a, b] = [rows[k]!, rows[k + 1]!], q = [P(d0, a[0], a[1]), P(d1, a[0], a[1]), P(d1, b[0], b[1]), P(d0, b[0], b[1])];
      m.facets(mat, [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [0, k - 1, s * 0.6]);
    });
    for (const [d, e] of [[d0, 1], [d1, -1]] as const) { const q = rows.map((r) => P(d, r[0], r[1])); m.facets("ssRidge", [q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!], [e, 0, 0]); }
  }
}

/** A window in its rubber: silver framed with the bar under its upper light, or the bare pane. */
function pane(m: MeshBuilder, s: number, d: Pt, y: Pt, framed: boolean): void {
  const q = (k: number, r: number) => rounded(box(d[0] + k, d[1] - k, y[0] + k, y[1] - k), r, 3);
  if (framed) {
    onSide(m, "gasket", s, q(0, 0.13), 0.004);
    sidePlate(m, "ssBright", s, q(0.022, 0.11), 0, 0.016);
    onSide(m, "glass", s, q(0.062, 0.07), 0.019);
    sidePlate(m, "ssBright", s, box(d[0] + 0.05, d[1] - 0.05, CTA_WINDOW.middle.bar - 0.02, CTA_WINDOW.middle.bar + 0.02), 0.014, 0.024);
  } else {
    sidePlate(m, "gasket", s, q(0, 0.13), -0.004, 0.008);
    onSide(m, "glass", s, q(0.026, 0.11), 0.0115);
  }
}

/** The CTA roundel: the red and white rings round the blue disc with its letters. */
function roundel(m: MeshBuilder, s: number, d: number, y: number): void {
  const disc = (r: number): Pt[] => ngon(24, r, 0, d, y).map((q): Pt => [q[0], q[1]]);
  onSide(m, "ctaRed", s, disc(0.226), 0.004);
  onSide(m, "ctaWhite", s, disc(0.202), 0.007);
  onSide(m, "ctaBlue", s, disc(0.19), 0.01);
  // bold letters of its own: the c and the a's bowl are rings, a the sign of the reader's right
  const a = s < 0 ? 1 : -1, put = (q: readonly Pt[]) => onSide(m, "ctaWhite", s, q.map((t): Pt => [d + a * t[0], y + t[1]]), 0.013);
  const ring = (u: number, t0: number, t1: number, n: number) => {
    const at = (i: number, r: number): Pt => { const t = ((t0 + ((t1 - t0) * i) / n) * Math.PI) / 180; return [u + r * 0.92 * Math.cos(t), r * Math.sin(t)]; };
    for (let i = 0; i < n; i++) put([at(i, 0.056), at(i + 1, 0.056), at(i + 1, 0.024), at(i, 0.024)]);
  };
  ring(-0.092, 42, 318, 9);
  ring(0.082, 0, 360, 12);
  put(box(0.107, 0.138, -0.056, 0.054));
  put(box(-0.022, 0.01, -0.04, 0.09));
  put(box(-0.04, 0.032, 0.026, 0.054));
  put([[-0.022, -0.04], [0.0, -0.056], [0.03, -0.056], [0.03, -0.03], [0.01, -0.03], [0.01, -0.02], [-0.022, -0.02]]);
}

function sides(m: MeshBuilder): void {
  const mid = L / 2, [cB, cA] = CTA_DOOR.c as [number, number], w = CTA_DOOR.half + 0.055;
  for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => {
    // the two sides are one layout turned end for end: on the right the full pane and the grille stand in front
    const front = s > 0, flip = (a: number, b: number, rear: boolean): Pt => (rear ? [L - b, L - a] : [a, b]), dir = s < 0 ? 1 : -1;
    m.scope("doors", () => CTA_DOOR.c.forEach((c, i) => m.scope(`door ${i + 1}`, () => door(m, s, c))));
    m.scope("corrugation", () => { for (const [a, c] of [[CTA_BAY + 0.02, cB - w - 0.012], [cB + w + 0.19, cA - w - 0.19], [cA + w + 0.012, L - CTA_BAY - 0.02]] as const) corrugation(m, s, a, c); });
    m.scope("joints", () => {
      for (const d of [CTA_CAP, CTA_BAY, L - CTA_BAY, L - CTA_CAP]) onSide(m, "ctaSeam", s, box(d - 0.004, d + 0.004, CTA_FOOT, CTA_EAVE), 0.003);
      for (const [a, c] of [[CTA_CAP + 0.004, CTA_BAY - 0.004], [L - CTA_BAY + 0.004, L - CTA_CAP - 0.004]] as const) onSide(m, "ctaSeam", s, box(a, c, 1.868, 1.876), 0.003);
      onSide(m, "ctaSeam", s, box(CTA_BAY + 0.004, cB - w, 1.1, 1.107), 0.003);
      // the gutter's lip under the cove
      sidePlate(m, "ssBright", s, box(CTA_CAP + 0.004, L - CTA_CAP - 0.004, CTA_EAVE - 0.026, CTA_EAVE - 0.004), -0.004, 0.018);
    });
    m.scope("windows", () => {
      const M = CTA_WINDOW.middle;
      M.c.forEach((c) => pane(m, s, [mid + c - M.half, mid + c + M.half], [M.y[0], M.y[1]], true));
      const F = CTA_WINDOW.framed, P = CTA_WINDOW.full;
      pane(m, s, flip(F.d[0], F.d[1], front), [F.y[0], F.y[1]], true);
      pane(m, s, flip(P.d[0], P.d[1], !front), [P.y[0], P.y[1]], false);
      pane(m, s, flip(CTA_WINDOW.corner.d[0], CTA_WINDOW.corner.d[1], true), [CTA_WINDOW.corner.y[0], CTA_WINDOW.corner.y[1]], false);
    });
    m.scope("side sign", () => {
      onSide(m, "ctaSign", s, rounded(box(mid - 0.25, mid + 0.25, 2.79, 2.96), 0.015, 1), 0.022);
      for (const t of letters("Howard", mid, dir, 2.832, 0.1, 0.058, 0.014, 0.015)) onSide(m, "ctaLed", s, t, 0.025);
    });
    m.scope("cab window", () => {
      const { d, y } = CTA_WINDOW.cab, q = (k: number, r: number) => rounded(box(d[0] + k, d[1] - k, y[0] + k, y[1] - k), r, 3);
      sidePlate(m, "gasket", s, q(0, 0.12), -0.004, 0.01);
      onSide(m, "ssLeaf", s, q(0.022, 0.1), 0.013);
      // the glass in the sliding sash in front, the blank sheet behind it
      const a = d[0] + 0.05, c = d[1] - 0.25;
      sidePlate(m, "ssBright", s, rounded(box(a - 0.022, c + 0.025, y[0] + 0.03, y[1] - 0.03), 0.07, 2), 0.01, 0.019);
      sidePlate(m, "ctaPane", s, rounded(box(a + 0.012, c, y[0] + 0.065, y[1] - 0.065), 0.045, 2), 0.019, 0.022);
    });
    m.scope("grilles", () => {
      const put = (a: number, c: number, y0: number, y1: number) => {
        sidePlate(m, "ssBright", s, box(a, c, y0, y1), -0.004, 0.007);
        onSide(m, "louvre", s, box(a + 0.022, c - 0.022, y0 + 0.03, y1 - 0.03), 0.01);
        for (let y = y0 + 0.06; y < y1 - 0.05; y += 0.05) onSide(m, "ctaSeam", s, box(a + 0.022, c - 0.022, y, y + 0.014), 0.0125);
      };
      put(...flip(2.17, 2.35, !front), 2.27, 3.03);
      put(5.07, 5.24, 2.3, 3.03);
      put(L - 5.24, L - 5.07, 2.3, 3.03);
    });
    m.scope("loudspeakers", () => {
      for (const c of [4.86, L - 4.86]) {
        const r = (q: number, n: number): Pt[] => ngon(n, q, 0, c, 2.965).map((t): Pt => [t[0], t[1]]);
        sidePlate(m, "ssBright", s, r(0.082, 12), -0.004, 0.055);
        onSide(m, "ssShade", s, r(0.066, 12), 0.058);
        onSide(m, "boxGreen", s, box(c - 0.05, c + 0.05, 2.6, 2.74), 0.004);
      }
    });
    for (const [name, out, c] of [["door lamps in front", -1, cB], ["door lamps behind", 1, cA]] as const) m.scope(name, () => {
      // beside the door on the side of the car's end: the number, the three lamps
      const a = c + out * (w + 0.2);
      for (const t of letters(CTA_NUMBER, a, dir, 2.975, 0.115, 0.067, 0.013, 0.018)) onSide(m, "number", s, t, 0.004);
      sidePlate(m, "ssBright", s, rounded(box(a - 0.042, a + 0.042, 2.6, 2.9), 0.04, 2), -0.004, 0.012);
      [["ctaRed", 2.845], ["ctaAmber", 2.75], ["ctaMarkerBlue", 2.655]].forEach(([mat, y]) => onSide(m, mat as string, s, ngon(8, 0.027, 0, a, y as number).map((t): Pt => [t[0], t[1]]), 0.015));
    });
    m.scope("signs by the front door", () => {
      const a = cB - w - 0.2;
      // the wheelchair
      onSide(m, "accessBlue", s, box(a - 0.07, a + 0.07, 2.36, 2.54), 0.004);
      for (const q of [box(a - 0.008, a + 0.008, 2.43, 2.5), box(a - 0.035, a + 0.03, 2.385, 2.4), box(a + (s < 0 ? -0.008 : -0.042), a + (s < 0 ? 0.042 : 0.008), 2.418, 2.43), ngon(6, 0.014, 0, a, 2.515).map((t): Pt => [t[0], t[1]])]) onSide(m, "ctaWhite", s, q, 0.007);
      // the flag, its stars at the reader's left: stripe beside stripe in one plane
      const f = (u0: number, u1: number, k0: number, k1: number) => { const p = a + dir * (u0 - 0.5) * 0.29, q = a + dir * (u1 - 0.5) * 0.29; return box(Math.min(p, q), Math.max(p, q), 2.06 + k0 * 0.18, 2.06 + k1 * 0.18); };
      for (let k = 0; k < 7; k++) onSide(m, k % 2 ? "ctaWhite" : "ctaRed", s, f(k < 3 ? 0 : 0.42, 1, k / 7, (k + 1) / 7), 0.004);
      onSide(m, "flagBlue", s, f(0, 0.42, 3 / 7, 1), 0.004);
    });
    m.scope("roundel", () => roundel(m, s, 0.66, 1.46));
    m.scope("cut-out label", () => {
      const a = 2.05;
      onSide(m, "number", s, [[a - 0.1, 0.95], [a + 0.1, 0.95], [a + 0.1, 1.03], [a - 0.1, 1.03]], 0.004);
      onSide(m, "number", s, [[a - 0.1, 0.935], [a - 0.1, 1.045], [a - 0.155, 0.99]], 0.004);
      onSide(m, "label", s, box(a - 0.07, a + 0.08, 0.98, 1.0), 0.007);
    });
  });
}

/** The ribs along the roof between the end bays, and the bays' joints; the real roof carries nothing else. */
function roof(m: MeshBuilder): void {
  for (let i = 0; i < 12; i++) {
    const z = 0.05 + i * 0.101;
    for (const s of [1, -1]) {
      // a low tent, its inner slope dark, its outer one bright
      const [d0, d1] = [CTA_BAY + 0.02, L - CTA_BAY - 0.02], row = (d: number) => [roofAt(d, s * z), roofAt(d, s * (z + 0.026), 0.011), roofAt(d, s * (z + 0.055))];
      const a = row(d0), c = row(d1);
      (["ctaRib", "ssRidge"] as const).forEach((mat, k) => m.facets(mat, [a[k]!, a[k + 1]!, c[k + 1]!, a[k]!, c[k + 1]!, c[k]!], [0, 1, 0]));
      m.facets("ctaRib", a, [1, 0, 0]);
      m.facets("ctaRib", c, [-1, 0, 0]);
    }
  }
  for (const d of [CTA_CAP, CTA_BAY, L - CTA_BAY, L - CTA_CAP]) onRoof(m, "ctaSeam", box(d - 0.004, d + 0.004, -1.41, 1.41), 0.003);
}

// --- the car -------------------------------------------------------------------------------------

export function cta5000(): MeshBuilder {
  const m = new Builder({ ...INTERIOR_PALETTE, ...CARBODY_PALETTE, ...CTA_PAL, ctaPane: { color: "#39464b", metallic: 0.2, roughness: 0.1, glass: true } });
  const b = ctaSection(), leaves: SliceDoorway[] = [1, -1].flatMap((s) => CTA_DOOR.c.map((c) => ({ s, d0: c - CTA_DOOR.half, d1: c + CTA_DOOR.half, y0: CTA_DOOR.y[0], y1: CTA_DOOR.y[1] })));
  m.scope("body", () => {
    m.scope("shell", () => drawShell(m, b, ctaX, (d, k) => (k === 0 ? "under" : k < 8 ? "ss" : d < CTA_BAY || d > L - CTA_BAY ? "ssCap" : "ctaRoof"), () => [], leaves));
    sides(m);
    m.scope("roof", () => roof(m));
    const M = CTA_WINDOW.middle, F = CTA_WINDOW.framed.d, P = CTA_WINDOW.full.d;
    const panes: SliceDoorway[] = [1, -1].flatMap((s) => {
      const at = (d0: number, d1: number): SliceDoorway => ({ s, d0, d1, y0: M.y[0] + 0.06, y1: M.y[1] - 0.06 });
      return [...M.c.map((c) => at(L / 2 + c - M.half + 0.06, L / 2 + c + M.half - 0.06)), ...(s > 0 ? [at(P[0], P[1]), at(L - F[1], L - F[0])] : [at(F[0], F[1]), at(L - P[1], L - P[0])])];
    });
    sliceCabin(m, b, ctaX, 1.0, L - 0.6, leaves, panes);
  });
  m.scope("front end", () => ctaBonnet(m, 1, CTA_NUMBER));
  m.scope("rear end", () => ctaPlainEnd(m, -1));
  m.scope("underfloor", () => ctaUnderfloor(m));
  m.scope("running gear", () => CTA_TRUCK_D.forEach((d, i) => m.scope(`truck ${i + 1}`, () => m.bogie(() => ctaTruck(m, ctaX(d))))));
  return m;
}

/** The distant model: the bulging section, the pale bonnet with its windscreens, each side's own windows, the trucks and the boxes between them. */
export function cta5000Lod(): MeshBuilder {
  const M = CTA_WINDOW.middle, at = (d0: number, d1: number, sides?: readonly number[]): LodRect => ({ u: [ctaX(d1), ctaX(d0)], y: [M.y[0], M.y[1]], mat: LOD_GLASS, ...(sides ? { sides } : {}) });
  const face = (mat: string): LodBand[] => [[CTA_FOOT, 1.1, "bumper"], [1.1, CTA_CROWN, mat]];
  const screens: LodRect[] = [1, -1].map((s) => ({ u: [Math.min(s * CTA_SCREEN.v[0], s * CTA_SCREEN.v[1]), Math.max(s * CTA_SCREEN.v[0], s * CTA_SCREEN.v[1])], y: [CTA_SCREEN.y[0], CTA_SCREEN.y[1]], mat: LOD_GLASS }));
  const body: UnitBody = {
    y0: CTA_FOOT, hw: [[CTA_FOOT, 1.316], [CTA_BELT, 1.4224], [CTA_EAVE, 1.412], [3.44, 1.1], [CTA_CROWN, 0.3]],
    side: [[CTA_FOOT, CTA_EAVE, "ss"], [CTA_EAVE, CTA_CROWN, "ctaRoof"]], roof: "ctaRoof",
    front: { tip: [[CTA_FOOT, ctaX(0)]], paint: face("bonnet"), windows: screens },
    rear: { tip: [[CTA_FOOT, ctaX(L)]], paint: [[CTA_FOOT, CTA_CROWN, "ss"]] },
    windows: [at(0.34, 2.3, [-1]), at(0.34, 1.94, [1]), at(L / 2 - 1.7, L / 2 + 1.7)],
  };
  const parts = [...bogieParts(CTA_TRUCK_D.map((d) => [ctaX(d), 1.3] as const), CTA_FOOT), underPart(ctaX(3.4), ctaX(L - 3.4), 0.33, CTA_FOOT, 1.2)];
  return fitUnit({ palette: { ...CARBODY_PALETTE, ...CTA_PAL }, bodies: [body], parts }, 100);
}
