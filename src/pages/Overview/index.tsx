/**
 * The home dashboard: route picker, current progress, the strongest units and classes on the
 * active route, and summary cards for deadlines, renown, favorites, data coverage and tiers.
 */
import { useMemo } from 'react';

import { Portrait, RecordLink, Section, TierBadge } from '../../components/ui';
import {
  getChapterDeadlines,
  getPreDeadlineChecklist,
  isNearEndOfPartOne,
  parseGameDate,
} from '../../lib/calendar';
import { isCharacterOnRoute, isClassAvailableOnRoute } from '../../lib/classFit';
import { computeCoverage } from '../../lib/coverage';
import { capitalize } from '../../lib/format';
import { ROUTE_NAMES } from '../../lib/labels';
import { getRenownMilestones, getRouteRecruits } from '../../lib/recruitment';
import { getRouteState } from '../../lib/routeState';
import { Link } from '../../lib/router';
import { TIER_LETTERS } from '../../lib/tiers';
import { useApp } from '../../state/AppProvider';
import { RoutePicker } from './RoutePicker';

/** How many units and classes the "strongest" lists show. */
const TOP_LIST_SIZE = 8;

/** A starred character or class, resolved to its name. */
interface Favorite {
  type: 'character' | 'class';
  id: string;
  name: string;
}

/** Full name of a story part. */
function partName(part: number): string {
  if (part === 1) return 'Part I';
  if (part === 2) return 'Part II: War';
  return 'Part III: Salvation';
}

