/** How and where a character can be recruited on each route. */
import type { Character, RecruitmentCondition } from '../../data/types';
import { Section } from '../../components/ui';
import { ROUTE_NAMES } from '../../lib/labels';

/** One line summarising a route's recruitment condition. */
function describeCondition(condition: RecruitmentCondition | undefined): string {
  if (!condition) return 'Not available';
  if (condition.auto) return 'Joins automatically';
  return (
    [
      condition.supportLevel != null && `Support level ${condition.supportLevel}`,
      condition.renown != null && `Renown ${condition.renown}`,
    ]
      .filter(Boolean)
      .join(', ') || 'Recruitable'
  );
}

/** Recruitment conditions per route, plus any later-part recruitment note. */
export function RecruitmentSection({ character }: { character: Character }) {
  return (
    <Section title="Where to recruit">
      {character.recruitment ? (
        <ul className="space-y-2">
          {Object.entries(ROUTE_NAMES).map(([routeId, routeName]) => {
            const condition = character.recruitment?.[routeId];
            return (
              <li
                className="rounded-md border border-thread bg-cloth px-3 py-2 text-sm"
                key={routeId}
              >
                <span className="font-medium text-ink">{routeName}'s Path</span>
                <span className="block text-ink-soft">{describeCondition(condition)}</span>
                {condition?.note && <span className="block text-ink-faint">{condition.note}</span>}
              </li>
            );
          })}
        </ul>
      ) : null}
      {character.laterRecruitment && (
        <p className="mt-2 text-sm text-ink-soft">{character.laterRecruitment.text}</p>
      )}
      {!character.recruitment && !character.laterRecruitment && (
        <p className="text-sm text-ink-soft">
          {character.isGuest ? "Guest combatant; can't be recruited." : 'Not recorded.'}
        </p>
      )}
    </Section>
  );
}
