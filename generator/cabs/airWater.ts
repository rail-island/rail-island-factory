// The aircraft, ship, cable car and coachman's places (docs/models/cabs.md).

import { scheme } from "./colours.ts";
import type { CabDesign, CabSlot } from "./contract.ts";
import {
  circle, dial, digits, frame, grain, grille, hood, horn, lamps, layouts, lever, leverBase, line, middle, middleFrame, mover, pane, path, plate, poly,
  pushButtons, radio, rect, rounded, screws, surface, switches,
} from "./kit.ts";

const yoke = (x: number, y: number, s = 1): CabSlot =>
  mover("turn", x, y, -24, 24, `<g transform="scale(${s})">${rect(-9, 0, 18, 130, "{metal}", 5)}${path("M-92 -62Q-104 -62 -104 -48V6Q-104 26 -84 26H84Q104 26 104 6V-48Q104 -62 92 -62Q80 -62 80 -48V-8Q80 -2 74 -2H-74Q-80 -2 -80 -8V-48Q-80 -62 -92 -62Z", "{dark}", 'stroke="{metal}" stroke-width="4"')}${rect(-30, -14, 60, 46, "{rim}", 10)}${circle(0, 9, 11, "{metal}")}</g>`);

const planeSmall: CabDesign = {
  id: "plane-small", kind: "driver", title: "Small aeroplane",
  schemes: [
    scheme("cream", "Cream and red", { wall: "#e4dcc8", desk: "#2f3336", accent: "#c9493b", dials: "black", buttons: "dark", screen: "green" }),
    scheme("grey", "Grey", { wall: "#c3c8ca", desk: "#3c4347", accent: "#e0a32e", dials: "black", buttons: "dark", screen: "amber" }),
    scheme("leather", "Tan leather", { wall: "#b98a5a", desk: "#4a3222", accent: "#a63a2c", dials: "brass", buttons: "cream", screen: "paper" }),
    scheme("blue", "Blue", { wall: "#c6d4de", desk: "#2b3c4c", accent: "#e8e6dc", dials: "black", buttons: "dark", screen: "blue" }),
  ],
  layouts: layouts(
    {
      frame: frame("desktop", [[[0.16, 0.1], [0.485, 0.07], [0.485, 0.99], [0.03, 0.99]], [[0.515, 0.07], [0.84, 0.1], [0.97, 0.99], [0.515, 0.99]]], {
        radius: 50, under: (w, h) => rect(w * 0.47, 0, w * 0.06, h * 0.05, "{dark}", 6), over: (w, h) => circle(w * 0.5, h * 0.3, 26, "{dark}") + circle(w * 0.5, h * 0.3, 21, "{face}") + line(`M${w * 0.5 - 13} ${h * 0.3}H${w * 0.5 + 13}`, "{ink}", 3),
      }),
      surface: surface("desktop", { lip: 26 }),
      fittings:
        path(rounded([[24, 36], [1256, 36], [1270, 236], [10, 236]], 30), "{deskDark}") + screws(48, 56, 1184, 160) + middleFrame(606) + radio(1064, 56, 176) + switches(1064, 122, 8) + leverBase(1096, 214, 60) + leverBase(1160, 214, 60),
      slots: [
        dial("speed", 98, 112, 56), { kind: "horizon", x: 168, y: 50, w: 118, h: 104 }, dial("altitude", 354, 104, 50), dial("heading", 480, 104, 50), lamps(458, 190), ...middle(606), yoke(226, 214, 0.68),
        mover("effort", 1096, 210, -20, 20, rect(-4, -52, 8, 54, "{metal}", 3) + circle(0, -54, 12, "#1d2225")), mover("effort", 1160, 210, 16, -16, rect(-4, -52, 8, 54, "{metal}", 3) + circle(0, -54, 12, "{accent}")), horn(1200, 170, 44),
      ],
    },
    { frame: frame("landscape", [[[0.12, 0.07], [0.487, 0.05], [0.487, 0.98], [0.025, 0.98]], [[0.513, 0.05], [0.88, 0.07], [0.975, 0.98], [0.513, 0.98]]], { radius: 40 }), options: { second: "altitude" } },
    { frame: frame("portrait", [[[0.14, 0.06], [0.86, 0.06], [0.965, 0.98], [0.035, 0.98]]], { radius: 60 }), options: { second: "altitude" } },
  ),
};

