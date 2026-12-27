// The three Chu-Kuang cars (traChuKuang.ts), side by side as photographed: the automatic-door coach 35FPK10525
// (its far side after 35FPK10541), the folding-door coach 40FP10037 with its machine room (its far side after
// 40FP10020) and the generator van 45PBK10502 (its far side after 45PBK10503). Everything along a side is in
// u, metres from the body's end at the reader's left; the right side (s = +1) runs with the model's x, the
// left side against it, and both ends of a car stand where its two photographed sides agree.

import type { MeshBuilder } from "./meshBuilder.ts";
import type { Box, Opening, Pt } from "./csdCoachParts.ts";
import type { DoorMotion } from "./doors.ts";
import { Car, type PxBox } from "./dmuKit.ts";
import { blockX } from "./emuParts.ts";
import { decal, frameOf, letters, patch } from "./traE1000Loco.ts";
import {
  BODY, boxOf, CAR_LENGTH, CHAR_BU, CHAR_CAR, CHAR_FAN, CHAR_GO, CHAR_GUARD, CHAR_HAO, CHAR_LI, CHAR_MAI, CHAR_ZUO, character, crest, curtains, dataTable, edge, EAVES, hoop, louvre, orangeEnd, pane, ribs, sash,
  shellOf, slantOf, viewOf, WALL, WHITE, type Span, type View,
} from "./traChuKuangSkin.ts";
import { airConditioner, carEnd, eye, vanRoof, WELL } from "./traChuKuangEnds.ts";
import { BOGIE_AT, gear, sills, stepLadder, tr50, tr52, type Gear } from "./traChuKuangUnder.ts";

const flip = (u: Span): Span => [BODY - u[1], BODY - u[0]];
const pxOf = (s: number, u: Span, y: Span): PxBox => { const b = boxOf(s, u, y); return [b.x0 * 10, (4 - b.y1) * 10, b.x1 * 10, (4 - b.y0) * 10]; };
const H = BODY / 2;

/** A door that opens over a box of side s: its leaf in the paint of the side, or all orange with the white line through it. */
function door(v: View, name: string, u: Span, y: Span, orange: boolean, opens: DoorMotion, work: (box: (u: Span, y: Span) => Box | null, at: MeshBuilder) => void): void {
  const { car, body, s } = v, seam = 0.018;
  car.m.scope(name, () => car.c.door(body, s, boxOf(s, u, y), "bands", {
    seam, opens,
    ...(orange ? { leafPaint: (b: Box) => {
      for (const [y0, y1, mat] of [[b.y0, WHITE[0], "orange"], [WHITE[0], WHITE[1], "white"], [WHITE[1], b.y1, "orange"]] as const) car.c.sidePanel(body, mat, s, { ...b, y0, y1 }, 0.01, 0.003);
    } } : {}),
    leafWork: (clip) => work((a, b) => clip(boxOf(s, a, b)), car.c.m),
  }));
}
/** A light in a door's leaf. */
const light = (v: View, b: Box | null, round: number): void => { if (b) v.car.c.m.scope("light", () => v.car.c.window(v.body, v.s, b, { fw: 0.03, frame: "gasket", round, depth: 0.004 })); };
const plate = (v: View, mat: string, b: Box | null, proud: number): void => { if (b) v.car.c.sidePanel(v.body, mat, v.s, b, proud, 0.003); };

/** The car's number on its plate, "car" and the seats under it, in blue beside a door. */
function carSign(v: View, u: number, y: number, seats: string, seatsU: number): void {
  const { S, s } = v;
  S.m.scope("car sign", () => {
    patch(S, s, "plateWhite", u - 0.075, u + 0.075, y, y + 0.15, 0.007); edge(v, "brightSteel", [u - 0.085, u + 0.085], [y - 0.01, y + 0.16], 0.012, 0.0085);
    letters(S, s, "inkBlue", "5", u, y + 0.025, 0.1, 0.06, 0, 0.015, 0, 0.0095);
    character(v, "inkBlue", CHAR_CAR, u, y - 0.21, 0.16, 0.0065);
    letters(S, s, "inkBlue", seats, seatsU, y - 0.225, 0.06, 0.042, 0.018, 0.009, 0, 0.0065);
    character(v, "inkBlue", CHAR_ZUO, seatsU - 0.05, y - 0.14, 0.08, 0.0065, 0.07); character(v, "inkBlue", CHAR_HAO, seatsU + 0.05, y - 0.14, 0.08, 0.0065, 0.07);
  });
}
const round = (v: View, mat: string, u: number, y: number, r: number, proud: number, n = 10): void => {
  const t: Pt[] = [];
  for (let i = 0; i < n; i++) { const a = (2 * Math.PI * i) / n, b = (2 * Math.PI * (i + 1)) / n; t.push([0, 0], [r * Math.cos(a), r * Math.sin(a)], [r * Math.cos(b), r * Math.sin(b)]); }
  decal(v.S, v.s, mat, t, u, y, proud);
};
const hemText = (v: View, text: string, u: number, y: number): void => letters(v.S, v.s, "whiteWorn", text, u, y, 0.05, 0.038, 0.014, 0.008, 0, 0.007);
const gutter = (v: View, u: Span): void => { const { S, s } = v; S.m.scope("gutter", () => patch(S, s, "gutter", u[0], u[1], EAVES - 0.014, EAVES + 0.012, 0.007)); };

