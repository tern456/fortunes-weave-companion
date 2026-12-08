export function ma(e, t) {
  if (t == null) return Number.POSITIVE_INFINITY;
  let a = e.indexOf(t);
  return a < 0 ? Number.POSITIVE_INFINITY : a;
}
export function El(e, t, a) {
  return (e.learnset[t] ?? [])
    .map((s) => ({
      rank: s.rank,
      kind: s.spell ? 'spell' : s.art ? 'art' : 'ability',
      id: s.spell ?? s.art ?? s.ability,
      status: s.status,
      confirmedBy: s.confirmedBy,
    }))
    .filter((s) => s.id)
    .sort((s, i) => ma(a, s.rank) - ma(a, i.rank));
}
export function Bl(e, t) {
  let a = [];
  for (let s of e.characters)
    for (let [i, r] of Object.entries(s.learnset))
      for (let n of r)
        (n.spell === t || n.art === t || n.ability === t) &&
          a.push({
            characterId: s.id,
            skill: i,
            rank: n.rank,
            routes: s.routes,
            status: n.status,
          });
  return a.sort((s, i) => ma(e.meta.ranks, s.rank) - ma(e.meta.ranks, i.rank));
}
export function Nc(e, t) {
  return (e.learnset.whiteMagic ?? []).some((a) => a.spell && t.has(a.spell));
}
export function ff(e, t, a, s) {
  let i = ma(s, a),
    r = El(e, t, s).find((n) => ma(s, n.rank) > i && n.rank != null);
  return r
    ? {
        step: r,
        ranksAway: ma(s, r.rank) - i,
      }
    : null;
}
