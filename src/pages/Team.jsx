import { useMemo, useState } from 'react';

import {
  RecordLink,
  Badge,
  Section,
  Button as Comp_ge,
  PageHeader as Comp_ve,
  Portrait as Comp_ze,
} from '../components/ui';
import { useRouteState } from '../hooks/useRouteState';
import { useViewRoute } from '../hooks/useViewRoute';
import { classNames } from '../lib/format';
import { ROUTE_NAMES } from '../lib/labels';
import { Link as Comp_le } from '../lib/router';
import { analyzeTeam } from '../lib/team';
import { Pa } from './Roster';
import { useApp } from '../state/AppProvider';
function Comp_iy() {
  let { data: e, profile: t } = useApp(),
    a = useViewRoute(),
    { state: s, update: i, updateUnit: r } = useRouteState(a),
    [n, l] = (0, useState)(''),
    c = a === 'theodora' ? 14 : 13,
    u = s.team.filter((p) => e.characters.some((v) => v.id === p)),
    d = u.map((p) => {
      let v = e.characters.find((C) => C.id === p),
        w = s.roster[p],
        A = w?.plannedClass ?? w?.classId ?? null;
      return {
        ch: v,
        cls: A ? (e.classes.find((C) => C.id === A) ?? null) : null,
      };
    }),
    o = (0, useMemo)(() => analyzeTeam(d, e), [d, e]),
    m = (p) => e.characters.find((v) => v.id === p)?.name ?? p,
    f = [...new Set([a, ...s.recruited, ...Object.keys(s.roster)])].filter((p) =>
      e.characters.some((v) => v.id === p),
    ),
    g = t.lastDraw?.result,
    y = g && (g.route === a || g.route == null),
    b = e.characters
      .filter(
        (p) =>
          !p.isGuest &&
          !u.includes(p.id) &&
          (p.recruitment?.[a] || p.id === a || p.laterRecruitment),
      )
      .sort((p, v) => p.name.localeCompare(v.name)),
    h = (p) =>
      i((v) => ({
        ...v,
        team: [...new Set(p)],
      }));
  return (
    <>
      <Comp_ve
        title="Team analyzer"
        sub={`Checks weapon and magic coverage, healing, mobility and armor for the team you plan to take, and flags the gaps. Part II deploys ${c} on ${ROUTE_NAMES[a]}'s Path.`}
      >
        <Pa route={a} />
      </Comp_ve>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          <Section
            title={`Team (${u.length})`}
            aside={
              <span className="flex flex-wrap items-center gap-2">
                <Comp_ge onClick={() => h(f)}>Use my roster</Comp_ge>
                {y && (
                  <Comp_ge onClick={() => h(g.cards.map((p) => p.characterId))}>
                    Use last draw
                  </Comp_ge>
                )}
                {u.length > 0 && <Comp_ge onClick={() => h([])}>Clear</Comp_ge>}
              </span>
            }
          >
            {u.length === 0 ? (
              <p className="rounded-md border border-dashed border-thread px-4 py-8 text-center text-ink-soft">
                Add units below, or start from your roster or your last Fortune's Draw.
              </p>
            ) : (
              <ul className="divide-y divide-thread rounded-md border border-thread bg-cloth">
                {d.map((p) => {
                  let v = s.roster[p.ch.id];
                  return (
                    <li className="flex flex-wrap items-center gap-3 px-3 py-2" key={p.ch.id}>
                      <Comp_ze name={p.ch.name} url={p.ch.portrait?.url} size={32} />
                      <RecordLink type="character" id={p.ch.id} className="min-w-24 font-medium">
                        {p.ch.name}
                      </RecordLink>
                      <select
                        aria-label={`${p.ch.name}'s class`}
                        value={p.cls?.id ?? ''}
                        onChange={(w) =>
                          r(p.ch.id, (A) => ({
                            ...A,
                            plannedClass: w.target.value || null,
                          }))
                        }
                        className="rounded-md border border-thread bg-bg px-2 py-1 text-sm text-ink"
                      >
                        <option value="">Class not set</option>
                        {e.classes
                          .filter((w) => !w.enemyOnly && w.tier !== 'enemy')
                          .map((w) => (
                            <option value={w.id} key={w.id}>
                              {w.name}
                            </option>
                          ))}
                      </select>
                      <span className="flex-1 text-sm text-ink-faint">
                        {p.cls ? p.cls.unitTypes.join(', ') : 'Uses strengths until a class is set'}
                        {v?.level ? ` \xB7 Lv ${v.level}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => h(u.filter((w) => w !== p.ch.id))}
                        className="text-sm text-ink-soft underline hover:text-madder"
                      >
                        Remove
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="mt-3 flex gap-2">
              <select
                aria-label="Add a unit"
                value={n}
                onChange={(p) => l(p.target.value)}
                className="min-w-0 flex-1 rounded-md border border-thread bg-cloth px-2 py-1 text-sm text-ink"
              >
                <option value="">Add a unit…</option>
                {b.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <Comp_ge
                disabled={!n}
                onClick={() => {
                  (h([...u, n]), l(''));
                }}
              >
                Add
              </Comp_ge>
            </div>
            {u.length > c && (
              <p className="mt-2 text-sm text-weld">
                {"That's "}
                {u.length}
                {'; only '}
                {c}
                {' deploy in Part II.'}
              </p>
            )}
            <p className="mt-2 text-xs text-ink-faint">
              Class changes here set the unit's planned class on the roster, so the planner and
              projection follow.
            </p>
          </Section>
        </div>
        <aside className="min-w-0">
          <Section title="Gaps">
            {u.length === 0 ? (
              <p className="text-sm text-ink-soft">Nothing to check yet.</p>
            ) : o.gaps.length === 0 ? (
              <p className="text-sm text-moss">No obvious gaps. Nice balance.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {o.gaps.map((p) => (
                  <li
                    className={classNames(
                      'rounded-md border px-3 py-2',
                      p.level === 'warn'
                        ? 'border-madder/40 bg-madder-soft/40'
                        : 'border-thread bg-cloth',
                    )}
                    key={p.text}
                  >
                    {p.text}
                  </li>
                ))}
              </ul>
            )}
          </Section>
          <Section title="Movement">
            <Comp_kS m={o.movement} />
          </Section>
        </aside>
      </div>
      {u.length > 0 && (
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
          <Df title="Weapons and magic" rows={o.weapons} name={m} />
          <Df title="Roles" rows={o.roles} name={m} />
          <Df title="Effective answers" rows={o.answers} name={m} />
        </div>
      )}
      <p className="mt-8 text-sm text-ink-soft">
        {'Want help picking? '}
        <Comp_le to="/draw" className="text-woad underline">
          Fortune's Draw
        </Comp_le>
        {' builds a team for you; '}
        <Comp_le to="/supports" className="text-woad underline">
          Supports and gifts
        </Comp_le>
        {' shows who pairs well.'}
      </p>
    </>
  );
}
export { Comp_iy as iy };
function Df({ title: e, rows: t, name: a }) {
  return (
    <Section title={e}>
      <ul className="space-y-1.5 text-sm">
        {t.map((s) => (
          <li className="grid grid-cols-[10rem_1fr] gap-2" key={s.key}>
            <span className={s.ids.length ? 'text-ink' : 'text-madder'}>
              {s.label} <span className="tabular text-ink-faint">{s.ids.length}</span>
            </span>
            <span className="text-ink-soft">
              {s.ids.length ? s.ids.map(a).join(', ') : <Badge tone="madder">None</Badge>}
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );
}
function Comp_kS({ m: e }) {
  let t = [
    {
      k: 'infantry',
      label: 'Infantry',
      cls: 'bg-slate',
    },
    {
      k: 'cavalry',
      label: 'Cavalry',
      cls: 'bg-weld',
    },
    {
      k: 'flying',
      label: 'Flying',
      cls: 'bg-woad',
    },
    {
      k: 'armored',
      label: 'Armored',
      cls: 'bg-moss',
    },
  ];
  return (
    <>
      <div
        className="flex h-3 overflow-hidden rounded-full bg-cloth-2"
        role="img"
        aria-label="Movement mix"
      >
        {t.map((a) =>
          e[a.k] > 0 ? (
            <div
              className={a.cls}
              style={{
                width: `${e[a.k] * 100}%`,
              }}
              key={a.k}
            />
          ) : null,
        )}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
        {t.map((a) => (
          <li className="flex items-center gap-1.5" key={a.k}>
            <span className={classNames('inline-block h-2.5 w-2.5 rounded-sm', a.cls)} />
            {a.label} {Math.round(e[a.k] * 100)}%
          </li>
        ))}
      </ul>
    </>
  );
}
