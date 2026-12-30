# B5: the family strip and a goal together (Sonnet 5.6, cloud)

Repository antonmarklundcom/idioma-cf, branch from `main`, after B2. Read `prompts/cloudflare/README.md` and ROADMAP.md, section 5.3 (**only P5.1**). Build that, nothing else. **No database change.**

**Mind**
- Shown to others: first name, streak, whether today's goal is met, level. Nothing about answers, mistakes, conversations or addresses. Look at what is sent to the browser, not only at what is visible.
- Only people who are on the invite list now. Somebody who was removed disappears.
- Each person's day in their own time zone; the family's week in one fixed zone, written down in the code. Sorted by name. No ranking.
- Remove `getPartnerStreak` and `SHOW_PARTNER_STREAK` everywhere, also in `.env.example`.

**Files.** `src/lib/gamification.ts`, a new component, dashboard, `/today`, `src/lib/i18n.ts`, `.env.example`, tests.

**Done when** it is right for 1, 4 and 10 people, for somebody without a name and for one who never practised; the week starts again on Monday; the response of the page contains no address; ROADMAP P5.1 is marked as shipped, with a line in 5.7.
