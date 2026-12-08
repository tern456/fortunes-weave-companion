import { useMemo, useState } from 'react';

import {
  RecordLink,
  TextInput,
  SegmentedControl,
  Badge,
  SelectField,
  Section,
  Button as Comp_ge,
  PageHeader as Comp_ve,
  Portrait as Comp_ze,
} from '../components/ui';
import {
  isMountedClass,
  isClassAvailableOnRoute,
  scoreClassFit,
  getClassRestriction,
} from '../lib/classFit';
import { classNames } from '../lib/format';
import { ROUTE_NAMES, SKILL_LABELS } from '../lib/labels';
import { learnsAnyWhiteMagic } from '../lib/learnsets';
import { getRouteState, toggleInList } from '../lib/routeState';
import { ROUTE_IDS } from '../lib/userState';
import { useApp } from '../state/AppProvider';
var Nf = [
  {
    id: 'anything',
    name: 'Anything goes',
    rules: [],
    builtIn: true,
  },
  {
    id: 'male',
    name: 'Male only',
    rules: [
      {
        kind: 'gender',
        value: 'male',
      },
    ],
    builtIn: true,
  },
  {
    id: 'female',
    name: 'Female only',
    rules: [
      {
        kind: 'gender',
        value: 'female',
      },
    ],
    builtIn: true,
  },
  {
    id: 'infantry',
    name: 'Infantry only',
    rules: [
      {
        kind: 'infantryOnly',
      },
    ],
    builtIn: true,
  },
  {
    id: 'mounted',
    name: 'Mounted only',
    rules: [
      {
        kind: 'mountedOnly',
      },
    ],
    builtIn: true,
  },
  {
    id: 'fliers',
    name: 'Fliers only',
    rules: [
      {
        kind: 'fliersOnly',
      },
    ],
    builtIn: true,
  },
  {
    id: 'armored',
    name: 'Armored only',
    rules: [
      {
        kind: 'armoredOnly',
      },
    ],
    builtIn: true,
  },
  {
    id: 'axes',
    name: 'One weapon: Axes',
    rules: [
      {
        kind: 'weapon',
        value: 'axes',
      },
    ],
    builtIn: true,
  },
  {
    id: 'nomagic',
    name: 'No magic',
    rules: [
      {
        kind: 'noMagic',
      },
    ],
    builtIn: true,
  },
  {
    id: 'magic',
    name: 'Magic only',
    rules: [
      {
        kind: 'magicOnly',
      },
    ],
    builtIn: true,
  },
  {
    id: 'nohealers',
    name: 'No healers',
    rules: [
      {
        kind: 'noHealers',
      },
    ],
    builtIn: true,
  },
  {
    id: 'nospecialty',
    name: 'Tier cap: no Advanced',
    rules: [
      {
        kind: 'tierCap',
        value: 'specialty',
      },
    ],
    builtIn: true,
  },
  {
    id: 'underdogs',
    name: 'Underdogs',
    rules: [
      {
        kind: 'underdogs',
      },
    ],
    builtIn: true,
  },
  {
    id: 'benched',
    name: 'Flame Lord benched',
    rules: [
      {
        kind: 'lordBenched',
      },
    ],
    builtIn: true,
  },
  {
    id: 'randomlord',
    name: 'Random lord',
    rules: [
      {
        kind: 'randomLord',
      },
    ],
    builtIn: true,
  },
  {
    id: 'ironman',
    name: 'Ironman',
    rules: [
      {
        kind: 'ironman',
      },
    ],
    builtIn: true,
  },
];
var Vk = {
  gender: 'Gender',
  infantryOnly: 'Infantry only',
  mountedOnly: 'Mounted only',
  fliersOnly: 'Fliers only',
  armoredOnly: 'Armored only',
  weapon: 'One weapon type',
  noMagic: 'No magic',
  magicOnly: 'Magic only',
  noHealers: 'No healers',
  tierCap: 'Tier cap',
  underdogs: 'Underdogs',
  lordBenched: 'Flame Lord benched',
  randomLord: 'Random lord',
  ironman: 'Ironman',
};
function sS(e) {
  let t = 2166136261;
  for (let a = 0; a < e.length; a++) t = Math.imul(t ^ e.charCodeAt(a), 16777619);
  return t >>> 0;
}
function iS(e) {
  let t = sS(e);
  return () => {
    t = (t + 1831565813) | 0;
    let a = Math.imul(t ^ (t >>> 15), 1 | t);
    return (
      (a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a),
      ((a ^ (a >>> 14)) >>> 0) / 4294967296
    );
  };
}
var au = () => Math.random().toString(36).slice(2, 8);
function Ik(e, t, a) {
  let s = t.reduce((r, n) => r + n, 0);
  if (s <= 0) return Math.floor(a() * e.length);
  let i = a() * s;
  for (let r = 0; r < e.length; r++) if (((i -= t[r]), i <= 0)) return r;
  return e.length - 1;
}
var tu = ['base', 'beginner', 'specialty', 'advanced', 'master', 'divine'];
var Hk = (e) => 'blackMagic' in e.weaponSkills || 'whiteMagic' in e.weaponSkills;
var rS = (e) => e.unitTypes.includes('armored') || 'heavyArmor' in e.otherSkills;
var nS = (e) => e.unitTypes.includes('flying');
function lS(e, t, a) {
  for (let s of t) {
    if (s.kind === 'gender' && e.gender && e.gender !== s.value) return `not ${s.value}`;
    if (s.kind === 'mountedOnly' && e.canRide === false) return "can't ride";
    if (s.kind === 'noHealers' && a.healers.has(e.id)) return 'learns healing';
    if (s.kind === 'underdogs' && !a.underdog(e.id)) return 'not an underdog';
  }
  return null;
}
function oS(e, t) {
  for (let a of t)
    if (
      (a.kind === 'infantryOnly' && isMountedClass(e)) ||
      (a.kind === 'mountedOnly' && !isMountedClass(e)) ||
      (a.kind === 'fliersOnly' && !nS(e)) ||
      (a.kind === 'armoredOnly' && !rS(e)) ||
      (a.kind === 'weapon' && !(a.value in e.weaponSkills)) ||
      (a.kind === 'noMagic' && Hk(e)) ||
      (a.kind === 'magicOnly' && !Hk(e)) ||
      (a.kind === 'tierCap' && tu.indexOf(e.tier) > tu.indexOf(a.value))
    )
      return false;
  return true;
}
var cS = (e) =>
  e.some((t) => ['fliersOnly', 'armoredOnly', 'weapon', 'magicOnly'].includes(t.kind));
