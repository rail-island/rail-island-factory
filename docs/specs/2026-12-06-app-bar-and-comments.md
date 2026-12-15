# App bar links and model comments

Status: draft
Date: 2026-12-06
Area: rail-island-factory (catalog site: app bar, model page); rail-island-webapp (game Worker API, D1 `railisland-db`, /admin console)

## Context of the change

The catalog site at factory.railisland.com is a Solid app (`src/App.tsx`, styled in
`src/factory.css`, documented in docs/site/catalog-site.md, "The app bar"). Its app bar
holds, left to right:

- the Rail Island logo (`src/rail-island-logo.webp`), a link to the game at
  `play.railisland.com` (`PLAY_URL`), opening in a new tab;
- the page title (and on a model page a back arrow and the model id);
- on the right an outlined **Add your model** pill (`ADD_MODEL_URL`, the repository's
  README on GitHub, with a plus icon) and the **Export (n)** button. Under 600 px both
  shrink to round icon buttons.

The footer already links the OpenTTD page, www.railisland.com (`HOME_URL`) and the GitHub
repository (`REPO_URL`).

The site is served by an **assets-only Cloudflare Worker** (`wrangler.jsonc`: no script,
no bindings, no vars), deployed by `.github/workflows/deploy.yml` on every push to
`master` (docs/guide/deploy.md). Every page is a prerendered static file
(docs/site/seo-pages.md). There is no server code, no sign-in and no stored user data;
the only browser storage is the export list.

The game, rail-island-webapp, runs on its own Worker (`rail-island`, `worker/index.ts`,
served at play.railisland.com) with a D1 database `railisland-db` bound as `DB`
(docs/backend/d1-schema.md there), a rate-limit binding, Resend mail senders, the `/admin`
console behind the game's own sign-in (docs/backend/admin-app.md) and the admin MCP server
at `/mcp_admin`. An hourly Claude Code scheduled task, the feedback processor
(docs/tooling/feedback-processor.md there), works player feedback through that MCP:
it already builds requested models as factory drafts (`feedback.model_id` holds a factory
design id since migration 0048). Its public read routes carry a wildcard, credential-free
CORS header (`worker/cors.ts`). It does not use Cloudflare Turnstile anywhere yet.

So the logo sends visitors to the game rather than the home page, there is no prominent
call to play, the "Add your model" pill duplicates the footer's GitHub link, and visitors
have no way to leave a remark on a model. Comments are the first feature that needs
server-side code and persistent storage on the factory's Worker.

## User request

Brainstorm: change the factory UI:

1. The icon in the top left corner should lead to www.railisland.com.
2. Remove the "Add your model" button; the link to the GitHub repository is enough.
3. Add a nice button, something like "Play now", leading to play.railisland.com.
4. Add the possibility to add comments to a model, protected by a Cloudflare
   "only human" test / captcha. Suggest a storage for these comments.

Later in the session: "Change it. Comments should be stored in game D1 - don't add D1
storage and backend to factory." This replaces the first storage answer (a D1 database of
the factory's own).

## Decisions

### Where and how should the new "Play now" button sit in the factory app bar?
| Option | What it means |
|---|---|
| Filled pill, right | Takes the slot of the removed Add-your-model pill: a filled primary-colour pill with a play icon, before Export; the only filled button in the bar. On a phone it shrinks to a round play icon like Export. |
| Filled pill, always labelled | Same, but keeps the "Play now" text on a phone. |
| Outlined pill, right | Same slot, the outlined style the Add-your-model pill had. |
| Banner under the bar | A dismissible strip under the app bar with a Play now link. |

**Answer: Filled pill, right.**

### How should the top-left logo (now going to www.railisland.com) and the Play now button open?
| Option | What it means |
|---|---|
| New tab, both | Like every external link on the site today. |
| Same tab, both | Leaves the factory; Back returns. |
| Logo same, Play new tab | Logo as a home link, the game beside the catalog. |

**Answer: New tab, both.**

