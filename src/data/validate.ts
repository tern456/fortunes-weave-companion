/**
 * Data integrity checks for the JSON under `data/`.
 *
 * `validateDataFiles` takes the raw file map (path relative to `data/` -> parsed JSON, as
 * produced by `readDataDir` or Vite's glob) and returns every problem found. It never throws on
 * bad data, so it works on partial in-memory fixtures as well as the full data set.
 *
 * Errors are things the app gets wrong if left alone (schema failures, dangling references,
 * duplicate ids, misconfigured tier sources). Warnings are suspicious but possibly legitimate
 * (duplicate names, implausible numbers, undated tier sources).
 */
import type { z } from 'zod';
import { COLLECTION_KEYS, type CollectionKey, type DataFiles } from './assemble';
import { COLLECTIONS, type CollectionDefinition } from './collections';
import {
  changeSetSchema,
  manifestSchema,
  metaSchema,
  partRulesSchema,
  rulesSchema,
  tierLetterSchema,
  tierOverridesSchema,
  tierSourceSchema,
} from './schema';

export type ValidationLevel = 'error' | 'warning';

/** One problem found in the data. */
export interface ValidationIssue {
  level: ValidationLevel;
  /** Path relative to `data/`, e.g. `characters/mu.json`. */
  file: string;
  /** Id of the record the problem is in, or null for file-level problems. */
  recordId: string | null;
  /** Dot-separated path inside the record (or file), e.g. `learnset.blackMagic.0.spell`. */
  path: string;
  message: string;
}

/** The slug rule every record id follows (same regex as the schemas). */
export const ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;

/** Look-alike wiki sites whose tier lists must never count towards the consensus. */
export const LOOKALIKE_TIER_SITES = [
  'fireemblemfortunesweave.wiki',
  'fortunesweavewiki.wiki',
  'fire-emblem-fortunes-weave.wiki',
];

