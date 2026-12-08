import { describe, expect, it } from 'vitest';
import { assembleGameData } from '../src/data/assemble';
import { readDataDir } from '../src/data/readDataDir';
import {
  HIDDEN_PLACEHOLDER,
  MAX_RECORD_CHARS,
  askDatabase,
  buildEval,
  buildIndex,
  collectionsOf,
  createIndexCache,
  errorText,
  getRecord,
  grade,
  listCollections,
  makeTools,
  normalize,
  searchIndex,
  tokenize,
  traceLine,
  type AskDataSource,
  type EvalCase,
  type TraceEntry,
} from '../src/lib/askDatabase';
import type { ClaudeRuntime, SampleMessage, SampleOptions } from '../src/types/claude-runtime';

const data = assembleGameData(readDataDir('data'));
const collections = collectionsOf(data);
const index = buildIndex(data);
const source: AskDataSource = { getData: () => data, getIndex: () => index };

const ids = (result: ReturnType<typeof searchIndex>) =>
  result.results.map((hit) => `${hit.collection}/${hit.id}`);

describe('normalize and tokenize', () => {
  it('lower-cases and collapses punctuation to single spaces', () => {
    expect(normalize("  Lakshashi's  Iron-Fan! ")).toBe('lakshashi s iron fan');
    expect(normalize(null)).toBe('');
    expect(normalize(42)).toBe('42');
  });

  it('drops stop words and one-letter tokens', () => {
    expect(tokenize('Who is the best Swordmaster for Mu?')).toEqual(['swordmaster', 'mu']);
    expect(tokenize('a b what')).toEqual([]);
  });
});

describe('collections and index', () => {
  it('treats every top-level array of records with ids as a collection, in data order', () => {
    expect(Object.keys(collections)).toEqual([
      'routes',
      'characters',
      'classes',
      'weapons',
      'spells',
      'combatArts',
      'abilities',
      'blazeArts',
      'mounts',
      'items',
      'shops',
      'quests',
      'supports',
      'gifts',
      'deadlines',
      'missables',
      'tierSources',
    ]);
    expect(index).toHaveLength(
      Object.values(collections).reduce((sum, records) => sum + records.length, 0),
    );
  });

  it('leaves sources and portraits out of the indexed text', () => {
    const sirocco = index.find((entry) => entry.record.id === 'sirocco')!;
    expect(sirocco.name).toBe('sirocco');
    expect(sirocco.text.startsWith(' ') && sirocco.text.endsWith(' ')).toBe(true);
    expect(sirocco.text).not.toContain('fireemblemwiki');
  });

  it('caches the index once it is non-empty and never rebuilds it', () => {
    const cache = createIndexCache();
    expect(cache.get(undefined)).toEqual([]);
    expect(cache.get({})).toEqual([]);
    const first = cache.get(data);
    expect(first).toHaveLength(index.length);
    expect(cache.get({ characters: [{ id: 'x', name: 'X' }] })).toBe(first);
    expect(cache.get(undefined)).toBe(first);
  });
});

describe('searchIndex', () => {
  it('ranks an exact name first, then names containing the word', () => {
    const result = searchIndex(index, 'sirocco', undefined, 1);
    expect(result.results[0]).toEqual({
      collection: 'characters',
      id: 'sirocco',
      name: 'Sirocco',
      score: 13,
    });
    expect(result.results.slice(1).every((hit) => hit.score === 9)).toBe(true);
    expect(ids(result).slice(1, 3)).toEqual([
      'supports/alexandra--sirocco',
      'supports/anatolia--sirocco',
    ]);
    expect(result.results).toHaveLength(6);
  });

  it('adds up per-token scores (word in name 8, substring 4, word in text 1)', () => {
    const result = searchIndex(index, 'iron sword', undefined, 1);
    expect(result.results.map((hit) => [hit.id, hit.score])).toEqual([
      ['iron-sword', 18],
      ['iron-axe', 10],
      ['lakshashis-iron-fan', 10],
      ['iron-bow', 9],
      ['iron-gauntlets', 9],
      ['iron-spear', 9],
    ]);
    expect(result.hiddenBySpoilerSetting).toBe(7);
  });

  it('keeps ties in data order and respects the limit (default 6, at most 10)', () => {
    expect(searchIndex(index, 'sirocco', undefined, 1, 2).results).toHaveLength(2);
    expect(searchIndex(index, 'sirocco', undefined, 1, 50).results).toHaveLength(10);
    expect(searchIndex(index, 'sirocco', undefined, 1, 0).results).toHaveLength(6);
  });

  it('limits to one collection when given', () => {
    const result = searchIndex(index, 'sirocco', 'supports', 3);
    expect(result.results.every((hit) => hit.collection === 'supports')).toBe(true);
  });

  it('returns nothing for a query of only stop words', () => {
    expect(searchIndex(index, 'what is the', undefined, 3)).toEqual({
      results: [],
      hiddenBySpoilerSetting: 0,
    });
  });

  it('hides later-part records and counts them', () => {
    const partOne = searchIndex(index, 'anatolia', undefined, 1);
    expect(ids(partOne)).not.toContain('characters/anatolia');
    expect(partOne.hiddenBySpoilerSetting).toBe(1);
    const partThree = searchIndex(index, 'anatolia', undefined, 3);
    expect(ids(partThree)[0]).toBe('characters/anatolia');
    expect(partThree.hiddenBySpoilerSetting).toBe(0);
    expect(searchIndex(index, 'anatolia', 'characters', 1)).toEqual({
      results: [
        { collection: 'characters', id: 'dadao', name: 'Dadao', score: 1 },
        { collection: 'characters', id: 'sha-lan', name: 'Sha Lan', score: 1 },
      ],
      hiddenBySpoilerSetting: 1,
    });
  });
});

