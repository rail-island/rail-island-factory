// The GE P42DC's cab end (usP42dc.ts; docs/models/us-carbodies.md): what stands on and in the
// plates of its face - the recessed headlights, markers and ditch lights, the windscreen with
// its wipers, the number board, the sockets and hoses, the bolts, the coupler, the plough and
// the plates that join it to the body. Read on the photographs of Amtrak 27, 78, 99 and 107.

import { ngon, type MeshBuilder } from "./meshBuilder.ts";
import type { Vec3 } from "./meshCore.ts";
import { extrude } from "./dieselParts.ts";
import { type Pt } from "./sliceLoft.ts";
import { box, discOn, f40Coupler, field, grab, laid, lineOn, on, plateOn, rounded, type Flat } from "./usF40phNose.ts";
import { P42_CORNER, P42_FOOT, P42_LENGTH, P42_TIP, cheekFlat, faceD, faceFlat, lowerFlat, opening, p42X, rakedFlat, type Patch } from "./usP42dcShell.ts";
import { p42Figures, type P42Livery } from "./usP42dcPaint.ts";

const round = (z: number, y: number, r: number, n: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [z + r * Math.cos((2 * Math.PI * (i + 0.5)) / n), y + r * Math.sin((2 * Math.PI * (i + 0.5)) / n)]);
const LAMP = { z: 0.148, y: 2.418, r: 0.088 };
/** The oval pocket the two headlights stand in. */
const POCKET: readonly Pt[] = (() => {
  const out: Pt[] = [], r = 0.112, c = 0.188;
  // the face folds at the centre line, so the outline has a corner there
  out.push([0, LAMP.y - r]);
  for (let i = 0; i <= 7; i++) { const t = -Math.PI / 2 + (Math.PI * i) / 7; out.push([c + r * Math.cos(t), LAMP.y + r * Math.sin(t)]); }
  out.push([0, LAMP.y + r]);
  for (let i = 0; i <= 7; i++) { const t = Math.PI / 2 + (Math.PI * i) / 7; out.push([-c + r * Math.cos(t), LAMP.y + r * Math.sin(t)]); }
  return out;
})();
const MARKER = { z: 0.769, y: 2.4 };
const DITCH = { z: 0.836, y: 2.008 };
const SOCKET = { z: [0.654, 1.014] as const, y: [1.495, 1.793] as const };
const HOSE = { z: [0.905, 1.07] as const, y: [1.2, 1.41] as const };
const NOTCH = { z: 0.41, y: 1.27 };
const mirrored = (s: number, q: readonly Pt[]): Pt[] => q.map(([z, y]): Pt => [s * z, y]);

/** Cuts every opening of the cab end into the shell. */
export function noseOpenings(shell: readonly Patch[]): Patch[] {
  let ps = opening(shell, ["panel"], "signed", POCKET);
  for (const s of [1, -1]) {
    ps = opening(ps, ["panel"], "signed", mirrored(s, round(MARKER.z, MARKER.y, 0.085, 10)));
    ps = opening(ps, ["lower"], "signed", mirrored(s, round(DITCH.z, DITCH.y, 0.118, 14)));
    ps = opening(ps, ["lower"], "signed", mirrored(s, box(SOCKET.z[0], SOCKET.z[1], SOCKET.y[0], SOCKET.y[1])));
    ps = opening(ps, ["lower"], "signed", mirrored(s, box(HOSE.z[0], HOSE.z[1], HOSE.y[0], HOSE.y[1])));
  }
  return opening(ps, ["lower"], "signed", box(-NOTCH.z, NOTCH.z, P42_FOOT - 0.1, NOTCH.y));
}

