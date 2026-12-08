import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { DataFiles } from '../src/data/assemble';
import { readDataDir } from '../src/data/readDataDir';
import { formatIssue, issuesOfLevel, resolvePath, validateDataFiles } from '../src/data/validate';

describe('bundled data', () => {
  it('passes every integrity check without errors', () => {
    const issues = validateDataFiles(readDataDir(resolve(__dirname, '..', 'data')));
    expect(issuesOfLevel(issues, 'error').map(formatIssue)).toEqual([]);
  });
});

const record = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  name: id,
  sources: [],
  verified: false,
  since: '1.0.0',
  ...extra,
});

/** The smallest data set that passes validation: one route, one character, one class. */
function fixture(): DataFiles {
  return {
    'manifest.json': { dataVersion: '1', gameVersion: '1.0.0', patches: [], dlc: [] },
    'meta.json': {
      stats: [{ id: 'hp', name: 'HP', growth: true }],
      skills: [{ id: 'swords', name: 'Swords', kind: 'weapon', aliases: ['Sword'] }],
      ranks: ['E', 'D', 'C', 'B', 'A', 'S'],
      weaponTypes: [{ id: 'swords', name: 'Swords', skill: 'swords' }],
      unitTypes: [{ id: 'infantry', name: 'Infantry' }],
      difficulties: [{ id: 'hard', name: 'Hard', available: true }],
      classTiers: [{ id: 'base', name: 'Base', renown: null }],
      classGroups: [],
    },
    'partRules.json': { parts: [], prologue: [] },
    'rules.json': {
      support: { summary: '', levels: [], carriesBetweenRoutes: null, raisedBy: [] },
      calendar: { summary: '', turnsPerDay: null, activities: [] },
      giftPrefs: [],
      combat: { formulas: [], effectiveness: [] },
      loadout: { abilitySlots: null, combatArtSlots: null, rules: [], restricted: [] },
      mounts: { summary: '', maxOwned: null, carriesOver: null, rules: [] },
    },
    'tierOverrides.json': { classes: {}, characters: {}, fit: {} },
    'changeSets.json': [],
    'routes/cai.json': record('cai', {
      lord: 'cai',
      chapters: [],
      perks: [],
      routeLockedClasses: [],
      deployment: { part2: null, part2Confirmed: false },
    }),
    'characters/cai.json': record('cai', {
      gender: 'male',
      size: null,
      isGuest: false,
      isFlameLord: true,
      isProtagonist: true,
      faction: null,
      routes: ['cai'],
      recruitment: { cai: { auto: true } },
      laterRecruitment: null,
      startingClass: 'noble',
      startingClassName: 'Noble',
      startingLevel: 1,
      baseStats: { hp: 20 },
      growths: { hp: 50 },
      skills: { strengths: ['swords'], weaknesses: [], budding: null },
      personalAbility: null,
      likes: null,
      canRide: null,
      portrait: null,
      role: null,
      learnset: {},
    }),
    'classes/noble.json': record('noble', {
      tier: 'base',
      group: null,
      unitTypes: ['infantry'],
      weaponSkills: { swords: 1 },
      otherSkills: {},
      abilities: [],
      mastery: null,
      growthModifiers: null,
      statModifiers: null,
      exam: null,
      restrictions: { gender: null, size: null, singleHolder: false, note: null },
      unlock: { routes: [], quests: [], note: null },
      enemyOnly: false,
      keyStats: null,
    }),
    'tier-sources/site-2026-10-01.json': {
      id: 'site-2026-10-01',
      site: 'Site',
      url: 'https://example.com/tiers',
      date: '2026-10-01',
      kind: 'character',
      focus: 'overall',
      weight: 1,
      enabled: true,
      difficulty: null,
      phase: null,
      gameVersion: null,
      notes: null,
      entries: [{ name: 'Cai', ids: ['cai'], letter: 'A' }],
      bestClassVotes: [{ character: 'cai', classes: ['noble'], text: 'Noble' }],
    },
  };
}

// Fixtures are mutated freely to break them on purpose.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Mutable = Record<string, any>;
const errorsOf = (files: DataFiles) => issuesOfLevel(validateDataFiles(files), 'error');

