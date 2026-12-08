/**
 * Shape of the user's saved state (profiles, settings, per-route playthrough data), its
 * defaults, and the normalisation applied to state loaded from storage or a backup file.
 */
import type { DataEdits } from '../data/collections';
import type { TierOverrides, TierSource } from '../data/types';

/** Ids of the four Part I routes, one per Flame Lord. */
export const ROUTE_IDS: readonly string[] = ['cai', 'dietrich', 'theodora', 'leda'];

/** A point in the story: part and chapter. */
export interface ChapterProgress {
  part: number;
  chapter: number;
}

/** A level-up the player logged for a unit. */
export interface LevelUp {
  level: number;
  classId: string | null;
  /** Stat id -> whether the stat grew. */
  gains: Record<string, boolean>;
}

/** The player's record of one unit on one route. */
export interface RosterUnit {
  level: number | null;
  classId: string | null;
  stats: Record<string, number | null>;
  /** Skill id -> rank letter ('' when cleared). */
  ranks: Record<string, string>;
  certified: string[];
  mastered: string[];
  mountId: string | null;
  /** Class id -> pass chance (%) shown in the exam menu. */
  examChances: Record<string, number>;
  levelUps: LevelUp[];
  plannedClass: string | null;
  equipped: string[];
}

/** A mount kept in the stable. */
export interface StableMount {
  id: string;
  mountId: string;
  nickname: string;
  bond: number;
  riderId: string | null;
}

/** Everything the player tracks for one route of a playthrough. */
export interface RouteState {
  renown: number | null;
  /** Weapon/skill id -> number of licenses held. */
  licenses: Record<string, number>;
  recruited: string[];
  questsDone: string[];
  unlockedClasses: string[];
  roster: Record<string, RosterUnit>;
  /** In-game calendar date. */
  date: string | null;
  team: string[];
  stable: StableMount[];
  missablesDone: string[];
  checklistDone: string[];
}

/** A unit that died, logged for Classic / ironman runs. */
export interface FallenUnit {
  id: string;
  characterId: string;
  route: string;
  part: number;
  chapter: number;
  killedBy: string;
  note: string;
  at: string;
}

/** A restriction applied when drawing a random team. */
export interface DrawRule {
  kind: string;
  value?: string;
}

/** A named set of draw rules (built in or saved by the user). */
export interface DrawPreset {
  id: string;
  name: string;
  rules: DrawRule[];
  builtIn?: boolean;
}

/** A team slot kept fixed when re-drawing. */
export interface LockedSlot {
  characterId: string;
  classId: string;
}

/** Options of a random team draw. */
export interface DrawOptions {
  target: 'part2' | 'part3';
  route: string | null;
  finishedRoutes: string[];
  teamSize: number;
  rules: DrawRule[];
  chaos: number;
  unlockedOnly: boolean;
  unlockedClasses: string[];
  part2RecruitsMet: boolean;
  /** Slot number -> locked unit and class. */
  locked: Record<number, LockedSlot>;
  seed: string;
}

/** One unit/class pairing of a drawn team. */
export interface DrawCard {
  slot: number;
  characterId: string;
  classId: string;
  fit: number | null;
  reason: string;
  examPath: string;
  locked: boolean;
  isLord: boolean;
}

/** The outcome of a random team draw. */
export interface DrawResult {
  route: string | null;
  cards: DrawCard[];
  warnings: string[];
  poolSize: number;
  code: string;
}

/** The last draw, kept so the Draw page can restore it. */
export interface SavedDraw {
  options: DrawOptions;
  result: DrawResult;
}

export type Difficulty = string;
export type PlayMode = 'classic' | 'casual';

