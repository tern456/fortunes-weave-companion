import { Ae, K, P, ve as Comp_ve } from '../components/ui';
import { Tt } from '../hooks/useRouteState';
import { Z } from '../lib/labels';
import { Ft } from '../lib/routeState';
import { ct } from '../lib/router';
import { I } from '../state/AppProvider';
function Comp_gk() {
  let { data: e, profile: t } = I(),
    { query: a } = ct(),
    s = a.get('q'),
    { route: i, state: r, update: n } = Tt(t.route),
    l = new Set(r.questsDone),
    c = (d, o) =>
      n((m) => ({
        ...m,
        questsDone: Ft(m.questsDone, d.id, o),
        unlockedClasses: d.unlocksClasses.reduce((f, g) => Ft(f, g, o), m.unlockedClasses),
        recruited: d.unlocksCharacters.reduce((f, g) => Ft(f, g, o), m.recruited),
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
        sub={`Quests that unlock classes or units, and the paralogues that change Part II. Tick what you've done on ${Z[i]}'s Path: finished class quests unlock those classes in the planner and Fortune's Draw, and recruit quests add the unit to your roster.`}
      />
      {u.map((d) => (
        <P title={d.title} key={d.title}>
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
                    {o.routes.map((m) => Z[m] ?? m).join(', ')}
                  </span>
                  {o.missable && <K tone="madder">Missable</K>}
                  {o.unlocksClasses.map((m) => (
                    <Ae type="class" id={m} className="text-sm" key={m}>
                      {e.classes.find((f) => f.id === m)?.name ?? m}
                    </Ae>
                  ))}
                  {o.unlocksCharacters.map((m) => (
                    <Ae type="character" id={m} className="text-sm" key={m}>
                      {e.characters.find((f) => f.id === m)?.name ?? 'a unit'}
                    </Ae>
                  ))}
                </div>
                {o.note && <p className="mt-1 text-sm text-ink-soft">{o.note}</p>}
              </li>
            ))}
          </ul>
        </P>
      ))}
    </>
  );
}
export { Comp_gk as gk };
