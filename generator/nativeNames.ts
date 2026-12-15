// Other names of the real things the models show, for the site only
// (docs/site/seo-pages.md, "Facts"): the native spelling of a title the catalog writes
// in ASCII (CD 163 with the C's caron, Skoda 15Tr with the S's), the codes and
// nicknames a type is searched by ("S92", "J3a", "Brejlovec"), and a maker's own
// spelling. The names live in nativeNames.json, as data, since code
// stays ASCII; none is part of the game's meta, and none changes a model.
//
// A model's page lists its names under "Also known as", in its summary and as the
// JSON-LD `alternateName` of the real type; a maker's spelling replaces the ASCII one
// wherever the site shows the maker, while its page keeps the ASCII slug.

import NAMES_JSON from "./nativeNames.json";

interface NativeNames {
  makers: Record<string, string>;
  models: Record<string, string[]>;
}

const NAMES = NAMES_JSON as unknown as NativeNames;

/** The other names a model's real type is known by, in the order they are shown; empty when none. */
export function namesOf(id: string): readonly string[] {
  return NAMES.models[id] ?? [];
}

/** A maker's own spelling, when it differs from the ASCII name the catalog keys it by. */
export function makerNativeOf(maker: string): string | undefined {
  return NAMES.makers[maker];
}

/** Every model id the table names, for its check. */
export function namedModelIds(): string[] {
  return Object.keys(NAMES.models);
}

/** Every maker the table names, for its check. */
export function namedMakers(): string[] {
  return Object.keys(NAMES.makers);
}
