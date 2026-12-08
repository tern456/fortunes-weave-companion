import { useMemo, useState } from 'react';

import {
  TextInput,
  SegmentedControl,
  TierBadge,
  Badge,
  SelectField,
  Value,
  DataTable,
  Button as Comp_ge,
  PageHeader as Comp_ve,
  Portrait as Comp_ze,
} from '../components/ui';
import { isCharacterOnRoute, sumGrowthTotals, getGrowthBreakdown } from '../lib/classFit';
import { classNames } from '../lib/format';
import { ROUTE_NAMES, STAT_LABELS, SKILL_LABELS } from '../lib/labels';
import { navigate, updateQuery, useRoute, Link as Comp_le } from '../lib/router';
import { useApp } from '../state/AppProvider';
var l2 = (e) => SKILL_LABELS[e] ?? (e === 'authority' ? 'Authority' : e);
export function Jw() {
  let { data: e, characterConsensus: t, hidden: a, user: s } = useApp(),
    { query: i } = useRoute(),
    [r, n] = (0, useState)(''),
    l = i.get('route') ?? 'all',
    c = i.get('role') ?? 'all',
    u = i.get('ride') ?? 'any',
    d = i.get('strong') ?? '',
    [o, m] = (0, useState)([]),
    f = (0, useMemo)(() => {
      let b = r.trim().toLowerCase();
      return e.characters.filter(
        (h) =>
          !(
            (b &&
              !`${h.name} ${h.personalAbility?.name ?? ''} ${h.faction ?? ''}`
                .toLowerCase()
                .includes(b)) ||
            (l !== 'all' &&
              !(h.isFlameLord
                ? h.id === l || isCharacterOnRoute(h, l)
                : isCharacterOnRoute(h, l))) ||
            (c === 'lords' && !(h.isFlameLord || h.isProtagonist)) ||
            (c === 'recruits' &&
              (h.isGuest || h.isFlameLord || h.isProtagonist || h.laterRecruitment)) ||
            (c === 'later' && !(h.laterRecruitment && !h.isProtagonist)) ||
            (c === 'guests' && !h.isGuest) ||
            (c === 'all' && h.isGuest && !b) ||
            (u === 'yes' && h.canRide === false) ||
            (u === 'no' && h.canRide !== false) ||
            (d && !(h.skills.strengths ?? []).includes(d))
          ),
      );
    }, [e.characters, r, l, c, u, d]),
    g = (b) => m((h) => (h.includes(b) ? h.filter((p) => p !== b) : h.length >= 3 ? h : [...h, b])),
    y = [
      {
        key: 'pick',
        label: '',
        value: () => null,
        render: (b) => (
          <input
            type="checkbox"
            aria-label={`Compare ${b.name}`}
            checked={o.includes(b.id)}
            disabled={!o.includes(b.id) && o.length >= 3}
            onClick={(h) => h.stopPropagation()}
            onChange={() => g(b.id)}
            className="mt-2 accent-[var(--woad)]"
          />
        ),
      },
      {
        key: 'name',
        label: 'Name',
        value: (b) => b.name,
        render: (b) => (
          <span className="flex items-center gap-3">
            <Comp_ze name={b.name} url={b.portrait?.url} size={36} />
            <span>
              <span className="block font-medium text-ink">{b.name}</span>
              <span className="block text-xs text-ink-soft">
                {b.isFlameLord
                  ? 'Flame Lord'
                  : b.isProtagonist
                    ? 'Protagonist'
                    : b.isGuest
                      ? 'Guest'
                      : (b.faction ?? '')}
              </span>
            </span>
          </span>
        ),
      },
      {
        key: 'tier',
        label: 'Tier',
        title: 'Community consensus (Pocket Tactics, KeenGamer, Game8)',
        value: (b) => t.get(b.id)?.final ?? null,
        render: (b) => {
          let h = t.get(b.id);
          return (
            <TierBadge
              size="sm"
              tier={h?.finalTier ?? null}
              title={
                h?.final != null
                  ? `${h.final.toFixed(2)} from ${h.votes.length} source(s)`
                  : 'Unranked'
              }
            />
          );
        },
      },
      {
        key: 'class',
        label: 'Starts as',
        value: (b) => b.startingClassName,
        render: (b) =>
          b.startingClass ? (
            <Comp_le to={`/classes/${b.startingClass}`} className="hover:underline">
              {b.startingClassName}
            </Comp_le>
          ) : (
            <Value v={b.startingClassName} />
          ),
      },
      {
        key: 'routes',
        label: 'Routes',
        value: (b) => (b.laterRecruitment ? 9 : b.routes.length),
        render: (b) =>
          b.laterRecruitment && !b.routes.length ? (
            <span className="text-xs text-ink-soft">
              {b.laterRecruitment.part === 2
                ? 'Part II'
                : b.laterRecruitment.part === 3
                  ? 'Part III'
                  : 'Story'}
            </span>
          ) : (
            <span className="flex gap-1">
              {Object.keys(ROUTE_NAMES).map((h) => (
                <span
                  title={`${ROUTE_NAMES[h]}: ${b.routes.includes(h) ? 'recruitable' : 'not available'}`}
                  className={classNames(
                    'grid h-5 w-5 place-items-center rounded-full text-[10px] font-display',
                    b.routes.includes(h) ? 'bg-woad text-cloth' : 'bg-cloth-2 text-ink-faint',
                  )}
                  key={h}
                >
                  {ROUTE_NAMES[h][0]}
                </span>
              ))}
            </span>
          ),
      },
      {
        key: 'growth',
        label: 'Growth total',
        align: 'right',
        value: (b) => (b.growths ? sumGrowthTotals(getGrowthBreakdown(b)) : null),
      },
      {
        key: 'best',
        label: 'Best growths',
        value: (b) => (b.growths ? (Zw(b)[0]?.[1] ?? null) : null),
        render: (b) =>
          b.growths ? (
            <span className="flex gap-1">
              {Zw(b).map(([h, p]) => (
                <Badge key={h}>
                  {STAT_LABELS[h]} {p}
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
        value: (b) => (b.skills.strengths ?? []).join(','),
        render: (b) => (
          <span className="text-sm text-ink-soft">
            {(b.skills.strengths ?? []).map((h) => l2(h)).join(', ') || <Value v={null} />}
          </span>
        ),
        className: 'max-w-[14rem]',
      },
      {
        key: 'ability',
        label: 'Personal ability',
        value: (b) => b.personalAbility?.name,
        render: (b) => (
          <span title={b.personalAbility?.effect ?? ''}>
            {b.personalAbility?.name ?? <Value v={null} />}
          </span>
        ),
      },
    ];
  return (
    <>
      <Comp_ve
        title="Characters"
        sub={`${e.characters.filter((b) => !b.isGuest).length} playable units and ${e.characters.filter((b) => b.isGuest).length} guests${a.characters ? `, ${a.characters} hidden by the spoiler shield` : ''}. Tick up to three to compare.`}
      >
        <Comp_ge
          tone="primary"
          disabled={o.length < 2}
          onClick={() => navigate(`/compare?ids=${o.join(',')}`)}
        >
          {'Compare '}
          {o.length ? `(${o.length})` : ''}
        </Comp_ge>
      </Comp_ve>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <TextInput
          value={r}
          onChange={(b) => n(b.target.value)}
          placeholder="Filter by name, ability, faction"
          aria-label="Filter characters"
          className="w-64"
        />
        <SegmentedControl
          label="Route"
          value={l}
          onChange={(b) =>
            updateQuery({
              route: b === 'all' ? null : b,
            })
          }
          options={[
            {
              value: 'all',
              label: 'All routes',
            },
            ...Object.entries(ROUTE_NAMES).map(([b, h]) => ({
              value: b,
              label: h,
            })),
          ]}
        />
        <SegmentedControl
          label="Role"
          value={c}
          onChange={(b) =>
            updateQuery({
              role: b === 'all' ? null : b,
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
          value={d}
          onChange={(b) =>
            updateQuery({
              strong: b || null,
            })
          }
        >
          <option value="">Any skill</option>
          {e.meta.skills
            .filter((b) => b.id !== 'support')
            .map((b) => (
              <option value={b.id} key={b.id}>
                {b.name}
              </option>
            ))}
        </SelectField>
        <SegmentedControl
          label="Riding"
          value={u}
          onChange={(b) =>
            updateQuery({
              ride: b === 'any' ? null : b,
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
        rows={f}
        columns={y}
        rowKey={(b) => b.id}
        onRow={(b) => navigate(`/characters/${b.id}`)}
        initialSort="name"
      />
      {!s.settings.portraits && (
        <p className="mt-3 text-sm text-ink-faint">Portraits are off in Playthrough and backup.</p>
      )}
    </>
  );
}
function Zw(e) {
  return Object.entries(e.growths ?? {})
    .filter(([, t]) => t != null)
    .sort((t, a) => a[1] - t[1])
    .slice(0, 3);
}
