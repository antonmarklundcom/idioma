# B6: one kind reminder a day (Opus 5.6, cloud)

Repository antonmarklundcom/idioma-cf, branch from `main`, after B5. Read `prompts/cloudflare/README.md`, ROADMAP.md, section 5.3 (**only P5.2**), and PLAN.md 7.2 on what the service worker must not do.

**Different on Cloudflare**
- ROADMAP's timer inside the server does not exist on Workers. Use a **Cron Trigger every 15 minutes**: a new `cloudflare/app.mjs` that passes requests to the adapter's Worker and has a `scheduled` handler. `wrangler.*.jsonc` point to it.
- Sending: no package for Node. `embarazo-app/lib/push/vapid.ts` signs with Web Crypto and sends **no content**. The service worker then asks the app for the sentence, or shows a general one when it cannot. No text about a person passes through the push service.
- Only the known push services are called (`embarazo-app/lib/push/endpoints.ts`).
- One generated migration, only adding: `push_subscriptions` as in ROADMAP.
- Claim the reminder of the day in one statement before sending, so that two runs never send twice.
- Keys `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`: made once on the laptop and added as secrets. Without them the switch in Settings is not shown.

**Files.** `cloudflare/app.mjs`, `wrangler*.jsonc`, `src/sw.ts`, new `src/lib/push/*` and routes, Settings, schema and migration, `scripts/cf.mjs`, `docs/CLOUDFLARE-SETUP.md`, `src/lib/i18n.ts`, tests.

**Done when**
- Who gets one is a pure function with tests: off by default, hour and time zone, goal met, streak under 3, already sent, taken off the invite list, clocks changing in Stockholm.
- On the local Worker with an invented push service: at most one a day, also when the job runs twice; an address that answers 404 or 410 is removed; signing out stops it on that phone.
- iPhone: explained that the app must be on the home screen first. On the test version one real iPhone and one real Android got one.
- ROADMAP P5.2 marked as shipped, with a line in 5.7.
