/**
 * Recruitment across the four Flame Lords' routes: who each route can recruit and how,
 * planning which route each character joins (the roster builder), and the recruits and
 * class exams that open up as renown rises.
 *
 * A "plan" maps a Flame Lord (route) id to the ids of characters the player intends to
 * recruit there.
 */
import type { Character, GameData } from '../data/types';
import { isClassAvailableOnRoute } from './classFit';
import { EXAM_RENOWN_BY_TIER } from './exams';

/** Flame Lord ids; each lord's id is also the id of their route. */
export const FLAME_LORD_IDS = ['cai', 'dietrich', 'theodora', 'leda'];

/** Route id -> character ids planned for that route. */
export type RecruitmentPlan = Record<string, string[]>;

/** Maximum roster size on a lord's route (Theodora's route fits one more). */
export const getRouteCapacity = (lordId: string) => (lordId === 'theodora' ? 14 : 13);

/** Routes on which characters who join in Part II can be recruited. */
const PART2_RECRUITING_LORDS = new Set(['dietrich', 'leda']);

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Characters the roster builder places on routes: recruitable by a Flame Lord, or joining in Part II. */
export function getPlannableCharacters(data: GameData): Character[] {
  return data.characters.filter(
    (character) =>
      !character.isGuest &&
      (FLAME_LORD_IDS.some((lordId) => character.recruitment?.[lordId]) ||
        character.laterRecruitment?.part === 2),
  );
}

/** Characters no Flame Lord recruits who join later by other means (not in Part II). */
export function getLateJoiningCharacters(data: GameData): Character[] {
  return data.characters.filter(
    (character) =>
      !character.isGuest &&
      !FLAME_LORD_IDS.some((lordId) => character.recruitment?.[lordId]) &&
      character.laterRecruitment &&
      character.laterRecruitment.part !== 2,
  );
}

/** Ids of the Flame Lords whose route can recruit `character`. */
export function getRecruitingLords(character: Character): string[] {
  return FLAME_LORD_IDS.filter(
    (lordId) =>
      !!character.recruitment?.[lordId] ||
      (character.laterRecruitment?.part === 2 && PART2_RECRUITING_LORDS.has(lordId)),
  );
}

/** Whether `character` can be recruited on `lordId`'s route. */
export function canRecruitOnRoute(character: Character, lordId: string): boolean {
  return getRecruitingLords(character).includes(lordId);
}

/** How a character is recruited on one route. */
export interface RecruitmentRequirement {
  auto: boolean;
  supportLevel: number | null;
  renown: number | null;
  note: string | null;
  /** Joins in Part II rather than through a route condition. */
  part2: boolean;
  /** The recruitment can be permanently missed. */
  missable: boolean;
}

function buildRequirement(
  character: Character,
  lordId: string,
  data: GameData,
): RecruitmentRequirement {
  const missable =
    data.quests.some(
      (quest) =>
        quest.missable &&
        quest.routes.includes(lordId) &&
        quest.unlocksCharacters.includes(character.id),
    ) ||
    data.missables.some(
      (entry) =>
        (entry.route === lordId || entry.route === 'all') &&
        entry.kind === 'recruit' &&
        entry.characters.includes(character.id),
    );
  const condition = character.recruitment?.[lordId];
  if (condition) {
    return {
      auto: !!condition.auto,
      supportLevel: condition.supportLevel ?? null,
      renown: condition.renown ?? null,
      note: condition.note ?? null,
      part2: false,
      missable,
    };
  }
  return {
    auto: false,
    supportLevel: null,
    renown: null,
    note: character.laterRecruitment?.text ?? null,
    part2: true,
    missable: true,
  };
}

/** How `character` is recruited on `lordId`'s route, or `null` if that route can't recruit them. */
export function getRecruitmentRequirement(
  character: Character,
  lordId: string,
  data: GameData,
): RecruitmentRequirement | null {
  if (!canRecruitOnRoute(character, lordId)) return null;
  return buildRequirement(character, lordId, data);
}

