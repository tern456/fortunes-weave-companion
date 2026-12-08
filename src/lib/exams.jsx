import { Ga, oi } from './classFit';
import { El, ma } from './learnsets';
export var Cf = {
  beginner: 1,
  specialty: 4,
  advanced: 8,
};
var B2 = {
  beginner: 5,
  specialty: 20,
  advanced: 35,
  master: 45,
};
export function ck(e, t, a, s) {
  let i = s.ranks,
    r = (B) => a.ranks[B] ?? 'E',
    n = (B, L, S = false) => ({
      skill: B,
      need: L,
      have: a.ranks[B] ?? null,
      short: Math.max(0, ma(i, L) - ma(i, r(B))),
      anyOf: S,
    }),
    l = t.exam?.skillReqs ?? {
      allOf: {},
      anyOf: {},
    },
    c = [
      ...Object.entries(l.allOf).map(([B, L]) => n(B, L)),
      ...Object.entries(l.anyOf).map(([B, L]) => n(B, L, true)),
    ],
    u = c.filter((B) => B.anyOf),
    d = u.length ? Math.min(...u.map((B) => B.short)) : 0,
    o = c.filter((B) => !B.anyOf).reduce((B, L) => B + L.short, 0) + d,
    m = t.exam?.renown ?? Cf[t.tier] ?? null,
    f = t.exam?.level ?? B2[t.tier] ?? null,
    g = t.exam?.license ?? null,
    y = g ? (s.licenses[g] ?? 0) : 0,
    b =
      t.unlock.routes.length > 0 ||
      t.unlock.quests.length > 0 ||
      t.tier === 'master' ||
      t.tier === 'divine',
    h = b
      ? s.unlockedClasses.includes(t.id) ||
        (t.unlock.quests.length > 0 && t.unlock.quests.some((B) => s.questsDone.includes(B)))
        ? true
        : s.route && t.unlock.routes.length && !Ga(t, s.route)
          ? false
          : null
      : true,
    p = [];
  for (let B of c) {
    if (!B.short) continue;
    let L = ma(i, r(B.skill)),
      S = ma(i, B.need);
    for (let _ of El(e, B.skill, i)) {
      let E = ma(i, _.rank);
      E > L &&
        E <= S &&
        p.push({
          skill: B.skill,
          rank: _.rank,
          kind: _.kind,
          id: _.id,
        });
    }
  }
  let v = m == null || s.renown == null ? null : s.renown >= m,
    w = f == null || a.level == null ? null : a.level >= f,
    A = oi(e, t),
    C = [];
  return (
    A && C.push(A),
    o && C.push(`${o} skill rank${o > 1 ? 's' : ''}`),
    v === false && C.push(`Renown ${m}`),
    w === false && C.push(`level ${f}`),
    g && !y && C.push(`a ${g} License`),
    t.tier === 'divine' && C.push(`the ${t.unlockItem ?? 'Divine item'}`),
    h === false
      ? C.push('not on this route')
      : h === null && b && C.push('the unlock (quest or Part III)'),
    {
      classId: t.id,
      blocked: A,
      alreadyCertified: a.certified.includes(t.id),
      skills: c,
      rankUps: o,
      renown: {
        need: m,
        have: s.renown,
        ok: v,
      },
      level: {
        need: f,
        have: a.level,
        ok: w,
      },
      license: {
        tier: g,
        have: y,
        ok: g ? y > 0 : null,
        item: t.unlockItem,
      },
      unlock: {
        needed: b,
        ok: h,
        note: t.unlock.note,
        quests: t.unlock.quests,
      },
      onTheWay: p,
      mastery: t.mastery
        ? {
            name: t.mastery.name,
            effect: t.mastery.effect,
            owned: a.mastered.includes(t.id),
          }
        : null,
      ready: !A && C.length === 0,
      missing: C,
    }
  );
}
