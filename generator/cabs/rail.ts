// The eight railway cabs (docs/models/cabs.md).

import { scheme } from "./colours.ts";
import type { CabDesign } from "./contract.ts";
import {
  circle, dial, frame, grille, handwheel, hood, horn, lamps, layouts, lever, leverBase, line, middle, middleFrame, mover, pane, path, plainGauge, plate, poly,
  pushButtons, radio, rect, rounded, screws, surface, switches, type Pane,
} from "./kit.ts";

/** The pillar stands right of the middle, so the driver looks past it down the track. */
const twin = (gap: number, y0 = 0.1, y1 = 0.92): Pane[] => [pane(0.05, 0.7 - gap / 2, y0, y1, 0.012), pane(0.7 + gap / 2, 0.95, y0, y1, 0.012)];

/** An arched steam cab spectacle. */
const spectacle = (x0: number, x1: number, y0: number, y1: number): Pane => {
  const c = (x0 + x1) / 2;
  const r = (x1 - x0) / 2;
  const arch = Array.from({ length: 13 }, (_, i): [number, number] => {
    const a = Math.PI - (Math.PI * i) / 12;
    return [c + Math.cos(a) * r, y0 + (y1 - y0) * 0.34 * (1 - Math.sin(a))];
  });
  return [...arch, [x1, y1], [x0, y1]];
};
const rivets = (y: number, w: number, step: number, r = 3): string => {
  let out = "";
  for (let x = step / 2; x < w; x += step) out += circle(x, y, r, "{wallLight}", 'opacity="0.8"') + circle(x + 0.8, y + 1, r * 0.6, "{wallDark}", 'opacity="0.6"');
  return out;
};
const pipe = (d: string, width = 9): string => line(d, "{dark}", width + 3) + line(d, "{metal}", width) + line(d, "#ffffff", width * 0.22, 'opacity="0.45"');
const valve = (x: number, y: number, r = 17): string =>
  circle(x, y, r, "none", 'stroke="{accent}" stroke-width="6"') + line(`M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}`, "{accent}", 4) + circle(x, y, 5, "{metal}");

const steam: CabDesign = {
  id: "steam", kind: "driver", title: "Steam locomotive",
  schemes: [
    scheme("black", "Black and brass", { wall: "#3a3f41", desk: "#23272a", accent: "#b8352a", dials: "brass", buttons: "cream", screen: "paper", horn: "#d3a551" }),
    scheme("green", "Green and brass", { wall: "#3f5a45", desk: "#25302a", accent: "#b8352a", dials: "brass", buttons: "cream", screen: "paper", horn: "#d3a551" }),
    scheme("cream", "Cream roof", { wall: "#cfc3a3", desk: "#2b2a28", accent: "#a63a2c", dials: "brass", buttons: "cream", screen: "paper", horn: "#d3a551" }),
    scheme("maroon", "Maroon", { wall: "#6a2f2c", desk: "#2a2424", accent: "#c98a2e", dials: "brass", buttons: "cream", screen: "paper", horn: "#d3a551" }),
    scheme("blue", "Blue", { wall: "#33536b", desk: "#232a30", accent: "#b8352a", dials: "brass", buttons: "cream", screen: "paper", horn: "#d3a551" }),
  ],
  layouts: layouts(
    {
      frame: frame("desktop", [spectacle(0.05, 0.67, 0.08, 0.88), spectacle(0.73, 0.95, 0.08, 0.88)], { under: (w, h) => rivets(18, w, 44) + rivets(h - 14, w, 44), radius: 8 }),
      surface: surface("desktop", { lip: 10, extra: (w) => rivets(26, w, 48) }),
      fittings:
        // the boiler's back rises between the windows
        path(rounded([[352, -58], [520, -92], [688, -58], [730, 236], [310, 236]], 60), "{dark}") + path(rounded([[366, -46], [520, -78], [674, -46], [712, 236], [328, 236]], 54), "{desk}") +
        pipe("M500 236V60Q500 34 526 34H640Q668 34 668 62V236", 8) + pipe("M40 40H300Q322 40 322 70V236") + pipe("M60 72H250Q276 72 276 100V236", 7) +
        valve(120, 40) + valve(210, 72) + plainGauge(96, 156, 46, -35) + plainGauge(214, 164, 34, 60) +
        rect(1052, 28, 26, 124, "{metal}", 8) + rect(1058, 34, 14, 112, "#dff1f2", 5) + rect(1058, 84, 14, 62, "#7fc0d2", 4) + circle(1065, 28, 9, "{accent}") + circle(1065, 152, 9, "{accent}") +
        pipe("M1110 0V120Q1110 150 1140 150H1280", 9) + valve(1190, 150) + middleFrame(590),
      slots: [dial("speed", 416, 122, 74), dial("effort", 520, -14, 40), ...middle(590), mover("effort", 1110, 210, -28, 22, rect(-5, -120, 10, 124, "{accent}", 4) + circle(0, -124, 12, "{metal}")), horn(1180, 176, 54)],
    },
    { frame: frame("landscape", [spectacle(0.04, 0.68, 0.07, 0.94), spectacle(0.72, 0.96, 0.07, 0.94)], { radius: 6 }), options: { info: "plate" } },
    { frame: frame("portrait", [spectacle(0.06, 0.94, 0.05, 0.96)], { radius: 8, under: (w) => rivets(12, w, 30, 2.4) }), options: { info: "plate" } },
  ),
};

