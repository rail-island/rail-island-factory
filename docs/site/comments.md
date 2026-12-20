# Model comments on the site

**Covers** - the Comments section that ends every model page: where the comments live
(the game's API, not the factory), what the section shows, the form and its Turnstile
human check, the states it can be in, configuration for production and a dev server.
**Code** - `src/CommentsPanel.tsx`, `src/modelComments.ts`, `src/ModelDetail.tsx`,
`src/factory.css` (`factory-comments`), `test/modelComments.test.ts`
**See also** - [catalog-site.md](catalog-site.md) (the model page), [workshop.md](workshop.md)
(drafts), [../guide/deploy.md](../guide/deploy.md), the spec
[../specs/2026-12-06-app-bar-and-comments.md](../specs/2026-12-06-app-bar-and-comments.md),
and in rail-island-webapp `docs/backend/model-comments.md` (the API, storage,
moderation and the agent)

## Where they live

The factory stores nothing: it stays an assets-only Worker. The comments are rows in
the game's D1 database, read and posted through the game's Worker at
`https://play.railisland.com/api/model-comments/<model id>` (`COMMENTS_API`,
`commentsUrl` in `src/modelComments.ts`), cross-origin and without cookies. The game
answers the read to any origin and the post only to `https://factory.railisland.com`
and a local dev server. Hiding and deleting happen in the game's `/admin` console
(Model comments); the game's hourly feedback agent reads new comments and may reply.

A comment belongs to the model id, so all its variants and parameter values share one
list; a draft or an inbox model has its own list, kept when it is confirmed (the id does
not change).

## The section

`CommentsPanel` is the last thing in the model page's right column, under the tabs, on
every model page. It is rendered by the app in the browser only - the prerendered
pages ([seo-pages.md](seo-pages.md)) carry no comments, and nothing about comments is
written by the build, which stays deterministic.

- **Heading** "Comments (n)", n the number of comments once loaded.
- **The list**, newest first: the name, the date (`YYYY-MM-DD`, UTC) and the text as
  plain text (newlines kept, nothing is a link). The Rail Island agent's replies sit
  indented under the comment they answer, oldest first, with an "AI agent" badge.
- **The form**: Name (required, 60 characters), E-mail (optional, 200, "never shown -
  only to mail you a reply"), Comment (required, 2,000, with a counter), the Turnstile
  widget, **Post comment** and "Comments are public. Please be kind."

States: "Loading the comments..." while the read is in flight; "No comments yet. Be
the first." for an empty list; "Comments are unavailable right now." when the game's
API cannot be reached or answers an error - the form is hidden then and the rest of the
page is untouched; "Commenting is not open yet." in place of the form when the build
has no Turnstile site key.

## Posting

The Turnstile script (`challenges.cloudflare.com`, explicit rendering) loads only when
the visitor first focuses a field of the form, then renders its widget in the dark
theme. **Post comment** checks the fields first (`draftProblem`) and that the check has
produced a token, then posts `{ name, email, text, token }`. On success the comment
goes to the top of the list at once, the text is cleared (name and e-mail stay for a
second comment) and the widget resets - a token is good once. A refusal is shown under
the form in plain words (`postErrorMessage`): a failed human check, too many comments
from the connection (the game allows 3 a minute and 20 an hour per IP), commenting not
available (the game has no Turnstile secret), a field the game refused, or the server
not reached. Nothing the visitor typed is stored in the browser.

## Configuration

| Setting | Where | Value |
|---|---|---|
| `VITE_TURNSTILE_SITE_KEY` | build environment; `deploy.yml` passes the repository variable `TURNSTILE_SITE_KEY` | the public site key of the Turnstile widget (Cloudflare dashboard, hostnames `factory.railisland.com` and `localhost`). Without it a production build shows the comments but no form; `pnpm dev` uses Cloudflare's always-pass test key `1x00000000000000000000AA` |
| `VITE_COMMENTS_API` | build environment | another game Worker to talk to, e.g. a local `http://localhost:5173` whose `.dev.vars` holds Turnstile's always-pass test secret. Default `https://play.railisland.com` |
| `TURNSTILE_SECRET_KEY` | the game Worker's secrets | the widget's secret; see the game's docs |

A dev server against production can read but not post: production's secret rejects the
test key's tokens.
