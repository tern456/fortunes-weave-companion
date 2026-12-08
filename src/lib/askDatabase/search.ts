/**
 * Keyword search for "Ask the database": normalising and tokenising text, the index over every
 * collection, and the scoring that ranks matches.
 */
import { collectionsOf, partOf, recordLabel, type DbRecord } from './records';

/** Words too common to search for. */
const STOP_WORDS = new Set([
  'the',
  'what',
  'is',
  'are',
  'does',
  'do',
  'of',
  'in',
  'to',
  'and',
  'or',
  'for',
  'who',
  'which',
  'how',
  'can',
  'with',
  'on',
  'at',
  'it',
  'an',
  'has',
  'have',
  'get',
  'best',
  'good',
  'me',
  'my',
  'called',
  'when',
  'where',
]);

/** Points per query token. */
const SCORE = {
  /** The whole name equals the token. */
  exactName: 12,
  /** The token is a whole word of the name. */
  nameWord: 8,
  /** The token appears inside the name. */
  nameSubstring: 4,
  /** The token is a whole word anywhere in the record. */
  textWord: 1,
};

/** Results returned when no limit is given, and the most ever returned. */
const DEFAULT_LIMIT = 6;
const MAX_LIMIT = 10;

/** Lower-cases and turns every run of non-alphanumerics into one space. */
export function normalize(value: unknown): string {
  return String(value == null ? '' : value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** The searchable words of a query: normalised, longer than one letter, no stop words. */
export function tokenize(value: unknown): string[] {
  return normalize(value)
    .split(' ')
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

export interface IndexEntry {
  collection: string;
  record: DbRecord;
  /** The normalised label. */
  name: string;
  /** The normalised JSON of the record (without sources and portrait), padded with spaces. */
  text: string;
}

/** Indexes every record of every collection in the data. */
export function buildIndex(data: object | null | undefined): IndexEntry[] {
  const entries: IndexEntry[] = [];
  for (const [collection, records] of Object.entries(collectionsOf(data))) {
    for (const record of records) {
      const json = JSON.stringify(record, (key: string, value: unknown) =>
        key === 'sources' || key === 'portrait' ? undefined : value,
      );
      entries.push({
        collection,
        record,
        name: normalize(recordLabel(record)),
        text: ` ${normalize(json)} `,
      });
    }
  }
  return entries;
}

export interface IndexCache {
  /** The index, built from `data` the first time it comes out non-empty, then never rebuilt. */
  get(data: object | null | undefined): IndexEntry[];
}

/** An index that is kept once it has entries (later data changes don't rebuild it). */
export function createIndexCache(): IndexCache {
  let cached: IndexEntry[] | null = null;
  return {
    get(data) {
      if (cached) return cached;
      const entries = buildIndex(data);
      if (entries.length) cached = entries;
      return entries;
    },
  };
}

export interface SearchHit {
  collection: string;
  id: string;
  name: string;
  score: number;
}

export interface SearchResult {
  results: SearchHit[];
  /** Matching records left out because they belong to a later part. */
  hiddenBySpoilerSetting: number;
}

/** Scores one index entry against the query tokens. */
function scoreEntry(entry: IndexEntry, tokens: string[]): number {
  let score = 0;
  for (const token of tokens) {
    if (entry.name === token) score += SCORE.exactName;
    else if (` ${entry.name} `.includes(` ${token} `)) score += SCORE.nameWord;
    else if (entry.name.includes(token)) score += SCORE.nameSubstring;
    if (entry.text.includes(` ${token} `)) score += SCORE.textWord;
  }
  return score;
}

/**
 * Searches the index, best first. `collection` (when truthy) limits the search to one
 * collection; matches from parts after `part` are counted but not returned.
 */
export function searchIndex(
  index: IndexEntry[],
  query: unknown,
  collection: unknown,
  part: number,
  limit?: unknown,
): SearchResult {
  const tokens = tokenize(query);
  const scored: { score: number; entry: IndexEntry }[] = [];
  let hidden = 0;
  for (const entry of index) {
    if (collection && entry.collection !== collection) continue;
    const score = scoreEntry(entry, tokens);
    if (score <= 0) continue;
    if (partOf(entry.record) > part) {
      hidden++;
      continue;
    }
    scored.push({ score, entry });
  }
  scored.sort((a, b) => b.score - a.score);
  const count = Math.min(Number(limit || DEFAULT_LIMIT), MAX_LIMIT);
  return {
    results: scored.slice(0, count).map(({ score, entry }) => ({
      collection: entry.collection,
      id: String(entry.record.id),
      name: recordLabel(entry.record),
      score,
    })),
    hiddenBySpoilerSetting: hidden,
  };
}
