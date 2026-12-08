import { useState } from 'react';

import {
  TextInput,
  Badge,
  Section,
  Button as Comp_ge,
  PageHeader as Comp_ve,
} from '../components/ui';
import { useRouteState } from '../hooks/useRouteState';
import { useViewRoute } from '../hooks/useViewRoute';
import { classNames } from '../lib/format';
import { ROUTE_NAMES, STAT_LABELS } from '../lib/labels';
import { Pa } from './Roster';
import { useApp } from '../state/AppProvider';
var ey = (e) =>
  e
    ? Object.entries(e)
        .filter(([, t]) => t)
        .map(([t, a]) => `${STAT_LABELS[t] ?? t} +${a}`)
        .join(', ') || 'None'
    : 'Unknown';
function Comp_ay() {
  let { data: e } = useApp(),
    t = useViewRoute(),
    { state: a, update: s, updateUnit: i } = useRouteState(t),
    [r, n] = (0, useState)(''),
    l = [...new Set([t, ...a.recruited, ...Object.keys(a.roster)])]
      .map((m) => e.characters.find((f) => f.id === m))
      .filter((m) => !!m && m.canRide !== false),
    c = (m) => (m ? (e.characters.find((f) => f.id === m)?.name ?? m) : ''),
    u = (m, f) =>
      s((g) => ({
        ...g,
        stable: g.stable.map((y) => (y.id === m ? f(y) : y)),
      })),
    d = (m, f) => {
      (m.riderId &&
        i(m.riderId, (g) => ({
          ...g,
          mountId: g.mountId === m.mountId ? null : g.mountId,
        })),
        f &&
          i(f, (g) => ({
            ...g,
            mountId: m.mountId,
          })),
        s((g) => ({
          ...g,
          stable: g.stable.map((y) =>
            y.id === m.id
              ? {
                  ...y,
                  riderId: f,
                }
              : y.riderId === f && f
                ? {
                    ...y,
                    riderId: null,
                  }
                : y,
          ),
        })));
    },
    o = e.rules.mounts;
  return (
    <>
      <Comp_ve
        title="Stable"
        sub={`Mounts you own on ${ROUTE_NAMES[t]}'s Path and who rides which. Bond bonuses only apply when the rider is in a matching mounted class.`}
      >
        <Pa route={t} />
      </Comp_ve>
      {t !== 'cai' && a.stable.length === 0 && (
        <p className="mb-6 rounded-md border border-weld/50 bg-weld/10 px-4 py-2.5 text-sm">
          Capturing mounts is a Cai's Path feature (from Part I chapter 5). Switch to Cai's Path, or
          add one here if you got it another way.
        </p>
      )}
      <div className="mb-6 flex flex-wrap gap-2">
        <select
          aria-label="Add a mount"
          value={r}
          onChange={(m) => n(m.target.value)}
          className="rounded-md border border-thread bg-cloth px-2 py-1 text-sm text-ink"
        >
          <option value="">Add a mount…</option>
          {e.mounts.map((m) => (
            <option value={m.id} key={m.id}>
              {m.name}
              {m.family ? ` (${m.family})` : ''}
            </option>
          ))}
        </select>
        <Comp_ge
          disabled={!r}
          onClick={() => {
            let m = e.mounts.find((f) => f.id === r);
            (s((f) => ({
              ...f,
              stable: [
                ...f.stable,
                {
                  id: Math.random().toString(36).slice(2, 9),
                  mountId: m.id,
                  nickname: m.name,
                  bond: 0,
                  riderId: null,
                },
              ],
            })),
              n(''));
          }}
        >
          Add
        </Comp_ge>
      </div>
      {a.stable.length === 0 ? (
        <p className="rounded-md border border-dashed border-thread px-4 py-10 text-center text-ink-soft">
          No mounts yet.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {a.stable.map((m) => {
            let f = e.mounts.find((y) => y.id === m.mountId),
              g = f?.uniqueOwner ? 6 : 5;
            return (
              <li className="rounded-lg border border-thread bg-cloth p-3 text-sm" key={m.id}>
                <div className="flex items-center gap-2">
                  <TextInput
                    aria-label="Nickname"
                    value={m.nickname}
                    onChange={(y) =>
                      u(m.id, (b) => ({
                        ...b,
                        nickname: y.target.value,
                      }))
                    }
                    className="min-w-0 flex-1 font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      (d(m, null),
                        s((y) => ({
                          ...y,
                          stable: y.stable.filter((b) => b.id !== m.id),
                        })));
                    }}
                    className="text-ink-soft underline hover:text-madder"
                  >
                    Release
                  </button>
                </div>
                <p className="mt-1 text-ink-faint">
                  {f?.name ?? m.mountId}
                  {f?.family ? ` \xB7 ${f.family}` : ''}
                  {f?.preferredFood ? ` \xB7 likes ${f.preferredFood}` : ''}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-ink-soft">Bond</span>
                  <span className="flex gap-1">
                    {Array.from(
                      {
                        length: g,
                      },
                      (y, b) => (
                        <button
                          type="button"
                          aria-label={`Bond ${b + 1}`}
                          onClick={() =>
                            u(m.id, (h) => ({
                              ...h,
                              bond: h.bond === b + 1 ? b : b + 1,
                            }))
                          }
                          className={classNames(
                            'h-4 w-4 rounded-full border',
                            b < m.bond ? 'border-madder bg-madder' : 'border-thread',
                          )}
                          key={b}
                        />
                      ),
                    )}
                  </span>
                  <span className="tabular text-ink-faint">
                    {m.bond}/{g}
                  </span>
                </div>
                <p className="mt-2 text-ink-soft">
                  {'At full bond: '}
                  {ey(f?.statBonuses ?? null)}
                  {'; growths '}
                  {ey(f?.growthBonuses ?? null).replace(/\+(\d+)/g, '+$1%')}
                </p>
                {f?.abilities?.length ? (
                  <ul className="mt-2 space-y-0.5">
                    {f.abilities.map((y) => {
                      let b = y.bond != null && m.bond >= y.bond;
                      return (
                        <li className={b ? 'text-ink' : 'text-ink-faint'} key={y.name}>
                          <span className="tabular">
                            {'Bond '}
                            {y.bond ?? '?'}
                          </span>
                          {' \xB7 '}
                          <span className="font-medium">{y.name}</span>{' '}
                          {b && <Badge tone="moss">Unlocked</Badge>}
                          <span className="block text-xs">{y.effect}</span>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  f?.ridingSkill && <p className="mt-1 text-ink-faint">{f.ridingSkill}</p>
                )}
                <label className="mt-2 flex items-center gap-2">
                  <span className="text-ink-soft">Rider</span>
                  <select
                    aria-label={`${m.nickname} rider`}
                    value={m.riderId ?? ''}
                    onChange={(y) => d(m, y.target.value || null)}
                    className="min-w-0 flex-1 rounded-md border border-thread bg-bg px-2 py-1 text-ink"
                  >
                    <option value="">Nobody</option>
                    {l.map((y) => (
                      <option value={y.id} key={y.id}>
                        {y.name}
                      </option>
                    ))}
                  </select>
                </label>
                {f?.uniqueOwner && (
                  <p className="mt-1">
                    <Badge tone="weld">
                      {'Unique to '}
                      {c(f.uniqueOwner)}
                    </Badge>
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Section
        title="How mounts work"
        aside={o.maxOwned ? `Stable holds ${o.maxOwned}` : undefined}
      >
        <p className="max-w-[75ch] text-sm text-ink-soft">{o.summary}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-soft">
          {o.rules.map((m) => (
            <li key={m.rule}>{m.rule}</li>
          ))}
        </ul>
      </Section>
    </>
  );
}
export { Comp_ay as ay };
