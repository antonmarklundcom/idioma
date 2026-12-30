# Idioma

A language-learning PWA for one family, by invitation only: Paraguayan Spanish (voseo, local
vocabulary) explained in English or in Swedish, and English explained in Spanish. Spoken practice
against a Gemini-powered tutor, listening practice, spaced repetition and lightweight gamification.
It runs on Vercel and Neon's free plans; see [docs/HOSTING.md](./docs/HOSTING.md) for the cost.

**Start here:** [STATUS.md](./STATUS.md) says what works and what is unverified.
[docs/SETUP-CHECKLIST.md](./docs/SETUP-CHECKLIST.md) is the owner's list of clicks.

> **Before touching `src/lib/db/index.ts`:** this app queries Neon over HTTPS
> (`drizzle-orm/neon-http`). Do **not** swap in a TCP Postgres driver — Hostinger cannot route
> IPv6 to Neon and every query will hang. See PLAN.md §3.1 and §6.13.

## Read PLAN.md first

**[PLAN.md](./PLAN.md) is the single source of truth.** It is a self-contained build spec
written so a fresh Claude session (Sonnet 5 / Opus 5) can execute any phase with no other
context. Read the whole thing — especially §11–§16 (learning science, gamification, spaced
repetition, LLM-provider abstraction, cost model, known defects) — before writing code.

## Status

All build phases in PLAN.md are merged and the app is deployed. The current state, the test counts
and what has never been verified against real services are in [STATUS.md](./STATUS.md).

## Runbook

### Local dev

```bash
npm install
cp .env.example .env.local   # fill in real values — see "Owner setup" below
npm run db:migrate           # apply migrations to Neon
npm run db:seed              # language pairs + demo lessons from content/lessons/
npm run dev
```

Migrations reach production automatically (see **Deploy** below); run them locally only against
a database you own.

### Owner setup (Phase 0, one-time, manual — PLAN.md §8)

No code is written for this phase; it's owner-run account setup. Summary (full checklist in
PLAN.md §8 Phase 0):

1. **Vercel**: import `antonmarklundcom/idioma`, production branch `main`. (The project was
   originally planned for Hostinger; PLAN.md still describes that. Vercel is what actually runs.)
2. **Neon**: create a project, copy the pooled connection string → `DATABASE_URL`.
3. **Google project A** ("idioma-free", AI Studio) → `GEMINI_API_KEY`. **Never link a billing
   account to this project** — that permanently kills its Gemini free tier.
4. **Google project B** ("idioma-cloud") → billing enabled (required even for the free Cloud TTS
   allotment) + budget alerts → `GOOGLE_TTS_API_KEY`.
5. **Google OAuth** consent screen (Testing, everyone who is invited added as a test user) + Web
   application client → `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`.
6. `AUTH_SECRET` via `npx auth secret`.
7. All values into **Vercel → Settings → Environment Variables** *and* local `.env.local`.
   Tick **Production** — a variable saved only for Preview does not exist on the live site.
   **Redeploy after any env change**: Vercel bakes them in at build time, so saving alone
   changes nothing.
8. Add `RUN_MIGRATIONS_ON_DEPLOY=true`, **Production only** (see Deploy).
9. Run `npm run db:seed` once, from your own machine, to insert the language pairs and the
   starter lessons. Migrations do not need this — they run on deploy.

### Deploy

Vercel builds from `main` on every push — no manual redeploy for a merge. Env var changes DO
need an explicit redeploy, because Vercel resolves them at build time.

**Migrations run as part of the production build** (`scripts/deploy-migrate.ts`, wired into
`npm run build`). This is gated on `RUN_MIGRATIONS_ON_DEPLOY=true`, which must be set for the
**Production environment only**: previews share the same database, and a preview build applying
a feature branch's migrations would push unreviewed schema changes onto live data. Without the
flag — locally, and in CI, which has no database by design — the step logs that it is skipping
and does nothing.

A failing migration fails the build, so the previous deployment keeps serving instead of new
code meeting an old schema. Check the build log for the `[migrate]` lines.

This exists because the alternative bit us: a merged PR added `users.ui_locale`, the column was
never applied by hand, and since Auth.js uses database sessions the whole app presented as
"there is a problem with the server configuration" at the login screen. Schema and code now
ship together.

### Who gets in

`INVITED_EMAILS` (comma-separated) is the whole answer, together with `OWNER_EMAILS`, and it is
checked on every request:

- Someone on the list can sign in. Someone taken off it is signed out at once; their progress stays.
- With the list **empty**, nobody new can sign in. People who already have an account keep it.
- Addresses in `OWNER_EMAILS` are always let in and always administrators. They get `/admin`: usage,
  models, people and lesson import.

`users.tier` (`'free' | 'premium'`) gates nothing today: conversation is open to everyone invited.
The check stays in `/api/lesson/attempt` for the day a costly real-time mode exists (PLAN.md §15.3).

### Import content

