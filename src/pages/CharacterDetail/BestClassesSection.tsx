/** Classes ranked by how well they fit a character, with a guide's suggested path and the player's pinned path. */
import { useMemo, useState } from 'react';

import type { Character, TierOverride } from '../../data/types';
import { Badge, RecordLink, Section, TierBadge, type Tier } from '../../components/ui';
import { getExamDifficulty, rankClassesForCharacter } from '../../lib/classFit';
import { capitalize, classNames } from '../../lib/format';
import { useApp } from '../../state/AppProvider';
import { ClassFitDetails } from './ClassFitDetails';

/** Class tiers a guide's suggested path can list, in path order. */
const PATH_TIERS = ['beginner', 'specialty', 'advanced', 'master', 'divine'];

/**
 * Ranked class-fit list for the character. Each row expands into the score breakdown, where the
 * player can pin the class to their path or set their own score.
 */
export function BestClassesSection({ character }: { character: Character }) {
  const { data, full, classConsensus, user, update, profile, updateProfile } = useApp();
  const [expandedClassId, setExpandedClassId] = useState<string | null>(null);
  const [showBlocked, setShowBlocked] = useState(false);
  const enabledSources = useMemo(
    () => full.tierSources.filter((source) => user.sourceToggles[source.id] ?? source.enabled),
    [full.tierSources, user.sourceToggles],
  );
  const fits = useMemo(
    () =>
      rankClassesForCharacter(character, data.classes, {
        classConsensus,
        votes: enabledSources,
        overrides: {
          ...full.tierOverrides.fit,
          ...user.overrides.fit,
        },
      }),
    [
      character,
      data.classes,
      classConsensus,
      enabledSources,
      full.tierOverrides.fit,
      user.overrides.fit,
    ],
  );
  const pinnedPath = profile.pinnedPaths[character.id] ?? [];
  const visibleFits = fits.filter((fit) => showBlocked || !fit.blocked);
  const anyPartial = fits.some((fit) => fit.partial);
  const classesById = new Map(data.classes.map((gameClass) => [gameClass.id, gameClass]));
  const recommendedPath = character.recommendedPath;

  const setPinnedPath = (path: string[]) =>
    updateProfile((current) => ({
      ...current,
      pinnedPaths: {
        ...current.pinnedPaths,
        [character.id]: path,
      },
    }));

  const setFitOverride = (classId: string, points: number | null, note: string) =>
    update((current) => {
      const fitOverrides: Record<string, TierOverride> = {
        ...current.overrides.fit,
      };
      const key = `${character.id}:${classId}`;
      if (points == null) {
        delete fitOverrides[key];
      } else {
        fitOverrides[key] = {
          points,
          note,
        };
      }
      return {
        ...current,
        overrides: {
          ...current.overrides,
          fit: fitOverrides,
        },
      };
    });

  return (
    <Section
      title="Best classes"
      aside={
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={showBlocked}
            onChange={(event) => setShowBlocked(event.target.checked)}
          />
          {' Show classes '}
          {character.name}
          {" can't take"}
        </label>
      }
    >
      <p className="mb-3 max-w-[75ch] text-sm text-ink-soft">
        Fit = 45% growths in what the class needs, 25% class consensus, 20% skill strengths, 10%
        synergy, plus a nudge when a guide recommends the pairing.
        {anyPartial &&
          " Where a part has no data it's left out and the rest re-weighted; those results carry an asterisk."}
      </p>
      {recommendedPath && (
        <div className="mb-4 rounded-lg border border-woad/30 bg-woad-soft/40 px-4 py-3 text-sm">
          <p className="mb-1 text-ink-soft">
            <a
              href={recommendedPath.url}
              target="_blank"
              rel="noreferrer"
              className="underline decoration-thread"
            >
              {recommendedPath.source}
            </a>
            's suggested path
          </p>
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {PATH_TIERS.filter((tier) => recommendedPath.byTier[tier]?.length).map(
              (tier, tierIndex) => (
                <li className="flex items-center gap-2" key={tier}>
                  {tierIndex > 0 && (
                    <span className="text-ink-faint" aria-hidden>
                      →
                    </span>
                  )}
                  <span>
                    {recommendedPath.byTier[tier].map((classId, optionIndex) => (
                      <span key={classId}>
                        {optionIndex ? ' or ' : ''}
                        <RecordLink type="class" id={classId}>
                          {classesById.get(classId)?.name ?? classId}
                        </RecordLink>
                      </span>
                    ))}
                  </span>
                </li>
              ),
            )}
          </ol>
        </div>
      )}
      {pinnedPath.length > 0 && (
        <p className="mb-3 text-sm">
          {'Your path: '}
          {pinnedPath.map((classId, index) => (
            <span key={classId}>
              {index ? ' → ' : ''}
              <RecordLink type="class" id={classId}>
                {classesById.get(classId)?.name ?? classId}
              </RecordLink>
            </span>
          ))}{' '}
          <button
            type="button"
            className="ml-2 text-ink-faint underline"
            onClick={() => setPinnedPath([])}
          >
            clear
          </button>
        </p>
      )}
      <ol className="divide-y divide-thread/70 rounded-lg border border-thread bg-cloth">
        {visibleFits.map((fit, index) => {
          // Fits are computed from `data.classes`, so the class is always found.
          const gameClass = classesById.get(fit.classId)!;
          const examDifficulty = getExamDifficulty(gameClass, data.meta.ranks);
          const expanded = expandedClassId === fit.classId;
          const pinned = pinnedPath.includes(gameClass.id);
          return (
            <li className={classNames(fit.blocked && 'opacity-55')} key={fit.classId}>
              <button
                type="button"
                onClick={() => setExpandedClassId(expanded ? null : fit.classId)}
                aria-expanded={expanded}
                className="grid w-full grid-cols-[2rem_2rem_minmax(0,1fr)_auto_auto] items-center gap-3 px-3 py-2 text-left hover:bg-cloth-2"
              >
                <span className="tabular text-sm text-ink-faint">
                  {fit.blocked ? '' : index + 1}
                </span>
                {/* Fit tiers are always consensus tier letters (or null). */}
                <TierBadge tier={fit.tier as Tier | null} size="sm" />
                <span className="min-w-0">
                  <span className="font-medium text-ink">{gameClass.name}</span>
                  <span className="ml-2 text-sm text-ink-soft">{capitalize(gameClass.tier)}</span>
                  {fit.blocked && <span className="ml-2 text-sm text-madder">{fit.blocked}</span>}
                  {fit.votes.length > 0 && (
                    <Badge
                      tone="woad"
                      title={fit.votes.map((vote) => `${vote.source}: ${vote.text}`).join('; ')}
                    >
                      Guide pick
                    </Badge>
                  )}
                  {pinned && <Badge tone="madder">Pinned</Badge>}
                  {fit.override && <Badge tone="weld">Your score</Badge>}
                </span>
                <span
                  className="text-sm text-ink-soft"
                  title="Exam difficulty from the skill ranks it asks for"
                >
                  {'Exam: '}
                  {examDifficulty.label}
                </span>
                <span className="w-12 text-right tabular font-medium">
                  {fit.score != null ? fit.score.toFixed(2) : '–'}
                  {fit.partial && !fit.override ? (
                    <span className="text-ink-faint" title={`Missing: ${fit.missing.join(', ')}`}>
                      *
                    </span>
                  ) : null}
                </span>
              </button>
              {expanded && (
                <ClassFitDetails
                  fit={fit}
                  characterName={character.name}
                  gameClassName={gameClass.name}
                  onPin={() =>
                    setPinnedPath(
                      pinned
                        ? pinnedPath.filter((classId) => classId !== gameClass.id)
                        : [...pinnedPath, gameClass.id],
                    )
                  }
                  pinned={pinned}
                  onOverride={(points, note) => setFitOverride(gameClass.id, points, note)}
                />
              )}
            </li>
          );
        })}
      </ol>
      {anyPartial && <p className="mt-2 text-sm text-ink-faint">* partial data</p>}
    </Section>
  );
}
