# HANDOFF: get Idioma ready for the family (30 December 2026)

> **Finished.** Everything under "Left to do" is done; [STATUS.md](./STATUS.md) has the result. Kept as a
> record of the assignment. One claim below was wrong: removing a person did NOT end their access
> until it was fixed here (docs/SECURITY-REVIEW.md).

Branch `claude/family-ready`, cut from `main` at `e549452`. **Nothing on this branch has been
compiled, linted, tested or run yet.** The laptop's install never got its turn, so everything
below marked "written" is unverified code. Treat it as a draft to check, not as finished work.

## The assignment (owner's words, shortened)

For the owner, partner and the owner's parents, on phones, not for income. The parents know
Swedish better than English, so their path is Swedish to Paraguayan Spanish.

1. Test all three paths with fake providers and an isolated test database: Swedish to Spanish,
   English to Spanish, Spanish to English. On the Swedish path everything except the Spanish being
   taught is in Swedish and easy for older people on a phone. Real browser at 375 px if possible.
2. Proofread the 24 Swedish lessons. Fix clear errors, list the doubtful ones.
3. Swedish B1 lessons 25-36, matching the English-speaker B1 set and
   `content/curriculum/es-PY-sv-speaker.md`, proofread by a fresh subagent.
4. Daily use: a clear next step, short sessions, review of earlier mistakes, listening practice.
   Check what exists first.
5. Fix the bugs found. Keep it invite-only. Update docs that say "two users".
6. Compare Hostinger + Neon with Cloudflare Workers: work, monthly cost, one recommendation.
   Do not move it.
7. The shortest checklist of accounts, key names and clicks for the owner.

Limits: made-up data only. No deploy, production database, paid API calls, new accounts, spending or
GitHub Actions. Never ask for secret values. Review login, invitations and usage limits for security.
Do not merge.

Done: all checks green on the final commit with counts in the draft pull request, STATUS.md
updated, short closing message.

## Facts already checked

- The repo is PUBLIC: no names, e-mail addresses, keys or personal details in commits or the PR.
- `npm run build` runs `scripts/deploy-migrate.ts` first. It only touches a database when
  `RUN_MIGRATIONS_ON_DEPLOY=true` AND `DATABASE_URL` is set. Set neither for a build. Scripts load
  `.env` through dotenv; no `.env` exists in the repo and none may be created with real values.
- The database driver is neon-http, which needs an HTTP endpoint. Do not change the driver.
- `.github/workflows/ci.yml` is ACTIVE and runs on pull requests. Every commit pushed while a PR is
  open, and the head commit when it is opened, needs `[skip ci]` in its message.
- ROADMAP P4/P5 (levels, quests, family strip, push) is not built; no `prompts/*.md` phase has run.
  NEXT-SESSION.md predates PR #73-#76 (#74 spoken exercise prompts, #76 Next.js 16.4.1).
- ROADMAP/NEXT-SESSION say 84 lessons; with 25-36 it is 96.

## Written on this branch, unverified

- **Mid-session bug:** `/today` and `/review` read their props live while `router.refresh()` rebuilt
  them, so answering the last warm-up card could skip the lesson, and review skipped every other
  card. Both now freeze the session at the start. Found by reading; prove it in the browser test.
- **Finished vs left:** leaving a lesson part-way counted as finishing it. `finishedForReal` in
  `src/lib/lessons.ts` uses the queued vocabulary as evidence. No migration.
- **Next step follows the level:** `nextLessonInPath(lessons, completed, level)`.
- **Warm-up mix:** at most two of the learner's own mistakes first, then words (`mixWarmup`).
- **Listening practice:** `src/lib/listening.ts`, `/listen`, and a four-question step in `/today`.
- **Live conversation** was closed to every new user (tier `free`). Now open (`src/lib/tier.ts`).
- **Swedish path:** sign-in, onboarding, offline, free practice, error messages, topic names,
  mistake cards and profile facts follow the learner's language; Swedish interface text rewritten
  in plainer words; `HtmlLang` sets the page language.
- **Review cards** no longer show a note that contains the answer (`buildVocabFront`).
- **Invitations:** an empty list now lets nobody new in; a set list is the whole answer and is
  checked on every request, so removing a person ends their access. A refused sign-in is explained on `/`.
- **Daily limit** is reserved before the model call, so simultaneous requests cannot pass it.
- **Admin import** compares titles per language pair (the Swedish deck used to be refused when the
  English deck was in), has an "Update" option, and can delete a practised lesson.
- Security headers in `next.config.ts`.
- Lessons 25-36 (`content/lessons/es-py-sv-b1-*.json`), written by Opus 5.6. JSON parses. NOT yet run
  through `lessons:validate`/`lessons:qa`, and NOT yet proofread by a second reader.

## Left to do

1. `npm ci`, then typecheck, lint, tests, `lessons:validate`, `lessons:qa`, build. Expect failures:
   - Tests that pin OLD behaviour must change on purpose: `owner` (open door when the list is empty,
     known accounts always admitted), `tier` (live gated), `today` (shape has `listenCount`),
     possibly `onboarding`.
   - Add tests: `nextLessonInPath` with a level, `mixWarmup`, `buildListenItems`, note-leak in
     `buildVocabFront`, error card fronts per language, topic labels exist for every topic each pair
     uses (add labels for the new 25-36 topics to `src/lib/topicLabels.ts`; it has none yet),
     `reserveDailyLessonAttempt`.