All curriculum is authored by the owner (optionally with Gemini's help via
`content/prompts/curriculum-generation.md`) and imported — the app never generates lesson content
itself. As admin, go to `/admin` and paste/upload a JSON array of lessons matching the
shape in PLAN.md §3.4 (Zod-validated on the way in).

To correct a lesson that is already in the app, tick **Update lessons that already exist**. Lessons
are matched on language path and title, and keep their id, so finished stays finished.

`content/lessons/*.json` holds the real content, 96 lessons:

| File prefix | Path | Levels |
|---|---|---|
| `es-py-en-*` | English speaker → Paraguayan Spanish | A1, A2, B1 (1–36) |
| `es-py-sv-*` | Swedish speaker → Paraguayan Spanish | A1, A2, B1 (1–36) |
| `en-es-*` | Spanish speaker → English | A1, A2 (1–24) |

Each was generated from the matching map in `content/curriculum/` and validated with
`npm run lessons:validate`, which runs the same Zod schema the import route enforces plus
cross-file checks (position collisions within a pair, duplicate topics, meta-commentary in
`targetHints`). Run it after editing any lesson file — it needs no database and no API key.

Note that the two Spanish-target decks deliberately share lesson titles: they teach the same
Paraguayan situations to English and Swedish speakers, and the seeder scopes its
already-exists check to the pair for exactly that reason.

`listen_prompt` exercises appear from position 6 onward (position 3 in the English deck, which
needs listening earlier); their `audioText` is synthesized and played but never displayed.

### Checks

```bash
npm run lint              # incl. the §14.3 provider-abstraction rule
npm run typecheck
npm run lessons:validate  # content vs. the import schema
npm run lessons:qa        # dialect, and gaps that match their answers
npm test                  # unit tests (node:test via tsx)
npm run test:e2e          # the browser test, about a minute after the build
```

None of them needs a database, a key or an account. All but the browser test run in CI
(`.github/workflows/ci.yml`) on pull requests and on `main`.

The browser test runs the production build at 375x812 with a fake microphone. The database is
PGlite, in memory, behind the app's own Neon driver; Google sign-in, Gemini and the voice are made
up, and a call to any other address fails the run. It walks all three paths from the sign-in page to
Settings and fails on text in the wrong language, sideways scrolling, text under 14 px and tap
targets under 44 px. Screenshots land in `test-results/e2e/`. It needs Playwright, which is
deliberately not a dependency: see `tests/e2e/browser.ts`.

`tests/` covers the pure logic that runs unattended for weeks and fails silently rather than
loudly: the SM-2-lite scheduler (§13.3 intervals, the ease floor, the interval cap), the
XP/streak decision (§12.2 daily goal, the one-shield-per-ISO-week rule, milestones, and the
timezone rule that keeps Asunción and Stockholm from corrupting each other's streaks), the
monthly TTS char cap that is the only thing between the billed Google project and a silent bill
(§16 defect 2), the §15.3 tier gate, the §6.4 retry-hint clamp, the listening-audio cache key,
the three-locale dictionary's key/arity parity, and the request schemas at the trust boundary
(§6.3 bounds, exactly-one-input, the CEFR enum, §3.4 forward compatibility).

`tests/seedPairs.test.ts` covers the seam §10.3 calls the most important detail in the app: the
`patternKey` taxonomy lives in seed **data** (`scripts/seedPairs.ts`) and is substituted into the
system prompt by **code** (`assembleSystemPrompt`), and nothing but a test connects the two. A
template that spells `{{error_taxonomy}}` any other way ships the literal placeholder to the
model, and the only symptom is a dashboard that slowly fills with junk. The test asserts both
directions — no slot reaches the model unsubstituted, and the assembler substitutes no slot the
templates don't declare — for all three pairs in both modes. That is also why the pair rows were
split out of `seed.ts`: that file runs `main()` on import, so its data half had to move somewhere
a test can read without opening a database connection.

`tests/catalog.test.ts` pins the §14.4 commitment that no unverified price is ever rendered as a
number: an unpriced model estimates to `null` ("unknown" in `/admin`), never to `$0`.

The database is never mocked, because a mock of Drizzle would test the mock. The daily limit
(`tests/usageLimit.test.ts`) and everything the browser test does run against a real Postgres in
memory.

### Review queue

Completing a lesson enqueues its `vocab` for spaced repetition, and every recurring mistake the
tutor records enqueues (or re-activates) a drill of its own — see `src/lib/srs.ts` for the
SM-2-lite scheduler (PLAN.md §13.3). `/review` runs a round of up to 10 due items by voice, with
a typed fallback for quiet places.

## Android TWA: deferred, not built

PLAN.md §7.3 documents wrapping the PWA in an Android TWA (Trusted Web Activity) via Bubblewrap
for a Google Play listing. **This is explicitly out of scope and has not been
started** — the app ships as an installable PWA only (Phase 6). Nothing about the current build
blocks doing this later: the manifest, service worker, HTTPS, and installability the TWA needs
already exist. Revisit only if the owner decides a Play Store listing is wanted; see PLAN.md
§7.3 for the (unstarted) steps.