// ---------------------------------------------------------------------------
// 35FPK10500: automatic doors, five wide windows, an air conditioner over each end

const Y: Span = [2.11, 2.91];
export const COACH_WIDE: readonly Span[] = [4.289, 6.582, 8.889, 11.194, 13.493].map((u): Span => [u, u + 1.826]);
const COACH_DOORS: readonly Span[] = [[0.17, 1.02], [18.34, 19.19]];
const COACH_DOOR_Y: Span = [1.125, 3.09];
const COACH_GEAR: ReadonlyArray<readonly Gear[]> = [
  [
    { kind: "tank", u: [5.3, 6.08], y: 0.56, r: 0.16, z: 1.0, mat: "tankDark" }, { kind: "tank", u: [6.44, 7.2], y: 0.56, r: 0.16, z: 1.0, mat: "tankDark" },
    { kind: "box", u: [7.26, 9.87], y: [0.27, 0.95], mat: "boxGrey", doors: 2 }, { kind: "box", u: [11.55, 12.14], y: [0.29, 0.83], mat: "boxGrey", doors: 1 },
    { kind: "tank", u: [12.78, 14.68], y: 0.5, r: 0.27, z: 0.85, mat: "tankDark" }, { kind: "tank", u: [13.32, 14.12], y: 0.83, r: 0.1, z: 1.18, mat: "tankPale" },
  ],
  [
    { kind: "tank", u: [5.2, 6.3], y: 0.55, r: 0.2, z: 1.0, mat: "tankDark" }, { kind: "box", u: [8.8, 10.3], y: [0.29, 0.92], mat: "boxGrey", doors: 2 },
    { kind: "box", u: [11.4, 12.75], y: [0.32, 0.9], mat: "boxGrey", doors: 1 }, { kind: "tank", u: [13.1, 14.2], y: 0.55, r: 0.18, z: 1.0, mat: "tankDark" },
  ],
];

export function drawCoach(m: MeshBuilder): void {
  const car = new Car({}, frameOf(CAR_LENGTH), m), hem = 1.1;
  m.scope("body", () => {
    const body = car.volume(shellOf([[WALL, hem], [WALL + BODY, hem]], "roofPale"), car.doorways(COACH_DOORS.map((u) => pxOf(1, u, COACH_DOOR_Y)), 0.018));
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => coachSide(viewOf(car, body, s), hem));
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => carEnd(m, e, { discs: false, post: 0.97, door: "doorCream" }));
  m.scope("roof", () => {
    for (const e of [1, -1]) m.scope(e > 0 ? "front air conditioner" : "rear air conditioner", () => airConditioner(m, e));
    for (const u of [5.09, 8.16, 11.26, 14.36]) hoop(m, "roofSeam", u - H, 0.014, 0.004);
    ribs(m, "roofRib", 3.32 - H, H - 3.32, [3.5, 3.64, 3.76, 3.85]);
  });
  m.scope("underframe", () => { sills(m, hem); [1, -1].forEach((s, i) => gear(m, s, hem - 0.01, COACH_GEAR[i]!)); });
  m.scope("running gear", () => [BOGIE_AT - H, H - BOGIE_AT].forEach((x, i) => m.scope(`bogie ${i + 1}`, () => tr52(car, x))));
}