const airliner: CabDesign = {
  id: "airliner", kind: "driver", title: "Airliner",
  schemes: [
    scheme("grey", "Grey", { wall: "#9aa3a7", desk: "#4d565b", accent: "#e0a32e", dials: "glass", buttons: "glass", screen: "blue" }),
    scheme("tan", "Tan", { wall: "#b7a88c", desk: "#6d604b", accent: "#e8e6dc", dials: "glass", buttons: "glass", screen: "green" }),
    scheme("blue", "Blue grey", { wall: "#8b9ead", desk: "#3a5063", accent: "#e0a32e", dials: "glass", buttons: "glass", screen: "blue" }),
    scheme("turquoise", "Turquoise", { wall: "#7fb0a8", desk: "#3d6f69", accent: "#d2553f", dials: "black", buttons: "dark", screen: "green" }),
  ],
  layouts: layouts(
    {
      frame: frame("desktop", [
        [[0.02, 0.36], [0.115, 0.26], [0.16, 0.9], [0.02, 0.84]], [[0.145, 0.22], [0.485, 0.12], [0.485, 0.96], [0.19, 0.93]], [[0.515, 0.12], [0.855, 0.22], [0.81, 0.93], [0.515, 0.96]], [[0.885, 0.26], [0.98, 0.36], [0.98, 0.84], [0.84, 0.9]],
      ], {
        radius: 30, wipers: [{ at: 0.44, lean: -1 }, { at: 0.56, lean: 1 }],
        under: (w, h) => rect(w * 0.36, 0, w * 0.28, h * 0.09, "{dark}", 10) + switches(w * 0.375, 9, 14, 24) + poly([[0, 0], [w * 0.3, 0], [0, h * 0.28]], "{wallDark}", 'opacity="0.35"') + poly([[w, 0], [w * 0.7, 0], [w, h * 0.28]], "{wallDark}", 'opacity="0.35"'),
      }),
      fittings:
        // the glareshield over the panel, screens under it
        path(rounded([[40, -10], [1240, -10], [1266, 34], [14, 34]], 14), "{dark}") + pushButtons(470, 12, ["{metal}", "{metal}", "{metal}", "{screenAccent}", "{metal}", "{metal}", "{accent}", "{metal}"], 48, 6) +
        rect(30, 44, 552, 182, "{deskDark}", 14) + middleFrame(606, 46) + plate(1046, 44, 214, 182) + leverBase(1092, 212, 56) + leverBase(1146, 212, 56),
      slots: [
        { kind: "horizon", x: 44, y: 58, w: 176, h: 154 }, dial("speed", 306, 134, 70, "arc"), dial("heading", 442, 108, 48, "arc"), digits("altitude", 502, 68, 72, 76), lamps(470, 192, 8, 24), ...middle(606, "screen", 46).map((s): CabSlot => (s.kind === "info" ? { ...s, h: 116 } : s.kind === "cameras" ? { ...s, y: 184 } : s)),
        lever(1092, 206, 104, "{metal}", -20, 26), lever(1146, 206, 104, "{metal}", -20, 26), horn(1194, 162, 50),
      ],
    },
    { frame: frame("landscape", [[[0.02, 0.2], [0.13, 0.12], [0.17, 0.95], [0.02, 0.92]], [[0.155, 0.1], [0.487, 0.06], [0.487, 0.97], [0.195, 0.95]], [[0.513, 0.06], [0.845, 0.1], [0.805, 0.95], [0.513, 0.97]], [[0.87, 0.12], [0.98, 0.2], [0.98, 0.92], [0.83, 0.95]]], { radius: 24 }), options: { look: "arc", second: "altitude" } },
    { frame: frame("portrait", [[[0.04, 0.11], [0.485, 0.06], [0.485, 0.97], [0.08, 0.96]], [[0.515, 0.06], [0.96, 0.11], [0.92, 0.96], [0.515, 0.97]]], { radius: 34 }), options: { look: "arc", second: "altitude" } },
  ),
};

