import { useMemo, useState } from 'react';

import { Gk } from '../components/LoadoutEditor';
import {
  RecordLink,
  TextInput,
  SegmentedControl,
  Badge,
  SelectField,
  Section,
  Value,
  Button as Comp_ge,
  PageHeader as Comp_ve,
  Portrait as Comp_ze,
} from '../components/ui';
import { useRouteState } from '../hooks/useRouteState';
import { useViewRoute } from '../hooks/useViewRoute';
import { GROWTH_STATS } from '../lib/classFit';
import { checkClassExam } from '../lib/exams';
import { capitalize, classNames } from '../lib/format';
import { ROUTE_NAMES, STAT_LABELS, SKILL_LABELS } from '../lib/labels';
import { getNextLearnsetStep } from '../lib/learnsets';
import { getRenownMilestones, getRouteRecruits } from '../lib/recruitment';
import { toggleInList } from '../lib/routeState';
import { navigate, updateQuery, Link as Comp_le } from '../lib/router';
import { ROUTE_IDS } from '../lib/userState';
import { useApp } from '../state/AppProvider';
function uk(e) {
  return e == null
    ? {
        level: 'unknown',
        text: 'Check the pass % in the exam menu and note it here.',
      }
    : e >= 100
      ? {
          level: 'sure',
          text: 'Guaranteed pass.',
        }
      : e >= 75
        ? {
            level: 'ok',
            text: `${e}%: reasonable. A failed exam still uses the License.`,
          }
        : {
            level: 'risky',
            text: `${e}%: under 75%. A failed exam still uses the License, so train first.`,
          };
}
function Nk(e, t) {
  let a = null;
  for (let s of [...e].sort((i, r) => i.fromLevel - r.fromLevel))
    t >= s.fromLevel && (a = s.classId);
  return a;
}
function jk(e) {
  let { ch: t, classes: a, start: s, path: i, targetLevel: r, mount: n } = e,
    l = s?.level ?? t.startingLevel ?? 1,
    c = [],
    u = false;
  t.growths || c.push(`${t.name}'s growth rates aren't known, so nothing can be projected.`);
  let d = !s || !Object.values(s.stats).some((f) => f != null);
  d &&
    c.push(
      "No starting stats: showing expected gains only. Add your unit's current stats on the Roster to see totals.",
    );
  let o = a.get(Nk(i, r) ?? '') ?? null,
    m = GROWTH_STATS.map((f) => {
      let g = 0,
        y = false;
      for (let w = l + 1; w <= r; w++) {
        let A = t.growths?.[f];
        if (A == null) {
          y = true;
          continue;
        }
        let C = a.get(Nk(i, w) ?? ''),
          B = C ? C.growthModifiers?.[f] : 0;
        C && B == null && (y = true);
        let L = n ? (n.growthBonuses?.[f] ?? null) : 0;
        (n && L == null && (y = true), (g += Math.max(0, A + (B ?? 0) + (L ?? 0)) / 100));
      }
      let b = s?.stats[f],
        h = b ?? null,
        p = h == null ? null : h + g,
        v = o ? (o.statModifiers?.[f] ?? null) : null;
      return (
        (u ||= y),
        {
          stat: f,
          start: h,
          expectedGain: g,
          expected: p,
          inClass: p == null ? null : p + (v ?? 0),
          classModifier: v,
          partial: y,
        }
      );
    });
  return (
    u && c.push('Some class or mount growth modifiers are unknown, so those stats are a floor.'),
    {
      fromLevel: l,
      toLevel: r,
      stats: m,
      partial: u || d,
      notes: c,
    }
  );
}
function Rk(e, t, a, s) {
  let i = GROWTH_STATS.map((u) => {
      let d = 0,
        o = 0;
      for (let m of t) {
        d += m.gains[u] ?? 0;
        let f = e.growths?.[u],
          g = m.classId ? a.get(m.classId) : undefined,
          y = g ? (g.growthModifiers?.[u] ?? 0) : 0,
          b = s ? (s.growthBonuses?.[u] ?? 0) : 0;
        f == null || o == null ? (o = null) : (o += Math.max(0, f + y + b) / 100);
      }
      return {
        stat: u,
        actual: d,
        expected: o,
        diff: o == null ? null : d - o,
      };
    }),
    r = i.filter((u) => u.diff != null),
    n = t.length && r.length ? r.reduce((u, d) => u + d.diff, 0) : null,
    l = n == null ? null : n / Math.max(1, Math.sqrt(t.length)),
    c =
      l == null
        ? 'unknown'
        : l >= 1.2
          ? 'blessed'
          : l >= 0.4
            ? 'above average'
            : l > -0.4
              ? 'about average'
              : l > -1.2
                ? 'below average'
                : 'screwed';
  return {
    levels: t.length,
    stats: i,
    total: n,
    verdict: c,
  };
}
var V2 = ['beginner', 'specialty', 'advanced', 'master', 'elephant'];
var $2 = [
  'swords',
  'spears',
  'axes',
  'bows',
  'gauntlets',
  'blackMagic',
  'whiteMagic',
  'infantry',
  'riding',
  'flying',
  'heavyArmor',
  'authority',
];
export function Pa({ route: e }) {
  return (
    <SegmentedControl
      label="Route"
      value={e}
      onChange={(t) =>
        updateQuery({
          route: t,
        })
      }
      options={ROUTE_IDS.map((t) => ({
        value: t,
        label: `${ROUTE_NAMES[t]}'s Path`,
      }))}
    />
  );
}
function Comp_jl({ value: e, onChange: t, label: a, min: s = 0, max: i = 99, className: r }) {
  return (
    <input
      type="number"
      aria-label={a}
      min={s}
      max={i}
      value={e ?? ''}
      onChange={(n) =>
        t(n.target.value === '' ? null : Math.max(s, Math.min(i, Number(n.target.value))))
      }
      className={classNames(
        'rounded-md border border-thread bg-cloth py-1 text-sm tabular text-ink',
        r ?? 'w-16 px-2 text-right',
      )}
    />
  );
}
export function Ok({ id: e }) {
  return e ? <J2 id={e} key={e} /> : <K2 />;
}
function K2() {
  let { data: e, profile: t } = useApp(),
    a = useViewRoute(),
    { state: s, update: i } = useRouteState(a),
    [r, n] = (0, useState)(''),
    l = (0, useMemo)(
      () => getRouteRecruits(e, a, s.renown, s.recruited),
      [e, a, s.renown, s.recruited],
    ),
    c = a,
    u = [...new Set([c, ...s.recruited, ...Object.keys(s.roster)])].filter((m) =>
      e.characters.some((f) => f.id === m),
    ),
    d = new Set(t.fallen.filter((m) => m.route === a).map((m) => m.characterId)),
    o = l.filter((m) => !s.recruited.includes(m.characterId) && m.characterId !== c);
  return (
    <>
      <Comp_ve
        title="Roster"
        sub="Your save's real numbers for each route: levels, classes, stats and skill ranks. Levels and items don't carry between Part I routes, so each route keeps its own roster."
      >
        <Pa route={a} />
      </Comp_ve>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <Section
            title={`${ROUTE_NAMES[a]}'s army`}
            aside={
              <span className="flex items-center gap-2">
                <select
                  aria-label="Add a recruit"
                  value={r}
                  onChange={(m) => n(m.target.value)}
                  className="rounded-md border border-thread bg-cloth px-2 py-1 text-sm text-ink"
                >
                  <option value="">Add a recruit…</option>
                  {o.map((m) => (
                    <option value={m.characterId} key={m.characterId}>
                      {e.characters.find((f) => f.id === m.characterId)?.name}
                    </option>
                  ))}
                </select>
                <Comp_ge
                  disabled={!r}
                  onClick={() => (
                    i((m) => ({
                      ...m,
                      recruited: toggleInList(m.recruited, r, true),
                    })),
                    n('')
                  )}
                >
                  Add
                </Comp_ge>
              </span>
            }
          >
            <ul className="divide-y divide-thread/70 rounded-lg border border-thread bg-cloth">
              {u.map((m) => (
                <Y2
                  id={m}
                  route={a}
                  unit={s.roster[m]}
                  fallen={d.has(m)}
                  isLord={m === c}
                  key={m}
                />
              ))}
            </ul>
            {u.length <= 1 && (
              <p className="mt-3 text-sm text-ink-soft">
                Add the units you've recruited, or tick them on the Recruitment screen.
              </p>
            )}
          </Section>
          <Z2 route={a} />
        </div>
        <aside className="min-w-0">
          <Q2 route={a} />
        </aside>
      </div>
    </>
  );
}
function Y2({ id: e, route: t, unit: a, fallen: s, isLord: i }) {
  let { data: r } = useApp(),
    n = r.characters.find((d) => d.id === e),
    l = a?.classId ? r.classes.find((d) => d.id === a.classId) : null,
    c = (0, useMemo)(() => {
      if (!a) return [];
      let d = [];
      for (let [o, m] of Object.entries(a.ranks)) {
        let f = getNextLearnsetStep(n, o, m, r.meta.ranks);
        if (f && f.step.kind === 'spell') {
          let g = r.spells.find((y) => y.id === f.step.id)?.name ?? f.step.id;
          d.push(`${f.ranksAway} rank${f.ranksAway > 1 ? 's' : ''} to ${g}`);
        }
      }
      return d.slice(0, 2);
    }, [a, n, r]),
    u = a
      ? Object.entries(a.ranks)
          .sort((d, o) => r.meta.ranks.indexOf(o[1]) - r.meta.ranks.indexOf(d[1]))
          .slice(0, 3)
      : [];
  return (
    <li>
      <Comp_le
        to={`/roster/${e}?route=${t}`}
        className={classNames(
          'grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2 hover:bg-cloth-2',
          s && 'opacity-50',
        )}
      >
        <Comp_ze name={n.name} url={n.portrait?.url} size={36} />
        <span className="min-w-0">
          <span className="font-medium text-ink">{n.name}</span>
          {i && (
            <span className="ml-2">
              <Badge tone="madder">Lord</Badge>
            </span>
          )}
          {s && <Badge>Fallen</Badge>}
          <span className="block truncate text-sm text-ink-soft">
            {a?.level != null ? `Lv ${a.level}` : 'Level not set'}
            {l ? `, ${l.name}` : ''}
            {u.length ? `; ${u.map(([d, o]) => `${SKILL_LABELS[d] ?? d} ${o}`).join(', ')}` : ''}
          </span>
        </span>
        <span className="hidden text-right text-sm text-woad sm:block">{c.join('; ')}</span>
      </Comp_le>
    </li>
  );
}
function Q2({ route: e }) {
  let { data: t } = useApp(),
    { state: a, update: s } = useRouteState(e),
    i = (0, useMemo)(
      () =>
        a.renown != null ? getRenownMilestones(t, e, a.renown, Math.min(12, a.renown + 4)) : [],
      [t, e, a.renown],
    ),
    r = (n) => t.characters.find((l) => l.id === n)?.name ?? n;
  return (
    <Section title="Renown and Licenses">
      <label className="flex items-center justify-between gap-3 text-sm text-ink-soft">
        Renown level
        <Comp_jl
          value={a.renown}
          onChange={(n) =>
            s((l) => ({
              ...l,
              renown: n,
            }))
          }
          label="Renown level"
          max={20}
        />
      </label>
      <div className="mt-3 space-y-1.5">
        {V2.map((n) => (
          <div className="flex items-center justify-between gap-3 text-sm" key={n}>
            <span className="text-ink-soft">
              {capitalize(n)}
              {' Licenses'}
            </span>
            <span className="flex items-center gap-1">
              <button
                type="button"
                aria-label={`One fewer ${n} License`}
                onClick={() =>
                  s((l) => ({
                    ...l,
                    licenses: {
                      ...l.licenses,
                      [n]: Math.max(0, (l.licenses[n] ?? 0) - 1),
                    },
                  }))
                }
                className="h-7 w-7 rounded-md border border-thread"
              >
                −
              </button>
              <span className="w-6 text-center tabular">{a.licenses[n] ?? 0}</span>
              <button
                type="button"
                aria-label={`One more ${n} License`}
                onClick={() =>
                  s((l) => ({
                    ...l,
                    licenses: {
                      ...l.licenses,
                      [n]: (l.licenses[n] ?? 0) + 1,
                    },
                  }))
                }
                className="h-7 w-7 rounded-md border border-thread"
              >
                +
              </button>
            </span>
          </div>
        ))}
      </div>
      <h3 className="mt-5 mb-2 font-display text-lg">Coming up</h3>
      {a.renown == null ? (
        <p className="text-sm text-ink-soft">
          Enter your Renown level to see what the next levels unlock.
        </p>
      ) : i.length === 0 ? (
        <p className="text-sm text-ink-soft">Nothing recorded for the next few levels.</p>
      ) : (
        <ol className="space-y-2 text-sm">
          {i.map((n) => (
            <li className="rounded-md border border-thread bg-cloth px-3 py-2" key={n.level}>
              <span className="font-medium">
                {'Renown '}
                {n.level}
              </span>
              {n.exams.length > 0 && (
                <span className="block text-ink-soft">
                  {n.exams.map(capitalize).join(', ')}
                  {' exams open'}
                </span>
              )}
              {n.recruits.length > 0 && (
                <span className="block text-ink-soft">
                  {'Recruit: '}
                  {n.recruits
                    .map(
                      (l) =>
                        `${r(l.characterId)}${l.supportLevel != null ? ` (support ${l.supportLevel})` : ''}`,
                    )
                    .join(', ')}
                </span>
              )}
              {n.classes.length > 0 && (
                <span className="block text-ink-soft">
                  {'Classes: '}
                  {n.classes.map((l) => t.classes.find((c) => c.id === l)?.name).join(', ')}
                </span>
              )}
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}
function Z2({ route: e }) {
  let { data: t, profile: a, updateProfile: s } = useApp(),
    { state: i } = useRouteState(e),
    [r, n] = (0, useState)(''),
    [l, c] = (0, useState)(''),
    [u, d] = (0, useState)(''),
    o = a.fallen.filter((f) => f.route === e),
    m = [...new Set([e, ...i.recruited, ...Object.keys(i.roster)])];
  return (
    <Section
      title="Fallen units"
      aside={
        a.mode === 'classic' ? 'Classic: deaths are permanent' : 'Casual: units retreat instead'
      }
    >
      {o.length ? (
        <ul className="mb-3 space-y-1.5 text-sm">
          {o.map((f) => (
            <li
              className="flex flex-wrap items-baseline gap-2 rounded-md border border-thread bg-cloth px-3 py-2"
              key={f.id}
            >
              <span className="font-medium">
                {t.characters.find((g) => g.id === f.characterId)?.name ?? f.characterId}
              </span>
              <span className="text-ink-soft">
                {'Part '}
                {f.part === 1 ? 'I' : f.part === 2 ? 'II' : 'III'}
                {', '}
                {f.chapter || 'chapter not noted'}
                {f.killedBy ? `, by ${f.killedBy}` : ''}
              </span>
              <button
                type="button"
                className="ml-auto text-xs text-ink-faint underline"
                onClick={() =>
                  s((g) => ({
                    ...g,
                    fallen: g.fallen.filter((y) => y.id !== f.id),
                  }))
                }
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-3 text-sm text-ink-soft">No one has fallen on this route.</p>
      )}
      <div className="flex flex-wrap items-end gap-2 text-sm">
        <select
          aria-label="Who fell"
          value={r}
          onChange={(f) => n(f.target.value)}
          className="rounded-md border border-thread bg-cloth px-2 py-1.5 text-ink"
        >
          <option value="">Who fell…</option>
          {m.map((f) => (
            <option value={f} key={f}>
              {t.characters.find((g) => g.id === f)?.name ?? f}
            </option>
          ))}
        </select>
        <TextInput
          value={l}
          onChange={(f) => c(f.target.value)}
          placeholder="Chapter"
          aria-label="Chapter"
          className="w-40"
        />
        <TextInput
          value={u}
          onChange={(f) => d(f.target.value)}
          placeholder="Killed by"
          aria-label="Killed by"
          className="w-40"
        />
        <Comp_ge
          disabled={!r}
          onClick={() => {
            let f = a.progress[e]?.part ?? 1;
            (s((g) => ({
              ...g,
              fallen: [
                ...g.fallen,
                {
                  id: Math.random().toString(36).slice(2, 9),
                  characterId: r,
                  route: e,
                  part: f,
                  chapter: l,
                  killedBy: u,
                  note: '',
                  at: new Date().toISOString(),
                },
              ],
            })),
              n(''),
              c(''),
              d(''));
          }}
        >
          Log death
        </Comp_ge>
      </div>
    </Section>
  );
}
function J2({ id: e }) {
  let { data: t, profile: a } = useApp(),
    s = useViewRoute(),
    { unit: i, updateUnit: r, update: n } = useRouteState(s),
    l = t.characters.find((o) => o.id === e);
  if (!l)
    return (
      <Comp_ve
        title="Not on your roster"
        sub={
          <Comp_le to="/roster" className="underline">
            Back to the roster
          </Comp_le>
        }
      />
    );
  let c = i(e),
    u = (o) => r(e, o),
    d = t.classes.filter((o) => !o.enemyOnly);
  return (
    <>
      <p className="text-ink-soft">
        <Comp_le to={`/roster?route=${s}`} className="hover:underline">
          Roster
        </Comp_le>{' '}
        {'\xB7 '}
        {ROUTE_NAMES[s]}'s Path
      </p>
      <div className="mb-6 flex flex-wrap items-center gap-5">
        <Comp_ze name={l.name} url={l.portrait?.url} size={72} />
        <div className="min-w-[12rem] flex-1">
          <h1 className="font-display text-4xl leading-none">{l.name}</h1>
          <p className="mt-1 text-sm">
            <RecordLink type="character" id={l.id}>
              Character page
            </RecordLink>
          </p>
        </div>
        <Comp_ge
          tone="danger"
          onClick={() => {
            (n((o) => {
              let m = {
                ...o.roster,
              };
              return (
                delete m[e],
                {
                  ...o,
                  roster: m,
                  recruited: o.recruited.filter((f) => f !== e),
                }
              );
            }),
              navigate(`/roster?route=${s}`));
          }}
        >
          Remove from this route
        </Comp_ge>
      </div>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <Section title="Now">
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <label className="flex items-center gap-2 text-ink-soft">
                {'Level '}
                <Comp_jl
                  value={c.level}
                  onChange={(o) =>
                    u((m) => ({
                      ...m,
                      level: o,
                    }))
                  }
                  label="Level"
                  max={99}
                />
              </label>
              <SelectField
                label="Class"
                value={c.classId ?? ''}
                onChange={(o) =>
                  u((m) => ({
                    ...m,
                    classId: o || null,
                  }))
                }
              >
                <option value="">Not set</option>
                {d.map((o) => (
                  <option value={o.id} key={o.id}>
                    {o.name}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="Mount"
                value={c.mountId ?? ''}
                onChange={(o) =>
                  u((m) => ({
                    ...m,
                    mountId: o || null,
                  }))
                }
              >
                <option value="">None</option>
                {t.mounts.map((o) => (
                  <option value={o.id} key={o.id}>
                    {o.name}
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="mt-4 grid grid-cols-5 gap-x-2 gap-y-3">
              {t.meta.stats.map((o) => (
                <label
                  className="flex min-w-0 flex-col items-center gap-1 text-xs text-ink-soft"
                  key={o.id}
                >
                  {o.short ?? o.name}
                  <Comp_jl
                    value={c.stats[o.id] ?? null}
                    onChange={(m) =>
                      u((f) => ({
                        ...f,
                        stats: {
                          ...f.stats,
                          [o.id]: m,
                        },
                      }))
                    }
                    label={o.name}
                    className="w-full min-w-0 px-1 text-center"
                  />
                </label>
              ))}
            </div>
          </Section>
          <Section title="Skill ranks" aside="Next unlock shown beside each">
            <div className="grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2">
              {$2.map((o) => {
                let m = c.ranks[o] ?? '',
                  f = m ? getNextLearnsetStep(l, o, m, t.meta.ranks) : null,
                  g = f
                    ? (t.spells.find((h) => h.id === f.step.id)?.name ??
                      t.combatArts.find((h) => h.id === f.step.id)?.name ??
                      f.step.id)
                    : null,
                  y = l.skills.strengths?.includes(o),
                  b = l.skills.weaknesses?.includes(o);
                return (
                  <div className="flex items-center gap-2 text-sm" key={o}>
                    <span
                      className={classNames(
                        'w-28',
                        y ? 'text-moss' : b ? 'text-madder' : 'text-ink-soft',
                      )}
                      title={y ? 'Strength' : b ? 'Weakness' : undefined}
                    >
                      {y ? '\u25B2 ' : b ? '\u25BC ' : ''}
                      {SKILL_LABELS[o] ?? o}
                    </span>
                    <select
                      aria-label={`${SKILL_LABELS[o] ?? o} rank`}
                      value={m}
                      onChange={(h) =>
                        u((p) => ({
                          ...p,
                          ranks: {
                            ...p.ranks,
                            [o]: h.target.value,
                          },
                        }))
                      }
                      className="rounded-md border border-thread bg-cloth px-1.5 py-0.5 text-ink"
                    >
                      <option value="">–</option>
                      {t.meta.ranks.map((h) => (
                        <option value={h} key={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                    {f && g && (
                      <span className="truncate text-xs text-woad">
                        {f.ranksAway}
                        {' to '}
                        {g}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </Section>
          <X2 id={e} unit={c} set={u} />
          <Gk id={e} unit={c} set={u} />
        </div>
        <div className="min-w-0">
          <Comp_eS id={e} unit={c} set={u} route={s} />
          <Comp_tS id={e} unit={c} pinned={a.pinnedPaths[e] ?? []} />
          <Comp_aS id={e} unit={c} set={u} />
        </div>
      </div>
    </>
  );
}
function X2({ unit: e, set: t }) {
  let { data: a } = useApp(),
    [s, i] = (0, useState)(''),
    r = (c) => a.classes.find((u) => u.id === c)?.name ?? c,
    n = e.mastered.map((c) => a.classes.find((u) => u.id === c)).filter((c) => !!c && c.mastery),
    l = e.certified.filter((c) => !e.mastered.includes(c));
  return (
    <Section title="Certified and mastered" aside="Mastered abilities carry over to every class">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <select
          aria-label="Add a certified class"
          value={s}
          onChange={(c) => i(c.target.value)}
          className="rounded-md border border-thread bg-cloth px-2 py-1 text-ink"
        >
          <option value="">Add a certified class…</option>
          {a.classes
            .filter((c) => !c.enemyOnly && !e.certified.includes(c.id))
            .map((c) => (
              <option value={c.id} key={c.id}>
                {c.name}
              </option>
            ))}
        </select>
        <Comp_ge
          disabled={!s}
          onClick={() => (
            t((c) => ({
              ...c,
              certified: toggleInList(c.certified, s, true),
            })),
            i('')
          )}
        >
          Add
        </Comp_ge>
      </div>
      {e.certified.length > 0 && (
        <ul className="mt-3 space-y-1.5 text-sm">
          {e.certified.map((c) => (
            <li className="flex flex-wrap items-center gap-2" key={c}>
              <RecordLink type="class" id={c}>
                {r(c)}
              </RecordLink>
              <label className="inline-flex items-center gap-1 text-ink-soft">
                <input
                  type="checkbox"
                  checked={e.mastered.includes(c)}
                  onChange={(u) =>
                    t((d) => ({
                      ...d,
                      mastered: toggleInList(d.mastered, c, u.target.checked),
                    }))
                  }
                />
                {' Mastered'}
              </label>
              <button
                type="button"
                className="ml-auto text-xs text-ink-faint underline"
                onClick={() =>
                  t((u) => ({
                    ...u,
                    certified: u.certified.filter((d) => d !== c),
                    mastered: u.mastered.filter((d) => d !== c),
                  }))
                }
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      {n.length > 0 && (
        <p className="mt-3 text-sm text-ink-soft">
          Abilities owned:{' '}
          {n.map((c, u) => (
            <span title={c.mastery.effect ?? undefined} key={c.id}>
              {u ? ', ' : ''}
              {c.mastery.name}
              {c.mastery.requires
                ? ` (${c.mastery.requires === 'mounted' ? 'mounted only' : 'infantry only'})`
                : ''}
            </span>
          ))}
        </p>
      )}
      {l.length > 0 && (
        <p className="mt-1 text-sm text-ink-soft">
          {'Still to master: '}
          {l.map(r).join(', ')}.
        </p>
      )}
    </Section>
  );
}
function Comp_eS({ id: e, unit: t, set: a, route: s }) {
  let { data: i, profile: r } = useApp(),
    { state: n } = useRouteState(s),
    l = i.characters.find((b) => b.id === e),
    c = r.pinnedPaths[e] ?? [],
    u = t.plannedClass ?? c[c.length - 1] ?? '',
    d = i.classes.find((b) => b.id === u),
    o = d
      ? checkClassExam(
          l,
          d,
          {
            level: t.level,
            ranks: t.ranks,
            certified: t.certified,
            mastered: t.mastered,
          },
          {
            ranks: i.meta.ranks,
            renown: n.renown,
            route: s,
            licenses: n.licenses,
            unlockedClasses: n.unlockedClasses,
            questsDone: n.questsDone,
          },
        )
      : null,
    m = d ? (t.examChances[d.id] ?? null) : null,
    f = uk(m),
    g = (b) =>
      b === true ? (
        <span className="text-moss">✓</span>
      ) : b === false ? (
        <span className="text-madder">✗</span>
      ) : (
        <span className="text-ink-faint">?</span>
      ),
    y = (b, h) =>
      (b === 'spell'
        ? i.spells.find((p) => p.id === h)?.name
        : i.combatArts.find((p) => p.id === h)?.name) ?? h;
  return (
    <Section title="Class path planner">
      <SelectField
        label="Target class"
        value={u}
        onChange={(b) =>
          a((h) => ({
            ...h,
            plannedClass: b || null,
          }))
        }
      >
        <option value="">Pick a class…</option>
        {i.classes
          .filter((b) => !b.enemyOnly && b.tier !== 'base')
          .map((b) => (
            <option value={b.id} key={b.id}>
              {b.name}
              {' ('}
              {capitalize(b.tier)})
            </option>
          ))}
      </SelectField>
      {c.length > 0 && !t.plannedClass && (
        <p className="mt-1 text-xs text-ink-faint">
          {'From the path you pinned on '}
          {l.name}'s page.
        </p>
      )}
      {o && d && (
        <div className="mt-4 space-y-3 text-sm">
          {o.alreadyCertified && <p className="text-moss">Already certified.</p>}
          {o.blocked && <p className="text-madder">{o.blocked}</p>}
          <table className="w-full">
            <tbody>
              {o.skills.map((b) => (
                <tr className="border-b border-thread/60" key={b.skill}>
                  <td className="py-1">
                    {g(b.short === 0)} {SKILL_LABELS[b.skill] ?? b.skill} {b.need}
                    {b.anyOf && <span className="text-ink-faint">{' (one of)'}</span>}
                  </td>
                  <td className="py-1 text-right text-ink-soft">
                    {b.short
                      ? `${b.short} rank${b.short > 1 ? 's' : ''} to go (now ${b.have ?? 'E'})`
                      : 'met'}
                  </td>
                </tr>
              ))}
              <tr className="border-b border-thread/60">
                <td className="py-1">
                  {g(o.renown.ok)}
                  {' Renown '}
                  {o.renown.need ?? '\u2013'}
                </td>
                <td className="py-1 text-right text-ink-soft">
                  {o.renown.have != null
                    ? `you have ${o.renown.have}`
                    : 'set your Renown on the Roster'}
                </td>
              </tr>
              <tr className="border-b border-thread/60">
                <td className="py-1">
                  {g(o.level.ok)}
                  {' Level '}
                  {o.level.need ?? '\u2013'}
                </td>
                <td className="py-1 text-right text-ink-soft">
                  {o.level.have != null ? `now ${o.level.have}` : 'level not set'}
                </td>
              </tr>
              <tr className="border-b border-thread/60">
                <td className="py-1">
                  {o.license.tier ? g(o.license.ok) : g(null)}{' '}
                  {o.license.tier
                    ? `${capitalize(o.license.tier)} License`
                    : (o.license.item ?? 'No License')}
                </td>
                <td className="py-1 text-right text-ink-soft">
                  {o.license.tier ? `you hold ${o.license.have}` : ''}
                </td>
              </tr>
              {o.unlock.needed && (
                <tr>
                  <td className="py-1">
                    {g(o.unlock.ok)}
                    {' Unlock'}
                  </td>
                  <td className="py-1 text-right text-ink-soft">
                    {o.unlock.ok === false
                      ? `not on ${ROUTE_NAMES[s]}'s route`
                      : o.unlock.ok
                        ? 'unlocked'
                        : 'tick it on Quests when done'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          {o.onTheWay.length > 0 && (
            <p className="text-ink-soft">
              Learned on the way:{' '}
              {o.onTheWay.map((b, h) => (
                <span key={b.id + h}>
                  {h ? ', ' : ''}
                  {y(b.kind, b.id)}
                  {' ('}
                  {SKILL_LABELS[b.skill]} {b.rank})
                </span>
              ))}
            </p>
          )}
          {o.mastery?.name && (
            <p className="text-ink-soft">
              {'Mastery: '}
              <span className="text-ink">{o.mastery.name}</span> {o.mastery.owned ? '(owned)' : ''}{' '}
              {o.mastery.effect ?? ''}
            </p>
          )}
          <div className="rounded-md border border-thread bg-cloth px-3 py-2">
            <label className="flex flex-wrap items-center gap-2">
              Pass % shown in the exam menu
              <Comp_jl
                value={m}
                onChange={(b) =>
                  a((h) => ({
                    ...h,
                    examChances: {
                      ...h.examChances,
                      ...(b == null
                        ? {}
                        : {
                            [d.id]: b,
                          }),
                    },
                  }))
                }
                label="Exam pass percent"
                max={100}
              />
            </label>
            <p
              className={classNames(
                'mt-1',
                f.level === 'risky'
                  ? 'text-madder'
                  : f.level === 'unknown'
                    ? 'text-ink-faint'
                    : 'text-moss',
              )}
            >
              {f.text}
            </p>
          </div>
          <p className={classNames('font-medium', o.ready ? 'text-moss' : 'text-ink')}>
            {o.ready ? 'Ready for the exam.' : `Still needed: ${o.missing.join(', ')}.`}
          </p>
        </div>
      )}
    </Section>
  );
}
function Comp_tS({ id: e, unit: t, pinned: a }) {
  let { data: s } = useApp(),
    i = s.characters.find((h) => h.id === e),
    [r, n] = (0, useState)(null),
    l = (0, useMemo)(() => new Map(s.classes.map((h) => [h.id, h])), [s.classes]),
    c = {
      beginner: 5,
      specialty: 20,
      advanced: 35,
      master: 45,
      divine: 45,
    },
    u = t.level ?? i.startingLevel ?? 1,
    o = Object.values(t.stats).some((h) => h != null)
      ? {
          level: u,
          stats: t.stats,
        }
      : i.baseStats
        ? {
            level: i.startingLevel ?? u,
            stats: i.baseStats,
          }
        : {
            level: u,
            stats: {},
          },
    m = [...a, ...(t.plannedClass && !a.includes(t.plannedClass) ? [t.plannedClass] : [])],
    f = [
      ...(t.classId
        ? [
            {
              classId: t.classId,
              fromLevel: 1,
            },
          ]
        : []),
      ...m
        .map((h) => l.get(h))
        .filter((h) => !!h)
        .map((h) => ({
          classId: h.id,
          fromLevel: Math.max(u + 1, c[h.tier] ?? u + 1),
        })),
    ],
    g = r ?? Math.max(u + 1, Math.min(60, u < 35 ? 40 : u + 10)),
    y = jk({
      ch: i,
      classes: l,
      start: o,
      path: f,
      targetLevel: g,
      mount: t.mountId ? s.mounts.find((h) => h.id === t.mountId) : null,
    }),
    b = [...f].reverse().find((h) => h.fromLevel <= g);
  return (
    <Section
      title="Stat projection"
      aside={
        <span className="flex items-center gap-2">
          {'to level '}
          <Comp_jl value={g} onChange={n} label="Target level" max={99} />
        </span>
      }
    >
      <p className="mb-2 text-sm text-ink-soft">
        {'From level '}
        {y.fromLevel}
        {f.length
          ? `, ${f.map((h) => `${l.get(h.classId)?.name} from Lv ${h.fromLevel}`).join(' \u2192 ')}`
          : ', no class set'}
        . Expected values, before stat boosters.
      </p>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-ink-soft">
            <th className="py-1 text-left font-medium">Stat</th>
            <th className="py-1 text-right font-medium">Now</th>
            <th className="py-1 text-right font-medium">Gain</th>
            <th className="py-1 text-right font-medium">Expected</th>
            <th
              className="py-1 text-right font-medium"
              title="With the final class's flat stat modifier"
            >
              {b ? `As ${l.get(b.classId)?.name}` : 'In class'}
            </th>
          </tr>
        </thead>
        <tbody>
          {y.stats.map((h) => (
            <tr className="border-t border-thread/60" key={h.stat}>
              <td className="py-1">{STAT_LABELS[h.stat]}</td>
              <td className="py-1 text-right tabular">
                <Value v={h.start} />
              </td>
              <td className="py-1 text-right tabular">
                +{h.expectedGain.toFixed(1)}
                {h.partial ? '*' : ''}
              </td>
              <td className="py-1 text-right tabular font-medium">
                {h.expected == null ? <Value v={null} /> : h.expected.toFixed(1)}
              </td>
              <td className="py-1 text-right tabular">
                {h.inClass == null ? <Value v={null} /> : h.inClass.toFixed(1)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {y.notes.map((h) => (
        <p className="mt-1 text-xs text-ink-faint" key={h}>
          {h}
        </p>
      ))}
    </Section>
  );
}
function Comp_aS({ id: e, unit: t, set: a }) {
  let { data: s } = useApp(),
    i = s.characters.find((o) => o.id === e),
    r = (0, useMemo)(() => new Map(s.classes.map((o) => [o.id, o])), [s.classes]),
    [n, l] = (0, useState)({}),
    c = Rk(i, t.levelUps, r, t.mountId ? s.mounts.find((o) => o.id === t.mountId) : null),
    u = (t.levelUps[t.levelUps.length - 1]?.level ?? t.level ?? i.startingLevel ?? 1) + 1,
    d = {
      blessed: 'text-moss',
      'above average': 'text-moss',
      'about average': 'text-ink',
      'below average': 'text-weld',
      screwed: 'text-madder',
      unknown: 'text-ink-faint',
    }[c.verdict];
  return (
    <Section
      title="Level-up log"
      aside={
        c.levels ? (
          <span className={d}>
            {capitalize(c.verdict)}
            {' over '}
            {c.levels}
            {' level'}
            {c.levels > 1 ? 's' : ''}
          </span>
        ) : undefined
      }
    >
      <div className="rounded-md border border-thread bg-cloth px-3 py-2 text-sm">
        <p className="mb-2 text-ink-soft">
          {'Level '}
          {u}
          {t.classId ? ` as ${r.get(t.classId)?.name}` : ''}: tick what went up
        </p>
        <div className="flex flex-wrap gap-2">
          {GROWTH_STATS.map((o) => (
            <label
              className={classNames(
                'inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1',
                n[o] ? 'border-moss bg-moss-soft' : 'border-thread',
              )}
              key={o}
            >
              <input
                type="checkbox"
                checked={!!n[o]}
                onChange={(m) =>
                  l((f) => ({
                    ...f,
                    [o]: m.target.checked ? 1 : 0,
                  }))
                }
                className="sr-only"
              />
              {STAT_LABELS[o]}
            </label>
          ))}
          <Comp_ge
            tone="primary"
            onClick={() => {
              (a((o) => ({
                ...o,
                level: u,
                levelUps: [
                  ...o.levelUps,
                  {
                    level: u,
                    classId: o.classId,
                    gains: Object.fromEntries(Object.entries(n).filter(([, m]) => m)),
                  },
                ],
                stats: Object.fromEntries(
                  Object.entries({
                    ...o.stats,
                  }).map(([m, f]) => [m, f != null && n[m] ? f + 1 : f]),
                ),
              })),
                l({}));
            }}
          >
            {'Log level '}
            {u}
          </Comp_ge>
        </div>
      </div>
      {c.levels > 0 && (
        <>
          <table className="mt-3 w-full text-center text-sm">
            <thead>
              <tr className="text-ink-soft">
                <th />
                {c.stats.map((o) => (
                  <th className="py-1 font-medium" key={o.stat}>
                    {STAT_LABELS[o.stat]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th className="py-1 text-left font-medium text-ink-soft">Gained</th>
                {c.stats.map((o) => (
                  <td className="tabular" key={o.stat}>
                    {o.actual}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="py-1 text-left font-medium text-ink-soft">Expected</th>
                {c.stats.map((o) => (
                  <td className="tabular text-ink-soft" key={o.stat}>
                    {o.expected == null ? '\u2013' : o.expected.toFixed(1)}
                  </td>
                ))}
              </tr>
              <tr>
                <th className="py-1 text-left font-medium text-ink-soft">Luck</th>
                {c.stats.map((o) => (
                  <td
                    className={classNames(
                      'tabular',
                      o.diff != null && o.diff >= 1 && 'text-moss',
                      o.diff != null && o.diff <= -1 && 'text-madder',
                    )}
                    key={o.stat}
                  >
                    {o.diff == null ? '\u2013' : `${o.diff > 0 ? '+' : ''}${o.diff.toFixed(1)}`}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
          <button
            type="button"
            className="mt-2 text-xs text-ink-faint underline"
            onClick={() =>
              a((o) => ({
                ...o,
                levelUps: o.levelUps.slice(0, -1),
              }))
            }
          >
            Undo last level-up
          </button>
        </>
      )}
    </Section>
  );
}
