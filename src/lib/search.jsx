var dw = (e) => e.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').trim();
export function wc(e, t) {
  let a = dw(t);
  if (!e) return 0;
  if (a === e) return 100;
  if (a.startsWith(e)) return 80 - Math.min(20, a.length - e.length) / 2;
  if (a.split(/[\s-/]+/).some((n) => n.startsWith(e))) return 60;
  let s = a.indexOf(e);
  if (s >= 0) return 45 - Math.min(15, s);
  let i = -1,
    r = 0;
  for (let n of e) {
    if (n === ' ') continue;
    let l = a.indexOf(n, i + 1);
    if (l < 0) return 0;
    (i >= 0 && (r += l - i - 1), (i = l));
  }
  return Math.max(1, 30 - r * 2);
}
export function kc(e, t, a = 12) {
  let s = dw(t);
  if (!s) return [];
  let i = [];
  for (let r of e) {
    let n = wc(s, r.name),
      l = r.name;
    for (let c of r.keys) {
      let u = wc(s, c) * (r.keyWeight ?? 0.9);
      u > n && ((n = u), (l = c));
    }
    n > 0 &&
      i.push({
        doc: r,
        score: n,
        matched: l,
      });
  }
  return i.sort((r, n) => n.score - r.score || r.doc.name.localeCompare(n.doc.name)).slice(0, a);
}
var Nx = {
  whiteMagic: 'White Magic',
  blackMagic: 'Black Magic',
};
export function yc(e) {
  let t = [],
    a = new Map(e.meta.skills.map((s) => [s.id, [s.name, ...s.aliases]]));
  for (let s of e.characters)
    t.push({
      type: 'character',
      id: s.id,
      name: s.name,
      keys: [s.personalAbility?.name ?? ''].filter(Boolean),
      hint: s.isGuest ? 'Guest' : s.isFlameLord ? 'Flame Lord' : 'Character',
    });
  for (let s of e.classes)
    t.push({
      type: 'class',
      id: s.id,
      name: s.name,
      keys: [s.mastery?.name ?? ''].filter(Boolean),
      hint: `${uw(s.tier)} class`,
    });
  for (let s of e.weapons)
    t.push({
      type: 'weapon',
      id: s.id,
      name: s.name,
      keys: [],
      hint: `${uw(s.type.replace(/s$/, ''))}${s.rank ? ` ${s.rank}` : ''}`,
    });
  for (let s of e.spells)
    t.push({
      type: 'spell',
      id: s.id,
      name: s.name,
      keys: a.get(s.school) ?? [],
      keyWeight: 0.5,
      hint: Nx[s.school],
    });
  for (let s of e.combatArts)
    t.push({
      type: 'art',
      id: s.id,
      name: s.name,
      keys: [],
      hint: `${a.get(s.skill)?.[0] ?? s.skill} art`,
    });
  for (let s of e.items)
    t.push({
      type: 'item',
      id: s.id,
      name: s.name,
      keys: [],
      hint: 'Item',
    });
  for (let s of e.quests)
    t.push({
      type: 'quest',
      id: s.id,
      name: s.name,
      keys: [],
      hint: s.type === 'paralogue' ? 'Paralogue' : 'Quest',
    });
  for (let s of e.meta.skills)
    t.push({
      type: 'skill',
      id: s.id,
      name: s.name,
      keys: s.aliases,
      keyWeight: 1,
      hint: 'Skill',
    });
  return t;
}
var uw = (e) => e.charAt(0).toUpperCase() + e.slice(1);
