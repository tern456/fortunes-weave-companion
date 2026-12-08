/** Unit page section for the classes a unit is certified in and which it has mastered. */
import { useState } from 'react';

import { Button, RecordLink, Section } from '../../components/ui';
import type { GameClass } from '../../data/types';
import { toggleInList } from '../../lib/routeState';
import type { RosterUnit } from '../../lib/userState';
import { useApp } from '../../state/AppProvider';
import type { UpdateUnit } from './types';

type MasteredClass = GameClass & { mastery: NonNullable<GameClass['mastery']> };

interface CertifiedClassesProps {
  unit: RosterUnit;
  setUnit: UpdateUnit;
}

/** Adds/removes certified classes, toggles mastery, and lists the mastery abilities owned. */
export function CertifiedClasses({ unit, setUnit }: CertifiedClassesProps) {
  const { data } = useApp();
  const [classToAdd, setClassToAdd] = useState('');
  const className = (id: string) =>
    data.classes.find((gameClass) => gameClass.id === id)?.name ?? id;
  const masteredClasses = unit.mastered
    .map((id) => data.classes.find((gameClass) => gameClass.id === id))
    .filter((gameClass): gameClass is MasteredClass => !!gameClass && !!gameClass.mastery);
  const notYetMastered = unit.certified.filter((id) => !unit.mastered.includes(id));
  return (
    <Section title="Certified and mastered" aside="Mastered abilities carry over to every class">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <select
          aria-label="Add a certified class"
          value={classToAdd}
          onChange={(event) => setClassToAdd(event.target.value)}
          className="rounded-md border border-thread bg-cloth px-2 py-1 text-ink"
        >
          <option value="">Add a certified class…</option>
          {data.classes
            .filter((gameClass) => !gameClass.enemyOnly && !unit.certified.includes(gameClass.id))
            .map((gameClass) => (
              <option value={gameClass.id} key={gameClass.id}>
                {gameClass.name}
              </option>
            ))}
        </select>
        <Button
          disabled={!classToAdd}
          onClick={() => {
            setUnit((current) => ({
              ...current,
              certified: toggleInList(current.certified, classToAdd, true),
            }));
            setClassToAdd('');
          }}
        >
          Add
        </Button>
      </div>
      {unit.certified.length > 0 && (
        <ul className="mt-3 space-y-1.5 text-sm">
          {unit.certified.map((id) => (
            <li className="flex flex-wrap items-center gap-2" key={id}>
              <RecordLink type="class" id={id}>
                {className(id)}
              </RecordLink>
              <label className="inline-flex items-center gap-1 text-ink-soft">
                <input
                  type="checkbox"
                  checked={unit.mastered.includes(id)}
                  onChange={(event) =>
                    setUnit((current) => ({
                      ...current,
                      mastered: toggleInList(current.mastered, id, event.target.checked),
                    }))
                  }
                />
                {' Mastered'}
              </label>
              <button
                type="button"
                className="ml-auto text-xs text-ink-faint underline"
                onClick={() =>
                  setUnit((current) => ({
                    ...current,
                    certified: current.certified.filter((classId) => classId !== id),
                    mastered: current.mastered.filter((classId) => classId !== id),
                  }))
                }
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      {masteredClasses.length > 0 && (
        <p className="mt-3 text-sm text-ink-soft">
          Abilities owned:{' '}
          {masteredClasses.map((gameClass, index) => (
            <span title={gameClass.mastery.effect ?? undefined} key={gameClass.id}>
              {index ? ', ' : ''}
              {gameClass.mastery.name}
              {gameClass.mastery.requires
                ? ` (${gameClass.mastery.requires === 'mounted' ? 'mounted only' : 'infantry only'})`
                : ''}
            </span>
          ))}
        </p>
      )}
      {notYetMastered.length > 0 && (
        <p className="mt-1 text-sm text-ink-soft">
          {'Still to master: '}
          {notYetMastered.map(className).join(', ')}.
        </p>
      )}
    </Section>
  );
}
