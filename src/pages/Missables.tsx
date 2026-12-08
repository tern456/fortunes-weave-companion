/**
 * Missables page: the pre-Part II checklist and every missable on the viewed route, grouped by
 * part and chapter, with kind and "hide handled" filters.
 */
import { useMemo, useState } from 'react';

import { SegmentedControl, Section, PageHeader } from '../components/ui';
import type { Missable } from '../data/types';
import { useRouteState } from '../hooks/useRouteState';
import { useViewRoute } from '../hooks/useViewRoute';
import { getPreDeadlineChecklist, getRouteMissables, isNearEndOfPartOne } from '../lib/calendar';
import { classNames } from '../lib/format';
import { MISSABLE_KIND_LABELS, ROUTE_NAMES } from '../lib/labels';
import { toggleInList } from '../lib/routeState';
import { Link } from '../lib/router';
import { MissableList } from './Calendar';
import { RouteSwitcher } from './Roster';
import { useApp } from '../state/AppProvider';

/** Heading a missable is grouped under, e.g. "Part I, chapter 4" or "Part II". */
function missableGroupTitle(missable: Missable): string {
  if (missable.part === 1) {
    return missable.chapter != null ? `Part I, chapter ${missable.chapter}` : 'Part I, any time';
  }
  return `Part ${missable.part === 2 ? 'II' : 'III'}${missable.chapter != null ? `, chapter ${missable.chapter}` : ''}`;
}

/** Missables and pre-Part II checklist for the viewed route. */
export function MissablesPage() {
  const { data, profile } = useApp();
  const route = useViewRoute();
  const { state, update } = useRouteState(route);
  const [kindFilter, setKindFilter] = useState('all');
  const [hideHandled, setHideHandled] = useState(false);
  const handledIds = new Set(state.missablesDone);
  const missables = useMemo(() => getRouteMissables(data, route), [data, route]);
  const visibleMissables = missables.filter(
    (missable) =>
      (kindFilter === 'all' || missable.kind === kindFilter) &&
      !(hideHandled && handledIds.has(missable.id)),
  );
  const groups = new Map<string, Missable[]>();
  for (const missable of visibleMissables) {
    const title = missableGroupTitle(missable);
    groups.set(title, [...(groups.get(title) ?? []), missable]);
  }
  const kinds = [...new Set(missables.map((missable) => missable.kind))];
  const checklist = getPreDeadlineChecklist(data, route);
  const checklistDoneIds = new Set(state.checklistDone);
  const nearEndOfPartOne = isNearEndOfPartOne(profile.progress[route]);
  const setHandled = (missableId: string, handled: boolean) =>
    update((current) => ({
      ...current,
      missablesDone: toggleInList(current.missablesDone, missableId, handled),
    }));

  return (
    <>
      <PageHeader
        title="Missables and checklist"
        sub={`What you can lose on ${ROUTE_NAMES[route]}'s Path if a date passes or a choice goes the other way. ${missables.filter((missable) => handledIds.has(missable.id)).length} of ${missables.length} handled.`}
      >
        <RouteSwitcher route={route} />
      </PageHeader>
      <Section
        title="Before you leave Part I"
        aside={
          nearEndOfPartOne
            ? "You're nearly there"
            : `${checklistDoneIds.size ? `${[...checklistDoneIds].filter((id) => checklist.some((item) => item.id === id)).length} of ${checklist.length} done` : 'Shown on the overview from chapter 11'}`
        }
      >
        <ul
          className={classNames(
            'space-y-2 rounded-lg border p-3',
            nearEndOfPartOne ? 'border-madder bg-madder-soft/30' : 'border-thread bg-cloth',
          )}
        >
          {checklist.map((item) => (
            <li className="flex items-start gap-2 text-sm" key={item.id}>
              <input
                type="checkbox"
                aria-label={item.text}
                checked={checklistDoneIds.has(item.id)}
                onChange={(event) =>
                  update((current) => ({
                    ...current,
                    checklistDone: toggleInList(
                      current.checklistDone,
                      item.id,
                      event.target.checked,
                    ),
                  }))
                }
                className="mt-1 accent-madder"
              />
              <span
                className={classNames(
                  'min-w-0',
                  checklistDoneIds.has(item.id) && 'text-ink-faint line-through',
                )}
              >
                <span className="text-ink">{item.text}</span>
                <span className="block text-ink-soft">
                  {item.why}{' '}
                  {item.link && item.link !== '/missables' && (
                    <Link to={`${item.link}?route=${route}`} className="text-woad underline">
                      Open
                    </Link>
                  )}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </Section>
      <div className="mt-8 mb-4 flex flex-wrap items-center gap-4 text-sm">
        <SegmentedControl
          label="Kind"
          value={kindFilter}
          onChange={setKindFilter}
          options={[
            { value: 'all', label: 'All' },
            ...kinds.map((kind) => ({ value: kind, label: MISSABLE_KIND_LABELS[kind] })),
          ]}
        />
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={hideHandled}
            onChange={(event) => setHideHandled(event.target.checked)}
            className="accent-madder"
          />
          Hide handled
        </label>
        <Link to={`/calendar?route=${route}`} className="text-woad underline">
          See them on the calendar
        </Link>
      </div>
      {[...groups.entries()].map(([title, items]) => (
        <Section title={title} key={title}>
          <MissableList items={items} done={handledIds} onToggle={setHandled} />
        </Section>
      ))}
      {visibleMissables.length === 0 && (
        <p className="text-ink-soft">Nothing to show with these filters.</p>
      )}
    </>
  );
}
