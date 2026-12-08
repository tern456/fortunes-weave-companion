/**
 * Character learnsets: the spells, combat arts and abilities a character learns as a
 * weapon/magic skill reaches each rank, and lookups across the whole roster.
 */
import type { Character, GameData } from '../data/types';

/** What a learnset entry teaches. */
export type LearnsetKind = 'spell' | 'art' | 'ability';

/** One thing a character learns in a skill, at a rank. */
export interface LearnsetStep {
  rank: string | null;
  kind: LearnsetKind;
  id: string;
  status: string;
  confirmedBy: string[] | undefined;
}

/** A character who learns a given spell, art or ability. */
export interface Learner {
  characterId: string;
  skill: string;
  rank: string | null;
  routes: string[];
  status: string;
}

/**
 * Position of `rank` in the ordered rank list (`E`, `E+`, `D` ...).
 * Unknown or missing ranks sort last (`Infinity`).
 */
export function rankIndex(ranks: string[], rank: string | null | undefined): number {
  if (rank == null) return Number.POSITIVE_INFINITY;
  const index = ranks.indexOf(rank);
  return index < 0 ? Number.POSITIVE_INFINITY : index;
}

/** Everything `character` learns in `skill`, lowest rank first. */
export function getLearnsetSteps(
  character: Character,
  skill: string,
  ranks: string[],
): LearnsetStep[] {
  return (character.learnset[skill] ?? [])
    .map((entry) => ({
      rank: entry.rank,
      kind: (entry.spell ? 'spell' : entry.art ? 'art' : 'ability') as LearnsetKind,
      id: entry.spell ?? entry.art ?? entry.ability,
      status: entry.status,
      confirmedBy: entry.confirmedBy,
    }))
    .filter((step): step is LearnsetStep => Boolean(step.id))
    .sort((a, b) => rankIndex(ranks, a.rank) - rankIndex(ranks, b.rank));
}

/** Every character who learns the spell, combat art or ability `id`, lowest rank first. */
export function findLearners(data: GameData, id: string): Learner[] {
  const learners: Learner[] = [];
  for (const character of data.characters) {
    for (const [skill, entries] of Object.entries(character.learnset)) {
      for (const entry of entries) {
        if (entry.spell === id || entry.art === id || entry.ability === id) {
          learners.push({
            characterId: character.id,
            skill,
            rank: entry.rank,
            routes: character.routes,
            status: entry.status,
          });
        }
      }
    }
  }
  return learners.sort(
    (a, b) => rankIndex(data.meta.ranks, a.rank) - rankIndex(data.meta.ranks, b.rank),
  );
}

/** Whether `character` learns any of `spellIds` through White Magic. */
export function learnsAnyWhiteMagic(character: Character, spellIds: Set<string>): boolean {
  return (character.learnset.whiteMagic ?? []).some(
    (entry) => entry.spell && spellIds.has(entry.spell),
  );
}

/**
 * The next thing `character` learns in `skill` above `currentRank`, and how many ranks away
 * it is, or `null` if nothing is left to learn.
 */
export function getNextLearnsetStep(
  character: Character,
  skill: string,
  currentRank: string | null | undefined,
  ranks: string[],
): { step: LearnsetStep; ranksAway: number } | null {
  const currentIndex = rankIndex(ranks, currentRank);
  const next = getLearnsetSteps(character, skill, ranks).find(
    (step) => rankIndex(ranks, step.rank) > currentIndex && step.rank != null,
  );
  return next ? { step: next, ranksAway: rankIndex(ranks, next.rank) - currentIndex } : null;
}
