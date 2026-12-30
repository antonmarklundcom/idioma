# Idioma on Cloudflare: the plan

30 December 2026. Written by Claude Opus 5.6. Plan only: no app code, Cloudflare resource or live data was changed.
The only setting touched is one line in `vercel.json`, so that pushing this branch does not deploy it.

Security: L3 | sign-in, family data, voice recordings, database move | local evidence only.

The Cloudflare version gets its own **private** repository, `antonmarklundcom/idioma-cf`. The old one, `antonmarklundcom/idioma`, is public and stays as it is.
E-mails, keys, account ids and database ids are written in neither.
`[DOMAIN]` stands for the address the owner chooses.

## 1. Summary

- **Verdict: move the whole app as it is.** Same Next.js app, packaged as one Cloudflare Worker with the OpenNext adapter, on a D1
  database. This is what worked for the pregnancy app.
- **D1 fits.** In a throwaway copy the app ran in Cloudflare's local runtime with the schema on D1. After about ten small query
  changes, all 15 signed-in pages and `/api/progress` worked. Section 2 has the proof.
- **R2 is not needed.** The recordings stay in the database, as today.
- **Two parts, kept apart.** M1 to M8 move the app and change nothing the family sees. B1 to B6 make it better.
- **Vercel and Neon stay untouched** as the way back for 14 days after the switch.
- **Cost:** 5 USD a month for Workers Paid, which the owner believes is already paid. The tutor and the voice cost the same wherever
  the app runs (section 7).

## 2. What was tested, and what it showed

Idioma `main` at `88c5357`, copied to a temporary folder, with invented data. Next 16.5.3, adapter 1.21.2, Wrangler 4.176.2.

| Tested | Result |
|---|---|
| Adapter with today's Next 16.4.6 | **Refused.** It accepts 15.5.31 and up in 15, or 16.5.2 and up. So Next is updated first |
| Whole app packaged | Works. 9.3 MB, 1.9 MB compressed. The limit is 64 MB |
| `proxy.ts` | Ran while signed out, but the adapter calls it "experimental, not officially maintained", and it adds 0.8 MB |
| Without `proxy.ts` | Signed out: every page tried went to the sign-in page, the API said 401 |
| Schema on D1 | 14 tables made by one generated migration. No type errors in `src/` |
| Sign-in library on D1 | An existing database session was read correctly. A complete Google sign-in was not tried |
| Pages before the queries were changed | `/listen`, `/history` and `/admin` failed. `/today` and `/dashboard` answered 200 **although queries had failed**: a status code alone proves nothing |
| Pages after | 15 of 15, no failed query in the log |
| Finishing a lesson with 9, 10 and 11 words | 9 works, **10 and 11 give an error**. See below |

**The most dangerous finding.** Finishing a lesson saves its words in one statement with 11 values a word. D1 takes 100 values in one
statement, so 10 words are too many. **50 of the 96 lessons have 10 or 11 words.** The route closes the practice session first,
so the learner would get an error, no points, and a lesson that never counts as finished. M2 fixes both halves.

**Not proven yet:** a finished Google sign-in on a Worker, a real call to Gemini or the voice from a Worker, speed on real
Cloudflare, and any real phone. M3 and M7 cover them.

## 3. Decisions in this plan

| Question | Decision | Why |
|---|---|---|
| Where the code lives | A new private repository, `idioma-cf`, as with the pregnancy app. It starts as a copy of `idioma` with its history, plus this plan | Every push to `idioma` can deploy to Vercel. Nothing in `idioma-cf` can reach the live app |
| Vercel during the move | `idioma` and its two Vercel projects are not touched. `idioma-cf` is never connected to Vercel, and `vercel.json` is removed there | The old app keeps running unchanged, and is the way back |
| `proxy.ts` | Remove it. Each page checks for itself, through one helper | Not maintained by the adapter; the pregnancy app has none either. Six pages lean on it today (M1 lists them) |
| Database | D1, through Drizzle as today | Small change: the schema file, the driver and about ten queries |
| Database place | `enam` (eastern North America), and the Worker placed beside it (`aws:us-east-1`) | D1 has no South America. Pages ask the database several times, so the two must be close. Vercel answered from the same area on 30 December |
| Audio | Stays in the table `lesson_audio` | 3,180 recordings at most (1,590 texts, two speeds), estimated at 50 to 80 MB. D1 includes 5 GB. R2 would add a second system for nothing |
| Sign-in | Same library, same Google client, one more return address, a new `AUTH_SECRET` | A new address means everybody signs in once more anyway |
| Test version | `idioma-test` and `idioma-live`: two Workers, two databases | Later changes need a place to be tried on a phone |
| Deploy | By hand from the laptop, as with the pregnancy app | No token stored anywhere, no build minutes |
| Backups | D1 Time Travel (30 days back) and one export before every database change | The encrypted nightly copies of the pregnancy app are too much for four people |
| Left out on purpose | Queues, R2, mail, rate limiters, Cloudflare Access, a private backup key | The invite list, the daily limit of 100 answers and the monthly voice limit already exist |

