/** One unit's summary line in the roster list, linking to its unit page. */
import { useMemo } from 'react';

import { Badge, Portrait } from '../../components/ui';
import type { Character } from '../../data/types';
import { classNames } from '../../lib/format';
import { SKILL_LABELS } from '../../lib/labels';
import { getNextLearnsetStep } from '../../lib/learnsets';
import { Link } from '../../lib/router';
import type { RosterUnit } from '../../lib/userState';
import { useApp } from '../../state/AppProvider';

interface RosterRowProps {
  character: Character;
  route: string;
  /** The saved roster entry, if the unit has one yet. */
  unit: RosterUnit | undefined;
  fallen: boolean;
  isLord: boolean;
}

/** Shows level, class, top three skill ranks and the next two spells within reach. */
export function RosterRow({ character, route, unit, fallen, isLord }: RosterRowProps) {
  const { data } = useApp();
  const currentClass = unit?.classId
    ? data.classes.find((gameClass) => gameClass.id === unit.classId)
    : null;
  const upcomingSpells = useMemo(() => {
    if (!unit) return [];
    const hints: string[] = [];
    for (const [skill, rank] of Object.entries(unit.ranks)) {
      const next = getNextLearnsetStep(character, skill, rank, data.meta.ranks);
      if (next && next.step.kind === 'spell') {
        const spellName =
          data.spells.find((spell) => spell.id === next.step.id)?.name ?? next.step.id;
        hints.push(`${next.ranksAway} rank${next.ranksAway > 1 ? 's' : ''} to ${spellName}`);
      }
    }
    return hints.slice(0, 2);
  }, [unit, character, data]);
  const topRanks = unit
    ? Object.entries(unit.ranks)
        .sort((a, b) => data.meta.ranks.indexOf(b[1]) - data.meta.ranks.indexOf(a[1]))
        .slice(0, 3)
    : [];
  return (
    <li>
      <Link
        to={`/roster/${character.id}?route=${route}`}
        className={classNames(
          'grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2 hover:bg-cloth-2',
          fallen && 'opacity-50',
        )}
      >
        <Portrait name={character.name} url={character.portrait?.url} size={36} />
        <span className="min-w-0">
          <span className="font-medium text-ink">{character.name}</span>
          {isLord && (
            <span className="ml-2">
              <Badge tone="madder">Lord</Badge>
            </span>
          )}
          {fallen && <Badge>Fallen</Badge>}
          <span className="block truncate text-sm text-ink-soft">
            {unit?.level != null ? `Lv ${unit.level}` : 'Level not set'}
            {currentClass ? `, ${currentClass.name}` : ''}
            {topRanks.length
              ? `; ${topRanks.map(([skill, rank]) => `${SKILL_LABELS[skill] ?? skill} ${rank}`).join(', ')}`
              : ''}
          </span>
        </span>
        <span className="hidden text-right text-sm text-woad sm:block">
          {upcomingSpells.join('; ')}
        </span>
      </Link>
    </li>
  );
}
