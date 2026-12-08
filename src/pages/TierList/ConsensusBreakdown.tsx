/** Side panel for the selected entry: how its consensus was reached, and the user's own score. */
import { useState } from 'react';

import { TextInput, TierBadge } from '../../components/ui';
import { classNames } from '../../lib/format';
import { TIER_STYLES } from '../../lib/labels';
import { Link } from '../../lib/router';
import { TIER_LETTERS, TIER_POINTS, type ConsensusResult } from '../../lib/tiers';
import type { TierChip, TierKind } from './TierBoard';

interface ConsensusBreakdownProps {
  result: ConsensusResult;
  chip: TierChip;
  kind: TierKind;
  /** Sets the user's score (`null` clears it), with an optional note. */
  onOverride: (points: number | null, note?: string) => void;
}

/** Per-source votes behind a consensus grade, plus buttons and a note for overriding it. */
export function ConsensusBreakdown({ result, chip, kind, onOverride }: ConsensusBreakdownProps) {
  const [note, setNote] = useState(result.override?.note ?? '');
  const sourceCount = result.votes.length;
  return (
    <div className="rounded-lg border border-thread bg-cloth p-4">
      <div className="flex items-center justify-between gap-3">
        <Link
          to={kind === 'class' ? `/classes/${chip.id}` : `/characters/${chip.id}`}
          className="font-display text-2xl hover:underline"
        >
          {chip.name}
        </Link>
        <TierBadge tier={result.finalTier} size="lg" />
      </div>
      <p className="mt-1 text-sm text-ink-soft">
        {result.avg != null
          ? `Consensus ${result.avg.toFixed(2)} (${result.tier}) from ${sourceCount} source${sourceCount === 1 ? '' : 's'}, total weight ${result.weightSum.toFixed(2)}`
          : 'No source ranks it yet'}
        {result.spread && sourceCount > 1
          ? `; spread ${result.spread.min}–${result.spread.max}`
          : ''}
        .
      </p>
      {chip.dim && <p className="mt-1 text-sm text-weld">{chip.dimReason}</p>}
      {result.lowConfidence && (
        <p className="mt-2 text-sm text-weld">
          {'Low confidence: '}
          {result.lowConfidenceReasons.join('; ')}.
        </p>
      )}
      {sourceCount > 0 && (
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="text-left text-ink-soft">
              <th className="py-1 font-medium">Source</th>
              <th className="py-1 font-medium">Grade</th>
              <th className="py-1 text-right font-medium">Weight</th>
            </tr>
          </thead>
          <tbody>
            {result.votes.map((vote) => (
              <tr className="border-t border-thread/60 align-top" key={vote.sourceId}>
                <td className="py-1">
                  {vote.site}
                  {vote.reasons.length > 0 && (
                    <span className="block text-xs text-ink-faint">{vote.reasons.join('; ')}</span>
                  )}
                </td>
                <td className="py-1 font-display text-lg">{vote.letter}</td>
                <td className="py-1 text-right tabular">
                  {vote.weight === vote.baseWeight
                    ? vote.weight
                    : `${vote.baseWeight} → ${vote.weight}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="mt-4 border-t border-thread pt-3">
        <p className="mb-2 text-sm font-medium">Your score</p>
        <div className="flex gap-1">
          {TIER_LETTERS.map((letter) => (
            <button
              type="button"
              onClick={() => onOverride(TIER_POINTS[letter], note)}
              className={classNames(
                'h-8 w-8 rounded-full font-display',
                result.override && result.finalTier === letter
                  ? classNames(TIER_STYLES[letter].bg, TIER_STYLES[letter].fg)
                  : 'bg-cloth-2 text-ink-soft hover:text-ink',
              )}
              aria-label={`Set ${letter}`}
              key={letter}
            >
              {letter}
            </button>
          ))}
        </div>
        <TextInput
          value={note}
          onChange={(event) => setNote(event.target.value)}
          onBlur={() => {
            if (result.override) onOverride(result.override.points, note);
          }}
          placeholder="Why (saved with your score)"
          aria-label="Override note"
          className="mt-2 w-full"
        />
        {result.override && (
          <button
            type="button"
            onClick={() => onOverride(null)}
            className="mt-2 text-sm text-ink-faint underline"
          >
            Use the consensus again
          </button>
        )}
      </div>
    </div>
  );
}