## 4. The conversion

1. **Next.js** from 16.4.6 to 16.5.3 or newer in 16, with the matching lint package.
2. **Packaging**: `output: 'standalone'`, `open-next.config.ts` with the page store that ships with the static files, and the build
   script, both adapted from `embarazo-app`.
3. **Files served without the app** (`sw.js`, the manifest, icons) lose the headers from `next.config.ts`. The build must write them
   into `_headers`. `sw.js` needs `no-cache`, or a bad version stays on the phones.
4. **Schema**: `uuid` becomes text, `timestamp` a whole number of milliseconds, `jsonb` JSON text, `boolean` 0 or 1.
5. **Queries that only Postgres knows:**

| Where | Today | On D1 |
|---|---|---|
| `lib/sessions.ts:58` | `now() - make_interval(…)` | a time from the app, in milliseconds |
| `lib/srs.ts:260`, `lib/errorPatterns.ts:36` | `now()` | `new Date()` |
| `lib/lessons.ts:59-65` | `::text`, `jsonb_typeof`, `jsonb_array_length` | `json_type`, `json_array_length` |
| `lib/lessons.ts:704` | `jsonb_array_elements`, `e->>'severity'` | `json_each`, `e.value->>'severity'` |
| `lib/adminLearners.ts:60`, `lib/progress.ts:101,379` | `jsonb_array_length(… '[]'::jsonb)` | `json_array_length(… '[]')` |
| `lib/usage.ts:206,217` | `to_char(… at time zone 'UTC')` | `strftime` |
| `lib/progress.ts:110,161` | `to_char(… at time zone <learner's zone>)` | **Read the times and count the days in the app.** D1 knows no time zones |
| `lib/srs.ts:211` | all words in one statement | at most 9 words in each statement, sent as one `db.batch` |

6. **`/api/lessons/[lessonId]/complete`** closes the session, then saves words, then gives points. All of it goes into one batch: everything or nothing.
7. **A phone that loses its connection** can stop the Worker half-way; on Vercel the work went on. A spoken answer is therefore handed over to
   run on by itself (at most 30 seconds more), so that it is saved and not only counted against the daily limit.
8. **Scripts** (`seed`, `generate-audio`, `deploy-migrate`) speak to Neon. Seeding becomes an SQL file, the voice library a button in
   `/admin` (B1), and migrations are applied by hand before each deploy.
9. **Tests**: the in-memory Postgres is replaced by a real local D1, and the browser test runs the packaged Worker.

10. **Staying signed in.** Today `proxy.ts` also renews the sign-in on every page. Without it everybody would be signed out 30 days after signing in,
    however much they practise. The sign-in gets a life of 365 days. Somebody taken off the invite list is still out at once.
11. **The two weekly numbers will differ from the old app on purpose.** `lib/progress.ts:110,161` shifts the time zone the wrong way, so practice in Asunción
    after about six in the evening counts as the next day. The new version counts it right. Stored points and streaks are not affected.

**Plain setting:** `AUTH_URL=https://[DOMAIN]`. **Without it nobody can sign in**: Vercel vouches for its own address, a Worker does not.

**Secrets**, typed by the owner into Wrangler's window and never into a chat: `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`,
`GEMINI_API_KEY`, `GOOGLE_TTS_API_KEY`, `INVITED_EMAILS`, `OWNER_EMAILS`. The two lists are secrets here because they are e-mail
addresses. If the live app uses `OPENAI_API_KEY`, `OPENAI_*`, `LLM_PROVIDER` or `GEMINI_LESSON_MODEL`, those too. The database id stays in a
file that git ignores.

## 5. Moving people, progress and lessons

**What moves:** language pairs, lessons, people, the link to their Google account, practice sessions, answers, mistakes, review cards,
points and streaks, the usage log, settings, recordings. Every row keeps its id, so progress, review cards and recordings still fit.

**What does not:** open sign-ins and sign-in tokens. They belong to the old address and the app never uses them again.

**The link to Google (`accounts`) must move.** Without it the sign-in library refuses the family: it finds the address already in use by an
account it cannot connect.

**How nothing gets lost**

1. **Which database is the real one?** Two Vercel projects deploy `idioma` and may have two databases. The owner looks
   (section 8) before anything is copied.
