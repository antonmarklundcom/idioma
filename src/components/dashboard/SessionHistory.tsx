import Link from 'next/link';
import { EmptyState } from '@/components/ui/EmptyState';
import type { SessionSummary } from '@/lib/progress';
import { formatDateTime } from '@/lib/formatDate';
import { t, type Locale } from '@/lib/i18n';

export function SessionHistory({
  sessions,
  locale,
  timezone,
}: {
  sessions: SessionSummary[];
  locale: Locale;
  timezone?: string | null;
}) {
  const strings = t(locale);
  if (sessions.length === 0) {
    return <EmptyState emoji="🎤">{strings.dashboardComponents.noSessionsYet}</EmptyState>;
  }

  return (
    <ul className="card flex flex-col divide-y divide-line py-1">
      {sessions.map((s) => (
        <li key={s.id}>
          {/* Every row is now a way back into what was actually said (saved
              conversations, Aug 2026) - the count alone told the learner nothing. */}
          <Link
            href={`/history/${s.id}`}
            className="flex items-center justify-between gap-3 py-3 text-sm"
          >
            <div className="flex min-w-0 flex-col sm:flex-row sm:gap-2">
              <span className="font-bold text-ink">
                {strings.dashboardComponents.modeLabels[s.mode]}
              </span>
              <span className="text-ink-muted">{formatDateTime(s.startedAt, locale, timezone)}</span>
            </div>
            <span className="shrink-0 text-ink-muted">
              {strings.dashboardComponents.utteranceCount(s.utteranceCount)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
