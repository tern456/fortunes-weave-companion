/**
 * Class fit: growth-rate math and the scoring that ranks how well each class suits a character.
 *
 * A fit score (0-5, like tier points) blends four parts: the character's growths on the stats
 * the class needs, the community class consensus, the character's skill strengths/weaknesses
 * in the class's skills, and synergy (personal ability, route locks, single-holder classes).
 * Best-class votes from tier sources and spell-list ratings add small bonuses, and a manual
 * override replaces the score entirely.
 */
import type { Character, GameClass, Mount, TierOverride, TierSource } from '../data/types';
import { parseTierLetter as letterToPoints, pointsToTier } from './tiers';

/** Stats that have growth rates, in display order. */
export const GROWTH_STATS = ['hp', 'str', 'mag', 'spd', 'dex', 'def', 'res', 'lck', 'cha'];

/** One stat's growth rate, split into its sources. */
export interface GrowthRow {
  stat: string;
  /** The character's personal growth, `null` if unknown. */
  character: number | null;
  /** The class modifier, `null` when no class is given or the modifier is unknown. */
  cls: number | null;
  /** The mount bonus, `null` when no mount is given or the bonus is unknown. */
  mount: number | null;
  /** Sum of the known parts, `null` if the character's growth is unknown. */
  total: number | null;
  /** True when a class or mount was given but its value for this stat is unknown. */
  partial: boolean;
}

/**
 * Growth rates of `character` per stat, with the class modifier and mount bonus added
 * when a class/mount is given.
 */
export function getGrowthBreakdown(
  character: Character,
  gameClass?: GameClass | null,
  mount?: Mount | null,
): GrowthRow[] {
  return GROWTH_STATS.map((stat) => {
    const personal = character.growths?.[stat] ?? null;
    const classModifier = gameClass ? (gameClass.growthModifiers?.[stat] ?? null) : 0;
    const mountBonus = mount ? (mount.growthBonuses?.[stat] ?? null) : 0;
    const partial =
      (gameClass != null && classModifier == null) || (mount != null && mountBonus == null);
    const total = personal == null ? null : personal + (classModifier ?? 0) + (mountBonus ?? 0);
    return {
      stat,
      character: personal,
      cls: gameClass ? classModifier : null,
      mount: mount ? mountBonus : null,
      total,
      partial,
    };
  });
}

/** Sum of all growth totals, or `null` if any stat's total is unknown. */
export function sumGrowthTotals(rows: GrowthRow[]): number | null {
  return rows.some((row) => row.total == null)
    ? null
    : rows.reduce((sum, row) => sum + (row.total ?? 0), 0);
}

const MOUNTED_UNIT_TYPES = new Set(['cavalry', 'flying']);

/** Whether the class rides a mount (cavalry or flying). */
export function isMountedClass(gameClass: GameClass): boolean {
  return gameClass.unitTypes.some((unitType) => MOUNTED_UNIT_TYPES.has(unitType));
}

/** Why `character` can't take `gameClass` at all (gender, riding, size), or `null` if they can. */
export function getClassRestriction(character: Character, gameClass: GameClass): string | null {
  const { restrictions } = gameClass;
  if (gameClass.enemyOnly) return 'Enemy-only class';
  if (restrictions.gender && character.gender && character.gender !== restrictions.gender) {
    return `${gameClass.name} is ${restrictions.gender === 'female' ? 'women' : 'men'} only`;
  }
  if (character.canRide === false && isMountedClass(gameClass)) {
    return `${character.name} can't ride (${character.personalAbility?.name ?? 'size'})`;
  }
  if (restrictions.size && character.size && character.size !== restrictions.size) {
    return `Size limit: ${restrictions.size}`;
  }
  return null;
}

/** Whether `gameClass` can be unlocked on `route` (classes without route locks are everywhere). */
export function isClassAvailableOnRoute(gameClass: GameClass, route: string): boolean {
  return gameClass.unlock.routes.length === 0 || gameClass.unlock.routes.includes(route);
}

/** Whether `character` is playable on `route` (guests never are; no listed routes means all). */
export function isCharacterOnRoute(character: Character, route: string): boolean {
  if (character.isGuest) return false;
  return character.routes.length === 0 ? true : character.routes.includes(route);
}

/** Class tiers that get a fit ranking (characters can't reclass into base or enemy classes). */
const RANKABLE_TIERS = new Set(['beginner', 'specialty', 'advanced', 'master', 'divine']);

/** Consensus score used for classes no tier source has ranked yet (a B). */
const UNRANKED_CONSENSUS_SCORE = 3;

