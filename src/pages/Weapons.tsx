/**
 * Weapons page: a filterable, sortable weapon table. Selecting a row (`?w=`) opens a side panel
 * with where to get the weapon and which characters use its type well.
 */
import { useMemo, useState } from 'react';

import {
  RecordLink,
  TextInput,
  SegmentedControl,
  Badge,
  Section,
  Value,
  DataTable,
  SourceLinks,
  PageHeader,
  Portrait,
  type DataTableColumn,
} from '../components/ui';
import type { Character, Weapon } from '../data/types';
import { SKILL_STAT_WEIGHTS, growthToScore } from '../lib/classFit';
import { capitalize } from '../lib/format';
import { updateQuery, useRoute } from '../lib/router';
import { useApp } from '../state/AppProvider';

/** How well a character suits a weapon skill, with the reasons behind the score. */
interface WeaponUserScore {
  characterId: string;
  score: number;
  reasons: string[];
}

/**
 * Scores `character` for `skill` from their growths in the stats the skill uses and the arts
 * or spells they learn in it; owning `personalWeaponOwner`'s personal weapon adds 10.
 * Returns null when nothing speaks for the character.
 */
function scoreWeaponUser(
  character: Character,
  skill: string,
  personalWeaponOwner: string | null | undefined,
): WeaponUserScore | null {
  const reasons: string[] = [];
  let score = 0;
  const statWeights = SKILL_STAT_WEIGHTS[skill];
  if (character.growths && statWeights) {
    const totalWeight = Object.values(statWeights).reduce((sum, weight) => sum + (weight ?? 0), 0);
    const averageGrowth =
      Object.entries(statWeights).reduce(
        (sum, [stat, weight]) => sum + (character.growths?.[stat] ?? 0) * (weight ?? 0),
        0,
      ) / totalWeight;
    score += growthToScore(averageGrowth + 10);
    reasons.push(`${Math.round(averageGrowth)}% average growth in what ${skill} uses`);
  }
  const learnedCount = (character.learnset[skill] ?? []).length;
  if (learnedCount) {
    score += Math.min(1.5, learnedCount * 0.3);
    reasons.push(
      `learns ${learnedCount} ${skill === 'whiteMagic' || skill === 'blackMagic' ? 'spell' : 'art'}${learnedCount > 1 ? 's' : ''} in it`,
    );
  }
  if (personalWeaponOwner && personalWeaponOwner === character.id) {
    score += 10;
    reasons.unshift('personal weapon');
  }
  return reasons.length ? { characterId: character.id, score, reasons } : null;
}