/** One-line description of a recruitment requirement; `lordName` is who to raise support with. */
export function describeRecruitmentRequirement(
  requirement: RecruitmentRequirement,
  lordName: string,
): string {
  if (requirement.part2) return requirement.note ?? 'Joins in Part II';
  if (requirement.auto) return 'Joins automatically';
  const conditions = [
    requirement.supportLevel != null && `Support ${requirement.supportLevel} with ${lordName}`,
    requirement.renown != null && `Renown ${requirement.renown}`,
    requirement.note,
  ].filter(Boolean);
  return conditions.length ? conditions.join(' \xB7 ') : 'Requirements not published';
}

/**
 * Plans `character` on `lordId`'s route, taking them off `fromLordId`'s route if given.
 * Returns the unchanged plan and an error message when the route can't recruit them.
 */
export function assignToRoute(
  plan: RecruitmentPlan,
  character: Character,
  lordId: string,
  fromLordId?: string | null,
): { plan: RecruitmentPlan; error: string | null } {
  if (!canRecruitOnRoute(character, lordId)) {
    return {
      plan,
      error: `${character.name} can't be recruited on ${capitalize(lordId)}'s Path.`,
    };
  }
  const next = { ...plan };
  if (fromLordId && fromLordId !== lordId) {
    next[fromLordId] = (next[fromLordId] ?? []).filter((id) => id !== character.id);
  }
  const current = next[lordId] ?? [];
  if (!current.includes(character.id)) next[lordId] = [...current, character.id];
  return { plan: next, error: null };
}

/** Removes `characterId` from `lordId`'s route in the plan. */
export function removeFromRoute(
  plan: RecruitmentPlan,
  characterId: string,
  lordId: string,
): RecruitmentPlan {
  return { ...plan, [lordId]: (plan[lordId] ?? []).filter((id) => id !== characterId) };
}

/** Why a character is on a route regardless of the plan. */
export type FixedMemberReason = 'lord' | 'auto' | 'only';

/**
 * Characters always on `lordId`'s route: the lord, anyone who joins automatically, and anyone
 * this is the only route for (and who has no later way to join).
 */
export function getFixedRouteMembers(
  characters: Character[],
  lordId: string,
): { id: string; why: FixedMemberReason }[] {
  const members: { id: string; why: FixedMemberReason }[] = [];
  const lord = characters.find((character) => character.id === lordId && character.isFlameLord);
  if (lord) members.push({ id: lord.id, why: 'lord' });
  for (const character of characters) {
    if (character.isFlameLord) continue;
    if (character.recruitment?.[lordId]?.auto) {
      members.push({ id: character.id, why: 'auto' });
    } else if (
      !character.laterRecruitment &&
      getRecruitingLords(character).length === 1 &&
      getRecruitingLords(character)[0] === lordId
    ) {
      members.push({ id: character.id, why: 'only' });
    }
  }
  return members;
}

/** Whether `characterId` is always on `lordId`'s route (see `getFixedRouteMembers`). */
export function isFixedRouteMember(
  characters: Character[],
  characterId: string,
  lordId: string,
): boolean {
  return getFixedRouteMembers(characters, lordId).some((member) => member.id === characterId);
}

/** Ids on `lordId`'s route: fixed members first, then the planned ones. */
export function getRouteMembers(
  plan: RecruitmentPlan,
  lordId: string,
  characters: Character[],
): string[] {
  const fixed = getFixedRouteMembers(characters, lordId).map((member) => member.id);
  return [...fixed, ...(plan[lordId] ?? []).filter((id) => !fixed.includes(id))];
}

/** How many of `characters` are on some route, and which aren't. */
export function getPlacementSummary(
  plan: RecruitmentPlan,
  characters: Character[],
): { placed: number; total: number; unplaced: Character[] } {
  const placedIds = new Set<string>();
  for (const lordId of FLAME_LORD_IDS) {
    for (const id of getRouteMembers(plan, lordId, characters)) placedIds.add(id);
  }
  const unplaced = characters.filter((character) => !placedIds.has(character.id));
  return { placed: characters.length - unplaced.length, total: characters.length, unplaced };
}

/**
 * Places every unplaced character on a route with room. Characters with the fewest route
 * options go first; each goes to the route with the most free slots, preferring automatic
 * joins, then lower renown requirements. Returns the new plan and who didn't fit anywhere.
 */
