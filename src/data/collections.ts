/**
 * Registry of the record collections under `data/`: their labels, schemas, how records are
 * grouped into files and which fields reference other collections. Also applies the user's
 * in-app data edits on top of the bundled data and rebuilds the edited files for export.
 */
import type { z } from 'zod';
import type { CollectionKey } from './assemble';
import {
  abilitySchema,
  blazeArtSchema,
  characterSchema,
  classSchema,
  combatArtSchema,
  deadlineSchema,
  giftSchema,
  itemSchema,
  missableSchema,
  mountSchema,
  questSchema,
  routeSchema,
  shopSchema,
  spellSchema,
  supportPairSchema,
  weaponSchema,
} from './schema';
import type { CollectionRecords, GameData, GameRecord } from './types';

/**
 * How a collection's records are split into files: one file per record, or arrays grouped by
 * the value of a field. `groupBy: '_fixed:<name>'` puts every record in `<name>.json`.
 */
export type FileLayout = 'perRecord' | { groupBy: string };

/**
 * A field that holds ids of another collection. `path` is dot-separated; `*` matches every
 * array element or object value at that level (e.g. `learnset.*.*.spell`).
 */
export interface CollectionLink {
  path: string;
  to: CollectionKey;
}

type DefinitionFor<K extends CollectionKey> = {
  key: K;
  label: string;
  schema: z.ZodType<CollectionRecords[K], z.ZodTypeDef, unknown>;
  file: FileLayout;
  links?: CollectionLink[];
};

/** Description of one record collection. */
export type CollectionDefinition = { [K in CollectionKey]: DefinitionFor<K> }[CollectionKey];

/** Every editable collection, in display order. */
export const COLLECTIONS: CollectionDefinition[] = [
  {
    key: 'routes',
    label: 'Routes',
    schema: routeSchema,
    file: 'perRecord',
    links: [
      {
        path: 'routeLockedClasses.*',
        to: 'classes',
      },
      {
        path: 'alsoUnlockable.*',
        to: 'classes',
      },
      {
        path: 'part2Recruits.*',
        to: 'characters',
      },
    ],
  },
  {
    key: 'characters',
    label: 'Characters',
    schema: characterSchema,
    file: 'perRecord',
    links: [
      {
        path: 'startingClass',
        to: 'classes',
      },
      {
        path: 'routes.*',
        to: 'routes',
      },
      {
        path: 'recommendedPath.byTier.*.*',
        to: 'classes',
      },
      {
        path: 'learnset.*.*.spell',
        to: 'spells',
      },
      {
        path: 'learnset.*.*.art',
        to: 'combatArts',
      },
      {
        path: 'passives.*',
        to: 'abilities',
      },
    ],
  },
  {
    key: 'classes',
    label: 'Classes',
    schema: classSchema,
    file: 'perRecord',
    links: [
      {
        path: 'unlock.routes.*',
        to: 'routes',
      },
      {
        path: 'unlock.quests.*',
        to: 'quests',
      },
    ],
  },
  {
    key: 'weapons',
    label: 'Weapons',
    schema: weaponSchema,
    file: {
      groupBy: 'type',
    },
    links: [
      {
        path: 'prf',
        to: 'characters',
      },
    ],
  },
  {
    key: 'spells',
    label: 'Spells',
    schema: spellSchema,
    file: {
      groupBy: 'school',
    },
  },
  {
    key: 'combatArts',
    label: 'Combat arts',
    schema: combatArtSchema,
    file: {
      groupBy: 'skill',
    },
  },
  {
    key: 'abilities',
    label: 'Rank abilities',
    schema: abilitySchema,
    file: {
      groupBy: '_fixed:rankAbilities',
    },
  },
  {
    key: 'blazeArts',
    label: 'Blaze Arts',
    schema: blazeArtSchema,
    file: {
      groupBy: 'character',
    },
    links: [
      {
        path: 'character',
        to: 'characters',
      },
    ],
  },
  {
    key: 'mounts',
    label: 'Mounts',
    schema: mountSchema,
    file: {
      groupBy: '_fixed:mounts',
    },
    links: [
      {
        path: 'uniqueOwner',
        to: 'characters',
      },
    ],
  },
  {
    key: 'items',
    label: 'Items',
    schema: itemSchema,
    file: {
      groupBy: 'kind',
    },
  },
  {
    key: 'shops',
    label: 'Shops',
    schema: shopSchema,
    file: {
      groupBy: '_fixed:shops',
    },
  },
  {
    key: 'quests',
    label: 'Quests',
    schema: questSchema,
    file: {
      groupBy: '_fixed:quests',
    },
    links: [
      {
        path: 'owner',
        to: 'characters',
      },
      {
        path: 'unlocksClasses.*',
        to: 'classes',
      },
      {
        path: 'unlocksCharacters.*',
        to: 'characters',
      },
      {
        path: 'routes.*',
        to: 'routes',
      },
    ],
  },
  {
    key: 'supports',
    label: 'Support pairs',
    schema: supportPairSchema,
    file: {
      groupBy: '_fixed:pairs',
    },
    links: [
      {
        path: 'a',
        to: 'characters',
      },
      {
        path: 'b',
        to: 'characters',
      },
    ],
  },
  {
    key: 'gifts',
    label: 'Gifts',
    schema: giftSchema,
    file: {
      groupBy: '_fixed:gifts',
    },
    links: [
      {
        path: 'likedBy.*',
        to: 'characters',
      },
      {
        path: 'dislikedBy.*',
        to: 'characters',
      },
    ],
  },
  {
    key: 'deadlines',
    label: 'Chapter deadlines',
    schema: deadlineSchema,
    file: {
      groupBy: 'route',
    },
  },
  {
    key: 'missables',
    label: 'Missables',
    schema: missableSchema,
    file: {
      groupBy: 'route',
    },
    links: [
      {
        path: 'characters.*',
        to: 'characters',
      },
    ],
  },
];

