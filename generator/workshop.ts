// The catalog and the workshop (docs/site/workshop.md). A model is in one of three
// states:
//  - confirmed: its id is listed in catalogModels.json. The site's Catalog lists it
//    and the game's meta files carry it.
//  - draft: its id is listed in draftModels.json. Somebody has seen it and kept it as
//    a work in progress; the site lists it under Drafts.
//  - inbox: on neither list. A new model (one merged from a pull request, say) starts
//    here, and the site lists it under Inbox until somebody triages it.
// A draft and an inbox model are both "not confirmed": no meta file the game imports
// carries them, so a model reaches the game only once it is confirmed.
//
// Kept apart from the designs on purpose, like factTable.ts: a design module is
// bundled into each of its models' JS files, so a flag stated there would rewrite
// every model of that module. No `node:` imports.

import CATALOG_JSON from "./catalogModels.json";
import DRAFT_JSON from "./draftModels.json";

/** Every confirmed model id, as exported (`proc-...`). */
export const CATALOG_IDS: ReadonlySet<string> = new Set(CATALOG_JSON.ids);

/** Every model id kept in the Drafts section (`proc-...`). */
export const DRAFT_IDS: ReadonlySet<string> = new Set(DRAFT_JSON.ids);

/** Where a model stands: confirmed into the catalog, kept as a draft, or untriaged in the inbox. */
export type ModelState = "catalog" | "draft" | "inbox";

/** A model's state, from the two lists (a catalog id wins; the build refuses an id on both). */
export function modelState(
  id: string,
  catalog: ReadonlySet<string> = CATALOG_IDS,
  drafts: ReadonlySet<string> = DRAFT_IDS,
): ModelState {
  return catalog.has(id) ? "catalog" : drafts.has(id) ? "draft" : "inbox";
}

/** Whether a model is not (yet) confirmed into the catalog: a draft or an inbox model. Neither reaches the game. */
export function isDraft(id: string, catalog: ReadonlySet<string> = CATALOG_IDS): boolean {
  return !catalog.has(id);
}

/** Whether a model is in the inbox: on neither list. */
export function isInbox(
  id: string,
  catalog: ReadonlySet<string> = CATALOG_IDS,
  drafts: ReadonlySet<string> = DRAFT_IDS,
): boolean {
  return modelState(id, catalog, drafts) === "inbox";
}

/** The ids catalogModels.json lists that name no model: a typo, or a dropped design. */
export function unknownCatalogIds(ids: Iterable<string>, catalog: ReadonlySet<string> = CATALOG_IDS): string[] {
  const known = new Set(ids);
  return [...catalog].filter((id) => !known.has(id));
}

/** The ids draftModels.json lists that name no model: a typo, or a dropped design (remove its id). */
export function unknownDraftIds(ids: Iterable<string>, drafts: ReadonlySet<string> = DRAFT_IDS): string[] {
  return unknownCatalogIds(ids, drafts);
}

/** The ids listed both as confirmed and as drafts: the build refuses them. */
export function doublyListedIds(
  catalog: ReadonlySet<string> = CATALOG_IDS,
  drafts: ReadonlySet<string> = DRAFT_IDS,
): string[] {
  return [...drafts].filter((id) => catalog.has(id)).sort();
}
