export var mf = {
  add: 'Spd + Bld \u2212 weight (current guides)',
  offset: "Spd \u2212 max(0, weight \u2212 Bld) (the game's Build description)",
};
var Al = (e) => !!e && 'school' in e;
var Qe = (e) => e ?? 0;
var Bw = (e, t = 0, a = 100) => Math.max(t, Math.min(a, e));
function Px(e, t) {
  if (!e) return 1;
  let a = 1,
    s = Al(e) ? ['Effective vs armored'] : (e.effects ?? []);
  for (let i of s) {
    let r = /Effective(\+)?\s+vs\.?\s+([a-z]+)/i.exec(i);
    if (!r) continue;
    let n = r[2].toLowerCase().replace(/s$/, '');
    t.some((c) => c.toLowerCase().replace(/s$/, '') === n || (n === 'beast' && c === 'monster')) &&
      (a = Math.max(a, r[1] ? 3 : 2));
  }
  return a;
}
function Ix(e, t) {
  if (!e) return false;
  let a = (e.range ?? '1').replace(/\s/g, ''),
    [s, i] = a.split('-').map(Number);
  return t >= (s || 1) && t <= (i || s || 1);
}
function Tw(e, t) {
  let a = Qe(e.stats.spd),
    s = Qe(e.stats.bld),
    i = Qe(e.weapon?.weight);
  return (t === 'add' ? a + s - i : a - Math.max(0, i - s)) + Qe(e.bonus?.as);
}
function Lw(e, t, a, s, i) {
  let r = e.weapon,
    n = Al(r) || (!!r && !Al(r) && (r.effects ?? []).some((p) => /magic damage/i.test(p))),
    l = Px(r, t.unitTypes),
    c = Tw(e, a),
    u = Tw(t, a),
    d = Qe(r?.might) * l,
    o = Qe(n ? e.stats.mag : e.stats.str) + d + Qe(e.bonus?.atk),
    m = n ? Qe(t.stats.res) + Qe(t.bonus?.rsl) : Qe(t.stats.def) + Qe(t.bonus?.prt),
    f = Math.max(0, o - m);
  r && !Al(r) && r.type === 'axes' && f < 5 && ((f = 5), i.includes('axe') || i.push('axe'));
  let g = n ? Math.floor((Qe(e.stats.dex) + Qe(e.stats.lck)) / 2) : Qe(e.stats.dex),
    y = n ? Math.floor((Qe(t.stats.spd) + Qe(t.stats.lck)) / 2) : u,
    b = Bw(Qe(r?.hit) + g + Qe(e.bonus?.hit) - (y + Qe(t.terrainAvo) + Qe(t.bonus?.avo))),
    h = Bw(
      Qe(r?.crit) +
        Math.floor((Qe(e.stats.dex) + Qe(e.stats.lck)) / 2) +
        Qe(e.bonus?.crit) -
        Qe(t.stats.lck),
    );
  return {
    as: c,
    asD: u,
    canAttack: !!r && Ix(r, s),
    damage: f,
    hit: b,
    crit: h,
    effective: l,
    magic: n,
  };
}
export function Mc(e, t, a = {}) {
  let s = a.asMode ?? 'add',
    i = a.distance ?? 1,
    r = [],
    n = Lw(e, t, s, i, r),
    l = Lw(t, e, s, i, r),
    c = n.canAttack && n.as - l.as >= 4,
    u = l.canAttack && l.as - n.as >= 4,
    d = (C) => !!C.weapon && !Al(C.weapon) && C.weapon.type === 'swords',
    o = [];
  (n.canAttack &&
    o.push({
      who: 'a',
      follow: false,
    }),
    l.canAttack &&
      o.push({
        who: 'd',
        follow: false,
      }),
    c &&
      o.push({
        who: 'a',
        follow: true,
      }),
    u &&
      o.push({
        who: 'd',
        follow: true,
      }));
  let m = Qe(e.stats.hp),
    f = Qe(t.stats.hp),
    g = new Map([[0, 1]]),
    y = 0,
    b = 0,
    h = 0,
    p = 0;
  for (let C of o) {
    let B = C.who === 'a' ? n : l,
      L = C.who === 'a' ? e : t,
      S = B.damage;
    C.follow && d(L) && ((S = Math.floor(S * 1.2)), r.includes('sword') || r.push('sword'));
    let _ = B.hit / 100,
      E = B.crit / 100,
      M = _ * ((1 - E) * S + E * S * 3);
    if (C.who === 'a') {
      ((y += M), (h += S));
      let O = new Map();
      for (let [j, ae] of g) {
        if (j >= f) {
          O.set(j, (O.get(j) ?? 0) + ae);
          continue;
        }
        (O.set(j + S, (O.get(j + S) ?? 0) + ae * _), O.set(j, (O.get(j) ?? 0) + ae * (1 - _)));
      }
      g = O;
    } else ((b += M), (p += S));
  }
  let v = 0;
  if (f > 0) for (let [C, B] of g) C >= f && (v += B);
  let w = (C, B, L, S, _) => ({
      as: C.as,
      canAttack: C.canAttack,
      doubles: B,
      damage: C.damage,
      hit: C.hit,
      crit: C.crit,
      effective: C.effective,
      magic: C.magic,
      expected: _ > 0 ? Math.min(L, _) : L,
      maxDamage: S,
    }),
    A = r.map((C) =>
      C === 'axe'
        ? 'Axes always deal at least 5 damage when they hit (preview data, unverified).'
        : 'Swords deal \xD71.2 on a follow-up (preview data, unverified).',
    );
  return {
    attacker: w(n, c, y, h, f),
    defender: w(l, u, b, p, m),
    killChance: Math.round(v * 1e3) / 10,
    notes: A,
  };
}
