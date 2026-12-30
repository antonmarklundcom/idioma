import assert from 'node:assert/strict';
import { and, eq, isNotNull } from 'drizzle-orm';
import { t, type Locale } from '../../src/lib/i18n';
import { errorPatterns, languagePairs, lessonContent, practiceSessions, reviewItems, users } from '../../src/lib/db/schema';
import { openPhone, type Browser, type Page } from './browser';
import { inspectScreen } from './pageChecks';
import type { Check, TestDatabase } from './run';

export type Path = { name: string; pair: string; language: string; locale: Locale; email: string };

const exactly = (text: string) => ({ name: text, exact: true });

/** Record for a moment and stop, as a person would: tap, talk, tap. */
async function record(page: Page, locale: Locale) {
  const strings = t(locale).recorder;
  await page.getByRole('button', exactly(strings.startRecording)).click();
  await page.getByText(/^\d+s \/ \d+s$/).waitFor();
  await page.waitForTimeout(250);
  await page.getByRole('button', exactly(strings.stopRecording)).click();
}

/** Every screen a person meets, from the sign-in page to Settings, on one language path. */
export async function walkPath(browser: Browser, origin: string, db: TestDatabase, path: Path, check: Check) {
  const { locale } = path;
  const words = t(locale);
  const phone = await openPhone(browser, { language: path.language, origin });
  const { page } = phone;
  let screens = 0;
  const faults: string[] = [];
  const see = async (label: string) => {
    screens += 1;
    const fault = await inspectScreen(page, locale, `${path.name}-${label}`);
    if (fault) faults.push(fault);
  };
  const go = async (to: string) => {
    await page.goto(origin + to);
    await page.waitForLoadState('networkidle');
  };
  const button = (text: string) => page.getByRole('button', exactly(text));

  /** Walks a guided lesson from its word list to its last button. */
  async function doLesson(prefix: string) {
    const player = words.lessonPlayer;
    await page.getByText(player.vocabTitle).waitFor();
    await see(`${prefix}-words`);
    const afterWords = button(player.onToTheConversation).or(button(player.startExercises));
    if (await button(player.onToTheConversation).isVisible()) {
      await afterWords.click();
      await page.getByText(player.dialogueTitle).waitFor();
      await see(`${prefix}-dialogue`);
      await button(player.yourTurnNow).click();
    } else {
      await afterWords.click();
    }
    for (let n = 1; ; n++) {
      const [, now, total] = (await page.getByText(new RegExp(player.exerciseOf(77, 88).replace('77', '(\\d+)').replace('88', '(\\d+)'), 'i')).first().innerText()).match(/(\d+)\D+(\d+)/)!;
      assert.equal(Number(now), n, 'an exercise was skipped');
      if (n === 1) await see(`${prefix}-exercise`);
      await record(page, locale);
      const last = now === total;
      const next = button(last ? player.finishLesson : player.nextExercise);
      await next.waitFor();
      if (n === 1 || last) await see(`${prefix}-feedback-${last ? 'last' : 'first'}`);
      await next.click();
      if (last) return Number(total);
      await next.waitFor({ state: 'hidden' });
    }
  }

  async function speakFreelyAndFinish(prefix: string) {
    await page.getByRole('heading', exactly(words.today.stepSpeak)).waitFor();
    await page.getByText(words.lessonPlayer.freePracticePrompt).waitFor();
    await see(`${prefix}-speak`);
    await record(page, locale);
    await button(words.today.continue).click();
    await page.getByRole('heading', exactly(words.today.finishTitle)).waitFor();
    await see(`${prefix}-finished`);
  }

  /**
   * Answers the cards of one review round. Returns the fronts in the order shown, so the
   * caller can prove that none was skipped or shown twice.
   */
  async function reviewRound(expected: number, prefix: string): Promise<string[]> {
    const strings = words.reviewSession;
    const fronts: string[] = [];
    for (let n = 1; n <= expected; n++) {
      await page.getByText(new RegExp(`^${strings.cardOf(n, expected)}$`, 'i')).waitFor();
      fronts.push(await page.locator('main .card p').nth(1).innerText());
      if (n === 1) await see(`${prefix}-card`);
      if (n % 3 === 0) {
        await button(strings.dontKnow).click();
        await button(strings.showAgain).click();
      } else if (n % 3 === 1) {
        await record(page, locale);
        await button(strings.gotIt).waitFor();
        if (n === 1) await see(`${prefix}-answered`);
        await button(strings.gotIt).click();
      } else {
        await button(strings.typeInstead).click();
        await page.getByPlaceholder(strings.typePlaceholder).fill('correct');
        if (n === 2) await see(`${prefix}-typing`);
        await button(strings.checkAnswer).click();
        await button(strings.easy).click();
      }
    }
    return fronts;
  }

  async function listenRound(expected: number, prefix: string) {
    for (let n = 1; n <= expected; n++) {
      await page.getByText(words.listen.itemOf(n, expected), { exact: true }).waitFor();
      if (n === 1) await button(words.listen.play).click();
      const option = page.locator('main button.card:enabled').first();
      await option.waitFor();
      if (n === 1) await see(`${prefix}-question`);
      await option.click();
      if (n === 1) await see(`${prefix}-answer`);
      await button(words.listen.next).click();
    }
  }

  await check(`${path.name}: sign-in page, then Google, then the questions`, async () => {
    await go('/');
    await page.getByText(words.landing.tagline).waitFor();
    await see('01-signin');
    phone.signInAs.email = path.email;
    await button(words.landing.signIn).click();
    await page.waitForURL('**/onboarding');
    await page.getByRole('heading', exactly(words.onboarding.title)).waitFor();
    await see('02-onboarding');
    const [pair] = await db.select().from(languagePairs).where(eq(languagePairs.code, path.pair));
    assert.equal(await page.locator('input[name=languagePairId]:checked').inputValue(), pair.id, 'wrong path preselected');
    await page.getByLabel(words.onboarding.aboutYouCity).fill('Testby');
    await button(words.onboarding.startLearning).click();
    await page.waitForURL('**/onboarding/welcome**');
    await page.getByText(words.onboardingWelcome.title).waitFor();
    await see('03-welcome');
    await page.getByRole('link', exactly(words.onboardingWelcome.continueButton)).click();
    await page.waitForURL('**/today');
  });

  const [user] = await db.select().from(users).where(eq(users.email, path.email));
  assert.ok(user?.languagePairId, `${path.name}: onboarding did not save`);
  const mine = eq(reviewItems.userId, user.id);
  const finished = () =>
    db
      .select()
      .from(practiceSessions)
      .where(and(eq(practiceSessions.userId, user.id), eq(practiceSessions.mode, 'lesson'), isNotNull(practiceSessions.lessonId)));

  await check(`${path.name}: the first session, from the words to the finish screen`, async () => {
    await page.getByRole('heading', exactly(words.today.stepLesson)).waitFor();
    await doLesson('04-today1');
    await speakFreelyAndFinish('05-today1');
    const sessions = await finished();
    assert.equal(sessions.length, 1);
    assert.ok(sessions[0].endedAt);
    const [lesson] = await db.select().from(lessonContent).where(eq(lessonContent.id, sessions[0].lessonId!));
    assert.equal(lesson.position, 1, 'a beginner starts at lesson 1');
    const queued = await db.select().from(reviewItems).where(and(mine, eq(reviewItems.kind, 'vocab')));
    assert.equal(queued.length, (lesson.content as { vocab: unknown[] }).vocab.length);
  });

  await check(`${path.name}: the second session keeps every card and every step`, async () => {
    // The fake tutor finds a mistake in fill-the-gap answers; make sure there is one to review.
    await page.request.post(`${origin}/api/lesson/attempt`, { data: { text: 'wrong', promptContext: 'x' } });
    await page.waitForTimeout(300);
    assert.ok((await db.select().from(errorPatterns).where(eq(errorPatterns.userId, user.id))).length > 0);
    await go('/today');
    await page.getByRole('heading', exactly(words.today.stepReview)).waitFor();
    const fronts = await reviewRound(5, '06-warmup');
    assert.equal(new Set(fronts).size, 5, `a card came twice: ${fronts.join(' | ')}`);
    assert.ok(fronts[0].includes(locale === 'es' ? 'is late' : 'soy en casa'), `own mistake first, got "${fronts[0]}"`);
    await page.getByRole('heading', exactly(words.listen.step)).waitFor();
    await listenRound(4, '07-today2-listen');
    await page.getByRole('heading', exactly(words.today.stepLesson)).waitFor();
    await doLesson('08-today2');
    await speakFreelyAndFinish('09-today2');
    assert.equal(new Set((await finished()).map((s) => s.lessonId)).size, 2, 'the second lesson is a new one');
  });

  await check(`${path.name}: leaving a lesson half-way does not count as finishing it`, async () => {
    const lessons = await db
      .select()
      .from(lessonContent)
      .where(eq(lessonContent.languagePairId, user.languagePairId!));
    const third = lessons.find((l) => l.position === 3)!;
    await go(`/lesson/${third.id}`);
    await see('10-lesson-page');
    const player = words.lessonPlayer;
    await button(player.onToTheConversation).or(button(player.startExercises)).click();
    if (await button(player.yourTurnNow).isVisible()) await button(player.yourTurnNow).click();
    await record(page, locale);
    await button(player.nextExercise).waitFor();
    await page.waitForTimeout(300);
    await go('/lesson'); // leaving sends the "I left" signal, which stamps an end time
    await page.waitForTimeout(500);
    const left = (await finished()).find((s) => s.lessonId === third.id);
    assert.ok(left?.endedAt, 'the session should have been closed on leaving');
    await go('/lesson');
    await see('11-lessons');
    const next = page.locator('main a', { hasText: words.lessons.nextUp }).first();
    assert.ok((await next.innerText()).includes(third.title), 'the lesson that was left is still the next one');
  });

  await check(`${path.name}: a review round shows each due card once`, async () => {
    const now = new Date();
    const due = (await db.select().from(reviewItems).where(mine)).filter((item) => item.dueAt <= now);
    const expected = Math.min(10, due.length);
    assert.ok(expected >= 5, `too few cards due to prove anything: ${expected}`);
    await go('/review');
    const fronts = await reviewRound(expected, '12-review');
    assert.equal(new Set(fronts).size, expected, `a card came twice: ${fronts.join(' | ')}`);
    await page.getByText(words.reviewSession.roundComplete).waitFor();
    await page.waitForTimeout(500); // the refresh after the last grade must not replace this screen
    await page.getByText(words.reviewSession.roundComplete).waitFor();
    await see('13-review-done');
  });

  await check(`${path.name}: listening practice on its own`, async () => {
    await go('/listen');
    await listenRound(8, '14-listen');
    await page.getByRole('link', exactly(words.listen.again)).waitFor();
    await see('15-listen-done');
  });

  await check(`${path.name}: a conversation, with the microphone reopening by itself`, async () => {
    await go('/live');
    await see('16-live');
    await record(page, locale);
    await page.getByText(new RegExp(`^${words.live.turnOf(2)}$`, 'i')).waitFor();
    // Hands-free: after the tutor has spoken the microphone opens without a tap.
    await button(words.recorder.stopRecording).waitFor();
    await page.getByText(/^\d+s \/ \d+s$/).waitFor();
    await button(words.recorder.stopRecording).click();
    await page.getByText(new RegExp(`^${words.live.turnOf(3)}$`, 'i')).waitFor();
    await see('17-live-turn');
  });

  await check(`${path.name}: Settings can be read and saved`, async () => {
    await go('/settings');
    await see('18-settings');
    await button(words.settings.saveChanges).click();
    await page.getByText(words.settings.savedOk).waitFor();
  });

  for (const [n, to] of ['/dashboard', '/history', '/review/problems', '/placement', '/lesson/practice'].entries()) {
    await check(`${path.name}: ${to}`, async () => {
      await go(to);
      await see(`${19 + n}-${to.slice(1).replace('/', '-')}`);
    });
  }

  await check(`${path.name}: a saved conversation can be opened again`, async () => {
    await go('/history');
    await page.locator('main li a').last().click();
    await page.waitForURL('**/history/*');
    await page.getByText(words.history.youSaid).first().waitFor();
    await see('24-history-open');
  });

  await check(`${path.name}: every screen is in the right language, fits the phone, and is big enough`, async () => {
    assert.ok(screens >= 25, `only ${screens} screens were looked at`);
    if (faults.length > 0) throw new Error(faults.join('\n'));
  });
  await check(`${path.name}: nothing outside the app was called, and the browser saw no errors`, async () => {
    assert.deepEqual(phone.outside, []);
    assert.deepEqual(phone.errors, []);
  });
  await phone.context.close();
}
