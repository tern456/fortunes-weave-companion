export var Ea = ['cai', 'dietrich', 'theodora', 'leda'];
export var tf = () => ({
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
export var Fl = () => ({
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
export function xc(e = 'My first run', t = 'leda') {
  return {
    id: Math.random().toString(36).slice(2, 10),
    name: e,
    route: t,
    difficulty: 'hard',
    mode: 'classic',
    progress: {
      [t]: {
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
export function Sc() {
  let e = xc();
  return {
    version: 1,
    profiles: [e],
    activeProfileId: e.id,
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
export function ln(e) {
  let t = Sc();
  if (!e || typeof e != 'object') return t;
  let a = e,
    s =
      Array.isArray(a.profiles) && a.profiles.length
        ? a.profiles.map((i) => {
            let r = {
                ...xc(),
                ...i,
              },
              n = {};
            for (let [l, c] of Object.entries(r.routeState ?? {})) {
              let u = {};
              for (let [d, o] of Object.entries(c.roster ?? {}))
                u[d] = {
                  ...Fl(),
                  ...o,
                };
              n[l] = {
                ...tf(),
                ...c,
                roster: u,
              };
            }
            return {
              ...r,
              routeState: n,
              fallen: Array.isArray(r.fallen) ? r.fallen : [],
              supports: {
                ...(r.supports ?? {}),
              },
              routePlan: {
                ...(r.routePlan ?? {}),
              },
            };
          })
        : t.profiles;
  return {
    version: 1,
    profiles: s,
    activeProfileId: s.some((i) => i.id === a.activeProfileId) ? a.activeProfileId : s[0].id,
    settings: (() => {
      let i = {
        ...t.settings,
        ...(a.settings ?? {}),
      };
      return i.themeChosen
        ? i
        : {
            ...i,
            theme: 'dark',
          };
    })(),
    overrides: {
      classes: {
        ...(a.overrides?.classes ?? {}),
      },
      characters: {
        ...(a.overrides?.characters ?? {}),
      },
      fit: {
        ...(a.overrides?.fit ?? {}),
      },
    },
    sourceToggles: {
      ...(a.sourceToggles ?? {}),
    },
    customSources: Array.isArray(a.customSources) ? a.customSources : [],
    drawPresets: Array.isArray(a.drawPresets) ? a.drawPresets : [],
    notes: {
      ...(a.notes ?? {}),
    },
    favorites: Array.isArray(a.favorites) ? a.favorites : [],
    dataEdits: {
      ...(a.dataEdits ?? {}),
    },
    backup: {
      ...t.backup,
      ...(a.backup ?? {}),
    },
  };
}
export function af(e) {
  return !!e && typeof e == 'object' && Array.isArray(e.profiles) && e.version === 1;
}
