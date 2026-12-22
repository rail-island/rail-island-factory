// The five city cabs and the two truck cabs (docs/models/cabs.md).

import { scheme } from "./colours.ts";
import type { CabDesign } from "./contract.ts";
import {
  circle, dial, frame, grain, grille, hood, horn, lamps, layouts, lever, leverBase, line, middle, middleFrame, mover, pane, path, plainGauge, plate,
  pushButtons, radio, rect, rounded, steeringWheel, surface, switches,
} from "./kit.ts";

const metro: CabDesign = {
  id: "metro", kind: "driver", title: "Metro",
  schemes: [
    scheme("grey", "Grey", { wall: "#aab2b4", desk: "#3f4a50", accent: "#d2432f", dials: "black", buttons: "dark", screen: "green" }),
    scheme("green", "Green hammer finish", { wall: "#8fa898", desk: "#3d584b", accent: "#d2553f", dials: "black", buttons: "dark", screen: "amber" }),
    scheme("blue", "Blue", { wall: "#9fb3c1", desk: "#2f4f68", accent: "#e0a32e", dials: "glass", buttons: "glass", screen: "blue" }),
    scheme("cream", "Cream", { wall: "#d9d0b6", desk: "#5f5444", accent: "#b23a2a", dials: "white", buttons: "dark", screen: "amber" }),
  ],
  layouts: layouts(
    {
      // the driver's window, the emergency door in the middle, the other window
      frame: frame("desktop", [pane(0.045, 0.385, 0.13, 0.92), pane(0.44, 0.575, 0.13, 0.92), pane(0.63, 0.955, 0.13, 0.92)], {
        radius: 40, wipers: [{ at: 0.3, lean: -1 }, { at: 0.72, lean: 1 }],
        under: (w, h) => rect(w * 0.412, 0, w * 0.191, h, "{wallDark}", 0, 'opacity="0.55"') + rect(w * 0.418, 0, w * 0.179, h, "{wall}") + rect(w * 0.424, h * 0.5, 7, h * 0.16, "{accent}", 3) + rect(w * 0.1, 14, w * 0.18, 20, "{dark}", 5) + rect(w * 0.11, 19, w * 0.1, 10, "{screenAccent}", 3, 'opacity="0.55"'),
      }),
      fittings:
        plate(26, 30, 240, 196) + switches(48, 48, 9) + pushButtons(60, 104, ["#4f9e6a", "#4f9e6a", "#e0b23c", "#c9493b", "#e8e6dc"], 40) + radio(48, 142, 194) + hood(282, 24, 286, 202, 18) + middleFrame(590) + plate(1034, 30, 226, 196) + leverBase(1100, 206, 80) + grille(1160, 160, 86, 50),
      slots: [dial("speed", 372, 124, 72), dial("effort", 504, 86, 42), lamps(478, 170), ...middle(590), lever(1100, 200, 124, "{accent}", -30, 30), horn(1174, 44, 58)],
    },
    { frame: frame("landscape", [pane(0.03, 0.4, 0.08, 0.95), pane(0.445, 0.575, 0.08, 0.95), pane(0.62, 0.97, 0.08, 0.95)], { radius: 32, under: (w, h) => rect(w * 0.422, 0, w * 0.176, h, "{wallDark}", 0, 'opacity="0.4"') }) },
    { frame: frame("portrait", [pane(0.05, 0.62, 0.05, 0.96), pane(0.7, 0.95, 0.05, 0.96)], { radius: 34, under: (w, h) => rect(w * 0.66, 0, w * 0.34, h, "{wallDark}", 0, 'opacity="0.35"') }) },
  ),
};

