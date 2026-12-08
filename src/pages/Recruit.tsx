/**
 * Recruitment page: everyone the viewed route can recruit in Part I, with renown readiness and
 * recruited checkboxes, plus the characters who join later in Parts II and III.
 */
import { useMemo } from 'react';

import { RecordLink, Badge, Section, PageHeader, Portrait } from '../components/ui';
import type { Character } from '../data/types';
import { useRouteState } from '../hooks/useRouteState';
import { useViewRoute } from '../hooks/useViewRoute';
import { ROUTE_NAMES } from '../lib/labels';
import { getRouteRecruits } from '../lib/recruitment';
import { toggleInList } from '../lib/routeState';
import { Link } from '../lib/router';
import { RouteSwitcher } from './Roster';
import { useApp } from '../state/AppProvider';

type LateRecruit = Character & { laterRecruitment: NonNullable<Character['laterRecruitment']> };

/** Recruitment checklist for the viewed route. */
function RecruitPage() {
  const { data } = useApp();
  const route = useViewRoute();
  const { state, update } = useRouteState(route);
  const recruits = useMemo(
    () => getRouteRecruits(data, route, state.renown, state.recruited),
    [data, route, state.renown, state.recruited],
  );
  const lateRecruits = data.characters.filter(
    (character): character is LateRecruit => !character.isGuest && !!character.laterRecruitment,
  );
  const recruitedCount = recruits.filter((recruit) => recruit.recruited || recruit.auto).length;
  const readyNow = recruits.filter(
    (recruit) => !recruit.recruited && !recruit.auto && recruit.renownOk === true,
  );
  const setRecruited = (characterId: string, recruited: boolean) =>
    update((current) => ({
      ...current,
      recruited: toggleInList(current.recruited, characterId, recruited),
    }));

  return (
    <>
      <PageHeader
        title="Recruitment"
        sub={
          <>
            {'Everyone you can recruit on '}
            {ROUTE_NAMES[route]}'s Path in Part I. Your Renown is{' '}
            <Link to={`/roster?route=${route}`} className="text-woad underline">
              {state.renown ?? 'not set'}
            </Link>
            {'. '}
            {recruitedCount}
            {' of '}
            {recruits.length}
            {' recruited'}
            {readyNow.length ? `; ${readyNow.length} ready now` : ''}.
          </>
        }
      >
        <RouteSwitcher route={route} />
      </PageHeader>
      {readyNow.length > 0 && (
        <p className="mb-6 rounded-md border border-moss/40 bg-moss/10 px-4 py-2.5 text-sm">
          {'Your Renown is high enough for: '}
          {readyNow
            .map(
              (recruit) =>
                data.characters.find((character) => character.id === recruit.characterId)?.name,
            )
            .join(', ')}
          .
        </p>
      )}
      <Section title="Part I recruits">
        <ul className="divide-y divide-thread rounded-md border border-thread bg-cloth">
          {recruits.map((recruit) => {
            // Every recruit comes from data.characters, so the lookup always succeeds.
            const character = data.characters.find(
              (candidate) => candidate.id === recruit.characterId,
            )!;
            const isRecruited = recruit.recruited || recruit.auto;
            return (
              <li
                className="flex flex-wrap items-center gap-3 px-4 py-2.5"
                key={recruit.characterId}
              >
                <input
                  type="checkbox"
                  aria-label={`${character.name} recruited`}
                  checked={isRecruited}
                  disabled={recruit.auto}
                  onChange={(event) => setRecruited(character.id, event.target.checked)}
                  className="h-4 w-4 accent-madder"
                />
                <Portrait name={character.name} url={character.portrait?.url} size={32} />
                <RecordLink type="character" id={character.id} className="min-w-28 font-medium">
                  {character.name}
                </RecordLink>
                <span className="flex-1 text-sm text-ink-soft">
                  {recruit.auto
                    ? 'Joins automatically'
                    : [
                        recruit.renown != null && `Renown ${recruit.renown}`,
                        recruit.supportLevel != null && `support level ${recruit.supportLevel}`,
                        recruit.note,
                      ]
                        .filter(Boolean)
                        .join(', ') || 'Requirements not published'}
                </span>
                {recruit.missable && <Badge tone="madder">Missable</Badge>}
                {!isRecruited && recruit.renownOk === true && <Badge tone="moss">Ready</Badge>}
                {!isRecruited && recruit.renownOk === false && <Badge>Needs more Renown</Badge>}
                {isRecruited && !recruit.auto && (
                  <Link
                    to={`/roster/${character.id}?route=${route}`}
                    className="text-sm text-woad underline"
                  >
                    Unit sheet
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </Section>
      {lateRecruits.length > 0 && (
        <Section title="Joining in Part II and III" aside="Not tied to a Part I route">
          <ul className="space-y-1.5 text-sm">
            {lateRecruits.map((character) => (
              <li className="flex flex-wrap items-baseline gap-2" key={character.id}>
                <RecordLink type="character" id={character.id} className="font-medium">
                  {character.name}
                </RecordLink>
                <Badge>{character.laterRecruitment.part === 2 ? 'Part II' : 'Part III'}</Badge>
                <span className="text-ink-soft">{character.laterRecruitment.text}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}

export { RecruitPage };
