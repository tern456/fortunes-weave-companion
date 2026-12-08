import { useMemo } from 'react';

import { Badge, Section } from './ui';
import { isMountedClass } from '../lib/classFit';
import { classNames } from '../lib/format';
import { toggleInList } from '../lib/routeState';
import { useApp } from '../state/AppProvider';
var U2 = {
  bow: 'bows',
  sword: 'swords',
  spear: 'spears',
  lance: 'spears',
  axe: 'axes',
  gauntlet: 'gauntlets',
};
function Tf(e, t) {
  if (!e) return [];
  let a = e.toLowerCase(),
    s = [],
    i = /when equipped with an? (bow|sword|spear|lance|axe|gauntlet)/.exec(a);
  i &&
    s.push({
      kind: 'weapon',
      skill: U2[i[1]],
    });
  let r = /^\((infantry|cavalry|flying|armored)\)/.exec(a);
  r
    ? s.push({
        kind: 'unitType',
        type: r[1],
      })
    : /\b(while riding|on horseback|while mounted)\b/.test(a)
      ? s.push({
          kind: 'mounted',
        })
      : /\b(on foot|while dismounted)\b/.test(a) &&
        s.push({
          kind: 'infantry',
        });
  let n = /if unit is an? ([a-z ]+?)(,|\.|$)/.exec(a);
  n &&
    t &&
    s.push({
      kind: 'class',
      classId: t.id,
      text: n[1],
    });
  let l = /when using (dance|charge|sing|song)\b/.exec(a);
  return (
    l &&
      s.push({
        kind: 'command',
        command: l[1],
      }),
    s
  );
}
function Dk(e, t, a) {
  let s = [];
  e.personalAbility &&
    s.push({
      id: `personal:${e.id}`,
      name: e.personalAbility.name,
      effect: e.personalAbility.effect,
      from: 'personal',
      fromLabel: 'Personal',
      slotted: false,
      conditions: [],
    });
  for (let d of t.mastered) {
    let o = a.classes.find((m) => m.id === d);
    o?.mastery &&
      s.push({
        id: `mastery:${o.id}`,
        name: o.mastery.name ?? `${o.name} mastery`,
        effect: o.mastery.effect,
        from: 'mastery',
        fromLabel: `Mastered ${o.name}`,
        slotted: true,
        conditions: Tf(o.mastery.effect, o),
      });
  }
  let i = a.meta.ranks,
    r = e.passives,
    n = new Set(r ?? []),
    l = r
      ? r.map((d) => a.abilities.find((o) => o.id === d)).filter((d) => !!d)
      : a.abilities.filter((d) => d.skill && d.rank),
    c = new Set(['infantry', 'riding', 'flying', 'heavyArmor', 'authority']),
    u = a.abilities.filter(
      (d) => c.has(d.group) && !n.has(d.id) && !!t.ranks[d.group] && !l.includes(d),
    );
  for (let d of [...l, ...u]) {
    if (d.skill && d.rank) {
      let m = t.ranks[d.skill];
      if (!m || i.indexOf(m) < i.indexOf(d.rank)) continue;
    }
    let o = !n.has(d.id) && !!r;
    s.push({
      id: `rank:${d.id}`,
      name: d.name,
      effect: d.effect,
      from: 'rank',
      fromLabel: o
        ? `${d.group} passive, not confirmed for this unit`
        : d.skill && d.rank
          ? `${d.skill} ${d.rank}`
          : `${d.group === 'general' ? 'Skill' : d.group} passive (rank not published)`,
      slotted: true,
      conditions: Tf(d.effect),
    });
  }
  for (let d of e.levelAbilities ?? [])
    (t.level != null && d.level != null && t.level < d.level) ||
      s.push({
        id: `level:${e.id}:${d.name}`,
        name: d.name,
        effect: d.effect,
        from: 'level',
        fromLabel: d.level != null ? `Level ${d.level}` : 'Level',
        slotted: true,
        conditions: Tf(d.effect),
      });
  return s;
}
function Wk(e, t, a, s = 5) {
  let i = [],
    r = t.filter((u) => e.find((d) => d.id === u)?.slotted);
  r.length > s && i.push(`${r.length} abilities equipped; only ${s} fit.`);
  let n = a ? isMountedClass(a) : false,
    l = t.map((u) => {
      let d = e.find((o) => o.id === u);
      if (!d)
        return {
          id: u,
          active: false,
          why: 'No longer available',
        };
      for (let o of d.conditions) {
        if (o.kind === 'mounted' && a && !n)
          return {
            id: u,
            active: false,
            why: 'Mounted only: off while on foot',
          };
        if (o.kind === 'infantry' && n)
          return {
            id: u,
            active: false,
            why: 'Infantry only: off while riding',
          };
        if (
          o.kind === 'unitType' &&
          a &&
          !(o.type === 'infantry' ? !n : a.unitTypes.includes(o.type))
        )
          return {
            id: u,
            active: false,
            why: `${o.type.charAt(0).toUpperCase() + o.type.slice(1)} only: off as a ${a.name}`,
          };
        if (o.kind === 'weapon' && a && !(o.skill in a.weaponSkills))
          return {
            id: u,
            active: false,
            why: `Needs ${o.skill}; ${a.name} doesn't use them`,
          };
        if (o.kind === 'class' && a && a.id !== o.classId)
          return {
            id: u,
            active: false,
            why: `Only as a ${o.text}`,
          };
        if (
          o.kind === 'command' &&
          a &&
          !a.abilities.some((m) => m.name.toLowerCase().includes(o.command))
        )
          return {
            id: u,
            active: false,
            why: `Needs the ${o.command} command`,
          };
      }
      return {
        id: u,
        active: true,
        why: null,
      };
    }),
    c = l.filter((u) => !u.active).length;
  return (
    c &&
      i.push(
        `${c} equipped ${c === 1 ? 'ability does' : 'abilities do'} nothing in ${a?.name ?? 'this class'}.`,
      ),
    {
      checks: l,
      warnings: i,
    }
  );
}
export function Gk({ id: e, unit: t, set: a }) {
  let { data: s } = useApp(),
    i = s.characters.find((g) => g.id === e),
    r = s.rules.loadout.abilitySlots ?? 5,
    n = t.classId ? (s.classes.find((g) => g.id === t.classId) ?? null) : null,
    l = (0, useMemo)(() => Dk(i, t, s), [i, t, s]),
    c = t.equipped.filter((g) => l.some((y) => y.id === g)),
    { checks: u, warnings: d } = Wk(l, c, n, r),
    o = c.filter((g) => l.find((y) => y.id === g)?.slotted).length,
    m = l.filter((g) => !g.slotted),
    f = l.filter((g) => g.slotted);
  return (
    <Section title="Ability loadout" aside={`${o} of ${r} slots${n ? ` \xB7 as ${n.name}` : ''}`}>
      {m.map((g) => (
        <p className="mb-2 text-sm" key={g.id}>
          <span className="font-medium text-ink">{g.name}</span>{' '}
          <span className="text-ink-faint">personal, always on</span>
          {g.effect && <span className="block text-ink-soft">{g.effect}</span>}
        </p>
      ))}
      {f.length === 0 ? (
        <p className="text-sm text-ink-soft">
          Master a class, raise a skill rank or reach a level ability to have something to equip.
          Mastered abilities stay with the unit in every class.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {f.map((g) => {
            let y = c.includes(g.id),
              b = u.find((p) => p.id === g.id),
              h = !y && o >= r;
            return (
              <li key={g.id}>
                <label
                  className={classNames(
                    'flex items-start gap-2 rounded-md border px-3 py-2 text-sm',
                    y
                      ? b?.active === false
                        ? 'border-weld/50 bg-weld/10'
                        : 'border-moss/40 bg-moss/10'
                      : 'border-thread bg-cloth',
                    h && 'opacity-60',
                  )}
                >
                  <input
                    type="checkbox"
                    checked={y}
                    disabled={h}
                    onChange={(p) =>
                      a((v) => ({
                        ...v,
                        equipped: toggleInList(v.equipped, g.id, p.target.checked),
                      }))
                    }
                    className="mt-1 accent-madder"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="font-medium text-ink">{g.name}</span>{' '}
                    <span className="text-ink-faint">{g.fromLabel}</span>
                    {g.conditions.map((p, v) => (
                      <span className="ml-1.5" key={v}>
                        <Badge tone="woad" title="Read from the ability's wording">
                          {p.kind === 'weapon'
                            ? `${p.skill} only`
                            : p.kind === 'mounted'
                              ? 'Mounted'
                              : p.kind === 'infantry'
                                ? 'Infantry'
                                : p.kind === 'unitType'
                                  ? `${p.type.charAt(0).toUpperCase() + p.type.slice(1)} only`
                                  : p.kind === 'class'
                                    ? p.text
                                    : p.command}
                        </Badge>
                      </span>
                    ))}
                    {g.effect && <span className="block text-ink-soft">{g.effect}</span>}
                    {y && b && !b.active && <span className="block text-weld">{b.why}</span>}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
      {d.length > 0 && (
        <ul className="mt-2 space-y-0.5 text-sm text-weld">
          {d.map((g) => (
            <li key={g}>{g}</li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-xs text-ink-faint">
        {'Up to '}
        {r}
        {
          " equipped; class abilities are free. Passives tagged Infantry, Cavalry, Flying or Armored only work in a class of that type; the tags are the game's own (via Game8)."
        }
      </p>
    </Section>
  );
}
