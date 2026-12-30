# B3: an ending worth reaching (Opus 5.6, cloud)

Repository antonmarklundcom/idioma-cf, branch from `main`, after B1 and B2. Read `prompts/cloudflare/README.md` and ROADMAP.md, sections 5.1 and 5.2 (P4.3). Build that, nothing else. The README here wins over ROADMAP where they differ.

**Different on D1.** One generated migration, only adding: `error_patterns.conquered_celebrated_at`, a time in milliseconds. A conquered mistake is claimed for its celebration in one statement (`update … where … is null returning`), so that
two open pages do not both celebrate.

**Mind**
- The four screens that end something (`/today`, a lesson, review, listening) say the same things in the same order: what you did, what you learned, points, one thing for tomorrow. One main button.
- The end is spoken in the learner's own language, in one sentence, with the sound rules of B1.
- Kind words only. No blame for a missed day. "Conquered" stays worked out, not stored.

**Files.** The finish screens in `TodayFlow` and the lesson player, `src/lib/errorPatterns.ts`, `src/lib/progress.ts`, dashboard, schema and migration, `src/lib/i18n.ts`, tests.

**Done when**
- Numbers on the screen equal the database in the browser test. Tomorrow's hint names a real next lesson or a real mistake, and says something sensible for somebody who has finished everything.
- A conquered mistake is celebrated once; when it comes back and is conquered again, once more. The shield is mentioned only in the week it helped.
- `reduced motion` shows the final numbers at once.
- ROADMAP P4.3 marked as shipped, with a line in 5.7.
