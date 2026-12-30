import { headers } from 'next/headers';
import { normalizeLocale, type Locale } from '@/lib/i18n';
import { preferredLanguageFromAcceptLanguage } from '@/lib/onboarding';

/**
 * The phone's own language, for the screens shown before we know the learner: sign-in
 * and onboarding. A parent whose phone is in Swedish must be able to read the very
 * first screen, not only the ones after it.
 */
export async function getRequestLocale(): Promise<Locale> {
  const requestHeaders = await headers();
  return normalizeLocale(preferredLanguageFromAcceptLanguage(requestHeaders.get('accept-language')));
}
