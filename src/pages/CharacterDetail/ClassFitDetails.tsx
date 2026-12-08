/** Expanded row of the best-classes list: score breakdown, pin button and manual score override. */
import { useState } from 'react';

import { Button, TextInput } from '../../components/ui';
import { GROWTH_STATS, type ClassFit, type FitPartName } from '../../lib/classFit';
import { STAT_LABELS } from '../../lib/labels';

const FIT_PART_LABELS: Record<FitPartName, string> = {
  growth: 'Growth fit',
  consensus: 'Class consensus',
  skill: 'Skill fit',
  synergy: 'Synergy',
};

/** How many of the class's most important stats are listed. */
const KEY_STATS_SHOWN = 5;

interface ClassFitDetailsProps {
  fit: ClassFit;
  characterName: string;
  gameClassName: string;
  onPin: () => void;
  pinned: boolean;
  /** Sets the player's own fit score, or removes it when `points` is null. */
  onOverride: (points: number | null, note: string) => void;
}

/** Breakdown of one class-fit score, with controls to pin the class and override the score. */
export function ClassFitDetails({
  fit,
  characterName,
  gameClassName,
  onPin,
  pinned,
  onOverride,
}: ClassFitDetailsProps) {
  const [points, setPoints] = useState(fit.override?.points?.toString() ?? '');
  const [note, setNote] = useState(fit.override?.note ?? '');
  const keyStats = Object.entries(fit.keyStats)
    .sort((a, b) => b[1] - a[1])
    .slice(0, KEY_STATS_SHOWN);
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_260px] gap-6 border-t border-thread/70 bg-cloth-2/50 px-4 py-4 text-sm">
      <div>
        <table className="w-full">
          <tbody>
            {(Object.keys(FIT_PART_LABELS) as FitPartName[]).map((partName) => {
              const part = fit.parts[partName];
              return (
                <tr className="align-top" key={partName}>
                  <td className="w-36 py-1 text-ink-soft">
                    {FIT_PART_LABELS[partName]}{' '}
                    <span className="text-ink-faint">×{part.weight}</span>
                  </td>
                  <td className="w-12 py-1 tabular">
                    {part.score != null ? part.score.toFixed(2) : '–'}
                  </td>
                  <td className="py-1 text-ink-soft">
                    {part.score == null && partName !== 'consensus'
                      ? 'No data, left out'
                      : part.detail.join('; ')}
                  </td>
                </tr>
              );
            })}
            {fit.voteBonus > 0 && (
              <tr>
                <td className="py-1 text-ink-soft">Guide picks</td>
                <td className="py-1 tabular">+{fit.voteBonus.toFixed(2)}</td>
                <td className="py-1 text-ink-soft">
                  {fit.votes.map((vote) => `${vote.source} (“${vote.text}”)`).join(', ')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <p className="mt-3 text-ink-soft">
          {gameClassName}
          {' leans on '}
          {keyStats
            .map(([stat, weight]) => `${STAT_LABELS[stat] ?? stat} ${Math.round(weight * 100)}%`)
            .join(', ')}
          {'. '}
          {characterName}'s effective growths here:{' '}
          {GROWTH_STATS.map((stat) => {
            // `fit.growths` has a row for every growth stat.
            const row = fit.growths.find((growth) => growth.stat === stat)!;
            return `${STAT_LABELS[stat]} ${row.total ?? '–'}`;
          }).join(', ')}
          .
        </p>
      </div>
      <div className="space-y-2">
        <Button onClick={onPin}>{pinned ? 'Unpin from my path' : 'Pin to my path'}</Button>
        <div className="flex items-center gap-2">
          <TextInput
            type="number"
            min={0}
            max={5}
            step={0.25}
            value={points}
            onChange={(event) => setPoints(event.target.value)}
            placeholder="0–5"
            aria-label="Your score"
            className="w-20"
          />
          <Button
            tone="primary"
            disabled={points === '' || Number(points) < 0 || Number(points) > 5}
            onClick={() => onOverride(Number(points), note)}
          >
            Set my score
          </Button>
        </div>
        <TextInput
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Why (optional)"
          aria-label="Override note"
          className="w-full"
        />
        {fit.override && (
          <button
            type="button"
            className="text-ink-faint underline"
            onClick={() => onOverride(null, '')}
          >
            Remove my score
          </button>
        )}
      </div>
    </div>
  );
}