2. **Stop writing.** On Vercel, `INVITED_EMAILS` **and** `OWNER_EMAILS` are each set to one address that does not exist, for Production and Preview, then
   **Redeploy**. Owners always get in, so locking only the first list is not enough. Never leave the first one empty: an empty list still lets in
   everybody who already has an account. It stays locked for the 14 days, so nobody practises in the old app by mistake.
3. **Copy twice.** Two minutes later the tool reads all tables in one read-only, consistent transaction; recordings in pages. It does so
   again and both copies must be equal: nobody was still writing. **The database itself turns times into numbers.** The Neon driver would read them in
   the time zone of the laptop and shift everything by hours, equally in both copies.
4. **Load** into a new, empty D1 database. Statements stay under D1's 100 KB, long recordings in pieces. After an error: throw that database
   away and start with a new one.
5. **Compare.** D1 is exported again and compared with the copy: every table, row by row and value by value. Only `THE SAME` is good.
   Times lose what is finer than a millisecond; everything else must be exact.
6. **Ask the old database directly.** Step 5 cannot see a mistake made while reading. So Neon and D1 each answer the same questions in their own SQL, without the
   copy between them: rows, earliest, latest and summed times for each table, and for each person points, streak, finished lessons, answers and cards in review.

**The way back**

| When | What to do | What is lost |
|---|---|---|
| Before anybody has practised on the new address | Put both lists back on Vercel, redeploy | Nothing |
| Later, within 14 days | First choice: an earlier version of the Worker, same data. Otherwise: lock the new app the same way, wait two minutes, export twice, write it into a **new** Neon database, compare, then give Vercel its address **and** both lists, redeploy | Nothing, if the new app was locked first |
| After 14 days | The Cloudflare version is the only one | |

The old Neon database is never changed. During the 14 days no phase may change the database, or the way back no longer fits. B1 changes
nothing there and can start at once.

**Go back when** somebody sees another person's data, saved progress is missing, or nobody can sign in and it is not solved in an hour.

## 6. The phases

One phase, one session, one pull request. Paste the text of the prompt file, or the line below, into a new session:

> Read `prompts/cloudflare/README.md` and `prompts/cloudflare/<file>` in antonmarklundcom/idioma-cf and carry it out.
> Attach antonmarklundcom/embarazo-app too, only for reading.

`idioma-cf` starts from this plan branch, so the prompts are in it. "Laptop" means a session on the owner's computer with
him present.

### Part 1: the move

| Phase | Goal | Files | Done when | Model | Where |
|---|---|---|---|---|---|
| M0 | The place to work | Private repository `idioma-cf` with this branch as its `main`; the domain active in the same Cloudflare account | Both are there. A `.com.py` name that is not on Cloudflare yet can take days | none | Owner, then Claude |
| [M1](../prompts/cloudflare/m1-worker.md) | The app runs as a Worker, signed out | `package.json`, `next.config.ts`, new `open-next.config.ts`, `wrangler*.jsonc`, `scripts/worker.mjs`; remove `src/proxy.ts`; pages under `src/app` | Packaged under 20 MB. Every page and API route refuses a stranger. `sw.js` and pages have their headers | Opus 5.6 | Cloud |
| [M2](../prompts/cloudflare/m2-d1.md) | D1 instead of Neon | `src/lib/db/*`, `src/lib/auth.ts`, the files in section 4, `complete/route.ts`, new `migrations/d1/`, tests | Every changed query has a test on a real local D1. An 11-word lesson can be finished, and twice gives points once. Streak days are right in Asunción and Stockholm | Opus 5.6 | Cloud |
| [M3](../prompts/cloudflare/m3-browser-test.md) | The browser test runs on the packaged Worker | `tests/e2e/*`, `tests/support/*` | All old browser checks pass on the Worker, with an invented Google sign-in from start to end. A call to any real address fails the run | Opus 5.6 | Cloud |
| [M4](../prompts/cloudflare/m4-move-tool.md) | The tool that moves the data and proves it | new `scripts/move/*`, `docs/MOVE-DATA.md` | Invented data: Postgres to D1 to Postgres, `THE SAME` both ways. Damage put in on purpose is found every time | Opus 5.6 | Cloud |
| [M5](../prompts/cloudflare/m5-setup.md) | One page and a small safety check for the test and live version | `wrangler.test.jsonc`, `wrangler.live.jsonc`, new `scripts/cf.mjs`, `docs/CLOUDFLARE-SETUP.md` | The check refuses a wrong target, a missing setting and an empty invite list, and prints no secret | Sonnet 5.6 | Cloud |
| [M6](../prompts/cloudflare/m6-review.md) | Somebody who built none of it tries to break it | findings only, `docs/SECURITY-REVIEW.md` | No open high or middle finding | Opus 5.6 | Cloud |
| [M7](../prompts/cloudflare/m7-test-site.md) | Test version with a copy of the real data, on real phones | `docs/TEST-PHONES.md` | The list for the phones is done on one iPhone and one Android. Speed is measured. The way back was tried once | Opus 5.6 | Laptop |
| [M8](../prompts/cloudflare/m8-switch.md) | The family moves | docs only | `THE SAME` on the live database. All four have signed in and finished one session | Opus 5.6 | Laptop |