/** One playthrough. */
export interface Profile {
  id: string;
  name: string;
  /** The route currently being played. */
  route: string;
  /** Set once the player has picked a route themselves. */
  routeChosen?: boolean;
  difficulty: Difficulty;
  mode: PlayMode;
  /** Route id -> furthest chapter reached. */
  progress: Record<string, ChapterProgress>;
  finishedRoutes: string[];
  /** Character id -> class ids pinned as planned paths. */
  pinnedPaths: Record<string, string[]>;
  notes: string;
  createdAt: string;
  routeState: Record<string, RouteState>;
  fallen: FallenUnit[];
  /** Support pair id -> highest level reached. */
  supports: Record<string, string>;
  /** Route id -> character ids planned to recruit there. */
  routePlan: Record<string, string[]>;
  lastDraw: SavedDraw | null;
}

export type SpoilerMode = 'progress' | 'all';
export type ThemeSetting = 'dark' | 'light' | 'system';
export type TierPhase = 'part1-2' | 'part3';

export interface Settings {
  spoilerMode: SpoilerMode;
  theme: ThemeSetting;
  /** Set once the user picked a theme; until then the theme is forced to dark on load. */
  themeChosen?: boolean;
  portraits: boolean;
  tierDifficulty: Difficulty;
  tierPhase: TierPhase;
}

/** Backup bookkeeping (file exports, local snapshots, GitHub gist sync). */
export interface BackupInfo {
  lastExportAt: string | null;
  lastSnapshotAt: string | null;
  gistId: string | null;
  gistToken: string | null;
  lastGistSyncAt: string | null;
}

/** Everything the app saves for the user. */
export interface UserState {
  version: 1;
  profiles: Profile[];
  activeProfileId: string;
  settings: Settings;
  /** The user's own tier adjustments, layered over the bundled ones. */
  overrides: TierOverrides;
  /** Tier source id -> enabled. */
  sourceToggles: Record<string, boolean>;
  customSources: TierSource[];
  drawPresets: DrawPreset[];
  /** Record key -> the user's note on it. */
  notes: Record<string, string>;
  favorites: string[];
  dataEdits: DataEdits;
  backup: BackupInfo;
}

/** A dated copy of the user state, kept locally as an automatic backup. */
export interface Snapshot {
  at: string;
  data: UserState;
}

/** Returns an empty route state. */
export const createRouteState = (): RouteState => ({
  renown: null,
  licenses: {},
  recruited: [],
  questsDone: [],
  unlockedClasses: [],
  roster: {},
  date: null,
  team: [],
  stable: [],
  missablesDone: [],
  checklistDone: [],
});

/** Returns an empty roster entry for a unit. */
export const createRosterUnit = (): RosterUnit => ({
  level: null,
  classId: null,
  stats: {},
  ranks: {},
  certified: [],
  mastered: [],
  mountId: null,
  examChances: {},
  levelUps: [],
  plannedClass: null,
  equipped: [],
});

/** Creates a new playthrough starting at Part 1, Chapter 1 of `route`. */
export function createProfile(name = 'My first run', route = 'leda'): Profile {
  return {
    id: Math.random().toString(36).slice(2, 10),
    name,
    route,
    difficulty: 'hard',
    mode: 'classic',
    progress: {
      [route]: {
        part: 1,
        chapter: 1,
      },
    },
    finishedRoutes: [],
    pinnedPaths: {},
    notes: '',
    createdAt: new Date().toISOString(),
    routeState: {},
    fallen: [],
    supports: {},
    routePlan: {},
    lastDraw: null,
  };
}

/** Returns the state of a first-time user: one profile and default settings. */
export function createDefaultUserState(): UserState {
  const profile = createProfile();
  return {
    version: 1,
    profiles: [profile],
    activeProfileId: profile.id,
    settings: {
      spoilerMode: 'progress',
      theme: 'dark',
      portraits: true,
      tierDifficulty: 'hard',
      tierPhase: 'part1-2',
    },
    overrides: {
      classes: {},
      characters: {},
      fit: {},
    },
    sourceToggles: {},
    customSources: [],
    drawPresets: [],
    notes: {},
    favorites: [],
    dataEdits: {},
    backup: {
      lastExportAt: null,
      lastSnapshotAt: null,
      gistId: null,
      gistToken: null,
      lastGistSyncAt: null,
    },
  };
}

