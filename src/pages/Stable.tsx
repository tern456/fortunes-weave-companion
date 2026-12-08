/**
 * Stable page: mounts owned on the viewed route, with nickname, bond level, bonuses and abilities,
 * and which unit rides each one (kept in sync with the units' roster entries).
 */
import { useState } from 'react';

import { TextInput, Badge, Section, Button, PageHeader } from '../components/ui';
import type { Character } from '../data/types';
import { useRouteState } from '../hooks/useRouteState';
import { useViewRoute } from '../hooks/useViewRoute';
import { classNames } from '../lib/format';
import { ROUTE_NAMES, STAT_LABELS } from '../lib/labels';
import type { StableMount } from '../lib/userState';
import { RouteSwitcher } from './Roster';
import { useApp } from '../state/AppProvider';

/** "Str +2, Spd +1" for a stat bonus block; "None" if all zero, "Unknown" if missing. */
const formatBonuses = (bonuses: Record<string, number | null | undefined> | null) =>
  bonuses
    ? Object.entries(bonuses)
        .filter(([, amount]) => amount)
        .map(([stat, amount]) => `${STAT_LABELS[stat] ?? stat} +${amount}`)
        .join(', ') || 'None'
    : 'Unknown';

/** Mount stable for the viewed route. */
function StablePage() {
  const { data } = useApp();
  const route = useViewRoute();
  const { state, update, updateUnit } = useRouteState(route);
  const [mountToAdd, setMountToAdd] = useState('');
  const possibleRiders = [...new Set([route, ...state.recruited, ...Object.keys(state.roster)])]
    .map((id) => data.characters.find((character) => character.id === id))
    .filter((character): character is Character => !!character && character.canRide !== false);
  const characterName = (id: string | null | undefined) =>
    id ? (data.characters.find((character) => character.id === id)?.name ?? id) : '';
  const updateStableMount = (
    stableMountId: string,
    updater: (stableMount: StableMount) => StableMount,
  ) =>
    update((current) => ({
      ...current,
      stable: current.stable.map((stableMount) =>
        stableMount.id === stableMountId ? updater(stableMount) : stableMount,
      ),
    }));
  /** Puts `riderId` (or nobody) on `stableMount`, unseating them from any other mount. */
  const assignRider = (stableMount: StableMount, riderId: string | null) => {
    if (stableMount.riderId) {
      updateUnit(stableMount.riderId, (unit) => ({
        ...unit,
        mountId: unit.mountId === stableMount.mountId ? null : unit.mountId,
      }));
    }
    if (riderId) {
      updateUnit(riderId, (unit) => ({
        ...unit,
        mountId: stableMount.mountId,
      }));
    }
    update((current) => ({
      ...current,
      stable: current.stable.map((other) =>
        other.id === stableMount.id
          ? { ...other, riderId }
          : other.riderId === riderId && riderId
            ? { ...other, riderId: null }
            : other,
      ),
    }));
  };
  const mountRules = data.rules.mounts;

  return (
    <>
      <PageHeader
        title="Stable"
        sub={`Mounts you own on ${ROUTE_NAMES[route]}'s Path and who rides which. Bond bonuses only apply when the rider is in a matching mounted class.`}
      >
        <RouteSwitcher route={route} />
      </PageHeader>
      {route !== 'cai' && state.stable.length === 0 && (
        <p className="mb-6 rounded-md border border-weld/50 bg-weld/10 px-4 py-2.5 text-sm">
          Capturing mounts is a Cai's Path feature (from Part I chapter 5). Switch to Cai's Path, or
          add one here if you got it another way.
        </p>
      )}
      <div className="mb-6 flex flex-wrap gap-2">
        <select
          aria-label="Add a mount"
          value={mountToAdd}
          onChange={(event) => setMountToAdd(event.target.value)}
          className="rounded-md border border-thread bg-cloth px-2 py-1 text-sm text-ink"
        >
          <option value="">Add a mount…</option>
          {data.mounts.map((mount) => (
            <option value={mount.id} key={mount.id}>
              {mount.name}
              {mount.family ? ` (${mount.family})` : ''}
            </option>
          ))}
        </select>
        <Button
          disabled={!mountToAdd}
          onClick={() => {
            // The select only offers mounts from data.mounts.
            const mount = data.mounts.find((candidate) => candidate.id === mountToAdd)!;
            update((current) => ({
              ...current,
              stable: [
                ...current.stable,
                {
                  id: Math.random().toString(36).slice(2, 9),
                  mountId: mount.id,
                  nickname: mount.name,
                  bond: 0,
                  riderId: null,
                },
              ],
            }));
            setMountToAdd('');
          }}
        >
          Add
        </Button>
      </div>
      {state.stable.length === 0 ? (
        <p className="rounded-md border border-dashed border-thread px-4 py-10 text-center text-ink-soft">
          No mounts yet.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {state.stable.map((stableMount) => {
            const mount = data.mounts.find((candidate) => candidate.id === stableMount.mountId);
            const maxBond = mount?.uniqueOwner ? 6 : 5;
            return (
              <li
                className="rounded-lg border border-thread bg-cloth p-3 text-sm"
                key={stableMount.id}
              >
                <div className="flex items-center gap-2">
                  <TextInput
                    aria-label="Nickname"
                    value={stableMount.nickname}
                    onChange={(event) =>
                      updateStableMount(stableMount.id, (current) => ({
                        ...current,
                        nickname: event.target.value,
                      }))
                    }
                    className="min-w-0 flex-1 font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      assignRider(stableMount, null);
                      update((current) => ({
                        ...current,
                        stable: current.stable.filter((other) => other.id !== stableMount.id),
                      }));
                    }}
                    className="text-ink-soft underline hover:text-madder"
                  >
                    Release
                  </button>
                </div>
                <p className="mt-1 text-ink-faint">
                  {mount?.name ?? stableMount.mountId}
                  {mount?.family ? ` \xB7 ${mount.family}` : ''}
                  {mount?.preferredFood ? ` \xB7 likes ${mount.preferredFood}` : ''}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-ink-soft">Bond</span>
                  <span className="flex gap-1">
                    {Array.from({ length: maxBond }, (_, index) => (
                      <button
                        type="button"
                        aria-label={`Bond ${index + 1}`}
                        onClick={() =>
                          // Clicking the current level steps down one.
                          updateStableMount(stableMount.id, (current) => ({
                            ...current,
                            bond: current.bond === index + 1 ? index : index + 1,
                          }))
                        }
                        className={classNames(
                          'h-4 w-4 rounded-full border',
                          index < stableMount.bond ? 'border-madder bg-madder' : 'border-thread',
                        )}
                        key={index}
                      />
                    ))}
                  </span>
                  <span className="tabular text-ink-faint">
                    {stableMount.bond}/{maxBond}
                  </span>
                </div>
                <p className="mt-2 text-ink-soft">
                  {'At full bond: '}
                  {formatBonuses(mount?.statBonuses ?? null)}
                  {'; growths '}
                  {formatBonuses(mount?.growthBonuses ?? null).replace(/\+(\d+)/g, '+$1%')}
                </p>
                {mount?.abilities?.length ? (
                  <ul className="mt-2 space-y-0.5">
                    {mount.abilities.map((ability) => {
                      const unlocked = ability.bond != null && stableMount.bond >= ability.bond;
                      return (
                        <li className={unlocked ? 'text-ink' : 'text-ink-faint'} key={ability.name}>
                          <span className="tabular">
                            {'Bond '}
                            {ability.bond ?? '?'}
                          </span>
                          {' \xB7 '}
                          <span className="font-medium">{ability.name}</span>{' '}
                          {unlocked && <Badge tone="moss">Unlocked</Badge>}
                          <span className="block text-xs">{ability.effect}</span>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  mount?.ridingSkill && <p className="mt-1 text-ink-faint">{mount.ridingSkill}</p>
                )}
                <label className="mt-2 flex items-center gap-2">
                  <span className="text-ink-soft">Rider</span>
                  <select
                    aria-label={`${stableMount.nickname} rider`}
                    value={stableMount.riderId ?? ''}
                    onChange={(event) => assignRider(stableMount, event.target.value || null)}
                    className="min-w-0 flex-1 rounded-md border border-thread bg-bg px-2 py-1 text-ink"
                  >
                    <option value="">Nobody</option>
                    {possibleRiders.map((character) => (
                      <option value={character.id} key={character.id}>
                        {character.name}
                      </option>
                    ))}
                  </select>
                </label>
                {mount?.uniqueOwner && (
                  <p className="mt-1">
                    <Badge tone="weld">
                      {'Unique to '}
                      {characterName(mount.uniqueOwner)}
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
        aside={mountRules.maxOwned ? `Stable holds ${mountRules.maxOwned}` : undefined}
      >
        <p className="max-w-[75ch] text-sm text-ink-soft">{mountRules.summary}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-soft">
          {mountRules.rules.map((entry) => (
            <li key={entry.rule}>{entry.rule}</li>
          ))}
        </ul>
      </Section>
    </>
  );
}

export { StablePage };