const electricClassic: CabDesign = {
  id: "electric-classic", kind: "driver", title: "Classic electric locomotive",
  schemes: [
    scheme("green", "Green desk", { wall: "#d5d8c9", desk: "#4f7466", accent: "#c9493b", dials: "black", buttons: "dark", screen: "green" }),
    scheme("grey", "Grey desk", { wall: "#d3d6d6", desk: "#66727a", accent: "#c9493b", dials: "black", buttons: "dark", screen: "green" }),
    scheme("beige", "Beige", { wall: "#dfd4ba", desk: "#8a7350", accent: "#a83a2c", dials: "white", buttons: "cream", screen: "amber" }),
    scheme("blue", "Blue desk", { wall: "#cfdadd", desk: "#3f6684", accent: "#d2553f", dials: "black", buttons: "dark", screen: "blue" }),
    scheme("wood", "Dark wood", { wall: "#b7a27b", desk: "#5d4030", accent: "#9c3426", dials: "brass", buttons: "cream", screen: "paper" }),
  ],
  layouts: layouts(
    {
      frame: frame("desktop", twin(0.04), {
        blind: 0.07, wipers: [{ at: 0.6, lean: -1 }, { at: 0.9, lean: -1 }],
        under: (w) => rect(0, 0, w, 26, "{wallDark}", 0, 'opacity="0.45"') + rect(w * 0.7 - 14, 36, 28, 20, "{metal}", 4),
      }),
      fittings:
        plate(24, 30, 236, 196) + screws(38, 46, 208, 162) + circle(142, 128, 86, "{deskDark}") + plate(1034, 30, 226, 196) + leverBase(1090, 200) + leverBase(1170, 200) +
        hood(272, 20, 296, 206) + middleFrame(590),
      slots: [handwheel(142, 128, 66), dial("speed", 362, 122, 74), dial("effort", 500, 84, 44), lamps(474, 164), ...middle(590), lever(1090, 196, 118, "{accent}"), lever(1170, 196, 96, "{dark}", 12, -12), horn(1200, 38, 52)],
    },
    { frame: frame("landscape", twin(0.03, 0.08, 0.95), { blind: 0.05 }) },
    { frame: frame("portrait", [pane(0.05, 0.95, 0.05, 0.96, 0.02)], { blind: 0.04 }) },
  ),
};

