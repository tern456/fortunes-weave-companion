/**
 * "Ask the database": Claude answers questions using three tools over the game data
 * (list collections, keyword search, fetch a record), hiding anything past the reader's part.
 */
export { AskError, askDatabase, errorText } from './ask';
export type { AskAnswer, AskOptions } from './ask';
export { buildEval, grade } from './evaluation';
export type { EvalCase, FactCase, SpoilerCase } from './evaluation';
export { buildInstructions } from './prompt';
export {
  HIDDEN_PLACEHOLDER,
  MAX_RECORD_CHARS,
  collectionsOf,
  getRecord,
  listCollections,
  partOf,
  recordLabel,
} from './records';
export type { CollectionSummary, Collections, DbRecord, GetRecordResult } from './records';
export { buildIndex, createIndexCache, normalize, searchIndex, tokenize } from './search';
export type { IndexCache, IndexEntry, SearchHit, SearchResult } from './search';
export { makeTools, traceLine } from './tools';
export type { AskDataSource, AskToolName, TraceEntry } from './tools';
