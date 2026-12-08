/**
 * Data-coverage stats: for each kind of game fact, how many records have it filled in.
 * Shown on the overview and in the data browser as "what's still unknown".
 */

import type { GameData } from '../data/types';

/** How many of `total` records have a known value for one kind of fact. */
export interface CoverageStat {
  label: string;
  total: number;
  known: number;
}

/** A value counts as known unless it is null/undefined or an object whose values are all null. */
function isKnown(value: unknown): boolean {
  return (
    value != null &&
    !(typeof value == 'object' && Object.values(value).every((field) => field == null))
  );
}

function measure<T>(records: T[], valueOf: (record: T) => unknown, label: string): CoverageStat {
  return {
    label,
    total: records.length,
    known: records.filter((record) => isKnown(valueOf(record))).length,
  };
}

/** Coverage of every tracked fact, in display order. Guests and enemy-only classes are excluded. */
export function computeCoverage(data: GameData): CoverageStat[] {
  const characters = data.characters.filter((character) => !character.isGuest);
  const classes = data.classes.filter((gameClass) => !gameClass.enemyOnly);
  return [
    measure(characters, (character) => character.growths, 'Character growth rates'),
    measure(characters, (character) => character.baseStats, 'Character base stats'),
    measure(characters, (character) => character.skills.strengths, 'Character skill strengths'),
    measure(characters, (character) => character.levelAbilities, 'Level-up abilities'),
    measure(characters, (character) => character.personalAbility, 'Personal abilities'),
    measure(
      characters,
      (character) => (Object.keys(character.learnset).length ? character.learnset : null),
      'Learnsets',
    ),
    measure(characters, (character) => character.portrait, 'Portraits'),
    measure(classes, (cls) => cls.growthModifiers, 'Class growth modifiers'),
    measure(classes, (cls) => cls.mastery?.effect, 'Class mastery effects'),
    measure(
      classes.filter((cls) => cls.tier !== 'base'),
      (cls) =>
        cls.exam &&
        (Object.keys(cls.exam.skillReqs.allOf).length ||
          Object.keys(cls.exam.skillReqs.anyOf).length)
          ? 1
          : null,
      'Class exam skill requirements',
    ),
    measure(data.weapons, (weapon) => weapon.might, 'Weapon might'),
    measure(
      data.weapons,
      (weapon) => (weapon.hit != null && weapon.weight != null ? 1 : null),
      'Weapon hit and weight',
    ),
    measure(
      data.weapons.filter((weapon) => !weapon.prf),
      (weapon) => weapon.price,
      'Weapon prices',
    ),
    measure(data.items, (item) => item.effect, 'Item effects'),
    measure(
      characters,
      (character) => (character.passives?.length ? 1 : null),
      'Skill-rank passive lists',
    ),
    measure(
      data.abilities.filter((ability) => ability.skill),
      (ability) => ability.rank,
      'Weapon-rank passive unlock ranks',
    ),
    measure(data.mounts, (mount) => mount.preferredFood, 'Mount preferred food'),
    measure(data.supports, (pair) => pair.maxLevel, 'Support pair max levels'),
    measure(data.gifts, (gift) => (gift.likedBy.length ? 1 : null), 'Gifts with known likers'),
    measure(
      data.weapons.filter((weapon) => !weapon.enemyOnly),
      (weapon) => (weapon.obtain.length ? weapon.obtain : null),
      'Weapon sources (where to get)',
    ),
    measure(
      data.spells.filter((spell) => spell.category === 'attack' || spell.category === 'heal'),
      (spell) => spell.might ?? spell.healAmount,
      'Attack and healing spell power',
    ),
    measure(
      data.blazeArts.filter((art) => art.character),
      (art) => art.blazeCost ?? art.requiredGauge,
      'Blaze Art gauge costs',
    ),
    measure(
      [...data.characters, ...data.classes, ...data.weapons],
      (record) => (record.verified ? 1 : null),
      'Verified in your game',
    ),
  ];
}
