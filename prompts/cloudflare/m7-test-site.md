# M7: the test version on real phones (Opus 5.6, on the owner's laptop, with him)

Repository antonmarklundcom/idioma-cf, `main` after M6, in a clean folder with `npm ci` done. Read `prompts/cloudflare/README.md`, `docs/CLOUDFLARE-PLAN.md`, sections 5 to 9, `docs/CLOUDFLARE-SETUP.md`
and `docs/MOVE-DATA.md` first. Ask for his yes before each step marked **yes**. He types keys in his own window. Never ask for a key in the chat, never print one.

**Goal.** Know before the family moves that it works on real Cloudflare, with a copy of the real data, on real phones.

**Do**
1. **Which database is the real one.** In Vercel, he looks at `DATABASE_URL` in both projects, `idioma` and `idioma-wnkl`, and says only: the same or not. If not the same, count people and last use in both,
   read-only, and let him decide. Also write down the **names** of the settings that are filled in.
2. **yes** `npx wrangler login`, then the steps for `test` in `docs/CLOUDFLARE-SETUP.md`. In the panel: Workers Paid is active; the test address is added to `idioma-test` only. In Google: that address with `/api/auth/callback/google`,
   next to the old one.
3. Load the lessons with the SQL file of `scripts/seed.ts` (**only here**: the live database must stay empty until the move). He signs in, one lesson with the real tutor and voice. Look at the Worker's log.
4. **yes** Copy of the real data: `read` (it only reads Neon), `sql`, load into a **new** test database, `compare`, `people`. Needs `THE SAME`. Folder on an encrypted disk outside the project.
5. Try the way back once: `back` into a new, empty Neon database of its own, `compare`, then start the old app from `idioma` on the laptop with that database and sign in. Do not change Vercel. Measure the time of every step for M8.
6. Speed: the first page of the day, `/today`, and one spoken answer, ten times each, old app against new, from his place.
7. **Phones**, one iPhone and one Android, the list in the plan under "Phones". One of the parents does it alone on their own phone; write down where they stop or ask. The old app stays the real one: what they
   practise here is thrown away. Tell them.
8. Lock the phone in the middle of an answer: is the answer there afterwards? Load an export with recordings into another empty D1.
9. Use it for two days. Then look at the log for errors.

**Write** `docs/TEST-PHONES.md`: the list with results, phones and versions, no names. Problems become small pull requests, each tested again on the test version.

**Done when** every line of the list is good on both phones, `THE SAME` was seen, the way back was tried, no page is clearly slower than the old app, and he says it is ready.
