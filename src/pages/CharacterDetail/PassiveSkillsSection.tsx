/** Passive skills of a character: personal, level and bloodmark abilities, then rank passives by group. */
import type { Ability, Character } from '../../data/types';
import { Badge, Section } from '../../components/ui';
import { classNames } from '../../lib/format';
import { SKILL_LABELS } from '../../lib/labels';
import { getRosterUnit } from '../../lib/routeState';
import { Link } from '../../lib/router';
import { useApp } from '../../state/AppProvider';
import {
  CLASS_TYPE_GROUPS,
  PASSIVE_GROUPS,
  UNIT_TYPE_LABELS,
  stripUnitTypePrefix,
} from './passives';

/**
 * Always-on abilities, followed by rank passives grouped by skill: the ones confirmed for this
 * character, and for class-type groups the rest of the group behind a disclosure.
 */
export function PassiveSkillsSection({ character }: { character: Character }) {
  const { data, profile } = useApp();
  const yourRanks = getRosterUnit(profile, profile.route, character.id).ranks;
  const ranks = data.meta.ranks;
  const confirmedPassives = new Set(character.passives ?? []);
  const hasReachedRank = (skill: string | null, rank: string | null) =>
    !!skill &&
    !!rank &&
    !!yourRanks[skill] &&
    ranks.indexOf(yourRanks[skill]) >= ranks.indexOf(rank);
  const rankOrder = (ability: Ability) => (ability.rank ? ranks.indexOf(ability.rank) : 99);
  const strengths = new Set(character.skills.strengths ?? []);
  const weaknesses = new Set(character.skills.weaknesses ?? []);
  const groupLabel = (group: string) =>
    group === 'general' ? 'General' : (SKILL_LABELS[group] ?? group);
  const groups = PASSIVE_GROUPS.map((group) => {
    const abilities = data.abilities
      .filter((ability) => ability.group === group)
      .sort((a, b) => rankOrder(a) - rankOrder(b) || a.name.localeCompare(b.name));
    return {
      group,
      mine: abilities.filter((ability) => confirmedPassives.has(ability.id)),
      others: abilities.filter((ability) => !confirmedPassives.has(ability.id)),
    };
  }).filter(
    ({ group, mine, others }) => mine.length || (CLASS_TYPE_GROUPS.has(group) && others.length),
  );
  const passiveTags = (ability: Ability) => (
    <>
      {ability.unitType && (
        <Badge tone="woad">
          {UNIT_TYPE_LABELS[ability.unitType]}
          {' only'}
        </Badge>
      )}
      {ability.rank && <span className="ml-1 text-xs text-ink-faint">{ability.rank}</span>}
      {hasReachedRank(ability.skill, ability.rank) && (
        <span className="ml-1">
          <Badge tone="moss">Learned</Badge>
        </span>
      )}
    </>
  );

  return (
    <Section
      title="Passive skills"
      aside={
        <Link to="/magic/passives" className="underline">
          All passives
        </Link>
      }
    >
      <ul className="divide-y divide-thread/70 rounded-lg border border-thread bg-cloth">
        {character.personalAbility && (
          <li className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 px-3 py-2">
            <span className="text-sm text-ink-soft">Personal</span>
            <span>
              <span className="font-medium text-ink">{character.personalAbility.name}</span>{' '}
              <Badge tone="weld">Always on</Badge>
              {character.personalAbility.effect && (
                <span className="block text-sm text-ink-soft">
                  {character.personalAbility.effect}
                </span>
              )}
            </span>
          </li>
        )}
        {(character.levelAbilities ?? []).map((ability) => (
          <li className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 px-3 py-2" key={ability.name}>
            <span className="text-sm text-ink-soft">
              {ability.level != null ? `Level ${ability.level}` : 'By level'}
            </span>
            <span>
              <span className="font-medium text-ink">{ability.name}</span>
              {ability.effect && (
                <span className="block text-sm text-ink-soft">{ability.effect}</span>
              )}
            </span>
          </li>
        ))}
        {(character.bloodmarks ?? []).map((bloodmark) => (
          <li
            className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 px-3 py-2"
            key={bloodmark.name}
          >
            <span className="text-sm text-ink-soft">Bloodmark</span>
            <span>
              <span className="font-medium text-ink">{bloodmark.name}</span>{' '}
              <span className="text-sm text-ink-faint">
                {'Crest of '}
                {bloodmark.crest}
              </span>
              <span className="block text-sm text-ink-soft">{bloodmark.effect}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-4 space-y-4">
        {groups.map(({ group, mine, others }) => (
          <div key={group}>
            <h3 className="mb-1 flex flex-wrap items-baseline gap-2 font-display text-lg text-ink">
              {groupLabel(group)}
              {strengths.has(group) && <span className="text-sm text-moss">▲ strength</span>}
              {weaknesses.has(group) && <span className="text-sm text-madder">▼ weakness</span>}
              {yourRanks[group] && (
                <span className="text-sm text-ink-faint">
                  {'your rank '}
                  {yourRanks[group]}
                </span>
              )}
            </h3>
            {mine.length > 0 ? (
              <ul className="space-y-1">
                {mine.map((ability) => (
                  <li
                    className={classNames(
                      'rounded-md px-2 py-1 text-sm',
                      hasReachedRank(ability.skill, ability.rank) && 'bg-moss-soft/40',
                    )}
                    key={ability.id}
                  >
                    <span className="font-medium text-ink">{ability.name}</span>{' '}
                    {passiveTags(ability)}
                    <span className="block text-ink-soft">
                      {stripUnitTypePrefix(ability.effect)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-faint">
                {'None on '}
                {character.name}'s published list.
              </p>
            )}
            {CLASS_TYPE_GROUPS.has(group) && others.length > 0 && (
              <details className="mt-1 text-sm">
                <summary className="cursor-pointer text-ink-soft">
                  {others.length}
                  {' more '}
                  {groupLabel(group)}
                  {' passives, not confirmed for '}
                  {character.name}
                </summary>
                <ul className="mt-1 space-y-1 border-l-2 border-thread pl-3">
                  {others.map((ability) => (
                    <li key={ability.id}>
                      <span className="text-ink">{ability.name}</span> {passiveTags(ability)}
                      <span className="block text-ink-faint">
                        {stripUnitTypePrefix(ability.effect)}
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-ink-faint">
        {character.passives?.length
          ? "Confirmed passives come from Game8's list for this unit, which is partial. Infantry, Riding, Flying and Heavy Armor groups follow the game's own class tags; Authority grouping is inferred except for Rein. No source publishes the rank for unit-specific passives yet."
          : `${character.name}'s skill passive list isn't published yet; the groups above show every passive of each class type.`}
      </p>
    </Section>
  );
}
