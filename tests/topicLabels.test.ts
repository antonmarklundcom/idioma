import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import type { Locale } from '@/lib/i18n';
import { formatTopic } from '@/lib/topicLabels';

// A topic slug is English by construction. A lesson pack with a new topic and no label
// puts an English line in a Swedish or Spanish path, and nothing else would notice.

const PAIR_LOCALE: Record<string, Locale> = { 'en>es-speaker': 'es', 'es-PY>sv-speaker': 'sv' };

describe('topic labels', () => {
  const dir = join(process.cwd(), 'content', 'lessons');
  const lessons = readdirSync(dir).flatMap(
    (file) =>
      JSON.parse(readFileSync(join(dir, file), 'utf8')) as { languagePairCode: string; topic: string }[],
  );

  for (const [pair, locale] of Object.entries(PAIR_LOCALE)) {
    it(`has a ${locale} name for every topic in ${pair}`, () => {
      const topics = lessons.filter((l) => l.languagePairCode === pair).map((l) => l.topic);
      assert.ok(topics.length > 0);
      const missing = topics.filter((topic) => formatTopic(topic, locale) === formatTopic(topic, 'en'));
      assert.deepEqual(missing, []);
    });
  }

  it('still reads as words for a topic nobody has labelled', () => {
    assert.equal(formatTopic('some-new-topic', 'sv'), 'Some new topic');
  });
});