/** Saved state as it may come from storage or a backup: any field can be missing. */
interface SavedUserState extends Partial<Omit<UserState, 'profiles' | 'overrides' | 'settings'>> {
  profiles?: SavedProfile[];
  overrides?: Partial<TierOverrides>;
  settings?: Partial<Settings>;
}

interface SavedProfile extends Partial<Omit<Profile, 'routeState'>> {
  routeState?: Record<string, SavedRouteState>;
}

interface SavedRouteState extends Partial<Omit<RouteState, 'roster'>> {
  roster?: Record<string, Partial<RosterUnit>>;
}

/** Fills in defaults for every missing field, down to each roster entry. */
function normalizeProfile(savedProfile: SavedProfile): Profile {
  const profile = {
    ...createProfile(),
    ...savedProfile,
  };
  const routeState: Record<string, RouteState> = {};
  for (const [routeId, savedRoute] of Object.entries(profile.routeState ?? {})) {
    const roster: Record<string, RosterUnit> = {};
    for (const [characterId, savedUnit] of Object.entries(savedRoute.roster ?? {}))
      roster[characterId] = {
        ...createRosterUnit(),
        ...savedUnit,
      };
    routeState[routeId] = {
      ...createRouteState(),
      ...savedRoute,
      roster,
    };
  }
  return {
    ...profile,
    routeState,
    fallen: Array.isArray(profile.fallen) ? profile.fallen : [],
    supports: {
      ...(profile.supports ?? {}),
    },
    routePlan: {
      ...(profile.routePlan ?? {}),
    },
  };
}

/**
 * Turns saved state (possibly from an older version, partial, or not an object at all) into a
 * complete `UserState`, filling in defaults for anything missing.
 */
export function normalizeUserState(raw: unknown): UserState {
  const defaults = createDefaultUserState();
  if (!raw || typeof raw != 'object') return defaults;
  const saved = raw as SavedUserState;
  const profiles =
    Array.isArray(saved.profiles) && saved.profiles.length
      ? saved.profiles.map(normalizeProfile)
      : defaults.profiles;
  return {
    version: 1,
    profiles,
    activeProfileId: profiles.some((profile) => profile.id === saved.activeProfileId)
      ? (saved.activeProfileId as string)
      : profiles[0].id,
    settings: (() => {
      const settings = {
        ...defaults.settings,
        ...(saved.settings ?? {}),
      };
      return settings.themeChosen
        ? settings
        : {
            ...settings,
            theme: 'dark' as const,
          };
    })(),
    overrides: {
      classes: {
        ...(saved.overrides?.classes ?? {}),
      },
      characters: {
        ...(saved.overrides?.characters ?? {}),
      },
      fit: {
        ...(saved.overrides?.fit ?? {}),
      },
    },
    sourceToggles: {
      ...(saved.sourceToggles ?? {}),
    },
    customSources: Array.isArray(saved.customSources) ? saved.customSources : [],
    drawPresets: Array.isArray(saved.drawPresets) ? saved.drawPresets : [],
    notes: {
      ...(saved.notes ?? {}),
    },
    favorites: Array.isArray(saved.favorites) ? saved.favorites : [],
    dataEdits: {
      ...(saved.dataEdits ?? {}),
    },
    backup: {
      ...defaults.backup,
      ...(saved.backup ?? {}),
    },
  };
}

/** Whether `value` looks like an exported user state (used to validate backup files). */
export function isUserStateBackup(value: unknown): boolean {
  return (
    !!value &&
    typeof value == 'object' &&
    Array.isArray((value as { profiles?: unknown }).profiles) &&
    (value as { version?: unknown }).version === 1
  );
}
