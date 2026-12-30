# M8: the family moves (Opus 5.6, on the owner's laptop, with him, about an hour)

Repository antonmarklundcom/idioma-cf, `main` at the commit that passed M7. Read `prompts/cloudflare/README.md`, `docs/CLOUDFLARE-PLAN.md`, sections 5 and 9, and `docs/MOVE-DATA.md` first.
Choose a time when nobody practises. Ask for his yes before each step marked **yes**. After any error: stop. The old app still has everything.

**Before**
1. All checks green on this commit. The steps for `live` in `docs/CLOUDFLARE-SETUP.md` are done, **without** an address, and the database is empty. The live return address is in the Google client. He has told the family.
2. Write down the current value names on Vercel. He keeps the present `INVITED_EMAILS` and `OWNER_EMAILS` where he can find them.

**The switch**
3. **yes** Lock the old app: on the real Vercel project `INVITED_EMAILS` **and** `OWNER_EMAILS` each become one address that does not exist (**not empty**: empty lets everybody with an account in), for Production and
   Preview, then **Redeploy**. The same on the
   second project if it uses the same database. Check with a learner's phone and with his own that both are refused.
4. Wait two minutes. `read` into a first folder, `read` into a second. The digests must be the same; otherwise somebody is still writing.
5. **yes** `sql`, load into the empty live database, export, `compare`, `people`. Only `THE SAME`. Otherwise make another empty database and begin again at 4.
6. **yes** Give `idioma-live` its address in the panel.
7. He signs in first. Same points, same streak, same finished lessons as in step 5. Days practised and points of the week may differ: the old app counted evenings wrong. `/admin` opens. The voice test speaks. One spoken answer works and is still there after closing the app.
8. The others, one after the other: sign in, compare the streak, allow the microphone, put it on the home screen, **delete the old icon**.

**The first evening and the next day:** look at the log for errors, and at whether each of the four practised.

**Way back.** Until somebody has practised: put both lists back and redeploy. After that: first lock `idioma-live` with the same two lists, wait two minutes, export twice (must be equal), `back` into a new Neon
database, `compare`, then its address **and** both old lists into Vercel, redeploy. Do it when somebody sees another
person's data, saved progress is missing, or nobody can sign in for an hour.

**After**
9. In `idioma`, change nothing: the old app is the way back. Tag the commit that went live in `idioma-cf`.
10. Update `README.md`, `STATUS.md`, `NEXT-SESSION.md` and `docs/HOSTING.md`: it runs on Cloudflare since this date, the way back ends in 14 days, no database change before then.
11. After 14 days, with his yes for each: delete the copies on the laptop, the two Vercel projects, the Neon database (archive the repository `idioma` on GitHub), the old return address in Google. Then a small pull request removes `drizzle/`, the Neon
    package and the parts of the move tool that need them. Keep one last export.

**Done when** the live database was `THE SAME`, all four have finished one session on the new address, and the log is clean the next day.
