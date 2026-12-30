# M5: the page and the safety check for test and live (Sonnet 5.6, cloud)

Repository antonmarklundcom/idioma-cf, branch from `main` after M2. Read `prompts/cloudflare/README.md`, `docs/CLOUDFLARE-PLAN.md`, sections 3 and 4, and in `embarazo-app` `wrangler.live.jsonc` and
`prompts/cloud/laptop-2-live.md` first. No setup program: one page of commands and one small script. In this phase nothing reaches Cloudflare.

**Goal.** In M7 and M8, Claude and the owner make a version in half an hour from one page, and a mistake is stopped before it does harm.

**Do**
1. `wrangler.test.jsonc` and `wrangler.live.jsonc`: Worker and database `idioma-test` and `idioma-live`, `placement` `{ "region": "aws:us-east-1" }`, `workers_dev` and `preview_urls` off, `invocation_logs` off, the plain
   setting `AUTH_URL`, the list of required secrets from section 4. `[DATABASE_ID]` and `[DOMAIN]` are filled into a copy that git ignores.
2. `scripts/cf.mjs` with three commands, each for `test` or `live`:
   - `check`: refuses a checkout with changes, the wrong Worker or database for the target, a missing or wrong `AUTH_URL`, a required secret that is not there, a place that is not filled in. It says names, never values.
   - `export`: saves the database outside the repository.
   - `deploy`: `check`, `export`, migrations, build, deploy, and one line on how to go back.
3. An empty `INVITED_EMAILS` cannot be seen from outside once it is a secret. The page tells the owner to look, and `/admin` already shows whether the list is active.
4. `docs/CLOUDFLARE-SETUP.md`: one page, numbered, one step a line. Database with `--location enam`, the keys with `wrangler secret put` in the owner's window, `check`, `deploy`, then the address by hand in the panel. How to
   invite and remove somebody. It replaces the Vercel part of `docs/SETUP-CHECKLIST.md`.

**Files.** The ones named here, `.gitignore`, `package.json`, tests. No app code.

**Done when**
- Tests for `check`: right, wrong target, missing `AUTH_URL`, missing secret, place not filled in, checkout with changes. No output contains a value.
- A test compares the two configuration files and fails when one has something the other lacks.
- `docs/CLOUDFLARE-SETUP.md` has been read once from top to bottom by a fresh reader who could say what to do at each line.
