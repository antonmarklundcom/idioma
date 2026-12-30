# M5: one command for the test and the live version (Sonnet 5.6, cloud)

Repository antonmarklundcom/idioma, branch from `cloudflare` after M2. Read `prompts/cloudflare/README.md`, `docs/CLOUDFLARE-PLAN.md`, sections 3 and 4, and in `embarazo-app`
`scripts/stage-common.mjs`, `scripts/live-setup.mjs` and `prompts/cloud/laptop-2-live.md` first. Keep it much smaller: no mail, no R2, no queue.

**Goal.** The owner runs `npm run cf:setup -- test` or `-- live` in his own window and gets a finished Worker and database. In this phase nothing reaches Cloudflare.

**Do**
1. `wrangler.test.jsonc` and `wrangler.live.jsonc`: Worker and database `idioma-test` and `idioma-live`, `placement` `{ "region": "aws:us-east-1" }`, `workers_dev` and `preview_urls` off,
   `invocation_logs` off, the list of required secrets from section 4. `[DATABASE_ID]` and `[DOMAIN]` are filled into a copy that git ignores.
2. `scripts/cf-setup.mjs`: looks first and shows the plan, asks for one yes, makes only what is missing (`--location enam`), applies migrations, builds, deploys. Makes `AUTH_SECRET` by itself. The
   others are typed or pasted in the window without being shown. `--plan` only looks. `--fresh-database` makes another, empty database with a number in its name, for M8. It deletes nothing.
3. It refuses: a checkout with changes, `test` with the live configuration or the other way round, a required secret that is missing, an empty `INVITED_EMAILS`.
4. It gives the Worker no address. The domain is added by hand in the panel, so that a mistake cannot open the app.
5. `npm run cf:export -- <test|live>` saves an export outside the repository; `npm run cf:deploy -- <test|live>` makes an export, applies migrations, deploys, and says how to go back.
6. `docs/CLOUDFLARE-SETUP.md` replaces the Vercel part of `docs/SETUP-CHECKLIST.md`: one page, numbered, one click a line. Also: how to invite or remove somebody.

**Files.** The ones named here, `.gitignore`, `package.json`, tests. No app code.

**Done when**
- With an invented Wrangler (as in `embarazo-app/scripts/stage-setup.test.ts`): from nothing to ready; stopped in the middle and run again; everything there already; wrong target; missing secret.
- No test output, error or file contains a secret. A test compares the two configuration files and fails when one has something the other lacks.
