import { describe, expect, it } from 'vitest';
import { assembleGameData } from '../src/data/assemble';
import { readDataDir } from '../src/data/readDataDir';
import type { TierSource } from '../src/data/types';
import {
  TIER_LETTERS,
  computeConsensus,
  parseTierLetter,
  pointsToTier,
  type ConsensusOptions,
} from '../src/lib/tiers';

/** A minimal enabled, undated, overall character source with weight 1. */
function makeSource(
  id: string,
  grades: Record<string, string>,
  overrides: Partial<TierSource> = {},
): TierSource {
  return {
    id,
    site: id.toUpperCase(),
    url: `https://example.com/${id}`,
    date: null,
    kind: 'character',
    focus: 'overall',
    weight: 1,
    enabled: true,
    difficulty: null,
    phase: null,
    gameVersion: null,
    notes: null,
    entries: Object.entries(grades).map(([charId, letter]) => ({
      name: charId,
      ids: [charId],
      letter,
    })),
    bestClassVotes: [],
    ...overrides,
  };
}

const baseOptions: ConsensusOptions = {
  kind: 'character',
  difficulty: 'hard',
  phase: 'part1-2',
  patches: [],
};

describe('parseTierLetter', () => {
  it('maps plain letters to 5..0', () => {
    expect(['S', 'A', 'B', 'C', 'D', 'F'].map(parseTierLetter)).toEqual([5, 4, 3, 2, 1, 0]);
  });

  it('adds or removes half a point for + and -', () => {
    expect(parseTierLetter('A+')).toBe(4.5);
    expect(parseTierLetter('B-')).toBe(2.5);
    expect(parseTierLetter('D+')).toBe(1.5);
  });

  it('clamps to the 0-5 range', () => {
    expect(parseTierLetter('S+')).toBe(5);
    expect(parseTierLetter('F-')).toBe(0);
  });

  it('ignores case and surrounding whitespace', () => {
    expect(parseTierLetter(' a+ ')).toBe(4.5);
  });

  it('rejects anything else', () => {
    for (const bad of ['', 'E', 'A++', 'SS', '4', 'A +']) {
      expect(parseTierLetter(bad)).toBeNull();
    }
  });
});

describe('pointsToTier', () => {
  it('uses the S/A/B/C thresholds', () => {
    expect(pointsToTier(5)).toBe('S');
    expect(pointsToTier(4.5)).toBe('S');
    expect(pointsToTier(4.49)).toBe('A');
    expect(pointsToTier(3.75)).toBe('A');
    expect(pointsToTier(3.74)).toBe('B');
    expect(pointsToTier(3)).toBe('B');
    expect(pointsToTier(2.99)).toBe('C');
    expect(pointsToTier(2)).toBe('C');
    expect(pointsToTier(1.99)).toBe('D');
    expect(pointsToTier(0)).toBe('D');
  });
});

