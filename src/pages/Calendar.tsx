/**
 * Calendar page: the viewed route's chapter deadlines with free-time windows, days left,
 * birthdays and missables per chapter, plus the weekly activities. Also exports the missable
 * checklist shared with the Missables page.
 */
import { useMemo } from 'react';

import { RecordLink, TextInput, Badge, Section, PageHeader } from '../components/ui';
import type { Missable } from '../data/types';
import { useRouteState } from '../hooks/useRouteState';
import { useViewRoute } from '../hooks/useViewRoute';
import { parseGameDate, getChapterDeadlines } from '../lib/calendar';
import { classNames } from '../lib/format';
import { MISSABLE_KIND_LABELS, ROUTE_NAMES } from '../lib/labels';
import { toggleInList } from '../lib/routeState';
import { RouteSwitcher } from './Roster';
import { useApp } from '../state/AppProvider';

/** Chapter-by-chapter calendar for the viewed route. */
export function CalendarPage() {
  const { data, profile } = useApp();
  const route = useViewRoute();
  const { state, update } = useRouteState(route);
  const progress = profile.progress[route];
  const validDate = state.date && parseGameDate(state.date) != null ? state.date : null;
  const deadlines = useMemo(
    () =>
      getChapterDeadlines(
        data,
        route,
        validDate,
        // Without a date, status follows the player's Part I chapter.
        validDate ? null : progress?.part === 1 ? progress.chapter : null,
      ),
    [data, route, validDate, progress],
  );
  const chapters = data.routes.find((candidate) => candidate.id === route)?.chapters ?? [];
  const handledIds = new Set(state.missablesDone);
  const today = parseGameDate(validDate);
  const birthdayCharacters = data.characters.filter(
    (character) =>
      character.birthday &&
      parseGameDate(character.birthday) != null &&
      (character.recruitment?.[route] || character.id === route),
  );
  const setHandled = (missableId: string, handled: boolean) =>
    update((current) => ({
      ...current,
      missablesDone: toggleInList(current.missablesDone, missableId, handled),
    }));

  return (
    <>
      <PageHeader
        title="Calendar"
        sub={`Free time and battle dates on ${ROUTE_NAMES[route]}'s Path. Each day has four six-hour turns spent on travel and rest; gifts, meals, training and temple visits are once a week and reset on Sunday.`}
      >
        <RouteSwitcher route={route} />
      </PageHeader>
      <div className="mb-6 flex flex-wrap items-center gap-3 text-sm">
        <label htmlFor="today" className="text-ink-soft">
          Today in game (M/D)
        </label>
        <TextInput
          id="today"
          placeholder="3/14"
          value={state.date ?? ''}
          onChange={(event) =>
            update((current) => ({
              ...current,
              date: event.target.value.trim() || null,
            }))
          }
          className="w-24 text-center tabular"
        />
        {state.date && !validDate && <span className="text-madder">Use month/day, like 3/14.</span>}
        {!state.date && (
          <span className="text-ink-faint">
            Without a date the calendar follows your chapter (
            {progress ? `Part ${progress.part}, chapter ${progress.chapter}` : 'not set'}).
          </span>
        )}
      </div>
      <ol className="space-y-3">
        {deadlines.map((entry) => {
          const deadline = entry.deadline;
          const chapterName = chapters.find(
            (chapter) => chapter.part === 1 && chapter.n === deadline.chapter,
          )?.name;
          const freeFrom = parseGameDate(deadline.freeFrom);
          const battleDay = parseGameDate(deadline.date);
          const birthdays =
            freeFrom != null && battleDay != null
              ? birthdayCharacters.filter((character) => {
                  const birthday = parseGameDate(character.birthday);
                  return birthday != null && birthday >= freeFrom && birthday <= battleDay;
                })
              : [];
          return (
            <li
              className={classNames(
                'rounded-lg border px-4 py-3',
                entry.status === 'current'
                  ? 'border-madder bg-madder-soft/40'
                  : entry.status === 'past'
                    ? 'border-thread/60 opacity-60'
                    : 'border-thread bg-cloth',
              )}
              key={deadline.id}
            >
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-display text-xl text-ink">
                  {'Chapter '}
                  {deadline.chapter}
                </span>
                {chapterName && <span className="text-ink-soft">{chapterName}</span>}
                <span className="ml-auto flex items-center gap-2 text-sm">
                  {deadline.freeFrom || deadline.date ? (
                    <span className="tabular text-ink">
                      {deadline.freeFrom ? `${deadline.freeFrom} – ` : 'until '}
                      {deadline.date ?? '?'}
                    </span>
                  ) : (
                    <span className="text-ink-faint">No free time</span>
                  )}
                  {entry.status === 'current' && entry.daysLeft != null && (
                    <Badge tone={entry.daysLeft <= 3 ? 'madder' : 'weld'}>
                      {entry.daysLeft === 0 ? 'Battle day' : `${entry.daysLeft} days left`}
                    </Badge>
                  )}
                  {entry.status === 'current' && entry.daysLeft == null && (
                    <Badge tone="weld">You're here</Badge>
                  )}
                  {today != null &&
                    freeFrom != null &&
                    today < freeFrom &&
                    entry.status === 'upcoming' && (
                      <span className="text-ink-faint">
                        {'in '}
                        {freeFrom - today}
                        {' days'}
                      </span>
                    )}
                </span>
              </div>
              {deadline.note && <p className="mt-1 text-sm text-ink-soft">{deadline.note}</p>}
              {birthdays.length > 0 && (
                <p className="mt-1 text-sm">
                  <span className="text-weld">Birthdays:</span>{' '}
                  {birthdays.map((character, index) => (
                    <span key={character.id}>
                      {index > 0 && ', '}
                      <RecordLink type="character" id={character.id}>
                        {character.name}
                      </RecordLink>{' '}
                      <span className="text-ink-faint">{character.birthday}</span>
                    </span>
                  ))}
                </p>
              )}
              {entry.missables.length > 0 && (
                <MissableList items={entry.missables} done={handledIds} onToggle={setHandled} />
              )}
            </li>
          );
        })}
      </ol>
      <Section title="Weekly activities">
        <ul className="grid grid-cols-1 gap-2 text-sm md:grid-cols-2">
          {data.rules.calendar.activities.map((activity) => (
            <li className="rounded-md border border-thread bg-cloth px-3 py-2" key={activity.name}>
              <span className="font-medium text-ink">{activity.name}</span>
              <span className="block text-ink-soft">{activity.effect}</span>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}

interface MissableListProps {
  items: Missable[];
  /** Ids of missables the player has handled. */
  done: Set<string>;
  onToggle: (missableId: string, handled: boolean) => void;
}

/** Checklist of missables with their kind, how to avoid missing them, and the consequence. */
export function MissableList({ items, done, onToggle }: MissableListProps) {
  return (
    <ul className="mt-2 space-y-1.5">
      {items.map((missable) => (
        <li className="flex items-start gap-2 text-sm" key={missable.id}>
          <input
            type="checkbox"
            aria-label={`Handled: ${missable.name}`}
            checked={done.has(missable.id)}
            onChange={(event) => onToggle(missable.id, event.target.checked)}
            className="mt-1 accent-madder"
          />
          <span
            className={classNames(
              'min-w-0',
              done.has(missable.id) && 'text-ink-faint line-through',
            )}
          >
            <Badge
              tone={
                missable.kind === 'recruit'
                  ? 'madder'
                  : missable.kind === 'choice'
                    ? 'woad'
                    : 'weld'
              }
            >
              {MISSABLE_KIND_LABELS[missable.kind]}
            </Badge>{' '}
            <span className="text-ink">{missable.name}</span>
            <span className="block text-ink-soft">{missable.howToAvoid}</span>
            {missable.consequence && (
              <span className="block text-ink-faint">
                {'If missed: '}
                {missable.consequence}
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