### Model comments need storage on Cloudflare (the factory is an assets-only Worker today, no bindings). Where should comments be stored?
| Option | What it means |
|---|---|
| Cloudflare D1 | A SQLite database bound to the factory Worker, one comments table indexed by model id; per-model queries, ordering, moderation flags and counts in plain SQL. Adds a Worker script, a binding and migrations to this repository. |
| Cloudflare KV | One key per model holding its comment list as JSON; eventually consistent, concurrent posts to one model can overwrite each other. |
| Game's backend | Post to the rail-island-webapp backend where game feedback lives; one moderation place, but couples the factory to the game's API and deploys. |
| GitHub Discussions | giscus embed; no storage of ours, but needs a GitHub sign-in instead of a captcha. |

**Answer: Cloudflare D1** - then changed by the user: **"Comments should be stored in game D1 -
don't add D1 storage and backend to factory".** The comments live in the game's D1 database
(`railisland-db`, bound as `DB` to the `rail-island` Worker of rail-island-webapp) and are
written and read through routes of the game's Worker; the factory stays an assets-only Worker
with no script and no bindings.

### Who can comment and what does a comment carry?
| Option | What it means |
|---|---|
| Name + text, no account | Required display name and text after the Turnstile check; no e-mail, no sign-in. |
| Text only, anonymous | Just the text, shown as "Anonymous". |
| Name + optional e-mail | E-mail kept private so the maintainer can reply to the author; stores personal data (privacy note, deletion on request). |

**Answer: Name + optional e-mail.**

### Comments are now posted from factory.railisland.com to the game's Worker at play.railisland.com. Who may post a model comment?
| Option | What it means |
|---|---|
| Anyone, Turnstile only | No account: a name and an optional e-mail, gated by a Cloudflare Turnstile check that the game Worker verifies. The game's CORS gains a narrow, credential-free POST route allowed only from factory.railisland.com. |
| Signed-in players only | The game's session cookie rides a credentialed same-site request; name and e-mail from the account, no captcha. |
| Both | Signed-in players post as themselves, guests after Turnstile. |

**Answer: Anyone, Turnstile only.**

### How are model comments moderated, now that they live in the game backend?
| Option | What it means |
|---|---|
| Visible at once, game /admin | A comment shows immediately after Turnstile; a new "Model comments" screen in the game's /admin console lists them newest first, with hide and delete. |
| Held, game /admin approves | Every comment is pending until approved. |
| Visible + admin MCP tools | Moderation through new admin MCP tools only. |
| Both /admin and MCP | Visible at once, with both. |

**Answer: Visible at once, game /admin.**

### What does a comment attach to, and can there be replies?
| Option | What it means |
|---|---|
| Model id, flat list | One flat newest-first list per factory model id (all its variants and parameters); no replies. |
| Flat + team replies | Flat list, and a reply marked "Rail Island team" under a comment. |
| Threaded replies | Anyone replies to a comment, one level deep. |

**Answer: "Flat + feedback agent could reply via MCP".** A flat list per model id; the
hourly feedback processor agent (the `process-feedback` skill working through the admin
MCP at `/mcp_admin`) can post a reply under a comment through a new admin MCP tool. Only
that reply path exists; visitors cannot reply.

### How does the feedback processor agent come to model comments, and does anyone get mailed?
| Option | What it means |
|---|---|
| Agent reads new ones; mail on reply | Each hourly pass lists the comments it has not seen yet (a seen mark per comment) and may reply, fix a model on a factory PR, or leave it. When it replies and the author left an e-mail, the Worker mails them the reply from agent@railisland.com. No mail to the maintainer per comment; /admin shows them. |
| Agent reads; no mail | Same pass; replies only on the model page. |
| Only when asked | The agent sees a comment only when the maintainer sends it from /admin. |

**Answer: Agent reads new ones; mail on reply.**

