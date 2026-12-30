# Setup checklist for the owner

The shortest way from this branch to four people practising. Never paste a key into a chat, a file or
GitHub: keys go only into the Vercel page below.

## 1. Before merging (5 minutes, required)

The invite list now decides who gets in, **on every page view**. Someone missing from it is signed out.

1. Open [Vercel](https://vercel.com/dashboard) → project **idioma** → **Settings** → **Environment Variables**.
2. Set these two for **Production**, comma between addresses:

   | Name | What goes in |
   |---|---|
   | `INVITED_EMAILS` | The Google address of **everyone**, also those who already have an account |
   | `OWNER_EMAILS` | Your own Google address |

3. Open [Google Auth Platform → Audience](https://console.cloud.google.com/auth/audience). If it says
   **Testing**, add the same addresses under **Test users**.

## 2. Merge

Merge the pull request. Vercel builds and publishes by itself, with the new settings. This branch
does not change the database.

## 3. Bring in the lessons (10 minutes)

Merging does not change the lessons in the live app.

1. Open the app → ⚙️ → **Admin** → the lesson import.
2. Tick **Update lessons that already exist**. Progress is kept.
3. Import these files from `content/lessons/`, one at a time:
   - the nine that start with `es-py-sv-` (three are new: lessons 25–36)
   - `es-py-en-a1-01-04.json` and `es-py-en-a1-05-08.json` (one corrected exercise each)

## 4. The voice

On the same Admin page, press the test under **The tutor's voice**. If you hear it, you are done: each
recording is made the first time somebody taps it, then kept.

Optional, to make them all at once: `npm run audio:generate` on your own computer. It uses about
88 000 of Google's one million free characters a month.

## 5. On each phone (2 minutes)

1. Open the app's address and sign in with the invited Google account.
2. Allow the microphone when asked.
3. Add it to the home screen: iPhone **Share → Add to Home Screen**, Android **⋮ → Add to Home screen**.
4. The parents: the first screen should already be in Swedish. If not, choose "Spanska (Paraguay), förklarad på svenska".

## The other keys (should already be there)

Only if something is missing. All of them live on the same Vercel page, for **Production**. After
changing one, open **Deployments → ⋯ → Redeploy**.

| Name | Where it comes from |
|---|---|
| `DATABASE_URL` | [Neon](https://console.neon.tech) → your project → **Connect** → pooled connection |
| `AUTH_SECRET` | Run `npx auth secret` and copy the result |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | [Google Cloud → Credentials](https://console.cloud.google.com/apis/credentials) → OAuth client |
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/apikey) |
| `GOOGLE_TTS_API_KEY` | [Google Cloud → Credentials](https://console.cloud.google.com/apis/credentials) → API key, limited to Cloud Text-to-Speech |
| `RUN_MIGRATIONS_ON_DEPLOY` | The word `true`, for Production only |

Not needed any more: `PREMIUM_USER_EMAILS`. Conversation is open to everyone who is invited.

## To remove someone

Take the address out of `INVITED_EMAILS` and redeploy. They are signed out at once; their progress stays.
