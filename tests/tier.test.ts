import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { PracticeMode, UserTier } from '@/lib/db/schema';
import { tierAllowsMode } from '@/lib/tier';

// PLAN.md §15.3 — "build the gate, not the commerce". The gate is one predicate, and
// the thing it must never do is gate the $0 core product: lessons and reviews are the
// app, and gating them would gate the app itself.

const MODES: PracticeMode[] = ['lesson', 'live', 'review'];
const TIERS: UserTier[] = ['free', 'premium'];

describe('tierAllowsMode', () => {
  it('never gates lessons or reviews, on any tier', () => {
    for (const tier of TIERS) {
      assert.equal(tierAllowsMode(tier, 'lesson'), true);
      assert.equal(tierAllowsMode(tier, 'review'), true);
    }
  });

  // Every new account starts on 'free'. While `live` is the ordinary turn-based loop, a
  // gate on it locked each invited family member out until someone edited their row.
  it('opens every mode that exists today, on any tier', () => {
    for (const tier of TIERS) {
      for (const mode of MODES) {
        assert.equal(tierAllowsMode(tier, mode), true, `${tier} should reach ${mode}`);
      }
    }
  });
});
