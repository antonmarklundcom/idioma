import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { ListenPractice } from '@/components/listen/ListenPractice';
import { EmptyState } from '@/components/ui/EmptyState';
import { getUserLocale } from '@/lib/getUserLocale';
import { t } from '@/lib/i18n';
import { getCompletedLessonIds, getLessonsForPair } from '@/lib/lessons';
import { getListenItems } from '@/lib/listening';

const ITEMS_PER_ROUND = 8;

export default async function ListenPage() {
  const session = await auth();
  if (!session?.user) redirect('/');
  if (!session.user.languagePairId) redirect('/onboarding');

  const [lessons, completed, locale] = await Promise.all([
    getLessonsForPair(session.user.languagePairId),
    getCompletedLessonIds(session.user.id),
    getUserLocale(session.user.id),
  ]);
  const items = await getListenItems(
    completed,
    lessons.map((lesson) => lesson.id),
    ITEMS_PER_ROUND,
  );
  const strings = t(locale);

  return (
    <div className="flex flex-1 flex-col">
      <h1 className="heading-page mx-auto w-full max-w-lg px-5 pt-8 sm:px-6">
        {strings.listen.title}
      </h1>
      {items.length > 0 ? (
        <ListenPractice items={items} locale={locale} />
      ) : (
        <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-5 px-5 py-8">
          <EmptyState emoji="🎧" className="w-full">
            {strings.listen.empty}
          </EmptyState>
          <Link href="/today" className="btn-primary">
            {strings.today.title}
          </Link>
        </div>
      )}
    </div>
  );
}
