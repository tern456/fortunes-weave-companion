import { describe, expect, it } from 'vitest';
import { assembleGameData } from '../src/data/assemble';
import { readDataDir } from '../src/data/readDataDir';
import type { Character, GameClass, TierSource } from '../src/data/types';
import {
  GROWTH_STATS,
  getClassKeyStats,
  getClassRestriction,
  getExamDifficulty,
  getGrowthBreakdown,
  growthToScore,
  isCharacterOnRoute,
  isClassAvailableOnRoute,
  rankClassesForCharacter,
  scoreClassFit,
  sumGrowthTotals,
  type ClassFitContext,
} from '../src/lib/classFit';

const data = assembleGameData(readDataDir('data'));
const byId = <T extends { id: string }>(list: T[], id: string): T => {
  const found = list.find((record) => record.id === id);
  if (!found) throw new Error(`missing ${id}`);
  return found;
};
const bardinger = byId(data.classes, 'bardinger');
const alexandra = byId(data.characters, 'alexandra');

const emptyContext: ClassFitContext = { classConsensus: new Map(), votes: [] };

function makeClass(overrides: Partial<GameClass>): GameClass {
  return { ...bardinger, id: 'test-class', name: 'Test Class', ...overrides };
}

function makeCharacter(overrides: Partial<Character>): Character {
  return { ...alexandra, id: 'test', name: 'Test', ...overrides };
}

function votingSource(overrides: Partial<TierSource>): TierSource {
  return {
    id: 'test-source',
    site: 'Test Site',
    url: 'https://example.com',
    date: null,
    kind: 'class',
    focus: 'overall',
    weight: 1,
    enabled: true,
    difficulty: null,
    phase: null,
    gameVersion: null,
    notes: null,
    entries: [],
    bestClassVotes: [],
    ...overrides,
  };
}

describe('growth math', () => {
  it('adds class modifiers and mount bonuses to personal growths', () => {
    const mount = data.mounts.find((m) => m.growthBonuses);
    const rows = getGrowthBreakdown(alexandra, bardinger, mount);
    expect(rows.map((row) => row.stat)).toEqual(GROWTH_STATS);
    for (const row of rows) {
      if (row.character == null) {
        expect(row.total).toBeNull();
        continue;
      }
      expect(row.total).toBe(row.character + (row.cls ?? 0) + (row.mount ?? 0));
      expect(row.partial).toBe(row.cls == null || (mount != null && row.mount == null));
    }
  });

  it('reports no class or mount part when none is given', () => {
    for (const row of getGrowthBreakdown(alexandra)) {
      expect(row.cls).toBeNull();
      expect(row.mount).toBeNull();
      expect(row.partial).toBe(false);
      expect(row.total).toBe(row.character);
    }
  });

  it('only sums growths when every stat is known', () => {
    const rows = getGrowthBreakdown(makeCharacter({ growths: { hp: 50 } }));
    expect(sumGrowthTotals(rows)).toBeNull();
    const full = Object.fromEntries(GROWTH_STATS.map((stat) => [stat, 10]));
    expect(sumGrowthTotals(getGrowthBreakdown(makeCharacter({ growths: full })))).toBe(90);
  });

  it('maps weighted growth to a clamped 0-5 score', () => {
    expect(growthToScore(10)).toBe(0);
    expect(growthToScore(20)).toBe(0);
    expect(growthToScore(45)).toBe(2.5);
    expect(growthToScore(70)).toBe(5);
    expect(growthToScore(120)).toBe(5);
  });
});

