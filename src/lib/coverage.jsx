export function Yc(e) {
  let t = e.characters.filter((i) => !i.isGuest),
    a = e.classes.filter((i) => !i.enemyOnly),
    s = (i, r, n) => ({
      label: n,
      total: i.length,
      known: i.filter((l) => {
        let c = r(l);
        return c != null && !(typeof c == 'object' && Object.values(c).every((u) => u == null));
      }).length,
    });
  return [
    s(t, (i) => i.growths, 'Character growth rates'),
    s(t, (i) => i.baseStats, 'Character base stats'),
    s(t, (i) => i.skills.strengths, 'Character skill strengths'),
    s(t, (i) => i.levelAbilities, 'Level-up abilities'),
    s(t, (i) => i.personalAbility, 'Personal abilities'),
    s(t, (i) => (Object.keys(i.learnset).length ? i.learnset : null), 'Learnsets'),
    s(t, (i) => i.portrait, 'Portraits'),
    s(a, (i) => i.growthModifiers, 'Class growth modifiers'),
    s(a, (i) => i.mastery?.effect, 'Class mastery effects'),
    s(
      a.filter((i) => i.tier !== 'base'),
      (i) =>
        i.exam &&
        (Object.keys(i.exam.skillReqs.allOf).length || Object.keys(i.exam.skillReqs.anyOf).length)
          ? 1
          : null,
      'Class exam skill requirements',
    ),
    s(e.weapons, (i) => i.might, 'Weapon might'),
    s(e.weapons, (i) => (i.hit != null && i.weight != null ? 1 : null), 'Weapon hit and weight'),
    s(
      e.weapons.filter((i) => !i.prf),
      (i) => i.price,
      'Weapon prices',
    ),
    s(e.items, (i) => i.effect, 'Item effects'),
    s(t, (i) => (i.passives?.length ? 1 : null), 'Skill-rank passive lists'),
    s(
      e.abilities.filter((i) => i.skill),
      (i) => i.rank,
      'Weapon-rank passive unlock ranks',
    ),
    s(e.mounts, (i) => i.preferredFood, 'Mount preferred food'),
    s(e.supports, (i) => i.maxLevel, 'Support pair max levels'),
    s(e.gifts, (i) => (i.likedBy.length ? 1 : null), 'Gifts with known likers'),
    s(
      e.weapons.filter((i) => !i.enemyOnly),
      (i) => (i.obtain.length ? i.obtain : null),
      'Weapon sources (where to get)',
    ),
    s(
      e.spells.filter((i) => i.category === 'attack' || i.category === 'heal'),
      (i) => i.might ?? i.healAmount,
      'Attack and healing spell power',
    ),
    s(
      e.blazeArts.filter((i) => i.character),
      (i) => i.blazeCost ?? i.requiredGauge,
      'Blaze Art gauge costs',
    ),
    s(
      [...e.characters, ...e.classes, ...e.weapons],
      (i) => (i.verified ? 1 : null),
      'Verified in your game',
    ),
  ];
}
