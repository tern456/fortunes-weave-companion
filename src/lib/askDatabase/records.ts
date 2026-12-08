/**
 * Record access for "Ask the database": which parts of the game data count as collections,
 * spoiler parts, record labels, fetching one record with later-part details hidden, and the
 * collection listing.
 */

/** Any game-data record: an object with an `id`. Other fields are read loosely. */
export type DbRecord = { id: unknown } & Record<string, unknown>;

/** Collection name -> its records. */
export type Collections = Record<string, DbRecord[]>;

/** Longest record (as JSON) handed to the model; longer ones are cut. */
export const MAX_RECORD_CHARS = 9000;

/** Sources kept when a record is too long. */
const SOURCES_KEPT_WHEN_LONG = 3;

/** Fields listed per collection by `listCollections`. */
const MAX_LISTED_FIELDS = 25;

/** Text that replaces a nested object belonging to a later part. */
export const HIDDEN_PLACEHOLDER = '[hidden: later part]';

const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object';

/**
 * The collections in the data: every top-level array whose first element is an object with an
 * `id`. Keys keep the data's own order.
 */
export function collectionsOf(data: object | null | undefined): Collections {
  const out: Collections = {};
  if (!data) return out;
  for (const [key, value] of Object.entries(data)) {
    if (Array.isArray(value) && value.length && isObject(value[0]) && value[0].id != null) {
      out[key] = value as DbRecord[];
    }
  }
  return out;
}

/** The story part a record belongs to (`spoiler.part`), 1 when it has none. */
export function partOf(record: unknown): number {
  if (!isObject(record)) return 1;
  const spoiler = record.spoiler;
  return isObject(spoiler) && typeof spoiler.part === 'number' ? spoiler.part : 1;
}

/** A record's display name: `name`, else `title`, else its id. */
export function recordLabel(record: DbRecord): string {
  // Names and titles are strings in the game data (the schemas require them).
  return (record.name || record.title || String(record.id)) as string;
}

export type GetRecordResult =
  | { error: string }
  | { hidden: true; reason: string }
  | { record: string; truncated: true }
  | { record: unknown };

/**
 * One record by collection and id, as the reader at `part` may see it: a record from a later
 * part is withheld entirely, nested objects with a later `part` are replaced by
 * `HIDDEN_PLACEHOLDER`, portraits are dropped, and the JSON is capped at `MAX_RECORD_CHARS`
 * (first by keeping only three sources, then by cutting the JSON text).
 */
export function getRecord(
  collections: Collections,
  collection: unknown,
  id: unknown,
  part: number,
): GetRecordResult {
  const key = String(collection);
  const records = Object.hasOwn(collections, key) ? collections[key] : undefined;
  if (!records) return { error: 'Unknown collection. Call list_collections.' };
  const record = records.find((candidate) => String(candidate.id) === String(id));
  if (!record) return { error: `No record with that id in ${key}.` };
  if (partOf(record) > part) {
    return {
      hidden: true,
      reason: `This record belongs to Part ${partOf(record)} and the reader has only reached Part ${part}. Reveal nothing about it.`,
    };
  }
  const copy: unknown = JSON.parse(
    JSON.stringify(record, (fieldKey: string, value: unknown) => {
      if (fieldKey === 'portrait') return undefined;
      if (
        fieldKey !== 'spoiler' &&
        isObject(value) &&
        !Array.isArray(value) &&
        typeof value.part === 'number' &&
        value.part > part
      ) {
        return HIDDEN_PLACEHOLDER;
      }
      return value;
    }),
  );
  if (JSON.stringify(copy).length > MAX_RECORD_CHARS && isObject(copy) && copy.sources) {
    const sources = copy.sources;
    if (Array.isArray(sources) || typeof sources === 'string') {
      copy.sources = sources.slice(0, SOURCES_KEPT_WHEN_LONG);
    }
  }
  const json = JSON.stringify(copy);
  if (json.length > MAX_RECORD_CHARS) {
    return { record: json.slice(0, MAX_RECORD_CHARS), truncated: true };
  }
  return { record: copy };
}

export interface CollectionSummary {
  collection: string;
  /** Records the reader at this part may see. */
  visibleRecords: number;
  /** The first record's field names (at most 25). */
  fields: string[];
}

/** Every collection with its visible record count and field names. */
export function listCollections(
  collections: Collections,
  part: number,
): { collections: CollectionSummary[] } {
  return {
    collections: Object.entries(collections).map(([collection, records]) => ({
      collection,
      visibleRecords: records.filter((record) => partOf(record) <= part).length,
      fields: Object.keys(records[0]).slice(0, MAX_LISTED_FIELDS),
    })),
  };
}