const PART_WEIGHTS = {
  growth: 0.45,
  consensus: 0.25,
  skill: 0.2,
  synergy: 0.1,
};

/** Which stats matter for each weapon/movement skill, relative to each other. */
export const SKILL_STAT_WEIGHTS: Record<string, Record<string, number>> = {
  swords: { str: 1, spd: 0.75, dex: 0.5 },
  spears: { str: 1, spd: 0.5, dex: 0.5, def: 0.25 },
  axes: { str: 1, hp: 0.5, dex: 0.25 },
  bows: { dex: 1, str: 0.75, spd: 0.5 },
  gauntlets: { str: 1, spd: 0.75, hp: 0.25 },
  blackMagic: { mag: 1, spd: 0.5, dex: 0.25 },
  whiteMagic: { mag: 1, res: 0.75 },
  heavyArmor: { def: 1, hp: 0.5 },
  flying: { spd: 0.5, res: 0.5 },
  riding: { spd: 0.25 },
};

/**
 * Stat -> share (summing to 1) of how much `gameClass` relies on each stat.
 *
 * Uses the class's curated `keyStats` when present. Otherwise derives them from its skills
 * (weighted by skill level squared), boosts stats the class grows strongly (+10% or more),
 * halves stats it grows poorly (-5% or worse), and gives everyone a little HP and Speed.
 */
export function getClassKeyStats(gameClass: GameClass): Record<string, number> {
  const weights: Record<string, number> = {};
  const addWeight = (stat: string, amount: number) => {
    weights[stat] = (weights[stat] ?? 0) + amount;
  };

  if (gameClass.keyStats) {
    Object.entries(gameClass.keyStats).forEach(([stat, amount]) => addWeight(stat, amount));
  } else {
    for (const [skill, level] of Object.entries({
      ...gameClass.weaponSkills,
      ...gameClass.otherSkills,
    })) {
      const statWeights = SKILL_STAT_WEIGHTS[skill];
      if (!statWeights) continue;
      const skillWeight = Math.max(1, level ?? 1) ** 2;
      for (const [stat, weight] of Object.entries(statWeights))
        addWeight(stat, weight * skillWeight);
    }

    const skillTotal = Object.values(weights).reduce((sum, weight) => sum + weight, 0) || 1;
    for (const [stat, modifier] of Object.entries(gameClass.growthModifiers ?? {})) {
      if (modifier == null) continue;
      if (modifier >= 10) addWeight(stat, skillTotal * 0.08);
      else if (modifier <= -5 && weights[stat]) weights[stat] *= 0.5;
    }
    addWeight('hp', skillTotal * 0.05);
    addWeight('spd', skillTotal * 0.05);
  }

  const total = Object.values(weights).reduce((sum, weight) => sum + weight, 0) || 1;
  return Object.fromEntries(
    Object.entries(weights).map(([stat, weight]) => [stat, weight / total]),
  );
}

/** Maps a weighted growth rate to a 0-5 score: 20% or less is 0, 70% or more is 5. */
export const growthToScore = (growth: number) => Math.max(0, Math.min(5, (growth - 20) / 10));

/** A theme a personal ability's text can mention, and whether a class fits it. */
interface AbilityHint {
  pattern: RegExp;
  matches: (gameClass: GameClass) => boolean;
  label: string;
}

const PERSONAL_ABILITY_HINTS: AbilityHint[] = [
  {
    pattern: /\bswords?\b/i,
    matches: (gameClass) => 'swords' in gameClass.weaponSkills,
    label: 'swords',
  },
  {
    pattern: /\b(spears?|lances?)\b/i,
    matches: (gameClass) => 'spears' in gameClass.weaponSkills,
    label: 'spears',
  },
  {
    pattern: /\baxes?\b/i,
    matches: (gameClass) => 'axes' in gameClass.weaponSkills,
    label: 'axes',
  },
  {
    pattern: /\bbows?\b/i,
    matches: (gameClass) => 'bows' in gameClass.weaponSkills,
    label: 'bows',
  },
  {
    pattern: /\b(gauntlets?|fists?|brawl)/i,
    matches: (gameClass) => 'gauntlets' in gameClass.weaponSkills,
    label: 'gauntlets',
  },
  {
    pattern: /\b(heal|healing|restores?)\b/i,
    matches: (gameClass) => 'whiteMagic' in gameClass.weaponSkills,
    label: 'healing',
  },
  {
    pattern: /\b(magic|spells?|tomes?)\b/i,
    matches: (gameClass) =>
      'blackMagic' in gameClass.weaponSkills || 'whiteMagic' in gameClass.weaponSkills,
    label: 'magic',
  },
  {
    pattern: /\b(cavalry|mounted|riding|horse)\b/i,
    matches: (gameClass) => gameClass.unitTypes.includes('cavalry'),
    label: 'cavalry',
  },
  {
    pattern: /\b(fl(y|ying|ier)|pegasus|ornius)\b/i,
    matches: (gameClass) => gameClass.unitTypes.includes('flying'),
    label: 'flying',
  },
  {
    pattern: /\b(armou?r(ed)?)\b/i,
    matches: (gameClass) =>
      gameClass.unitTypes.includes('armored') || 'heavyArmor' in gameClass.otherSkills,
    label: 'armor',
  },
  {
    pattern: /\belephant/i,
    matches: (gameClass) => /elephant/i.test(gameClass.name),
    label: 'elephants',
  },
];

