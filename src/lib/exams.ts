/**
 * Class exams: what a unit still needs (skill ranks, renown, level, license, unlock) to take
 * a class's certification exam, and what it learns along the way.
 */
import type { Character, ClassTier, GameClass } from '../data/types';
import { isClassAvailableOnRoute, getClassRestriction } from './classFit';
import { getLearnsetSteps, rankIndex, type LearnsetKind } from './learnsets';

/** Renown needed to take an exam for each class tier, when the class doesn't list its own. */
export const EXAM_RENOWN_BY_TIER: Partial<Record<ClassTier, number>> = {
  beginner: 1,
  specialty: 4,
  advanced: 8,
};

/** Recommended level for each class tier's exam, when the class doesn't list its own. */
const EXAM_LEVEL_BY_TIER: Partial<Record<ClassTier, number>> = {
  beginner: 5,
  specialty: 20,
  advanced: 35,
  master: 45,
};

/** The parts of a unit's saved progress that exam checks read. */
export interface ExamUnit {
  level: number | null;
  /** Skill id -> current rank. Missing skills count as rank E. */
  ranks: Record<string, string>;
  certified: string[];
  mastered: string[];
}

/** The parts of the current run that exam checks read. */
export interface ExamContext {
  /** Ordered rank list from `meta.ranks`. */
  ranks: string[];
  renown: number | null;
  route: string | null;
  /** License tier -> how many the player holds. */
  licenses: Record<string, number>;
  unlockedClasses: string[];
  questsDone: string[];
}

/** One skill-rank requirement of an exam and how far the unit is from it. */
export interface SkillRequirementStatus {
  skill: string;
  need: string;
  have: string | null;
  /** Rank steps still missing. */
  short: number;
  /** True for "any one of" requirements. */
  anyOf: boolean;
}

/** Something the unit learns while raising a skill to the exam's required rank. */
export interface LearnedOnTheWay {
  skill: string;
  rank: string | null;
  kind: LearnsetKind;
  id: string;
}

/** Everything about one unit's readiness for one class exam. `ok: null` means unknown. */
export interface ExamCheck {
  classId: string;
  blocked: string | null;
  alreadyCertified: boolean;
  skills: SkillRequirementStatus[];
  /** Total rank steps still needed (all `allOf` plus the cheapest `anyOf`). */
  rankUps: number;
  renown: { need: number | null; have: number | null; ok: boolean | null };
  level: { need: number | null; have: number | null; ok: boolean | null };
  license: { tier: string | null; have: number; ok: boolean | null; item: string | undefined };
  unlock: { needed: boolean; ok: boolean | null; note: string | null; quests: string[] };
  onTheWay: LearnedOnTheWay[];
  mastery: { name: string | null; effect: string | null; owned: boolean } | null;
  ready: boolean;
  /** Short phrases for what's still missing, e.g. "2 skill ranks", "Renown 4". */
  missing: string[];
}

/**
 * The exam level a class lists itself. Reads `exam.level`; the data stores the level as
 * `exam.recommendedLevel`, so in practice the tier default is used.
 */
function listedExamLevel(gameClass: GameClass): number | null | undefined {
  return (gameClass.exam as { level?: number | null } | null)?.level;
}

