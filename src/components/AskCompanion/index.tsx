/**
 * "Ask the Companion": a floating button and slide-in chat panel where the player asks
 * questions that Claude answers using the assistant's tools over the app's data.
 * Only rendered where the claude.ai sampling runtime is available (see `./sampler`).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { buildAssistantTools, buildSystemPrompt } from '../../lib/assistant';
import type { AssistantContext, ToolName, ToolResult } from '../../lib/assistant';
import { useApp } from '../../state/AppProvider';
import type { SampleError, SampleMessage } from '../../types/claude-runtime';
import { AssistantMessage } from './AssistantMessage';
import { getSampler, useAskCompanionAvailable } from './sampler';
import type { ChatMessage } from './types';

/** Status line shown while each tool runs. */
const TOOL_STATUS: Partial<Record<string, string>> = {
  get_my_playthrough: 'Checking your playthrough',
  search_game_data: 'Searching the data',
  get_character: 'Reading a character',
  get_class: 'Reading a class',
  get_entry: 'Looking that up',
  find_units: 'Filtering units',
  rank_units_for_class: 'Ranking units',
  check_team: 'Checking the team',
  simulate_combat: 'Running the damage calculator',
  get_gift_suggestions: 'Checking gifts',
};

/** Messages for sampling error codes. */
const ERROR_MESSAGES: Partial<Record<string, string>> = {
  not_granted:
    "Claude isn't allowed for this page. You can allow it from the artifact's Permissions menu.",
  sampling_disabled: "Ask the Companion isn't available in this view.",
  rate_limited:
    "Too many questions in a short time, or you've reached your usage limit. Try again in a bit.",
  session_expired: 'Your Claude session expired. Sign in again and retry.',
  refused: "Claude couldn't answer that one. Try asking it differently.",
  prompt_too_large: 'That got too long. Start a new chat and ask something narrower.',
  empty_completion: 'No answer came back. Try rephrasing.',
};

/** Error codes meaning sampling won't work in this view at all; the input is then disabled. */
const UNAVAILABLE_CODES = new Set([
  'not_granted',
  'sampling_disabled',
  'not_declared',
  'capability_disabled',
  'capability_removed',
  'tools_unavailable',
]);

const EXAMPLE_QUESTIONS = [
  'Who on my roster would make the best Myrmidon?',
  'What is my team missing?',
  'Which units learn Heal?',
  'What does Alexandra like as gifts?',
];

/** Most earlier messages (user + assistant) sent along with a new question. */
const MAX_HISTORY_MESSAGES = 16;

