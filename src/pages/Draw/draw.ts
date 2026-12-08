/**
 * Random team draws ("Fortune's Draw"): picks units and classes that satisfy the chosen rules,
 * weighted toward good class fits. Draws are seeded, so a draw code reproduces the same team.
 */
import type { Character, GameClass, GameData } from '../../data/types';
import {
  getClassRestriction,
  isClassAvailableOnRoute,
  isMountedClass,
  scoreClassFit,
  type ClassFitContext,
} from '../../lib/classFit';
import { capitalize } from '../../lib/format';
import { learnsAnyWhiteMagic } from '../../lib/learnsets';
import type { DrawCard, DrawOptions, DrawResult, DrawRule, Profile } from '../../lib/userState';

/** Everything a draw reads besides its options. */
export interface DrawContext {
  data: GameData;
  /** Character id -> consensus score (only `final` is read). */
  characterConsensus: Map<string, { final: number | null }>;
  fitContext: ClassFitContext;
}

/** The options a draw code carries. Codes only list finished routes when they matter. */
export type ParsedDrawCode = Pick<
  DrawOptions,
  'target' | 'route' | 'teamSize' | 'chaos' | 'unlockedOnly' | 'part2RecruitsMet' | 'rules' | 'seed'
> & { finishedRoutes?: string[] };

/** A unit that can be drawn, with the classes it may take and their fit scores. */
interface Candidate {
  character: Character;
  classes: GameClass[];
  fits: number[];
  best: number;
}

/** 32-bit FNV-1a hash of a string. */
function hashString(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
}

