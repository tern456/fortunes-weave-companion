/** Chat message shape used by the Ask the Companion panel. */
import type { Citation } from '../../lib/assistant';

/** One message in the chat. Assistant messages fill in while the reply streams. */
export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  /** Progress line shown while the reply is pending, e.g. "Ranking units…". */
  status?: string;
  /** Names of the tools called so far. */
  steps?: string[];
  citations?: Citation[];
  /** Footnote such as "Stopped." or an error explanation. */
  note?: string;
  error?: boolean;
}
