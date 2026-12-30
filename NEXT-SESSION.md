# Next session — build brief

Rewritten 30 December 2026, after the family-ready work. Read [STATUS.md](./STATUS.md) first, then
`AGENTS.md`, and `ROADMAP.md` / `PLAN.md` where it matters.

## Before writing code

1. Has the owner merged the family-ready pull request and done
   [docs/SETUP-CHECKLIST.md](./docs/SETUP-CHECKLIST.md)? The lessons in the live app change only
   through /admin with **Update** ticked.
2. Has anybody answered [docs/DOUBTFUL-PHRASES.md](./docs/DOUBTFUL-PHRASES.md)? Each answer is a
   one-line edit in `content/lessons/`. Keep titles, and the order and number of words: the import
   matches on titles, and review cards refer to words by position.
3. Check `git log` against ROADMAP.md before building anything on it.

## Decisions already made — do not re-ask

1. **Azure pronunciation scoring: parked.**
2. **The tutor remembers personal facts.** Three asked at onboarding, everything editable in
   Settings. Facts it picks up on its own default **OFF**.
3. **The parents are visiting Paraguay, not moving.** See `content/curriculum/es-PY-sv-speaker.md`.
4. **Real-time live mode is premium**, with each user's own Gemini key as the interesting path. The
   turn-based conversation is open to everyone invited.
5. One pull request per piece of work. Never push to `main`.
6. **The design language is settled**: `card`, `panel`, `btn-primary` / `btn-secondary`, `chip`,
   `field`, `option-card` and the surface/ink/line tokens. On a phone nothing is under 14 px and no
   tap target under 44 px; the browser test fails otherwise.
7. **Jopará is opt-in, B1+ only.** Never required, never graded.
8. **Invite-only.** An empty list is closed.

## Build list, in order

1. **What the first week of family use turns up.** Real phones, real voices and real Gemini have never
   been tested together; expect small things.
2. **Engagement and rewards**, ROADMAP.md §5 (levels, quests, family strip, push), one prompt file per
   phase in `prompts/`. Nothing of it is built. Do not re-plan it. The prompts predate the listening
   step in `/today` and the browser test: run `npm run test:e2e` in every phase.
3. **B1 for `en>es-speaker`**, the one path that stops at A2.
4. Lessons 9–11 and 20 on the Swedish path talk about room-mates and commuting, which does not fit
   visiting grandparents (DOUBTFUL-PHRASES.md, 20).
5. Real-time premium mode (PLAN.md §4.2), a Paraguayan voice (ROADMAP.md P2.9), real app icons.

## House rules

- Before every push: `npm run typecheck`, `npm run lint`, `npm test`, `npm run lessons:validate`,
  `npm run lessons:qa`, `npm run build`, and `npm run test:e2e` when a screen or a route changed.
- The repository is public: no names, addresses or keys in files, commits or pull requests.
- A push starts a Vercel preview unless the branch is switched off in `vercel.json`.
- Mark the roadmap item SHIPPED in the pull request that ships it.
- The app never writes lessons at request time (PLAN.md §0).