function uS(e, t, a, s, i) {
  let r = e.characters.filter((l) => l.isFlameLord);
  if (t === 'part2') {
    let l = r.find((u) => u.id === a) ?? null,
      c = e.characters.filter((u) =>
        u.isGuest || u.isFlameLord
          ? false
          : !!(
              (a && u.recruitment?.[a]) ||
              (i && (a === 'dietrich' || a === 'leda') && u.laterRecruitment?.part === 2)
            ),
      );
    return {
      lord: l,
      units: c,
    };
  }
  return {
    lord: null,
    units: e.characters.filter((l) =>
      l.isGuest
        ? false
        : l.isFlameLord
          ? s.includes(l.id)
          : !!(
              s.some((c) => l.recruitment?.[c]) ||
              l.laterRecruitment?.part === 3 ||
              l.isProtagonist ||
              (l.laterRecruitment?.part === 2 &&
                i &&
                s.some((c) => c === 'dietrich' || c === 'leda'))
            ),
    ),
  };
}
function dS(e, t, a, s) {
  let i = a.target === 'part2' ? 'advanced' : 'divine';
  return t.filter(
    (r) =>
      !(
        r.enemyOnly ||
        r.tier === 'base' ||
        tu.indexOf(r.tier) > tu.indexOf(i) ||
        getClassRestriction(e, r) ||
        (a.target === 'part2' && s && !isClassAvailableOnRoute(r, s)) ||
        (a.target === 'part3' &&
          r.unlock.routes.length &&
          !r.unlock.routes.some((n) => a.finishedRoutes.includes(n))) ||
        (a.unlockedOnly &&
          ['advanced', 'master', 'divine'].includes(r.tier) &&
          !a.unlockedClasses.includes(r.id))
      ),
  );
}
function mS(e, t) {
  let a = e.rules.map((n) => n.kind + ('value' in n ? `:${n.value}` : '')).join(','),
    s = e.target === 'part3' || e.rules.some((n) => n.kind === 'randomLord'),
    i = [e.target === 'part2' ? (t ?? '?') : 'p3', ...(s ? [...e.finishedRoutes].sort() : [])].join(
      '+',
    ),
    r = (e.unlockedOnly ? 'u' : 'a') + (e.part2RecruitsMet ? 'p' : '');
  return [i, e.teamSize, Math.round(e.chaos * 10), r, a || '-', e.seed].join('.');
}
function $k(e) {
  let t = e.trim().split('.');
  if (t.length < 6) return null;
  let [a, s, i, r, n, ...l] = t,
    c =
      n === '-'
        ? []
        : n.split(',').map((f) => {
            let [g, y] = f.split(':');
            return y
              ? {
                  kind: g,
                  value: y,
                }
              : {
                  kind: g,
                };
          }),
    [u, ...d] = a.split('+'),
    o = u === 'p3',
    m = {
      target: o ? 'part3' : 'part2',
      route: o ? null : u,
      teamSize: Number(s),
      chaos: Number(i) / 10,
      unlockedOnly: r.includes('u'),
      part2RecruitsMet: r.includes('p'),
      rules: c,
      seed: l.join('.'),
    };
  return (
    d.length && (m.finishedRoutes = d),
    !Number.isFinite(m.teamSize) || !Number.isFinite(m.chaos) || !m.seed ? null : m
  );
}
function Kk(e, t) {
  let a = iS(e.seed),
    s = [],
    { data: i } = t,
    r = e.route;
  if (
    (e.target === 'part2' &&
      e.rules.some((S) => S.kind === 'randomLord') &&
      (e.finishedRoutes.length
        ? (r = e.finishedRoutes[Math.floor(a() * e.finishedRoutes.length)])
        : s.push('Random lord needs at least one finished route.')),
    e.target === 'part2' && !r)
  )
    return {
      route: r,
      cards: [],
      warnings: ['Pick a finished route first.'],
      poolSize: 0,
      code: '',
    };
  let n = new Set(i.spells.filter((S) => S.category === 'heal').map((S) => S.id)),
    l = new Set(i.characters.filter((S) => learnsAnyWhiteMagic(S, n)).map((S) => S.id)),
    c = (() => {
      let S = [...t.characterConsensus.values()]
        .map((_) => _.final)
        .filter((_) => _ != null)
        .sort((_, E) => _ - E);
      return S.length ? S[Math.floor(S.length / 3)] : 3;
    })(),
    u = (S) => {
      let _ = t.characterConsensus.get(S)?.final;
      return _ == null || _ <= c;
    },
    { lord: d, units: o } = uS(i, e.target, r, e.finishedRoutes, e.part2RecruitsMet),
    m = e.rules.some((S) => S.kind === 'lordBenched'),
    f = (S) => Math.pow(Math.max(0.1, S ?? 2.5), 4 * (1 - e.chaos)),
    g = (S) => {
      let _ = dS(S, i.classes, e, r).filter((M) => oS(M, e.rules));
      if (!_.length) return null;
      let E = _.map((M) => scoreClassFit(S, M, t.fitContext).score ?? 2.5);
      return {
        ch: S,
        classes: _,
        fits: E,
        best: Math.max(...E),
      };
    },
    y = [],
    b = [];
  for (let S of o) {
    if (d && S.id === d.id) continue;
    if (
      lS(S, e.rules, {
        healers: l,
        underdog: u,
      })
    ) {
      b.push(S.name);
      continue;
    }
    let E = g(S);
    E && y.push(E);
  }
  let h = [],
    p = new Set(),
    v = new Map(),
    w = (S, _, E, M, O) => {
      let j = scoreClassFit(_.ch, E, t.fitContext);
      (p.add(_.ch.id), v.set(E.id, (v.get(E.id) ?? 0) + 1));
      let ae = j.parts.growth.detail[0] ?? j.parts.consensus.detail[0] ?? '';
      h.push({
        slot: S,
        characterId: _.ch.id,
        classId: E.id,
        fit: j.score,
        reason: j.votes.length
          ? `Guides recommend it (${j.votes.map((Y) => Y.source).join(', ')}). ${ae}`
          : ae,
        examPath: hS(E),
        locked: M,
        isLord: O,
      });
    },
    A = (S) => {
      let _ = (j) => j.restrictions.singleHolder && (v.get(j.id) ?? 0) > 0,
        E = (j) => !cS(e.rules) && (v.get(j.id) ?? 0) >= 2,
        M = S.classes.map((j, ae) => (_(j) || E(j) ? -1 : ae)).filter((j) => j >= 0);
      if (!M.length) return null;
      let O =
        M[
          Ik(
            M,
            M.map((j) => f(S.fits[j])),
            a,
          )
        ];
      return S.classes[O];
    };
  for (let [S, _] of Object.entries(e.locked)) {
    let E = i.characters.find((O) => O.id === _.characterId),
      M = i.classes.find((O) => O.id === _.classId);
    !E ||
      !M ||
      w(
        Number(S),
        {
          ch: E,
          classes: [M],
          fits: [0],
          best: 0,
        },
        M,
        true,
        !!d && E.id === d.id,
      );
  }
  let C = 0,
    B = () => {
      for (; e.locked[C] || h.some((S) => S.slot === C);) C++;
      return C;
    };
  if (d && !m && !p.has(d.id)) {
    let S = g(d),
      _ = S ? A(S) : null;
    S && _ ? w(B(), S, _, false, true) : s.push(`${d.name} has no class that fits these rules.`);
  }
  d && m && s.push(`${d.name} is benched: deploy them only where the story forces it.`);
  let L = !e.rules.some((S) => S.kind === 'noHealers' || S.kind === 'noMagic');
  for (; h.length < e.teamSize;) {
    let S = y.filter((Y) => !p.has(Y.ch.id));
    if (!S.length) break;
    let _ = h.some((Y) => l.has(Y.characterId)),
      E = e.teamSize - h.length,
      M = L && !_ && E === 1 && S.some((Y) => l.has(Y.ch.id)) ? S.filter((Y) => l.has(Y.ch.id)) : S,
      O = Ik(
        M,
        M.map((Y) => f(Y.best)),
        a,
      ),
      j = M[O],
      ae = A(j);
    if (!ae) {
      p.add(j.ch.id);
      continue;
    }
    w(B(), j, ae, false, false);
  }
  return (
    h.length < e.teamSize &&
      s.push(
        `Only ${h.length} of ${e.teamSize} slots could be filled with these rules${b.length ? ` (${b.length} units excluded)` : ''}. Guests fill the gap in game.`,
      ),
    L &&
      !h.some((S) => l.has(S.characterId)) &&
      s.push('No one on this team learns healing spells.'),
    e.rules.some((S) => S.kind === 'ironman') &&
      s.push('Ironman: play Classic and log every death in the Fallen units log.'),
    h.sort((S, _) => Number(_.isLord) - Number(S.isLord) || S.slot - _.slot),
    {
      route: r,
      cards: h,
      warnings: s,
      poolSize: y.length + (d && !m ? 1 : 0),
      code: mS(e, r),
    }
  );
}
var fS = (e) => e.charAt(0).toUpperCase() + e.slice(1);
var Uk = {
  swords: 'Swords',
  spears: 'Spears',
  axes: 'Axes',
  bows: 'Bows',
  gauntlets: 'Gauntlets',
  blackMagic: 'Black Magic',
  whiteMagic: 'White Magic',
  riding: 'Riding',
  flying: 'Flying',
  heavyArmor: 'Heavy Armor',
  infantry: 'Infantry',
};
function hS(e) {
  if (e.tier === 'divine') return `${e.unlockItem ?? 'Divine item'} from the Temple of the Diadem`;
  let t = e.exam;
  return t
    ? [
        [
          ...Object.entries(t.skillReqs.allOf).map(([i, r]) => `${Uk[i] ?? i} ${r}`),
          ...(Object.keys(t.skillReqs.anyOf).length
            ? [
                `one of ${Object.entries(t.skillReqs.anyOf)
                  .map(([i, r]) => `${Uk[i] ?? i} ${r}`)
                  .join('/')}`,
              ]
            : []),
        ].join(', ') || null,
        t.renown != null ? `Renown ${t.renown}` : null,
        t.license ? `${fS(t.license)} License` : null,
      ]
        .filter(Boolean)
        .join(', ')
    : 'No exam';
}
var pS = [
  'infantryOnly',
  'mountedOnly',
  'fliersOnly',
  'armoredOnly',
  'noMagic',
  'magicOnly',
  'noHealers',
  'underdogs',
  'lordBenched',
  'randomLord',
  'ironman',
];
var gS = ['swords', 'spears', 'axes', 'bows', 'gauntlets', 'blackMagic', 'whiteMagic'];
var jf = {
  underdogs: 'Only units in the bottom third of the character consensus',
  lordBenched: 'The Flame Lord sits out where the story allows',
  randomLord: 'Part II route picked from your finished routes',
  ironman: 'Classic mode, every death logged',
};
var Zk = (e) => (e === 'theodora' ? 14 : 13);
function Yk(e) {
  let t = e.finishedRoutes.length ? e.finishedRoutes : [e.route];
  return {
    target: 'part2',
    route: e.route,
    finishedRoutes: t,
    teamSize: Zk(e.route),
    rules: [],
    chaos: 0.3,
    unlockedOnly: false,
    unlockedClasses: [],
    part2RecruitsMet: false,
    locked: {},
    seed: au(),
  };
}
var Qk = (e) => e.kind + ('value' in e ? `:${e.value}` : '');
var vS = (e, t) => e.map(Qk).sort().join() === t.map(Qk).sort().join();
export function Jk() {
  let {
      data: e,
      profile: t,
      user: a,
      update: s,
      updateProfile: i,
      classConsensus: r,
      characterConsensus: n,
    } = useApp(),
    l = t.lastDraw,
    [c, u] = (0, useState)(() =>
      l?.options
        ? {
            ...Yk(t),
            ...l.options,
          }
        : Yk(t),
    ),
    [d, o] = (0, useState)(''),
    [m, f] = (0, useState)(null),
    [g, y] = (0, useState)(''),
    b = l?.result ?? null,
    h = (0, useMemo)(
      () => ({
        data: e,
        classConsensus: r,
        characterConsensus: n,
        fitContext: {
          classConsensus: r,
          votes: e.tierSources,
        },
      }),
      [e, r, n],
    ),
    p = [...Nf, ...a.drawPresets],
    v = p.find((T) => vS(T.rules, c.rules)),
    w = (T) =>
      u((U) => ({
        ...U,
        ...T,
      })),
    A = (T) => {
      let U = T.target === 'part2' ? [T.route ?? t.route] : T.finishedRoutes;
      return [...new Set(U.flatMap((ce) => getRouteState(t, ce).unlockedClasses))];
    },
    C = (T, U) => {
      let ce = {
          ...T,
          unlockedClasses: A(T),
        },
        Ct = Kk(ce, h);
      return (
        U &&
          (Ct = {
            ...Ct,
            cards: Ct.cards.map((tt) => ({
              ...tt,
              locked: tt.slot in U.locked,
            })),
          }),
        i((tt) => ({
          ...tt,
          lastDraw: {
            options: U ?? T,
            result: Ct,
          },
        })),
        Ct
      );
    },
    B = () => {
      let T = {
        ...c,
        seed: au(),
      };
      (u(T), C(T));
    },
    L = (T) => {
      let U = {
        ...c.locked,
      };
      U[T.slot]
        ? delete U[T.slot]
        : (U[T.slot] = {
            characterId: T.characterId,
            classId: T.classId,
          });
      let ce = {
        ...c,
        locked: U,
      };
      (u(ce),
        b &&
          i((Ct) => ({
            ...Ct,
            lastDraw: {
              options: ce,
              result: {
                ...b,
                cards: b.cards.map((tt) =>
                  tt.slot === T.slot
                    ? {
                        ...tt,
                        locked: !!U[T.slot],
                      }
                    : tt,
                ),
              },
            },
          })));
    },
    S = (T) => {
      if (!b) return;
      let U = {};
      for (let ce of b.cards)
        ce.slot !== T.slot &&
          (U[ce.slot] = {
            characterId: ce.characterId,
            classId: ce.classId,
          });
      C(
        {
          ...c,
          locked: U,
          seed: au(),
        },
        c,
      );
    },
    _ = () => {
      let T = $k(d);
      if (!T || !T.seed || (T.target === 'part2' && !ROUTE_IDS.includes(T.route ?? ''))) {
        f("That doesn't look like a draw code.");
        return;
      }
      f(null);
      let U = T.finishedRoutes ?? c.finishedRoutes,
        ce = {
          ...c,
          ...T,
          locked: {},
          finishedRoutes:
            T.target === 'part2' && T.route && !U.includes(T.route) ? [...U, T.route] : U,
        };
      (u(ce), C(ce));
    },
    E = () => {
      let T = g.trim();
      !T ||
        !c.rules.length ||
        (s((U) => ({
          ...U,
          drawPresets: [
            ...U.drawPresets.filter((ce) => ce.name !== T),
            {
              id: `user-${Date.now().toString(36)}`,
              name: T,
              rules: c.rules,
            },
          ],
        })),
        y(''));
    },
    M = (T) =>
      s((U) => ({
        ...U,
        drawPresets: U.drawPresets.filter((ce) => ce.id !== T),
      })),
    O = (T) => c.rules.some((U) => U.kind === T),
    j = (T, U) =>
      w({
        rules: U
          ? [
              ...c.rules.filter((ce) => ce.kind !== T),
              {
                kind: T,
              },
            ]
          : c.rules.filter((ce) => ce.kind !== T),
      }),
    ae = (T) => c.rules.find((U) => U.kind === T)?.value ?? '',
    Y = (T, U) =>
      w({
        rules: [
          ...c.rules.filter((ce) => ce.kind !== T),
          ...(U
            ? [
                {
                  kind: T,
                  value: U,
                },
              ]
            : []),
        ],
      });
  return (
    <>
      <Comp_ve
        title="Fortune's Draw"
        sub="Let the app pick a team and classes for your next run. Draws lean toward good fits; turn up Chaos for pure randomness. Each draw has a code, so a friend can roll the same team."
      />
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="space-y-6 text-sm">
          <div className="space-y-2">
            <SegmentedControl
              label="Draw for"
              value={c.target}
              onChange={(T) =>
                w({
                  target: T,
                  locked: {},
                })
              }
              options={[
                {
                  value: 'part2',
                  label: 'Part II team',
                },
                {
                  value: 'part3',
                  label: 'Part III team',
                },
              ]}
            />
            {c.target === 'part2' ? (
              <SelectField
                label="Part II route"
                value={c.route ?? ''}
                onChange={(T) =>
                  w({
                    route: T,
                    teamSize: Zk(T),
                    locked: {},
                    finishedRoutes: c.finishedRoutes.includes(T)
                      ? c.finishedRoutes
                      : [...c.finishedRoutes, T],
                  })
                }
              >
                {ROUTE_IDS.map((T) => (
                  <option value={T} key={T}>
                    {ROUTE_NAMES[T]}'s Path
                  </option>
                ))}
              </SelectField>
            ) : null}
          </div>
          <fieldset>
            <legend className="mb-1 font-display text-ink">Finished Part I routes</legend>
            <p className="mb-1.5 text-ink-faint">
              {c.target === 'part3'
                ? "Part III pools every finished route's recruits."
                : 'Used by the Random lord rule.'}
            </p>
            <div className="flex flex-wrap gap-3">
              {ROUTE_IDS.map((T) => (
                <label className="flex items-center gap-1.5" key={T}>
                  <input
                    type="checkbox"
                    checked={c.finishedRoutes.includes(T)}
                    onChange={(U) =>
                      w({
                        finishedRoutes: toggleInList(c.finishedRoutes, T, U.target.checked),
                      })
                    }
                    className="accent-madder"
                  />
                  {ROUTE_NAMES[T]}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex items-center justify-between gap-3">
            <span>Team size</span>
            <input
              type="number"
              aria-label="Team size"
              min={1}
              max={20}
              value={c.teamSize}
              onChange={(T) =>
                w({
                  teamSize: Math.max(1, Math.min(20, Number(T.target.value) || 1)),
                })
              }
              className="w-16 rounded-md border border-thread bg-cloth px-2 py-1 text-right tabular"
            />
          </label>
          <div>
            <label className="flex items-center justify-between gap-3">
              <span>Chaos</span>
              <span className="tabular text-ink-soft">{Math.round(c.chaos * 100)}%</span>
            </label>
            <input
              type="range"
              aria-label="Chaos"
              min={0}
              max={1}
              step={0.1}
              value={c.chaos}
              onChange={(T) =>
                w({
                  chaos: Number(T.target.value),
                })
              }
              className="w-full accent-madder"
            />
            <p className="text-ink-faint">0% favours each unit's best classes; 100% ignores fit.</p>
          </div>
          <div className="space-y-1.5">
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={c.unlockedOnly}
                onChange={(T) =>
                  w({
                    unlockedOnly: T.target.checked,
                  })
                }
                className="mt-1 accent-madder"
              />
              <span>
                Only classes I've unlocked
                <span className="block text-ink-faint">
                  {'Advanced and higher classes need their quest ticked on the Quests page. '}
                  {A(c).length}
                  {' unlocked.'}
                </span>
              </span>
            </label>
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={c.part2RecruitsMet}
                onChange={(T) =>
                  w({
                    part2RecruitsMet: T.target.checked,
                  })
                }
                className="mt-1 accent-madder"
              />
              <span>
                Include Part II recruits
                <span className="block text-ink-faint">
                  Units who join in Part II when you've met their conditions.
                </span>
              </span>
            </label>
          </div>
          <div className="space-y-2 border-t border-thread pt-4">
            <SelectField
              label="Theme"
              value={v?.id ?? ''}
              onChange={(T) => {
                let U = p.find((ce) => ce.id === T);
                U &&
                  w({
                    rules: U.rules,
                  });
              }}
            >
              {!v && <option value="">Custom rules</option>}
              <optgroup label="Built in">
                {Nf.map((T) => (
                  <option value={T.id} key={T.id}>
                    {T.name}
                  </option>
                ))}
              </optgroup>
              {a.drawPresets.length > 0 && (
                <optgroup label="Yours">
                  {a.drawPresets.map((T) => (
                    <option value={T.id} key={T.id}>
                      {T.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </SelectField>
            <details className="rounded-md border border-thread bg-cloth px-3 py-2">
              <summary className="cursor-pointer font-display text-ink">
                Rules ({c.rules.length})
              </summary>
              <div className="mt-2 space-y-1.5">
                <Rf
                  label="Gender"
                  value={ae('gender')}
                  onChange={(T) => Y('gender', T)}
                  options={[
                    ['male', 'Male only'],
                    ['female', 'Female only'],
                  ]}
                />
                <Rf
                  label="One weapon type"
                  value={ae('weapon')}
                  onChange={(T) => Y('weapon', T)}
                  options={gS.map((T) => [T, SKILL_LABELS[T] ?? T])}
                />
                <Rf
                  label="Tier cap"
                  value={ae('tierCap')}
                  onChange={(T) => Y('tierCap', T)}
                  options={[
                    ['beginner', 'Beginner'],
                    ['specialty', 'Specialty'],
                    ['advanced', 'Advanced'],
                  ]}
                />
                {pS.map((T) => (
                  <label className="flex items-start gap-2" title={jf[T]} key={T}>
                    <input
                      type="checkbox"
                      checked={O(T)}
                      onChange={(U) => j(T, U.target.checked)}
                      className="mt-1 accent-madder"
                    />
                    <span>
                      {Vk[T]}
                      {jf[T] && <span className="block text-ink-faint">{jf[T]}</span>}
                    </span>
                  </label>
                ))}
              </div>
              <div className="mt-3 flex gap-2">
                <TextInput
                  aria-label="Preset name"
                  placeholder="Save these rules as…"
                  value={g}
                  onChange={(T) => y(T.target.value)}
                  className="min-w-0 flex-1"
                />
                <Comp_ge onClick={E} disabled={!g.trim() || !c.rules.length}>
                  Save
                </Comp_ge>
              </div>
              {a.drawPresets.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {a.drawPresets.map((T) => (
                    <li className="flex items-center justify-between gap-2" key={T.id}>
                      <span>{T.name}</span>
                      <button
                        type="button"
                        onClick={() => M(T.id)}
                        className="text-ink-faint underline hover:text-madder"
                      >
                        Delete
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </details>
          </div>
          <Comp_ge tone="primary" onClick={B} className="w-full py-2 text-base">
            {b ? 'Draw again' : 'Draw a team'}
          </Comp_ge>
          {Object.keys(c.locked).length > 0 && (
            <p className="text-ink-faint">
              {Object.keys(c.locked).length}
              {' locked slots stay put.'}
            </p>
          )}
          <div className="border-t border-thread pt-4">
            <label className="mb-1 block font-display text-ink" htmlFor="draw-code">
              Load a draw code
            </label>
            <div className="flex gap-2">
              <TextInput
                id="draw-code"
                placeholder="leda.13.3.a.-.k2f9qx"
                value={d}
                onChange={(T) => o(T.target.value)}
                className="min-w-0 flex-1 font-mono"
              />
              <Comp_ge onClick={_} disabled={!d.trim()}>
                Load
              </Comp_ge>
            </div>
            {m && <p className="mt-1 text-madder">{m}</p>}
          </div>
        </aside>
        <div className="min-w-0">
          {b ? (
            <Comp_bS result={b} onLock={L} onReroll={S} />
          ) : (
            <div className="rounded-lg border border-dashed border-thread px-6 py-16 text-center text-ink-soft">
              Pick a route and a theme, then draw a team.
            </div>
          )}
        </div>
      </div>
    </>
  );
}
function Rf({ label: e, value: t, onChange: a, options: s }) {
  return (
    <label className="flex items-center justify-between gap-2">
      <span>{e}</span>
      <select
        aria-label={e}
        value={t}
        onChange={(i) => a(i.target.value)}
        className="rounded-md border border-thread bg-bg px-2 py-1 text-ink"
      >
        <option value="">Any</option>
        {s.map(([i, r]) => (
          <option value={i} key={i}>
            {r}
          </option>
        ))}
      </select>
    </label>
  );
}
function Comp_bS({ result: e, onLock: t, onReroll: a }) {
  let { data: s } = useApp(),
    [i, r] = (0, useState)(false),
    n = async () => {
      try {
        (await navigator.clipboard.writeText(e.code), r(true), setTimeout(() => r(false), 1500));
      } catch {}
    };
  return (
    <>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-display text-3xl text-ink">
          {e.route ? `${ROUTE_NAMES[e.route]}'s army` : 'Part III army'}
        </h2>
        <span className="flex items-center gap-2 text-sm text-ink-soft">
          {e.cards.length}
          {' units from a pool of '}
          {e.poolSize}. Code
          <code className="rounded bg-cloth px-1.5 py-0.5 font-mono text-ink">{e.code}</code>
          <button type="button" onClick={n} className="text-woad underline">
            {i ? 'Copied' : 'Copy'}
          </button>
        </span>
      </div>
      {e.warnings.length > 0 && (
        <ul className="mb-5 space-y-1 rounded-md border border-weld/50 bg-weld/10 px-4 py-2.5 text-sm">
          {e.warnings.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      )}
      <ol className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {e.cards.map((l) => {
          let c = s.characters.find((d) => d.id === l.characterId),
            u = s.classes.find((d) => d.id === l.classId);
          return !c || !u ? null : (
            <li
              className={classNames(
                'flex flex-col rounded-lg border bg-cloth p-3',
                l.locked ? 'border-madder' : 'border-thread',
              )}
              key={l.slot}
            >
              <div className="flex items-start gap-3">
                <Comp_ze name={c.name} url={c.portrait?.url} size={48} />
                <div className="min-w-0 flex-1">
                  <RecordLink type="character" id={c.id} className="font-medium">
                    {c.name}
                  </RecordLink>
                  {l.isLord && (
                    <span className="ml-2">
                      <Badge tone="weld">Lord</Badge>
                    </span>
                  )}
                  <div>
                    <RecordLink type="class" id={u.id} className="font-display text-lg">
                      {u.name}
                    </RecordLink>
                    <span className="ml-2 text-sm text-ink-faint">{u.tier}</span>
                  </div>
                </div>
                {l.fit != null && (
                  <span
                    className="text-right text-sm tabular text-ink-soft"
                    title="Fit score out of 5"
                  >
                    Fit
                    <span className="block font-display text-xl text-ink">{l.fit.toFixed(1)}</span>
                  </span>
                )}
              </div>
              {l.reason && <p className="mt-2 text-sm text-ink-soft">{l.reason}</p>}
              <p className="mt-1 text-sm text-ink-faint">{l.examPath}</p>
              <div className="mt-auto flex gap-3 pt-2 text-sm">
                <button
                  type="button"
                  onClick={() => t(l)}
                  aria-pressed={l.locked}
                  className={classNames('underline', l.locked ? 'text-madder' : 'text-ink-soft')}
                >
                  {l.locked ? 'Locked' : 'Lock'}
                </button>
                {!l.locked && (
                  <button type="button" onClick={() => a(l)} className="text-ink-soft underline">
                    Reroll this slot
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <Section title="Next steps">
        <p className="text-sm text-ink-soft">
          Lock the picks you like and draw again to fill the rest. Each card's class page has the
          full exam path and growth fit; the roster's class planner tracks the skill ranks you still
          need.
        </p>
      </Section>
    </>
  );
}
