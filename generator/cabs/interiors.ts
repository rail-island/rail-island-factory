// The passengers' places (docs/models/cabs.md): the wall round the window and what
// stands under it. The cable car's cabin serves its passengers too (airWater.ts).

import { scheme } from "./colours.ts";
import type { CabDesign, CabSlot } from "./contract.ts";
import { circle, digits, frame, grain, horn, layouts, line, middle, middleFrame, pane, path, plate, rect, rounded, surface, type Pane, type PhoneParts } from "./kit.ts";

/** The slots of every interior's table: the speed, the panel with the cameras, the horn. */
const table = (look: "screen" | "plate"): CabSlot[] => [digits("speed", 268, 58, 150, 104), ...middle(446).map((s): CabSlot => (s.kind === "info" ? { ...s, look } : s)), horn(900, 72, 62)];
const tableFittings = plate(258, 48, 170, 124) + middleFrame(446);

/** A curtain gathered at one side of a window. */
const curtain = (x: number, y: number, w: number, h: number, side: -1 | 1): string => {
  const o = side < 0 ? x : x + w;
  let out = path(`M${o} ${y}H${o - side * w}Q${o - side * w * 0.9} ${y + h * 0.45} ${o - side * w * 0.35} ${y + h * 0.62}Q${o - side * w * 0.55} ${y + h * 0.8} ${o - side * w * 0.6} ${y + h}H${o}Z`, "{accent}");
  for (const k of [0.25, 0.5, 0.75]) out += line(`M${o - side * w * k} ${y + 4}Q${o - side * w * k * 0.9} ${y + h * 0.4} ${o - side * w * k * 0.4} ${y + h * 0.62}`, "{deskDark}", 3, 'opacity="0.45"');
  return `${out}${rect(Math.min(o, o - side * w * 0.42), y + h * 0.6, w * 0.42, 9, "{metal}", 4)}`;
};
const phone = (layout: "landscape" | "portrait", panes: Pane[], o: Parameters<typeof frame>[2], look: "screen" | "plate", face?: string): PhoneParts => ({
  frame: frame(layout, panes, o), ...(face ? { surface: surface(layout, { extra: (w, h) => (face === "wood" ? grain(0, 9, w, h - 14, 14) : "") }) } : {}), options: { bare: true, second: null, info: look },
});

