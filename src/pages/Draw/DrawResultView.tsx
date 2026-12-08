/** The outcome of a draw: header with the shareable code, warnings, and one card per unit. */
import { useState } from 'react';

import { Badge, Portrait, RecordLink, Section } from '../../components/ui';
import { classNames } from '../../lib/format';
import { ROUTE_NAMES } from '../../lib/labels';
import type { DrawCard, DrawResult } from '../../lib/userState';
import { useApp } from '../../state/AppProvider';

interface DrawResultViewProps {
  result: DrawResult;
  onLock: (card: DrawCard) => void;
  onReroll: (card: DrawCard) => void;
}

/** Shows a drawn team with Lock and "Reroll this slot" controls on each card. */
export function DrawResultView({ result, onLock, onReroll }: DrawResultViewProps) {
  const { data } = useApp();
  const [copied, setCopied] = useState(false);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(result.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard access denied: nothing to do.
    }
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-display text-3xl text-ink">
          {result.route ? `${ROUTE_NAMES[result.route]}'s army` : 'Part III army'}
        </h2>
        <span className="flex items-center gap-2 text-sm text-ink-soft">
          {result.cards.length}
          {' units from a pool of '}
          {result.poolSize}. Code
          <code className="rounded bg-cloth px-1.5 py-0.5 font-mono text-ink">{result.code}</code>
          <button type="button" onClick={copyCode} className="text-woad underline">
            {copied ? 'Copied' : 'Copy'}
          </button>
        </span>
      </div>
      {result.warnings.length > 0 && (
        <ul className="mb-5 space-y-1 rounded-md border border-weld/50 bg-weld/10 px-4 py-2.5 text-sm">
          {result.warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}
      <ol className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {result.cards.map((card) => {
          const character = data.characters.find((record) => record.id === card.characterId);
          const gameClass = data.classes.find((record) => record.id === card.classId);
          return !character || !gameClass ? null : (
            <li
              className={classNames(
                'flex flex-col rounded-lg border bg-cloth p-3',
                card.locked ? 'border-madder' : 'border-thread',
              )}
              key={card.slot}
            >
              <div className="flex items-start gap-3">
                <Portrait name={character.name} url={character.portrait?.url} size={48} />
                <div className="min-w-0 flex-1">
                  <RecordLink type="character" id={character.id} className="font-medium">
                    {character.name}
                  </RecordLink>
                  {card.isLord && (
                    <span className="ml-2">
                      <Badge tone="weld">Lord</Badge>
                    </span>
                  )}
                  <div>
                    <RecordLink type="class" id={gameClass.id} className="font-display text-lg">
                      {gameClass.name}
                    </RecordLink>
                    <span className="ml-2 text-sm text-ink-faint">{gameClass.tier}</span>
                  </div>
                </div>
                {card.fit != null && (
                  <span
                    className="text-right text-sm tabular text-ink-soft"
                    title="Fit score out of 5"
                  >
                    Fit
                    <span className="block font-display text-xl text-ink">
                      {card.fit.toFixed(1)}
                    </span>
                  </span>
                )}
              </div>
              {card.reason && <p className="mt-2 text-sm text-ink-soft">{card.reason}</p>}
              <p className="mt-1 text-sm text-ink-faint">{card.examPath}</p>
              <div className="mt-auto flex gap-3 pt-2 text-sm">
                <button
                  type="button"
                  onClick={() => onLock(card)}
                  aria-pressed={card.locked}
                  className={classNames('underline', card.locked ? 'text-madder' : 'text-ink-soft')}
                >
                  {card.locked ? 'Locked' : 'Lock'}
                </button>
                {!card.locked && (
                  <button
                    type="button"
                    onClick={() => onReroll(card)}
                    className="text-ink-soft underline"
                  >
                    Reroll this slot
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <Section title="Next steps">
        <p className="text-sm text-ink-soft">
          Lock the picks you like and draw again to fill the rest. Each card's class page has the
          full exam path and growth fit; the roster's class planner tracks the skill ranks you still
          need.
        </p>
      </Section>
    </>
  );
}
