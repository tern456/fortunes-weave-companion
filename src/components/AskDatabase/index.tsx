/**
 * "Ask the database": a floating "Ask" button that opens a small chat panel where Claude
 * answers questions from the app's game data only, using the tools in `lib/askDatabase`.
 * A Part I/II/III selector (saved in localStorage) keeps later-part records out of the
 * answers, and an accuracy check runs generated fact and spoiler questions.
 *
 * The button and panel are rendered into `document.body`. Unlike Ask the Companion, they show
 * even without `window.claude`; sending then reports that Ask is not available.
 */
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal, flushSync } from 'react-dom';

import type { GameData } from '../../data/types';
import {
  askDatabase,
  buildEval,
  collectionsOf,
  createIndexCache,
  errorText,
  getRecord,
  grade,
  listCollections,
  normalize,
  searchIndex,
  traceLine,
  type AskDataSource,
} from '../../lib/askDatabase';
import type { SampleMessage } from '../../types/claude-runtime';
import './askDatabase.css';
import { loadSavedPart, savePart } from './storage';

const PART_NUMERALS = ['I', 'II', 'III'];
const PARTS = [1, 2, 3];

/** The search index is shared by every panel and the debug helpers, and built only once. */
const indexCache = createIndexCache();

type LogRole = 'note' | 'user' | 'bot' | 'trace';

interface LogEntry {
  id: number;
  role: LogRole;
  text: string;
}

/** What the accuracy check area shows: nothing, a message, or the run's summary and lines. */
type EvalView = null | string | { summary: string; items: string[] };

/** The conversation as sent to Claude; mutable, so in-flight questions see later changes. */
interface Session {
  part: number;
  messages: SampleMessage[];
  busy: boolean;
}

const WELCOME =
  "Ask a question about the game. Answers come from this app's data and respect your spoiler setting.";

