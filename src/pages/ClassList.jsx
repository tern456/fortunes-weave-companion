import { useMemo, useState } from 'react';

import {
  TextInput,
  SegmentedControl,
  TierBadge,
  Value,
  DataTable,
  PageHeader as Comp_ve,
} from '../components/ui';
import { getExamDifficulty, isMountedClass } from '../lib/classFit';
import { capitalize } from '../lib/format';
import { ROUTE_NAMES, SKILL_LABELS } from '../lib/labels';
import { navigate, updateQuery, useRoute } from '../lib/router';
import { Kc, sk } from './classes-shared';
import { useApp } from '../state/AppProvider';
function Comp_ak() {
  let { data: e, classConsensus: t, hidden: a } = useApp(),
    { query: s } = useRoute(),
    i = s.get('tier') ?? 'all',
    r = s.get('unit') ?? 'all',
    [n, l] = (0, useState)(''),
    c = (0, useMemo)(
      () =>
        e.classes.filter(
          (o) =>
            !(
              (o.enemyOnly && i !== 'enemy') ||
              (i !== 'all' && o.tier !== i) ||
              (r === 'mounted' && !isMountedClass(o)) ||
              (r === 'infantry' && isMountedClass(o)) ||
              (r === 'armored' && !o.unitTypes.includes('armored')) ||
              (n && !`${o.name} ${o.mastery?.name ?? ''}`.toLowerCase().includes(n.toLowerCase()))
            ),
        ),
      [e.classes, i, r, n],
    ),
    u = e.meta.classTiers.map((o) => o.id),
    d = [
      {
        key: 'name',
        label: 'Class',
        value: (o) => o.name,
        render: (o) => (
          <span className="flex items-center gap-2">
            <Kc group={o.group} />
            <span className="font-medium">{o.name}</span>
          </span>
        ),
      },
      {
        key: 'tier',
        label: 'Tier',
        value: (o) => u.indexOf(o.tier),
        render: (o) => capitalize(o.tier),
      },
      {
        key: 'rank',
        label: 'Rank',
        title: 'Community consensus',
        value: (o) => t.get(o.id)?.final ?? null,
        render: (o) => <TierBadge size="sm" tier={t.get(o.id)?.finalTier ?? null} />,
      },
      {
        key: 'skills',
        label: 'Skill boosts',
        value: (o) => Object.keys(o.weaponSkills).join(),
        render: (o) => (
          <span className="text-ink-soft">
            {Object.entries({
              ...o.weaponSkills,
              ...o.otherSkills,
            })
              .map(([m, f]) => `${SKILL_LABELS[m] ?? m} ${f != null ? '+' + f : ''}`)
              .join(', ')}
          </span>
        ),
      },
      {
        key: 'type',
        label: 'Type',
        value: (o) => o.unitTypes.join(', '),
        render: (o) => (
          <span className="text-ink-soft">{o.unitTypes.map(capitalize).join(', ')}</span>
        ),
      },
      {
        key: 'exam',
        label: 'Exam',
        value: (o) => getExamDifficulty(o, e.meta.ranks).steps,
        render: (o) => <span className="text-ink-soft">{sk(o)}</span>,
      },
      {
        key: 'mastery',
        label: 'Mastery',
        value: (o) => o.mastery?.name,
        render: (o) => (
          <span title={o.mastery?.effect ?? ''}>{o.mastery?.name ?? <Value v={null} />}</span>
        ),
      },
      {
        key: 'unlock',
        label: 'Unlock',
        value: (o) => o.unlock.routes.join(),
        render: (o) =>
          o.unlock.routes.length ? (
            <span className="text-sm">
              {o.unlock.routes.map((m) => ROUTE_NAMES[m]).join(', ')}
              {' only'}
            </span>
          ) : (
            <span className="text-ink-faint">All routes</span>
          ),
      },
    ];
  return (
    <>
      <Comp_ve
        title="Classes"
        sub={`Five tiers from Beginner to Divine; ${e.classes.filter((o) => !o.enemyOnly).length} player classes${a.classes ? ` (${a.classes} Part III classes hidden by the spoiler shield)` : ''}.`}
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <TextInput
          value={n}
          onChange={(o) => l(o.target.value)}
          placeholder="Filter by class or mastery"
          aria-label="Filter classes"
          className="w-60"
        />
        <SegmentedControl
          label="Tier"
          value={i}
          onChange={(o) =>
            updateQuery({
              tier: o === 'all' ? null : o,
            })
          }
          options={[
            {
              value: 'all',
              label: 'All',
            },
            ...e.meta.classTiers.map((o) => ({
              value: o.id,
              label: o.id === 'enemy' ? 'Enemy' : o.name,
            })),
          ]}
        />
        <SegmentedControl
          label="Movement"
          value={r}
          onChange={(o) =>
            updateQuery({
              unit: o === 'all' ? null : o,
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
        rows={c}
        columns={d}
        rowKey={(o) => o.id}
        onRow={(o) => navigate(`/classes/${o.id}`)}
        initialSort="tier"
      />
    </>
  );
}
export { Comp_ak as ak };
