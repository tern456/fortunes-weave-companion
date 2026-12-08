/**
 * Builds the in-memory `GameData` object from the JSON files under `data/`.
 *
 * The same function is used by the app (files come from Vite's
 * `import.meta.glob`) and by Node scripts/tests (files read with `fs`), so the
 * app and the validator always see identical data.
 *
 * Layout of `data/`:
 * - `<collection>/<id>.json`     one record per file (routes, characters, classes)
 * - `<collection>/<group>.json`  an array of records (weapons by type, etc.)
 * - `tier-sources/<id>.json`     one published tier list per file
 * - `<name>.json`                standalone objects (manifest, meta, rules, ...)
 *
 * Records keep the order of their files (sorted by path), then the order inside
 * each file, which is how the app lists them.
 */

import type { GameData } from './types';

/** Collections stored as records, in the order they appear in `GameData`. */
export const COLLECTION_KEYS = [
  'routes',
  'characters',
  'classes',
  'weapons',
  'spells',
  'combatArts',
  'abilities',
  'blazeArts',
  'mounts',
  'items',
  'shops',
  'quests',
  'supports',
  'gifts',
  'deadlines',
  'missables',
] as const;

export type CollectionKey = (typeof COLLECTION_KEYS)[number];

/** Raw file contents keyed by path relative to `data/`, e.g. `characters/mu.json`. */
export type DataFiles = Record<string, unknown>;

type WithId = { id: string };

type TierSourceFile = { date: string | null; id: string };

/** Sort tier sources newest first (undated last) so freshly added lists show at the top. */
function compareTierSources(a: TierSourceFile, b: TierSourceFile) {
  return (b.date ?? '').localeCompare(a.date ?? '') || a.id.localeCompare(b.id);
}

/**
 * Group the raw JSON files into `GameData`. The JSON is trusted as-is (not parsed with the
 * schemas), so the result is cast once at the end.
 */
export function assembleGameData(files: DataFiles): GameData {
  const paths = Object.keys(files).sort();
  const single = (name: string) => {
    if (!(`${name}.json` in files)) throw new Error(`data/${name}.json is missing`);
    return files[`${name}.json`];
  };

  const collections = {} as Record<CollectionKey, WithId[]>;
  const fileIndex = {} as Record<CollectionKey, Record<string, string>>;
  for (const key of COLLECTION_KEYS) {
    collections[key] = [];
    fileIndex[key] = {};
    for (const path of paths.filter((p) => p.startsWith(`${key}/`))) {
      const content = files[path];
      const records = (Array.isArray(content) ? content : [content]) as WithId[];
      for (const record of records) {
        collections[key].push(record);
        fileIndex[key][record.id] = path;
      }
    }
  }

  const tierSources = paths
    .filter((p) => p.startsWith('tier-sources/'))
    .map((p) => files[p] as TierSourceFile)
    .sort(compareTierSources);

  const gameData = {
    manifest: single('manifest'),
    partRules: single('partRules'),
    meta: single('meta'),
    ...collections,
    rules: single('rules'),
    tierSources,
    tierOverrides: single('tierOverrides'),
    /** Which file each record lives in; used when exporting edited records. */
    files: fileIndex,
    changeSets: single('changeSets'),
  };
  return gameData as unknown as GameData;
}
