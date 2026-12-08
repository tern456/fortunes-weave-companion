/** The `/roster` page: the army on one route, plus fallen units and renown/licenses. */
import { useMemo, useState } from 'react';

import { Button, PageHeader, Section } from '../../components/ui';
import type { Character } from '../../data/types';
import { useRouteState } from '../../hooks/useRouteState';
import { useViewRoute } from '../../hooks/useViewRoute';
import { ROUTE_NAMES } from '../../lib/labels';
import { getRouteRecruits } from '../../lib/recruitment';
import { toggleInList } from '../../lib/routeState';
import { useApp } from '../../state/AppProvider';
import { FallenUnits } from './FallenUnits';
import { RenownPanel } from './RenownPanel';
import { RosterRow } from './RosterRow';
import { RouteSwitcher } from './RouteSwitcher';

/** Lists the route's lord and recruits, with a picker to add more recruits. */
export function RosterOverview() {
  const { data, profile } = useApp();
  const route = useViewRoute();
  const { state, update } = useRouteState(route);
  const [recruitToAdd, setRecruitToAdd] = useState('');
  const recruits = useMemo(
    () => getRouteRecruits(data, route, state.renown, state.recruited),
    [data, route, state.renown, state.recruited],
  );
  // Each route is named after its lord.
  const lordId = route;
  const members = [...new Set([lordId, ...state.recruited, ...Object.keys(state.roster)])]
    .map((id) => data.characters.find((character) => character.id === id))
    .filter((character): character is Character => !!character);
  const fallenIds = new Set(
    profile.fallen.filter((fallen) => fallen.route === route).map((fallen) => fallen.characterId),
  );
  const addableRecruits = recruits.filter(
    (recruit) => !state.recruited.includes(recruit.characterId) && recruit.characterId !== lordId,
  );
  return (
    <>
      <PageHeader
        title="Roster"
        sub="Your save's real numbers for each route: levels, classes, stats and skill ranks. Levels and items don't carry between Part I routes, so each route keeps its own roster."
      >
        <RouteSwitcher route={route} />
      </PageHeader>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <Section
            title={`${ROUTE_NAMES[route]}'s army`}
            aside={
              <span className="flex items-center gap-2">
                <select
                  aria-label="Add a recruit"
                  value={recruitToAdd}
                  onChange={(event) => setRecruitToAdd(event.target.value)}
                  className="rounded-md border border-thread bg-cloth px-2 py-1 text-sm text-ink"
                >
                  <option value="">Add a recruit…</option>
                  {addableRecruits.map((recruit) => (
                    <option value={recruit.characterId} key={recruit.characterId}>
                      {
                        data.characters.find((character) => character.id === recruit.characterId)
                          ?.name
                      }
                    </option>
                  ))}
                </select>
                <Button
                  disabled={!recruitToAdd}
                  onClick={() => {
                    update((current) => ({
                      ...current,
                      recruited: toggleInList(current.recruited, recruitToAdd, true),
                    }));
                    setRecruitToAdd('');
                  }}
                >
                  Add
                </Button>
              </span>
            }
          >
            <ul className="divide-y divide-thread/70 rounded-lg border border-thread bg-cloth">
              {members.map((character) => (
                <RosterRow
                  character={character}
                  route={route}
                  unit={state.roster[character.id]}
                  fallen={fallenIds.has(character.id)}
                  isLord={character.id === lordId}
                  key={character.id}
                />
              ))}
            </ul>
            {members.length <= 1 && (
              <p className="mt-3 text-sm text-ink-soft">
                Add the units you've recruited, or tick them on the Recruitment screen.
              </p>
            )}
          </Section>
          <FallenUnits route={route} />
        </div>
        <aside className="min-w-0">
          <RenownPanel route={route} />
        </aside>
      </div>
    </>
  );
}
