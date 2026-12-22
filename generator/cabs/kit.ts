// The drawing kit of the cabs (docs/models/cabs.md): the shapes every cab is made of,
// as SVG text whose colours are tokens (`{wall}`), and the arrangements of the slots.
// Pure text building: no randomness, no Node imports.

import { CAB_SIZES, type CabLayout, type CabLayoutName, type CabMotion, type CabSlot, type CabValue } from "./contract.ts";

export type Point = readonly [number, number];
const n = (v: number): string => String(Math.round(v * 10) / 10);

export const rect = (x: number, y: number, w: number, h: number, fill: string, r = 0, extra = ""): string =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${r ? ` rx="${n(r)}"` : ""} fill="${fill}"${extra ? ` ${extra}` : ""}/>`;
export const circle = (x: number, y: number, r: number, fill: string, extra = ""): string =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}"${extra ? ` ${extra}` : ""}/>`;
export const path = (d: string, fill = "none", extra = ""): string => `<path d="${d}" fill="${fill}"${extra ? ` ${extra}` : ""}/>`;
export const line = (d: string, colour: string, width: number, extra = ""): string =>
  path(d, "none", `stroke="${colour}" stroke-width="${n(width)}" stroke-linecap="round" stroke-linejoin="round"${extra ? ` ${extra}` : ""}`);
export const poly = (points: readonly Point[], fill: string, extra = ""): string =>
  `<polygon points="${points.map(([x, y]) => `${n(x)},${n(y)}`).join(" ")}" fill="${fill}"${extra ? ` ${extra}` : ""}/>`;

/** A closed polygon with rounded corners, as path data. */
export function rounded(points: readonly Point[], radius: number): string {
  let d = "";
  points.forEach((b, i) => {
    const a = points[(i + points.length - 1) % points.length]!;
    const c = points[(i + 1) % points.length]!;
    const toward = (q: Point): Point => {
      const len = Math.hypot(q[0] - b[0], q[1] - b[1]) || 1;
      const k = Math.min(radius, len / 2) / len;
      return [b[0] + (q[0] - b[0]) * k, b[1] + (q[1] - b[1]) * k];
    };
    const s = toward(a);
    const e = toward(c);
    d += `${i ? "L" : "M"}${n(s[0])} ${n(s[1])}Q${n(b[0])} ${n(b[1])} ${n(e[0])} ${n(e[1])}`;
  });
  return `${d}Z`;
}

/** A pane given in fractions of the window piece. */
export type Pane = readonly Point[];
/** An upright pane, its top edge drawn in by `lean` on both sides (fractions). */
export const pane = (x0: number, x1: number, y0: number, y1: number, lean = 0): Pane => [[x0 + lean, y0], [x1 - lean, y0], [x1, y1], [x0, y1]];

/** A short stable name for a shape, for the ids of its clips. */
const hash = (s: string): string => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
};

export interface FrameOptions {
  radius?: number;
  /** The wall's colour token. */
  wall?: string;
  /** Wipers: where each is pinned (a fraction of the width) and which way it lies. */
  wipers?: readonly { at: number; lean: number }[];
  /** A sun blind along the top of the panes, as a fraction of the height. */
  blind?: number;
  /** The rubber round the glass. */
  seal?: string;
  /** Drawn over the wall, under the seals: called with the piece's size. */
  under?: (w: number, h: number) => string;
  /** Drawn last. */
  over?: (w: number, h: number) => string;
}

