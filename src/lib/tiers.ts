/**
 * Tier-list consensus engine.
 *
 * Several community sites publish tier lists for the game's characters and classes. Each list
 * is stored as a `TierSource` (see `data/tier-sources/`). This module merges them into one
 * consensus grade per character or class, and records why each grade is what it is.
 *
 * How the score is computed
 *
 * 1. Letters to points. A letter grade maps to points on a 0-5 scale:
 *    S = 5, A = 4, B = 3, C = 2, D = 1, F = 0. A trailing "+" adds 0.5 and a "-" subtracts 0.5,
 *    and the result is clamped to 0-5 (so "S+" is 5 and "F-" is 0). Anything else is ignored.
 *
 * 2. Which sources count. Only sources of the requested kind (character or class) and focus
 *    (overall or magic, default overall) are used. A source counts if the user's toggle for it
 *    says so, falling back to the source's own `enabled` flag.
 *
 * 3. Source weight. Each source starts at its published `weight` (0-1). The weight is halved
 *    for each of these mismatches, so they compound:
 *    - the list was rated for a different difficulty than the one being viewed,
 *    - the list was rated for a different game phase (Parts I-II vs Part III),
 *    - one or more game patches came out after the list was published.
 *    Every halving is recorded as a human-readable reason on the vote.
 *
 * 4. One vote per source. If a source grades the same character more than once, its points
 *    are averaged and its letters joined ("A/B"). Votes with weight 0 are dropped.
 *
 * 5. Consensus. The score is the weighted mean of the votes' points (null with no votes).
 *    The result is flagged low-confidence when the total weight is under 2 or when the
 *    sources disagree by 2 or more points.
 *
 * 6. Final letter. A manual override, if present, replaces the score. The (final) score is
 *    turned back into a letter by threshold: S >= 4.5, A >= 3.75, B >= 3, C >= 2, else D.
 *    S and A are reached a little below their letter value (an A+ average counts as S),
 *    while B and C need the full value (an A- average of 3.5 is a B, B- is a C).
 */

import type { Manifest, TierOverride, TierSource } from '../data/types';
import { capitalize } from './format';

/** Consensus grades from best to worst. (F exists in source lists but is shown as D.) */
export const TIER_LETTERS = ['S', 'A', 'B', 'C', 'D'] as const;

/** A consensus grade. */
export type ConsensusTier = (typeof TIER_LETTERS)[number];

/** Points a consensus grade stands for, used when the user drags a character onto a tier. */
export const TIER_POINTS: Record<ConsensusTier, number> = {
  S: 5,
  A: 4,
  B: 3,
  C: 2,
  D: 1,
};

/** Points of each letter a source may use, before any +/- modifier. */
const LETTER_BASE_POINTS: Record<string, number> = {
  S: 5,
  A: 4,
  B: 3,
  C: 2,
  D: 1,
  F: 0,
};

/** Points added by "+" (or removed by "-"). */
const MODIFIER_STEP = 0.5;
const MIN_POINTS = 0;
const MAX_POINTS = 5;

/** Lowest score that earns each letter, checked in order; anything lower is a D. */
const TIER_THRESHOLDS: [ConsensusTier, number][] = [
  ['S', 4.5],
  ['A', 3.75],
  ['B', 3],
  ['C', 2],
];
const LOWEST_TIER: ConsensusTier = 'D';

/** Weight multiplier for each mismatch between a source and the current view. */
const MISMATCH_PENALTY = 0.5;

/** Total source weight below which a consensus is flagged as low-confidence. */
const LOW_CONFIDENCE_WEIGHT = 2;

/** Max-minus-min points at which the sources are said to disagree. */
const DISAGREEMENT_SPREAD = 2;

const DEFAULT_FOCUS = 'overall';

/**
 * Parses a letter grade ("S", "a+", " B- ") into points on the 0-5 scale.
 * Returns null for anything that isn't S/A/B/C/D/F with an optional + or -.
 */
export function parseTierLetter(letter: string): number | null {
  const match = /^([SABCDF])([+-]?)$/.exec(letter.trim().toUpperCase());
  if (!match) return null;
  const modifier = match[2] === '+' ? MODIFIER_STEP : match[2] === '-' ? -MODIFIER_STEP : 0;
  const points = LETTER_BASE_POINTS[match[1]] + modifier;
  return Math.max(MIN_POINTS, Math.min(MAX_POINTS, points));
}

/** Turns a 0-5 score into a consensus letter (S >= 4.5, A >= 3.75, B >= 3, C >= 2, else D). */
export function pointsToTier(points: number): ConsensusTier {
  for (const [tier, minimum] of TIER_THRESHOLDS) {
    if (points >= minimum) return tier;
  }
  return LOWEST_TIER;
}

/** What the consensus is being computed for. */
export interface ConsensusOptions {
  kind: TierSource['kind'];
  /** Defaults to "overall". */
  focus?: TierSource['focus'];
  /** Difficulty being viewed, e.g. "hard". */
  difficulty: string;
  /** Game phase being viewed: "part1-2" or "part3". */
  phase: string;
  /** Released patches; sources published before one are down-weighted. */
  patches: Manifest['patches'];
  /** Source id -> on/off, overriding each source's `enabled` flag. */
  sourceToggles?: Record<string, boolean>;
  /** Record id -> manual score that replaces the computed one. */
  overrides?: Record<string, TierOverride>;
}

