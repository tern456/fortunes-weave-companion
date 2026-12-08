import { Ga } from './classFit';
import { Cf } from './exams';
export var li = ['cai', 'dietrich', 'theodora', 'leda'];
export var Xi = (e) => (e === 'theodora' ? 14 : 13);
var zx = new Set(['dietrich', 'leda']);
export function yw(e) {
  return e.characters.filter(
    (t) => !t.isGuest && (li.some((a) => t.recruitment?.[a]) || t.laterRecruitment?.part === 2),
  );
}
export function _w(e) {
  return e.characters.filter(
    (t) =>
      !t.isGuest &&
      !li.some((a) => t.recruitment?.[a]) &&
      t.laterRecruitment &&
      t.laterRecruitment.part !== 2,
  );
}
export function Ba(e) {
  return li.filter((t) => !!e.recruitment?.[t] || (e.laterRecruitment?.part === 2 && zx.has(t)));
}
export function Cc(e, t) {
  return Ba(e).includes(t);
}
export function Ac(e, t, a) {
  if (!Cc(e, t)) return null;
  let s =
      a.quests.some(
        (r) => r.missable && r.routes.includes(t) && r.unlocksCharacters.includes(e.id),
      ) ||
      a.missables.some(
        (r) =>
          (r.route === t || r.route === 'all') &&
          r.kind === 'recruit' &&
          r.characters.includes(e.id),
      ),
    i = e.recruitment?.[t];
  return i
    ? {
        auto: !!i.auto,
        supportLevel: i.supportLevel ?? null,
        renown: i.renown ?? null,
        note: i.note ?? null,
        part2: false,
        missable: s,
      }
    : {
        auto: false,
        supportLevel: null,
        renown: null,
        note: e.laterRecruitment?.text ?? null,
        part2: true,
        missable: true,
      };
}
export function rf(e, t) {
  if (e.part2) return e.note ?? 'Joins in Part II';
  if (e.auto) return 'Joins automatically';
  let a = [
    e.supportLevel != null && `Support ${e.supportLevel} with ${t}`,
    e.renown != null && `Renown ${e.renown}`,
    e.note,
  ].filter(Boolean);
  return a.length ? a.join(' \xB7 ') : 'Requirements not published';
}
export function nf(e, t, a, s) {
  if (!Cc(t, a))
    return {
      plan: e,
      error: `${t.name} can't be recruited on ${Gx(a)}'s Path.`,
    };
  let i = {
    ...e,
  };
  s && s !== a && (i[s] = (i[s] ?? []).filter((n) => n !== t.id));
  let r = i[a] ?? [];
  return (
    r.includes(t.id) || (i[a] = [...r, t.id]),
    {
      plan: i,
      error: null,
    }
  );
}
export function xw(e, t, a) {
  return {
    ...e,
    [a]: (e[a] ?? []).filter((s) => s !== t),
  };
}
export function Ec(e, t) {
  let a = [],
    s = e.find((i) => i.id === t && i.isFlameLord);
  s &&
    a.push({
      id: s.id,
      why: 'lord',
    });
  for (let i of e)
    i.isFlameLord ||
      (i.recruitment?.[t]?.auto
        ? a.push({
            id: i.id,
            why: 'auto',
          })
        : !i.laterRecruitment &&
          Ba(i).length === 1 &&
          Ba(i)[0] === t &&
          a.push({
            id: i.id,
            why: 'only',
          }));
  return a;
}
export function Bc(e, t, a) {
  return Ec(e, a).some((s) => s.id === t);
}
export function on(e, t, a) {
  let s = Ec(a, t).map((i) => i.id);
  return [...s, ...(e[t] ?? []).filter((i) => !s.includes(i))];
}
export function lf(e, t) {
  let a = new Set();
  for (let i of li) for (let r of on(e, i, t)) a.add(r);
  let s = t.filter((i) => !a.has(i.id));
  return {
    placed: t.length - s.length,
    total: t.length,
    unplaced: s,
  };
}
export function Sw(e, t, a) {
  let s = {
      ...e,
    },
    i = [],
    r = lf(e, t).unplaced.sort(
      (n, l) => Ba(n).length - Ba(l).length || n.name.localeCompare(l.name),
    );
  for (let n of r) {
    let l = Ba(n)
      .map((c) => ({
        r: c,
        room: Xi(c) - on(s, c, t).length,
        req: Ac(n, c, a),
      }))
      .filter((c) => c.room > 0)
      .sort(
        (c, u) =>
          u.room - c.room ||
          Number(u.req.auto) - Number(c.req.auto) ||
          (c.req.renown ?? 99) - (u.req.renown ?? 99),
      );
    if (!l.length) {
      i.push(n);
      continue;
    }
    s = nf(s, n, l[0].r).plan;
  }
  return {
    plan: s,
    leftover: i,
  };
}
var Gx = (e) => e.charAt(0).toUpperCase() + e.slice(1);
export function Jc(e, t, a, s = 12) {
  let i = [];
  for (let r = a + 1; r <= s; r++) {
    let n = Object.entries(Cf)
        .filter(([, u]) => u === r)
        .map(([u]) => u),
      l = e.characters
        .filter((u) => u.recruitment?.[t]?.renown === r)
        .map((u) => ({
          characterId: u.id,
          supportLevel: u.recruitment[t].supportLevel ?? null,
          note: u.recruitment[t].note ?? null,
        })),
      c = e.classes
        .filter((u) => u.exam?.renown === r && Cf[u.tier] !== r && Ga(u, t))
        .map((u) => u.id);
    (n.length || l.length || c.length) &&
      i.push({
        level: r,
        exams: n,
        recruits: l,
        classes: c,
      });
  }
  return i;
}
export function pn(e, t, a, s) {
  let i = new Set(
    e.quests.filter((r) => r.missable && r.routes.includes(t)).flatMap((r) => r.unlocksCharacters),
  );
  return e.characters
    .filter((r) => !r.isGuest && r.recruitment?.[t])
    .map((r) => {
      let n = r.recruitment[t];
      return {
        characterId: r.id,
        auto: !!n.auto,
        supportLevel: n.supportLevel ?? null,
        renown: n.renown ?? null,
        note: n.note ?? null,
        renownOk: n.auto ? true : n.renown == null || a == null ? null : a >= n.renown,
        recruited: s.includes(r.id),
        missable: i.has(r.id),
      };
    })
    .sort((r, n) => Number(n.auto) - Number(r.auto) || (r.renown ?? 99) - (n.renown ?? 99));
}