/** How one magic-focused tier source rated a character's spell list. */
export interface MagicRating {
  site: string;
  letter: string;
  points: number;
  weight: number;
}

/** Ratings of `characterId`'s spell list from the enabled (weighted) magic-focused tier sources. */
export function getMagicListRatings(characterId: string, sources: TierSource[]): MagicRating[] {
  const ratings: MagicRating[] = [];
  for (const source of sources) {
    if (source.focus !== 'magic' || source.weight <= 0) continue;
    const entry = source.entries.find((candidate) => candidate.ids.includes(characterId));
    const points = entry ? letterToPoints(entry.letter) : null;
    if (entry && points != null) {
      ratings.push({ site: source.site, letter: entry.letter, points, weight: source.weight });
    }
  }
  return ratings;
}

/** The part of a class consensus entry (see `lib/tiers`) that class fit reads. */
export interface ClassConsensusEntry {
  final: number | null;
  finalTier: string | null;
  override?: TierOverride;
}

/** Shared inputs for scoring class fit. */
export interface ClassFitContext {
  /** Class id -> consensus tier. */
  classConsensus: Map<string, ClassConsensusEntry>;
  /** Tier sources whose best-class votes and spell-list ratings count. */
  votes: TierSource[];
  /** `"<characterId>:<classId>"` -> manual fit score. */
  overrides?: Record<string, TierOverride>;
  /** Mount whose growth bonuses are added. */
  mount?: Mount | null;
}

export type FitPartName = keyof typeof PART_WEIGHTS;

/** One weighted part of a fit score, with human-readable reasons. */
export interface FitPart {
  /** 0-5, or `null` when the data needed for this part is missing. */
  score: number | null;
  weight: number;
  detail: string[];
}

/** A tier source that named this class as one of the character's best. */
export interface BestClassVoteMention {
  source: string;
  text: string;
}

/** How well a class suits a character, and why. */
export interface ClassFit {
  characterId: string;
  classId: string;
  /** 0-5 overall score, `null` if there's too little data. */
  score: number | null;
  tier: string | null;
  parts: Record<FitPartName, FitPart>;
  votes: BestClassVoteMention[];
  voteBonus: number;
  /** True when some part couldn't be scored. */
  partial: boolean;
  /** What data was missing for the unscored parts. */
  missing: string[];
  growths: GrowthRow[];
  keyStats: Record<string, number>;
  override: TierOverride | undefined;
  /** Why the character can't take the class at all, if they can't. */
  blocked: string | null;
}

const clampScore = (value: number) => Math.max(0, Math.min(5, value));

/** Weighted growth on the stats the class needs. `null` score if either side's growths are unknown. */
function scoreGrowth(
  character: Character,
  gameClass: GameClass,
  growths: GrowthRow[],
  keyStats: Record<string, number>,
  missing: string[],
): FitPart {
  const detail: string[] = [];
  let score: number | null = null;
  if (character.growths && gameClass.growthModifiers) {
    let weightedGrowth = 0;
    for (const [stat, share] of Object.entries(keyStats)) {
      const row = growths.find((candidate) => candidate.stat === stat);
      if (row?.total != null) weightedGrowth += share * row.total;
    }
    score = growthToScore(weightedGrowth);
    const topStats = Object.entries(keyStats)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(
        ([stat]) =>
          `${stat.toUpperCase()} ${growths.find((row) => row.stat === stat)?.total ?? '–'}%`,
      );
    detail.push(
      `Weighted growth ${weightedGrowth.toFixed(0)}% on what ${gameClass.name} needs (${topStats.join(', ')})`,
    );
  } else {
    missing.push(character.growths ? 'class growth modifiers' : 'character growths');
  }
  return { score, weight: PART_WEIGHTS.growth, detail };
}

