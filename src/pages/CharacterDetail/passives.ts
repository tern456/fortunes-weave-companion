/** Shared helpers for showing rank abilities (passives) on the character page. */
import type { Ability } from '../../data/types';

/** Display names of the unit types a passive can be restricted to. */
export const UNIT_TYPE_LABELS: Record<NonNullable<Ability['unitType']>, string> = {
  infantry: 'Infantry',
  cavalry: 'Cavalry',
  flying: 'Flying',
  armored: 'Armored',
};

/** Passive groups in display order: weapon and magic skills, class-type skills, then general. */
export const PASSIVE_GROUPS = [
  'swords',
  'spears',
  'axes',
  'bows',
  'gauntlets',
  'blackMagic',
  'whiteMagic',
  'infantry',
  'riding',
  'flying',
  'heavyArmor',
  'authority',
  'general',
];

/**
 * Groups tied to class types rather than weapons. Every character can learn these, so they are
 * shown even when the character has no confirmed passive in them.
 */
export const CLASS_TYPE_GROUPS = new Set([
  'infantry',
  'riding',
  'flying',
  'heavyArmor',
  'authority',
]);

/** Removes the "(Infantry)"-style unit-type prefix from a passive's effect text. */
export const stripUnitTypePrefix = (effect: string | null | undefined) =>
  effect?.replace(/^\((Infantry|Cavalry|Flying|Armored)\)\s*/, '');
