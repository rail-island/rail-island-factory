// A cab as one still SVG with sample values in its slots: the pictures of the factory's
// cab page (cabPage.ts) and what a new drawing is checked by eye with. The game draws the
// slots itself, so nothing here is exported.

import { type CabColours, type CabDesign, type CabLayoutName, type CabSlot, type CabValue } from "./contract.ts";

/** An SVG text with its `{token}` colours put in. */
export const paint = (svg: string, colours: CabColours): string => svg.replace(/\{(\w+)\}/g, (all, t: string) => (colours as Record<string, string>)[t] ?? all);

const text = (x: number, y: number, s: string, size: number, fill: string, anchor = "middle", weight = 600): string =>
  `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size.toFixed(1)}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}">${s}</text>`;
const SAMPLE: Record<CabValue, { share: number; number: string; unit: string }> = {
  speed: { share: 0.58, number: "93", unit: "km/h" }, effort: { share: 0.62, number: "", unit: "" },
  altitude: { share: 0.4, number: "120", unit: "studs" }, heading: { share: 0.3, number: "214", unit: "" },
};

function sample(s: CabSlot, c: CabColours): string {
  switch (s.kind) {
    case "mover": {
      const a = s.from + (s.to - s.from) * 0.4;
      return `<g transform="translate(${s.x} ${s.y}) rotate(${a.toFixed(1)})">${s.svg}</g>`;
    }
    case "dial": {
      const v = SAMPLE[s.value];
      const at = (share: number, r: number): string => { const a = ((-130 + 260 * share - 90) * Math.PI) / 180; return `${(s.x + Math.cos(a) * r).toFixed(1)} ${(s.y + Math.sin(a) * r).toFixed(1)}`; };
      let out = `<circle cx="${s.x}" cy="${s.y}" r="${s.r}" fill="${c.rim}"/><circle cx="${s.x}" cy="${s.y}" r="${s.r * 0.92}" fill="${c.face}"/>`;
      if (s.look === "arc") {
        const arc = (to: number, colour: string) => `<path d="M${at(0, s.r * 0.78)}A${s.r * 0.78} ${s.r * 0.78} 0 ${to * 260 > 180 ? 1 : 0} 1 ${at(to, s.r * 0.78)}" fill="none" stroke="${colour}" stroke-width="${s.r * 0.13}"/>`;
        return `${out}${arc(1, c.rim)}${arc(v.share, c.needle)}${text(s.x, s.y + s.r * 0.16, v.number, s.r * 0.56, c.ink, "middle", 700)}${text(s.x, s.y + s.r * 0.44, v.unit, s.r * 0.22, c.ink)}`;
      }
      for (let i = 0; i <= 8; i++) out += `<path d="M${at(i / 8, s.r * 0.74)}L${at(i / 8, s.r * 0.86)}" stroke="${c.ink}" stroke-width="${s.r * 0.035}"/>`;
      return `${out}${text(s.x, s.y + s.r * 0.56, v.number, s.r * 0.32, c.ink, "middle", 700)}<path d="M${s.x} ${s.y}L${at(v.share, s.r * 0.72)}" stroke="${c.needle}" stroke-width="${s.r * 0.06}" stroke-linecap="round"/><circle cx="${s.x}" cy="${s.y}" r="${s.r * 0.1}" fill="${c.rim}"/>`;
    }
    case "digits": return `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="8" fill="${c.face}"/>${text(s.x + s.w / 2, s.y + s.h * 0.6, SAMPLE[s.value].number, s.h * 0.5, c.ink, "middle", 700)}${text(s.x + s.w / 2, s.y + s.h * 0.84, SAMPLE[s.value].unit, s.h * 0.18, c.ink)}`;
    case "horizon": return `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="8" fill="#4f9ccb"/><rect x="${s.x}" y="${s.y + s.h * 0.54}" width="${s.w}" height="${s.h * 0.46}" rx="8" fill="#8a6238"/><path d="M${s.x + s.w * 0.25} ${s.y + s.h / 2}h${s.w * 0.17}m${s.w * 0.16} 0h${s.w * 0.17}" stroke="#ffd45c" stroke-width="4"/>`;
    case "lamps": return ["#4be08a", "#4a3a1a", "#43201d"].map((f, i) => `<circle cx="${s.x + i * s.gap}" cy="${s.y}" r="${s.r}" fill="${f}" stroke="${c.dark}" stroke-width="2"/>`).join("");
    case "info": {
      const k = s.h / 122;
      return `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="7" fill="${c.screen}"/>${text(s.x + 14, s.y + 24 * k, "Next stop", 15 * k + 1, c.screenMute, "start")}${text(s.x + 14, s.y + 56 * k, "Lipnice", 28 * k, c.screenInk, "start", 700)}${text(s.x + s.w - 14, s.y + 56 * k, "2:34", 21 * k, c.screenInk, "end")}${text(s.x + 14, s.y + 84 * k, "Running", 17 * k, c.screenAccent, "start")}<rect x="${s.x + 14}" y="${s.y + 100 * k}" width="${s.w - 28}" height="${7 * k}" rx="3" fill="${c.screenMute}" opacity="0.35"/><rect x="${s.x + 14}" y="${s.y + 100 * k}" width="${(s.w - 28) * 0.63}" height="${7 * k}" rx="3" fill="${c.screenAccent}"/>`;
    }
    case "cameras": {
      const cols = Math.floor((s.w + s.gap) / (s.size + s.gap));
      return Array.from({ length: 9 }, (_, i) => `<rect x="${s.x + (i % cols) * (s.size + s.gap)}" y="${s.y + Math.floor(i / cols) * (s.size + s.gap)}" width="${s.size}" height="${s.size}" rx="8" fill="${i === 1 ? c.btnOn : c.btn}"/>`).join("");
    }
    case "horn": return `<circle cx="${s.x + s.size / 2}" cy="${s.y + s.size / 2}" r="${s.size / 2}" fill="${c.horn}" stroke="${c.dark}" stroke-width="3"/><path d="M${s.x + s.size * 0.3} ${s.y + s.size * 0.42}h${s.size * 0.12}l${s.size * 0.2} ${-s.size * 0.14}v${s.size * 0.44}l${-s.size * 0.2} ${-s.size * 0.14}h${-s.size * 0.12}z" fill="${c.hornInk}"/>`;
  }
}

