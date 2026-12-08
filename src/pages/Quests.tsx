/** The quests page: class-unlock, recruitment and paralogue quests, tickable per route. */
import { RecordLink, Badge, Section, PageHeader } from '../components/ui';
import type { Quest } from '../data/types';
import { useRouteState } from '../hooks/useRouteState';
import { ROUTE_NAMES } from '../lib/labels';
import { toggleInList } from '../lib/routeState';
import { useRoute } from '../lib/router';
import { useApp } from '../state/AppProvider';

/**
 * Lists quests by type. Ticking a quest on the current route also unlocks its classes and
 * recruits its units in the route state; `?q=<quest id>` highlights one quest.
 */
export function QuestsPage() {
  const { data, profile } = useApp();
  const { query } = useRoute();
  const highlightedId = query.get('q');
  const { route, state, update } = useRouteState(profile.route);
  const done = new Set(state.questsDone);

  const setQuestDone = (quest: Quest, isDone: boolean) =>
    update((current) => ({
      ...current,
      questsDone: toggleInList(current.questsDone, quest.id, isDone),
      unlockedClasses: quest.unlocksClasses.reduce(
        (classes, classId) => toggleInList(classes, classId, isDone),
        current.unlockedClasses,
      ),
      recruited: quest.unlocksCharacters.reduce(
        (recruited, characterId) => toggleInList(recruited, characterId, isDone),
        current.recruited,
      ),
    }));

  const groups = [
    {
      title: 'Class unlocks',
      rows: data.quests.filter((quest) => quest.type === 'classUnlock'),
    },
    {
      title: 'Recruitment',
      rows: data.quests.filter((quest) => quest.type === 'recruitment'),
    },
    {
      title: 'Paralogues',
      rows: data.quests.filter((quest) => quest.type === 'paralogue'),
    },
  ];

  return (
    <>
      <PageHeader
        title="Quests"
        sub={`Quests that unlock classes or units, and the paralogues that change Part II. Tick what you've done on ${ROUTE_NAMES[route]}'s Path: finished class quests unlock those classes in the planner and Fortune's Draw, and recruit quests add the unit to your roster.`}
      />
      {groups.map((group) => (
        <Section title={group.title} key={group.title}>
          <ul className="space-y-2">
            {group.rows.map((quest) => (
              <li
                id={quest.id}
                className={`rounded-md border px-4 py-2.5 ${highlightedId === quest.id ? 'border-madder bg-madder-soft/40' : 'border-thread bg-cloth'}`}
                key={quest.id}
              >
                <div className="flex flex-wrap items-baseline gap-2">
                  {(quest.routes.length === 0 || quest.routes.includes(route)) && (
                    <input
                      type="checkbox"
                      aria-label={`${quest.name} done`}
                      checked={done.has(quest.id)}
                      onChange={(e) => setQuestDone(quest, e.target.checked)}
                      className="h-4 w-4 self-center accent-madder"
                    />
                  )}
                  <span
                    className={
                      done.has(quest.id)
                        ? 'font-medium text-ink-faint line-through'
                        : 'font-medium text-ink'
                    }
                  >
                    {quest.name}
                  </span>
                  <span className="text-sm text-ink-soft">
                    {quest.routes
                      .map((questRoute) => ROUTE_NAMES[questRoute] ?? questRoute)
                      .join(', ')}
                  </span>
                  {quest.missable && <Badge tone="madder">Missable</Badge>}
                  {quest.unlocksClasses.map((classId) => (
                    <RecordLink type="class" id={classId} className="text-sm" key={classId}>
                      {data.classes.find((gameClass) => gameClass.id === classId)?.name ?? classId}
                    </RecordLink>
                  ))}
                  {quest.unlocksCharacters.map((characterId) => (
                    <RecordLink
                      type="character"
                      id={characterId}
                      className="text-sm"
                      key={characterId}
                    >
                      {data.characters.find((character) => character.id === characterId)?.name ??
                        'a unit'}
                    </RecordLink>
                  ))}
                </div>
                {quest.note && <p className="mt-1 text-sm text-ink-soft">{quest.note}</p>}
              </li>
            ))}
          </ul>
        </Section>
      ))}
    </>
  );
}
