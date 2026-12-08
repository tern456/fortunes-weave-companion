/**
 * One "Ask the database" turn: sends the recent conversation, with the instructions put in
 * front of the first question, to Claude's `sample` capability along with the database tools.
 */
import type { ClaudeRuntime, SampleMessage } from '../../types/claude-runtime';
import { buildInstructions } from './prompt';
import { makeTools, type AskDataSource, type TraceEntry } from './tools';

/** Earlier messages (user and assistant) sent with a question. */
const HISTORY_SENT = 8;

/** A failure with a code the panel turns into a message (see `errorText`). */
export class AskError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export interface AskAnswer {
  text: string;
  /** The tool calls made while answering. */
  trace: TraceEntry[];
}

export interface AskOptions {
  /** The conversation so far, ending with the new question. */
  history: SampleMessage[];
  /** How far the reader has played (1-3). */
  part: number;
  source: AskDataSource;
  /** `window.claude`, read when the question is sent. */
  claude: ClaudeRuntime | undefined;
  /** Called with the answer so far while it streams. */
  onText?: (text: string) => void;
}

/** Asks Claude one question; rejects with an `AskError` or the sampler's own error. */
export async function askDatabase({
  history,
  part,
  source,
  claude,
  onText,
}: AskOptions): Promise<AskAnswer> {
  const sample = claude?.use ? await claude.use('sample') : null;
  if (!sample) throw new AskError('unavailable', 'Ask is not available in this view.');
  if (!source.getIndex().length) {
    throw new AskError(
      'nodata',
      'The game data has not loaded yet. Open any page of the app, then try again.',
    );
  }
  const trace: TraceEntry[] = [];
  const messages = history
    .slice(-HISTORY_SENT)
    .map(({ role, content }): SampleMessage => ({ role, content }));
  while (messages.length && messages[0].role !== 'user') messages.shift();
  messages[0] = {
    role: 'user',
    content: `${buildInstructions(part)}\n\nQuestion: ${messages[0].content}`,
  };
  const result = await sample(messages, {
    tools: makeTools(source, part, trace),
    cache: false,
    onText: onText ? (partial) => onText(partial.text) : undefined,
  });
  return { text: result.text || '', trace };
}

/** The message shown for a failed question. */
export function errorText(error: unknown): string {
  const code = error && typeof error === 'object' && 'code' in error ? error.code : undefined;
  if (code === 'not_granted')
    return 'Ask needs your permission to call Claude. Allow it and try again.';
  if (code === 'rate_limited') return 'Too many questions for now. Try again in a little while.';
  const message =
    error && typeof error === 'object' && 'message' in error ? error.message : undefined;
  return message ? String(message) : 'Something went wrong. Try again.';
}
