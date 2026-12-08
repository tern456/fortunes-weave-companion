/**
 * Global search: builds a flat index of searchable records and ranks them against a query.
 *
 * Matching is accent-, case- and apostrophe-insensitive. A match scores, best first:
 * exact name 100, name prefix 60-80 (shorter names score higher), word prefix 60,
 * substring 30-45 (earlier is better), and in-order letters ("fuzzy") 1-30 (fewer gaps
 * is better). Secondary keys (aliases, ability names ...) score the same way, scaled by
 * the document's key weight.
 */

import type { GameData, Spell } from '../data/types';
import { capitalize } from './format';

/** What a search result points at. */
export type SearchDocType =
  'character' | 'class' | 'weapon' | 'spell' | 'art' | 'item' | 'quest' | 'skill';

/** One searchable record. */
export interface SearchDoc {
  type: SearchDocType;
  id: string;
  name: string;
  /** Other strings the record can be found by. */
  keys: string[];
  /** Multiplier for matches on `keys` (default 0.9, so name matches win ties). */
  keyWeight?: number;
  /** Short description shown next to the result. */
  hint: string;
}

/** A ranked search hit. */
export interface SearchResult {
  doc: SearchDoc;
  score: number;
  /** The name or key that produced the score. */
  matched: string;
}

const DEFAULT_KEY_WEIGHT = 0.9;
const DEFAULT_RESULT_LIMIT = 12;

const SPELL_SCHOOL_LABELS: Record<Spell['school'], string> = {
  whiteMagic: 'White Magic',
  blackMagic: 'Black Magic',
};

/** Lowercases, strips accents and apostrophes, and trims. */
const normalize = (text: string) =>
  text.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').trim();

/**
 * Scores how well `text` matches `query` (0 = no match, 100 = exact).
 * `query` must already be normalized (lowercase, no accents or apostrophes, trimmed).
 */
export function matchScore(query: string, text: string): number {
  const target = normalize(text);
  if (!query) return 0;
  if (target === query) return 100;
  if (target.startsWith(query)) return 80 - Math.min(20, target.length - query.length) / 2;
  if (target.split(/[\s-/]+/).some((word) => word.startsWith(query))) return 60;

  const position = target.indexOf(query);
  if (position >= 0) return 45 - Math.min(15, position);

  // Fuzzy: every query letter must appear in order; each skipped character costs 2 points.
  let previous = -1;
  let gaps = 0;
  for (const char of query) {
    if (char === ' ') continue;
    const found = target.indexOf(char, previous + 1);
    if (found < 0) return 0;
    if (previous >= 0) gaps += found - previous - 1;
    previous = found;
  }
  return Math.max(1, 30 - gaps * 2);
}

/**
 * Returns the best `limit` matches for `query`, highest score first, ties by name.
 * Each document scores by its name or its best-scoring key, whichever is higher.
 */
export function rankSearchResults(
  docs: SearchDoc[],
  query: string,
  limit = DEFAULT_RESULT_LIMIT,
): SearchResult[] {
  const normalizedQuery = normalize(query);
  if (!normalizedQuery) return [];

  const results: SearchResult[] = [];
  for (const doc of docs) {
    let score = matchScore(normalizedQuery, doc.name);
    let matched = doc.name;
    for (const key of doc.keys) {
      const keyScore = matchScore(normalizedQuery, key) * (doc.keyWeight ?? DEFAULT_KEY_WEIGHT);
      if (keyScore > score) {
        score = keyScore;
        matched = key;
      }
    }
    if (score > 0) results.push({ doc, score, matched });
  }
  return results
    .sort((a, b) => b.score - a.score || a.doc.name.localeCompare(b.doc.name))
    .slice(0, limit);
}

/** Builds the search index for characters, classes, weapons, spells, arts, items, quests and skills. */
export function buildSearchIndex(data: GameData): SearchDoc[] {
  const docs: SearchDoc[] = [];
  const skillNames = new Map(
    data.meta.skills.map((skill) => [skill.id, [skill.name, ...skill.aliases]]),
  );

  for (const character of data.characters) {
    docs.push({
      type: 'character',
      id: character.id,
      name: character.name,
      keys: [character.personalAbility?.name ?? ''].filter(Boolean),
      hint: character.isGuest ? 'Guest' : character.isFlameLord ? 'Flame Lord' : 'Character',
    });
  }
  for (const gameClass of data.classes) {
    docs.push({
      type: 'class',
      id: gameClass.id,
      name: gameClass.name,
      keys: [gameClass.mastery?.name ?? ''].filter(Boolean),
      hint: `${capitalize(gameClass.tier)} class`,
    });
  }
  for (const weapon of data.weapons) {
    docs.push({
      type: 'weapon',
      id: weapon.id,
      name: weapon.name,
      keys: [],
      hint: `${capitalize(weapon.type.replace(/s$/, ''))}${weapon.rank ? ` ${weapon.rank}` : ''}`,
    });
  }
  for (const spell of data.spells) {
    docs.push({
      type: 'spell',
      id: spell.id,
      name: spell.name,
      keys: skillNames.get(spell.school) ?? [],
      keyWeight: 0.5,
      hint: SPELL_SCHOOL_LABELS[spell.school],
    });
  }
  for (const art of data.combatArts) {
    docs.push({
      type: 'art',
      id: art.id,
      name: art.name,
      keys: [],
      hint: `${skillNames.get(art.skill)?.[0] ?? art.skill} art`,
    });
  }
  for (const item of data.items) {
    docs.push({ type: 'item', id: item.id, name: item.name, keys: [], hint: 'Item' });
  }
  for (const quest of data.quests) {
    docs.push({
      type: 'quest',
      id: quest.id,
      name: quest.name,
      keys: [],
      hint: quest.type === 'paralogue' ? 'Paralogue' : 'Quest',
    });
  }
  for (const skill of data.meta.skills) {
    docs.push({
      type: 'skill',
      id: skill.id,
      name: skill.name,
      keys: skill.aliases,
      keyWeight: 1,
      hint: 'Skill',
    });
  }
  return docs;
}
