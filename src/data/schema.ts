/**
 * Zod schemas for every game-data file under `data/`.
 *
 * They validate user data edits at runtime and define the record types in `./types`.
 * The bundled JSON itself is loaded without parsing (see `./assemble`).
 */
import { z } from 'zod';


/** A number that the data may leave unknown (`null`). */
export const nullableNumberSchema = z.number().nullable();

/** A string that the data may leave unknown (`null`). */
export const nullableStringSchema = z.string().nullable();

/** Marks a record as a spoiler until the player reaches the given part/route/chapter. */
export const spoilerSchema = z
  .object({
    part: z.number().int().min(1).max(3),
    route: z.string().optional(),
    chapter: z.number().optional(),
  })
  .optional();

/** Fields shared by every game-data record (identity, provenance, spoiler gating). */
const baseRecordShape = {
  id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'ids are lowercase slugs'),
  name: z.string(),
  sources: z.array(z.string()).default([]),
  verified: z.boolean().default(false),
  since: z.string().default('1.0.0'),
  changedIn: z.array(z.string()).optional(),
  dlc: z.string().optional(),
  spoiler: spoilerSchema,
  notes: nullableStringSchema.optional(),
  note: nullableStringSchema.optional(),
};

/** Stat id -> value, e.g. base stats, growths or class modifiers. */
export const statBlockSchema = z.record(z.string(), nullableNumberSchema);

/** One stat listed in `meta.json`. */
export const statDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  short: z.string().optional(),
  growth: z.boolean(),
  note: z.string().optional(),
});

/** One weapon/magic/movement skill listed in `meta.json`. */
export const skillDefinitionSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum(['weapon', 'magic', 'movement', 'other']),
  aliases: z.array(z.string()).default([]),
  ranked: z.boolean().optional(),
});

/** `data/meta.json`: the game's vocabularies (stats, skills, ranks, unit types, class tiers ...). */
export const metaSchema = z.object({
  stats: z.array(statDefinitionSchema),
  skills: z.array(skillDefinitionSchema),
  ranks: z.array(z.string()),
  weaponTypes: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      skill: z.string(),
    }),
  ),
  unitTypes: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      mounted: z.boolean().optional(),
      enemyOnly: z.boolean().optional(),
    }),
  ),
  difficulties: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      available: z.boolean(),
      default: z.boolean().optional(),
      note: z.string().optional(),
    }),
  ),
  classTiers: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      renown: nullableNumberSchema,
      license: z.string().optional(),
      part: z.number().optional(),
      note: z.string().optional(),
    }),
  ),
  classGroups: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
    }),
  ),
});

/** `data/manifest.json`: data/game versions, patch history and DLC list. */
export const manifestSchema = z.object({
  dataVersion: z.string(),
  gameVersion: z.string(),
  patches: z.array(
    z.object({
      version: z.string(),
      date: z.string(),
      note: z.string().optional(),
    }),
  ),
  dlc: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      date: z.string().optional(),
    }),
  ),
  generatedFrom: z.string().optional(),
});

/** `data/partRules.json`: per-part deployment limits, licenses and auto-leveling. */
export const partRulesSchema = z.object({
  parts: z.array(
    z
      .object({
        id: z.string(),
        name: z.string(),
        deploymentLimit: z
          .object({
            min: nullableNumberSchema,
            max: nullableNumberSchema,
            note: z.string().optional(),
          })
          .passthrough()
          .nullable(),
        licenses: z.record(z.string(), z.union([z.number(), z.string()])).nullable(),
        autoLevel: z.record(z.string(), z.number()).nullable(),
        chapters: z.array(z.string()).optional(),
      })
      .passthrough(),
  ),
  prologue: z.array(z.string()),
});

/** A story route (`data/routes/<id>.json`). */
export const routeSchema = z
  .object({
    ...baseRecordShape,
    lord: z.string(),
    obelisk: nullableStringSchema.optional(),
    chapters: z.array(
      z.object({
        part: z.number(),
        n: z.number(),
        name: z.string(),
      }),
    ),
    perks: z.array(z.string()),
    routeLockedClasses: z.array(z.string()),
    alsoUnlockable: z.array(z.string()).default([]),
    paralogues: z.array(z.string()).default([]),
    deployment: z.object({
      part1Chapter1: nullableNumberSchema.optional(),
      part2: nullableNumberSchema,
      part2Confirmed: z.boolean(),
    }),
    part2Recruits: z.array(z.string()).default([]),
  })
  .passthrough();

/** How a character is recruited on one route (`null` = not recruitable there). */
export const recruitmentConditionSchema = z
  .object({
    auto: z.boolean().optional(),
    supportLevel: nullableNumberSchema.optional(),
    renown: nullableNumberSchema.optional(),
    note: nullableStringSchema.optional(),
  })
  .passthrough()
  .nullable();

