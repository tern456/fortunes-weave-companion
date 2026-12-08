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
import { classNames, formatBlazeArtCost } from '../lib/format';
import { ROUTE_NAMES, SKILL_LABELS } from '../lib/labels';
import { findLearners } from '../lib/learnsets';
import { navigate, updateQuery, useRoute, Link as Comp_le } from '../lib/router';
import { useApp } from '../state/AppProvider';
var L2 = [
  {
    id: 'whiteMagic',
    label: 'White Magic',
  },
  {
    id: 'blackMagic',
    label: 'Black Magic',
  },
  {
    id: 'arts',
    label: 'Combat arts',
  },
  {
    id: 'blaze',
    label: 'Blaze Arts',
  },
  {
    id: 'passives',
    label: 'Passive skills',
  },
  {
    id: 'lookup',
    label: 'Who learns it',
  },
];
function Comp_bk({ tab: e }) {
  return (
    <>
      <Comp_ve
        title="Magic and arts"
        sub="Spell lists are personal: each unit learns their own spells and arts as skill ranks rise. The game's White and Black Magic are Faith and Reason on the wiki."
      />
      <nav className="mb-6 flex gap-1 border-b border-thread" aria-label="Magic and arts">
        {L2.map((t) => (
          <Comp_le
            to={`/magic/${t.id}`}
            aria-current={e === t.id ? 'page' : undefined}
            className={classNames(
              '-mb-px border-b-2 px-4 py-2 text-[15px]',
              e === t.id
                ? 'border-madder text-ink'
                : 'border-transparent text-ink-soft hover:text-ink',
            )}
            key={t.id}
          >
            {t.label}
          </Comp_le>
        ))}
      </nav>
      {e === 'whiteMagic' || e === 'blackMagic' ? (
        <N2 school={e} />
      ) : e === 'arts' ? (
        <Comp_j2 />
      ) : e === 'blaze' ? (
        <R2 />
      ) : e === 'passives' ? (
        <W2 />
      ) : (
        <D2 />
      )}
    </>
  );
}
export { Comp_bk as bk };
function M2(e) {
  return [
    {
      key: 'name',
      label: 'Spell',
      value: (t) => t.name,
      render: (t) => <span className="font-medium">{t.name}</span>,
    },
    {
      key: 'might',
      label: 'Mt / Heal',
      align: 'right',
      value: (t) => t.might ?? t.healAmount ?? null,
    },
    {
      key: 'hit',
      label: 'Hit',
      align: 'right',
      value: (t) => t.hit,
    },
    {
      key: 'crit',
      label: 'Crit',
      align: 'right',
      value: (t) => t.crit,
    },
    {
      key: 'range',
      label: 'Rng',
      value: (t) => t.range,
    },
    {
      key: 'uses',
      label: 'Uses',
      align: 'right',
      value: (t) => t.uses,
    },
    {
      key: 'learners',
      label: 'Learned by',
      align: 'right',
      value: (t) => e.get(t.id) ?? 0,
    },
    {
      key: 'effect',
      label: 'Effect',
      value: (t) => t.effect,
      render: (t) => (
        <span className="text-ink-soft">
          {t.effect ?? ''}
          {t.note ? <span className="block text-xs text-ink-faint">{t.note}</span> : null}
        </span>
      ),
      className: 'max-w-[26rem]',
    },
  ];
}
function wk() {
  let { data: e } = useApp();
  return (0, useMemo)(() => {
    let t = new Map();
    for (let a of e.characters)
      for (let s of Object.values(a.learnset))
        for (let i of s) for (let r of [i.spell, i.art]) r && t.set(r, (t.get(r) ?? 0) + 1);
    return t;
  }, [e.characters]);
}
function N2({ school: e }) {
  let { data: t } = useApp(),
    a = wk(),
    s = t.spells.filter((n) => n.school === e),
    i =
      e === 'whiteMagic'
        ? [
            {
              title: 'Healing',
              rows: s.filter((n) => n.category === 'heal'),
            },
            {
              title: 'Staff and utility',
              rows: s.filter(
                (n) => n.category === 'utility' || n.category === 'staff' || n.category == null,
              ),
            },
            {
              title: 'Attack',
              rows: s.filter((n) => n.category === 'attack'),
            },
          ]
        : [
            {
              title: 'Attack',
              rows: s.filter((n) => n.category === 'attack'),
            },
            {
              title: 'Utility and unknown',
              rows: s.filter((n) => n.category !== 'attack'),
            },
          ],
    r = M2(a);
  return (
    <>
      {i
        .filter((n) => n.rows.length)
        .map((n) => (
          <Section title={n.title} aside={`${n.rows.length} spells`} key={n.title}>
            <DataTable
              rows={n.rows}
              columns={r}
              rowKey={(l) => l.id}
              onRow={(l) => navigate(`/magic/lookup?id=${l.id}`)}
              initialSort="might"
            />
          </Section>
        ))}
      <p className="mt-4 text-sm text-ink-faint">
        Spell tables come from a fan wiki that marks most entries unverified; weight isn't published
        for any spell.
      </p>
    </>
  );
}
function Comp_j2() {
  let { data: e } = useApp(),
    { query: t } = useRoute(),
    a = wk(),
    s = t.get('skill') ?? 'all',
    [i, r] = (0, useState)(''),
    n = [...new Set(e.combatArts.map((u) => u.skill))],
    l = e.combatArts.filter(
      (u) =>
        (s === 'all' || u.skill === s) &&
        (!i || `${u.name} ${u.effect ?? ''}`.toLowerCase().includes(i.toLowerCase())),
    ),
    c = [
      {
        key: 'name',
        label: 'Art',
        value: (u) => u.name,
        render: (u) => <span className="font-medium">{u.name}</span>,
      },
      {
        key: 'skill',
        label: 'Skill',
        value: (u) => u.skill,
        render: (u) => SKILL_LABELS[u.skill] ?? u.skill,
      },
      {
        key: 'might',
        label: 'Mt',
        align: 'right',
        value: (u) => u.might,
      },
      {
        key: 'hit',
        label: 'Hit',
        align: 'right',
        value: (u) => u.hit,
      },
      {
        key: 'crit',
        label: 'Crit',
        align: 'right',
        value: (u) => u.crit,
      },
      {
        key: 'range',
        label: 'Rng',
        value: (u) => u.range,
      },
      {
        key: 'cost',
        label: 'Cost',
        align: 'right',
        title: 'Durability cost',
        value: (u) => u.durabilityCost,
      },
      {
        key: 'learners',
        label: 'Learned by',
        align: 'right',
        value: (u) => a.get(u.id) ?? 0,
      },
      {
        key: 'effect',
        label: 'Effect',
        value: (u) => u.effect,
        render: (u) => <span className="text-ink-soft">{u.effect ?? ''}</span>,
        className: 'max-w-[26rem]',
      },
    ];
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <TextInput
          value={i}
          onChange={(u) => r(u.target.value)}
          placeholder="Filter by name or effect"
          aria-label="Filter arts"
          className="w-60"
        />
        <SegmentedControl
          label="Skill"
          value={s}
          onChange={(u) =>
            updateQuery({
              skill: u === 'all' ? null : u,
            })
          }
          options={[
            {
              value: 'all',
              label: 'All',
            },
            ...n.map((u) => ({
              value: u,
              label: SKILL_LABELS[u] ?? u,
            })),
          ]}
        />
      </div>
      <DataTable
        rows={l}
        columns={c}
        rowKey={(u) => u.id}
        onRow={(u) => navigate(`/magic/lookup?id=${u.id}`)}
        initialSort="skill"
      />
      <p className="mt-6 text-sm text-ink-soft">
        Passive bonuses from skill ranks are on the{' '}
        <Comp_le to="/magic/passives" className="text-woad underline">
          Passive skills
        </Comp_le>{' '}
        tab.
      </p>
    </>
  );
}
function R2() {
  let { data: e } = useApp(),
    t = [...new Set(e.blazeArts.map((s) => s.character).filter(Boolean))],
    a = e.blazeArts.filter((s) => !s.character);
  return (
    <>
      <p className="mb-4 max-w-[75ch] text-ink-soft">
        Blaze Arts spend points from the Blaze gauge, and the strongest also need the gauge at a
        minimum level. At half gauge a unit enters Overblaze; a full gauge (Burst) ends the bonuses
        and halves max HP for the rest of the battle.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {t.map((s) => {
          let i = e.characters.find((r) => r.id === s);
          return (
            <Section title={i?.name ?? s} key={s}>
              <ul className="space-y-2 text-sm">
                {e.blazeArts
                  .filter((r) => r.character === s)
                  .map((r) => (
                    <li title={r.unlock ? `Learned: ${r.unlock}` : undefined} key={r.id}>
                      <span className="font-medium">{r.name}</span>{' '}
                      <span className="text-ink-faint">{formatBlazeArtCost(r)}</span>
                      <span className="block text-ink-soft">
                        {r.effect ?? 'Effect not recorded.'}
                      </span>
                    </li>
                  ))}
              </ul>
            </Section>
          );
        })}
      </div>
      {a.length > 0 && (
        <Section title="Gauge abilities">
          <ul className="space-y-1.5 text-sm">
            {a.map((s) => (
              <li key={s.id}>
                <span className="font-medium">{s.name}</span>{' '}
                <span className="text-ink-soft">{s.effect}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
function D2() {
  let { data: e } = useApp(),
    { query: t } = useRoute(),
    a = t.get('id') ?? '',
    [s, i] = (0, useState)(''),
    r = (0, useMemo)(
      () =>
        [
          ...e.spells.map((m) => ({
            id: m.id,
            name: m.name,
            kind: m.school === 'whiteMagic' ? 'White Magic' : 'Black Magic',
          })),
          ...e.combatArts.map((m) => ({
            id: m.id,
            name: m.name,
            kind: `${SKILL_LABELS[m.skill] ?? m.skill} art`,
          })),
        ].sort((m, f) => m.name.localeCompare(f.name)),
      [e.spells, e.combatArts],
    ),
    n = e.spells.find((m) => m.id === a),
    l = e.combatArts.find((m) => m.id === a),
    c = a ? findLearners(e, a) : [],
    u = s ? r.filter((m) => m.name.toLowerCase().includes(s.toLowerCase())).slice(0, 30) : [],
    d = new Set(e.spells.filter((m) => m.category === 'heal').map((m) => m.id)),
    o = e.characters.filter(
      (m) => !m.isGuest && (m.learnset.whiteMagic ?? []).some((f) => f.spell && d.has(f.spell)),
    );
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] gap-8">
      <div>
        <TextInput
          value={s}
          onChange={(m) => i(m.target.value)}
          placeholder="Find a spell or art"
          aria-label="Find a spell or art"
          className="w-full"
        />
        <ul className="mt-2 max-h-[60vh] overflow-y-auto">
          {(s
            ? u
            : r.filter((m) =>
                [
                  'physic',
                  'bolganone',
                  'recover',
                  'warp',
                  'rescue',
                  'fortify',
                  'restore',
                  'ward',
                ].includes(m.id),
              )
          ).map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() =>
                  updateQuery({
                    id: m.id,
                  })
                }
                className={classNames(
                  'flex w-full justify-between rounded-md px-2 py-1 text-left text-sm',
                  m.id === a ? 'bg-ink text-cloth' : 'hover:bg-cloth-2',
                )}
              >
                <span>{m.name}</span>
                <span className="opacity-60">{m.kind}</span>
              </button>
            </li>
          ))}
        </ul>
        {!s && (
          <p className="mt-2 text-xs text-ink-faint">
            {'Common lookups shown; type to search all '}
            {r.length}.
          </p>
        )}
      </div>
      <div className="min-w-0">
        {!n && !l ? (
          <>
            <p className="text-ink-soft">
              Pick a spell or art to see who learns it, at which rank and on which route.
            </p>
            <Section title="Units who will learn healing" aside={`${o.length} units`}>
              <p className="mb-2 text-sm text-ink-soft">
                Counts only units whose own learnset includes a healing spell.
              </p>
              <ul className="flex flex-wrap gap-2">
                {o.map((m) => (
                  <li key={m.id}>
                    <RecordLink type="character" id={m.id} className="text-sm">
                      {m.name}
                    </RecordLink>
                  </li>
                ))}
              </ul>
            </Section>
          </>
        ) : (
          <>
            <h2 className="font-display text-3xl">{n?.name ?? l?.name}</h2>
            <p className="mt-1 text-ink-soft">
              {n
                ? n.school === 'whiteMagic'
                  ? 'White Magic'
                  : 'Black Magic'
                : `${SKILL_LABELS[l.skill] ?? l.skill} combat art`}
              {', '}
              {n
                ? n.category === 'heal'
                  ? `Heals ${n.healAmount ?? '?'}`
                  : `Might ${n.might ?? '\u2013'}`
                : `Might ${l.might ?? '\u2013'}`}
              {', Hit '}
              {(n ?? l).hit ?? '\u2013'}
              {', Range '}
              {(n ?? l).range ?? '\u2013'}
              {n ? `, ${n.uses ?? '?'} uses` : `, durability cost ${l.durabilityCost ?? '?'}`}
            </p>
            <p className="mt-2 max-w-[70ch]">{(n ?? l).effect ?? <Value v={null} />}</p>
            <Section title="Who learns it" aside={`${c.length} unit${c.length === 1 ? '' : 's'}`}>
              {c.length ? (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-thread text-left text-ink-soft">
                      <th className="py-1.5 font-medium">Unit</th>
                      <th className="py-1.5 font-medium">Rank</th>
                      <th className="py-1.5 font-medium">Skill</th>
                      <th className="py-1.5 font-medium">Routes</th>
                      <th className="py-1.5 font-medium" />
                    </tr>
                  </thead>
                  <tbody>
                    {c.map((m) => {
                      let f = e.characters.find((g) => g.id === m.characterId);
                      return (
                        <tr className="border-b border-thread/60" key={m.characterId + m.skill}>
                          <td className="py-1.5">
                            <span className="flex items-center gap-2">
                              <Comp_ze name={f.name} url={f.portrait?.url} size={26} />
                              <RecordLink type="character" id={f.id}>
                                {f.name}
                              </RecordLink>
                            </span>
                          </td>
                          <td className="py-1.5 font-display text-lg">{m.rank ?? '?'}</td>
                          <td className="py-1.5">{SKILL_LABELS[m.skill] ?? m.skill}</td>
                          <td className="py-1.5 text-ink-soft">
                            {m.routes.length
                              ? m.routes.map((g) => ROUTE_NAMES[g]).join(', ')
                              : f.laterRecruitment
                                ? 'Joins later'
                                : '\u2013'}
                          </td>
                          <td className="py-1.5">
                            {m.status === 'verified' ? (
                              <Badge tone="moss">Verified</Badge>
                            ) : m.status === 'unverified' ? (
                              <Badge tone="warn">Unverified</Badge>
                            ) : null}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <p className="text-ink-soft">
                  No recorded learnset includes it. It may come from a class, an item or a scroll.
                </p>
              )}
            </Section>
            <Section title="Sources">
              <Comp_mi sources={(n ?? l).sources} />
            </Section>
          </>
        )}
      </div>
    </div>
  );
}
var vk = {
  infantry: 'Infantry',
  cavalry: 'Cavalry',
  flying: 'Flying',
  armored: 'Armored',
};
function W2() {
  let { data: e } = useApp(),
    [t, a] = (0, useState)(''),
    [s, i] = (0, useState)('all'),
    [r, n] = (0, useState)('all'),
    l = (0, useMemo)(() => {
      let o = new Map();
      for (let m of e.characters)
        for (let f of m.passives ?? []) o.set(f, [...(o.get(f) ?? []), m.id]);
      return o;
    }, [e.characters]),
    c = (o) => e.characters.find((m) => m.id === o)?.name ?? o,
    u = t.trim().toLowerCase(),
    d = e.abilities
      .filter((o) => s === 'all' || (s === 'none' ? !o.unitType : o.unitType === s))
      .filter((o) => r === 'all' || o.group === r)
      .filter(
        (o) =>
          !u ||
          o.name.toLowerCase().includes(u) ||
          (o.effect ?? '').toLowerCase().includes(u) ||
          (l.get(o.id) ?? []).some((m) => c(m).toLowerCase().includes(u)),
      )
      .sort((o, m) => o.name.localeCompare(m.name));
  return (
    <>
      <p className="mb-4 max-w-[75ch] text-ink-soft">
        Passive skills each unit learns as skill ranks rise. Equip up to five. Ones tagged Infantry,
        Cavalry, Flying or Armored only work in a class of that type.
      </p>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <TextInput
          value={t}
          onChange={(o) => a(o.target.value)}
          placeholder="Filter by name, effect or unit"
          aria-label="Filter passive skills"
          className="w-64"
        />
        <SegmentedControl
          label="Works for"
          value={s}
          onChange={i}
          options={[
            {
              value: 'all',
              label: 'All',
            },
            {
              value: 'none',
              label: 'Any class',
            },
            ...Object.entries(vk).map(([o, m]) => ({
              value: o,
              label: `${m} only`,
            })),
          ]}
        />
        <select
          aria-label="Skill"
          value={r}
          onChange={(o) => n(o.target.value)}
          className="rounded-md border border-thread bg-cloth px-2 py-1 text-sm text-ink"
        >
          <option value="all">Every skill</option>
          {[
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
            'general',
          ].map((o) => (
            <option value={o} key={o}>
              {o === 'general' ? 'General' : (SKILL_LABELS[o] ?? o)}
            </option>
          ))}
        </select>
      </div>
      <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {d.map((o) => {
          let m = l.get(o.id) ?? [];
          return (
            <li className="rounded-md border border-thread bg-cloth px-3 py-2 text-sm" key={o.id}>
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-medium text-ink">{o.name}</span>
                {o.unitType && (
                  <Badge tone="woad">
                    {vk[o.unitType]}
                    {' only'}
                  </Badge>
                )}
                <span className="text-ink-faint">
                  {o.group === 'general' ? 'General' : (SKILL_LABELS[o.group] ?? o.group)}
                  {o.rank ? ` ${o.rank}` : ''}
                  {o.groupInferred ? ' (grouping inferred)' : ''}
                </span>
              </span>
              <span className="block text-ink-soft">
                {o.effect?.replace(/^\((Infantry|Cavalry|Flying|Armored)\)\s*/, '')}
              </span>
              {o.note && <span className="block text-xs text-ink-faint">{o.note}</span>}
              <span className="block text-xs text-ink-faint">
                {m.length ? `Learned by ${m.map(c).join(', ')}` : "No unit's list includes it yet"}
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}