export function autoAssignRoutes(
  plan: RecruitmentPlan,
  characters: Character[],
  data: GameData,
): { plan: RecruitmentPlan; leftover: Character[] } {
  let next = { ...plan };
  const leftover: Character[] = [];
  const unplaced = getPlacementSummary(plan, characters).unplaced.sort(
    (a, b) =>
      getRecruitingLords(a).length - getRecruitingLords(b).length || a.name.localeCompare(b.name),
  );
  for (const character of unplaced) {
    const options = getRecruitingLords(character)
      .map((lordId) => ({
        lordId,
        room: getRouteCapacity(lordId) - getRouteMembers(next, lordId, characters).length,
        requirement: buildRequirement(character, lordId, data),
      }))
      .filter((option) => option.room > 0)
      .sort(
        (a, b) =>
          b.room - a.room ||
          Number(b.requirement.auto) - Number(a.requirement.auto) ||
          (a.requirement.renown ?? 99) - (b.requirement.renown ?? 99),
      );
    if (!options.length) {
      leftover.push(character);
      continue;
    }
    next = assignToRoute(next, character, options[0].lordId).plan;
  }
  return { plan: next, leftover };
}

/** A character who becomes recruitable at a renown level. */
export interface RenownRecruit {
  characterId: string;
  supportLevel: number | null;
  note: string | null;
}

/** What opens up at one renown level on a route. */
export interface RenownMilestone {
  level: number;
  /** Class tiers whose exams open at this level. */
  exams: string[];
  recruits: RenownRecruit[];
  /** Classes (available on this route) whose own exam renown differs from their tier's. */
  classes: string[];
}

/** Exams, recruits and classes that open at each renown level above `currentRenown`, up to `maxRenown`. */
export function getRenownMilestones(
  data: GameData,
  lordId: string,
  currentRenown: number,
  maxRenown = 12,
): RenownMilestone[] {
  const milestones: RenownMilestone[] = [];
  for (let level = currentRenown + 1; level <= maxRenown; level++) {
    const exams = Object.entries(EXAM_RENOWN_BY_TIER)
      .filter(([, renown]) => renown === level)
      .map(([tier]) => tier);
    const recruits = data.characters.flatMap((character) => {
      const condition = character.recruitment?.[lordId];
      return condition?.renown === level
        ? [
            {
              characterId: character.id,
              supportLevel: condition.supportLevel ?? null,
              note: condition.note ?? null,
            },
          ]
        : [];
    });
    const classes = data.classes
      .filter(
        (gameClass) =>
          gameClass.exam?.renown === level &&
          EXAM_RENOWN_BY_TIER[gameClass.tier] !== level &&
          isClassAvailableOnRoute(gameClass, lordId),
      )
      .map((gameClass) => gameClass.id);
    if (exams.length || recruits.length || classes.length) {
      milestones.push({ level, exams, recruits, classes });
    }
  }
  return milestones;
}

/** A character recruitable on a route, with the player's progress towards it. */
export interface RouteRecruit {
  characterId: string;
  auto: boolean;
  supportLevel: number | null;
  renown: number | null;
  note: string | null;
  /** Whether the player's renown meets the requirement; `null` if either is unknown. */
  renownOk: boolean | null;
  recruited: boolean;
  /** Unlocked by a missable quest on this route. */
  missable: boolean;
}

/** Everyone `lordId`'s route can recruit: automatic joins first, then by renown needed. */
export function getRouteRecruits(
  data: GameData,
  lordId: string,
  renown: number | null | undefined,
  recruitedIds: string[],
): RouteRecruit[] {
  const missableIds = new Set(
    data.quests
      .filter((quest) => quest.missable && quest.routes.includes(lordId))
      .flatMap((quest) => quest.unlocksCharacters),
  );
  return data.characters
    .flatMap((character) => {
      const condition = character.recruitment?.[lordId];
      if (character.isGuest || !condition) return [];
      return [
        {
          characterId: character.id,
          auto: !!condition.auto,
          supportLevel: condition.supportLevel ?? null,
          renown: condition.renown ?? null,
          note: condition.note ?? null,
          renownOk: condition.auto
            ? true
            : condition.renown == null || renown == null
              ? null
              : renown >= condition.renown,
          recruited: recruitedIds.includes(character.id),
          missable: missableIds.has(character.id),
        },
      ];
    })
    .sort((a, b) => Number(b.auto) - Number(a.auto) || (a.renown ?? 99) - (b.renown ?? 99));
}
