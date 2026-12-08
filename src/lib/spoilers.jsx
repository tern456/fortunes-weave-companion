function ow(e) {
  let t = Object.values(e);
  return t.length
    ? t.reduce((a, s) => (s.part > a.part || (s.part === a.part && s.chapter > a.chapter) ? s : a))
    : {
        part: 1,
        chapter: 1,
      };
}
export function Jm(e, t) {
  if (t.mode === 'all' || !e.spoiler) return false;
  let a = e.spoiler,
    s = a.route
      ? (t.progress[a.route] ?? {
          part: 1,
          chapter: 0,
        })
      : ow(t.progress);
  return a.part > s.part || (a.part === s.part && a.chapter != null && a.chapter > s.chapter);
}
var Mx = [
  'routes',
  'characters',
  'classes',
  'weapons',
  'spells',
  'combatArts',
  'abilities',
  'blazeArts',
  'mounts',
  'items',
  'quests',
];
export function cw(e, t) {
  if (t.mode === 'all')
    return {
      data: e,
      hidden: {},
    };
  let a = {},
    s = {
      ...e,
    };
  for (let d of Mx) {
    let o = e[d],
      m = o.filter((f) => !Jm(f, t));
    (m.length !== o.length && (a[d] = o.length - m.length), (s[d] = m));
  }
  let i = new Set(s.characters.map((d) => d.id)),
    r = s.blazeArts.length;
  ((s.blazeArts = s.blazeArts.filter((d) => !d.character || i.has(d.character))),
    s.blazeArts.length < r && (a.blazeArts = (a.blazeArts ?? 0) + r - s.blazeArts.length));
  let n = s.supports.filter((d) => i.has(d.a) && i.has(d.b));
  (n.length < s.supports.length && (a.supports = s.supports.length - n.length),
    (s.supports = n),
    (s.gifts = s.gifts.map((d) => ({
      ...d,
      likedBy: d.likedBy.filter((o) => i.has(o)),
      dislikedBy: d.dislikedBy.filter((o) => i.has(o)),
      uncertainFor: d.uncertainFor.filter((o) => i.has(o)),
    }))));
  let l = ow(t.progress),
    c = new Set(e.characters.map((d) => d.id)),
    u = s.missables.filter(
      (d) => d.part <= l.part && d.characters.every((o) => i.has(o) || !c.has(o)),
    );
  return (
    u.length < s.missables.length && (a.missables = s.missables.length - u.length),
    (s.missables = u),
    {
      data: s,
      hidden: a,
    }
  );
}