2. Repeatable browser test (`npm run test:e2e`): PGlite as the isolated database behind a small local
   HTTP server that answers Neon's `/sql` requests (including `db.batch`), and a preload that
   intercepts `fetch` for Neon, Gemini and Google TTS and THROWS on any other outside host. Apply
   `drizzle/`, seed the pairs and lessons, insert a made-up user and session row, set the session
   cookie. Chromium at 375x812 with fake microphone flags. For each of the three paths: sign-in page,
   onboarding, the whole `/today` session to its finish screen, `/review` with several cards, `/listen`,
   `/live`, `/settings`. On the Swedish path fail on known English interface text. Fail on sideways
   scrolling. Look at the screenshots yourself. Also test an uninvited and a removed address, the
   daily limit with parallel requests, admin import/update/delete, and another user's review item.
3. Readability for older people: base text is small in places (`text-xs`, 11 px tab labels). Raise
   the size on phones and check that 375 px still fits; aim for tap targets of at least 44 px.
4. Apply the proofreading below, then have a fresh subagent proofread 25-36.
5. Docs: README, PLAN.md, `.env.example` (INVITED_EMAILS now fails closed; PREMIUM_USER_EMAILS no
   longer needed for conversation), `scripts/seed.ts`, code comments saying "two users"; mark what
   shipped in ROADMAP.md; refresh NEXT-SESSION.md; put the B1 substitution table in
   `content/curriculum/es-PY-sv-speaker.md`; add STATUS.md.
6. `docs/HOSTING.md`: Hostinger + Neon vs Cloudflare Workers, with current prices from the official
   pages and the date. `docs/SETUP-CHECKLIST.md`: accounts, key names, clicks. No values. Lesson fixes
   reach the live app only through /admin with "Update" ticked; new lessons need an import; audio
   needs `npm run audio:generate`, which spends Google TTS characters, so it is the owner's step.
7. Security level L3 (login, invitations, limits), local evidence only. Never touch the live site.

## Proofreading of lessons 1-24 (read once by Opus 5.6, nothing applied yet)

Keep the order and number of vocab items (review cards refer to them by position) and keep titles
(the import matches on them).

**Clear errors, fix:**
- 2 intro: broken text about "j" ("som i 'repetí' nej, som i ordet 'juego'"). "¿me repetís?" is the vos
  present, not an imperative; "repetime" is the imperative. Note on `deletreame` rambles about ll/rr.
- 3 e3: "dos palos" is two million, but the hint says "un millón", and "palo" is never explained.
- 4: `chipa` note ("aldrig bara 'chipa-n' på spanskt vis") makes no sense; "smakrik inbakad pastej"
  should be "pirog"; "guaraníer" and "guaraníes" are mixed.
- 5: intro says "yuyo" and "guampa" train j/ll, neither has them; the `pusiste` note is garbled; e0
  asks the learner to say "gracias" when accepting, the opposite of what the lesson teaches;
  "smakar mintigt" should be "smakar mynta".
- 6: intro and `doblá` note claim "izquierda" has a j sound or begins with z. Neither is true.
- 8: "Be despenseron" is not Swedish; "queso Paraguay" needs lower-case p.
- 9 `constipado`: not the word in Paraguay, and may be understood as constipated. Use "Estoy
  resfriado/a" and rewrite the note. Note on `Estoy mal`: "Soy mal" is ungrammatical ("soy malo/a").
- 11 e0 and 12 e3: "i lördags" is last Saturday; it must be "på lördag".
- 12 intro: the word-order example "Hoy hace calor" has no subject, so it shows nothing;
  "spegling av svenskan" is clumsy; "sinnessjukt varmt" should be "galet varmt".
- 14 e1: "validerar din resa" should be "betalar".
- 16 e2: the prompt says "ni" but the answer is "volvés" (one person). "la laguna": Ypacaraí is "el lago".
- 21 intro: states a legal rule about passports as fact. Soften to "ta med passet".
- 22 e3: "eldar på grillen" should be "tänder grillen".

**Doubtful, list for the owner:**
- 5: how Paraguayan "y"/"ll" sounds (often stronger than Swedish j). 7: card names Más/Jaha, and
  "sällan markerade hållplatser". 8: title says "el despensero" where the shop is "la despensa"; cheese at
  12 000 Gs a kilo seems far too cheap. 12: "un refilón de frío". 15: "el sencillo" for change.
- 9-11, 20: room-mates, colleagues and commuting do not fit visiting grandparents.
- 13-24: the fill-gap prompts print the answer in brackets.
- 18, 24: feminine address ("cómoda", "señora") assumes the learner is a woman.
- New lessons, flagged by their writer: 26 "Unas seis horas" and 27 "en el siglo dieciocho" are from
  memory; 29 "la conservadora", "slaksidan" for "el vacío"; 31 "el principio activo"; 32 "¡Nde!", spelling of
  "eju"/"cháke", "la hamaca"; 34 "fallado"; 35 "Tranqui".
