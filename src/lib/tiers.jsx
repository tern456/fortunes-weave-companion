export var _l = ['S', 'A', 'B', 'C', 'D'];
var Bx = {
  S: 5,
  A: 4,
  B: 3,
  C: 2,
  D: 1,
  F: 0,
};
export function bc(e) {
  let t = /^([SABCDF])([+-]?)$/.exec(e.trim().toUpperCase());
  if (!t) return null;
  let a = Bx[t[1]] + (t[2] === '+' ? 0.5 : t[2] === '-' ? -0.5 : 0);
  return Math.max(0, Math.min(5, a));
}
export function xl(e) {
  return e >= 4.5 ? 'S' : e >= 3.75 ? 'A' : e >= 3 ? 'B' : e >= 2 ? 'C' : 'D';
}
export var Qm = {
  S: 5,
  A: 4,
  B: 3,
  C: 2,
  D: 1,
};
function Tx(e, t) {
  let a = [],
    s = e.weight;
  (e.difficulty &&
    e.difficulty !== t.difficulty &&
    ((s *= 0.5), a.push(`rated for ${lw(e.difficulty)}, viewing ${lw(t.difficulty)}`)),
    e.phase &&
      e.phase !== t.phase &&
      ((s *= 0.5), a.push(`rated for ${e.phase === 'part3' ? 'Part III' : 'Parts I\u2013II'}`)));
  let i = e.date ? t.patches.filter((r) => r.date > e.date) : [];
  return (
    i.length && ((s *= 0.5), a.push(`published before ${i.map((r) => r.version).join(', ')}`)),
    {
      weight: s,
      reasons: a,
    }
  );
}
var lw = (e) => e.charAt(0).toUpperCase() + e.slice(1);
export function Zm(e, t, a) {
  let s = t.filter(
      (n) =>
        n.kind === a.kind &&
        (n.focus ?? 'overall') === (a.focus ?? 'overall') &&
        (a.sourceToggles?.[n.id] ?? n.enabled),
    ),
    i = new Map();
  for (let n of s) {
    let { weight: l, reasons: c } = Tx(n, a),
      u = new Map();
    for (let d of n.entries) {
      let o = bc(d.letter);
      if (o != null)
        for (let m of d.ids) {
          let f = u.get(m) ?? {
            letters: [],
            points: [],
          };
          (f.letters.push(d.letter), f.points.push(o), u.set(m, f));
        }
    }
    for (let [d, o] of u) {
      let m = o.points.reduce((g, y) => g + y, 0) / o.points.length,
        f = i.get(d) ?? [];
      (f.push({
        sourceId: n.id,
        site: n.site,
        letter: o.letters.join('/'),
        points: m,
        baseWeight: n.weight,
        weight: l,
        reasons: c,
      }),
        i.set(d, f));
    }
  }
  let r = new Map();
  for (let n of e) {
    let l = (i.get(n) ?? []).filter((g) => g.weight > 0),
      c = l.reduce((g, y) => g + y.weight, 0),
      u = c > 0 ? l.reduce((g, y) => g + y.weight * y.points, 0) / c : null,
      d = l.length
        ? {
            min: Math.min(...l.map((g) => g.points)),
            max: Math.max(...l.map((g) => g.points)),
          }
        : null,
      o = [];
    (u != null && c < 2 && o.push(`only ${Lx(c)} weight of sources`),
      d && d.max - d.min >= 2 && o.push(`sources differ by ${d.max - d.min} tiers`));
    let m = a.overrides?.[n],
      f = m ? m.points : u;
    r.set(n, {
      id: n,
      avg: u,
      tier: u == null ? null : xl(u),
      votes: l,
      weightSum: c,
      spread: d,
      lowConfidence: o.length > 0,
      lowConfidenceReasons: o,
      override: m,
      final: f,
      finalTier: f == null ? null : xl(f),
    });
  }
  return r;
}
var Lx = (e) => (Number.isInteger(e) ? String(e) : e.toFixed(2).replace(/0$/, ''));