/** The inside of an opening: its walls from the face back to an upright plate `d` behind the tip. */
function recess(m: MeshBuilder, back: string, wall: string, outline: readonly Pt[], d: number): void {
  let cz = 0, cy = 0;
  for (const q of outline) { cz += q[0] / outline.length; cy += q[1] / outline.length; }
  const x = p42X(d), tris: Vec3[] = [];
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i]!, b = outline[(i + 1) % outline.length]!;
    const fa: Vec3 = [p42X(faceD(a[0], a[1])), a[1], a[0]], fb: Vec3 = [p42X(faceD(b[0], b[1])), b[1], b[0]], ba: Vec3 = [x, a[1], a[0]], bb: Vec3 = [x, b[1], b[0]];
    m.facets(wall, [fa, fb, bb, fa, bb, ba], [0, cy - (a[1] + b[1]) / 2, cz - (a[0] + b[0]) / 2]);
    tris.push([x, cy, cz], ba, bb);
  }
  m.facets(back, tris, [1, 0, 0]);
}
/** A sealed beam in its ring, looking ahead: its plate at d0, its lens at d1. */
function beam(m: MeshBuilder, z: number, y: number, r: number, lens: string, ring: string, d0: number, d1: number): void {
  extrude(m, "gasket", "x", ngon(14, r, 0, z, y), [p42X(d0), p42X(d1)]);
  extrude(m, ring, "x", ngon(14, r, 0, z, y), [p42X(d1), p42X(d1) + 0.006]);
  extrude(m, lens, "x", ngon(14, r * 0.76, 0, z, y), [p42X(d1) + 0.006, p42X(d1) + 0.012]);
}

function lamps(m: MeshBuilder, inside: string): void {
  m.scope("headlights", () => {
    recess(m, "recessDark", inside, POCKET, 0.37);
    for (const s of [1, -1]) beam(m, s * LAMP.z, LAMP.y, LAMP.r, "lampHead", "bezel", 0.37, 0.285);
  });
  for (const s of [1, -1]) {
    m.scope("marker", () => {
      recess(m, "recessDark", "recessDark", mirrored(s, round(MARKER.z, MARKER.y, 0.085, 10)), 0.41);
      beam(m, s * MARKER.z, MARKER.y, 0.07, "lampRed", "lampRed", 0.41, 0.362);
    });
    m.scope("ditch light", () => {
      recess(m, "recessDark", "bezel", mirrored(s, round(DITCH.z, DITCH.y, 0.118, 14)), 0.39);
      beam(m, s * DITCH.z, DITCH.y, 0.104, "ditch", "bezel", 0.39, 0.315);
    });
  }
}

/** The corners of a pane from the centre line out: inner foot, outer foot, outer top, inner top. */
const pane = (g: number): Pt[] => [[0.145 - g, 3.495 - g], [1.1 + g, 3.49 - g], [1.1 + g, 3.84 + g], [0.145 - g, 3.836 + g]];
function windscreen(m: MeshBuilder, l: P42Livery): void {
  for (const s of [1, -1]) {
    const f = rakedFlat(s);
    plateOn(m, "gasket", f, rounded(mirrored(s, pane(0.045)), 0.05, 2), -0.02, 0.01);
    field(m, "cabGlass", f, rounded(mirrored(s, pane(0)), 0.04, 2), 0.014);
    m.scope("wiper", () => {
      const pivot = on(f, s * 0.84, 3.32, 0), tip = on(f, s * 1.05, 3.7, 0.045);
      discOn(m, "wiper", f, s * 0.84, 3.32, 0.028, 0, 0.05, 8);
      m.rod("wiper", [pivot[0] + 0.035, pivot[1] + 0.03, pivot[2]], tip, 0.011, 5);
      lineOn(m, "gasket", f, [[s * 0.97, 3.47], [s * 1.085, 3.8]], 0.022, 0.03);
      m.rod("wiper", on(f, s * 0.84, 3.32, 0.04), on(f, s * 0.7, 3.33, 0.03), 0.008, 4);
    });
  }
  m.scope("number board", () => {
    const f: Flat = { o: [P42_TIP + 1.53, 0, 0], u: [0, 0, 1], v: [-0.72, 1, 0], n: rakedFlat(1).n };
    const g: Flat = { o: f.o, u: f.u, v: f.v, n: [0.8115, 0.5843, 0] };
    plateOn(m, "gasket", g, rounded(box(-0.345, 0.345, 3.062, 3.296), 0.025, 2), -0.04, 0.022);
    field(m, l.board, g, rounded(box(-0.315, 0.315, 3.088, 3.27), 0.02, 2), 0.026);
    p42Figures(m, g, l.number, 0, -1, 3.113, 0.132, 0.1, 0.022, 0.018, l.figure, undefined, 0.03);
    if (l.id === "via") { plateOn(m, "gasket", g, rounded(box(-0.115, 0.115, 2.8, 2.965), 0.05, 3), -0.03, 0.02); field(m, "sash", g, rounded(box(-0.07, 0.07, 2.84, 2.925), 0.035, 2), 0.025); }
  });
  m.scope("hatches", () => {
    for (const s of [1, -1]) {
      const f = rakedFlat(s);
      lineOn(m, l.id === "phaseIII" ? "seamLight" : "seamDark", f, box(s * 0.72, s * 1.01, 2.82, 3.085), 0.009, 0.007, true);
      discOn(m, "gasket", f, s * 0.92, 2.95, 0.014, 0, 0.01, 6);
    }
  });
}