const dieselClassic: CabDesign = {
  id: "diesel-classic", kind: "driver", title: "Classic diesel locomotive",
  schemes: [
    scheme("ochre", "Ochre", { wall: "#cdb98a", desk: "#6d5a3c", accent: "#b23a2a", dials: "black", buttons: "dark", screen: "amber" }),
    scheme("green", "Sea green", { wall: "#b9ccb9", desk: "#496b5c", accent: "#c9493b", dials: "black", buttons: "dark", screen: "green" }),
    scheme("grey", "Grey", { wall: "#c5caca", desk: "#4d575c", accent: "#d06a2c", dials: "white", buttons: "dark", screen: "amber" }),
    scheme("red", "Red-brown", { wall: "#d6c6b2", desk: "#6f3a30", accent: "#d9a13a", dials: "black", buttons: "cream", screen: "amber" }),
  ],
  layouts: layouts(
    {
      frame: frame("desktop", [pane(0.045, 0.335, 0.12, 0.9, 0.006), pane(0.36, 0.64, 0.12, 0.9), pane(0.665, 0.955, 0.12, 0.9, 0.006)], {
        radius: 34, wipers: [{ at: 0.27, lean: -1 }, { at: 0.73, lean: 1 }], under: (w) => rivets(20, w, 52),
      }),
      fittings:
        plate(22, 26, 250, 200) + plainGauge(74, 82, 34, -50) + plainGauge(160, 82, 34, 20) + plainGauge(232, 82, 24, 70) + switches(44, 146, 9) + pushButtons(56, 200, ["#c9493b", "#e0b23c", "#4f9e6a", "#e8e6dc", "#c9493b"], 36) +
        rect(288, 22, 282, 204, "{deskDark}", 16) + rect(294, 26, 270, 194, "{dark}", 13, 'opacity="0.55"') + middleFrame(590) + plate(1034, 26, 226, 200) + leverBase(1096, 206, 80) + grille(1150, 166, 96, 44),
      slots: [dial("speed", 374, 124, 72), dial("effort", 510, 84, 42), lamps(484, 170), ...middle(590), lever(1096, 200, 142, "{accent}", -34, 26), horn(1168, 44, 62)],
    },
    { frame: frame("landscape", [pane(0.03, 0.34, 0.09, 0.95), pane(0.355, 0.645, 0.09, 0.95), pane(0.66, 0.97, 0.09, 0.95)], { radius: 30 }) },
    { frame: frame("portrait", [pane(0.05, 0.69, 0.06, 0.96), pane(0.73, 0.95, 0.06, 0.96)], { radius: 34 }) },
  ),
};

const dieselUs: CabDesign = {
  id: "diesel-us", kind: "driver", title: "American diesel locomotive",
  schemes: [
    scheme("mint", "Seafoam", { wall: "#a9c2b4", desk: "#5c7a6d", accent: "#c4392c", dials: "white", buttons: "dark", screen: "amber" }),
    scheme("tan", "Desert tan", { wall: "#cbb893", desk: "#7b6748", accent: "#c4392c", dials: "white", buttons: "dark", screen: "amber" }),
    scheme("grey", "Light grey", { wall: "#c9cdcd", desk: "#5a6468", accent: "#d06a2c", dials: "black", buttons: "dark", screen: "green" }),
    scheme("blue", "Slate blue", { wall: "#a9b8c2", desk: "#435a69", accent: "#d9a13a", dials: "white", buttons: "dark", screen: "blue" }),
  ],
  layouts: layouts(
    {
      frame: frame("desktop", [pane(0.04, 0.17, 0.16, 0.8), pane(0.2, 0.625, 0.12, 0.82), pane(0.655, 0.8, 0.12, 0.82), pane(0.83, 0.96, 0.16, 0.8)], {
        radius: 18, wipers: [{ at: 0.5, lean: -0.8 }, { at: 0.72, lean: 0.8 }], blind: 0.05,
        under: (w, h) => rect(w * 0.185, h * 0.85, w * 0.63, h * 0.15, "{wallDark}", 0, 'opacity="0.35"') + rivets(16, w, 40) + rect(w * 0.66, h * 0.885, w * 0.12, h * 0.085, "{wallDark}", 6) + rect(w * 0.67, h * 0.9, w * 0.1, h * 0.05, "{wallLight}", 4, 'opacity="0.5"'),
      }),
      fittings:
        // the control stand, a tall box at the driver's left
        path(rounded([[30, -70], [250, -70], [272, 236], [12, 236]], 16), "{dark}") + path(rounded([[40, -60], [240, -60], [260, 236], [24, 236]], 12), "{desk}") +
        rect(56, 60, 168, 16, "#0c0f11", 4) + rect(56, 118, 168, 16, "#0c0f11", 4) + rect(56, 176, 168, 16, "#0c0f11", 4) + plainGauge(92, -14, 32, -30) + plainGauge(184, -14, 32, 45) +
        hood(286, 24, 284, 202) + middleFrame(590) + plate(1034, 26, 226, 200) + radio(1062, 48, 170) + pushButtons(1078, 126, ["#c9493b", "#e0b23c", "#4f9e6a", "#e8e6dc"], 38),
      slots: [
        mover("effort", 140, 128, -24, 24, rect(-6, -100, 12, 104, "{metal}", 4) + rect(-20, -112, 40, 20, "{accent}", 8)), mover("speed", 90, 186, -12, 12, rect(-5, -64, 10, 66, "{metal}", 4) + circle(0, -66, 12, "{dark}")), mover("effort", 196, 186, 14, -14, rect(-5, -64, 10, 66, "{metal}", 4) + circle(0, -66, 12, "#e0b23c")),
        dial("speed", 374, 124, 72), dial("effort", 508, 84, 42), lamps(482, 170), ...middle(590), horn(1116, 160, 58),
      ],
    },
    { frame: frame("landscape", [pane(0.03, 0.15, 0.1, 0.9), pane(0.175, 0.64, 0.08, 0.92), pane(0.66, 0.825, 0.08, 0.92), pane(0.85, 0.97, 0.1, 0.9)], { radius: 14 }) },
    { frame: frame("portrait", [pane(0.05, 0.69, 0.06, 0.93), pane(0.73, 0.95, 0.06, 0.93)], { radius: 16, blind: 0.035, under: (w) => rivets(12, w, 30, 2.4) }) },
  ),
};

