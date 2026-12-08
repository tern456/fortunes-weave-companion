/** The route picker shown in the header of every per-route page. */
import { SegmentedControl } from '../../components/ui';
import { ROUTE_NAMES } from '../../lib/labels';
import { updateQuery } from '../../lib/router';
import { ROUTE_IDS } from '../../lib/userState';

interface RouteSwitcherProps {
  route: string;
}

/** Switches the page between routes by setting the `route` query parameter. */
export function RouteSwitcher({ route }: RouteSwitcherProps) {
  return (
    <SegmentedControl
      label="Route"
      value={route}
      onChange={(nextRoute) => updateQuery({ route: nextRoute })}
      options={ROUTE_IDS.map((routeId) => ({
        value: routeId,
        label: `${ROUTE_NAMES[routeId]}'s Path`,
      }))}
    />
  );
}