/** Returns a deterministic random number generator (mulberry32) seeded from a string. */
export function createSeededRandom(seed: string): () => number {
  let state = hashString(seed);
  return () => {
    state = (state + 1831565813) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fresh six-character draw seed. */
export const randomSeed = (): string => Math.random().toString(36).slice(2, 8);

/** Picks an index with probability proportional to its weight (uniform if all weights are 0). */
function pickWeightedIndex<T>(items: T[], weights: number[], random: () => number): number {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (total <= 0) return Math.floor(random() * items.length);
  let remaining = random() * total;
  for (let i = 0; i < items.length; i++) {
    remaining -= weights[i];
    if (remaining <= 0) return i;
  }
  return items.length - 1;
}

const CLASS_TIER_ORDER = ['base', 'beginner', 'specialty', 'advanced', 'master', 'divine'];

const isMagicClass = (gameClass: GameClass) =>
  'blackMagic' in gameClass.weaponSkills || 'whiteMagic' in gameClass.weaponSkills;
const isArmoredClass = (gameClass: GameClass) =>
  gameClass.unitTypes.includes('armored') || 'heavyArmor' in gameClass.otherSkills;
const isFlyingClass = (gameClass: GameClass) => gameClass.unitTypes.includes('flying');

/** Why the rules exclude a unit outright, or `null` if they don't. */
function getExclusionReason(
  character: Character,
  rules: DrawRule[],
  checks: { healers: Set<string>; isUnderdog: (characterId: string) => boolean },
): string | null {
  for (const rule of rules) {
    if (rule.kind === 'gender' && character.gender && character.gender !== rule.value) {
      return `not ${rule.value}`;
    }
    if (rule.kind === 'mountedOnly' && character.canRide === false) return "can't ride";
    if (rule.kind === 'noHealers' && checks.healers.has(character.id)) return 'learns healing';
    if (rule.kind === 'underdogs' && !checks.isUnderdog(character.id)) return 'not an underdog';
  }
  return null;
}

/** Whether a class satisfies every class-level rule. */
function classMatchesRules(gameClass: GameClass, rules: DrawRule[]): boolean {
  for (const rule of rules) {
    if (
      (rule.kind === 'infantryOnly' && isMountedClass(gameClass)) ||
      (rule.kind === 'mountedOnly' && !isMountedClass(gameClass)) ||
      (rule.kind === 'fliersOnly' && !isFlyingClass(gameClass)) ||
      (rule.kind === 'armoredOnly' && !isArmoredClass(gameClass)) ||
      (rule.kind === 'weapon' && !((rule.value as string) in gameClass.weaponSkills)) ||
      (rule.kind === 'noMagic' && isMagicClass(gameClass)) ||
      (rule.kind === 'magicOnly' && !isMagicClass(gameClass)) ||
      (rule.kind === 'tierCap' &&
        CLASS_TIER_ORDER.indexOf(gameClass.tier) > CLASS_TIER_ORDER.indexOf(rule.value as string))
    ) {
      return false;
    }
  }
  return true;
}

/** Rules that leave so few classes that the "at most two of a class" limit is dropped. */
const rulesNarrowClasses = (rules: DrawRule[]) =>
  rules.some((rule) => ['fliersOnly', 'armoredOnly', 'weapon', 'magicOnly'].includes(rule.kind));

/** The Flame Lord (Part II only) and the other units available for the draw. */
function getDrawPool(
  data: GameData,
  target: DrawOptions['target'],
  route: string | null,
  finishedRoutes: string[],
  part2RecruitsMet: boolean,
): { lord: Character | null; units: Character[] } {
  const flameLords = data.characters.filter((character) => character.isFlameLord);
  if (target === 'part2') {
    const lord = flameLords.find((character) => character.id === route) ?? null;
    const units = data.characters.filter((character) =>
      character.isGuest || character.isFlameLord
        ? false
        : !!(
            (route && character.recruitment?.[route]) ||
            (part2RecruitsMet &&
              (route === 'dietrich' || route === 'leda') &&
              character.laterRecruitment?.part === 2)
          ),
    );
    return { lord, units };
  }
  return {
    lord: null,
    units: data.characters.filter((character) =>
      character.isGuest
        ? false
        : character.isFlameLord
          ? finishedRoutes.includes(character.id)
          : !!(
              finishedRoutes.some((finished) => character.recruitment?.[finished]) ||
              character.laterRecruitment?.part === 3 ||
              character.isProtagonist ||
              (character.laterRecruitment?.part === 2 &&
                part2RecruitsMet &&
                finishedRoutes.some((finished) => finished === 'dietrich' || finished === 'leda'))
            ),
    ),
  };
}

/** Classes `character` can be drawn into: reachable at the target part, on the route, unlocked. */
function getEligibleClasses(
  character: Character,
  classes: GameClass[],
  options: DrawOptions,
  route: string | null,
): GameClass[] {
  const highestTier = options.target === 'part2' ? 'advanced' : 'divine';
  return classes.filter(
    (gameClass) =>
      !(
        gameClass.enemyOnly ||
        gameClass.tier === 'base' ||
        CLASS_TIER_ORDER.indexOf(gameClass.tier) > CLASS_TIER_ORDER.indexOf(highestTier) ||
        getClassRestriction(character, gameClass) ||
        (options.target === 'part2' && route && !isClassAvailableOnRoute(gameClass, route)) ||
        (options.target === 'part3' &&
          gameClass.unlock.routes.length &&
          !gameClass.unlock.routes.some((unlockRoute) =>
            options.finishedRoutes.includes(unlockRoute),
          )) ||
        (options.unlockedOnly &&
          ['advanced', 'master', 'divine'].includes(gameClass.tier) &&
          !options.unlockedClasses.includes(gameClass.id))
      ),
  );
}

/** `kind` or `kind:value`, as written in draw codes. */
const encodeRule = (rule: DrawRule) => rule.kind + ('value' in rule ? `:${rule.value}` : '');

/**
 * Encodes draw options as a shareable code:
 * `<route or p3>[+finished routes].<team size>.<chaos x10>.<flags>.<rules or ->.<seed>`.
 */
export function encodeDrawCode(options: DrawOptions, route: string | null): string {
  const rules = options.rules.map(encodeRule).join(',');
  const includeFinished =
    options.target === 'part3' || options.rules.some((rule) => rule.kind === 'randomLord');
  const routePart = [
    options.target === 'part2' ? (route ?? '?') : 'p3',
    ...(includeFinished ? [...options.finishedRoutes].sort() : []),
  ].join('+');
  const flags = (options.unlockedOnly ? 'u' : 'a') + (options.part2RecruitsMet ? 'p' : '');
  return [
    routePart,
    options.teamSize,
    Math.round(options.chaos * 10),
    flags,
    rules || '-',
    options.seed,
  ].join('.');
}

/** Parses a draw code (see `encodeDrawCode`), or returns `null` if it isn't one. */
export function parseDrawCode(code: string): ParsedDrawCode | null {
  const parts = code.trim().split('.');
  if (parts.length < 6) return null;
  const [routePart, teamSize, chaos, flags, rulesPart, ...seedParts] = parts;
  const rules: DrawRule[] =
    rulesPart === '-'
      ? []
      : rulesPart.split(',').map((encoded) => {
          const [kind, value] = encoded.split(':');
          return value ? { kind, value } : { kind };
        });
  const [routeOrPart3, ...finishedRoutes] = routePart.split('+');
  const isPart3 = routeOrPart3 === 'p3';
  const parsed: ParsedDrawCode = {
    target: isPart3 ? 'part3' : 'part2',
    route: isPart3 ? null : routeOrPart3,
    teamSize: Number(teamSize),
    chaos: Number(chaos) / 10,
    unlockedOnly: flags.includes('u'),
    part2RecruitsMet: flags.includes('p'),
    rules,
    seed: seedParts.join('.'),
  };
  if (finishedRoutes.length) parsed.finishedRoutes = finishedRoutes;
  return !Number.isFinite(parsed.teamSize) || !Number.isFinite(parsed.chaos) || !parsed.seed
    ? null
    : parsed;
}

/**
 * Draws a team for `options`. Locked slots are kept, the Flame Lord (Part II) is placed first
 * unless benched, and the rest is filled by weighted picks: units by their best fit, classes by
 * fit, both flattened as Chaos rises. The same options and seed always give the same team.
 */
export function drawTeam(options: DrawOptions, context: DrawContext): DrawResult {
  const random = createSeededRandom(options.seed);
  const warnings: string[] = [];
  const { data } = context;
  let route = options.route;
  if (options.target === 'part2' && options.rules.some((rule) => rule.kind === 'randomLord')) {
    if (options.finishedRoutes.length) {
      route = options.finishedRoutes[Math.floor(random() * options.finishedRoutes.length)];
    } else {
      warnings.push('Random lord needs at least one finished route.');
    }
  }
  if (options.target === 'part2' && !route) {
    return {
      route,
      cards: [],
      warnings: ['Pick a finished route first.'],
      poolSize: 0,
      code: '',
    };
  }

  const healingSpells = new Set(
    data.spells.filter((spell) => spell.category === 'heal').map((spell) => spell.id),
  );
  const healers = new Set(
    data.characters
      .filter((character) => learnsAnyWhiteMagic(character, healingSpells))
      .map((character) => character.id),
  );
  // Underdogs: units at or below the bottom-third consensus score (unrated units count too).
  const underdogCutoff = (() => {
    const scores = [...context.characterConsensus.values()]
      .map((entry) => entry.final)
      .filter((score) => score != null)
      .sort((a, b) => a - b);
    return scores.length ? scores[Math.floor(scores.length / 3)] : 3;
  })();
  const isUnderdog = (characterId: string) => {
    const score = context.characterConsensus.get(characterId)?.final;
    return score == null || score <= underdogCutoff;
  };
  const { lord, units } = getDrawPool(
    data,
    options.target,
    route,
    options.finishedRoutes,
    options.part2RecruitsMet,
  );
  const lordBenched = options.rules.some((rule) => rule.kind === 'lordBenched');
  // Chaos 0 raises fit to the 4th power; chaos 1 makes every weight 1.
  const fitWeight = (fit: number | null | undefined) =>
    Math.pow(Math.max(0.1, fit ?? 2.5), 4 * (1 - options.chaos));
  const toCandidate = (character: Character): Candidate | null => {
    const classes = getEligibleClasses(character, data.classes, options, route).filter(
      (gameClass) => classMatchesRules(gameClass, options.rules),
    );
    if (!classes.length) return null;
    const fits = classes.map(
      (gameClass) => scoreClassFit(character, gameClass, context.fitContext).score ?? 2.5,
    );
    return { character, classes, fits, best: Math.max(...fits) };
  };

  const candidates: Candidate[] = [];
  const excludedNames: string[] = [];
  for (const character of units) {
    if (lord && character.id === lord.id) continue;
    if (getExclusionReason(character, options.rules, { healers, isUnderdog })) {
      excludedNames.push(character.name);
      continue;
    }
    const candidate = toCandidate(character);
    if (candidate) candidates.push(candidate);
  }

  const cards: DrawCard[] = [];
  const drawnIds = new Set<string>();
  const classCounts = new Map<string, number>();
  const addCard = (
    slot: number,
    candidate: Candidate,
    gameClass: GameClass,
    locked: boolean,
    isLord: boolean,
  ) => {
    const fit = scoreClassFit(candidate.character, gameClass, context.fitContext);
    drawnIds.add(candidate.character.id);
    classCounts.set(gameClass.id, (classCounts.get(gameClass.id) ?? 0) + 1);
    const detail = fit.parts.growth.detail[0] ?? fit.parts.consensus.detail[0] ?? '';
    cards.push({
      slot,
      characterId: candidate.character.id,
      classId: gameClass.id,
      fit: fit.score,
      reason: fit.votes.length
        ? `Guides recommend it (${fit.votes.map((vote) => vote.source).join(', ')}). ${detail}`
        : detail,
      examPath: describeExamPath(gameClass),
      locked,
      isLord,
    });
  };
  const pickClass = (candidate: Candidate): GameClass | null => {
    const takenSingleHolder = (gameClass: GameClass) =>
      gameClass.restrictions.singleHolder && (classCounts.get(gameClass.id) ?? 0) > 0;
    const overused = (gameClass: GameClass) =>
      !rulesNarrowClasses(options.rules) && (classCounts.get(gameClass.id) ?? 0) >= 2;
    const allowed = candidate.classes
      .map((gameClass, index) => (takenSingleHolder(gameClass) || overused(gameClass) ? -1 : index))
      .filter((index) => index >= 0);
    if (!allowed.length) return null;
    const chosen =
      allowed[
        pickWeightedIndex(
          allowed,
          allowed.map((index) => fitWeight(candidate.fits[index])),
          random,
        )
      ];
    return candidate.classes[chosen];
  };

  for (const [slot, lockedSlot] of Object.entries(options.locked)) {
    const character = data.characters.find((record) => record.id === lockedSlot.characterId);
    const gameClass = data.classes.find((record) => record.id === lockedSlot.classId);
    if (character && gameClass) {
      addCard(
        Number(slot),
        { character, classes: [gameClass], fits: [0], best: 0 },
        gameClass,
        true,
        !!lord && character.id === lord.id,
      );
    }
  }

  let freeSlot = 0;
  const nextFreeSlot = () => {
    while (options.locked[freeSlot] || cards.some((card) => card.slot === freeSlot)) freeSlot++;
    return freeSlot;
  };

  if (lord && !lordBenched && !drawnIds.has(lord.id)) {
    const lordCandidate = toCandidate(lord);
    const lordClass = lordCandidate ? pickClass(lordCandidate) : null;
    if (lordCandidate && lordClass) {
      addCard(nextFreeSlot(), lordCandidate, lordClass, false, true);
    } else {
      warnings.push(`${lord.name} has no class that fits these rules.`);
    }
  }
  if (lord && lordBenched) {
    warnings.push(`${lord.name} is benched: deploy them only where the story forces it.`);
  }

  const healingAllowed = !options.rules.some(
    (rule) => rule.kind === 'noHealers' || rule.kind === 'noMagic',
  );
  while (cards.length < options.teamSize) {
    const remaining = candidates.filter((candidate) => !drawnIds.has(candidate.character.id));
    if (!remaining.length) break;
    const hasHealer = cards.some((card) => healers.has(card.characterId));
    const openSlots = options.teamSize - cards.length;
    // Save the last slot for a healer if the team has none yet.
    const pool =
      healingAllowed &&
      !hasHealer &&
      openSlots === 1 &&
      remaining.some((candidate) => healers.has(candidate.character.id))
        ? remaining.filter((candidate) => healers.has(candidate.character.id))
        : remaining;
    const picked =
      pool[
        pickWeightedIndex(
          pool,
          pool.map((candidate) => fitWeight(candidate.best)),
          random,
        )
      ];
    const pickedClass = pickClass(picked);
    if (!pickedClass) {
      drawnIds.add(picked.character.id);
      continue;
    }
    addCard(nextFreeSlot(), picked, pickedClass, false, false);
  }

  if (cards.length < options.teamSize) {
    warnings.push(
      `Only ${cards.length} of ${options.teamSize} slots could be filled with these rules${excludedNames.length ? ` (${excludedNames.length} units excluded)` : ''}. Guests fill the gap in game.`,
    );
  }
  if (healingAllowed && !cards.some((card) => healers.has(card.characterId))) {
    warnings.push('No one on this team learns healing spells.');
  }
  if (options.rules.some((rule) => rule.kind === 'ironman')) {
    warnings.push('Ironman: play Classic and log every death in the Fallen units log.');
  }
  cards.sort((a, b) => Number(b.isLord) - Number(a.isLord) || a.slot - b.slot);
  return {
    route,
    cards,
    warnings,
    poolSize: candidates.length + (lord && !lordBenched ? 1 : 0),
    code: encodeDrawCode(options, route),
  };
}

/** Skill names used in exam requirements. */
const EXAM_SKILL_NAMES: Record<string, string> = {
  swords: 'Swords',
  spears: 'Spears',
  axes: 'Axes',
  bows: 'Bows',
  gauntlets: 'Gauntlets',
  blackMagic: 'Black Magic',
  whiteMagic: 'White Magic',
  riding: 'Riding',
  flying: 'Flying',
  heavyArmor: 'Heavy Armor',
  infantry: 'Infantry',
};

/** One-line summary of how to get into a class: exam skill ranks, renown and license. */
export function describeExamPath(gameClass: GameClass): string {
  if (gameClass.tier === 'divine') {
    return `${gameClass.unlockItem ?? 'Divine item'} from the Temple of the Diadem`;
  }
  const exam = gameClass.exam;
  if (!exam) return 'No exam';
  const formatRequirement = ([skill, rank]: [string, string]) =>
    `${EXAM_SKILL_NAMES[skill] ?? skill} ${rank}`;
  const skillRanks =
    [
      ...Object.entries(exam.skillReqs.allOf).map(formatRequirement),
      ...(Object.keys(exam.skillReqs.anyOf).length
        ? [`one of ${Object.entries(exam.skillReqs.anyOf).map(formatRequirement).join('/')}`]
        : []),
    ].join(', ') || null;
  return [
    skillRanks,
    exam.renown != null ? `Renown ${exam.renown}` : null,
    exam.license ? `${capitalize(exam.license)} License` : null,
  ]
    .filter(Boolean)
    .join(', ');
}

/** Default team size for a Part II route. */
export const getTeamSize = (route: string | null) => (route === 'theodora' ? 14 : 13);

/** Default draw options for a playthrough: its current route, no rules, a fresh seed. */
export function createDrawOptions(profile: Profile): DrawOptions {
  const finishedRoutes = profile.finishedRoutes.length ? profile.finishedRoutes : [profile.route];
  return {
    target: 'part2',
    route: profile.route,
    finishedRoutes,
    teamSize: getTeamSize(profile.route),
    rules: [],
    chaos: 0.3,
    unlockedOnly: false,
    unlockedClasses: [],
    part2RecruitsMet: false,
    locked: {},
    seed: randomSeed(),
  };
}

/** Whether two rule lists contain the same rules, in any order. */
export const sameRules = (a: DrawRule[], b: DrawRule[]) =>
  a.map(encodeRule).sort().join() === b.map(encodeRule).sort().join();