/** The window frame: the wall with the panes cut out, seals, blinds, wipers and a little glare. */
export function frame(layout: CabLayoutName, panes: readonly Pane[], o: FrameOptions = {}): string {
  const { width: w, window: h } = CAB_SIZES[layout];
  const small = layout !== "desktop";
  const k = small ? 0.55 : 1;
  const abs = panes.map((p) => p.map(([x, y]): Point => [x * w, y * h]));
  const cut = abs.map((p) => rounded(p, (o.radius ?? 26) * k)).join("");
  const solid = `M0 0H${w}V${h}H0Z${cut}`;
  // the wall's own drawing never lies on the glass, nor a blind on the wall
  const id = `cab-${layout}-${hash(cut)}`;
  let out = `<clipPath id="${id}w"><path d="${solid}" clip-rule="evenodd"/></clipPath>` + path(solid, o.wall ?? "{wall}", 'fill-rule="evenodd"');
  if (o.under) out += `<g clip-path="url(#${id}w)">${o.under(w, h)}</g>`;
  if (o.blind) {
    out += `<clipPath id="${id}g"><path d="${cut}"/></clipPath><g clip-path="url(#${id}g)">`;
    for (const p of abs) {
      const top = Math.min(...p.map((q) => q[1]));
      const left = Math.min(...p.map((q) => q[0]));
      const right = Math.max(...p.map((q) => q[0]));
      const y = top + o.blind * h;
      out += rect(left + 4, top, right - left - 8, y - top, "{wallDark}", 6 * k, 'opacity="0.92"') + rect(left + 4, y - 5 * k, right - left - 8, 5 * k, "{metal}", 2);
    }
    out += "</g>";
  }
  out += path(cut, "none", `stroke="{wallDark}" stroke-width="${n(18 * k)}" stroke-linejoin="round" opacity="0.65"`);
  out += path(cut, "none", `stroke="${o.seal ?? "#14191c"}" stroke-width="${n(8 * k)}" stroke-linejoin="round"`);
  out += path(cut, "none", `stroke="{wallLight}" stroke-width="${n(1.6 * k)}" opacity="0.7"`);
  for (const wiper of o.wipers ?? []) {
    const x = wiper.at * w;
    const len = 0.21 * h;
    out += line(`M${n(x)} ${n(h * 0.965)}L${n(x + wiper.lean * len)} ${n(h * 0.965 - len * 0.55)}`, "#15191b", 6 * k);
    out += line(`M${n(x + wiper.lean * len * 1.75)} ${n(h * 0.965 - len * 0.35)}L${n(x + wiper.lean * len * 0.15)} ${n(h * 0.965 - len * 0.78)}`, "#15191b", 4 * k);
  }
  if (o.over) out += o.over(w, h);
  return out;
}

/** The desk's surface: a lip, the top, and a shadow at the foot. */
export function surface(layout: CabLayoutName, o: { lip?: number; face?: string; extra?: (w: number, h: number) => string } = {}): string {
  const { width: w, desk: h } = CAB_SIZES[layout];
  const lip = o.lip ?? (layout === "desktop" ? 16 : 7);
  return (
    rect(0, 0, w, h, o.face ?? "{desk}") + rect(0, 0, w, lip, "{deskLight}") + rect(0, lip, w, 3, "{deskDark}") + rect(0, h * 0.86, w, h * 0.14, "{deskDark}", 0, 'opacity="0.45"') + (o.extra ? o.extra(w, h) : "")
  );
}

/** A plate let into the desk. */
export const plate = (x: number, y: number, w: number, h: number, r = 14, fill = "{deskLight}"): string =>
  rect(x, y, w, h, "{deskDark}", r) + rect(x + 3, y + 2, w - 6, h - 6, fill, r - 2, 'opacity="0.55"');
export const screw = (x: number, y: number): string => circle(x, y, 4, "{metal}") + line(`M${n(x - 2.4)} ${n(y - 1.6)}L${n(x + 2.4)} ${n(y + 1.6)}`, "{dark}", 1.2);
export const screws = (x: number, y: number, w: number, h: number): string => screw(x, y) + screw(x + w, y) + screw(x, y + h) + screw(x + w, y + h);
/** A dark hood standing round the instruments. */
export const hood = (x: number, y: number, w: number, h: number, r = 26): string =>
  path(rounded([[x + 18, y], [x + w - 18, y], [x + w, y + h], [x, y + h]], r), "{dark}") + path(rounded([[x + 28, y + 9], [x + w - 28, y + 9], [x + w - 12, y + h], [x + 12, y + h]], r - 8), "{rim}", 'opacity="0.55"');
/** Small push buttons with coloured caps: decoration. */
export const pushButtons = (x: number, y: number, colours: readonly string[], gap = 26, r = 8): string =>
  colours.map((c, i) => circle(x + i * gap, y, r + 3, "{dark}") + circle(x + i * gap, y, r, c) + circle(x + i * gap - r * 0.3, y - r * 0.35, r * 0.3, "#ffffff", 'opacity="0.35"')).join("");
/** Toggle switches: decoration. */
export const switches = (x: number, y: number, count: number, gap = 22): string =>
  Array.from({ length: count }, (_, i) => rect(x + i * gap, y, 14, 24, "{dark}", 3) + rect(x + i * gap + 3, y + (i % 3 === 1 ? 12 : 3), 8, 9, "{metal}", 2)).join("");
