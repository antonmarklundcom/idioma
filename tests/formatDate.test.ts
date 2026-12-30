import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatDateTime, formatDay } from '@/lib/formatDate';

const LATE = new Date('2026-12-31T01:30:00Z');

describe('dates in the learner’s language and on their clock', () => {
  it('writes Swedish and Spanish the way they are written', () => {
    assert.equal(formatDay(LATE, 'sv', 'Europe/Stockholm'), '31 dec.');
    assert.match(formatDateTime(LATE, 'sv', 'Europe/Stockholm'), /31 dec\. 0?2:30/);
    assert.match(formatDay(LATE, 'es', 'UTC'), /31.*dic/);
  });

  it('uses the learner’s day, not the server’s', () => {
    assert.equal(formatDay(LATE, 'en', 'America/Asuncion'), 'Dec 30');
  });

  it('still answers for a missing or unknown time zone', () => {
    assert.ok(formatDay(LATE, 'sv', null).length > 0);
    assert.ok(formatDay(LATE, 'sv', 'Nowhere/Land').length > 0);
  });
});
