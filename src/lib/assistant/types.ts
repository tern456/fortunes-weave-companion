/**
 * Shared types for the "Ask the Companion" assistant: the context its tools read from,
 * the tool results it returns to the model, and the JSON schemas that describe tool inputs.
 */
import type { GameData, TierOverride, TierSource } from '../../data/types';
import type { HiddenCounts, SpoilerSettings } from '../spoilers';
import type { ConsensusResult } from '../tiers';
import type { Profile } from '../userState';

/** Names of the tools the assistant can call. */
export type ToolName =
  | 'get_my_playthrough'
  | 'search_game_data'
  | 'get_character'
  | 'get_class'
  | 'get_entry'
  | 'find_units'
  | 'rank_units_for_class'
  | 'check_team'
  | 'simulate_combat'
  | 'get_gift_suggestions';

/** The subset of JSON Schema used to describe tool inputs. */
export interface JsonSchema {
  type?: 'object' | 'array' | 'string' | 'integer' | 'boolean';
  description?: string;
  properties?: Record<string, JsonSchema>;
  items?: JsonSchema;
  enum?: readonly (string | number)[];
  required?: string[];
  additionalProperties?: boolean;
  minimum?: number;
  maximum?: number;
  maxItems?: number;
  default?: unknown;
}

/** A tool as described to the model. */
export interface ToolDefinition {
  name: ToolName;
  description: string;
  inputSchema: JsonSchema;
}

/** The record a tool answer drew on, shown as a link under the reply. */
export interface Citation {
  id: string;
  sources: string[];
  verified: boolean;
}

/** What a tool returns to the model. */
export interface ToolResult {
  ok: boolean;
  data?: unknown;
  error?: string;
  /** Set when the requested record exists but is past the player's progress. */
  hidden?: {
    reason: 'spoiler_shield';
    unlocksAt: { part: number; route?: string };
  };
  citations: Citation[];
}

/** Tool input as sent by the model; it is validated loosely by each tool. */
export type ToolInput = Record<string, unknown>;

export type ToolHandler = (input: ToolInput) => ToolResult;

/** Called after every tool run, e.g. to show progress in the chat. */
export type ToolCallListener = (name: ToolName, input: unknown, result: ToolResult) => void;

/** Everything the assistant's tools and system prompt read. */
export interface AssistantContext {
  /** Game data with records past the player's progress removed. */
  data: GameData;
  /** All game data, used to tell "hidden by the spoiler shield" from "doesn't exist". */
  full: GameData;
  spoiler: SpoilerSettings;
  /** The active playthrough. */
  profile: Profile;
  classConsensus: Map<string, ConsensusResult>;
  characterConsensus: Map<string, ConsensusResult>;
  /** Enabled tier sources, used for class-fit votes. */
  votes: TierSource[];
  fitOverrides: Record<string, TierOverride>;
  /** Number of records per collection hidden by the spoiler shield. */
  hidden: HiddenCounts | undefined;
}
