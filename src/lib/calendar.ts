/**
 * In-game calendar helpers: parsing "M/D" dates, a route's chapter deadlines with their
 * status, missables per route and part, and the checklist to work through before Part I ends.
 */
import type { Deadline, GameData, Missable } from '../data/types';

/** Days in each month of the in-game year (no leap years). */
const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** The player's position in the story. */
export interface StoryProgress {
  part: number;
  chapter: number;
}

/** Parses an in-game "M/D" date into its day of the year (1-365); null if missing or invalid. */
export function parseGameDate(text: string | null | undefined): number | null {
  if (!text) return null;
  const match = /^(\d{1,2})\/(\d{1,2})$/.exec(text.trim());
  if (!match) return null;
  const month = Number(match[1]);
  const day = Number(match[2]);
  if (month < 1 || month > 12 || day < 1 || day > DAYS_IN_MONTH[month - 1]) return null;
  return DAYS_IN_MONTH.slice(0, month - 1).reduce((sum, days) => sum + days, 0) + day;
}

/** Where a deadline stands relative to the player. */
export type DeadlineStatus = 'past' | 'current' | 'upcoming' | 'unknown';

/** A chapter deadline with its status and the Part I missables of that chapter. */
export interface ChapterDeadline {
  deadline: Deadline;
  /** Days from the current date to the deadline; null if either date is unknown. */
  daysLeft: number | null;
  status: DeadlineStatus;
  missables: Missable[];
}

/**
 * The deadlines of `routeId` by chapter. Status comes from `currentChapter` when given;
 * otherwise from `currentDate`, where the first deadline not yet passed is "current".
 */
export function getChapterDeadlines(
  data: GameData,
  routeId: string,
  currentDate: string | null | undefined,
  currentChapter?: number | null,
): ChapterDeadline[] {
  const today = parseGameDate(currentDate);
  const deadlines = data.deadlines
    .filter((deadline) => deadline.route === routeId)
    .sort((a, b) => a.chapter - b.chapter);
  let foundCurrent = false;
  return deadlines.map((deadline) => {
    const deadlineDay = parseGameDate(deadline.date);
    const daysLeft = today != null && deadlineDay != null ? deadlineDay - today : null;
    let status: DeadlineStatus = 'unknown';
    if (currentChapter != null) {
      if (deadline.chapter < currentChapter) status = 'past';
      else if (deadline.chapter === currentChapter) status = 'current';
      else status = 'upcoming';
    } else if (daysLeft != null) {
      if (daysLeft < 0) {
        status = 'past';
      } else if (foundCurrent) {
        status = 'upcoming';
      } else {
        status = 'current';
        foundCurrent = true;
      }
    }
    const missables = data.missables.filter(
      (missable) =>
        (missable.route === routeId || missable.route === 'all') &&
        missable.part === 1 &&
        missable.chapter === deadline.chapter,
    );
    return { deadline, daysLeft, status, missables };
  });
}

/** Missables for `routeId` (plus route "all"), optionally for one part, ordered by part then chapter. */
export function getRouteMissables(
  data: GameData,
  routeId: string,
  part?: number | null,
): Missable[] {
  return data.missables
    .filter(
      (missable) =>
        (missable.route === routeId || missable.route === 'all') &&
        (part == null || missable.part === part),
    )
    .sort((a, b) => a.part - b.part || (a.chapter ?? 99) - (b.chapter ?? 99));
}

/** One item of the pre-Part II checklist. */
export interface ChecklistItem {
  id: string;
  text: string;
  why: string;
  /** App route with more detail. */
  link?: string;
}

/** Things to do before Part I ends on `routeId`. */
export function getPreDeadlineChecklist(data: GameData, routeId: string): ChecklistItem[] {
  const route = data.routes.find((candidate) => candidate.id === routeId);
  const items: ChecklistItem[] = [
    {
      id: 'equip',
      text: "Hand weapons, spells and healing items to every unit you'll deploy, benched ones too",
      why: "The convoy doesn't carry into Part II, and there's no free time between Part II battles.",
      link: '/roster',
    },
    {
      id: 'certify',
      text: 'Certify the classes you want now',
      why: 'Part II gives only 5 seals per tier.',
      link: '/roster',
    },
    {
      id: 'arts',
      text: 'Upgrade combat arts and use your tonics and stat boosters',
      why: 'Items left in the convoy are lost.',
    },
    {
      id: 'loadouts',
      text: 'Set ability loadouts for the Part II team',
      why: 'Mounted and infantry-only abilities switch off in the wrong class.',
      link: '/team',
    },
  ];
  if (routeId === 'dietrich' || routeId === 'leda') {
    items.push({
      id: 'creek',
      text: `Finish "My Late Sister's Accessory"`,
      why: 'Creek joins in Part II Chapter 2 only if you did; Nathan needs Creek.',
      link: '/missables',
    });
  }
  items.push({
    id: 'bertrand',
    text: "Clear Bertrand's paralogue",
    why: 'He becomes a full unit in Part III.',
    link: '/missables',
  });
  items.push({
    id: 'enemy-paralogues',
    text: 'Decide on the enemy paralogues (Cai, Leda, Talimun, Dietrich)',
    why: "Clearing one means that character doesn't fight you in Part II; a generic enemy takes their place.",
    link: '/missables',
  });
  if (route?.paralogues?.length) {
    items.push({
      id: 'paralogues',
      text: `Paralogues on this route: ${route.paralogues.join(', ')}`,
      why: 'Each has a date window; missed ones are gone until you replay the chapter.',
      link: '/calendar',
    });
  }
  return items;
}

/** Whether the player is in the last two chapters of Part I (`finalChapter` is Part I's last chapter). */
export function isNearEndOfPartOne(
  progress: StoryProgress | null | undefined,
  finalChapter = 12,
): boolean {
  return !!progress && progress.part === 1 && progress.chapter >= finalChapter - 1;
}