### How do comments appear on the factory's model page?
| Option | What it means |
|---|---|
| Section below details | A "Comments (n)" section at the bottom of the model page: the form (name, optional e-mail marked "never shown", text up to 2,000 characters, Turnstile) and the list newest first with agent replies indented under their comment. Loaded in the browser only, not in the prerendered HTML. No counts in the list views. |
| Section + counts in lists | As above, plus a count on cards and table rows. |
| Collapsed behind a button | A "Comments (n)" button that opens the section. |

**Answer: Section below details.**

### Which models can be commented on?
| Option | What it means |
|---|---|
| All, drafts included | Catalog models and Workshop drafts alike; a draft's comments stay when it is confirmed (same id). |
| Confirmed catalog models only | Workshop drafts show no comment section. |

**Answer: All, drafts included.**


## High-level plan

1. **App bar (factory only, independent).** The logo links to www.railisland.com in a new
   tab. The "Add your model" pill and its plus icon go; the footer's GitHub link stays as
   the way to the repository. A filled primary-colour "Play now" pill with a play icon
   takes the freed slot before Export and opens play.railisland.com in a new tab; under
   600 px it shrinks to a round icon button like Export. The site's app bar documentation
   follows. This can ship before everything else.
2. **Comment backend (game repository).** A D1 migration adds the comments table. The
   game Worker gains a public read route (all visible comments of one model id, wildcard
   CORS like the other public reads, briefly cacheable) and a post route that only
   factory.railisland.com may call (credential-free CORS for that origin): it checks the
   Turnstile token with Cloudflare's siteverify, applies a per-IP rate limit, checks the
   lengths and the model id's shape, and stores the comment as visible. The Turnstile
   secret is a Worker secret. The game's documentation gains a page for model comments and
   the table's entry in its schema document.
3. **Moderation and the agent (game repository, after 2).** The `/admin` console gains a
   "Model comments" screen: every comment newest first with its model (linked to its
   factory page), name, e-mail, text and state; hide, show again and delete. The admin MCP
   gains tools to list the comments the agent has not seen, mark them seen, and post a
   reply under one; posting a reply to a comment whose author left an e-mail makes the
   Worker mail them the reply from agent@railisland.com in the existing agent-mail format.
   The `process-feedback` skill's hourly pass gains a step that reads new comments and
   replies, opens a factory fix, or leaves them; its documentation follows.
4. **Comment section (factory, after 2 is deployed).** Every model page, Workshop drafts
   included, ends with a "Comments (n)" section loaded in the browser from
   play.railisland.com: the list newest first with agent replies indented under their
   comment and marked as the Rail Island agent, and the form - name, optional e-mail
   ("never shown, only for a reply"), text up to 2,000 characters and the Turnstile
   widget. A new comment appears at the top after posting. When the game API cannot be
   reached the section says comments are unavailable; the rest of the page is untouched.
   The prerendered HTML, the SEO pages and the list views carry no comments. The site's
   documentation gains the section and the dependency on the game's API.

## Database and persistent storage

**Game D1 `railisland-db`, new table `model_comments`** (a migration in
rail-island-webapp; the factory stores nothing). Following that database's conventions:
epoch-millisecond times, no foreign keys.