/** The class's community consensus (or the user's override); unranked classes count as a B. */
function scoreConsensus(gameClass: GameClass, context: ClassFitContext): FitPart {
  const consensus = context.classConsensus.get(gameClass.id);
  const score = consensus?.final ?? UNRANKED_CONSENSUS_SCORE;
  const detail =
    consensus?.final == null
      ? [`No public ranking yet, counted as ${UNRANKED_CONSENSUS_SCORE.toFixed(1)} (B)`]
      : [
          `${consensus.override ? 'Your override' : 'Class consensus'} ${score.toFixed(2)} (${consensus.finalTier})`,
        ];
  return { score, weight: PART_WEIGHTS.consensus, detail };
}

/**
 * Starts at 2.5 and moves with the character's strengths, budding talents and weaknesses in
 * the skills the class uses (weighted by the class's skill level; exam-only skills count 1).
 */
function scoreSkills(character: Character, gameClass: GameClass, missing: string[]): FitPart {
  const { strengths, weaknesses, budding } = character.skills;
  const detail: string[] = [];
  let score: number | null = null;
  if (strengths || weaknesses || budding) {
    const skillWeights: Record<string, number> = {};
    for (const skill of [
      ...Object.keys(gameClass.exam?.skillReqs.allOf ?? {}),
      ...Object.keys(gameClass.exam?.skillReqs.anyOf ?? {}),
    ]) {
      skillWeights[skill] = 1;
    }
    for (const [skill, level] of Object.entries({
      ...gameClass.weaponSkills,
      ...gameClass.otherSkills,
    })) {
      skillWeights[skill] = Math.max(skillWeights[skill] ?? 0, level ?? 1);
    }

    let total = 2.5;
    for (const skill of strengths ?? []) {
      if (skillWeights[skill]) {
        total += 0.6 * skillWeights[skill];
        detail.push(`Strength in ${skill}`);
      }
    }
    for (const skill of budding ?? []) {
      if (skillWeights[skill]) {
        total += 0.4 * skillWeights[skill];
        detail.push(`Budding talent in ${skill}`);
      }
    }
    for (const skill of weaknesses ?? []) {
      if (skillWeights[skill]) {
        total -= 0.6 * skillWeights[skill];
        detail.push(`Weak in ${skill}`);
      }
    }
    score = clampScore(total);
    if (!detail.length) detail.push("No strengths or weaknesses in this class's skills");
  } else {
    missing.push('skill strengths/weaknesses');
  }
  return { score, weight: PART_WEIGHTS.skill, detail };
}

/**
 * Starts at 2.5: up to +2 when the personal ability favours what the class does, -1.5 when the
 * class can't be unlocked on any of the character's routes, -1 for single-holder classes.
 */
function scoreSynergy(
  character: Character,
  gameClass: GameClass,
  context: ClassFitContext,
): FitPart {
  let score = 2.5;
  const detail: string[] = [];
  const abilityText = character.personalAbility?.effect ?? '';
  const themes = PERSONAL_ABILITY_HINTS.filter(
    (hint) => hint.pattern.test(abilityText) && hint.matches(gameClass),
  ).map((hint) => hint.label);

  if (themes.length) {
    score += Math.min(2, themes.length);
    detail.push(`${character.personalAbility?.name} favours ${themes.join(' and ')}`);
  }
  if (
    character.routes.length &&
    gameClass.unlock.routes.length &&
    !character.routes.some((route) => isClassAvailableOnRoute(gameClass, route))
  ) {
    score -= 1.5;
    detail.push(`${gameClass.name} unlocks only on ${gameClass.unlock.routes.join('/')}'s route`);
  }
  if (gameClass.restrictions.singleHolder) {
    score -= 1;
    detail.push(`Only one unit can hold ${gameClass.name} at a time`);
  }
  if (context.mount) detail.push(`Riding ${context.mount.name}`);
  if (!detail.length) detail.push('Nothing special either way');
  return { score: clampScore(score), weight: PART_WEIGHTS.synergy, detail };
}

