/**
 * Tool definitions (name, description, JSON input schema) that the assistant model sees,
 * plus the vocabularies (stats, skills, entry kinds) the schemas and tools share.
 */
import type { JsonSchema, ToolDefinition } from './types';

/** Stat keys accepted in growth filters and enemy stat blocks. */
export const STAT_KEYS = ['hp', 'str', 'mag', 'spd', 'dex', 'def', 'res', 'lck', 'cha', 'bld'];

/** Weapon, magic and movement skills a character can be strong or weak in. */
export const SKILL_KEYS = [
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
];

/** Record kinds that `get_entry` can look up. */
export const ENTRY_KINDS = ['spell', 'art', 'weapon', 'item', 'ability', 'quest', 'gift'];

/** Schema for an object of non-negative integer stats, optionally capped at `maximum`. */
const statBlockInputSchema = (description: string, maximum?: number): JsonSchema => ({
  type: 'object',
  description,
  properties: Object.fromEntries(
    STAT_KEYS.map((stat): [string, JsonSchema] => [
      stat,
      {
        type: 'integer',
        minimum: 0,
        ...(maximum ? { maximum } : {}),
      },
    ]),
  ),
  additionalProperties: false,
});

/** Every tool the assistant can call, in the order they are offered to the model. */
export const ASSISTANT_TOOLS: ToolDefinition[] = [
  {
    name: 'get_my_playthrough',
    description:
      "The player's active playthrough: route, part and chapter, Renown, difficulty and mode, recruited units with current class, level, certified and mastered classes, fallen units, the saved team and finished Part I routes. Call this first for anything about 'my' units, team or progress, or when the answer depends on route or chapter.",
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'search_game_data',
    description:
      "Fuzzy search across characters, classes, spells, combat arts, weapons, items, abilities, quests and gifts. Use it to turn a name the player typed (typos, nicknames) into an id before calling a get_* tool. Returns id, kind, name and a one-line hint only. Records past the player's progress are left out.",
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: "Name or keywords, e.g. 'swordmaster' or 'bolganone'.",
        },
        kinds: {
          type: 'array',
          items: {
            type: 'string',
            enum: ['character', 'class', ...ENTRY_KINDS],
          },
          description: 'Optional. Limit to these kinds.',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 15,
          default: 8,
        },
      },
      required: ['query'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_character',
    description:
      'One character: base stats, growths, skill strengths and weaknesses, personal ability, recruitment on the active route, spell-list ratings, spell/art learnset, liked gifts, supports, sources and verified flag. If recruited, also their level, class, ranks and recorded stats from the playthrough. Use an id from search_game_data.',
    inputSchema: {
      type: 'object',
      properties: {
        characterId: {
          type: 'string',
          description: "e.g. 'alexandra'",
        },
      },
      required: ['characterId'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_class',
    description:
      'One class: tier, unit types, weapon and skill boosts, class abilities, mastery ability, growth modifiers, unlock (exam, License, Renown, routes), sources and verified flag.',
    inputSchema: {
      type: 'object',
      properties: {
        classId: {
          type: 'string',
          description: "e.g. 'swordmaster', 'war-monk'",
        },
      },
      required: ['classId'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_entry',
    description:
      "A spell, combat art, weapon, item, ability, quest or gift. Spells and arts also list who learns them, at which rank and on which routes. Quests include what they unlock and whether they're missable on the active route.",
    inputSchema: {
      type: 'object',
      properties: {
        kind: {
          type: 'string',
          enum: [...ENTRY_KINDS],
        },
        id: {
          type: 'string',
          description: "e.g. 'bolganone', 'iron-sword'",
        },
      },
      required: ['kind', 'id'],
      additionalProperties: false,
    },
  },
  {
    name: 'find_units',
    description:
      "Filter characters by criteria for 'who' questions: strong with spears, learns a spell, can ride, still recruitable on this route. Filters are ANDed. Returns short rows (id, name, reasons), not full records.",
    inputSchema: {
      type: 'object',
      properties: {
        scope: {
          type: 'string',
          enum: ['my_roster', 'recruitable_on_route', 'all_available'],
          description:
            'my_roster = recruited; recruitable_on_route = not yet recruited but on the active route; all_available = everyone in spoiler range.',
          default: 'all_available',
        },
        strongIn: {
          type: 'array',
          items: {
            type: 'string',
            enum: [...SKILL_KEYS],
          },
        },
        notWeakIn: {
          type: 'array',
          items: {
            type: 'string',
            enum: [...SKILL_KEYS],
          },
        },
        learnsSpellOrArt: {
          type: 'string',
          description: 'Spell or combat art id.',
        },
        minGrowth: statBlockInputSchema('Minimum growth rates, e.g. { "spd": 50 }.', 100),
        canRide: {
          type: 'boolean',
        },
        excludeFallen: {
          type: 'boolean',
          default: true,
        },
        includeGuests: {
          type: 'boolean',
          default: false,
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 20,
          default: 10,
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'rank_units_for_class',
    description:
      "Ranks units for a class with the app's fit scoring (growths with class modifiers, skill strengths, weighted tier-list votes and the player's own overrides). Returns a score out of 5, grade, reasons and best-class votes. Use this instead of judging fit yourself.",
    inputSchema: {
      type: 'object',
      properties: {
        classId: {
          type: 'string',
        },
        scope: {
          type: 'string',
          enum: ['my_roster', 'all_available'],
          default: 'my_roster',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 15,
          default: 5,
        },
      },
      required: ['classId'],
      additionalProperties: false,
    },
  },
  {
    name: 'check_team',
    description:
      "Runs the app's team analyzer on units in their planned (else current) class: weapon and role coverage, effective-damage answers, movement mix, gaps, and roster units that would close a gap. Omit unitIds to check the team saved in the playthrough.",
    inputSchema: {
      type: 'object',
      properties: {
        unitIds: {
          type: 'array',
          items: {
            type: 'string',
          },
          maxItems: 14,
          description: 'Character ids. Omit to use the saved team.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'simulate_combat',
    description:
      "Runs the app's damage calculator for one exchange: damage, hit, crit, attack speed, who doubles, kill chance (no crits). Uses the player's recorded stats for roster units, else base stats. Some formulas are borrowed from Three Houses and unconfirmed; the result lists them.",
    inputSchema: {
      type: 'object',
      properties: {
        attacker: {
          type: 'object',
          properties: {
            characterId: {
              type: 'string',
            },
            weaponOrSpellId: {
              type: 'string',
            },
            classId: {
              type: 'string',
              description: 'Optional. Defaults to their current class.',
            },
          },
          required: ['characterId', 'weaponOrSpellId'],
          additionalProperties: false,
        },
        defender: {
          type: 'object',
          description: 'A character, or a generic enemy with explicit stats.',
          properties: {
            characterId: {
              type: 'string',
            },
            classId: {
              type: 'string',
            },
            stats: statBlockInputSchema('Enemy stats when not a character.'),
            weaponOrSpellId: {
              type: 'string',
            },
            unitTypes: {
              type: 'array',
              items: {
                type: 'string',
                enum: ['infantry', 'cavalry', 'flying', 'armored', 'beast', 'monster', 'undead'],
              },
            },
          },
          additionalProperties: false,
        },
        distance: {
          type: 'integer',
          enum: [1, 2],
          default: 1,
        },
      },
      required: ['attacker', 'defender'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_gift_suggestions',
    description:
      "Gifts a character likes and dislikes (from the gift data), plus their support partners and any paired ending. Only lists what's within the player's progress.",
    inputSchema: {
      type: 'object',
      properties: {
        characterId: {
          type: 'string',
        },
      },
      required: ['characterId'],
      additionalProperties: false,
    },
  },
];