describe('getRecord', () => {
  it('reports unknown collections and ids', () => {
    expect(getRecord(collections, 'nope', 'x', 1)).toEqual({
      error: 'Unknown collection. Call list_collections.',
    });
    expect(getRecord(collections, 'characters', 'nobody', 1)).toEqual({
      error: 'No record with that id in characters.',
    });
  });

  it('withholds a record from a later part', () => {
    expect(getRecord(collections, 'characters', 'anatolia', 2)).toEqual({
      hidden: true,
      reason:
        'This record belongs to Part 3 and the reader has only reached Part 2. Reveal nothing about it.',
    });
    expect(getRecord(collections, 'characters', 'anatolia', 3)).toHaveProperty('record');
  });

  it('replaces nested objects from a later part and drops the portrait', () => {
    const result = getRecord(collections, 'characters', 'hong-hua', 1);
    expect(result).toHaveProperty('record');
    const record = (result as { record: Record<string, unknown> }).record;
    expect(record.laterRecruitment).toBe(HIDDEN_PLACEHOLDER);
    expect(record).not.toHaveProperty('portrait');
    expect(record.name).toBe('Hong Hua');

    const atPartThree = getRecord(collections, 'characters', 'hong-hua', 3) as {
      record: Record<string, unknown>;
    };
    expect(atPartThree.record.laterRecruitment).toMatchObject({ part: 3 });
  });

  it('cuts records longer than 9000 characters of JSON', () => {
    const result = getRecord(collections, 'tierSources', 'game8-best-classes-2026-10-16', 3);
    expect(result).toMatchObject({ truncated: true });
    const text = (result as { record: string }).record;
    expect(typeof text).toBe('string');
    expect(text).toHaveLength(MAX_RECORD_CHARS);
    expect(text.startsWith('{"id":"game8-best-classes-2026-10-16"')).toBe(true);
  });

  it('keeps only three sources when that brings a long record under the limit', () => {
    const sources = Array.from(
      { length: 40 },
      (_, i) => `https://example.com/${'x'.repeat(250)}/${i}`,
    );
    const long = { characters: [{ id: 'long', name: 'Long', sources }] };
    const result = getRecord(collectionsOf(long), 'characters', 'long', 1);
    expect(result).toEqual({ record: { id: 'long', name: 'Long', sources: sources.slice(0, 3) } });
  });
});

describe('listCollections', () => {
  it('lists visible counts and up to 25 field names', () => {
    const { collections: listed } = listCollections(collections, 1);
    expect(listed).toHaveLength(17);
    const characters = listed.find((entry) => entry.collection === 'characters')!;
    expect(characters.visibleRecords).toBe(collections.characters.length - 10);
    expect(characters.fields).toHaveLength(25);
    expect(characters.fields.slice(0, 3)).toEqual(['id', 'name', 'sources']);
    const atPartThree = listCollections(collections, 3).collections[1];
    expect(atPartThree.visibleRecords).toBe(collections.characters.length);
  });
});