const coachClassic: CabDesign = {
  id: "coach-classic", kind: "passenger", title: "Classic coach",
  schemes: [
    scheme("green", "Green plush", { wall: "#b98a55", desk: "#6d4526", accent: "#4f7a55", dials: "brass", buttons: "cream", screen: "paper", horn: "#d3a551" }),
    scheme("red", "Red plush", { wall: "#c9a36b", desk: "#5e3b20", accent: "#a33a34", dials: "brass", buttons: "cream", screen: "paper", horn: "#d3a551" }),
    scheme("brown", "Brown leatherette", { wall: "#d8cba8", desk: "#6b4a34", accent: "#8a5a34", dials: "black", buttons: "cream", screen: "amber" }),
    scheme("blue", "Blue plush", { wall: "#c4a273", desk: "#5e4028", accent: "#3f658a", dials: "brass", buttons: "cream", screen: "paper", horn: "#d3a551" }),
  ],
  layouts: layouts(
    {
      frame: frame("desktop", [pane(0.12, 0.88, 0.14, 0.9)], {
        radius: 18, seal: "{metal}", under: (w, h) => grain(0, 0, w, h, 19) + rect(w * 0.3, h * 0.03, w * 0.4, 12, "{metal}", 5),
        over: (w, h) => line(`M${w * 0.1} ${h * 0.125}H${w * 0.9}`, "{metal}", 7) + curtain(w * 0.125, h * 0.13, w * 0.11, h * 0.76, -1) + curtain(w * 0.765, h * 0.13, w * 0.11, h * 0.76, 1) + line(`M${w * 0.12} ${h * 0.36}H${w * 0.88}`, "{metal}", 6),
      }),
      surface: surface("desktop", { extra: (w, h) => grain(0, 22, w, h - 50) }),
      // the seat backs at both sides of the folding table
      fittings:
        path(rounded([[-10, -120], [150, -100], [190, 236], [-10, 236]], 46), "{accent}") + path(rounded([[1290, -120], [1130, -100], [1090, 236], [1290, 236]], 46), "{accent}") + path(rounded([[4, -92], [120, -78], [150, 236], [4, 236]], 34), "#ffffff", 'opacity="0.12"') + path(rounded([[1276, -92], [1160, -78], [1130, 236], [1276, 236]], 34), "#ffffff", 'opacity="0.12"') + tableFittings + circle(1016, 96, 26, "{deskDark}") + circle(1016, 90, 24, "{metal}") + circle(1016, 86, 17, "{deskDark}"),
      slots: table("plate"),
    },
    phone("landscape", [pane(0.07, 0.93, 0.1, 0.93)], { radius: 14, seal: "{metal}", under: (w, h) => grain(0, 0, w, h, 13), over: (w, h) => curtain(w * 0.075, h * 0.1, w * 0.08, h * 0.82, -1) + curtain(w * 0.845, h * 0.1, w * 0.08, h * 0.82, 1) }, "plate", "wood"),
    phone("portrait", [pane(0.08, 0.92, 0.07, 0.94)], { radius: 16, seal: "{metal}", under: (w, h) => grain(0, 0, w, h, 16), over: (w, h) => curtain(w * 0.085, h * 0.07, w * 0.15, h * 0.7, -1) + curtain(w * 0.765, h * 0.07, w * 0.15, h * 0.7, 1) + line(`M${w * 0.08} ${h * 0.3}H${w * 0.92}`, "{metal}", 4) }, "plate", "wood"),
  ),
};

const coachModern: CabDesign = {
  id: "coach-modern", kind: "passenger", title: "Modern coach",
  schemes: [
    scheme("blue", "Blue", { wall: "#e2e6e7", desk: "#8c979c", accent: "#33608a", dials: "glass", buttons: "glass", screen: "blue" }),
    scheme("red", "Red", { wall: "#e6e4e0", desk: "#8f8b86", accent: "#b0342c", dials: "glass", buttons: "glass", screen: "blue" }),
    scheme("green", "Green", { wall: "#e3e8e2", desk: "#879389", accent: "#4a8a62", dials: "glass", buttons: "glass", screen: "green" }),
    scheme("anthracite", "Anthracite", { wall: "#d5d9da", desk: "#5d676b", accent: "#3a4348", dials: "glass", buttons: "glass", screen: "amber" }),
  ],
  layouts: layouts(
    {
      frame: frame("desktop", [pane(0.09, 0.91, 0.13, 0.92)], {
        radius: 58, blind: 0.06, under: (w, h) => rect(w * 0.06, h * 0.03, w * 0.88, 12, "{wallLight}", 6) + rect(w * 0.42, h * 0.065, w * 0.16, 8, "#fff6d8", 4),
      }),
      fittings:
        path(rounded([[-10, -140], [120, -120], [176, 236], [-10, 236]], 56), "{accent}") + path(rounded([[1290, -140], [1160, -120], [1104, 236], [1290, 236]], 56), "{accent}") + path(rounded([[0, -136], [116, -118], [124, -62], [0, -62]], 26), "#ffffff", 'opacity="0.5"') + path(rounded([[1280, -136], [1164, -118], [1156, -62], [1280, -62]], 26), "#ffffff", 'opacity="0.5"') +
        tableFittings + rect(990, 74, 40, 62, "{dark}", 8) + circle(1010, 92, 9, "{metal}") + circle(1010, 118, 9, "{metal}"),
      slots: table("screen"),
    },
    phone("landscape", [pane(0.05, 0.95, 0.08, 0.95)], { radius: 44, blind: 0.05 }, "screen"),
    phone("portrait", [pane(0.06, 0.94, 0.055, 0.95)], { radius: 50, blind: 0.04 }, "screen"),
  ),
};