function coachSide(v: View, hem: number): void {
  const { S, s } = v, m = S.m;
  m.scope("paint", () => { for (const right of [false, true]) orangeEnd(v, right, 0, 1, { u: [0.17, 1.02], top: 3.09 }); });
  m.scope("windows", () => {
    COACH_WIDE.forEach((u, i) => pane(v, `window ${i + 1}`, u, Y));
    sash(v, [3.15, 3.82], Y, 2.71); sash(v, [15.62, 16.29], Y, 2.71);
    curtains(v, [...(s > 0 ? [[2.08, 2.63] as Span] : []), [5.27, 6.07], [7.58, 8.36], [9.6, 9.86], [10.35, 10.66], [11.25, 11.7], [12.27, 12.97], [13.55, 15.26]], [2.15, 2.87]);
    if (s > 0) { pane(v, "end window", [1.95, 2.68], Y); pane(v, "lavatory window", [16.68, 17.4], Y, { glass: "frostedDark" }); }
    else { pane(v, "lavatory window", [2.17, 2.77], [2.33, 2.91], { glass: "frostedGrey" }); pane(v, "end window", [16.75, 17.47], Y); }
  });
  COACH_DOORS.forEach((u, i) => {
    const out = i === 0 ? -1 : 1, mid = (u[0] + u[1]) / 2, lip = i === 0 ? u[0] : u[1], high = (i === 0) === (s > 0);
    door(v, `door ${i + 1}`, u, COACH_DOOR_Y, true, { kind: "pocket", leaves: 1, toward: high ? "high" : "low" }, (box, mm) => {
      light(v, box([mid - 0.255, mid + 0.255], [2.08, 2.9]), 0.12);
      const at = (d: number): Span => [Math.min(lip - out * d, lip - out * (d + 0.05)), Math.max(lip - out * d, lip - out * (d + 0.05))];
      mm.scope("rubber edge", () => plate(v, "edgeRubber", box(at(0.025), [1.15, 3.06]), 0.014));
      mm.scope("latches", () => { for (const h of [1.45, 2.08]) plate(v, "slot", box(at(0.03), [h, h + 0.12]), 0.018); });
    });
    m.scope("door plate", () => { patch(S, s, "plateWhite", mid - 0.2, mid + 0.2, 3.15, 3.205, 0.007); });
    m.scope("door sill", () => blockX(m, "brightSteel", S.X(u[0]), S.X(u[1]), hem + 0.004, hem + 0.024, s * 1.44, s * 1.485));
    m.scope("corner grip", () => { const g = i === 0 ? -0.05 : BODY + 0.05; m.rod("brightSteel", [S.X(g), 1.18, s * 1.43], [S.X(g), 2.2, s * 1.43], 0.012, 6); for (const y of [1.2, 2.18]) m.rod("brightSteel", [S.X(g), y, s * 1.43], [S.X(i === 0 ? 0 : BODY), y, s * 1.43], 0.01, 5); });
    // the panel hanging behind the wheels' tops, and the step at the very end
    m.scope("skirt", () => {
      const at = (d: number): number => S.X(i === 0 ? d : BODY - d), p: Array<[number, number]> = [[at(0.49), 0.83], [at(1.98), 0.83], [at(2.28), hem + 0.003], [at(0.49), hem + 0.003]];
      m.sweep("orange", "z", p, s > 0 ? 1.42 : -1.4625, p, s > 0 ? 1.4625 : -1.42);
    });
    stepLadder(m, s, i === 0 ? [0.05, 0.44] : [BODY - 0.44, BODY - 0.05], hem - 0.01, [0.84, 0.57]);
    carSign(v, i === 0 ? 1.13 : BODY - 1.13, 2.97, s > 0 === (i === 0) ? "27-52" : "1-26", i === 0 ? 1.42 : BODY - 1.42);
  });
  m.scope("destination display", () => {
    const u: Span = s > 0 ? [4.6, 5.24] : [4.35, 5.02];
    pane(v, "panel", u, [2.985, 3.325], { glass: "signGlass", fw: 0.025, round: 0.07 });
    // the lit characters, a square and a line of them
    patch(S, s, "signRed", u[0] + 0.09, u[0] + 0.17, 3.11, 3.2, 0.012);
    for (let i = 0; i < 5; i++) { const c = u[0] + 0.27 + i * 0.066; patch(S, s, "signRed", c, c + 0.012, 3.16, 3.27, 0.012); patch(S, s, "signRed", c + 0.012, c + 0.045, i % 2 === 0 ? 3.21 : 3.25, i % 2 === 0 ? 3.224 : 3.264, 0.012); }
  });
  m.scope("side lamp", () => { round(v, "gasket", 9.71, 3.23, 0.06, 0.006); round(v, "lens", 9.71, 3.23, 0.035, 0.009, 8); });
  const k = s > 0 ? 0 : 0.17;
  crest(v, { u: 9.82 + k, y: 1.645, r: 0.2 }, { text: "35FPK", u: 9.31 + k }, { text: "10525", u: 9.82 + k }, 1.235);
  dataTable(v, 17.78, 1.84);
  m.scope("hem marks", () => { character(v, "whiteWorn", CHAR_ZUO, 1.2, 1.13, 0.055, 0.007); hemText(v, "52", 1.36, 1.13); round(v, "whiteWorn", 1.56, 1.155, 0.045, 0.004, 10); round(v, "orange", 1.56, 1.155, 0.036, 0.0055, 10); hemText(v, "1", 1.56, 1.131); hemText(v, "ES", 1.76, 1.13); });
  if (s < 0) m.scope("brake valve", () => { patch(S, s, "caseDark", 2.05, 2.19, 1.33, 1.45, 0.006); patch(S, s, "discRed", 2.09, 2.15, 1.36, 1.42, 0.01); });
  m.scope("lifting marks", () => { for (const u of [4.06, 15.32]) patch(S, s, "plateWhite", u - 0.025, u + 0.025, 1.135, 1.225, 0.004); });
  gutter(v, [1.1, BODY - 1.1]);
}

// ---------------------------------------------------------------------------
// 40FP10000: a machine room at one end, a double folding door at the other, six wide windows