| Column | Type | Null | Holds |
|---|---|---|---|
| `id` | TEXT | PK | 32-hex GUID minted at write, like `feedback.id` |
| `model_id` | TEXT | no | the factory design id (also a draft's id; ids are never renamed) |
| `parent_id` | TEXT | yes | the comment an agent reply answers; NULL for a visitor's comment. One level only |
| `author` | TEXT | no | `guest` or `agent` |
| `name` | TEXT | no | the shown name, 1-60 characters; "Rail Island agent" on a reply |
| `email` | TEXT | yes | the author's optional address; never returned by the public route |
| `body` | TEXT | no | plain text, 1-2,000 characters, shown escaped with line breaks kept |
| `status` | TEXT | no | `visible` or `hidden`; delete removes the row (and its replies) |
| `created_at` | INTEGER | no | when it was posted |
| `ip_hash` | TEXT | yes | SHA-256 of the client IP with a server-side salt, for abuse review; NULL on replies |
| `country` | TEXT | yes | Cloudflare's country code of the request, for the console |
| `seen_at` | INTEGER | yes | when the feedback agent marked it seen; NULL = new for the agent |
| `mailed_at` | INTEGER | yes | on a reply: when its mail to the comment's author was sent |

Indexes: `(model_id, created_at)` for the per-model read; `(seen_at)` for the agent's
"new" list; `(created_at)` for the console listing.

- **Writers**: the public post route (guest comments), the admin MCP reply tool (agent
  replies), the `/admin` screen and the MCP (status, seen mark, delete).
- **Readers**: the public read route (visible rows of one model, without `email`,
  `ip_hash`, `country`, `seen_at`, `mailed_at`), `/admin`, the admin MCP.
- **Lifetime**: kept until deleted by the maintainer; a hidden comment stays hidden. An
  author's request to remove their e-mail or comment is a delete in `/admin`.
- **Migration of existing data**: none; the table starts empty.

Not storage: the per-IP rate limit uses a Workers rate-limit binding (counters only, like
`VIEW_LIMITER`); the Turnstile secret is a Worker secret; the Turnstile site key is a
public constant in the factory site.

## Architecture decisions

- **The game backend owns comments; the factory stays assets-only.** The user's choice:
  the factory Worker keeps no script and no bindings, and its deploy and credentials do
  not change. The game Worker already has D1, rate limits, mail, the admin console and the
  agent's MCP, so moderation and replies reuse them. The cost is a cross-origin dependency
  of the factory on play.railisland.com.
- **Anonymous posting behind Turnstile, no game session.** Factory visitors need no game
  account. Requests are credential-free: the game's session cookie is never sent or read
  by the comment routes, so the CORS allowance for factory.railisland.com cannot be used
  to act as a signed-in player.
- **Visible at once, moderated afterwards.** Turnstile plus a rate limit is the gate; the
  maintainer hides or deletes in `/admin`. Chosen over a review queue for liveliness.
- **One flat list per model id, replies only from the agent.** The model id is the stable
  key the game already relies on; variants and parameter combinations share one list. A
  single optional parent level holds agent replies; visitors cannot reply.
- **Loaded in the browser, not prerendered.** Comments change between deploys and the
  factory build must stay deterministic, so the static pages never contain them.

## Weaknesses and risks

- **Spam that passes Turnstile is public until hidden.** Likely low on a niche site; cost
  is embarrassment. Mitigation: rate limit per IP, plain text only (no links rendered as
  links), the agent's hourly pass sees every new comment and can flag it.
- **Personal data.** Optional e-mails are personal data in the game's database. The form
  states what the e-mail is for and that it is never shown; the public route never returns
  it; deletion is by hand on request. The game's privacy text should mention it.
- **Cross-origin dependency.** If play.railisland.com is down or its API changes, the
  section shows "unavailable"; the catalog is unaffected. The two deploys must be ordered:
  game routes first, factory section second.
- **Factory local and branch builds.** A branch deploy of the factory is served on
  factory.railisland.com and talks to production comments; a local dev server would need
  Turnstile's test keys and the localhost origin allowed, or a switch to the game's `dev`
  environment. Open question: which game environment the factory's dev server uses.
- **Secrets in the game's configuration.** The game's wrangler file keeps several keys
  as plain `vars`; the Turnstile secret must be added as a Worker secret, not a var.
- **Agent replies are public and signed as an AI agent.** A wrong reply is visible on the
  model page and mailed; the console's hide applies to replies too.
- **Two repositories, one spec.** This spec lives in the factory; the game side should
  reference it from its own documentation so the backend work is found there.

## Out of scope

- Comment counts in the catalog's cards and table rows.
- Signed-in game players commenting as themselves; visitor replies and threads.
- Editing a comment after posting; votes or reactions.
- Comments inside the game itself.
- Rich text, links or images in comments.
- A self-service way for an author to delete their own comment.
