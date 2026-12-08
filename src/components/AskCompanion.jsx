import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { Gc, Ow, qw } from '../lib/assistant';
import { H } from '../lib/format';
import { Pc, le as Comp_le } from '../lib/router';
import { I } from '../state/AppProvider';
var Uw = null;
function Kw() {
  return (
    (Uw ??= (async () => {
      if (!window.claude?.use) return null;
      let e = await window.claude.use('sample').catch(() => null);
      if (!e) return null;
      let t = await e.limits?.().catch(() => null);
      return e.limits && (!t?.tools || t.tools.maxCount < Gc.length) ? null : e;
    })()),
    Uw
  );
}
export function wf() {
  let [e, t] = (0, useState)(false);
  return (
    (0, useEffect)(() => {
      let a = true;
      return (
        Kw().then((s) => a && t(!!s)),
        () => {
          a = false;
        }
      );
    }, []),
    e
  );
}
var Kx = {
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
var Yx = {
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
var Vw = new Set([
  'not_granted',
  'sampling_disabled',
  'not_declared',
  'capability_disabled',
  'capability_removed',
  'tools_unavailable',
]);
var Qx = [
  'Who on my roster would make the best Myrmidon?',
  'What is my team missing?',
  'Which units learn Heal?',
  'What does Alexandra like as gifts?',
];
var Zx = 16;
export function Yw() {
  let {
      data: e,
      full: t,
      user: a,
      profile: s,
      classConsensus: i,
      characterConsensus: r,
      hidden: n,
    } = I(),
    l = wf(),
    [c, u] = (0, useState)(false),
    [d, o] = (0, useState)([]),
    [m, f] = (0, useState)(''),
    [g, y] = (0, useState)(false),
    [b, h] = (0, useState)(false),
    p = (0, useRef)(null),
    v = (0, useRef)(null),
    w = (0, useRef)(null),
    A = (0, useRef)(false);
  A.current = g;
  let C = (0, useMemo)(
      () => ({
        data: e,
        full: t,
        spoiler: {
          mode: a.settings.spoilerMode,
          progress: s.progress,
        },
        profile: s,
        classConsensus: i,
        characterConsensus: r,
        votes: t.tierSources.filter((_) => a.sourceToggles[_.id] ?? _.enabled),
        fitOverrides: {
          ...t.tierOverrides.fit,
          ...a.overrides.fit,
        },
        hidden: n,
      }),
      [e, t, a.settings.spoilerMode, a.sourceToggles, a.overrides.fit, s, i, r, n],
    ),
    B = (0, useCallback)(() => {
      (u(true), setTimeout(() => w.current?.focus(), 0));
    }, []);
  if (
    ((0, useEffect)(() => {
      if (!l) return;
      let _ = (E) => {
        ((E.ctrlKey || E.metaKey) &&
          E.key.toLowerCase() === 'j' &&
          (E.preventDefault(), u((M) => (M || setTimeout(() => w.current?.focus(), 0), !M))),
          E.key === 'Escape' && !A.current && u(false));
      };
      return (
        window.addEventListener('keydown', _),
        window.addEventListener('fw:ask-open', B),
        () => {
          (window.removeEventListener('keydown', _), window.removeEventListener('fw:ask-open', B));
        }
      );
    }, [l, B]),
    (0, useEffect)(() => {
      let _ = v.current;
      _ && (_.scrollTop = _.scrollHeight);
    }, [d, c]),
    !l)
  )
    return null;
  let L = (_) => o((E) => E.map((M, O) => (O === E.length - 1 ? _(M) : M))),
    S = async (_) => {
      let E = _.trim();
      if (!E || g || b) return;
      let M = await Kw();
      if (!M) return;
      f('');
      let O = [];
      for (let Y = 0; Y + 1 < d.length; Y += 2) {
        let T = d[Y],
          U = d[Y + 1];
        T.role === 'user' &&
          U?.role === 'assistant' &&
          U.text &&
          !U.error &&
          O.push(
            {
              role: 'user',
              content: T.text,
            },
            {
              role: 'assistant',
              content: U.text,
            },
          );
      }
      for (; O.length > Zx;) O.splice(0, 2);
      (o((Y) => [
        ...Y,
        {
          role: 'user',
          text: E,
        },
        {
          role: 'assistant',
          text: '',
          status: 'Thinking\u2026',
          steps: [],
          citations: [],
        },
      ]),
        y(true));
      let j = new AbortController();
      p.current = j;
      let ae = (Y, T, U) =>
        L((ce) => ({
          ...ce,
          status: (Kx[Y] ?? 'Working') + '\u2026',
          steps: [...(ce.steps ?? []), Y],
          citations: [
            ...(ce.citations ?? []),
            ...U.citations.filter((Ct) => !(ce.citations ?? []).some((tt) => tt.id === Ct.id)),
          ],
        }));
      try {
        let { text: Y, truncated: T } = await M(
          [
            {
              role: 'user',
              content: qw(C),
            },
            ...O,
            {
              role: 'user',
              content: E,
            },
          ],
          {
            signal: j.signal,
            tools: Ow(C, ae),
            onText: ({ text: U }) =>
              L((ce) => ({
                ...ce,
                text: U,
                status: undefined,
              })),
          },
        );
        L((U) => ({
          ...U,
          text: Y,
          status: undefined,
          note: T ? 'Cut short. Ask for less at a time.' : undefined,
        }));
      } catch (Y) {
        let T = Y,
          U = T.code ?? 'upstream_error';
        (Vw.has(U) && h(true),
          L((ce) => ({
            ...ce,
            text: U === 'refused' ? '' : (T.text ?? ce.text),
            status: undefined,
            error: true,
            note:
              U === 'cancelled'
                ? 'Stopped.'
                : (Yx[U] ??
                  (Vw.has(U)
                    ? "Ask the Companion isn't available in this view."
                    : 'Something went wrong reaching Claude. Try again.')),
          })));
      } finally {
        (y(false), (p.current = null));
      }
    };
  return (
    <>
      {!c && (
        <button
          type="button"
          onClick={B}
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
      {c && (
        <aside
          aria-label="Ask the Companion"
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[28rem] flex-col border-l border-thread bg-cloth text-ink shadow-2xl"
        >
          <div className="flex items-center gap-2 border-b border-thread px-4 py-3">
            <h2 className="flex-1 font-display text-xl">Ask the Companion</h2>
            <button
              type="button"
              onClick={() => {
                (p.current?.abort(), o([]));
              }}
              className="rounded-md border border-thread bg-cloth-2 px-2.5 py-1 text-sm hover:border-ink-faint"
            >
              New chat
            </button>
            <button
              type="button"
              onClick={() => u(false)}
              className="rounded-md border border-thread bg-cloth-2 px-2.5 py-1 text-sm hover:border-ink-faint"
            >
              Close
            </button>
          </div>
          <div
            ref={v}
            aria-live="polite"
            className="flex flex-1 flex-col gap-4 overflow-y-auto p-4"
          >
            {d.length === 0 ? (
              <div className="text-[15px] text-ink-soft">
                <p>
                  Ask about your playthrough. I look things up in the app's data and follow your
                  spoiler shield.
                </p>
                <ul className="mt-2 space-y-1.5">
                  {Qx.map((_) => (
                    <li key={_}>
                      <button
                        type="button"
                        onClick={() => S(_)}
                        className="text-left text-woad underline decoration-thread underline-offset-2 hover:decoration-woad"
                      >
                        {_}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              d.map((_, E) =>
                _.role === 'user' ? (
                  <p
                    className="max-w-[92%] self-end whitespace-pre-wrap rounded-lg bg-woad-soft px-3 py-2 text-[15px]"
                    key={E}
                  >
                    {_.text}
                  </p>
                ) : (
                  <Xx m={_} data={e} key={E} />
                ),
              )
            )}
          </div>
          <form
            className="flex flex-col gap-2 border-t border-thread px-4 pt-3 pb-4"
            onSubmit={(_) => {
              (_.preventDefault(), S(m));
            }}
          >
            <textarea
              ref={w}
              aria-label="Your question"
              value={m}
              disabled={b}
              onChange={(_) => f(_.target.value)}
              onKeyDown={(_) => {
                _.key === 'Enter' && !_.shiftKey && (_.preventDefault(), S(m));
              }}
              rows={2}
              placeholder={
                b
                  ? "Ask the Companion isn't available here."
                  : 'Ask about your units, classes, team or a matchup\u2026'
              }
              className="min-h-11 w-full resize-y rounded-lg border border-thread bg-bg px-3 py-2 text-[15px] text-ink placeholder:text-ink-faint"
            />
            <div className="flex items-center gap-2">
              <span className="flex-1 text-xs text-ink-faint">
                Answers use the app's data and your progress. The data comes from community sources
                and isn't verified yet.
              </span>
              {g ? (
                <button
                  type="button"
                  onClick={() => p.current?.abort()}
                  className="rounded-md border border-thread bg-cloth-2 px-3 py-1.5 text-sm"
                >
                  Stop
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!m.trim() || b}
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
var Jx = [
  ['character', 'characters'],
  ['class', 'classes'],
  ['weapon', 'weapons'],
  ['spell', 'spells'],
  ['art', 'combatArts'],
  ['item', 'items'],
  ['quest', 'quests'],
];
function Xx({ m: e, data: t }) {
  let a = (e.citations ?? [])
    .map((s) => {
      for (let [i, r] of Jx) {
        let n = t[r].find((l) => l.id === s.id);
        if (n)
          return {
            id: s.id,
            name: n.name,
            to: Pc(i, s.id),
          };
      }
      return null;
    })
    .filter((s) => !!s)
    .slice(0, 8);
  return (
    <div className="max-w-[92%] self-start text-[15px] leading-relaxed">
      {e.text && <Comp_e2 text={e.text} />}
      {e.status && <p className="text-sm text-ink-faint italic">{e.status}</p>}
      {e.note && (
        <p
          className={H(
            'mt-1 text-sm',
            e.error && e.note !== 'Stopped.' ? 'text-madder' : 'text-ink-faint',
          )}
        >
          {e.note}
        </p>
      )}
      {!e.status && !e.error && a.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {a.map((s) => (
            <Comp_le
              to={s.to}
              title="Open in the app"
              className="rounded-full border border-thread px-2 py-0.5 text-xs text-ink-soft hover:border-woad hover:text-woad"
              key={s.id}
            >
              {s.name}
            </Comp_le>
          ))}
        </div>
      )}
    </div>
  );
}
function Comp_e2({ text: e }) {
  let t = (s) =>
      s.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((i, r) =>
        i.startsWith('**') && i.endsWith('**') ? (
          <strong key={r}>{i.slice(2, -2)}</strong>
        ) : i.startsWith('`') && i.endsWith('`') ? (
          <code className="rounded bg-cloth-2 px-1 font-mono text-[13px]" key={r}>
            {i.slice(1, -1)}
          </code>
        ) : (
          i
        ),
      ),
    a = [];
  for (let s of e.split(`
`)) {
    let i = s.trimEnd(),
      r = /^\s*[-*•]\s+/.test(i) ? 'ul' : /^\s*\d+[.)]\s+/.test(i) ? 'ol' : null;
    if (!i.trim()) {
      a.push({
        list: null,
        lines: [],
      });
      continue;
    }
    let n = a[a.length - 1];
    r && n?.list === r
      ? n.lines.push(i)
      : a.push({
          list: r,
          lines: [i],
        });
  }
  return (
    <div className="space-y-2">
      {a
        .filter((s) => s.lines.length)
        .map((s, i) =>
          s.list ? (
            <ul
              className={H('space-y-0.5 pl-5', s.list === 'ul' ? 'list-disc' : 'list-decimal')}
              key={i}
            >
              {s.lines.map((r, n) => (
                <li key={n}>{t(r.replace(/^\s*([-*•]|\d+[.)])\s+/, ''))}</li>
              ))}
            </ul>
          ) : (
            s.lines.map((r, n) => <p key={`${i}-${n}`}>{t(r.replace(/^#+\s*/, ''))}</p>)
          ),
        )}
    </div>
  );
}