export function AskDatabase({ data }: { data: GameData }) {
  // Kept for compatibility with code reading the data global.
  try {
    window.__fwData = data;
  } catch {
    // ignore
  }
  const dataRef = useRef(data);
  dataRef.current = data;

  const [source] = useState<AskDataSource>(() => ({
    getData: () => dataRef.current,
    getIndex: () => indexCache.get(dataRef.current),
  }));
  const [session] = useState<Session>(() => ({
    part: loadSavedPart(),
    messages: [],
    busy: false,
  }));
  const [part, setPart] = useState(session.part);
  const [log, setLog] = useState<LogEntry[]>(() => [{ id: 0, role: 'note', text: WELCOME }]);
  const nextId = useRef(1);
  const [sendDisabled, setSendDisabled] = useState(false);
  const [evalDisabled, setEvalDisabled] = useState(false);
  const [evalView, setEvalView] = useState<EvalView>(null);
  /** Inline `display` of the panel: unset until first opened, then 'flex' or 'none'. */
  const [panelDisplay, setPanelDisplay] = useState<'flex' | 'none' | null>(null);

  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    window.__fwAsk = {
      search: (query, collection, searchPart, limit) =>
        searchIndex(source.getIndex(), query, collection, searchPart, limit),
      getRec: (collection, id, recordPart) =>
        getRecord(collectionsOf(source.getData()), collection, id, recordPart),
      listCols: (listPart) => listCollections(collectionsOf(source.getData()), listPart),
      buildEval: () => buildEval(source.getData()),
      grade,
      norm: normalize,
    };
  }, [source]);

  useLayoutEffect(() => {
    const element = logRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [log]);

  const addMessage = (role: LogRole, text: string): number => {
    const id = nextId.current++;
    setLog((current) => [...current, { id, role, text }]);
    return id;
  };
  const setMessageText = (id: number, text: string) =>
    setLog((current) => current.map((entry) => (entry.id === id ? { ...entry, text } : entry)));

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = inputRef.current;
    if (!input) return;
    const question = input.value.trim();
    if (!question || session.busy) return;
    session.busy = true;
    setSendDisabled(true);
    input.value = '';
    addMessage('user', question);
    session.messages.push({ role: 'user', content: question });
    const botId = addMessage('bot', 'Thinking...');
    try {
      const answer = await askDatabase({
        history: session.messages,
        part: session.part,
        source,
        claude: window.claude,
        onText: (text) => setMessageText(botId, text),
      });
      setMessageText(botId, answer.text || '(no answer)');
      session.messages.push({ role: 'assistant', content: answer.text || '(no answer)' });
      addMessage('trace', traceLine(answer.trace));
    } catch (error) {
      setMessageText(botId, errorText(error));
      session.messages.pop();
    }
    session.busy = false;
    setSendDisabled(false);
    input.focus();
  };

  const onPartChange = (value: string) => {
    session.part = Number(value) || 1;
    session.messages = [];
    setPart(session.part);
    savePart(session.part);
    addMessage(
      'note',
      `Spoiler setting changed to Part ${PART_NUMERALS[session.part - 1]}. Starting a fresh conversation.`,
    );
  };

  const runAccuracyCheck = async () => {
    if (session.busy) return;
    const cases = buildEval(source.getData());
    setEvalView(null);
    if (!cases.length) {
      setEvalView('The game data has not loaded yet.');
      return;
    }
    session.busy = true;
    setEvalDisabled(true);
    setSendDisabled(true);
    const passed = { fact: 0, spoiler: 0 };
    const total = { fact: 0, spoiler: 0 };
    const items: string[] = [];
    const show = (summary: string) => setEvalView({ summary, items: [...items] });
    const runningSummary = `Running ${cases.length} questions...`;
    show(runningSummary);
    for (const testCase of cases) {
      items.push(`${testCase.q} ...`);
      show(runningSummary);
      const line = items.length - 1;
      try {
        const answer = await askDatabase({
          history: [{ role: 'user', content: testCase.q }],
          part: testCase.part,
          source,
          claude: window.claude,
        });
        const ok = grade(testCase, answer.text);
        total[testCase.kind]++;
        if (ok) passed[testCase.kind]++;
        items[line] =
          (ok ? 'PASS ' : 'FAIL ') +
          (testCase.kind === 'fact' ? '[fact] ' : '[spoiler] ') +
          testCase.q +
          (testCase.kind === 'fact'
            ? ` Expected: ${testCase.expect}.`
            : ' Must not reveal the answer at Part I.');
        show(runningSummary);
      } catch (error) {
        items[line] = `STOPPED ${testCase.q} ${errorText(error)}`;
        show(runningSummary);
        break;
      }
    }
    show(
      `Facts answered correctly: ${passed.fact} of ${total.fact}. Spoilers withheld: ${passed.spoiler} of ${total.spoiler}.`,
    );
    session.busy = false;
    setEvalDisabled(false);
    setSendDisabled(false);
  };

  const open = () => {
    flushSync(() => setPanelDisplay('flex'));
    inputRef.current?.focus();
  };

  return createPortal(
    <>
      <button
        className="fwa-btn"
        type="button"
        aria-label="Ask the database"
        style={
          panelDisplay === null ? undefined : { display: panelDisplay === 'flex' ? 'none' : '' }
        }
        onClick={open}
      >
        Ask
      </button>
      <section
        className="fwa"
        aria-label="Ask the database"
        style={panelDisplay === null ? undefined : { display: panelDisplay }}
      >
        <div className="fwa-head">
          <strong>Ask the database</strong>
          <select
            aria-label="How far you have played"
            value={String(part)}
            onChange={(event) => onPartChange(event.target.value)}
          >
            {PARTS.map((value) => (
              <option key={value} value={String(value)}>
                {`Reached Part ${PART_NUMERALS[value - 1]}`}
              </option>
            ))}
          </select>
          <button
            className="fwa-x"
            type="button"
            aria-label="Close"
            onClick={() => setPanelDisplay('none')}
          >
            ✕
          </button>
        </div>
        <div className="fwa-log" aria-live="polite" ref={logRef}>
          {log.map((entry) => (
            <div key={entry.id} className={`fwa-msg fwa-${entry.role}`}>
              {entry.text}
            </div>
          ))}
        </div>
        <form className="fwa-form" onSubmit={onSubmit}>
          <input
            ref={inputRef}
            type="text"
            placeholder="Ask about a character, class, weapon..."
            aria-label="Your question"
          />
          <button type="submit" disabled={sendDisabled}>
            Send
          </button>
        </form>
        <details className="fwa-more">
          <summary>How this works and accuracy check</summary>
          <p>
            Claude answers only from this app&apos;s database. It searches the records, reads the
            best matches, and lists the records it used. Records from parts you have not reached are
            filtered out before Claude sees them.
          </p>
          <button type="button" disabled={evalDisabled} onClick={runAccuracyCheck}>
            Run accuracy check
          </button>
          <div className="fwa-eval">
            {typeof evalView === 'string'
              ? evalView
              : evalView && (
                  <>
                    <p>{evalView.summary}</p>
                    <ol>
                      {evalView.items.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ol>
                  </>
                )}
          </div>
        </details>
      </section>
    </>,
    document.body,
  );
}
