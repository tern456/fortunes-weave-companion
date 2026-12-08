/**
 * Support helpers: a character's support partners, overall support progress, and gift
 * preferences for one character or the best gifts for a group.
 */
import type { GameData, Gift, SupportPair } from '../data/types';

/** Support levels from lowest to highest. */
export const SUPPORT_LEVELS = ['C', 'B', 'A', 'S'];

/** One support partner of a character. */
export interface SupportPartner {
  pair: SupportPair;
  partner: string;
  max: string | null;
}

/** Support pairs involving `characterId`, highest max level first, then by partner id. */
export function getSupportPartners(data: GameData, characterId: string): SupportPartner[] {
  return data.supports
    .filter((pair) => pair.a === characterId || pair.b === characterId)
    .map((pair) => ({
      pair,
      partner: pair.a === characterId ? pair.b : pair.a,
      max: pair.maxLevel,
    }))
    .sort(
      (a, b) =>
        supportLevelIndex(b.max) - supportLevelIndex(a.max) || a.partner.localeCompare(b.partner),
    );
}

/** Index of a level ("C", "B+", "A" ...) in {@link SUPPORT_LEVELS} by its first letter; -1 if missing or unknown. */
export function supportLevelIndex(level: string | null | undefined): number {
  return level ? SUPPORT_LEVELS.indexOf(level[0]) : -1;
}

/** Support progress across pairs, counted in levels. */
export interface SupportProgress {
  done: number;
  total: number;
  /** Percentage done, or null when no pair has a known max level. */
  pct: number | null;
}

/** Levels reached (from `reached`, pair id -> level) out of the levels available across `pairs`. */
export function supportProgress(
  pairs: SupportPair[],
  reached: Record<string, string | null | undefined>,
): SupportProgress {
  let done = 0;
  let total = 0;
  for (const pair of pairs) {
    const maxIndex = supportLevelIndex(pair.maxLevel);
    if (maxIndex < 0) continue;
    total += maxIndex + 1;
    done += Math.min(maxIndex, supportLevelIndex(reached[pair.id])) + 1;
  }
  return {
    done,
    total,
    pct: total ? Math.round((done / total) * 100) : null,
  };
}

/** A character's gift preferences. */
export interface GiftPreferences {
  liked: Gift[];
  /** Gifts listed as liked, but unconfirmed for this character. */
  unsure: Gift[];
  disliked: Gift[];
}

/** Gifts `characterId` likes (confirmed or not) and dislikes. */
export function getGiftPreferences(data: GameData, characterId: string): GiftPreferences {
  const liked = data.gifts.filter((gift) => gift.likedBy.includes(characterId));
  return {
    liked: liked.filter((gift) => !gift.uncertainFor.includes(characterId)),
    unsure: liked.filter((gift) => gift.uncertainFor.includes(characterId)),
    disliked: data.gifts.filter((gift) => gift.dislikedBy.includes(characterId)),
  };
}

/** How well a gift suits a group of characters. */
export interface GroupGiftScore {
  gift: Gift;
  likes: string[];
  dislikes: string[];
  uncertain: string[];
  /** Confirmed likes count 1, uncertain likes 0.5, dislikes -2. */
  score: number;
}

/** The `limit` gifts with the best positive score for `characterIds`, best first, ties by name. */
export function bestGiftsForGroup(
  data: GameData,
  characterIds: string[],
  limit = 10,
): GroupGiftScore[] {
  const group = new Set(characterIds);
  return data.gifts
    .map((gift) => {
      const likes = gift.likedBy.filter((id) => group.has(id) && !gift.uncertainFor.includes(id));
      const uncertain = gift.likedBy.filter(
        (id) => group.has(id) && gift.uncertainFor.includes(id),
      );
      const dislikes = gift.dislikedBy.filter((id) => group.has(id));
      return {
        gift,
        likes,
        dislikes,
        uncertain,
        score: likes.length + uncertain.length * 0.5 - dislikes.length * 2,
      };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.gift.name.localeCompare(b.gift.name))
    .slice(0, limit);
}
