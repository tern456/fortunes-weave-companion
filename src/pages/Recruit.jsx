import { useMemo } from 'react';

import { Ae, K, P, ve as Comp_ve, ze as Comp_ze } from '../components/ui';
import { Tt } from '../hooks/useRouteState';
import { Na } from '../hooks/useViewRoute';
import { Z } from '../lib/labels';
import { pn } from '../lib/recruitment';
import { Ft } from '../lib/routeState';
import { le as Comp_le } from '../lib/router';
import { Pa } from './Roster';
import { I } from '../state/AppProvider';
function Comp_ny() {
  let { data: e } = I(),
    t = Na(),
    { state: a, update: s } = Tt(t),
    i = (0, useMemo)(() => pn(e, t, a.renown, a.recruited), [e, t, a.renown, a.recruited]),
    r = e.characters.filter((u) => !u.isGuest && u.laterRecruitment),
    n = i.filter((u) => u.recruited || u.auto).length,
    l = i.filter((u) => !u.recruited && !u.auto && u.renownOk === true),
    c = (u, d) =>
      s((o) => ({
        ...o,
        recruited: Ft(o.recruited, u, d),
      }));
  return (
    <>
      <Comp_ve
        title="Recruitment"
        sub={
          <>
            {'Everyone you can recruit on '}
            {Z[t]}'s Path in Part I. Your Renown is{' '}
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
      <P title="Part I recruits">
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
                <Ae type="character" id={d.id} className="min-w-28 font-medium">
                  {d.name}
                </Ae>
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
                {u.missable && <K tone="madder">Missable</K>}
                {!o && u.renownOk === true && <K tone="moss">Ready</K>}
                {!o && u.renownOk === false && <K>Needs more Renown</K>}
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
      </P>
      {r.length > 0 && (
        <P title="Joining in Part II and III" aside="Not tied to a Part I route">
          <ul className="space-y-1.5 text-sm">
            {r.map((u) => (
              <li className="flex flex-wrap items-baseline gap-2" key={u.id}>
                <Ae type="character" id={u.id} className="font-medium">
                  {u.name}
                </Ae>
                <K>{u.laterRecruitment.part === 2 ? 'Part II' : 'Part III'}</K>
                <span className="text-ink-soft">{u.laterRecruitment.text}</span>
              </li>
            ))}
          </ul>
        </P>
      )}
    </>
  );
}
export { Comp_ny as ny };
