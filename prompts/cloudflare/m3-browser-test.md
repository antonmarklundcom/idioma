# M3: the browser test on the packaged Worker (Opus 5.6, cloud)

Repository antonmarklundcom/idioma-cf, branch from `main` after M2. Read `prompts/cloudflare/README.md` and `docs/CLOUDFLARE-PLAN.md`, section 2, first.

**Goal.** `npm run test:e2e` walks all three language paths on the Worker that would be deployed, with D1, and reaches nothing outside this machine.

**Do**
1. Run the file made by `wrangler deploy --dry-run --outdir` in Miniflare with a local D1, all migrations, and the static files. Not `next start`.
2. The invented outside world (`tests/support/fakeOutsideWorld.cjs`) becomes the `outboundService` of Miniflare: Google sign-in, Gemini, the voice. **Any other address fails
   the run.** `embarazo-app/test/d1/loginWorld.ts` has an invented Google with signed answers.
3. The tests read and write the same D1 through Drizzle. The second server with a shorter invite list becomes a second Worker on the same database.
   Settings such as `AUTH_URL` come from the configuration that is deployed, never invented by the test: without `AUTH_URL` nobody can sign in, and the test must notice.
4. After each page and at the end: no failed query and no uncaught error in the Worker's log.
5. Add: a complete Google sign-in with a new account; one with an account that existed before; an address that is not invited; an address Google has not confirmed; a person taken
   off the list while signed in; finishing an 11-word lesson; a forced error of the tutor; the service worker with `/offline` when the server is gone.
6. Remove what only served the old test (`neonServer.ts`, PGlite) unless M4 uses it; leave PGlite in place for M4 if M4 has not been merged.

**Files.** `tests/e2e/*`, `tests/support/*`, `package.json`, `README.md` (only the part on checks). App code only to repair a real error; name each one.

**Done when**
- Every check that existed before M1 (61 on 30 December) is still there and passes on the Worker, plus the new ones.
- A test that calls `https://example.com` on purpose fails the run. An error put into one query on purpose is found.
- It passes twice in a row.
- You have looked at the screenshots of the Swedish path yourself, and they match the old app.
