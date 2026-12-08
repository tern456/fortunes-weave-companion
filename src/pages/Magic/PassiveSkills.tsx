/** The passive skills tab: rank abilities filterable by text, unit type and skill. */
import { useMemo, useState } from 'react';

import { Badge, SegmentedControl, TextInput } from '../../components/ui';
import type { Ability } from '../../data/types';
import { SKILL_LABELS } from '../../lib/labels';
import { useApp } from '../../state/AppProvider';

type UnitType = NonNullable<Ability['unitType']>;

const UNIT_TYPE_LABELS: Record<UnitType, string> = {
  infantry: 'Infantry',
  cavalry: 'Cavalry',
  flying: 'Flying',
  armored: 'Armored',
};

/** Skill groups offered in the skill dropdown, in display order. */
const SKILL_GROUPS = [
  'swords',
  'spears',
  'axes',
  'bows',
  'gauntlets',
  'blackMagic',
  'whiteMagic',
  'infantry',
  'riding',
  'flying',
  'heavyArmor',
  'authority',
  'general',
];

/** Display label of an ability group; `general` is not a skill so it has no skill label. */
function groupLabel(group: string): string {
  return group === 'general' ? 'General' : (SKILL_LABELS[group] ?? group);
}

/** Every rank ability with who learns it; the text filter also matches learner names. */
export function PassiveSkills() {
  const { data } = useApp();
  const [filter, setFilter] = useState('');
  const [unitType, setUnitType] = useState('all');
  const [group, setGroup] = useState('all');
  const learnersByAbility = useMemo(() => {
    const learners = new Map<string, string[]>();
    for (const character of data.characters) {
      for (const abilityId of character.passives ?? []) {
        learners.set(abilityId, [...(learners.get(abilityId) ?? []), character.id]);
      }
    }
    return learners;
  }, [data.characters]);
  const characterName = (id: string) =>
    data.characters.find((character) => character.id === id)?.name ?? id;
  const needle = filter.trim().toLowerCase();
  const abilities = data.abilities
    .filter(
      (ability) =>
        unitType === 'all' ||
        (unitType === 'none' ? !ability.unitType : ability.unitType === unitType),
    )
    .filter((ability) => group === 'all' || ability.group === group)
    .filter(
      (ability) =>
        !needle ||
        ability.name.toLowerCase().includes(needle) ||
        (ability.effect ?? '').toLowerCase().includes(needle) ||
        (learnersByAbility.get(ability.id) ?? []).some((id) =>
          characterName(id).toLowerCase().includes(needle),
        ),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <p className="mb-4 max-w-[75ch] text-ink-soft">
        Passive skills each unit learns as skill ranks rise. Equip up to five. Ones tagged Infantry,
        Cavalry, Flying or Armored only work in a class of that type.
      </p>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <TextInput
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Filter by name, effect or unit"
          aria-label="Filter passive skills"
          className="w-64"
        />
        <SegmentedControl
          label="Works for"
          value={unitType}
          onChange={setUnitType}
          options={[
            {
              value: 'all',
              label: 'All',
            },
            {
              value: 'none',
              label: 'Any class',
            },
            ...Object.entries(UNIT_TYPE_LABELS).map(([value, label]) => ({
              value,
              label: `${label} only`,
            })),
          ]}
        />
        <select
          aria-label="Skill"
          value={group}
          onChange={(event) => setGroup(event.target.value)}
          className="rounded-md border border-thread bg-cloth px-2 py-1 text-sm text-ink"
        >
          <option value="all">Every skill</option>
          {SKILL_GROUPS.map((value) => (
            <option value={value} key={value}>
              {groupLabel(value)}
            </option>
          ))}
        </select>
      </div>
      <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {abilities.map((ability) => {
          const learnerIds = learnersByAbility.get(ability.id) ?? [];
          return (
            <li
              className="rounded-md border border-thread bg-cloth px-3 py-2 text-sm"
              key={ability.id}
            >
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-medium text-ink">{ability.name}</span>
                {ability.unitType && (
                  <Badge tone="woad">
                    {UNIT_TYPE_LABELS[ability.unitType]}
                    {' only'}
                  </Badge>
                )}
                <span className="text-ink-faint">
                  {groupLabel(ability.group)}
                  {ability.rank ? ` ${ability.rank}` : ''}
                  {ability.groupInferred ? ' (grouping inferred)' : ''}
                </span>
              </span>
              <span className="block text-ink-soft">
                {ability.effect?.replace(/^\((Infantry|Cavalry|Flying|Armored)\)\s*/, '')}
              </span>
              {ability.note && <span className="block text-xs text-ink-faint">{ability.note}</span>}
              <span className="block text-xs text-ink-faint">
                {learnerIds.length
                  ? `Learned by ${learnerIds.map(characterName).join(', ')}`
                  : "No unit's list includes it yet"}
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}