/** Standalone (non-collection) files at the top of `data/` and their schemas. */
const STANDALONE_FILES: Record<string, z.ZodTypeAny> = {
  'manifest.json': manifestSchema,
  'meta.json': metaSchema,
  'partRules.json': partRulesSchema,
  'rules.json': rulesSchema,
  'tierOverrides.json': tierOverridesSchema,
  'changeSets.json': changeSetSchema.array(),
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_DAY = /^(\d{1,2})\/(\d{1,2})$/;

type Json = unknown;
type Obj = Record<string, Json>;

const isObj = (value: Json): value is Obj =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const asArray = (value: Json): Json[] => (Array.isArray(value) ? value : []);
const asObj = (value: Json): Obj => (isObj(value) ? value : {});
const isNum = (value: Json): value is number => typeof value === 'number' && Number.isFinite(value);

/** Whether `text` is a real calendar date in `YYYY-MM-DD` form. */
function isIsoDate(text: string): boolean {
  if (!ISO_DATE.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

/**
 * Every value reached by a dot path with `*` wildcards (`*` = each array element or object
 * value), with its concrete path. Missing / null segments yield nothing.
 */
export function resolvePath(value: Json, path: string): { path: string; value: Json }[] {
  let current: { path: string; value: Json }[] = [{ path: '', value }];
  for (const segment of path.split('.')) {
    const next: { path: string; value: Json }[] = [];
    for (const { path: at, value: node } of current) {
      const join = (key: string | number) => (at ? `${at}.${key}` : String(key));
      if (segment === '*') {
        if (Array.isArray(node)) node.forEach((child, index) => next.push({ path: join(index), value: child }));
        else if (isObj(node)) Object.entries(node).forEach(([key, child]) => next.push({ path: join(key), value: child }));
      } else if (isObj(node) && segment in node) {
        next.push({ path: join(segment), value: node[segment] });
      } else if (Array.isArray(node) && /^\d+$/.test(segment) && Number(segment) < node.length) {
        next.push({ path: join(segment), value: node[Number(segment)] });
      }
    }
    current = next;
  }
  return current.filter((entry) => entry.value !== null && entry.value !== undefined);
}

/** A loaded record with where it came from. */
interface Located {
  file: string;
  record: Obj;
  index: number | null;
}

/** Validate the raw data files. Returns every issue found (empty = clean). */
export function validateDataFiles(files: DataFiles): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const add = (
    level: ValidationLevel,
    file: string,
    recordId: string | null,
    path: string,
    message: string,
  ) => issues.push({ level, file, recordId, path, message });
  const error = (file: string, id: string | null, path: string, message: string) =>
    add('error', file, id, path, message);
  const warn = (file: string, id: string | null, path: string, message: string) =>
    add('warning', file, id, path, message);

  const paths = Object.keys(files).sort();

  // ---------------------------------------------------------------- standalone files
  for (const [name, schema] of Object.entries(STANDALONE_FILES)) {
    if (!(name in files)) {
      error(name, null, '', 'required file is missing');
      continue;
    }
    const result = schema.safeParse(files[name]);
    if (!result.success) {
      for (const issue of result.error.issues.slice(0, 10)) {
        error(name, null, issue.path.join('.'), `schema: ${issue.message}`);
      }
    }
  }
  for (const path of paths) {
    const top = path.split('/')[0];
    if (!path.includes('/')) {
      if (!(path in STANDALONE_FILES)) warn(path, null, '', 'unknown top-level data file (not loaded by the app)');
    } else if (!(COLLECTION_KEYS as readonly string[]).includes(top) && top !== 'tier-sources') {
      warn(path, null, '', `unknown data folder "${top}" (not loaded by the app)`);
    }
  }

  // ---------------------------------------------------------------- collections
  const records = {} as Record<CollectionKey, Located[]>;
  const ids = {} as Record<CollectionKey, Set<string>>;
  for (const key of COLLECTION_KEYS) {
    records[key] = [];
    ids[key] = new Set();
    for (const path of paths.filter((p) => p.startsWith(`${key}/`))) {
      const content = files[path];
      if (Array.isArray(content)) {
        content.forEach((record, index) => {
          if (isObj(record)) records[key].push({ file: path, record, index });
          else error(path, null, String(index), 'record is not an object');
        });
      } else if (isObj(content)) {
        records[key].push({ file: path, record: content, index: null });
      } else {
        error(path, null, '', 'file must contain a record object or an array of records');
      }
    }
  }

  for (const definition of COLLECTIONS) {
    checkCollection(definition, records[definition.key], ids[definition.key], error, warn);
  }

  // ---------------------------------------------------------------- vocabularies
  const meta = asObj(files['meta.json']);
  const idsOf = (list: Json) =>
    new Set(asArray(list).map((entry) => asObj(entry).id).filter((id): id is string => typeof id === 'string'));
  const stats = idsOf(meta.stats);
  const skills = idsOf(meta.skills);
  const ranks = new Set(asArray(meta.ranks).filter((rank): rank is string => typeof rank === 'string'));
  const weaponTypes = idsOf(meta.weaponTypes);
  const unitTypes = idsOf(meta.unitTypes);
  const classTiers = idsOf(meta.classTiers);
  const classGroups = idsOf(meta.classGroups);
  const difficulties = idsOf(meta.difficulties);

  const ROUTE_OR_ALL = new Set(['all']);
  type Target = CollectionKey | { name: string; values: Set<string> };
  const targetSet = (target: Target) => (typeof target === 'string' ? ids[target] : target.values);
  const targetName = (target: Target) => (typeof target === 'string' ? target : target.name);

  /** Check every value at `path` (in each record of `key`) is an id of one of `targets`. */
  const refs = (key: CollectionKey, path: string, targets: Target[], mode: 'values' | 'keys' = 'values') => {
    for (const { file, record } of records[key]) {
      refsIn(file, String(record.id ?? ''), record, path, targets, mode);
    }
  };
  const refsIn = (
    file: string,
    recordId: string | null,
    root: Json,
    path: string,
    targets: Target[],
    mode: 'values' | 'keys' = 'values',
  ) => {
    for (const hit of resolvePath(root, path)) {
      const checks: { path: string; value: Json }[] =
        mode === 'keys'
          ? Object.keys(asObj(hit.value)).map((k) => ({ path: hit.path ? `${hit.path}.${k}` : k, value: k }))
          : [hit];
      for (const check of checks) {
        if (typeof check.value !== 'string') {
          error(file, recordId, check.path, `expected an id string, got ${JSON.stringify(check.value)}`);
          continue;
        }
        if (!targets.some((target) => targetSet(target).has(check.value as string))) {
          error(
            file,
            recordId,
            check.path,
            `unknown ${mode === 'keys' ? 'key' : 'reference'} "${check.value}" (expected a ${targets.map(targetName).join(' or ')} id)`,
          );
        }
      }
    }
  };

  // Registry links.
  for (const definition of COLLECTIONS) {
    for (const link of definition.links ?? []) refs(definition.key, link.path, [link.to]);
  }

  const target = (name: string, values: Set<string>): Target => ({ name, values });
  const STAT = target('meta.stats', stats);
  const SKILL = target('meta.skills', skills);
  const RANK = target('meta.ranks', ranks);
  const ALL = target('"all"', ROUTE_OR_ALL);

  // References the registry doesn't list but the app relies on.
  refs('routes', 'lord', ['characters']);
  refs('characters', 'recruitment', ['routes'], 'keys');
  refs('characters', 'learnset', [SKILL], 'keys');
  refs('characters', 'learnset.*.*.ability', ['abilities']);
  refs('characters', 'learnset.*.*.rank', [RANK]);
  refs('characters', 'skills.*.*', [SKILL]);
  refs('characters', 'recommendedPath.byTier', [target('meta.classTiers', classTiers)], 'keys');
  for (const block of ['baseStats', 'growths', 'baseStatBonuses', 'guestStats.stats', 'guestStats.bonuses']) {
    refs('characters', block, [STAT], 'keys');
  }
  refs('classes', 'weaponSkills', [SKILL], 'keys');
  refs('classes', 'otherSkills', [SKILL], 'keys');
  refs('classes', 'exam.skillReqs.allOf', [SKILL], 'keys');
  refs('classes', 'exam.skillReqs.anyOf', [SKILL], 'keys');
  refs('classes', 'exam.skillReqs.*.*', [RANK]);
  refs('classes', 'unitTypes.*', [target('meta.unitTypes', unitTypes)]);
  refs('classes', 'group', [target('meta.classGroups', classGroups)]);
  for (const block of ['growthModifiers', 'statModifiers', 'keyStats', 'growthConflicts']) {
    refs('classes', block, [STAT], 'keys');
  }
  // Exam licenses are items named `<license>-license` (beginner, ..., elephant).
  const licenses = new Set([...ids.items].filter((id) => id.endsWith('-license')).map((id) => id.slice(0, -8)));
  refs('classes', 'exam.license', [target('license items (<x>-license)', licenses)]);
  refs('weapons', 'type', [target('meta.weaponTypes', weaponTypes)]);
  refs('weapons', 'rank', [RANK]);
  // `secondaryRank` is "<skill name or alias> <rank>", e.g. "Sword D".
  const skillLabels = new Map<string, string>();
  for (const skill of asArray(meta.skills).map(asObj)) {
    for (const label of [skill.name, ...asArray(skill.aliases)]) {
      if (typeof label === 'string') skillLabels.set(label.toLowerCase(), String(skill.id));
    }
  }
  for (const { file, record } of records.weapons) {
    if (record.secondaryRank == null) continue;
    const match = /^(.+) (\S+)$/.exec(String(record.secondaryRank));
    if (!match || !skillLabels.has(match[1].toLowerCase()) || !ranks.has(match[2])) {
      error(file, String(record.id), 'secondaryRank', `"${record.secondaryRank}" is not "<skill> <rank>" (meta.skills name/alias, meta.ranks)`);
    } else if (skillLabels.get(match[1].toLowerCase()) === record.type) {
      warn(file, String(record.id), 'secondaryRank', `secondary rank uses the weapon's own type`);
    }
  }
  refs('spells', 'school', [SKILL]);
  refs('abilities', 'skill', [SKILL]);
  refs('abilities', 'rank', [RANK]);
  refs('blazeArts', 'usedBy.*', ['characters']);
  refs('mounts', 'statBonuses', [STAT], 'keys');
  refs('mounts', 'growthBonuses', [STAT], 'keys');
  refs('shops', 'route', ['routes', ALL]);
  refs('shops', 'sells.*', ['weapons', 'items', 'spells']);
  refs('gifts', 'uncertainFor.*', ['characters']);
  refs('deadlines', 'route', ['routes']);
  refs('missables', 'route', ['routes', ALL]);
  for (const key of COLLECTION_KEYS) refs(key, 'spoiler.route', ['routes']);

  // Combat arts whose weapon type no source documents live under skill "unknown".
  for (const { file, record } of records.combatArts) {
    const skill = record.skill;
    if (skill === 'unknown') warn(file, String(record.id), 'skill', 'weapon skill not documented (skill "unknown")');
    else refsIn(file, String(record.id), record, 'skill', [SKILL]);
  }

  // Cross-record consistency.
  for (const { file, record } of records.gifts) {
    const liked = new Set(asArray(record.likedBy));
    asArray(record.dislikedBy).forEach((id, i) => {
      if (liked.has(id)) error(file, String(record.id), `dislikedBy.${i}`, `"${id}" both likes and dislikes this gift`);
    });
    asArray(record.uncertainFor).forEach((id, i) => {
      if (!liked.has(id)) warn(file, String(record.id), `uncertainFor.${i}`, `"${id}" is uncertain but not in likedBy (ignored by the app)`);
    });
  }
  const pairKeys = new Map<string, string>();
  for (const { file, record } of records.supports) {
    const id = String(record.id);
    if (record.a === record.b) error(file, id, 'b', 'a character cannot support themself');
    const key = [record.a, record.b].map(String).sort().join('|');
    const other = pairKeys.get(key);
    if (other) warn(file, id, '', `same pair as support "${other}"`);
    else pairKeys.set(key, id);
    if (record.maxLevel != null && !['C', 'B', 'A', 'S'].includes(String(record.maxLevel))) {
      error(file, id, 'maxLevel', `unknown support level "${record.maxLevel}" (C, B, A or S)`);
    }
  }
  for (const { file, record } of records.deadlines) {
    for (const field of ['date', 'freeFrom']) {
      const value = record[field];
      if (typeof value === 'string' && !isMonthDay(value)) {
        error(file, String(record.id), field, `"${value}" is not an in-game "M/D" date`);
      }
    }
  }

  // Standalone files that hold ids.
  const rules = asObj(files['rules.json']);
  refsIn('rules.json', null, rules, 'giftPrefs.*.character', ['characters']);
  const partRules = asObj(files['partRules.json']);
  refsIn('partRules.json', null, partRules, 'parts.*.deploymentLimit.byRoute', ['routes'], 'keys');
  asArray(partRules.parts).forEach((part, i) => {
    const limit = asObj(asObj(part).deploymentLimit);
    if (isNum(limit.min) && isNum(limit.max) && limit.min > limit.max) {
      warn('partRules.json', null, `parts.${i}.deploymentLimit`, `min ${limit.min} > max ${limit.max}`);
    }
  });
  const overrides = asObj(files['tierOverrides.json']);
  refsIn('tierOverrides.json', null, overrides, 'classes', ['classes'], 'keys');
  refsIn('tierOverrides.json', null, overrides, 'characters', ['characters'], 'keys');
  for (const key of Object.keys(asObj(overrides.fit))) {
    const [characterId, classId, extra] = key.split(':');
    if (extra !== undefined || !ids.characters.has(characterId) || !ids.classes.has(classId)) {
      error('tierOverrides.json', null, `fit.${key}`, `fit override key must be "<character id>:<class id>" of existing records`);
    }
  }
  asArray(files['changeSets.json']).forEach((set, i) => {
    asArray(asObj(set).changes).forEach((change, j) => {
      const { type, id, add: added } = asObj(change);
      const at = `${i}.changes.${j}`;
      if (!(COLLECTION_KEYS as readonly string[]).includes(String(type))) {
        error('changeSets.json', null, `${at}.type`, `unknown collection "${type}"`);
      } else if (!added && !ids[type as CollectionKey].has(String(id))) {
        error('changeSets.json', null, `${at}.id`, `unknown ${type} id "${id}"`);
      }
    });
  });

  // ---------------------------------------------------------------- tier sources
  checkTierSources(files, paths, ids, difficulties, error, warn);

  // ---------------------------------------------------------------- plausibility
  checkNumbers(records, warn);

  return issues;
}

function isMonthDay(text: string): boolean {
  const match = MONTH_DAY.exec(text);
  if (!match) return false;
  const month = Number(match[1]);
  const day = Number(match[2]);
  return month >= 1 && month <= 12 && day >= 1 && day <= 31;
}

type Report = (file: string, id: string | null, path: string, message: string) => void;

/** Schema, id, file-name and duplicate-name checks for one collection. */
function checkCollection(
  definition: CollectionDefinition,
  located: Located[],
  idSet: Set<string>,
  error: Report,
  warn: Report,
) {
  const seen = new Map<string, string>();
  const names = new Map<string, string>();
  for (const { file, record, index } of located) {
    const where = index == null ? '' : `${index}.`;
    const id = typeof record.id === 'string' ? record.id : null;
    const result = definition.schema.safeParse(record);
    if (!result.success) {
      for (const issue of result.error.issues.slice(0, 10)) {
        error(file, id, issue.path.join('.'), `schema: ${issue.message}`);
      }
    }
    if (id == null) {
      error(file, null, `${where}id`, 'record has no string id');
      continue;
    }
    if (!ID_PATTERN.test(id)) error(file, id, 'id', `id "${id}" is not a lowercase slug`);
    const previous = seen.get(id);
    if (previous) error(file, id, 'id', `duplicate ${definition.key} id (also in ${previous})`);
    else seen.set(id, file);
    idSet.add(id);

    if (definition.file === 'perRecord') {
      if (file !== `${definition.key}/${id}.json`) {
        error(file, id, 'id', `file should be named ${definition.key}/${id}.json`);
      }
    } else {
      const groupBy = definition.file.groupBy;
      const expected = groupBy.startsWith('_fixed:')
        ? `${definition.key}/${groupBy.slice(7)}.json`
        : record[groupBy] == null
          ? null
          : `${definition.key}/${String(record[groupBy])}.json`;
      if (expected && file !== expected) {
        warn(file, id, groupBy.startsWith('_fixed:') ? '' : groupBy, `record would be saved to ${expected} by data edits`);
      }
    }

    if (typeof record.name === 'string') {
      // Route-scoped collections (missables, deadlines) repeat an entry once per route.
      const scope = definition.key === 'missables' || definition.key === 'deadlines' ? `${String(record.route)}|` : '';
      const key = scope + record.name.trim().toLowerCase();
      const other = names.get(key);
      if (other) warn(file, id, 'name', `duplicate ${definition.key} name "${record.name}" (also "${other}")`);
      else names.set(key, id);
    }
  }
}

function checkTierSources(
  files: DataFiles,
  paths: string[],
  ids: Record<CollectionKey, Set<string>>,
  difficulties: Set<string>,
  error: Report,
  warn: Report,
) {
  const sources = new Map<string, { file: string; source: Obj }>();
  for (const file of paths.filter((p) => p.startsWith('tier-sources/'))) {
    const source = asObj(files[file]);
    const id = typeof source.id === 'string' ? source.id : null;
    const result = tierSourceSchema.safeParse(files[file]);
    if (!result.success) {
      for (const issue of result.error.issues.slice(0, 10)) {
        error(file, id, issue.path.join('.'), `schema: ${issue.message}`);
      }
    }
    if (!id) continue;
    if (!ID_PATTERN.test(id)) error(file, id, 'id', `id "${id}" is not a lowercase slug`);
    if (file !== `tier-sources/${id}.json`) error(file, id, 'id', `file should be named tier-sources/${id}.json`);
    if (sources.has(id)) error(file, id, 'id', `duplicate tier source id (also ${sources.get(id)!.file})`);
    else sources.set(id, { file, source });

    if (typeof source.date === 'string') {
      if (!isIsoDate(source.date)) error(file, id, 'date', `"${source.date}" is not an ISO YYYY-MM-DD date`);
    } else if (source.date === null) {
      warn(file, id, 'date', 'undated: sorted last and never down-weighted for later patches');
    }
    if (isNum(source.weight) && (source.weight < 0 || source.weight > 1)) {
      error(file, id, 'weight', `weight ${source.weight} outside 0..1`);
    }
    if (typeof source.difficulty === 'string' && difficulties.size && !difficulties.has(source.difficulty)) {
      error(file, id, 'difficulty', `unknown difficulty "${source.difficulty}"`);
    }
    if (source.phase != null && !['part1-2', 'part3'].includes(String(source.phase))) {
      error(file, id, 'phase', `unknown phase "${source.phase}" (part1-2 or part3)`);
    }

    const target: CollectionKey = source.kind === 'class' ? 'classes' : 'characters';
    const graded = new Map<string, number>();
    asArray(source.entries).forEach((raw, i) => {
      const entry = asObj(raw);
      if (typeof entry.letter !== 'string' || !tierLetterSchema.safeParse(entry.letter).success) {
        error(file, id, `entries.${i}.letter`, `invalid tier letter ${JSON.stringify(entry.letter)}`);
      }
      asArray(entry.ids).forEach((ref, j) => {
        const at = `entries.${i}.ids.${j}`;
        if (typeof ref !== 'string' || !ids[target].has(ref)) {
          error(file, id, at, `unknown ${target} id ${JSON.stringify(ref)} (source kind "${source.kind}")`);
          return;
        }
        if (graded.has(ref)) error(file, id, at, `"${ref}" is graded twice (also entries.${graded.get(ref)})`);
        else graded.set(ref, i);
      });
    });
    const voted = new Map<string, number>();
    asArray(source.bestClassVotes).forEach((raw, i) => {
      const vote = asObj(raw);
      const character = vote.character;
      if (typeof character !== 'string' || !ids.characters.has(character)) {
        error(file, id, `bestClassVotes.${i}.character`, `unknown characters id ${JSON.stringify(character)}`);
      } else if (voted.has(character)) {
        warn(file, id, `bestClassVotes.${i}.character`, `second vote for "${character}" (also bestClassVotes.${voted.get(character)})`);
      } else voted.set(character, i);
      asArray(vote.classes).forEach((ref, j) => {
        if (typeof ref !== 'string' || !ids.classes.has(ref)) {
          error(file, id, `bestClassVotes.${i}.classes.${j}`, `unknown classes id ${JSON.stringify(ref)}`);
        }
      });
    });

    let host = '';
    try {
      host = new URL(String(source.url)).hostname.replace(/^www\./, '');
    } catch {
      error(file, id, 'url', `invalid URL ${JSON.stringify(source.url)}`);
    }
    if (LOOKALIKE_TIER_SITES.includes(host) && source.enabled !== false) {
      error(file, id, 'enabled', `${host} is a look-alike site; its tier lists must stay disabled`);
    }
  }

  // "Supersedes <id>" in notes: the old source must exist and be disabled.
  for (const [id, { file, source }] of sources) {
    const notes = typeof source.notes === 'string' ? source.notes : '';
    for (const match of notes.matchAll(/\bsupersedes\s+([a-z0-9][a-z0-9-]*[a-z0-9])/gi)) {
      const oldId = match[1];
      if (oldId.toLowerCase() === 'nothing') continue;
      const old = sources.get(oldId);
      if (!old) {
        error(file, id, 'notes', `supersedes "${oldId}", which does not exist`);
        continue;
      }
      if (old.source.enabled !== false) {
        error(old.file, oldId, 'enabled', `superseded by "${id}" but still enabled`);
      }
      if (old.source.kind !== source.kind || (old.source.focus ?? 'overall') !== (source.focus ?? 'overall')) {
        warn(file, id, 'notes', `supersedes "${oldId}" of a different kind/focus`);
      }
      if (typeof old.source.date === 'string' && typeof source.date === 'string' && old.source.date > source.date) {
        warn(file, id, 'date', `supersedes "${oldId}", which is newer (${old.source.date})`);
      }
    }
  }
}

/** Warnings for numbers no record should have. */
function checkNumbers(records: Record<CollectionKey, Located[]>, warn: Report) {
  const range = (file: string, id: string, path: string, value: Json, min: number, max: number) => {
    if (isNum(value) && (value < min || value > max)) warn(file, id, path, `${value} is outside ${min}..${max}`);
  };
  const block = (file: string, id: string, path: string, value: Json, min: number, max: number) => {
    for (const [key, n] of Object.entries(asObj(value))) range(file, id, `${path}.${key}`, n, min, max);
  };
  for (const { file, record } of records.characters) {
    const id = String(record.id);
    block(file, id, 'growths', record.growths, 0, 300);
    block(file, id, 'baseStats', record.baseStats, 0, 999);
    block(file, id, 'guestStats.stats', asObj(record.guestStats).stats, 0, 999);
    range(file, id, 'startingLevel', record.startingLevel, 1, 99);
    range(file, id, 'baseStatsAt.level', asObj(record.baseStatsAt).level, 1, 99);
    range(file, id, 'guestStats.level', asObj(record.guestStats).level, 1, 99);
    asArray(record.levelAbilities).forEach((ability, i) =>
      range(file, id, `levelAbilities.${i}.level`, asObj(ability).level, 1, 99),
    );
    for (const [route, condition] of Object.entries(asObj(record.recruitment))) {
      range(file, id, `recruitment.${route}.supportLevel`, asObj(condition).supportLevel, 1, 5);
      range(file, id, `recruitment.${route}.renown`, asObj(condition).renown, 0, 99);
    }
    if (typeof record.birthday === 'string' && !isMonthDay(record.birthday)) {
      warn(file, id, 'birthday', `"${record.birthday}" is not an "M/D" date`);
    }
  }
  for (const { file, record } of records.classes) {
    const id = String(record.id);
    block(file, id, 'growthModifiers', record.growthModifiers, -100, 100);
    block(file, id, 'statModifiers', record.statModifiers, -50, 50);
    range(file, id, 'exam.recommendedLevel', asObj(record.exam).recommendedLevel, 1, 99);
    range(file, id, 'exam.renown', asObj(record.exam).renown, 0, 99);
    range(file, id, 'movementModifier', record.movementModifier, -10, 10);
    block(file, id, 'keyStats', record.keyStats, 0, 100);
  }
  for (const { file, record } of records.mounts) {
    const id = String(record.id);
    block(file, id, 'statBonuses', record.statBonuses, 0, 99);
    block(file, id, 'growthBonuses', record.growthBonuses, 0, 100);
  }
  for (const key of ['weapons', 'spells', 'combatArts'] as const) {
    for (const { file, record } of records[key]) {
      const id = String(record.id);
      // Combat art might is a modifier added to the weapon's, so it can be negative.
      range(file, id, 'might', record.might, key === 'combatArts' ? -99 : 0, 99);
      range(file, id, 'weight', record.weight, 0, 99);
      range(file, id, 'uses', record.uses, 1, 999);
      range(file, id, 'price', record.price, 0, 999999);
      range(file, id, 'crit', record.crit, 0, 100);
      range(file, id, 'durabilityCost', record.durabilityCost, 0, 99);
    }
  }
  for (const { file, record } of records.gifts) range(file, String(record.id), 'price', record.price, 0, 999999);
  for (const key of ['deadlines', 'missables'] as const) {
    for (const { file, record } of records[key]) range(file, String(record.id), 'chapter', record.chapter, 0, 99);
  }
  for (const { file, record } of records.routes) {
    const id = String(record.id);
    asArray(record.chapters).forEach((chapter, i) => range(file, id, `chapters.${i}.n`, asObj(chapter).n, 0, 99));
  }
}

/** Issues of one level. */
export const issuesOfLevel = (issues: ValidationIssue[], level: ValidationLevel) =>
  issues.filter((issue) => issue.level === level);

/** One line per issue: `error characters/mu.json [mu] growths.hp: ...`. */
export function formatIssue(issue: ValidationIssue): string {
  const record = issue.recordId ? ` [${issue.recordId}]` : '';
  const path = issue.path ? ` ${issue.path}` : '';
  return `${issue.level.padEnd(7)} ${issue.file}${record}${path}: ${issue.message}`;
}