/** One thing a character learns at a skill rank (a spell, combat art or ability). */
export const learnsetEntrySchema = z
  .object({
    rank: z.string().nullable(),
    spell: z.string().optional(),
    art: z.string().optional(),
    ability: z.string().optional(),
    status: z.string().default('unmarked'),
    confirmedBy: z.array(z.string()).optional(),
    note: z.string().optional(),
  })
  .passthrough();

/** A playable or guest character (`data/characters/<id>.json`). */
export const characterSchema = z
  .object({
    ...baseRecordShape,
    gender: z.enum(['male', 'female']).nullable(),
    size: z.enum(['normal', 'large']).nullable(),
    isGuest: z.boolean(),
    isFlameLord: z.boolean(),
    isProtagonist: z.boolean(),
    faction: nullableStringSchema,
    routes: z.array(z.string()),
    recruitment: z.record(z.string(), recruitmentConditionSchema).nullable(),
    laterRecruitment: z
      .object({
        part: nullableNumberSchema,
        text: z.string(),
      })
      .nullable(),
    startingClass: nullableStringSchema,
    startingClassName: nullableStringSchema,
    startingLevel: nullableNumberSchema,
    baseStats: statBlockSchema.nullable(),
    growths: statBlockSchema.nullable(),
    skills: z.object({
      strengths: z.array(z.string()).nullable(),
      weaknesses: z.array(z.string()).nullable(),
      budding: z.array(z.string()).nullable(),
    }),
    personalAbility: z
      .object({
        name: z.string(),
        effect: nullableStringSchema,
      })
      .nullable(),
    likes: z.array(z.string()).nullable(),
    canRide: z.boolean().nullable(),
    portrait: z
      .object({
        url: z.string().url(),
        file: z.string(),
        credit: z.string(),
        confirmed: z.boolean(),
      })
      .nullable(),
    role: nullableStringSchema,
    conflicts: z.unknown().optional(),
    learnset: z.record(z.string(), z.array(learnsetEntrySchema)),
    levelAbilities: z
      .array(
        z.object({
          name: z.string(),
          level: nullableNumberSchema,
          effect: nullableStringSchema,
        }),
      )
      .optional(),
    birthday: nullableStringSchema.optional(),
    recommendedPath: z
      .object({
        source: z.string(),
        url: z.string(),
        byTier: z.record(z.string(), z.array(z.string())),
      })
      .optional(),
    skillConflicts: nullableStringSchema.optional(),
  })
  .passthrough();

/** Class tier, from starting classes up to divine and enemy-only classes. */
export const classTierSchema = z.enum(['base', 'beginner', 'specialty', 'advanced', 'master', 'divine', 'enemy']);

/** A class (`data/classes/<id>.json`). */
export const classSchema = z
  .object({
    ...baseRecordShape,
    tier: classTierSchema,
    group: nullableStringSchema,
    unitTypes: z.array(z.string()),
    weaponSkills: z.record(z.string(), z.number().nullable()),
    otherSkills: z.record(z.string(), z.number().nullable()),
    abilities: z.array(
      z.object({
        name: z.string(),
        effect: nullableStringSchema,
      }),
    ),
    mastery: z
      .object({
        name: nullableStringSchema,
        effect: nullableStringSchema,
        requires: z.enum(['infantry', 'mounted']).nullable(),
        note: nullableStringSchema,
      })
      .nullable(),
    growthModifiers: statBlockSchema.nullable(),
    statModifiers: statBlockSchema.nullable(),
    movementModifier: nullableNumberSchema.optional(),
    exam: z
      .object({
        license: nullableStringSchema,
        renown: nullableNumberSchema,
        recommendedLevel: nullableNumberSchema,
        skillReqs: z.object({
          allOf: z.record(z.string(), z.string()),
          anyOf: z.record(z.string(), z.string()),
        }),
        note: nullableStringSchema,
      })
      .nullable(),
    restrictions: z.object({
      gender: z.enum(['male', 'female']).nullable(),
      size: nullableStringSchema,
      singleHolder: z.boolean(),
      note: nullableStringSchema,
    }),
    unlock: z.object({
      routes: z.array(z.string()),
      quests: z.array(z.string()),
      note: nullableStringSchema,
    }),
    canMount: z.boolean().nullable().optional(),
    enemyOnly: z.boolean(),
    keyStats: z.record(z.string(), z.number()).nullable(),
  })
  .passthrough();

/** One way to obtain a weapon or item. */
export const obtainSourceSchema = z.object({
  type: z.string(),
  where: z.string(),
});