/** A curved modern console: the light wing of the desk under a dark instrument band. */
const console = (x0: number, x1: number): string =>
  path(`M${x0} 236Q${x0 + 20} 22 ${x0 + 120} 14H${x1 - 120}Q${x1 - 20} 22 ${x1} 236Z`, "{dark}") + path(`M${x0 + 16} 236Q${x0 + 36} 34 ${x0 + 126} 26H${x1 - 126}Q${x1 - 36} 34 ${x1 - 16} 236Z`, "{rim}", 'opacity="0.6"');
const sideScreen = (x: number, y: number, w: number, h: number): string =>
  rect(x, y, w, h, "{dark}", 9) + rect(x + 6, y + 6, w - 12, h - 12, "{screen}", 5) + [0, 1, 2, 3].map((i) => rect(x + 16, y + 18 + i * ((h - 34) / 4), (w - 32) * [0.8, 0.55, 0.9, 0.4][i]!, 6, i === 1 ? "{screenAccent}" : "{screenMute}", 3, 'opacity="0.55"')).join("");

const locoModern: CabDesign = {
  id: "loco-modern", kind: "driver", title: "Modern locomotive",
  schemes: [
    scheme("grey", "Light grey", { wall: "#d8dcdd", desk: "#7d8a91", accent: "#d2432f", dials: "glass", buttons: "glass", screen: "blue", horn: "#e0b23c" }),
    scheme("blue", "Blue grey", { wall: "#cdd6dc", desk: "#4b6a80", accent: "#e0a32e", dials: "glass", buttons: "glass", screen: "blue", horn: "#e0b23c" }),
    scheme("anthracite", "Anthracite", { wall: "#8f989c", desk: "#3a4348", accent: "#d2432f", dials: "glass", buttons: "glass", screen: "green", horn: "#e0b23c" }),
    scheme("sand", "Sand", { wall: "#ddd6c6", desk: "#8d8069", accent: "#c2502f", dials: "glass", buttons: "glass", screen: "amber", horn: "#e0b23c" }),
  ],
  layouts: layouts(
    {
      frame: frame("desktop", [pane(0.06, 0.94, 0.1, 0.93, 0.03)], { radius: 44, blind: 0.1, wipers: [{ at: 0.3, lean: 1 }, { at: 0.7, lean: -1 }] }),
      fittings: console(20, 1260) + sideScreen(112, 44, 180, 120) + pushButtons(126, 194, ["#c9493b", "#e0b23c", "#4f9e6a", "#e8e6dc", "#6cc7ff"], 34) + leverBase(1090, 206, 76) + leverBase(1180, 206, 60) + middleFrame(600),
      slots: [dial("speed", 392, 122, 80, "arc"), dial("effort", 532, 90, 44, "arc"), lamps(506, 172), ...middle(600), lever(1090, 200, 112, "{dark}"), lever(1180, 200, 84, "{accent}", 14, -14), horn(1106, 34, 48)],
    },
    { frame: frame("landscape", [pane(0.035, 0.965, 0.07, 0.96, 0.02)], { radius: 34, blind: 0.06 }), options: { look: "arc" } },
    { frame: frame("portrait", [pane(0.05, 0.95, 0.05, 0.97, 0.03)], { radius: 40, blind: 0.045 }), options: { look: "arc" } },
  ),
};

