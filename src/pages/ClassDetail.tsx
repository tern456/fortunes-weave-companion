/** The class detail page: exam requirements, boosts, modifiers, abilities, best-fit units and rankings. */
import { useMemo } from 'react';

import {
  RecordLink,
  TierBadge,
  NotesField,
  FavoriteButton,
  Badge,
  Section,
  Value,
  VerifiedToggle,
  SourceLinks,
  PageHeader,
  Portrait,
} from '../components/ui';
import type { Quest } from '../data/types';
import { getExamDifficulty, getClassKeyStats, scoreClassFit } from '../lib/classFit';
import type { ClassFit } from '../lib/classFit';
import { capitalize, classNames } from '../lib/format';
import { ROUTE_NAMES, STAT_LABELS, SKILL_LABELS } from '../lib/labels';
import { Link } from '../lib/router';
import { ClassGroupDot, formatExamSkillRequirements } from './classes/shared';
import { useApp } from '../state/AppProvider';

/** A class fit that could be scored. */
type ScoredFit = ClassFit & { score: number };

interface ClassDetailPageProps {
  id: string;
}

/** Shows everything known about one class. */
export function ClassDetailPage({ id }: ClassDetailPageProps) {
  const { data, full, classConsensus, user } = useApp();
  const gameClass = data.classes.find((candidate) => candidate.id === id);

  const enabledSources = useMemo(
    () => full.tierSources.filter((source) => user.sourceToggles[source.id] ?? source.enabled),
    [full.tierSources, user.sourceToggles],
  );

  const bestUnits = useMemo(
    () =>
      gameClass
        ? data.characters
            .filter((character) => !character.isGuest)
            .map((character) =>
              scoreClassFit(character, gameClass, {
                classConsensus,
                votes: enabledSources,
                overrides: user.overrides.fit,
              }),
            )
            .filter((fit): fit is ScoredFit => !fit.blocked && fit.score != null)
            .sort((a, b) => b.score - a.score)
            .slice(0, 10)
        : [],
    [gameClass, data.characters, classConsensus, enabledSources, user.overrides.fit],
  );

  if (!gameClass) {
    const isHidden = full.classes.some((candidate) => candidate.id === id);
    return (
      <PageHeader
        title={isHidden ? 'Hidden by the spoiler shield' : 'No such class'}
        sub={
          isHidden
            ? 'This class unlocks in Part III. Move your progress forward or turn the shield off.'
            : undefined
        }
      />
    );
  }

  const consensus = classConsensus.get(gameClass.id);
  const tierInfo = data.meta.classTiers.find((tier) => tier.id === gameClass.tier);
  const examDifficulty = getExamDifficulty(gameClass, data.meta.ranks);
  const keyStats = Object.entries(getClassKeyStats(gameClass)).sort((a, b) => b[1] - a[1]);
  const unlockQuests = gameClass.unlock.quests
    .map((questId) => data.quests.find((quest) => quest.id === questId))
    .filter((quest): quest is Quest => !!quest);
  // The exam schema has no `level` field (no bundled class sets one), but edited records may.
  const examLevel = (gameClass.exam as { level?: number | null } | null)?.level;

  return (
    <>
      <p className="text-ink-soft">
        <Link to="/classes" className="hover:underline">
          Classes
        </Link>
      </p>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-6">
        <div>
          <h1 className="flex items-center gap-3 font-display text-5xl leading-none text-ink">
            {gameClass.name} <ClassGroupDot group={gameClass.group} />
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-ink-soft">
            <span>
              {capitalize(gameClass.tier)}
              {' class'}
            </span>
            {gameClass.unitTypes.map((unitType) => (
              <Badge key={unitType}>{capitalize(unitType)}</Badge>
            ))}
            {gameClass.restrictions.gender && (
              <Badge tone="weld">
                {gameClass.restrictions.gender === 'female' ? 'Women only' : 'Men only'}
              </Badge>
            )}
            {gameClass.restrictions.singleHolder && <Badge tone="weld">One holder at a time</Badge>}
            {gameClass.unlock.routes.map((route) => (
              <Badge tone="madder" key={route}>
                {ROUTE_NAMES[route]}'s route
              </Badge>
            ))}
            {gameClass.enemyOnly && <Badge>Enemy only</Badge>}
          </p>
        </div>
        <div className="flex w-full flex-row flex-wrap items-center gap-3 sm:w-auto sm:flex-col sm:items-end sm:gap-2">
          <div className="flex items-center gap-3">
            <span className="text-sm text-ink-soft">
              {consensus?.final != null
                ? `Consensus ${consensus.final.toFixed(2)}`
                : 'Not ranked yet'}
            </span>
            <TierBadge tier={consensus?.finalTier ?? null} size="lg" />
          </div>
          <FavoriteButton k={`classes:${gameClass.id}`} label={gameClass.name} />
          <VerifiedToggle type="classes" id={gameClass.id} />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-10">
        <div className="min-w-0">
          <Section title="Certification exam">
            {gameClass.exam ? (
              <dl className="grid grid-cols-[10rem_1fr] gap-y-1.5 text-[15px]">
                <dt className="text-ink-soft">License</dt>
                <dd>
                  {gameClass.exam.license ? (
                    `${capitalize(gameClass.exam.license)} License`
                  ) : gameClass.unlockItem ? (
                    gameClass.unlockItem
                  ) : (
                    <Value v={null} />
                  )}
                </dd>
                <dt className="text-ink-soft">Renown</dt>
                <dd>
                  {gameClass.exam.renown != null ? (
                    `Level ${gameClass.exam.renown}`
                  ) : tierInfo?.renown != null ? (
                    `Level ${tierInfo.renown}`
                  ) : tierInfo?.part === 3 ? (
                    'Part III'
                  ) : (
                    <Value v={null} />
                  )}
                </dd>
                <dt className="text-ink-soft">Skills</dt>
                <dd>
                  {formatExamSkillRequirements(gameClass)}{' '}
                  <span className="text-ink-faint">({examDifficulty.label.toLowerCase()})</span>
                </dd>
                <dt className="text-ink-soft">Level</dt>
                <dd>
                  {examLevel != null ? `${examLevel}+ to take the exam` : <Value v={null} />}
                  {gameClass.exam.recommendedLevel != null && (
                    <span className="text-ink-faint">
                      {', '}
                      {gameClass.exam.recommendedLevel}
                      {' recommended'}
                    </span>
                  )}
                </dd>
              </dl>
            ) : (
              <p className="text-ink-soft">No exam.</p>
            )}
            {gameClass.exam?.note && (
              <p className="mt-2 text-sm text-ink-faint">{gameClass.exam.note}</p>
            )}
            <p className="mt-2 text-sm text-ink-soft">
              A failed exam still uses up the License, so aim for 75% or better.
            </p>
          </Section>
          <Section title="Skill boosts">
            <ul className="flex flex-wrap gap-2">
              {Object.entries({
                ...gameClass.weaponSkills,
                ...gameClass.otherSkills,
              }).map(([skill, boost]) => (
                <li key={skill}>
                  <Badge tone="woad">
                    {SKILL_LABELS[skill] ?? skill} {boost != null ? `+${boost}` : '(boost unknown)'}
                  </Badge>
                </li>
              ))}
            </ul>
          </Section>
          <Section title="Growth and stat modifiers">
            {gameClass.growthModifiers ? (
              <table className="w-full text-center text-sm">
                <thead>
                  <tr className="text-ink-soft">
                    <th />
                    {Object.keys(gameClass.growthModifiers).map((stat) => (
                      <th className="py-1 font-medium" key={stat}>
                        {STAT_LABELS[stat] ?? stat}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th className="py-1 text-left font-medium text-ink-soft">Growth</th>
                    {Object.entries(gameClass.growthModifiers).map(([stat, modifier]) => (
                      <td
                        className={classNames(
                          'py-1 tabular',
                          modifier != null && modifier > 0 && 'text-moss',
                          modifier != null && modifier < 0 && 'text-madder',
                        )}
                        key={stat}
                      >
                        {modifier == null ? (
                          <Value v={null} />
                        ) : (
                          `${modifier > 0 ? '+' : ''}${modifier}%`
                        )}
                      </td>
                    ))}
                  </tr>
                  {gameClass.statModifiers && (
                    <tr>
                      <th className="py-1 text-left font-medium text-ink-soft">Stats</th>
                      {Object.keys(gameClass.growthModifiers).map((stat) => {
                        const modifier = gameClass.statModifiers?.[stat];
                        return (
                          <td className="py-1 tabular" key={stat}>
                            {modifier == null ? (
                              <Value v={null} />
                            ) : (
                              `${modifier > 0 ? '+' : ''}${modifier}`
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <p className="text-ink-soft">Not published yet.</p>
            )}
            <p className="mt-2 text-sm text-ink-soft">
              {'For rankings, '}
              {gameClass.name}
              {' leans on '}
              {keyStats
                .slice(0, 4)
                .map(
                  ([stat, weight]) => `${STAT_LABELS[stat] ?? stat} (${Math.round(weight * 100)}%)`,
                )
                .join(', ')}
              .
              {gameClass.movementModifier != null &&
                ` Movement ${gameClass.movementModifier > 0 ? '+' : ''}${gameClass.movementModifier}.`}
            </p>
          </Section>
          <Section title="Abilities">
            <ul className="space-y-2">
              {gameClass.abilities.map((ability) => (
                <li key={ability.name}>
                  <span className="font-medium">{ability.name}</span>{' '}
                  <span className="text-ink-soft">{ability.effect ?? ''}</span>
                </li>
              ))}
              {gameClass.mastery && (
                <li className="rounded-md border border-weld/40 bg-weld-soft/50 px-3 py-2">
                  <span className="font-medium">
                    {'Mastery: '}
                    {gameClass.mastery.name}
                  </span>
                  {gameClass.mastery.requires && (
                    <Badge tone="weld">
                      {gameClass.mastery.requires === 'mounted' ? 'Mounted only' : 'Infantry only'}
                    </Badge>
                  )}
                  <span className="block text-ink-soft">
                    {gameClass.mastery.effect ?? 'Effect not recorded yet.'}
                    {' Kept in every class once mastered.'}
                  </span>
                  {gameClass.mastery.note && (
                    <span className="block text-sm text-ink-faint">{gameClass.mastery.note}</span>
                  )}
                </li>
              )}
            </ul>
          </Section>
          <Section title="Best units for this class" aside="Top 10 by Fit">
            {bestUnits.length ? (
              <ol className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {bestUnits.map((fit, index) => {
                  // Every fit was scored from a listed character, so the lookup always succeeds.
                  const character = data.characters.find(
                    (candidate) => candidate.id === fit.characterId,
                  )!;
                  return (
                    <li
                      className="flex items-center gap-3 rounded-md border border-thread bg-cloth px-3 py-2"
                      key={character.id}
                    >
                      <span className="w-5 tabular text-sm text-ink-faint">{index + 1}</span>
                      <Portrait name={character.name} url={character.portrait?.url} size={32} />
                      <RecordLink type="character" id={character.id} className="flex-1">
                        {character.name}
                      </RecordLink>
                      <span className="tabular text-sm">{fit.score.toFixed(2)}</span>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="text-ink-soft">Not enough data to rank units for this class.</p>
            )}
          </Section>
        </div>
        <aside className="min-w-0">
          <Section title="How to unlock">
            <p className="text-sm text-ink-soft">
              {gameClass.unlock.routes.length
                ? `Only on ${gameClass.unlock.routes.map((route) => ROUTE_NAMES[route] + "'s").join(' or ')} route.`
                : 'Available on every route.'}
            </p>
            {unlockQuests.map((quest) => (
              <p className="mt-2 text-sm" key={quest.id}>
                <Link
                  to={`/quests?q=${quest.id}`}
                  className="font-medium underline decoration-thread"
                >
                  {quest.name}
                </Link>{' '}
                <span className="text-ink-soft">
                  ({quest.routes.map((route) => ROUTE_NAMES[route] ?? route).join(', ')})
                </span>
              </p>
            ))}
            {gameClass.unlock.note && (
              <p className="mt-2 text-sm text-ink-faint">{gameClass.unlock.note}</p>
            )}
            {gameClass.restrictions.note && (
              <p className="mt-2 text-sm text-ink-faint">{gameClass.restrictions.note}</p>
            )}
          </Section>
          <Section title="Where it ranks">
            {consensus?.votes.length ? (
              <ul className="space-y-1 text-sm">
                {consensus.votes.map((vote) => (
                  <li className="flex justify-between gap-2" key={vote.sourceId}>
                    <span>{vote.site}</span>
                    <span className="text-ink-soft">
                      {vote.letter}
                      {' at weight '}
                      {vote.weight}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-soft">
                {'No public tier list ranks '}
                {gameClass.name}
                {' yet.'}
              </p>
            )}
            {consensus?.lowConfidence && (
              <p className="mt-2 text-sm text-weld">
                {'Low confidence: '}
                {consensus.lowConfidenceReasons.join('; ')}.
              </p>
            )}
            <p className="mt-2 text-sm">
              <Link to="/tiers/classes" className="text-woad underline">
                Open the class tier list
              </Link>
            </p>
          </Section>
          <Section title="Your notes">
            <NotesField k={`classes:${gameClass.id}`} />
          </Section>
          <Section title="Sources">
            <SourceLinks sources={gameClass.sources} />
            <p className="mt-2 text-sm">
              <Link to={`/data/classes/${gameClass.id}`} className="text-woad underline">
                Edit this record
              </Link>
            </p>
          </Section>
        </aside>
      </div>
    </>
  );
}
