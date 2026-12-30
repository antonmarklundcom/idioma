import { eq } from 'drizzle-orm';
import { headers } from 'next/headers';
import { db } from '@/lib/db';
import { languagePairs } from '@/lib/db/schema';
import { OnboardingForm } from '@/components/onboarding/OnboardingForm';
import { pickPreselectedLanguagePairId } from '@/lib/onboarding';
import { getRequestLocale } from '@/lib/requestLocale';

// nativeLang (and thus the learner's locale) isn't on the user row until this form is
// submitted, so the page opens in the phone's language and the form then follows the
// language pair being picked.
export default async function OnboardingPage() {
  const [pairs, acceptLanguage, locale] = await Promise.all([
    db
      .select({
        id: languagePairs.id,
        code: languagePairs.code,
        displayName: languagePairs.displayName,
        nativeLang: languagePairs.nativeLang,
      })
      .from(languagePairs)
      .where(eq(languagePairs.active, true)),
    headers().then((h) => h.get('accept-language')),
    getRequestLocale(),
  ]);

  return (
    <div className="flex flex-1 flex-col items-center gap-8 px-6 py-12">
      <OnboardingForm
        languagePairs={pairs}
        initialLocale={locale}
        // ROADMAP.md P3.13: a parent whose phone is set to Swedish shouldn't have to
        // find their own row in a list.
        preselectedLanguagePairId={pickPreselectedLanguagePairId(pairs, acceptLanguage)}
      />
    </div>
  );
}
