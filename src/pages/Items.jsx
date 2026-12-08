import { useMemo, useState } from 'react';

import {
  RecordLink,
  TextInput,
  SegmentedControl,
  Badge,
  Section,
  Value,
  DataTable,
  PageHeader as Comp_ve,
} from '../components/ui';
import { capitalize } from '../lib/format';
import { ROUTE_NAMES, STAT_LABELS } from '../lib/labels';
import { updateQuery, useRoute } from '../lib/router';
import { useApp } from '../state/AppProvider';
var mk = {
  heal: 'Healing',
  tonic: 'Tonics',
  statBooster: 'Stat boosters',
  license: 'Licenses',
  material: 'Materials',
  other: 'Other',
};
function Comp_pk() {
  let { data: e } = useApp(),
    { query: t } = useRoute(),
    a = t.get('kind') ?? 'all',
    s = t.get('i'),
    [i, r] = (0, useState)(''),
    n = [...new Set(e.items.map((o) => o.kind))],
    l = (0, useMemo)(
      () =>
        e.items.filter(
          (o) =>
            (a === 'all' || o.kind === a) &&
            (!i || `${o.name} ${o.effect ?? ''}`.toLowerCase().includes(i.toLowerCase())),
        ),
      [e.items, a, i],
    ),
    c = [
      {
        key: 'name',
        label: 'Item',
        value: (o) => o.name,
        render: (o) => <span className="font-medium">{o.name}</span>,
      },
      {
        key: 'kind',
        label: 'Kind',
        value: (o) => o.kind,
        render: (o) => mk[o.kind] ?? capitalize(o.kind),
      },
      {
        key: 'effect',
        label: 'Effect',
        value: (o) => o.effect,
        render: (o) => <span className="text-ink-soft">{o.effect ?? <Value v={null} />}</span>,
        className: 'max-w-[24rem]',
      },
      {
        key: 'obtain',
        label: 'Where to get it',
        value: (o) => o.obtain.length,
        render: (o) => (
          <span className="text-sm text-ink-soft">
            {o.obtain
              .slice(0, 2)
              .map((m) => m.where)
              .join('; ')}
            {o.obtain.length > 2 ? ` (+${o.obtain.length - 2})` : ''}
          </span>
        ),
        className: 'max-w-[24rem]',
      },
    ],
    u = [
      {
        key: 'name',
        label: 'Mount',
        value: (o) => o.name,
        render: (o) => <span className="font-medium">{o.name}</span>,
      },
      {
        key: 'family',
        label: 'Kind',
        value: (o) => o.family,
        render: (o) => capitalize(o.family ?? ''),
      },
      {
        key: 'growth',
        label: 'Growth bonuses',
        value: (o) => fk(o.growthBonuses),
        render: (o) => <span className="text-sm">{hk(o.growthBonuses, '%')}</span>,
      },
      {
        key: 'stats',
        label: 'Stat bonuses',
        value: (o) => fk(o.statBonuses),
        render: (o) => <span className="text-sm">{hk(o.statBonuses, '')}</span>,
      },
      {
        key: 'owner',
        label: 'Notes',
        value: (o) => o.uniqueOwner,
        render: (o) =>
          o.uniqueOwner ? (
            <span className="text-sm">
              {'Comes with '}
              <RecordLink type="character" id={o.uniqueOwner}>
                {e.characters.find((m) => m.id === o.uniqueOwner)?.name ?? o.uniqueOwner}
              </RecordLink>
            </span>
          ) : o.part3Only ? (
            <Badge>Part III capture</Badge>
          ) : null,
      },
      {
        key: 'obtain',
        label: 'Where to get it',
        value: (o) => String(o.obtain ?? ''),
        render: (o) => <span className="text-sm text-ink-soft">{String(o.obtain ?? '')}</span>,
        className: 'max-w-[22rem]',
      },
    ],
    d = e.items.find((o) => o.id === s);
  return (
    <>
      <Comp_ve
        title="Items and mounts"
        sub="Stat boosters, Licenses, tonics and materials, plus every mount and its growth bonuses."
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <TextInput
          value={i}
          onChange={(o) => r(o.target.value)}
          placeholder="Filter items"
          aria-label="Filter items"
          className="w-60"
        />
        <SegmentedControl
          label="Kind"
          value={a}
          onChange={(o) =>
            updateQuery({
              kind: o === 'all' ? null : o,
            })
          }
          options={[
            {
              value: 'all',
              label: 'All',
            },
            ...n.map((o) => ({
              value: o,
              label: mk[o] ?? capitalize(o),
            })),
          ]}
        />
      </div>
      {d && (
        <div className="mb-4 rounded-lg border border-woad/40 bg-woad-soft/40 p-4">
          <h2 className="font-display text-2xl">{d.name}</h2>
          <p className="text-ink-soft">{d.effect ?? 'Effect not recorded yet.'}</p>
          <ul className="mt-2 space-y-1 text-sm">
            {d.obtain.map((o, m) => (
              <li key={m}>
                <Badge>{o.type}</Badge> {o.where}
              </li>
            ))}
          </ul>
        </div>
      )}
      <DataTable
        rows={l}
        columns={c}
        rowKey={(o) => o.id}
        onRow={(o) =>
          updateQuery({
            i: o.id === s ? null : o.id,
          })
        }
        selected={s}
        initialSort="kind"
      />
      <Section title="Mounts" aside="Bond ranks add +5% growth each; unique mounts reach +30%">
        <p className="mb-3 max-w-[75ch] text-sm text-ink-soft">
          {
            'Mounts are separate from riders. Growth bonuses below are at full bond. Capturing animals is a '
          }
          {ROUTE_NAMES.cai}-route feature from Part I chapter 5.
        </p>
        <DataTable rows={e.mounts} columns={u} rowKey={(o) => o.id} initialSort="family" />
      </Section>
      {e.shops.length > 0 && (
        <Section title="Shops and traders" aside="Partial inventories">
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            {e.shops.map((o) => (
              <li className="rounded-md border border-thread bg-cloth px-3 py-2" key={o.id}>
                <span className="font-medium">{o.chapterOrLocation}</span>{' '}
                <span className="text-ink-faint">
                  {o.route === 'all' ? 'all routes' : (ROUTE_NAMES[o.route] ?? o.route)}
                </span>
                <span className="block text-ink-soft">
                  {o.sells
                    .map(
                      (m) =>
                        e.weapons.find((f) => f.id === m)?.name ??
                        e.items.find((f) => f.id === m)?.name ??
                        m,
                    )
                    .join(', ')}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
export { Comp_pk as pk };
function fk(e) {
  return e ? Object.values(e).reduce((t, a) => t + (a ?? 0), 0) : null;
}
function hk(e, t) {
  if (!e) return <Value v={null} />;
  let a = Object.entries(e).filter(([, s]) => s);
  return a.length ? a.map(([s, i]) => `${STAT_LABELS[s] ?? s} +${i}${t}`).join(', ') : 'None';
}