/** The jumper sockets, the trainline hoses in their openings, the coupler's pocket. */
function sockets(m: MeshBuilder): void {
  for (const s of [1, -1]) {
    m.scope("socket", () => {
      recess(m, "recessDark", "recessDark", mirrored(s, box(SOCKET.z[0], SOCKET.z[1], SOCKET.y[0], SOCKET.y[1])), 0.46);
      for (const [z, mat] of [[0.745, "plugBlue"], [0.92, "plugDark"]] as Array<[number, string]>) {
        extrude(m, mat, "x", ngon(12, 0.078, 0, s * z, 1.635), [p42X(0.46), p42X(0.37)]);
        m.rod("recessDark", [p42X(0.37), 1.69, s * z], [p42X(0.355), 1.69, s * z], 0.03, 6);
      }
    });
    m.scope("hoses", () => {
      recess(m, "recessDark", "recessDark", mirrored(s, box(HOSE.z[0], HOSE.z[1], HOSE.y[0], HOSE.y[1])), 0.47);
      const at = (d: number, y: number, z: number): Vec3 => [p42X(d), y, s * z];
      m.rod("brass", at(0.44, 1.33, 0.985), at(0.3, 1.31, 0.98), 0.036, 6);
      const hose = [at(0.3, 1.31, 0.98), at(0.21, 1.2, 0.95), at(0.2, 1.05, 0.86), at(0.22, 0.9, 0.72)];
      for (let i = 0; i + 1 < hose.length; i++) m.rod("hoseRubber", hose[i]!, hose[i + 1]!, 0.028, 5, i === 2);
    });
    field(m, "warning", lowerFlat(s), box(s * 0.92, s * 1.04, 1.425, 1.455), 0.004);
  }
  m.scope("coupler pocket", () => {
    const w = NOTCH.z + 0.03, a = p42X(0.9), b = p42X(0.19);
    // the notch's own ceiling and cheeks, from the plate's edge back into the pocket
    const edge = p42X(faceD(NOTCH.z, NOTCH.y)), back = p42X(0.3), tip = p42X(0);
    const c: Vec3[] = [[tip, NOTCH.y, 0], [edge, NOTCH.y, NOTCH.z], [back, NOTCH.y, NOTCH.z], [back, NOTCH.y, -NOTCH.z], [edge, NOTCH.y, -NOTCH.z]];
    m.facets("recessDark", [c[0]!, c[1]!, c[2]!, c[0]!, c[2]!, c[3]!, c[0]!, c[3]!, c[4]!], [0, -1, 0]);
    for (const s of [1, -1]) {
      const z = s * NOTCH.z, p: Vec3 = [edge, NOTCH.y, z], q: Vec3 = [back, NOTCH.y, z], r: Vec3 = [back, P42_FOOT, z], t: Vec3 = [edge, P42_FOOT, z];
      m.facets("recessDark", [p, q, r, p, r, t], [0, 0, -s]);
    }
    m.sweep("recessDark", "x", [[-w, 1.3], [w, 1.3], [w, 1.16], [-w, 1.16]], a, [[-w, 1.3], [w, 1.3], [w, 1.16], [-w, 1.16]], b);
    extrude(m, "recessDark", "x", [[-0.9, 0.52], [0.9, 0.52], [0.9, 1.17], [-0.9, 1.17]], [p42X(0.83), p42X(0.36)]);
    extrude(m, "recessDark", "x", [[-1.19, 0.36], [1.19, 0.36], [1.19, 1.17], [-1.19, 1.17]], [p42X(0.9), p42X(0.47)]);
  });
}