export const radio = (x: number, y: number, w = 120): string =>
  rect(x, y, w, 46, "{dark}", 7) + rect(x + 8, y + 8, w * 0.5, 16, "{screen}", 3) + rect(x + 13, y + 13, w * 0.3, 5, "{screenAccent}", 2, 'opacity="0.7"') + circle(x + w - 20, y + 23, 12, "{rim}") + circle(x + w - 20, y + 23, 7, "{metal}") + [0, 1, 2, 3].map((i) => rect(x + 9 + i * 15, y + 30, 11, 8, "{rim}", 2)).join("");
/** A gauge that shows nothing readable: a face and a still needle, no marks, no label. */
export const plainGauge = (x: number, y: number, r: number, turn = 30): string => {
  const a = (turn * Math.PI) / 180;
  const marks = [-120, -80, -40, 0, 40, 80, 120].map((deg) => {
    const m = (deg * Math.PI) / 180;
    return `M${n(x + Math.sin(m) * r * 0.78)} ${n(y - Math.cos(m) * r * 0.78)}L${n(x + Math.sin(m) * r * 0.92)} ${n(y - Math.cos(m) * r * 0.92)}`;
  }).join("");
  return circle(x, y, r + 5, "{rim}") + circle(x, y, r, "{face}") + line(marks, "{ink}", 2) + line(`M${n(x)} ${n(y)}L${n(x + Math.sin(a) * r * 0.7)} ${n(y - Math.cos(a) * r * 0.7)}`, "{needle}", 2.6) + circle(x, y, r * 0.12, "{rim}");
};
export const grille = (x: number, y: number, w: number, h: number): string => {
  let out = rect(x, y, w, h, "{deskDark}", 5);
  for (let i = x + 9; i < x + w - 5; i += 11) out += rect(i, y + 6, 5, h - 12, "{dark}", 2, 'opacity="0.7"');
  return out;
};
/** Wood grain lines over an area. */
export const grain = (x: number, y: number, w: number, h: number, step = 17): string => {
  let d = "";
  for (let i = 1, yy = y + step * 0.6; yy < y + h - 3; yy += step, i++) d += `M${n(x)} ${n(yy)}q${n(w * 0.25)} ${n(i % 2 ? 5 : -5)} ${n(w * 0.5)} 0t${n(w * 0.5)} 0`;
  return path(d, "none", 'stroke="{deskDark}" stroke-width="1.6" opacity="0.55"');
};

// --- moving pieces, drawn about their own origin ---

export const mover = (by: CabMotion, x: number, y: number, from: number, to: number, svg: string): CabSlot => ({ kind: "mover", by, x, y, from, to, svg });
export const lever = (x: number, y: number, length: number, knob = "{accent}", from = -24, to = 24): CabSlot =>
  mover("effort", x, y, from, to, rect(-5, -length, 10, length, "{metal}", 4) + rect(-2, -length, 3, length, "#ffffff", 1, 'opacity="0.35"') + circle(0, -length, 15, knob) + circle(-4, -length - 5, 5, "#ffffff", 'opacity="0.28"'));
export const leverBase = (x: number, y: number, w = 68): string => rect(x - w / 2, y - 10, w, 24, "{dark}", 8) + rect(x - w / 2 + 10, y - 3, w - 20, 7, "#0c0f11", 3);
export const steeringWheel = (x: number, y: number, r: number, thick = 16, spokes = 3): CabSlot => {
  let svg = `<g transform="scale(1 0.62)">${circle(0, 0, r, "none", `stroke="{dark}" stroke-width="${thick}"`)}${circle(0, 0, r + thick * 0.22, "none", `stroke="#ffffff" stroke-width="2" opacity="0.14"`)}`;
  for (let i = 0; i < spokes; i++) {
    const a = (90 + (i * 360) / spokes) * (Math.PI / 180);
    svg += line(`M0 0L${n(Math.cos(a) * r * 0.95)} ${n(Math.sin(a) * r * 0.95)}`, "{dark}", thick * 0.85);
  }
  return mover("turn", x, y, -20, 20, `${svg}${circle(0, 0, r * 0.27, "{rim}")}${circle(0, 0, r * 0.13, "{metal}")}</g>`);
};
export const handwheel = (x: number, y: number, r: number): CabSlot =>
  mover("effort", x, y, -60, 60, circle(0, 0, r, "none", 'stroke="{dark}" stroke-width="12"') + rect(-r, -6, 2 * r, 12, "{dark}", 5) + rect(-6, -r, 12, 2 * r, "{dark}", 5) + circle(0, -r, 13, "{accent}") + circle(0, 0, r * 0.28, "{metal}"));