/** A weapon (`data/weapons/<type>.json`). */
export const weaponSchema = z
  .object({
    ...baseRecordShape,
    type: z.string(),
    rank: nullableStringSchema,
    might: nullableNumberSchema,
    hit: nullableNumberSchema,
    crit: nullableNumberSchema,
    weight: nullableNumberSchema,
    range: nullableStringSchema,
    uses: nullableNumberSchema,
    price: nullableNumberSchema.optional(),
    curse: nullableNumberSchema.optional(),
    effects: z.array(z.string()),
    prf: nullableStringSchema.optional(),
    obtain: z.array(obtainSourceSchema),
  })
  .passthrough();

/** A white or black magic spell (`data/spells/<school>.json`). */
export const spellSchema = z
  .object({
    ...baseRecordShape,
    school: z.enum(['whiteMagic', 'blackMagic']),
    category: z.enum(['attack', 'heal', 'utility', 'staff']).nullable(),
    might: nullableNumberSchema,
    healAmount: nullableNumberSchema.optional(),
    hit: nullableNumberSchema,
    crit: nullableNumberSchema,
    weight: nullableNumberSchema,
    range: nullableStringSchema,
    uses: nullableNumberSchema,
    effect: nullableStringSchema,
  })
  .passthrough();

/** A combat art (`data/combatArts/<skill>.json`). */
export const combatArtSchema = z
  .object({
    ...baseRecordShape,
    skill: z.string(),
    might: nullableNumberSchema,
    hit: nullableNumberSchema,
    avoid: nullableNumberSchema,
    crit: nullableNumberSchema,
    range: nullableStringSchema,
    durabilityCost: nullableNumberSchema,
    effect: nullableStringSchema,
  })
  .passthrough();

/** A rank ability (`data/abilities/rankAbilities.json`). */
export const abilitySchema = z
  .object({
    ...baseRecordShape,
    skill: nullableStringSchema,
    rank: nullableStringSchema,
    effect: nullableStringSchema,
    kind: z.enum(['skill']).default('skill'),
    group: z.string().default('general'),
    groupInferred: z.boolean().default(false),
    unitType: z.enum(['infantry', 'cavalry', 'flying', 'armored']).nullable().default(null),
  })
  .passthrough();

/** A Blaze Art (`data/blazeArts/<character>.json`). */
export const blazeArtSchema = z
  .object({
    ...baseRecordShape,
    character: z.string().nullable(),
    blazeCost: nullableNumberSchema.optional(),
    requiredGauge: nullableNumberSchema.optional(),
    range: nullableStringSchema.optional(),
    effect: nullableStringSchema,
    unlock: nullableStringSchema.optional(),
  })
  .passthrough();

/** A mount (`data/mounts/mounts.json`). */
export const mountSchema = z
  .object({
    ...baseRecordShape,
    family: nullableStringSchema,
    statBonuses: statBlockSchema.nullable(),
    growthBonuses: statBlockSchema.nullable(),
    uniqueOwner: nullableStringSchema,
    part3Only: z.boolean().nullable(),
    sizeLimit: nullableStringSchema,
  })
  .passthrough();

/** A consumable or other item (`data/items/<kind>.json`). */
export const itemSchema = z
  .object({
    ...baseRecordShape,
    kind: z.string(),
    effect: nullableStringSchema,
    obtain: z.array(obtainSourceSchema).default([]),
  })
  .passthrough();

/** A shop and what it sells (`data/shops/shops.json`). */
export const shopSchema = z
  .object({
    id: z.string(),
    route: z.string(),
    chapterOrLocation: z.string(),
    sells: z.array(z.string()),
  })
  .passthrough();

/** A quest or paralogue (`data/quests/quests.json`). */
export const questSchema = z
  .object({
    ...baseRecordShape,
    type: z.enum(['paralogue', 'classUnlock', 'recruitment', 'other']),
    routes: z.array(z.string()),
    owner: nullableStringSchema,
    unlocksClasses: z.array(z.string()),
    unlocksCharacters: z.array(z.string()),
    rewards: z.array(z.string()),
    missable: z.boolean().nullable(),
  })
  .passthrough();

/** A support pair between characters `a` and `b` (`data/supports/pairs.json`). */
export const supportPairSchema = z
  .object({
    ...baseRecordShape,
    a: z.string(),
    b: z.string(),
    maxLevel: nullableStringSchema,
    pairedEnding: z.boolean().nullable(),
  })
  .passthrough();

/** A gift and which characters like or dislike it (`data/gifts/gifts.json`). */
export const giftSchema = z
  .object({
    ...baseRecordShape,
    category: nullableStringSchema,
    obtain: nullableStringSchema,
    price: nullableNumberSchema,
    likedBy: z.array(z.string()),
    dislikedBy: z.array(z.string()),
    uncertainFor: z.array(z.string()).default([]),
  })
  .passthrough();

/** The in-game date by which a chapter must be played (`data/deadlines/<route>.json`). */
export const deadlineSchema = z
  .object({
    ...baseRecordShape,
    route: z.string(),
    chapter: z.number().int(),
    freeFrom: nullableStringSchema,
    date: nullableStringSchema,
  })
  .passthrough();

