/**
 * Hook giving a page the active profile's state for one route, with updaters.
 */
import { useCallback } from 'react';
import { getRouteState, updateRosterUnit, updateRouteState } from '../lib/routeState';
import { createRosterUnit, type RosterUnit, type RouteState } from '../lib/userState';
import { useApp } from '../state/AppProvider';

export interface RouteStateHandle {
  route: string;
  state: RouteState;
  update: (updater: (state: RouteState) => RouteState) => void;
  updateUnit: (characterId: string, updater: (unit: RosterUnit) => RosterUnit) => void;
  /** The roster entry for a unit, or an empty one. */
  unit: (characterId: string) => RosterUnit;
}

/** State of `route` (default: the profile's current route) in the active profile. */
export function useRouteState(route?: string): RouteStateHandle {
  const { profile, updateProfile } = useApp();
  const routeId = route ?? profile.route;
  const state = getRouteState(profile, routeId);
  const update = useCallback(
    (updater: (state: RouteState) => RouteState) =>
      updateProfile((current) => updateRouteState(current, routeId, updater)),
    [updateProfile, routeId],
  );
  const updateUnit = useCallback(
    (characterId: string, updater: (unit: RosterUnit) => RosterUnit) =>
      updateProfile((current) => updateRosterUnit(current, routeId, characterId, updater)),
    [updateProfile, routeId],
  );
  return {
    route: routeId,
    state,
    update,
    updateUnit,
    unit: (characterId) => state.roster[characterId] ?? createRosterUnit(),
  };
}