/** The `limit` best-scoring non-guest characters for `skill` (see `scoreWeaponUser`). */
function getBestWeaponUsers(
  characters: Character[],
  skill: string,
  personalWeaponOwner: string | null | undefined,
  limit = 8,
): WeaponUserScore[] {
  return characters
    .filter((character) => !character.isGuest)
    .map((character) => scoreWeaponUser(character, skill, personalWeaponOwner))
    .filter((result): result is WeaponUserScore => !!result)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/** Display labels for weapon obtain-source types. */
const OBTAIN_TYPE_LABELS: Record<string, string> = {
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

/** Weapon list with type/rank/text filters and a detail panel for the selected weapon. */
function WeaponsPage() {
  const { data } = useApp();
  const { query } = useRoute();
  const typeFilter = query.get('type') ?? 'all';
  const rankFilter = query.get('rank') ?? 'all';
  const selectedId = query.get('w');
  const [search, setSearch] = useState('');
  const filteredWeapons = useMemo(
    () =>
      data.weapons.filter(
        (weapon) =>
          (typeFilter === 'all' || weapon.type === typeFilter) &&
          (rankFilter === 'all' ||
            (rankFilter === 'prf' ? !!weapon.prf : weapon.rank === rankFilter)) &&
          (!search ||
            `${weapon.name} ${weapon.effects.join(' ')}`
              .toLowerCase()
              .includes(search.toLowerCase())),
      ),
    [data.weapons, typeFilter, rankFilter, search],
  );
  const selectedWeapon = data.weapons.find((weapon) => weapon.id === selectedId) ?? null;
  const ranks = ['E', 'D', 'C', 'B', 'A', 'S'];
  const columns: DataTableColumn<Weapon>[] = [
    {
      key: 'name',
      label: 'Name',
      value: (weapon) => weapon.name,
      render: (weapon) => <span className="font-medium">{weapon.name}</span>,
    },
    {
      key: 'type',
      label: 'Type',
      value: (weapon) => weapon.type,
      render: (weapon) => capitalize(weapon.type),
    },
    {
      key: 'rank',
      label: 'Rank',
      value: (weapon) => (weapon.rank ? ranks.indexOf(weapon.rank) : null),
      render: (weapon) => <Value v={weapon.rank} />,
    },
    { key: 'might', label: 'Mt', align: 'right', value: (weapon) => weapon.might },
    { key: 'hit', label: 'Hit', align: 'right', value: (weapon) => weapon.hit },
    { key: 'crit', label: 'Crit', align: 'right', value: (weapon) => weapon.crit },
    { key: 'weight', label: 'Wt', align: 'right', value: (weapon) => weapon.weight },
    { key: 'range', label: 'Rng', value: (weapon) => weapon.range },
    { key: 'uses', label: 'Uses', align: 'right', value: (weapon) => weapon.uses },
    {
      key: 'effects',
      label: 'Effects',
      value: (weapon) => weapon.effects.join(', '),
      render: (weapon) => <span className="text-ink-soft">{weapon.effects.join('; ') || ''}</span>,
      className: 'max-w-[22rem]',
    },
  ];

  return (
    <>
      <PageHeader
        title="Weapons"
        sub={`${data.weapons.length} swords, spears, axes, bows and gauntlets. Click a row for where to get it and who uses it well.`}
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <TextInput
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Filter by name or effect"
          aria-label="Filter weapons"
          className="w-60"
        />
        <SegmentedControl
          label="Type"
          value={typeFilter}
          onChange={(type) => updateQuery({ type: type === 'all' ? null : type })}
          options={[
            { value: 'all', label: 'All' },
            ...data.meta.weaponTypes.map((type) => ({ value: type.id, label: type.name + 's' })),
          ]}
        />
        <SegmentedControl
          label="Rank"
          value={rankFilter}
          onChange={(rank) => updateQuery({ rank: rank === 'all' ? null : rank })}
          options={[
            { value: 'all', label: 'Any rank' },
            ...ranks.map((rank) => ({ value: rank, label: rank })),
            { value: 'prf', label: 'Personal' },
          ]}
        />
      </div>
      <div
        className={
          selectedWeapon ? 'grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6' : ''
        }
      >
        <DataTable
          rows={filteredWeapons}
          columns={columns}
          rowKey={(weapon) => weapon.id}
          onRow={(weapon) => updateQuery({ w: weapon.id === selectedId ? null : weapon.id })}
          selected={selectedId}
          initialSort="type"
        />
        {selectedWeapon && (
          <WeaponDetail weapon={selectedWeapon} onClose={() => updateQuery({ w: null })} />
        )}
      </div>
    </>
  );
}

interface WeaponDetailProps {
  weapon: Weapon;
  onClose: () => void;
}

/** Side panel for one weapon: stats summary, obtain sources, best users and sources. */
function WeaponDetail({ weapon, onClose }: WeaponDetailProps) {
  const { data } = useApp();
  const bestUsers = getBestWeaponUsers(data.characters, weapon.type, weapon.prf);
  return (
    <aside className="sticky top-4 self-start rounded-lg border border-thread bg-cloth p-4">
      <div className="flex items-start justify-between">
        <h2 className="font-display text-2xl">{weapon.name}</h2>
        <button
          type="button"
          onClick={onClose}
          className="text-ink-faint hover:text-ink"
          aria-label="Close"
        >
          ✕
        </button>
      </div>
      <p className="text-sm text-ink-soft">
        {capitalize(weapon.type)}
        {', rank '}
        {weapon.rank ?? 'unknown'}
        {weapon.price != null ? `, ${weapon.price} gold` : ''}
        {weapon.curse ? (
          <Badge tone="madder">
            {'Curse '}
            {weapon.curse}
          </Badge>
        ) : null}
      </p>
      {weapon.notes && <p className="mt-2 text-sm text-ink-faint">{weapon.notes}</p>}
      <Section title="Where to get it">
        {weapon.obtain.length ? (
          <ul className="space-y-1.5 text-sm">
            {weapon.obtain.map((source, index) => (
              <li key={index}>
                <Badge>{OBTAIN_TYPE_LABELS[source.type] ?? source.type}</Badge>{' '}
                <span className="text-ink-soft">{source.where}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-soft">Not recorded yet.</p>
        )}
      </Section>
      <Section title="Who uses it well">
        <ol className="space-y-1.5">
          {bestUsers.map((user) => {
            // Scores are computed from data.characters, so the lookup always succeeds.
            const character = data.characters.find(
              (candidate) => candidate.id === user.characterId,
            )!;
            return (
              <li
                className="flex items-center gap-2 text-sm"
                title={user.reasons.join('; ')}
                key={character.id}
              >
                <Portrait name={character.name} url={character.portrait?.url} size={26} />
                <RecordLink type="character" id={character.id}>
                  {character.name}
                </RecordLink>
                <span className="ml-auto truncate text-xs text-ink-faint">
                  {user.reasons.join(', ')}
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
        <SourceLinks sources={weapon.sources} />
      </Section>
    </aside>
  );
}

export { WeaponsPage };