export const FOLD_WIDE: readonly Span[] = [4.55, 6.836, 9.122, 11.408, 13.694, 15.98].map((u): Span => [u, u + 1.82]);
const FOLD_DOOR: Span = [18.4, 19.2], FOLD_DOOR_Y: Span = [0.985, 3.08], SERVICE: Span = [3.16, 4.08], SERVICE_Y: Span = [1.32, 3.05];
const FOLD_GEAR: ReadonlyArray<readonly Gear[]> = [
  [
    { kind: "box", u: [4.98, 5.44], y: [0.32, 0.81], mat: "boxGrey", doors: 1 }, { kind: "box", u: [5.7, 6.47], y: [0.4, 0.92], mat: "boxGrey", doors: 1 }, { kind: "across", u: 7.21, y: 0.62, r: 0.23 },
    { kind: "box", u: [7.79, 8.36], y: [0.27, 0.9], mat: "boxGrey", doors: 1 }, { kind: "tank", u: [8.5, 9.5], y: 0.72, r: 0.18, z: 1.0, mat: "tankDark" }, { kind: "tank", u: [9.95, 10.85], y: 0.55, r: 0.25, z: 0.95, mat: "tankDark" },
    { kind: "frame", u: [11.4, 12.25], y: [0.55, 1.04] }, { kind: "tank", u: [12.5, 14.3], y: 0.48, r: 0.27, z: 0.9, mat: "tankDark" },
  ],
  [
    { kind: "tank", u: [5.2, 6.6], y: 0.52, r: 0.24, z: 0.95, mat: "tankDark" }, { kind: "box", u: [7.0, 8.5], y: [0.3, 0.92], mat: "boxGrey", doors: 2 }, { kind: "frame", u: [9.0, 9.9], y: [0.55, 1.04] },
    { kind: "box", u: [10.6, 11.4], y: [0.32, 0.9], mat: "boxGrey", doors: 1 }, { kind: "across", u: 12.4, y: 0.62, r: 0.23 }, { kind: "box", u: [13.2, 14.0], y: [0.35, 0.86], mat: "boxGrey", doors: 1 },
  ],
];

export function drawFolding(m: MeshBuilder): void {
  const car = new Car({}, frameOf(CAR_LENGTH), m), hem = 1.05;
  m.scope("body", () => {
    const body = car.volume(shellOf([[WALL, hem], [WALL + 18.3, hem], [WALL + 18.31, 0.96], [WALL + BODY, 0.96]], "roofBrown"), car.doorways([pxOf(1, FOLD_DOOR, FOLD_DOOR_Y), pxOf(1, SERVICE, SERVICE_Y)], 0.018));
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => foldingSide(viewOf(car, body, s)));
  });
  for (const e of [1, -1]) m.scope(e > 0 ? "front end" : "rear end", () => carEnd(m, e, { discs: false, post: 0.97, door: "doorCream" }));
  m.scope("roof", () => { for (const u of [1.13, 2.09, 4.33, 6.6, 8.92, 11.18, 13.46, 15.75, 18.0]) hoop(m, "roofBrownSeam", u - H, 0.012, 0.005); for (const u of [1.6, 9.7, 17.8]) for (const z of [-0.5, 0.5]) eye(m, u - H, z, 3.845); });
  m.scope("underframe", () => { sills(m, hem); [1, -1].forEach((s, i) => gear(m, s, hem - 0.01, FOLD_GEAR[i]!)); });
  m.scope("running gear", () => [BOGIE_AT - H, H - BOGIE_AT].forEach((x, i) => m.scope(`bogie ${i + 1}`, () => tr50(car, x))));
}

