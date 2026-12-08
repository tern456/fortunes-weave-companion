import { useMemo, useState } from 'react';

import {
  RecordLink,
  TextInput,
  SegmentedControl,
  Badge,
  Section,
  Value,
  DataTable,
  SourceLinks as Comp_mi,
  PageHeader as Comp_ve,
  Portrait as Comp_ze,
} from '../components/ui';
import { SKILL_STAT_WEIGHTS, growthToScore } from '../lib/classFit';
import { capitalize } from '../lib/format';
import { updateQuery, useRoute } from '../lib/router';
import { useApp } from '../state/AppProvider';
function yS(e, t, a) {
  let s = [],
    i = 0,
    r = SKILL_STAT_WEIGHTS[t];
  if (e.growths && r) {
    let l = Object.values(r).reduce((u, d) => u + (d ?? 0), 0),
      c = Object.entries(r).reduce((u, [d, o]) => u + (e.growths?.[d] ?? 0) * (o ?? 0), 0) / l;
    ((i += growthToScore(c + 10)), s.push(`${Math.round(c)}% average growth in what ${t} uses`));
  }
  let n = (e.learnset[t] ?? []).length;
  return (
    n &&
      ((i += Math.min(1.5, n * 0.3)),
      s.push(
        `learns ${n} ${t === 'whiteMagic' || t === 'blackMagic' ? 'spell' : 'art'}${n > 1 ? 's' : ''} in it`,
      )),
    a && a === e.id && ((i += 10), s.unshift('personal weapon')),
    s.length
      ? {
          characterId: e.id,
          score: i,
          reasons: s,
        }
      : null
  );
}
function ly(e, t, a, s = 8) {
  return e
    .filter((i) => !i.isGuest)
    .map((i) => yS(i, t, a))
    .filter((i) => !!i)
    .sort((i, r) => r.score - i.score)
    .slice(0, s);
}
var _S = {
  drop: 'Drop',
  shop: 'Shop',
  quest: 'Quest',
  preorder: 'Pre-order',
  crossGame: 'Other game',
  patch: 'Patch',
  chest: 'Chest',
  forge: 'Forge',
  other: 'Other',
};
function Comp_oy() {
  let { data: e } = useApp(),
    { query: t } = useRoute(),
    a = t.get('type') ?? 'all',
    s = t.get('rank') ?? 'all',
    i = t.get('w'),
    [r, n] = (0, useState)(''),
    l = (0, useMemo)(
      () =>
        e.weapons.filter(
          (o) =>
            (a === 'all' || o.type === a) &&
            (s === 'all' || (s === 'prf' ? !!o.prf : o.rank === s)) &&
            (!r || `${o.name} ${o.effects.join(' ')}`.toLowerCase().includes(r.toLowerCase())),
        ),
      [e.weapons, a, s, r],
    ),
    c = e.weapons.find((o) => o.id === i) ?? null,
    u = ['E', 'D', 'C', 'B', 'A', 'S'],
    d = [
      {
        key: 'name',
        label: 'Name',
        value: (o) => o.name,
        render: (o) => <span className="font-medium">{o.name}</span>,
      },
      {
        key: 'type',
        label: 'Type',
        value: (o) => o.type,
        render: (o) => capitalize(o.type),
      },
      {
        key: 'rank',
        label: 'Rank',
        value: (o) => (o.rank ? u.indexOf(o.rank) : null),
        render: (o) => <Value v={o.rank} />,
      },
      {
        key: 'might',
        label: 'Mt',
        align: 'right',
        value: (o) => o.might,
      },
      {
        key: 'hit',
        label: 'Hit',
        align: 'right',
        value: (o) => o.hit,
      },
      {
        key: 'crit',
        label: 'Crit',
        align: 'right',
        value: (o) => o.crit,
      },
      {
        key: 'weight',
        label: 'Wt',
        align: 'right',
        value: (o) => o.weight,
      },
      {
        key: 'range',
        label: 'Rng',
        value: (o) => o.range,
      },
      {
        key: 'uses',
        label: 'Uses',
        align: 'right',
        value: (o) => o.uses,
      },
      {
        key: 'effects',
        label: 'Effects',
        value: (o) => o.effects.join(', '),
        render: (o) => <span className="text-ink-soft">{o.effects.join('; ') || ''}</span>,
        className: 'max-w-[22rem]',
      },
    ];
  return (
    <>
      <Comp_ve
        title="Weapons"
        sub={`${e.weapons.length} swords, spears, axes, bows and gauntlets. Click a row for where to get it and who uses it well.`}
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <TextInput
          value={r}
          onChange={(o) => n(o.target.value)}
          placeholder="Filter by name or effect"
          aria-label="Filter weapons"
          className="w-60"
        />
        <SegmentedControl
          label="Type"
          value={a}
          onChange={(o) =>
            updateQuery({
              type: o === 'all' ? null : o,
            })
          }
          options={[
            {
              value: 'all',
              label: 'All',
            },
            ...e.meta.weaponTypes.map((o) => ({
              value: o.id,
              label: o.name + 's',
            })),
          ]}
        />
        <SegmentedControl
          label="Rank"
          value={s}
          onChange={(o) =>
            updateQuery({
              rank: o === 'all' ? null : o,
            })
          }
          options={[
            {
              value: 'all',
              label: 'Any rank',
            },
            ...u.map((o) => ({
              value: o,
              label: o,
            })),
            {
              value: 'prf',
              label: 'Personal',
            },
          ]}
        />
      </div>
      <div className={c ? 'grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6' : ''}>
        <DataTable
          rows={l}
          columns={d}
          rowKey={(o) => o.id}
          onRow={(o) =>
            updateQuery({
              w: o.id === i ? null : o.id,
            })
          }
          selected={i}
          initialSort="type"
        />
        {c && (
          <Comp_xS
            w={c}
            onClose={() =>
              updateQuery({
                w: null,
              })
            }
          />
        )}
      </div>
    </>
  );
}
export { Comp_oy as oy };
function Comp_xS({ w: e, onClose: t }) {
  let { data: a } = useApp(),
    s = ly(a.characters, e.type, e.prf);
  return (
    <aside className="sticky top-4 self-start rounded-lg border border-thread bg-cloth p-4">
      <div className="flex items-start justify-between">
        <h2 className="font-display text-2xl">{e.name}</h2>
        <button
          type="button"
          onClick={t}
          className="text-ink-faint hover:text-ink"
          aria-label="Close"
        >
          ✕
        </button>
      </div>
      <p className="text-sm text-ink-soft">
        {capitalize(e.type)}
        {', rank '}
        {e.rank ?? 'unknown'}
        {e.price != null ? `, ${e.price} gold` : ''}
        {e.curse ? (
          <Badge tone="madder">
            {'Curse '}
            {e.curse}
          </Badge>
        ) : null}
      </p>
      {e.notes && <p className="mt-2 text-sm text-ink-faint">{e.notes}</p>}
      <Section title="Where to get it">
        {e.obtain.length ? (
          <ul className="space-y-1.5 text-sm">
            {e.obtain.map((i, r) => (
              <li key={r}>
                <Badge>{_S[i.type] ?? i.type}</Badge>{' '}
                <span className="text-ink-soft">{i.where}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-soft">Not recorded yet.</p>
        )}
      </Section>
      <Section title="Who uses it well">
        <ol className="space-y-1.5">
          {s.map((i) => {
            let r = a.characters.find((n) => n.id === i.characterId);
            return (
              <li
                className="flex items-center gap-2 text-sm"
                title={i.reasons.join('; ')}
                key={r.id}
              >
                <Comp_ze name={r.name} url={r.portrait?.url} size={26} />
                <RecordLink type="character" id={r.id}>
                  {r.name}
                </RecordLink>
                <span className="ml-auto truncate text-xs text-ink-faint">
                  {i.reasons.join(', ')}
                </span>
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-xs text-ink-faint">
          From growths in the stats this weapon type uses, plus personal combat arts in it.
        </p>
      </Section>
      <Section title="Sources">
        <Comp_mi sources={e.sources} />
      </Section>
    </aside>
  );
}
