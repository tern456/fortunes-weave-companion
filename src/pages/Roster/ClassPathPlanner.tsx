/** Unit page section checking a unit's readiness for its target class's exam. */
import { Section, SelectField } from '../../components/ui';
import type { Character } from '../../data/types';
import { useRouteState } from '../../hooks/useRouteState';
import { checkClassExam } from '../../lib/exams';
import { capitalize, classNames } from '../../lib/format';
import { ROUTE_NAMES, SKILL_LABELS } from '../../lib/labels';
import type { LearnsetKind } from '../../lib/learnsets';
import type { RosterUnit } from '../../lib/userState';
import { useApp } from '../../state/AppProvider';
import { NumberInput } from './NumberInput';
import type { UpdateUnit } from './types';

interface ExamPassAdvice {
  level: 'unknown' | 'sure' | 'ok' | 'risky';
  text: string;
}

/** Advice for the pass chance the exam menu shows (`null` when not noted yet). */
function getExamPassAdvice(passChance: number | null): ExamPassAdvice {
  if (passChance == null) {
    return { level: 'unknown', text: 'Check the pass % in the exam menu and note it here.' };
  }
  if (passChance >= 100) return { level: 'sure', text: 'Guaranteed pass.' };
  if (passChance >= 75) {
    return {
      level: 'ok',
      text: `${passChance}%: reasonable. A failed exam still uses the License.`,
    };
  }
  return {
    level: 'risky',
    text: `${passChance}%: under 75%. A failed exam still uses the License, so train first.`,
  };
}

/** A green tick, red cross, or faint "?" for an unknown requirement. */
function StatusMark({ ok }: { ok: boolean | null }) {
  if (ok === true) return <span className="text-moss">✓</span>;
  if (ok === false) return <span className="text-madder">✗</span>;
  return <span className="text-ink-faint">?</span>;
}

interface ClassPathPlannerProps {
  character: Character;
  unit: RosterUnit;
  setUnit: UpdateUnit;
  route: string;
}

/**
 * Picks a target class (defaulting to the last class of the path pinned on the character page)
 * and lists each exam requirement with whether it's met.
 */
