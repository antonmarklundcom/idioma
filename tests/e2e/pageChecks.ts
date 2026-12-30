import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { t, type Locale } from '../../src/lib/i18n';
import type { Page } from './browser';

export const SCREENSHOTS = join(process.cwd(), 'test-results', 'e2e');
mkdirSync(SCREENSHOTS, { recursive: true });

/** Text smaller than this is hard to read for the oldest of the family. */
const MIN_FONT_PX = 14;
/** Apple's and Google's shared minimum for something a finger has to hit. */
const MIN_TAP_PX = 44;

/** Every text a dictionary can put on a screen, lower-cased, numbers replaced by #. */
function phrases(locale: Locale): Map<string, string> {
  const out = new Map<string, string>();
  const visit = (node: unknown, path: string) => {
    if (typeof node === 'string') out.set(path, node.trim().toLowerCase());
    else if (typeof node === 'function') {
      // Two calls: singular and plural wording differ. A text argument becomes "7".
      for (const n of [1, 7]) {
        try {
          out.set(`${path}(${n})`, String(node(n, n, n)).trim().toLowerCase().replace(/\d+([.,]\d+)?/g, '#'));
        } catch {
          /* wants a non-number */
        }
      }
    } else if (node && typeof node === 'object') {
      for (const [key, value] of Object.entries(node)) visit(value, `${path}.${key}`);
    }
  };
  visit(t(locale), '');
  return out;
}

const DICTIONARIES: Record<Locale, Map<string, string>> = {
  en: phrases('en'),
  es: phrases('es'),
  sv: phrases('sv'),
};

/** Words and lines the lessons teach: "What do you do?" is a lesson phrase as well as a label. */
const TAUGHT = new Set<string>();
const LESSONS = join(process.cwd(), 'content', 'lessons');
for (const file of readdirSync(LESSONS)) {
  type Lesson = { content: { vocab: { term: string }[]; dialogue?: { lines: { text: string }[] } } };
  for (const { content } of JSON.parse(readFileSync(join(LESSONS, file), 'utf8')) as Lesson[]) {
    for (const { term } of content.vocab) TAUGHT.add(term.toLowerCase());
    for (const { text } of content.dialogue?.lines ?? []) TAUGHT.add(text.toLowerCase());
  }
}

/** Interface text that belongs to another language than the one this person reads. */
export function foreignInterfaceText(lines: string[], locale: Locale): string[] {
  const own = new Set(DICTIONARIES[locale].values());
  const seen = lines.map((line) => line.trim().toLowerCase().replace(/\d+([.,]\d+)?/g, '#'));
  const found: string[] = [];
  for (const other of (['en', 'es', 'sv'] as const).filter((l) => l !== locale)) {
    for (const [path, phrase] of DICTIONARIES[other]) {
      if (own.has(phrase) || TAUGHT.has(phrase) || phrase.length < 4 || !/\p{L}{3}/u.test(phrase)) continue;
      // Long phrases count wherever they stand; a short one has to be the whole line,
      // or every "review" inside a Spanish sentence would be a false alarm.
      if (seen.some((line) => line === phrase || (phrase.length > 14 && line.includes(phrase)))) {
        found.push(`${other}${path}: "${phrase}"`);
      }
    }
  }
  if (locale !== 'en') {
    const dates = /\b(jan|apr|aug|dec) # ?#|\b# ?(am|pm)\b/;
    found.push(...seen.filter((line) => dates.test(line)).map((line) => `English date: "${line}"`));
  }
  if (locale === 'sv') {
    // Text that never came from a dictionary at all: English gives itself away by these.
    const english = /\b(the|you|your|with|this|what|please|lesson|loading|speak|learn|from)\b/;
    found.push(...seen.filter((line) => english.test(line)).map((line) => `English words: "${line}"`));
  }
  return found;
}

/** What one person can see (and what a screen reader would say), one line each. */
async function visibleLines(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const lines = document.body.innerText.split('\n');
    for (const element of document.querySelectorAll<HTMLElement>('[aria-label],[title],[placeholder],[alt]')) {
      if (!element.checkVisibility()) continue;
      for (const name of ['aria-label', 'title', 'placeholder', 'alt']) {
        lines.push(element.getAttribute(name) ?? '');
      }
    }
    return lines.filter((line) => line.trim().length > 0);
  });
}

