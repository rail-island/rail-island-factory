# Workshop inbox and drafts

Status: agreed
Date: 2026-12-20
Area: generator (model lists, catalog records, export, prerendered pages), site (section tabs, badges), docs, AGENTS.md
Auto-merge: yes

## Context of the change

The factory sorts models into two lists today (docs/site/workshop.md). A model whose id is in
`generator/catalogModels.json` (740 ids) is **confirmed**: the Catalog shows it and the game meta
files carry it. Every other model (about 445 of roughly 1,185 designs) is a **draft** in the
**Workshop** (`generator/workshop.ts`, `isDraft`). The site has the tabs Catalog | Workshop | Chains
(`#section=workshop`). A draft is left out of the game export, gets no thumbnail file and has a
noindex page with a "Workshop draft" badge.

That setup cannot tell a model somebody has looked at and decided to keep working on apart from
a model that has just arrived (for example merged from a pull request) and that nobody has
triaged yet. Both end up in the same Workshop list.

## User request

Split the workshop section of the factory into "inbox" and "drafts". There is now a list of the
ids that are in the catalog; also create a list of the ids that are in drafts. Move every model
now in the workshop into the drafts section. Future models merged from PRs arrive in a new inbox
section: they are in neither list.

## Decisions

### Where should the new list of draft ids live?
| Option | What it means |
|---|---|
| Separate draftModels.json | New `generator/draftModels.json`, the same shape as catalogModels.json ({note, ids}, sorted); each list is its own file, so merges stay simple |
| Second key in catalogModels.json | A `drafts` array next to `ids` in the same file |
| One status map | Replace both lists with one map, { id: "catalog" \| "draft" } |
**Answer: Separate draftModels.json**

### How should Inbox and Drafts appear on the site?
| Option | What it means |
|---|---|
| Four tabs | Catalog \| Inbox \| Drafts \| Chains, each with its count and `#section=inbox` / `#section=drafts`; old `#section=workshop` links redirect to drafts |
| Workshop with sub-switch | One Workshop tab with an Inbox \| Drafts switch inside it |
**Answer: Four tabs**

### Should Inbox models be treated like drafts for the game export and SEO?
| Option | What it means |
|---|---|
| Same as drafts | Left out of the game meta files, no thumbnail file, noindex page; only the site section and the badge differ |
| Stricter than drafts | Also kept out of the prerendered pages and the OpenTTD downloads |
**Answer: Same as drafts**

### How should a model record in catalog.json carry the new state?
| Option | What it means |
|---|---|
| Keep draft, add inbox | Inbox and draft models both keep `draft: true` (not in the game); inbox models also get `inbox: true`; code that only checks `draft` keeps working |
| Replace with status | `status: "inbox" \| "draft"` instead of `draft: true`; every reader of `draft` changes |
**Answer: Keep draft, add inbox**

### Does every new model start in the Inbox, even one built in a session with you?
| Option | What it means |
|---|---|
| Always Inbox | A new model goes on no list; it is added to drafts or to the catalog only when the user says so |
| Drafts when you are present | An agent building a model at the user's request adds it to drafts straight away |
**Answer: Always Inbox**

### Can an id be taken off the drafts list?
| Option | What it means |
|---|---|
| Yes, freely | Drafts never ship, so an id may go back to the Inbox or be dropped with its design; only catalog ids are permanent |
| Only when promoted | An id leaves drafts only for the catalog, or when its design is deleted |
**Answer: Yes, freely**

### What should the build do when the two lists disagree?
| Option | What it means |
|---|---|
| Fail on overlap and unknown | The build fails when an id is on both lists, or when draftModels.json names a model that does not exist (as catalogModels.json already does) |
| Fail on overlap only | Ids of removed designs may stay on the drafts list |
| Catalog wins, warn | An id on both lists counts as confirmed, with a warning |
**Answer: Fail on overlap and unknown**

### How are models moved between the sections?
| Option | What it means |
|---|---|
| Edit JSON by hand | Same as confirming today: an agent edits the sorted lists when the user says so |
| Add pnpm commands | `pnpm models:draft <id...>` / `pnpm models:confirm <id...>` move ids and keep the lists sorted |
**Answer: Edit JSON by hand**

### What should the model page badge and the Chains tab show?
| Option | What it means |
|---|---|
| Two badges, chains same | The model page shows an "Inbox" or "Draft" badge; the Chains tab marks both the same way, as not confirmed |
| Two badges everywhere | The Chains tab also tells Inbox designs apart from Draft designs |
**Answer: Two badges, chains same**

