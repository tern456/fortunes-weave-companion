/** Per-skill learnset of a character: what each weapon/magic skill rank unlocks. */
import { useMemo, useState } from 'react';

import type { Character } from '../../data/types';
import { Badge, Section } from '../../components/ui';
import { classNames } from '../../lib/format';
import { getLearnsetSteps } from '../../lib/learnsets';
import { getRosterUnit } from '../../lib/routeState';
import { Link } from '../../lib/router';
import { useApp } from '../../state/AppProvider';
import { CLASS_TYPE_GROUPS, UNIT_TYPE_LABELS, stripUnitTypePrefix } from './passives';

/**
 * Tabs per skill listing the spells, combat arts and confirmed passives the character learns at
 * each rank, highlighting what the player's recorded rank has already unlocked.
 */
export function SkillLaddersSection({ character }: { character: Character }) {
  const { data, profile } = useApp();
  const yourRanks = getRosterUnit(profile, profile.route, character.id).ranks;
  const confirmedPassives = new Set(character.passives ?? []);
  const passivesInGroup = (group: string) =>
    data.abilities
      .filter((ability) => ability.group === group && confirmedPassives.has(ability.id))
      .sort(
        (a, b) =>
          (a.rank ? data.meta.ranks.indexOf(a.rank) : 99) -
            (b.rank ? data.meta.ranks.indexOf(b.rank) : 99) || a.name.localeCompare(b.name),
      );
  const skills = data.meta.skills.filter(
    (skill) =>
      (character.learnset[skill.id] ?? []).length ||
      passivesInGroup(skill.id).length ||
      CLASS_TYPE_GROUPS.has(skill.id),
  );
  const [activeSkill, setActiveSkill] = useState(
    skills.find((skill) => yourRanks[skill.id])?.id ??
      skills.find((skill) => skill.kind === 'magic')?.id ??
      skills[0]?.id ??
      '',
  );
  const spellsById = useMemo(
    () => new Map(data.spells.map((spell) => [spell.id, spell])),
    [data.spells],
  );
  const artsById = useMemo(
    () => new Map(data.combatArts.map((art) => [art.id, art])),
    [data.combatArts],
  );

  if (!skills.length)
    return (
      <Section title="Skill ladders">
        <p className="text-ink-soft">
          {'No learnset recorded for '}
          {character.name}
          {' yet.'}
        </p>
      </Section>
    );

  const steps = getLearnsetSteps(character, activeSkill, data.meta.ranks);
  const passives = passivesInGroup(activeSkill);
  const yourRank = yourRanks[activeSkill];
  const yourRankIndex = yourRank ? data.meta.ranks.indexOf(yourRank) : -1;
  const isLearned = (rank: string | null) =>
    yourRankIndex >= 0 && rank != null && data.meta.ranks.indexOf(rank) <= yourRankIndex;

  return (
    <Section
      title="Skill ladders"
      aside={
        yourRank ? (
          <Link to={`/roster/${character.id}?route=${profile.route}`} className="underline">
            {'Your rank: '}
            {yourRank}
          </Link>
        ) : (
          'What unlocks at each rank'
        )
      }
    >
      <div role="tablist" className="mb-3 flex flex-wrap gap-1">
        {skills.map((skill) => (
          <button
            role="tab"
            type="button"
            aria-selected={activeSkill === skill.id}
            onClick={() => setActiveSkill(skill.id)}
            className={classNames(
              'rounded-md px-3 py-1 text-sm',
              activeSkill === skill.id
                ? 'bg-ink text-cloth'
                : 'bg-cloth text-ink-soft hover:text-ink',
            )}
            key={skill.id}
          >
            {skill.name}{' '}
            <span className="opacity-60">
              {yourRanks[skill.id] ??
                (character.learnset[skill.id]?.length ?? 0) + passivesInGroup(skill.id).length}
            </span>
          </button>
        ))}
      </div>
      <ol className="divide-y divide-thread/70 rounded-lg border border-thread bg-cloth">
        {steps.map((step, index) => {
          const spell = step.kind === 'spell' ? spellsById.get(step.id) : undefined;
          const art = step.kind === 'art' ? artsById.get(step.id) : undefined;
          const name = spell?.name ?? art?.name ?? step.id;
          return (
            <li
              className={classNames(
                'grid grid-cols-[3rem_minmax(0,1fr)_auto] items-baseline gap-3 px-3 py-2',
                isLearned(step.rank) && 'bg-moss-soft/40',
              )}
              key={index}
            >
              <span className="font-display text-xl text-ink">
                {step.rank ?? (
                  <span className="text-ink-faint" title="Rank not recorded">
                    ?
                  </span>
                )}
              </span>
              <span className="min-w-0">
                <Link
                  to={`/magic/lookup?id=${step.id}`}
                  className="font-medium text-ink hover:underline"
                >
                  {name}
                </Link>
                {spell && (
                  <span className="ml-2 text-sm text-ink-soft">
                    {spell.category === 'heal'
                      ? `Heals ${spell.healAmount ?? '?'}`
                      : `Mt ${spell.might ?? '–'}`}
                    {', Hit '}
                    {spell.hit ?? '–'}
                    {', Rng '}
                    {spell.range ?? '–'}
                    {', Uses '}
                    {spell.uses ?? '–'}
                  </span>
                )}
                {art && (
                  <span className="ml-2 text-sm text-ink-soft">
                    {'Mt '}
                    {art.might ?? '–'}
                    {', Hit '}
                    {art.hit ?? '–'}
                    {', Rng '}
                    {art.range ?? '–'}
                    {', cost '}
                    {art.durabilityCost ?? '–'}
                  </span>
                )}
                {(spell?.effect || art?.effect) && (
                  <span className="block text-sm text-ink-faint">
                    {spell?.effect ?? art?.effect}
                  </span>
                )}
              </span>
              <span className="text-xs">
                {isLearned(step.rank) && (
                  <span className="mr-1">
                    <Badge tone="moss">Learned</Badge>
                  </span>
                )}
                {step.confirmedBy?.length ? (
                  <Badge tone="moss" title={step.confirmedBy.join(', ')}>
                    Confirmed
                  </Badge>
                ) : step.status === 'verified' ? (
                  <Badge tone="moss">Verified</Badge>
                ) : step.status === 'unverified' ? (
                  <Badge tone="warn">Unverified</Badge>
                ) : null}
              </span>
            </li>
          );
        })}
        {passives.map((passive) => (
          <li
            className={classNames(
              'grid grid-cols-[3rem_minmax(0,1fr)_auto] items-baseline gap-3 px-3 py-2',
              isLearned(passive.rank) && 'bg-moss-soft/40',
            )}
            key={passive.id}
          >
            <span className="font-display text-xl text-ink">
              {passive.rank ?? (
                <span className="text-ink-faint" title="Rank not published">
                  ?
                </span>
              )}
            </span>
            <span className="min-w-0">
              <span className="font-medium text-ink">{passive.name}</span>
              {passive.unitType && (
                <span className="ml-2">
                  <Badge tone="woad">
                    {UNIT_TYPE_LABELS[passive.unitType]}
                    {' only'}
                  </Badge>
                </span>
              )}
              <span className="block text-sm text-ink-faint">
                {stripUnitTypePrefix(passive.effect)}
              </span>
            </span>
            <span className="text-xs">
              {isLearned(passive.rank) && (
                <span className="mr-1">
                  <Badge tone="moss">Learned</Badge>
                </span>
              )}
              <Badge>Passive</Badge>
            </span>
          </li>
        ))}
        {steps.length === 0 && passives.length === 0 && (
          <li className="px-3 py-3 text-sm text-ink-soft">
            {'Nothing confirmed for '}
            {character.name}
            {' in this skill yet. The Passive skills section lists every passive of this type.'}
          </li>
        )}
      </ol>
      <p className="mt-2 text-sm text-ink-faint">
        {'Ranks: '}
        {data.meta.ranks.join(' ')}. A “?” means the source lists the unlock without a rank.
      </p>
    </Section>
  );
}
