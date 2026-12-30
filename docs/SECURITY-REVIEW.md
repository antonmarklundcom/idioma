# Security review: sign-in, invitations, limits

30 December 2026. Level L3, with local evidence only: reading the code, and running the production
build against an in-memory database and made-up outside services (`npm run test:e2e`). The live site,
its settings and its database were never touched.

## Found and fixed

| Severity | What was wrong | Now |
|---|---|---|
| High | **Taking someone off the invite list did nothing.** The sign-in library puts the person back after our check removes them, so an existing session kept working for up to 30 days. | They are out on their next request, on pages and API alike. |
| High | **An empty invite list let in anyone with a Google account**, on the owner's AI bill. | Nobody new gets in. |
| High | Three critical advisories in the sign-in library. The worst: a wrong setting could make the app treat everyone as signed in ([GHSA-8fpg-xm3f-6cx3](https://github.com/advisories/GHSA-8fpg-xm3f-6cx3)). | next-auth beta.32, @auth/drizzle-adapter 1.11.3 |
| Medium | **The daily limit could be passed** by sending many requests at once: all of them read the same low count. | Counted before the AI is called. 20 at once with 5 left: at most 5 get through. |
| Medium | Seven advisories in Next.js, and others in smaller packages. | Next.js 16.4.6; `npm audit --omit=dev` went from 10 to 0. |
| Low | An address Google has not verified was accepted. | Refused. |
| Low | A made-up time zone in the profile would have broken every page for that person. | Refused. |
| Low | Other sites could show the app inside a frame. | Blocked, with the other usual security headers. |

## Checked, and in order

- Every API route answers 401 without a session (all of them, found automatically).
- A learner cannot open the owner's page or use its API, and cannot make themselves an administrator.
- One person cannot see or change another's review cards or saved conversations. Their card never reaches the AI.
- Sign-in goes only through Google. A refused person gets no account and no session.
- The session cookie cannot be read by scripts, and is not sent when another site tries to change something.
- No keys in the files or in the git history.
- Recordings are not stored. Keys stay on the server.

## Known and accepted

- **100 answers per person per day**, about two AI calls each. The day starts at midnight UTC, which is in the evening in Paraguay.
- The voice stops at 800 000 characters a month, for everyone together. Requests at the same moment can go slightly over; there are 200 000 to spare.
- An invited person could send junk to their own tutor. It costs at most their own daily limit.
- No Content-Security-Policy header. Worth adding if the app ever shows text from strangers.
- `npm audit` still lists 7 advisories in build tools. They are not part of the running app.
- Dependencies age: run `npm audit --omit=dev` every couple of months.

## Not verified

- The settings of the live site: whether `INVITED_EMAILS` and `OWNER_EMAILS` are set, and for which environments.
- Real Google sign-in, real Gemini and real voice.
- What Vercel preview builds can reach. README.md says they share the production database.