describe('validateDataFiles', () => {
  it('accepts the minimal fixture', () => {
    expect(errorsOf(fixture()).map(formatIssue)).toEqual([]);
  });

  it('reports a broken registry reference', () => {
    const files = fixture();
    (files['characters/cai.json'] as Mutable).startingClass = 'nobel';
    expect(errorsOf(files)).toEqual([
      expect.objectContaining({
        file: 'characters/cai.json',
        recordId: 'cai',
        path: 'startingClass',
        message: expect.stringContaining('"nobel"'),
      }),
    ]);
  });

  it('reports a broken reference the registry does not list', () => {
    const files = fixture();
    (files['characters/cai.json'] as Mutable).recruitment = { kai: { auto: true } };
    (files['tier-sources/site-2026-10-01.json'] as Mutable).bestClassVotes[0].classes = [
      'noble',
      'lord',
    ];
    expect(errorsOf(files).map((issue) => issue.path)).toEqual([
      'recruitment.kai',
      'bestClassVotes.0.classes.1',
    ]);
  });

  it('reports a bad tier letter', () => {
    const files = fixture();
    (files['tier-sources/site-2026-10-01.json'] as Mutable).entries[0].letter = 'E';
    const errors = errorsOf(files);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.every((issue) => issue.path === 'entries.0.letter')).toBe(true);
  });

  it('checks tier-source dates, duplicates, supersession and look-alike sites', () => {
    const files = fixture();
    const source = files['tier-sources/site-2026-10-01.json'] as Mutable;
    source.date = '2026-13-01';
    source.entries.push({ name: 'Cai again', ids: ['cai'], letter: 'B' });
    files['tier-sources/site-2026-11-01.json'] = {
      ...source,
      id: 'site-2026-11-01',
      date: '2026-11-01',
      entries: [],
      notes: 'Supersedes site-2026-10-01 (now disabled).',
    };
    files['tier-sources/lookalike.json'] = {
      ...source,
      id: 'lookalike',
      url: 'https://www.fortunesweavewiki.wiki/tiers',
      date: '2026-10-01',
      entries: [],
      enabled: true,
    };
    const messages = errorsOf(files).map(
      (issue) => `${issue.recordId} ${issue.path}: ${issue.message}`,
    );
    expect(messages).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^lookalike enabled: .*look-alike/),
        expect.stringMatching(/^site-2026-10-01 date: .*ISO/),
        expect.stringMatching(/^site-2026-10-01 entries\.1\.ids\.0: .*graded twice/),
        expect.stringMatching(/^site-2026-10-01 enabled: superseded by "site-2026-11-01"/),
      ]),
    );
    expect(messages).toHaveLength(4);
  });

  it('reports duplicate ids and misnamed per-record files', () => {
    const files = fixture();
    files['classes/noble-copy.json'] = { ...(files['classes/noble.json'] as Mutable) };
    const messages = errorsOf(files).map((issue) => issue.message);
    expect(messages).toEqual(
      expect.arrayContaining([
        expect.stringContaining('duplicate classes id'),
        expect.stringContaining('should be named classes/noble.json'),
      ]),
    );
  });

  it('warns about implausible numbers without failing', () => {
    const files = fixture();
    (files['characters/cai.json'] as Mutable).growths = { hp: 400 };
    const issues = validateDataFiles(files);
    expect(issuesOfLevel(issues, 'error')).toEqual([]);
    expect(issuesOfLevel(issues, 'warning')).toEqual([
      expect.objectContaining({ path: 'growths.hp', message: '400 is outside 0..300' }),
    ]);
  });
});

describe('resolvePath', () => {
  it('expands * over arrays and object values', () => {
    const value = { learnset: { swords: [{ art: 'a' }, { spell: 'x' }], bows: [{ art: 'b' }] } };
    expect(resolvePath(value, 'learnset.*.*.art')).toEqual([
      { path: 'learnset.swords.0.art', value: 'a' },
      { path: 'learnset.bows.0.art', value: 'b' },
    ]);
  });
});