const tramClassic: CabDesign = {
  id: "tram-classic", kind: "driver", title: "Classic tram",
  schemes: [
    scheme("cream", "Cream and red", { wall: "#e8dcbc", desk: "#a23a2e", accent: "#3a4145", dials: "black", buttons: "cream", screen: "paper" }),
    scheme("wood", "Varnished wood", { wall: "#b98346", desk: "#5e3b20", accent: "#a8852f", dials: "brass", buttons: "cream", screen: "paper", horn: "#d3a551" }),
    scheme("green", "Green", { wall: "#d3dcc5", desk: "#3e6b4f", accent: "#c9493b", dials: "black", buttons: "cream", screen: "green" }),
    scheme("blue", "Blue", { wall: "#d5dee0", desk: "#38668a", accent: "#e0a32e", dials: "white", buttons: "dark", screen: "blue" }),
    scheme("grey", "Grey", { wall: "#cfd2cf", desk: "#50595d", accent: "#c9493b", dials: "black", buttons: "dark", screen: "green" }),
  ],
  layouts: layouts(
    {
      frame: frame("desktop", [pane(0.03, 0.225, 0.12, 0.93), pane(0.255, 0.745, 0.09, 0.93), pane(0.775, 0.97, 0.12, 0.93)], {
        radius: 30, wipers: [{ at: 0.5, lean: 1 }],
        under: (w, h) => rect(0, 0, w, h * 0.055, "{wallDark}", 0, 'opacity="0.4"') + line(`M0 ${h * 0.062}H${w}`, "{metal}", 6),
        over: (w, h) => circle(w * 0.24, h * 0.42, 9, "{metal}") + rect(w * 0.237, h * 0.42, 7, h * 0.36, "{metal}", 3) + rect(w * 0.757, h * 0.42, 7, h * 0.36, "{metal}", 3),
      }),
      fittings:
        // the controller drum with its crank
        path(rounded([[54, 34], [238, 34], [248, 236], [44, 236]], 30), "{dark}") + circle(146, 98, 76, "{rim}") + circle(146, 98, 64, "{metal}") + circle(146, 98, 52, "{dark}") + rect(96, 196, 100, 12, "{metal}", 5) +
        hood(276, 24, 292, 202, 70) + middleFrame(590) + plate(1034, 30, 226, 196) + circle(1112, 118, 60, "{deskDark}") + pushButtons(1062, 206, ["#4f9e6a", "#e0b23c", "#c9493b"], 34),
      slots: [
        mover("effort", 146, 98, -70, 60, rect(-10, -12, 20, 88, "{metal}", 9) + circle(0, 72, 17, "{accent}") + circle(0, 0, 20, "{rim}")), dial("speed", 370, 126, 72), dial("effort", 504, 90, 40), lamps(478, 172), ...middle(590),
        mover("effort", 1112, 118, 60, -60, circle(0, 0, 50, "none", 'stroke="{metal}" stroke-width="10"') + rect(-48, -5, 96, 10, "{metal}", 4) + circle(48, 0, 12, "{accent}") + circle(0, 0, 14, "{dark}")), horn(1186, 44, 56),
      ],
    },
    { frame: frame("landscape", [pane(0.025, 0.21, 0.09, 0.95), pane(0.235, 0.765, 0.07, 0.95), pane(0.79, 0.975, 0.09, 0.95)], { radius: 26 }) },
    { frame: frame("portrait", [pane(0.05, 0.95, 0.06, 0.96)], { radius: 34, under: (w) => line(`M0 14H${w}`, "{metal}", 5) }) },
  ),
};

const tramModern: CabDesign = {
  id: "tram-modern", kind: "driver", title: "Modern tram",
  schemes: [
    scheme("grey", "Grey and red", { wall: "#d9dddd", desk: "#4b565b", accent: "#d2432f", dials: "glass", buttons: "glass", screen: "blue", horn: "#d2432f" }),
    scheme("green", "Grey and green", { wall: "#dbe1db", desk: "#43645a", accent: "#7fc241", dials: "glass", buttons: "glass", screen: "green", horn: "#e0b23c" }),
    scheme("blue", "Grey and blue", { wall: "#d6dde2", desk: "#3b5f7c", accent: "#f0c23a", dials: "glass", buttons: "glass", screen: "blue", horn: "#f0c23a" }),
    scheme("dark", "Dark", { wall: "#707a7e", desk: "#2b3337", accent: "#e8622c", dials: "glass", buttons: "glass", screen: "amber", horn: "#e8622c" }),
  ],
  layouts: layouts(
    {
      // hardly any frame: one sheet of glass from the roof to the desk
      frame: frame("desktop", [pane(0.028, 0.972, 0.045, 1.08, 0.05)], { radius: 90, blind: 0.05, wipers: [{ at: 0.5, lean: 1.4 }] }),
      surface: surface("desktop", { lip: 6 }),
      fittings:
        path("M0 236Q40 96 230 60Q640 -4 1050 60Q1240 96 1280 236Z", "{deskLight}", 'opacity="0.6"') + path(rounded([[250, 14], [1050, 14], [1080, 236], [220, 236]], 40), "{dark}") + leverBase(150, 206, 72) + rect(1104, 86, 140, 96, "{dark}", 12) + rect(1112, 94, 124, 60, "{screen}", 6) + rect(1120, 104, 70, 7, "{screenAccent}", 3) + rect(1120, 120, 96, 7, "{screenMute}", 3) + rect(1120, 136, 50, 7, "{screenMute}", 3) + middleFrame(610),
      slots: [lever(150, 200, 104, "{accent}", -28, 28), dial("speed", 352, 126, 82, "arc"), dial("effort", 500, 100, 44, "arc"), lamps(474, 180), ...middle(610), horn(1148, 188, 44)],
    },
    { frame: frame("landscape", [pane(0.02, 0.98, 0.045, 1.08, 0.035)], { radius: 60 }), options: { look: "arc" } },
    { frame: frame("portrait", [pane(0.03, 0.97, 0.035, 1.05, 0.06)], { radius: 80 }), options: { look: "arc" } },
  ),
};