const helicopter: CabDesign = {
  id: "helicopter", kind: "driver", title: "Helicopter",
  schemes: [
    scheme("dark", "Dark grey", { wall: "#4a5257", desk: "#22282b", accent: "#e0a32e", dials: "black", buttons: "dark", screen: "green" }),
    scheme("red", "Rescue red", { wall: "#b23a30", desk: "#2a2e31", accent: "#e8e6dc", dials: "black", buttons: "dark", screen: "amber" }),
    scheme("yellow", "Yellow", { wall: "#dfb23a", desk: "#2c3033", accent: "#c9493b", dials: "black", buttons: "dark", screen: "green" }),
    scheme("turquoise", "Turquoise", { wall: "#7fb0a8", desk: "#365f5a", accent: "#d2553f", dials: "white", buttons: "dark", screen: "green" }),
  ],
  layouts: layouts(
    {
      // the bubble: two big panes, and the chin windows beside the panel
      frame: frame("desktop", [[[0.07, 0.04], [0.487, 0.04], [0.487, 1.1], [0.02, 1.1], [0.015, 0.4]], [[0.513, 0.04], [0.93, 0.04], [0.985, 0.4], [0.98, 1.1], [0.513, 1.1]]], { radius: 110 }),
      surface: surface("desktop", { lip: 4, face: "{deskDark}" }),
      fittings:
        path(rounded([[236, -26], [1044, -26], [1090, 236], [190, 236]], 50), "{dark}") + path(rounded([[250, -14], [1030, -14], [1072, 236], [208, 236]], 42), "{desk}") + rect(536, -4, 6, 220, "{deskDark}") + middleFrame(600, 38) +
        path("M20 236Q10 90 120 40H176Q150 130 160 236Z", "#9dc3cf", 'opacity="0.35"') + path("M1260 236Q1270 90 1160 40H1104Q1130 130 1120 236Z", "#9dc3cf", 'opacity="0.35"') + switches(566, 0, 18, 24),
      slots: [dial("speed", 312, 66, 50), dial("altitude", 312, 178, 46), { kind: "horizon", x: 384, y: 12, w: 134, h: 104 }, dial("heading", 448, 174, 44), ...middle(600, "screen", 38),
        mover("turn", 116, 236, -14, 14, path("M-8 0Q-14 -90 4 -150L22 -146Q8 -86 12 0Z", "{dark}") + rect(-4, -178, 30, 46, "{rim}", 11) + circle(12, -166, 6, "{accent}")), horn(1108, 150, 54)],
    },
    { frame: frame("landscape", [[[0.05, 0.03], [0.488, 0.03], [0.488, 1.1], [0.015, 1.1], [0.012, 0.4]], [[0.512, 0.03], [0.95, 0.03], [0.988, 0.4], [0.985, 1.1], [0.512, 1.1]]], { radius: 80 }), options: { second: "altitude" } },
    { frame: frame("portrait", [[[0.12, 0.03], [0.88, 0.03], [0.975, 0.3], [0.97, 1.05], [0.03, 1.05], [0.025, 0.3]]], { radius: 110 }), options: { second: "altitude" } },
  ),
};

const shipModern: CabDesign = {
  id: "ship-modern", kind: "driver", title: "Modern ship's bridge",
  schemes: [
    scheme("grey", "Light grey", { wall: "#d3d8d9", desk: "#5f6d73", accent: "#d2432f", dials: "glass", buttons: "glass", screen: "blue" }),
    scheme("green", "Sea green", { wall: "#cad8d2", desk: "#41695f", accent: "#e0a32e", dials: "glass", buttons: "glass", screen: "green" }),
    scheme("navy", "Navy", { wall: "#d9dcdc", desk: "#2f4a63", accent: "#e0a32e", dials: "glass", buttons: "glass", screen: "blue" }),
    scheme("wood", "White and teak", { wall: "#e4e1d8", desk: "#8a5f38", accent: "#2f6fa8", dials: "white", buttons: "cream", screen: "blue" }),
  ],
  layouts: layouts(
    {
      // the bridge front: five panes leaning outwards
      frame: frame("desktop", [0, 1, 2, 3, 4].map((i) => { const x = 0.02 + i * 0.194; return [[x - (i - 2) * -0.004, 0.13], [x + 0.18 - (i - 2) * -0.004, 0.13], [x + 0.18, 0.86], [x, 0.86]] as [number, number][]; }), {
        radius: 14, wipers: [{ at: 0.3, lean: 1 }, { at: 0.69, lean: 1 }],
        under: (w, h) => rect(0, 0, w, h * 0.06, "{wallDark}", 0, 'opacity="0.4"') + rect(w * 0.43, h * 0.02, w * 0.14, h * 0.07, "{dark}", 6) + line(`M0 ${h * 0.935}H${w}`, "{metal}", 9),
      }),
      fittings:
        path(rounded([[16, 26], [1264, 26], [1280, 236], [0, 236]], 26), "{deskDark}", 'opacity="0.7"') +
        // the radar
        rect(36, 40, 200, 180, "{dark}", 14) + rect(46, 50, 180, 160, "{screen}", 8) + [68, 46, 24].map((r) => circle(136, 130, r, "none", 'stroke="{screenAccent}" stroke-width="1.6" opacity="0.6"')).join("") + path("M136 130L136 62A68 68 0 0 1 184 82Z", "{screenAccent}", 'opacity="0.3"') + circle(158, 104, 4, "{screenAccent}") + circle(108, 150, 3, "{screenAccent}") +
        hood(256, 34, 320, 190, 20) + middleFrame(606) + plate(1046, 34, 214, 188) + leverBase(1096, 208, 60) + leverBase(1160, 208, 60),
      slots: [dial("speed", 342, 130, 66, "arc"), dial("heading", 484, 116, 56, "arc"), lamps(458, 200, 8, 26), ...middle(606), lever(1096, 202, 96, "{accent}", -30, 34), lever(1160, 202, 96, "{dark}", -30, 34), horn(1196, 48, 52)],
    },
    { frame: frame("landscape", [pane(0.02, 0.2, 0.08, 0.92), pane(0.215, 0.785, 0.08, 0.92), pane(0.8, 0.98, 0.08, 0.92)], { radius: 12, under: (w, h) => line(`M0 ${h * 0.965}H${w}`, "{metal}", 4) }), options: { look: "arc", second: "heading" } },
    { frame: frame("portrait", [pane(0.04, 0.69, 0.05, 0.93), pane(0.72, 0.96, 0.05, 0.93)], { radius: 14, under: (w, h) => line(`M0 ${h * 0.967}H${w}`, "{metal}", 4) }), options: { look: "arc", second: "heading" } },
  ),
};