/** The Ask button and chat panel; renders nothing when sampling is unavailable. Ctrl/Cmd+J toggles it. */
export function AskCompanion() {
  const { data, full, user, profile, classConsensus, characterConsensus, hidden } = useApp();
  const available = useAskCompanionAvailable();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  // Read by the keyboard handler, which is only re-registered when availability changes.
  const busyRef = useRef(false);
  busyRef.current = busy;

  const context = useMemo<AssistantContext>(
    () => ({
      data,
      full,
      spoiler: {
        mode: user.settings.spoilerMode,
        progress: profile.progress,
      },
      profile,
      classConsensus,
      characterConsensus,
      votes: full.tierSources.filter((source) => user.sourceToggles[source.id] ?? source.enabled),
      fitOverrides: {
        ...full.tierOverrides.fit,
        ...user.overrides.fit,
      },
      hidden,
    }),
    [
      data,
      full,
      user.settings.spoilerMode,
      user.sourceToggles,
      user.overrides.fit,
      profile,
      classConsensus,
      characterConsensus,
      hidden,
    ],
  );

  const openPanel = useCallback(() => {
    setOpen(true);
    setTimeout(() => inputRef.current?.focus(), 0);
  }, []);

  useEffect(() => {
    if (!available) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'j') {
        event.preventDefault();
        setOpen((wasOpen) => {
          if (!wasOpen) setTimeout(() => inputRef.current?.focus(), 0);
          return !wasOpen;
        });
      }
      if (event.key === 'Escape' && !busyRef.current) setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('fw:ask-open', openPanel);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('fw:ask-open', openPanel);
    };
  }, [available, openPanel]);

  useEffect(() => {
    const scroller = scrollRef.current;
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
  }, [messages, open]);

  if (!available) return null;

  const updateLastMessage = (update: (message: ChatMessage) => ChatMessage) =>
    setMessages((current) =>
      current.map((message, index) => (index === current.length - 1 ? update(message) : message)),
    );

  const ask = async (question: string) => {
    const text = question.trim();
    if (!text || busy || unavailable) return;
    const sample = await getSampler();
    if (!sample) return;
    setDraft('');

    // Earlier exchanges that got a clean answer, most recent last.
    const history: SampleMessage[] = [];
    for (let i = 0; i + 1 < messages.length; i += 2) {
      const asked = messages[i];
      const answered = messages[i + 1];
      if (
        asked.role === 'user' &&
        answered?.role === 'assistant' &&
        answered.text &&
        !answered.error
      )
        history.push(
          { role: 'user', content: asked.text },
          { role: 'assistant', content: answered.text },
        );
    }
    while (history.length > MAX_HISTORY_MESSAGES) history.splice(0, 2);

    setMessages((current) => [
      ...current,
      { role: 'user', text },
      {
        role: 'assistant',
        text: '',
        status: 'Thinking…',
        steps: [],
        citations: [],
      },
    ]);
    setBusy(true);
    const controller = new AbortController();
    abortRef.current = controller;

    const onToolCall = (name: ToolName, _input: unknown, result: ToolResult) =>
      updateLastMessage((message) => ({
        ...message,
        status: (TOOL_STATUS[name] ?? 'Working') + '…',
        steps: [...(message.steps ?? []), name],
        citations: [
          ...(message.citations ?? []),
          ...result.citations.filter(
            (citation) => !(message.citations ?? []).some((known) => known.id === citation.id),
          ),
        ],
      }));

    try {
      const { text: reply, truncated } = await sample(
        [
          { role: 'user', content: buildSystemPrompt(context) },
          ...history,
          { role: 'user', content: text },
        ],
        {
          signal: controller.signal,
          tools: buildAssistantTools(context, onToolCall),
          onText: ({ text: partial }) =>
            updateLastMessage((message) => ({ ...message, text: partial, status: undefined })),
        },
      );
      updateLastMessage((message) => ({
        ...message,
        text: reply,
        status: undefined,
        note: truncated ? 'Cut short. Ask for less at a time.' : undefined,
      }));
    } catch (caught) {
      const error = caught as SampleError;
      const code = error.code ?? 'upstream_error';
      if (UNAVAILABLE_CODES.has(code)) setUnavailable(true);
      updateLastMessage((message) => ({
        ...message,
        text: code === 'refused' ? '' : (error.text ?? message.text),
        status: undefined,
        error: true,
        note:
          code === 'cancelled'
            ? 'Stopped.'
            : (ERROR_MESSAGES[code] ??
              (UNAVAILABLE_CODES.has(code)
                ? "Ask the Companion isn't available in this view."
                : 'Something went wrong reaching Claude. Try again.')),
      }));
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={openPanel}
          aria-label="Ask the Companion (Ctrl+J)"
          className="fixed right-4 bottom-4 z-40 flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 font-semibold text-cloth shadow-2xl hover:opacity-90"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="h-5 w-5"
          >
            <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
          </svg>
          Ask
        </button>
      )}
      {open && (
        <aside
          aria-label="Ask the Companion"
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[28rem] flex-col border-l border-thread bg-cloth text-ink shadow-2xl"
        >
          <div className="flex items-center gap-2 border-b border-thread px-4 py-3">
            <h2 className="flex-1 font-display text-xl">Ask the Companion</h2>
            <button
              type="button"
              onClick={() => {
                abortRef.current?.abort();
                setMessages([]);
              }}
              className="rounded-md border border-thread bg-cloth-2 px-2.5 py-1 text-sm hover:border-ink-faint"
            >
              New chat
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-md border border-thread bg-cloth-2 px-2.5 py-1 text-sm hover:border-ink-faint"
            >
              Close
            </button>
          </div>
          <div
            ref={scrollRef}
            aria-live="polite"
            className="flex flex-1 flex-col gap-4 overflow-y-auto p-4"
          >
            {messages.length === 0 ? (
              <div className="text-[15px] text-ink-soft">
                <p>
                  Ask about your playthrough. I look things up in the app's data and follow your
                  spoiler shield.
                </p>
                <ul className="mt-2 space-y-1.5">
                  {EXAMPLE_QUESTIONS.map((example) => (
                    <li key={example}>
                      <button
                        type="button"
                        onClick={() => ask(example)}
                        className="text-left text-woad underline decoration-thread underline-offset-2 hover:decoration-woad"
                      >
                        {example}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              messages.map((message, index) =>
                message.role === 'user' ? (
                  <p
                    className="max-w-[92%] self-end whitespace-pre-wrap rounded-lg bg-woad-soft px-3 py-2 text-[15px]"
                    key={index}
                  >
                    {message.text}
                  </p>
                ) : (
                  <AssistantMessage message={message} data={data} key={index} />
                ),
              )
            )}
          </div>
          <form
            className="flex flex-col gap-2 border-t border-thread px-4 pt-3 pb-4"
            onSubmit={(event) => {
              event.preventDefault();
              ask(draft);
            }}
          >
            <textarea
              ref={inputRef}
              aria-label="Your question"
              value={draft}
              disabled={unavailable}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  ask(draft);
                }
              }}
              rows={2}
              placeholder={
                unavailable
                  ? "Ask the Companion isn't available here."
                  : 'Ask about your units, classes, team or a matchup…'
              }
              className="min-h-11 w-full resize-y rounded-lg border border-thread bg-bg px-3 py-2 text-[15px] text-ink placeholder:text-ink-faint"
            />
            <div className="flex items-center gap-2">
              <span className="flex-1 text-xs text-ink-faint">
                Answers use the app's data and your progress. The data comes from community sources
                and isn't verified yet.
              </span>
              {busy ? (
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  className="rounded-md border border-thread bg-cloth-2 px-3 py-1.5 text-sm"
                >
                  Stop
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!draft.trim() || unavailable}
                  className="rounded-md border border-madder bg-madder px-3 py-1.5 text-sm text-white disabled:opacity-40"
                >
                  Send
                </button>
              )}
            </div>
          </form>
        </aside>
      )}
    </>
  );
}

export { useAskCompanionAvailable };