function foldingSide(v: View): void {
  const { S, s } = v, m = S.m, own = (u: Span): Span => (s > 0 ? u : flip(u));
  const doorEnd = { u: flip(FOLD_DOOR), top: FOLD_DOOR_Y[1] };
  m.scope("paint", () => {
    if (s > 0) { orangeEnd(v, false, -0.04, 1, null); orangeEnd(v, true, 0.14, 0.5, doorEnd); }
    else { orangeEnd(v, false, 0.14, 0.5, doorEnd); orangeEnd(v, true, 0.1, 0.35, null); }
  });
  m.scope("windows", () => {
    FOLD_WIDE.forEach((_, i) => pane(v, `window ${i + 1}`, own(FOLD_WIDE[s > 0 ? i : FOLD_WIDE.length - 1 - i]!), [2.095, 2.905], { fw: 0.035 }));
    const drawn: readonly Span[] = [[5.4, 6.28], [9.2, 10.85], [11.5, 12.3], [12.98, 13.15], [13.78, 15.42], [16.3, 17.72]];
    curtains(v, drawn.map(own), [2.135, 2.865]);
  });
  const u = own(FOLD_DOOR), mid = (u[0] + u[1]) / 2;
  door(v, "folding door", u, FOLD_DOOR_Y, true, { kind: "fold", leaves: 2, from: "low" }, (box, mm) => {
    for (const k of [-1, 1]) light(v, box([mid + k * 0.195 - 0.1, mid + k * 0.195 + 0.1], [2.12, 2.95]), 0.098);
    mm.scope("handle", () => { plate(v, "plateWhite", box([mid - 0.25, mid - 0.08], [1.96, 2.01]), 0.014); plate(v, "brightSteel", box([mid - 0.07, mid - 0.04], [1.82, 1.93]), 0.02); });
    mm.scope("hinges", () => { for (const y of [1.25, 1.85, 2.72]) plate(v, "orangeDeep", box([mid + 0.012, mid + 0.055], [y, y + 0.1]), 0.014); });
  });
  m.scope("door frame", () => { for (const e of [u[0] - 0.05, u[1] + 0.02]) patch(S, s, "orangeDeep", e, e + 0.03, 1.0, 3.12, 0.006); });
  m.scope("door sill", () => blockX(m, "brightSteel", S.X(u[0]), S.X(u[1]), 0.945, 0.975, s * 1.42, s * 1.5));
  stepLadder(m, s, [u[0] + 0.08, u[1] - 0.08], 0.95, [0.72, 0.44]);
  const w = own(SERVICE), glassU: Span = s > 0 ? [3.26, 3.97] : [BODY - 3.97, BODY - 3.26];
  // hung at the side toward the machine room
  door(v, "service door", w, SERVICE_Y, false, { kind: "swing", leaves: 1, from: "low" }, (box, mm) => {
    light(v, box(glassU, [2.09, 2.9]), 0.1);
    const free = s > 0 ? w[1] - 0.07 : w[0] + 0.07;
    mm.scope("handle", () => { plate(v, "brightSteel", box([free - 0.035, free + 0.035], [1.55, 1.72]), 0.014); plate(v, "slot", box([free - 0.02, free + 0.02], [1.58, 1.69]), 0.018); });
  });
  m.scope("hinges", () => { const h = s > 0 ? w[0] - 0.02 : w[1] + 0.02; for (const [y, mat] of [[1.5, "orangeDeep"], [2.15, "creamDeep"], [2.75, "creamDeep"]] as const) patch(S, s, mat, h - 0.03, h + 0.03, y, y + 0.13, 0.014); });
  if (s > 0) machineDoors(v);
  else m.scope("machine room side", () => {
    pane(v, "machine room window", flip([1.67, 2.51]), [2.12, 2.9]); pane(v, "frosted window", flip([0.49, 1.21]), [2.12, 2.9], { glass: "frosted", thick: true });
    for (const [a, b, y] of [[17.2, 17.36, 1.42], [17.05, 17.13, 1.31]] as const) { patch(S, s, "orangeDeep", a, b, y, y + 0.2, 0.008); patch(S, s, "slot", a + 0.02, b - 0.02, y + 0.03, y + 0.17, 0.011); }
  });
  m.scope("destination panel", () => {
    const d = own([16.63, 17.43]);
    edge(v, "orangeDeep", d, [1.49, 1.82], 0.014, 0.006); patch(S, s, "orange", d[0] + 0.014, d[1] - 0.014, 1.504, 1.806, 0.006);
    for (const [a, b] of [[d[0] + 0.05, d[0] + 0.33], [d[1] - 0.33, d[1] - 0.05]] as const) { for (const [mat, g, o] of [["gasket", 0, 0.009], ["plateWhite", 0.018, 0.012]] as const) { patch(S, s, mat, a + 0.05, b - 0.05, 1.585 + g, 1.725 - g, o); round(v, mat, a + 0.06, 1.655, 0.07 - g, o + 0.0003, 10); round(v, mat, b - 0.06, 1.655, 0.07 - g, o + 0.0003, 10); } }
    const c = (d[0] + d[1]) / 2; round(v, "gasket", c, 1.655, 0.062, 0.009); round(v, "lens", c, 1.655, 0.045, 0.012);
  });
  const k = s > 0 ? 0 : -0.88;
  crest(v, { u: 10.1 + k, y: 1.615, r: 0.2 }, { text: "40FP", u: 9.6 + k }, { text: "10037", u: 10.03 + k }, 1.2);
  m.scope("number", () => {
    letters(S, s, "white", "K", 10.46 + k, 1.21, 0.07, 0.05, 0.016, 0.011, 0, 0.004); letters(S, s, "white", "T", 10.58 + k, 1.21, 0.07, 0.05, 0.016, 0.011, 0, 0.004);
    for (const e of [-1, 1]) character(v, "white", [[5 - e, 11, 5 + e, 8], [5 + e, 8, 5 + e, 2], [5 + e, 2, 5 - e, -1]], 10.46 + e * 0.052 + k, 1.21, 0.07, 0.004, 0.11);
  });
  dataTable(v, s > 0 ? 17.55 : 1.85, 1.44);
  m.scope("hem marks", () => { const h = s > 0 ? 2.05 : 17.0; hemText(v, "52", h - 0.2, 1.12); round(v, "whiteWorn", h, 1.14, 0.045, 0.004); round(v, "orange", h, 1.14, 0.036, 0.0055); hemText(v, "1", h, 1.116); hemText(v, "EVD", h + 0.24, 1.12); });
  carSign(v, s > 0 ? 18.27 : BODY - 18.27, 3.02, "1-52", s > 0 ? 17.92 : BODY - 17.92);
  // the drain pipe down the corner beside the door
  m.scope("corner pipe", () => { for (const g of [-0.035, BODY + 0.035]) m.rod("orangeDeep", [S.X(g), 1.02, s * 1.42], [S.X(g), 3.38, s * 1.4], 0.02, 6); });
  gutter(v, [0.03, BODY - 0.03]);
}

