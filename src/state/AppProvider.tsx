/**
 * App-wide state: the user's saved state (profiles, settings, tier sources, data edits) with
 * IndexedDB persistence and weekly snapshots, the colour theme, and the game data derived from
 * it (data edits applied, custom tier sources added, spoilers filtered, tier consensus scores).
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { applyDataEdits, type DataEditProblem } from '../data/collections';
import { gameData } from '../data/index';
import type { GameData } from '../data/types';
import { buildSearchIndex, type SearchDoc } from '../lib/search';
import { applySpoilerFilter, type HiddenCounts } from '../lib/spoilers';
import { kvStore, requestPersistentStorage } from '../lib/storage';
import { computeConsensus, type ConsensusResult } from '../lib/tiers';
import {
  createDefaultUserState,
  normalizeUserState,
  type Profile,
  type Snapshot,
  type UserState,
} from '../lib/userState';

const bundledData: GameData = gameData;
const USER_KEY = 'user';
const SNAPSHOTS_KEY = 'snapshots';
const SNAPSHOT_INTERVAL_MS = 168 * 3600 * 1e3;

/** Consensus tier result per class or character id. */
export type ConsensusMap = Map<string, ConsensusResult>;

/** Everything `useApp()` returns. */
export interface AppContextValue {
  /** False until the saved state has been loaded from storage. */
  ready: boolean;
  user: UserState;
  /** The active profile. */
  profile: Profile;
  /** Updates the whole user state. */
  update: (updater: (user: UserState) => UserState) => void;
  /** Updates the active profile. */
  updateProfile: (updater: (profile: Profile) => Profile) => void;
  /** Bundled data with data edits and custom tier sources applied, before spoiler filtering. */
  full: GameData;
  /** `full` with records past the player's progress removed (per the spoiler setting). */
  data: GameData;
  /** The data as shipped, without any edits. */
  bundled: GameData;
  /** Collection key -> number of records hidden by the spoiler shield. */
  hidden: HiddenCounts;
  editProblems: DataEditProblem[];
  classConsensus: ConsensusMap;
  characterConsensus: ConsensusMap;
  /** Entries for the global search. */
  searchIndex: SearchDoc[];
  /** Whether the browser granted persistent storage (`null` if unknown or still asking). */
  persisted: boolean | null;
  snapshots: Snapshot[];
  /** Replaces the user state with a (normalised) backup. */
  restore: (saved: unknown) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

/** Holds the user state and the derived game data; wraps the whole app. */
export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserState>(createDefaultUserState);
  const [ready, setReady] = useState(false);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const saveTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    void (async () => {
      const saved = await kvStore.get(USER_KEY);
      const loaded = saved ? normalizeUserState(saved) : createDefaultUserState();
      setUser(loaded);
      setSnapshots((await kvStore.get<Snapshot[]>(SNAPSHOTS_KEY)) ?? []);
      setReady(true);
      setPersisted(await requestPersistentStorage());
    })();
  }, []);

  // Save shortly after each change, and keep a snapshot at most once a week (four kept).
  useEffect(() => {
    if (!ready) return;
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(async () => {
      await kvStore.set(USER_KEY, user);
      const lastSnapshotAt = user.backup.lastSnapshotAt
        ? Date.parse(user.backup.lastSnapshotAt)
        : 0;
      if (Date.now() - lastSnapshotAt > SNAPSHOT_INTERVAL_MS) {
        const nextSnapshots = [
          {
            at: new Date().toISOString(),
            data: user,
          },
          ...((await kvStore.get<Snapshot[]>(SNAPSHOTS_KEY)) ?? []),
        ].slice(0, 4);
        await kvStore.set(SNAPSHOTS_KEY, nextSnapshots);
        setSnapshots(nextSnapshots);
        setUser((current) => ({
          ...current,
          backup: {
            ...current.backup,
            lastSnapshotAt: new Date().toISOString(),
          },
        }));
      }
    }, 300);
  }, [user, ready]);

  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = () => {
      const dark =
        user.settings.theme === 'dark' ||
        (user.settings.theme === 'system' &&
          window.matchMedia?.('(prefers-color-scheme: dark)').matches);
      root.dataset.theme = dark ? 'dark' : 'light';
    };
    applyTheme();
    const systemDark = window.matchMedia?.('(prefers-color-scheme: dark)');
    systemDark?.addEventListener?.('change', applyTheme);
    return () => systemDark?.removeEventListener?.('change', applyTheme);
  }, [user.settings.theme]);

  const update = useCallback(
    (updater: (user: UserState) => UserState) => setUser((current) => updater(current)),
    [],
  );
  const profile =
    user.profiles.find((candidate) => candidate.id === user.activeProfileId) ?? user.profiles[0];
  const updateProfile = useCallback(
    (updater: (profile: Profile) => Profile) =>
      setUser((current) => ({
        ...current,
        profiles: current.profiles.map((candidate) =>
          candidate.id === current.activeProfileId ? updater(candidate) : candidate,
        ),
      })),
    [],
  );

  const { data: editedData, problems: editProblems } = useMemo(
    () => applyDataEdits(bundledData, user.dataEdits),
    [user.dataEdits],
  );
  const full = useMemo(
    () =>
      user.customSources.length
        ? {
            ...editedData,
            tierSources: [...editedData.tierSources, ...user.customSources],
          }
        : editedData,
    [editedData, user.customSources],
  );
  const { data, hidden } = useMemo(
    () =>
      applySpoilerFilter(full, {
        mode: user.settings.spoilerMode,
        progress: profile.progress,
      }),
    [full, user.settings.spoilerMode, profile.progress],
  );

  const tierOptions = {
    difficulty: user.settings.tierDifficulty,
    phase: user.settings.tierPhase,
    patches: full.manifest.patches,
    sourceToggles: user.sourceToggles,
  };
  const classConsensus = useMemo(
    () =>
      computeConsensus(
        data.classes.map((gameClass) => gameClass.id),
        full.tierSources,
        {
          ...tierOptions,
          kind: 'class',
          overrides: {
            ...full.tierOverrides.classes,
            ...user.overrides.classes,
          },
        },
      ),
    // tierOptions is rebuilt every render; its inputs are listed instead.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      data.classes,
      full,
      user.settings.tierDifficulty,
      user.settings.tierPhase,
      user.sourceToggles,
      user.overrides.classes,
    ],
  );
  const characterConsensus = useMemo(
    () =>
      computeConsensus(
        data.characters.map((character) => character.id),
        full.tierSources,
        {
          ...tierOptions,
          kind: 'character',
          overrides: {
            ...full.tierOverrides.characters,
            ...user.overrides.characters,
          },
        },
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      data.characters,
      full,
      user.settings.tierDifficulty,
      user.settings.tierPhase,
      user.sourceToggles,
      user.overrides.characters,
    ],
  );
  const searchIndex = useMemo(() => buildSearchIndex(data), [data]);
  const restore = useCallback((saved: unknown) => setUser(normalizeUserState(saved)), []);

  const value: AppContextValue = {
    ready,
    user,
    profile,
    update,
    updateProfile,
    full,
    data,
    bundled: bundledData,
    hidden,
    editProblems,
    classConsensus,
    characterConsensus,
    searchIndex,
    persisted,
    snapshots,
    restore,
  };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

/** Reads the app context. Must be used inside `AppProvider`. */
export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp outside provider');
  return context;
}
