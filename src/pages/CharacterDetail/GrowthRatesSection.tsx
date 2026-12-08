/** Growth rates of a character, optionally combined with a class's modifiers and a mount's bonuses. */
import { useState } from 'react';

import type { Character } from '../../data/types';
import { GrowthBar, Section, SelectField } from '../../components/ui';
import { getGrowthBreakdown, sumGrowthTotals } from '../../lib/classFit';
import { STAT_LABELS } from '../../lib/labels';
import { useApp } from '../../state/AppProvider';

/** Growth bars per stat, with pickers to preview the growths in a class and on a mount. */
export function GrowthRatesSection({ character }: { character: Character }) {
  const { data } = useApp();
  const [classId, setClassId] = useState('');
  const [mountId, setMountId] = useState('');
  const gameClass = data.classes.find((candidate) => candidate.id === classId) ?? null;
  const mount = data.mounts.find((candidate) => candidate.id === mountId) ?? null;
  const rows = getGrowthBreakdown(character, gameClass, mount);
  const total = sumGrowthTotals(rows);
  return (
    <Section
      title="Growth rates"
      aside={
        <span className="flex flex-wrap gap-3">
          <SelectField label="In class" value={classId} onChange={setClassId}>
            <option value="">Personal only</option>
            {data.classes
              .filter((candidate) => !candidate.enemyOnly)
              .map((candidate) => (
                <option value={candidate.id} key={candidate.id}>
                  {candidate.name}
                </option>
              ))}
          </SelectField>
          <SelectField label="Mount" value={mountId} onChange={setMountId}>
            <option value="">None</option>
            {data.mounts.map((candidate) => (
              <option value={candidate.id} key={candidate.id}>
                {candidate.name}
              </option>
            ))}
          </SelectField>
        </span>
      }
    >
      {character.growths ? (
        <>
          <div className="grid grid-cols-[3rem_1fr] items-center gap-x-3 gap-y-1.5">
            {rows.map((row) => (
              <div className="contents" key={row.stat}>
                <span className="text-sm text-ink-soft">{STAT_LABELS[row.stat]}</span>
                <GrowthBar
                  base={row.character}
                  cls={row.cls}
                  mount={row.mount}
                  // The total is only null when the base is, and GrowthBar then renders a dash.
                  total={row.total as number}
                  partial={row.partial}
                />
              </div>
            ))}
          </div>
          <p className="mt-3 flex flex-wrap gap-4 text-sm text-ink-soft">
            <span>
              <span className="mr-1 inline-block h-2 w-3 rounded-sm bg-woad align-middle" />{' '}
              {character.name}
            </span>
            {gameClass && (
              <span>
                <span className="mr-1 inline-block h-2 w-3 rounded-sm bg-weld align-middle" />{' '}
                {gameClass.name} {gameClass.growthModifiers ? '' : '(modifiers unknown)'}
              </span>
            )}
            {mount && (
              <span>
                <span className="mr-1 inline-block h-2 w-3 rounded-sm bg-moss align-middle" />{' '}
                {mount.name}
              </span>
            )}
            <span className="ml-auto">
              {'Total '}
              {total != null ? `${total}%` : '–'}
            </span>
          </p>
          {gameClass && rows.some((row) => (row.cls ?? 0) < 0) && (
            <p className="mt-1 text-sm text-ink-faint">
              Negative class modifiers shorten the blue bar.
            </p>
          )}
          {character.id === 'mu' && (
            <p className="mt-2 text-sm text-ink-soft">
              Signs of Growth raises these further on level-up; see data notes.
            </p>
          )}
        </>
      ) : (
        <p className="text-ink-soft">
          {'Growth rates for '}
          {character.name}
          {" aren't published yet. Add them in the data editor once you have them."}
        </p>
      )}
    </Section>
  );
}
