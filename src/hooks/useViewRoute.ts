/**
 * Hook for pages that can show another route than the one being played (`?route=` query).
 */
import { useRoute } from '../lib/router';
import { ROUTE_IDS } from '../lib/userState';
import { useApp } from '../state/AppProvider';

/** The route named by the `route` query parameter if valid, else the profile's current route. */
export function useViewRoute(): string {
  const { profile } = useApp();
  const { query } = useRoute();
  const requested = query.get('route');
  return requested && ROUTE_IDS.includes(requested) ? requested : profile.route;
}
