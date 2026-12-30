# B1: lessons that speak and lead (Opus 5.6, cloud)

Repository antonmarklundcom/idioma-cf, after M8, branch from `main`, pull request into `main`. Read `prompts/cloudflare/README.md` and `docs/CLOUDFLARE-PLAN.md`, "Why lessons are silent today", first. **No database change.**

**Goal.** An older person who has never seen the app taps one button and is led through a lesson by a voice. They never wonder what to do next, and never sit in silence without knowing why.

**First, ten minutes:** repeat the four causes on the local Worker (open a lesson; make one recording fail; cut the connection). Ask the owner what the voice test in `/admin` said. If the voice itself did not work, that is the
first thing to repair.

**Build**
1. **One big button starts the lesson.** That tap also allows sound on an iPhone. Then a voice in the learner's own language says what they will be able to do (`splitIntro`, the short lead), and leads into the first word.
2. **Words one at a time:** the word is spoken, its meaning is shown, one main button "Next" and one "Hear it again". The complete list stays reachable. Saying it after the voice (`ShadowRun`) is offered, not required.
3. **Every exercise begins with its instruction spoken**, then what there is to hear, then it is clearly the learner's turn. "Hear it again" is always in the same place.
4. **One main button on each screen**, and one line that says what happens now. Large text. No timer, no automatic jump while somebody is thinking.
5. **An error concerns one recording, not the lesson.** Try once more by itself, then show "No sound. Tap to try again" at that place. Other recordings go on working. Only "this language has no voice" (409) is lasting. A lost
   connection and a refused `play()` say so too.
6. **Fetch the next recording ahead,** so there is no gap. Never fetch the whole lesson at once.
7. New sound in the audio route: `intro`, in the learner's own language, with the text taken from the lesson on the server. Key as for the others (`listenAudioKey`). No text from the browser is ever spoken.
8. **Voice library button in `/admin`** instead of `npm run audio:generate`: shows how many of the recordings exist, one tap makes all missing ones in groups of 20 while the page is open, with a stop button, stops at the monthly limit, can be repeated. First show how many characters it will use.

**Keep:** the limits on the voice and on answers, "Skip this step", the setting for sounds, the same behaviour in `/today` and in a single lesson, `reduced motion`. No new lesson content.

**Files.** `src/components/lesson/*`, `src/components/today/TodayFlow.tsx`, `src/components/listen/ListenSession.tsx` (same error rule), `src/lib/lessons.ts`, `src/lib/i18n.ts`, `src/app/api/lessons/[lessonId]/audio/route.ts`, `/admin`,
tests. `LessonPlayer.tsx` has almost 1,000 lines: split out the steps you change, not more.

**Done when**
- Browser test, Swedish path: from one tap the order of sounds is introduction, first word, and so on to the first exercise, without another tap except "Next".
- One recording fails, the next ones play. Connection lost: there is a visible sentence. Sound refused by the phone: there is a button.
- Every lesson of all three paths opens and has a main button at every step (run through all 96 without the tutor).
- The owner has tried it on the test version on an iPhone, and one of the parents finishes a lesson without help.
