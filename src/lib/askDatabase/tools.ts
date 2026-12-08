/**
 * The three tools "Ask the database" gives Claude (list_collections, search_database,
 * get_record), the record of the calls made, and the one-line summary of those calls.
 */
import type { SampleTool } from '../../types/claude-runtime';
import { collectionsOf, getRecord, listCollections } from './records';
import { searchIndex, type IndexEntry } from './search';

/** Where the tools read the game data from, at the moment each tool runs. */
export interface AskDataSource {
  /** The current (spoiler-filtered) game data. */
  getData(): object | null | undefined;
  /** The search index (see `createIndexCache`). */
  getIndex(): IndexEntry[];
}

export type AskToolName = 'list_collections' | 'search_database' | 'get_record';

/** One tool call: its name, the input it got and what it returned. */
export interface TraceEntry {
  tool: AskToolName;
  input: unknown;
  output: unknown;
}

/** Reads a property the way plain JavaScript would (`undefined` for null/undefined). */
export function field(value: unknown, key: string): unknown {
  return value == null ? undefined : (value as Record<string, unknown>)[key];
}

/** Wraps a tool so it never throws (errors become `{ error }`) and records each call. */
function traced(
  name: AskToolName,
  trace: TraceEntry[],
  run: (input: unknown) => unknown,
): (input: unknown) => unknown {
  return (rawInput) => {
    const input = rawInput || {};
    let output: unknown;
    try {
      output = run(input);
    } catch (error) {
      output = { error: String(field(error, 'message') || error) };
    }
    trace.push({ tool: name, input, output });
    return output;
  };
}

/** The tools for a reader at `part`; every call is appended to `trace`. */
export function makeTools(source: AskDataSource, part: number, trace: TraceEntry[]): SampleTool[] {
  return [
    {
      name: 'list_collections',
      description: 'List the collections in the game database with record counts and field names.',
      inputSchema: { type: 'object', properties: {} },
      execute: traced('list_collections', trace, () =>
        listCollections(collectionsOf(source.getData()), part),
      ),
    },
    {
      name: 'search_database',
      description:
        "Keyword search over the game database. Returns matching record ids, best first. Records beyond the reader's spoiler setting are never returned.",
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string' },
          collection: { type: 'string', description: 'Optional collection name to search in.' },
          limit: { type: 'number' },
        },
        required: ['query'],
      },
      execute: traced('search_database', trace, (input) =>
        searchIndex(
          source.getIndex(),
          field(input, 'query'),
          field(input, 'collection'),
          part,
          field(input, 'limit'),
        ),
      ),
    },
    {
      name: 'get_record',
      description: 'Fetch one full record by collection and id.',
      inputSchema: {
        type: 'object',
        properties: { collection: { type: 'string' }, id: { type: 'string' } },
        required: ['collection', 'id'],
      },
      execute: traced('get_record', trace, (input) =>
        getRecord(
          collectionsOf(source.getData()),
          field(input, 'collection'),
          field(input, 'id'),
          part,
        ),
      ),
    },
  ];
}

/** One line describing the lookups made for an answer. */
export function traceLine(trace: TraceEntry[]): string {
  if (!trace.length) return 'No database lookups were made.';
  const parts = trace.map(({ tool, input, output }) => {
    if (tool === 'search_database') {
      const results = field(output, 'results');
      const hits = Array.isArray(results) ? results.length : 0;
      const hidden = field(output, 'hiddenBySpoilerSetting');
      return `search "${String(field(input, 'query'))}" (${hits} hits${hidden ? `, ${String(hidden)} hidden` : ''})`;
    }
    if (tool === 'get_record') {
      return `read ${String(field(input, 'collection'))}/${String(field(input, 'id'))}${field(output, 'hidden') ? ' (hidden)' : ''}`;
    }
    return 'list collections';
  });
  return `Lookups: ${parts.join('; ')}`;
}