/** One source's grade for one character or class. */
export interface TierVote {
  sourceId: string;
  site: string;
  /** The source's letter(s), joined with "/" if it graded the record more than once. */
  letter: string;
  /** Mean points of those letters. */
  points: number;
  /** The source's published weight. */
  baseWeight: number;
  /** Weight after mismatch penalties. */
  weight: number;
  /** Why the weight was reduced, if it was. */
  reasons: string[];
}

/** The consensus for one character or class. */
export interface ConsensusResult {
  id: string;
  /** Weighted mean points of the votes, or null if no source graded it. */
  avg: number | null;
  tier: ConsensusTier | null;
  /** Votes with a positive weight. */
  votes: TierVote[];
  weightSum: number;
  spread: { min: number; max: number } | null;
  lowConfidence: boolean;
  lowConfidenceReasons: string[];
  override: TierOverride | undefined;
  /** The override's points if there is one, otherwise `avg`. */
  final: number | null;
  finalTier: ConsensusTier | null;
}

interface SourceWeight {
  weight: number;
  reasons: string[];
}

/** Prints a weight without trailing noise: 2 -> "2", 1.5 -> "1.5", 1.25 -> "1.25". */
const formatWeight = (weight: number) =>
  Number.isInteger(weight) ? String(weight) : weight.toFixed(2).replace(/0$/, '');

/** Applies the difficulty, phase and patch penalties to a source's published weight. */
function effectiveSourceWeight(source: TierSource, options: ConsensusOptions): SourceWeight {
  const reasons: string[] = [];
  let weight = source.weight;

  if (source.difficulty && source.difficulty !== options.difficulty) {
    weight *= MISMATCH_PENALTY;
    reasons.push(
      `rated for ${capitalize(source.difficulty)}, viewing ${capitalize(options.difficulty)}`,
    );
  }
  if (source.phase && source.phase !== options.phase) {
    weight *= MISMATCH_PENALTY;
    reasons.push(`rated for ${source.phase === 'part3' ? 'Part III' : 'Parts I–II'}`);
  }

  // Dates are ISO strings, so they compare correctly as text.
  const sourceDate = source.date;
  const laterPatches = sourceDate ? options.patches.filter((patch) => patch.date > sourceDate) : [];
  if (laterPatches.length) {
    weight *= MISMATCH_PENALTY;
    reasons.push(`published before ${laterPatches.map((patch) => patch.version).join(', ')}`);
  }

  return { weight, reasons };
}

/** Collects every grade a source gives each record id, in entry order. */
function gradesById(source: TierSource) {
  const grades = new Map<string, { letters: string[]; points: number[] }>();
  for (const entry of source.entries) {
    const points = parseTierLetter(entry.letter);
    if (points == null) continue;
    for (const id of entry.ids) {
      const grade = grades.get(id) ?? { letters: [], points: [] };
      grade.letters.push(entry.letter);
      grade.points.push(points);
      grades.set(id, grade);
    }
  }
  return grades;
}

/**
 * Computes the consensus tier of each id in `ids` from the published tier lists.
 * See the top of this file for how scores, weights and letters are worked out.
 *
 * @param ids Character or class ids to grade (ids no source mentions get a null score).
 * @param sources All tier sources; the ones not matching `options` are skipped.
 * @returns A map from each id to its consensus, in the order of `ids`.
 */
export function computeConsensus(
  ids: string[],
  sources: TierSource[],
  options: ConsensusOptions,
): Map<string, ConsensusResult> {
  const activeSources = sources.filter(
    (source) =>
      source.kind === options.kind &&
      (source.focus ?? DEFAULT_FOCUS) === (options.focus ?? DEFAULT_FOCUS) &&
      (options.sourceToggles?.[source.id] ?? source.enabled),
  );

  const votesById = new Map<string, TierVote[]>();
  for (const source of activeSources) {
    const { weight, reasons } = effectiveSourceWeight(source, options);
    for (const [id, grade] of gradesById(source)) {
      const meanPoints = grade.points.reduce((sum, value) => sum + value, 0) / grade.points.length;
      const votes = votesById.get(id) ?? [];
      votes.push({
        sourceId: source.id,
        site: source.site,
        letter: grade.letters.join('/'),
        points: meanPoints,
        baseWeight: source.weight,
        weight,
        reasons,
      });
      votesById.set(id, votes);
    }
  }

  const results = new Map<string, ConsensusResult>();
  for (const id of ids) {
    const votes = (votesById.get(id) ?? []).filter((vote) => vote.weight > 0);
    const weightSum = votes.reduce((sum, vote) => sum + vote.weight, 0);
    const avg =
      weightSum > 0
        ? votes.reduce((sum, vote) => sum + vote.weight * vote.points, 0) / weightSum
        : null;
    const spread = votes.length
      ? {
          min: Math.min(...votes.map((vote) => vote.points)),
          max: Math.max(...votes.map((vote) => vote.points)),
        }
      : null;

    const lowConfidenceReasons: string[] = [];
    if (avg != null && weightSum < LOW_CONFIDENCE_WEIGHT) {
      lowConfidenceReasons.push(`only ${formatWeight(weightSum)} weight of sources`);
    }
    if (spread && spread.max - spread.min >= DISAGREEMENT_SPREAD) {
      lowConfidenceReasons.push(`sources differ by ${spread.max - spread.min} tiers`);
    }

    const override = options.overrides?.[id];
    const final = override ? override.points : avg;
    results.set(id, {
      id,
      avg,
      tier: avg == null ? null : pointsToTier(avg),
      votes,
      weightSum,
      spread,
      lowConfidence: lowConfidenceReasons.length > 0,
      lowConfidenceReasons,
      override,
      final,
      finalTier: final == null ? null : pointsToTier(final),
    });
  }
  return results;
}
