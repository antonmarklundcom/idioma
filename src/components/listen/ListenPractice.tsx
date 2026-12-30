'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ListenSession } from '@/components/listen/ListenSession';
import type { ListenItem } from '@/lib/listening';
import { t, type Locale } from '@/lib/i18n';

/** /listen on its own: one round, then the result and a way on. */
export function ListenPractice({ items, locale }: { items: ListenItem[]; locale: Locale }) {
  const strings = t(locale);
  const [total] = useState(items.length);
  const [right, setRight] = useState<number | null>(null);

  if (right === null) return <ListenSession items={items} locale={locale} onFinished={setRight} />;

  return (
    <div className="flex flex-1 flex-col items-center gap-4 px-5 py-10 text-center">
      <span aria-hidden="true" className="animate-pop text-6xl">
        🎧
      </span>
      <p className="text-xl font-extrabold text-ink">{strings.listen.done(right, total)}</p>
      {/* A full page load on purpose: it deals a new set of words. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/listen" className="btn-primary min-h-14 text-lg">
        {strings.listen.again}
      </a>
      <Link href="/today" className="btn-secondary">
        {strings.today.title}
      </Link>
    </div>
  );
}