const shipHistoric: CabDesign = {
  id: "ship-historic", kind: "driver", title: "Historic ship's bridge",
  schemes: [
    scheme("teak", "Teak and brass", { wall: "#b07a45", desk: "#6d4526", accent: "#9c2f20", dials: "brass", buttons: "cream", screen: "paper", horn: "#d3a551" }),
    scheme("white", "White and mahogany", { wall: "#ebe6da", desk: "#7a3f28", accent: "#2f5a7a", dials: "brass", buttons: "cream", screen: "paper", horn: "#d3a551" }),
    scheme("green", "Green and brass", { wall: "#6f8a74", desk: "#4a3222", accent: "#9c2f20", dials: "brass", buttons: "cream", screen: "paper", horn: "#d3a551" }),
  ],
  layouts: layouts(
    {
      frame: frame("desktop", [pane(0.03, 0.2, 0.13, 0.88), pane(0.22, 0.33, 0.13, 0.88), pane(0.35, 0.65, 0.13, 0.88), pane(0.67, 0.78, 0.13, 0.88), pane(0.8, 0.97, 0.13, 0.88)], {
        radius: 10, seal: "#2b2118", under: (w, h) => grain(0, 0, w, h * 0.13, 15) + line(`M0 ${h * 0.95}H${w}`, "{metal}", 8), over: (w, h) => line(`M${w * 0.5} 0V${h * 0.1}`, "{metal}", 4) + path(`M${w * 0.5 - 26} ${h * 0.2}Q${w * 0.5 - 24} ${h * 0.1} ${w * 0.5} ${h * 0.1}T${w * 0.5 + 26} ${h * 0.2}Z`, "{metal}") + circle(w * 0.5, h * 0.212, 6, "{metal}"),
      }),
      surface: surface("desktop", { extra: (w, h) => grain(0, 20, w, h - 44) }),
      fittings:
        middleFrame(606) + plate(296, 30, 280, 196) +
        // the engine telegraph
        rect(1106, 150, 44, 86, "{metal}", 6) + circle(1128, 92, 72, "{metal}") + circle(1128, 92, 60, "{face}") + [-100, -60, -20, 20, 60, 100].map((d) => { const a = (d * Math.PI) / 180; return line(`M${1128 + Math.sin(a) * 26} ${92 - Math.cos(a) * 26}L${1128 + Math.sin(a) * 58} ${92 - Math.cos(a) * 58}`, "{ink}", 2); }).join("") + circle(1128, 92, 22, "{metal}"),
      slots: [
        dial("speed", 368, 122, 62), dial("heading", 500, 106, 50), lamps(474, 194), ...middle(606).map((s): CabSlot => (s.kind === "info" ? { ...s, look: "plate" } : s)),
        mover("turn", 152, 150, -34, 34, Array.from({ length: 8 }, (_, i) => `<g transform="rotate(${i * 45})">${rect(-6, -118, 12, 106, "{accent}", 5)}${rect(-8, -128, 16, 34, "#33200f", 7)}</g>`).join("") + circle(0, 0, 84, "none", 'stroke="#33200f" stroke-width="22"') + circle(0, 0, 84, "none", 'stroke="{metal}" stroke-width="4"') + circle(0, 0, 24, "{metal}")),
        mover("effort", 1128, 92, -100, 100, rect(-5, -84, 10, 84, "{accent}", 4) + circle(0, -84, 10, "{accent}")), horn(1210, 156, 56),
      ],
    },
    { frame: frame("landscape", [pane(0.03, 0.34, 0.09, 0.93), pane(0.355, 0.645, 0.09, 0.93), pane(0.66, 0.97, 0.09, 0.93)], { radius: 8, seal: "#2b2118", under: (w, h) => grain(0, 0, w, h * 0.09, 9) }), surface: surface("landscape", { extra: (w, h) => grain(0, 8, w, h - 14, 14) }), options: { info: "plate", second: "heading" } },
    { frame: frame("portrait", [pane(0.05, 0.69, 0.055, 0.94), pane(0.72, 0.95, 0.055, 0.94)], { radius: 8, seal: "#2b2118", under: (w, h) => grain(0, 0, w, h * 0.055, 10) }), surface: surface("portrait", { extra: (w, h) => grain(0, 8, w, h - 14) }), options: { info: "plate", second: "heading" } },
  ),
};

