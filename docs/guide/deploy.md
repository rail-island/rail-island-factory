# Deploy

**Covers** - how factory.railisland.com is hosted, the GitHub Actions workflows
that build and deploy it, and the Cloudflare credentials they need.
**Code** - `wrangler.jsonc`, `.github/workflows/deploy.yml`, `.github/workflows/test.yml`
**See also** - [setup-and-build.md](setup-and-build.md), [../site/catalog-site.md](../site/catalog-site.md)

## The Worker

`wrangler.jsonc` declares one **assets-only** Worker, `rail-island-factory`: no
script, no bindings, no vars. It serves `dist/` - the site plus the generated
models it lists - on the custom domain `factory.railisland.com`, which wrangler
provisions on deploy, and - `workers_dev: true` - on the account's implicit
`rail-island-factory.<subdomain>.workers.dev` address too (wrangler would
otherwise switch that off because `routes` is set). Every page is a prerendered file (`/model/<id>/` is
`model/<id>/index.html`, [../site/seo-pages.md](../site/seo-pages.md));
`not_found_handling: 404-page` answers any other path with `404.html` and a 404
status (the app, marked `noindex`).

The build emits `dist/_headers` (`ASSET_HEADERS` in `vite.config.ts`), which
wrangler applies to the responses and does not serve: it allows any origin on
`/parade.json`, which railisland.com reads in the browser, and caches the parade's
images under `/parade/img/` for a year, immutable - their names carry a hash of what
shapes them ([../site/train-parade.md](../site/train-parade.md)).

There is one environment. The site is public and has no sign-in.

## Workflows

| Workflow | Runs on | Does |
|---|---|---|
| `deploy.yml` | push to `master`, or by hand on any branch | restores the last `export/` from the Actions cache, `pnpm build`, then `wrangler deploy` ([build-cache.md](build-cache.md)) |
| `test.yml` | by hand only, on any branch | `pnpm typecheck`, then `pnpm test` - or `pnpm test:full` when the run's `suite` input says `full` - even if the typecheck failed ([setup-and-build.md](setup-and-build.md), "Quick and full") |

Pushes to `master` run only the deploy: the tests are not run there, so run
`pnpm typecheck` and `pnpm test` locally before landing a change, or dispatch
`test.yml` by hand. Tests never gate the deploy. A
dispatch of `deploy.yml` against a `claude/*` branch puts that branch on the
site - the way to look at a change before it reaches `master`.

Both use Node 22 and the pnpm that `packageManager` in `package.json` pins
(`pnpm/action-setup` reads it there; giving the action a `version:` as well makes
it fail with "Multiple versions of pnpm specified"), `pnpm install --frozen-lockfile`, and cancel an
in-flight run when a newer one starts.

## Credentials

Two repository secrets, the same pair `rail-island-webapp` uses (one Cloudflare
account):

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN` - needs **Workers Scripts: Edit** on the account and
  zone-scoped **Workers Routes: Edit** over `railisland.com`. Without the second
  the upload succeeds and then fails on `/zones/<id>/workers/routes` with
  `Authentication error [code: 10000]`.

They are added by hand in the repository's *Settings > Secrets and variables >
Actions*.

One repository **variable** (not a secret - it is public), in the same place:

- `TURNSTILE_SITE_KEY` - the comments' Turnstile site key, passed to `pnpm build` as
  `VITE_TURNSTILE_SITE_KEY` ([../site/comments.md](../site/comments.md)). Unset, the
  model pages show the comments without the form.

The comments themselves are not the factory's: the model pages read and post them
through the game's Worker at play.railisland.com, so this Worker stays assets-only.