/** The bolted joint round the nose, the bolts up its corners and along the headlight panel. */
function bolts(m: MeshBuilder, strip: string): void {
  const r = 0.009;
  for (const s of [1, -1]) {
    const f = lowerFlat(s), tris: Pt[] = [];
    const dot = (out: Pt[], z: number, y: number) => out.push([z - r, y - r], [z + r, y - r], [z + r, y + r], [z - r, y - r], [z + r, y + r], [z - r, y + r]);
    for (const [a, b] of [[0, 0.64], [1.03, 1.215]] as Array<[number, number]>) plateOn(m, strip, f, box(s * a, s * b, 1.497, 1.541), -0.01, 0.009);
    for (const z of [0.1, 0.235, 0.37, 0.505, 1.08, 1.17]) dot(tris, s * z, 1.518);
    laid(m, "gasket", f, tris, 0.012);
    const column: Pt[] = [];
    for (const y of [1.3, 1.42, 1.66, 1.8, 1.94, 2.08, 2.22]) dot(column, s * 1.185, y);
    laid(m, "gasket", f, column, 0.004);
    for (const z of [0.13, 0.38, 0.6, 0.82, 1.08]) discOn(m, "gasket", faceFlat(s * z, 2.655 - 0.17 * (z / 1.229) * (z / 1.229)), s * z, 2.655 - 0.17 * (z / 1.229) * (z / 1.229), r * 1.1, 0, 0.005, 5);
    const c = cheekFlat(s);
    for (const y of [1.3, 1.66, 1.94, 2.22]) lineOn(m, "gasket", c, [[P42_CORNER.d + 0.04, y - r], [P42_CORNER.d + 0.04, y + r]], 2 * r, 0.004);
  }
}

