/**
 * Helpers the assistant's tools use to look up records by a model-supplied id, respect the
 * spoiler shield, and build citations and trimmed result objects.
 */
import type { Spoiler } from '../../data/types';
import { isSpoilerHidden } from '../spoilers';
import type { AssistantContext, Citation, ToolResult } from './types';

/** Thrown by a tool for bad input; the runner turns it into an `{ ok: false, error }` result. */
export class ToolInputError extends Error {}

/** A record that can be cited (any game-data record). */
interface CitableRecord {
  id: string;
  sources?: string[];
  verified?: boolean;
}

/** Citations for the given records, skipping missing ones. */
export const citationsFor = (...records: (CitableRecord | null | undefined)[]): Citation[] =>
  records
    .filter((record): record is CitableRecord => !!record)
    .map((record) => ({
      id: record.id,
      sources: record.sources ?? [],
      verified: !!record.verified,
    }));

/** Turns a name or id typed by the model into the slug form record ids use. */
export const slugify = (value: unknown): string =>
  String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

interface NamedRecord {
  id: string;
  name: string;
  spoiler?: Spoiler;
}

/** Either the record that was found, or the tool result to return instead. */
export type ResolvedRecord<T> = { rec: T } | { result: ToolResult };

/**
 * Finds a record by id (or by slugified name) among the visible records. If it only exists
 * among the full records because of the spoiler shield, returns a `hidden` result that says
 * where it unlocks; if it doesn't exist at all, returns an error result.
 */
export function resolveRecord<T extends NamedRecord>(
  visible: T[],
  all: T[],
  requestedId: unknown,
  kindLabel: string,
  spoiler: AssistantContext['spoiler'],
): ResolvedRecord<T> {
  const slug = slugify(requestedId);
  const find = (records: T[]) =>
    records.find((record) => record.id === slug) ??
    records.find((record) => slugify(record.name) === slug);

  const found = find(visible);
  if (found) return { rec: found };

  const hiddenRecord = find(all);
  if (hiddenRecord && isSpoilerHidden(hiddenRecord, spoiler)) {
    // A record hidden by the shield always has spoiler info.
    const { part, route } = hiddenRecord.spoiler!;
    return {
      result: {
        ok: false,
        hidden: {
          reason: 'spoiler_shield',
          unlocksAt: { part, ...(route ? { route } : {}) },
        },
        citations: [],
      },
    };
  }
  return {
    result: {
      ok: false,
      error: `No ${kindLabel} with id '${String(requestedId ?? '')}'. Try search_game_data.`,
      citations: [],
    },
  };
}

/** Copies the listed keys of `record` that are not `undefined`. */
export const pickDefined = <T extends object, K extends keyof T>(
  record: T,
  keys: K[],
): Partial<Pick<T, K>> =>
  Object.fromEntries(
    keys.filter((key) => record[key] !== undefined).map((key) => [key, record[key]]),
  ) as Partial<Pick<T, K>>;
