import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import { DrizzleAdapter } from '@auth/drizzle-adapter';
import { db } from './db';
import { sql } from 'drizzle-orm';
import { accounts, sessions, users, verificationTokens } from './db/schema';
import { isAllowedToSignIn, isOwnerEmail } from './owner';

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  providers: [Google],
  session: { strategy: 'database' },
  pages: {
    signIn: '/',
    // Auth.js's own error page is English and says nothing useful to a parent whose
    // other Google account is the invited one. The landing page explains it instead.
    error: '/',
  },
  callbacks: {
    /**
     * The invite gate: only the family gets in. The rule, including what an empty list
     * means, is in lib/owner.ts. An address Google itself says is unverified is refused,
     * because the whole gate rests on the address being theirs.
     */
    async signIn({ user, profile }) {
      if (profile?.email_verified === false) return false;
      const email = user.email?.trim().toLowerCase();
      const alreadyKnown = email
        ? (
            await db
              .select({ id: users.id })
              .from(users)
              .where(sql`lower(${users.email}) = ${email}`)
          ).length > 0
        : false;
      return isAllowedToSignIn({ email, alreadyKnown });
    },
    async session({ session, user }) {
      // Someone taken off the list is signed out everywhere on their next request: every
      // page and route reads `session.user`, and without it they are a stranger.
      // `user: undefined` must be spelled out: auth() returns `{ user, ...ourResult }`, so
      // merely leaving the key off hands the full database user straight back.
      if (!isAllowedToSignIn({ email: user.email, alreadyKnown: true })) {
        return { expires: session.expires, user: undefined } as unknown as typeof session;
      }
      session.user.id = user.id;
      // OWNER_EMAILS wins over the row. The role column can be lost to a bad UPDATE or
      // a restore from an older dump; the environment variable is what makes locking
      // yourself out of your own admin page impossible.
      session.user.role = isOwnerEmail(user.email) ? 'admin' : user.role;
      session.user.languagePairId = user.languagePairId;
      session.user.level = user.level;
      session.user.coachingProfile = user.coachingProfile;
      session.user.focusSkills = user.focusSkills;
      session.user.timezone = user.timezone;
      session.user.handsFreeTurnTaking = user.handsFreeTurnTaking;
      // PLAN.md §15.3: read here so the capability check is one field lookup on a
      // session the route already has. It is never sent to the browser as a feature
      // flag - the gate is the server check, not this value.
      session.user.tier = user.tier;
      // What the tutor knows about them, and how they want to be explained to
      // (ROADMAP.md P1.5b follow-on item 6). Read on every graded turn, so it rides
      // the session rather than costing the attempt route another query.
      session.user.profileNotes = user.profileNotes;
      session.user.factLearning = user.factLearning;
      session.user.explanationLanguage = user.explanationLanguage;
      return session;
    },
  },
});
