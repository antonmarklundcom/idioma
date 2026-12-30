# B2: levels and three daily goals (Opus 5.6, cloud)

Repository antonmarklundcom/idioma-cf, branch from `main`, **not before the 14 days after the switch are over**. Read `prompts/cloudflare/README.md` and ROADMAP.md, sections 5.1 and 5.2 (P4.1 and P4.2). Build those two, nothing else. Where ROADMAP
speaks of Postgres, Vercel, Hostinger, migrations in the build or automatic merging, the README here wins.

**Different on D1**
- One generated migration in `migrations/d1`, only adding: `user_stats.quests_state`, text with `mode: 'json'`.
- Pay for a goal in **one** statement that checks and writes (`update … where` the goal is not yet in the list), so that two requests at once never pay twice. ROADMAP accepts that race; here it costs nothing to avoid.
- "Finish a lesson" counts lessons that are really finished (`finishedForReal` in `lib/lessons.ts`), not sessions that were closed. A review is already counted as `review_grade`: look before you add it again.
- "Today" is the learner's day, with the helpers in `lib/gamification.ts`. The answer to a spoken turn must not get slower: no extra question to the database before the tutor is called.

**Files.** `src/lib/gamification.ts`, new `src/lib/quests.ts`, `src/lib/db/schema.ts`, `migrations/d1/*`, the routes for answers, review and finished lessons, `/today`, the frame of the app, `src/lib/i18n.ts`, tests.

**Done when**
- The goals of a day are the same all day for one person and differ between people and days. Each can be reached by somebody at that point of the path (no "5 reviews" when none are due).
- Ten requests at once: each goal is paid once. A new level is celebrated once, also in the middle of a session.
- Browser test on all three paths; the parents' path stays calm: at most one celebration at a time, none while the tutor speaks.
- The migration works on an export of the test database, and the version before it still runs with it.
- ROADMAP P4.1 and P4.2 marked as shipped, with a line in 5.7.
