/**
 * Growth maths for a roster unit: projecting stats to a target level along a class path, and
 * judging how lucky its logged level-ups have been compared with its growth rates.
 */
import type { Character, GameClass, Mount, StatBlock } from '../../data/types';
import { GROWTH_STATS } from '../../lib/classFit';
import type { LevelUp } from '../../lib/userState';

/** A class the unit switches to once it reaches `fromLevel`. */
export interface ClassPathStep {
  classId: string;
  fromLevel: number;
}

/** The level and stats a projection starts from. */
export interface ProjectionStart {
  level: number;
  stats: StatBlock;
}

export interface StatProjectionInput {
  character: Character;
  classes: Map<string, GameClass>;
  start: ProjectionStart | null;
  path: ClassPathStep[];
  targetLevel: number;
  mount: Mount | null | undefined;
}

/** One stat's projected value at the target level. */
export interface ProjectedStat {
  stat: string;
  start: number | null;
  expectedGain: number;
  expected: number | null;
  /** `expected` plus the final class's flat stat modifier. */
  inClass: number | null;
  classModifier: number | null;
  /** True when some growth modifier was unknown, so the gain is a floor. */
  partial: boolean;
}

export interface StatProjection {
  fromLevel: number;
  toLevel: number;
  stats: ProjectedStat[];
  partial: boolean;
  notes: string[];
}

/** The class the unit is in at `level`: the latest path step it has reached, or `null`. */
function classAtLevel(path: ClassPathStep[], level: number): string | null {
  let classId: string | null = null;
  for (const step of [...path].sort((a, b) => a.fromLevel - b.fromLevel)) {
    if (level >= step.fromLevel) classId = step.classId;
  }
  return classId;
}

/**
 * Expected stats at `targetLevel`, adding each level's growth (character growth plus the
 * current class's and mount's modifiers, floored at 0) from the starting level.
 */
export function projectStats({
  character,
  classes,
  start,
  path,
  targetLevel,
  mount,
}: StatProjectionInput): StatProjection {
  const fromLevel = start?.level ?? character.startingLevel ?? 1;
  const notes: string[] = [];
  let anyPartial = false;
  if (!character.growths) {
    notes.push(`${character.name}'s growth rates aren't known, so nothing can be projected.`);
  }
  const noStartingStats = !start || !Object.values(start.stats).some((value) => value != null);
  if (noStartingStats) {
    notes.push(
      "No starting stats: showing expected gains only. Add your unit's current stats on the Roster to see totals.",
    );
  }
  const finalClass = classes.get(classAtLevel(path, targetLevel) ?? '') ?? null;
  const stats = GROWTH_STATS.map((stat): ProjectedStat => {
    let expectedGain = 0;
    let partial = false;
    for (let level = fromLevel + 1; level <= targetLevel; level++) {
      const growth = character.growths?.[stat];
      if (growth == null) {
        partial = true;
        continue;
      }
      const gameClass = classes.get(classAtLevel(path, level) ?? '');
      const classModifier = gameClass ? gameClass.growthModifiers?.[stat] : 0;
      if (gameClass && classModifier == null) partial = true;
      const mountBonus = mount ? (mount.growthBonuses?.[stat] ?? null) : 0;
      if (mount && mountBonus == null) partial = true;
      expectedGain += Math.max(0, growth + (classModifier ?? 0) + (mountBonus ?? 0)) / 100;
    }
    const startValue = start?.stats[stat] ?? null;
    const expected = startValue == null ? null : startValue + expectedGain;
    const statModifier = finalClass ? (finalClass.statModifiers?.[stat] ?? null) : null;
    anyPartial ||= partial;
    return {
      stat,
      start: startValue,
      expectedGain,
      expected,
      inClass: expected == null ? null : expected + (statModifier ?? 0),
      classModifier: statModifier,
      partial,
    };
  });
  if (anyPartial) {
    notes.push('Some class or mount growth modifiers are unknown, so those stats are a floor.');
  }
  return {
    fromLevel,
    toLevel: targetLevel,
    stats,
    partial: anyPartial || noStartingStats,
    notes,
  };
}

export type LuckVerdict =
  'unknown' | 'blessed' | 'above average' | 'about average' | 'below average' | 'screwed';

/** Actual against expected gains for one stat over the logged level-ups. */
export interface StatLuck {
  stat: string;
  actual: number;
  expected: number | null;
  diff: number | null;
}

export interface LevelUpLuck {
  levels: number;
  stats: StatLuck[];
  /** Sum of the known per-stat differences. */
  total: number | null;
  verdict: LuckVerdict;
}

/**
 * Compares the stats gained in `levelUps` with what the growth rates (with each level's class
 * and the mount) predict, and gives an overall verdict.
 */
export function rateLevelUps(
  character: Character,
  levelUps: LevelUp[],
  classes: Map<string, GameClass>,
  mount: Mount | null | undefined,
): LevelUpLuck {
  const stats = GROWTH_STATS.map((stat): StatLuck => {
    let actual = 0;
    let expected: number | null = 0;
    for (const levelUp of levelUps) {
      // Saved gains hold 1 for a stat that grew.
      actual += Number(levelUp.gains[stat] ?? 0);
      const growth = character.growths?.[stat];
      const gameClass = levelUp.classId ? classes.get(levelUp.classId) : undefined;
      const classModifier = gameClass ? (gameClass.growthModifiers?.[stat] ?? 0) : 0;
      const mountBonus = mount ? (mount.growthBonuses?.[stat] ?? 0) : 0;
      if (growth == null || expected == null) {
        expected = null;
      } else {
        expected += Math.max(0, growth + classModifier + mountBonus) / 100;
      }
    }
    return {
      stat,
      actual,
      expected,
      diff: expected == null ? null : actual - expected,
    };
  });
  const knownDiffs = stats
    .map((statLuck) => statLuck.diff)
    .filter((diff): diff is number => diff != null);
  const total =
    levelUps.length && knownDiffs.length ? knownDiffs.reduce((sum, diff) => sum + diff, 0) : null;
  // Scale by sqrt(levels) so the verdict thresholds work for short and long logs alike.
  const score = total == null ? null : total / Math.max(1, Math.sqrt(levelUps.length));
  let verdict: LuckVerdict;
  if (score == null) verdict = 'unknown';
  else if (score >= 1.2) verdict = 'blessed';
  else if (score >= 0.4) verdict = 'above average';
  else if (score > -0.4) verdict = 'about average';
  else if (score > -1.2) verdict = 'below average';
  else verdict = 'screwed';
  return {
    levels: levelUps.length,
    stats,
    total,
    verdict,
  };
}