/** Something the player can permanently miss (`data/missables/<route>.json`). */
export const missableSchema = z
  .object({
    ...baseRecordShape,
    route: z.string(),
    part: z.number().int().min(1).max(3),
    chapter: nullableNumberSchema,
    kind: z.enum(['recruit', 'quest', 'item', 'paralogue', 'blazeArt', 'choice', 'other']),
    howToAvoid: z.string(),
    consequence: nullableStringSchema,
    characters: z.array(z.string()).default([]),
  })
  .passthrough();

/** Source list shared by the sections of `rules.json`. */
const rulesSourcesShape = {
  sources: z.array(z.string()).default([]),
};

/** `data/rules.json`: game mechanics (supports, calendar, combat formulas, loadout, mounts). */
export const rulesSchema = z.object({
  support: z.object({
    summary: z.string(),
    levels: z.array(z.string()),
    carriesBetweenRoutes: z.boolean().nullable(),
    raisedBy: z.array(
      z.object({
        activity: z.string(),
        effect: z.string(),
      }),
    ),
    ...rulesSourcesShape,
  }),
  calendar: z.object({
    summary: z.string(),
    turnsPerDay: nullableNumberSchema,
    activities: z.array(
      z.object({
        name: z.string(),
        effect: z.string(),
      }),
    ),
    ...rulesSourcesShape,
  }),
  giftPrefs: z.array(
    z.object({
      character: z.string(),
      likes: z.array(z.string()),
      dislikes: z.array(z.string()),
      source: z.string(),
    }),
  ),
  combat: z.object({
    formulas: z.array(
      z.object({
        id: z.string(),
        formula: z.string(),
        confirmed: z.boolean(),
        note: nullableStringSchema,
        source: z.string(),
      }),
    ),
    effectiveness: z.array(
      z.object({
        against: z.string(),
        multiplier: nullableNumberSchema,
        weapons: z.array(z.string()),
        source: z.string(),
      }),
    ),
  }),
  loadout: z.object({
    abilitySlots: nullableNumberSchema,
    combatArtSlots: nullableNumberSchema,
    rules: z.array(
      z.object({
        rule: z.string(),
        source: z.string(),
      }),
    ),
    restricted: z.array(
      z.object({
        name: z.string(),
        restriction: z.string(),
        note: nullableStringSchema,
        source: z.string(),
      }),
    ),
  }),
  mounts: z.object({
    summary: z.string(),
    maxOwned: nullableNumberSchema,
    carriesOver: nullableStringSchema,
    rules: z.array(
      z.object({
        rule: z.string(),
        source: z.string(),
      }),
    ),
  }),
  notes: z.array(z.string()).default([]),
});

/** A tier-list letter grade: S, A, B, C, D or F, optionally with + or -. */
export const tierLetterSchema = z.string().regex(/^(S|A|B|C|D|F)[+-]?$/);

/** A published tier list (`data/tier-sources/<id>.json`). */
export const tierSourceSchema = z.object({
  id: z.string(),
  site: z.string(),
  url: z.string(),
  date: nullableStringSchema,
  kind: z.enum(['class', 'character']),
  focus: z.enum(['overall', 'magic']).default('overall'),
  weight: z.number().min(0).max(1),
  enabled: z.boolean(),
  difficulty: nullableStringSchema,
  phase: nullableStringSchema,
  gameVersion: nullableStringSchema,
  notes: nullableStringSchema,
  entries: z.array(
    z.object({
      name: z.string(),
      ids: z.array(z.string()),
      letter: tierLetterSchema,
    }),
  ),
  bestClassVotes: z.array(
    z.object({
      character: z.string(),
      classes: z.array(z.string()),
      text: z.string(),
    }),
  ),
});

/** A manual tier adjustment in points (0-5) with an optional explanation. */
export const tierOverrideSchema = z.object({
  points: z.number().min(0).max(5),
  note: z.string().default(''),
});

/** `data/tierOverrides.json`: manual adjustments for classes, characters and class fit. */
export const tierOverridesSchema = z.object({
  classes: z.record(z.string(), tierOverrideSchema),
  characters: z.record(z.string(), tierOverrideSchema),
  fit: z.record(z.string(), tierOverrideSchema),
});

/** One entry of `data/changeSets.json`: record changes introduced by a game version. */
export const changeSetSchema = z.object({
  version: z.string(),
  date: z.string(),
  note: z.string().optional(),
  changes: z.array(
    z.object({
      type: z.string(),
      id: z.string(),
      set: z.record(z.string(), z.unknown()).optional(),
      add: z.record(z.string(), z.unknown()).optional(),
      remove: z.boolean().optional(),
    }),
  ),
});