M4 and M5 can run at the same time as M3. Everything else is one after the other.

**Phones, before the family switches (M7):** sign in with Google, install on the home screen, allow the microphone, hear a word, finish a whole
session with the real tutor and voice, get a correction in Swedish, lose the connection in the middle, close and open again, see the
same progress as in the old app. At least one of the parents does it on their own phone while somebody watches and does not help.

### Part 2: better, after the move

The specification of B2 to B6 is ROADMAP.md, section 5. The four older files in `prompts/` were written for Postgres, Vercel and
Hostinger. **Do not run them**; these replace them.

| Phase | Goal | Files | Done when | Model | Where |
|---|---|---|---|---|---|
| [B1](../prompts/cloudflare/b1-guided-lessons.md) | Lessons speak and lead the learner | `LessonPlayer.tsx`, `useTutorAudioPlayer.ts`, `TodayFlow.tsx`, `lib/lessons.ts`, the audio route, `/admin` | One tap starts a lesson, and from there a voice leads. One failed recording does not silence the rest. A parent finishes a lesson without help | Opus 5.6 | Cloud |
| [B2](../prompts/cloudflare/b2-levels-quests.md) | Levels and three daily goals (P4.1, P4.2) | `lib/gamification.ts`, new `lib/quests.ts`, `/today`, one migration | Same goals all day, never paid twice, a new level is celebrated once | Opus 5.6 | Cloud |
| [B3](../prompts/cloudflare/b3-finish.md) | An ending worth reaching (P4.3) | finish screens, `lib/errorPatterns.ts`, dashboard, one migration | Shows what was learned and one thing for tomorrow. A conquered mistake is celebrated once | Opus 5.6 | Cloud |
| [B4](../prompts/cloudflare/b4-progress.md) | "Your Spanish is growing" (P4.4) | dashboard, `lib/progress.ts` | Real numbers from existing data; a new user sees a kind empty state | Sonnet 5.6 | Cloud |
| [B5](../prompts/cloudflare/b5-family.md) | Family strip and a shared weekly goal (P5.1) | dashboard, `/today`, `lib/gamification.ts` | Right for 1 to 10 people. No ranking | Sonnet 5.6 | Cloud |
| [B6](../prompts/cloudflare/b6-reminder.md) | One kind reminder a day, if wanted (P5.2) | new `cloudflare/app.mjs`, `src/sw.ts`, push routes, one migration | At most one a day, in the right time zone, none when the day's goal is met | Opus 5.6 | Cloud |

B1 can start the day after the switch. B2, B3 and B6 change the database and wait until the 14 days are over.

### Why lessons are silent today

Read in the code, not heard on a phone:

1. **Nothing speaks when a lesson opens.** It opens on a list of words that waits for a tap. The introduction is only text. The first
   voice that leads comes with the first exercise.
2. **One failed recording mutes the rest of the lesson.** After a single error the word and conversation buttons are switched off until the
   page is loaded again (`slotAudioStatus`), and the same goes for the spoken instructions (`promptAudioStatus`).
3. **A lost connection says nothing at all.** The error is swallowed.
4. **81 of the 96 lessons have no conversation**, so they are a word list and then exercises.

It is also possible that the voice key is missing or wrong on the live app; then everything is silent. The owner can find out in one
minute: `/admin`, **The tutor's voice**, press the test.

## 7. Cost per month, four people

From the official pages on 30 December 2026.

| What | Price | For us |
|---|---|---|
| Workers Paid | 5 USD for the whole account: 10 million requests, 30 million ms of computing | **0 extra** if already paid, otherwise **5 USD** |
| D1 | Included: 25 billion rows read, 50 million written, 5 GB | 0 |
| Voice (Google) | Neural2: 1 million characters free, then 16 USD a million. WaveNet: 4 million free | 0. The app stops at 800,000 |
| Tutor, free key | Gemini 3.6 Flash is free of charge | 0 |
| Tutor, paid key | From 1 January 2027: 1.50 USD a million tokens in, 7.50 out. **Twice the price of December** | about **11 to 35 USD** |
| Vercel and Neon, while they wait | Free plans | 0 |

