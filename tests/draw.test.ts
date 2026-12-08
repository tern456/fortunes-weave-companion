import { afterEach, describe, expect, it, vi } from 'vitest';
import { assembleGameData } from '../src/data/assemble';
import { readDataDir } from '../src/data/readDataDir';
import type { GameClass } from '../src/data/types';
import type { DrawOptions, Profile } from '../src/lib/userState';
import { createProfile } from '../src/lib/userState';
import {
  createDrawOptions,
  createSeededRandom,
  describeExamPath,
  drawTeam,
  encodeDrawCode,
  getTeamSize,
  parseDrawCode,
  sameRules,
  type DrawContext,
} from '../src/pages/Draw/draw';

const data = assembleGameData(readDataDir('data'));
const context: DrawContext = {
  data,
  characterConsensus: new Map(),
  fitContext: { classConsensus: new Map(), votes: [] },
};

const baseOptions: DrawOptions = {
  target: 'part2',
  route: 'leda',
  finishedRoutes: ['leda'],
  teamSize: 13,
  rules: [],
  chaos: 0.3,
  unlockedOnly: false,
  unlockedClasses: [],
  part2RecruitsMet: false,
  locked: {},
  seed: 'test-seed',
};
const withOptions = (changes: Partial<DrawOptions>): DrawOptions => ({
  ...baseOptions,
  ...changes,
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('createSeededRandom', () => {
  it('repeats the same sequence for the same seed', () => {
    const first = createSeededRandom('abc');
    const second = createSeededRandom('abc');
    const a = [first(), first(), first()];
    expect([second(), second(), second()]).toEqual(a);
    for (const value of a) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('gives different sequences for different seeds', () => {
    expect(createSeededRandom('abc')()).not.toBe(createSeededRandom('abd')());
  });
});

describe('draw codes', () => {
  it('encodes route, size, chaos, flags, rules and seed', () => {
    const options = withOptions({
      rules: [{ kind: 'gender', value: 'male' }, { kind: 'noMagic' }],
      unlockedOnly: true,
      part2RecruitsMet: true,
      seed: 'k2f9qx',
    });
    expect(encodeDrawCode(options, 'leda')).toBe('leda.13.3.up.gender:male,noMagic.k2f9qx');
    expect(encodeDrawCode(withOptions({}), null)).toBe('?.13.3.a.-.test-seed');
  });

  it('lists finished routes (sorted) only for Part III or the Random lord rule', () => {
    const part3 = withOptions({ target: 'part3', finishedRoutes: ['theodora', 'cai'] });
    expect(encodeDrawCode(part3, null)).toBe('p3+cai+theodora.13.3.a.-.test-seed');
    const randomLord = withOptions({ rules: [{ kind: 'randomLord' }], finishedRoutes: ['leda'] });
    expect(encodeDrawCode(randomLord, 'leda')).toBe('leda+leda.13.3.a.randomLord.test-seed');
  });

  it('round-trips through parseDrawCode', () => {
    const options = withOptions({
      target: 'part3',
      route: null,
      finishedRoutes: ['cai', 'leda'],
      teamSize: 10,
      chaos: 0.7,
      rules: [{ kind: 'tierCap', value: 'specialty' }],
      seed: 'with.dots',
    });
    expect(parseDrawCode(encodeDrawCode(options, null))).toEqual({
      target: 'part3',
      route: null,
      teamSize: 10,
      chaos: 0.7,
      unlockedOnly: false,
      part2RecruitsMet: false,
      rules: [{ kind: 'tierCap', value: 'specialty' }],
      seed: 'with.dots',
      finishedRoutes: ['cai', 'leda'],
    });
  });

  it('rejects malformed codes', () => {
    expect(parseDrawCode('leda.13.3.a.-')).toBeNull();
    expect(parseDrawCode('leda.x.3.a.-.seed')).toBeNull();
    expect(parseDrawCode('leda.13.3.a.-.')).toBeNull();
    expect(parseDrawCode('  leda.13.3.a.-.seed  ')?.seed).toBe('seed');
  });
});

describe('drawTeam', () => {
  it('is deterministic for a seed', () => {
    expect(drawTeam(baseOptions, context)).toEqual(drawTeam(baseOptions, context));
  });

  it('fills the team with distinct units, the Flame Lord first', () => {
    const result = drawTeam(baseOptions, context);
    expect(result.route).toBe('leda');
    expect(result.cards).toHaveLength(13);
    expect(new Set(result.cards.map((card) => card.characterId)).size).toBe(13);
    expect(result.cards[0]).toMatchObject({ characterId: 'leda', isLord: true, locked: false });
    expect(result.cards.filter((card) => card.isLord)).toHaveLength(1);
    expect(result.code).toBe(encodeDrawCode(baseOptions, 'leda'));
  });

  it('keeps locked slots', () => {
    const first = drawTeam(baseOptions, context);
    const kept = first.cards[3];
    const locked = { [kept.slot]: { characterId: kept.characterId, classId: kept.classId } };
    const second = drawTeam(withOptions({ locked, seed: 'other-seed' }), context);
    expect(second.cards.find((card) => card.slot === kept.slot)).toMatchObject({
      characterId: kept.characterId,
      classId: kept.classId,
      locked: true,
    });
  });

  it('needs a route for Part II', () => {
    expect(drawTeam(withOptions({ route: null }), context)).toEqual({
      route: null,
      cards: [],
      warnings: ['Pick a finished route first.'],
      poolSize: 0,
      code: '',
    });
  });

  it('picks the route from finished routes for Random lord', () => {
    const result = drawTeam(
      withOptions({ route: 'leda', finishedRoutes: ['cai'], rules: [{ kind: 'randomLord' }] }),
      context,
    );
    expect(result.route).toBe('cai');
    expect(result.cards[0].characterId).toBe('cai');
  });

  it('benches the Flame Lord with a warning', () => {
    const result = drawTeam(withOptions({ rules: [{ kind: 'lordBenched' }] }), context);
    expect(result.cards.some((card) => card.characterId === 'leda')).toBe(false);
    expect(result.warnings.some((warning) => warning.includes('is benched'))).toBe(true);
  });

  it('applies class rules to every card', () => {
    const result = drawTeam(withOptions({ rules: [{ kind: 'weapon', value: 'axes' }] }), context);
    expect(result.cards.length).toBeGreaterThan(0);
    for (const card of result.cards) {
      const gameClass = data.classes.find((record) => record.id === card.classId) as GameClass;
      expect('axes' in gameClass.weaponSkills).toBe(true);
    }
  });

  it('warns when the team cannot be filled', () => {
    const result = drawTeam(
      withOptions({
        teamSize: 20,
        rules: [{ kind: 'armoredOnly' }, { kind: 'magicOnly' }],
      }),
      context,
    );
    expect(result.cards.length).toBeLessThan(20);
    expect(result.warnings.some((warning) => warning.startsWith('Only '))).toBe(true);
  });
});

describe('helpers', () => {
  it('describes exam paths', () => {
    const divine = data.classes.find((gameClass) => gameClass.tier === 'divine') as GameClass;
    expect(describeExamPath(divine)).toMatch(/ from the Temple of the Diadem$/);
    const noExam = data.classes.find((gameClass) => gameClass.tier !== 'divine' && !gameClass.exam);
    if (noExam) expect(describeExamPath(noExam)).toBe('No exam');
    const fake = {
      tier: 'advanced',
      exam: {
        license: 'sword',
        renown: 40,
        skillReqs: { allOf: { swords: 'B', riding: 'C' }, anyOf: { axes: 'C', bows: 'C' } },
      },
    } as unknown as GameClass;
    expect(describeExamPath(fake)).toBe(
      'Swords B, Riding C, one of Axes C/Bows C, Renown 40, Sword License',
    );
  });

  it('compares rule lists regardless of order', () => {
    expect(
      sameRules(
        [{ kind: 'noMagic' }, { kind: 'gender', value: 'male' }],
        [{ kind: 'gender', value: 'male' }, { kind: 'noMagic' }],
      ),
    ).toBe(true);
    expect(
      sameRules([{ kind: 'gender', value: 'male' }], [{ kind: 'gender', value: 'female' }]),
    ).toBe(false);
  });

  it('builds default options from the profile', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const profile: Profile = { ...createProfile('Run', 'theodora'), finishedRoutes: [] };
    expect(createDrawOptions(profile)).toMatchObject({
      target: 'part2',
      route: 'theodora',
      finishedRoutes: ['theodora'],
      teamSize: 14,
      seed: (0.5).toString(36).slice(2, 8),
    });
    expect(getTeamSize('cai')).toBe(13);
  });
});