/** The machine room's double doors: louvres at the head, two tiers of barred openings under them, hinges at the jambs. */
function machineDoors(v: View): void {
  const { S, s } = v, m = S.m, y: Span = [1.19, 3.24];
  m.scope("machine room doors", () => {
    edge(v, "seamThin", [0.1, 1.57], y, 0.014, 0.0055); patch(S, s, "seamThin", 0.829, 0.841, y[0] + 0.02, y[1] - 0.02, 0.0055);
    m.scope("louvres", () => { const slant = { at: (h: number): number => slantOf(h, -0.04, 1), from: 1 }; for (const w of [[0.17, 0.77], [0.9, 1.5]] as const) louvre(v, w, [2.85, 3.2], 9, slant); });
    m.scope("barred openings", () => {
      for (const [a, b] of [[0.17, 0.45], [0.48, 0.76], [0.91, 1.19], [1.22, 1.5]] as const) for (const [y0, y1] of [[2.06, 2.73], [1.3, 1.9]] as const) {
        patch(S, s, "slot", a, b, y0, y1, 0.006);
        for (let k = 1; k < 8; k++) { const c = a + ((b - a) * k) / 8; patch(S, s, "barBrown", c - 0.0065, c + 0.0065, y0 + 0.005, y1 - 0.005, 0.014); }
        edge(v, "orangeDeep", [a - 0.012, b + 0.012], [y0 - 0.012, y1 + 0.012], 0.012, 0.009);
      }
    });
    m.scope("hinges", () => { for (const u of [0.075, 1.595]) for (const h of [1.3, 1.75, 2.45, 2.95]) patch(S, s, u > 1 && h > 2.1 ? "creamDeep" : "orangeDeep", u - 0.025, u + 0.025, h, h + 0.12, 0.012); });
  });
}

// ---------------------------------------------------------------------------
// 45PBK10500: diesel generators behind louvres, a baggage hold, the guard's bay

const BAY: Span = [18.42, 19.24], BAY_Y: Span = [1.16, 3.23];
const HOLD: Span = [12.55, 14.09], HOLD_Y: Span = [1.25, 3.15];
const VAN_GEAR: ReadonlyArray<readonly Gear[]> = [
  [
    { kind: "box", u: [6.15, 8.85], y: [0.36, 0.94], mat: "boxGrey", doors: 2 }, { kind: "box", u: [8.95, 9.6], y: [0.25, 0.92], mat: "boxGrey", doors: 1 }, { kind: "frame", u: [9.85, 10.4], y: [0.5, 1.04] },
    { kind: "box", u: [10.6, 11.4], y: [0.32, 0.92], mat: "boxGrey", doors: 1 }, { kind: "box", u: [11.6, 13.4], y: [0.45, 0.94], mat: "boxGrey", doors: 2 }, { kind: "across", u: 14.05, y: 0.62, r: 0.2 },
  ],
  [
    { kind: "across", u: 5.85, y: 0.64, r: 0.2 }, { kind: "box", u: [6.5, 7.9], y: [0.36, 0.92], mat: "boxGrey", doors: 1 }, { kind: "tank", u: [8.2, 9.6], y: 0.55, r: 0.25, z: 0.95, mat: "tankDark" },
    { kind: "box", u: [10.2, 12.6], y: [0.36, 0.94], mat: "boxGrey", doors: 2 }, { kind: "tank", u: [13.0, 14.0], y: 0.6, r: 0.17, z: 1.0, mat: "tankDark" },
  ],
];

export function drawVan(m: MeshBuilder): void {
  const car = new Car({}, frameOf(CAR_LENGTH), m), hem = 1.05, X = (u: number): number => u - H;
  m.scope("body", () => {
    const bays: Opening[] = [1, -1].map((s) => ({ s, ...boxOf(1, BAY, BAY_Y) }));
    const shell = shellOf([[WALL, hem], [WALL + BODY, hem]], "vanRoof");
    // the roof cut down to the eaves for the silencer
    shell.top = [[WALL, 3.9], [WALL + WELL.from - 0.02, 3.9], [WALL + WELL.from, WELL.floor], [WALL + WELL.to, WELL.floor], [WALL + WELL.to + 0.02, 3.9], [WALL + BODY, 3.9]];
    const body = car.volume(shell, [...car.doorways([pxOf(1, HOLD, HOLD_Y)], 0.018), { ...car.c.doorOpening(1, boxOf(1, [9.7, 10.4], [1.24, 3.12]), 0.018) }, ...bays]);
    for (const s of [1, -1]) m.scope(s > 0 ? "right side" : "left side", () => vanSide(viewOf(car, body, s)));
  });
  m.scope("front end", () => carEnd(m, 1, { discs: true, post: 0.97, door: "doorCream" }));
  m.scope("rear end", () => carEnd(m, -1, { discs: false, post: 0.97, door: "doorCream" }));
  m.scope("roof", () => {
    vanRoof(m, X); m.scope("air conditioner", () => airConditioner(m, 1));
    for (const u of [7.59, 9.64, 11.88, 14.09, 1.9]) hoop(m, "vanRoofRib", X(u), 0.013, 0.006);
    ribs(m, "vanRoofRib", X(6.05), X(16.1), [3.5, 3.64, 3.76]); ribs(m, "vanRoofRib", X(0.02), X(3.62), [3.5, 3.64, 3.76]);
  });
  m.scope("underframe", () => { sills(m, hem); [1, -1].forEach((s, i) => gear(m, s, hem - 0.01, VAN_GEAR[i]!)); });
  m.scope("running gear", () => [BOGIE_AT - H, H - BOGIE_AT].forEach((x, i) => m.scope(`bogie ${i + 1}`, () => tr52(car, x))));
}