// --- the slots ---

export const dial = (value: CabValue, x: number, y: number, r: number, look: "analog" | "arc" = "analog"): CabSlot => ({ kind: "dial", value, look, x, y, r });
export const digits = (value: CabValue, x: number, y: number, w: number, h: number): CabSlot => ({ kind: "digits", value, x, y, w, h });
export const lamps = (x: number, y: number, r = 9, gap = 26): CabSlot => ({ kind: "lamps", x, y, r, gap });
export const horn = (x: number, y: number, size: number): CabSlot => ({ kind: "horn", x, y, size });

/** The next-stop panel with the camera buttons under it: the middle of every desktop desk. */
export function middle(x: number, look: "screen" | "plate" = "screen", y = 30): CabSlot[] {
  return [
    { kind: "info", look, x, y, w: 420, h: 122 },
    { kind: "cameras", x: x - 5, y: y + 134, w: 430, h: 44, size: 42, gap: 6 },
  ];
}
/** The frame drawn behind `middle`. */
export const middleFrame = (x: number, y = 30): string => rect(x - 9, y - 9, 438, 140, "{dark}", 13) + rect(x - 5, y - 5, 430, 132, "{rim}", 10);

export interface SmallOptions {
  look?: "analog" | "arc";
  /** The second dial; none leaves its place to the horn. */
  second?: CabValue | null;
  info?: "screen" | "plate";
  /** A bare number in place of the speed dial. */
  bare?: boolean;
}

/** The slots of the two phone arrangements, shared by every cab. */
export function small(layout: "landscape" | "portrait", o: SmallOptions = {}): CabSlot[] {
  const look = o.look ?? "analog";
  const info = o.info ?? "screen";
  const second = o.second === undefined ? "effort" : o.second;
  if (layout === "landscape") {
    return [
      o.bare ? digits("speed", 10, 20, 94, 72) : dial("speed", 57, 57, 42, look),
      { kind: "info", look: info, x: 114, y: 11, w: 264, h: 92 },
      { kind: "cameras", x: 386, y: 11, w: 232, h: 92, size: 42, gap: 5 },
      ...(second ? [dial(second, 654, 57, 26, look)] : []),
      horn(second ? 690 : 648, 34, second ? 46 : 54),
    ];
  }
  return [
    o.bare ? digits("speed", 10, 22, 100, 76) : dial("speed", 61, 61, 46, look),
    { kind: "info", look: info, x: 120, y: 12, w: 260, h: 98 },
    { kind: "cameras", x: 12, y: 122, w: 236, h: 94, size: 44, gap: 4 },
    ...(second ? [dial(second, 285, 169, 28, look)] : []),
    horn(second ? 326 : 298, 142, second ? 54 : 60),
  ];
}

/** What stands behind the phone slots. */
export const smallFittings = (layout: "landscape" | "portrait"): string =>
  layout === "landscape" ? rect(110, 7, 272, 100, "{dark}", 9) : rect(116, 8, 268, 106, "{dark}", 9);

export interface DesktopParts {
  frame: string;
  surface?: string;
  fittings: string;
  slots: CabSlot[];
}
export interface PhoneParts {
  frame: string;
  surface?: string;
  fittings?: string;
  options?: SmallOptions;
}

/** A cab's three arrangements from its desktop drawing and its two phone frames. */
export function layouts(desktop: DesktopParts, landscape: PhoneParts, portrait: PhoneParts): Record<CabLayoutName, CabLayout> {
  const phone = (name: "landscape" | "portrait", p: PhoneParts): CabLayout => ({
    width: CAB_SIZES[name].width, desk: CAB_SIZES[name].desk, window: CAB_SIZES[name].window,
    frame: p.frame, surface: p.surface ?? surface(name), fittings: smallFittings(name) + (p.fittings ?? ""), slots: small(name, p.options),
  });
  return {
    desktop: { width: CAB_SIZES.desktop.width, desk: CAB_SIZES.desktop.desk, window: CAB_SIZES.desktop.window, frame: desktop.frame, surface: desktop.surface ?? surface("desktop"), fittings: desktop.fittings, slots: desktop.slots },
    landscape: phone("landscape", landscape),
    portrait: phone("portrait", portrait),
  };
}
