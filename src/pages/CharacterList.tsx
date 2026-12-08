/** The character list page: every unit in a sortable, filterable table, with up to three picked for comparison. */
import { useMemo, useState } from 'react';

import {
  TextInput,
  SegmentedControl,
  TierBadge,
  Badge,
  SelectField,
  Value,
  DataTable,
  Button,
  PageHeader,
  Portrait,
} from '../components/ui';
import type { DataTableColumn } from '../components/ui/DataTable';
import type { Character } from '../data/types';
import { isCharacterOnRoute, sumGrowthTotals, getGrowthBreakdown } from '../lib/classFit';
import { classNames } from '../lib/format';
import { ROUTE_NAMES, STAT_LABELS, SKILL_LABELS } from '../lib/labels';
import { navigate, updateQuery, useRoute, Link } from '../lib/router';
import { useApp } from '../state/AppProvider';

/** How many characters can be ticked for the compare page. */
const MAX_COMPARE = 3;

const skillLabel = (skill: string) =>
  SKILL_LABELS[skill] ?? (skill === 'authority' ? 'Authority' : skill);

/** A character's three highest growth rates as `[stat, growth]` pairs, highest first. */
function topGrowths(character: Character): [string, number][] {
  return Object.entries(character.growths ?? {})
    .filter((entry): entry is [string, number] => entry[1] != null)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
}

