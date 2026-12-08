/** Unit page section projecting the unit's stats to a target level along its class path. */
import { useMemo, useState } from 'react';

import { Section, Value } from '../../components/ui';
import type { Character, ClassTier, GameClass } from '../../data/types';
import { STAT_LABELS } from '../../lib/labels';
import type { RosterUnit } from '../../lib/userState';
import { useApp } from '../../state/AppProvider';
import { projectStats, type ClassPathStep, type ProjectionStart } from './growth';
import { NumberInput } from './NumberInput';

/** Earliest level the projection assumes the unit enters a class of each tier. */
const CLASS_ENTRY_LEVEL_BY_TIER: Partial<Record<ClassTier, number>> = {
  beginner: 5,
  specialty: 20,
  advanced: 35,
  master: 45,
  divine: 45,
};

interface StatProjectionProps {
  character: Character;
  unit: RosterUnit;
  /** Class ids of the path pinned on the character page. */
  pinned: string[];
}

/**
 * Projects stats from the unit's current (or the character's base) stats, moving through the
 * current class, the pinned path and the planned class.
 */
export function StatProjection({ character, unit, pinned }: StatProjectionProps) {
  const { data } = useApp();
  const [chosenTargetLevel, setChosenTargetLevel] = useState<number | null>(null);
  const classesById = useMemo(
    () => new Map(data.classes.map((gameClass) => [gameClass.id, gameClass])),
    [data.classes],
  );
  const currentLevel = unit.level ?? character.startingLevel ?? 1;
  let start: ProjectionStart;
  if (Object.values(unit.stats).some((value) => value != null)) {
    start = { level: currentLevel, stats: unit.stats };
  } else if (character.baseStats) {
    start = { level: character.startingLevel ?? currentLevel, stats: character.baseStats };
  } else {
    start = { level: currentLevel, stats: {} };
  }
  const plannedClassIds = [
    ...pinned,
    ...(unit.plannedClass && !pinned.includes(unit.plannedClass) ? [unit.plannedClass] : []),
  ];
  const path: ClassPathStep[] = [
    ...(unit.classId ? [{ classId: unit.classId, fromLevel: 1 }] : []),
    ...plannedClassIds
      .map((classId) => classesById.get(classId))
      .filter((gameClass): gameClass is GameClass => !!gameClass)
      .map((gameClass) => ({
        classId: gameClass.id,
        fromLevel: Math.max(
          currentLevel + 1,
          CLASS_ENTRY_LEVEL_BY_TIER[gameClass.tier] ?? currentLevel + 1,
        ),
      })),
  ];
  const targetLevel =
    chosenTargetLevel ??
    Math.max(currentLevel + 1, Math.min(60, currentLevel < 35 ? 40 : currentLevel + 10));
  const projection = projectStats({
    character,
    classes: classesById,
    start,
    path,
    targetLevel,
    mount: unit.mountId ? data.mounts.find((mount) => mount.id === unit.mountId) : null,
  });
  const finalStep = [...path].reverse().find((step) => step.fromLevel <= targetLevel);
  return (
    <Section
      title="Stat projection"
      aside={
        <span className="flex items-center gap-2">
          {'to level '}
          <NumberInput
            value={targetLevel}
            onChange={setChosenTargetLevel}
            label="Target level"
            max={99}
          />
        </span>
      }
    >
      <p className="mb-2 text-sm text-ink-soft">
        {'From level '}
        {projection.fromLevel}
        {path.length
          ? `, ${path.map((step) => `${classesById.get(step.classId)?.name} from Lv ${step.fromLevel}`).join(' → ')}`
          : ', no class set'}
        . Expected values, before stat boosters.
      </p>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-ink-soft">
            <th className="py-1 text-left font-medium">Stat</th>
            <th className="py-1 text-right font-medium">Now</th>
            <th className="py-1 text-right font-medium">Gain</th>
            <th className="py-1 text-right font-medium">Expected</th>
            <th
              className="py-1 text-right font-medium"
              title="With the final class's flat stat modifier"
            >
              {finalStep ? `As ${classesById.get(finalStep.classId)?.name}` : 'In class'}
            </th>
          </tr>
        </thead>
        <tbody>
          {projection.stats.map((row) => (
            <tr className="border-t border-thread/60" key={row.stat}>
              <td className="py-1">{STAT_LABELS[row.stat]}</td>
              <td className="py-1 text-right tabular">
                <Value v={row.start} />
              </td>
              <td className="py-1 text-right tabular">
                +{row.expectedGain.toFixed(1)}
                {row.partial ? '*' : ''}
              </td>
              <td className="py-1 text-right tabular font-medium">
                {row.expected == null ? <Value v={null} /> : row.expected.toFixed(1)}
              </td>
              <td className="py-1 text-right tabular">
                {row.inClass == null ? <Value v={null} /> : row.inClass.toFixed(1)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {projection.notes.map((note) => (
        <p className="mt-1 text-xs text-ink-faint" key={note}>
          {note}
        </p>
      ))}
    </Section>
  );
}
