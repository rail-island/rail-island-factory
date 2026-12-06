# App bar links and model comments

Spec: docs/specs/2026-12-06-app-bar-and-comments.md
Date: 2026-12-06
Status: implemented
Area: rail-island-factory (app bar, model page, deploy workflow); rail-island-webapp (Worker API, D1 migration 0051, /admin, admin MCP, process-feedback skill)

## What was done

Two repositories, one branch name in each: `claude/app-bar-and-comments-f8432a`.

**Factory (this repository).**
- App bar (`src/App.tsx`, `src/factory.css`): the logo links to www.railisland.com; the
  "Add your model" pill and its plus icon are gone; a filled primary-colour **Play now**
  pill with a play triangle opens play.railisland.com. Every link opens a new tab; under
  600 px Play now is a round icon like Export. The footer's GitHub link stays.
- Comments section (`src/CommentsPanel.tsx`, `src/modelComments.ts`, end of
  `src/ModelDetail.tsx`): on every model page, drafts included. It loads the list from
  `https://play.railisland.com/api/model-comments/<id>` and shows agent replies indented
  with an "AI agent" badge. The form has name, optional e-mail, a 2,000-character text and
  Turnstile, which loads on first focus. If the API is unreachable, the section says so.
  If the build has no site key, the list shows without the form.
- `deploy.yml` passes the repository variable `TURNSTILE_SITE_KEY` to the build as
  `VITE_TURNSTILE_SITE_KEY`.
- Docs: `docs/site/catalog-site.md` (app bar), new `docs/site/comments.md`,
  `docs/guide/deploy.md`, `docs/README.md`.
- Tests: `test/modelComments.test.ts` covers the URL, the list and post parsing, the
  form's checks, each refusal's wording, and the app bar's links.

