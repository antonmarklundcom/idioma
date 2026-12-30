# M1: the app as a Worker, signed out (Opus 5.6, cloud)

Repository antonmarklundcom/idioma. Read `prompts/cloudflare/README.md` and `docs/CLOUDFLARE-PLAN.md`, sections 2 to 4, first.
If the branch `cloudflare` does not exist, make it from `claude/cloudflare-plan` (bring in `main` first if it is newer).

**Goal.** The whole app is packaged as a Cloudflare Worker and runs in the local Workers runtime for somebody who is not signed in. The database is
still Neon in the code; nothing calls it here.

**Do**
1. **First commit, before any other push:** `vercel.json` with `"git": { "deploymentEnabled": false }`. Push, wait three minutes, and check with
   `gh api repos/antonmarklundcom/idioma/deployments` that no new deployment exists. If one does: stop and tell the owner.
2. Next and `eslint-config-next` to the newest 16.5.x (at least 16.5.2). Add `@opennextjs/cloudflare` 1.21.2 and `wrangler` 4.176.2 as development tools, exact versions.
3. `output: 'standalone'` when building for the Worker (a variable, as `embarazo-app/next.config.ts` does). Take `deploy-migrate` out of `npm run build`.
4. `open-next.config.ts` as in `embarazo-app`. `wrangler.jsonc` for local use only: invented database id, `nodejs_compat`, `global_fetch_strictly_public`,
   `workers_dev` and `preview_urls` off, `migrations_dir` `migrations/d1`, `invocation_logs` off.
5. `scripts/worker.mjs` with `build` and `serve`, a short version of `embarazo-app/scripts/app-worker.mjs`: Next build, service worker, adapter with
   `--skipNextBuild`, page store (`populateCache local`), `_headers`, dry run, size check at 20 MB. Remove real keys from the environment of the build.
6. `_headers`: the general headers of `next.config.ts` for every file; `sw.js` with `no-cache, no-store, must-revalidate` and `Service-Worker-Allowed: /`;
   the manifest revalidated; `/_next/static/*` for a year.
7. Remove `src/proxy.ts`. New `src/lib/pageGuard.ts`: `requireLearner()` (not signed in: `/`; no language chosen: `/onboarding`) and `requirePerson()`.
   Use it in **every** page under `src/app/(app)`. These lean on the proxy today: `dashboard`, `settings`, `live`, `lesson/practice` (no check of their own),
   `history` and `history/[sessionId]` (no language check). `onboarding` and `onboarding/welcome` need `requirePerson`. A layout is not enough: it does not run again when the
   learner moves between pages. `/admin` sends a stranger to `/` and a learner to `/dashboard`.
8. A test that lists all pages and API routes from the file system and fails when one has no check. `/`, `/offline` and `/api/auth` are the exceptions, by name.

**Files.** `package.json`, `package-lock.json`, `vercel.json`, `next.config.ts`, `open-next.config.ts`, `wrangler.jsonc`, `.gitignore`, `scripts/worker.mjs`,
`src/proxy.ts` (deleted), `src/lib/pageGuard.ts`, `src/app/**/page.tsx`, tests. No change to what a page shows.

**Done when**
- `npm run worker:build` and `npm run worker:serve` work without a Cloudflare login, and the size is under 20 MB.
- Signed out, on the Worker: `/` and `/offline` open; every other page ends at `/`; every API route except `/api/auth` answers 401; an unknown address 404.
- `/`, `/sw.js` and `/manifest.webmanifest` have the security headers; `sw.js` is not cached.
- `npm audit --omit=dev` is 0, or each finding is explained.
- All checks of the README, and the old browser test on Node, still pass.
