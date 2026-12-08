/** The roster page's death log for the current route. */
import { useState } from 'react';

import { Button, Section, TextInput } from '../../components/ui';
import { useRouteState } from '../../hooks/useRouteState';
import type { FallenUnit } from '../../lib/userState';
import { useApp } from '../../state/AppProvider';

interface FallenUnitsProps {
  route: string;
}

/** Lists the units that fell on `route` and logs new deaths. */
export function FallenUnits({ route }: FallenUnitsProps) {
  const { data, profile, updateProfile } = useApp();
  const { state } = useRouteState(route);
  const [fallenId, setFallenId] = useState('');
  const [chapter, setChapter] = useState('');
  const [killedBy, setKilledBy] = useState('');
  const fallenOnRoute = profile.fallen.filter((fallen) => fallen.route === route);
  const memberIds = [...new Set([route, ...state.recruited, ...Object.keys(state.roster)])];
  const characterName = (id: string) =>
    data.characters.find((character) => character.id === id)?.name ?? id;
  return (
    <Section
      title="Fallen units"
      aside={
        profile.mode === 'classic'
          ? 'Classic: deaths are permanent'
          : 'Casual: units retreat instead'
      }
    >
      {fallenOnRoute.length ? (
        <ul className="mb-3 space-y-1.5 text-sm">
          {fallenOnRoute.map((fallen) => (
            <li
              className="flex flex-wrap items-baseline gap-2 rounded-md border border-thread bg-cloth px-3 py-2"
              key={fallen.id}
            >
              <span className="font-medium">{characterName(fallen.characterId)}</span>
              <span className="text-ink-soft">
                {'Part '}
                {fallen.part === 1 ? 'I' : fallen.part === 2 ? 'II' : 'III'}
                {', '}
                {fallen.chapter || 'chapter not noted'}
                {fallen.killedBy ? `, by ${fallen.killedBy}` : ''}
              </span>
              <button
                type="button"
                className="ml-auto text-xs text-ink-faint underline"
                onClick={() =>
                  updateProfile((current) => ({
                    ...current,
                    fallen: current.fallen.filter((entry) => entry.id !== fallen.id),
                  }))
                }
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-3 text-sm text-ink-soft">No one has fallen on this route.</p>
      )}
      <div className="flex flex-wrap items-end gap-2 text-sm">
        <select
          aria-label="Who fell"
          value={fallenId}
          onChange={(event) => setFallenId(event.target.value)}
          className="rounded-md border border-thread bg-cloth px-2 py-1.5 text-ink"
        >
          <option value="">Who fell…</option>
          {memberIds.map((id) => (
            <option value={id} key={id}>
              {characterName(id)}
            </option>
          ))}
        </select>
        <TextInput
          value={chapter}
          onChange={(event) => setChapter(event.target.value)}
          placeholder="Chapter"
          aria-label="Chapter"
          className="w-40"
        />
        <TextInput
          value={killedBy}
          onChange={(event) => setKilledBy(event.target.value)}
          placeholder="Killed by"
          aria-label="Killed by"
          className="w-40"
        />
        <Button
          disabled={!fallenId}
          onClick={() => {
            const part = profile.progress[route]?.part ?? 1;
            updateProfile((current) => ({
              ...current,
              fallen: [
                ...current.fallen,
                {
                  id: Math.random().toString(36).slice(2, 9),
                  characterId: fallenId,
                  route,
                  part,
                  // The chapter is saved as typed (free text), although `FallenUnit` types it as a number.
                  chapter: chapter as unknown as FallenUnit['chapter'],
                  killedBy,
                  note: '',
                  at: new Date().toISOString(),
                },
              ],
            }));
            setFallenId('');
            setChapter('');
            setKilledBy('');
          }}
        >
          Log death
        </Button>
      </div>
    </Section>
  );
}
