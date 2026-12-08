/**
 * Types for `window.claude`, the runtime claude.ai provides to artifacts. Only the parts the
 * app uses are declared: the `sample` capability, which runs a model turn with tools.
 * Outside claude.ai (e.g. on GitHub Pages) `window.claude` is undefined.
 * Also declares the page globals that "Ask the database" exposes (`__fwData`, `__fwAsk`).
 */
import type { GameData } from '../data/types';
import type {
  CollectionSummary,
  EvalCase,
  GetRecordResult,
  SearchResult,
} from '../lib/askDatabase';

/** A prior chat turn passed to the model. */
export interface SampleMessage {
  role: 'user' | 'assistant';
  content: string;
}

/** A tool the model may call while sampling; `execute` runs it in the page. */
export interface SampleTool {
  name: string;
  description: string;
  inputSchema: object;
  execute: (input: unknown) => unknown;
}

export interface SampleOptions {
  signal?: AbortSignal;
  tools?: SampleTool[];
  /** `false` turns off prompt caching for this call. */
  cache?: boolean;
  /** Called with the reply so far while it streams. */
  onText?: (partial: { text: string }) => void;
}

export interface SampleResult {
  text: string;
  /** True when the reply hit the length limit. */
  truncated?: boolean;
}

export interface SampleLimits {
  tools?: { maxCount: number };
}

/** The `sample` capability: call it to run a model turn. */
export interface Sampler {
  (messages: SampleMessage[], options?: SampleOptions): Promise<SampleResult>;
  limits?: () => Promise<SampleLimits>;
}

/** What a failed sample rejects with. */
export interface SampleError {
  /** e.g. 'not_granted', 'rate_limited', 'cancelled'. */
  code?: string;
  /** Partial reply received before the failure, if any. */
  text?: string;
}

export interface ClaudeRuntime {
  use?: (capability: 'sample') => Promise<Sampler>;
}

/** Debug helpers of "Ask the database", bound to the current game data. */
export interface AskDatabaseDebug {
  search: (query: unknown, collection?: unknown, part: number, limit?: unknown) => SearchResult;
  getRec: (collection: unknown, id: unknown, part: number) => GetRecordResult;
  listCols: (part: number) => { collections: CollectionSummary[] };
  buildEval: () => EvalCase[];
  grade: (testCase: EvalCase, text: string) => boolean;
  norm: (value: unknown) => string;
}

declare global {
  interface Window {
    claude?: ClaudeRuntime;
    /** The spoiler-filtered game data, set on every render (read by "Ask the database"). */
    __fwData?: GameData;
    __fwAsk?: AskDatabaseDebug;
  }
}
