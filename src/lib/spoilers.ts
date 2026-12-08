/**
 * Spoiler shield: hides records the player hasn't reached yet.
 *
 * Records can carry a `spoiler` marker (part, optional route and chapter). With the shield on,
 * a record is hidden until the player's progress on that route (or, for route-less markers,
 * their furthest progress on any route) reaches the marker. Records that depend on hidden
 * characters (Blaze Arts, supports, gift likers, missables) are hidden or trimmed too.
 */

import type { CollectionKey, GameData, Spoiler } from '../data/types';

/** How far the player has got on a route. */
export interface RouteProgress {
  part: number;
  chapter: number;
}

/** The shield setting and the player's progress per route id. */
export interface SpoilerSettings {
  /** "all" shows everything; any other value ("progress") hides unreached records. */
  mode: string;
  progress: Record<string, RouteProgress>;
}

/** Number of records hidden per collection (only collections with hidden records appear). */
export type HiddenCounts = Partial<Record<CollectionKey, number>>;

interface SpoilerGated {
  spoiler?: Spoiler;
}

/** Collections whose records carry their own spoiler marker. */
const GATED_COLLECTIONS = [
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
  'quests',
] as const satisfies readonly CollectionKey[];

/** The furthest point reached on any route (Part 1, Chapter 1 if there is no progress yet). */
function furthestProgress(progress: Record<string, RouteProgress>): RouteProgress {
  const routes = Object.values(progress);
  if (!routes.length) return { part: 1, chapter: 1 };
  return routes.reduce((best, route) =>
    route.part > best.part || (route.part === best.part && route.chapter > best.chapter)
      ? route
      : best,
  );
}

/**
 * Whether a record is hidden by the spoiler shield: its marker is in a later part than the
 * player's progress, or a later chapter of the same part.
 */
export function isSpoilerHidden(record: SpoilerGated, settings: SpoilerSettings): boolean {
  if (settings.mode === 'all' || !record.spoiler) return false;
  const spoiler = record.spoiler;
  const reached = spoiler.route
    ? (settings.progress[spoiler.route] ?? { part: 1, chapter: 0 })
    : furthestProgress(settings.progress);
  return (
    spoiler.part > reached.part ||
    (spoiler.part === reached.part && spoiler.chapter != null && spoiler.chapter > reached.chapter)
  );
}

/**
 * Returns a copy of the game data with everything past the player's progress removed,
 * plus how many records were hidden per collection.
 */
export function applySpoilerFilter(
  data: GameData,
  settings: SpoilerSettings,
): { data: GameData; hidden: HiddenCounts } {
  if (settings.mode === 'all') return { data, hidden: {} };

  const hidden: HiddenCounts = {};
  const visible: GameData = { ...data };

  for (const key of GATED_COLLECTIONS) {
    const records: SpoilerGated[] = data[key];
    const kept = records.filter((record) => !isSpoilerHidden(record, settings));
    if (kept.length !== records.length) hidden[key] = records.length - kept.length;
    // `kept` holds records of `data[key]`, so it has that collection's record type.
    (visible as Record<typeof key, SpoilerGated[]>)[key] = kept;
  }

  const visibleCharacters = new Set(visible.characters.map((character) => character.id));

  const blazeArtCount = visible.blazeArts.length;
  visible.blazeArts = visible.blazeArts.filter(
    (art) => !art.character || visibleCharacters.has(art.character),
  );
  if (visible.blazeArts.length < blazeArtCount) {
    hidden.blazeArts = (hidden.blazeArts ?? 0) + blazeArtCount - visible.blazeArts.length;
  }

  const supports = visible.supports.filter(
    (pair) => visibleCharacters.has(pair.a) && visibleCharacters.has(pair.b),
  );
  if (supports.length < visible.supports.length) {
    hidden.supports = visible.supports.length - supports.length;
  }
  visible.supports = supports;

  visible.gifts = visible.gifts.map((gift) => ({
    ...gift,
    likedBy: gift.likedBy.filter((id) => visibleCharacters.has(id)),
    dislikedBy: gift.dislikedBy.filter((id) => visibleCharacters.has(id)),
    uncertainFor: gift.uncertainFor.filter((id) => visibleCharacters.has(id)),
  }));

  // A missable stays if its part has been reached and none of its characters are hidden
  // (ids that aren't characters at all don't count against it).
  const reached = furthestProgress(settings.progress);
  const allCharacters = new Set(data.characters.map((character) => character.id));
  const missables = visible.missables.filter(
    (missable) =>
      missable.part <= reached.part &&
      missable.characters.every((id) => visibleCharacters.has(id) || !allCharacters.has(id)),
  );
  if (missables.length < visible.missables.length) {
    hidden.missables = visible.missables.length - missables.length;
  }
  visible.missables = missables;

  return { data: visible, hidden };
}