/** Path (relative to `data/`) of the file a record belongs in. */
function recordFilePath(collection: CollectionDefinition, record: GameRecord): string {
  if (collection.file === 'perRecord') return `${collection.key}/${record.id}.json`;
  const groupBy = collection.file.groupBy;
  return groupBy.startsWith('_fixed:')
    ? `${collection.key}/${groupBy.slice(7)}.json`
    : `${collection.key}/${String(record[groupBy] ?? 'misc')}.json`;
}

/** User edits: collection key -> record id -> new record, or `null` to delete the record. */
export type DataEdits = Record<string, Record<string, unknown>>;

/** An edited record that failed schema validation and was skipped. */
export interface DataEditProblem {
  type: string;
  id: string;
  message: string;
}

/**
 * Apply the user's data edits on top of `data`. Each edited record is validated with its
 * collection's schema; invalid ones are skipped and reported in `problems`. New records are
 * appended and assigned the file they would be saved in.
 */
export function applyDataEdits(
  data: GameData,
  edits: DataEdits | undefined,
): { data: GameData; problems: DataEditProblem[] } {
  const problems: DataEditProblem[] = [];
  if (!edits || !Object.keys(edits).length) {
    return { data, problems };
  }
  const edited: GameData = { ...data, files: { ...data.files } };
  for (const [collectionKey, recordEdits] of Object.entries(edits)) {
    const collection = COLLECTIONS.find((candidate) => candidate.key === collectionKey);
    if (!collection) continue;
    const key = collection.key;
    let records: GameRecord[] = [...(data[key] ?? [])];
    edited.files[key] = { ...(data.files[key] ?? {}) };
    for (const [id, recordEdit] of Object.entries(recordEdits)) {
      const index = records.findIndex((record) => record.id === id);
      if (recordEdit === null) {
        if (index >= 0) records.splice(index, 1);
        continue;
      }
      const result = collection.schema.safeParse(recordEdit);
      if (!result.success) {
        problems.push({
          type: collectionKey,
          id,
          message: result.error.issues
            .slice(0, 3)
            .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
            .join('; '),
        });
        continue;
      }
      if (index >= 0) {
        records[index] = result.data;
      } else {
        records = [...records, result.data];
        edited.files[key][id] = recordFilePath(collection, result.data);
      }
    }
    (edited as Record<CollectionKey, GameRecord[]>)[key] = records;
  }
  return { data: edited, problems };
}

/**
 * Rebuild the contents of every data file touched by `edits`, keyed by path relative to
 * `data/`. Per-record files map to the record (or `null` if it was deleted); grouped files
 * map to the full array of records they now contain.
 */
export function buildEditedFiles(
  bundled: GameData,
  edited: GameData,
  edits: DataEdits,
): Record<string, GameRecord | GameRecord[] | null> {
  const output: Record<string, GameRecord | GameRecord[] | null> = {};
  for (const collectionKey of Object.keys(edits)) {
    const collection = COLLECTIONS.find((candidate) => candidate.key === collectionKey);
    if (!collection) continue;
    const key = collection.key;
    const fileOf = (id: string) => bundled.files[key]?.[id] ?? edited.files[key]?.[id];
    const touchedFiles = new Set<string>();
    for (const id of Object.keys(edits[collectionKey])) {
      const file = fileOf(id);
      if (file) touchedFiles.add(file);
    }
    const records: GameRecord[] = edited[key];
    for (const file of touchedFiles) {
      const recordsInFile = records.filter((record) => fileOf(record.id) === file);
      output[file] = collection.file === 'perRecord' ? (recordsInFile[0] ?? null) : recordsInFile;
    }
  }
  return output;
}

