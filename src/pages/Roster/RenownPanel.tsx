/** Sidebar of the roster page: renown level, license counts and what the next renown levels unlock. */
import { useMemo } from 'react';

import { Section } from '../../components/ui';
import { useRouteState } from '../../hooks/useRouteState';
import { capitalize } from '../../lib/format';
import { getRenownMilestones } from '../../lib/recruitment';
import { useApp } from '../../state/AppProvider';
import { NumberInput } from './NumberInput';

const LICENSE_TIERS = ['beginner', 'specialty', 'advanced', 'master', 'elephant'];

interface RenownPanelProps {
  route: string;
}

/** Edits the route's renown and licenses, and previews the next four renown levels. */
export function RenownPanel({ route }: RenownPanelProps) {
  const { data } = useApp();
  const { state, update } = useRouteState(route);
  const milestones = useMemo(
    () =>
      state.renown != null
        ? getRenownMilestones(data, route, state.renown, Math.min(12, state.renown + 4))
        : [],
    [data, route, state.renown],
  );
  const characterName = (id: string) =>
    data.characters.find((character) => character.id === id)?.name ?? id;
  return (
    <Section title="Renown and Licenses">
      <label className="flex items-center justify-between gap-3 text-sm text-ink-soft">
        Renown level
        <NumberInput
          value={state.renown}
          onChange={(renown) => update((current) => ({ ...current, renown }))}
          label="Renown level"
          max={20}
        />
      </label>
      <div className="mt-3 space-y-1.5">
        {LICENSE_TIERS.map((tier) => (
          <div className="flex items-center justify-between gap-3 text-sm" key={tier}>
            <span className="text-ink-soft">
              {capitalize(tier)}
              {' Licenses'}
            </span>
            <span className="flex items-center gap-1">
              <button
                type="button"
                aria-label={`One fewer ${tier} License`}
                onClick={() =>
                  update((current) => ({
                    ...current,
                    licenses: {
                      ...current.licenses,
                      [tier]: Math.max(0, (current.licenses[tier] ?? 0) - 1),
                    },
                  }))
                }
                className="h-7 w-7 rounded-md border border-thread"
              >
                −
              </button>
              <span className="w-6 text-center tabular">{state.licenses[tier] ?? 0}</span>
              <button
                type="button"
                aria-label={`One more ${tier} License`}
                onClick={() =>
                  update((current) => ({
                    ...current,
                    licenses: {
                      ...current.licenses,
                      [tier]: (current.licenses[tier] ?? 0) + 1,
                    },
                  }))
                }
                className="h-7 w-7 rounded-md border border-thread"
              >
                +
              </button>
            </span>
          </div>
        ))}
      </div>
      <h3 className="mt-5 mb-2 font-display text-lg">Coming up</h3>
      {state.renown == null ? (
        <p className="text-sm text-ink-soft">
          Enter your Renown level to see what the next levels unlock.
        </p>
      ) : milestones.length === 0 ? (
        <p className="text-sm text-ink-soft">Nothing recorded for the next few levels.</p>
      ) : (
        <ol className="space-y-2 text-sm">
          {milestones.map((milestone) => (
            <li
              className="rounded-md border border-thread bg-cloth px-3 py-2"
              key={milestone.level}
            >
              <span className="font-medium">
                {'Renown '}
                {milestone.level}
              </span>
              {milestone.exams.length > 0 && (
                <span className="block text-ink-soft">
                  {milestone.exams.map(capitalize).join(', ')}
                  {' exams open'}
                </span>
              )}
              {milestone.recruits.length > 0 && (
                <span className="block text-ink-soft">
                  {'Recruit: '}
                  {milestone.recruits
                    .map(
                      (recruit) =>
                        `${characterName(recruit.characterId)}${recruit.supportLevel != null ? ` (support ${recruit.supportLevel})` : ''}`,
                    )
                    .join(', ')}
                </span>
              )}
              {milestone.classes.length > 0 && (
                <span className="block text-ink-soft">
                  {'Classes: '}
                  {milestone.classes
                    .map(
                      (classId) => data.classes.find((gameClass) => gameClass.id === classId)?.name,
                    )
                    .join(', ')}
                </span>
              )}
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}
