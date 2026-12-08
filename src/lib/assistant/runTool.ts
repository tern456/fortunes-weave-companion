/**
 * Runs assistant tools: dispatches a tool call to its handler, turns thrown errors into error
 * results and keeps results under the size the model can take.
 */
import { ASSISTANT_TOOLS } from './toolDefinitions';
import { createToolHandlers } from './toolHandlers';
import type {
  AssistantContext,
  JsonSchema,
  ToolCallListener,
  ToolHandler,
  ToolName,
  ToolResult,
} from './types';

/** Longest serialized tool result passed back to the model. */
const MAX_RESULT_CHARS = 30000;

/** A tool definition with its implementation, in the shape the sampling runtime expects. */
export interface ExecutableTool {
  name: ToolName;
  description: string;
  inputSchema: JsonSchema;
  execute: (input: unknown) => ToolResult;
}

/**
 * Runs one tool call. Unknown tools and thrown errors become `{ ok: false }` results; oversized
 * results first lose citations beyond 20, then are replaced by an error.
 */
function runTool(
  name: string,
  input: unknown,
  context: AssistantContext,
  handlers: Record<ToolName, ToolHandler> = createToolHandlers(context),
): ToolResult {
  const handler = (handlers as Partial<Record<string, ToolHandler>>)[name];
  if (!handler)
    return {
      ok: false,
      error: `Unknown tool '${name}'.`,
      citations: [],
    };
  let result: ToolResult;
  try {
    result = handler(input && typeof input == 'object' ? (input as Record<string, unknown>) : {});
  } catch (error) {
    result = {
      ok: false,
      error: (error as Error).message,
      citations: [],
    };
  }
  if (JSON.stringify(result).length > MAX_RESULT_CHARS) {
    result = { ...result, citations: result.citations.slice(0, 20) };
    if (JSON.stringify(result).length > MAX_RESULT_CHARS)
      result = {
        ok: false,
        error: 'Result too large; ask for fewer units or a narrower search.',
        citations: result.citations,
      };
  }
  return result;
}

/**
 * Builds the first `count` tools with implementations bound to `context`.
 * `onToolCall` is told about every call and its result.
 */
export function buildAssistantTools(
  context: AssistantContext,
  onToolCall?: ToolCallListener,
  count: number = ASSISTANT_TOOLS.length,
): ExecutableTool[] {
  const handlers = createToolHandlers(context);
  return ASSISTANT_TOOLS.slice(0, count).map((tool) => ({
    name: tool.name,
    description: tool.description,
    inputSchema: tool.inputSchema,
    execute: (input) => {
      const result = runTool(tool.name, input, context, handlers);
      onToolCall?.(tool.name, input, result);
      return result;
    },
  }));
}