const railcarClassic: CabDesign = {
  id: "railcar-classic", kind: "driver", title: "Classic railcar and unit",
  schemes: [
    scheme("cream", "Cream and red", { wall: "#e2d6b8", desk: "#8c3b30", accent: "#c9493b", dials: "black", buttons: "cream", screen: "amber" }),
    scheme("green", "Pale green", { wall: "#c3d2be", desk: "#557a5f", accent: "#c9493b", dials: "black", buttons: "dark", screen: "green" }),
    scheme("grey", "Grey", { wall: "#cdd2d2", desk: "#59656b", accent: "#d06a2c", dials: "white", buttons: "dark", screen: "green" }),
    scheme("blue", "Sky blue", { wall: "#c8d9e0", desk: "#40708c", accent: "#d2553f", dials: "white", buttons: "dark", screen: "blue" }),
    scheme("wood", "Varnished wood", { wall: "#c79b63", desk: "#6d4526", accent: "#9c3426", dials: "brass", buttons: "cream", screen: "paper" }),
  ],
  layouts: layouts(
    {
      // the end of the car: a window, the gangway door with its own, a window
      frame: frame("desktop", [pane(0.04, 0.4, 0.13, 0.9), pane(0.455, 0.605, 0.13, 0.9), pane(0.66, 0.96, 0.13, 0.9)], {
        radius: 24, wipers: [{ at: 0.3, lean: -1 }],
        under: (w, h) => rect(w * 0.427, h * 0.03, w * 0.206, h, "{wallDark}", 10, 'opacity="0.55"') + rect(w * 0.433, h * 0.045, w * 0.194, h, "{wall}", 8) + circle(w * 0.617, h * 0.955, 8, "{metal}") + rect(w * 0.08, 14, w * 0.2, 18, "{wallDark}", 8, 'opacity="0.4"'),
      }),
      fittings:
        plate(26, 28, 234, 198) + screws(40, 44, 206, 164) + circle(143, 128, 62, "{deskDark}") + circle(143, 128, 50, "{metal}") +
        hood(278, 26, 290, 200, 60) + middleFrame(590) + plate(1034, 28, 226, 198) + plainGauge(1086, 82, 30, -40) + leverBase(1168, 206) + switches(1056, 146, 4),
      slots: [mover("effort", 143, 128, -80, 50, rect(-9, -12, 18, 78, "{dark}", 8) + circle(0, 62, 15, "{accent}") + circle(0, 0, 18, "{rim}")), dial("speed", 370, 126, 72), dial("effort", 502, 90, 40), lamps(476, 172), ...middle(590), lever(1168, 200, 116, "{accent}"), horn(1056, 176, 50)],
    },
    { frame: frame("landscape", [pane(0.03, 0.41, 0.09, 0.95), pane(0.455, 0.6, 0.09, 0.95), pane(0.645, 0.97, 0.09, 0.95)], { radius: 22, under: (w, h) => rect(w * 0.432, 0, w * 0.19, h, "{wallDark}", 0, 'opacity="0.35"') }) },
    { frame: frame("portrait", [pane(0.05, 0.64, 0.06, 0.96), pane(0.71, 0.95, 0.06, 0.96)], { radius: 24, under: (w, h) => rect(w * 0.675, 0, w * 0.325, h, "{wallDark}", 0, 'opacity="0.3"') }) },
  ),
};

