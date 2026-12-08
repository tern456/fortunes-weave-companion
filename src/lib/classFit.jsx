import { bc, xl } from './tiers';
export var za = ['hp', 'str', 'mag', 'spd', 'dex', 'def', 'res', 'lck', 'cha'];
export function cn(e, t, a) {
  return za.map((s) => {
    let i = e.growths?.[s] ?? null,
      r = t ? (t.growthModifiers?.[s] ?? null) : 0,
      n = a ? (a.growthBonuses?.[s] ?? null) : 0,
      l = (t != null && r == null) || (a != null && n == null),
      c = i == null ? null : i + (r ?? 0) + (n ?? 0);
    return {
      stat: s,
      character: i,
      cls: t ? r : null,
      mount: a ? n : null,
      total: c,
      partial: l,
    };
  });
}
export function Fw(e) {
  return e.some((t) => t.total == null) ? null : e.reduce((t, a) => t + (a.total ?? 0), 0);
}
var Ox = new Set(['cavalry', 'flying']);
export function Fs(e) {
  return e.unitTypes.some((t) => Ox.has(t));
}
export function oi(e, t) {
  return t.enemyOnly
    ? 'Enemy-only class'
    : t.restrictions.gender && e.gender && e.gender !== t.restrictions.gender
      ? `${t.name} is ${t.restrictions.gender === 'female' ? 'women' : 'men'} only`
      : e.canRide === false && Fs(t)
        ? `${e.name} can't ride (${e.personalAbility?.name ?? 'size'})`
        : t.restrictions.size && e.size && e.size !== t.restrictions.size
          ? `Size limit: ${t.restrictions.size}`
          : null;
}
export function Ga(e, t) {
  return e.unlock.routes.length === 0 || e.unlock.routes.includes(t);
}
export function Cs(e, t) {
  return e.isGuest ? false : e.routes.length === 0 ? true : e.routes.includes(t);
}
var Cw = new Set(['beginner', 'specialty', 'advanced', 'master', 'divine']);
var Aw = 3;
var Tc = {
  growth: 0.45,
  consensus: 0.25,
  skill: 0.2,
  synergy: 0.1,
};
export var of = {
  swords: {
    str: 1,
    spd: 0.75,
    dex: 0.5,
  },
  spears: {
    str: 1,
    spd: 0.5,
    dex: 0.5,
    def: 0.25,
  },
  axes: {
    str: 1,
    hp: 0.5,
    dex: 0.25,
  },
  bows: {
    dex: 1,
    str: 0.75,
    spd: 0.5,
  },
  gauntlets: {
    str: 1,
    spd: 0.75,
    hp: 0.25,
  },
  blackMagic: {
    mag: 1,
    spd: 0.5,
    dex: 0.25,
  },
  whiteMagic: {
    mag: 1,
    res: 0.75,
  },
  heavyArmor: {
    def: 1,
    hp: 0.5,
  },
  flying: {
    spd: 0.5,
    res: 0.5,
  },
  riding: {
    spd: 0.25,
  },
};
export function cf(e) {
  let t = {},
    a = (i, r) => (t[i] = (t[i] ?? 0) + r);
  if (e.keyStats) Object.entries(e.keyStats).forEach(([i, r]) => a(i, r));
  else {
    for (let [r, n] of Object.entries({
      ...e.weaponSkills,
      ...e.otherSkills,
    })) {
      let l = of[r];
      if (!l) continue;
      let c = Math.max(1, n ?? 1) ** 2;
      for (let [u, d] of Object.entries(l)) a(u, d * c);
    }
    let i = Object.values(t).reduce((r, n) => r + n, 0) || 1;
    for (let [r, n] of Object.entries(e.growthModifiers ?? {}))
      n != null && (n >= 10 ? a(r, i * 0.08) : n <= -5 && t[r] && (t[r] *= 0.5));
    (a('hp', i * 0.05), a('spd', i * 0.05));
  }
  let s = Object.values(t).reduce((i, r) => i + r, 0) || 1;
  return Object.fromEntries(Object.entries(t).map(([i, r]) => [i, r / s]));
}
export var uf = (e) => Math.max(0, Math.min(5, (e - 20) / 10));
var qx = [
  {
    re: /\bswords?\b/i,
    matches: (e) => 'swords' in e.weaponSkills,
    label: 'swords',
  },
  {
    re: /\b(spears?|lances?)\b/i,
    matches: (e) => 'spears' in e.weaponSkills,
    label: 'spears',
  },
  {
    re: /\baxes?\b/i,
    matches: (e) => 'axes' in e.weaponSkills,
    label: 'axes',
  },
  {
    re: /\bbows?\b/i,
    matches: (e) => 'bows' in e.weaponSkills,
    label: 'bows',
  },
  {
    re: /\b(gauntlets?|fists?|brawl)/i,
    matches: (e) => 'gauntlets' in e.weaponSkills,
    label: 'gauntlets',
  },
  {
    re: /\b(heal|healing|restores?)\b/i,
    matches: (e) => 'whiteMagic' in e.weaponSkills,
    label: 'healing',
  },
  {
    re: /\b(magic|spells?|tomes?)\b/i,
    matches: (e) => 'blackMagic' in e.weaponSkills || 'whiteMagic' in e.weaponSkills,
    label: 'magic',
  },
  {
    re: /\b(cavalry|mounted|riding|horse)\b/i,
    matches: (e) => e.unitTypes.includes('cavalry'),
    label: 'cavalry',
  },
  {
    re: /\b(fl(y|ying|ier)|pegasus|ornius)\b/i,
    matches: (e) => e.unitTypes.includes('flying'),
    label: 'flying',
  },
  {
    re: /\b(armou?r(ed)?)\b/i,
    matches: (e) => e.unitTypes.includes('armored') || 'heavyArmor' in e.otherSkills,
    label: 'armor',
  },
  {
    re: /\belephant/i,
    matches: (e) => /elephant/i.test(e.name),
    label: 'elephants',
  },
];
export function df(e, t) {
  let a = [];
  for (let s of t) {
    if (s.focus !== 'magic' || s.weight <= 0) continue;
    let i = s.entries.find((n) => n.ids.includes(e)),
      r = i ? bc(i.letter) : null;
    i &&
      r != null &&
      a.push({
        site: s.site,
        letter: i.letter,
        points: r,
        weight: s.weight,
      });
  }
  return a;
}
export function ci(e, t, a) {
  let s = cn(e, t, a.mount),
    i = cf(t),
    r = {},
    n = [];
  {
    let y = [],
      b = null;
    if (e.growths && t.growthModifiers) {
      let h = 0;
      for (let [v, w] of Object.entries(i)) {
        let A = s.find((C) => C.stat === v);
        A?.total != null && (h += w * A.total);
      }
      b = uf(h);
      let p = Object.entries(i)
        .sort((v, w) => w[1] - v[1])
        .slice(0, 3)
        .map(([v]) => `${v.toUpperCase()} ${s.find((w) => w.stat === v)?.total ?? '\u2013'}%`);
      y.push(`Weighted growth ${h.toFixed(0)}% on what ${t.name} needs (${p.join(', ')})`);
    } else n.push(e.growths ? 'class growth modifiers' : 'character growths');
    r.growth = {
      score: b,
      weight: Tc.growth,
      detail: y,
    };
  }
  {
    let y = a.classConsensus.get(t.id),
      b = y?.final ?? Aw,
      h =
        y?.final == null
          ? [`No public ranking yet, counted as ${Aw.toFixed(1)} (B)`]
          : [
              `${y.override ? 'Your override' : 'Class consensus'} ${b.toFixed(2)} (${y.finalTier})`,
            ];
    r.consensus = {
      score: b,
      weight: Tc.consensus,
      detail: h,
    };
  }
  {
    let y = e.skills,
      b = [],
      h = null;
    if (y.strengths || y.weaknesses || y.budding) {
      let p = {};
      for (let v of [
        ...Object.keys(t.exam?.skillReqs.allOf ?? {}),
        ...Object.keys(t.exam?.skillReqs.anyOf ?? {}),
      ])
        p[v] = 1;
      for (let [v, w] of Object.entries({
        ...t.weaponSkills,
        ...t.otherSkills,
      }))
        p[v] = Math.max(p[v] ?? 0, w ?? 1);
      h = 2.5;
      for (let v of y.strengths ?? []) p[v] && ((h += 0.6 * p[v]), b.push(`Strength in ${v}`));
      for (let v of y.budding ?? []) p[v] && ((h += 0.4 * p[v]), b.push(`Budding talent in ${v}`));
      for (let v of y.weaknesses ?? []) p[v] && ((h -= 0.6 * p[v]), b.push(`Weak in ${v}`));
      ((h = Math.max(0, Math.min(5, h))),
        b.length || b.push("No strengths or weaknesses in this class's skills"));
    } else n.push('skill strengths/weaknesses');
    r.skill = {
      score: h,
      weight: Tc.skill,
      detail: b,
    };
  }
  {
    let y = 2.5,
      b = [],
      h = e.personalAbility?.effect ?? '',
      p = qx.filter((v) => v.re.test(h) && v.matches(t)).map((v) => v.label);
    (p.length &&
      ((y += Math.min(2, p.length)),
      b.push(`${e.personalAbility.name} favours ${p.join(' and ')}`)),
      e.routes.length &&
        t.unlock.routes.length &&
        !e.routes.some((v) => Ga(t, v)) &&
        ((y -= 1.5), b.push(`${t.name} unlocks only on ${t.unlock.routes.join('/')}'s route`)),
      t.restrictions.singleHolder &&
        ((y -= 1), b.push(`Only one unit can hold ${t.name} at a time`)),
      a.mount && b.push(`Riding ${a.mount.name}`),
      b.length || b.push('Nothing special either way'),
      (r.synergy = {
        score: Math.max(0, Math.min(5, y)),
        weight: Tc.synergy,
        detail: b,
      }));
  }
  let l = [];
  for (let y of a.votes)
    for (let b of y.bestClassVotes)
      b.character === e.id &&
        b.classes.includes(t.id) &&
        l.push({
          source: y.site,
          text: b.text,
        });
  let c = Math.min(0.5, 0.25 * l.length),
    u = 0;
  if ('blackMagic' in t.weaponSkills || 'whiteMagic' in t.weaponSkills) {
    let y = df(e.id, a.votes);
    if (y.length) {
      let b = y.reduce((v, w) => v + w.weight, 0),
        h = y.reduce((v, w) => v + w.weight * w.points, 0) / b;
      u = Math.max(-0.3, Math.min(0.3, (h - 3) * 0.15));
      let p = u > 0 ? '+' : u < 0 ? '\u2212' : '\xB1';
      r.skill.detail.push(
        `Spell list rated ${y.map((v) => `${v.letter} by ${v.site}`).join(', ')} (${p}${Math.abs(u).toFixed(2)})`,
      );
    }
  }
  let d = Object.keys(r).filter((y) => r[y].score != null),
    o = d.reduce((y, b) => y + r[b].weight, 0),
    m = oi(e, t),
    f = null;
  d.some((y) => y !== 'synergy') &&
    o > 0 &&
    ((f = d.reduce((y, b) => y + r[b].weight * r[b].score, 0) / o),
    (f = Math.max(0, Math.min(5, f + c + u))));
  let g = a.overrides?.[`${e.id}:${t.id}`];
  return (
    g && (f = g.points),
    {
      characterId: e.id,
      classId: t.id,
      score: f,
      tier: f == null ? null : xl(f),
      parts: r,
      votes: l,
      voteBonus: c,
      partial: n.length > 0,
      missing: n,
      growths: s,
      keyStats: i,
      override: g,
      blocked: m,
    }
  );
}
export function Lc(e, t, a) {
  return t
    .filter((s) => Cw.has(s.tier))
    .map((s) => ci(e, s, a))
    .sort((s, i) => +!!s.blocked - +!!i.blocked || (i.score ?? -1) - (s.score ?? -1));
}
export function Cl(e, t) {
  if (!e.exam)
    return {
      steps: 0,
      label: 'None',
    };
  let a = Object.values(e.exam.skillReqs.allOf),
    s = Object.values(e.exam.skillReqs.anyOf),
    i = (n) => Math.max(0, t.indexOf(n)),
    r = a.reduce((n, l) => n + i(l), 0);
  return (
    s.length && (r += Math.min(...s.map(i))),
    {
      steps: r,
      label: r === 0 ? 'None' : r <= 4 ? 'Easy' : r <= 9 ? 'Moderate' : 'Hard',
    }
  );
}
