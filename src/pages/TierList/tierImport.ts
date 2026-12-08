/**
 * Parses a tier list pasted from Reddit, a forum or a stream chat ("S: Sirocco, Guzran" one tier
 * per line) into tier-source entries, and wraps the result as a user-owned `TierSource`.
 */
import type { TierSource, TierSourceEntry } from '../../data/types';

/**
 * A tier heading at the start of a line, tolerating Markdown decoration: "S:", "**A+ tier** -",
 * "> B |", or a bare "C". Group 1 is the letter, group 2 whatever follows it on the same line.
 */
const TIER_HEADING =
  /^[\s#>*_~|]*([SABCDF][+-]?)[*_~]*(?:\s*tier\b[*_~]*\s*[:|\-–—=]*|\s*[:|\-–—=]+|\s*$)\s*(.*)$/i;

/** A name the parser couldn't match to any record. */
export interface UnmatchedName {
  name: string;
  letter: string;
}

/** Result of parsing a pasted list. */
export interface ParsedTierList {
  /** One entry per matched record, in the order first seen. */
  entries: TierSourceEntry[];
  unmatched: UnmatchedName[];
}

/** A record a pasted name can refer to. */
export interface NamedRecord {
  id: string;
  name: string;
}

/**
 * Reduces a name to a comparable key: lower case, accents, punctuation, parentheticals and a
 * leading "the" removed, other symbols collapsed to single spaces.
 */
export const normalizeName = (name: string): string =>
  name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['’.*_~`]/g, '')
    .replace(/\(.*?\)/g, '')
    .replace(/^the\s+/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/**
 * Parses pasted text into tier entries. Each tier heading starts a tier; names may follow it on
 * the same line or on the next lines, separated by commas, slashes, pipes or semicolons. Names
 * are matched against `records` by name or id (a trailing plural "s" is forgiven). A record only
 * counts once: its first tier wins.
 */
export function parseTierList(text: string, records: NamedRecord[]): ParsedTierList {
  const idByKey = new Map<string, string>();
  for (const record of records) {
    idByKey.set(normalizeName(record.name), record.id);
    idByKey.set(normalizeName(record.id.replace(/-/g, ' ')), record.id);
  }

  const entries: TierSourceEntry[] = [];
  const unmatched: UnmatchedName[] = [];
  const seenIds = new Set<string>();
  let currentLetter: string | null = null;

  const addName = (rawName: string, letter: string) => {
    // Strip list bullets and numbering ("- ", "• ", "3. ", "1) ").
    const name = rawName.replace(/^[\s\-•*·\d.)]+/, '').trim();
    if (!name) return;
    const key = normalizeName(name);
    if (!key) return;
    const id = idByKey.get(key) ?? idByKey.get(key.replace(/s$/, ''));
    if (!id) {
      unmatched.push({ name, letter });
      return;
    }
    if (!seenIds.has(id)) {
      seenIds.add(id);
      entries.push({ name, ids: [id], letter });
    }
  };

  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const heading = TIER_HEADING.exec(line);
    if (heading) {
      currentLetter = heading[1].toUpperCase();
      if (heading[2]) {
        // Names on a heading line may also be separated by wide gaps or " - ".
        for (const name of heading[2].split(/[,/|;]|\s{2,}|\s+-\s+/)) addName(name, currentLetter);
      }
      continue;
    }
    if (currentLetter) {
      for (const name of line.split(/[,/|;]/)) addName(name, currentLetter);
    }
  }

  return { entries, unmatched };
}

/** What the paste form collected. */
export interface PastedSourceInput {
  site: string;
  url: string;
  /** Defaults to today (UTC, YYYY-MM-DD). */
  date?: string;
  kind: TierSource['kind'];
  weight: number;
  parsed: ParsedTierList;
}

/** Builds the custom `TierSource` stored for a pasted list; its id starts with "mine-". */
export function createPastedSource(input: PastedSourceInput): TierSource {
  const date = input.date ?? new Date().toISOString().slice(0, 10);
  const siteSlug =
    input.site
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'custom';
  return {
    id: `mine-${siteSlug}-${Date.now().toString(36)}`,
    focus: 'overall',
    site: input.site,
    url: input.url,
    date,
    kind: input.kind,
    weight: input.weight,
    enabled: true,
    difficulty: null,
    phase: null,
    gameVersion: null,
    notes: 'Added by you from a pasted list.',
    entries: input.parsed.entries,
    bestClassVotes: [],
  };
}
