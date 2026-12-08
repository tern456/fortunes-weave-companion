import { Nc } from './learnsets';
var Dw = ['swords', 'spears', 'axes', 'bows', 'gauntlets', 'blackMagic', 'whiteMagic'];
var Hx = {
  swords: 'Swords',
  spears: 'Spears',
  axes: 'Axes',
  bows: 'Bows',
  gauntlets: 'Gauntlets',
  blackMagic: 'Black Magic',
  whiteMagic: 'White Magic',
};
function un(e) {
  if (e.cls && Object.keys(e.cls.weaponSkills).length) return Object.keys(e.cls.weaponSkills);
  let t = e.ch.skills.strengths ?? [];
  return Dw.filter((a) => t.includes(a));
}
export function Tl(e, t) {
  let a = new Set(t.spells.filter((v) => v.category === 'heal').map((v) => v.id)),
    s = (v) => v.cls?.unitTypes ?? ['infantry'],
    i = (v) => e.filter(v).map((w) => w.ch.id),
    r = Dw.map((v) => ({
      key: v,
      label: Hx[v],
      ids: i((w) => un(w).includes(v)),
    })),
    n = i(
      (v) => Nc(v.ch, a) && (!v.cls || 'whiteMagic' in v.cls.weaponSkills || v.cls.tier === 'base'),
    ),
    l = i((v) => un(v).some((w) => w === 'bows' || w === 'blackMagic' || w === 'whiteMagic')),
    c = i((v) => s(v).includes('cavalry')),
    u = i((v) => s(v).includes('flying')),
    d = i((v) => s(v).includes('armored')),
    o = i((v) => !s(v).some((w) => w === 'cavalry' || w === 'flying' || w === 'armored')),
    m = i(
      (v) => v.cls?.id === 'dancer' || v.cls?.id === 'troubadour' || v.cls?.id === 'the-apsara',
    ),
    f = i((v) => un(v).some((w) => w === 'blackMagic' || w === 'whiteMagic')),
    g = [
      {
        key: 'healers',
        label: 'Healers',
        ids: n,
      },
      {
        key: 'ranged',
        label: 'Ranged attackers',
        ids: l,
      },
      {
        key: 'magic',
        label: 'Magic users',
        ids: f,
      },
      {
        key: 'mounted',
        label: 'Cavalry',
        ids: c,
      },
      {
        key: 'fliers',
        label: 'Fliers',
        ids: u,
      },
      {
        key: 'armored',
        label: 'Armored',
        ids: d,
      },
      {
        key: 'support',
        label: 'Dancers and singers',
        ids: m,
      },
    ],
    y = [
      {
        key: 'armored',
        label: 'vs armored (magic, hammers)',
        ids: i((v) => un(v).some((w) => w === 'blackMagic' || w === 'whiteMagic' || w === 'axes')),
      },
      {
        key: 'cavalry',
        label: 'vs cavalry (spears)',
        ids: i((v) => un(v).includes('spears')),
      },
      {
        key: 'flying',
        label: 'vs fliers (bows, wind)',
        ids: i((v) => un(v).some((w) => w === 'bows' || w === 'blackMagic')),
      },
    ],
    b = e.length || 1,
    h = [];
  if (!e.length)
    return {
      size: 0,
      weapons: r,
      roles: g,
      answers: y,
      gaps: h,
      movement: {
        infantry: 0,
        cavalry: 0,
        flying: 0,
        armored: 0,
      },
    };
  (n.length === 0
    ? h.push({
        level: 'warn',
        text: 'No healer. Bring someone who learns Heal or Physic, or stock Vulneraries.',
      })
    : n.length === 1 &&
      e.length >= 9 &&
      h.push({
        level: 'info',
        text: 'Only one healer for a large team; a second keeps you safe if they fall.',
      }),
    l.length === 0 &&
      h.push({
        level: 'warn',
        text: 'No ranged attackers. Archers and mages let you hit without taking a counter.',
      }),
    y[0].ids.length === 0 &&
      h.push({
        level: 'warn',
        text: 'Nothing hits armored units hard. Magic is effective against them; so are hammers.',
      }),
    y[1].ids.length === 0 &&
      h.push({
        level: 'info',
        text: 'No spears, so nothing is effective against cavalry.',
      }),
    y[2].ids.length === 0 &&
      h.push({
        level: 'warn',
        text: 'No bows or wind magic. Fliers will be hard to catch.',
      }),
    f.length === 0 &&
      h.push({
        level: 'info',
        text: 'No magic users: enemies with high Def but low Res will be slow going.',
      }),
    u.length / b > 0.4 &&
      h.push({
        level: 'warn',
        text: `${u.length} fliers: archers and wind magic will shred this team.`,
      }),
    c.length / b > 0.5 &&
      h.push({
        level: 'info',
        text: `${c.length} cavalry can't use battalions or gambits, and spears are effective against them.`,
      }),
    d.length / b > 0.35 &&
      h.push({
        level: 'info',
        text: `${d.length} armored units are slow and weak to magic.`,
      }),
    c.length + u.length === 0 &&
      e.length >= 6 &&
      h.push({
        level: 'info',
        text: 'No mounted or flying units: the team will move slowly on big maps.',
      }));
  let p = r.filter((v) => v.ids.length).length;
  return (
    p <= 3 &&
      h.push({
        level: 'info',
        text: `Only ${p} weapon or magic types: the team can be walled by one enemy type.`,
      }),
    {
      size: e.length,
      weapons: r,
      roles: g,
      answers: y,
      gaps: h,
      movement: {
        infantry: o.length / b,
        cavalry: c.length / b,
        flying: u.length / b,
        armored: d.length / b,
      },
    }
  );
}
