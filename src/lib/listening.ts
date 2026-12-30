import { inArray } from 'drizzle-orm';
import { db } from '@/lib/db';
import { lessonContent } from '@/lib/db/schema';
import { getLessonVocab } from '@/lib/lessons';

/**
 * Listening practice made of words the learner has already met: hear one, tap what it
 * means. Everything else in the app asks people to PRODUCE; this is the only place that
 * trains the ear on its own, and it costs no model call - the recordings are the ones
 * the lessons already use.
 */
export type ListenItem = {
  lessonId: string;
  /** Index into that lesson's vocab - what the audio route takes. */
  vocabIndex: number;
  /** Shown only after answering: before that it would be a reading exercise. */
  term: string;
  options: string[];
  correctIndex: number;
};

const OPTIONS_PER_ITEM = 3;

function shuffled<T>(items: T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function buildListenItems(
  lessons: { id: string; content: unknown }[],
  limit: number,
  random: () => number = Math.random,
): ListenItem[] {
  const words = lessons.flatMap((lesson) =>
    getLessonVocab(lesson.content).map((item, vocabIndex) => ({
      lessonId: lesson.id,
      vocabIndex,
      term: item.term,
      gloss: item.gloss,
    })),
  );
  const glosses = [...new Set(words.map((word) => word.gloss))];
  if (glosses.length < OPTIONS_PER_ITEM) return [];

  const items: ListenItem[] = [];
  const usedTerms = new Set<string>();
  for (const word of shuffled(words, random)) {
    if (items.length >= limit) break;
    const key = word.term.toLowerCase();
    if (usedTerms.has(key)) continue;
    usedTerms.add(key);
    // The same term can be glossed two ways in two lessons; neither is a wrong answer.
    const alsoRight = new Set(
      words.filter((other) => other.term.toLowerCase() === key).map((other) => other.gloss),
    );
    const wrong = shuffled(
      glosses.filter((gloss) => !alsoRight.has(gloss)),
      random,
    ).slice(0, OPTIONS_PER_ITEM - 1);
    if (wrong.length < OPTIONS_PER_ITEM - 1) continue;
    const options = shuffled([word.gloss, ...wrong], random);
    items.push({
      lessonId: word.lessonId,
      vocabIndex: word.vocabIndex,
      term: word.term,
      options,
      correctIndex: options.indexOf(word.gloss),
    });
  }
  return items;
}

/** Listening questions from the lessons this learner has finished. */
export async function getListenItems(
  finishedLessonIds: Iterable<string>,
  languagePairLessonIds: Iterable<string>,
  limit: number,
): Promise<ListenItem[]> {
  const inPair = new Set(languagePairLessonIds);
  const ids = [...finishedLessonIds].filter((id) => inPair.has(id));
  if (ids.length === 0) return [];
  const rows = await db
    .select({ id: lessonContent.id, content: lessonContent.content })
    .from(lessonContent)
    .where(inArray(lessonContent.id, ids));
  return buildListenItems(rows, limit);
}
