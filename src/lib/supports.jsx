export var jc = ['C', 'B', 'A', 'S'];
export function tr(e, t) {
  return e.supports
    .filter((a) => a.a === t || a.b === t)
    .map((a) => ({
      pair: a,
      partner: a.a === t ? a.b : a.a,
      max: a.maxLevel,
    }))
    .sort((a, s) => er(s.max) - er(a.max) || a.partner.localeCompare(s.partner));
}
export function er(e) {
  return e ? jc.indexOf(e[0]) : -1;
}
export function Nw(e, t) {
  let a = 0,
    s = 0;
  for (let i of e) {
    let r = er(i.maxLevel);
    r < 0 || ((s += r + 1), (a += Math.min(r, er(t[i.id])) + 1));
  }
  return {
    done: a,
    total: s,
    pct: s ? Math.round((a / s) * 100) : null,
  };
}
export function ar(e, t) {
  let a = e.gifts.filter((s) => s.likedBy.includes(t));
  return {
    liked: a.filter((s) => !s.uncertainFor.includes(t)),
    unsure: a.filter((s) => s.uncertainFor.includes(t)),
    disliked: e.gifts.filter((s) => s.dislikedBy.includes(t)),
  };
}
export function jw(e, t, a = 10) {
  let s = new Set(t);
  return e.gifts
    .map((i) => {
      let r = i.likedBy.filter((c) => s.has(c) && !i.uncertainFor.includes(c)),
        n = i.likedBy.filter((c) => s.has(c) && i.uncertainFor.includes(c)),
        l = i.dislikedBy.filter((c) => s.has(c));
      return {
        gift: i,
        likes: r,
        dislikes: l,
        uncertain: n,
        score: r.length + n.length * 0.5 - l.length * 2,
      };
    })
    .filter((i) => i.score > 0)
    .sort((i, r) => r.score - i.score || i.gift.name.localeCompare(r.gift.name))
    .slice(0, a);
}
