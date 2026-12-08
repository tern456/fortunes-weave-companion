import { useMemo, useState } from 'react';

import {
  TextInput,
  SegmentedControl,
  TierBadge,
  Badge,
  Section,
  Button as Comp_ge,
  PageHeader as Comp_ve,
  Portrait as Comp_ze,
} from '../components/ui';
import { isCharacterOnRoute, isClassAvailableOnRoute } from '../lib/classFit';
import { capitalize, classNames, formatSourceUrl } from '../lib/format';
import { ROUTE_NAMES, TIER_STYLES } from '../lib/labels';
import { updateQuery, useRoute, Link as Comp_le } from '../lib/router';
import { TIER_POINTS, TIER_LETTERS } from '../lib/tiers';
import { Kc } from './classes-shared';
import { useApp } from '../state/AppProvider';
var z2 =
  /^[\s#>*_~|]*([SABCDF][+-]?)[*_~]*(?:\s*tier\b[*_~]*\s*[:|\-–—=]*|\s*[:|\-–—=]+|\s*$)\s*(.*)$/i;
var Bf = (e) =>
  e
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['’.*_~`]/g, '')
    .replace(/\(.*?\)/g, '')
    .replace(/^the\s+/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
function Fk(e, t) {
  let a = new Map();
  for (let c of t) (a.set(Bf(c.name), c.id), a.set(Bf(c.id.replace(/-/g, ' ')), c.id));
  let s = [],
    i = [],
    r = new Set(),
    n = null,
    l = (c, u) => {
      let d = c.replace(/^[\s\-•*·\d.)]+/, '').trim();
      if (!d) return;
      let o = Bf(d);
      if (!o) return;
      let m = a.get(o) ?? a.get(o.replace(/s$/, ''));
      if (!m)
        return void i.push({
          name: d,
          letter: u,
        });
      r.has(m) ||
        (r.add(m),
        s.push({
          name: d,
          ids: [m],
          letter: u,
        }));
    };
  for (let c of e.split(/\r?\n/)) {
    if (!c.trim()) continue;
    let u = z2.exec(c);
    if (u) {
      if (((n = u[1].toUpperCase()), u[2]))
        for (let d of u[2].split(/[,/|;]|\s{2,}|\s+-\s+/)) l(d, n);
      continue;
    }
    if (n) for (let d of c.split(/[,/|;]/)) l(d, n);
  }
  return {
    entries: s,
    unmatched: i,
  };
}
function Ck(e) {
  let t = e.date ?? new Date().toISOString().slice(0, 10);
  return {
    id: `mine-${
      e.site
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'custom'
    }-${Date.now().toString(36)}`,
    focus: 'overall',
    site: e.site,
    url: e.url,
    date: t,
    kind: e.kind,
    weight: e.weight,
    enabled: true,
    difficulty: null,
    phase: null,
    gameVersion: null,
    notes: 'Added by you from a pasted list.',
    entries: e.parsed.entries,
    bestClassVotes: [],
  };
}
export function Ak({ kind: e }) {
  let {
      data: t,
      full: a,
      classConsensus: s,
      characterConsensus: i,
      user: r,
      update: n,
      profile: l,
    } = useApp(),
    { query: c } = useRoute(),
    u = c.get('route') ?? 'all',
    [d, o] = (0, useState)(null),
    [m, f] = (0, useState)(false),
    [g, y] = (0, useState)(false),
    b = e === 'class' ? s : i,
    h = e === 'class' ? 'classes' : 'characters',
    p = (0, useMemo)(
      () =>
        e === 'class'
          ? t.classes
              .filter((S) => !S.enemyOnly && S.tier !== 'base')
              .map((S) => ({
                id: S.id,
                name: S.name,
                group: S.tier,
                colorGroup: S.group,
                dim: u !== 'all' && !isClassAvailableOnRoute(S, u),
                dimReason: S.unlock.routes.length
                  ? `${S.unlock.routes.map((_) => ROUTE_NAMES[_]).join('/')} only`
                  : undefined,
              }))
          : t.characters
              .filter((S) => g || !S.isGuest)
              .map((S) => ({
                id: S.id,
                name: S.name,
                group: 'all',
                portrait: S.portrait?.url,
                dim: u !== 'all' && !(S.id === u || isCharacterOnRoute(S, u)),
                dimReason: 'Not on this route',
              })),
      [e, t.classes, t.characters, u, g],
    ),
    v =
      e === 'class'
        ? t.meta.classTiers.filter((S) =>
            ['beginner', 'specialty', 'advanced', 'master', 'divine'].includes(S.id),
          )
        : [
            {
              id: 'all',
              name: '',
            },
          ],
    w = (S, _, E) =>
      n((M) => {
        let O = {
          ...M.overrides[h],
        };
        return (
          _ == null
            ? delete O[S]
            : (O[S] = {
                points: _,
                note: E ?? O[S]?.note ?? '',
              }),
          {
            ...M,
            overrides: {
              ...M.overrides,
              [h]: O,
            },
          }
        );
      }),
    A = a.tierSources.filter((S) => S.kind === e),
    C = d ? b.get(d) : null,
    B = p.find((S) => S.id === d),
    L = Object.keys(r.overrides[h]).length;
  return (
    <>
      <Comp_ve
        title={e === 'class' ? 'Class tier list' : 'Character tier list'}
        sub={
          e === 'class'
            ? 'A weighted average of published class rankings, recomputed when sources or patches change. Drag a class to another row to set your own score.'
            : 'Averaged from Game8, Pocket Tactics, KeenGamer, Mobalytics and any list you paste in under Sources. Some lists leave out the lords because you always field them. Drag to set your own score.'
        }
      >
        <Comp_ge onClick={() => f((S) => !S)} aria-expanded={m}>
          {m
            ? 'Hide sources'
            : `Sources (${A.filter((S) => (S.focus ?? 'overall') === 'overall' && (r.sourceToggles[S.id] ?? S.enabled)).length} on)`}
        </Comp_ge>
        {L > 0 && (
          <Comp_ge
            tone="danger"
            onClick={() =>
              n((S) => ({
                ...S,
                overrides: {
                  ...S.overrides,
                  [h]: {},
                },
              }))
            }
          >
            {'Clear '}
            {L}
            {' override'}
            {L > 1 ? 's' : ''}
          </Comp_ge>
        )}
      </Comp_ve>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <SegmentedControl
          label="Difficulty"
          value={r.settings.tierDifficulty}
          onChange={(S) =>
            n((_) => ({
              ..._,
              settings: {
                ..._.settings,
                tierDifficulty: S,
              },
            }))
          }
          options={t.meta.difficulties.map((S) => ({
            value: S.id,
            label: S.name,
            disabled: !S.available,
            title: S.note,
          }))}
        />
        <SegmentedControl
          label="Game phase"
          value={r.settings.tierPhase}
          onChange={(S) =>
            n((_) => ({
              ..._,
              settings: {
                ..._.settings,
                tierPhase: S,
              },
            }))
          }
          options={[
            {
              value: 'part1-2',
              label: 'Parts I\u2013II',
            },
            {
              value: 'part3',
              label: 'Part III',
            },
          ]}
        />
        <SegmentedControl
          label="Route"
          value={u}
          onChange={(S) =>
            updateQuery({
              route: S === 'all' ? null : S,
            })
          }
          options={[
            {
              value: 'all',
              label: 'All routes',
            },
            ...Object.entries(ROUTE_NAMES).map(([S, _]) => ({
              value: S,
              label: _,
            })),
          ]}
        />
        {e === 'character' && (
          <label className="inline-flex items-center gap-2 text-sm text-ink-soft">
            <input type="checkbox" checked={g} onChange={(S) => y(S.target.checked)} />
            {' Guests'}
          </label>
        )}
        {u === 'all' && l.route && (
          <button
            type="button"
            className="text-sm text-woad underline"
            onClick={() =>
              updateQuery({
                route: l.route,
              })
            }
          >
            Filter to my route ({ROUTE_NAMES[l.route]})
          </button>
        )}
      </div>
      {r.settings.tierPhase === 'part3' && (
        <p className="mb-4 rounded-md bg-weld-soft px-3 py-2 text-sm text-weld">
          No published list covers Part III yet, so Parts I–II rankings count at half weight here.
        </p>
      )}
      {m && <Comp_q2 kind={e} />}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-8">
        <div className="min-w-0 space-y-8">
          {v.map((S) => {
            let _ = p.filter((E) => E.group === S.id);
            return _.length ? (
              <div key={S.id}>
                {S.name && <h2 className="mb-2 font-display text-2xl">{S.name}</h2>}
                <G2
                  chips={_}
                  cons={b}
                  selected={d}
                  onSelect={o}
                  onDropTier={(E, M) => w(E, M ? TIER_POINTS[M] : null)}
                  kind={e}
                />
              </div>
            ) : null;
          })}
        </div>
        <aside className="sticky top-4 self-start">
          {C && B ? (
            <O2 r={C} chip={B} kind={e} onOverride={(S, _) => w(C.id, S, _)} />
          ) : (
            <div className="rounded-lg border border-dashed border-thread p-4 text-sm text-ink-soft">
              <p className="font-display text-lg text-ink">How the scores work</p>
              <p className="mt-2">
                S 5, A 4, B 3, C 2, D 1 (A+ is 4.5). Each source is weighted: 1.0 for well-reasoned
                lists, 0.5 for thin ones. Tiers: S from 4.5, A from 3.75, B from 3.0, C from 2.0.
              </p>
              <p className="mt-2">
                A dotted outline means low confidence: under 2 weight of sources, or sources 2+
                tiers apart. Pick any entry to see the breakdown.
              </p>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
function G2({ chips: e, cons: t, selected: a, onSelect: s, onDropTier: i, kind: r }) {
  let [n, l] = (0, useState)(null),
    c = [...TIER_LETTERS, null],
    u = (d) => (o) => {
      o.preventDefault();
      let m = o.dataTransfer.getData('text/plain');
      (m && i(m, d), l(null));
    };
  return (
    <div className="overflow-hidden rounded-lg border border-thread bg-cloth">
      {c.map((d) => {
        let o = e
            .filter((f) => (t.get(f.id)?.finalTier ?? null) === d)
            .sort(
              (f, g) =>
                (t.get(g.id)?.final ?? 0) - (t.get(f.id)?.final ?? 0) ||
                f.name.localeCompare(g.name),
            ),
          m = d ?? 'none';
        return (
          <div
            onDragOver={(f) => (f.preventDefault(), l(m))}
            onDragLeave={() => l(null)}
            onDrop={u(d)}
            className={classNames(
              'grid grid-cols-[4.5rem_minmax(0,1fr)] border-b border-thread/70 last:border-0',
              n === m && 'bg-woad-soft/50',
            )}
            key={m}
          >
            <div
              className={classNames(
                'grid place-items-center border-r border-thread/70 font-display',
                d ? classNames('text-4xl', TIER_STYLES[d].fg) : 'text-sm text-ink-faint',
              )}
            >
              {d ?? 'Unranked'}
            </div>
            <div
              className="warp flex min-h-14 flex-wrap items-center gap-2 px-3 py-2.5"
              style={{
                '--warp': d ? TIER_STYLES[d].warp : 'var(--thread)',
              }}
            >
              {o.length === 0 && (
                <span className="relative text-sm text-ink-faint">
                  {d ? '' : 'Nothing unranked'}
                </span>
              )}
              {o.map((f) => {
                let g = t.get(f.id);
                return (
                  <button
                    type="button"
                    draggable
                    onDragStart={(y) => y.dataTransfer.setData('text/plain', f.id)}
                    onClick={() => s(f.id)}
                    aria-pressed={a === f.id}
                    title={
                      f.dim
                        ? f.dimReason
                        : g?.final != null
                          ? `${g.final.toFixed(2)}${g.override ? ' (your score)' : ''}`
                          : 'Unranked'
                    }
                    className={classNames(
                      'relative inline-flex items-center gap-2 rounded-full border bg-cloth py-1 pr-3 pl-1 text-sm shadow-sm',
                      r === 'class' && 'pl-3',
                      a === f.id
                        ? 'border-ink ring-2 ring-ink/20'
                        : g?.lowConfidence
                          ? 'border-dashed border-ink-faint'
                          : 'border-thread',
                      f.dim && 'opacity-35',
                    )}
                    key={f.id}
                  >
                    {r === 'character' ? (
                      <Comp_ze name={f.name} url={f.portrait} size={24} />
                    ) : (
                      <Kc group={f.colorGroup ?? null} />
                    )}
                    <span className="text-ink">{f.name}</span>
                    {g?.final != null && (
                      <span className="tabular text-xs text-ink-faint">{g.final.toFixed(1)}</span>
                    )}
                    {g?.override && (
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-weld"
                        aria-label="Your override"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
function O2({ r: e, chip: t, kind: a, onOverride: s }) {
  let [i, r] = (0, useState)(e.override?.note ?? '');
  return (
    <div className="rounded-lg border border-thread bg-cloth p-4">
      <div className="flex items-center justify-between gap-3">
        <Comp_le
          to={a === 'class' ? `/classes/${t.id}` : `/characters/${t.id}`}
          className="font-display text-2xl hover:underline"
        >
          {t.name}
        </Comp_le>
        <TierBadge tier={e.finalTier} size="lg" />
      </div>
      <p className="mt-1 text-sm text-ink-soft">
        {e.avg != null
          ? `Consensus ${e.avg.toFixed(2)} (${e.tier}) from ${e.votes.length} source${e.votes.length === 1 ? '' : 's'}, total weight ${e.weightSum.toFixed(2)}`
          : 'No source ranks it yet'}
        {e.spread && e.votes.length > 1 ? `; spread ${e.spread.min}\u2013${e.spread.max}` : ''}.
      </p>
      {t.dim && <p className="mt-1 text-sm text-weld">{t.dimReason}</p>}
      {e.lowConfidence && (
        <p className="mt-2 text-sm text-weld">
          {'Low confidence: '}
          {e.lowConfidenceReasons.join('; ')}.
        </p>
      )}
      {e.votes.length > 0 && (
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="text-left text-ink-soft">
              <th className="py-1 font-medium">Source</th>
              <th className="py-1 font-medium">Grade</th>
              <th className="py-1 text-right font-medium">Weight</th>
            </tr>
          </thead>
          <tbody>
            {e.votes.map((n) => (
              <tr className="border-t border-thread/60 align-top" key={n.sourceId}>
                <td className="py-1">
                  {n.site}
                  {n.reasons.length > 0 && (
                    <span className="block text-xs text-ink-faint">{n.reasons.join('; ')}</span>
                  )}
                </td>
                <td className="py-1 font-display text-lg">{n.letter}</td>
                <td className="py-1 text-right tabular">
                  {n.weight === n.baseWeight ? n.weight : `${n.baseWeight} \u2192 ${n.weight}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="mt-4 border-t border-thread pt-3">
        <p className="mb-2 text-sm font-medium">Your score</p>
        <div className="flex gap-1">
          {TIER_LETTERS.map((n) => (
            <button
              type="button"
              onClick={() => s(TIER_POINTS[n], i)}
              className={classNames(
                'h-8 w-8 rounded-full font-display',
                e.override && e.finalTier === n
                  ? classNames(TIER_STYLES[n].bg, TIER_STYLES[n].fg)
                  : 'bg-cloth-2 text-ink-soft hover:text-ink',
              )}
              aria-label={`Set ${n}`}
              key={n}
            >
              {n}
            </button>
          ))}
        </div>
        <TextInput
          value={i}
          onChange={(n) => r(n.target.value)}
          onBlur={() => e.override && s(e.override.points, i)}
          placeholder="Why (saved with your score)"
          aria-label="Override note"
          className="mt-2 w-full"
        />
        {e.override && (
          <button
            type="button"
            onClick={() => s(null)}
            className="mt-2 text-sm text-ink-faint underline"
          >
            Use the consensus again
          </button>
        )}
      </div>
    </div>
  );
}
function Comp_q2({ kind: e }) {
  let { full: t, user: a, update: s } = useApp(),
    i = t.tierSources.filter((r) => r.kind === e || r.bestClassVotes.length);
  return (
    <Section
      title="Sources"
      aside={<span>Untick a source to leave it out; everything recomputes.</span>}
    >
      <P2 kind={e} />
      <ul className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-3">
        {i.map((r) => {
          let n = a.sourceToggles[r.id] ?? r.enabled;
          return (
            <li
              className={classNames(
                'rounded-md border border-thread bg-cloth px-3 py-2 text-sm',
                !n && 'opacity-60',
              )}
              key={r.id}
            >
              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  checked={n}
                  onChange={(l) =>
                    s((c) => ({
                      ...c,
                      sourceToggles: {
                        ...c.sourceToggles,
                        [r.id]: l.target.checked,
                      },
                    }))
                  }
                  className="mt-1"
                />
                <span className="min-w-0">
                  <span className="font-medium text-ink">{r.site}</span>{' '}
                  <span className="text-ink-faint">{r.date ?? 'undated'}</span>{' '}
                  <Badge tone={r.weight >= 1 ? 'moss' : 'warn'}>
                    {'weight '}
                    {r.weight}
                  </Badge>
                  {r.kind !== e && <Badge>best-class votes only</Badge>}
                  {r.focus === 'magic' && (
                    <Badge
                      tone="woad"
                      title="Rates spell lists only, so it adjusts magic classes' fit instead of this ranking"
                    >
                      spell lists only
                    </Badge>
                  )}
                  {r.id.startsWith('mine-') && <Badge tone="woad">Added by you</Badge>}
                  <span className="block text-ink-soft">
                    {r.entries.length}
                    {' ranked'}
                    {r.bestClassVotes.length ? `, ${r.bestClassVotes.length} best-class votes` : ''}
                    {r.difficulty ? `, ${capitalize(r.difficulty)}` : ''}
                    {r.phase ? `, ${r.phase === 'part1-2' ? 'Parts I\u2013II' : 'Part III'}` : ''}
                  </span>
                  {r.notes && <span className="block text-xs text-ink-faint">{r.notes}</span>}
                  {r.url && (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                      className="block truncate text-xs text-woad underline"
                    >
                      {formatSourceUrl(r.url)}
                    </a>
                  )}
                  {r.id.startsWith('mine-') && (
                    <button
                      type="button"
                      className="mt-1 text-xs text-madder underline"
                      onClick={() =>
                        s((l) => ({
                          ...l,
                          customSources: l.customSources.filter((c) => c.id !== r.id),
                        }))
                      }
                    >
                      Remove this list
                    </button>
                  )}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
function P2({ kind: e }) {
  let { full: t, update: a } = useApp(),
    [s, i] = (0, useState)(false),
    [r, n] = (0, useState)(''),
    [l, c] = (0, useState)(''),
    [u, d] = (0, useState)('0.5'),
    [o, m] = (0, useState)(''),
    [f, g] = (0, useState)(null),
    y =
      e === 'class'
        ? t.classes.map((p) => ({
            id: p.id,
            name: p.name,
          }))
        : t.characters.map((p) => ({
            id: p.id,
            name: p.name,
          })),
    b = (0, useMemo)(() => (o.trim() ? Fk(o, y) : null), [o, y]);
  if (!s)
    return (
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-md border border-dashed border-thread px-4 py-3 text-sm">
        <span className="text-ink-soft">
          Found a list on Reddit, a forum or a stream? Paste it in and it joins the average.
        </span>
        <Comp_ge onClick={() => (i(true), g(null))}>Paste a tier list</Comp_ge>
        {f && <span className="text-moss">{f}</span>}
      </div>
    );
  let h = () => {
    if (!b?.entries.length) return;
    let p = Ck({
      site: r.trim() || 'My list',
      url: l.trim(),
      kind: e,
      weight: Number(u),
      parsed: b,
    });
    (a((v) => ({
      ...v,
      customSources: [...v.customSources, p],
    })),
      g(`Added ${p.site}: ${b.entries.length} ${e === 'class' ? 'classes' : 'units'}.`),
      i(false),
      m(''),
      n(''),
      c(''));
  };
  return (
    <div className="mb-6 rounded-lg border border-thread bg-cloth p-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_auto]">
        <label className="text-sm text-ink-soft">
          Where it's from
          <TextInput
            value={r}
            onChange={(p) => n(p.target.value)}
            placeholder="e.g. r/fireemblem, u/someone"
            className="mt-1 block w-full"
          />
        </label>
        <label className="text-sm text-ink-soft">
          Link (optional)
          <TextInput
            value={l}
            onChange={(p) => c(p.target.value)}
            placeholder="https://…"
            className="mt-1 block w-full"
          />
        </label>
        <label className="text-sm text-ink-soft">
          Weight
          <select
            value={u}
            onChange={(p) => d(p.target.value)}
            className="mt-1 block rounded-md border border-thread bg-cloth px-2 py-1.5 text-ink"
          >
            <option value="1">1.0, well reasoned</option>
            <option value="0.5">0.5, community or thin</option>
            <option value="0.25">0.25, just a vibe</option>
          </select>
        </label>
      </div>
      <label className="mt-3 block text-sm text-ink-soft">
        The list, one tier per line
        <textarea
          value={o}
          onChange={(p) => m(p.target.value)}
          rows={7}
          placeholder={
            e === 'class'
              ? `S: Dancer, Guardian, Charioteer
A: Warrior, Shido
B: Sniper`
              : `S: Sirocco, Guzran
A+: Fabio, Mu
A: Peter, Olympia`
          }
          className="mt-1 w-full rounded-md border border-thread bg-cloth px-3 py-2 font-mono text-sm text-ink"
        />
      </label>
      {b && (
        <p className="mt-2 text-sm">
          <span className="text-moss">
            {'Matched '}
            {b.entries.length}
            {': '}
            {b.entries
              .slice(0, 12)
              .map((p) => `${p.name} (${p.letter})`)
              .join(', ')}
            {b.entries.length > 12 ? '\u2026' : ''}
          </span>
          {b.unmatched.length > 0 && (
            <span className="block text-weld">
              {"Didn't recognise: "}
              {b.unmatched.map((p) => p.name).join(', ')}. Check the spelling.
            </span>
          )}
        </p>
      )}
      <div className="mt-3 flex gap-2">
        <Comp_ge tone="primary" disabled={!b?.entries.length} onClick={h}>
          Add list
        </Comp_ge>
        <Comp_ge onClick={() => i(false)}>Cancel</Comp_ge>
      </div>
    </div>
  );
}
