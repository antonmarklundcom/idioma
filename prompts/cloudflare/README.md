# Prompts for the Cloudflare version

The plan is [docs/CLOUDFLARE-PLAN.md](../../docs/CLOUDFLARE-PLAN.md). It wins over every older document here. Order: M1, M2, M3, M4 and M5
(these two may run beside M3), M6, M7, M8. Then B1 to B6. The older files in `prompts/` are replaced by B2 to B6; do not run them.

## Rules for every phase

- Read `AGENTS.md`, the plan, this file and your own prompt. Read the Next.js guide in `node_modules/next/dist/docs/` before you touch framework code.
- M1 to M6: branch `cf/<phase>` from `cloudflare`, one pull request **into `cloudflare`**. Never into `main`: `main` deploys to the family.
  From B1 on: branch from `main`, pull request into `main`.
- When your "Done when" list is met and every check is green on the exact commit, merge your own pull request into `cloudflare`. A pull request
  into `main` waits for the owner's yes.
- `[skip ci]` in every commit message. Run every check yourself: `npm run typecheck`, `npm run lint`, `npm test`, `npm run lessons:validate`,
  `npm run lessons:qa`, the build, and `npm run test:e2e` when a screen or a route changed (from M3 on it runs on the Worker).
- This repository is **public**. No e-mail address, key, account id, database id, domain or real data in files, commits or pull requests.
- Invented data only, except in M7 and M8. No deploy, no Cloudflare resource, no paid call, no live database, except where M7, M8 or the owner says so.
- Never weaken, skip or delete a test to make it pass. Never call something done that you have not seen work.
- A page that answers 200 can still have failed. Check what it shows, and that the Worker's log has no failed query.
- Texts in Swedish, Spanish and English together (`tests/i18n.test.ts`). Nothing under 14 px, no tap target under 44 px.
- Opus 5.6 for hard phases, Sonnet 5.6 for the simple ones, as the plan's table says. Never Fable. Codex only when the owner asks.
- `embarazo-app` is private. Read it for how things were done. Copy only general technical code, never names, addresses or texts from it.
- Start again safely: look at what exists on your branch and go on from the first point that is not met.
- End with: what changed, each check with its result, what is not done or not proven.