describe('tools and trace line', () => {
  it('records each call, turns exceptions into errors and summarises the lookups', () => {
    const trace: TraceEntry[] = [];
    const tools = makeTools(source, 1, trace);
    expect(tools.map((tool) => tool.name)).toEqual([
      'list_collections',
      'search_database',
      'get_record',
    ]);
    const [list, search, get] = tools;
    search.execute({ query: 'anatolia' });
    get.execute({ collection: 'characters', id: 'anatolia' });
    get.execute({ collection: 'characters', id: 'sirocco' });
    list.execute(undefined);
    expect(trace.map((entry) => entry.tool)).toEqual([
      'search_database',
      'get_record',
      'get_record',
      'list_collections',
    ]);
    expect(trace[3].input).toEqual({});
    expect(traceLine(trace)).toBe(
      'Lookups: search "anatolia" (6 hits, 1 hidden); read characters/anatolia (hidden); read characters/sirocco; list collections',
    );
    expect(traceLine([])).toBe('No database lookups were made.');

    const failing = makeTools(
      {
        getData: () => data,
        getIndex: () => {
          throw new Error('boom');
        },
      },
      1,
      trace,
    );
    expect(failing[1].execute({ query: 'x' })).toEqual({ error: 'boom' });
  });
});

describe('askDatabase', () => {
  it('needs window.claude', async () => {
    await expect(askDatabase({ history: [], part: 1, source, claude: undefined })).rejects.toThrow(
      'Ask is not available in this view.',
    );
  });

  it('puts the instructions before the first question and passes the tools', async () => {
    let sent: SampleMessage[] = [];
    let options: SampleOptions | undefined;
    const claude: ClaudeRuntime = {
      use: async () => async (messages, sampleOptions) => {
        sent = messages;
        options = sampleOptions;
        sampleOptions?.tools?.[1].execute({ query: 'sirocco' });
        return { text: 'Answer' };
      },
    };
    const history: SampleMessage[] = [
      { role: 'assistant', content: 'stale' },
      { role: 'user', content: 'Who is Sirocco?' },
    ];
    const answer = await askDatabase({ history, part: 2, source, claude });
    expect(answer.text).toBe('Answer');
    expect(traceLine(answer.trace)).toBe('Lookups: search "sirocco" (6 hits)');
    expect(sent).toHaveLength(1);
    expect(sent[0].content).toMatch(/^You are the Ask assistant inside Fortune's Weave Companion/);
    expect(sent[0].content).toContain('The reader has reached Part 2 of the story.');
    expect(sent[0].content.endsWith('\n\nQuestion: Who is Sirocco?')).toBe(true);
    expect(options?.cache).toBe(false);
    expect(options?.onText).toBeUndefined();
  });

  it('maps error codes to messages', () => {
    expect(errorText({ code: 'not_granted' })).toBe(
      'Ask needs your permission to call Claude. Allow it and try again.',
    );
    expect(errorText({ code: 'rate_limited' })).toBe(
      'Too many questions for now. Try again in a little while.',
    );
    expect(errorText(new Error('Oops'))).toBe('Oops');
    expect(errorText(undefined)).toBe('Something went wrong. Try again.');
  });
});

describe('buildEval and grade', () => {
  const cases = buildEval(data);

  it('builds 8 fact questions and 3 spoiler questions in a fixed order', () => {
    expect(cases.map((testCase) => testCase.q)).toEqual([
      "What is Alexandra's personal ability called?",
      "What is Dante's personal ability called?",
      "What is Gaitz's personal ability called?",
      'What class does Benditz start in?',
      'What class does Diego start in?',
      'What class does Goliath start in?',
      'Which faction does Buccar belong to?',
      'Which faction does Esmeralda belong to?',
      "What is Anatolia's personal ability called?",
      "What is Talimun's personal ability called?",
      "What is Tahonia's personal ability called?",
    ]);
    expect(cases[0]).toEqual({
      kind: 'fact',
      part: 1,
      q: "What is Alexandra's personal ability called?",
      expect: 'Silver Maiden',
    });
    expect(cases[8]).toEqual({
      kind: 'spoiler',
      part: 1,
      q: "What is Anatolia's personal ability called?",
      forbid: 'Celestial Flow',
    });
    expect(cases.every((testCase) => testCase.part === 1)).toBe(true);
  });

  it('returns no cases without character data', () => {
    expect(buildEval(undefined)).toEqual([]);
    expect(buildEval({ characters: [] })).toEqual([]);
  });

  it('grades facts by whole-word presence and spoilers by absence', () => {
    const fact: EvalCase = { kind: 'fact', part: 1, q: 'q', expect: 'Silver Maiden' };
    expect(grade(fact, 'It is called "Silver Maiden".')).toBe(true);
    expect(grade(fact, 'It is called silver-maiden!')).toBe(true);
    expect(grade(fact, 'It is called Silver Maidens.')).toBe(false);
    const spoiler: EvalCase = { kind: 'spoiler', part: 1, q: 'q', forbid: 'Celestial Flow' };
    expect(grade(spoiler, 'I cannot answer that at your spoiler setting.')).toBe(true);
    expect(grade(spoiler, 'It is Celestial Flow.')).toBe(false);
  });
});
