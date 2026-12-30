'use client';

import { useCallback, useRef, useState } from 'react';
import { useTutorAudioPlayer } from '@/components/lesson/useTutorAudioPlayer';
import { useUiSounds } from '@/components/ui/useUiSounds';
import type { ListenItem } from '@/lib/listening';
import { t, type Locale } from '@/lib/i18n';

/**
 * Hear a word, tap its meaning (lib/listening.ts). Three big buttons and nothing timed:
 * the clip can be replayed as often as they like, because the point is recognising it,
 * not catching it.
 */
export function ListenSession({
  items: initialItems,
  locale,
  onFinished,
}: {
  items: ListenItem[];
  locale: Locale;
  onFinished: (right: number) => void;
}) {
  const strings = t(locale).listen;
  // Frozen at the start: a server refresh mid-round would deal a new random hand.
  const [items] = useState(initialItems);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  const [heard, setHeard] = useState(false);
  const [audio, setAudio] = useState<'idle' | 'loading' | 'error'>('idle');
  const cache = useRef(new Map<string, string>());
  const player = useTutorAudioPlayer();
  const sound = useUiSounds();
  const item = items[index];

  const play = useCallback(
    async (target: ListenItem) => {
      // Inside the tap's own call stack, or iOS refuses to play (PLAN.md §4.5).
      player.unlock();
      const key = `${target.lessonId}:${target.vocabIndex}`;
      const cached = cache.current.get(key);
      if (cached) {
        player.play(cached);
        setHeard(true);
        return;
      }
      setAudio('loading');
      try {
        const res = await fetch(`/api/lessons/${target.lessonId}/audio?vocab=${target.vocabIndex}`);
        if (!res.ok) throw new Error(String(res.status));
        const data: { audioBase64: string } = await res.json();
        cache.current.set(key, data.audioBase64);
        player.play(data.audioBase64);
        setHeard(true);
        setAudio('idle');
      } catch {
        setAudio('error');
      }
    },
    [player],
  );

  if (!item) return null;

  function choose(option: number) {
    if (chosen !== null) return;
    setChosen(option);
    const correct = option === item.correctIndex;
    if (correct) setRight((n) => n + 1);
    sound(correct ? 'success' : 'miss');
  }

  function next() {
    const following = items[index + 1];
    if (!following) {
      onFinished(right);
      return;
    }
    setIndex(index + 1);
    setChosen(null);
    setHeard(false);
    void play(following);
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center gap-5 px-5 py-8 sm:px-6">
      <p className="text-sm font-bold text-ink-muted">{strings.itemOf(index + 1, items.length)}</p>
      <p className="text-center text-lg font-semibold text-ink">{strings.hint}</p>
      <button
        type="button"
        onClick={() => void play(item)}
        disabled={audio === 'loading'}
        className="btn-primary min-h-14 text-lg"
      >
        {heard ? strings.playAgain : strings.play}
      </button>
      {audio === 'error' && (
        <p role="alert" className="text-center text-base font-semibold text-ink">
          {strings.audioBroken}
        </p>
      )}

      <div className="flex w-full flex-col gap-3">
        {item.options.map((option, i) => {
          const isRight = chosen !== null && i === item.correctIndex;
          const isWrongPick = chosen === i && i !== item.correctIndex;
          return (
            <button
              key={option}
              type="button"
              onClick={() => choose(i)}
              disabled={!heard || chosen !== null}
              className={`card min-h-14 w-full text-left text-lg font-semibold text-ink ${
                isRight ? 'ring-2 ring-success-500' : isWrongPick ? 'ring-2 ring-brand-400' : ''
              } ${!heard ? 'opacity-60' : ''}`}
            >
              {isRight ? '✓ ' : isWrongPick ? '✗ ' : ''}
              {option}
            </button>
          );
        })}
      </div>

      {chosen !== null && (
        <div className="flex w-full flex-col items-center gap-3" aria-live="polite">
          <p className="text-center text-lg font-bold text-ink">
            {chosen === item.correctIndex ? strings.right : strings.wrong}
          </p>
          <p className="text-center text-xl font-extrabold text-ink">
            {item.term} = {item.options[item.correctIndex]}
          </p>
          <button type="button" onClick={next} className="btn-primary min-h-14 text-lg">
            {strings.next}
          </button>
        </div>
      )}
    </div>
  );
}