const cablecar: CabDesign = {
  id: "cablecar", kind: "both", title: "Cable car cabin",
  schemes: [
    scheme("red", "Red", { wall: "#c0392f", desk: "#8e2a23", accent: "#f0c23a", dials: "white", buttons: "dark", screen: "blue" }),
    scheme("silver", "Silver", { wall: "#b7bfc2", desk: "#5d6a70", accent: "#d2432f", dials: "black", buttons: "dark", screen: "blue" }),
    scheme("yellow", "Yellow", { wall: "#e0b23c", desk: "#6b5a2a", accent: "#2f6fa8", dials: "white", buttons: "dark", screen: "amber" }),
    scheme("blue", "Blue", { wall: "#3f76a0", desk: "#28506f", accent: "#f0c23a", dials: "white", buttons: "dark", screen: "blue" }),
    scheme("green", "Green", { wall: "#4f8a63", desk: "#315a41", accent: "#f0c23a", dials: "white", buttons: "dark", screen: "green" }),
  ],
  layouts: layouts(
    {
      frame: frame("desktop", [pane(0.03, 0.22, 0.09, 0.95), pane(0.245, 0.755, 0.06, 0.95), pane(0.78, 0.97, 0.09, 0.95)], {
        radius: 44,
        // the ceiling rail with its hanging straps
        over: (w, h) => line(`M0 ${h * 0.09}H${w}`, "{metal}", 9) + [0.3, 0.42, 0.58, 0.7].map((x) => line(`M${w * x} ${h * 0.09}V${h * 0.19}`, "{dark}", 6) + path(`M${w * x - 17} ${h * 0.265}L${w * x} ${h * 0.19}L${w * x + 17} ${h * 0.265}Z`, "none", 'stroke="{accent}" stroke-width="7" stroke-linejoin="round"')).join(""),
      }),
      fittings: line("M30 26H560M1050 26H1250", "{metal}", 11) + rect(60, 60, 236, 132, "{deskDark}", 14) + rect(70, 70, 216, 112, "{wallLight}", 8, 'opacity="0.35"') + path("M84 168L140 104L172 136L214 88L272 168Z", "{desk}", 'opacity="0.75"') + line("M84 118L272 80", "{dark}", 2) + rect(166, 98, 22, 16, "{accent}", 4) + hood(320, 44, 252, 182) + middleFrame(606) + grille(1070, 70, 170, 74),
      slots: [dial("speed", 416, 136, 66), dial("altitude", 524, 118, 36), ...middle(606), horn(1186, 160, 54)],
    },
    { frame: frame("landscape", [pane(0.025, 0.21, 0.08, 0.95), pane(0.235, 0.765, 0.06, 0.95), pane(0.79, 0.975, 0.08, 0.95)], { radius: 34, over: (w) => line(`M0 16H${w}`, "{metal}", 5) }), options: { second: "altitude" } },
    { frame: frame("portrait", [pane(0.05, 0.95, 0.05, 0.96)], { radius: 46, over: (w, h) => line(`M0 ${h * 0.09}H${w}`, "{metal}", 6) + [0.3, 0.7].map((x) => line(`M${w * x} ${h * 0.09}V${h * 0.14}`, "{dark}", 4) + path(`M${w * x - 11} ${h * 0.18}L${w * x} ${h * 0.14}L${w * x + 11} ${h * 0.18}Z`, "none", 'stroke="{accent}" stroke-width="5" stroke-linejoin="round"')).join("") }), options: { second: "altitude" } },
  ),
};