const unitModern: CabDesign = {
  id: "unit-modern", kind: "driver", title: "Modern regional unit",
  schemes: [
    scheme("blue", "White and blue", { wall: "#e3e7e8", desk: "#3f7396", accent: "#e0a32e", dials: "glass", buttons: "glass", screen: "blue", horn: "#e0b23c" }),
    scheme("yellow", "White and yellow", { wall: "#e6e5dd", desk: "#5b6467", accent: "#edc02f", dials: "glass", buttons: "glass", screen: "amber", horn: "#edc02f" }),
    scheme("red", "White and red", { wall: "#e5e4e2", desk: "#5d666b", accent: "#cf3a2f", dials: "glass", buttons: "glass", screen: "blue", horn: "#cf3a2f" }),
    scheme("green", "White and green", { wall: "#e1e7e1", desk: "#4c7f68", accent: "#e0a32e", dials: "glass", buttons: "glass", screen: "green", horn: "#e0b23c" }),
  ],
  layouts: layouts(
    {
      frame: frame("desktop", [pane(0.02, 0.105, 0.2, 0.82), pane(0.135, 0.865, 0.07, 0.95, 0.045), pane(0.895, 0.98, 0.2, 0.82)], { radius: 54, blind: 0.06, wipers: [{ at: 0.5, lean: 1.1 }] }),
      fittings:
        path("M0 236Q90 60 250 30H1030Q1190 60 1280 236Z", "{deskLight}", 'opacity="0.5"') + path("M250 30H1030Q1064 34 1074 72L1084 236H196L206 72Q216 34 250 30Z", "{dark}") +
        sideScreen(28, 96, 150, 104) + leverBase(1150, 208, 70) + pushButtons(1206, 150, ["#c9493b", "#e0b23c"], 34) + middleFrame(620),
      slots: [dial("speed", 330, 130, 84, "arc"), dial("effort", 488, 104, 48, "arc"), lamps(462, 188), ...middle(620), lever(1150, 202, 96, "{accent}"), horn(1196, 180, 46)],
    },
    { frame: frame("landscape", [pane(0.03, 0.97, 0.06, 0.96, 0.035)], { radius: 46 }), options: { look: "arc" } },
    { frame: frame("portrait", [pane(0.045, 0.955, 0.045, 0.97, 0.05)], { radius: 56, blind: 0.035 }), options: { look: "arc" } },
  ),
};

const highspeed: CabDesign = {
  id: "highspeed", kind: "driver", title: "High-speed train",
  schemes: [
    scheme("graphite", "Graphite", { wall: "#454d52", desk: "#262d31", accent: "#e8622c", dials: "glass", buttons: "glass", screen: "blue", horn: "#e8622c" }),
    scheme("white", "White", { wall: "#dfe4e6", desk: "#4c585f", accent: "#d2432f", dials: "glass", buttons: "glass", screen: "blue", horn: "#d2432f" }),
    scheme("blue", "Deep blue", { wall: "#3c556b", desk: "#22313e", accent: "#f0c23a", dials: "glass", buttons: "glass", screen: "blue", horn: "#f0c23a" }),
    scheme("silver", "Silver", { wall: "#a8b1b5", desk: "#39444a", accent: "#3fae7b", dials: "glass", buttons: "glass", screen: "green", horn: "#e0b23c" }),
  ],
  layouts: layouts(
    {
      frame: frame("desktop", [[[0.27, 0.1], [0.73, 0.1], [0.95, 0.95], [0.05, 0.95]]], {
        radius: 70, wipers: [{ at: 0.5, lean: 1.2 }],
        under: (w, h) => poly([[0, 0], [w * 0.2, 0], [0, h * 0.8]], "{wallDark}", 'opacity="0.35"') + poly([[w, 0], [w * 0.8, 0], [w, h * 0.8]], "{wallDark}", 'opacity="0.35"') + rect(w * 0.4, 10, w * 0.2, 16, "{wallDark}", 8, 'opacity="0.6"'),
      }),
      fittings:
        path("M60 236Q150 20 420 8H860Q1130 20 1220 236Z", "{dark}") + path("M78 236Q166 34 424 20H856Q1114 34 1202 236Z", "{rim}", 'opacity="0.45"') + line("M96 226Q180 44 426 30H854Q1100 44 1184 226", "{accent}", 3, 'opacity="0.8"') +
        sideScreen(168, 96, 116, 96) + leverBase(1096, 206, 66) + middleFrame(628),
      slots: [dial("speed", 390, 130, 88, "arc"), dial("effort", 548, 108, 44, "arc"), lamps(522, 188), ...middle(628), lever(1096, 200, 84, "{accent}"), horn(1150, 176, 46)],
    },
    { frame: frame("landscape", [[[0.16, 0.07], [0.84, 0.07], [0.97, 0.96], [0.03, 0.96]]], { radius: 60 }), options: { look: "arc" } },
    { frame: frame("portrait", [[[0.2, 0.05], [0.8, 0.05], [0.96, 0.97], [0.04, 0.97]]], { radius: 70 }), options: { look: "arc" } },
  ),
};

export const RAIL_CABS: readonly CabDesign[] = [steam, electricClassic, dieselClassic, dieselUs, locoModern, railcarClassic, unitModern, highspeed];
