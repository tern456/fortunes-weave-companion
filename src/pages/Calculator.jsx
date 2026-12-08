import { useMemo, useState } from 'react';

import { SegmentedControl, Badge, Section, PageHeader as Comp_ve } from '../components/ui';
import { forecastCombat, ATTACK_SPEED_MODES } from '../lib/combat';
import { classNames } from '../lib/format';
import { STAT_LABELS } from '../lib/labels';
import { getRosterUnit } from '../lib/routeState';
import { useApp } from '../state/AppProvider';
var Bk = ['hp', 'str', 'mag', 'spd', 'dex', 'def', 'res', 'lck', 'bld'];
var I2 = ['infantry', 'cavalry', 'flying', 'armored', 'beast', 'monster'];
var Tk = () => ({
  characterId: '',
  statSource: null,
  classId: '',
  weaponId: 'iron-sword',
  stats: {
    hp: 30,
    str: 12,
    mag: 4,
    spd: 9,
    dex: 9,
    def: 8,
    res: 4,
    lck: 6,
    bld: 5,
  },
  terrain: 0,
  types: ['infantry'],
});
export function Mk() {
  let { data: e, profile: t } = useApp(),
    [a, s] = (0, useState)(Tk),
    [i, r] = (0, useState)(() => ({
      ...Tk(),
      weaponId: 'iron-axe',
      stats: {
        hp: 28,
        str: 11,
        mag: 0,
        spd: 6,
        dex: 6,
        def: 6,
        res: 2,
        lck: 3,
        bld: 6,
      },
    })),
    [n, l] = (0, useState)('add'),
    [c, u] = (0, useState)('1'),
    d = (0, useMemo)(() => {
      let y = e.weapons
          .filter((h) => h.might != null)
          .map((h) => ({
            id: h.id,
            label: `${h.name} (${h.type})`,
            item: h,
          })),
        b = e.spells
          .filter((h) => h.category === 'attack' && h.might != null)
          .map((h) => ({
            id: `spell:${h.id}`,
            label: `${h.name} (spell)`,
            item: h,
          }));
      return [...y, ...b];
    }, [e.weapons, e.spells]),
    o = (y) => d.find((b) => b.id === y)?.item ?? null,
    m = (y, b) => ({
      name: e.characters.find((h) => h.id === y.characterId)?.name ?? b,
      stats: y.stats,
      weapon: o(y.weaponId),
      unitTypes: y.types,
      terrainAvo: y.terrain,
    }),
    f = forecastCombat(m(a, 'Attacker'), m(i, 'Defender'), {
      asMode: n,
      distance: Number(c),
    }),
    g = e.rules.combat.formulas;
  return (
    <>
      <Comp_ve
        title="Damage calculator"
        sub="Pick a unit, a weapon and an enemy to see attack speed, doubling, hit, crit and damage. Doubling, effective damage and ×3 crits are confirmed for Fortune's Weave; damage, hit and crit math is borrowed from Three Houses until someone confirms it."
      />
      <div className="mb-6 flex flex-wrap items-center gap-4 text-sm">
        <SegmentedControl
          label="Distance"
          value={c}
          onChange={u}
          options={[
            {
              value: '1',
              label: 'Adjacent',
            },
            {
              value: '2',
              label: '2 tiles',
            },
          ]}
        />
        <label className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
          <span className="text-ink-soft">Attack speed</span>
          <select
            aria-label="Attack speed formula"
            value={n}
            onChange={(y) => l(y.target.value)}
            className="min-w-0 max-w-full rounded-md border border-thread bg-cloth px-2 py-1 text-ink"
          >
            {Object.keys(ATTACK_SPEED_MODES).map((y) => (
              <option value={y} key={y}>
                {ATTACK_SPEED_MODES[y]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <Lk
          title="Your unit"
          s={a}
          set={s}
          arms={d}
          route={t.route}
          rosterOf={(y) => getRosterUnit(t, t.route, y)}
        />
        <H2
          f={f}
          aName={m(a, 'Your unit').name}
          dName={m(i, 'Enemy').name}
          hpA={a.stats.hp}
          hpD={i.stats.hp}
        />
        <Lk
          title="Enemy"
          s={i}
          set={r}
          arms={d}
          route={t.route}
          rosterOf={(y) => getRosterUnit(t, t.route, y)}
        />
      </div>
      <Section title="How it's calculated" aside="Sources in each line">
        <ul className="space-y-2 text-sm">
          {g.map((y, b) => (
            <li className="rounded-md border border-thread bg-cloth px-3 py-2" key={b}>
              <span className="flex flex-wrap items-baseline gap-2">
                {y.confirmed ? (
                  <Badge tone="moss">Confirmed</Badge>
                ) : (
                  <Badge tone="warn">Assumed</Badge>
                )}
                <span className="font-mono text-[13px] text-ink">{y.formula}</span>
              </span>
              {y.note && <span className="mt-1 block text-ink-soft">{y.note}</span>}
              <a
                href={y.source}
                target="_blank"
                rel="noreferrer"
                className="mt-0.5 block truncate text-xs text-woad underline"
              >
                {y.source}
              </a>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
function Lk({ title: e, s: t, set: a, arms: s, rosterOf: i }) {
  let { data: r } = useApp(),
    n = (c) => {
      let u = r.characters.find((h) => h.id === c);
      if (!u)
        return a((h) => ({
          ...h,
          characterId: '',
        }));
      let d = i(c),
        o = Object.values(d.stats).some((h) => h != null),
        m = o ? d.stats : (u.baseStats ?? {}),
        f = o ? 'roster' : u.baseStats ? 'base' : 'none',
        g = {
          ...t.stats,
        };
      for (let h of Bk) {
        let p = m[h];
        p != null && (g[h] = p);
      }
      let y = d.classId ?? u.startingClass ?? '',
        b = r.classes.find((h) => h.id === y);
      a((h) => ({
        ...h,
        characterId: c,
        statSource: f,
        stats: g,
        classId: b?.id ?? '',
        types: b?.unitTypes.length ? b.unitTypes : h.types,
      }));
    },
    l = (c) => {
      let u = r.classes.find((d) => d.id === c);
      a((d) => ({
        ...d,
        classId: c,
        types: u?.unitTypes.length ? u.unitTypes : d.types,
      }));
    };
  return (
    <section className="rounded-lg border border-thread bg-cloth p-4">
      <h2 className="mb-3 font-display text-xl text-ink">{e}</h2>
      <div className="space-y-2 text-sm">
        <Comp_eu label="Unit">
          <select
            aria-label={`${e} unit`}
            value={t.characterId}
            onChange={(c) => n(c.target.value)}
            className="w-full rounded-md border border-thread bg-bg px-2 py-1 text-ink"
          >
            <option value="">Generic</option>
            {r.characters.map((c) => (
              <option value={c.id} key={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Comp_eu>
        <Comp_eu label="Class">
          <select
            aria-label={`${e} class`}
            value={t.classId}
            onChange={(c) => l(c.target.value)}
            className="w-full rounded-md border border-thread bg-bg px-2 py-1 text-ink"
          >
            <option value="">Not set</option>
            {r.classes.map((c) => (
              <option value={c.id} key={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Comp_eu>
        <Comp_eu label="Weapon">
          <select
            aria-label={`${e} weapon`}
            value={t.weaponId}
            onChange={(c) =>
              a((u) => ({
                ...u,
                weaponId: c.target.value,
              }))
            }
            className="w-full rounded-md border border-thread bg-bg px-2 py-1 text-ink"
          >
            <option value="">Unarmed</option>
            {s.map((c) => (
              <option value={c.id} key={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </Comp_eu>
        <Comp_eu label="Type">
          <span className="flex flex-wrap gap-1">
            {I2.map((c) => {
              let u = t.types.includes(c);
              return (
                <button
                  type="button"
                  aria-pressed={u}
                  onClick={() =>
                    a((d) => ({
                      ...d,
                      types: u ? d.types.filter((o) => o !== c) : [...d.types, c],
                    }))
                  }
                  className={classNames(
                    'rounded-md border px-2 py-0.5 text-xs',
                    u ? 'border-ink bg-ink text-cloth' : 'border-thread text-ink-soft',
                  )}
                  key={c}
                >
                  {c}
                </button>
              );
            })}
          </span>
        </Comp_eu>
        <div className="grid grid-cols-5 gap-x-2 gap-y-2 pt-1">
          {t.characterId && t.statSource && (
            <p
              className={classNames(
                'col-span-5 text-xs',
                t.statSource === 'none' ? 'text-weld' : 'text-ink-faint',
              )}
            >
              {t.statSource === 'roster'
                ? 'Stats from your roster.'
                : t.statSource === 'base'
                  ? 'Published base stats; add your real ones on the Roster.'
                  : 'No published stats for this unit yet: enter what your game shows.'}
            </p>
          )}
          {Bk.map((c) => (
            <label
              className="flex min-w-0 flex-col items-center gap-0.5 text-xs text-ink-soft"
              key={c}
            >
              {STAT_LABELS[c]}
              <input
                type="number"
                aria-label={`${e} ${STAT_LABELS[c]}`}
                value={t.stats[c]}
                onChange={(u) =>
                  a((d) => ({
                    ...d,
                    stats: {
                      ...d.stats,
                      [c]: Number(u.target.value) || 0,
                    },
                  }))
                }
                className="w-full min-w-0 rounded-md border border-thread bg-bg px-1 py-1 text-center text-sm tabular text-ink"
              />
            </label>
          ))}
          <label
            className="flex min-w-0 flex-col items-center gap-0.5 text-xs text-ink-soft"
            title="Terrain avoid: Thicket +20 or +30 depending on the source"
          >
            Terrain
            <input
              type="number"
              aria-label={`${e} terrain avoid`}
              value={t.terrain}
              onChange={(c) =>
                a((u) => ({
                  ...u,
                  terrain: Number(c.target.value) || 0,
                }))
              }
              className="w-full min-w-0 rounded-md border border-thread bg-bg px-1 py-1 text-center text-sm tabular text-ink"
            />
          </label>
        </div>
      </div>
    </section>
  );
}
function Comp_eu({ label: e, children: t }) {
  return (
    <label className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-2">
      <span className="text-ink-soft">{e}</span>
      {t}
    </label>
  );
}
function H2({ f: e, aName: t, dName: a, hpA: s, hpD: i }) {
  let r = (d, o, m, f) => (
      <tr className="border-b border-thread/60" title={f}>
        <td className="py-1.5 text-right font-display text-xl tabular text-ink">{o}</td>
        <td className="px-3 py-1.5 text-center text-sm text-ink-soft">{d}</td>
        <td className="py-1.5 text-left font-display text-xl tabular text-ink">{m}</td>
      </tr>
    ),
    n = (d) => (d.canAttack ? `${d.damage}${d.doubles ? ' \xD72' : ''}` : '\u2013'),
    l = (d) => (d > 1 ? `\xD7${d} Mt` : '\u2013'),
    c = Math.max(0, s - e.defender.maxDamage),
    u = Math.max(0, i - e.attacker.maxDamage);
  return (
    <section className="rounded-lg border border-madder/40 bg-cloth p-4">
      <div className="mb-2 flex justify-between gap-2 text-sm">
        <span className="font-medium text-ink">{t}</span>
        <span className="font-medium text-ink">{a}</span>
      </div>
      <table className="w-full">
        <tbody>
          {r('HP after', c, u, 'If every hit lands, no crits')}
          {r('Damage', n(e.attacker), n(e.defender))}
          {r(
            'Hit',
            e.attacker.canAttack ? e.attacker.hit : '\u2013',
            e.defender.canAttack ? e.defender.hit : '\u2013',
          )}
          {r(
            'Crit',
            e.attacker.canAttack ? e.attacker.crit : '\u2013',
            e.defender.canAttack ? e.defender.crit : '\u2013',
          )}
          {r('Atk speed', e.attacker.as, e.defender.as)}
          {r('Effective', l(e.attacker.effective), l(e.defender.effective))}
          {r(
            'Expected dmg',
            e.attacker.expected.toFixed(1),
            e.defender.expected.toFixed(1),
            'Average over hit and crit chances',
          )}
        </tbody>
      </table>
      <p className="mt-3 text-center text-sm">
        <span className="text-ink-soft">
          {'Chance to defeat '}
          {a}
          {' this exchange: '}
        </span>
        <span
          className={classNames(
            'font-display text-2xl tabular',
            e.killChance >= 90 ? 'text-moss' : e.killChance > 0 ? 'text-weld' : 'text-ink-faint',
          )}
        >
          {e.killChance}%
        </span>
      </p>
      <ul className="mt-2 space-y-1 text-xs text-ink-faint">
        {!e.defender.canAttack && (
          <li>
            {a}
            {" can't counter at this range."}
          </li>
        )}
        {e.attacker.doubles && (
          <li>
            {t}
            {' attacks twice (4+ attack speed lead).'}
          </li>
        )}
        {e.defender.doubles && (
          <li>
            {a}
            {' attacks twice (4+ attack speed lead).'}
          </li>
        )}
        {(e.attacker.magic || e.defender.magic) && (
          <li>Magic hits Res, uses (Dex+Lck)/2 for hit and (Spd+Lck)/2 for avoid.</li>
        )}
        {e.notes.map((d) => (
          <li key={d}>{d}</li>
        ))}
        <li>Kill chance ignores crits; a crit does ×3.</li>
      </ul>
    </section>
  );
}
