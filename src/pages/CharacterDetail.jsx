import { useMemo, useState } from 'react';

import {
  RecordLink,
  TextInput,
  TierBadge,
  NotesField,
  GrowthBar,
  FavoriteButton,
  Badge,
  SelectField,
  Section,
  Value,
  VerifiedToggle,
  Button as Comp_ge,
  SourceLinks as Comp_mi,
  PageHeader as Comp_ve,
  Portrait as Comp_ze,
} from '../components/ui';
import {
  getExamDifficulty,
  rankClassesForCharacter,
  getGrowthBreakdown,
  GROWTH_STATS,
} from '../lib/classFit';
import { capitalize, classNames, formatBlazeArtCost } from '../lib/format';
import { ROUTE_NAMES, STAT_LABELS, SKILL_LABELS } from '../lib/labels';
import { getLearnsetSteps } from '../lib/learnsets';
import { getRosterUnit } from '../lib/routeState';
import { Link as Comp_le } from '../lib/router';
import { getGiftPreferences, getSupportPartners } from '../lib/supports';
import { useApp } from '../state/AppProvider';
function Comp_ek({ id: e }) {
  let { data: t, full: a, characterConsensus: s } = useApp(),
    i = t.characters.find((n) => n.id === e);
  if (!i) {
    let n = a.characters.some((l) => l.id === e);
    return (
      <Comp_ve
        title={n ? 'Hidden by the spoiler shield' : 'No such character'}
        sub={
          n ? (
            'This unit appears later than your current progress. Move your progress forward or turn the shield off in Playthrough and backup.'
          ) : (
            <Comp_le to="/characters" className="underline">
              Back to characters
            </Comp_le>
          )
        }
      />
    );
  }
  let r = s.get(i.id);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-start gap-6">
        <Comp_ze name={i.name} url={i.portrait?.url} size={112} />
        <div className="min-w-[14rem] flex-1">
          <p className="text-ink-soft">
            <Comp_le to="/characters" className="hover:underline">
              Characters
            </Comp_le>
          </p>
          <h1 className="font-display text-5xl leading-none text-ink">{i.name}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-ink-soft">
            {i.isFlameLord && <Badge tone="madder">Flame Lord</Badge>}
            {i.isProtagonist && <Badge tone="madder">Protagonist</Badge>}
            {i.isGuest && <Badge>Guest</Badge>}
            {i.faction && <span>{i.faction}</span>}
            {i.gender && <span>{capitalize(i.gender)}</span>}
            {i.startingClass && (
              <span>
                {'Starts as '}
                <RecordLink type="class" id={i.startingClass}>
                  {i.startingClassName}
                </RecordLink>
                {i.startingLevel ? `, level ${i.startingLevel}` : ''}
              </span>
            )}
            {i.canRide === false && <Badge tone="weld">Can't ride</Badge>}
          </p>
          {i.personalAbility && (
            <p className="mt-3 max-w-[70ch]">
              <span className="font-display text-lg">{i.personalAbility.name}.</span>{' '}
              <span className="text-ink-soft">
                {i.personalAbility.effect ?? 'Effect not recorded yet.'}
              </span>
            </p>
          )}
          <Comp_p2 ch={i} />
        </div>
        <div className="flex w-full flex-row flex-wrap items-center gap-3 sm:w-auto sm:flex-col sm:items-end sm:gap-2">
          <div
            className="flex items-center gap-3"
            title={r?.votes.map((n) => `${n.site}: ${n.letter}`).join(', ')}
          >
            <span className="text-sm text-ink-soft">
              {r?.final != null ? `Consensus ${r.final.toFixed(2)}` : 'Not ranked yet'}
            </span>
            <TierBadge tier={r?.finalTier ?? null} size="lg" />
          </div>
          <FavoriteButton k={`characters:${i.id}`} label={i.name} />
          <VerifiedToggle type="characters" id={i.id} />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-10">
        <div className="min-w-0">
          <Comp_c2 ch={i} />
          <Comp_u2 ch={i} />
          <Comp_d2 ch={i} />
          <Comp_v2 ch={i} />
          <Comp_w2 ch={i} />
        </div>
        <aside className="min-w-0">
          <Comp_m2 ch={i} />
          <Comp_b2 ch={i} />
          <Section title="Likes">
            {i.likes?.length ? (
              <p className="text-ink-soft">{i.likes.join(', ')}</p>
            ) : (
              <Value v={null} />
            )}
            {i.birthday && (
              <p className="mt-2 text-sm text-ink-soft">
                {'Birthday '}
                {h2(i.birthday)}; birthday gifts always count as really liked.
              </p>
            )}
          </Section>
          <Comp_y2 ch={i} />
          {(i.notes || i.conflicts != null) && (
            <Section title="Data notes">
              {i.notes && <p className="text-sm text-ink-soft">{i.notes}</p>}
              {i.conflicts != null && (
                <p className="mt-2 text-sm text-weld">
                  {'Sources disagree: '}
                  {typeof i.conflicts == 'string' ? i.conflicts : JSON.stringify(i.conflicts)}
                </p>
              )}
            </Section>
          )}
          <Section title="Your notes">
            <NotesField
              k={`characters:${i.id}`}
              placeholder={`Builds, plans, what happened to ${i.name} on your run\u2026`}
            />
          </Section>
          <Section title="Sources">
            <Comp_mi sources={i.sources} />
            {i.portrait && (
              <p className="mt-2 text-xs text-ink-faint">
                {'Portrait: '}
                {i.portrait.credit}
                {i.portrait.confirmed ? '' : ' (link not yet confirmed)'}
              </p>
            )}
            <p className="mt-2 text-sm">
              <Comp_le to={`/data/characters/${i.id}`} className="text-woad underline">
                Edit this record
              </Comp_le>
            </p>
          </Section>
        </aside>
      </div>
    </>
  );
}
export { Comp_ek as ek };
function Comp_c2({ ch: e }) {
  let { data: t } = useApp(),
    [a, s] = (0, useState)(''),
    [i, r] = (0, useState)(''),
    n = t.classes.find((d) => d.id === a) ?? null,
    l = t.mounts.find((d) => d.id === i) ?? null,
    c = getGrowthBreakdown(e, n, l),
    u = c.every((d) => d.total != null) ? c.reduce((d, o) => d + (o.total ?? 0), 0) : null;
  return (
    <Section
      title="Growth rates"
      aside={
        <span className="flex flex-wrap gap-3">
          <SelectField label="In class" value={a} onChange={s}>
            <option value="">Personal only</option>
            {t.classes
              .filter((d) => !d.enemyOnly)
              .map((d) => (
                <option value={d.id} key={d.id}>
                  {d.name}
                </option>
              ))}
          </SelectField>
          <SelectField label="Mount" value={i} onChange={r}>
            <option value="">None</option>
            {t.mounts.map((d) => (
              <option value={d.id} key={d.id}>
                {d.name}
              </option>
            ))}
          </SelectField>
        </span>
      }
    >
      {e.growths ? (
        <>
          <div className="grid grid-cols-[3rem_1fr] items-center gap-x-3 gap-y-1.5">
            {c.map((d) => (
              <div className="contents" key={d.stat}>
                <span className="text-sm text-ink-soft">{STAT_LABELS[d.stat]}</span>
                <GrowthBar
                  base={d.character}
                  cls={d.cls}
                  mount={d.mount}
                  total={d.total}
                  partial={d.partial}
                />
              </div>
            ))}
          </div>
          <p className="mt-3 flex flex-wrap gap-4 text-sm text-ink-soft">
            <span>
              <span className="mr-1 inline-block h-2 w-3 rounded-sm bg-woad align-middle" />{' '}
              {e.name}
            </span>
            {n && (
              <span>
                <span className="mr-1 inline-block h-2 w-3 rounded-sm bg-weld align-middle" />{' '}
                {n.name} {n.growthModifiers ? '' : '(modifiers unknown)'}
              </span>
            )}
            {l && (
              <span>
                <span className="mr-1 inline-block h-2 w-3 rounded-sm bg-moss align-middle" />{' '}
                {l.name}
              </span>
            )}
            <span className="ml-auto">
              {'Total '}
              {u != null ? `${u}%` : '\u2013'}
            </span>
          </p>
          {n && c.some((d) => (d.cls ?? 0) < 0) && (
            <p className="mt-1 text-sm text-ink-faint">
              Negative class modifiers shorten the blue bar.
            </p>
          )}
          {e.id === 'mu' && (
            <p className="mt-2 text-sm text-ink-soft">
              Signs of Growth raises these further on level-up; see data notes.
            </p>
          )}
        </>
      ) : (
        <p className="text-ink-soft">
          {'Growth rates for '}
          {e.name}
          {" aren't published yet. Add them in the data editor once you have them."}
        </p>
      )}
    </Section>
  );
}
function Xw({ stats: e, bonuses: t }) {
  let { data: a } = useApp();
  return (
    <table className="w-full text-center text-sm">
      <thead>
        <tr className="text-ink-soft">
          {a.meta.stats.map((s) => (
            <th className="py-1 font-medium" title={s.note} key={s.id}>
              {s.short ?? s.name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr className="text-lg">
          {a.meta.stats.map((s) => {
            let i = t?.[s.id];
            return (
              <td className="py-1" key={s.id}>
                <Value v={e[s.id] ?? null} />
                {i ? <span className="text-sm text-moss">+{i}</span> : null}
              </td>
            );
          })}
        </tr>
      </tbody>
    </table>
  );
}
function Comp_u2({ ch: e }) {
  let t = e,
    a =
      t.baseStatsAt ??
      (e.startingLevel != null
        ? {
            level: e.startingLevel,
            class: e.startingClassName ?? undefined,
          }
        : null),
    s = t.guestStats;
  return (
    <Section
      title="Base stats"
      aside={
        e.baseStats && a
          ? `When they join${a.level != null ? `, Lv ${a.level}` : ''}${a.class ? ` ${a.class}` : ''}`
          : undefined
      }
    >
      {e.baseStats ? (
        <Xw stats={e.baseStats} bonuses={t.baseStatBonuses ?? undefined} />
      ) : (
        <p className="text-ink-soft">
          {s?.stats ? "Their stats when they join aren't published yet." : 'Not published yet.'}
          {' Read them off the status screen and add them on the Roster or in the data editor.'}
        </p>
      )}
      {s?.stats && (
        <div className="mt-3">
          <p className="mb-1 text-sm text-ink-soft">{s.note ?? 'As a guest'}</p>
          <Xw stats={s.stats} bonuses={s.bonuses} />
        </div>
      )}
    </Section>
  );
}
function Comp_d2({ ch: e }) {
  let { data: t, profile: a } = useApp(),
    s = getRosterUnit(a, a.route, e.id).ranks,
    i = new Set(e.passives ?? []),
    r = (b) =>
      t.abilities
        .filter((h) => h.group === b && i.has(h.id))
        .sort(
          (h, p) =>
            (h.rank ? t.meta.ranks.indexOf(h.rank) : 99) -
              (p.rank ? t.meta.ranks.indexOf(p.rank) : 99) || h.name.localeCompare(p.name),
        ),
    n = t.meta.skills.filter(
      (b) => (e.learnset[b.id] ?? []).length || r(b.id).length || yf.has(b.id),
    ),
    [l, c] = (0, useState)(
      n.find((b) => s[b.id])?.id ?? n.find((b) => b.kind === 'magic')?.id ?? n[0]?.id ?? '',
    ),
    u = (0, useMemo)(() => new Map(t.spells.map((b) => [b.id, b])), [t.spells]),
    d = (0, useMemo)(() => new Map(t.combatArts.map((b) => [b.id, b])), [t.combatArts]);
  if (!n.length)
    return (
      <Section title="Skill ladders">
        <p className="text-ink-soft">
          {'No learnset recorded for '}
          {e.name}
          {' yet.'}
        </p>
      </Section>
    );
  let o = getLearnsetSteps(e, l, t.meta.ranks),
    m = r(l),
    f = s[l],
    g = f ? t.meta.ranks.indexOf(f) : -1,
    y = (b) => g >= 0 && b != null && t.meta.ranks.indexOf(b) <= g;
  return (
    <Section
      title="Skill ladders"
      aside={
        f ? (
          <Comp_le to={`/roster/${e.id}?route=${a.route}`} className="underline">
            {'Your rank: '}
            {f}
          </Comp_le>
        ) : (
          'What unlocks at each rank'
        )
      }
    >
      <div role="tablist" className="mb-3 flex flex-wrap gap-1">
        {n.map((b) => (
          <button
            role="tab"
            type="button"
            aria-selected={l === b.id}
            onClick={() => c(b.id)}
            className={classNames(
              'rounded-md px-3 py-1 text-sm',
              l === b.id ? 'bg-ink text-cloth' : 'bg-cloth text-ink-soft hover:text-ink',
            )}
            key={b.id}
          >
            {b.name}{' '}
            <span className="opacity-60">
              {s[b.id] ?? (e.learnset[b.id]?.length ?? 0) + r(b.id).length}
            </span>
          </button>
        ))}
      </div>
      <ol className="divide-y divide-thread/70 rounded-lg border border-thread bg-cloth">
        {o.map((b, h) => {
          let p = b.kind === 'spell' ? u.get(b.id) : undefined,
            v = b.kind === 'art' ? d.get(b.id) : undefined,
            w = p?.name ?? v?.name ?? b.id;
          return (
            <li
              className={classNames(
                'grid grid-cols-[3rem_minmax(0,1fr)_auto] items-baseline gap-3 px-3 py-2',
                y(b.rank) && 'bg-moss-soft/40',
              )}
              key={h}
            >
              <span className="font-display text-xl text-ink">
                {b.rank ?? (
                  <span className="text-ink-faint" title="Rank not recorded">
                    ?
                  </span>
                )}
              </span>
              <span className="min-w-0">
                <Comp_le
                  to={`/magic/lookup?id=${b.id}`}
                  className="font-medium text-ink hover:underline"
                >
                  {w}
                </Comp_le>
                {p && (
                  <span className="ml-2 text-sm text-ink-soft">
                    {p.category === 'heal'
                      ? `Heals ${p.healAmount ?? '?'}`
                      : `Mt ${p.might ?? '\u2013'}`}
                    {', Hit '}
                    {p.hit ?? '\u2013'}
                    {', Rng '}
                    {p.range ?? '\u2013'}
                    {', Uses '}
                    {p.uses ?? '\u2013'}
                  </span>
                )}
                {v && (
                  <span className="ml-2 text-sm text-ink-soft">
                    {'Mt '}
                    {v.might ?? '\u2013'}
                    {', Hit '}
                    {v.hit ?? '\u2013'}
                    {', Rng '}
                    {v.range ?? '\u2013'}
                    {', cost '}
                    {v.durabilityCost ?? '\u2013'}
                  </span>
                )}
                {(p?.effect || v?.effect) && (
                  <span className="block text-sm text-ink-faint">{p?.effect ?? v?.effect}</span>
                )}
              </span>
              <span className="text-xs">
                {y(b.rank) && (
                  <span className="mr-1">
                    <Badge tone="moss">Learned</Badge>
                  </span>
                )}
                {b.confirmedBy?.length ? (
                  <Badge tone="moss" title={b.confirmedBy.join(', ')}>
                    Confirmed
                  </Badge>
                ) : b.status === 'verified' ? (
                  <Badge tone="moss">Verified</Badge>
                ) : b.status === 'unverified' ? (
                  <Badge tone="warn">Unverified</Badge>
                ) : null}
              </span>
            </li>
          );
        })}
        {m.map((b) => (
          <li
            className={classNames(
              'grid grid-cols-[3rem_minmax(0,1fr)_auto] items-baseline gap-3 px-3 py-2',
              y(b.rank) && 'bg-moss-soft/40',
            )}
            key={b.id}
          >
            <span className="font-display text-xl text-ink">
              {b.rank ?? (
                <span className="text-ink-faint" title="Rank not published">
                  ?
                </span>
              )}
            </span>
            <span className="min-w-0">
              <span className="font-medium text-ink">{b.name}</span>
              {b.unitType && (
                <span className="ml-2">
                  <Badge tone="woad">
                    {tk[b.unitType]}
                    {' only'}
                  </Badge>
                </span>
              )}
              <span className="block text-sm text-ink-faint">{_f(b.effect)}</span>
            </span>
            <span className="text-xs">
              {y(b.rank) && (
                <span className="mr-1">
                  <Badge tone="moss">Learned</Badge>
                </span>
              )}
              <Badge>Passive</Badge>
            </span>
          </li>
        ))}
        {o.length === 0 && m.length === 0 && (
          <li className="px-3 py-3 text-sm text-ink-soft">
            {'Nothing confirmed for '}
            {e.name}
            {' in this skill yet. The Passive skills section lists every passive of this type.'}
          </li>
        )}
      </ol>
      <p className="mt-2 text-sm text-ink-faint">
        {'Ranks: '}
        {t.meta.ranks.join(' ')}. A “?” means the source lists the unlock without a rank.
      </p>
    </Section>
  );
}
function Comp_m2({ ch: e }) {
  return (
    <Section title="Where to recruit">
      {e.recruitment ? (
        <ul className="space-y-2">
          {Object.entries(ROUTE_NAMES).map(([t, a]) => {
            let s = e.recruitment?.[t];
            return (
              <li className="rounded-md border border-thread bg-cloth px-3 py-2 text-sm" key={t}>
                <span className="font-medium text-ink">{a}'s Path</span>
                <span className="block text-ink-soft">
                  {s
                    ? s.auto
                      ? 'Joins automatically'
                      : [
                          s.supportLevel != null && `Support level ${s.supportLevel}`,
                          s.renown != null && `Renown ${s.renown}`,
                        ]
                          .filter(Boolean)
                          .join(', ') || 'Recruitable'
                    : 'Not available'}
                </span>
                {s?.note && <span className="block text-ink-faint">{s.note}</span>}
              </li>
            );
          })}
        </ul>
      ) : null}
      {e.laterRecruitment && (
        <p className="mt-2 text-sm text-ink-soft">{e.laterRecruitment.text}</p>
      )}
      {!e.recruitment && !e.laterRecruitment && (
        <p className="text-sm text-ink-soft">
          {e.isGuest ? "Guest combatant; can't be recruited." : 'Not recorded.'}
        </p>
      )}
    </Section>
  );
}
var f2 = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
function h2(e) {
  let [t, a] = e.split('/').map(Number);
  return t && a ? `${f2[t - 1]} ${a}` : e;
}
function Comp_p2({ ch: e }) {
  let { data: t } = useApp(),
    a = (r) => t.meta.skills.find((n) => n.id === r)?.name ?? r,
    { strengths: s, weaknesses: i } = e.skills;
  return !s && !i ? null : (
    <p
      className="mt-3 flex flex-wrap items-center gap-1.5 text-sm"
      title={e.skillConflicts ?? undefined}
    >
      {s?.map((r) => (
        <Badge tone="moss" title="Strength: faster skill growth" key={r}>
          {'\u25B2 '}
          {a(r)}
        </Badge>
      ))}
      {i?.map((r) => (
        <Badge tone="madder" title="Weakness: slower skill growth" key={r}>
          {'\u25BC '}
          {a(r)}
        </Badge>
      ))}
      {i && !i.length && <span className="text-ink-faint">No weaknesses</span>}
    </p>
  );
}
var tk = {
  infantry: 'Infantry',
  cavalry: 'Cavalry',
  flying: 'Flying',
  armored: 'Armored',
};
var g2 = [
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
];
var yf = new Set(['infantry', 'riding', 'flying', 'heavyArmor', 'authority']);
var _f = (e) => e?.replace(/^\((Infantry|Cavalry|Flying|Armored)\)\s*/, '');
function Comp_v2({ ch: e }) {
  let { data: t, profile: a } = useApp(),
    s = e,
    i = getRosterUnit(a, a.route, e.id).ranks,
    r = t.meta.ranks,
    n = new Set(s.passives ?? []),
    l = (g, y) => !!g && !!y && !!i[g] && r.indexOf(i[g]) >= r.indexOf(y),
    c = (g) => (g.rank ? r.indexOf(g.rank) : 99),
    u = new Set(e.skills.strengths ?? []),
    d = new Set(e.skills.weaknesses ?? []),
    o = (g) => (g === 'general' ? 'General' : (SKILL_LABELS[g] ?? g)),
    m = g2
      .map((g) => {
        let y = t.abilities
          .filter((b) => b.group === g)
          .sort((b, h) => c(b) - c(h) || b.name.localeCompare(h.name));
        return {
          g,
          mine: y.filter((b) => n.has(b.id)),
          others: y.filter((b) => !n.has(b.id)),
        };
      })
      .filter((g) => g.mine.length || (yf.has(g.g) && g.others.length)),
    f = (g) => (
      <>
        {g.unitType && (
          <Badge tone="woad">
            {tk[g.unitType]}
            {' only'}
          </Badge>
        )}
        {g.rank && <span className="ml-1 text-xs text-ink-faint">{g.rank}</span>}
        {l(g.skill, g.rank) && (
          <span className="ml-1">
            <Badge tone="moss">Learned</Badge>
          </span>
        )}
      </>
    );
  return (
    <Section
      title="Passive skills"
      aside={
        <Comp_le to="/magic/passives" className="underline">
          All passives
        </Comp_le>
      }
    >
      <ul className="divide-y divide-thread/70 rounded-lg border border-thread bg-cloth">
        {e.personalAbility && (
          <li className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 px-3 py-2">
            <span className="text-sm text-ink-soft">Personal</span>
            <span>
              <span className="font-medium text-ink">{e.personalAbility.name}</span>{' '}
              <Badge tone="weld">Always on</Badge>
              {e.personalAbility.effect && (
                <span className="block text-sm text-ink-soft">{e.personalAbility.effect}</span>
              )}
            </span>
          </li>
        )}
        {(e.levelAbilities ?? []).map((g) => (
          <li className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 px-3 py-2" key={g.name}>
            <span className="text-sm text-ink-soft">
              {g.level != null ? `Level ${g.level}` : 'By level'}
            </span>
            <span>
              <span className="font-medium text-ink">{g.name}</span>
              {g.effect && <span className="block text-sm text-ink-soft">{g.effect}</span>}
            </span>
          </li>
        ))}
        {(s.bloodmarks ?? []).map((g) => (
          <li className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 px-3 py-2" key={g.name}>
            <span className="text-sm text-ink-soft">Bloodmark</span>
            <span>
              <span className="font-medium text-ink">{g.name}</span>{' '}
              <span className="text-sm text-ink-faint">
                {'Crest of '}
                {g.crest}
              </span>
              <span className="block text-sm text-ink-soft">{g.effect}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-4 space-y-4">
        {m.map(({ g, mine: y, others: b }) => (
          <div key={g}>
            <h3 className="mb-1 flex flex-wrap items-baseline gap-2 font-display text-lg text-ink">
              {o(g)}
              {u.has(g) && <span className="text-sm text-moss">▲ strength</span>}
              {d.has(g) && <span className="text-sm text-madder">▼ weakness</span>}
              {i[g] && (
                <span className="text-sm text-ink-faint">
                  {'your rank '}
                  {i[g]}
                </span>
              )}
            </h3>
            {y.length > 0 ? (
              <ul className="space-y-1">
                {y.map((h) => (
                  <li
                    className={classNames(
                      'rounded-md px-2 py-1 text-sm',
                      l(h.skill, h.rank) && 'bg-moss-soft/40',
                    )}
                    key={h.id}
                  >
                    <span className="font-medium text-ink">{h.name}</span> {f(h)}
                    <span className="block text-ink-soft">{_f(h.effect)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-faint">
                {'None on '}
                {e.name}'s published list.
              </p>
            )}
            {yf.has(g) && b.length > 0 && (
              <details className="mt-1 text-sm">
                <summary className="cursor-pointer text-ink-soft">
                  {b.length}
                  {' more '}
                  {o(g)}
                  {' passives, not confirmed for '}
                  {e.name}
                </summary>
                <ul className="mt-1 space-y-1 border-l-2 border-thread pl-3">
                  {b.map((h) => (
                    <li key={h.id}>
                      <span className="text-ink">{h.name}</span> {f(h)}
                      <span className="block text-ink-faint">{_f(h.effect)}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-ink-faint">
        {s.passives?.length
          ? "Confirmed passives come from Game8's list for this unit, which is partial. Infantry, Riding, Flying and Heavy Armor groups follow the game's own class tags; Authority grouping is inferred except for Rein. No source publishes the rank for unit-specific passives yet."
          : `${e.name}'s skill passive list isn't published yet; the groups above show every passive of each class type.`}
      </p>
    </Section>
  );
}
function Comp_b2({ ch: e }) {
  let { data: t } = useApp(),
    a = t.blazeArts.filter((s) => s.character === e.id);
  return a.length ? (
    <Section title="Blaze Arts" aside="Cost in Blaze gauge points">
      <ul className="space-y-2 text-sm">
        {a.map((s) => (
          <li key={s.id}>
            <span className="font-medium text-ink">{s.name}</span>
            <span className="ml-2 text-ink-faint">{formatBlazeArtCost(s)}</span>
            {s.effect && <span className="block text-ink-soft">{s.effect}</span>}
            {s.unlock && (
              <span className="block text-xs text-ink-faint">
                {'Learned: '}
                {s.unlock}
              </span>
            )}
          </li>
        ))}
      </ul>
    </Section>
  ) : null;
}
function Comp_w2({ ch: e }) {
  let {
      data: t,
      full: a,
      classConsensus: s,
      user: i,
      update: r,
      profile: n,
      updateProfile: l,
    } = useApp(),
    [c, u] = (0, useState)(null),
    [d, o] = (0, useState)(false),
    m = (0, useMemo)(
      () => a.tierSources.filter((p) => i.sourceToggles[p.id] ?? p.enabled),
      [a.tierSources, i.sourceToggles],
    ),
    f = (0, useMemo)(
      () =>
        rankClassesForCharacter(e, t.classes, {
          classConsensus: s,
          votes: m,
          overrides: {
            ...a.tierOverrides.fit,
            ...i.overrides.fit,
          },
        }),
      [e, t.classes, s, m, a.tierOverrides.fit, i.overrides.fit],
    ),
    g = n.pinnedPaths[e.id] ?? [],
    y = f.filter((p) => d || !p.blocked),
    b = f.some((p) => p.partial),
    h = new Map(t.classes.map((p) => [p.id, p]));
  return (
    <Section
      title="Best classes"
      aside={
        <label className="inline-flex items-center gap-2">
          <input type="checkbox" checked={d} onChange={(p) => o(p.target.checked)} />
          {' Show classes '}
          {e.name}
          {" can't take"}
        </label>
      }
    >
      <p className="mb-3 max-w-[75ch] text-sm text-ink-soft">
        Fit = 45% growths in what the class needs, 25% class consensus, 20% skill strengths, 10%
        synergy, plus a nudge when a guide recommends the pairing.
        {b &&
          " Where a part has no data it's left out and the rest re-weighted; those results carry an asterisk."}
      </p>
      {e.recommendedPath && (
        <div className="mb-4 rounded-lg border border-woad/30 bg-woad-soft/40 px-4 py-3 text-sm">
          <p className="mb-1 text-ink-soft">
            <a
              href={e.recommendedPath.url}
              target="_blank"
              rel="noreferrer"
              className="underline decoration-thread"
            >
              {e.recommendedPath.source}
            </a>
            's suggested path
          </p>
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {['beginner', 'specialty', 'advanced', 'master', 'divine']
              .filter((p) => e.recommendedPath.byTier[p]?.length)
              .map((p, v) => (
                <li className="flex items-center gap-2" key={p}>
                  {v > 0 && (
                    <span className="text-ink-faint" aria-hidden>
                      →
                    </span>
                  )}
                  <span>
                    {e.recommendedPath.byTier[p].map((w, A) => (
                      <span key={w}>
                        {A ? ' or ' : ''}
                        <RecordLink type="class" id={w}>
                          {h.get(w)?.name ?? w}
                        </RecordLink>
                      </span>
                    ))}
                  </span>
                </li>
              ))}
          </ol>
        </div>
      )}
      {g.length > 0 && (
        <p className="mb-3 text-sm">
          {'Your path: '}
          {g.map((p, v) => (
            <span key={p}>
              {v ? ' \u2192 ' : ''}
              <RecordLink type="class" id={p}>
                {h.get(p)?.name ?? p}
              </RecordLink>
            </span>
          ))}{' '}
          <button
            type="button"
            className="ml-2 text-ink-faint underline"
            onClick={() =>
              l((p) => ({
                ...p,
                pinnedPaths: {
                  ...p.pinnedPaths,
                  [e.id]: [],
                },
              }))
            }
          >
            clear
          </button>
        </p>
      )}
      <ol className="divide-y divide-thread/70 rounded-lg border border-thread bg-cloth">
        {y.map((p, v) => {
          let w = h.get(p.classId),
            A = getExamDifficulty(w, t.meta.ranks),
            C = c === p.classId;
          return (
            <li className={classNames(p.blocked && 'opacity-55')} key={p.classId}>
              <button
                type="button"
                onClick={() => u(C ? null : p.classId)}
                aria-expanded={C}
                className="grid w-full grid-cols-[2rem_2rem_minmax(0,1fr)_auto_auto] items-center gap-3 px-3 py-2 text-left hover:bg-cloth-2"
              >
                <span className="tabular text-sm text-ink-faint">{p.blocked ? '' : v + 1}</span>
                <TierBadge tier={p.tier} size="sm" />
                <span className="min-w-0">
                  <span className="font-medium text-ink">{w.name}</span>
                  <span className="ml-2 text-sm text-ink-soft">{capitalize(w.tier)}</span>
                  {p.blocked && <span className="ml-2 text-sm text-madder">{p.blocked}</span>}
                  {p.votes.length > 0 && (
                    <Badge
                      tone="woad"
                      title={p.votes.map((B) => `${B.source}: ${B.text}`).join('; ')}
                    >
                      Guide pick
                    </Badge>
                  )}
                  {g.includes(w.id) && <Badge tone="madder">Pinned</Badge>}
                  {p.override && <Badge tone="weld">Your score</Badge>}
                </span>
                <span
                  className="text-sm text-ink-soft"
                  title="Exam difficulty from the skill ranks it asks for"
                >
                  {'Exam: '}
                  {A.label}
                </span>
                <span className="w-12 text-right tabular font-medium">
                  {p.score != null ? p.score.toFixed(2) : '\u2013'}
                  {p.partial && !p.override ? (
                    <span className="text-ink-faint" title={`Missing: ${p.missing.join(', ')}`}>
                      *
                    </span>
                  ) : null}
                </span>
              </button>
              {C && (
                <Comp_k2
                  r={p}
                  chName={e.name}
                  className={w.name}
                  onPin={() =>
                    l((B) => ({
                      ...B,
                      pinnedPaths: {
                        ...B.pinnedPaths,
                        [e.id]: g.includes(w.id) ? g.filter((L) => L !== w.id) : [...g, w.id],
                      },
                    }))
                  }
                  pinned={g.includes(w.id)}
                  onOverride={(B, L) =>
                    r((S) => {
                      let _ = {
                          ...S.overrides.fit,
                        },
                        E = `${e.id}:${w.id}`;
                      return (
                        B == null
                          ? delete _[E]
                          : (_[E] = {
                              points: B,
                              note: L,
                            }),
                        {
                          ...S,
                          overrides: {
                            ...S.overrides,
                            fit: _,
                          },
                        }
                      );
                    })
                  }
                />
              )}
            </li>
          );
        })}
      </ol>
      {b && <p className="mt-2 text-sm text-ink-faint">* partial data</p>}
    </Section>
  );
}
function Comp_k2({ r: e, chName: t, className: a, onPin: s, pinned: i, onOverride: r }) {
  let [n, l] = (0, useState)(e.override?.points?.toString() ?? ''),
    [c, u] = (0, useState)(e.override?.note ?? ''),
    d = {
      growth: 'Growth fit',
      consensus: 'Class consensus',
      skill: 'Skill fit',
      synergy: 'Synergy',
    },
    o = Object.entries(e.keyStats)
      .sort((m, f) => f[1] - m[1])
      .slice(0, 5);
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_260px] gap-6 border-t border-thread/70 bg-cloth-2/50 px-4 py-4 text-sm">
      <div>
        <table className="w-full">
          <tbody>
            {Object.keys(d).map((m) => (
              <tr className="align-top" key={m}>
                <td className="w-36 py-1 text-ink-soft">
                  {d[m]} <span className="text-ink-faint">×{e.parts[m].weight}</span>
                </td>
                <td className="w-12 py-1 tabular">
                  {e.parts[m].score != null ? e.parts[m].score.toFixed(2) : '\u2013'}
                </td>
                <td className="py-1 text-ink-soft">
                  {e.parts[m].score == null && m !== 'consensus'
                    ? 'No data, left out'
                    : e.parts[m].detail.join('; ')}
                </td>
              </tr>
            ))}
            {e.voteBonus > 0 && (
              <tr>
                <td className="py-1 text-ink-soft">Guide picks</td>
                <td className="py-1 tabular">+{e.voteBonus.toFixed(2)}</td>
                <td className="py-1 text-ink-soft">
                  {e.votes.map((m) => `${m.source} (\u201C${m.text}\u201D)`).join(', ')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <p className="mt-3 text-ink-soft">
          {a}
          {' leans on '}
          {o.map(([m, f]) => `${STAT_LABELS[m] ?? m} ${Math.round(f * 100)}%`).join(', ')}
          {'. '}
          {t}'s effective growths here:{' '}
          {GROWTH_STATS.map((m) => {
            let f = e.growths.find((g) => g.stat === m);
            return `${STAT_LABELS[m]} ${f.total ?? '\u2013'}`;
          }).join(', ')}
          .
        </p>
      </div>
      <div className="space-y-2">
        <Comp_ge onClick={s}>{i ? 'Unpin from my path' : 'Pin to my path'}</Comp_ge>
        <div className="flex items-center gap-2">
          <TextInput
            type="number"
            min={0}
            max={5}
            step={0.25}
            value={n}
            onChange={(m) => l(m.target.value)}
            placeholder="0–5"
            aria-label="Your score"
            className="w-20"
          />
          <Comp_ge tone="primary" disabled={n === '' || +n < 0 || +n > 5} onClick={() => r(+n, c)}>
            Set my score
          </Comp_ge>
        </div>
        <TextInput
          value={c}
          onChange={(m) => u(m.target.value)}
          placeholder="Why (optional)"
          aria-label="Override note"
          className="w-full"
        />
        {e.override && (
          <button type="button" className="text-ink-faint underline" onClick={() => r(null, '')}>
            Remove my score
          </button>
        )}
      </div>
    </div>
  );
}
function Comp_y2({ ch: e }) {
  let { data: t, profile: a } = useApp(),
    s = getSupportPartners(t, e.id),
    i = getGiftPreferences(t, e.id);
  if (!s.length && !i.liked.length && !i.unsure.length) return null;
  let r = (n) => t.characters.find((l) => l.id === n)?.name ?? n;
  return (
    <Section
      title="Supports and gifts"
      aside={
        <Comp_le to={`/supports?c=${e.id}`} className="underline">
          Planner
        </Comp_le>
      }
    >
      {s.length > 0 && (
        <p className="text-sm text-ink-soft">
          {s.length}
          {' partners:'}{' '}
          {s.slice(0, 12).map((n, l) => (
            <span key={n.pair.id}>
              {l > 0 && ', '}
              {r(n.partner)}
              <span className="text-ink-faint">
                {' '}
                {a.supports[n.pair.id] ? `${a.supports[n.pair.id]}/` : ''}
                {n.max ?? '?'}
              </span>
            </span>
          ))}
          {s.length > 12 && ` and ${s.length - 12} more`}
        </p>
      )}
      {i.liked.length + i.unsure.length > 0 && (
        <p className="mt-2 text-sm">
          <span className="text-moss">Gifts:</span>{' '}
          <span className="text-ink-soft">
            {[...i.liked.map((n) => n.name), ...i.unsure.map((n) => `${n.name}?`)].join(', ')}
          </span>
        </p>
      )}
      {i.disliked.length > 0 && (
        <p className="mt-1 text-sm">
          <span className="text-madder">Avoid:</span>{' '}
          <span className="text-ink-soft">{i.disliked.map((n) => n.name).join(', ')}</span>
        </p>
      )}
    </Section>
  );
}
