import type { Metadata } from 'next';

/**
 * PLAN.md §7.1 — the service worker's offline fallback.
 *
 * Precached by URL (`serwist.config.mjs`), so it must render without a session, without
 * the database and without any client-side JS. It is deliberately outside the `(app)`
 * route group — that layout calls `auth()` and would redirect — and it is excluded from
 * the proxy matcher in `src/proxy.ts` so the service worker's install-time fetch gets the
 * page itself rather than a redirect to `/`.
 */
export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'Offline · Idioma',
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gradient-to-b from-brand-50 to-surface-sunken px-6 text-center font-sans dark:from-brand-900/30 dark:to-surface-sunken">
      <span className="text-6xl" aria-hidden="true">
        🎙️
      </span>
      {/* Static and precached, so it cannot know the reader: all three languages, each
          short enough to find your own at a glance. */}
      <h1 className="max-w-sm text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
        <span lang="sv">Ingen kontakt med internet</span>
      </h1>
      <p lang="sv" className="max-w-sm text-lg text-ink-muted">
        Kolla nätet på telefonen och försök igen. Det du redan har övat är sparat.
      </p>
      <p lang="es" className="max-w-sm text-base text-ink-muted">
        Sin conexión. Revisá tu internet y probá de nuevo. Lo que ya practicaste está guardado.
      </p>
      <p lang="en" className="max-w-sm text-base text-ink-muted">
        No connection. Check your internet and try again. What you already practised is saved.
      </p>
      <a href="/today" className="btn-primary min-h-14 text-lg">
        Försök igen · Reintentar · Try again
      </a>
    </main>
  );
}