The tutor estimate: 12 to 20 spoken answers per person a day, two calls each, about 3,000 tokens in and 400 out for each answer. The upper
end adds thinking tokens, which are billed and which nobody has measured here. The older figure of 30 kr a month in NEXT-SESSION.md is
too low for a paid key. Moving to Cloudflare does not change any of this.

**Free or paid key is a real choice.** On the free key Google may use what is sent to improve its products, and people may read or
listen to it. Its terms also allow only paid use when the app is offered to people in the EU, which includes Sweden.

Sources: [Workers](https://developers.cloudflare.com/workers/platform/pricing/), [D1](https://developers.cloudflare.com/d1/platform/pricing/),
[D1 limits](https://developers.cloudflare.com/d1/platform/limits/), [R2](https://developers.cloudflare.com/r2/pricing/),
[Gemini prices](https://ai.google.dev/gemini-api/docs/pricing), [Gemini terms](https://ai.google.dev/gemini-api/terms),
[voice](https://cloud.google.com/text-to-speech/pricing), [Neon](https://neon.com/pricing).

## 8. What the owner does

| When | What |
|---|---|
| Now | Test voice in `/admin` |
| Now | Create repository `idioma-cf` |
| Now | Choose the address |
| Now | Check Workers Paid is active |
| Before M7 | Compare both Vercel databases |
| M7 | Log in to Cloudflare |
| M7 | Paste the keys |
| M7 | Add Google return addresses |
| M7 | Test two phones |
| M8 | Tell the family |
| M8 | Lock the old app |
| M8 | Say yes |
| M8 | Reinstall on four phones |
| 14 days later | Approve deleting Vercel, Neon |

## 9. Risks

| Risk | What holds it |
|---|---|
| Works here, fails on Cloudflare: limits the local runtime does not have | Tests count the values in a statement. M7 runs everything on real Cloudflare before the family |
| A page looks fine but a query failed | Tests read the text of the page and the Worker's log, never only the status |
| Everybody locked out after the switch | `accounts` is compared like every other table. An owner signs in first, before the family is told |
| Practice is lost while copying | The old app is locked, and two equal copies are required |
| The copy of the real data leaks | It is written outside the project, on an encrypted disk. The tool refuses a folder inside the repository. Deleted after 14 days, with the owner's yes |
| Test and live app both use the voice | Each counts only its own characters, Google counts both together. Test sessions are short |
| Slower than today | Measured in M7 against the old app. If clearly slower, find out why before the switch |
| Fixes to the old app during the move | Only serious ones, made in both repositories. No new features in `idioma` |

## 10. Review

Reviewed on 30 December 2026 by a separate Claude session that did not write the plan. **Codex has not reviewed it**: it was out of usage. Each finding was
checked against the code before anything was changed.

| # | Finding | Decision |
|---|---|---|
| 1 | High: without `AUTH_URL` nobody can sign in on a Worker | Fixed: section 4, M3, M5 |
| 2 | High: the driver shifts times by the laptop's time zone, and the comparison would still say `THE SAME` | Fixed: section 5, M4. Repeated here: one time read as 01:30, 04:30 and 00:30 |
| 3 | High: the way back did not lock the new app, and the old app was never started on the restored data | Fixed: section 5, M7, M8 |
| 4 | Middle: everybody signed out after 30 days without `proxy.ts` | Fixed: section 4, M2 |
| 5 | Middle: the lock left owners writing | Fixed: section 5, M8 |
| 6 | Middle: a lost connection can stop work half-way | Fixed: section 4, M2 |
| 7 | Middle: nobody makes the repository, attaches `embarazo-app` or prepares the domain | Fixed: M0 |
| 8 | Middle: the old app counts evening practice in Asunción as the next day | Fixed: section 4, M2, M8 |
| 9 | Middle: M4 needed something M3 builds | Fixed: that check moved to M6 |
| 10 | Low: the test version had no lessons | Fixed: M7 |
| 11 | Low: up to 160 taps to make all recordings | Fixed: B1 |
| 12 | Low: cut what four people do not need | Mostly: M5 is now one page and a small check, M3 lost its time limit |

**Rejected**
- Parking the daily reminder (B6): the owner said yes to it in ROADMAP 5.1. It stays last, so it can still be dropped.
- Running the browser test only once: twice in a row stays, because a test that fails at random is worse than none.

**Open:** what happens on real Cloudflare when a phone disconnects, and whether an export with long recordings can be loaded back. Both are in M7.
