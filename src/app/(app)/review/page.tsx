import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { getDueReviewItems } from '@/lib/srs';
import { getUserLocale } from '@/lib/getUserLocale';
import { ReviewSession } from '@/components/review/ReviewSession';
import type { ReviewCard } from '@/types';

// PLAN.md §13.4: one round is up to 10 due items. The queue is read here rather
// than fetched from /api/review by the client - same data, one less round trip -
// and only the fields the UI needs cross to the browser (scheduling state stays
// on the server, where the grades are applied).
export default async function ReviewPage() {
  const session = await auth();
  if (!session?.user) redirect('/');
  if (!session.user.languagePairId) redirect('/onboarding');

  const [due, locale] = await Promise.all([
    getDueReviewItems({
      userId: session.user.id,
      languagePairId: session.user.languagePairId,
    }),
    getUserLocale(session.user.id),
  ]);

  const cards: ReviewCard[] = due.map((item) => ({
    id: item.id,
    kind: item.kind,
    front: item.front,
    back: item.back,
  }));

  // Always the same element, empty queue or not: grading the last card refreshes this
  // page, and swapping to a separate "nothing due" page at that moment threw away the
  // round's own finish screen.
  return (
    <div className="flex flex-1 flex-col">
      <ReviewSession
        cards={cards}
        coachingProfile={session.user.coachingProfile ?? null}
        locale={locale}
        showHeading
      />
    </div>
  );
}