describe('class key stats', () => {
  it('produce shares that sum to 1 for every class', () => {
    for (const gameClass of data.classes) {
      const shares = Object.values(getClassKeyStats(gameClass));
      expect(shares.every((share) => share >= 0)).toBe(true);
      if (shares.length) expect(shares.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
    }
  });

  it('use curated key stats as given', () => {
    const shares = getClassKeyStats(makeClass({ keyStats: { mag: 3, res: 1 } }));
    expect(shares).toEqual({ mag: 0.75, res: 0.25 });
  });

  it('derive key stats from skills when none are curated', () => {
    const shares = getClassKeyStats(
      makeClass({
        keyStats: null,
        weaponSkills: { blackMagic: 2 },
        otherSkills: {},
        growthModifiers: null,
      }),
    );
    expect(shares.mag).toBeGreaterThan(shares.spd);
    expect(shares.hp).toBeGreaterThan(0);
  });
});

describe('restrictions and availability', () => {
  it('blocks enemy-only, gender-locked, unrideable and oversized classes', () => {
    const restrictions = { gender: null, size: null, singleHolder: false, note: null };
    expect(getClassRestriction(alexandra, makeClass({ enemyOnly: true }))).toBe('Enemy-only class');
    expect(
      getClassRestriction(
        makeCharacter({ gender: 'male' }),
        makeClass({ restrictions: { ...restrictions, gender: 'female' } }),
      ),
    ).toBe('Test Class is women only');
    expect(
      getClassRestriction(
        makeCharacter({ canRide: false, personalAbility: null }),
        makeClass({ unitTypes: ['cavalry'], restrictions }),
      ),
    ).toBe("Test can't ride (size)");
    expect(
      getClassRestriction(
        makeCharacter({ size: 'large' }),
        makeClass({ unitTypes: ['infantry'], restrictions: { ...restrictions, size: 'normal' } }),
      ),
    ).toBe('Size limit: normal');
    expect(
      getClassRestriction(makeCharacter({ gender: null, canRide: true, size: null }), bardinger),
    ).toBeNull();
  });

  it('treats empty route lists as available everywhere', () => {
    const open = makeClass({ unlock: { routes: [], quests: [], note: null } });
    const locked = makeClass({ unlock: { routes: ['leda'], quests: [], note: null } });
    expect(isClassAvailableOnRoute(open, 'cai')).toBe(true);
    expect(isClassAvailableOnRoute(locked, 'cai')).toBe(false);
    expect(isClassAvailableOnRoute(locked, 'leda')).toBe(true);
    expect(isCharacterOnRoute(makeCharacter({ routes: [], isGuest: false }), 'cai')).toBe(true);
    expect(isCharacterOnRoute(makeCharacter({ routes: [], isGuest: true }), 'cai')).toBe(false);
  });
});

describe('scoreClassFit', () => {
  it('keeps every score in 0-5 for the real roster', () => {
    for (const character of data.characters.filter((c) => !c.isGuest)) {
      for (const fit of rankClassesForCharacter(character, data.classes, emptyContext)) {
        if (fit.score != null) {
          expect(fit.score).toBeGreaterThanOrEqual(0);
          expect(fit.score).toBeLessThanOrEqual(5);
        }
        for (const part of Object.values(fit.parts)) {
          if (part.score != null) expect(part.score).toBeGreaterThanOrEqual(0);
          if (part.score != null) expect(part.score).toBeLessThanOrEqual(5);
        }
        expect(fit.partial).toBe(fit.missing.length > 0);
      }
    }
  });

  it('counts unranked classes as a B in the consensus part', () => {
    const fit = scoreClassFit(alexandra, bardinger, emptyContext);
    expect(fit.parts.consensus.score).toBe(3);
    const ranked = scoreClassFit(alexandra, bardinger, {
      ...emptyContext,
      classConsensus: new Map([['bardinger', { final: 4.5, finalTier: 'S' }]]),
    });
    expect(ranked.parts.consensus.score).toBe(4.5);
    expect(ranked.parts.consensus.detail).toEqual(['Class consensus 4.50 (S)']);
  });

  it('adds a capped bonus for best-class votes', () => {
    const vote = { character: alexandra.id, classes: [bardinger.id], text: 'Great fit' };
    const base = scoreClassFit(alexandra, bardinger, emptyContext);
    const voted = scoreClassFit(alexandra, bardinger, {
      ...emptyContext,
      votes: [1, 2, 3].map((n) => votingSource({ site: `Site ${n}`, bestClassVotes: [vote] })),
    });
    expect(voted.votes).toHaveLength(3);
    expect(voted.voteBonus).toBe(0.5);
    expect(voted.score).toBeCloseTo(Math.min(5, (base.score ?? 0) + 0.5), 9);
  });

  it('lets a manual override replace the score', () => {
    const fit = scoreClassFit(alexandra, bardinger, {
      ...emptyContext,
      overrides: { [`${alexandra.id}:${bardinger.id}`]: { points: 1, note: '' } },
    });
    expect(fit.score).toBe(1);
    expect(fit.tier).toBe('D');
  });

  it('needs more than synergy to produce a score', () => {
    const unknown = makeCharacter({
      growths: null,
      skills: { strengths: null, weaknesses: null, budding: null },
    });
    const fit = scoreClassFit(unknown, bardinger, emptyContext);
    expect(fit.missing).toEqual(['character growths', 'skill strengths/weaknesses']);
    // Consensus still scores, so there is an overall score.
    expect(fit.score).not.toBeNull();
  });

  it('rewards personal abilities that match the class', () => {
    const plain = makeCharacter({
      personalAbility: { name: 'Plain', effect: 'Nothing relevant.' },
    });
    const rider = makeCharacter({
      personalAbility: { name: 'Rider', effect: 'Boosts swords while mounted.' },
    });
    expect(scoreClassFit(plain, bardinger, emptyContext).parts.synergy.score).toBe(2.5);
    const synergy = scoreClassFit(rider, bardinger, emptyContext).parts.synergy;
    expect(synergy.score).toBe(4.5);
    expect(synergy.detail[0]).toBe('Rider favours swords and cavalry');
  });
});

describe('rankClassesForCharacter', () => {
  it('ranks reclassable classes, allowed ones first by descending score', () => {
    const fits = rankClassesForCharacter(alexandra, data.classes, emptyContext);
    const rankable = data.classes.filter((c) => !['base', 'enemy'].includes(c.tier));
    expect(fits).toHaveLength(rankable.length);
    const firstBlocked = fits.findIndex((fit) => fit.blocked);
    const allowed = firstBlocked < 0 ? fits : fits.slice(0, firstBlocked);
    if (firstBlocked >= 0) expect(fits.slice(firstBlocked).every((fit) => fit.blocked)).toBe(true);
    const scores = allowed.map((fit) => fit.score ?? -1);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });
});

describe('getExamDifficulty', () => {
  const ranks = data.meta.ranks;
  const exam = (allOf: Record<string, string>, anyOf: Record<string, string>) =>
    makeClass({
      exam: {
        license: null,
        renown: null,
        recommendedLevel: null,
        skillReqs: { allOf, anyOf },
        note: null,
      },
    });

  it('has no difficulty without an exam', () => {
    expect(getExamDifficulty(makeClass({ exam: null }), ranks)).toEqual({
      steps: 0,
      label: 'None',
    });
  });

  it('adds every allOf requirement and the cheapest anyOf one', () => {
    const cost = (rank: string) => ranks.indexOf(rank);
    const result = getExamDifficulty(
      exam({ riding: ranks[2] }, { swords: ranks[5], spears: ranks[3] }),
      ranks,
    );
    expect(result.steps).toBe(cost(ranks[2]) + cost(ranks[3]));
    expect(result.label).toBe(result.steps <= 4 ? 'Easy' : result.steps <= 9 ? 'Moderate' : 'Hard');
  });

  it('labels by total steps', () => {
    expect(getExamDifficulty(exam({ swords: ranks[0] }, {}), ranks).label).toBe('None');
    expect(getExamDifficulty(exam({ swords: ranks[4] }, {}), ranks).label).toBe('Easy');
    expect(getExamDifficulty(exam({ swords: ranks[5] }, {}), ranks).label).toBe('Moderate');
    expect(getExamDifficulty(exam({ swords: ranks[5], axes: ranks[5] }, {}), ranks).label).toBe(
      'Hard',
    );
  });
});