**Game (rail-island-webapp).**
- Migration `0051_model_comments.sql` (renumbered from 0050 when the game's master took 0050 for videos) adds the `model_comments` table and its three
  indexes, as the spec's storage section describes. Its hash is pinned in
  `test/fixtures/migrations.json`.
- `worker/modelComments.ts` provides the routes:
  - public, cookie-free `GET` (wildcard CORS, 15 s cache);
  - `POST` and `OPTIONS`, allowed only from factory.railisland.com and localhost. A post
    goes through an origin check, the body checks, `COMMENT_LIMITER` (3 a minute), the
    Turnstile `siteverify` check and an hourly cap of 20 per IP hash counted in D1;
  - admin list, hide, show and delete;
  - the three admin MCP tools `modelComments`, `markModelCommentsSeen` and
    `replyModelComment`. A reply is mailed from `AGENT_MAIL_FROM` when the author left
    an address.

  The routes are registered ahead of the session gate in `worker/index.ts`.
  `COMMENT_LIMITER` is in all three wrangler environments, and `TURNSTILE_SECRET_KEY` is
  typed as a Worker secret.
- The `/admin/model-comments` screen (`src/admin/ModelCommentsView.tsx`,
  `modelCommentColumns.tsx`) adds a nav entry, a route and a stored sort.
- The `process-feedback` skill gains step 7c (read new comments, reply, factory PR,
  mark seen, never hide) and a part in the operator mail.
- Docs: new `docs/backend/model-comments.md`, plus `d1-schema.md`, `admin-app.md`,
  `mail.md`, `tooling/mcp-admin.md`, `tooling/feedback-processor.md` and `docs/README.md`.
- Tests: `test/modelCommentsWorker.test.ts` (20 tests over a real migrated SQLite:
  origin, Turnstile, limits, hidden rows, no address leak, console auth, agent tools,
  mail, entry routing, limiter config). `test/routes.test.ts` and `test/adminGrid.test.ts`
  are extended.

**Checks.**
- Factory: `pnpm typecheck` clean; `pnpm test` 168 files and 3,619 tests passed;
  `pnpm build` (see the final report).
- Game: `pnpm typecheck` clean; `pnpm test` (see the final report).
- No browser was driven: the factory's rules ask for headless checks only, so the app
  bar and the comments section were not seen rendered.

## How to test

**Automated coverage.** None end to end. The factory has no E2E framework, and the
game's Playwright suite (`pnpm e2e`) drives the game, not the factory site. The contract
is covered on both sides by unit and Worker tests:
- `pnpm test test/modelComments.test.ts` in the factory;
- `pnpm test test/modelCommentsWorker.test.ts test/routes.test.ts test/adminGrid.test.ts`
  in the game.

**Setup.**
1. Game: copy `.dev.vars.example` to `.dev.vars`. It now carries Turnstile's
   always-pass secret `1x0000000000000000000000000000000AA`.
2. Game: run `wrangler d1 migrations apply railisland-db --local`, then `pnpm dev`
   (the game on `http://localhost:5173`).
3. Factory: run `VITE_COMMENTS_API=http://localhost:5173 pnpm dev`. The dev server uses
   the always-pass site key `1x00000000000000000000AA`.
4. For the console, sign in to the game as the local dev user (an admin).

**Steps.**
1. Open the factory site. The app bar shows the logo, the title, a filled **Play now**
   and **Export**. There is no "Add your model".
2. Click the logo: www.railisland.com opens in a new tab. Click **Play now**:
   play.railisland.com opens in a new tab.
3. Narrow the window below 600 px: Play now and Export become round icons.
4. Open any model, for example `/model/proc-vehicle-tatra-t3/`, and scroll to the end
   of the right column. "Comments (0)" and "No comments yet. Be the first." show.
5. Click into Name. The Turnstile widget appears and passes at once with the test key.
6. Press **Post comment** with Name empty. "Enter your name." shows.
7. Type Name "Jana", leave E-mail empty, type a two-line comment and press
   **Post comment**. The comment shows at the top with today's date and both lines,
   "Thank you - your comment is posted." shows, the text box empties, and the counter
   reads "Comments (1)".
8. Reload the page. The comment is still there, loaded from the game.
9. In the game, open `/admin/model-comments`. The comment is listed with its model link,
   status `visible` and agent state "not seen yet".
10. Press **Hide**, then reload the factory page. The comment is gone.
11. Press **Show** in the console. The comment is back.
12. Through the admin MCP (or `callModelCommentTool` in a scratch test), call
    `replyModelComment {commentId, text: "Thanks!"}`. The reply appears indented under
    the comment with the "AI agent" badge.
13. Press **Delete** in the console and confirm. The comment and its reply disappear
    from both places.

**Also worth trying.**
- Post four comments within a minute from one IP on a deployed Worker: the fourth gets
  "Too many comments from your connection". Locally there is no limiter binding; the
  hourly cap of 20 applies.
- Enter "nope" as the e-mail: "The e-mail address does not look right."
- Stop the game's dev server and reload a model page: "Comments are unavailable right
  now.", no form, and the rest of the page works.
- Post with an e-mail, then reply through MCP with `subject`. Without `RESEND_API_KEY`
  and with `DEV_LOGIN_ENABLED=true`, the mail is logged to the Worker console.
- Remove `TURNSTILE_SECRET_KEY` from `.dev.vars`: posting answers "Commenting is not
  available right now." and reading still works.

## What is missing

Nothing in the spec is left out, except one thing outside the code. Going live needs
three manual steps:
1. Create the Turnstile widget in the Cloudflare dashboard, with hostnames
   factory.railisland.com and localhost.
2. Set `TURNSTILE_SECRET_KEY` with `wrangler secret put` on the game's environments.
3. Set the factory repository variable `TURNSTILE_SITE_KEY`.

The game's migration also has to be applied to each D1 database, and the game released
before the factory section can post.

## Known problems

- The spec makes the site key a public constant in the factory site. It is a build
  variable instead, from the repository variable `TURNSTILE_SITE_KEY`, so turning
  comments on needs no code change. Without it a production build shows the list but no
  form.
- A factory dev server talking to production can read comments but not post: the test
  key's tokens fail production's secret. Posting needs a local game Worker.
- When an author answers the agent's reply mail, the answer reaches the assistant inbox
  without a feedback tag, so the processor's inbox step does not match it.
- The post route accepts any well-formed model id; it does not check that the id exists
  in the factory catalog.
- The public read is cached for 15 s. Another browser can see a fresh comment, or a
  hide, up to 15 s late.
- The game's Worker allows `http://localhost:*` and `http://127.0.0.1:*` as posting
  origins in every environment, production included. Turnstile still gates every post.
- `catalog-site.md` is at 590 lines, close to the 600-line cap. The comments went to
  their own document.

## Recommended follow-ups

- Create the Turnstile widget and set the secret and the repository variable, so
  comments can be posted on production.
- Have the processor's inbox step recognise answers to comment reply mails, for example
  by a `[#c-<id8>]` subject tag.
- Check the posted model id against the catalog (`catalog.json`) in the game Worker, so
  a script cannot comment on ids that do not exist.
- Add a comment count to the catalog's cards and table rows. The spec defers this.

## Changelog

- The Rail Island logo on the factory site now opens www.railisland.com.
- A new **Play now** button on the factory site opens the game.
- The "Add your model" button is gone; the GitHub link in the footer remains.
- Every model page on the factory site now has a Comments section. Anyone can leave a
  comment after a quick human check, and the Rail Island agent may reply.