type Layout = { overflow: number; tooWide: string[]; cramped: string[]; notHighlighted: string[]; smallText: string[]; smallTargets: string[] };

async function layout(page: Page): Promise<Layout> {
  return page.evaluate(
    ([minFont, minTap]: [number, number]) => {
      const name = (e: Element) => `<${e.tagName.toLowerCase()}> "${(e.textContent ?? '').trim().slice(0, 40)}"`;
      const scrollsInside = (e: Element | null): boolean =>
        e !== null && e !== document.body && (/auto|scroll|hidden/.test(getComputedStyle(e).overflowX) || scrollsInside(e.parentElement));
      const shown = [...document.querySelectorAll<HTMLElement>('body *')].filter((e) => {
        const box = e.getBoundingClientRect();
        return box.width > 0 && box.height > 0 && e.checkVisibility({ opacityProperty: true });
      });
      const ownText = (e: Element) =>
        [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && /[\p{L}\p{N}]/u.test(n.textContent ?? ''));
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        tooWide: shown
          .filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && !scrollsInside(e.parentElement))
          .map(name),
        // Text that touches the edge of the screen, or runs out of the card it sits in.
        cramped: shown
          .filter((e) => {
            if (!ownText(e) || e.matches('textarea')) return false;
            const range = document.createRange();
            range.selectNodeContents(e);
            const text = range.getBoundingClientRect();
            const card = e.closest('.card, .option-card')?.getBoundingClientRect();
            return text.left < 8 || text.right > innerWidth - 8 || (card !== undefined && text.right > card.right);
          })
          .map(name),
        // A chosen chip has to look different from its neighbours.
        notHighlighted: [...document.querySelectorAll<HTMLElement>('.chip-active')]
          .filter((e) => {
            const other = document.querySelector('.chip:not(.chip-active)');
            return other !== null && getComputedStyle(e).backgroundColor === getComputedStyle(other).backgroundColor;
          })
          .map(name),
        smallText: shown
          .filter((e) => ownText(e) && !e.closest('[aria-hidden="true"]') && parseFloat(getComputedStyle(e).fontSize) < minFont)
          .map((e) => `${getComputedStyle(e).fontSize} ${name(e)}`),
        smallTargets: shown
          .filter((e) => e.matches('a, button, select, textarea, input, summary, [role=button], [role=switch]'))
          // A radio or tick box inside its label is tapped through the whole row.
          .map((e) => (e.matches('input') ? (e.closest('label') ?? e) : e))
          .filter((e) => {
            const box = e.getBoundingClientRect();
            return box.height < minTap - 0.5 || box.width < minTap - 0.5;
          })
          .map((e) => `${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)} ${name(e)}`),
      };
    },
    [MIN_FONT_PX, MIN_TAP_PX],
  );
}

/**
 * The check every screen gets: right language, nothing wider than the phone, nothing too
 * small to read or to hit. The screenshot is taken first, so a failing screen can be seen.
 * Returns what is wrong, or '' - a journey reports all its screens at once.
 */
export async function inspectScreen(page: Page, locale: Locale, label: string): Promise<string> {
  // The page language is set once the page has started; a wrong one is reported below.
  await page
    .waitForFunction((l: string) => document.documentElement.lang === l, locale, { timeout: 3000 })
    .catch(() => {});
  await page.screenshot({ path: join(SCREENSHOTS, `${label}.png`), fullPage: true });
  const [lines, box, lang] = await Promise.all([
    visibleLines(page),
    layout(page),
    page.evaluate(() => document.documentElement.lang),
  ]);
  const problems = {
    foreign: foreignInterfaceText(lines, locale),
    sideways: box.overflow > 0 ? [`page is ${box.overflow}px too wide`, ...box.tooWide.slice(0, 5)] : [],
    cramped: box.cramped,
    notHighlighted: box.notHighlighted,
    smallText: box.smallText,
    smallTargets: box.smallTargets,
    lang: lang === locale ? [] : [`<html lang="${lang}">`],
  };
  const report = Object.entries(problems)
    .filter(([, list]) => list.length > 0)
    .map(([kind, list]) => `  ${kind}:\n    ${[...new Set(list)].slice(0, 12).join('\n    ')}`)
    .join('\n');
  return report && `${label} (${new URL(page.url()).pathname})\n${report}`;
}