/** The plough's plate: d behind the tip at half width z and height y, its outer ends turned back. */
const ploughD = (z: number, y: number): number => -0.03 + 0.08 * z + 0.19 * (y - 0.1) + 0.55 * Math.max(0, z - 1.06);
function plough(m: MeshBuilder, l: P42Livery): void {
  const P = (q: Pt, s: number, off = 0): Vec3 => [p42X(ploughD(q[0], q[1])) + off, q[1], s * q[0]];
  const top = (z: number): number => 0.865 + 0.125 * (z - 0.5);
  // each half in flat quads; Phase V's units have an opening beside the coupler
  const mid = l.id === "phaseV"
    ? [[[0.5, 0.1], [1.06, 0.1], [1.06, 0.5], [0.5, 0.5]], [[0.5, 0.5], [0.62, 0.5], [0.62, top(0.62)], [0.5, top(0.5)]], [[0.98, 0.5], [1.06, 0.5], [1.06, top(1.06)], [0.98, top(0.98)]], [[0.62, top(0.62) - 0.04], [0.98, top(0.98) - 0.04], [0.98, top(0.98)], [0.62, top(0.62)]]]
    : [[[0.5, 0.1], [1.06, 0.1], [1.06, top(1.06)], [0.5, top(0.5)]]];
  const quads: Pt[][] = [[[0, 0.1], [0.5, 0.1], [0.5, 0.44], [0, 0.44]], [[1.06, 0.1], [1.33, 0.33], [1.33, top(1.33)], [1.06, top(1.06)]], ...(mid as Pt[][])];
  for (const s of [1, -1]) {
    for (const q of quads) {
      const n = q.length, front: Vec3[] = [], back: Vec3[] = [];
      for (let i = 1; i + 1 < n; i++) { front.push(P(q[0]!, s), P(q[i]!, s), P(q[i + 1]!, s)); back.push(P(q[0]!, s, -0.025), P(q[i]!, s, -0.025), P(q[i + 1]!, s, -0.025)); }
      m.facets(l.plough, front, [1, 0, 0]);
      m.facets(l.plough, back, [-1, 0, 0]);
      let cz = 0, cy = 0;
      for (const p of q) { cz += p[0] / n; cy += p[1] / n; }
      for (let i = 0; i < n; i++) {
        const a = q[i]!, b = q[(i + 1) % n]!;
        // no edge where the next quad carries on
        if (a[0] === b[0] && (a[0] === 0 || a[0] === 1.06 || (a[0] === 0.5 && Math.max(a[1], b[1]) <= 0.5))) continue;
        m.facets(l.plough, [P(a, s), P(b, s), P(b, s, -0.025), P(a, s), P(b, s, -0.025), P(a, s, -0.025)], [0, (b[0] - a[0]) * ((a[1] + b[1]) / 2 - cy) * (b[0] - a[0]), s * (b[1] - a[1]) * (b[1] - a[1]) * ((a[0] + b[0]) / 2 - cz)]);
      }
    }
    // the white handle over its edge, the uncoupling lever's end under the nose's corner
    const g: [Vec3, Vec3] = [P([0.62, top(0.62)], s, -0.012), P([1.02, top(1.02)], s, -0.012)];
    grab(m, "rodWhite", g[0], g[1], [0, 1, 0], 0.075, 0.012);
    const lever: Vec3[] = [[p42X(0.3), 1.14, s * 0.78], [p42X(0.2), 1.13, s * 1.0], [p42X(0.2), 1.13, s * 1.24], [p42X(0.28), 1.13, s * 1.3]];
    for (let i = 0; i + 1 < lever.length; i++) m.rod("rodWhite", lever[i]!, lever[i + 1]!, 0.014, 5);
    // the brackets holding the plate to the frame
    for (const z of [0.56, 1.02]) m.rod("recessDark", [p42X(ploughD(z, 0.45)) - 0.02, 0.45, s * z], [p42X(0.6), 0.75, s * Math.min(0.85, z)], 0.03, 5);
  }
}

/** The plates under the cheeks, from the plough back to the truck: one deep plate with its rear corner cut up. */
export const P42_SKIRT: readonly Pt[] = [[0.44, 1.19], [1.57, 1.19], [1.57, 0.515], [1.02, 0.385], [0.44, 0.385]];

export function drawP42Nose(m: MeshBuilder, l: P42Livery): void {
  lamps(m, l.id === "phaseIII" ? "black" : l.id === "via" ? "teal" : "amBlue");
  m.scope("windscreen", () => windscreen(m, l));
  m.scope("sockets", () => sockets(m));
  m.scope("bolts", () => bolts(m, l.id === "phaseV" ? "silver" : l.id === "via" ? "yellow" : "white"));
  m.scope("skirt", () => { for (const s of [1, -1]) { plateOn(m, l.skirt, cheekFlat(s), P42_SKIRT, -0.055, -0.03); lineOn(m, "seamDark", cheekFlat(s), [[1.5, 0.52], [1.5, 1.17]], 0.01, -0.026); } });
  m.scope("plough", () => plough(m, l));
  m.scope("coupler", () => f40Coupler(m, 1, P42_TIP - 0.5, P42_LENGTH / 2));
}
