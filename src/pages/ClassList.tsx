/** The class list page: every class in a sortable table, filterable by name, tier and movement type. */
import { useMemo, useState } from 'react';

import {
  TextInput,
  SegmentedControl,
  TierBadge,
  Value,
  DataTable,
  PageHeader,
} from '../components/ui';
import type { DataTableColumn } from '../components/ui/DataTable';
import type { GameClass } from '../data/types';
import { getExamDifficulty, isMountedClass } from '../lib/classFit';
import { capitalize } from '../lib/format';
import { ROUTE_NAMES, SKILL_LABELS } from '../lib/labels';
import { navigate, updateQuery, useRoute } from '../lib/router';
import { ClassGroupDot, formatExamSkillRequirements } from './classes/shared';
import { useApp } from '../state/AppProvider';

/** Lists all player classes (and enemy classes under the Enemy tier filter). */
export function ClassListPage() {
  const { data, classConsensus, hidden } = useApp();
  const { query } = useRoute();
  const tierFilter = query.get('tier') ?? 'all';
  const movementFilter = query.get('unit') ?? 'all';
  const [search, setSearch] = useState('');

  const visibleClasses = useMemo(
    () =>
      data.classes.filter((gameClass) => {
        if (gameClass.enemyOnly && tierFilter !== 'enemy') return false;
        if (tierFilter !== 'all' && gameClass.tier !== tierFilter) return false;
        if (movementFilter === 'mounted' && !isMountedClass(gameClass)) return false;
        if (movementFilter === 'infantry' && isMountedClass(gameClass)) return false;
        if (movementFilter === 'armored' && !gameClass.unitTypes.includes('armored')) return false;
        if (
          search &&
          !`${gameClass.name} ${gameClass.mastery?.name ?? ''}`
            .toLowerCase()
            .includes(search.toLowerCase())
        )
          return false;
        return true;
      }),
    [data.classes, tierFilter, movementFilter, search],
  );

  const tierOrder = data.meta.classTiers.map((tier) => tier.id);

  const columns: DataTableColumn<GameClass>[] = [
    {
      key: 'name',
      label: 'Class',
      value: (gameClass) => gameClass.name,
      render: (gameClass) => (
        <span className="flex items-center gap-2">
          <ClassGroupDot group={gameClass.group} />
          <span className="font-medium">{gameClass.name}</span>
        </span>
      ),
    },
    {
      key: 'tier',
      label: 'Tier',
      value: (gameClass) => tierOrder.indexOf(gameClass.tier),
      render: (gameClass) => capitalize(gameClass.tier),
    },
    {
      key: 'rank',
      label: 'Rank',
      title: 'Community consensus',
      value: (gameClass) => classConsensus.get(gameClass.id)?.final ?? null,
      render: (gameClass) => (
        <TierBadge size="sm" tier={classConsensus.get(gameClass.id)?.finalTier ?? null} />
      ),
    },
    {
      key: 'skills',
      label: 'Skill boosts',
      value: (gameClass) => Object.keys(gameClass.weaponSkills).join(),
      render: (gameClass) => (
        <span className="text-ink-soft">
          {Object.entries({
            ...gameClass.weaponSkills,
            ...gameClass.otherSkills,
          })
            .map(
              ([skill, boost]) =>
                `${SKILL_LABELS[skill] ?? skill} ${boost != null ? '+' + boost : ''}`,
            )
            .join(', ')}
        </span>
      ),
    },
    {
      key: 'type',
      label: 'Type',
      value: (gameClass) => gameClass.unitTypes.join(', '),
      render: (gameClass) => (
        <span className="text-ink-soft">{gameClass.unitTypes.map(capitalize).join(', ')}</span>
      ),
    },
    {
      key: 'exam',
      label: 'Exam',
      value: (gameClass) => getExamDifficulty(gameClass, data.meta.ranks).steps,
      render: (gameClass) => (
        <span className="text-ink-soft">{formatExamSkillRequirements(gameClass)}</span>
      ),
    },
    {
      key: 'mastery',
      label: 'Mastery',
      value: (gameClass) => gameClass.mastery?.name,
      render: (gameClass) => (
        <span title={gameClass.mastery?.effect ?? ''}>
          {gameClass.mastery?.name ?? <Value v={null} />}
        </span>
      ),
    },
    {
      key: 'unlock',
      label: 'Unlock',
      value: (gameClass) => gameClass.unlock.routes.join(),
      render: (gameClass) =>
        gameClass.unlock.routes.length ? (
          <span className="text-sm">
            {gameClass.unlock.routes.map((route) => ROUTE_NAMES[route]).join(', ')}
            {' only'}
          </span>
        ) : (
          <span className="text-ink-faint">All routes</span>
        ),
    },
  ];

  const playerClassCount = data.classes.filter((gameClass) => !gameClass.enemyOnly).length;

  return (
    <>
      <PageHeader
        title="Classes"
        sub={`Five tiers from Beginner to Divine; ${playerClassCount} player classes${hidden.classes ? ` (${hidden.classes} Part III classes hidden by the spoiler shield)` : ''}.`}
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <TextInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by class or mastery"
          aria-label="Filter classes"
          className="w-60"
        />
        <SegmentedControl
          label="Tier"
          value={tierFilter}
          onChange={(tier) =>
            updateQuery({
              tier: tier === 'all' ? null : tier,
            })
          }
          options={[
            {
              value: 'all',
              label: 'All',
            },
            ...data.meta.classTiers.map((tier) => ({
              value: tier.id,
              label: tier.id === 'enemy' ? 'Enemy' : tier.name,
            })),
          ]}
        />
        <SegmentedControl
          label="Movement"
          value={movementFilter}
          onChange={(movement) =>
            updateQuery({
              unit: movement === 'all' ? null : movement,
            })
          }
          options={[
            {
              value: 'all',
              label: 'Any',
            },
            {
              value: 'infantry',
              label: 'On foot',
            },
            {
              value: 'mounted',
              label: 'Mounted',
            },
            {
              value: 'armored',
              label: 'Armored',
            },
          ]}
        />
      </div>
      <DataTable
        rows={visibleClasses}
        columns={columns}
        rowKey={(gameClass) => gameClass.id}
        onRow={(gameClass) => navigate(`/classes/${gameClass.id}`)}
        initialSort="tier"
      />
    </>
  );
}
