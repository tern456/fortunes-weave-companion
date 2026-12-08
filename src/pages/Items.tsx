/** The items page: consumables and materials, every mount with its bonuses, and known shop inventories. */
import { useMemo, useState } from 'react';

import {
  RecordLink,
  TextInput,
  SegmentedControl,
  Badge,
  Section,
  Value,
  DataTable,
  PageHeader,
} from '../components/ui';
import type { DataTableColumn } from '../components/ui/DataTable';
import type { Item, Mount, StatBlock } from '../data/types';
import { capitalize } from '../lib/format';
import { ROUTE_NAMES, STAT_LABELS } from '../lib/labels';
import { updateQuery, useRoute } from '../lib/router';
import { useApp } from '../state/AppProvider';

/** Display names for item kinds; unlisted kinds are capitalised. */
const ITEM_KIND_LABELS: Record<string, string> = {
  heal: 'Healing',
  tonic: 'Tonics',
  statBooster: 'Stat boosters',
  license: 'Licenses',
  material: 'Materials',
  other: 'Other',
};

/** Sum of all bonuses in a stat block, or `null` if there is none (used for sorting). */
function sumBonuses(bonuses: StatBlock | null): number | null {
  return bonuses
    ? Object.values(bonuses).reduce<number>((total, bonus) => total + (bonus ?? 0), 0)
    : null;
}

/** Lists the non-zero bonuses of a stat block, e.g. "HP +10%, Str +5%". */
function formatBonuses(bonuses: StatBlock | null, suffix: string) {
  if (!bonuses) return <Value v={null} />;
  const nonZero = Object.entries(bonuses).filter(([, bonus]) => bonus);
  return nonZero.length
    ? nonZero.map(([stat, bonus]) => `${STAT_LABELS[stat] ?? stat} +${bonus}${suffix}`).join(', ')
    : 'None';
}

