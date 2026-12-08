/**
 * Types for `window.claude`, the runtime claude.ai provides to artifacts. Only the parts the
 * app uses are declared: the `sample` capability, which runs a model turn with tools.
 * Outside claude.ai (e.g. on GitHub Pages) `window.claude` is undefined.
 */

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

declare global {
  interface Window {
    claude?: ClaudeRuntime;
  }
}
