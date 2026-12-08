/** The combat arts tab: a filterable table of every art, optionally narrowed to one skill. */
import { useState } from 'react';

import { DataTable, SegmentedControl, TextInput } from '../../components/ui';
import type { DataTableColumn } from '../../components/ui/DataTable';
import type { CombatArt } from '../../data/types';
import { SKILL_LABELS } from '../../lib/labels';
import { Link, navigate, updateQuery, useRoute } from '../../lib/router';
import { useApp } from '../../state/AppProvider';
import { useLearnerCounts } from './useLearnerCounts';

/** Combat arts with a text filter and a skill selector kept in the `?skill=` query. */
export function CombatArts() {
  const { data } = useApp();
  const { query } = useRoute();
  const learnerCounts = useLearnerCounts();
  const skill = query.get('skill') ?? 'all';
  const [filter, setFilter] = useState('');
  const skills = [...new Set(data.combatArts.map((art) => art.skill))];
  const arts = data.combatArts.filter(
    (art) =>
      (skill === 'all' || art.skill === skill) &&
      (!filter || `${art.name} ${art.effect ?? ''}`.toLowerCase().includes(filter.toLowerCase())),
  );
  const columns: DataTableColumn<CombatArt>[] = [
    {
      key: 'name',
      label: 'Art',
      value: (art) => art.name,
      render: (art) => <span className="font-medium">{art.name}</span>,
    },
    {
      key: 'skill',
      label: 'Skill',
      value: (art) => art.skill,
      render: (art) => SKILL_LABELS[art.skill] ?? art.skill,
    },
    {
      key: 'might',
      label: 'Mt',
      align: 'right',
      value: (art) => art.might,
    },
    {
      key: 'hit',
      label: 'Hit',
      align: 'right',
      value: (art) => art.hit,
    },
    {
      key: 'crit',
      label: 'Crit',
      align: 'right',
      value: (art) => art.crit,
    },
    {
      key: 'range',
      label: 'Rng',
      value: (art) => art.range,
    },
    {
      key: 'cost',
      label: 'Cost',
      align: 'right',
      title: 'Durability cost',
      value: (art) => art.durabilityCost,
    },
    {
      key: 'learners',
      label: 'Learned by',
      align: 'right',
      value: (art) => learnerCounts.get(art.id) ?? 0,
    },
    {
      key: 'effect',
      label: 'Effect',
      value: (art) => art.effect,
      render: (art) => <span className="text-ink-soft">{art.effect ?? ''}</span>,
      className: 'max-w-[26rem]',
    },
  ];
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <TextInput
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Filter by name or effect"
          aria-label="Filter arts"
          className="w-60"
        />
        <SegmentedControl
          label="Skill"
          value={skill}
          onChange={(value) =>
            updateQuery({
              skill: value === 'all' ? null : value,
            })
          }
          options={[
            {
              value: 'all',
              label: 'All',
            },
            ...skills.map((value) => ({
              value,
              label: SKILL_LABELS[value] ?? value,
            })),
          ]}
        />
      </div>
      <DataTable
        rows={arts}
        columns={columns}
        rowKey={(art) => art.id}
        onRow={(art) => navigate(`/magic/lookup?id=${art.id}`)}
        initialSort="skill"
      />
      <p className="mt-6 text-sm text-ink-soft">
        Passive bonuses from skill ranks are on the{' '}
        <Link to="/magic/passives" className="text-woad underline">
          Passive skills
        </Link>{' '}
        tab.
      </p>
    </>
  );
}
