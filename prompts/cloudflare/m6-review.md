# M6: try to break it (Opus 5.6, cloud, a new session that built none of it)

Repository antonmarklundcom/idioma-cf, `main` after M1 to M5. Read `prompts/cloudflare/README.md` and `docs/CLOUDFLARE-PLAN.md` first. Do not read the reports of the earlier sessions
before you have your own list.

**Goal.** Find what would hurt four people: somebody else gets in, progress is lost, the bill grows, or it fails only on real Cloudflare.

**Do.** Run everything yourself on the local Worker with invented data. For each finding: file and line, how to repeat it, how bad.
1. **Sign-in:** every page and route as a stranger, a learner, a person taken off the list, and with an old or invented cookie. Server actions and the data requests of pages (`RSC` header) too, not
   only whole pages. Google answers that are wrong, expired or for another app. Sending somebody to a foreign address after sign-in.
2. **Between people:** another person's review card, conversation, lesson, statistics and settings.
3. **Money:** the daily limit of answers and the monthly limit of the voice with many requests at once; a request that is cut off in the middle.
4. **Data:** every write in the app. What is left when it stops half-way? What happens when it runs twice?
5. **The move:** your own invented data with things the tool's author did not think of. Try to make `compare` say `THE SAME` when it is not. A person whose account was moved signs in
   with the invented Google and has their progress.
6. **Limits of Cloudflare** that the local runtime does not have: 100 values and 100 KB a statement, 50 bytes in a `LIKE`, 128 MB of memory with recordings of 3 MB, 30 seconds after the answer.
7. **The repository:** no e-mail address, key, account id or database id in any commit made since the copy.

**Result.** `docs/SECURITY-REVIEW.md` renewed: found and fixed, checked and in order, accepted, not verified. Repair small things yourself, each with a test that failed before. Give large ones back as a
short task.

**Done when** no high or middle finding is open, and all checks are green on the last commit of `main`.