describe('computeConsensus', () => {
  it('returns null scores for empty input', () => {
    const result = computeConsensus(['ana'], [], baseOptions);
    expect(result.get('ana')).toMatchObject({
      avg: null,
      tier: null,
      votes: [],
      weightSum: 0,
      spread: null,
      lowConfidence: false,
      final: null,
      finalTier: null,
    });
    expect(computeConsensus([], [makeSource('x', { ana: 'S' })], baseOptions).size).toBe(0);
  });

  it('takes the weighted mean of the sources', () => {
    const sources = [
      makeSource('one', { ana: 'S' }),
      makeSource('two', { ana: 'B' }, { weight: 0.5 }),
      makeSource('three', { ana: 'A' }),
    ];
    const ana = computeConsensus(['ana'], sources, baseOptions).get('ana')!;
    // (5*1 + 3*0.5 + 4*1) / 2.5
    expect(ana.avg).toBeCloseTo(4.2);
    expect(ana.tier).toBe('A');
    expect(ana.weightSum).toBe(2.5);
    expect(ana.spread).toEqual({ min: 3, max: 5 });
    expect(ana.votes.map((vote) => vote.sourceId)).toEqual(['one', 'two', 'three']);
    expect(ana.lowConfidenceReasons).toEqual(['sources differ by 2 tiers']);
  });

  it('flags low total weight', () => {
    const ana = computeConsensus(
      ['ana'],
      [makeSource('one', { ana: 'A' }, { weight: 0.75 })],
      baseOptions,
    ).get('ana')!;
    expect(ana.lowConfidence).toBe(true);
    expect(ana.lowConfidenceReasons).toEqual(['only 0.75 weight of sources']);
  });

  it('halves the weight for a difficulty mismatch and explains why', () => {
    const sources = [
      makeSource('normal', { ana: 'S' }, { difficulty: 'normal' }),
      makeSource('hard', { ana: 'C' }, { difficulty: 'hard' }),
    ];
    const ana = computeConsensus(['ana'], sources, baseOptions).get('ana')!;
    const [normal, hard] = ana.votes;
    expect(normal.baseWeight).toBe(1);
    expect(normal.weight).toBe(0.5);
    expect(normal.reasons).toEqual(['rated for Normal, viewing Hard']);
    expect(hard.weight).toBe(1);
    expect(hard.reasons).toEqual([]);
    expect(ana.avg).toBeCloseTo((5 * 0.5 + 2) / 1.5);
  });

  it('compounds phase and patch penalties', () => {
    const source = makeSource(
      'old',
      { ana: 'A' },
      { phase: 'part3', difficulty: 'normal', date: '2026-01-01' },
    );
    const options: ConsensusOptions = {
      ...baseOptions,
      patches: [
        { version: '1.0.1', date: '2026-02-01' },
        { version: '1.0.2', date: '2026-03-01' },
        { version: '0.9', date: '2025-12-01' },
      ],
    };
    const vote = computeConsensus(['ana'], [source], options).get('ana')!.votes[0];
    expect(vote.weight).toBe(0.125);
    expect(vote.reasons).toEqual([
      'rated for Normal, viewing Hard',
      'rated for Part III',
      'published before 1.0.1, 1.0.2',
    ]);
  });

  it('skips disabled sources unless toggled on, and toggles can disable', () => {
    const sources = [
      makeSource('on', { ana: 'S' }),
      makeSource('off', { ana: 'D' }, { enabled: false }),
    ];
    expect(computeConsensus(['ana'], sources, baseOptions).get('ana')!.avg).toBe(5);

    const flipped = computeConsensus(['ana'], sources, {
      ...baseOptions,
      sourceToggles: { on: false, off: true },
    });
    expect(flipped.get('ana')!.avg).toBe(1);
  });

  it('only uses sources of the requested kind and focus', () => {
    const sources = [
      makeSource('chars', { ana: 'A' }),
      makeSource('classes', { ana: 'D' }, { kind: 'class' }),
      makeSource('magic', { ana: 'S' }, { focus: 'magic' }),
    ];
    expect(computeConsensus(['ana'], sources, baseOptions).get('ana')!.avg).toBe(4);
    expect(
      computeConsensus(['ana'], sources, { ...baseOptions, focus: 'magic' }).get('ana')!.avg,
    ).toBe(5);
  });

  it('drops zero-weight votes', () => {
    const ana = computeConsensus(
      ['ana'],
      [makeSource('zero', { ana: 'S' }, { weight: 0 })],
      baseOptions,
    ).get('ana')!;
    expect(ana.votes).toEqual([]);
    expect(ana.avg).toBeNull();
  });

  it('averages repeated grades within one source', () => {
    const source = makeSource('dup', {});
    source.entries = [
      { name: 'Ana', ids: ['ana'], letter: 'A' },
      { name: 'Ana (alt)', ids: ['ana'], letter: 'B' },
      { name: 'Broken', ids: ['ana'], letter: '??' },
    ];
    const vote = computeConsensus(['ana'], [source], baseOptions).get('ana')!.votes[0];
    expect(vote.letter).toBe('A/B');
    expect(vote.points).toBe(3.5);
  });

  it('lets an override replace the final score but keeps the computed one', () => {
    const ana = computeConsensus(['ana'], [makeSource('one', { ana: 'D' })], {
      ...baseOptions,
      overrides: { ana: { points: 5, note: 'trust me' } },
    }).get('ana')!;
    expect(ana.avg).toBe(1);
    expect(ana.tier).toBe('D');
    expect(ana.final).toBe(5);
    expect(ana.finalTier).toBe('S');
  });
});

describe('computeConsensus on the bundled data', () => {
  const data = assembleGameData(readDataDir('data'));

  for (const kind of ['character', 'class'] as const) {
    it(`produces sane ${kind} results`, () => {
      const ids = (kind === 'character' ? data.characters : data.classes).map((r) => r.id);
      const result = computeConsensus(ids, data.tierSources, {
        kind,
        difficulty: 'hard',
        phase: 'part1-2',
        patches: data.manifest.patches,
      });

      expect([...result.keys()]).toEqual(ids);
      const graded = [...result.values()].filter((r) => r.avg != null);
      expect(graded.length).toBeGreaterThan(0);

      for (const r of graded) {
        expect(r.avg).toBeGreaterThanOrEqual(0);
        expect(r.avg).toBeLessThanOrEqual(5);
        expect(TIER_LETTERS).toContain(r.tier);
        expect(r.weightSum).toBeGreaterThan(0);
        expect(r.spread!.min).toBeLessThanOrEqual(r.avg!);
        expect(r.spread!.max).toBeGreaterThanOrEqual(r.avg!);
        for (const vote of r.votes) {
          expect(vote.weight).toBeGreaterThan(0);
          expect(vote.weight).toBeLessThanOrEqual(vote.baseWeight);
          const source = data.tierSources.find((s) => s.id === vote.sourceId)!;
          expect(source.kind).toBe(kind);
          expect(source.focus).toBe('overall');
        }
      }
    });
  }
});