const cityInterior: CabDesign = {
  id: "city-interior", kind: "passenger", title: "City transport",
  schemes: [
    scheme("red", "Red seats", { wall: "#d8dbd6", desk: "#747d80", accent: "#c0392f", dials: "black", buttons: "dark", screen: "amber" }),
    scheme("blue", "Blue seats", { wall: "#dbe0e2", desk: "#6c7980", accent: "#2f6fa8", dials: "glass", buttons: "glass", screen: "blue" }),
    scheme("green", "Green seats", { wall: "#d9dfd6", desk: "#6d7a71", accent: "#4a8a4f", dials: "glass", buttons: "glass", screen: "green" }),
    scheme("wood", "Wooden seats", { wall: "#d9c9a0", desk: "#7a5230", accent: "#b9783a", dials: "brass", buttons: "cream", screen: "paper" }),
  ],
  layouts: layouts(
    {
      frame: frame("desktop", [pane(0.05, 0.63, 0.1, 0.93), pane(0.665, 0.95, 0.1, 0.93)], {
        radius: 34, under: (w, h) => rect(w * 0.12, 10, w * 0.76, h * 0.055, "{accent}", 5, 'opacity="0.85"') + [0.2, 0.32, 0.44, 0.56, 0.68, 0.8].map((x) => circle(w * x, 10 + h * 0.0275, 5, "#ffffff")).join("") + line(`M${w * 0.2} ${10 + h * 0.0275}H${w * 0.8}`, "#ffffff", 2.5),
        over: (w, h) => line(`M${w * 0.648} 0V${h}`, "{metal}", 13) + line(`M0 ${h * 0.12}H${w}`, "{metal}", 8) + rect(w * 0.648 - 18, h * 0.5, 36, 54, "{accent}", 10) + circle(w * 0.648, h * 0.5 + 24, 11, "#ffffff", 'opacity="0.85"'),
      }),
      fittings:
        line("M829 -4V236", "{metal}", 13) + path(rounded([[-10, -60], [170, -50], [200, 236], [-10, 236]], 40), "{accent}") + line("M-6 -72H150Q176 -72 180 -44", "{metal}", 10) + path(rounded([[1290, -60], [1110, -50], [1080, 236], [1290, 236]], 40), "{accent}") + line("M1286 -72H1130Q1104 -72 1100 -44", "{metal}", 10) + tableFittings,
      slots: table("screen"),
    },
    phone("landscape", [pane(0.03, 0.65, 0.09, 0.95), pane(0.685, 0.97, 0.09, 0.95)], { radius: 28, over: (w, h) => line(`M${w * 0.667} 0V${h}`, "{metal}", 8) + line(`M0 ${h * 0.12}H${w}`, "{metal}", 5) }, "screen"),
    phone("portrait", [pane(0.05, 0.95, 0.08, 0.95)], { radius: 34, over: (w, h) => line(`M${w * 0.8} 0V${h}`, "{metal}", 8) + line(`M0 ${h * 0.11}H${w}`, "{metal}", 6) + rect(w * 0.8 - 12, h * 0.55, 24, 38, "{accent}", 7) }, "screen"),
  ),
};

