import { describe, expect, it } from 'vitest';
import { assembleGameData } from '../src/data/assemble';
import { readDataDir } from '../src/data/readDataDir';
import { buildSearchIndex, matchScore, rankSearchResults, type SearchDoc } from '../src/lib/search';

const doc = (name: string, keys: string[] = [], keyWeight?: number): SearchDoc => ({
  type: 'character',
  id: name.toLowerCase(),
  name,
  keys,
  keyWeight,
  hint: 'Character',
});

describe('matchScore', () => {
  it('returns 0 for an empty query', () => {
    expect(matchScore('', 'Anything')).toBe(0);
  });

  it('scores an exact match 100, ignoring case, accents and apostrophes', () => {
    expect(matchScore('eshmel', 'Eshmel')).toBe(100);
    expect(matchScore('elise', 'Élise')).toBe(100);
    expect(matchScore('kurts', 'Kurt’s')).toBe(100);
  });

  it('ranks prefix > word prefix > substring > fuzzy', () => {
    const prefix = matchScore('sir', 'Sirocco');
    const word = matchScore('sword', 'Royal Sword');
    const substring = matchScore('occ', 'Sirocco');
    const fuzzy = matchScore('srcc', 'Sirocco');
    expect(prefix).toBe(80 - 4 / 2);
    expect(word).toBe(60);
    expect(substring).toBe(45 - 3);
    expect(fuzzy).toBe(30 - 2 * 2);
    expect(prefix).toBeGreaterThan(word);
    expect(word).toBeGreaterThan(substring);
    expect(substring).toBeGreaterThan(fuzzy);
  });

  it('splits words on spaces, hyphens and slashes', () => {
    expect(matchScore('lance', 'Chosen-Lance')).toBe(60);
    expect(matchScore('lance', 'Sword/Lance')).toBe(60);
  });

  it('returns 0 when the letters are not all present in order', () => {
    expect(matchScore('xyz', 'Sirocco')).toBe(0);
    expect(matchScore('os', 'Sirocco')).toBe(0);
  });

  it('never lets a fuzzy match fall below 1', () => {
    expect(matchScore('ab', `a${'x'.repeat(40)}b`)).toBe(1);
  });
});

describe('rankSearchResults', () => {
  const docs = [doc('Sirocco'), doc('Orchel', ['Sun Blessing']), doc('Siren'), doc('Basil')];

  it('returns nothing for a blank query', () => {
    expect(rankSearchResults(docs, '   ')).toEqual([]);
  });

  it('sorts by score, then by name', () => {
    const names = rankSearchResults(docs, 'si').map((r) => r.doc.name);
    // Siren (shorter prefix) beats Sirocco; Basil matches as a substring; Orchel only
    // fuzzily through its key ("Sun BlessIng").
    expect(names).toEqual(['Siren', 'Sirocco', 'Basil', 'Orchel']);
    const tied = rankSearchResults([doc('Cara'), doc('Bara')], 'ara');
    expect(tied.map((r) => r.doc.name)).toEqual(['Bara', 'Cara']);
    expect(tied[0].score).toBe(tied[1].score);
  });

  it('matches keys at a reduced weight and reports which string matched', () => {
    const [hit] = rankSearchResults(docs, 'sun blessing');
    expect(hit.doc.name).toBe('Orchel');
    expect(hit.matched).toBe('Sun Blessing');
    expect(hit.score).toBeCloseTo(90);
  });

  it('honours a custom key weight', () => {
    const [hit] = rankSearchResults([doc('Fire', ['Black Magic'], 0.5)], 'black magic');
    expect(hit.score).toBe(50);
  });

  it('respects the limit', () => {
    const many = Array.from({ length: 20 }, (_, i) => doc(`Unit ${i}`));
    expect(rankSearchResults(many, 'unit')).toHaveLength(12);
    expect(rankSearchResults(many, 'unit', 3)).toHaveLength(3);
  });
});

describe('buildSearchIndex on the bundled data', () => {
  const data = assembleGameData(readDataDir('data'));
  const index = buildSearchIndex(data);

  it('indexes every searchable record', () => {
    const expected =
      data.characters.length +
      data.classes.length +
      data.weapons.length +
      data.spells.length +
      data.combatArts.length +
      data.items.length +
      data.quests.length +
      data.meta.skills.length;
    expect(index).toHaveLength(expected);
  });

  it('finds a character by exact name first', () => {
    const character = data.characters[0];
    const [first] = rankSearchResults(index, character.name);
    expect(first.score).toBe(100);
    expect(first.doc.name.toLowerCase()).toBe(character.name.toLowerCase());
  });
});
