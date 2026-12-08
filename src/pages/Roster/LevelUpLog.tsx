/** Unit page section for logging level-ups and comparing them with expected growth. */
import { useMemo, useState } from 'react';

import { Button, Section } from '../../components/ui';
import type { Character } from '../../data/types';
import { GROWTH_STATS } from '../../lib/classFit';
import { capitalize, classNames } from '../../lib/format';
import { STAT_LABELS } from '../../lib/labels';
import type { LevelUp, RosterUnit } from '../../lib/userState';
import { useApp } from '../../state/AppProvider';
import { rateLevelUps, type LuckVerdict } from './growth';
import type { UpdateUnit } from './types';

const VERDICT_CLASSES: Record<LuckVerdict, string> = {
  blessed: 'text-moss',
  'above average': 'text-moss',
  'about average': 'text-ink',
  'below average': 'text-weld',
  screwed: 'text-madder',
  unknown: 'text-ink-faint',
};

interface LevelUpLogProps {
  character: Character;
  unit: RosterUnit;
  setUnit: UpdateUnit;
}

/**
 * Ticks the stats that grew on the next level-up and logs it (raising the saved stats too),
 * then shows gained vs expected per stat with a luck verdict.
 */
export function LevelUpLog({ character, unit, setUnit }: LevelUpLogProps) {
  const { data } = useApp();
  const classesById = useMemo(
    () => new Map(data.classes.map((gameClass) => [gameClass.id, gameClass])),
    [data.classes],
  );
  /** Stat id -> 1 if ticked as grown on the pending level-up, 0 if unticked. */
  const [ticked, setTicked] = useState<Record<string, number>>({});
  const luck = rateLevelUps(
    character,
    unit.levelUps,
    classesById,
    unit.mountId ? data.mounts.find((mount) => mount.id === unit.mountId) : null,
  );
  const nextLevel =
    (unit.levelUps[unit.levelUps.length - 1]?.level ?? unit.level ?? character.startingLevel ?? 1) +
    1;
  return (
    <Section
      title="Level-up log"
      aside={
        luck.levels ? (
          <span className={VERDICT_CLASSES[luck.verdict]}>
            {capitalize(luck.verdict)}
            {' over '}
            {luck.levels}
            {' level'}
            {luck.levels > 1 ? 's' : ''}
          </span>
        ) : undefined
      }
    >
      <div className="rounded-md border border-thread bg-cloth px-3 py-2 text-sm">
        <p className="mb-2 text-ink-soft">
          {'Level '}
          {nextLevel}
          {unit.classId ? ` as ${classesById.get(unit.classId)?.name}` : ''}: tick what went up
        </p>
        <div className="flex flex-wrap gap-2">
          {GROWTH_STATS.map((stat) => (
            <label
              className={classNames(
                'inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1',
                ticked[stat] ? 'border-moss bg-moss-soft' : 'border-thread',
              )}
              key={stat}
            >
              <input
                type="checkbox"
                checked={!!ticked[stat]}
                onChange={(event) =>
                  setTicked((current) => ({ ...current, [stat]: event.target.checked ? 1 : 0 }))
                }
                className="sr-only"
              />
              {STAT_LABELS[stat]}
            </label>
          ))}
          <Button
            tone="primary"
            onClick={() => {
              setUnit((current) => ({
                ...current,
                level: nextLevel,
                levelUps: [
                  ...current.levelUps,
                  {
                    level: nextLevel,
                    classId: current.classId,
                    // Saved as stat id -> 1 for each stat that grew.
                    gains: Object.fromEntries(
                      Object.entries(ticked).filter(([, grew]) => grew),
                    ) as unknown as LevelUp['gains'],
                  },
                ],
                stats: Object.fromEntries(
                  Object.entries({ ...current.stats }).map(([stat, value]) => [
                    stat,
                    value != null && ticked[stat] ? value + 1 : value,
                  ]),
                ),
              }));
              setTicked({});
            }}
          >
            {'Log level '}
            {nextLevel}
          </Button>
        </div>
      </div>
      {luck.levels > 0 && (
        <>
          <table className="mt-3 w-full text-center text-sm">
            <thead>
              <tr className="text-ink-soft">
                <th />
                {luck.stats.map((row) => (
                  <th className="py-1 font-medium" key={row.stat}>
                    {STAT_LABELS[row.stat]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th className="py-1 text-left font-medium text-ink-soft">Gained</th>
                {luck.stats.map((row) => (
                  <td className="tabular" key={row.stat}>
                    {row.actual}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="py-1 text-left font-medium text-ink-soft">Expected</th>
                {luck.stats.map((row) => (
                  <td className="tabular text-ink-soft" key={row.stat}>
                    {row.expected == null ? '–' : row.expected.toFixed(1)}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="py-1 text-left font-medium text-ink-soft">Luck</th>
                {luck.stats.map((row) => (
                  <td
                    className={classNames(
                      'tabular',
                      row.diff != null && row.diff >= 1 && 'text-moss',
                      row.diff != null && row.diff <= -1 && 'text-madder',
                    )}
                    key={row.stat}
                  >
                    {row.diff == null ? '–' : `${row.diff > 0 ? '+' : ''}${row.diff.toFixed(1)}`}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
          <button
            type="button"
            className="mt-2 text-xs text-ink-faint underline"
            onClick={() =>
              setUnit((current) => ({ ...current, levelUps: current.levelUps.slice(0, -1) }))
            }
          >
            Undo last level-up
          </button>
        </>
      )}
    </Section>
  );
}