const mirror = (x: number, y: number, side: -1 | 1): string =>
  line(`M${x + side * 60} ${y - 30}Q${x + side * 26} ${y - 40} ${x} ${y}`, "{dark}", 8) + rect(x - 24, y, 48, 104, "{dark}", 12) + rect(x - 18, y + 7, 36, 90, "#a9c4cf", 8) + path(`M${x - 18} ${y + 62}L${x + 18} ${y + 50}V${y + 90}Q${x + 18} ${y + 97} ${x + 10} ${y + 97}H${x - 10}Q${x - 18} ${y + 97} ${x - 18} ${y + 90}Z`, "#6f8a78");

const busClassic: CabDesign = {
  id: "bus-classic", kind: "driver", title: "Classic bus",
  schemes: [
    scheme("grey", "Grey", { wall: "#c9cbc4", desk: "#3c4245", accent: "#c9493b", dials: "black", buttons: "dark", screen: "amber" }),
    scheme("cream", "Cream and red", { wall: "#e6d9b9", desk: "#9b3b2f", accent: "#e0b23c", dials: "white", buttons: "cream", screen: "paper" }),
    scheme("green", "Green", { wall: "#cbd6c0", desk: "#3f6650", accent: "#e0b23c", dials: "white", buttons: "cream", screen: "green" }),
    scheme("blue", "Blue", { wall: "#cbd8de", desk: "#2f5a7a", accent: "#e8e6dc", dials: "black", buttons: "dark", screen: "blue" }),
    scheme("wood", "Wood", { wall: "#c9a36b", desk: "#5e3b20", accent: "#a63a2c", dials: "brass", buttons: "cream", screen: "paper" }),
  ],
  layouts: layouts(
    {
      frame: frame("desktop", [pane(0.035, 0.69, 0.1, 0.95, 0.03), pane(0.71, 0.965, 0.1, 0.95, 0.03)], {
        radius: 40, wipers: [{ at: 0.3, lean: 1 }, { at: 0.86, lean: -1 }],
        under: (w) => rect(w * 0.42, 8, w * 0.16, 30, "{dark}", 8) + rect(w * 0.426, 12, w * 0.148, 22, "#a9c4cf", 6), over: (w, h) => mirror(w * 0.075, h * 0.3, -1),
      }),
      fittings: hood(322, 14, 260, 212, 60) + middleFrame(604) + plate(1044, 26, 216, 200) + switches(1062, 44, 8) + grille(1064, 160, 100, 48) + plainGauge(1100, 114, 24, -30) + plainGauge(1164, 114, 24, 40),
      slots: [dial("speed", 410, 124, 70), dial("effort", 530, 96, 36), lamps(506, 172), ...middle(604), steeringWheel(150, 206, 164, 15, 3), horn(1190, 158, 54)],
    },
    { frame: frame("landscape", [pane(0.025, 0.69, 0.07, 0.96, 0.02), pane(0.71, 0.975, 0.07, 0.96, 0.02)], { radius: 34 }) },
    { frame: frame("portrait", [pane(0.04, 0.96, 0.07, 0.97, 0.04)], { radius: 44, under: (w) => rect(w * 0.3, 6, w * 0.4, 24, "{dark}", 7) + rect(w * 0.315, 9, w * 0.37, 18, "#a9c4cf", 5) }) },
  ),
};

