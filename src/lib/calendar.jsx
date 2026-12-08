var Mw = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export function Oa(e) {
  if (!e) return null;
  let t = /^(\d{1,2})\/(\d{1,2})$/.exec(e.trim());
  if (!t) return null;
  let a = Number(t[1]),
    s = Number(t[2]);
  return a < 1 || a > 12 || s < 1 || s > Mw[a - 1]
    ? null
    : Mw.slice(0, a - 1).reduce((i, r) => i + r, 0) + s;
}
export function Rc(e, t, a, s) {
  let i = Oa(a),
    r = e.deadlines.filter((l) => l.route === t).sort((l, c) => l.chapter - c.chapter),
    n = false;
  return r.map((l) => {
    let c = Oa(l.date),
      u = i != null && c != null ? c - i : null,
      d = 'unknown';
    s != null
      ? (d = l.chapter < s ? 'past' : l.chapter === s ? 'current' : 'upcoming')
      : u != null && (u < 0 ? (d = 'past') : n ? (d = 'upcoming') : ((d = 'current'), (n = true)));
    let o = e.missables.filter(
      (m) => (m.route === t || m.route === 'all') && m.part === 1 && m.chapter === l.chapter,
    );
    return {
      deadline: l,
      daysLeft: u,
      status: d,
      missables: o,
    };
  });
}
export function Rw(e, t, a) {
  return e.missables
    .filter((s) => (s.route === t || s.route === 'all') && (a == null || s.part === a))
    .sort((s, i) => s.part - i.part || (s.chapter ?? 99) - (i.chapter ?? 99));
}
export function Dc(e, t) {
  let a = e.routes.find((i) => i.id === t),
    s = [
      {
        id: 'equip',
        text: "Hand weapons, spells and healing items to every unit you'll deploy, benched ones too",
        why: "The convoy doesn't carry into Part II, and there's no free time between Part II battles.",
        link: '/roster',
      },
      {
        id: 'certify',
        text: 'Certify the classes you want now',
        why: 'Part II gives only 5 seals per tier.',
        link: '/roster',
      },
      {
        id: 'arts',
        text: 'Upgrade combat arts and use your tonics and stat boosters',
        why: 'Items left in the convoy are lost.',
      },
      {
        id: 'loadouts',
        text: 'Set ability loadouts for the Part II team',
        why: 'Mounted and infantry-only abilities switch off in the wrong class.',
        link: '/team',
      },
    ];
  return (
    (t === 'dietrich' || t === 'leda') &&
      s.push({
        id: 'creek',
        text: `Finish "My Late Sister's Accessory"`,
        why: 'Creek joins in Part II Chapter 2 only if you did; Nathan needs Creek.',
        link: '/missables',
      }),
    s.push({
      id: 'bertrand',
      text: "Clear Bertrand's paralogue",
      why: 'He becomes a full unit in Part III.',
      link: '/missables',
    }),
    s.push({
      id: 'enemy-paralogues',
      text: 'Decide on the enemy paralogues (Cai, Leda, Talimun, Dietrich)',
      why: "Clearing one means that character doesn't fight you in Part II; a generic enemy takes their place.",
      link: '/missables',
    }),
    a?.paralogues?.length &&
      s.push({
        id: 'paralogues',
        text: `Paralogues on this route: ${a.paralogues.join(', ')}`,
        why: 'Each has a date window; missed ones are gone until you replay the chapter.',
        link: '/calendar',
      }),
    s
  );
}
export function Wc(e, t = 12) {
  return !!e && e.part === 1 && e.chapter >= t - 1;
}