export function ClassPathPlanner({ character, unit, setUnit, route }: ClassPathPlannerProps) {
  const { data, profile } = useApp();
  const { state } = useRouteState(route);
  const pinnedPath = profile.pinnedPaths[character.id] ?? [];
  const targetClassId = unit.plannedClass ?? pinnedPath[pinnedPath.length - 1] ?? '';
  const targetClass = data.classes.find((gameClass) => gameClass.id === targetClassId);
  const exam = targetClass
    ? checkClassExam(
        character,
        targetClass,
        {
          level: unit.level,
          ranks: unit.ranks,
          certified: unit.certified,
          mastered: unit.mastered,
        },
        {
          ranks: data.meta.ranks,
          renown: state.renown,
          route,
          licenses: state.licenses,
          unlockedClasses: state.unlockedClasses,
          questsDone: state.questsDone,
        },
      )
    : null;
  const passChance = targetClass ? (unit.examChances[targetClass.id] ?? null) : null;
  const advice = getExamPassAdvice(passChance);
  const learnedName = (kind: LearnsetKind, id: string) =>
    (kind === 'spell'
      ? data.spells.find((spell) => spell.id === id)?.name
      : data.combatArts.find((art) => art.id === id)?.name) ?? id;
  return (
    <Section title="Class path planner">
      <SelectField
        label="Target class"
        value={targetClassId}
        onChange={(classId) =>
          setUnit((current) => ({ ...current, plannedClass: classId || null }))
        }
      >
        <option value="">Pick a class…</option>
        {data.classes
          .filter((gameClass) => !gameClass.enemyOnly && gameClass.tier !== 'base')
          .map((gameClass) => (
            <option value={gameClass.id} key={gameClass.id}>
              {gameClass.name}
              {' ('}
              {capitalize(gameClass.tier)})
            </option>
          ))}
      </SelectField>
      {pinnedPath.length > 0 && !unit.plannedClass && (
        <p className="mt-1 text-xs text-ink-faint">
          {'From the path you pinned on '}
          {character.name}'s page.
        </p>
      )}
      {exam && targetClass && (
        <div className="mt-4 space-y-3 text-sm">
          {exam.alreadyCertified && <p className="text-moss">Already certified.</p>}
          {exam.blocked && <p className="text-madder">{exam.blocked}</p>}
          <table className="w-full">
            <tbody>
              {exam.skills.map((requirement) => (
                <tr className="border-b border-thread/60" key={requirement.skill}>
                  <td className="py-1">
                    <StatusMark ok={requirement.short === 0} />{' '}
                    {SKILL_LABELS[requirement.skill] ?? requirement.skill} {requirement.need}
                    {requirement.anyOf && <span className="text-ink-faint">{' (one of)'}</span>}
                  </td>
                  <td className="py-1 text-right text-ink-soft">
                    {requirement.short
                      ? `${requirement.short} rank${requirement.short > 1 ? 's' : ''} to go (now ${requirement.have ?? 'E'})`
                      : 'met'}
                  </td>
                </tr>
              ))}
              <tr className="border-b border-thread/60">
                <td className="py-1">
                  <StatusMark ok={exam.renown.ok} />
                  {' Renown '}
                  {exam.renown.need ?? '–'}
                </td>
                <td className="py-1 text-right text-ink-soft">
                  {exam.renown.have != null
                    ? `you have ${exam.renown.have}`
                    : 'set your Renown on the Roster'}
                </td>
              </tr>
              <tr className="border-b border-thread/60">
                <td className="py-1">
                  <StatusMark ok={exam.level.ok} />
                  {' Level '}
                  {exam.level.need ?? '–'}
                </td>
                <td className="py-1 text-right text-ink-soft">
                  {exam.level.have != null ? `now ${exam.level.have}` : 'level not set'}
                </td>
              </tr>
              <tr className="border-b border-thread/60">
                <td className="py-1">
                  <StatusMark ok={exam.license.tier ? exam.license.ok : null} />{' '}
                  {exam.license.tier
                    ? `${capitalize(exam.license.tier)} License`
                    : (exam.license.item ?? 'No License')}
                </td>
                <td className="py-1 text-right text-ink-soft">
                  {exam.license.tier ? `you hold ${exam.license.have}` : ''}
                </td>
              </tr>
              {exam.unlock.needed && (
                <tr>
                  <td className="py-1">
                    <StatusMark ok={exam.unlock.ok} />
                    {' Unlock'}
                  </td>
                  <td className="py-1 text-right text-ink-soft">
                    {exam.unlock.ok === false
                      ? `not on ${ROUTE_NAMES[route]}'s route`
                      : exam.unlock.ok
                        ? 'unlocked'
                        : 'tick it on Quests when done'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          {exam.onTheWay.length > 0 && (
            <p className="text-ink-soft">
              Learned on the way:{' '}
              {exam.onTheWay.map((learned, index) => (
                <span key={learned.id + index}>
                  {index ? ', ' : ''}
                  {learnedName(learned.kind, learned.id)}
                  {' ('}
                  {SKILL_LABELS[learned.skill]} {learned.rank})
                </span>
              ))}
            </p>
          )}
          {exam.mastery?.name && (
            <p className="text-ink-soft">
              {'Mastery: '}
              <span className="text-ink">{exam.mastery.name}</span>{' '}
              {exam.mastery.owned ? '(owned)' : ''} {exam.mastery.effect ?? ''}
            </p>
          )}
          <div className="rounded-md border border-thread bg-cloth px-3 py-2">
            <label className="flex flex-wrap items-center gap-2">
              Pass % shown in the exam menu
              <NumberInput
                value={passChance}
                onChange={(chance) =>
                  setUnit((current) => ({
                    ...current,
                    examChances: {
                      ...current.examChances,
                      ...(chance == null ? {} : { [targetClass.id]: chance }),
                    },
                  }))
                }
                label="Exam pass percent"
                max={100}
              />
            </label>
            <p
              className={classNames(
                'mt-1',
                advice.level === 'risky'
                  ? 'text-madder'
                  : advice.level === 'unknown'
                    ? 'text-ink-faint'
                    : 'text-moss',
              )}
            >
              {advice.text}
            </p>
          </div>
          <p className={classNames('font-medium', exam.ready ? 'text-moss' : 'text-ink')}>
            {exam.ready ? 'Ready for the exam.' : `Still needed: ${exam.missing.join(', ')}.`}
          </p>
        </div>
      )}
    </Section>
  );
}
