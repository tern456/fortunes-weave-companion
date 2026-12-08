/**
 * TypeScript types for the game data, inferred from the zod schemas in `./schema`.
 *
 * Record types are the schemas' *output* types (defaults applied). The bundled JSON is not
 * parsed at runtime; these types hold because every bundled record already contains the
 * fields that have schema defaults.
 */
import type { z } from 'zod';
import type { CollectionKey } from './assemble';
import type {
  abilitySchema,
  blazeArtSchema,
  changeSetSchema,
  characterSchema,
  classSchema,
  classTierSchema,
  combatArtSchema,
  deadlineSchema,
  giftSchema,
  itemSchema,
  learnsetEntrySchema,
  manifestSchema,
  metaSchema,
  missableSchema,
  mountSchema,
  obtainSourceSchema,
  partRulesSchema,
  questSchema,
  recruitmentConditionSchema,
  routeSchema,
  rulesSchema,
  shopSchema,
  skillDefinitionSchema,
  spellSchema,
  spoilerSchema,
  statBlockSchema,
  statDefinitionSchema,
  supportPairSchema,
  tierLetterSchema,
  tierOverrideSchema,
  tierOverridesSchema,
  tierSourceSchema,
  weaponSchema,
} from './schema';

export type { CollectionKey };

// Shared pieces
export type Spoiler = z.infer<typeof spoilerSchema>;
export type StatBlock = z.infer<typeof statBlockSchema>;
export type ObtainSource = z.infer<typeof obtainSourceSchema>;
export type ClassTier = z.infer<typeof classTierSchema>;
export type RecruitmentCondition = z.infer<typeof recruitmentConditionSchema>;
export type LearnsetEntry = z.infer<typeof learnsetEntrySchema>;

// Collection records.
// The schemas use `.passthrough()`, so records keep fields the schemas don't declare. The
// `*Extras` types describe the undeclared fields found in the bundled data; they are optional
// because records added through data edits are only checked against the schema.

/** The level and class a character's published base stats were recorded at. */
export interface StatsRecordedAt {
  level: number;
  class: string;
}

interface CharacterExtras {
  /** Rank-ability ids the character starts with or learns. */
  passives?: string[];
  baseStatBonuses?: StatBlock | null;
  skillRanksObserved?: string | null;
  baseStatsAt?: StatsRecordedAt;
  bloodmarks?: { name: string; crest: string; effect: string }[];
  /** Stats seen while the character is a guest on another route. */
  guestStats?: {
    stats: StatBlock;
    note: string;
    level?: number;
    bonuses?: StatBlock;
    at: StatsRecordedAt;
  };
}

interface ClassExtras {
  unlockItem?: string;
  /** Stat -> source -> growth, where sources disagree. */
  growthConflicts?: Record<string, Record<string, number>> | null;
}

interface WeaponExtras {
  secondaryRank?: string;
  enemyOnly?: boolean;
}

interface SpellExtras {
  sourceSkillLabel?: string;
  /** Source -> the values that source reports, where sources disagree. */
  conflicts?: Record<string, Record<string, number | string | null>>;
}

interface CombatArtExtras {
  kind?: 'combatArt' | 'supportArt';
  sourceStatus?: string;
}

interface BlazeArtExtras {
  usedBy?: string[];
  kind?: 'gaugeAbility';
}

/** A paired ability a mount grants at a given bond level. */
export interface MountAbility {
  name: string;
  effect: string;
  bond: number;
}

interface MountExtras {
  statBonusNote?: string;
  ridingSkill?: string;
  preferredFood?: string;
  obtain?: string;
  usedByClasses?: string[] | null;
  usedByClassesNote?: string;
  abilities?: MountAbility[];
  growthNote?: string;
}

interface ItemExtras {
  price?: number | null;
  uses?: number | null;
}

interface ShopExtras {
  type?: 'exchange';
  notes?: string;
  source?: string;
}

export type Route = z.infer<typeof routeSchema>;
export type Character = z.infer<typeof characterSchema> & CharacterExtras;
export type GameClass = z.infer<typeof classSchema> & ClassExtras;
export type Weapon = z.infer<typeof weaponSchema> & WeaponExtras;
export type Spell = z.infer<typeof spellSchema> & SpellExtras;
export type CombatArt = z.infer<typeof combatArtSchema> & CombatArtExtras;
export type Ability = z.infer<typeof abilitySchema>;
export type BlazeArt = z.infer<typeof blazeArtSchema> & BlazeArtExtras;
export type Mount = z.infer<typeof mountSchema> & MountExtras;
export type Item = z.infer<typeof itemSchema> & ItemExtras;
export type Shop = z.infer<typeof shopSchema> & ShopExtras;
export type Quest = z.infer<typeof questSchema>;
export type SupportPair = z.infer<typeof supportPairSchema>;
export type Gift = z.infer<typeof giftSchema>;
export type Deadline = z.infer<typeof deadlineSchema>;
export type Missable = z.infer<typeof missableSchema>;

/** Record type of each collection, keyed like `GameData`. */
export interface CollectionRecords {
  routes: Route;
  characters: Character;
  classes: GameClass;
  weapons: Weapon;
  spells: Spell;
  combatArts: CombatArt;
  abilities: Ability;
  blazeArts: BlazeArt;
  mounts: Mount;
  items: Item;
  shops: Shop;
  quests: Quest;
  supports: SupportPair;
  gifts: Gift;
  deadlines: Deadline;
  missables: Missable;
}

/** Any record of any collection. */
export type GameRecord = CollectionRecords[CollectionKey];

// Standalone files
export type Meta = z.infer<typeof metaSchema>;
export type StatDefinition = z.infer<typeof statDefinitionSchema>;
export type SkillDefinition = z.infer<typeof skillDefinitionSchema>;
export type Manifest = z.infer<typeof manifestSchema>;
export type PartRules = z.infer<typeof partRulesSchema>;
export type PartRule = PartRules['parts'][number];
export type Rules = z.infer<typeof rulesSchema>;
export type TierLetter = z.infer<typeof tierLetterSchema>;
export type TierSource = z.infer<typeof tierSourceSchema>;
export type TierSourceEntry = TierSource['entries'][number];
export type BestClassVote = TierSource['bestClassVotes'][number];
export type TierOverride = z.infer<typeof tierOverrideSchema>;
export type TierOverrides = z.infer<typeof tierOverridesSchema>;
export type ChangeSet = z.infer<typeof changeSetSchema>;

/** Record id -> path (relative to `data/`) of the file it lives in, per collection. */
export type FileIndex = Record<CollectionKey, Record<string, string>>;

/** Everything under `data/`, assembled into one object (see `assembleGameData`). */
export interface GameData {
  manifest: Manifest;
  partRules: PartRules;
  meta: Meta;
  routes: Route[];
  characters: Character[];
  classes: GameClass[];
  weapons: Weapon[];
  spells: Spell[];
  combatArts: CombatArt[];
  abilities: Ability[];
  blazeArts: BlazeArt[];
  mounts: Mount[];
  items: Item[];
  shops: Shop[];
  quests: Quest[];
  supports: SupportPair[];
  gifts: Gift[];
  deadlines: Deadline[];
  missables: Missable[];
  rules: Rules;
  tierSources: TierSource[];
  tierOverrides: TierOverrides;
  /** Which file each record lives in; used when exporting edited records. */
  files: FileIndex;
  changeSets: ChangeSet[];
}
