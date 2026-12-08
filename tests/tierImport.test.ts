import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createPastedSource,
  normalizeName,
  parseTierList,
  type NamedRecord,
} from '../src/pages/TierList/tierImport';

const CHARACTERS: NamedRecord[] = [
  { id: 'sirocco', name: 'Sirocco' },
  { id: 'guzran', name: 'Guzran' },
  { id: 'fabio', name: 'Fabio' },
  { id: 'mu', name: 'Mu' },
  { id: 'peter', name: 'Peter' },
  { id: 'olympia', name: 'Olympia' },
  { id: 'the-blade', name: 'The Blade' },
  { id: 'jose', name: 'José' },
  { id: 'great-knight', name: 'Gwendolyn' },
];

describe('normalizeName', () => {
  it('lower-cases and strips accents, punctuation, parentheticals and a leading "the"', () => {
    expect(normalizeName('José')).toBe('jose');
    expect(normalizeName("**Sirocco's**")).toBe('siroccos');
    expect(normalizeName('Mu (Cai route)')).toBe('mu');
    expect(normalizeName('The Blade')).toBe('blade');
    expect(normalizeName('  Great--Knight  ')).toBe('great knight');
  });
});

describe('parseTierList', () => {
  it('parses one tier per line with comma-separated names', () => {
    const result = parseTierList(
      'S: Sirocco, Guzran\nA+: Fabio, Mu\nA: Peter, Olympia',
      CHARACTERS,
    );
    expect(result.entries).toEqual([
      { name: 'Sirocco', ids: ['sirocco'], letter: 'S' },
      { name: 'Guzran', ids: ['guzran'], letter: 'S' },
      { name: 'Fabio', ids: ['fabio'], letter: 'A+' },
      { name: 'Mu', ids: ['mu'], letter: 'A+' },
      { name: 'Peter', ids: ['peter'], letter: 'A' },
      { name: 'Olympia', ids: ['olympia'], letter: 'A' },
    ]);
    expect(result.unmatched).toEqual([]);
  });

  it('accepts Markdown headings, "tier" suffixes and lower-case letters', () => {
    const text = '## **S tier**\n- Sirocco\n> b tier - Mu / Fabio\n**C**|Peter';
    const result = parseTierList(text, CHARACTERS);
    expect(result.entries.map((entry) => [entry.ids[0], entry.letter])).toEqual([
      ['sirocco', 'S'],
      ['mu', 'B'],
      ['fabio', 'B'],
      ['peter', 'C'],
    ]);
  });

  it('assigns names on following lines to the current tier and strips bullets and numbering', () => {
    const result = parseTierList('A:\n1. Mu\n2) Peter\n• Olympia', CHARACTERS);
    expect(result.entries.map((entry) => entry.name)).toEqual(['Mu', 'Peter', 'Olympia']);
    expect(result.entries.every((entry) => entry.letter === 'A')).toBe(true);
  });

  it('ignores lines before the first tier heading', () => {
    const result = parseTierList('My list!\nSirocco\nS: Mu', CHARACTERS);
    expect(result.entries).toEqual([{ name: 'Mu', ids: ['mu'], letter: 'S' }]);
    expect(result.unmatched).toEqual([]);
  });

  it('splits heading lines on wide gaps and " - "', () => {
    const result = parseTierList('S: Sirocco   Guzran - Mu', CHARACTERS);
    expect(result.entries.map((entry) => entry.ids[0])).toEqual(['sirocco', 'guzran', 'mu']);
  });

  it('matches by id, accents and a trailing plural "s"', () => {
    const result = parseTierList('S: Great-Knight, Jose, Peters, Blade', CHARACTERS);
    expect(result.entries.map((entry) => entry.ids[0])).toEqual([
      'great-knight',
      'jose',
      'peter',
      'the-blade',
    ]);
  });

  it('keeps only the first tier a record appears in', () => {
    const result = parseTierList('S: Mu\nA: Mu, Peter', CHARACTERS);
    expect(result.entries).toEqual([
      { name: 'Mu', ids: ['mu'], letter: 'S' },
      { name: 'Peter', ids: ['peter'], letter: 'A' },
    ]);
  });

  it('reports names it cannot match, with their tier', () => {
    const result = parseTierList('S: Sirocco, Nobody\r\nD: Someone Else', CHARACTERS);
    expect(result.entries).toHaveLength(1);
    expect(result.unmatched).toEqual([
      { name: 'Nobody', letter: 'S' },
      { name: 'Someone Else', letter: 'D' },
    ]);
  });

  it('returns nothing for text without tier headings', () => {
    expect(parseTierList('just some words\n\n', CHARACTERS)).toEqual({
      entries: [],
      unmatched: [],
    });
  });
});

describe('createPastedSource', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('builds an enabled overall source with a "mine-" id from the site name', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-04T10:00:00Z'));
    const parsed = parseTierList('S: Mu', CHARACTERS);
    const source = createPastedSource({
      site: 'r/FireEmblem, u/someone',
      url: 'https://example.com',
      kind: 'character',
      weight: 0.5,
      parsed,
    });
    expect(source).toEqual({
      id: `mine-r-fireemblem-u-someone-${Date.now().toString(36)}`,
      focus: 'overall',
      site: 'r/FireEmblem, u/someone',
      url: 'https://example.com',
      date: '2026-03-04',
      kind: 'character',
      weight: 0.5,
      enabled: true,
      difficulty: null,
      phase: null,
      gameVersion: null,
      notes: 'Added by you from a pasted list.',
      entries: parsed.entries,
      bestClassVotes: [],
    });
  });

  it('falls back to "custom" in the id and keeps an explicit date', () => {
    const source = createPastedSource({
      site: '!!!',
      url: '',
      date: '2025-01-01',
      kind: 'class',
      weight: 1,
      parsed: { entries: [], unmatched: [] },
    });
    expect(source.id).toMatch(/^mine-custom-[0-9a-z]+$/);
    expect(source.date).toBe('2025-01-01');
  });
});