/** One line of louvres and windows of the engine room, as the right side shows them; the left is its mirror. */
const TOP_ROW: ReadonlyArray<{ u: Span; glass: boolean; orange: boolean }> = [
  { u: [0.74, 1.27], glass: false, orange: true }, { u: [1.74, 2.31], glass: true, orange: false }, { u: [2.77, 3.31], glass: false, orange: false },
  { u: [5.83, 6.42], glass: false, orange: false }, { u: [6.87, 7.5], glass: true, orange: false }, { u: [7.98, 8.58], glass: false, orange: false },
];
const LOW_ROW: readonly Span[] = [[0.74, 1.27], [1.72, 2.25], [2.74, 3.28], [5.78, 6.36], [6.84, 7.43], [7.94, 8.53]];

function vanSide(v: View): void {
  const { S, s } = v, m = S.m, own = (u: Span): Span => (s > 0 ? u : flip(u)), at = (u: number): number => (s > 0 ? u : BODY - u);
  m.scope("paint", () => { orangeEnd(v, s < 0, 0.04, 0.85, null); orangeEnd(v, s > 0, 0.84, 1, { u: flip(BAY), top: BAY_Y[1] }); });
  // the slant runs on over the louvres nearest the end
  const slant = { at: (y: number): number => at(slantOf(y, 0.04, 0.85)), from: s };
  m.scope("engine room", () => {
    for (const w of TOP_ROW) {
      const u = own(w.u);
      if (w.glass) pane(v, "engine room window", u, [2.63, 3.17], { round: 0.1 });
      else m.scope("louvre", () => { edge(v, w.orange ? "orangeDeep" : "creamDeep", [u[0] - 0.05, u[1] + 0.05], [2.61, 3.17], 0.01); louvre(v, u, [2.655, 3.13], 8, w.orange ? slant : undefined); });
    }
    for (const w of LOW_ROW) { const u = own(w); m.scope("louvre", () => louvre(v, u, [1.48, 2.39], 15, w[0] < 1.8 ? slant : undefined)); }
    m.scope("engine room door", () => {
      const u = own([4.04, 5.08]);
      edge(v, "seamThin", u, [1.24, 3.13], 0.01); patch(S, s, "seamThin", (u[0] + u[1]) / 2 - 0.005, (u[0] + u[1]) / 2 + 0.005, 1.25, 3.12, 0.0045);
      for (const w of [[4.1, 4.45], [4.66, 5.01]] as const) pane(v, "light", own(w), [2.21, 2.97], { fw: 0.03, round: 0.09 });
    });
  });
  const hold = own(HOLD), mid = (hold[0] + hold[1]) / 2;
  door(v, "baggage doors", hold, HOLD_Y, false, { kind: "pocket", leaves: 2 }, (box, mm) => {
    for (const k of [-1, 1]) {
      const c = mid + k * 0.42, w: Span = [c - 0.225, c + 0.225];
      light(v, box(w, [2.2, 3.03]), 0.09);
      mm.scope("bars", () => { for (let i = 1; i < 4; i++) { const d = w[0] + 0.03 + (0.39 * i) / 4; plate(v, "barGrey", box([d - 0.0155, d + 0.0155], [2.24, 2.99]), 0.024); } });
      mm.scope("edge strip", () => plate(v, "edgeRubber", box([Math.min(mid + k * 0.008, mid + k * 0.05), Math.max(mid + k * 0.008, mid + k * 0.05)], [1.28, 3.12]), 0.014));
      mm.scope("handle", () => plate(v, "brightSteel", box([mid + k * 0.115 - 0.02, mid + k * 0.115 + 0.02], [2.2, 2.36]), 0.03));
    }
  });
  m.scope("sill", () => blockX(m, "brightSteel", S.X(hold[0] - 0.02), S.X(hold[1] + 0.02), 1.205, 1.245, s * 1.44, s * 1.5));
  if (s > 0) {
    door(v, "sales counter door", [9.7, 10.4], [1.24, 3.12], false, { kind: "pocket", leaves: 1, toward: "high" }, (box) => light(v, box([9.98, 10.34], [2.2, 3.0]), 0.08));
    m.scope("grips", () => { for (const [u, y0, y1] of [[9.67, 1.4, 2.15], [10.44, 1.45, 2.1]] as const) blockX(m, "caseGrey", S.X(u - 0.014), S.X(u + 0.014), y0, y1, 1.46, 1.5); });
  } else m.scope("cabinet doors", () => {
    edge(v, "seamThin", [8.14, 9.67], [1.16, 3.1], 0.01); patch(S, s, "seamThin", 8.9, 8.91, 1.17, 3.09, 0.0045);
    for (const u of [8.84, 8.97]) patch(S, s, "caseDark", u - 0.015, u + 0.015, 1.92, 2.06, 0.02);
    for (const y of [1.35, 2.0, 2.8]) for (const u of [8.12, 9.69]) patch(S, s, y < 2 ? "orangeDeep" : "creamDeep", u - 0.015, u + 0.015, y, y + 0.1, 0.01);
  });
  pane(v, "sales counter window", own([15.81, 16.55]), Y); pane(v, "guard's window", own([17.33, 18.09]), Y, { thick: true });
  guardBay(v, own(BAY));
  m.scope("characters", () => {
    const say = (c: Parameters<typeof character>[2], u: number, y: number, h: number): void => character(v, "white", c, u, y - h / 2, h, 0.0055, 0.085);
    // read from the left on both sides, so the two sides set them in their own places
    const [fan, go, guard]: readonly [readonly number[], number, readonly number[]] = s > 0 ? [[15.93, 16.12, 16.31], 16.69, [17.13, 17.32]] : [[3.0, 3.2, 3.41], 2.53, [1.56, 1.83]];
    say(CHAR_FAN, fan[0]!, 1.745, 0.165); say(CHAR_MAI, fan[1]!, 1.745, 0.165); say(CHAR_BU, fan[2]!, 1.745, 0.165);
    say(CHAR_GO, go, 1.6, 0.14); say(CHAR_LI, go, 1.42, 0.14);
    say(CHAR_GUARD, guard[0]!, 1.765, 0.15); say(CHAR_CAR, guard[1]!, 1.765, 0.15);
  });
  const k = s > 0 ? 0 : 1.27;
  crest(v, { u: 9.06 + k, y: 1.615, r: 0.195 }, { text: "45PBK", u: 8.54 + k }, { text: "10502", u: 9.07 + k }, 1.2);
  if (s > 0) dataTable(v, 17.65, 1.76); else m.scope("hem marks", () => hemText(v, "ES", 1.25, 1.1));
  m.scope("lifting mark", () => patch(S, s, "plateWhite", at(15.47) - 0.025, at(15.47) + 0.025, 1.13, 1.22, 0.004));
  gutter(v, s > 0 ? [0.03, 18.2] : [1.16, BODY - 0.03]);
}