/** Items, mounts and shops. Clicking an item row shows its details (`?i=<item id>`). */
export function ItemsPage() {
  const { data } = useApp();
  const { query } = useRoute();
  const kindFilter = query.get('kind') ?? 'all';
  const selectedId = query.get('i');
  const [search, setSearch] = useState('');
  const kinds = [...new Set(data.items.map((item) => item.kind))];

  const visibleItems = useMemo(
    () =>
      data.items.filter(
        (item) =>
          (kindFilter === 'all' || item.kind === kindFilter) &&
          (!search ||
            `${item.name} ${item.effect ?? ''}`.toLowerCase().includes(search.toLowerCase())),
      ),
    [data.items, kindFilter, search],
  );

  const itemColumns: DataTableColumn<Item>[] = [
    {
      key: 'name',
      label: 'Item',
      value: (item) => item.name,
      render: (item) => <span className="font-medium">{item.name}</span>,
    },
    {
      key: 'kind',
      label: 'Kind',
      value: (item) => item.kind,
      render: (item) => ITEM_KIND_LABELS[item.kind] ?? capitalize(item.kind),
    },
    {
      key: 'effect',
      label: 'Effect',
      value: (item) => item.effect,
      render: (item) => <span className="text-ink-soft">{item.effect ?? <Value v={null} />}</span>,
      className: 'max-w-[24rem]',
    },
    {
      key: 'obtain',
      label: 'Where to get it',
      value: (item) => item.obtain.length,
      render: (item) => (
        <span className="text-sm text-ink-soft">
          {item.obtain
            .slice(0, 2)
            .map((source) => source.where)
            .join('; ')}
          {item.obtain.length > 2 ? ` (+${item.obtain.length - 2})` : ''}
        </span>
      ),
      className: 'max-w-[24rem]',
    },
  ];

  const mountColumns: DataTableColumn<Mount>[] = [
    {
      key: 'name',
      label: 'Mount',
      value: (mount) => mount.name,
      render: (mount) => <span className="font-medium">{mount.name}</span>,
    },
    {
      key: 'family',
      label: 'Kind',
      value: (mount) => mount.family,
      render: (mount) => capitalize(mount.family ?? ''),
    },
    {
      key: 'growth',
      label: 'Growth bonuses',
      value: (mount) => sumBonuses(mount.growthBonuses),
      render: (mount) => <span className="text-sm">{formatBonuses(mount.growthBonuses, '%')}</span>,
    },
    {
      key: 'stats',
      label: 'Stat bonuses',
      value: (mount) => sumBonuses(mount.statBonuses),
      render: (mount) => <span className="text-sm">{formatBonuses(mount.statBonuses, '')}</span>,
    },
    {
      key: 'owner',
      label: 'Notes',
      value: (mount) => mount.uniqueOwner,
      render: (mount) =>
        mount.uniqueOwner ? (
          <span className="text-sm">
            {'Comes with '}
            <RecordLink type="character" id={mount.uniqueOwner}>
              {data.characters.find((character) => character.id === mount.uniqueOwner)?.name ??
                mount.uniqueOwner}
            </RecordLink>
          </span>
        ) : mount.part3Only ? (
          <Badge>Part III capture</Badge>
        ) : null,
    },
    {
      key: 'obtain',
      label: 'Where to get it',
      value: (mount) => String(mount.obtain ?? ''),
      render: (mount) => (
        <span className="text-sm text-ink-soft">{String(mount.obtain ?? '')}</span>
      ),
      className: 'max-w-[22rem]',
    },
  ];

  const selectedItem = data.items.find((item) => item.id === selectedId);

  return (
    <>
      <PageHeader
        title="Items and mounts"
        sub="Stat boosters, Licenses, tonics and materials, plus every mount and its growth bonuses."
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <TextInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter items"
          aria-label="Filter items"
          className="w-60"
        />
        <SegmentedControl
          label="Kind"
          value={kindFilter}
          onChange={(kind) =>
            updateQuery({
              kind: kind === 'all' ? null : kind,
            })
          }
          options={[
            {
              value: 'all',
              label: 'All',
            },
            ...kinds.map((kind) => ({
              value: kind,
              label: ITEM_KIND_LABELS[kind] ?? capitalize(kind),
            })),
          ]}
        />
      </div>
      {selectedItem && (
        <div className="mb-4 rounded-lg border border-woad/40 bg-woad-soft/40 p-4">
          <h2 className="font-display text-2xl">{selectedItem.name}</h2>
          <p className="text-ink-soft">{selectedItem.effect ?? 'Effect not recorded yet.'}</p>
          <ul className="mt-2 space-y-1 text-sm">
            {selectedItem.obtain.map((source, index) => (
              <li key={index}>
                <Badge>{source.type}</Badge> {source.where}
              </li>
            ))}
          </ul>
        </div>
      )}
      <DataTable
        rows={visibleItems}
        columns={itemColumns}
        rowKey={(item) => item.id}
        onRow={(item) =>
          updateQuery({
            i: item.id === selectedId ? null : item.id,
          })
        }
        selected={selectedId}
        initialSort="kind"
      />
      <Section title="Mounts" aside="Bond ranks add +5% growth each; unique mounts reach +30%">
        <p className="mb-3 max-w-[75ch] text-sm text-ink-soft">
          {
            'Mounts are separate from riders. Growth bonuses below are at full bond. Capturing animals is a '
          }
          {ROUTE_NAMES.cai}-route feature from Part I chapter 5.
        </p>
        <DataTable
          rows={data.mounts}
          columns={mountColumns}
          rowKey={(mount) => mount.id}
          initialSort="family"
        />
      </Section>
      {data.shops.length > 0 && (
        <Section title="Shops and traders" aside="Partial inventories">
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            {data.shops.map((shop) => (
              <li className="rounded-md border border-thread bg-cloth px-3 py-2" key={shop.id}>
                <span className="font-medium">{shop.chapterOrLocation}</span>{' '}
                <span className="text-ink-faint">
                  {shop.route === 'all' ? 'all routes' : (ROUTE_NAMES[shop.route] ?? shop.route)}
                </span>
                <span className="block text-ink-soft">
                  {shop.sells
                    .map(
                      (recordId) =>
                        data.weapons.find((weapon) => weapon.id === recordId)?.name ??
                        data.items.find((item) => item.id === recordId)?.name ??
                        recordId,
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