/** The overview page shown at `/`. */
export function OverviewPage() {
  const { data, full, profile, user, classConsensus, characterConsensus, hidden } = useApp();
  const routeId = profile.route;
  const progress = profile.progress[routeId];
  const route = full.routes.find((candidate) => candidate.id === routeId);
  const chapterName =
    progress?.part === 1
      ? route?.chapters.find((chapter) => chapter.n === progress.chapter)?.name
      : progress
        ? full.partRules.parts.find((part) => part.id === `part${progress.part}`)?.chapters?.[
            progress.chapter - 1
          ]
        : null;

  // The filters guarantee a consensus with a non-null `final` for every listed id.
  const topCharacters = useMemo(
    () =>
      data.characters
        .filter(
          (character) =>
            !character.isGuest &&
            isCharacterOnRoute(character, routeId) &&
            characterConsensus.get(character.id)?.final != null,
        )
        .sort((a, b) => characterConsensus.get(b.id)!.final! - characterConsensus.get(a.id)!.final!)
        .slice(0, TOP_LIST_SIZE),
    [data.characters, routeId, characterConsensus],
  );
  const topClasses = useMemo(
    () =>
      data.classes
        .filter(
          (gameClass) =>
            !gameClass.enemyOnly &&
            isClassAvailableOnRoute(gameClass, routeId) &&
            classConsensus.get(gameClass.id)?.final != null,
        )
        .sort((a, b) => classConsensus.get(b.id)!.final! - classConsensus.get(a.id)!.final!)
        .slice(0, TOP_LIST_SIZE),
    [data.classes, routeId, classConsensus],
  );

  // Favorites are stored as "<collection>:<id>".
  const favorites = user.favorites
    .map((key): Favorite | null => {
      const [collection, id] = key.split(':');
      const record =
        collection === 'characters'
          ? data.characters.find((character) => character.id === id)
          : data.classes.find((gameClass) => gameClass.id === id);
      return record
        ? {
            type: collection === 'characters' ? 'character' : 'class',
            id,
            name: record.name,
          }
        : null;
    })
    .filter((favorite): favorite is Favorite => !!favorite);

  const routeState = getRouteState(profile, routeId);
  const nextRenownMilestone = useMemo(
    () =>
      routeState.renown == null
        ? null
        : (getRenownMilestones(data, routeId, routeState.renown, 12).find(
            (milestone) =>
              milestone.exams.length || milestone.recruits.length || milestone.classes.length,
          ) ?? null),
    [data, routeId, routeState.renown],
  );
  const readyToRecruitCount = useMemo(
    () =>
      getRouteRecruits(data, routeId, routeState.renown, routeState.recruited).filter(
        (recruit) => !recruit.recruited && !recruit.auto && recruit.renownOk,
      ).length,
    [data, routeId, routeState.renown, routeState.recruited],
  );
  const currentDate =
    routeState.date && parseGameDate(routeState.date) != null ? routeState.date : null;
  // Without an in-game date, fall back to the Part I chapter to work out which deadline is next.
  const nextDeadline = useMemo(
    () =>
      getChapterDeadlines(
        data,
        routeId,
        currentDate,
        currentDate ? null : progress?.part === 1 ? progress.chapter : null,
      ).find((deadline) => deadline.status !== 'past' && deadline.deadline.date) ?? null,
    [data, routeId, currentDate, progress],
  );
  const nearEndOfPartOne = isNearEndOfPartOne(progress);
  const checklist = getPreDeadlineChecklist(data, routeId);
  const checklistLeft = checklist.filter(
    (item) => !routeState.checklistDone.includes(item.id),
  ).length;
  const coverage = computeCoverage(full);
  // Both labels are always present in `computeCoverage`'s result.
  const growthCoverage = coverage.find((stat) => stat.label === 'Character growth rates')!;
  const verifiedCoverage = coverage.find((stat) => stat.label === 'Verified in your game')!;
  const routeLockedClasses =
    route?.routeLockedClasses
      .map((classId) => data.classes.find((gameClass) => gameClass.id === classId))
      .filter((gameClass) => !!gameClass) ?? [];

  return (
    <>
      <RoutePicker />
      <header className="mb-10 border-b border-thread pb-8">
        <p className="text-ink-soft">{profile.name}</p>
        <h1 className="mt-1 font-display text-6xl leading-[0.95] text-ink">
          {ROUTE_NAMES[routeId]}'s Path
        </h1>
        <p className="mt-3 text-lg text-ink-soft">
          {progress
            ? `${partName(progress.part)}, chapter ${progress.chapter}${chapterName ? `: ${chapterName}` : ''}`
            : 'Not started'}
          {'. '}
          {capitalize(profile.difficulty)}
          {', '}
          {profile.mode === 'classic' ? 'Classic' : 'Casual'}.{' '}
          <Link to="/profile" className="text-woad underline">
            Update progress
          </Link>
        </p>
        {user.settings.spoilerMode === 'progress' && Object.keys(hidden).length > 0 && (
          <p className="mt-1 text-sm text-ink-faint">
            Later characters, classes and chapters are hidden until you get there.
          </p>
        )}
      </header>
      {nearEndOfPartOne && (
        <Link
          to={`/missables?route=${routeId}`}
          className="mb-8 block rounded-lg border border-madder bg-madder-soft/40 px-5 py-4 hover:bg-madder-soft/60"
        >
          <span className="font-display text-xl text-ink">Before you leave Part I</span>
          <span className="mt-1 block text-sm text-ink-soft">
            {checklistLeft}
            {' of '}
            {checklist.length}
            {" checklist items left. The convoy doesn't carry over and Part II has no free time."}
          </span>
        </Link>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 [&>section]:mt-0">
        <Section
          title={`Strongest units on ${ROUTE_NAMES[routeId]}'s route`}
          aside={
            <Link to={`/tiers/characters?route=${routeId}`} className="underline">
              Full list
            </Link>
          }
        >
          <ol className="space-y-1.5">
            {topCharacters.map((character) => {
              const recruitment = character.recruitment?.[routeId];
              return (
                <li className="flex items-center gap-3" key={character.id}>
                  <TierBadge size="sm" tier={characterConsensus.get(character.id)!.finalTier} />
                  <Portrait name={character.name} url={character.portrait?.url} size={30} />
                  <RecordLink type="character" id={character.id}>
                    {character.name}
                  </RecordLink>
                  <span className="ml-auto text-sm text-ink-faint">
                    {recruitment?.auto
                      ? 'Joins automatically'
                      : recruitment
                        ? `Support ${recruitment.supportLevel ?? '?'}, Renown ${recruitment.renown ?? '?'}`
                        : ''}
                  </span>
                </li>
              );
            })}
          </ol>
        </Section>
        <Section
          title="Strongest classes you can reach"
          aside={
            <Link to={`/tiers/classes?route=${routeId}`} className="underline">
              Full list
            </Link>
          }
        >
          <ol className="space-y-1.5">
            {topClasses.map((gameClass) => (
              <li className="flex items-center gap-3" key={gameClass.id}>
                <TierBadge size="sm" tier={classConsensus.get(gameClass.id)!.finalTier} />
                <RecordLink type="class" id={gameClass.id}>
                  {gameClass.name}
                </RecordLink>
                <span className="text-sm text-ink-soft">{capitalize(gameClass.tier)}</span>
                {gameClass.unlock.routes.length > 0 && (
                  <span className="ml-auto text-sm text-madder">Route-locked</span>
                )}
              </li>
            ))}
          </ol>
          {routeLockedClasses.length > 0 && (
            <p className="mt-3 text-sm text-ink-soft">
              {'Only on this route: '}
              {routeLockedClasses.map((gameClass) => gameClass.name).join(', ')}.
            </p>
          )}
        </Section>
      </div>
      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-10 [&>section]:mt-0">
        <Section
          title="Next deadline"
          aside={
            <Link to={`/calendar?route=${routeId}`} className="underline">
              Calendar
            </Link>
          }
        >
          {nextDeadline ? (
            <>
              <p className="font-display text-4xl text-ink tabular">
                {nextDeadline.deadline.date ?? '–'}
              </p>
              <p className="mt-1 text-sm text-ink-soft">
                {'Chapter '}
                {nextDeadline.deadline.chapter}
                {' battle'}
                {nextDeadline.daysLeft != null ? `, ${nextDeadline.daysLeft} days away` : ''}.{' '}
                {nextDeadline.missables.length > 0 &&
                  `${nextDeadline.missables.filter((missable) => !routeState.missablesDone.includes(missable.id)).length} missables open in this window.`}
              </p>
            </>
          ) : (
            <p className="text-sm text-ink-soft">No dated free time ahead on this route.</p>
          )}
        </Section>
        <Section
          title="Renown"
          aside={
            <Link to={`/roster?route=${routeId}`} className="underline">
              Roster
            </Link>
          }
        >
          <p className="font-display text-4xl text-ink tabular">{routeState.renown ?? '–'}</p>
          {nextRenownMilestone ? (
            <p className="mt-1 text-sm text-ink-soft">
              {'Level '}
              {nextRenownMilestone.level}
              {' brings '}
              {[
                nextRenownMilestone.exams.length &&
                  `${nextRenownMilestone.exams.join(' and ')} exams`,
                nextRenownMilestone.recruits.length &&
                  `${nextRenownMilestone.recruits.length} recruit${nextRenownMilestone.recruits.length > 1 ? 's' : ''}`,
                nextRenownMilestone.classes.length &&
                  `${nextRenownMilestone.classes.length} classes`,
              ]
                .filter(Boolean)
                .join(', ')}
              .
            </p>
          ) : (
            <p className="mt-1 text-sm text-ink-soft">
              {routeState.renown == null
                ? "Set your Renown on the roster page to see what's next."
                : 'Nothing more to unlock from Renown on this route.'}
            </p>
          )}
          <p className="mt-2 text-sm text-ink-soft">
            {Object.keys(routeState.roster).length}
            {' units on the roster, '}
            {routeState.questsDone.length}
            {' quests done.'}{' '}
            {readyToRecruitCount > 0 && (
              <Link to={`/recruit?route=${routeId}`} className="text-woad underline">
                {readyToRecruitCount}
                {' ready to recruit'}
              </Link>
            )}
          </p>
        </Section>
        <Section title="Favorites">
          {favorites.length ? (
            <ul className="space-y-1">
              {favorites.map((favorite) => (
                <li key={favorite.type + favorite.id}>
                  <RecordLink type={favorite.type} id={favorite.id}>
                    {favorite.name}
                  </RecordLink>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-soft">Star any character or class to keep it here.</p>
          )}
        </Section>
        <Section title="Data">
          <p className="text-sm text-ink-soft">
            {'Growth rates for '}
            {growthCoverage.known}
            {' of '}
            {growthCoverage.total}
            {' units; '}
            {verifiedCoverage.known}
            {' records checked in your game. Game version '}
            {full.manifest.gameVersion}.
          </p>
          <p className="mt-2 text-sm">
            <Link to="/data" className="text-woad underline">
              See what's missing
            </Link>
          </p>
        </Section>
        <Section title="Tier list mix">
          <div className="flex gap-1.5">
            {TIER_LETTERS.map((tier) => {
              const classCount = [...classConsensus.values()].filter(
                (consensus) => consensus.finalTier === tier,
              ).length;
              return (
                <span className="flex flex-col items-center gap-1 text-sm text-ink-soft" key={tier}>
                  <TierBadge tier={tier} size="sm" />
                  {classCount}
                </span>
              );
            })}
          </div>
          <p className="mt-2 text-sm text-ink-soft">
            {'Ranked classes, '}
            {user.settings.tierDifficulty === 'hard'
              ? 'Hard'
              : capitalize(user.settings.tierDifficulty)}
            {', '}
            {user.settings.tierPhase === 'part3' ? 'Part III' : 'Parts I–II'}.
          </p>
        </Section>
      </div>
    </>
  );
}
