# B4: "Your Spanish is growing" (Sonnet 5.6, cloud)

Repository antonmarklundcom/idioma-cf, branch from `main`, after B2. Read `prompts/cloudflare/README.md` and ROADMAP.md, section 5.2 (P4.4). Build that, nothing else. **No database change. No change to sign-in, grading or points.** If you need
one, stop and say so.

**Different on D1.** D1 knows no time zones: read the times of the last eight weeks and count the learner's days in the app, with the helpers in `lib/gamification.ts`. All questions to the database in one `Promise.all`. At most 100 values in a statement.

**Files.** `src/app/(app)/dashboard/page.tsx`, a new component beside `InsightsPanel.tsx`, `src/lib/progress.ts`, `src/lib/i18n.ts`, tests.

**Done when**
- Words, minutes, lessons by level, conquered mistakes and the eight-week line are right against invented data written out by hand, also around midnight in Asunción.
- The panel says "your Spanish" or "your English", depending on what the person learns.
- A new person sees a kind sentence, not a row of zeros. Fits at 375 px, in light and dark.
- ROADMAP P4.4 marked as shipped, with a line in 5.7.
