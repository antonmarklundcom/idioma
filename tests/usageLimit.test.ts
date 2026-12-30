import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { FAKE_DATABASE_URL, startNeonServer } from './support/neonServer';
import { usageLog, users } from '@/lib/db/schema';

// The daily cap is what stands between a runaway loop and the owner's AI bill, and the
// way it used to fail - every simultaneous request reading the same low count - only
// shows against a real database. So this one test has one: in memory, in this process.

describe('reserveDailyLessonAttempt', () => {
  let neon: Awaited<ReturnType<typeof startNeonServer>>;
  let reserve: typeof import('@/lib/usage').reserveDailyLessonAttempt;
  const realFetch = globalThis.fetch;

  before(async () => {
    neon = await startNeonServer();
    process.env.DATABASE_URL = FAKE_DATABASE_URL;
    globalThis.fetch = (_url, init) => realFetch(neon.url, { method: 'POST', body: init?.body });
    ({ reserveDailyLessonAttempt: reserve } = await import('@/lib/usage'));
  });
  after(async () => {
    globalThis.fetch = realFetch;
    delete process.env.DATABASE_URL;
    await neon.close();
  });

  async function learnerWith(attempts: number, createdAt = new Date()): Promise<string> {
    const [user] = await neon.db
      .insert(users)
      .values({ email: `learner-${attempts}-${createdAt.getTime()}-${Math.random()}@example.test` })
      .returning({ id: users.id });
    if (attempts > 0) {
      await neon.db
        .insert(usageLog)
        .values(Array.from({ length: attempts }, () => ({ userId: user.id, kind: 'lesson_attempt', createdAt })));
    }
    return user.id;
  }

  it('gives out the hundredth attempt and refuses the one after it', async () => {
    const user = await learnerWith(99);
    assert.equal(await reserve(user), true);
    assert.equal(await reserve(user), false);
  });

  it('never lets simultaneous requests past the cap between them', async () => {
    const user = await learnerWith(95);
    const answers = await Promise.all(Array.from({ length: 25 }, () => reserve(user)));
    assert.ok(answers.filter(Boolean).length <= 5, `${answers.filter(Boolean).length} got through, 5 were left`);
  });

  it("counts today only, and only this learner's own attempts", async () => {
    await learnerWith(100);
    const yesterday = await learnerWith(100, new Date(Date.now() - 86_400_000));
    assert.equal(await reserve(yesterday), true);
  });
});
