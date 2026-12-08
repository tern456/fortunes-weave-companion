import { useMemo } from 'react';

import { Ae, Ce, K, P, ve as Comp_ve } from '../components/ui';
import { Tt } from '../hooks/useRouteState';
import { Na } from '../hooks/useViewRoute';
import { Oa, Rc } from '../lib/calendar';
import { H } from '../lib/format';
import { Mf, Z } from '../lib/labels';
import { Ft } from '../lib/routeState';
import { Pa } from './Roster';
import { I } from '../state/AppProvider';
export function Pk() {
  let { data: e, profile: t } = I(),
    a = Na(),
    { state: s, update: i } = Tt(a),
    r = t.progress[a],
    n = s.date && Oa(s.date) != null ? s.date : null,
    l = (0, useMemo)(() => Rc(e, a, n, n ? null : r?.part === 1 ? r.chapter : null), [e, a, n, r]),
    c = e.routes.find((m) => m.id === a)?.chapters ?? [],
    u = new Set(s.missablesDone),
    d = Oa(n),
    o = e.characters.filter(
      (m) => m.birthday && Oa(m.birthday) != null && (m.recruitment?.[a] || m.id === a),
    );
  return (
    <>
      <Comp_ve
        title="Calendar"
        sub={`Free time and battle dates on ${Z[a]}'s Path. Each day has four six-hour turns spent on travel and rest; gifts, meals, training and temple visits are once a week and reset on Sunday.`}
      >
        <Pa route={a} />
      </Comp_ve>
      <div className="mb-6 flex flex-wrap items-center gap-3 text-sm">
        <label htmlFor="today" className="text-ink-soft">
          Today in game (M/D)
        </label>
        <Ce
          id="today"
          placeholder="3/14"
          value={s.date ?? ''}
          onChange={(m) =>
            i((f) => ({
              ...f,
              date: m.target.value.trim() || null,
            }))
          }
          className="w-24 text-center tabular"
        />
        {s.date && !n && <span className="text-madder">Use month/day, like 3/14.</span>}
        {!s.date && (
          <span className="text-ink-faint">
            Without a date the calendar follows your chapter (
            {r ? `Part ${r.part}, chapter ${r.chapter}` : 'not set'}).
          </span>
        )}
      </div>
      <ol className="space-y-3">
        {l.map((m) => {
          let f = m.deadline,
            g = c.find((p) => p.part === 1 && p.n === f.chapter)?.name,
            y = Oa(f.freeFrom),
            b = Oa(f.date),
            h =
              y != null && b != null
                ? o.filter((p) => {
                    let v = Oa(p.birthday);
                    return v >= y && v <= b;
                  })
                : [];
          return (
            <li
              className={H(
                'rounded-lg border px-4 py-3',
                m.status === 'current'
                  ? 'border-madder bg-madder-soft/40'
                  : m.status === 'past'
                    ? 'border-thread/60 opacity-60'
                    : 'border-thread bg-cloth',
              )}
              key={f.id}
            >
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-display text-xl text-ink">
                  {'Chapter '}
                  {f.chapter}
                </span>
                {g && <span className="text-ink-soft">{g}</span>}
                <span className="ml-auto flex items-center gap-2 text-sm">
                  {f.freeFrom || f.date ? (
                    <span className="tabular text-ink">
                      {f.freeFrom ? `${f.freeFrom} \u2013 ` : 'until '}
                      {f.date ?? '?'}
                    </span>
                  ) : (
                    <span className="text-ink-faint">No free time</span>
                  )}
                  {m.status === 'current' && m.daysLeft != null && (
                    <K tone={m.daysLeft <= 3 ? 'madder' : 'weld'}>
                      {m.daysLeft === 0 ? 'Battle day' : `${m.daysLeft} days left`}
                    </K>
                  )}
                  {m.status === 'current' && m.daysLeft == null && <K tone="weld">You're here</K>}
                  {d != null && y != null && d < y && m.status === 'upcoming' && (
                    <span className="text-ink-faint">
                      {'in '}
                      {y - d}
                      {' days'}
                    </span>
                  )}
                </span>
              </div>
              {f.note && <p className="mt-1 text-sm text-ink-soft">{f.note}</p>}
              {h.length > 0 && (
                <p className="mt-1 text-sm">
                  <span className="text-weld">Birthdays:</span>{' '}
                  {h.map((p, v) => (
                    <span key={p.id}>
                      {v > 0 && ', '}
                      <Ae type="character" id={p.id}>
                        {p.name}
                      </Ae>{' '}
                      <span className="text-ink-faint">{p.birthday}</span>
                    </span>
                  ))}
                </p>
              )}
              {m.missables.length > 0 && (
                <Lf
                  items={m.missables}
                  done={u}
                  onToggle={(p, v) =>
                    i((w) => ({
                      ...w,
                      missablesDone: Ft(w.missablesDone, p, v),
                    }))
                  }
                />
              )}
            </li>
          );
        })}
      </ol>
      <P title="Weekly activities">
        <ul className="grid grid-cols-1 gap-2 text-sm md:grid-cols-2">
          {e.rules.calendar.activities.map((m) => (
            <li className="rounded-md border border-thread bg-cloth px-3 py-2" key={m.name}>
              <span className="font-medium text-ink">{m.name}</span>
              <span className="block text-ink-soft">{m.effect}</span>
            </li>
          ))}
        </ul>
      </P>
    </>
  );
}
export function Lf({ items: e, done: t, onToggle: a }) {
  return (
    <ul className="mt-2 space-y-1.5">
      {e.map((s) => (
        <li className="flex items-start gap-2 text-sm" key={s.id}>
          <input
            type="checkbox"
            aria-label={`Handled: ${s.name}`}
            checked={t.has(s.id)}
            onChange={(i) => a(s.id, i.target.checked)}
            className="mt-1 accent-madder"
          />
          <span className={H('min-w-0', t.has(s.id) && 'text-ink-faint line-through')}>
            <K tone={s.kind === 'recruit' ? 'madder' : s.kind === 'choice' ? 'woad' : 'weld'}>
              {Mf[s.kind]}
            </K>{' '}
            <span className="text-ink">{s.name}</span>
            <span className="block text-ink-soft">{s.howToAvoid}</span>
            {s.consequence && (
              <span className="block text-ink-faint">
                {'If missed: '}
                {s.consequence}
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