/** The guard's bay: cut into the side, its door set back over a tread, grab rails and a hanging step. */
function guardBay(v: View, u: Span): void {
  const { S, s } = v, m = S.m, back = 1.02, [y0, y1] = BAY_Y, a = Math.min(S.X(u[0]), S.X(u[1])), b = Math.max(S.X(u[0]), S.X(u[1]));
  const z = (d: number): number => s * d, B = (mat: string, xa: number, xb: number, ya: number, yb: number, za: number, zb: number): void => blockX(m, mat, xa, xb, ya, yb, Math.min(z(za), z(zb)), Math.max(z(za), z(zb)));
  m.scope("guard's bay", () => {
    for (const [xa, xb] of [[a - 0.03, a + 0.006], [b - 0.006, b + 0.03]] as const) for (const [ya, yb, mat] of [[y0 - 0.1, WHITE[0], "orange"], [WHITE[0], WHITE[1], "white"], [WHITE[1], y1 + 0.02, "orange"]] as const) B(mat, xa, xb, ya, yb, back - 0.03, 1.4655);
    B("bayDark", a - 0.027, b + 0.027, y1 - 0.004, y1 + 0.03, back - 0.027, 1.448);
    // the door at the back
    for (const [ya, yb, mat] of [[y0 - 0.1, WHITE[0], "orange"], [WHITE[0], WHITE[1], "white"], [WHITE[1], y1 + 0.02, "orange"]] as const) B(mat, a, b, ya, yb, back - 0.03, back);
    const mid = (a + b) / 2, along = Math.sign(S.X(1) - S.X(0));
    B("gasket", mid - 0.29, mid + 0.25, 2.18, 3.0, back, back + 0.008); B("glass", mid - 0.25, mid + 0.21, 2.22, 2.96, back + 0.008, back + 0.013);
    for (const d of [-0.36, 0.33]) B("orangeDeep", mid + d - 0.006, mid + d + 0.006, y0 + 0.05, 3.12, back, back + 0.006);
    B("orangeDeep", mid - 0.354, mid + 0.324, 3.108, 3.12, back, back + 0.006);
    B("plateWhite", mid + along * 0.05 - 0.07, mid + along * 0.05 + 0.07, 2.09, 2.14, back, back + 0.006); B("brightSteel", mid + along * 0.2 - 0.05, mid + along * 0.2 + 0.05, 2.06, 2.085, back, back + 0.06);
    // the tread, a step lower at the skin
    B("treadPlate", a + 0.006, b - 0.006, y0 + 0.004, y0 + 0.03, back, 1.3); B("bayDark", a + 0.006, b - 0.006, 1.03, y0 + 0.004, 1.27, 1.3);
    B("treadPlate", a, b, 0.985, 1.03, 1.12, 1.5);
  });
  m.scope("grab rails", () => { for (const d of [a - 0.035, b - 0.01]) { m.rod("brightSteel", [d, 1.26, z(1.5)], [d, 2.5, z(1.5)], 0.014, 6); for (const y of [1.28, 2.48]) m.rod("brightSteel", [d, y, z(1.5)], [d, y, z(1.45)], 0.011, 5); } });
  m.scope("corner", () => { const e = s > 0 ? [19.27, BODY - 0.004] as const : [0.004, BODY - 19.27] as const; B("orange", Math.min(S.X(e[0]), S.X(e[1])), Math.max(S.X(e[0]), S.X(e[1])), 0.97, 1.055, 1.36, 1.4545); });
  stepLadder(m, s, [u[0] + 0.12, u[1] - 0.12], 0.985, [0.8, 0.53]);
}
