import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { t } from '../../src/lib/i18n';
import {
  languagePairs,
  lessonContent,
  practiceSessions,
  reviewItems,
  sessions,
  usageLog,
  users,
} from '../../src/lib/db/schema';
import { openPhone, type Browser } from './browser';
import { inspectScreen } from './pageChecks';
import type { Check, TestDatabase } from './run';

type Server = { origin: string };

/** Who gets in, who stays out, and what one person can do to another or to the bill. */
export async function checkAccess(args: {
  browser: Browser;
  db: TestDatabase;
  /** The normal server, and one whose invite list no longer has `removed`. */
  server: Server;
  serverAfterRemoval: Server;
  emails: { owner: string; learner: string; other: string; removed: string; stranger: string; mixedCase: string };
  modelCalls: (marker: string) => number;
  check: Check;
}) {
  const { browser, db, server, serverAfterRemoval, emails, check } = args;
  const [pair] = await db.select().from(languagePairs).where(eq(languagePairs.code, 'es-PY>sv-speaker'));

  /** A made-up person who is already signed in: a user row plus a session row. */
  async function person(email: string) {
    const [user] = await db
      .insert(users)
      .values({ email, name: 'Test Person', languagePairId: pair.id, nativeLang: 'sv', targetLang: 'es-PY', level: 'A1' })
      .returning();
    const token = randomUUID();
    await db.insert(sessions).values({ sessionToken: token, userId: user.id, expires: new Date(Date.now() + 86_400_000) });
    const call = (path: string, init: RequestInit = {}, at: Server = server) =>
      fetch(at.origin + path, {
        redirect: 'manual',
        ...init,
        headers: {
          cookie: `authjs.session-token=${token}`,
          'content-type': 'application/json',
          'accept-language': 'sv-SE',
          ...init.headers,
        },
      });
    const send = (method: string, path: string, body: unknown) => call(path, { method, body: JSON.stringify(body) });
    return { user, call, send };
  }

  const owner = await person(emails.owner);
  const learner = await person(emails.learner);
  const other = await person(emails.other);
  const removed = await person(emails.removed);

  async function signInAs(email: string) {
    const phone = await openPhone(browser, { language: 'sv-SE', origin: server.origin });
    phone.signInAs.email = email;
    await phone.page.goto(server.origin);
    await phone.page.getByRole('button', { name: t('sv').landing.signIn }).click();
    return phone;
  }

  for (const [who, email] of [
    ['a Google account nobody invited', emails.stranger],
    ['an invited address Google has not verified', `unverified:${emails.mixedCase}`],
  ]) {
    await check(`access: ${who} is turned away, in Swedish, and leaves no account behind`, async () => {
      const { page, context } = await signInAs(email);
      await page.getByText(t('sv').landing.notInvited).waitFor();
      const fault = await inspectScreen(page, 'sv', `access-refused-${email.includes(':') ? 'unverified' : 'stranger'}`);
      assert.equal(fault, '');
      const address = email.replace('unverified:', '');
      assert.equal((await db.select().from(users).where(eq(users.email, address))).length, 0);
      assert.equal((await context.cookies()).some((c: { name: string }) => c.name.includes('session-token')), false);
      await context.close();
    });
  }

  await check('access: an invited address gets in however it is capitalised', async () => {
    const { page, context } = await signInAs(emails.mixedCase.toUpperCase());
    await page.waitForURL('**/onboarding');
    type Cookie = { name: string; httpOnly: boolean; sameSite: string };
    const cookie = (await context.cookies()).find((c: Cookie) => c.name.includes('session-token'));
    assert.deepEqual([cookie.httpOnly, cookie.sameSite], [true, 'Lax']);
    await context.close();
  });

  await check('access: a person taken off the list is out at once, session or not', async () => {
    assert.equal((await removed.call('/today')).status, 200, 'still invited here');
    const page = await removed.call('/today', {}, serverAfterRemoval);
    assert.equal(page.status, 307);
    assert.equal(new URL(page.headers.get('location')!, serverAfterRemoval.origin).pathname, '/');
    for (const path of ['/api/me', '/api/review', '/api/lessons', '/api/progress']) {
      assert.equal((await removed.call(path, {}, serverAfterRemoval)).status, 401, path);
    }
    const session = await (await removed.call('/api/auth/session', {}, serverAfterRemoval)).json();
    assert.equal(session?.user, undefined);
    assert.equal((await learner.call('/today', {}, serverAfterRemoval)).status, 200, 'the others stay in');
  });

  await check('access: every API route refuses a visitor who is not signed in', async () => {
    const root = join(process.cwd(), 'src', 'app', 'api');
    const routes = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter(
      (file) => file.endsWith('route.ts') && !file.startsWith('auth'),
    );
    assert.ok(routes.length >= 15);
    for (const file of routes) {
      const path = `/api/${file.replace(/\/?route\.ts$/, '').replace(/\[\w+\]/g, randomUUID())}`;
      const methods = readFileSync(join(root, file), 'utf8').matchAll(/export async function (GET|POST|PUT|PATCH|DELETE)/g);
      for (const [, method] of methods) {
        const response = await fetch(server.origin + path, { method, body: method === 'GET' ? undefined : '{}' });
        assert.equal(response.status, 401, `${method} ${path}`);
      }
    }
  });

  await check('access: a learner cannot reach the owner tools', async () => {
    assert.equal((await learner.call('/admin')).status, 307);
    assert.equal((await learner.call('/api/admin/content')).status, 403);
    assert.equal((await learner.send('POST', '/api/admin/content', [])).status, 403);
    assert.equal((await learner.send('DELETE', '/api/admin/content', { id: randomUUID() })).status, 403);
    assert.equal((await learner.call('/api/admin/models')).status, 403);
    assert.equal((await learner.send('PUT', '/api/admin/models', {})).status, 403);
    assert.equal((await learner.send('POST', '/api/admin/models/test', {})).status, 403);
    assert.equal((await learner.send('POST', '/api/admin/tts/test', {})).status, 403);
    assert.equal((await owner.call('/admin')).status, 200);
  });

  await check('access: nobody can make themselves an administrator', async () => {
    const extra = { role: 'admin', tier: 'premium', email: emails.owner, id: owner.user.id };
    assert.equal((await learner.send('PATCH', '/api/me/preferences', { uiLocale: 'sv', ...extra })).status, 200);
    const profile = {
      languagePairId: pair.id,
      level: 'A1',
      coachingProfile: 'confidence_first',
      focusSkills: ['listening'],
      timezone: 'Europe/Stockholm',
    };
    assert.equal((await learner.send('PATCH', '/api/me', { ...profile, ...extra })).status, 200);
    const [row] = await db.select().from(users).where(eq(users.id, learner.user.id));
    assert.deepEqual([row.role, row.tier, row.email], ['learner', 'free', emails.learner]);
    assert.equal((await learner.send('PATCH', '/api/me', { ...profile, timezone: 'Nowhere/Land' })).status, 400);
    assert.equal((await learner.call('/api/admin/content')).status, 403);
  });

  await check("access: another person's review card and history stay theirs", async () => {
    const [card] = await db
      .insert(reviewItems)
      .values({ userId: other.user.id, languagePairId: pair.id, kind: 'vocab', sourceRef: 'x#0', front: 'hemligt', back: 'secreto' })
      .returning();
    const [session] = await db
      .insert(practiceSessions)
      .values({ userId: other.user.id, languagePairId: pair.id, mode: 'live' })
      .returning();
    assert.equal((await learner.send('POST', '/api/review', { itemId: card.id, outcome: 'easy' })).status, 404);
    const attempt = await learner.send('POST', '/api/lesson/attempt', { text: 'peek', mode: 'review', reviewItemId: card.id });
    assert.equal(attempt.status, 404);
    assert.equal(args.modelCalls('secreto'), 0, 'their card must not reach the model');
    const [after] = await db.select().from(reviewItems).where(eq(reviewItems.id, card.id));
    assert.deepEqual(after, card);
    assert.equal((await learner.call(`/history/${session.id}`)).status, 404);
    assert.equal((await other.call(`/history/${session.id}`)).status, 200);
    assert.equal((await other.send('POST', '/api/review', { itemId: card.id, outcome: 'good' })).status, 200);
  });

  await check('access: twenty requests at once cannot pass the daily limit', async () => {
    await db
      .insert(usageLog)
      .values(Array.from({ length: 95 }, () => ({ userId: learner.user.id, kind: 'lesson_attempt' })));
    const answers = await Promise.all(
      Array.from({ length: 20 }, () =>
        learner.send('POST', '/api/lesson/attempt', { text: 'limit-test', promptContext: 'x', noSpokenReply: true }),
      ),
    );
    const allowed = answers.filter((a) => a.status === 200).length;
    assert.ok(allowed <= 5, `${allowed} got through, 5 were left`);
    assert.equal(answers.filter((a) => a.status === 429).length, 20 - allowed);
    assert.ok(args.modelCalls('limit-test') <= 5, `${args.modelCalls('limit-test')} model calls were made`);
    // And once it is reached, it stays reached - for this person only.
    assert.equal((await learner.send('POST', '/api/lesson/attempt', { text: 'limit-test', promptContext: 'x' })).status, 429);
    assert.equal(
      (await other.send('POST', '/api/lesson/attempt', { text: 'ok', promptContext: 'x', noSpokenReply: true })).status,
      200,
    );
  });

  await check('admin: import, refuse a duplicate, update in place, delete a practised lesson', async () => {
    const lesson = (languagePairCode: string, intro: string) => ({
      languagePairCode,
      level: 'A1',
      topic: 'first-encounters',
      title: 'Test lesson',
      position: 99,
      content: {
        intro,
        vocab: [{ term: 'hola', gloss: 'hej' }],
        exercises: [{ type: 'speak_prompt', prompt: 'Säg hej.', targetHints: ['hola'] }],
      },
    });
    const stored = () => db.select().from(lessonContent).where(eq(lessonContent.title, 'Test lesson'));
    const post = (query: string, body: unknown) => owner.send('POST', `/api/admin/content${query}`, body);

    const first = await post('', [lesson('es-PY>sv-speaker', 'one')]);
    assert.equal(first.status, 200, await first.text());
    // The same title for the English-speaking path is a different lesson.
    assert.equal((await post('', [lesson('es-PY>en-speaker', 'one')])).status, 200);
    assert.equal((await post('', [lesson('es-PY>sv-speaker', 'two')])).ok, false, 'a duplicate needs the tick box');

    const before = (await stored()).find((l) => l.languagePairId === pair.id)!;
    const update = await (await post('?update=1', [lesson('es-PY>sv-speaker', 'two')])).json();
    assert.deepEqual([update.imported, update.updated], [0, 1]);
    const rows = await stored();
    assert.equal(rows.length, 2);
    const after = rows.find((l) => l.languagePairId === pair.id)!;
    assert.equal(after.id, before.id, 'same lesson, so finished stays finished');
    assert.equal((after.content as { intro: string }).intro, 'two');

    const [practised] = await db
      .insert(practiceSessions)
      .values({ userId: other.user.id, languagePairId: pair.id, mode: 'lesson', lessonId: after.id })
      .returning();
    assert.equal((await owner.send('DELETE', '/api/admin/content', { id: after.id })).status, 200);
    assert.equal((await owner.send('DELETE', '/api/admin/content', { id: after.id })).status, 404);
    const kept = await db
      .select()
      .from(practiceSessions)
      .where(eq(practiceSessions.id, practised.id));
    assert.deepEqual(kept.map((s) => s.lessonId), [null], 'the history stays, without its lesson');
    for (const row of await stored()) await owner.send('DELETE', '/api/admin/content', { id: row.id });
  });

  await check('headers: pages cannot be framed, and the microphone is for this site alone', async () => {
    const { headers } = await learner.call('/today');
    assert.equal(headers.get('x-frame-options'), 'DENY');
    assert.equal(headers.get('x-content-type-options'), 'nosniff');
    assert.match(headers.get('permissions-policy') ?? '', /microphone=\(self\)/);
    assert.equal(headers.get('x-powered-by'), null);
  });
}