const busModern: CabDesign = {
  id: "bus-modern", kind: "driver", title: "Modern bus",
  schemes: [
    scheme("grey", "Dark grey", { wall: "#aeb5b7", desk: "#343c40", accent: "#f0a030", dials: "glass", buttons: "glass", screen: "amber", horn: "#e0b23c" }),
    scheme("blue", "Blue grey", { wall: "#b7c3ca", desk: "#36505f", accent: "#4fb3e8", dials: "glass", buttons: "glass", screen: "blue", horn: "#e0b23c" }),
    scheme("sand", "Sand", { wall: "#d2cab8", desk: "#5c5648", accent: "#d2432f", dials: "glass", buttons: "glass", screen: "amber", horn: "#d2432f" }),
    scheme("green", "Green grey", { wall: "#b9c6bb", desk: "#38503f", accent: "#7fc241", dials: "glass", buttons: "glass", screen: "green", horn: "#e0b23c" }),
  ],
  layouts: layouts(
    {
      frame: frame("desktop", [pane(0.03, 0.97, 0.07, 1.06, 0.035)], { radius: 70, blind: 0.09, wipers: [{ at: 0.28, lean: 1.2 }, { at: 0.74, lean: 1.2 }], over: (w, h) => mirror(w * 0.085, h * 0.22, -1) + mirror(w * 0.915, h * 0.22, 1) }),
      fittings:
        path("M250 236Q262 30 330 14H560Q590 18 596 60V236Z", "{dark}") + middleFrame(618) +
        // the ticket machine
        rect(1070, -34, 172, 150, "{dark}", 14) + rect(1080, -24, 152, 92, "{screen}", 7) + rect(1090, -12, 88, 9, "{screenAccent}", 4) + rect(1090, 8, 126, 8, "{screenMute}", 4) + rect(1090, 26, 104, 8, "{screenMute}", 4) + rect(1090, 44, 60, 8, "{screenMute}", 4) + [0, 1, 2, 3].map((i) => rect(1084 + i * 37, 78, 30, 26, "{rim}", 5)).join("") + rect(1130, 116, 50, 40, "{dark}") + pushButtons(1086, 200, ["#4f9e6a", "#e0b23c"], 34),
      slots: [dial("speed", 402, 120, 70, "arc"), dial("effort", 528, 98, 38, "arc"), lamps(504, 172), ...middle(618), steeringWheel(150, 208, 160, 22, 3), horn(1178, 168, 54)],
    },
    { frame: frame("landscape", [pane(0.02, 0.98, 0.06, 1.06, 0.025)], { radius: 52, blind: 0.05 }), options: { look: "arc" } },
    { frame: frame("portrait", [pane(0.035, 0.965, 0.045, 1.04, 0.045)], { radius: 60, blind: 0.045 }), options: { look: "arc" } },
  ),
};

const truckEuro: CabDesign = {
  id: "truck-euro", kind: "driver", title: "European truck",
  schemes: [
    scheme("grey", "Grey", { wall: "#b9bdbb", desk: "#3a4043", accent: "#d2432f", dials: "black", buttons: "dark", screen: "amber" }),
    scheme("beige", "Beige and wood", { wall: "#d6c9ae", desk: "#6b4f35", accent: "#c98a2e", dials: "white", buttons: "dark", screen: "amber" }),
    scheme("blue", "Blue", { wall: "#b5c2cb", desk: "#2e4a5e", accent: "#e0a32e", dials: "black", buttons: "glass", screen: "blue" }),
    scheme("olive", "Olive", { wall: "#a3a585", desk: "#474a35", accent: "#c9493b", dials: "black", buttons: "dark", screen: "green" }),
  ],
  layouts: layouts(
    {
      frame: frame("desktop", [pane(0.05, 0.95, 0.15, 0.97, 0.025)], {
        radius: 46, wipers: [{ at: 0.24, lean: 1 }, { at: 0.5, lean: 1 }, { at: 0.76, lean: 1 }],
        // the roof shelf with its lockers, and a pennant
        under: (w, h) => rect(0, 0, w, h * 0.1, "{wallDark}", 0, 'opacity="0.5"') + [0.12, 0.38, 0.64].map((x) => rect(w * x, 8, w * 0.22, h * 0.07, "{wall}", 8) + rect(w * (x + 0.09), h * 0.06, w * 0.04, 6, "{metal}", 3)).join(""),
        over: (w, h) => line(`M${w * 0.5} ${h * 0.15}V${h * 0.19}`, "{dark}", 2) + path(`M${w * 0.5 - 20} ${h * 0.19}H${w * 0.5 + 20}L${w * 0.5} ${h * 0.31}Z`, "{accent}"),
      }),
      fittings: hood(312, 12, 276, 214, 46) + middleFrame(606) + plate(1046, 26, 214, 200) + grille(1064, 42, 80, 40) + grille(1160, 42, 80, 40) + radio(1064, 96, 176) + pushButtons(1078, 170, ["#c9493b", "#e0b23c", "#e8e6dc"], 32),
      slots: [dial("speed", 400, 120, 70), dial("effort", 530, 92, 40), lamps(506, 172), ...middle(606), steeringWheel(148, 208, 162, 21, 4), horn(1186, 162, 54)],
    },
    { frame: frame("landscape", [pane(0.03, 0.97, 0.1, 0.97, 0.018)], { radius: 40, under: (w) => rect(0, 0, w, 14, "{wallDark}", 0, 'opacity="0.5"') }) },
    { frame: frame("portrait", [pane(0.045, 0.955, 0.075, 0.97, 0.03)], { radius: 44, under: (w) => rect(0, 0, w, 26, "{wallDark}", 0, 'opacity="0.5"') }) },
  ),
};

