/** Compare page: up to three characters side by side (routes, growths, bases, best classes, likes). */
import { useMemo, type ReactNode } from 'react';

import { PageHeader, Portrait, RecordLink, SelectField, TierBadge, Value } from '../components/ui';
import type { Character } from '../data/types';
import { GROWTH_STATS, rankClassesForCharacter } from '../lib/classFit';
import { classNames } from '../lib/format';
import { ROUTE_NAMES, STAT_LABELS } from '../lib/labels';
import { updateQuery, useRoute } from '../lib/router';
import { useApp } from '../state/AppProvider';

const MAX_UNITS = 3;
const BEST_CLASS_COUNT = 3;

interface CompareRowProps {
  label: string;
  cells: ReactNode[];
  /** Shared CSS grid columns so every row lines up. */
  columns: string;
}

/** One labelled row of the comparison grid. */
function CompareRow({ label, cells, columns }: CompareRowProps) {
  return (
    <div
      className="grid items-center border-b border-thread/70 py-1.5"
      style={{ gridTemplateColumns: columns }}
    >
      <span className="text-sm text-ink-soft">{label}</span>
      {cells.map((cell, index) => (
        <span className="px-2" key={index}>
          {cell}
        </span>
      ))}
    </div>
  );
}

/** Highest of the known values, or -1 if none is known. */
const highestValue = (values: (number | null)[]) => Math.max(...values.map((value) => value ?? -1));

/** Side-by-side comparison of the units listed in the `ids` query parameter. */
export function ComparePage() {
  const { data, characterConsensus, classConsensus, full, user } = useApp();
  const { query } = useRoute();
  const selectedIds = (query.get('ids') ?? '').split(',').filter(Boolean).slice(0, MAX_UNITS);
  const units = selectedIds
    .map((id) => data.characters.find((character) => character.id === id))
    .filter((character): character is Character => !!character);
  const activeSources = useMemo(
    () => full.tierSources.filter((source) => user.sourceToggles[source.id] ?? source.enabled),
    [full.tierSources, user.sourceToggles],
  );
  const bestClassesById = useMemo(
    () =>
      new Map(
        units.map((unit) => [
          unit.id,
          rankClassesForCharacter(unit, data.classes, {
            classConsensus,
            votes: activeSources,
            overrides: user.overrides.fit,
          })
            .filter((fit) => !fit.blocked)
            .slice(0, BEST_CLASS_COUNT),
        ]),
      ),
    [units, data.classes, classConsensus, activeSources, user.overrides.fit],
  );

  /** Puts `id` in slot `slot`, or removes the slot when `id` is empty. */
  const setUnit = (slot: number, id: string) => {
    const ids = [...selectedIds];
    if (id) {
      ids[slot] = id;
    } else {
      ids.splice(slot, 1);
    }
    updateQuery({ ids: ids.filter(Boolean).join(',') });
  };

  const columns = `10rem repeat(${Math.max(units.length, 1)}, minmax(0, 1fr))`;

  return (
    <>
      <PageHeader
        title="Compare"
        sub="Up to three units side by side. Higher growths in each row are marked."
      />
      <div className="mb-6 flex flex-wrap gap-4">
        {[0, 1, 2].map((slot) => (
          <SelectField
            label={`Unit ${slot + 1}`}
            value={selectedIds[slot] ?? ''}
            onChange={(id) => setUnit(slot, id)}
            key={slot}
          >
            <option value="">—</option>
            {data.characters
              .filter((character) => !character.isGuest)
              .map((character) => (
                <option value={character.id} key={character.id}>
                  {character.name}
                </option>
              ))}
          </SelectField>
        ))}
      </div>
      {units.length === 0 ? (
        <p className="text-ink-soft">Pick a unit above, or tick units on the Characters screen.</p>
      ) : (
        <div className="rounded-lg border border-thread bg-cloth px-4 py-2">
          <div className="grid items-end pb-3" style={{ gridTemplateColumns: columns }}>
            <span />
            {units.map((unit) => (
              <span className="flex items-center gap-3 px-2" key={unit.id}>
                <Portrait name={unit.name} url={unit.portrait?.url} size={56} />
                <span>
                  <RecordLink
                    type="character"
                    id={unit.id}
                    className="font-display text-2xl no-underline"
                  >
                    {unit.name}
                  </RecordLink>
                  <span className="mt-1 flex items-center gap-2">
                    <TierBadge
                      size="sm"
                      tier={characterConsensus.get(unit.id)?.finalTier ?? null}
                    />
                    <span className="text-sm text-ink-soft">{unit.startingClassName ?? ''}</span>
                  </span>
                </span>
              </span>
            ))}
          </div>
          <CompareRow
            label="Routes"
            columns={columns}
            cells={units.map((unit) => (
              <span className="text-sm">
                {unit.routes.length
                  ? unit.routes.map((routeId) => ROUTE_NAMES[routeId]).join(', ')
                  : (unit.laterRecruitment?.text.split(' - ')[0] ?? '–')}
              </span>
            ))}
          />
          <CompareRow
            label="Personal ability"
            columns={columns}
            cells={units.map((unit) => (
              <span className="text-sm" title={unit.personalAbility?.effect ?? ''}>
                {unit.personalAbility?.name ?? '–'}
                <span className="block text-ink-faint">{unit.personalAbility?.effect}</span>
              </span>
            ))}
          />
          {GROWTH_STATS.map((stat) => {
            const growths = units.map((unit) => unit.growths?.[stat] ?? null);
            const best = highestValue(growths);
            return (
              <CompareRow
                label={`${STAT_LABELS[stat]} growth`}
                columns={columns}
                cells={growths.map((growth) => (
                  <span
                    className={classNames(
                      'tabular',
                      growth != null &&
                        growth === best &&
                        units.length > 1 &&
                        'font-semibold text-madder',
                    )}
                  >
                    <Value v={growth} suffix={growth != null ? '%' : ''} />
                  </span>
                ))}
                key={stat}
              />
            );
          })}
          {data.meta.stats.map((stat) => (
            <CompareRow
              label={`Base ${stat.short ?? stat.name}`}
              columns={columns}
              cells={units.map((unit) => (
                <Value v={unit.baseStats?.[stat.id] ?? null} />
              ))}
              key={stat.id}
            />
          ))}
          <CompareRow
            label="Best classes"
            columns={columns}
            cells={units.map((unit) => (
              <span className="text-sm">
                {(bestClassesById.get(unit.id) ?? []).map((fit, rank) => (
                  <span className="block" key={fit.classId}>
                    {rank + 1}
                    {'. '}
                    <RecordLink type="class" id={fit.classId}>
                      {data.classes.find((gameClass) => gameClass.id === fit.classId)?.name}
                    </RecordLink>{' '}
                    <span className="text-ink-faint">{fit.score?.toFixed(2)}</span>
                  </span>
                ))}
              </span>
            ))}
          />
          <CompareRow
            label="Likes"
            columns={columns}
            cells={units.map((unit) => (
              <span className="text-sm text-ink-soft">{unit.likes?.join(', ') ?? '–'}</span>
            ))}
          />
        </div>
      )}
    </>
  );
}