const airCabin: CabDesign = {
  id: "air-cabin", kind: "passenger", title: "Aircraft cabin",
  schemes: [
    scheme("blue", "Blue", { wall: "#e4e6e4", desk: "#c5cac9", accent: "#2f5a8a", dials: "glass", buttons: "glass", screen: "blue" }),
    scheme("red", "Red", { wall: "#e8e4de", desk: "#cbc5bb", accent: "#a8322c", dials: "glass", buttons: "glass", screen: "blue" }),
    scheme("grey", "Grey", { wall: "#dfe2e3", desk: "#b9c0c3", accent: "#59656b", dials: "glass", buttons: "glass", screen: "amber" }),
    scheme("tan", "Tan leather", { wall: "#e9e2d3", desk: "#cdbfa3", accent: "#a9764a", dials: "glass", buttons: "glass", screen: "green" }),
  ],
  layouts: layouts(
    {
      frame: frame("desktop", [pane(0.055, 0.3, 0.1, 0.94), pane(0.3775, 0.6225, 0.1, 0.94), pane(0.7, 0.945, 0.1, 0.94)], {
        radius: 120, under: (w, h) => [0.1775, 0.5, 0.8225].map((x) => rect(w * x - w * 0.145, h * 0.03, w * 0.29, h * 0.95, "{wallLight}", 130, 'opacity="0.55"')).join(""),
        over: (w, h) => rect(w * 0.0625, h * 0.1, w * 0.23, h * 0.13, "{wallLight}", 40) + rect(w * 0.13, h * 0.205, w * 0.095, 8, "{wallDark}", 4, 'opacity="0.6"'),
      }),
      fittings: path(rounded([[-10, -70], [150, -54], [196, 236], [-10, 236]], 56), "{accent}") + path(rounded([[1290, -70], [1130, -54], [1084, 236], [1290, 236]], 56), "{accent}") + tableFittings + circle(1024, 104, 30, "{deskDark}", 'opacity="0.5"') + path("M1006 84H1042L1036 128H1012Z", "#ffffff", 'opacity="0.8"'),
      slots: table("screen"),
    },
    phone("landscape", [pane(0.05, 0.31, 0.08, 0.95), pane(0.37, 0.63, 0.08, 0.95), pane(0.69, 0.95, 0.08, 0.95)], { radius: 100 }, "screen"),
    phone("portrait", [pane(0.09, 0.91, 0.06, 0.95)], { radius: 220, over: (w, h) => rect(w * 0.13, h * 0.0605, w * 0.74, h * 0.055, "{wallLight}", 50) }, "screen"),
  ),
};

const lifebuoy = (x: number, y: number, r: number): string =>
  circle(x, y, r, "none", `stroke="#f4f1e8" stroke-width="${r * 0.42}"`) + [45, 135, 225, 315].map((d) => `<g transform="rotate(${d} ${x} ${y})">${rect(x - r * 0.17, y - r * 1.21, r * 0.34, r * 0.42, "{accent}")}</g>`).join("");

const saloon: CabDesign = {
  id: "saloon", kind: "passenger", title: "Ship saloon",
  schemes: [
    scheme("teak", "Teak and red", { wall: "#e6dcc4", desk: "#8a5a34", accent: "#b0342c", dials: "brass", buttons: "cream", screen: "paper", horn: "#d3a551" }),
    scheme("navy", "White and navy", { wall: "#e9ecec", desk: "#7a5a3c", accent: "#2f4f7a", dials: "brass", buttons: "cream", screen: "paper", horn: "#d3a551" }),
    scheme("sea", "Sea green", { wall: "#d9e4de", desk: "#6d5236", accent: "#3f7a6b", dials: "brass", buttons: "cream", screen: "green", horn: "#d3a551" }),
  ],
  layouts: layouts(
    {
      frame: frame("desktop", [pane(0.05, 0.4, 0.13, 0.88), pane(0.47, 0.95, 0.13, 0.88)], {
        radius: 40, seal: "{metal}", under: (w, h) => line(`M0 ${h * 0.055}H${w}M0 ${h * 0.95}H${w}`, "{desk}", 13), over: (w, h) => lifebuoy(w * 0.435, h * 0.45, 36) + [0.05, 0.4, 0.47, 0.95].map((x) => circle(w * x, h * 0.09, 5, "{metal}")).join(""),
      }),
      surface: surface("desktop", { extra: (w, h) => grain(0, 22, w, h - 50) }),
      fittings: path(rounded([[-10, -30], [180, -20], [210, 236], [-10, 236]], 34), "{accent}") + path(rounded([[1290, -30], [1100, -20], [1070, 236], [1290, 236]], 34), "{accent}") + [40, 100].map((x) => circle(x, 90, 6, "{metal}") + circle(1280 - x, 90, 6, "{metal}")).join("") + tableFittings,
      slots: table("plate"),
    },
    phone("landscape", [pane(0.03, 0.46, 0.1, 0.92), pane(0.54, 0.97, 0.1, 0.92)], { radius: 30, seal: "{metal}", over: (w, h) => lifebuoy(w * 0.5, h * 0.48, 18) }, "plate", "wood"),
    phone("portrait", [pane(0.07, 0.93, 0.07, 0.93)], { radius: 44, seal: "{metal}", under: (w, h) => line(`M0 ${h * 0.03}H${w}M0 ${h * 0.968}H${w}`, "{desk}", 7) }, "plate", "wood"),
  ),
};

