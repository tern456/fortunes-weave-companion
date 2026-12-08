/**
 * Pure helpers for reading and immutably updating a profile's per-route playthrough state.
 */
import {
  createRosterUnit,
  createRouteState,
  type Profile,
  type RosterUnit,
  type RouteState,
} from './userState';

/** The profile's state for `route`, or an empty one if nothing was recorded yet. */
export function getRouteState(profile: Profile, route: string): RouteState {
  return profile.routeState?.[route] ?? createRouteState();
}

/** The profile's record of `characterId` on `route`, or an empty one. */
export function getRosterUnit(profile: Profile, route: string, characterId: string): RosterUnit {
  return getRouteState(profile, route).roster[characterId] ?? createRosterUnit();
}

/** Returns a copy of `profile` with the state of `route` replaced by `update(current)`. */
export function updateRouteState(
  profile: Profile,
  route: string,
  update: (state: RouteState) => RouteState,
): Profile {
  return {
    ...profile,
    routeState: {
      ...(profile.routeState ?? {}),
      [route]: update(getRouteState(profile, route)),
    },
  };
}

/** Returns a copy of `profile` with one unit's roster entry on `route` replaced. */
export function updateRosterUnit(
  profile: Profile,
  route: string,
  characterId: string,
  update: (unit: RosterUnit) => RosterUnit,
): Profile {
  return updateRouteState(profile, route, (state) => ({
    ...state,
    roster: {
      ...state.roster,
      [characterId]: update(state.roster[characterId] ?? createRosterUnit()),
    },
  }));
}

/**
 * Adds or removes `item`. With `include` given, forces that membership; otherwise toggles.
 * Returns the same array when nothing changes.
 */
export const toggleInList = <T>(list: T[], item: T, include?: boolean): T[] => {
  const present = list.includes(item);
  return (include ?? !present)
    ? present
      ? list
      : [...list, item]
    : list.filter((other) => other !== item);
};

/** Makes `route` the profile's current route, starting its progress at Part 1, Chapter 1. */
export function switchRoute(profile: Profile, route: string): Profile {
  return {
    ...profile,
    route,
    routeChosen: true,
    progress: profile.progress[route]
      ? profile.progress
      : {
          ...profile.progress,
          [route]: {
            part: 1,
            chapter: 1,
          },
        },
  };
}
