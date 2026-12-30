import { auth } from '@/lib/auth';
import { LessonPlayer } from '@/components/lesson/LessonPlayer';
import { getUserLocale } from '@/lib/getUserLocale';
import { t } from '@/lib/i18n';

// Free conversation practice, no fixed curriculum. Moved here from /lesson in
// Phase 5, which turned /lesson into the curriculum browser (PLAN.md §8).
export default async function LessonPracticePage() {
  const session = await auth();
  const locale = session?.user ? await getUserLocale(session.user.id) : 'en';

  return (
    <LessonPlayer
      coachingProfile={session?.user?.coachingProfile ?? null}
      initialPrompt={t(locale).lessonPlayer.freePracticePrompt}
      locale={locale}
    />
  );
}
