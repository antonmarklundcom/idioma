import { redirect } from 'next/navigation';
import { auth, signIn } from '@/lib/auth';
import { HtmlLang } from '@/components/ui/HtmlLang';
import { getRequestLocale } from '@/lib/requestLocale';
import { t } from '@/lib/i18n';

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const session = await auth();
  // ROADMAP.md P0.4: signed-in users land on today's session, not on a wall of
  // stats. /dashboard is still one tap away in the nav.
  if (session?.user) {
    redirect('/today');
  }

  const [{ error }, locale] = await Promise.all([searchParams, getRequestLocale()]);
  const strings = t(locale).landing;

  return (
    <main
      lang={locale}
      className="flex min-h-screen flex-col items-center justify-center gap-8 bg-gradient-to-b from-brand-50 to-surface-sunken px-6 text-center font-sans dark:from-brand-900/30 dark:to-surface-sunken"
    >
      <HtmlLang locale={locale} />
      <div className="flex flex-col items-center gap-3">
        <span className="animate-pop text-6xl" role="img" aria-label="Idioma">
          🗣️
        </span>
        <h1 className="text-6xl font-extrabold tracking-tight text-ink">Idioma</h1>
        <p className="max-w-md text-xl font-bold text-brand-700 dark:text-brand-300">
          {strings.tagline}
        </p>
        <p className="max-w-md text-lg text-ink-muted">{strings.body}</p>
      </div>

      {/* Auth.js sends a refused sign-in back here with ?error=. Only the code is read,
          never shown: AccessDenied is the invite list saying no. */}
      {error !== undefined && (
        <p role="alert" className="card max-w-md text-base font-semibold text-ink">
          {error === 'AccessDenied' ? strings.notInvited : strings.signInFailed}
        </p>
      )}

      <form
        action={async () => {
          'use server';
          await signIn('google', { redirectTo: '/today' });
        }}
      >
        <button type="submit" className="btn-primary min-h-14 text-lg">
          {strings.signIn}
        </button>
      </form>

      <div className="rounded-full border-2 border-line px-5 py-2 text-base text-ink-muted">
        {strings.inviteOnly}
      </div>
    </main>
  );
}
