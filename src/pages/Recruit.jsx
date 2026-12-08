import { useMemo } from 'react';

import {
  RecordLink,
  Badge,
  Section,
  PageHeader as Comp_ve,
  Portrait as Comp_ze,
} from '../components/ui';
import { useRouteState } from '../hooks/useRouteState';
import { useViewRoute } from '../hooks/useViewRoute';
import { ROUTE_NAMES } from '../lib/labels';
import { getRouteRecruits } from '../lib/recruitment';
import { toggleInList } from '../lib/routeState';
import { Link as Comp_le } from '../lib/router';
import { Pa } from './Roster';
import { useApp } from '../state/AppProvider';
function Comp_ny() {
  let { data: e } = useApp(),
    t = useViewRoute(),
    { state: a, update: s } = useRouteState(t),
    i = (0, useMemo)(
      () => getRouteRecruits(e, t, a.renown, a.recruited),
      [e, t, a.renown, a.recruited],
    ),
    r = e.characters.filter((u) => !u.isGuest && u.laterRecruitment),
    n = i.filter((u) => u.recruited || u.auto).length,
    l = i.filter((u) => !u.recruited && !u.auto && u.renownOk === true),
    c = (u, d) =>
      s((o) => ({
        ...o,
        recruited: toggleInList(o.recruited, u, d),
      }));
  return (
    <>
      <Comp_ve
        title="Recruitment"
        sub={
          <>
            {'Everyone you can recruit on '}
            {ROUTE_NAMES[t]}'s Path in Part I. Your Renown is{' '}
            <Comp_le to={`/roster?route=${t}`} className="text-woad underline">
              {a.renown ?? 'not set'}
            </Comp_le>
            {'. '}
            {n}
            {' of '}
            {i.length}
            {' recruited'}
            {l.length ? `; ${l.length} ready now` : ''}.
          </>
        }
      >
        <Pa route={t} />
      </Comp_ve>
      {l.length > 0 && (
        <p className="mb-6 rounded-md border border-moss/40 bg-moss/10 px-4 py-2.5 text-sm">
          {'Your Renown is high enough for: '}
          {l.map((u) => e.characters.find((d) => d.id === u.characterId)?.name).join(', ')}.
        </p>
      )}
      <Section title="Part I recruits">
        <ul className="divide-y divide-thread rounded-md border border-thread bg-cloth">
          {i.map((u) => {
            let d = e.characters.find((m) => m.id === u.characterId),
              o = u.recruited || u.auto;
            return (
              <li className="flex flex-wrap items-center gap-3 px-4 py-2.5" key={u.characterId}>
                <input
                  type="checkbox"
                  aria-label={`${d.name} recruited`}
                  checked={o}
                  disabled={u.auto}
                  onChange={(m) => c(d.id, m.target.checked)}
                  className="h-4 w-4 accent-madder"
                />
                <Comp_ze name={d.name} url={d.portrait?.url} size={32} />
                <RecordLink type="character" id={d.id} className="min-w-28 font-medium">
                  {d.name}
                </RecordLink>
                <span className="flex-1 text-sm text-ink-soft">
                  {u.auto
                    ? 'Joins automatically'
                    : [
                        u.renown != null && `Renown ${u.renown}`,
                        u.supportLevel != null && `support level ${u.supportLevel}`,
                        u.note,
                      ]
                        .filter(Boolean)
                        .join(', ') || 'Requirements not published'}
                </span>
                {u.missable && <Badge tone="madder">Missable</Badge>}
                {!o && u.renownOk === true && <Badge tone="moss">Ready</Badge>}
                {!o && u.renownOk === false && <Badge>Needs more Renown</Badge>}
                {o && !u.auto && (
                  <Comp_le
                    to={`/roster/${d.id}?route=${t}`}
                    className="text-sm text-woad underline"
                  >
                    Unit sheet
                  </Comp_le>
                )}
              </li>
            );
          })}
        </ul>
      </Section>
      {r.length > 0 && (
        <Section title="Joining in Part II and III" aside="Not tied to a Part I route">
          <ul className="space-y-1.5 text-sm">
            {r.map((u) => (
              <li className="flex flex-wrap items-baseline gap-2" key={u.id}>
                <RecordLink type="character" id={u.id} className="font-medium">
                  {u.name}
                </RecordLink>
                <Badge>{u.laterRecruitment.part === 2 ? 'Part II' : 'Part III'}</Badge>
                <span className="text-ink-soft">{u.laterRecruitment.text}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
export { Comp_ny as ny };
