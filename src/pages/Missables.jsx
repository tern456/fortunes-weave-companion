import { useMemo, useState } from 'react';

import { SegmentedControl, Section, PageHeader as Comp_ve } from '../components/ui';
import { useRouteState } from '../hooks/useRouteState';
import { useViewRoute } from '../hooks/useViewRoute';
import { getPreDeadlineChecklist, getRouteMissables, isNearEndOfPartOne } from '../lib/calendar';
import { classNames } from '../lib/format';
import { MISSABLE_KIND_LABELS, ROUTE_NAMES } from '../lib/labels';
import { toggleInList } from '../lib/routeState';
import { Link as Comp_le } from '../lib/router';
import { Lf } from './Calendar';
import { Pa } from './Roster';
import { useApp } from '../state/AppProvider';
export function Xk() {
  let { data: e, profile: t } = useApp(),
    a = useViewRoute(),
    { state: s, update: i } = useRouteState(a),
    [r, n] = (0, useState)('all'),
    [l, c] = (0, useState)(false),
    u = new Set(s.missablesDone),
    d = (0, useMemo)(() => getRouteMissables(e, a), [e, a]),
    o = d.filter((p) => (r === 'all' || p.kind === r) && !(l && u.has(p.id))),
    m = new Map();
  for (let p of o) {
    let v =
      p.part === 1
        ? p.chapter != null
          ? `Part I, chapter ${p.chapter}`
          : 'Part I, any time'
        : `Part ${p.part === 2 ? 'II' : 'III'}${p.chapter != null ? `, chapter ${p.chapter}` : ''}`;
    m.set(v, [...(m.get(v) ?? []), p]);
  }
  let f = [...new Set(d.map((p) => p.kind))],
    g = getPreDeadlineChecklist(e, a),
    y = new Set(s.checklistDone),
    b = isNearEndOfPartOne(t.progress[a]),
    h = (p, v) =>
      i((w) => ({
        ...w,
        missablesDone: toggleInList(w.missablesDone, p, v),
      }));
  return (
    <>
      <Comp_ve
        title="Missables and checklist"
        sub={`What you can lose on ${ROUTE_NAMES[a]}'s Path if a date passes or a choice goes the other way. ${d.filter((p) => u.has(p.id)).length} of ${d.length} handled.`}
      >
        <Pa route={a} />
      </Comp_ve>
      <Section
        title="Before you leave Part I"
        aside={
          b
            ? "You're nearly there"
            : `${y.size ? `${[...y].filter((p) => g.some((v) => v.id === p)).length} of ${g.length} done` : 'Shown on the overview from chapter 11'}`
        }
      >
        <ul
          className={classNames(
            'space-y-2 rounded-lg border p-3',
            b ? 'border-madder bg-madder-soft/30' : 'border-thread bg-cloth',
          )}
        >
          {g.map((p) => (
            <li className="flex items-start gap-2 text-sm" key={p.id}>
              <input
                type="checkbox"
                aria-label={p.text}
                checked={y.has(p.id)}
                onChange={(v) =>
                  i((w) => ({
                    ...w,
                    checklistDone: toggleInList(w.checklistDone, p.id, v.target.checked),
                  }))
                }
                className="mt-1 accent-madder"
              />
              <span className={classNames('min-w-0', y.has(p.id) && 'text-ink-faint line-through')}>
                <span className="text-ink">{p.text}</span>
                <span className="block text-ink-soft">
                  {p.why}{' '}
                  {p.link && p.link !== '/missables' && (
                    <Comp_le to={`${p.link}?route=${a}`} className="text-woad underline">
                      Open
                    </Comp_le>
                  )}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </Section>
      <div className="mt-8 mb-4 flex flex-wrap items-center gap-4 text-sm">
        <SegmentedControl
          label="Kind"
          value={r}
          onChange={n}
          options={[
            {
              value: 'all',
              label: 'All',
            },
            ...f.map((p) => ({
              value: p,
              label: MISSABLE_KIND_LABELS[p],
            })),
          ]}
        />
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={l}
            onChange={(p) => c(p.target.checked)}
            className="accent-madder"
          />
          Hide handled
        </label>
        <Comp_le to={`/calendar?route=${a}`} className="text-woad underline">
          See them on the calendar
        </Comp_le>
      </div>
      {[...m.entries()].map(([p, v]) => (
        <Section title={p} key={p}>
          <Lf items={v} done={u} onToggle={h} />
        </Section>
      ))}
      {o.length === 0 && <p className="text-ink-soft">Nothing to show with these filters.</p>}
    </>
  );
}