/** Sky, ground and a line running away: what stands in for the game's picture behind the glass. */
const scenery = (w: number, h: number): string =>
  `<rect width="${w}" height="${h}" fill="#a9d5ec"/><path d="M0 ${h * 0.34}Q${w * 0.2} ${h * 0.25} ${w * 0.42} ${h * 0.32}T${w} ${h * 0.29}V${h}H0Z" fill="#7fa88c"/><rect y="${h * 0.36}" width="${w}" height="${h * 0.64}" fill="#86b45f"/><path d="M${w / 2 - 3} ${h * 0.36}h6L${w * 0.86} ${h}H${w * 0.14}Z" fill="#a79c8c"/><path d="M${w / 2 - 1} ${h * 0.36}L${w * 0.3} ${h}M${w / 2 + 1} ${h * 0.36}L${w * 0.7} ${h}" stroke="#e4eaec" stroke-width="7"/>`;

/** One arrangement of a cab in one scheme, as a whole SVG document. */
export function previewSvg(cab: CabDesign, schemeId: string, layout: CabLayoutName): string {
  const c = (cab.schemes.find((s) => s.id === schemeId) ?? cab.schemes[0]!).colours;
  const l = cab.layouts[layout];
  const h = l.window + l.desk;
  const movers = l.slots.filter((s) => s.kind === "mover");
  const rest = l.slots.filter((s) => s.kind !== "mover");
  return paint(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${l.width} ${h}" width="${l.width}" height="${h}" font-family="'Barlow Condensed','Arial Narrow',Arial,sans-serif">${scenery(l.width, h)}<svg width="${l.width}" height="${l.window}">${l.frame}</svg><g transform="translate(0 ${l.window})">${l.surface}${l.fittings}${rest.map((s) => sample(s, c)).join("")}${movers.map((s) => sample(s, c)).join("")}</g></svg>`,
    c,
  );
}