const truckUs: CabDesign = {
  id: "truck-us", kind: "driver", title: "American truck",
  schemes: [
    scheme("burgundy", "Burgundy and chrome", { wall: "#7a3b3b", desk: "#6a4327", accent: "#d9a13a", dials: "white", buttons: "dark", screen: "amber" }),
    scheme("tan", "Tan and walnut", { wall: "#c4a880", desk: "#5e3b20", accent: "#c4392c", dials: "white", buttons: "dark", screen: "amber" }),
    scheme("grey", "Grey", { wall: "#a5adb0", desk: "#40494e", accent: "#4fb3e8", dials: "white", buttons: "dark", screen: "blue" }),
    scheme("blue", "Royal blue", { wall: "#41608a", desk: "#2a3a52", accent: "#e8e6dc", dials: "white", buttons: "dark", screen: "blue" }),
  ],
  layouts: layouts(
    {
      frame: frame("desktop", [pane(0.05, 0.688, 0.16, 0.88, 0.02), pane(0.712, 0.95, 0.16, 0.88, 0.02)], {
        radius: 30, wipers: [{ at: 0.42, lean: -1 }, { at: 0.78, lean: 1 }],
        // buttoned upholstery round the screen, chrome beads
        under: (w, h) => Array.from({ length: 20 }, (_, i) => line(`M${(i + 0.5) * (w / 20)} 0V${h * 0.13}`, "{wallDark}", 3, 'opacity="0.5"') + circle((i + 0.5) * (w / 20), h * 0.07, 4, "{metal}")).join("") + line(`M0 ${h * 0.94}H${w}`, "{metal}", 7),
        over: (w, h) => line(`M${w * 0.7} 0V${h * 0.24}`, "{metal}", 4) + rect(w * 0.7 - 12, h * 0.24, 24, 9, "{metal}", 4),
      }),
      surface: surface("desktop", { extra: (w, h) => grain(0, 22, w, h - 50) }),
      fittings:
        rect(306, 20, 282, 206, "{metal}", 18) + rect(312, 26, 270, 194, "{deskDark}", 14) + middleFrame(606) + rect(1046, 26, 214, 200, "{metal}", 16) + rect(1051, 31, 204, 190, "{deskDark}", 12) + [0, 1, 2].map((i) => plainGauge(1086 + i * 66, 72, 24, -50 + i * 45)).join("") + [0, 1, 2].map((i) => plainGauge(1086 + i * 66, 136, 24, 30 - i * 40)).join("") + rect(1070, 180, 40, 30, "#e0b23c", 5) + rect(1120, 180, 40, 30, "#c9493b", 5),
      slots: [dial("speed", 390, 122, 68), dial("effort", 522, 88, 42), lamps(496, 172), ...middle(606), steeringWheel(144, 206, 160, 15, 2), horn(1186, 168, 50)],
    },
    { frame: frame("landscape", [pane(0.03, 0.688, 0.1, 0.92, 0.014), pane(0.712, 0.97, 0.1, 0.92, 0.014)], { radius: 26, under: (w, h) => line(`M0 ${h * 0.965}H${w}`, "{metal}", 4) }) },
    { frame: frame("portrait", [pane(0.05, 0.95, 0.08, 0.93, 0.03)], { radius: 30, under: (w, h) => Array.from({ length: 9 }, (_, i) => circle((i + 0.5) * (w / 9), h * 0.035, 3, "{metal}")).join("") + line(`M0 ${h * 0.967}H${w}`, "{metal}", 4) }) },
  ),
};

export const CITY_CABS: readonly CabDesign[] = [metro, tramClassic, tramModern, busClassic, busModern];
export const TRUCK_CABS: readonly CabDesign[] = [truckEuro, truckUs];
