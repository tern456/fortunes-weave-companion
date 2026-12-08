/**
 * The roster tracker: `/roster` lists the army on one route, `/roster/<id>` edits one unit
 * (levels, class, stats, ranks, exam planning, stat projection and level-up log).
 */
import { RosterOverview } from './RosterOverview';
import { RouteSwitcher } from './RouteSwitcher';
import { UnitPage } from './UnitPage';

export { RouteSwitcher };

interface RosterPageProps {
  /** Character id from `/roster/<id>`; absent on `/roster`. */
  id?: string;
}

/** Shows the unit page for `id`, or the route's roster overview. */
export function RosterPage({ id }: RosterPageProps) {
  return id ? <UnitPage id={id} key={id} /> : <RosterOverview />;
}
