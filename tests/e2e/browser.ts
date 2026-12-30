import { createRequire } from 'node:module';

/**
 * Playwright is not a dependency of the app: the container that runs this test ships it
 * together with a matching Chromium. Anywhere else, `npm i --no-save playwright` and
 * `npx playwright install chromium` first.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Page = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type BrowserContext = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Browser = any;

const PHONE = { width: 375, height: 812 };

export async function launchBrowser(): Promise<Browser> {
  let playwright;
  try {
    playwright = createRequire(import.meta.url)('playwright');
  } catch {
    throw new Error('Playwright is not installed here - see tests/e2e/browser.ts.');
  }
  return playwright.chromium.launch({
    args: [
      '--use-fake-device-for-media-stream', // a microphone that beeps
      '--use-fake-ui-for-media-stream', // and is always allowed
      '--autoplay-policy=no-user-gesture-required',
    ],
  });
}

/**
 * One phone. `outside` collects every address the page tried to reach that is not the app;
 * Google's sign-in page is answered here, by "signing in" as `signInAs.email`.
 */
export async function openPhone(
  browser: Browser,
  options: { language: string; timezone?: string; origin: string },
) {
  const context: BrowserContext = await browser.newContext({
    viewport: PHONE,
    isMobile: true,
    hasTouch: true,
    locale: options.language,
    timezoneId: options.timezone ?? 'America/Asuncion',
    permissions: ['microphone'],
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
  });
  context.setDefaultTimeout(15_000);
  // tsx names the functions it compiles through this helper, which a page does not have.
  await context.addInitScript({ content: 'globalThis.__name = (f) => f;' });
  const signInAs = { email: '' };
  const outside: string[] = [];
  const errors: string[] = [];

  await context.route('**/*', async (route: Page) => {
    const url = new URL(route.request().url());
    if (['data:', 'blob:'].includes(url.protocol) || url.origin === options.origin) return route.continue();
    if (url.hostname === 'accounts.google.com') {
      const back = new URL(url.searchParams.get('redirect_uri')!);
      back.searchParams.set('code', signInAs.email);
      const state = url.searchParams.get('state');
      if (state) back.searchParams.set('state', state);
      return route.fulfill({
        contentType: 'text/html',
        body: `<script>location.replace(${JSON.stringify(back.href)})</script>`,
      });
    }
    outside.push(url.href);
    return route.abort();
  });

  const page: Page = await context.newPage();
  page.on('pageerror', (error: Error) => errors.push(`page error: ${error.message}`));
  page.on('console', (message: Page) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return { context, page, signInAs, outside, errors };
}
