'use client';

import { useEffect } from 'react';
import type { Locale } from '@/lib/i18n';

/**
 * Tells the phone which language the page is in. The root layout is shared with the
 * static offline page and cannot know the learner, so it says `en` - and a phone in
 * Swedish then offers to "translate" a page that already is Swedish.
 */
export function HtmlLang({ locale }: { locale: Locale }) {
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return null;
}