/** Lists every character, filterable by text, route, role, strong skill and riding. */
export function CharacterListPage() {
  const { data, characterConsensus, hidden, user } = useApp();
  const { query } = useRoute();
  const [search, setSearch] = useState('');
  const routeFilter = query.get('route') ?? 'all';
  const roleFilter = query.get('role') ?? 'all';
  const rideFilter = query.get('ride') ?? 'any';
  const strongSkill = query.get('strong') ?? '';
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const visibleCharacters = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return data.characters.filter((character) => {
      if (
        needle &&
        !`${character.name} ${character.personalAbility?.name ?? ''} ${character.faction ?? ''}`
          .toLowerCase()
          .includes(needle)
      )
        return false;
      if (
        routeFilter !== 'all' &&
        !(character.isFlameLord
          ? character.id === routeFilter || isCharacterOnRoute(character, routeFilter)
          : isCharacterOnRoute(character, routeFilter))
      )
        return false;
      if (roleFilter === 'lords' && !(character.isFlameLord || character.isProtagonist))
        return false;
      if (
        roleFilter === 'recruits' &&
        (character.isGuest ||
          character.isFlameLord ||
          character.isProtagonist ||
          character.laterRecruitment)
      )
        return false;
      if (roleFilter === 'later' && !(character.laterRecruitment && !character.isProtagonist))
        return false;
      if (roleFilter === 'guests' && !character.isGuest) return false;
      // Guests only show up under "Everyone" when searching for them.
      if (roleFilter === 'all' && character.isGuest && !needle) return false;
      if (rideFilter === 'yes' && character.canRide === false) return false;
      if (rideFilter === 'no' && character.canRide !== false) return false;
      if (strongSkill && !(character.skills.strengths ?? []).includes(strongSkill)) return false;
      return true;
    });
  }, [data.characters, search, routeFilter, roleFilter, rideFilter, strongSkill]);

  const toggleCompare = (characterId: string) =>
    setCompareIds((ids) =>
      ids.includes(characterId)
        ? ids.filter((id) => id !== characterId)
        : ids.length >= MAX_COMPARE
          ? ids
          : [...ids, characterId],
    );

  const columns: DataTableColumn<Character>[] = [
    {
      key: 'pick',
      label: '',
      value: () => null,
      render: (character) => (
        <input
          type="checkbox"
          aria-label={`Compare ${character.name}`}
          checked={compareIds.includes(character.id)}
          disabled={!compareIds.includes(character.id) && compareIds.length >= MAX_COMPARE}
          onClick={(e) => e.stopPropagation()}
          onChange={() => toggleCompare(character.id)}
          className="mt-2 accent-[var(--woad)]"
        />
      ),
    },
    {
      key: 'name',
      label: 'Name',
      value: (character) => character.name,
      render: (character) => (
        <span className="flex items-center gap-3">
          <Portrait name={character.name} url={character.portrait?.url} size={36} />
          <span>
            <span className="block font-medium text-ink">{character.name}</span>
            <span className="block text-xs text-ink-soft">
              {character.isFlameLord
                ? 'Flame Lord'
                : character.isProtagonist
                  ? 'Protagonist'
                  : character.isGuest
                    ? 'Guest'
                    : (character.faction ?? '')}
            </span>
          </span>
        </span>
      ),
    },
    {
      key: 'tier',
      label: 'Tier',
      title: 'Community consensus (Pocket Tactics, KeenGamer, Game8)',
      value: (character) => characterConsensus.get(character.id)?.final ?? null,
      render: (character) => {
        const consensus = characterConsensus.get(character.id);
        return (
          <TierBadge
            size="sm"
            tier={consensus?.finalTier ?? null}
            title={
              consensus?.final != null
                ? `${consensus.final.toFixed(2)} from ${consensus.votes.length} source(s)`
                : 'Unranked'
            }
          />
        );
      },
    },
    {
      key: 'class',
      label: 'Starts as',
      value: (character) => character.startingClassName,
      render: (character) =>
        character.startingClass ? (
          <Link to={`/classes/${character.startingClass}`} className="hover:underline">
            {character.startingClassName}
          </Link>
        ) : (
          <Value v={character.startingClassName} />
        ),
    },
    {
      key: 'routes',
      label: 'Routes',
      // Later joiners sort after every route-recruitable unit.
      value: (character) => (character.laterRecruitment ? 9 : character.routes.length),
      render: (character) =>
        character.laterRecruitment && !character.routes.length ? (
          <span className="text-xs text-ink-soft">
            {character.laterRecruitment.part === 2
              ? 'Part II'
              : character.laterRecruitment.part === 3
                ? 'Part III'
                : 'Story'}
          </span>
        ) : (
          <span className="flex gap-1">
            {Object.keys(ROUTE_NAMES).map((route) => (
              <span
                title={`${ROUTE_NAMES[route]}: ${character.routes.includes(route) ? 'recruitable' : 'not available'}`}
                className={classNames(
                  'grid h-5 w-5 place-items-center rounded-full text-[10px] font-display',
                  character.routes.includes(route)
                    ? 'bg-woad text-cloth'
                    : 'bg-cloth-2 text-ink-faint',
                )}
                key={route}
              >
                {ROUTE_NAMES[route][0]}
              </span>
            ))}
          </span>
        ),
    },
    {
      key: 'growth',
      label: 'Growth total',
      align: 'right',
      value: (character) =>
        character.growths ? sumGrowthTotals(getGrowthBreakdown(character)) : null,
    },
    {
      key: 'best',
      label: 'Best growths',
      value: (character) => (character.growths ? (topGrowths(character)[0]?.[1] ?? null) : null),
      render: (character) =>
        character.growths ? (
          <span className="flex gap-1">
            {topGrowths(character).map(([stat, growth]) => (
              <Badge key={stat}>
                {STAT_LABELS[stat]} {growth}
              </Badge>
            ))}
          </span>
        ) : (
          <Value v={null} />
        ),
    },
    {
      key: 'strengths',
      label: 'Strengths',
      value: (character) => (character.skills.strengths ?? []).join(','),
      render: (character) => (
        <span className="text-sm text-ink-soft">
          {(character.skills.strengths ?? []).map((skill) => skillLabel(skill)).join(', ') || (
            <Value v={null} />
          )}
        </span>
      ),
      className: 'max-w-[14rem]',
    },
    {
      key: 'ability',
      label: 'Personal ability',
      value: (character) => character.personalAbility?.name,
      render: (character) => (
        <span title={character.personalAbility?.effect ?? ''}>
          {character.personalAbility?.name ?? <Value v={null} />}
        </span>
      ),
    },
  ];

  const playableCount = data.characters.filter((character) => !character.isGuest).length;
  const guestCount = data.characters.filter((character) => character.isGuest).length;

  return (
    <>
      <PageHeader
        title="Characters"
        sub={`${playableCount} playable units and ${guestCount} guests${hidden.characters ? `, ${hidden.characters} hidden by the spoiler shield` : ''}. Tick up to three to compare.`}
      >
        <Button
          tone="primary"
          disabled={compareIds.length < 2}
          onClick={() => navigate(`/compare?ids=${compareIds.join(',')}`)}
        >
          {'Compare '}
          {compareIds.length ? `(${compareIds.length})` : ''}
        </Button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <TextInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by name, ability, faction"
          aria-label="Filter characters"
          className="w-64"
        />
        <SegmentedControl
          label="Route"
          value={routeFilter}
          onChange={(route) =>
            updateQuery({
              route: route === 'all' ? null : route,
            })
          }
          options={[
            {
              value: 'all',
              label: 'All routes',
            },
            ...Object.entries(ROUTE_NAMES).map(([route, name]) => ({
              value: route,
              label: name,
            })),
          ]}
        />
        <SegmentedControl
          label="Role"
          value={roleFilter}
          onChange={(role) =>
            updateQuery({
              role: role === 'all' ? null : role,
            })
          }
          options={[
            {
              value: 'all',
              label: 'Everyone',
            },
            {
              value: 'lords',
              label: 'Lords',
            },
            {
              value: 'recruits',
              label: 'Part I recruits',
            },
            {
              value: 'later',
              label: 'Later joiners',
            },
            {
              value: 'guests',
              label: 'Guests',
            },
          ]}
        />
        <SelectField
          label="Strong in"
          value={strongSkill}
          onChange={(skill) =>
            updateQuery({
              strong: skill || null,
            })
          }
        >
          <option value="">Any skill</option>
          {data.meta.skills
            .filter((skill) => skill.id !== 'support')
            .map((skill) => (
              <option value={skill.id} key={skill.id}>
                {skill.name}
              </option>
            ))}
        </SelectField>
        <SegmentedControl
          label="Riding"
          value={rideFilter}
          onChange={(ride) =>
            updateQuery({
              ride: ride === 'any' ? null : ride,
            })
          }
          options={[
            {
              value: 'any',
              label: 'Any',
            },
            {
              value: 'yes',
              label: 'Can ride',
            },
            {
              value: 'no',
              label: "Can't ride",
            },
          ]}
        />
      </div>
      <DataTable
        rows={visibleCharacters}
        columns={columns}
        rowKey={(character) => character.id}
        onRow={(character) => navigate(`/characters/${character.id}`)}
        initialSort="name"
      />
      {!user.settings.portraits && (
        <p className="mt-3 text-sm text-ink-faint">Portraits are off in Playthrough and backup.</p>
      )}
    </>
  );
}
