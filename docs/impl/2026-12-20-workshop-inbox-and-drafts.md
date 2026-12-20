# Workshop inbox and drafts

Spec: docs/specs/2026-12-20-workshop-inbox-and-drafts.md
Date: 2026-12-20
Status: implemented
Area: generator (model lists, catalog records, build checks), site (section tabs, badges, URL), docs, AGENTS.md

## What was done

- `generator/draftModels.json` (new, `{note, ids}`, sorted) holds the drafts. It is seeded
  with the 445 models that were unconfirmed on the merged master, so the Inbox starts empty.
- `generator/workshop.ts` knows three states (`modelState`: catalog, draft, inbox) and adds
  `isInbox`, `DRAFT_IDS`, `unknownDraftIds` and `doublyListedIds`. `isDraft` still means
  "not confirmed", so the export, thumbnails, SEO pages and OpenTTD checks are unchanged.
- The catalog record gets `inbox: true` beside `draft: true` for a model on neither list.
- The build (`buildExport`) fails when an id is on both lists (every build), or when
  draftModels.json names a model that does not exist (full builds, like the catalog check).
- On the site the tabs are Catalog | Inbox | Drafts | Chains, with counts, headings ("Rail
  Island Inbox" / "Rail Island Drafts"), a note under each list and `noindex` lists. An old
  `#section=workshop` reads as Drafts, and the address bar is rewritten. The model page badge
  reads "Inbox" or "Draft". Chains cards read "Not confirmed" for both.
- The new file is listed with the tables that must not re-key a design (test/buildCache.test.ts),
  so `build-cache/` did not change.
- Docs: docs/site/workshop.md (renamed in its title to the three states), catalog-site.md,
  seo-pages.md, chains.md, comments.md, models/export.md, docs/README.md, AGENTS.md.
- Checks: `pnpm typecheck` clean; `pnpm test` 178 files / 3809 tests passed (100 s);
  `pnpm build` passed (1,185 records: 445 drafts, 0 inbox, build-cache unchanged).

## How to test

**Automated coverage.** No E2E framework in this repository (headless only, AGENTS.md).
test/workshop.test.ts covers the lists' rules, the three states, an inbox record, an inbox
page's noindex, the sections and the workshop-to-drafts redirect.
test/catalogQuery.test.ts covers the URL round-trip.

**Setup.** `pnpm install`, then `pnpm build && pnpm preview` (or `pnpm dev`).

**Steps.**
1. Open `/`. The switch above the search box reads Catalog | Inbox 0 | Drafts 445 | Chains, with the catalog count beside Catalog.
2. Click Inbox. The heading reads "Rail Island Inbox", the note says the new models are not exported, and the list is empty.
3. Click Drafts. The heading reads "Rail Island Drafts" and the list is what the Workshop showed before.
4. Open a draft (for example `/model/proc-vehicle-melbourne-w-class/`). The badge reads "Draft", previous / next step through the drafts, and closing returns to Drafts.
5. Open `/#section=workshop`. The Drafts open and the address bar shows `#section=drafts`.
6. Remove one id from `generator/draftModels.json` and rebuild. That model is under Inbox with an "Inbox" badge, and the Inbox count is 1.

**Also worth trying.**
- Add a confirmed id to draftModels.json: `pnpm build` fails, naming both files.
- Add `proc-vehicle-no-such` to draftModels.json: the full build fails, naming draftModels.json.
- Open the Chains tab: unconfirmed designs (draft or inbox) read "Not confirmed".

## What is missing

Nothing - the spec is implemented in full.

## Known problems

- The "no such model" check of draftModels.json runs only on a full build, the same as the catalog list's check. A partial build skips it.
- The record keeps `draft: true` on inbox models (as decided), so a reader that only checks `draft` cannot tell the two apart. Only the site's sections read `inbox`.
- Many model docs say a model "stays a draft". In the history this means "not confirmed". All of those models are now on the drafts list, so the words still hold.

## Recommended follow-ups

- Add a test or CI note that lists the Inbox after each merge to master, so new arrivals get triaged.
- Consider a sort or a "newest first" view in the Inbox once it fills, because it has no other ordering cue.

## Changelog

- The Workshop is split into two lists: Inbox, for new models nobody has looked at yet, and Drafts, for models kept as works in progress.
- A model page shows an "Inbox" or "Draft" badge, and the supply chains mark both as "Not confirmed".
- Old Workshop links open the Drafts.