const carriage: CabDesign = {
  id: "carriage", kind: "passenger", title: "Open horse-drawn carriage",
  schemes: [
    scheme("burgundy", "Burgundy", { wall: "#6a2f2c", desk: "#5a3a22", accent: "#8e2f2a", dials: "brass", buttons: "cream", screen: "paper", horn: "#d3a551" }),
    scheme("green", "Green", { wall: "#3f6048", desk: "#5a3a22", accent: "#4f7a55", dials: "brass", buttons: "cream", screen: "paper", horn: "#d3a551" }),
    scheme("cream", "Cream", { wall: "#cbb893", desk: "#6d4526", accent: "#a63a2c", dials: "brass", buttons: "cream", screen: "paper", horn: "#d3a551" }),
  ],
  layouts: layouts(
    {
      // a canopy with its fringe on two posts, and the open side
      frame:
        path("M0 0H1280V44Q640 74 0 44Z", "{wall}") + line("M0 46Q640 76 1280 46", "{metal}", 5) + Array.from({ length: 40 }, (_, i) => { const x = 16 + i * 32; const y = 48 + 28 * (1 - ((x - 640) / 640) ** 2) * 0.98; return line(`M${x} ${Math.round(y)}V${Math.round(y) + 18}`, "{accent}", 7); }).join("") + rect(150, 40, 14, 444, "{metal}", 5) + rect(1116, 40, 14, 444, "{metal}", 5),
      surface: rect(0, 10, 1280, 226, "{wall}") + line("M0 12H1280", "{metal}", 9) + rect(0, 40, 1280, 196, "{desk}", 0, 'opacity="0.75"') + grain(0, 40, 1280, 190),
      fittings: path(rounded([[-10, -40], [190, -26], [216, 236], [-10, 236]], 44), "{accent}") + path(rounded([[1290, -40], [1090, -26], [1064, 236], [1290, 236]], 44), "{accent}") + [[50, 40], [120, 50], [50, 120], [126, 130]].map(([x, y]) => circle(x!, y!, 6, "{deskDark}") + circle(1280 - x!, y!, 6, "{deskDark}")).join("") + tableFittings,
      slots: table("plate"),
    },
    { frame: path("M0 0H740V18Q370 32 0 18Z", "{wall}") + Array.from({ length: 30 }, (_, i) => line(`M${12 + i * 25} 24V34`, "{accent}", 5)).join("") + rect(60, 18, 7, 230, "{metal}", 3) + rect(673, 18, 7, 230, "{metal}", 3), surface: rect(0, 0, 740, 112, "{desk}") + line("M0 3H740", "{metal}", 6) + grain(0, 8, 740, 100, 14), options: { bare: true, second: null, info: "plate" } },
    { frame: path("M0 0H390V30Q195 46 0 30Z", "{wall}") + Array.from({ length: 16 }, (_, i) => line(`M${12 + i * 24.5} 38V50`, "{accent}", 6)).join("") + rect(24, 30, 8, 524, "{metal}", 3) + rect(358, 30, 8, 524, "{metal}", 3), surface: rect(0, 0, 390, 226, "{desk}") + line("M0 3H390", "{metal}", 7) + grain(0, 10, 390, 210), options: { bare: true, second: null, info: "plate" } },
  ),
};

export const INTERIORS: readonly CabDesign[] = [coachClassic, coachModern, cityInterior, airCabin, saloon, carriage];
