/** The White Magic and Black Magic tabs: spell tables grouped by category. */
import { DataTable, Section } from '../../components/ui';
import type { DataTableColumn } from '../../components/ui/DataTable';
import type { Spell } from '../../data/types';
import { navigate } from '../../lib/router';
import { useApp } from '../../state/AppProvider';
import { useLearnerCounts } from './useLearnerCounts';

export type SpellSchool = Spell['school'];

interface SpellGroup {
  title: string;
  rows: Spell[];
}

function buildSpellColumns(learnerCounts: Map<string, number>): DataTableColumn<Spell>[] {
  return [
    {
      key: 'name',
      label: 'Spell',
      value: (spell) => spell.name,
      render: (spell) => <span className="font-medium">{spell.name}</span>,
    },
    {
      key: 'might',
      label: 'Mt / Heal',
      align: 'right',
      value: (spell) => spell.might ?? spell.healAmount ?? null,
    },
    {
      key: 'hit',
      label: 'Hit',
      align: 'right',
      value: (spell) => spell.hit,
    },
    {
      key: 'crit',
      label: 'Crit',
      align: 'right',
      value: (spell) => spell.crit,
    },
    {
      key: 'range',
      label: 'Rng',
      value: (spell) => spell.range,
    },
    {
      key: 'uses',
      label: 'Uses',
      align: 'right',
      value: (spell) => spell.uses,
    },
    {
      key: 'learners',
      label: 'Learned by',
      align: 'right',
      value: (spell) => learnerCounts.get(spell.id) ?? 0,
    },
    {
      key: 'effect',
      label: 'Effect',
      value: (spell) => spell.effect,
      render: (spell) => {
        // `note` is an undeclared passthrough field holding a string when present.
        const note = spell.note as string | undefined;
        return (
          <span className="text-ink-soft">
            {spell.effect ?? ''}
            {note ? <span className="block text-xs text-ink-faint">{note}</span> : null}
          </span>
        );
      },
      className: 'max-w-[26rem]',
    },
  ];
}

function groupSpells(school: SpellSchool, spells: Spell[]): SpellGroup[] {
  if (school === 'whiteMagic') {
    return [
      {
        title: 'Healing',
        rows: spells.filter((spell) => spell.category === 'heal'),
      },
      {
        title: 'Staff and utility',
        rows: spells.filter(
          (spell) =>
            spell.category === 'utility' || spell.category === 'staff' || spell.category == null,
        ),
      },
      {
        title: 'Attack',
        rows: spells.filter((spell) => spell.category === 'attack'),
      },
    ];
  }
  return [
    {
      title: 'Attack',
      rows: spells.filter((spell) => spell.category === 'attack'),
    },
    {
      title: 'Utility and unknown',
      rows: spells.filter((spell) => spell.category !== 'attack'),
    },
  ];
}

/** Every spell of one school, in a table per category; rows open the learner lookup. */
export function SpellTables({ school }: { school: SpellSchool }) {
  const { data } = useApp();
  const learnerCounts = useLearnerCounts();
  const groups = groupSpells(
    school,
    data.spells.filter((spell) => spell.school === school),
  );
  const columns = buildSpellColumns(learnerCounts);
  return (
    <>
      {groups
        .filter((group) => group.rows.length)
        .map((group) => (
          <Section title={group.title} aside={`${group.rows.length} spells`} key={group.title}>
            <DataTable
              rows={group.rows}
              columns={columns}
              rowKey={(spell) => spell.id}
              onRow={(spell) => navigate(`/magic/lookup?id=${spell.id}`)}
              initialSort="might"
            />
          </Section>
        ))}
      <p className="mt-4 text-sm text-ink-faint">
        Spell tables come from a fan wiki that marks most entries unverified; weight isn't published
        for any spell.
      </p>
    </>
  );
}
