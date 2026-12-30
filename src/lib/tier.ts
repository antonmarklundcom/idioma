import type { PracticeMode, UserTier } from '@/lib/db/schema';

/**
 * Capability gating (PLAN.md §15.3) — "build the gate, not the commerce".
 *
 * There is no billing, no checkout, no pricing and no client-visible flag. This is
 * one server-side predicate over `users.tier`, which the owner flips by hand:
 *
 *   UPDATE users SET tier = 'premium' WHERE email = '…';
 *
 * Its purpose is per-user control of an EXPENSIVE mode with no billing
 * infrastructure — the concrete case §15.3 names is enabling real-time voice for
 * one user for one month against the $10 credit, without enabling it for everyone.
 *
 * Enforce it server-side only. A client-side check is decoration: the browser can
 * call the route directly, so the route is where the answer has to be decided.
 */

/**
 * Modes that cost enough per turn to be worth gating. Empty today, on purpose: `live` is
 * still the turn-based loop (§4.3) and costs the same as a lesson turn. It used to be
 * listed here, which locked every newly invited family member out of conversation until
 * somebody edited their row by hand. Add the REAL-TIME mode here when it exists.
 */
const PREMIUM_MODES: ReadonlySet<PracticeMode> = new Set<PracticeMode>();

/** True when the mode is reachable on this tier. Any future live-token route calls this too. */
export function tierAllowsMode(tier: UserTier, mode: PracticeMode): boolean {
  return tier === 'premium' || !PREMIUM_MODES.has(mode);
}