/** Scores how well `gameClass` suits `character` (see the module comment for the parts). */
export function scoreClassFit(
  character: Character,
  gameClass: GameClass,
  context: ClassFitContext,
): ClassFit {
  const growths = getGrowthBreakdown(character, gameClass, context.mount);
  const keyStats = getClassKeyStats(gameClass);
  const missing: string[] = [];
  const parts: Record<FitPartName, FitPart> = {
    growth: scoreGrowth(character, gameClass, growths, keyStats, missing),
    consensus: scoreConsensus(gameClass, context),
    skill: scoreSkills(character, gameClass, missing),
    synergy: scoreSynergy(character, gameClass, context),
  };

  const votes: BestClassVoteMention[] = [];
  for (const source of context.votes) {
    for (const vote of source.bestClassVotes) {
      if (vote.character === character.id && vote.classes.includes(gameClass.id)) {
        votes.push({ source: source.site, text: vote.text });
      }
    }
  }
  const voteBonus = Math.min(0.5, 0.25 * votes.length);

  // Magic classes get up to +/-0.3 from how tier sources rate the character's spell list.
  let spellListBonus = 0;
  if ('blackMagic' in gameClass.weaponSkills || 'whiteMagic' in gameClass.weaponSkills) {
    const ratings = getMagicListRatings(character.id, context.votes);
    if (ratings.length) {
      const weightSum = ratings.reduce((sum, rating) => sum + rating.weight, 0);
      const averagePoints =
        ratings.reduce((sum, rating) => sum + rating.weight * rating.points, 0) / weightSum;
      spellListBonus = Math.max(-0.3, Math.min(0.3, (averagePoints - 3) * 0.15));
      const sign = spellListBonus > 0 ? '+' : spellListBonus < 0 ? '−' : '\xB1';
      parts.skill.detail.push(
        `Spell list rated ${ratings.map((rating) => `${rating.letter} by ${rating.site}`).join(', ')} (${sign}${Math.abs(spellListBonus).toFixed(2)})`,
      );
    }
  }

  const scoredParts = (Object.keys(parts) as FitPartName[]).filter(
    (name) => parts[name].score != null,
  );
  const scoredWeight = scoredParts.reduce((sum, name) => sum + parts[name].weight, 0);
  const blocked = getClassRestriction(character, gameClass);

  // Synergy alone isn't enough to rate a class.
  let score: number | null = null;
  if (scoredParts.some((name) => name !== 'synergy') && scoredWeight > 0) {
    score =
      scoredParts.reduce((sum, name) => sum + parts[name].weight * (parts[name].score ?? 0), 0) /
      scoredWeight;
    score = clampScore(score + voteBonus + spellListBonus);
  }

  const override = context.overrides?.[`${character.id}:${gameClass.id}`];
  if (override) score = override.points;

  return {
    characterId: character.id,
    classId: gameClass.id,
    score,
    tier: score == null ? null : pointsToTier(score),
    parts,
    votes,
    voteBonus,
    partial: missing.length > 0,
    missing,
    growths,
    keyStats,
    override,
    blocked,
  };
}

/** Fit of every reclassable class for `character`: allowed classes first, then by score (unscored last). */
export function rankClassesForCharacter(
  character: Character,
  classes: GameClass[],
  context: ClassFitContext,
): ClassFit[] {
  return classes
    .filter((gameClass) => RANKABLE_TIERS.has(gameClass.tier))
    .map((gameClass) => scoreClassFit(character, gameClass, context))
    .sort((a, b) => +!!a.blocked - +!!b.blocked || (b.score ?? -1) - (a.score ?? -1));
}

/** How hard a class exam's skill requirements are, counted in rank steps above the lowest rank. */
export interface ExamDifficulty {
  steps: number;
  label: 'None' | 'Easy' | 'Moderate' | 'Hard';
}

/**
 * Rank steps needed for the exam: every `allOf` requirement plus the cheapest `anyOf` one,
 * labelled None (0), Easy (up to 4), Moderate (up to 9) or Hard.
 */
export function getExamDifficulty(gameClass: GameClass, ranks: string[]): ExamDifficulty {
  if (!gameClass.exam) return { steps: 0, label: 'None' };
  const allOf = Object.values(gameClass.exam.skillReqs.allOf);
  const anyOf = Object.values(gameClass.exam.skillReqs.anyOf);
  const stepsTo = (rank: string) => Math.max(0, ranks.indexOf(rank));
  let steps = allOf.reduce((sum, rank) => sum + stepsTo(rank), 0);
  if (anyOf.length) steps += Math.min(...anyOf.map(stepsTo));
  return {
    steps,
    label: steps === 0 ? 'None' : steps <= 4 ? 'Easy' : steps <= 9 ? 'Moderate' : 'Hard',
  };
}