/** Checks what `unit` (playing `character`) still needs to take the exam for `gameClass`. */
export function checkClassExam(
  character: Character,
  gameClass: GameClass,
  unit: ExamUnit,
  context: ExamContext,
): ExamCheck {
  const { ranks } = context;
  const currentRank = (skill: string) => unit.ranks[skill] ?? 'E';
  const requirement = (skill: string, need: string, anyOf = false): SkillRequirementStatus => ({
    skill,
    need,
    have: unit.ranks[skill] ?? null,
    short: Math.max(0, rankIndex(ranks, need) - rankIndex(ranks, currentRank(skill))),
    anyOf,
  });

  const skillReqs = gameClass.exam?.skillReqs ?? { allOf: {}, anyOf: {} };
  const skills = [
    ...Object.entries(skillReqs.allOf).map(([skill, need]) => requirement(skill, need)),
    ...Object.entries(skillReqs.anyOf).map(([skill, need]) => requirement(skill, need, true)),
  ];
  const anyOfSkills = skills.filter((req) => req.anyOf);
  const cheapestAnyOf = anyOfSkills.length ? Math.min(...anyOfSkills.map((req) => req.short)) : 0;
  const rankUps =
    skills.filter((req) => !req.anyOf).reduce((sum, req) => sum + req.short, 0) + cheapestAnyOf;

  const renownNeeded = gameClass.exam?.renown ?? EXAM_RENOWN_BY_TIER[gameClass.tier] ?? null;
  const levelNeeded = listedExamLevel(gameClass) ?? EXAM_LEVEL_BY_TIER[gameClass.tier] ?? null;
  const licenseTier = gameClass.exam?.license ?? null;
  const licensesHeld = licenseTier ? (context.licenses[licenseTier] ?? 0) : 0;

  const unlockNeeded =
    gameClass.unlock.routes.length > 0 ||
    gameClass.unlock.quests.length > 0 ||
    gameClass.tier === 'master' ||
    gameClass.tier === 'divine';
  let unlocked: boolean | null = true;
  if (unlockNeeded) {
    if (
      context.unlockedClasses.includes(gameClass.id) ||
      (gameClass.unlock.quests.length > 0 &&
        gameClass.unlock.quests.some((quest) => context.questsDone.includes(quest)))
    ) {
      unlocked = true;
    } else if (
      context.route &&
      gameClass.unlock.routes.length &&
      !isClassAvailableOnRoute(gameClass, context.route)
    ) {
      unlocked = false;
    } else {
      unlocked = null;
    }
  }

  const onTheWay: LearnedOnTheWay[] = [];
  for (const req of skills) {
    if (!req.short) continue;
    const fromIndex = rankIndex(ranks, currentRank(req.skill));
    const toIndex = rankIndex(ranks, req.need);
    for (const step of getLearnsetSteps(character, req.skill, ranks)) {
      const stepIndex = rankIndex(ranks, step.rank);
      if (stepIndex > fromIndex && stepIndex <= toIndex) {
        onTheWay.push({ skill: req.skill, rank: step.rank, kind: step.kind, id: step.id });
      }
    }
  }

  const renownOk =
    renownNeeded == null || context.renown == null ? null : context.renown >= renownNeeded;
  const levelOk = levelNeeded == null || unit.level == null ? null : unit.level >= levelNeeded;
  const blocked = getClassRestriction(character, gameClass);

  const missing: string[] = [];
  if (blocked) missing.push(blocked);
  if (rankUps) missing.push(`${rankUps} skill rank${rankUps > 1 ? 's' : ''}`);
  if (renownOk === false) missing.push(`Renown ${renownNeeded}`);
  if (levelOk === false) missing.push(`level ${levelNeeded}`);
  if (licenseTier && !licensesHeld) missing.push(`a ${licenseTier} License`);
  if (gameClass.tier === 'divine') missing.push(`the ${gameClass.unlockItem ?? 'Divine item'}`);
  if (unlocked === false) missing.push('not on this route');
  else if (unlocked === null && unlockNeeded) missing.push('the unlock (quest or Part III)');

  return {
    classId: gameClass.id,
    blocked,
    alreadyCertified: unit.certified.includes(gameClass.id),
    skills,
    rankUps,
    renown: { need: renownNeeded, have: context.renown, ok: renownOk },
    level: { need: levelNeeded, have: unit.level, ok: levelOk },
    license: {
      tier: licenseTier,
      have: licensesHeld,
      ok: licenseTier ? licensesHeld > 0 : null,
      item: gameClass.unlockItem,
    },
    unlock: {
      needed: unlockNeeded,
      ok: unlocked,
      note: gameClass.unlock.note,
      quests: gameClass.unlock.quests,
    },
    onTheWay,
    mastery: gameClass.mastery
      ? {
          name: gameClass.mastery.name,
          effect: gameClass.mastery.effect,
          owned: unit.mastered.includes(gameClass.id),
        }
      : null,
    ready: !blocked && missing.length === 0,
    missing,
  };
}