### Auto-merge this spec when it is implemented?
| Option | What it means |
|---|---|
| No | The implementation stops at its pushed branch |
| Yes | The implementing agent merges its branch into the main branch and pushes once its checks are green |
**Answer: Yes**

## High-level plan

1. **The drafts list.** Create the second committed list. Seed it with every model that is a
   draft today, which is every built model whose id is not in catalogModels.json, so on day one
   the Inbox is empty and the Drafts section shows exactly what the Workshop shows now. The
   model-state logic grows from two states to three (confirmed, draft, inbox). The build checks
   the new rules (no id on both lists; no draft id without a model).
2. **Records and export.** Catalog records keep `draft: true` for both unconfirmed states and add
   `inbox: true` for inbox models. Game meta files, thumbnails, prerendered pages, the sitemap
   and OpenTTD downloads treat an inbox model exactly like a draft, so the export output for the
   game does not change.
3. **Site.** The section switch becomes Catalog | Inbox | Drafts | Chains, each tab with its
   count and its own `#section=` value. `#section=workshop` keeps working and opens Drafts. The
   headings, the noindex rule on the list and the model page's section membership (previous /
   next, close) follow the new sections. The model page shows an "Inbox" or "Draft" badge. The
   Chains tab marks both as not confirmed, as it marks drafts now.
4. **Rules and docs.** AGENTS.md and docs/site/workshop.md describe the three states. A new model
   starts in the Inbox and needs no list edit. Ids move to drafts or to the catalog only when the
   user says so. Draft ids may be removed freely; catalog ids never. Model docs that say "stays a
   draft" keep meaning the drafts list. Regression tests cover the three states, the validation
   rules and the workshop-to-drafts URL redirect.

Phase 1 comes before 2 and 3; phase 4 goes with them in the same change.

## Database and persistent storage

- **`generator/draftModels.json`** (new, committed to git). JSON object
  `{ "note": string, "ids": string[] }`, with the ids sorted and unique and each id naming a built
  model (`proc-...`). It holds the models the user has seen and kept as works in progress. Agents
  write to it by hand when the user says so. The generator reads it at build time, and the site
  sees it only through the catalog records. It lives as long as the repository. **Migration:**
  seeded once, in the implementing change, with every model id that is a draft at that moment
  (about 445 ids).
- **`catalog.json` record** (generated, not committed): a new optional `inbox: true` field next to
  the existing `draft: true`. It is not imported by the game.
- `generator/catalogModels.json` keeps its shape and its rules. Nothing else is stored.

## Architecture decisions

- **Inbox is defined by absence.** A model on neither list is in the Inbox, so a PR that adds a
  model needs no list edit and cannot conflict with other PRs on the lists. The alternative, an
  explicit inbox list, would make every new model touch a shared file.
- **Two files, not one.** Triage edits (drafts) and confirmations (catalog) touch different
  files, and the catalog list keeps its history and its "never remove" rule untouched.
- **`draft` keeps meaning "not in the game".** `inbox` is added to it, so every existing check on
  `draft` (export, SEO, thumbnails, OpenTTD) stays correct without change. Only the site's
  section logic reads `inbox`.
- **Lists live outside the designs**, like catalogModels.json, so moving a model between sections
  never rewrites its JS model or its build-cache entry.

## Weaknesses and risks

- **Seed drift.** A branch that adds models and is merged after the seed puts them in the Inbox.
  That is the intended behaviour, but the seed must be computed from the merged main branch at
  implementation time, not from an older checkout. Mitigation: build the seed from the built
  model set after the final merge of master.
- **Free removal versus "fail on unknown".** Deleting a design now also means removing its id from
  drafts, or the build fails. This is cheap and intended, but easy to forget. The build error
  should name the file to edit.
- **Docs that say "Workshop".** Many model docs and the train parade refer to the workshop or to
  drafts. A missed mention misleads but breaks nothing. Mitigation: grep for "workshop" in the
  implementing change.
- **Old links.** External links to `#section=workshop` keep working through the redirect. Nothing
  points at Inbox yet.

## Out of scope

- pnpm commands for moving ids between lists (decided: hand edits).
- Telling Inbox apart from Drafts in the Chains tab.
- Any change to what the game imports, or publishing to the game.
- Automating Inbox arrival from PRs beyond "on no list" (no bot, no PR labels).
