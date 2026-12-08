/** Display labels and colour styles for ids used throughout the app. */

import type { ConsensusTier } from './tiers';

/** Tailwind classes and CSS colour for a consensus tier. */
export interface TierStyle {
  /** Text colour class. */
  fg: string;
  /** Background colour class. */
  bg: string;
  /** CSS colour used for the tier's thread ("warp") accent. */
  warp: string;
}

/** Colours for each consensus tier. */
export const TIER_STYLES: Record<ConsensusTier, TierStyle> = {
  S: { fg: 'text-madder', bg: 'bg-madder-soft', warp: 'var(--madder)' },
  A: { fg: 'text-weld', bg: 'bg-weld-soft', warp: 'var(--weld)' },
  B: { fg: 'text-woad', bg: 'bg-woad-soft', warp: 'var(--woad)' },
  C: { fg: 'text-moss', bg: 'bg-moss-soft', warp: 'var(--moss)' },
  D: { fg: 'text-slate', bg: 'bg-slate-soft', warp: 'var(--slate)' },
};

/** Route id -> the lord whose path it is (shown as "<name>'s Path"). */
export const ROUTE_NAMES: Record<string, string> = {
  cai: 'Cai',
  dietrich: 'Dietrich',
  theodora: 'Theodora',
  leda: 'Leda',
};

/** Skill id -> display name (weapon, magic, movement and other skills). */
export const SKILL_LABELS: Record<string, string> = {
  swords: 'Swords',
  spears: 'Spears',
  axes: 'Axes',
  bows: 'Bows',
  gauntlets: 'Gauntlets',
  blackMagic: 'Black Magic',
  whiteMagic: 'White Magic',
  infantry: 'Infantry',
  riding: 'Riding',
  flying: 'Flying',
  heavyArmor: 'Heavy Armor',
  support: 'Support arts',
  authority: 'Authority',
};

/** Stat id -> short display name. */
export const STAT_LABELS: Record<string, string> = {
  hp: 'HP',
  str: 'Str',
  mag: 'Mag',
  spd: 'Spd',
  dex: 'Dex',
  def: 'Def',
  res: 'Res',
  lck: 'Lck',
  cha: 'Cha',
  bld: 'Bld',
};

/** Missable kind -> display name. */
export const MISSABLE_KIND_LABELS: Record<string, string> = {
  recruit: 'Recruit',
  quest: 'Quest',
  item: 'Item',
  paralogue: 'Paralogue',
  blazeArt: 'Blaze Art',
  choice: 'Choice',
  other: 'Other',
};