const lantern = (x: number, y: number, k = 1): string =>
  `<g transform="translate(${x} ${y}) scale(${k})">${rect(-5, 0, 10, 60, "{dark}", 3)}${path("M-26 0L-20 -66H20L26 0Z", "{dark}")}${path("M-18 -7L-14 -58H14L18 -7Z", "#ffd98a")}${circle(0, -30, 9, "#fff4d0")}${path("M-26 -66L0 -92L26 -66Z", "{metal}")}</g>`;

const coachman: CabDesign = {
  id: "coachman", kind: "driver", title: "Coachman's seat",
  schemes: [
    scheme("brown", "Brown leather", { wall: "#6d4526", desk: "#5a3a22", accent: "#a63a2c", dials: "brass", buttons: "cream", screen: "paper", horn: "#d3a551" }),
    scheme("green", "Green coach", { wall: "#3f6048", desk: "#4a3222", accent: "#c98a2e", dials: "brass", buttons: "cream", screen: "paper", horn: "#d3a551" }),
    scheme("maroon", "Maroon coach", { wall: "#6a2f2c", desk: "#43291d", accent: "#c98a2e", dials: "brass", buttons: "cream", screen: "paper", horn: "#d3a551" }),
    scheme("black", "Black coach", { wall: "#33373a", desk: "#3a2a20", accent: "#a63a2c", dials: "brass", buttons: "cream", screen: "paper", horn: "#d3a551" }),
  ],
  layouts: layouts(
    {
      // the open air: nothing above the dashboard but its lamps
      frame: lantern(64, 420) + lantern(1216, 420),
      surface: rect(0, 22, 1280, 214, "{desk}") + rect(0, 14, 1280, 16, "{wall}") + rect(0, 28, 1280, 4, "{deskDark}") + grain(0, 32, 1280, 190),
      fittings:
        path(rounded([[180, 14], [1100, 14], [1130, 236], [150, 236]], 24), "{wall}") + path(rounded([[194, 26], [1086, 26], [1112, 236], [168, 236]], 18), "none", 'stroke="{metal}" stroke-width="3" opacity="0.8"') + middleFrame(560) +
        // the reins, up to the team
        line("M548 -120Q500 0 330 60Q230 110 210 236M592 -120Q560 10 372 66Q262 112 246 236", "#3a2416", 8) + line("M548 -120Q500 0 330 60Q230 110 210 236M592 -120Q560 10 372 66Q262 112 246 236", "#7a4f30", 3) + rect(1136, 40, 10, 196, "{metal}", 4),
      slots: [dial("speed", 420, 126, 72), ...middle(560).map((s): CabSlot => (s.kind === "info" ? { ...s, look: "plate" } : s)), mover("turn", 1190, 236, -8, 8, rect(-5, -200, 10, 200, "#5a3a22", 4) + line("M0 -200Q30 -290 -40 -330", "#3a2416", 4)), horn(1024, 56, 58)],
    },
    { frame: lantern(26, 226, 0.6) + lantern(714, 226, 0.6), surface: rect(0, 0, 740, 112, "{desk}") + rect(0, 0, 740, 7, "{wall}") + grain(0, 8, 740, 100, 14), fittings: line("M330 -60Q320 -20 296 0M356 -60Q350 -20 330 0", "#5a3a22", 5), options: { info: "plate", second: null } },
    { frame: lantern(30, 530, 0.75) + lantern(360, 530, 0.75), surface: rect(0, 0, 390, 226, "{desk}") + rect(0, 0, 390, 8, "{wall}") + grain(0, 10, 390, 210), fittings: line("M180 -90Q172 -30 150 0M206 -90Q202 -30 184 0", "#5a3a22", 6), options: { info: "plate", second: null } },
  ),
};

export const AIR_CABS: readonly CabDesign[] = [planeSmall, airliner, helicopter];
export const WATER_CABS: readonly CabDesign[] = [shipModern, shipHistoric];
export const OTHER_CABS: readonly CabDesign[] = [cablecar, coachman];
