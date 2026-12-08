import { RecordLink, Badge, Section, PageHeader as Comp_ve } from '../components/ui';
import { useRouteState } from '../hooks/useRouteState';
import { ROUTE_NAMES } from '../lib/labels';
import { toggleInList } from '../lib/routeState';
import { useRoute } from '../lib/router';
import { useApp } from '../state/AppProvider';
function Comp_gk() {
  let { data: e, profile: t } = useApp(),
    { query: a } = useRoute(),
    s = a.get('q'),
    { route: i, state: r, update: n } = useRouteState(t.route),
    l = new Set(r.questsDone),
    c = (d, o) =>
      n((m) => ({
        ...m,
        questsDone: toggleInList(m.questsDone, d.id, o),
        unlockedClasses: d.unlocksClasses.reduce(
          (f, g) => toggleInList(f, g, o),
          m.unlockedClasses,
        ),
        recruited: d.unlocksCharacters.reduce((f, g) => toggleInList(f, g, o), m.recruited),
      })),
    u = [
      {
        title: 'Class unlocks',
        rows: e.quests.filter((d) => d.type === 'classUnlock'),
      },
      {
        title: 'Recruitment',
        rows: e.quests.filter((d) => d.type === 'recruitment'),
      },
      {
        title: 'Paralogues',
        rows: e.quests.filter((d) => d.type === 'paralogue'),
      },
    ];
  return (
    <>
      <Comp_ve
        title="Quests"
        sub={`Quests that unlock classes or units, and the paralogues that change Part II. Tick what you've done on ${ROUTE_NAMES[i]}'s Path: finished class quests unlock those classes in the planner and Fortune's Draw, and recruit quests add the unit to your roster.`}
      />
      {u.map((d) => (
        <Section title={d.title} key={d.title}>
          <ul className="space-y-2">
            {d.rows.map((o) => (
              <li
                id={o.id}
                className={`rounded-md border px-4 py-2.5 ${s === o.id ? 'border-madder bg-madder-soft/40' : 'border-thread bg-cloth'}`}
                key={o.id}
              >
                <div className="flex flex-wrap items-baseline gap-2">
                  {(o.routes.length === 0 || o.routes.includes(i)) && (
                    <input
                      type="checkbox"
                      aria-label={`${o.name} done`}
                      checked={l.has(o.id)}
                      onChange={(m) => c(o, m.target.checked)}
                      className="h-4 w-4 self-center accent-madder"
                    />
                  )}
                  <span
                    className={
                      l.has(o.id)
                        ? 'font-medium text-ink-faint line-through'
                        : 'font-medium text-ink'
                    }
                  >
                    {o.name}
                  </span>
                  <span className="text-sm text-ink-soft">
                    {o.routes.map((m) => ROUTE_NAMES[m] ?? m).join(', ')}
                  </span>
                  {o.missable && <Badge tone="madder">Missable</Badge>}
                  {o.unlocksClasses.map((m) => (
                    <RecordLink type="class" id={m} className="text-sm" key={m}>
                      {e.classes.find((f) => f.id === m)?.name ?? m}
                    </RecordLink>
                  ))}
                  {o.unlocksCharacters.map((m) => (
                    <RecordLink type="character" id={m} className="text-sm" key={m}>
                      {e.characters.find((f) => f.id === m)?.name ?? 'a unit'}
                    </RecordLink>
                  ))}
                </div>
                {o.note && <p className="mt-1 text-sm text-ink-soft">{o.note}</p>}
              </li>
            ))}
          </ul>
        </Section>
      ))}
    </>
  );
}
export { Comp_gk as gk };
