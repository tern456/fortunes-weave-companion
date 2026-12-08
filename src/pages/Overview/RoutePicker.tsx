/** The route picker at the top of the overview: one card per Flame Lord's route. */
import { Portrait } from '../../components/ui';
import { classNames } from '../../lib/format';
import { ROUTE_NAMES } from '../../lib/labels';
import { switchRoute } from '../../lib/routeState';
import { ROUTE_IDS } from '../../lib/userState';
import { useApp } from '../../state/AppProvider';

/** Short label of a story part for the route cards. */
function partLabel(part: number): string {
  if (part === 1) return 'Part I';
  if (part === 2) return 'Part II';
  return 'Part III';
}

/**
 * Lets the player switch the active route, showing each route's progress. Until a route has
 * been chosen it is highlighted with a prompt.
 */
export function RoutePicker() {
  const { full, profile, updateProfile } = useApp();
  const needsChoice = !profile.routeChosen;
  return (
    <section
      className={classNames(
        'mb-8',
        needsChoice && 'rounded-lg border border-madder bg-madder-soft/30 p-4',
      )}
      aria-label="Route you're playing"
    >
      {needsChoice && (
        <p className="mb-3">
          <span className="font-display text-2xl text-ink">Which route are you playing?</span>
          <span className="block text-sm text-ink-soft">
            Everything in the app follows this: rankings, roster, calendar, missables. You can
            switch any time.
          </span>
        </p>
      )}
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {ROUTE_IDS.map((routeId) => {
          const lord = full.characters.find((character) => character.id === routeId);
          const progress = profile.progress[routeId];
          const selected = profile.route === routeId && !needsChoice;
          const finished = profile.finishedRoutes.includes(routeId);
          return (
            <button
              type="button"
              aria-pressed={selected}
              onClick={() => updateProfile((current) => switchRoute(current, routeId))}
              className={classNames(
                'flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left',
                selected
                  ? 'border-madder bg-cloth shadow-[inset_3px_0_0_var(--madder)]'
                  : 'border-thread bg-cloth/60 hover:bg-cloth',
              )}
              key={routeId}
            >
              <Portrait
                name={lord?.name ?? ROUTE_NAMES[routeId]}
                url={lord?.portrait?.url}
                size={40}
              />
              <span className="min-w-0">
                <span
                  className={classNames(
                    'block font-display text-lg leading-tight',
                    selected ? 'text-ink' : 'text-ink-soft',
                  )}
                >
                  {ROUTE_NAMES[routeId]}'s Path
                </span>
                <span className="block text-xs text-ink-faint">
                  {finished
                    ? 'Finished'
                    : progress
                      ? `${partLabel(progress.part)}, ch. ${progress.chapter}`
                      : 'Not started'}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
