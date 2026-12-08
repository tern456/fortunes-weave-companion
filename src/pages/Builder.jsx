import { useMemo, useState } from 'react';

import {
  RecordLink,
  TextInput,
  SegmentedControl,
  Badge,
  Button as Comp_ge,
  PageHeader as Comp_ve,
  Portrait as Comp_ze,
} from '../components/ui';
import { classNames } from '../lib/format';
import { ROUTE_NAMES } from '../lib/labels';
import {
  getRecruitmentRequirement,
  getRecruitingLords,
  isFixedRouteMember,
  canRecruitOnRoute,
  getFixedRouteMembers,
  autoAssignRoutes,
  getRouteCapacity,
  getLateJoiningCharacters,
  getPlacementSummary,
  FLAME_LORD_IDS,
  assignToRoute,
  getRouteMembers,
  describeRecruitmentRequirement,
  removeFromRoute,
  getPlannableCharacters,
} from '../lib/recruitment';
import { updateRouteState } from '../lib/routeState';
import { navigate } from '../lib/router';
import { useApp } from '../state/AppProvider';
export function Ek() {
  let { data: e, full: t, profile: a, updateProfile: s } = useApp(),
    i = a.routePlan,
    r = (0, useMemo)(() => getPlannableCharacters(e), [e]),
    n = (0, useMemo)(() => getLateJoiningCharacters(e), [e]),
    l = getPlacementSummary(i, r),
    [c, u] = (0, useState)(null),
    [d, o] = (0, useState)(null),
    [m, f] = (0, useState)(null),
    [g, y] = (0, useState)('unplaced'),
    [b, h] = (0, useState)(''),
    p = (E) => e.characters.find((M) => M.id === E) ?? t.characters.find((M) => M.id === E),
    v = (E) =>
      s((M) => ({
        ...M,
        routePlan: E(M.routePlan),
      })),
    w = (E, M, O) => {
      if (E.isFlameLord && E.id !== M)
        return f({
          text: `${E.name} is a Flame Lord and only leads their own route.`,
          tone: 'bad',
        });
      if (isFixedRouteMember(r, E.id, M))
        return f({
          text: `${E.name} is already on ${ROUTE_NAMES[M]}'s Path: they join automatically.`,
          tone: 'ok',
        });
      let j = assignToRoute(i, E, M, O);
      if (j.error)
        return f({
          text: j.error,
          tone: 'bad',
        });
      (!(i[M] ?? []).includes(E.id) && getRouteMembers(i, M, r).length >= getRouteCapacity(M)
        ? f({
            text: `${ROUTE_NAMES[M]}'s team is past ${getRouteCapacity(M)}, the Part II deployment limit.`,
            tone: 'bad',
          })
        : f({
            text: `${E.name} \u2192 ${ROUTE_NAMES[M]}'s Path.`,
            tone: 'ok',
          }),
        v(() => j.plan));
    },
    A = (E, M) => v((O) => removeFromRoute(O, E, M)),
    C = (E) => FLAME_LORD_IDS.filter((M) => getRouteMembers(i, M, r).includes(E)),
    B = r.filter(
      (E) => !E.isFlameLord && getRecruitingLords(E).every((M) => isFixedRouteMember(r, E.id, M)),
    ),
    L = r
      .filter((E) => !E.isFlameLord && !B.includes(E))
      .filter((E) =>
        g === 'unplaced'
          ? C(E.id).length === 0
          : g === 'few'
            ? getRecruitingLords(E).length <= 2
            : true,
      )
      .filter((E) => !b.trim() || E.name.toLowerCase().includes(b.trim().toLowerCase()))
      .sort(
        (E, M) =>
          getRecruitingLords(E).length - getRecruitingLords(M).length ||
          E.name.localeCompare(M.name),
      ),
    S = (E, M) => {
      (E.preventDefault(), o(null));
      let O =
        c ??
        (() => {
          try {
            return JSON.parse(E.dataTransfer.getData('text/plain'));
          } catch {
            return null;
          }
        })();
      u(null);
      let j = O && p(O.id);
      j && w(j, M, O.from);
    },
    _ = (E) => {
      if (!c || d !== E) return '';
      let M = p(c.id);
      return M && canRecruitOnRoute(M, E) && !(M.isFlameLord && M.id !== E)
        ? 'ring-2 ring-[var(--moss)]'
        : 'ring-2 ring-[var(--madder)]';
    };
  return (
    <>
      <Comp_ve
        title="Route team builder"
        sub="Plan all four Part I runs at once. Drag a unit onto a route, or tap the route letters on its chip. Each card shows what it takes to recruit them on that route, and units who can't join a route are refused. A unit like Seteth can go on every route that has him."
      />
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <div className="min-w-[14rem] flex-1">
          <div className="flex items-baseline justify-between text-sm">
            <span className="text-ink">
              <span className="font-display text-2xl tabular">{l.placed}</span>
              {' of '}
              {l.total}
              {' units used at least once'}
            </span>
            <span className="text-ink-faint">
              +{n.length}
              {' join everyone in Part III'}
            </span>
          </div>
          <div
            className="mt-1 h-2 overflow-hidden rounded-full bg-cloth-2"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={l.total}
            aria-valuenow={l.placed}
            aria-label="Units used"
          >
            <div
              className={classNames('h-full', l.placed === l.total ? 'bg-moss' : 'bg-madder')}
              style={{
                width: `${(l.placed / Math.max(1, l.total)) * 100}%`,
              }}
            />
          </div>
        </div>
        <Comp_ge
          tone="primary"
          disabled={l.placed === l.total}
          onClick={() => {
            let E = autoAssignRoutes(i, r, e);
            (v(() => E.plan),
              f(
                E.leftover.length
                  ? {
                      text: `No room left for ${E.leftover.map((M) => M.name).join(', ')}.`,
                      tone: 'bad',
                    }
                  : {
                      text: 'Everyone has a route now.',
                      tone: 'ok',
                    },
              ));
          }}
        >
          Fill the gaps
        </Comp_ge>
        <Comp_ge
          onClick={() => {
            (v(() => ({})), f(null));
          }}
          disabled={!Object.values(i).some((E) => E.length)}
        >
          Clear all
        </Comp_ge>
      </div>
      <p
        aria-live="polite"
        className={classNames(
          'mb-4 min-h-6 text-sm',
          m?.tone === 'bad' ? 'text-madder' : 'text-moss',
        )}
      >
        {m?.text}
      </p>
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[300px_minmax(0,1fr)]">
        <section aria-label="Units to place" className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <SegmentedControl
              label="Show"
              value={g}
              onChange={y}
              options={[
                {
                  value: 'unplaced',
                  label: `Not used (${l.unplaced.length})`,
                },
                {
                  value: 'few',
                  label: '1\u20132 routes',
                },
                {
                  value: 'all',
                  label: 'All',
                },
              ]}
            />
          </div>
          <TextInput
            placeholder="Find a unit"
            aria-label="Find a unit"
            value={b}
            onChange={(E) => h(E.target.value)}
            className="mb-2 w-full"
          />
          {L.length === 0 ? (
            <p className="rounded-md border border-dashed border-thread px-3 py-6 text-center text-sm text-ink-soft">
              {g === 'unplaced' ? 'Everyone is on at least one route.' : 'No units match.'}
            </p>
          ) : (
            <ul className="max-h-[70vh] space-y-1 overflow-y-auto pr-1">
              {L.map((E) => {
                let M = getRecruitingLords(E),
                  O = C(E.id);
                return (
                  <li
                    draggable
                    onDragStart={(j) => {
                      (u({
                        id: E.id,
                      }),
                        j.dataTransfer.setData(
                          'text/plain',
                          JSON.stringify({
                            id: E.id,
                          }),
                        ),
                        (j.dataTransfer.effectAllowed = 'copyMove'));
                    }}
                    onDragEnd={() => {
                      (u(null), o(null));
                    }}
                    className={classNames(
                      'flex cursor-grab items-center gap-2 rounded-md border bg-cloth px-2 py-1.5',
                      O.length ? 'border-thread' : 'border-madder/40',
                    )}
                    key={E.id}
                  >
                    <Comp_ze name={E.name} url={E.portrait?.url} size={28} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">{E.name}</span>
                      <span className="block text-xs text-ink-faint">
                        {M.length === 1 ? `Only ${ROUTE_NAMES[M[0]]}` : `${M.length} routes`}
                      </span>
                    </span>
                    <span className="flex gap-0.5">
                      {FLAME_LORD_IDS.map((j) => {
                        let ae = isFixedRouteMember(r, E.id, j),
                          Y = M.includes(j) && !ae,
                          T = O.includes(j);
                        return (
                          <button
                            type="button"
                            disabled={!Y}
                            aria-pressed={T}
                            aria-label={
                              ae
                                ? `Joins ${ROUTE_NAMES[j]}'s Path automatically`
                                : `${T ? 'Remove from' : 'Add to'} ${ROUTE_NAMES[j]}'s Path`
                            }
                            title={
                              ae
                                ? `Joins ${ROUTE_NAMES[j]}'s Path automatically`
                                : Y
                                  ? `${ROUTE_NAMES[j]}: ${describeRecruitmentRequirement(getRecruitmentRequirement(E, j, e), ROUTE_NAMES[j])}`
                                  : `Can't join ${ROUTE_NAMES[j]}'s Path`
                            }
                            onClick={() => (T ? A(E.id, j) : w(E, j))}
                            className={classNames(
                              'h-6 w-6 rounded font-display text-xs',
                              ae
                                ? 'cursor-default bg-moss text-cloth'
                                : Y
                                  ? T
                                    ? 'bg-madder text-cloth'
                                    : 'border border-thread text-ink-soft hover:border-madder'
                                  : 'cursor-not-allowed text-ink-faint/40',
                            )}
                            key={j}
                          >
                            {ROUTE_NAMES[j][0]}
                          </button>
                        );
                      })}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-4">
          {FLAME_LORD_IDS.map((E) => {
            let M = p(E),
              O = getRouteMembers(i, E, r),
              j = new Map(getFixedRouteMembers(r, E).map((U) => [U.id, U.why])),
              ae = getRouteCapacity(E),
              Y = O.map((U) => ({
                id: U,
                ch: p(U),
                req: p(U) ? getRecruitmentRequirement(p(U), E, e) : null,
              })),
              T = Math.max(0, ...Y.map((U) => U.req?.renown ?? 0));
            return (
              <section
                aria-label={`${ROUTE_NAMES[E]}'s Path team`}
                onDragOver={(U) => {
                  (U.preventDefault(), o(E));
                }}
                onDragLeave={(U) => {
                  U.currentTarget.contains(U.relatedTarget) || o(null);
                }}
                onDrop={(U) => S(U, E)}
                className={classNames(
                  'flex min-w-0 flex-col rounded-lg border border-thread bg-cloth/60 p-3',
                  _(E),
                )}
                key={E}
              >
                <header className="mb-2 flex items-center gap-2">
                  <Comp_ze name={M?.name ?? E} url={M?.portrait?.url} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-lg leading-tight text-ink">
                      {ROUTE_NAMES[E]}'s Path
                    </span>
                    <span
                      className={classNames(
                        'block text-xs tabular',
                        O.length > ae ? 'text-madder' : 'text-ink-faint',
                      )}
                    >
                      {O.length}
                      {' / '}
                      {ae}
                      {' for Part II'}
                      {T ? ` \xB7 Renown ${T} needed` : ''}
                    </span>
                  </span>
                </header>
                <ul className="flex-1 space-y-1.5">
                  {Y.map(({ id: U, ch: ce, req: Ct }) => {
                    if (!ce) return null;
                    let tt = U === E,
                      Ge = j.get(U);
                    return (
                      <li
                        draggable={!Ge}
                        onDragStart={(hi) => {
                          (u({
                            id: U,
                            from: E,
                          }),
                            hi.dataTransfer.setData(
                              'text/plain',
                              JSON.stringify({
                                id: U,
                                from: E,
                              }),
                            ),
                            (hi.dataTransfer.effectAllowed = 'move'));
                        }}
                        onDragEnd={() => {
                          (u(null), o(null));
                        }}
                        className={classNames(
                          'rounded-md border px-2 py-1.5 text-sm',
                          tt
                            ? 'border-weld/50 bg-cloth'
                            : Ge
                              ? 'border-moss/40 bg-moss/10'
                              : 'cursor-grab border-thread bg-cloth',
                        )}
                        key={U}
                      >
                        <div className="flex items-center gap-2">
                          <RecordLink
                            type="character"
                            id={ce.id}
                            className="min-w-0 flex-1 truncate font-medium"
                          >
                            {ce.name}
                          </RecordLink>
                          {Ge ? (
                            <Badge
                              tone={Ge === 'lord' ? 'weld' : 'moss'}
                              title={
                                Ge === 'only'
                                  ? "Can't be recruited on any other route"
                                  : Ge === 'auto'
                                    ? 'Joins this army no matter what'
                                    : undefined
                              }
                            >
                              {Ge === 'lord' ? 'Lord' : Ge === 'auto' ? 'Auto' : 'Only here'}
                            </Badge>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Remove ${ce.name} from ${ROUTE_NAMES[E]}'s Path`}
                              onClick={() => A(U, E)}
                              className="text-ink-faint hover:text-madder"
                            >
                              ×
                            </button>
                          )}
                        </div>
                        {Ct && !tt && Ge !== 'auto' && (
                          <p
                            className={classNames(
                              'text-xs',
                              Ct.auto ? 'text-moss' : 'text-ink-soft',
                            )}
                          >
                            {describeRecruitmentRequirement(Ct, ROUTE_NAMES[E])}
                            {Ct.missable && (
                              <span className="ml-1">
                                <Badge tone="madder">Missable</Badge>
                              </span>
                            )}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
                {O.length === j.size && (
                  <p className="mt-2 rounded-md border border-dashed border-thread px-2 py-4 text-center text-xs text-ink-faint">
                    Drop units here
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    (s((U) =>
                      updateRouteState(U, E, (ce) => ({
                        ...ce,
                        team: O,
                      })),
                    ),
                      navigate(`/team?route=${E}`));
                  }}
                  className="mt-3 text-left text-sm text-woad underline"
                >
                  Check this team
                </button>
              </section>
            );
          })}
        </div>
      </div>
      <p className="mt-8 text-sm text-ink-soft">
        Green cards are already on that route: the lord, units who join automatically, and units no
        other route can recruit{B.length ? ` (${B.map((E) => E.name).join(', ')})` : ''}. They count
        toward the team size and can't be removed; bench them in Part II if you'd rather.
      </p>
      {n.length > 0 && (
        <p className="mt-2 text-sm text-ink-soft">
          {'Joining everyone in Part III, no route needed: '}
          {n.map((E) => E.name).join(', ')}.
        </p>
      )}
    </>
  );
}
