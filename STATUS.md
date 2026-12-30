# Status

30 December 2026, branch `claude/family-ready`. The exact commit is in the pull request.

**Ready for the family to try, once the owner has done
[docs/SETUP-CHECKLIST.md](./docs/SETUP-CHECKLIST.md).** Everything below was tested on one machine with
made-up people and made-up outside services. Real phones, real Google sign-in, the real tutor and the
real voice have not been tested by this work.

## What works

- Three paths: Spanish explained in English (36 lessons), Spanish explained in Swedish (36), English
  explained in Spanish (24).
- One button a day: a short warm-up that starts with your own mistakes, four listening questions, the
  next lesson, and a moment of free speech. Five to ten minutes.
- Also: review, listening practice, conversation with a microphone that reopens by itself, history,
  settings and a spoken level check.
- By invitation only.

## Checks

| Check | Result |
|---|---|
| `npm run typecheck`, `npm run lint`, `npm run build` | pass, no warnings from lint |
| `npm test` | 360 of 360 |
| `npm run lessons:validate`, `npm run lessons:qa` | 96 lessons, no issues |
| `npm run test:e2e` | 61 of 61: production build, Chromium at 375x812, fake microphone, over 100 screenshots |
| `npm audit --omit=dev` | 0 |

The browser test was also run against the old code for the mid-session bug, and failed as it should.

## Bugs found and fixed on this branch

- **A session could jump over the lesson, and review skipped cards**, because the page changed under
  the learner after every answer.
- **Removing someone from the invite list did not remove them**, and an empty list let everyone in.
- **The daily limit could be passed** with many requests at once.
- **Leaving a lesson half-way counted as finishing it.**
- **Conversation was closed** to every newly invited person.
- **A chosen level, focus or language did not look chosen.**
- The first screens, dates and some labels were in English for Swedish and Spanish readers.
- Review cards sometimes printed the answer.
- The Swedish lessons could not be imported if the English ones were in, and a lesson could not be
  corrected without losing progress.
- About 60 corrected lines in the Swedish lessons.

## Not verified

- Real phones. Recording on an iPhone uses another audio format than the test browser.
- Real Gemini, the real voice and real Google sign-in: quality, speed and cost.
- The live site's settings and database, and importing the lessons there.
- 23 phrases and facts a native speaker should judge: [docs/DOUBTFUL-PHRASES.md](./docs/DOUBTFUL-PHRASES.md).
- Dark mode, tablets, and screen readers beyond basic labels.

## Where to read more

- [docs/SETUP-CHECKLIST.md](./docs/SETUP-CHECKLIST.md): the owner's clicks
- [docs/HOSTING.md](./docs/HOSTING.md): where to run it, and what it costs
- [docs/SECURITY-REVIEW.md](./docs/SECURITY-REVIEW.md): sign-in, invitations, limits
- [NEXT-SESSION.md](./NEXT-SESSION.md): what to build next
